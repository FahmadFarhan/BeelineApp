const mongoose = require('mongoose');
const Pool = require('../models/Pool');
const Route = require('../models/Route');
const User = require('../models/User');
const Chat = require('../models/Chat');
const Message = require('../models/Message');
const RideHistory = require('../models/RideHistory');
const KarmaTransaction = require('../models/KarmaTransaction');
const { readStore, writeStore, generateId } = require('../utils/storage');
const { calculateFareSplit } = require('../utils/fareCalculator');
const { calculateNewKarma } = require('../utils/karmaCalculator');

// Helper to sanitize pool for public lobby vs private member view
function sanitizePoolForUser(pool, userId) {
  const isMember = (pool.participants || []).some(
    p => String(p.userId) === String(userId)
  );

  const participants = (pool.participants || []).map(p => {
    const isCurrent = String(p.userId) === String(userId);
    if (isMember || isCurrent) {
      // Full Find Me details visible only to fellow pool members
      return p;
    } else {
      // Public lobby view: only general tags, no private description or location
      return {
        userId: p.userId,
        name: p.name,
        profileImage: p.profileImage,
        joinedAt: p.joinedAt,
        status: p.status,
        findMe: {
          meetingLocation: 'Member only',
          appearanceTags: (p.findMe && p.findMe.appearanceTags) || [],
          customDescription: ''
        }
      };
    }
  });

  return {
    ...pool,
    isMember,
    participants
  };
}

// Create Pool
async function createPool(req, res) {
  try {
    const userId = req.user.id;
    const {
      routeId,
      pickupLocation,
      minutesUntilDeparture,
      capacity,
      maxCapacity,
      womenOnly,
      findMe,
      fareBuffer,
      direction
    } = req.body;

    if (!routeId || !pickupLocation) {
      return res.status(400).json({ error: 'Route ID and pickup location are required.' });
    }

    // Check user restriction
    if (req.user.restrictionUntil && new Date(req.user.restrictionUntil) > new Date()) {
      return res.status(403).json({
        error: `Your account is temporarily restricted until ${new Date(req.user.restrictionUntil).toLocaleTimeString()} due to low Karma.`
      });
    }

    // Check if user is already in an active/ongoing pool
    if (mongoose.connection.readyState === 1) {
      const activeMembership = await Pool.findOne({
        'participants.userId': userId,
        status: { $in: ['open', 'waiting', 'active', 'departed'] }
      });
      if (activeMembership) {
        return res.status(400).json({ error: 'You are already an active participant in an ongoing ride pool.' });
      }
    } else {
      const store = readStore();
      const activeMembership = (store.pools || []).find(p =>
        ['open', 'waiting', 'active', 'departed'].includes(p.status) &&
        (p.participants || []).some(m => String(m.userId) === String(userId))
      );
      if (activeMembership) {
        return res.status(400).json({ error: 'You are already an active participant in an ongoing ride pool.' });
      }
    }

    // Server-side Women-Only validation
    const isWomenOnly = Boolean(womenOnly);
    if (isWomenOnly) {
      if (req.user.gender !== 'female') {
        return res.status(403).json({
          error: 'Women-Only pools are exclusively available to verified female students.'
        });
      }
    }

    const departureMinutes = Number(minutesUntilDeparture) || 10;
    const departureTime = new Date(Date.now() + departureMinutes * 60 * 1000);
    const poolCapacity = Math.max(2, Math.min(4, Number(capacity || maxCapacity) || 4));

    // Initial participant details
    const initialParticipant = {
      userId,
      name: req.user.name,
      profileImage: req.user.profileImage || '',
      joinedAt: new Date(),
      status: 'joined',
      findMe: {
        meetingLocation: (findMe && findMe.meetingLocation) || 'Metro Exit',
        appearanceTags: (findMe && findMe.appearanceTags) || ['Pillar 45'],
        customDescription: (findMe && findMe.customDescription) || ''
      }
    };

    const buffer = Math.max(0, Number(fareBuffer) || 0);

    if (mongoose.connection.readyState === 1) {
      const route = await Route.findById(routeId);
      if (!route) return res.status(404).json({ error: 'Route not found.' });

      const baseFare = route.estimatedFare || 120;
      const fareSplit = calculateFareSplit(baseFare, 1, buffer);

      const pool = new Pool({
        routeId,
        creatorId: userId,
        participants: [initialParticipant],
        pickupLocation,
        departureTime,
        capacity: poolCapacity,
        maxCapacity: poolCapacity,
        womenOnly: isWomenOnly,
        direction: direction === 'from_campus' ? 'from_campus' : 'to_campus',
        fareBuffer: buffer,
        estimatedTotalFare: fareSplit.totalFare,
        estimatedFarePerPerson: fareSplit.estimatedFarePerPerson,
        status: 'open',
        expiresAt: new Date(departureTime.getTime() + 20 * 60 * 1000),
        feedbacks: []
      });
      await pool.save();

      // Create associated Chat room
      const chat = new Chat({
        poolId: pool._id,
        participants: [userId],
        status: 'active',
        expiresAt: pool.expiresAt
      });
      await chat.save();

      // System greeting message
      const welcomeMsg = new Message({
        chatId: chat._id,
        senderName: 'Beeline System',
        content: `Pool created for ${route.routeName}. Meet at ${initialParticipant.findMe.meetingLocation}. Share updates here!`,
        messageType: 'system'
      });
      await welcomeMsg.save();

      // Smart Corridor Notification: notify waiting subscribers
      try {
        const RouteSubscription = require('../models/RouteSubscription');
        const subs = await RouteSubscription.find({ routeId });
        const io = req.app.get('io');
        if (io && subs.length > 0) {
          const alertData = {
            routeId: String(routeId),
            routeName: route.routeName,
            poolId: String(pool._id),
            creatorName: req.user.name,
            departureTime: pool.departureTime
          };
          for (const sub of subs) {
            if (String(sub.userId) !== String(userId)) {
              io.to(`user_${sub.userId}`).emit('new_pool_available', alertData);
            }
          }
          io.to(`lobby_${routeId}`).emit('new_pool_available', alertData);
        }
        await RouteSubscription.deleteMany({ routeId });
      } catch (notifyErr) {
        console.warn('Corridor notification error:', notifyErr.message);
      }

      return res.status(201).json({
        pool: sanitizePoolForUser(pool.toObject(), userId),
        chatId: chat._id
      });
    } else {
      const store = readStore();
      const route = store.routes.find(r => String(r._id) === String(routeId));
      if (!route) return res.status(404).json({ error: 'Route not found.' });

      const baseFare = route.estimatedFare || 120;
      const fareSplit = calculateFareSplit(baseFare, 1, buffer);
      const poolId = generateId();
      const chatId = generateId();

      const newPool = {
        _id: poolId,
        routeId,
        creatorId: userId,
        participants: [initialParticipant],
        pickupLocation,
        departureTime: departureTime.toISOString(),
        capacity: poolCapacity,
        maxCapacity: poolCapacity,
        womenOnly: isWomenOnly,
        direction: direction === 'from_campus' ? 'from_campus' : 'to_campus',
        fareBuffer: buffer,
        estimatedTotalFare: fareSplit.totalFare,
        estimatedFarePerPerson: fareSplit.estimatedFarePerPerson,
        status: 'open',
        expiresAt: new Date(departureTime.getTime() + 20 * 60 * 1000).toISOString(),
        createdAt: new Date().toISOString(),
        feedbacks: []
      };

      const newChat = {
        _id: chatId,
        poolId,
        participants: [userId],
        status: 'active',
        expiresAt: newPool.expiresAt,
        createdAt: new Date().toISOString()
      };

      const welcomeMsg = {
        _id: generateId(),
        chatId,
        senderName: 'Beeline System',
        content: `Pool created for ${route.routeName}. Meet at ${initialParticipant.findMe.meetingLocation}. Share updates here!`,
        messageType: 'system',
        timestamp: new Date().toISOString()
      };

      store.pools.push(newPool);
      store.chats.push(newChat);
      store.messages.push(welcomeMsg);

      // Smart Corridor Notification for JSON store
      try {
        store.routeSubscriptions = store.routeSubscriptions || [];
        const subs = store.routeSubscriptions.filter(s => String(s.routeId) === String(routeId));
        const io = req.app.get('io');
        if (io && subs.length > 0) {
          const alertData = {
            routeId: String(routeId),
            routeName: route.routeName,
            poolId: String(poolId),
            creatorName: req.user.name,
            departureTime: newPool.departureTime
          };
          for (const sub of subs) {
            if (String(sub.userId) !== String(userId)) {
              io.to(`user_${sub.userId}`).emit('new_pool_available', alertData);
            }
          }
          io.to(`lobby_${routeId}`).emit('new_pool_available', alertData);
        }
        store.routeSubscriptions = store.routeSubscriptions.filter(s => String(s.routeId) !== String(routeId));
      } catch (notifyErr) {
        console.warn('Corridor notification error:', notifyErr.message);
      }

      writeStore(store);

      return res.status(201).json({
        pool: sanitizePoolForUser(newPool, userId),
        chatId
      });
    }
  } catch (error) {
    console.error('Error creating pool:', error);
    res.status(500).json({ error: 'Could not create ride pool.' });
  }
}

// Helper: build sharedRidesCount map for a requesting user against a list of co-rider userIds
async function buildSharedRidesMap(requestingUserId, coRiderUserIds) {
  if (!requestingUserId || !coRiderUserIds || coRiderUserIds.length === 0) return {};
  if (mongoose.connection.readyState !== 1) return {};
  try {
    // Find completed RideHistory poolIds for the requesting user
    const myHistory = await RideHistory.find({ userId: requestingUserId, status: 'completed' }).select('poolId');
    const myPoolIds = myHistory.map(h => String(h.poolId));
    if (myPoolIds.length === 0) return {};
    // For each co-rider, count how many of their completed rides share a poolId with mine
    const result = await RideHistory.aggregate([
      { $match: { userId: { $in: coRiderUserIds.map(id => new mongoose.Types.ObjectId(String(id))) }, status: 'completed', poolId: { $in: myHistory.map(h => h.poolId) } } },
      { $group: { _id: '$userId', count: { $sum: 1 } } }
    ]);
    const map = {};
    result.forEach(r => { map[String(r._id)] = r.count; });
    return map;
  } catch (e) {
    return {};
  }
}

// Get Pools by Route
async function getPoolsByRoute(req, res) {
  try {
    const { routeId } = req.params;
    const userId = req.user ? req.user.id : null;
    const userGender = req.user ? req.user.gender : null;
    const { womenOnly, direction } = req.query;

    if (mongoose.connection.readyState === 1) {
      let query = {
        routeId,
        status: { $in: ['open', 'waiting', 'full', 'active', 'departed'] }
      };

      // Direction filter
      if (direction === 'from_campus') query.direction = 'from_campus';
      else if (direction === 'to_campus') query.direction = { $in: ['to_campus', null, undefined] };

      // Server-side Women-Only filtering
      if (womenOnly === 'true') {
        if (userGender !== 'female') {
          return res.status(403).json({ error: 'Access to Women-Only pools is restricted to verified female students.' });
        }
        query.womenOnly = true;
      } else {
        if (userGender !== 'female') {
          query.womenOnly = false;
        }
      }

      const pools = await Pool.find(query).sort({ departureTime: 1 });
      const sanitized = pools.map(p => sanitizePoolForUser(p.toObject(), userId));

      // Attach sharedRidesCount map for trust badges
      const allCoRiderIds = [...new Set(sanitized.flatMap(p => (p.participants || []).map(m => String(m.userId)).filter(id => id !== String(userId))))];
      const sharedRidesMap = await buildSharedRidesMap(userId, allCoRiderIds);

      return res.json({ pools: sanitized, sharedRidesWith: sharedRidesMap });
    } else {
      const store = readStore();
      let pools = (store.pools || []).filter(p =>
        String(p.routeId) === String(routeId) &&
        ['open', 'waiting', 'full', 'active', 'departed'].includes(p.status)
      );

      if (direction === 'from_campus') pools = pools.filter(p => p.direction === 'from_campus');
      else if (direction === 'to_campus') pools = pools.filter(p => !p.direction || p.direction === 'to_campus');

      if (womenOnly === 'true') {
        if (userGender !== 'female') {
          return res.status(403).json({ error: 'Access to Women-Only pools is restricted to verified female students.' });
        }
        pools = pools.filter(p => p.womenOnly === true);
      } else {
        if (userGender !== 'female') {
          pools = pools.filter(p => !p.womenOnly);
        }
      }

      pools.sort((a, b) => new Date(a.departureTime) - new Date(b.departureTime));
      const sanitized = pools.map(p => sanitizePoolForUser(p, userId));
      return res.json({ pools: sanitized, sharedRidesWith: {} });
    }
  } catch (error) {
    console.error('Error fetching pools:', error);
    res.status(500).json({ error: 'Failed to retrieve pools for this route.' });
  }
}

// Get Pool by ID
async function getPoolById(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user ? req.user.id : null;

    if (mongoose.connection.readyState === 1) {
      const pool = await Pool.findById(id).populate('routeId');
      if (!pool) return res.status(404).json({ error: 'Pool not found.' });

      // Privacy check for womenOnly
      if (pool.womenOnly && req.user && req.user.gender !== 'female') {
        return res.status(403).json({ error: 'Access restricted to verified female students.' });
      }

      const sanitized = sanitizePoolForUser(pool.toObject(), userId);
      const coRiderIds = (sanitized.participants || []).map(p => String(p.userId)).filter(id => id !== String(userId));
      const sharedRidesMap = await buildSharedRidesMap(userId, coRiderIds);
      return res.json({ pool: sanitized, sharedRidesWith: sharedRidesMap });
    } else {
      const store = readStore();
      const pool = store.pools.find(p => String(p._id) === String(id));
      if (!pool) return res.status(404).json({ error: 'Pool not found.' });

      const route = store.routes.find(r => String(r._id) === String(pool.routeId));
      const poolWithRoute = { ...pool, routeId: route || pool.routeId };

      if (pool.womenOnly && req.user && req.user.gender !== 'female') {
        return res.status(403).json({ error: 'Access restricted to verified female students.' });
      }

      return res.json({ pool: sanitizePoolForUser(poolWithRoute, userId), sharedRidesWith: {} });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve pool details.' });
  }
}

// Join Pool - Atomic Concurrency Safe
async function joinPool(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { findMe } = req.body;

    // Check restriction
    if (req.user.restrictionUntil && new Date(req.user.restrictionUntil) > new Date()) {
      return res.status(403).json({
        error: `Your account is temporarily restricted until ${new Date(req.user.restrictionUntil).toLocaleTimeString()} due to low Karma.`
      });
    }

    const newParticipant = {
      userId,
      name: req.user.name,
      profileImage: req.user.profileImage || '',
      joinedAt: new Date(),
      status: 'joined',
      findMe: {
        meetingLocation: (findMe && findMe.meetingLocation) || 'Metro Exit',
        appearanceTags: (findMe && findMe.appearanceTags) || ['Blue Backpack'],
        customDescription: (findMe && findMe.customDescription) || ''
      }
    };

    if (mongoose.connection.readyState === 1) {
      // 1. Prevent joining if already active in another open or departed pool
      const activeOtherPool = await Pool.findOne({
        _id: { $ne: id },
        'participants.userId': userId,
        status: { $in: ['open', 'waiting', 'active', 'departed'] }
      });
      if (activeOtherPool) {
        return res.status(400).json({ error: 'You are already an active participant in another ongoing ride pool.' });
      }

      // 2. Women-only guard: verify beforehand
      const targetPool = await Pool.findById(id);
      if (!targetPool) return res.status(404).json({ error: 'Pool not found.' });

      if (targetPool.womenOnly && req.user.gender !== 'female') {
        return res.status(403).json({ error: 'This pool is exclusively for verified female students.' });
      }

      if (['completed', 'cancelled', 'expired'].includes(targetPool.status)) {
        return res.status(400).json({ error: `Cannot join pool. It is already ${targetPool.status}.` });
      }

      // 3. Atomic Seat Reservation using findOneAndUpdate
      const updatedPool = await Pool.findOneAndUpdate(
        {
          _id: id,
          status: { $in: ['open', 'waiting', 'active'] },
          'participants.userId': { $ne: userId },
          $expr: {
            $lt: [
              { $size: '$participants' },
              { $ifNull: ['$maxCapacity', '$capacity', 4] }
            ]
          }
        },
        {
          $push: { participants: newParticipant }
        },
        { new: true }
      );

      if (!updatedPool) {
        return res.status(400).json({ error: 'Pool is full, closed, or you are already a member.' });
      }

      // If capacity reached, mark full
      const effectiveCap = updatedPool.maxCapacity || updatedPool.capacity || 4;
      if (updatedPool.participants.length >= effectiveCap) {
        updatedPool.status = 'full';
      }

      // Recalculate fare split
      const fareSplit = calculateFareSplit(updatedPool.estimatedTotalFare, updatedPool.participants.length);
      updatedPool.estimatedFarePerPerson = fareSplit.estimatedFarePerPerson;
      await updatedPool.save();

      // Add to Chat participants & system message
      const chat = await Chat.findOne({ poolId: updatedPool._id });
      if (chat && !chat.participants.includes(userId)) {
        chat.participants.push(userId);
        await chat.save();

        const joinMsg = new Message({
          chatId: chat._id,
          senderName: 'Beeline System',
          content: `${req.user.name} joined the pool. Fare is now ₹${fareSplit.estimatedFarePerPerson}/person.`,
          messageType: 'system'
        });
        await joinMsg.save();
      }

      return res.json({
        message: 'Successfully joined ride pool!',
        pool: sanitizePoolForUser(updatedPool.toObject(), userId),
        chatId: chat ? chat._id : null
      });
    } else {
      // JSON Store Fallback branch
      const store = readStore();
      const activeOther = (store.pools || []).find(p =>
        String(p._id) !== String(id) &&
        ['open', 'waiting', 'active', 'departed'].includes(p.status) &&
        (p.participants || []).some(m => String(m.userId) === String(userId))
      );
      if (activeOther) {
        return res.status(400).json({ error: 'You are already an active participant in another ongoing ride pool.' });
      }

      const pool = store.pools.find(p => String(p._id) === String(id));
      if (!pool) return res.status(404).json({ error: 'Pool not found.' });

      if (['completed', 'cancelled', 'expired'].includes(pool.status)) {
        return res.status(400).json({ error: `Cannot join pool. It is already ${pool.status}.` });
      }

      if (pool.womenOnly && req.user.gender !== 'female') {
        return res.status(403).json({ error: 'This pool is exclusively for verified female students.' });
      }

      const alreadyJoined = (pool.participants || []).some(p => String(p.userId) === String(userId));
      if (alreadyJoined) {
        return res.status(400).json({ error: 'You are already a member of this pool.' });
      }

      const effectiveCap = pool.maxCapacity || pool.capacity || 4;
      if (pool.participants.length >= effectiveCap) {
        return res.status(400).json({ error: 'This pool is already at full capacity.' });
      }

      pool.participants.push(newParticipant);
      if (pool.participants.length >= effectiveCap) {
        pool.status = 'full';
      }

      const fareSplit = calculateFareSplit(pool.estimatedTotalFare, pool.participants.length);
      pool.estimatedFarePerPerson = fareSplit.estimatedFarePerPerson;

      const chat = store.chats.find(c => String(c.poolId) === String(pool._id));
      if (chat && !chat.participants.includes(userId)) {
        chat.participants.push(userId);
        store.messages.push({
          _id: generateId(),
          chatId: chat._id,
          senderName: 'Beeline System',
          content: `${req.user.name} joined the pool. Fare is now ₹${fareSplit.estimatedFarePerPerson}/person.`,
          messageType: 'system',
          timestamp: new Date().toISOString()
        });
      }

      writeStore(store);

      return res.json({
        message: 'Successfully joined ride pool!',
        pool: sanitizePoolForUser(pool, userId),
        chatId: chat ? chat._id : null
      });
    }
  } catch (error) {
    console.error('Error joining pool:', error);
    res.status(500).json({ error: 'Failed to join pool.' });
  }
}

// Leave Pool
async function leavePool(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    if (mongoose.connection.readyState === 1) {
      const pool = await Pool.findById(id);
      if (!pool) return res.status(404).json({ error: 'Pool not found.' });

      pool.participants = pool.participants.filter(p => String(p.userId) !== String(userId));

      if (pool.participants.length === 0) {
        pool.status = 'cancelled';
      } else {
        if (pool.status === 'full') pool.status = 'open';
        const fareSplit = calculateFareSplit(pool.estimatedTotalFare, pool.participants.length);
        pool.estimatedFarePerPerson = fareSplit.estimatedFarePerPerson;
      }
      await pool.save();

      // System message in Chat
      const chat = await Chat.findOne({ poolId: pool._id });
      if (chat) {
        const leaveMsg = new Message({
          chatId: chat._id,
          senderName: 'Beeline System',
          content: `${req.user.name} left the pool.`,
          messageType: 'system'
        });
        await leaveMsg.save();
      }

      return res.json({
        message: 'Left pool successfully.',
        pool: sanitizePoolForUser(pool.toObject(), userId)
      });
    } else {
      const store = readStore();
      const pool = store.pools.find(p => String(p._id) === String(id));
      if (!pool) return res.status(404).json({ error: 'Pool not found.' });

      pool.participants = (pool.participants || []).filter(p => String(p.userId) !== String(userId));

      if (pool.participants.length === 0) {
        pool.status = 'cancelled';
      } else {
        if (pool.status === 'full') pool.status = 'open';
        const fareSplit = calculateFareSplit(pool.estimatedTotalFare, pool.participants.length);
        pool.estimatedFarePerPerson = fareSplit.estimatedFarePerPerson;
      }

      const chat = store.chats.find(c => String(c.poolId) === String(pool._id));
      if (chat) {
        store.messages.push({
          _id: generateId(),
          chatId: chat._id,
          senderName: 'Beeline System',
          content: `${req.user.name} left the pool.`,
          messageType: 'system',
          timestamp: new Date().toISOString()
        });
      }

      writeStore(store);

      return res.json({
        message: 'Left pool successfully.',
        pool: sanitizePoolForUser(pool, userId)
      });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to leave pool.' });
  }
}

// Update Find Me appearance details
async function updateFindMe(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { meetingLocation, appearanceTags, customDescription } = req.body;

    if (mongoose.connection.readyState === 1) {
      const pool = await Pool.findById(id);
      if (!pool) return res.status(404).json({ error: 'Pool not found.' });

      const participant = pool.participants.find(p => String(p.userId) === String(userId));
      if (!participant) {
        return res.status(403).json({ error: 'You are not a participant in this pool.' });
      }

      if (meetingLocation !== undefined) participant.findMe.meetingLocation = meetingLocation;
      if (appearanceTags !== undefined) participant.findMe.appearanceTags = appearanceTags;
      if (customDescription !== undefined) participant.findMe.customDescription = customDescription;

      await pool.save();

      return res.json({
        message: 'Find Me details updated.',
        findMe: participant.findMe
      });
    } else {
      const store = readStore();
      const pool = store.pools.find(p => String(p._id) === String(id));
      if (!pool) return res.status(404).json({ error: 'Pool not found.' });

      const participant = (pool.participants || []).find(p => String(p.userId) === String(userId));
      if (!participant) {
        return res.status(403).json({ error: 'You are not a participant in this pool.' });
      }

      if (!participant.findMe) participant.findMe = {};
      if (meetingLocation !== undefined) participant.findMe.meetingLocation = meetingLocation;
      if (appearanceTags !== undefined) participant.findMe.appearanceTags = appearanceTags;
      if (customDescription !== undefined) participant.findMe.customDescription = customDescription;

      writeStore(store);

      return res.json({
        message: 'Find Me details updated.',
        findMe: participant.findMe
      });
    }
  } catch (error) {
    res.status(500).json({ error: 'Could not update Find Me details.' });
  }
}

// Reusable Atomic Pool Completion Engine (used by API endpoint and background worker)
async function executePoolCompletion(poolId) {
  if (mongoose.connection.readyState === 1) {
    const runInTransaction = async (workFn) => {
      let session = null;
      try {
        session = await mongoose.startSession();
        let result;
        await session.withTransaction(async () => {
          result = await workFn(session);
        });
        return result;
      } catch (err) {
        // Fallback for standalone MongoDB environments without replica sets
        if (err.message && (err.message.includes('replica set') || err.message.includes('Transaction numbers'))) {
          return await workFn(null);
        }
        throw err;
      } finally {
        if (session) {
          await session.endSession();
        }
      }
    };

    return await runInTransaction(async (session) => {
      const poolQuery = Pool.findById(poolId).populate('routeId');
      if (session) poolQuery.session(session);
      const pool = await poolQuery;
      if (!pool) {
        const err = new Error('Pool not found.');
        err.statusCode = 404;
        throw err;
      }

      if (pool.status === 'completed') {
        const err = new Error('This ride has already been confirmed and completed.');
        err.statusCode = 400;
        throw err;
      }

      // 1. Wipe sensitive findMe fields for passenger privacy
      (pool.participants || []).forEach(p => {
        p.findMe = {
          meetingLocation: null,
          customDescription: null,
          appearanceTags: []
        };
      });
      pool.status = 'completed';
      pool.completedAt = new Date();
      await pool.save({ session });

      // 2. Close linked Chat and set message TTL purge to 24h
      const chatQuery = Chat.findOne({ poolId: pool._id });
      if (session) chatQuery.session(session);
      const chat = await chatQuery;
      if (chat) {
        chat.status = 'completed';
        chat.completedAt = new Date();
        await chat.save({ session });

        const messageExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);
        await Message.updateMany(
          { chatId: chat._id },
          { $set: { expiresAt: messageExpiry } },
          { session }
        );
      }

      const routeName = pool.routeId ? pool.routeId.routeName : 'Campus Shared Route';
      const fareSplit = calculateFareSplit(pool.estimatedTotalFare, pool.participants.length);

      // 3. Process karma rewards and ride history records
      for (const p of pool.participants) {
        const userQuery = User.findById(p.userId);
        if (session) userQuery.session(session);
        const pUser = await userQuery;
        if (pUser) {
          const karmaUpdate = calculateNewKarma(pUser.karmaScore, 0.2);
          pUser.karmaScore = karmaUpdate.newScore;
          pUser.totalRides = (pUser.totalRides || 0) + 1;
          pUser.totalSavings = (pUser.totalSavings || 0) + fareSplit.estimatedSaving;
          await pUser.save({ session });

          const karmaTx = new KarmaTransaction({
            userId: p.userId,
            poolId: pool._id,
            transactionType: 'ride_completed',
            pointsChange: 0.2,
            reason: `Successfully completed shared ride on ${routeName}`
          });
          await karmaTx.save({ session });

          const history = new RideHistory({
            userId: p.userId,
            routeId: pool.routeId._id || pool.routeId,
            routeName,
            poolId: pool._id,
            participants: pool.participants.map(part => ({
              userId: part.userId,
              name: part.name,
              profileImage: part.profileImage
            })),
            estimatedTotalFare: pool.estimatedTotalFare,
            estimatedIndividualFare: fareSplit.estimatedFarePerPerson,
            estimatedIndividualSaving: fareSplit.estimatedSaving,
            status: 'completed',
            completedAt: new Date()
          });
          await history.save({ session });
        }
      }

      return { pool, fareSplit, routeName, chat };
    });
  } else {
    // JSON Store Fallback Branch
    const store = readStore();
    const pool = store.pools.find(p => String(p._id) === String(poolId));
    if (!pool) {
      const err = new Error('Pool not found.');
      err.statusCode = 404;
      throw err;
    }

    if (pool.status === 'completed') {
      const err = new Error('This ride has already been confirmed and completed.');
      err.statusCode = 400;
      throw err;
    }

    // Wipe sensitive findMe
    (pool.participants || []).forEach(p => {
      p.findMe = {
        meetingLocation: null,
        customDescription: null,
        appearanceTags: []
      };
    });
    pool.status = 'completed';
    pool.completedAt = new Date().toISOString();

    const route = store.routes.find(r => String(r._id) === String(pool.routeId));
    const routeName = route ? route.routeName : 'Campus Shared Route';
    const fareSplit = calculateFareSplit(pool.estimatedTotalFare, pool.participants.length);

    // Update chat and set message 24h expiration
    const chat = store.chats.find(c => String(c.poolId) === String(pool._id));
    if (chat) {
      chat.status = 'completed';
      chat.completedAt = new Date().toISOString();
      const messageExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      (store.messages || []).forEach(m => {
        if (String(m.chatId) === String(chat._id)) {
          m.expiresAt = messageExpiry;
        }
      });
    }

    for (const p of pool.participants) {
      const pUser = store.users.find(u => String(u._id) === String(p.userId));
      if (pUser) {
        const karmaUpdate = calculateNewKarma(pUser.karmaScore, 0.2);
        pUser.karmaScore = karmaUpdate.newScore;
        pUser.totalRides = (pUser.totalRides || 0) + 1;
        pUser.totalSavings = (pUser.totalSavings || 0) + fareSplit.estimatedSaving;

        store.karmaTransactions.push({
          _id: generateId(),
          userId: p.userId,
          poolId: pool._id,
          transactionType: 'ride_completed',
          pointsChange: 0.2,
          reason: `Successfully completed shared ride on ${routeName}`,
          status: 'approved',
          createdAt: new Date().toISOString()
        });

        store.rideHistories.push({
          _id: generateId(),
          userId: p.userId,
          routeId: pool.routeId,
          routeName,
          poolId: pool._id,
          participants: pool.participants.map(part => ({
            userId: part.userId,
            name: part.name,
            profileImage: part.profileImage
          })),
          estimatedTotalFare: pool.estimatedTotalFare,
          estimatedIndividualFare: fareSplit.estimatedFarePerPerson,
          estimatedIndividualSaving: fareSplit.estimatedSaving,
          status: 'completed',
          completedAt: new Date().toISOString()
        });
      }
    }

    writeStore(store);
    return { pool, fareSplit, routeName, chat };
  }
}

// Complete Ride & Confirm Meetup Endpoint
async function completePool(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const result = await executePoolCompletion(id);

    return res.json({
      message: 'Ride successfully completed! Karma increased and savings recorded.',
      pool: sanitizePoolForUser(result.pool.toObject ? result.pool.toObject() : result.pool, userId),
      fareSplit: result.fareSplit
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('Error completing pool:', error);
    res.status(500).json({ error: 'Failed to complete ride.' });
  }
}

// Cancel Pool
async function cancelPool(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    if (mongoose.connection.readyState === 1) {
      const pool = await Pool.findById(id);
      if (!pool) return res.status(404).json({ error: 'Pool not found.' });

      if (String(pool.creatorId) !== String(userId)) {
        return res.status(403).json({ error: 'Only the pool creator can cancel the entire pool.' });
      }

      pool.status = 'cancelled';
      await pool.save();

      const chat = await Chat.findOne({ poolId: pool._id });
      if (chat) {
        chat.status = 'expired';
        await chat.save();
      }

      return res.json({ message: 'Ride pool cancelled.' });
    } else {
      const store = readStore();
      const pool = store.pools.find(p => String(p._id) === String(id));
      if (!pool) return res.status(404).json({ error: 'Pool not found.' });

      if (String(pool.creatorId) !== String(userId)) {
        return res.status(403).json({ error: 'Only the pool creator can cancel the entire pool.' });
      }

      pool.status = 'cancelled';
      const chat = store.chats.find(c => String(c.poolId) === String(pool._id));
      if (chat) chat.status = 'expired';
      writeStore(store);

      return res.json({ message: 'Ride pool cancelled.' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to cancel pool.' });
  }
}

// Peer-to-Peer Post-Ride Karma Feedback
async function submitPoolFeedback(req, res) {
  try {
    const { id } = req.params;
    const reviewerId = req.user.id;
    const { targetUserId, rating } = req.body;

    if (!targetUserId || !rating) {
      return res.status(400).json({ error: 'targetUserId and rating are required.' });
    }
    if (!['on_time', 'no_show'].includes(rating)) {
      return res.status(400).json({ error: "Rating must be either 'on_time' or 'no_show'." });
    }
    if (String(reviewerId) === String(targetUserId)) {
      return res.status(400).json({ error: 'You cannot submit feedback for yourself.' });
    }

    if (mongoose.connection.readyState === 1) {
      const pool = await Pool.findById(id);
      if (!pool) return res.status(404).json({ error: 'Pool not found.' });

      if (pool.status !== 'completed') {
        return res.status(400).json({ error: 'Feedback can only be submitted for completed rides.' });
      }

      // Check 2-hour feedback window
      const completedTime = pool.completedAt || pool.updatedAt;
      if (completedTime && (Date.now() - new Date(completedTime).getTime() > 2 * 60 * 60 * 1000)) {
        return res.status(400).json({ error: 'Feedback window has closed (must be submitted within 2 hours of ride completion).' });
      }

      // Verify reviewer and target are both participants in this pool
      const isReviewerMember = (pool.participants || []).some(p => String(p.userId) === String(reviewerId));
      if (!isReviewerMember) {
        return res.status(403).json({ error: 'You must be a participant in this pool to submit feedback.' });
      }
      const isTargetMember = (pool.participants || []).some(p => String(p.userId) === String(targetUserId));
      if (!isTargetMember) {
        return res.status(400).json({ error: 'Target user was not a participant in this pool.' });
      }

      // Prevent duplicate feedback
      if (!pool.feedbacks) pool.feedbacks = [];
      const alreadySubmitted = pool.feedbacks.some(
        f => String(f.reviewerId) === String(reviewerId) && String(f.targetUserId) === String(targetUserId)
      );
      if (alreadySubmitted) {
        return res.status(400).json({ error: 'You have already submitted feedback for this co-rider.' });
      }

      const targetUser = await User.findById(targetUserId);
      if (!targetUser) return res.status(404).json({ error: 'Target student not found.' });

      pool.feedbacks.push({
        reviewerId,
        targetUserId,
        rating,
        createdAt: new Date()
      });
      await pool.save();

      if (rating === 'on_time') {
        const karmaUpdate = calculateNewKarma(targetUser.karmaScore, 0.1);
        targetUser.karmaScore = karmaUpdate.newScore;
        await targetUser.save();

        const tx = new KarmaTransaction({
          userId: targetUserId,
          poolId: pool._id,
          reportedBy: reviewerId,
          transactionType: 'on_time',
          pointsChange: 0.1,
          reason: 'Punctuality bonus awarded by co-rider'
        });
        await tx.save();

        return res.json({
          message: 'Punctuality feedback recorded. Co-rider awarded +0.1 Karma!',
          rating: 'on_time',
          pointsChange: 0.1,
          newKarmaScore: karmaUpdate.newScore
        });
      } else if (rating === 'no_show') {
        const totalRiders = pool.participants.length;
        const noShowFlags = pool.feedbacks.filter(
          f => String(f.targetUserId) === String(targetUserId) && f.rating === 'no_show'
        ).length;

        // In pools with 3+ riders, require at least 2 distinct co-riders to flag no_show
        if (totalRiders >= 3 && noShowFlags < 2) {
          return res.json({
            message: 'No-show report recorded. Awaiting confirmation from another co-rider before penalty is applied.',
            rating: 'no_show',
            penaltyApplied: false
          });
        }

        const karmaUpdate = calculateNewKarma(targetUser.karmaScore, -0.5);
        targetUser.karmaScore = karmaUpdate.newScore;
        if (karmaUpdate.restrictionUntil) {
          targetUser.restrictionUntil = karmaUpdate.restrictionUntil;
        }
        await targetUser.save();

        const tx = new KarmaTransaction({
          userId: targetUserId,
          poolId: pool._id,
          reportedBy: reviewerId,
          transactionType: 'no_show',
          pointsChange: -0.5,
          reason: 'No-show penalty confirmed by co-rider(s)'
        });
        await tx.save();

        return res.json({
          message: 'No-show penalty applied (-0.5 Karma).',
          rating: 'no_show',
          penaltyApplied: true,
          newKarmaScore: karmaUpdate.newScore
        });
      }
    } else {
      // JSON Store Fallback Branch
      const store = readStore();
      const pool = store.pools.find(p => String(p._id) === String(id));
      if (!pool) return res.status(404).json({ error: 'Pool not found.' });

      if (pool.status !== 'completed') {
        return res.status(400).json({ error: 'Feedback can only be submitted for completed rides.' });
      }

      const completedTime = pool.completedAt || pool.updatedAt || pool.createdAt;
      if (completedTime && (Date.now() - new Date(completedTime).getTime() > 2 * 60 * 60 * 1000)) {
        return res.status(400).json({ error: 'Feedback window has closed (must be submitted within 2 hours of ride completion).' });
      }

      const isReviewerMember = (pool.participants || []).some(p => String(p.userId) === String(reviewerId));
      if (!isReviewerMember) {
        return res.status(403).json({ error: 'You must be a participant in this pool to submit feedback.' });
      }
      const isTargetMember = (pool.participants || []).some(p => String(p.userId) === String(targetUserId));
      if (!isTargetMember) {
        return res.status(400).json({ error: 'Target user was not a participant in this pool.' });
      }

      if (!pool.feedbacks) pool.feedbacks = [];
      const alreadySubmitted = pool.feedbacks.some(
        f => String(f.reviewerId) === String(reviewerId) && String(f.targetUserId) === String(targetUserId)
      );
      if (alreadySubmitted) {
        return res.status(400).json({ error: 'You have already submitted feedback for this co-rider.' });
      }

      const targetUser = store.users.find(u => String(u._id) === String(targetUserId));
      if (!targetUser) return res.status(404).json({ error: 'Target student not found.' });

      pool.feedbacks.push({
        reviewerId,
        targetUserId,
        rating,
        createdAt: new Date().toISOString()
      });

      if (rating === 'on_time') {
        const karmaUpdate = calculateNewKarma(targetUser.karmaScore, 0.1);
        targetUser.karmaScore = karmaUpdate.newScore;
        store.karmaTransactions.push({
          _id: generateId(),
          userId: targetUserId,
          poolId: pool._id,
          reportedBy: reviewerId,
          transactionType: 'on_time',
          pointsChange: 0.1,
          reason: 'Punctuality bonus awarded by co-rider',
          status: 'approved',
          createdAt: new Date().toISOString()
        });
        writeStore(store);

        return res.json({
          message: 'Punctuality feedback recorded. Co-rider awarded +0.1 Karma!',
          rating: 'on_time',
          pointsChange: 0.1,
          newKarmaScore: karmaUpdate.newScore
        });
      } else if (rating === 'no_show') {
        const totalRiders = pool.participants.length;
        const noShowFlags = pool.feedbacks.filter(
          f => String(f.targetUserId) === String(targetUserId) && f.rating === 'no_show'
        ).length;

        if (totalRiders >= 3 && noShowFlags < 2) {
          writeStore(store);
          return res.json({
            message: 'No-show report recorded. Awaiting confirmation from another co-rider before penalty is applied.',
            rating: 'no_show',
            penaltyApplied: false
          });
        }

        const karmaUpdate = calculateNewKarma(targetUser.karmaScore, -0.5);
        targetUser.karmaScore = karmaUpdate.newScore;
        if (karmaUpdate.restrictionUntil) {
          targetUser.restrictionUntil = karmaUpdate.restrictionUntil;
        }
        store.karmaTransactions.push({
          _id: generateId(),
          userId: targetUserId,
          poolId: pool._id,
          reportedBy: reviewerId,
          transactionType: 'no_show',
          pointsChange: -0.5,
          reason: 'No-show penalty confirmed by co-rider(s)',
          status: 'approved',
          createdAt: new Date().toISOString()
        });
        writeStore(store);

        return res.json({
          message: 'No-show penalty applied (-0.5 Karma).',
          rating: 'no_show',
          penaltyApplied: true,
          newKarmaScore: karmaUpdate.newScore
        });
      }
    }
  } catch (error) {
    console.error('Error submitting feedback:', error);
    res.status(500).json({ error: 'Failed to submit feedback.' });
  }
}

module.exports = {
  createPool,
  getPoolsByRoute,
  getPoolById,
  joinPool,
  leavePool,
  updateFindMe,
  completePool,
  cancelPool,
  executePoolCompletion,
  submitPoolFeedback
};
