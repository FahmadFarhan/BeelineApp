const mongoose = require('mongoose');

const routeSchema = new mongoose.Schema({
  routeName: { type: String, required: true, trim: true },
  startingPoint: { type: String, required: true, trim: true },
  destination: { type: String, required: true, trim: true },
  compatibleRouteIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Route' }],
  estimatedFare: { type: Number, default: 120 },
  isActive: { type: Boolean, default: true },
  isTemporary: { type: Boolean, default: false },
  eventName: { type: String, default: null },
  expiresAt: { type: Date, default: null }
}, {
  timestamps: true
});

module.exports = mongoose.models.Route || mongoose.model('Route', routeSchema);
