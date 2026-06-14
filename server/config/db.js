const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Admin = require('../models/Admin');

const connectDB = async () => {
  const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/naye_pankh';

  try {
    await mongoose.connect(uri);
    console.log('MongoDB connected successfully');

    const adminCount = await Admin.countDocuments();
    if (adminCount === 0) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await Admin.create({
        username: 'admin',
        email: 'admin@nayepankh.org',
        password: hashedPassword,
        full_name: 'System Administrator'
      });
      console.log('Default admin created (username: admin, password: admin123)');
    }
  } catch (error) {
    console.error('MongoDB connection error:', error.message);
    console.error('Make sure MongoDB is running on your machine.');
    process.exit(1);
  }
};

module.exports = connectDB;
