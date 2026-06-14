const mongoose = require('mongoose');

const volunteerEventSchema = new mongoose.Schema({
  volunteer: { type: mongoose.Schema.Types.ObjectId, ref: 'Volunteer', required: true },
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  status: { type: String, enum: ['assigned', 'attended', 'absent'], default: 'assigned' },
  assigned_at: { type: Date, default: Date.now }
});

volunteerEventSchema.index({ volunteer: 1, event: 1 }, { unique: true });

module.exports = mongoose.model('VolunteerEvent', volunteerEventSchema);
