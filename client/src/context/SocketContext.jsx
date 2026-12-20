import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { API_BASE } from '../config';

const SocketContext = createContext();

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [activeToast, setActiveToast] = useState(null);

  useEffect(() => {
    // Connect to Socket.io backend
    const newSocket = io(API_BASE || window.location.origin, {
      reconnectionAttempts: 5,
      timeout: 10000
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, []);

  useEffect(() => {
    if (socket && user) {
      socket.emit('join_user_room', user.id);

      // Listen for personal notifications
      socket.on('notification', (data) => {
        showToast(data.title, data.message);
        setNotifications(prev => [data, ...prev]);
        setUnreadCount(prev => prev + 1);
      });

      // Listen for order status updates
      socket.on('order_status_broadcast', (order) => {
        if (order.customerId === user.id || order.riderId === user.id || user.role === 'admin') {
          showToast(`Order Status: ${order.status}`, `Order #${order.id} is now ${order.status}`);
        }
      });
    }
  }, [socket, user]);

  const showToast = (title, message) => {
    setActiveToast({ id: Date.now(), title, message });
    setTimeout(() => {
      setActiveToast(null);
    }, 4500);
  };

  return (
    <SocketContext.Provider value={{
      socket,
      notifications,
      unreadCount,
      activeToast,
      showToast,
      clearToast: () => setActiveToast(null)
    }}>
      {children}

      {/* Floating Real-time Toast Notification */}
      {activeToast && (
        <div className="fixed top-20 right-5 z-[9999] bg-slate-900/95 border border-emerald-500/40 text-slate-100 px-5 py-4 rounded-xl shadow-2xl backdrop-blur-md glow-emerald-sm animate-bounce flex items-start space-x-3 max-w-sm">
          <div className="w-9 h-9 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 font-bold text-lg">
            🔔
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-emerald-400 text-sm">{activeToast.title}</h4>
            <p className="text-xs text-slate-300 mt-0.5 leading-snug">{activeToast.message}</p>
          </div>
          <button
            onClick={() => setActiveToast(null)}
            className="text-slate-400 hover:text-white text-xs font-bold px-1"
          >
            ✕
          </button>
        </div>
      )}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
