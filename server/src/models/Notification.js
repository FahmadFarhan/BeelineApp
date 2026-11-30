const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: {
    type: String,
    enum: ['pool_update', 'chat_message', 'karma_change', 'emergency_alert', 'system'],
    default: 'system'
  },
  isRead: { type: Boolean, default: false }
}, {
  timestamps: true
});

// TTL index: 7 days (604,800 seconds) after creation
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 604800 });

module.exports = mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
