const mongoose = require('mongoose');

const emergencyAlertSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  poolId: { type: mongoose.Schema.Types.ObjectId, ref: 'Pool', default: null },
  trustedContactId: { type: String, default: null },
  contactDetails: {
    name: { type: String },
    phone: { type: String }
  },
  alertType: {
    type: String,
    enum: ['sos_emergency', 'test_alert'],
    default: 'sos_emergency'
  },
  message: { type: String, required: true },
  locationShared: { type: Boolean, default: false },
  latitude: { type: Number, default: null },
  longitude: { type: Number, default: null },
  deliveryStatus: {
    type: String,
    enum: ['in_app_only', 'sms_failed', 'delivered'],
    default: 'in_app_only'
  },
  status: {
    type: String,
    enum: ['active', 'resolved', 'cancelled'],
    default: 'active'
  },
  resolvedAt: { type: Date, default: null }
}, {
  timestamps: true
});

// Indexes for user alerts and status
emergencyAlertSchema.index({ userId: 1, createdAt: -1 });
emergencyAlertSchema.index({ status: 1 });

module.exports = mongoose.models.EmergencyAlert || mongoose.model('EmergencyAlert', emergencyAlertSchema);
