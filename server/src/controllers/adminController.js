const mongoose = require('mongoose');
const EmergencyAlert = require('../models/EmergencyAlert');
const Route = require('../models/Route');
const User = require('../models/User');
const KarmaTransaction = require('../models/KarmaTransaction');
const { readStore, writeStore, generateId } = require('../utils/storage');

// ── SOS Governance ──────────────────────────────────────────────────────────

async function listSOS(req, res) {
  try {
    if (mongoose.connection.readyState === 1) {
      const alerts = await EmergencyAlert.find({})
        .populate({ path: 'userId', select: 'name email' })
        .populate({ path: 'poolId', select: 'pickupLocation routeId', populate: { path: 'routeId', select: 'routeName' } })
        .sort({ createdAt: -1 });
      return res.json({ alerts });
    } else {
      const store = readStore();
      const alerts = [...(store.emergencyAlerts || [])].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return res.json({ alerts });
    }
  } catch (err) {
    res.status(500).json({ error: 'Failed to list SOS alerts.' });
  }
}

async function resolveSOS(req, res) {
  try {
    const { id } = req.params;
    if (mongoose.connection.readyState === 1) {
      const alert = await EmergencyAlert.findByIdAndUpdate(id, { status: 'resolved' }, { new: true });
      if (!alert) return res.status(404).json({ error: 'Alert not found.' });
      return res.json({ alert });
    } else {
      const store = readStore();
      const alert = (store.emergencyAlerts || []).find(a => String(a._id) === String(id));
      if (!alert) return res.status(404).json({ error: 'Alert not found.' });
      alert.status = 'resolved';
      writeStore(store);
      return res.json({ alert });
    }
  } catch (err) {
    res.status(500).json({ error: 'Failed to resolve alert.' });
  }
}

// ── Route & Fare Governance ──────────────────────────────────────────────────

async function createRoute(req, res) {
  try {
    const { routeName, startingPoint, destination, estimatedFare, waypoints } = req.body;
    if (!startingPoint || !destination || !estimatedFare) {
      return res.status(400).json({ error: 'startingPoint, destination and estimatedFare are required.' });
    }
    if (mongoose.connection.readyState === 1) {
      const route = new Route({ routeName: routeName || `${startingPoint} → ${destination}`, startingPoint, destination, estimatedFare, waypoints: waypoints || [], isActive: true });
      await route.save();
      return res.status(201).json({ route });
    } else {
      const store = readStore();
      const route = { _id: generateId(), routeName: routeName || `${startingPoint} → ${destination}`, startingPoint, destination, estimatedFare, waypoints: waypoints || [], isActive: true, createdAt: new Date().toISOString() };
      (store.routes = store.routes || []).push(route);
      writeStore(store);
      return res.status(201).json({ route });
    }
  } catch (err) {
    res.status(500).json({ error: 'Failed to create corridor.' });
  }
}

async function updateRoute(req, res) {
  try {
    const { id } = req.params;
    const { estimatedFare, isActive } = req.body;
    const update = {};
    if (estimatedFare !== undefined) update.estimatedFare = estimatedFare;
    if (isActive !== undefined) update.isActive = isActive;
    if (mongoose.connection.readyState === 1) {
      const route = await Route.findByIdAndUpdate(id, update, { new: true });
      if (!route) return res.status(404).json({ error: 'Route not found.' });
      return res.json({ route });
    } else {
      const store = readStore();
      const route = (store.routes || []).find(r => String(r._id) === String(id));
      if (!route) return res.status(404).json({ error: 'Route not found.' });
      Object.assign(route, update);
      writeStore(store);
      return res.json({ route });
    }
  } catch (err) {
    res.status(500).json({ error: 'Failed to update corridor.' });
  }
}

// ── Student Moderation ───────────────────────────────────────────────────────

async function listUsers(req, res) {
  try {
    if (mongoose.connection.readyState === 1) {
      // Explicitly exclude gender + passwordHash per privacy rule
      const users = await User.find({}).select('name email karmaScore restrictionUntil isBanned role totalRides totalSavings createdAt');
      return res.json({ users });
    } else {
      const store = readStore();
      const users = (store.users || []).map(u => ({
        _id: u._id, name: u.name, email: u.email, karmaScore: u.karmaScore,
        restrictionUntil: u.restrictionUntil || null, isBanned: u.isBanned || false,
        role: u.role || 'student', totalRides: u.totalRides || 0, totalSavings: u.totalSavings || 0
      }));
      return res.json({ users });
    }
  } catch (err) {
    res.status(500).json({ error: 'Failed to list students.' });
  }
}

async function moderateUser(req, res) {
  try {
    const { id } = req.params;
    const { karmaScore, clearRestriction, isBanned } = req.body;
    const update = {};
    if (karmaScore !== undefined) update.karmaScore = Math.min(5.0, Math.max(0, karmaScore));
    if (clearRestriction === true) update.restrictionUntil = null;
    if (isBanned !== undefined) update.isBanned = isBanned;

    if (mongoose.connection.readyState === 1) {
      const user = await User.findById(id);
      if (!user) return res.status(404).json({ error: 'User not found.' });
      const prevKarma = user.karmaScore;
      Object.assign(user, update);
      await user.save();
      if (karmaScore !== undefined && karmaScore !== prevKarma) {
        await KarmaTransaction.create({
          userId: id, transactionType: 'admin_adjustment',
          pointsChange: karmaScore - prevKarma,
          reason: `Admin adjustment by ${req.user.name}`, status: 'approved'
        });
      }
      return res.json({ user: user.toSafeObject() });
    } else {
      const store = readStore();
      const user = (store.users || []).find(u => String(u._id) === String(id));
      if (!user) return res.status(404).json({ error: 'User not found.' });
      const prevKarma = user.karmaScore;
      Object.assign(user, update);
      if (karmaScore !== undefined && karmaScore !== prevKarma) {
        (store.karmaTransactions = store.karmaTransactions || []).push({
          _id: generateId(), userId: id, transactionType: 'admin_adjustment',
          pointsChange: karmaScore - prevKarma,
          reason: `Admin adjustment by ${req.user.name}`, status: 'approved',
          createdAt: new Date().toISOString()
        });
      }
      writeStore(store);
      const { passwordHash: _, gender: __, verificationCode: ___, ...safe } = user;
      return res.json({ user: safe });
    }
  } catch (err) {
    res.status(500).json({ error: 'Failed to moderate user.' });
  }
}

module.exports = { listSOS, resolveSOS, createRoute, updateRoute, listUsers, moderateUser };
