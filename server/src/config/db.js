const mongoose = require('mongoose');

let isConnected = false;

async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/beeline';
  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 2500
    });
    isConnected = true;
    console.log(`[MongoDB] Connected to database: ${conn.connection.host}/${conn.connection.name}`);
    try { await mongoose.syncIndexes(); } catch (e) { console.warn('[MongoDB] syncIndexes warning:', e.message); }
    return true;
  } catch (error) {
    isConnected = false;
    console.warn(`[MongoDB Notice] Could not connect to MongoDB at "${uri}".`);
    console.warn(`[MongoDB Notice] Operating with persistent local storage engine (data/beeline_store.json).`);
    console.warn(`[MongoDB Notice] To connect to MongoDB Atlas, add MONGODB_URI=... to server/.env`);
    return false;
  }
}

function getDbStatus() {
  return {
    isConnected,
    readyState: mongoose.connection.readyState,
    uri: process.env.MONGODB_URI ? 'Configured (Atlas/Custom)' : 'Default (mongodb://127.0.0.1:27017/beeline)'
  };
}

module.exports = {
  connectDB,
  getDbStatus
};
