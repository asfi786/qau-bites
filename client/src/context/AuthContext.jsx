import React, { createContext, useContext, useState, useEffect } from 'react';
import { API_BASE } from '../config';

const AuthContext = createContext();

const DEMO_ACCOUNTS = {
  admin: { email: 'qaubites.admin@gmail.com', password: 'QAU_Bites_Admin_2026!' },
  customer: { email: 'student@qau.edu.pk', password: 'password123' },
  rider: { email: 'rider@qau.edu.pk', password: 'password123' }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('qau_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [token, setToken] = useState(() => {
    return localStorage.getItem('qau_token') || null;
  });

  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    if (token && !user) {
      fetchProfile();
    }
  }, [token]);

  const fetchProfile = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data);
        localStorage.setItem('qau_user', JSON.stringify(data));
      } else {
        logout();
      }
    } catch (err) {
      console.error('Failed to fetch user profile:', err);
    }
  };

  const login = async (email, password) => {
    setLoading(true);
    setAuthError(null);
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Login failed');
      }

      setToken(data.token);
      setUser(data.user);
      localStorage.setItem('qau_token', data.token);
      localStorage.setItem('qau_user', JSON.stringify(data.user));
      return data;
    } catch (err) {
      setAuthError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = async (googleUserData) => {
    setLoading(true);
    setAuthError(null);
    try {
      const res = await fetch(`${API_BASE}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(googleUserData)
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Google Sign-In failed');
      }

      setToken(data.token);
      setUser(data.user);
      localStorage.setItem('qau_token', data.token);
      localStorage.setItem('qau_user', JSON.stringify(data.user));
      return data;
    } catch (err) {
      setAuthError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData) => {
    setLoading(true);
    setAuthError(null);
    try {
      const res = await fetch(`${API_BASE}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData)
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Registration failed');
      }

      if (data.requiresApproval) {
        return data;
      }

      setToken(data.token);
      setUser(data.user);
      localStorage.setItem('qau_token', data.token);
      localStorage.setItem('qau_user', JSON.stringify(data.user));
      return data;
    } catch (err) {
      setAuthError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const quickDemoLogin = async (roleKey) => {
    const creds = DEMO_ACCOUNTS[roleKey];
    if (creds) {
      return await login(creds.email, creds.password);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('qau_token');
    localStorage.removeItem('qau_user');
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      loading,
      authError,
      login,
      loginWithGoogle,
      register,
      quickDemoLogin,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
