const express = require('express');
const bcrypt = require('bcryptjs');
const Volunteer = require('../models/Volunteer');
const VolunteerEvent = require('../models/VolunteerEvent');
const Notification = require('../models/Notification');
const { authenticate, authorizeAdmin } = require('../middleware/auth');
const router = express.Router();

router.get('/', authenticate, authorizeAdmin, async (req, res) => {
  try {
    const { search, city, interest, availability, status, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (search) {
      filter.$or = [
        { full_name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { mobile: { $regex: search, $options: 'i' } }
      ];
    }
    if (city) filter.city = city;
    if (interest) filter.interest = { $regex: interest, $options: 'i' };
    if (availability) filter.availability = availability;
    if (status) filter.status = status;

    const total = await Volunteer.countDocuments(filter);
    const volunteers = await Volunteer.find(filter)
      .select('-password -reset_token -reset_expiry')
      .sort({ registration_date: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const mapped = volunteers.map(v => {
      const obj = v.toObject();
      obj.volunteer_id = v.volunteerId;
      return obj;
    });

    res.json({
      volunteers: mapped,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('Fetch volunteers error:', error);
    res.status(500).json({ error: 'Failed to fetch volunteers' });
  }
});

router.get('/stats', authenticate, authorizeAdmin, async (req, res) => {
  try {
    const total = await Volunteer.countDocuments();
    const active = await Volunteer.countDocuments({ status: 'approved' });
    const pending = await Volunteer.countDocuments({ status: 'pending' });
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const newThisMonth = await Volunteer.countDocuments({ registration_date: { $gte: startOfMonth } });

    const cityWise = await Volunteer.aggregate([
      { $match: { city: { $ne: '' } } },
      { $group: { _id: '$city', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    const interestData = await Volunteer.aggregate([
      { $match: { interest: { $ne: '' } } },
      { $group: { _id: '$interest', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    res.json({
      total, active, pending, newThisMonth,
      cityWise: cityWise.map(c => ({ city: c._id, count: c.count })),
      interestWise: interestData.map(i => ({ interest: i._id, count: i.count }))
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const volunteer = await Volunteer.findById(req.params.id).select('-password -reset_token -reset_expiry');
    if (!volunteer) return res.status(404).json({ error: 'Volunteer not found' });

    if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const data = volunteer.toObject();
    data.volunteer_id = volunteer.volunteerId;
    res.json(data);
  } catch (error) {
    console.error('Fetch volunteer error:', error);
    res.status(500).json({ error: 'Failed to fetch volunteer' });
  }
});

router.put('/:id', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const allowed = [
      'full_name', 'mobile', 'gender', 'dob', 'address', 'city', 'state', 'pincode',
      'qualification', 'college', 'occupation', 'interest', 'availability',
      'experience', 'motivation', 'emergency_name', 'emergency_relationship', 'emergency_phone'
    ];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }
    if (updates.dob) updates.dob = new Date(updates.dob);

    const volunteer = await Volunteer.findByIdAndUpdate(req.params.id, updates, { new: true })
      .select('-password -reset_token -reset_expiry');

    if (!volunteer) return res.status(404).json({ error: 'Volunteer not found' });

    res.json({ message: 'Profile updated successfully', volunteer });
  } catch (error) {
    console.error('Update volunteer error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

router.patch('/:id/status', authenticate, authorizeAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const volunteer = await Volunteer.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!volunteer) return res.status(404).json({ error: 'Volunteer not found' });

    const title = status === 'approved' ? 'Registration Approved!' : 'Registration Rejected';
    const message = status === 'approved'
      ? 'Congratulations! Your volunteer registration has been approved. You can now participate in events.'
      : 'We regret to inform you that your volunteer registration has been rejected. Please contact admin for more details.';

    await Notification.create({ volunteer: volunteer._id, title, message, type: 'registration' });

    res.json({ message: `Volunteer status updated to ${status}` });
  } catch (error) {
    console.error('Status update error:', error);
    res.status(500).json({ error: 'Failed to update status' });
  }
});

router.delete('/:id', authenticate, authorizeAdmin, async (req, res) => {
  try {
    const result = await Volunteer.findByIdAndDelete(req.params.id);
    if (!result) return res.status(404).json({ error: 'Volunteer not found' });

    await VolunteerEvent.deleteMany({ volunteer: req.params.id });
    await Notification.deleteMany({ volunteer: req.params.id });

    res.json({ message: 'Volunteer deleted successfully' });
  } catch (error) {
    console.error('Delete volunteer error:', error);
    res.status(500).json({ error: 'Failed to delete volunteer' });
  }
});

router.get('/:id/events', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const assignments = await VolunteerEvent.find({ volunteer: req.params.id })
      .populate('event')
      .sort({ assigned_at: -1 });

    const events = assignments.map(a => {
      if (!a.event) {
        return {
          _id: a._id,
          event_name: '[Event Deleted]',
          event_date: null,
          location: '',
          description: '',
          status: 'deleted',
          participation_status: a.status,
          assigned_at: a.assigned_at,
          completion_image: a.completion_image,
          completion_notes: a.completion_notes
        };
      }
      return {
        ...a.event.toObject(),
        participation_status: a.status,
        assigned_at: a.assigned_at,
        completion_image: a.completion_image,
        completion_notes: a.completion_notes
      };
    });

    res.json(events);
  } catch (error) {
    console.error('Fetch volunteer events error:', error);
    res.status(500).json({ error: 'Failed to fetch events' });
  }
});

module.exports = router;
