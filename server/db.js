const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, 'data.json');

// QAU Coordinates reference for live mapping
const QAU_COORDINATES = {
  center: { lat: 33.7475, lng: 73.1385 },
  huts: {
    'hut-1': { lat: 33.7482, lng: 73.1370, name: 'New Cafe (Main Library)' },
    'hut-2': { lat: 33.7460, lng: 73.1405, name: 'Sabri Hut (Social Sciences)' },
    'hut-3': { lat: 33.7495, lng: 73.1360, name: 'Bio Cafe (Bio Sciences)' },
    'hut-4': { lat: 33.7445, lng: 73.1390, name: 'Cheezious Express (Boys Hostels)' },
    'hut-5': { lat: 33.7470, lng: 73.1420, name: 'Central Tuck Shop' }
  },
  hostels: {}
};

// Generate coordinates for Hostels 1 to 16
for (let i = 1; i <= 16; i++) {
  const coords = { lat: 33.7430 + (i * 0.0008), lng: 73.1380 + (i * 0.0005) };
  QAU_COORDINATES.hostels[`Hostel ${i}`] = coords;
  QAU_COORDINATES.hostels[`Hostel No. ${i}`] = coords;
  QAU_COORDINATES.hostels[`${i}`] = coords;
}

const hostelsList = Array.from({ length: 16 }, (_, i) => `Hostel ${i + 1}`);

const initialData = {
  users: [
    {
      id: 'usr-admin',
      name: 'QAU Platform Admin',
      email: 'qaubites.admin@gmail.com',
      password: 'Admin@123',
      role: 'admin',
      phone: '+923000000000',
      isApproved: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'usr-student',
      name: 'Ali Hassan',
      email: 'student@qau.edu.pk',
      password: 'password123',
      role: 'customer',
      phone: '+923125551234',
      hostelName: 'Hostel 1',
      roomNumber: '', // Blank by default
      isApproved: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'usr-rider1',
      name: 'Usama Khan (QAU Rider)',
      email: 'rider@qau.edu.pk',
      password: 'password123',
      role: 'rider',
      phone: '+923459998877',
      vehicleType: 'Bike',
      cnic: '37405-1234567-9',
      isApproved: true,
      isOnline: true,
      currentLocation: { lat: 33.7482, lng: 73.1370 },
      createdAt: new Date().toISOString()
    },
    {
      id: 'usr-rider2-pending',
      name: 'Hamza Bilal',
      email: 'pendingrider@qau.edu.pk',
      password: 'password123',
      role: 'rider',
      phone: '+923214443322',
      vehicleType: 'On Foot',
      cnic: '37405-9876543-1',
      isApproved: false,
      createdAt: new Date().toISOString()
    }
  ],

  huts: [
    {
      id: 'hut-1',
      name: 'New Cafe (Main Library)',
      description: 'Famous for crispy Zinger Burgers, piping hot Chai, and freshly fried Samosas near QAU Central Library.',
      location: 'Near Central Library & Student Financial Aid Office',
      coordinates: QAU_COORDINATES.huts['hut-1'],
      hours: '08:00 AM - 11:00 PM',
      isOpen: true,
      rating: 4.8,
      coverImage: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
      category: 'Fast Food & Chai'
    },
    {
      id: 'hut-2',
      name: 'Sabri Hut (Social Sciences)',
      description: 'Authentic QAU Doodh Patti, Special Chicken Roll Paratha, Anda Shami, and freshly made Biryani.',
      location: 'Social Sciences Block / Spirit Ground',
      coordinates: QAU_COORDINATES.huts['hut-2'],
      hours: '09:00 AM - 10:30 PM',
      isOpen: true,
      rating: 4.9,
      coverImage: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80',
      category: 'Desi & Parathas'
    },
    {
      id: 'hut-3',
      name: 'Bio Cafe (Bio Sciences)',
      description: 'Healthy juices, fresh sandwiches, fruit chats, and hot coffee for biological sciences students.',
      location: 'Department of Biological Sciences',
      coordinates: QAU_COORDINATES.huts['hut-3'],
      hours: '08:30 AM - 08:00 PM',
      isOpen: true,
      rating: 4.6,
      coverImage: 'https://images.unsplash.com/photo-1509722747041-616f39b57569?auto=format&fit=crop&w=800&q=80',
      category: 'Juices & Healthy'
    },
    {
      id: 'hut-4',
      name: 'Cheezious Express (Boys Hostels)',
      description: 'Loaded Cheese Fries, Pizza Slices, Spicy Loaded Burgers, and Wings for late night hostel hunger.',
      location: 'Boys Hostel Gate Complex',
      coordinates: QAU_COORDINATES.huts['hut-4'],
      hours: '11:00 AM - 01:00 AM',
      isOpen: true,
      rating: 4.7,
      coverImage: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80',
      category: 'Fast Food & Pizza'
    },
    {
      id: 'hut-5',
      name: 'Central Tuck Shop',
      description: 'Quick snacks, packaged biscuits, chilled sodas, water bottles, and instant noodles.',
      location: 'Central Workshop / Bus Terminal Spot',
      coordinates: QAU_COORDINATES.huts['hut-5'],
      hours: '07:30 AM - 11:30 PM',
      isOpen: true,
      rating: 4.5,
      coverImage: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80',
      category: 'Snacks & Drinks'
    }
  ],

  menuItems: [
    {
      id: 'item-101',
      hutId: 'hut-1',
      name: 'QAU Special Zinger Burger',
      description: 'Crispy fried chicken breast fillet, iceberg lettuce, mayo & secret green chutney',
      price: 320,
      category: 'Fast Food',
      isAvailable: true,
      image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80'
    },
    {
      id: 'item-102',
      hutId: 'hut-1',
      name: 'Special Chicken Paratha Roll',
      description: 'Crispy lachha paratha stuffed with grilled chicken tikka chunks and mint yogurt sauce',
      price: 240,
      category: 'Desi',
      isAvailable: true,
      image: 'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?auto=format&fit=crop&w=600&q=80'
    },
    {
      id: 'item-103',
      hutId: 'hut-1',
      name: 'QAU Library Matka Doodh Patti',
      description: 'Strong cardamom milk tea cooked slow in clay pot',
      price: 80,
      category: 'Chai & Snacks',
      isAvailable: true,
      image: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=600&q=80'
    },
    {
      id: 'item-104',
      hutId: 'hut-1',
      name: 'Samosa Chaat (Double)',
      description: 'Two potato samosas crushed with spicy chana curry, sweet tamarind chutney & fresh onions',
      price: 150,
      category: 'Chai & Snacks',
      isAvailable: true,
      image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80'
    },
    {
      id: 'item-201',
      hutId: 'hut-2',
      name: 'Sabri Special Chicken Biryani',
      description: 'Aromatic long-grain basmati rice cooked with tender chicken and authentic spices',
      price: 280,
      category: 'Desi',
      isAvailable: true,
      image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80'
    },
    {
      id: 'item-202',
      hutId: 'hut-2',
      name: 'Desi Ghee Anda Shami Burger',
      description: 'Traditional lentil-beef shami kebab toasted in desi ghee with fried egg and onions',
      price: 190,
      category: 'Desi',
      isAvailable: true,
      image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=600&q=80'
    }
  ],

  hostels: hostelsList,

  orders: [
    {
      id: 'ord-8801',
      customerId: 'usr-student',
      customerName: 'Ali Hassan',
      customerPhone: '+923125551234',
      hostelName: 'Hostel 1',
      roomNumber: '',
      extraNotes: 'Less spicy please, call before arriving',
      hutId: 'hut-1',
      hutName: 'New Cafe (Main Library)',
      riderId: 'usr-rider1',
      riderName: 'Usama Khan (QAU Rider)',
      riderPhone: '+923459998877',
      items: [
        { id: 'item-101', name: 'QAU Special Zinger Burger', price: 320, quantity: 2 },
        { id: 'item-103', name: 'QAU Library Matka Doodh Patti', price: 80, quantity: 2 }
      ],
      subtotal: 800,
      deliveryFee: 50,
      totalAmount: 850,
      paymentMethod: 'Cash on Delivery',
      status: 'On the Way',
      history: [
        { status: 'Placed', timestamp: new Date(Date.now() - 25 * 60 * 1000).toISOString() },
        { status: 'Accepted by Hut', timestamp: new Date(Date.now() - 22 * 60 * 1000).toISOString() },
        { status: 'Preparing', timestamp: new Date(Date.now() - 20 * 60 * 1000).toISOString() },
        { status: 'Ready for Pickup', timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString() },
        { status: 'Accepted by Rider', timestamp: new Date(Date.now() - 8 * 60 * 1000).toISOString() },
        { status: 'Picked Up', timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString() },
        { status: 'On the Way', timestamp: new Date(Date.now() - 2 * 60 * 1000).toISOString() }
      ],
      riderLocation: { lat: 33.7460, lng: 73.1375 },
      createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString()
    }
  ],

  chats: [],
  notifications: []
};

function getDB() {
  if (!fs.existsSync(DB_FILE)) {
    saveDB(initialData);
    return initialData;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const data = JSON.parse(raw);
    data.hostels = hostelsList;
    return data;
  } catch (err) {
    console.error('Error reading db file:', err);
    saveDB(initialData);
    return initialData;
  }
}

function saveDB(data) {
  // Write to a temp file first, then rename, so a crash mid-write cannot corrupt data.json
  const tmpFile = DB_FILE + '.tmp';
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

module.exports = {
  getDB,
  saveDB,
  QAU_COORDINATES
};
