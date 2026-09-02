const express = require('express');
const router = express.Router();
const { getDB, saveDB } = require('../db');
const { authenticateToken, requireRole } = require('../middleware/auth');

// Apply admin protection to all routes in this file
router.use(authenticateToken, requireRole(['admin']));

// Get Admin Analytics Dashboard Stats
router.get('/stats', (req, res) => {
  const db = getDB();

  const totalOrders = db.orders.length;
  const activeHuts = db.huts.filter(h => h.isOpen).length;
  const totalRiders = db.users.filter(u => u.role === 'rider' && u.isApproved).length;
  const pendingApprovals = db.users.filter(u => !u.isApproved).length;

  const totalRevenue = db.orders.reduce((acc, o) => {
    if (o.status !== 'Cancelled') return acc + (o.totalAmount || 0);
    return acc;
  }, 0);

  const deliveredOrders = db.orders.filter(o => o.status === 'Delivered').length;

  res.json({
    totalOrders,
    deliveredOrders,
    activeHuts,
    totalRiders,
    pendingApprovals,
    totalRevenue
  });
});

// Get Pending Registrations (Riders and Hut Owners)
router.get('/pending-approvals', (req, res) => {
  const db = getDB();
  const pendingUsers = db.users.filter(u => !u.isApproved);
  res.json(pendingUsers);
});

// Approve User (Rider or Hut Owner)
router.put('/approve-user/:id', (req, res) => {
  const db = getDB();
  const user = db.users.find(u => u.id === req.params.id);

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  user.isApproved = true;

  // If approving a hut owner, make sure their hut is marked active
  if (user.role === 'hut_owner') {
    const hut = db.huts.find(h => h.ownerId === user.id || h.name === user.hutName);
    if (hut) {
      hut.ownerId = user.id;
      hut.isOpen = true;
    }
  }

  saveDB(db);

  const io = req.app.get('socketio');
  if (io) {
    io.emit('user_approved', user);
  }

  res.json({ message: `User ${user.name} approved successfully`, user });
});

// Reject User Registration
router.put('/reject-user/:id', (req, res) => {
  const db = getDB();
  const index = db.users.findIndex(u => u.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ error: 'User not found' });
  }

  const rejectedUser = db.users[index];
  db.users.splice(index, 1);

  // Clean up associated hut if any
  if (rejectedUser.role === 'hut_owner') {
    const hutIndex = db.huts.findIndex(h => h.ownerId === rejectedUser.id);
    if (hutIndex !== -1) {
      db.huts.splice(hutIndex, 1);
    }
  }

  saveDB(db);
  res.json({ message: `User ${rejectedUser.name} rejected and removed` });
});

// Get All Platform Users
router.get('/all-users', (req, res) => {
  const db = getDB();
  res.json(db.users);
});

// Get All Orders across QAU
router.get('/all-orders', (req, res) => {
  const db = getDB();
  res.json(db.orders);
});

module.exports = router;
