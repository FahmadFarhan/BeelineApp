const mongoose = require('mongoose');

const findMeSchema = new mongoose.Schema({
  meetingLocation: { type: String, default: 'Metro Exit' }, // e.g. Pillar 43, Pillar 44, Metro Exit
  appearanceTags: [{ type: String }], // e.g. Red Bag, Blue Jacket, White Hoodie
  customDescription: { type: String, default: '' }
}, { _id: false });

const participantSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String },
  profileImage: { type: String, default: '' },
  joinedAt: { type: Date, default: Date.now },
  status: { type: String, enum: ['joined', 'confirmed', 'cancelled'], default: 'joined' },
  findMe: { type: findMeSchema, default: () => ({}) }
});

const feedbackSchema = new mongoose.Schema({
  reviewerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  targetUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rating: { type: String, enum: ['on_time', 'no_show'], required: true },
  createdAt: { type: Date, default: Date.now }
}, { _id: false });

const poolSchema = new mongoose.Schema({
  routeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', required: true },
  creatorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  participants: [participantSchema],
  pickupLocation: { type: String, required: true },
  departureTime: { type: Date, required: true },
  capacity: {
    type: Number,
    default: 4,
    min: [2, 'Minimum pool capacity is 2'],
    max: [4, 'Auto-rickshaw maximum capacity is 4']
  },
  maxCapacity: {
    type: Number,
    default: 4,
    min: [2, 'Minimum pool capacity is 2'],
    max: [4, 'Auto-rickshaw maximum capacity is 4']
  },
  womenOnly: { type: Boolean, default: false },
  direction: { type: String, enum: ['to_campus', 'from_campus'], default: 'to_campus' },
  fareBuffer: { type: Number, default: 0 },
  estimatedTotalFare: { type: Number, default: 120 },
  estimatedFarePerPerson: { type: Number, default: 120 },
  status: {
    type: String,
    enum: ['open', 'waiting', 'full', 'active', 'departed', 'completed', 'cancelled', 'expired'],
    default: 'open'
  },
  expiresAt: { type: Date },
  feedbacks: [feedbackSchema]
}, {
  timestamps: true
});

// Middleware to keep capacity and maxCapacity synchronized
poolSchema.pre('validate', function() {
  if (this.maxCapacity != null && this.capacity == null) this.capacity = this.maxCapacity;
  if (this.capacity != null && this.maxCapacity == null) this.maxCapacity = this.capacity;
});

// Compound indexes
poolSchema.index({ routeId: 1, status: 1, departureTime: 1 });
poolSchema.index({ 'participants.userId': 1, status: 1 });

module.exports = mongoose.models.Pool || mongoose.model('Pool', poolSchema);
