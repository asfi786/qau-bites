const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');
const { getDB, saveDB, QAU_COORDINATES } = require('./db');

const authRoutes = require('./routes/authRoutes');
const hutRoutes = require('./routes/hutRoutes');
const orderRoutes = require('./routes/orderRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
const server = http.createServer(app);

// Enable Socket.io with CORS
const io = socketIo(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

// Middleware (10MB limit for custom image upload Data URLs)
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Store socket instance on app
app.set('socketio', io);

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/huts', hutRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);

// General health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'QAU Bites Backend API', time: new Date().toISOString() });
});

// Serve static frontend in production mode
const clientBuildPath = path.join(__dirname, '../client/dist');
app.use(express.static(clientBuildPath));

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
    return next();
  }
  res.sendFile(path.join(clientBuildPath, 'index.html'), (err) => {
    if (err) next();
  });
});

// Real-time Socket.io Connection Logic
io.on('connection', (socket) => {
  console.log(`[Socket] New client connected: ${socket.id}`);

  socket.on('join_user_room', (userId) => {
    socket.join(`user_${userId}`);
  });

  socket.on('join_order_room', (orderId) => {
    socket.join(`order_${orderId}`);
  });

  socket.on('update_rider_location', ({ orderId, lat, lng }) => {
    const db = getDB();
    const order = db.orders.find(o => o.id === orderId);
    if (order) {
      order.riderLocation = { lat, lng };
      saveDB(db);
      io.emit(`order_location_${orderId}`, { lat, lng });
    }
  });

  socket.on('disconnect', () => {
    console.log(`[Socket] Client disconnected: ${socket.id}`);
  });
});

// Background GPS simulation ticker for active "On the Way" orders
setInterval(() => {
  const db = getDB();
  let modified = false;

  db.orders.forEach(order => {
    if (order.status === 'On the Way' && order.riderLocation) {
      const hut = db.huts.find(h => h.id === order.hutId);
      const targetHostel = QAU_COORDINATES.hostels[order.hostelName] || { lat: 33.7450, lng: 73.1400 };

      // Move rider slightly closer to hostel target
      const currentLat = order.riderLocation.lat;
      const currentLng = order.riderLocation.lng;
      const targetLat = targetHostel.lat;
      const targetLng = targetHostel.lng;

      const deltaLat = (targetLat - currentLat) * 0.15;
      const deltaLng = (targetLng - currentLng) * 0.15;

      if (Math.abs(deltaLat) > 0.00005 || Math.abs(deltaLng) > 0.00005) {
        order.riderLocation = {
          lat: currentLat + deltaLat,
          lng: currentLng + deltaLng
        };
        modified = true;
        io.emit(`order_location_${order.id}`, order.riderLocation);
      }
    }
  });

  if (modified) {
    saveDB(db);
  }
}, 3000);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 QAU Bites Backend running on http://localhost:${PORT}`);
});
