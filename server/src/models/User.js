const mongoose = require('mongoose');

const trustedContactSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true },
  relationship: { type: String, default: 'Family' }
});

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^[a-zA-Z0-9._%+-]+@bmsce\.ac\.in$/, 'Please use an official @bmsce.ac.in email address']
  },
  passwordHash: { type: String, required: true },
  college: { type: String, default: 'BMS College of Engineering' },
  isVerified: { type: Boolean, default: false },
  verificationStatus: { type: String, enum: ['pending', 'verified'], default: 'pending' },
  verificationCode: { type: String },
  // Gender is private, strictly used for server-side Women-Only matching validation
  gender: {
    type: String,
    enum: ['female', 'male', 'other', 'prefer_not_to_say'],
    default: 'prefer_not_to_say',
    select: false // never returned in standard queries
  },
  profileImage: { type: String, default: '' },
  role: { type: String, enum: ['student', 'admin'], default: 'student' },
  isBanned: { type: Boolean, default: false },
  karmaScore: { type: Number, default: 5.0, min: 0, max: 5.0 },
  totalSavings: { type: Number, default: 0 },
  totalRides: { type: Number, default: 0 },
  trustedContacts: [trustedContactSchema],
  restrictionUntil: { type: Date, default: null }
}, {
  timestamps: true
});

// Method to remove private fields for public safe serialization
userSchema.methods.toSafeObject = function() {
  const obj = this.toObject ? this.toObject() : { ...this };
  delete obj.passwordHash;
  delete obj.verificationCode;
  delete obj.gender;
  // role and isBanned ARE included — needed for auth context
  return obj;
};

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
