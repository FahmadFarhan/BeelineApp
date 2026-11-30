const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  chatId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chat', required: true, index: true },
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  senderName: { type: String, required: true },
  senderAvatar: { type: String, default: '' },
  content: { type: String, required: true, trim: true },
  messageType: {
    type: String,
    enum: ['text', 'system', 'quick_action'],
    default: 'text'
  },
  timestamp: { type: Date, default: Date.now },
  expiresAt: { type: Date, default: null }
}, {
  timestamps: true
});

// Compound index for fast chat message history querying
messageSchema.index({ chatId: 1, createdAt: 1 });

// MongoDB TTL index: automatically deletes messages when expiresAt is reached
messageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.models.Message || mongoose.model('Message', messageSchema);
