const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  volunteer: { type: mongoose.Schema.Types.ObjectId, ref: 'Volunteer' },
  title: { type: String, default: '' },
  message: { type: String, default: '' },
  type: { type: String, enum: ['general', 'event', 'registration'], default: 'general' },
  is_read: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);
