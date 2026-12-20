import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { X, User, Bike, ShieldCheck, AlertCircle } from 'lucide-react';
import { API_BASE } from '../config';

export default function AuthModal({ isOpen, onClose }) {
  const { login, loginWithGoogle, register, loading, authError } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' or 'register'
  const [role, setRole] = useState('customer'); // 'customer' or 'rider'
  const [hostels, setHostels] = useState([]);
  const [notice, setNotice] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    hostelName: '',
    roomNumber: '',
    vehicleType: 'Bike',
    cnic: ''
  });

  useEffect(() => {
    fetch(`${API_BASE}/api/auth/hostels`)
      .then(res => res.json())
      .then(data => {
        setHostels(data);
        if (data.length > 0) {
          setFormData(prev => ({ ...prev, hostelName: data[0] }));
        }
      })
      .catch(console.error);
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleGoogleSignIn = async () => {
    try {
      // Simulate Google OAuth response (or integrate Google OAuth Client ID)
      const mockGoogleUser = {
        email: `student.${Math.floor(100 + Math.random() * 900)}@qau.edu.pk`,
        name: 'QAU Student (Google User)',
        picture: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
        hostelName: formData.hostelName || 'Hostel 1',
        roomNumber: formData.roomNumber || '101'
      };
      await loginWithGoogle(mockGoogleUser);
      onClose();
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setNotice(null);

    try {
      if (mode === 'login') {
        await login(formData.email, formData.password);
        onClose();
      } else {
        const payload = { ...formData, role };
        const res = await register(payload);
        if (res.requiresApproval) {
          setNotice(res.message);
        } else {
          onClose();
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 relative overflow-hidden">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Title */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 mb-3 border border-emerald-500/30">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-white">
            {mode === 'login' ? 'Welcome Back to QAU Bites' : 'Create QAU Bites Account'}
          </h2>
          <p className="text-xs text-slate-400 mt-1">Quaid-i-Azam University On-Campus Delivery</p>
        </div>

        {notice ? (
          <div className="bg-emerald-950/60 border border-emerald-500/40 rounded-xl p-4 text-center space-y-3">
            <div className="w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-400 mx-auto flex items-center justify-center">
              ✓
            </div>
            <h4 className="font-bold text-emerald-400 text-sm">Registration Submitted</h4>
            <p className="text-xs text-slate-300">{notice}</p>
            <button
              onClick={() => { setNotice(null); setMode('login'); }}
              className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-semibold text-xs transition-colors"
            >
              Back to Login
            </button>
          </div>
        ) : (
          <>
            {/* Google Sign In Button for Students */}
            <div className="mb-4">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full py-2.5 bg-white hover:bg-slate-100 text-slate-800 font-bold text-xs rounded-xl shadow-md flex items-center justify-center space-x-2 transition-all"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                </svg>
                <span>Continue with Google (Student)</span>
              </button>

              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-800" /></div>
                <div className="relative flex justify-center text-[10px] uppercase font-bold text-slate-500">
                  <span className="bg-slate-900 px-2">Or email & password</span>
                </div>
              </div>
            </div>

            {/* Mode Switch Tabs */}
            <div className="flex border-b border-slate-800 mb-5">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`flex-1 py-2 text-xs font-semibold border-b-2 transition-colors ${
                  mode === 'login' ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-slate-400'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`flex-1 py-2 text-xs font-semibold border-b-2 transition-colors ${
                  mode === 'register' ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-slate-400'
                }`}
              >
                Register
              </button>
            </div>

            {/* Error banner */}
            {authError && (
              <div className="mb-4 bg-rose-950/60 border border-rose-800/80 rounded-xl p-3 text-xs text-rose-300 flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">Select Your Role</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setRole('customer')}
                      className={`p-3 rounded-xl border text-center text-xs font-medium transition-all ${
                        role === 'customer'
                          ? 'bg-emerald-600/20 border-emerald-500 text-emerald-400 font-bold'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <User className="w-4 h-4 mx-auto mb-1" />
                      <span>Student</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('rider')}
                      className={`p-3 rounded-xl border text-center text-xs font-medium transition-all ${
                        role === 'rider'
                          ? 'bg-cyan-600/20 border-cyan-500 text-cyan-400 font-bold'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <Bike className="w-4 h-4 mx-auto mb-1" />
                      <span>Rider</span>
                    </button>
                  </div>
                </div>
              )}

              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Full Name</label>
                  <input
                    type="text"
                    name="name"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="e.g. Ali Hassan"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">QAU Email Address</label>
                <input
                  type="email"
                  name="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="name@qau.edu.pk"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Password</label>
                <input
                  type="password"
                  name="password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {mode === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Phone Number</label>
                    <input
                      type="text"
                      name="phone"
                      required
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="+92 300 1234567"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  {role === 'customer' && (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1">QAU Hostel</label>
                        <select
                          name="hostelName"
                          value={formData.hostelName}
                          onChange={handleChange}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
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
                          name="roomNumber"
                          required
                          value={formData.roomNumber}
                          onChange={handleChange}
                          placeholder="e.g. B-204"
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {role === 'rider' && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-xs font-medium text-slate-300 mb-1">Vehicle Type</label>
                          <select
                            name="vehicleType"
                            value={formData.vehicleType}
                            onChange={handleChange}
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                          >
                            <option value="Bike">Motorbike</option>
                            <option value="On Foot">On Foot / Bicycle</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-300 mb-1">CNIC (Optional)</label>
                          <input
                            type="text"
                            name="cnic"
                            value={formData.cnic}
                            onChange={handleChange}
                            placeholder="37405-XXXXXXX-X"
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
                          />
                        </div>
                      </div>
                      <p className="text-[11px] text-amber-400 bg-amber-950/40 border border-amber-800/60 rounded-lg p-2">
                        ⚠️ Rider registrations require Admin approval before picking up delivery orders.
                      </p>
                    </div>
                  )}
                </>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl font-bold text-xs shadow-lg shadow-emerald-900/40 transition-all mt-2"
              >
                {loading ? 'Processing...' : mode === 'login' ? 'Sign In' : 'Complete Registration'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
