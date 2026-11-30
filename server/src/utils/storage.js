const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, '..', '..', 'data', 'beeline_store.json');

// Initialize store if not present
const defaultStore = {
  users: [],
  routes: [],
  pools: [],
  chats: [],
  messages: [],
  rideHistories: [],
  karmaTransactions: [],
  notifications: [],
  emergencyAlerts: []
};

function readStore() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify(defaultStore, null, 2), 'utf-8');
      return JSON.parse(JSON.stringify(defaultStore));
    }
    const data = fs.readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error reading data file, using default store:', err);
    return JSON.parse(JSON.stringify(defaultStore));
  }
}

function writeStore(data) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing data file:', err);
  }
}

function generateId() {
  const chars = 'abcdef0123456789';
  let str = '';
  for (let i = 0; i < 24; i++) {
    str += chars[Math.floor(Math.random() * chars.length)];
  }
  return str;
}

module.exports = {
  readStore,
  writeStore,
  generateId
};
