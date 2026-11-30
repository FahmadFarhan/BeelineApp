const mongoose = require('mongoose');
const User = require('../models/User');
const RideHistory = require('../models/RideHistory');
const KarmaTransaction = require('../models/KarmaTransaction');
const { readStore, writeStore } = require('../utils/storage');

async function getProfile(req, res) {
  try {
    const userId = req.user.id;

    if (mongoose.connection.readyState === 1) {
      const user = await User.findById(userId);
      if (!user) return res.status(404).json({ error: 'User not found.' });

      return res.json({ user: user.toSafeObject() });
    } else {
      const store = readStore();
      const user = store.users.find(u => String(u._id) === String(userId));
      if (!user) return res.status(404).json({ error: 'User not found.' });

      const safe = { ...user };
      delete safe.passwordHash;
      delete safe.verificationCode;
      delete safe.gender;
      return res.json({ user: safe });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve profile.' });
  }
}

async function updateProfile(req, res) {
  try {
    const userId = req.user.id;
    const { name, profileImage } = req.body;

    if (mongoose.connection.readyState === 1) {
      const user = await User.findById(userId);
      if (!user) return res.status(404).json({ error: 'User not found.' });

      if (name) user.name = name.trim();
      if (profileImage !== undefined) user.profileImage = profileImage;

      await user.save();
      return res.json({ message: 'Profile updated successfully.', user: user.toSafeObject() });
    } else {
      const store = readStore();
      const user = store.users.find(u => String(u._id) === String(userId));
      if (!user) return res.status(404).json({ error: 'User not found.' });

      if (name) user.name = name.trim();
      if (profileImage !== undefined) user.profileImage = profileImage;
      user.updatedAt = new Date().toISOString();

      writeStore(store);

      const safe = { ...user };
      delete safe.passwordHash;
      delete safe.verificationCode;
      delete safe.gender;
      return res.json({ message: 'Profile updated successfully.', user: safe });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to update profile.' });
  }
}

async function getUserRides(req, res) {
  try {
    const userId = req.user.id;

    if (mongoose.connection.readyState === 1) {
      const rides = await RideHistory.find({ userId }).sort({ completedAt: -1 });
      return res.json({ rides });
    } else {
      const store = readStore();
      const rides = (store.rideHistories || []).filter(r => String(r.userId) === String(userId));
      rides.sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
      return res.json({ rides });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve ride history.' });
  }
}

async function getKarmaHistory(req, res) {
  try {
    const userId = req.user.id;

    if (mongoose.connection.readyState === 1) {
      const transactions = await KarmaTransaction.find({ userId }).sort({ createdAt: -1 });
      const user = await User.findById(userId);
      return res.json({
        currentScore: user ? user.karmaScore : 5.0,
        transactions
      });
    } else {
      const store = readStore();
      const transactions = (store.karmaTransactions || []).filter(t => String(t.userId) === String(userId));
      transactions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      const user = store.users.find(u => String(u._id) === String(userId));
      return res.json({
        currentScore: user ? user.karmaScore : 5.0,
        transactions
      });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve Karma history.' });
  }
}

module.exports = {
  getProfile,
  updateProfile,
  getUserRides,
  getKarmaHistory
};
