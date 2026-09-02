const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { getDB, saveDB } = require('../db');
const { JWT_SECRET, authenticateToken } = require('../middleware/auth');

// Get list of QAU Hostels (Hostel 1 to 16)
router.get('/hostels', (req, res) => {
  const db = getDB();
  res.json(db.hostels || Array.from({ length: 16 }, (_, i) => `Hostel ${i + 1}`));
});

// Register User (Customer or Rider)
router.post('/register', (req, res) => {
  const { role, name, email, password, phone } = req.body;
  if (!role || !name || !email || !password || !phone) {
    return res.status(400).json({ error: 'Please provide all required fields' });
  }

  const db = getDB();
  const existingUser = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (existingUser) {
    return res.status(400).json({ error: 'An account with this email already exists' });
  }

  const userId = `usr-${Date.now()}`;
  let newUser = {
    id: userId,
    name,
    email: email.toLowerCase(),
    password,
    role,
    phone,
    createdAt: new Date().toISOString()
  };

  if (role === 'customer') {
    const { hostelName, roomNumber } = req.body;
    if (!hostelName || !roomNumber) {
      return res.status(400).json({ error: 'Hostel Name and Room Number are required for students' });
    }
    newUser.hostelName = hostelName;
    newUser.roomNumber = roomNumber;
    newUser.isApproved = true; // Customers are auto-approved
  } else if (role === 'rider') {
    const { vehicleType, cnic } = req.body;
    newUser.vehicleType = vehicleType || 'Bike';
    newUser.cnic = cnic || '';
    newUser.isApproved = false; // Riders require Admin approval
    newUser.isOnline = true;
    newUser.currentLocation = { lat: 33.7475, lng: 73.1385 };
  } else {
    return res.status(400).json({ error: 'Invalid user role' });
  }

  db.users.push(newUser);
  saveDB(db);

  if (!newUser.isApproved) {
    return res.json({
      message: 'Registration submitted successfully! Your rider account is pending Admin approval.',
      requiresApproval: true,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        isApproved: false
      }
    });
  }

  const token = jwt.sign(
    { id: newUser.id, email: newUser.email, role: newUser.role, name: newUser.name },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  res.status(201).json({
    message: 'Account created successfully',
    token,
    user: newUser
  });
});

// Login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const db = getDB();
  const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());

  if (!user || user.password !== password) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  if (!user.isApproved) {
    return res.status(403).json({
      error: 'Your account is currently pending Admin verification and approval.',
      requiresApproval: true
    });
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  res.json({
    token,
    user
  });
});

// Google Sign-In Endpoint (For Students)
router.post('/google', (req, res) => {
  const { email, name, picture, hostelName, roomNumber } = req.body;

  if (!email) {
    return res.status(400).json({ error: 'Google email is required' });
  }

  const db = getDB();
  let user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());

  if (!user) {
    // Automatically register student via Google
    user = {
      id: `usr-g-${Date.now()}`,
      name: name || email.split('@')[0],
      email: email.toLowerCase(),
      password: 'google_oauth_authenticated',
      role: 'customer',
      phone: '+923000000000',
      hostelName: hostelName || 'Hostel 1',
      roomNumber: roomNumber || '101',
      isApproved: true,
      picture: picture || '',
      provider: 'google',
      createdAt: new Date().toISOString()
    };
    db.users.push(user);
    saveDB(db);
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  res.json({
    message: 'Google Sign-In Successful',
    token,
    user
  });
});

// Get current authenticated profile
router.get('/me', authenticateToken, (req, res) => {
  const db = getDB();
  const user = db.users.find(u => u.id === req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  res.json(user);
});

module.exports = router;
