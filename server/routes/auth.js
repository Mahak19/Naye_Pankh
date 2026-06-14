const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const Volunteer = require('../models/Volunteer');
const Admin = require('../models/Admin');
const Notification = require('../models/Notification');
const { authenticate } = require('../middleware/auth');
const router = express.Router();

router.post('/volunteer/register', async (req, res) => {
  try {
    const {
      full_name, email, mobile, gender, dob, address, city, state, pincode,
      qualification, college, occupation, interest, availability,
      experience, motivation, emergency_name, emergency_relationship, emergency_phone,
      password
    } = req.body;

    if (!full_name || !email || !mobile || !gender || !dob || !password) {
      return res.status(400).json({ error: 'Required fields are missing' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    const mobileDigits = mobile.replace(/[^0-9]/g, '');
    if (mobileDigits.length < 10 || mobileDigits.length > 15) {
      return res.status(400).json({ error: 'Invalid mobile number' });
    }

    const existing = await Volunteer.findOne({
      $or: [{ email: email.toLowerCase() }, { mobile }]
    });
    if (existing) {
      return res.status(409).json({ error: 'A volunteer with this email or mobile already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const volunteer = await Volunteer.create({
      full_name, email: email.toLowerCase(), mobile, gender, dob: new Date(dob),
      address, city, state, pincode, qualification, college, occupation,
      interest, availability, experience, motivation,
      emergency_name, emergency_relationship, emergency_phone,
      password: hashedPassword
    });

    await Notification.create({
      volunteer: volunteer._id,
      title: 'Welcome to NayePankh Foundation!',
      message: 'Thank you for registering as a volunteer. Your registration is pending admin approval.',
      type: 'registration'
    });

    res.status(201).json({
      message: 'Registration successful! Welcome to NayePankh Foundation.',
      volunteer_id: volunteer.volunteerId,
      id: volunteer._id
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

router.post('/volunteer/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const volunteer = await Volunteer.findOne({ email: email.toLowerCase() });
    if (!volunteer) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, volunteer.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (volunteer.status === 'pending') {
      return res.status(403).json({ error: 'Your account is pending admin approval.' });
    }
    if (volunteer.status === 'rejected') {
      return res.status(403).json({ error: 'Your registration has been rejected. Please contact admin.' });
    }

    const token = jwt.sign(
      { id: volunteer._id, email: volunteer.email, role: 'volunteer' },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );

    res.json({
      token,
      user: { id: volunteer._id, name: volunteer.full_name, email: volunteer.email, role: 'volunteer' }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

router.post('/admin/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const admin = await Admin.findOne({
      $or: [{ username }, { email: username.toLowerCase() }]
    });
    if (!admin) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: admin._id, email: admin.email, role: 'admin', username: admin.username },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );

    res.json({
      token,
      user: { id: admin._id, name: admin.full_name, username: admin.username, role: 'admin' }
    });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required' });

    const volunteer = await Volunteer.findOne({ email: email.toLowerCase() });
    if (volunteer) {
      const resetToken = crypto.randomBytes(32).toString('hex');
      volunteer.reset_token = resetToken;
      volunteer.reset_expiry = new Date(Date.now() + 3600000);
      await volunteer.save();
    }

    res.json({ message: 'If the email exists, a reset link has been sent.' });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Something went wrong' });
  }
});

router.post('/reset-password', async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) return res.status(400).json({ error: 'Token and new password are required' });

    const volunteer = await Volunteer.findOne({
      reset_token: token,
      reset_expiry: { $gt: new Date() }
    });
    if (!volunteer) return res.status(400).json({ error: 'Invalid or expired token' });

    volunteer.password = await bcrypt.hash(password, 10);
    volunteer.reset_token = null;
    volunteer.reset_expiry = null;
    await volunteer.save();

    res.json({ message: 'Password reset successful. You can now login.' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Password reset failed' });
  }
});

router.get('/me', authenticate, async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      const admin = await Admin.findById(req.user.id).select('-password');
      if (!admin) return res.status(404).json({ error: 'User not found' });
      return res.json({ user: { ...admin.toObject(), role: 'admin' } });
    }

    const volunteer = await Volunteer.findById(req.user.id).select('-password -reset_token -reset_expiry');
    if (!volunteer) return res.status(404).json({ error: 'User not found' });
    const data = volunteer.toObject();
    data.volunteer_id = volunteer.volunteerId;
    res.json({ user: { ...data, role: 'volunteer' } });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

module.exports = router;
