const express = require('express');
const router = express.Router();
const { getDB, saveDB } = require('../db');
const { authenticateToken, requireRole } = require('../middleware/auth');

// Get all huts (public)
router.get('/', (req, res) => {
  const { search, category } = req.query;
  const db = getDB();

  let huts = db.huts || [];

  if (search) {
    const q = search.toLowerCase();
    huts = huts.filter(h =>
      h.name.toLowerCase().includes(q) ||
      h.description.toLowerCase().includes(q) ||
      h.location.toLowerCase().includes(q)
    );
  }

  if (category && category !== 'All') {
    huts = huts.filter(h => h.category === category);
  }

  res.json(huts);
});

// Get single hut details with menu items
router.get('/:id', (req, res) => {
  const db = getDB();
  const hut = db.huts.find(h => h.id === req.params.id);
  if (!hut) {
    return res.status(404).json({ error: 'Hut not found' });
  }

  const items = db.menuItems.filter(item => item.hutId === hut.id);
  res.json({
    ...hut,
    menu: items
  });
});

// Admin: Add New Hut
router.post('/', authenticateToken, requireRole(['admin']), (req, res) => {
  const { name, description, location, hours, category, coverImage } = req.body;
  if (!name || !location) {
    return res.status(400).json({ error: 'Hut Name and Location are required' });
  }

  const db = getDB();
  const hutId = `hut-${Date.now()}`;
  const newHut = {
    id: hutId,
    name,
    description: description || 'Delicious freshly prepared food for QAU students.',
    location,
    coordinates: { lat: 33.7475 + (Math.random() * 0.004 - 0.002), lng: 73.1385 + (Math.random() * 0.004 - 0.002) },
    hours: hours || '08:00 AM - 10:00 PM',
    isOpen: true,
    rating: 5.0,
    coverImage: coverImage || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
    category: category || 'Fast Food & Chai'
  };

  db.huts.push(newHut);
  saveDB(db);

  const io = req.app.get('socketio');
  if (io) io.emit('hut_created', newHut);

  res.status(201).json(newHut);
});

// Admin: Edit Hut Details
router.put('/:id', authenticateToken, requireRole(['admin']), (req, res) => {
  const db = getDB();
  const hut = db.huts.find(h => h.id === req.params.id);
  if (!hut) {
    return res.status(404).json({ error: 'Hut not found' });
  }

  Object.assign(hut, req.body);
  saveDB(db);

  const io = req.app.get('socketio');
  if (io) io.emit('hut_updated', hut);

  res.json(hut);
});

// Admin: Delete Hut
router.delete('/:id', authenticateToken, requireRole(['admin']), (req, res) => {
  const db = getDB();
  const index = db.huts.findIndex(h => h.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Hut not found' });
  }

  const deletedHut = db.huts.splice(index, 1)[0];
  // Remove menu items for this hut
  db.menuItems = db.menuItems.filter(item => item.hutId !== req.params.id);
  saveDB(db);

  const io = req.app.get('socketio');
  if (io) io.emit('hut_deleted', { id: req.params.id });

  res.json({ message: 'Hut and its menu items deleted successfully', id: req.params.id });
});

// Admin: Toggle Hut Open/Closed Status
router.put('/:id/toggle-open', authenticateToken, requireRole(['admin']), (req, res) => {
  const db = getDB();
  const hut = db.huts.find(h => h.id === req.params.id);
  if (!hut) {
    return res.status(404).json({ error: 'Hut not found' });
  }

  hut.isOpen = !hut.isOpen;
  saveDB(db);

  const io = req.app.get('socketio');
  if (io) io.emit('hut_updated', hut);

  res.json({ message: `Hut is now ${hut.isOpen ? 'OPEN' : 'CLOSED'}`, isOpen: hut.isOpen });
});

// Admin: Add Menu Item to Hut
router.post('/:id/menu', authenticateToken, requireRole(['admin']), (req, res) => {
  const { name, description, price, category, image } = req.body;
  if (!name || price === undefined || price === null) {
    return res.status(400).json({ error: 'Item name and price are required' });
  }

  const db = getDB();
  const hut = db.huts.find(h => h.id === req.params.id);
  if (!hut) {
    return res.status(404).json({ error: 'Hut not found' });
  }

  const newItem = {
    id: `item-${Date.now()}`,
    hutId: hut.id,
    name,
    description: description || '',
    price: Number(price),
    category: category || 'General',
    isAvailable: true,
    image: image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80'
  };

  db.menuItems.push(newItem);
  saveDB(db);

  const io = req.app.get('socketio');
  if (io) io.emit('menu_updated', { hutId: hut.id });

  res.status(201).json(newItem);
});

// Admin: Edit Menu Item
router.put('/:id/menu/:itemId', authenticateToken, requireRole(['admin']), (req, res) => {
  const db = getDB();
  const itemIndex = db.menuItems.findIndex(i => i.id === req.params.itemId && i.hutId === req.params.id);

  if (itemIndex === -1) {
    return res.status(404).json({ error: 'Menu item not found' });
  }

  const updatedItem = {
    ...db.menuItems[itemIndex],
    ...req.body,
    price: req.body.price !== undefined ? Number(req.body.price) : db.menuItems[itemIndex].price
  };

  db.menuItems[itemIndex] = updatedItem;
  saveDB(db);

  const io = req.app.get('socketio');
  if (io) io.emit('menu_updated', { hutId: req.params.id });

  res.json(updatedItem);
});

// Admin: Toggle Menu Item Stock Availability
router.patch('/:id/menu/:itemId/toggle-stock', authenticateToken, requireRole(['admin']), (req, res) => {
  const db = getDB();
  const item = db.menuItems.find(i => i.id === req.params.itemId && i.hutId === req.params.id);

  if (!item) {
    return res.status(404).json({ error: 'Menu item not found' });
  }

  item.isAvailable = !item.isAvailable;
  saveDB(db);

  const io = req.app.get('socketio');
  if (io) io.emit('menu_updated', { hutId: req.params.id });

  res.json({ message: `Item stock updated to ${item.isAvailable ? 'Available' : 'Out of Stock'}`, isAvailable: item.isAvailable });
});

// Admin: Delete Menu Item
router.delete('/:id/menu/:itemId', authenticateToken, requireRole(['admin']), (req, res) => {
  const db = getDB();
  const index = db.menuItems.findIndex(i => i.id === req.params.itemId && i.hutId === req.params.id);

  if (index === -1) {
    return res.status(404).json({ error: 'Menu item not found' });
  }

  db.menuItems.splice(index, 1);
  saveDB(db);

  const io = req.app.get('socketio');
  if (io) io.emit('menu_updated', { hutId: req.params.id });

  res.json({ message: 'Menu item deleted successfully' });
});

module.exports = router;
