const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');

// Load environment variables
dotenv.config({ path: path.join(__dirname, '.env') });

const { connectDB, getDbStatus } = require('./src/config/db');
const { initSockets } = require('./src/sockets/socket');
const { startPoolLifecycleWorker } = require('./src/workers/poolLifecycleWorker');
const errorMiddleware = require('./src/middleware/errorMiddleware');
const seedData = require('./src/seed');

// Import Route handlers
const authRoutes = require('./src/routes/authRoutes');
const routeRoutes = require('./src/routes/routeRoutes');
const poolRoutes = require('./src/routes/poolRoutes');
const chatRoutes = require('./src/routes/chatRoutes');
const userRoutes = require('./src/routes/userRoutes');
const safetyRoutes = require('./src/routes/safetyRoutes');
const fareRoutes = require('./src/routes/fareRoutes');
const adminRoutes = require('./src/routes/adminRoutes');

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL ? process.env.CLIENT_URL.replace(/\/+$/, '') : '';

const corsOptions = {
  origin: CLIENT_URL ? [CLIENT_URL, 'http://localhost:5173'] : '*',
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  credentials: true
};

// Socket.io setup with CORS for production client + local network access
const io = new Server(server, {
  cors: corsOptions
});
app.set('io', io);

// Middleware
app.use(cors(corsOptions));
app.use(express.json());

// Request logging for debugging
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);
  next();
});

// Health check endpoint with architecture telemetry
app.get('/api/health', async (req, res) => {
  try {
    const mongoose = require('mongoose');
    const isMongoConnected = mongoose.connection.readyState === 1;
    let activePoolsCount = 0;

    if (isMongoConnected) {
      const Pool = require('./src/models/Pool');
      activePoolsCount = await Pool.countDocuments({
        status: { $in: ['open', 'waiting', 'active', 'departed'] }
      });
    } else {
      const { readStore } = require('./src/utils/storage');
      const store = readStore();
      activePoolsCount = (store.pools || []).filter(p =>
        ['open', 'waiting', 'active', 'departed'].includes(p.status)
      ).length;
    }

    res.json({
      status: 'ok',
      databaseMode: isMongoConnected ? 'MongoDB Connected' : 'JSON Fallback',
      activePoolsCount,
      connectedSockets: io?.engine?.clientsCount || 0,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.json({
      status: 'ok',
      databaseMode: 'JSON Fallback',
      activePoolsCount: 0,
      connectedSockets: io?.engine?.clientsCount || 0,
      uptimeSeconds: Math.floor(process.uptime()),
      error: err.message
    });
  }
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/routes', routeRoutes);
app.use('/api/pools', poolRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/users', userRoutes);
app.use('/api/safety', safetyRoutes);
app.use('/api/fare', fareRoutes);
app.use('/api/admin', adminRoutes);

// Dev & Demonstration Reset Endpoint (available in development / evaluation)
if (process.env.NODE_ENV !== 'production') {
  const devRoutes = require('./src/routes/devRoutes');
  app.use('/api/dev', devRoutes);
}

// Error Handling Middleware
app.use(errorMiddleware);

// Initialize Socket.io events
initSockets(io);

// Start Automated Background Pool Lifecycle Worker
startPoolLifecycleWorker(io, 60000);

// Check if store file exists, if not seed demo data automatically
const dataFilePath = path.join(__dirname, 'data', 'beeline_store.json');
if (!fs.existsSync(dataFilePath)) {
  console.log('No local data file found, running auto-seed...');
  seedData();
}

// Start Server on 0.0.0.0 for LAN/phone accessibility
async function startServer() {
  await connectDB();
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`
=====================================================
  🐝 BEELINE BMSCE BACKEND RUNNING
  PORT: ${PORT}
  Host: 0.0.0.0 (Accessible across local Wi-Fi network)
  API Base: http://localhost:${PORT}/api
  Health Check: http://localhost:${PORT}/api/health
=====================================================
    `);
  });
}

startServer();

module.exports = { app, server };
