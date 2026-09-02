const express = require('express');
const router = express.Router();
const { getDB, saveDB, QAU_COORDINATES } = require('../db');
const { authenticateToken, requireRole } = require('../middleware/auth');

// Helper to push in-app notification
function addNotification(db, userId, title, message, type = 'info') {
  const notif = {
    id: `notif-${Date.now()}-${Math.floor(Math.random()*1000)}`,
    userId,
    title,
    message,
    type,
    read: false,
    timestamp: new Date().toISOString()
  };
  db.notifications.unshift(notif);
  return notif;
}

// 1. Create New Orders (Customer - Supports Multi-Hut Simultaneous Checkout)
router.post('/', authenticateToken, requireRole(['customer']), (req, res) => {
  const { items, hostelName, roomNumber, extraNotes, paymentMethod } = req.body;

  if (!items || !items.length || !hostelName || !roomNumber) {
    return res.status(400).json({ error: 'Missing required order fields' });
  }

  const db = getDB();

  // Group items by hutId to support multi-hut ordering simultaneously
  const itemsByHut = {};
  items.forEach(cartItem => {
    const hutId = cartItem.hutId;
    if (!itemsByHut[hutId]) {
      itemsByHut[hutId] = {
        hutId: cartItem.hutId,
        hutName: cartItem.hutName,
        items: []
      };
    }
    itemsByHut[hutId].items.push(cartItem);
  });

  const createdOrders = [];

  Object.values(itemsByHut).forEach(group => {
    const hut = db.huts.find(h => h.id === group.hutId);
    if (!hut || !hut.isOpen) {
      return; // Skip closed or non-existent huts
    }

    let subtotal = 0;
    const processedItems = group.items.map(cartItem => {
      const menuItem = db.menuItems.find(m => m.id === cartItem.id);
      const itemPrice = menuItem ? menuItem.price : cartItem.price;
      const qty = cartItem.quantity || 1;
      subtotal += itemPrice * qty;
      return {
        id: cartItem.id,
        name: menuItem ? menuItem.name : cartItem.name,
        price: itemPrice,
        quantity: qty
      };
    });

    const deliveryFee = 50; // Standard flat campus delivery fee per order
    const totalAmount = subtotal + deliveryFee;
    const orderId = `ord-${Math.floor(1000 + Math.random() * 9000)}`;

    const newOrder = {
      id: orderId,
      customerId: req.user.id,
      customerName: req.user.name,
      customerPhone: req.user.phone || '+923001234567',
      hostelName,
      roomNumber,
      extraNotes: extraNotes || '',
      hutId: hut.id,
      hutName: hut.name,
      riderId: null,
      riderName: null,
      riderPhone: null,
      items: processedItems,
      subtotal,
      deliveryFee,
      totalAmount,
      paymentMethod: paymentMethod || 'Cash on Delivery',
      status: 'Placed',
      history: [
        { status: 'Placed', timestamp: new Date().toISOString() }
      ],
      riderLocation: hut.coordinates || { lat: 33.7475, lng: 73.1385 },
      createdAt: new Date().toISOString()
    };

    db.orders.unshift(newOrder);
    createdOrders.push(newOrder);

    // Socket broadcast
    const io = req.app.get('socketio');
    if (io) {
      io.emit('order_created', newOrder);
    }
  });

  saveDB(db);

  if (createdOrders.length === 0) {
    return res.status(400).json({ error: 'Selected huts are currently closed for orders' });
  }

  res.status(201).json(createdOrders.length === 1 ? createdOrders[0] : createdOrders);
});

// 2. Get Customer Orders
router.get('/customer', authenticateToken, requireRole(['customer']), (req, res) => {
  const db = getDB();
  const customerOrders = db.orders.filter(o => o.customerId === req.user.id);
  res.json(customerOrders);
});

// 3. Get Hut Orders (Admin)
router.get('/hut/:hutId', authenticateToken, (req, res) => {
  const db = getDB();
  const hutOrders = db.orders.filter(o => o.hutId === req.params.hutId);
  res.json(hutOrders);
});

// 4. Get Available Orders Pool (Rider)
router.get('/available-pool', authenticateToken, requireRole(['rider', 'admin']), (req, res) => {
  const db = getDB();
  const available = db.orders.filter(o =>
    (o.status === 'Ready for Pickup' || o.status === 'Accepted by Hut' || o.status === 'Preparing' || o.status === 'Placed') && !o.riderId
  );
  res.json(available);
});

// 5. Get Rider Orders (Rider)
router.get('/rider', authenticateToken, requireRole(['rider', 'admin']), (req, res) => {
  const db = getDB();
  const riderOrders = db.orders.filter(o => o.riderId === req.user.id);
  res.json(riderOrders);
});

// 6. Get Single Order Detail
router.get('/:id', authenticateToken, (req, res) => {
  const db = getDB();
  const order = db.orders.find(o => o.id === req.params.id);
  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }
  res.json(order);
});

// 7. Rider Claims an Order from Pool
router.put('/:id/claim', authenticateToken, requireRole(['rider', 'admin']), (req, res) => {
  const db = getDB();
  const order = db.orders.find(o => o.id === req.params.id);

  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  if (order.riderId && order.riderId !== req.user.id) {
    return res.status(400).json({ error: 'Order has already been claimed by another rider' });
  }

  const riderUser = db.users.find(u => u.id === req.user.id);

  order.riderId = req.user.id;
  order.riderName = req.user.name;
  order.riderPhone = riderUser ? riderUser.phone : '+923459998877';
  order.status = 'Accepted by Rider';

  order.history.push({ status: order.status, timestamp: new Date().toISOString() });

  addNotification(db, order.customerId, 'Rider Assigned 🛵', `${req.user.name} will deliver your food!`, 'info');

  saveDB(db);

  const io = req.app.get('socketio');
  if (io) {
    io.emit(`order_updated_${order.id}`, order);
    io.emit('order_status_broadcast', order);
  }

  res.json(order);
});

// 8. Update Order Status (State Machine transition)
router.put('/:id/status', authenticateToken, (req, res) => {
  const { status } = req.body;
  const validStatuses = [
    'Placed',
    'Accepted by Hut',
    'Preparing',
    'Ready for Pickup',
    'Accepted by Rider',
    'Picked Up',
    'On the Way',
    'Delivered',
    'Cancelled'
  ];

  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid status state transition' });
  }

  const db = getDB();
  const order = db.orders.find(o => o.id === req.params.id);

  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  order.status = status;
  order.history.push({ status, timestamp: new Date().toISOString() });

  const hut = db.huts.find(h => h.id === order.hutId);
  const hostelCoords = QAU_COORDINATES.hostels[order.hostelName] || { lat: 33.7450, lng: 73.1400 };

  if (status === 'Picked Up' || status === 'On the Way') {
    order.riderLocation = hut ? hut.coordinates : { lat: 33.7475, lng: 73.1385 };
  } else if (status === 'Delivered') {
    order.riderLocation = hostelCoords;
  }

  let notifMsg = `Order #${order.id} is now ${status}.`;
  if (status === 'Accepted by Hut') notifMsg = `${order.hutName} accepted your order #${order.id}!`;
  if (status === 'Preparing') notifMsg = `Your food from ${order.hutName} is being freshly cooked 🍳!`;
  if (status === 'Ready for Pickup') notifMsg = `Food ready at ${order.hutName}! Waiting for rider pickup.`;
  if (status === 'Picked Up') notifMsg = `Rider picked up food from ${order.hutName}. Heading to ${order.hostelName}!`;
  if (status === 'On the Way') notifMsg = `Rider is on the way to ${order.hostelName}!`;
  if (status === 'Delivered') notifMsg = `Order Delivered 🎉 Enjoy your food!`;

  addNotification(db, order.customerId, `Order ${status}`, notifMsg, status === 'Delivered' ? 'success' : 'info');

  saveDB(db);

  const io = req.app.get('socketio');
  if (io) {
    io.emit(`order_updated_${order.id}`, order);
    io.emit('order_status_broadcast', order);
  }

  res.json(order);
});

// 9. Get In-App Chat for Order
router.get('/:id/chat', authenticateToken, (req, res) => {
  const db = getDB();
  const messages = db.chats.filter(c => c.orderId === req.params.id);
  res.json(messages);
});

// 10. Post In-App Chat Message
router.post('/:id/chat', authenticateToken, (req, res) => {
  const { message } = req.body;
  if (!message || !message.trim()) {
    return res.status(400).json({ error: 'Message content cannot be empty' });
  }

  const db = getDB();
  const order = db.orders.find(o => o.id === req.params.id);
  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  const newChat = {
    id: `chat-${Date.now()}`,
    orderId: order.id,
    senderId: req.user.id,
    senderName: req.user.name,
    senderRole: req.user.role,
    message: message.trim(),
    timestamp: new Date().toISOString()
  };

  db.chats.push(newChat);
  saveDB(db);

  const io = req.app.get('socketio');
  if (io) {
    io.emit(`chat_message_${order.id}`, newChat);
  }

  res.status(201).json(newChat);
});

// 11. User Notifications
router.get('/user/notifications', authenticateToken, (req, res) => {
  const db = getDB();
  const userNotifs = db.notifications.filter(n => n.userId === req.user.id);
  res.json(userNotifs);
});

router.put('/user/notifications/read-all', authenticateToken, (req, res) => {
  const db = getDB();
  db.notifications.forEach(n => {
    if (n.userId === req.user.id) n.read = true;
  });
  saveDB(db);
  res.json({ message: 'Notifications marked as read' });
});

module.exports = router;
