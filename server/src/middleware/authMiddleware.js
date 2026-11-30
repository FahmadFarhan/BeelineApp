const jwt = require('jsonwebtoken');
const { readStore } = require('../utils/storage');
const User = require('../models/User');
const mongoose = require('mongoose');

const JWT_SECRET = process.env.JWT_SECRET || 'beeline_bmsce_secret_key_2026';

async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required. No token provided.' });
    }

    const token = authHeader.split(' ')[1];
    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      return res.status(401).json({ error: 'Invalid or expired authentication token.' });
    }

    let user = null;
    if (mongoose.connection.readyState === 1) {
      user = await User.findById(decoded.userId).select('+gender');
    } else {
      const store = readStore();
      user = store.users.find(u => String(u._id) === String(decoded.userId));
    }

    if (!user) {
      return res.status(401).json({ error: 'User account not found.' });
    }

    // Strict verification check - non-verified users cannot access protected routes
    if (!user.isVerified) {
      return res.status(403).json({
        error: 'Account not verified. Please verify your college email to continue.',
        isVerified: false,
        email: user.email
      });
    }

    if (user.isBanned) {
      return res.status(403).json({ error: 'Your account has been suspended. Contact campus admin.' });
    }

    // Attach user to request
    req.user = {
      _id: String(user._id),
      id: String(user._id),
      name: user.name,
      email: user.email,
      college: user.college,
      gender: user.gender,
      isVerified: user.isVerified,
      karmaScore: user.karmaScore,
      restrictionUntil: user.restrictionUntil,
      role: user.role || 'student',
      isBanned: user.isBanned || false
    };

    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({ error: 'Server authentication error.' });
  }
}

// Optional auth: allows unauthenticated or extracts if present
async function optionalAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, JWT_SECRET);
      
      let user = null;
      if (mongoose.connection.readyState === 1) {
        user = await User.findById(decoded.userId).select('+gender');
      } else {
        const store = readStore();
        user = store.users.find(u => String(u._id) === String(decoded.userId));
      }
      if (user) {
        req.user = {
          _id: String(user._id),
          id: String(user._id),
          name: user.name,
          email: user.email,
          college: user.college,
          gender: user.gender,
          isVerified: user.isVerified,
          karmaScore: user.karmaScore,
          restrictionUntil: user.restrictionUntil,
          role: user.role || 'student',
          isBanned: user.isBanned || false
        };
      }
    }
  } catch (err) {
    // Ignore invalid token in optional auth
  }
  next();
}

function requireAdmin(req, res, next) {
  if (req.user && req.user.role === 'admin') return next();
  return res.status(403).json({ error: 'Admin access required.' });
}

module.exports = {
  authMiddleware,
  optionalAuth,
  requireAdmin,
  JWT_SECRET
};
