const mongoose = require('mongoose');
const Pool = require('../models/Pool');
const Chat = require('../models/Chat');
const Message = require('../models/Message');
const { readStore, writeStore, generateId } = require('../utils/storage');
const { executePoolCompletion } = require('../controllers/poolController');

let isRunning = false;

/**
 * Executes a single lifecycle check pass.
 * Exported so background interval and automated test suites can trigger it on demand.
 */
async function processPoolLifecycles(io) {
  if (isRunning) return;
  isRunning = true;

  try {
    const now = new Date();
    const tenMinutesAgo = new Date(now.getTime() - 10 * 60 * 1000);
    const fortyFiveMinutesAgo = new Date(now.getTime() - 45 * 60 * 1000);

    if (mongoose.connection.readyState === 1) {
      // 1. AUTO-DEPART: pools that are 'open' or 'waiting' and reached departure time
      const duePools = await Pool.find({
        status: { $in: ['open', 'waiting'] },
        departureTime: { $lte: now }
      });

      for (const pool of duePools) {
        const participantCount = pool.participants ? pool.participants.length : 0;
        const routeIdStr = pool.routeId ? String(pool.routeId._id || pool.routeId) : null;

        if (participantCount >= 2) {
          // Transition to 'departed'
          pool.status = 'departed';
          await pool.save();

          // Add system message to pool chat
          const chat = await Chat.findOne({ poolId: pool._id });
          if (chat) {
            const departMsg = new Message({
              chatId: chat._id,
              senderName: 'Beeline System',
              content: 'Departure time reached — pool is now underway!',
              messageType: 'system'
            });
            await departMsg.save();

            if (io) {
              io.to(`pool_${pool._id}`).emit('new_message', departMsg);
            }
          }

          if (io) {
            io.to(`pool_${pool._id}`).emit('pool_status_changed', {
              poolId: pool._id,
              status: 'departed',
              routeId: routeIdStr
            });
            if (routeIdStr) {
              io.to(`lobby_${routeIdStr}`).emit('pool_status_changed', {
                poolId: pool._id,
                status: 'departed',
                routeId: routeIdStr
              });
            }
          }
        } else if (new Date(pool.departureTime) <= tenMinutesAgo) {
          // Solo rider not matched within 10 mins after departure -> expire
          pool.status = 'expired';
          (pool.participants || []).forEach(p => {
            p.findMe = {
              meetingLocation: null,
              customDescription: null,
              appearanceTags: []
            };
          });
          await pool.save();

          const chat = await Chat.findOne({ poolId: pool._id });
          if (chat) {
            chat.status = 'expired';
            await chat.save();
          }

          if (io) {
            io.to(`pool_${pool._id}`).emit('pool_status_changed', {
              poolId: pool._id,
              status: 'expired',
              routeId: routeIdStr
            });
            if (routeIdStr) {
              io.to(`lobby_${routeIdStr}`).emit('pool_status_changed', {
                poolId: pool._id,
                status: 'expired',
                routeId: routeIdStr
              });
            }
          }
        }
      }

      // 2. AUTO-COMPLETE: departed pools where departure was >= 45 minutes ago
      const departedPools = await Pool.find({
        status: 'departed',
        departureTime: { $lte: fortyFiveMinutesAgo }
      });

      for (const pool of departedPools) {
        try {
          await executePoolCompletion(pool._id);
          const routeIdStr = pool.routeId ? String(pool.routeId._id || pool.routeId) : null;
          if (io) {
            io.to(`pool_${pool._id}`).emit('pool_completed', {
              poolId: pool._id,
              status: 'completed',
              routeId: routeIdStr
            });
            if (routeIdStr) {
              io.to(`lobby_${routeIdStr}`).emit('pool_completed', {
                poolId: pool._id,
                status: 'completed',
                routeId: routeIdStr
              });
            }
          }
        } catch (compErr) {
          console.error(`Auto-complete failed for pool ${pool._id}:`, compErr.message);
        }
      }
    } else {
      // JSON Store Fallback branch
      const store = readStore();
      let storeModified = false;

      // 1. Auto-Depart or Expire
      for (const pool of store.pools || []) {
        if (!['open', 'waiting'].includes(pool.status)) continue;
        const depTime = new Date(pool.departureTime);
        if (depTime > now) continue;

        const participantCount = pool.participants ? pool.participants.length : 0;
        const routeIdStr = String(pool.routeId);

        if (participantCount >= 2) {
          pool.status = 'departed';
          storeModified = true;

          const chat = (store.chats || []).find(c => String(c.poolId) === String(pool._id));
          if (chat) {
            const departMsg = {
              _id: generateId(),
              chatId: chat._id,
              senderName: 'Beeline System',
              content: 'Departure time reached — pool is now underway!',
              messageType: 'system',
              timestamp: new Date().toISOString()
            };
            store.messages.push(departMsg);
            if (io) io.to(`pool_${pool._id}`).emit('new_message', departMsg);
          }

          if (io) {
            io.to(`pool_${pool._id}`).emit('pool_status_changed', {
              poolId: pool._id,
              status: 'departed',
              routeId: routeIdStr
            });
            io.to(`lobby_${routeIdStr}`).emit('pool_status_changed', {
              poolId: pool._id,
              status: 'departed',
              routeId: routeIdStr
            });
          }
        } else if (depTime <= tenMinutesAgo) {
          pool.status = 'expired';
          (pool.participants || []).forEach(p => {
            p.findMe = {
              meetingLocation: null,
              customDescription: null,
              appearanceTags: []
            };
          });
          const chat = (store.chats || []).find(c => String(c.poolId) === String(pool._id));
          if (chat) chat.status = 'expired';
          storeModified = true;

          if (io) {
            io.to(`pool_${pool._id}`).emit('pool_status_changed', {
              poolId: pool._id,
              status: 'expired',
              routeId: routeIdStr
            });
            io.to(`lobby_${routeIdStr}`).emit('pool_status_changed', {
              poolId: pool._id,
              status: 'expired',
              routeId: routeIdStr
            });
          }
        }
      }

      if (storeModified) {
        writeStore(store);
      }

      // 2. Auto-Complete departed pools
      const departedList = (store.pools || []).filter(
        p => p.status === 'departed' && new Date(p.departureTime) <= fortyFiveMinutesAgo
      );

      for (const pool of departedList) {
        try {
          await executePoolCompletion(pool._id);
          const routeIdStr = String(pool.routeId);
          if (io) {
            io.to(`pool_${pool._id}`).emit('pool_completed', {
              poolId: pool._id,
              status: 'completed',
              routeId: routeIdStr
            });
            io.to(`lobby_${routeIdStr}`).emit('pool_completed', {
              poolId: pool._id,
              status: 'completed',
              routeId: routeIdStr
            });
          }
        } catch (compErr) {
          console.error(`JSON auto-complete failed for pool ${pool._id}:`, compErr.message);
        }
      }
    }
  } catch (error) {
    console.error('Error in poolLifecycleWorker:', error);
  } finally {
    isRunning = false;
  }
}

/**
 * Starts the pool lifecycle background worker loop.
 */
function startPoolLifecycleWorker(io, intervalMs = 60000) {
  console.log(`[Worker] Pool lifecycle background worker started (interval: ${intervalMs}ms)`);
  const timer = setInterval(() => {
    processPoolLifecycles(io);
  }, intervalMs);

  return timer;
}

module.exports = {
  startPoolLifecycleWorker,
  processPoolLifecycles
};
