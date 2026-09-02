import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { UtensilsCrossed, ShieldAlert, Bike, User, LogOut, ShoppingBag } from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab, cartCount = 0, onOpenCart, onOpenAuth }) {
  const { user, quickDemoLogin, logout } = useAuth();
  const [switching, setSwitching] = useState(false);

  const handleDemoSwitch = async (role) => {
    setSwitching(true);
    try {
      await quickDemoLogin(role);
    } catch (err) {
      console.error(err);
    } finally {
      setSwitching(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-xl border-b border-slate-800/80 px-4 py-3">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        {/* Brand Logo */}
        <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab && setActiveTab('home')}>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 p-0.5 shadow-lg shadow-emerald-900/30 flex items-center justify-center">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
              <UtensilsCrossed className="w-5 h-5 text-emerald-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center space-x-1.5">
              <span className="font-['Outfit'] font-bold text-xl tracking-tight text-white">QAU</span>
              <span className="font-['Outfit'] font-extrabold text-xl tracking-tight text-emerald-400">BITES</span>
            </div>
            <p className="text-[10px] text-slate-400 font-medium tracking-wide uppercase">Quaid-i-Azam University</p>
          </div>
        </div>

        {/* Demo Role Switcher Toolbar */}
        <div className="hidden md:flex items-center bg-slate-900/90 border border-slate-800 rounded-full p-1 text-xs">
          <span className="text-slate-400 text-[11px] font-semibold px-2.5 uppercase tracking-wider">Demo Switch:</span>

          <button
            onClick={() => handleDemoSwitch('customer')}
            disabled={switching}
            className={`px-3.5 py-1.5 rounded-full font-medium transition-all flex items-center space-x-1 ${
              user?.role === 'customer'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Student</span>
          </button>

          <button
            onClick={() => handleDemoSwitch('rider')}
            disabled={switching}
            className={`px-3.5 py-1.5 rounded-full font-medium transition-all flex items-center space-x-1 ${
              user?.role === 'rider'
                ? 'bg-cyan-600 text-white shadow-md shadow-cyan-600/30'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Bike className="w-3.5 h-3.5" />
            <span>Rider</span>
          </button>

          <button
            onClick={() => handleDemoSwitch('admin')}
            disabled={switching}
            className={`px-3.5 py-1.5 rounded-full font-medium transition-all flex items-center space-x-1 ${
              user?.role === 'admin'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Admin</span>
          </button>
        </div>

        {/* Right Actions */}
        <div className="flex items-center space-x-3">
          {(!user || user?.role === 'customer') && (
            <button
              onClick={onOpenCart}
              className="relative p-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-200 transition-colors"
            >
              <ShoppingBag className="w-5 h-5 text-emerald-400" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-emerald-500 text-slate-950 font-bold text-xs rounded-full flex items-center justify-center shadow-lg">
                  {cartCount}
                </span>
              )}
            </button>
          )}

          {user ? (
            <div className="flex items-center space-x-3">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-semibold text-white">{user.name}</p>
                <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-800 text-emerald-400 border border-slate-700">
                  {user.role.replace('_', ' ')}
                </span>
              </div>
              <button
                onClick={logout}
                title="Logout"
                className="p-2 bg-slate-900 hover:bg-rose-950/60 border border-slate-800 hover:border-rose-700/50 rounded-xl text-slate-400 hover:text-rose-400 transition-all"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs shadow-lg shadow-emerald-900/30 transition-all"
            >
              Sign In / Register
            </button>
          )}
        </div>
      </div>

      {/* Mobile Demo Role Selector */}
      <div className="md:hidden mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-around text-xs">
        <button
          onClick={() => handleDemoSwitch('customer')}
          className={`px-3 py-1 rounded-md text-[11px] font-medium ${user?.role === 'customer' ? 'bg-emerald-600 text-white' : 'text-slate-400'}`}
        >
          Student
        </button>
        <button
          onClick={() => handleDemoSwitch('rider')}
          className={`px-3 py-1 rounded-md text-[11px] font-medium ${user?.role === 'rider' ? 'bg-cyan-600 text-white' : 'text-slate-400'}`}
        >
          Rider
        </button>
        <button
          onClick={() => handleDemoSwitch('admin')}
          className={`px-3 py-1 rounded-md text-[11px] font-medium ${user?.role === 'admin' ? 'bg-purple-600 text-white' : 'text-slate-400'}`}
        >
          Admin
        </button>
      </div>
    </header>
  );
}
