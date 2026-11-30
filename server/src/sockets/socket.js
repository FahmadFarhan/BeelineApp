const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../middleware/authMiddleware');

// Transient in-memory lobby and online presence
// Note: Kept in process memory for demonstration; single-instance architecture
const activeLobbyUsers = new Map(); // routeId -> Set of { socketId, userId, name }

let ioInstance = null;

function getIO() {
  return ioInstance;
}

function initSockets(io) {
  ioInstance = io;
  io.use((socket, next) => {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (token) {
      try {
        const decoded = jwt.verify(token, JWT_SECRET);
        socket.userId = decoded.userId;
        socket.userRole = decoded.role || 'student';
      } catch (err) {
        // Allow connection with unverified socket, but tag as guest
      }
    }
    next();
  });

  io.on('connection', (socket) => {
    // Automatically join personal user alert room if authenticated
    if (socket.userId) {
      socket.join(`user_${socket.userId}`);
    }

    // Auto-join admin room for admin-role sockets
    if (socket.userRole === 'admin') {
      socket.join('admin_room');
    }

    // Allow client to explicitly register user room (e.g. after login)
    socket.on('register_user', ({ userId }) => {
      const uid = userId || socket.userId;
      if (uid) {
        socket.userId = uid;
        socket.join(`user_${uid}`);
      }
    });
    // Join Route Lobby
    socket.on('join_lobby', ({ routeId, studentName }) => {
      if (!routeId) return;
      const room = `lobby_${routeId}`;
      socket.join(room);
      socket.currentRouteId = routeId;

      if (!activeLobbyUsers.has(routeId)) {
        activeLobbyUsers.set(routeId, new Map());
      }
      activeLobbyUsers.get(routeId).set(socket.id, {
        userId: socket.userId || 'guest',
        name: studentName || 'BMSCE Student'
      });

      const onlineCount = activeLobbyUsers.get(routeId).size;
      io.to(room).emit('lobby_updated', {
        routeId,
        onlineCount,
        message: `${studentName || 'A student'} joined the lobby.`
      });
    });

    // Leave Route Lobby
    socket.on('leave_lobby', ({ routeId }) => {
      if (!routeId) return;
      const room = `lobby_${routeId}`;
      socket.leave(room);

      if (activeLobbyUsers.has(routeId)) {
        activeLobbyUsers.get(routeId).delete(socket.id);
        const onlineCount = activeLobbyUsers.get(routeId).size;
        io.to(room).emit('lobby_updated', { routeId, onlineCount });
      }
    });

    // Join Pool Room
    socket.on('join_pool_room', ({ poolId, studentName }) => {
      if (!poolId) return;
      const room = `pool_${poolId}`;
      socket.join(room);
      io.to(room).emit('user_joined', {
        poolId,
        studentName: studentName || 'Student',
        timestamp: new Date().toISOString()
      });
    });

    // Leave Pool Room
    socket.on('leave_pool_room', ({ poolId, studentName }) => {
      if (!poolId) return;
      const room = `pool_${poolId}`;
      socket.leave(room);
      io.to(room).emit('user_left', {
        poolId,
        studentName: studentName || 'Student',
        timestamp: new Date().toISOString()
      });
    });

    // Live Message Broadcast
    socket.on('send_message', (messageData) => {
      if (!messageData || !messageData.poolId) return;
      const room = `pool_${messageData.poolId}`;
      io.to(room).emit('new_message', messageData);
    });

    // Live Pool Status Update (members joined, countdown updated, fare changed)
    socket.on('pool_updated', (poolData) => {
      if (!poolData) return;
      if (poolData._id) {
        io.to(`pool_${poolData._id}`).emit('pool_updated', poolData);
      }
      if (poolData.routeId) {
        const routeId = typeof poolData.routeId === 'object' ? poolData.routeId._id : poolData.routeId;
        io.to(`lobby_${routeId}`).emit('pool_updated', poolData);
      }
    });

    // Departure countdown update
    socket.on('departure_updated', ({ poolId, remainingSeconds, departureTime }) => {
      if (!poolId) return;
      io.to(`pool_${poolId}`).emit('departure_updated', { poolId, remainingSeconds, departureTime });
    });

    // SOS Emergency Alert Broadcast
    socket.on('sos_alert_created', (alertData) => {
      if (!alertData) return;
      if (alertData.poolId) {
        io.to(`pool_${alertData.poolId}`).emit('sos_alert_created', alertData);
      }
    });

    // Real-Time Typing Indicators (in-memory, broadcast without DB touch)
    socket.on('typing_start', ({ poolId, userName }) => {
      if (!poolId) return;
      socket.to(`pool_${poolId}`).emit('typing_start', {
        userId: socket.userId || 'guest',
        userName: userName || 'Student'
      });
    });

    socket.on('typing_stop', ({ poolId }) => {
      if (!poolId) return;
      socket.to(`pool_${poolId}`).emit('typing_stop', {
        userId: socket.userId || 'guest'
      });
    });

    // Ephemeral Arrival Ping — no DB write, relay to pool room
    socket.on('participant_ping', ({ poolId, userId, status }) => {
      if (!poolId || !status) return;
      socket.to(`pool_${poolId}`).emit('participant_ping', {
        userId: userId || socket.userId || 'guest',
        status
      });
    });

    // Disconnect cleanup
    socket.on('disconnect', () => {
      if (socket.currentRouteId && activeLobbyUsers.has(socket.currentRouteId)) {
        activeLobbyUsers.get(socket.currentRouteId).delete(socket.id);
        const onlineCount = activeLobbyUsers.get(socket.currentRouteId).size;
        io.to(`lobby_${socket.currentRouteId}`).emit('lobby_updated', {
          routeId: socket.currentRouteId,
          onlineCount
        });
      }
    });
  });
}

module.exports = {
  initSockets,
  getIO
};
