const mongoose = require('mongoose');

const routeSubscriptionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  routeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Route',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 14400 // 4-hour automatic expiration
  }
});

// Enforce unique subscription per user per route
routeSubscriptionSchema.index({ userId: 1, routeId: 1 }, { unique: true });

module.exports = mongoose.models.RouteSubscription || mongoose.model('RouteSubscription', routeSubscriptionSchema);
