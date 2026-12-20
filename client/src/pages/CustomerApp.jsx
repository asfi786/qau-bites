import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import LiveTracker from '../components/LiveTracker';
import ChatModal from '../components/ChatModal';
import {
  Search, Utensils, Star, Clock, MapPin, ShoppingBag, Plus, Minus,
  Trash2, Send, MessageSquare, ChevronRight, Check, AlertCircle, Home, ListOrdered, User, Store, Zap
} from 'lucide-react';
import { API_BASE } from '../config';

export default function CustomerApp({ isCartOpen, setIsCartOpen, cart, setCart }) {
  const { user, token } = useAuth();
  const { socket, showToast } = useSocket();

  const [activeTab, setActiveTab] = useState('browse'); // 'browse', 'active_order', 'history', 'profile'
  const [huts, setHuts] = useState([]);
  const [selectedHut, setSelectedHut] = useState(null);
  const [categories, setCategories] = useState(['All', 'Fast Food', 'Desi', 'Chai & Snacks', 'Beverages']);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  // Checkout State - Blank room number by default
  const [hostels, setHostels] = useState([]);
  const [checkoutHostel, setCheckoutHostel] = useState('');
  const [checkoutRoom, setCheckoutRoom] = useState('');
  const [checkoutNotes, setCheckoutNotes] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);

  // Orders State
  const [orders, setOrders] = useState([]);
  const [activeOrder, setActiveOrder] = useState(null);
  const [chatOrder, setChatOrder] = useState(null);

  useEffect(() => {
    fetchHuts();
    fetchHostels();
  }, [searchQuery, selectedCategory]);

  useEffect(() => {
    if (token) {
      fetchCustomerOrders();
    }
  }, [token]);

  useEffect(() => {
    if (user?.hostelName) setCheckoutHostel(user.hostelName);
    if (user?.roomNumber) setCheckoutRoom(user.roomNumber);
  }, [user]);

  // Real-time socket updates for order status
  useEffect(() => {
    if (socket) {
      const handleStatusUpdate = (updatedOrder) => {
        if (updatedOrder.customerId === user?.id) {
          setOrders(prev => prev.map(o => o.id === updatedOrder.id ? updatedOrder : o));
          if (activeOrder && activeOrder.id === updatedOrder.id) {
            setActiveOrder(updatedOrder);
          }
        }
      };
      socket.on('order_status_broadcast', handleStatusUpdate);
      return () => {
        socket.off('order_status_broadcast', handleStatusUpdate);
      };
    }
  }, [socket, user?.id, activeOrder]);

  const fetchHuts = async () => {
    setLoading(true);
    try {
      let url = `${API_BASE}/api/huts?search=${encodeURIComponent(searchQuery)}`;
      if (selectedCategory !== 'All') {
        url += `&category=${encodeURIComponent(selectedCategory)}`;
      }
      const res = await fetch(url);
      const data = await res.json();
      setHuts(data);
    } catch (err) {
      console.error('Failed to fetch huts:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchHostels = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/auth/hostels`);
      const data = await res.json();
      setHostels(data);
      if (data.length > 0 && !checkoutHostel) {
        setCheckoutHostel(data[0]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCustomerOrders = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/orders/customer`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
        const ongoing = data.filter(o => o.status !== 'Delivered' && o.status !== 'Cancelled');
        if (ongoing.length > 0) {
          setActiveOrder(ongoing[0]);
        } else if (data.length > 0) {
          setActiveOrder(data[0]);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const openHutDetails = async (hut) => {
    try {
      const res = await fetch(`${API_BASE}/api/huts/${hut.id}`);
      const data = await res.json();
      setSelectedHut(data);
    } catch (err) {
      console.error(err);
    }
  };

  // MULTI-HUT SIMULTANEOUS CART ADDITION
  const addToCart = (item, hut) => {
    const existingIndex = cart.findIndex(i => i.id === item.id && i.hutId === hut.id);
    if (existingIndex > -1) {
      const updated = [...cart];
      updated[existingIndex].quantity += 1;
      setCart(updated);
    } else {
      setCart([...cart, { ...item, quantity: 1, hutId: hut.id, hutName: hut.name }]);
    }
    showToast('Added to Cart 🛒', `${item.name} from ${hut.name}`);
  };

  const updateCartQty = (itemId, hutId, delta) => {
    setCart(prev => {
      return prev.map(item => {
        if (item.id === itemId && item.hutId === hutId) {
          const newQty = item.quantity + delta;
          return newQty > 0 ? { ...item, quantity: newQty } : null;
        }
        return item;
      }).filter(Boolean);
    });
  };

  // MULTI-HUT CHECKOUT
  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!token) {
      alert('Please sign in to place an order.');
      return;
    }

    if (cart.length === 0) return;

    setPlacingOrder(true);
    try {
      const payload = {
        items: cart,
        hostelName: checkoutHostel,
        roomNumber: checkoutRoom,
        extraNotes: checkoutNotes,
        paymentMethod: 'Cash on Delivery'
      };

      const res = await fetch(`${API_BASE}/api/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const responseData = await res.json();
      if (!res.ok) {
        throw new Error(responseData.error || 'Failed to place order');
      }

      const newOrders = Array.isArray(responseData) ? responseData : [responseData];

      setCart([]);
      setIsCartOpen(false);
      fetchCustomerOrders();
      if (newOrders.length > 0) {
        setActiveOrder(newOrders[0]);
      }
      setActiveTab('active_order');
      showToast('Orders Placed Successfully! 🚀', `Placed ${newOrders.length} order(s) across QAU huts!`);
    } catch (err) {
      alert(err.message);
    } finally {
      setPlacingOrder(false);
    }
  };

  // Group cart items by Hut Name
  const groupedCart = cart.reduce((acc, item) => {
    if (!acc[item.hutName]) {
      acc[item.hutName] = [];
    }
    acc[item.hutName].push(item);
    return acc;
  }, {});

  const totalItemCount = cart.reduce((acc, i) => acc + i.quantity, 0);
  const uniqueHutCount = Object.keys(groupedCart).length;
  const cartSubtotal = cart.reduce((acc, i) => acc + (i.price * i.quantity), 0);
  const deliveryFee = uniqueHutCount * 50; // Rs. 50 flat per hut order
  const cartTotal = cartSubtotal + deliveryFee;

  const ongoingOrders = orders.filter(o => o.status !== 'Delivered' && o.status !== 'Cancelled');

  return (
    <div className="pb-32 pt-4 max-w-7xl mx-auto px-4">
      {/* Search & Categories Bar */}
      {activeTab === 'browse' && (
        <div className="space-y-4 mb-6">
          {/* Search Field */}
          <div className="relative">
            <Search className="w-5 h-5 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search QAU food huts, Zinger, Chai, Samosa Chaat..."
              className="w-full bg-slate-900 border border-slate-800 rounded-2xl pl-12 pr-4 py-3.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 shadow-xl"
            />
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center space-x-2 overflow-x-auto pb-2 scrollbar-none">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedCategory === cat
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/40'
                    : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* VIEW 1: BROWSE HUTS */}
      {activeTab === 'browse' && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-white flex items-center space-x-2">
              <span>QAU Food Huts</span>
              <span className="text-xs font-normal text-slate-400">({huts.length} available)</span>
            </h2>
          </div>

          {loading ? (
            <div className="text-center py-16 text-slate-500 text-sm">Loading QAU campus huts...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {huts.map((hut) => (
                <div
                  key={hut.id}
                  onClick={() => openHutDetails(hut)}
                  className="group bg-slate-900 border border-slate-800 hover:border-emerald-500/50 rounded-2xl overflow-hidden shadow-xl hover:shadow-2xl transition-all cursor-pointer flex flex-col"
                >
                  <div className="h-44 w-full relative overflow-hidden bg-slate-950">
                    <img
                      src={hut.coverImage}
                      alt={hut.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent opacity-80" />

                    <div className="absolute top-3 left-3 flex items-center space-x-2">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        hut.isOpen ? 'bg-emerald-500 text-slate-950' : 'bg-rose-600 text-white'
                      }`}>
                        {hut.isOpen ? 'Open Now' : 'Closed'}
                      </span>
                    </div>

                    <div className="absolute top-3 right-3 bg-slate-950/80 backdrop-blur-md px-2.5 py-1 rounded-full text-xs font-bold text-amber-400 flex items-center space-x-1 border border-slate-800">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>{hut.rating}</span>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="text-base font-bold text-white group-hover:text-emerald-400 transition-colors">
                        {hut.name}
                      </h3>
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                        {hut.description}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                      <div className="flex items-center space-x-1">
                        <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span className="truncate max-w-[160px]">{hut.location}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Clock className="w-3.5 h-3.5 text-slate-500" />
                        <span>{hut.hours}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: ACTIVE ORDER LIVE TRACKER (MULTI-ORDER TOGGLE) */}
      {activeTab === 'active_order' && (
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Multi-Order Tabs Switcher */}
          {ongoingOrders.length > 1 && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 flex items-center space-x-2 overflow-x-auto">
              <span className="text-xs font-semibold text-slate-400 px-2 shrink-0">Active Deliveries ({ongoingOrders.length}):</span>
              {ongoingOrders.map((ord) => (
                <button
                  key={ord.id}
                  onClick={() => setActiveOrder(ord)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
                    activeOrder?.id === ord.id
                      ? 'bg-emerald-600 text-white shadow-md'
                      : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  <Store className="w-3.5 h-3.5" />
                  <span>{ord.hutName} (#{ord.id})</span>
                </button>
              ))}
            </div>
          )}

          {activeOrder ? (
            <>
              <LiveTracker order={activeOrder} />

              <div className="flex justify-center space-x-3">
                <button
                  onClick={() => setChatOrder(activeOrder)}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs shadow-lg shadow-emerald-900/40 flex items-center space-x-2"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Chat with Rider / Support</span>
                </button>
              </div>
            </>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center space-y-3">
              <Utensils className="w-12 h-12 text-slate-600 mx-auto" />
              <h3 className="text-base font-bold text-white">No Active Deliveries</h3>
              <p className="text-xs text-slate-400">You don't have any ongoing orders right now.</p>
              <button
                onClick={() => setActiveTab('browse')}
                className="px-5 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold shadow-lg"
              >
                Browse QAU Huts
              </button>
            </div>
          )}
        </div>
      )}

      {/* VIEW 3: ORDER HISTORY */}
      {activeTab === 'history' && (
        <div className="max-w-3xl mx-auto space-y-4">
          <h2 className="text-lg font-bold text-white mb-4">Your Order History</h2>
          {orders.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center text-slate-500 text-xs">
              No previous order history found.
            </div>
          ) : (
            orders.map(order => (
              <div key={order.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                  <div>
                    <h4 className="font-bold text-white text-sm">{order.hutName}</h4>
                    <p className="text-[11px] text-slate-400">
                      {new Date(order.createdAt).toLocaleDateString()} at {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                    order.status === 'Delivered'
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                  }`}>
                    {order.status}
                  </span>
                </div>

                <div className="space-y-1">
                  {order.items.map((i, idx) => (
                    <div key={idx} className="flex justify-between text-xs text-slate-300">
                      <span>{i.quantity}x {i.name}</span>
                      <span>Rs. {i.price * i.quantity}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs font-semibold text-slate-200">
                  <span>Total Amount (Inc. Delivery)</span>
                  <span className="text-emerald-400 text-sm font-bold">Rs. {order.totalAmount}</span>
                </div>

                <div className="flex justify-end space-x-2 pt-1">
                  <button
                    onClick={() => { setActiveOrder(order); setActiveTab('active_order'); }}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 rounded-lg"
                  >
                    View Tracker
                  </button>
                  <button
                    onClick={() => setChatOrder(order)}
                    className="px-3 py-1.5 bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30 border border-emerald-500/30 text-xs font-medium rounded-lg flex items-center space-x-1"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Chat History</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* HUT MENU DETAILS MODAL */}
      {selectedHut && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col shadow-2xl">
            {/* Modal Header */}
            <div className="h-44 relative bg-slate-950">
              <img src={selectedHut.coverImage} alt={selectedHut.name} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent" />
              <button
                onClick={() => setSelectedHut(null)}
                className="absolute top-3 right-3 p-2 bg-slate-950/80 text-white rounded-full hover:bg-slate-900"
              >
                ✕
              </button>
              <div className="absolute bottom-3 left-4 right-4">
                <h2 className="text-xl font-bold text-white">{selectedHut.name}</h2>
                <p className="text-xs text-slate-300">{selectedHut.location}</p>
              </div>
            </div>

            {/* Menu Items List */}
            <div className="flex-1 p-5 overflow-y-auto space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider text-slate-400">Available Menu Items</h3>
              {selectedHut.menu && selectedHut.menu.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {selectedHut.menu.map((item) => (
                    <div key={item.id} className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 flex space-x-3 items-center justify-between">
                      <div className="flex items-center space-x-3 flex-1 min-w-0">
                        <img src={item.image} alt={item.name} className="w-14 h-14 rounded-lg object-cover shrink-0" />
                        <div className="min-w-0 flex-1">
                          <h4 className="text-xs font-bold text-white truncate">{item.name}</h4>
                          <p className="text-[11px] text-slate-400 line-clamp-1">{item.description}</p>
                          <span className="text-xs font-extrabold text-emerald-400 mt-1 block">Rs. {item.price}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => addToCart(item, selectedHut)}
                        disabled={!item.isAvailable}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-600 text-white text-xs font-bold rounded-lg shrink-0 shadow-md"
                      >
                        {item.isAvailable ? '+ Add' : 'Sold Out'}
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-500 text-xs">No items currently listed for this hut.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* STREAMLINED SHOPPING CART & CHECKOUT DRAWER */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex justify-end">
          <div className="bg-slate-900 border-l border-slate-800 w-full max-w-md h-full flex flex-col shadow-2xl">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-white text-base flex items-center space-x-2">
                <ShoppingBag className="w-5 h-5 text-emerald-400" />
                <span>Your QAU Order Cart</span>
              </h3>
              <button onClick={() => setIsCartOpen(false)} className="text-slate-400 hover:text-white font-bold text-sm">
                ✕
              </button>
            </div>

            <div className="flex-1 p-5 overflow-y-auto space-y-4">
              {cart.length === 0 ? (
                <div className="text-center py-16 text-slate-500 text-xs">
                  Your cart is empty. Add food items from QAU Huts!
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-center bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-300">
                    <span>Huts in your cart:</span>
                    <span className="font-bold text-emerald-400">{uniqueHutCount} Food Hut(s)</span>
                  </div>

                  {/* Render items grouped by Hut Name */}
                  <div className="space-y-3">
                    {Object.entries(groupedCart).map(([hutName, items]) => (
                      <div key={hutName} className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-3">
                        <div className="flex items-center space-x-2 font-bold text-white text-xs border-b border-slate-800/80 pb-2">
                          <Store className="w-4 h-4 text-amber-400" />
                          <span>{hutName}</span>
                        </div>

                        <div className="space-y-2">
                          {items.map(item => (
                            <div key={item.id} className="flex items-center justify-between text-xs">
                              <div>
                                <h5 className="font-semibold text-slate-200">{item.name}</h5>
                                <span className="text-emerald-400 font-semibold text-[11px]">Rs. {item.price * item.quantity}</span>
                              </div>
                              <div className="flex items-center space-x-2 bg-slate-900 border border-slate-800 rounded-lg px-2 py-1">
                                <button onClick={() => updateCartQty(item.id, item.hutId, -1)} className="text-slate-400 hover:text-white">
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="text-xs font-bold text-white w-4 text-center">{item.quantity}</span>
                                <button onClick={() => updateCartQty(item.id, item.hutId, 1)} className="text-slate-400 hover:text-white">
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Streamlined Checkout Form */}
                  <form onSubmit={handleCheckout} className="mt-6 pt-4 border-t border-slate-800 space-y-4">
                    <h4 className="font-bold text-white text-xs uppercase tracking-wider text-slate-400">Delivery Details</h4>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1">QAU Hostel</label>
                        <select
                          value={checkoutHostel}
                          onChange={(e) => setCheckoutHostel(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                        >
                          {hostels.map(h => (
                            <option key={h} value={h}>{h}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1">Room # (Manual)</label>
                        <input
                          type="text"
                          value={checkoutRoom}
                          onChange={(e) => setCheckoutRoom(e.target.value)}
                          placeholder="e.g. 204"
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Delivery Notes (Optional)</label>
                      <input
                        type="text"
                        value={checkoutNotes}
                        onChange={(e) => setCheckoutNotes(e.target.value)}
                        placeholder="e.g. Less spicy, call before arriving"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
                      />
                    </div>

                    <div className="pt-2 border-t border-slate-800 space-y-1.5 text-xs text-slate-400">
                      <div className="flex justify-between">
                        <span>Food Subtotal</span>
                        <span>Rs. {cartSubtotal}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Campus Delivery Fee ({uniqueHutCount} Hut{uniqueHutCount > 1 ? 's' : ''})</span>
                        <span>Rs. {deliveryFee}</span>
                      </div>
                      <div className="flex justify-between font-bold text-white text-sm pt-2 border-t border-slate-800">
                        <span>Total Amount (COD)</span>
                        <span className="text-emerald-400">Rs. {cartTotal}</span>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={placingOrder}
                      className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-extrabold text-xs shadow-lg shadow-emerald-900/40 transition-all mt-3 flex items-center justify-center space-x-2"
                    >
                      <Zap className="w-4 h-4 fill-white" />
                      <span>{placingOrder ? 'Confirming Orders...' : `Confirm Order (Cash on Delivery)`}</span>
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* In-App Chat Modal */}
      {chatOrder && (
        <ChatModal order={chatOrder} isOpen={Boolean(chatOrder)} onClose={() => setChatOrder(null)} />
      )}

      {/* FLOATING 1-TAP QUICK CHECKOUT BAR AT BOTTOM WHEN CART HAS ITEMS */}
      {cart.length > 0 && !isCartOpen && (
        <div className="fixed bottom-16 left-4 right-4 z-40 max-w-xl mx-auto">
          <button
            onClick={() => setIsCartOpen(true)}
            className="w-full py-3.5 px-5 bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-600 hover:from-emerald-500 hover:to-teal-400 text-white font-extrabold text-xs rounded-2xl shadow-2xl glow-emerald flex items-center justify-between transition-all hover:scale-[1.02]"
          >
            <div className="flex items-center space-x-2">
              <span className="w-6 h-6 rounded-full bg-slate-950 text-emerald-400 font-bold flex items-center justify-center text-xs">
                {totalItemCount}
              </span>
              <span>Quick Order • {uniqueHutCount} Hut{uniqueHutCount > 1 ? 's' : ''}</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-sm">Rs. {cartTotal}</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </button>
        </div>
      )}

      {/* Customer Mobile Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-slate-950/90 backdrop-blur-xl border-t border-slate-800 py-2.5 px-4 flex items-center justify-around">
        <button
          onClick={() => setActiveTab('browse')}
          className={`flex flex-col items-center space-y-1 text-xs transition-colors ${activeTab === 'browse' ? 'text-emerald-400 font-bold' : 'text-slate-400'}`}
        >
          <Home className="w-5 h-5" />
          <span>Huts</span>
        </button>

        <button
          onClick={() => setActiveTab('active_order')}
          className={`flex flex-col items-center space-y-1 text-xs transition-colors ${activeTab === 'active_order' ? 'text-emerald-400 font-bold' : 'text-slate-400'}`}
        >
          <Utensils className="w-5 h-5" />
          <span>Live Tracker</span>
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`flex flex-col items-center space-y-1 text-xs transition-colors ${activeTab === 'history' ? 'text-emerald-400 font-bold' : 'text-slate-400'}`}
        >
          <ListOrdered className="w-5 h-5" />
          <span>Orders</span>
        </button>
      </nav>
    </div>
  );
}
