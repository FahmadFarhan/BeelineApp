const mongoose = require('mongoose');

const karmaTransactionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  poolId: { type: mongoose.Schema.Types.ObjectId, ref: 'Pool' },
  reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  transactionType: {
    type: String,
    enum: ['ride_completed', 'on_time', 'no_show', 'cancellation', 'initial_grant', 'feedback_bonus'],
    required: true
  },
  pointsChange: { type: Number, required: true },
  reason: { type: String, required: true },
  status: {
    type: String,
    enum: ['approved', 'pending', 'flagged'],
    default: 'approved'
  }
}, {
  timestamps: true
});

// Index for user karma history sorted by creation desc
karmaTransactionSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.models.KarmaTransaction || mongoose.model('KarmaTransaction', karmaTransactionSchema);
