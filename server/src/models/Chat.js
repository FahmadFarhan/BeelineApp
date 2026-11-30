const mongoose = require('mongoose');

const chatSchema = new mongoose.Schema({
  poolId: { type: mongoose.Schema.Types.ObjectId, ref: 'Pool', required: true, unique: true },
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  status: {
    type: String,
    enum: ['active', 'completed', 'expired'],
    default: 'active'
  },
  expiresAt: { type: Date },
  completedAt: { type: Date, default: null }
}, {
  timestamps: true
});

module.exports = mongoose.models.Chat || mongoose.model('Chat', chatSchema);
