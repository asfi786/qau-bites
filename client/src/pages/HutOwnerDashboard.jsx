import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import ChatModal from '../components/ChatModal';
import { Store, Power, Plus, Edit2, Trash2, CheckCircle, Clock, MessageSquare, AlertCircle } from 'lucide-react';
import { API_BASE } from '../config';

export default function HutOwnerDashboard() {
  const { user, token } = useAuth();
  const { socket, showToast } = useSocket();

  const [hut, setHut] = useState(null);
  const [orders, setOrders] = useState([]);
  const [menu, setMenu] = useState([]);
  const [activeTab, setActiveTab] = useState('orders'); // 'orders' or 'menu'
  const [chatOrder, setChatOrder] = useState(null);

  // New Menu Item Form State
  const [showItemModal, setShowItemModal] = useState(false);
  const [itemForm, setItemForm] = useState({
    name: '',
    description: '',
    price: '',
    category: 'Fast Food',
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80'
  });

  useEffect(() => {
    if (user?.hutId) {
      fetchHutDetails();
      fetchHutOrders();
    }
  }, [user?.hutId]);

  useEffect(() => {
    if (socket && user?.hutId) {
      const handleOrderUpdate = () => {
        fetchHutOrders();
      };
      socket.on('order_created', handleOrderUpdate);
      socket.on('order_status_broadcast', handleOrderUpdate);
      return () => {
        socket.off('order_created', handleOrderUpdate);
        socket.off('order_status_broadcast', handleOrderUpdate);
      };
    }
  }, [socket, user?.hutId]);

  const fetchHutDetails = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/huts/${user.hutId}`);
      if (res.ok) {
        const data = await res.json();
        setHut(data);
        setMenu(data.menu || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchHutOrders = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/orders/hut/${user.hutId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const toggleHutOpen = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/huts/${user.hutId}/toggle-open`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setHut(prev => ({ ...prev, isOpen: data.isOpen }));
        showToast('Hut Status Changed', data.message);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const updateOrderStatus = async (orderId, status) => {
    try {
      const res = await fetch(`${API_BASE}/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        fetchHutOrders();
        showToast('Status Updated', `Order #${orderId} marked as ${status}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddItem = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/api/huts/${user.hutId}/menu`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(itemForm)
      });
      if (res.ok) {
        setShowItemModal(false);
        setItemForm({
          name: '',
          description: '',
          price: '',
          category: 'Fast Food',
          image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80'
        });
        fetchHutDetails();
        showToast('Item Added', 'New menu item added successfully!');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const toggleItemStock = async (itemId) => {
    try {
      const res = await fetch(`${API_BASE}/api/huts/${user.hutId}/menu/${itemId}/toggle-stock`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        fetchHutDetails();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const deleteItem = async (itemId) => {
    if (!window.confirm('Delete this menu item?')) return;
    try {
      const res = await fetch(`${API_BASE}/api/huts/${user.hutId}/menu/${itemId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        fetchHutDetails();
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (!user || user.role !== 'hut_owner') {
    return (
      <div className="max-w-md mx-auto my-16 text-center text-slate-400 text-sm">
        Please sign in with a Hut Owner account to view this dashboard.
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6 pb-20">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
            <Store className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold text-white">{hut?.name || user.name}</h1>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${hut?.isOpen ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'}`}>
                {hut?.isOpen ? 'OPEN' : 'CLOSED'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">{hut?.location || 'QAU Food Hut'}</p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={toggleHutOpen}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center space-x-2 transition-all shadow-lg ${
              hut?.isOpen
                ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-900/40'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/40'
            }`}
          >
            <Power className="w-4 h-4" />
            <span>{hut?.isOpen ? 'Close Hut' : 'Open Hut'}</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-800">
        <button
          onClick={() => setActiveTab('orders')}
          className={`px-6 py-3 font-semibold text-xs border-b-2 transition-all ${
            activeTab === 'orders' ? 'border-amber-500 text-amber-400' : 'border-transparent text-slate-400'
          }`}
        >
          Incoming Orders ({orders.length})
        </button>
        <button
          onClick={() => setActiveTab('menu')}
          className={`px-6 py-3 font-semibold text-xs border-b-2 transition-all ${
            activeTab === 'menu' ? 'border-amber-500 text-amber-400' : 'border-transparent text-slate-400'
          }`}
        >
          Menu Management ({menu.length})
        </button>
      </div>

      {/* TAB 1: INCOMING ORDERS QUEUE */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-500 text-xs">
              No orders received yet today.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {orders.map(order => (
                <div key={order.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                      <div>
                        <span className="text-xs font-mono text-slate-400">Order #{order.id}</span>
                        <h4 className="font-bold text-white text-sm">{order.customerName}</h4>
                        <p className="text-[11px] text-slate-400">{order.hostelName} (Room {order.roomNumber})</p>
                      </div>
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                        {order.status}
                      </span>
                    </div>

                    {order.extraNotes && (
                      <div className="mt-3 bg-amber-950/40 border border-amber-800/60 rounded-xl p-2.5 text-xs text-amber-300">
                        <strong>Student Note:</strong> "{order.extraNotes}"
                      </div>
                    )}

                    <div className="mt-3 space-y-1.5">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="flex justify-between text-xs text-slate-300">
                          <span>{item.quantity}x {item.name}</span>
                          <span className="font-semibold">Rs. {item.price * item.quantity}</span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 pt-2 border-t border-slate-800 flex justify-between items-center text-xs font-bold text-slate-200">
                      <span>Total (Inc. Delivery)</span>
                      <span className="text-emerald-400 text-sm">Rs. {order.totalAmount}</span>
                    </div>
                  </div>

                  {/* Actions for Hut Owner */}
                  <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <button
                      onClick={() => setChatOrder(order)}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-lg flex items-center space-x-1"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Chat</span>
                    </button>

                    <div className="flex items-center space-x-2">
                      {order.status === 'Placed' && (
                        <button
                          onClick={() => updateOrderStatus(order.id, 'Accepted by Hut')}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg shadow-md"
                        >
                          Accept Order
                        </button>
                      )}

                      {order.status === 'Accepted by Hut' && (
                        <button
                          onClick={() => updateOrderStatus(order.id, 'Preparing')}
                          className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-lg shadow-md"
                        >
                          Start Cooking 🍳
                        </button>
                      )}

                      {order.status === 'Preparing' && (
                        <button
                          onClick={() => updateOrderStatus(order.id, 'Ready for Pickup')}
                          className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold rounded-lg shadow-md"
                        >
                          Mark Ready for Pickup 📦
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MENU MANAGEMENT */}
      {activeTab === 'menu' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-base font-bold text-white">Hut Menu Items</h3>
            <button
              onClick={() => setShowItemModal(true)}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-lg shadow-amber-900/40"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Item</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {menu.map((item) => (
              <div key={item.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between shadow-lg space-y-3">
                <div className="flex space-x-3">
                  <img src={item.image} alt={item.name} className="w-16 h-16 rounded-xl object-cover shrink-0" />
                  <div>
                    <h4 className="font-bold text-white text-sm">{item.name}</h4>
                    <p className="text-xs text-slate-400 line-clamp-1">{item.description}</p>
                    <span className="text-xs font-bold text-emerald-400 mt-1 block">Rs. {item.price}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                  <button
                    onClick={() => toggleItemStock(item.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold ${
                      item.isAvailable ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                    }`}
                  >
                    {item.isAvailable ? 'In Stock' : 'Out of Stock'}
                  </button>

                  <button
                    onClick={() => deleteItem(item.id)}
                    className="p-1.5 text-slate-500 hover:text-rose-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Item Modal */}
      {showItemModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <h3 className="font-bold text-white text-base">Add New Menu Item</h3>
            <form onSubmit={handleAddItem} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Item Name</label>
                <input
                  type="text"
                  required
                  value={itemForm.name}
                  onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                  placeholder="e.g. Special Anda Shami Burger"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Price (PKR)</label>
                <input
                  type="number"
                  required
                  value={itemForm.price}
                  onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })}
                  placeholder="e.g. 180"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Category</label>
                <select
                  value={itemForm.category}
                  onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
                >
                  <option value="Fast Food">Fast Food</option>
                  <option value="Desi">Desi</option>
                  <option value="Chai & Snacks">Chai & Snacks</option>
                  <option value="Beverages">Beverages</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Description</label>
                <textarea
                  rows="2"
                  value={itemForm.description}
                  onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                  placeholder="Brief description of item..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowItemModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold shadow-md"
                >
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* In-App Chat Modal */}
      {chatOrder && (
        <ChatModal order={chatOrder} isOpen={Boolean(chatOrder)} onClose={() => setChatOrder(null)} />
      )}
    </div>
  );
}
