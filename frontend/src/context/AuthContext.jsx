// src/context/AuthContext.jsx
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

export const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
  withCredentials: true,
});

// ─── Attach token to every request ───────────────────────────────────────────
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Response interceptor — NO auto-redirect ─────────────────────────────────
// We intentionally do NOT redirect here.
// loadUser handles the no-token case by checking localStorage first.
// React Router's ProtectedRoute handles the redirect to /login.
// Redirecting from an axios interceptor causes the blink loop.
api.interceptors.response.use(
  (res) => res,
  (err) => Promise.reject(err)   // just reject — let callers handle it
);

// ─── Provider ─────────────────────────────────────────────────────────────────
export const AuthProvider = ({ children }) => {
  const [user,    setUser]    = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // ── Load user on mount ──────────────────────────────────────────────────────
  const fetchMe = useCallback(async () => {
    // Check token FIRST — if there's none, don't even hit the API
    const token = localStorage.getItem('access_token');
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const { data } = await api.get('/auth/me');
      if (data.success) {
        setUser(data.data.user);
        // Fetch role profile separately — failure here doesn't log you out
        try {
          const profileRes = await api.get('/profiles/me');
          if (profileRes.data.success) {
            setUser(profileRes.data.data.user ?? null);
            setProfile(profileRes.data.data.profile ?? null);
          }
        } catch {
          // Profile fetch failed but user is still logged in — that's fine
          setProfile(null);
        }
      } else {
        // API returned success:false — token is invalid, clear it
        localStorage.removeItem('access_token');
        setUser(null);
        setProfile(null);
      }
    } catch {
      // /auth/me failed (401 or network) — clear token, stay put
      // DO NOT redirect here — ProtectedRoute handles navigation
      localStorage.removeItem('access_token');
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []); // ← empty array: fetchMe never changes reference, effect runs once

  useEffect(() => { fetchMe(); }, [fetchMe]);

  // ── Refresh profile only (no re-login) ─────────────────────────────────────
  const refreshProfile = useCallback(async () => {
    try {
      const { data } = await api.get('/profiles/me');
      if (data.success) {
        setUser(data.data.user ?? null);
        setProfile(data.data.profile ?? null);
      }
    } catch (err) {
      console.error('refreshProfile error:', err);
    }
  }, []);

  // ── Register ────────────────────────────────────────────────────────────────
  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    if (data.success) {
      localStorage.setItem('access_token', data.data.access_token);
      setUser(data.data.user);
      try {
        const profileRes = await api.get('/profiles/me');
        if (profileRes.data.success) {
          setUser(profileRes.data.data.user   ?? null);
          setProfile(profileRes.data.data.profile ?? null);
        }
      } catch {}
    }
    return data;
  };

  // ── Login ───────────────────────────────────────────────────────────────────
  const login = async (payload) => {
    const { data } = await api.post('/auth/login', payload);
    if (data.success) {
      localStorage.setItem('access_token', data.data.access_token);
      setUser(data.data.user);
      try {
        const profileRes = await api.get('/profiles/me');
        if (profileRes.data.success) {
          setUser(profileRes.data.data.user   ?? null);
          setProfile(profileRes.data.data.profile ?? null);
        }
      } catch {}
    }
    return data;
  };

  // ── Logout ──────────────────────────────────────────────────────────────────
  const logout = async () => {
    try { await api.post('/auth/logout'); } catch {}
    localStorage.removeItem('access_token');
    setUser(null);
    setProfile(null);
    toast.success('Logged out successfully');
  };

  // ── Password helpers ────────────────────────────────────────────────────────
  const forgotPassword = (payload) =>
    api.post('/auth/forgot-password', payload).then(r => r.data);
  const resetPassword  = (payload) =>
    api.post('/auth/reset-password',  payload).then(r => r.data);

  return (
    <AuthContext.Provider value={{
      user,
      profile,
      loading,
      register,
      login,
      logout,
      forgotPassword,
      resetPassword,
      fetchMe,
      refreshProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};