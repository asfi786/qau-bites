import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { ShieldAlert, Users, Store, Bike, DollarSign, CheckCircle2, XCircle, ShoppingBag, Clock, Plus, Edit2, Trash2, Power, Upload, Image as ImageIcon } from 'lucide-react';
import { API_BASE } from '../config';

async function safeFetchJson(url, options = {}) {
  const res = await fetch(url, options);
  const contentType = res.headers.get('content-type');
  let data = {};
  if (contentType && contentType.includes('application/json')) {
    data = await res.json();
  }
  return { ok: res.ok, status: res.status, data };
}

export default function AdminDashboard() {
  const { user, token } = useAuth();
  const { socket, showToast } = useSocket();

  const [stats, setStats] = useState(null);
  const [pendingUsers, setPendingUsers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [allOrders, setAllOrders] = useState([]);
  const [huts, setHuts] = useState([]);
  const [selectedHutForMenu, setSelectedHutForMenu] = useState(null);

  const [activeTab, setActiveTab] = useState('huts'); // 'huts', 'approvals', 'users', 'orders'

  // Modal States
  const [showHutModal, setShowHutModal] = useState(false);
  const [editingHut, setEditingHut] = useState(null);
  const [hutForm, setHutForm] = useState({
    name: '',
    description: '',
    location: '',
    hours: '08:00 AM - 10:00 PM',
    category: 'Fast Food & Chai',
    coverImage: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80'
  });

  const [showItemModal, setShowItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemForm, setItemForm] = useState({
    name: '',
    description: '',
    price: '',
    category: 'Fast Food',
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80'
  });

  useEffect(() => {
    fetchStats();
    fetchPendingApprovals();
    fetchAllUsers();
    fetchAllOrders();
    fetchHuts();
  }, [token]);

  useEffect(() => {
    if (socket) {
      const handleUserUpdate = () => {
        fetchStats();
        fetchPendingApprovals();
        fetchAllUsers();
      };
      const handleHutChange = () => {
        fetchHuts();
      };

      socket.on('user_approved', handleUserUpdate);
      socket.on('hut_created', handleHutChange);
      socket.on('hut_updated', handleHutChange);
      socket.on('hut_deleted', handleHutChange);

      return () => {
        socket.off('user_approved', handleUserUpdate);
        socket.off('hut_created', handleHutChange);
        socket.off('hut_updated', handleHutChange);
        socket.off('hut_deleted', handleHutChange);
      };
    }
  }, [socket]);

  const fetchStats = async () => {
    try {
      const { ok, data } = await safeFetchJson(`${API_BASE}/api/admin/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (ok) setStats(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchPendingApprovals = async () => {
    try {
      const { ok, data } = await safeFetchJson(`${API_BASE}/api/admin/pending-approvals`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (ok) setPendingUsers(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAllUsers = async () => {
    try {
      const { ok, data } = await safeFetchJson(`${API_BASE}/api/admin/all-users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (ok) setAllUsers(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAllOrders = async () => {
    try {
      const { ok, data } = await safeFetchJson(`${API_BASE}/api/admin/all-orders`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (ok) setAllOrders(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchHuts = async () => {
    try {
      const { ok, data } = await safeFetchJson(`${API_BASE}/api/huts`);
      if (ok && Array.isArray(data)) {
        setHuts(data);
        if (data.length > 0 && !selectedHutForMenu) {
          fetchHutDetails(data[0].id);
        } else if (data.length === 0) {
          setSelectedHutForMenu(null);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchHutDetails = async (hutId) => {
    try {
      const { ok, data } = await safeFetchJson(`${API_BASE}/api/huts/${hutId}`);
      if (ok) {
        setSelectedHutForMenu(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // IMAGE FILE UPLOAD HELPER TO BASE64
  const handleHutImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setHutForm(prev => ({ ...prev, coverImage: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleItemImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setItemForm(prev => ({ ...prev, image: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const approveUser = async (userId) => {
    try {
      const { ok } = await safeFetchJson(`${API_BASE}/api/admin/approve-user/${userId}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (ok) {
        fetchStats();
        fetchPendingApprovals();
        fetchAllUsers();
        showToast('Rider Approved', 'Rider account approved successfully!');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const rejectUser = async (userId) => {
    if (!window.confirm('Reject and delete this registration?')) return;
    try {
      const { ok } = await safeFetchJson(`${API_BASE}/api/admin/reject-user/${userId}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (ok) {
        fetchStats();
        fetchPendingApprovals();
        fetchAllUsers();
        showToast('Registration Rejected', 'Rider registration removed.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // HUT MANAGEMENT METHODS
  const toggleHutOpen = async (hutId) => {
    try {
      const { ok } = await safeFetchJson(`${API_BASE}/api/huts/${hutId}/toggle-open`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (ok) {
        fetchHuts();
        if (selectedHutForMenu?.id === hutId) {
          fetchHutDetails(hutId);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveHut = async (e) => {
    e.preventDefault();
    try {
      const url = editingHut ? `${API_BASE}/api/huts/${editingHut.id}` : `${API_BASE}/api/huts`;
      const method = editingHut ? 'PUT' : 'POST';

      const { ok, status, data } = await safeFetchJson(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(hutForm)
      });

      if (ok) {
        setShowHutModal(false);
        setEditingHut(null);
        setHutForm({
          name: '',
          description: '',
          location: '',
          hours: '08:00 AM - 10:00 PM',
          category: 'Fast Food & Chai',
          coverImage: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80'
        });
        fetchHuts();
        showToast('Hut Saved 🏬', editingHut ? 'Hut details updated!' : 'New hut created successfully!');
      } else {
        alert(data.error || `Failed to save hut (Status ${status})`);
      }
    } catch (err) {
      alert('Error saving hut: ' + err.message);
    }
  };

  const deleteHut = async (hutId, hutName) => {
    if (!window.confirm(`Are you sure you want to delete "${hutName}" and all of its menu items?`)) return;
    try {
      const { ok, status, data } = await safeFetchJson(`${API_BASE}/api/huts/${hutId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });

      if (ok) {
        setHuts(prev => prev.filter(h => h.id !== hutId));
        if (selectedHutForMenu?.id === hutId) {
          setSelectedHutForMenu(null);
        }
        showToast('Hut Deleted 🗑️', `"${hutName}" deleted successfully!`);
      } else {
        alert(data.error || `Failed to delete hut (HTTP status ${status})`);
      }
    } catch (err) {
      alert('Error deleting hut: ' + err.message);
    }
  };

  // MENU MANAGEMENT METHODS
  const handleSaveItem = async (e) => {
    e.preventDefault();
    if (!selectedHutForMenu) return;

    try {
      const url = editingItem
        ? `${API_BASE}/api/huts/${selectedHutForMenu.id}/menu/${editingItem.id}`
        : `${API_BASE}/api/huts/${selectedHutForMenu.id}/menu`;
      const method = editingItem ? 'PUT' : 'POST';

      const { ok, status, data } = await safeFetchJson(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(itemForm)
      });

      if (ok) {
        setShowItemModal(false);
        setEditingItem(null);
        setItemForm({
          name: '',
          description: '',
          price: '',
          category: 'Fast Food',
          image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80'
        });
        fetchHutDetails(selectedHutForMenu.id);
        showToast('Menu Item Saved 🍕', 'Menu item saved successfully!');
      } else {
        alert(data.error || `Failed to save item (Status ${status})`);
      }
    } catch (err) {
      alert('Error saving item: ' + err.message);
    }
  };

  const toggleItemStock = async (itemId) => {
    if (!selectedHutForMenu) return;
    try {
      const { ok } = await safeFetchJson(`${API_BASE}/api/huts/${selectedHutForMenu.id}/menu/${itemId}/toggle-stock`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (ok) {
        fetchHutDetails(selectedHutForMenu.id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const deleteItem = async (itemId) => {
    if (!selectedHutForMenu) return;
    if (!window.confirm('Delete this menu item?')) return;
    try {
      const { ok } = await safeFetchJson(`${API_BASE}/api/huts/${selectedHutForMenu.id}/menu/${itemId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (ok) {
        fetchHutDetails(selectedHutForMenu.id);
        showToast('Item Deleted 🗑️', 'Menu item removed.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-md mx-auto my-16 text-center text-slate-400 text-sm">
        Please sign in with an Admin account to access the platform admin panel.
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6 pb-20">
      {/* Header */}
      <div className="flex items-center space-x-3 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="w-12 h-12 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center border border-purple-500/30">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-white">QAU Bites Platform Admin</h1>
          <p className="text-xs text-slate-400">Full Control Over Huts, Menus, Prices, Custom Image Uploads & Approvals</p>
        </div>
      </div>

      {/* Analytics Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-1">
          <div className="flex justify-between items-center text-slate-400">
            <span className="text-xs font-medium">Total Orders</span>
            <ShoppingBag className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-extrabold text-white">{stats?.totalOrders || 0}</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-1">
          <div className="flex justify-between items-center text-slate-400">
            <span className="text-xs font-medium">Platform Revenue</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-extrabold text-emerald-400">Rs. {stats?.totalRevenue || 0}</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-1">
          <div className="flex justify-between items-center text-slate-400">
            <span className="text-xs font-medium">Total Huts</span>
            <Store className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-extrabold text-white">{huts.length}</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-1">
          <div className="flex justify-between items-center text-slate-400">
            <span className="text-xs font-medium">Pending Rider Approvals</span>
            <Clock className="w-4 h-4 text-purple-400" />
          </div>
          <p className="text-2xl font-extrabold text-purple-400">{pendingUsers.length}</p>
        </div>
      </div>

      {/* Main Admin Navigation Tabs */}
      <div className="flex border-b border-slate-800 overflow-x-auto">
        <button
          onClick={() => setActiveTab('huts')}
          className={`px-6 py-3 font-semibold text-xs border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'huts' ? 'border-purple-500 text-purple-400' : 'border-transparent text-slate-400'
          }`}
        >
          Manage Food Huts & Menus ({huts.length})
        </button>
        <button
          onClick={() => setActiveTab('approvals')}
          className={`px-6 py-3 font-semibold text-xs border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'approvals' ? 'border-purple-500 text-purple-400' : 'border-transparent text-slate-400'
          }`}
        >
          Pending Rider Approvals ({pendingUsers.length})
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`px-6 py-3 font-semibold text-xs border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'users' ? 'border-purple-500 text-purple-400' : 'border-transparent text-slate-400'
          }`}
        >
          All Users ({allUsers.length})
        </button>
        <button
          onClick={() => setActiveTab('orders')}
          className={`px-6 py-3 font-semibold text-xs border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'orders' ? 'border-purple-500 text-purple-400' : 'border-transparent text-slate-400'
          }`}
        >
          All QAU Orders ({allOrders.length})
        </button>
      </div>

      {/* TAB 1: MANAGE HUTS & MENUS */}
      {activeTab === 'huts' && (
        <div className="space-y-6">
          {/* Huts Header Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-bold text-white">Registered QAU Huts</h3>
            <button
              onClick={() => {
                setEditingHut(null);
                setHutForm({
                  name: '',
                  description: '',
                  location: '',
                  hours: '08:00 AM - 10:00 PM',
                  category: 'Fast Food & Chai',
                  coverImage: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80'
                });
                setShowHutModal(true);
              }}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-lg shadow-purple-900/40"
            >
              <Plus className="w-4 h-4" />
              <span>Add New QAU Hut</span>
            </button>
          </div>

          {/* Huts Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {huts.map((hut) => (
              <div
                key={hut.id}
                onClick={() => fetchHutDetails(hut.id)}
                className={`bg-slate-900 border rounded-2xl p-4 cursor-pointer transition-all flex flex-col justify-between shadow-lg ${
                  selectedHutForMenu?.id === hut.id ? 'border-purple-500 ring-2 ring-purple-500/20' : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="space-y-2">
                  <div className="h-32 rounded-xl overflow-hidden mb-2 relative bg-slate-950">
                    <img src={hut.coverImage} alt={hut.name} className="w-full h-full object-cover" />
                    <button
                      onClick={(e) => { e.stopPropagation(); toggleHutOpen(hut.id); }}
                      className={`absolute top-2 right-2 px-2 py-0.5 rounded text-[10px] font-bold ${
                        hut.isOpen ? 'bg-emerald-500 text-slate-950' : 'bg-rose-600 text-white'
                      }`}
                    >
                      {hut.isOpen ? 'OPEN' : 'CLOSED'}
                    </button>
                  </div>
                  <h4 className="font-bold text-white text-sm">{hut.name}</h4>
                  <p className="text-xs text-slate-400 line-clamp-2">{hut.description}</p>
                  <p className="text-[11px] text-purple-400 font-medium">{hut.location}</p>
                </div>

                <div className="pt-3 border-t border-slate-800/80 mt-3 flex items-center justify-between text-xs">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingHut(hut);
                      setHutForm({
                        name: hut.name,
                        description: hut.description,
                        location: hut.location,
                        hours: hut.hours || '08:00 AM - 10:00 PM',
                        category: hut.category || 'Fast Food & Chai',
                        coverImage: hut.coverImage
                      });
                      setShowHutModal(true);
                    }}
                    className="text-slate-400 hover:text-white flex items-center space-x-1"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit Hut</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteHut(hut.id, hut.name);
                    }}
                    title="Delete Hut"
                    className="px-2 py-1 bg-rose-950/60 hover:bg-rose-900 border border-rose-800 text-rose-300 rounded-lg flex items-center space-x-1 text-[11px] font-bold"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* MENU MANAGER FOR SELECTED HUT */}
          {selectedHutForMenu && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4 mt-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                    <span>Menu for {selectedHutForMenu.name}</span>
                  </h3>
                  <p className="text-xs text-slate-400">Admin Menu & Price Manager</p>
                </div>

                <button
                  onClick={() => {
                    setEditingItem(null);
                    setItemForm({
                      name: '',
                      description: '',
                      price: '',
                      category: 'Fast Food',
                      image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80'
                    });
                    setShowItemModal(true);
                  }}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-lg shadow-emerald-900/40"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Menu Item & Price</span>
                </button>
              </div>

              {/* Menu items list */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {selectedHutForMenu.menu && selectedHutForMenu.menu.length > 0 ? (
                  selectedHutForMenu.menu.map((item) => (
                    <div key={item.id} className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col justify-between space-y-3 shadow-md">
                      <div className="flex space-x-3">
                        <img src={item.image} alt={item.name} className="w-16 h-16 rounded-xl object-cover shrink-0" />
                        <div>
                          <h4 className="font-bold text-white text-sm">{item.name}</h4>
                          <p className="text-xs text-slate-400 line-clamp-1">{item.description}</p>
                          <span className="text-sm font-extrabold text-emerald-400 mt-1 block">Rs. {item.price} PKR</span>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                        <button
                          onClick={() => toggleItemStock(item.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                            item.isAvailable ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                          }`}
                        >
                          {item.isAvailable ? 'In Stock' : 'Out of Stock'}
                        </button>

                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => {
                              setEditingItem(item);
                              setItemForm({
                                name: item.name,
                                description: item.description,
                                price: item.price,
                                category: item.category,
                                image: item.image
                              });
                              setShowItemModal(true);
                            }}
                            className="p-1.5 text-slate-400 hover:text-white"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => deleteItem(item.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-400"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="col-span-full py-8 text-center text-xs text-slate-500">
                    No items in this hut's menu yet. Click "Add Menu Item & Price" above to list food items!
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PENDING RIDER APPROVALS */}
      {activeTab === 'approvals' && (
        <div className="space-y-4">
          <h3 className="text-base font-bold text-white">Pending Rider Registrations</h3>

          {pendingUsers.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-500 text-xs">
              No pending rider registrations waiting for verification!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pendingUsers.map(u => (
                <div key={u.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div>
                        <h4 className="font-bold text-white text-base">{u.name}</h4>
                        <p className="text-xs text-slate-400">{u.email} • {u.phone}</p>
                      </div>
                      <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-purple-500/20 text-purple-400 border border-purple-500/30">
                        Rider
                      </span>
                    </div>

                    <div className="mt-3 space-y-1 text-xs text-slate-300">
                      <p><strong>Vehicle:</strong> {u.vehicleType}</p>
                      <p><strong>CNIC:</strong> {u.cnic || 'N/A'}</p>
                    </div>
                  </div>

                  <div className="flex space-x-2 pt-2">
                    <button
                      onClick={() => approveUser(u.id)}
                      className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center space-x-1"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Approve Rider</span>
                    </button>
                    <button
                      onClick={() => rejectUser(u.id)}
                      className="px-4 py-2 bg-rose-950/60 hover:bg-rose-900/80 border border-rose-800 text-rose-300 font-bold text-xs rounded-xl flex items-center justify-center space-x-1"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ALL USERS DIRECTORY */}
      {activeTab === 'users' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 uppercase font-semibold border-b border-slate-800">
                <tr>
                  <th className="p-3.5">Name</th>
                  <th className="p-3.5">Role</th>
                  <th className="p-3.5">Email</th>
                  <th className="p-3.5">Phone</th>
                  <th className="p-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {allUsers.map(u => (
                  <tr key={u.id} className="hover:bg-slate-800/50">
                    <td className="p-3.5 font-bold text-white">{u.name}</td>
                    <td className="p-3.5 uppercase font-medium text-emerald-400">{u.role.replace('_', ' ')}</td>
                    <td className="p-3.5">{u.email}</td>
                    <td className="p-3.5">{u.phone}</td>
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        u.isApproved ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
                      }`}>
                        {u.isApproved ? 'APPROVED' : 'PENDING'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: ALL QAU ORDERS */}
      {activeTab === 'orders' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 uppercase font-semibold border-b border-slate-800">
                <tr>
                  <th className="p-3.5">Order ID</th>
                  <th className="p-3.5">Customer</th>
                  <th className="p-3.5">Hut</th>
                  <th className="p-3.5">Rider</th>
                  <th className="p-3.5">Hostel</th>
                  <th className="p-3.5">Total</th>
                  <th className="p-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {allOrders.map(o => (
                  <tr key={o.id} className="hover:bg-slate-800/50">
                    <td className="p-3.5 font-mono font-bold text-emerald-400">#{o.id}</td>
                    <td className="p-3.5 font-semibold text-white">{o.customerName}</td>
                    <td className="p-3.5">{o.hutName}</td>
                    <td className="p-3.5 text-cyan-400">{o.riderName || 'Unassigned'}</td>
                    <td className="p-3.5">{o.hostelName}</td>
                    <td className="p-3.5 font-bold text-white">Rs. {o.totalAmount}</td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-amber-400 border border-slate-700">
                        {o.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADMIN ADD/EDIT HUT MODAL WITH IMAGE FILE UPLOAD */}
      {showHutModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <h3 className="font-bold text-white text-base">{editingHut ? 'Edit QAU Hut' : 'Add New QAU Food Hut'}</h3>
            <form onSubmit={handleSaveHut} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Hut Name</label>
                <input
                  type="text"
                  required
                  value={hutForm.name}
                  onChange={(e) => setHutForm({ ...hutForm, name: e.target.value })}
                  placeholder="e.g. Sabri Hut (Social Sciences)"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-purple-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Location in QAU</label>
                <input
                  type="text"
                  required
                  value={hutForm.location}
                  onChange={(e) => setHutForm({ ...hutForm, location: e.target.value })}
                  placeholder="e.g. Social Sciences Block / Spirit Ground"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-purple-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Description</label>
                <textarea
                  rows="2"
                  value={hutForm.description}
                  onChange={(e) => setHutForm({ ...hutForm, description: e.target.value })}
                  placeholder="Brief description of food items served..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-purple-500 focus:outline-none"
                />
              </div>

              {/* IMAGE UPLOAD FILE INPUT */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Upload Custom Hut Image</label>
                <div className="flex items-center space-x-3">
                  {hutForm.coverImage && (
                    <img src={hutForm.coverImage} alt="Preview" className="w-12 h-12 rounded-xl object-cover border border-slate-800" />
                  )}
                  <label className="flex-1 cursor-pointer bg-slate-950 hover:bg-slate-800 border border-slate-800 border-dashed rounded-xl p-2.5 text-center text-xs text-slate-400 hover:text-white transition-all flex items-center justify-center space-x-2">
                    <Upload className="w-4 h-4 text-purple-400" />
                    <span>Choose Picture File</span>
                    <input type="file" accept="image/*" onChange={handleHutImageUpload} className="hidden" />
                  </label>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowHutModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold shadow-md"
                >
                  Save Hut
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADMIN ADD/EDIT ITEM MODAL WITH IMAGE FILE UPLOAD */}
      {showItemModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <h3 className="font-bold text-white text-base">
              {editingItem ? 'Edit Item & Price' : `Add Item to ${selectedHutForMenu?.name}`}
            </h3>
            <form onSubmit={handleSaveItem} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Item Name</label>
                <input
                  type="text"
                  required
                  value={itemForm.name}
                  onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                  placeholder="e.g. Special Zinger Burger"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Price (PKR)</label>
                <input
                  type="number"
                  required
                  value={itemForm.price}
                  onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })}
                  placeholder="e.g. 320"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Category</label>
                <select
                  value={itemForm.category}
                  onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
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
                  placeholder="Brief description..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {/* ITEM IMAGE FILE UPLOAD */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Upload Custom Item Image</label>
                <div className="flex items-center space-x-3">
                  {itemForm.image && (
                    <img src={itemForm.image} alt="Preview" className="w-12 h-12 rounded-xl object-cover border border-slate-800" />
                  )}
                  <label className="flex-1 cursor-pointer bg-slate-950 hover:bg-slate-800 border border-slate-800 border-dashed rounded-xl p-2.5 text-center text-xs text-slate-400 hover:text-white transition-all flex items-center justify-center space-x-2">
                    <Upload className="w-4 h-4 text-emerald-400" />
                    <span>Choose Food Picture File</span>
                    <input type="file" accept="image/*" onChange={handleItemImageUpload} className="hidden" />
                  </label>
                </div>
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
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-md"
                >
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
