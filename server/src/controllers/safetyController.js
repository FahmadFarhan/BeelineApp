const mongoose = require('mongoose');
const User = require('../models/User');
const EmergencyAlert = require('../models/EmergencyAlert');
const Pool = require('../models/Pool');
const { readStore, writeStore, generateId } = require('../utils/storage');

async function getTrustedContacts(req, res) {
  try {
    const userId = req.user.id;

    if (mongoose.connection.readyState === 1) {
      const user = await User.findById(userId);
      return res.json({ contacts: (user && user.trustedContacts) || [] });
    } else {
      const store = readStore();
      const user = store.users.find(u => String(u._id) === String(userId));
      return res.json({ contacts: (user && user.trustedContacts) || [] });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve trusted contacts.' });
  }
}

async function addTrustedContact(req, res) {
  try {
    const userId = req.user.id;
    const { name, phone, relationship } = req.body;

    if (!name || !phone) {
      return res.status(400).json({ error: 'Contact name and phone number are required.' });
    }

    if (mongoose.connection.readyState === 1) {
      const user = await User.findById(userId);
      if (!user) return res.status(404).json({ error: 'User not found.' });

      user.trustedContacts.push({
        name: name.trim(),
        phone: phone.trim(),
        relationship: relationship || 'Family'
      });
      await user.save();
      return res.status(201).json({
        message: 'Trusted contact added.',
        contacts: user.trustedContacts
      });
    } else {
      const store = readStore();
      const user = store.users.find(u => String(u._id) === String(userId));
      if (!user) return res.status(404).json({ error: 'User not found.' });

      if (!user.trustedContacts) user.trustedContacts = [];
      const newContact = {
        _id: generateId(),
        name: name.trim(),
        phone: phone.trim(),
        relationship: relationship || 'Family'
      };
      user.trustedContacts.push(newContact);
      writeStore(store);

      return res.status(201).json({
        message: 'Trusted contact added.',
        contacts: user.trustedContacts
      });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to add trusted contact.' });
  }
}

async function deleteTrustedContact(req, res) {
  try {
    const userId = req.user.id;
    const { contactId } = req.params;

    if (mongoose.connection.readyState === 1) {
      const user = await User.findById(userId);
      if (!user) return res.status(404).json({ error: 'User not found.' });

      user.trustedContacts = user.trustedContacts.filter(c => String(c._id) !== String(contactId));
      await user.save();
      return res.json({ message: 'Contact deleted.', contacts: user.trustedContacts });
    } else {
      const store = readStore();
      const user = store.users.find(u => String(u._id) === String(userId));
      if (!user) return res.status(404).json({ error: 'User not found.' });

      user.trustedContacts = (user.trustedContacts || []).filter(c => String(c._id) !== String(contactId));
      writeStore(store);
      return res.json({ message: 'Contact deleted.', contacts: user.trustedContacts });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to remove contact.' });
  }
}

async function triggerSOS(req, res) {
  try {
    const userId = req.user.id;
    const { poolId, latitude, longitude, customMessage } = req.body;

    let poolInfo = null;
    let trustedContacts = [];

    if (mongoose.connection.readyState === 1) {
      const user = await User.findById(userId);
      trustedContacts = (user && user.trustedContacts) || [];

      if (poolId) {
        poolInfo = await Pool.findById(poolId).populate('routeId');
      }

      const alertMsg = customMessage || `EMERGENCY ALERT: BMSCE student ${req.user.name} triggered SOS Buddy during ride coordination.`;

      const alert = new EmergencyAlert({
        userId,
        poolId: poolId || null,
        trustedContactId: trustedContacts[0] ? String(trustedContacts[0]._id) : null,
        contactDetails: trustedContacts[0] ? { name: trustedContacts[0].name, phone: trustedContacts[0].phone } : null,
        alertType: 'sos_emergency',
        message: alertMsg,
        locationShared: Boolean(latitude && longitude),
        latitude: latitude || null,
        longitude: longitude || null,
        deliveryStatus: 'in_app_only' // Clearly documented: external SMS provider not configured
      });
      await alert.save();

      // Notify admin room in real-time
      const io = req.app.get('io');
      if (io) io.to('admin_room').emit('sos_alert_created', { alert: alert.toObject(), userName: req.user.name });

      return res.status(201).json({
        message: 'SOS Alert triggered successfully. Emergency record created.',
        alert,
        primaryContact: trustedContacts[0] || null,
        bmsceSecurityHelpline: '+91 80 2662 2130',
        nationalEmergency: '112',
        instructions: 'External SMS gateway is unconfigured in development. Tap Click-to-Call to instantly connect with your trusted contact or campus security.'
      });
    } else {
      const store = readStore();
      const user = store.users.find(u => String(u._id) === String(userId));
      trustedContacts = (user && user.trustedContacts) || [];

      const alertMsg = customMessage || `EMERGENCY ALERT: BMSCE student ${req.user.name} triggered SOS Buddy during ride coordination.`;

      const alert = {
        _id: generateId(),
        userId,
        poolId: poolId || null,
        trustedContactId: trustedContacts[0] ? String(trustedContacts[0]._id) : null,
        contactDetails: trustedContacts[0] ? { name: trustedContacts[0].name, phone: trustedContacts[0].phone } : null,
        alertType: 'sos_emergency',
        message: alertMsg,
        locationShared: Boolean(latitude && longitude),
        latitude: latitude || null,
        longitude: longitude || null,
        deliveryStatus: 'in_app_only',
        createdAt: new Date().toISOString()
      };

      store.emergencyAlerts.push(alert);
      writeStore(store);

      // Notify admin room in real-time
      const io = req.app.get('io');
      if (io) io.to('admin_room').emit('sos_alert_created', { alert, userName: req.user.name });

      return res.status(201).json({
        message: 'SOS Alert triggered successfully. Emergency record created.',
        alert,
        primaryContact: trustedContacts[0] || null,
        bmsceSecurityHelpline: '+91 80 2662 2130',
        nationalEmergency: '112',
        instructions: 'External SMS gateway is unconfigured in development. Tap Click-to-Call to instantly connect with your trusted contact or campus security.'
      });
    }
  } catch (error) {
    console.error('SOS Trigger Error:', error);
    res.status(500).json({ error: 'Could not process emergency alert.' });
  }
}

async function getEmergencyAlerts(req, res) {
  try {
    const userId = req.user.id;

    if (mongoose.connection.readyState === 1) {
      const alerts = await EmergencyAlert.find({ userId }).sort({ createdAt: -1 });
      return res.json({ alerts });
    } else {
      const store = readStore();
      const alerts = (store.emergencyAlerts || []).filter(a => String(a.userId) === String(userId));
      alerts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return res.json({ alerts });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve alerts.' });
  }
}

module.exports = {
  getTrustedContacts,
  addTrustedContact,
  deleteTrustedContact,
  triggerSOS,
  getEmergencyAlerts
};
