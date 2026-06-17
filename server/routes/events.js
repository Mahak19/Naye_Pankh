const express = require('express');
const path = require('path');
const multer = require('multer');
const Event = require('../models/Event');
const VolunteerEvent = require('../models/VolunteerEvent');
const Notification = require('../models/Notification');
const { authenticate, authorizeAdmin } = require('../middleware/auth');
const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '..', '..', 'uploads'));
  },
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, unique + '-' + file.originalname);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp/;
    const ext = allowed.test(file.mimetype);
    if (ext) cb(null, true);
    else cb(new Error('Only image files (jpeg, png, gif, webp) are allowed'));
  }
});

router.get('/', authenticate, async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;

    const total = await Event.countDocuments(filter);
    const events = await Event.find(filter).sort({ event_date: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const eventIds = events.map(e => e._id);
    const participationCounts = await VolunteerEvent.aggregate([
      { $match: { event: { $in: eventIds } } },
      { $group: { _id: '$event', count: { $sum: 1 } } }
    ]);
    const countMap = {};
    participationCounts.forEach(p => { countMap[p._id.toString()] = p.count; });

    const eventsWithCount = events.map(e => ({
      ...e.toObject(),
      participant_count: countMap[e._id.toString()] || 0
    }));

    const allEvents = await Event.find();
    const upcoming = allEvents.filter(e => e.status === 'upcoming').length;
    const completed = allEvents.filter(e => e.status === 'completed').length;

    res.json({
      events: eventsWithCount,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
      stats: { upcoming, completed, total: allEvents.length }
    });
  } catch (error) {
    console.error('Fetch events error:', error);
    res.status(500).json({ error: 'Failed to fetch events' });
  }
});

router.get('/upcoming', authenticate, async (req, res) => {
  try {
    const events = await Event.find({
      event_date: { $gte: new Date() },
      status: 'upcoming'
    }).sort({ event_date: 1 });

    const eventIds = events.map(e => e._id);
    const counts = await VolunteerEvent.aggregate([
      { $match: { event: { $in: eventIds } } },
      { $group: { _id: '$event', count: { $sum: 1 } } }
    ]);
    const countMap = {};
    counts.forEach(p => { countMap[p._id.toString()] = p.count; });

    res.json(events.map(e => ({ ...e.toObject(), participant_count: countMap[e._id.toString()] || 0 })));
  } catch (error) {
    console.error('Fetch upcoming events error:', error);
    res.status(500).json({ error: 'Failed to fetch events' });
  }
});

router.post('/', authenticate, authorizeAdmin, async (req, res) => {
  try {
    const { event_name, event_date, location, description } = req.body;
    if (!event_name || !event_date) {
      return res.status(400).json({ error: 'Event name and date are required' });
    }

    const event = await Event.create({ event_name, event_date: new Date(event_date), location, description });
    res.status(201).json({ message: 'Event created successfully', event_id: event._id });
  } catch (error) {
    console.error('Create event error:', error);
    res.status(500).json({ error: 'Failed to create event' });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found' });

    const count = await VolunteerEvent.countDocuments({ event: event._id });

    const assignments = await VolunteerEvent.find({ event: event._id })
      .populate('volunteer', 'full_name email mobile city');

    res.json({
      ...event.toObject(),
      participant_count: count,
      participants: assignments.map(a => ({
        ...a.volunteer.toObject(),
        participation_status: a.status,
        assigned_at: a.assigned_at,
        completion_image: a.completion_image,
        completion_notes: a.completion_notes
      }))
    });
  } catch (error) {
    console.error('Fetch event error:', error);
    res.status(500).json({ error: 'Failed to fetch event' });
  }
});

router.put('/:id', authenticate, authorizeAdmin, async (req, res) => {
  try {
    const { event_name, event_date, location, description, status } = req.body;
    const updates = {};
    if (event_name) updates.event_name = event_name;
    if (event_date) updates.event_date = new Date(event_date);
    if (location !== undefined) updates.location = location;
    if (description !== undefined) updates.description = description;
    if (status) updates.status = status;

    const event = await Event.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!event) return res.status(404).json({ error: 'Event not found' });

    res.json({ message: 'Event updated successfully' });
  } catch (error) {
    console.error('Update event error:', error);
    res.status(500).json({ error: 'Failed to update event' });
  }
});

router.delete('/:id', authenticate, authorizeAdmin, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found' });

    await Event.findByIdAndDelete(req.params.id);

    await VolunteerEvent.updateMany(
      { event: req.params.id },
      { status: 'removed' }
    );
    res.json({ message: 'Event deleted. Volunteers can still see their assignment history.' });
  } catch (error) {
    console.error('Delete event error:', error);
    res.status(500).json({ error: 'Failed to delete event' });
  }
});

router.post('/:id/assign', authenticate, authorizeAdmin, async (req, res) => {
  try {
    const { volunteer_ids } = req.body;
    if (!volunteer_ids || !Array.isArray(volunteer_ids) || volunteer_ids.length === 0) {
      return res.status(400).json({ error: 'Please select at least one volunteer' });
    }

    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found' });

    let assigned = 0;
    for (const vid of volunteer_ids) {
      const existing = await VolunteerEvent.findOne({ volunteer: vid, event: req.params.id });
      if (!existing) {
        await VolunteerEvent.create({ volunteer: vid, event: req.params.id, status: 'assigned' });
        await Notification.create({
          volunteer: vid,
          title: 'Event Assigned',
          message: `You have been assigned to "${event.event_name}" on ${event.event_date.toLocaleDateString()}.`,
          type: 'event'
        });
        assigned++;
      }
    }

    res.json({ message: `${assigned} volunteer(s) assigned successfully` });
  } catch (error) {
    console.error('Assign volunteers error:', error);
    res.status(500).json({ error: 'Failed to assign volunteers' });
  }
});

router.patch('/:eventId/participants/:volunteerId', authenticate, authorizeAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    if (!['assigned', 'attended', 'absent', 'completed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const update = { status };
    if (status === 'completed') update.completed_at = new Date();

    const ve = await VolunteerEvent.findOneAndUpdate(
      { volunteer: req.params.volunteerId, event: req.params.eventId },
      update,
      { new: true }
    );
    if (!ve) return res.status(404).json({ error: 'Assignment not found' });

    if (status === 'completed') {
      await Notification.create({
        volunteer: req.params.volunteerId,
        title: 'Completion Approved',
        message: 'Your event completion has been approved by admin.',
        type: 'event'
      });
    }

    res.json({ message: 'Participation status updated' });
  } catch (error) {
    console.error('Update participation error:', error);
    res.status(500).json({ error: 'Failed to update status' });
  }
});

router.post('/:eventId/submit-completion', authenticate, upload.single('image'), async (req, res) => {
  try {
    const { notes } = req.body;
    const volunteerId = req.user.id;

    const ve = await VolunteerEvent.findOne({
      volunteer: volunteerId,
      event: req.params.eventId
    });

    if (!ve) return res.status(404).json({ error: 'Assignment not found' });
    if (ve.status !== 'assigned') return res.status(400).json({ error: 'Event is not in assigned status' });

    const update = {
      status: 'pending_completion',
      completion_notes: notes || '',
      completion_image: req.file ? '/uploads/' + req.file.filename : null
    };

    await VolunteerEvent.findByIdAndUpdate(ve._id, update);

    const event = await Event.findById(req.params.eventId);

    await Notification.create({
      volunteer: volunteerId,
      title: 'Completion Submitted',
      message: `Your completion for "${event.event_name}" has been submitted for admin approval.`,
      type: 'event'
    });

    res.json({ message: 'Completion submitted for admin approval', status: 'pending_completion' });
  } catch (error) {
    console.error('Submit completion error:', error);
    res.status(500).json({ error: 'Failed to submit completion' });
  }
});

router.patch('/:eventId/approve-completion/:volunteerId', authenticate, authorizeAdmin, async (req, res) => {
  try {
    const { action } = req.body;
    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ error: 'Action must be "approve" or "reject"' });
    }

    const ve = await VolunteerEvent.findOne({
      volunteer: req.params.volunteerId,
      event: req.params.eventId
    });

    if (!ve) return res.status(404).json({ error: 'Assignment not found' });
    if (ve.status !== 'pending_completion') return res.status(400).json({ error: 'No pending completion request' });

    if (action === 'approve') {
      ve.status = 'completed';
      ve.completed_at = new Date();
      await ve.save();

      const event = await Event.findById(req.params.eventId);
      await Notification.create({
        volunteer: req.params.volunteerId,
        title: 'Completion Approved!',
        message: `Your completion for "${event.event_name}" has been approved. Thank you for your service!`,
        type: 'event'
      });

      return res.json({ message: 'Completion approved successfully', status: 'completed' });
    } else {
      ve.status = 'assigned';
      ve.completion_image = null;
      ve.completion_notes = '';
      await ve.save();

      const event = await Event.findById(req.params.eventId);
      await Notification.create({
        volunteer: req.params.volunteerId,
        title: 'Completion Rejected',
        message: `Your completion for "${event.event_name}" was not approved. Please contact admin for details.`,
        type: 'event'
      });

      return res.json({ message: 'Completion rejected', status: 'assigned' });
    }
  } catch (error) {
    console.error('Approve completion error:', error);
    res.status(500).json({ error: 'Failed to process completion' });
  }
});

module.exports = router;
