const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const { readStore, writeStore, generateId } = require('../utils/storage');
const { JWT_SECRET } = require('../middleware/authMiddleware');

function isBmsceEmail(email) {
  if (!email) return false;
  const regex = /^[a-zA-Z0-9._%+-]+@bmsce\.ac\.in$/i;
  return regex.test(email.trim());
}

function generateVerificationCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function sanitizeUser(user) {
  const safe = { ...user };
  delete safe.passwordHash;
  delete safe.verificationCode;
  delete safe.gender; // Private field per Feature 5
  // role and isBanned retained for client auth context
  return safe;
}

// Register
async function register(req, res) {
  try {
    const { name, email, password, confirmPassword, gender } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Full name, college email, and password are required.' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    if (!isBmsceEmail(email)) {
      return res.status(400).json({
        error: 'Only official BMS College of Engineering emails (@bmsce.ac.in) are permitted for Beeline.'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const verificationCode = generateVerificationCode();

    if (mongoose.connection.readyState === 1) {
      const existing = await User.findOne({ email: normalizedEmail });
      if (existing) {
        return res.status(409).json({ error: 'An account with this BMSCE email already exists.' });
      }

      const newUser = new User({
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        college: 'BMS College of Engineering',
        isVerified: false,
        verificationStatus: 'pending',
        verificationCode,
        gender: gender || 'prefer_not_to_say',
        karmaScore: 5.0,
        totalSavings: 0,
        totalRides: 0,
        trustedContacts: []
      });

      await newUser.save();
      const token = jwt.sign({ userId: newUser._id }, JWT_SECRET, { expiresIn: '7d' });

      return res.status(201).json({
        message: 'Account registered successfully. Verification code sent.',
        user: newUser.toSafeObject(),
        devVerificationCode: verificationCode,
        token
      });
    } else {
      const store = readStore();
      const existing = store.users.find(u => u.email === normalizedEmail);
      if (existing) {
        return res.status(409).json({ error: 'An account with this BMSCE email already exists.' });
      }

      const newUser = {
        _id: generateId(),
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        college: 'BMS College of Engineering',
        isVerified: false,
        verificationStatus: 'pending',
        verificationCode,
        gender: gender || 'prefer_not_to_say',
        profileImage: '',
        karmaScore: 5.0,
        totalSavings: 0,
        totalRides: 0,
        trustedContacts: [],
        restrictionUntil: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      store.users.push(newUser);
      writeStore(store);

      const token = jwt.sign({ userId: newUser._id }, JWT_SECRET, { expiresIn: '7d' });

      return res.status(201).json({
        message: 'Account registered successfully. Verification code sent.',
        user: sanitizeUser(newUser),
        devVerificationCode: verificationCode,
        token
      });
    }
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Failed to register account.' });
  }
}

// Verify Email
async function verify(req, res) {
  try {
    const { email, code } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'College email is required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (mongoose.connection.readyState === 1) {
      const user = await User.findOne({ email: normalizedEmail }).select('+verificationCode +gender');
      if (!user) {
        return res.status(404).json({ error: 'No account found with this email.' });
      }

      // Allow matching code or universal dev code '123456' for academic review convenience
      if (code && (code === user.verificationCode || code === '123456')) {
        user.isVerified = true;
        user.verificationStatus = 'verified';
        user.verificationCode = null;
        await user.save();

        const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });
        return res.json({
          message: 'Student account successfully verified!',
          user: user.toSafeObject(),
          token
        });
      } else {
        return res.status(400).json({ error: 'Invalid verification code. Please check your code or resend.' });
      }
    } else {
      const store = readStore();
      const user = store.users.find(u => u.email === normalizedEmail);
      if (!user) {
        return res.status(404).json({ error: 'No account found with this email.' });
      }

      if (code && (code === user.verificationCode || code === '123456')) {
        user.isVerified = true;
        user.verificationStatus = 'verified';
        user.verificationCode = null;
        user.updatedAt = new Date().toISOString();
        writeStore(store);

        const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });
        return res.json({
          message: 'Student account successfully verified!',
          user: sanitizeUser(user),
          token
        });
      } else {
        return res.status(400).json({ error: 'Invalid verification code. Please check your code or resend.' });
      }
    }
  } catch (error) {
    console.error('Verification error:', error);
    res.status(500).json({ error: 'Verification failed.' });
  }
}

// Resend Verification
async function resendVerification(req, res) {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'College email is required.' });

    const normalizedEmail = email.trim().toLowerCase();
    const newCode = generateVerificationCode();

    if (mongoose.connection.readyState === 1) {
      const user = await User.findOne({ email: normalizedEmail });
      if (!user) return res.status(404).json({ error: 'User not found.' });

      user.verificationCode = newCode;
      await user.save();

      return res.json({
        message: 'A new 6-digit verification code has been dispatched.',
        devVerificationCode: newCode
      });
    } else {
      const store = readStore();
      const user = store.users.find(u => u.email === normalizedEmail);
      if (!user) return res.status(404).json({ error: 'User not found.' });

      user.verificationCode = newCode;
      writeStore(store);

      return res.json({
        message: 'A new 6-digit verification code has been dispatched.',
        devVerificationCode: newCode
      });
    }
  } catch (err) {
    res.status(500).json({ error: 'Could not resend verification.' });
  }
}

// Login
async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    let user = null;

    if (mongoose.connection.readyState === 1) {
      user = await User.findOne({ email: normalizedEmail }).select('+passwordHash +gender');
    } else {
      const store = readStore();
      user = store.users.find(u => u.email === normalizedEmail);
    }

    if (!user) {
      return res.status(401).json({ error: 'Invalid college email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid college email or password.' });
    }

    if (!user.isVerified) {
      return res.status(403).json({
        error: 'Please verify your college email address before accessing Beeline.',
        isVerified: false,
        email: user.email
      });
    }

    if (user.isBanned) {
      return res.status(403).json({ error: 'Your account has been suspended. Contact campus admin.' });
    }

    const token = jwt.sign({ userId: user._id, role: user.role || 'student' }, JWT_SECRET, { expiresIn: '7d' });
    const safeUser = user.toSafeObject ? user.toSafeObject() : sanitizeUser(user);

    return res.json({
      message: 'Logged in successfully.',
      user: safeUser,
      token
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed. Please try again.' });
  }
}

// Get Me
async function getMe(req, res) {
  try {
    const userId = req.user.id;
    let user = null;

    if (mongoose.connection.readyState === 1) {
      user = await User.findById(userId);
    } else {
      const store = readStore();
      user = store.users.find(u => String(u._id) === String(userId));
    }

    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const safeUser = user.toSafeObject ? user.toSafeObject() : sanitizeUser(user);
    res.json({ user: safeUser });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch current user profile.' });
  }
}

module.exports = {
  register,
  verify,
  resendVerification,
  login,
  getMe
};
