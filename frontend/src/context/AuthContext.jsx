// src/context/AuthContext.jsx
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
  withCredentials: true,
});

// Auto-attach token from localStorage (fallback for non-cookie scenarios)
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto-retry on 401 (token expired)
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    if (err.response?.status === 401 && err.response?.data?.code === 'TOKEN_EXPIRED') {
      localStorage.removeItem('access_token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchMe = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me');
      if (data.success) setUser(data.data.user);
    } catch {
      setUser(null);
      localStorage.removeItem('access_token');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    if (data.success) {
      localStorage.setItem('access_token', data.data.access_token);
      setUser(data.data.user);
    }
    return data;
  };

  const login = async (payload) => {
    const { data } = await api.post('/auth/login', payload);
    if (data.success) {
      localStorage.setItem('access_token', data.data.access_token);
      setUser(data.data.user);
    }
    return data;
  };

  const googleLogin = async (payload) => {
    const { data } = await api.post('/auth/google', payload);
    if (data.success) {
      localStorage.setItem('access_token', data.data.access_token);
      setUser(data.data.user);
    }
    return data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {}
    localStorage.removeItem('access_token');
    setUser(null);
    toast.success('Logged out successfully');
  };

  const forgotPassword = (payload) => api.post('/auth/forgot-password', payload).then((r) => r.data);
  const resetPassword = (payload) => api.post('/auth/reset-password', payload).then((r) => r.data);

  return (
    <AuthContext.Provider value={{ user, loading, register, login, googleLogin, logout, forgotPassword, resetPassword, fetchMe }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};

export { api };
