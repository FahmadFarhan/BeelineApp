const mongoose = require('mongoose');

const rideHistorySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  routeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Route' },
  routeName: { type: String, required: true },
  poolId: { type: mongoose.Schema.Types.ObjectId, ref: 'Pool' },
  participants: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name: { type: String },
    profileImage: { type: String, default: '' }
  }],
  estimatedTotalFare: { type: Number, required: true },
  estimatedIndividualFare: { type: Number, required: true },
  estimatedIndividualSaving: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['completed', 'cancelled'],
    default: 'completed'
  },
  completedAt: { type: Date, default: Date.now }
}, {
  timestamps: true
});

// Index for user ride history queries
rideHistorySchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.models.RideHistory || mongoose.model('RideHistory', rideHistorySchema);
