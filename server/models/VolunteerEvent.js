const mongoose = require('mongoose');

const volunteerEventSchema = new mongoose.Schema({
  volunteer: { type: mongoose.Schema.Types.ObjectId, ref: 'Volunteer', required: true },
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  status: { type: String, enum: ['assigned', 'pending_completion', 'completed', 'attended', 'absent', 'removed'], default: 'assigned' },
  assigned_at: { type: Date, default: Date.now },
  completion_image: { type: String, default: null },
  completion_notes: { type: String, default: '' },
  completed_at: { type: Date, default: null }
});

volunteerEventSchema.index({ volunteer: 1, event: 1 }, { unique: true });

module.exports = mongoose.model('VolunteerEvent', volunteerEventSchema);
