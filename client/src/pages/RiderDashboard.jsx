import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import LiveTracker from '../components/LiveTracker';
import ChatModal from '../components/ChatModal';
import { Bike, Power, MapPin, CheckCircle, PackageCheck, DollarSign, MessageSquare, Clock } from 'lucide-react';
import { API_BASE } from '../config';

export default function RiderDashboard() {
  const { user, token } = useAuth();
  const { socket, showToast } = useSocket();

  const [isOnline, setIsOnline] = useState(true);
  const [availablePool, setAvailablePool] = useState([]);
  const [riderOrders, setRiderOrders] = useState([]);
  const [activeDelivery, setActiveDelivery] = useState(null);
  const [activeTab, setActiveTab] = useState('active'); // 'active', 'pool', 'history'
  const [chatOrder, setChatOrder] = useState(null);

  useEffect(() => {
    fetchAvailablePool();
    fetchRiderOrders();
  }, [token]);

  useEffect(() => {
    if (socket) {
      const handlePoolUpdate = () => {
        fetchAvailablePool();
        fetchRiderOrders();
      };
      socket.on('order_created', handlePoolUpdate);
      socket.on('order_status_broadcast', handlePoolUpdate);
      return () => {
        socket.off('order_created', handlePoolUpdate);
        socket.off('order_status_broadcast', handlePoolUpdate);
      };
    }
  }, [socket]);

  const fetchAvailablePool = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/orders/available-pool`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setAvailablePool(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchRiderOrders = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/orders/rider`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setRiderOrders(data);
        const ongoing = data.find(o => o.status !== 'Delivered' && o.status !== 'Cancelled');
        setActiveDelivery(ongoing || null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const claimOrder = async (orderId) => {
    try {
      const res = await fetch(`${API_BASE}/api/orders/${orderId}/claim`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to claim order');
      }

      fetchAvailablePool();
      fetchRiderOrders();
      setActiveTab('active');
      showToast('Delivery Claimed 🛵', `You accepted Order #${orderId} for delivery.`);
    } catch (err) {
      alert(err.message);
    }
  };

  const updateDeliveryStatus = async (orderId, status) => {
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
        fetchRiderOrders();
        showToast('Delivery Updated', `Order #${orderId} updated to ${status}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const completedDeliveries = riderOrders.filter(o => o.status === 'Delivered');
  const totalEarnings = completedDeliveries.length * 50; // Rs 50 flat per delivery

  if (!user || user.role !== 'rider') {
    return (
      <div className="max-w-md mx-auto my-16 text-center text-slate-400 text-sm">
        Please sign in with a Rider account to access the delivery dashboard.
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6 pb-20">
      {/* Rider Header Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <div className="w-14 h-14 rounded-2xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center border border-cyan-500/30">
            <Bike className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold text-white">{user.name}</h1>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${isOnline ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-500'}`}>
                {isOnline ? 'ONLINE' : 'OFFLINE'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">Vehicle: {user.vehicleType || 'Motorbike'} • QAU Campus Delivery</p>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          <div className="text-right bg-slate-950 border border-slate-800 px-4 py-2 rounded-xl">
            <p className="text-[10px] text-slate-400 font-semibold uppercase">Today's Earnings</p>
            <p className="text-emerald-400 font-extrabold text-base">Rs. {totalEarnings}</p>
          </div>

          <button
            onClick={() => setIsOnline(!isOnline)}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center space-x-2 transition-all shadow-lg ${
              isOnline
                ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-900/40'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/40'
            }`}
          >
            <Power className="w-4 h-4" />
            <span>{isOnline ? 'Go Offline' : 'Go Online'}</span>
          </button>
        </div>
      </div>

      {/* Rider Navigation Tabs */}
      <div className="flex border-b border-slate-800">
        <button
          onClick={() => setActiveTab('active')}
          className={`px-6 py-3 font-semibold text-xs border-b-2 transition-all ${
            activeTab === 'active' ? 'border-cyan-500 text-cyan-400' : 'border-transparent text-slate-400'
          }`}
        >
          Active Delivery {activeDelivery ? '(1)' : '(0)'}
        </button>
        <button
          onClick={() => setActiveTab('pool')}
          className={`px-6 py-3 font-semibold text-xs border-b-2 transition-all ${
            activeTab === 'pool' ? 'border-cyan-500 text-cyan-400' : 'border-transparent text-slate-400'
          }`}
        >
          Available Orders Pool ({availablePool.length})
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`px-6 py-3 font-semibold text-xs border-b-2 transition-all ${
            activeTab === 'history' ? 'border-cyan-500 text-cyan-400' : 'border-transparent text-slate-400'
          }`}
        >
          Completed Deliveries ({completedDeliveries.length})
        </button>
      </div>

      {/* TAB 1: ACTIVE DELIVERY DETAILS */}
      {activeTab === 'active' && (
        <div className="max-w-3xl mx-auto space-y-6">
          {activeDelivery ? (
            <div className="space-y-6">
              <LiveTracker order={activeDelivery} />

              {/* Status Action Buttons for Rider */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
                <h4 className="font-bold text-white text-xs uppercase tracking-wider text-slate-400">Update Delivery Progress</h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    onClick={() => updateDeliveryStatus(activeDelivery.id, 'Picked Up')}
                    disabled={activeDelivery.status === 'Picked Up' || activeDelivery.status === 'On the Way' || activeDelivery.status === 'Delivered'}
                    className="py-3 bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white rounded-xl font-bold text-xs shadow-md transition-all flex items-center justify-center space-x-2"
                  >
                    <PackageCheck className="w-4 h-4" />
                    <span>Picked Up from Hut</span>
                  </button>

                  <button
                    onClick={() => updateDeliveryStatus(activeDelivery.id, 'On the Way')}
                    disabled={activeDelivery.status === 'On the Way' || activeDelivery.status === 'Delivered'}
                    className="py-3 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-white rounded-xl font-bold text-xs shadow-md transition-all flex items-center justify-center space-x-2"
                  >
                    <Bike className="w-4 h-4" />
                    <span>On the Way to Hostel</span>
                  </button>

                  <button
                    onClick={() => updateDeliveryStatus(activeDelivery.id, 'Delivered')}
                    disabled={activeDelivery.status === 'Delivered'}
                    className="py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white rounded-xl font-bold text-xs shadow-md transition-all flex items-center justify-center space-x-2"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>Mark Delivered 🎉</span>
                  </button>
                </div>

                <div className="pt-3 border-t border-slate-800 flex justify-between items-center">
                  <button
                    onClick={() => setChatOrder(activeDelivery)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 rounded-xl flex items-center space-x-2"
                  >
                    <MessageSquare className="w-4 h-4 text-cyan-400" />
                    <span>Chat with Student ({activeDelivery.customerName})</span>
                  </button>

                  <a
                    href={`tel:${activeDelivery.customerPhone}`}
                    className="px-4 py-2 bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30 border border-emerald-500/30 text-xs font-bold rounded-xl"
                  >
                    📞 Call Student
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-500 text-xs space-y-3">
              <Bike className="w-12 h-12 text-slate-600 mx-auto" />
              <h3 className="text-base font-bold text-white">No Active Delivery</h3>
              <p>Check the Available Orders Pool to pick up food from QAU huts.</p>
              <button
                onClick={() => setActiveTab('pool')}
                className="px-5 py-2.5 bg-cyan-600 text-white font-bold text-xs rounded-xl shadow-lg"
              >
                View Available Pool
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: AVAILABLE ORDERS POOL */}
      {activeTab === 'pool' && (
        <div className="space-y-4">
          <h3 className="text-base font-bold text-white">Orders Ready for Pickup</h3>

          {availablePool.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-500 text-xs">
              No orders waiting for pickup right now.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {availablePool.map(order => (
                <div key={order.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div>
                        <span className="text-xs font-mono text-slate-400">Order #{order.id}</span>
                        <h4 className="font-bold text-white text-base">{order.hutName}</h4>
                      </div>
                      <span className="px-3 py-1 bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 rounded-full text-xs font-bold">
                        {order.status}
                      </span>
                    </div>

                    <div className="mt-3 space-y-2 text-xs">
                      <div className="flex items-start space-x-2 text-slate-300">
                        <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-white">Delivery Destination:</strong>
                          <p>{order.hostelName} — Room {order.roomNumber}</p>
                        </div>
                      </div>

                      <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex justify-between items-center text-xs">
                        <span className="text-slate-400">Delivery Earnings:</span>
                        <span className="text-emerald-400 font-extrabold text-sm">Rs. 50 PKR</span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => claimOrder(order.id)}
                    className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-bold text-xs shadow-lg shadow-cyan-900/40 transition-all"
                  >
                    Accept & Deliver Order 🛵
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: COMPLETED DELIVERIES HISTORY */}
      {activeTab === 'history' && (
        <div className="max-w-3xl mx-auto space-y-3">
          <h3 className="text-base font-bold text-white mb-4">Completed Deliveries Log</h3>
          {completedDeliveries.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center text-slate-500 text-xs">
              No completed deliveries recorded yet.
            </div>
          ) : (
            completedDeliveries.map(order => (
              <div key={order.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between text-xs">
                <div>
                  <h5 className="font-bold text-white">Order #{order.id} — {order.hutName}</h5>
                  <p className="text-slate-400">{order.hostelName} (Room {order.roomNumber})</p>
                </div>
                <div className="text-right">
                  <span className="text-emerald-400 font-bold text-sm">+ Rs. 50</span>
                  <p className="text-[10px] text-slate-500">Delivered</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* In-App Chat Modal */}
      {chatOrder && (
        <ChatModal order={chatOrder} isOpen={Boolean(chatOrder)} onClose={() => setChatOrder(null)} />
      )}
    </div>
  );
}
