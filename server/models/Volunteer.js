const mongoose = require('mongoose');

const volunteerSchema = new mongoose.Schema({
  full_name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  mobile: { type: String, required: true, trim: true },
  gender: { type: String, required: true, enum: ['Male', 'Female', 'Other'] },
  dob: { type: Date, required: true },
  address: { type: String, default: '' },
  city: { type: String, default: '' },
  state: { type: String, default: '' },
  pincode: { type: String, default: '' },
  qualification: { type: String, default: '' },
  college: { type: String, default: '' },
  occupation: { type: String, default: '' },
  interest: { type: String, default: '' },
  availability: { type: String, enum: ['Weekdays', 'Weekends', 'Both', ''], default: '' },
  experience: { type: String, default: '' },
  motivation: { type: String, default: '' },
  emergency_name: { type: String, default: '' },
  emergency_relationship: { type: String, default: '' },
  emergency_phone: { type: String, default: '' },
  password: { type: String, required: true },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  reset_token: { type: String, default: null },
  reset_expiry: { type: Date, default: null },
  registration_date: { type: Date, default: Date.now }
}, { timestamps: true });

volunteerSchema.virtual('volunteerId').get(function () {
  return `NP${String(this._id).slice(-5).toUpperCase().padStart(5, '0')}`;
});

volunteerSchema.set('toJSON', { virtuals: true });
volunteerSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Volunteer', volunteerSchema);
