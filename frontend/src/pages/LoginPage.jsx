// src/pages/LoginPage.jsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Sprout, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, googleLogin } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', phone_number: '', password: '' });
  const [usePhone, setUsePhone] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
    setErrors((p) => ({ ...p, [name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});

    const payload = usePhone
      ? { phone_number: form.phone_number, password: form.password }
      : { email: form.email, password: form.password };

    try {
      const data = await login(payload);
      toast.success(data.message);
      navigate('/dashboard');
    } catch (err) {
      const res = err.response?.data;
      if (res?.errors) {
        setErrors(res.errors);
      } else {
        toast.error('Invalid credentials. Please check your login details.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async (credentialResponse) => {
    setLoading(true);
    try {
      const data = await googleLogin({ id_token: credentialResponse.credential });
      toast.success(data.message);
      navigate('/dashboard');
    } catch (err) {
      toast.error('Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-bg">
      <div className="auth-card">
        <div className="auth-logo">
          <Sprout size={28} color="#2d8a4e" />
          <span>NagaGuno</span>
        </div>

        <h1 className="auth-title">Welcome Back</h1>
        <p className="auth-subtitle">Login to access your farm-to-table marketplace</p>

        <form onSubmit={handleSubmit} noValidate>
          <div className="toggle-row">
            <button type="button" className={`toggle-btn ${!usePhone ? 'active' : ''}`} onClick={() => setUsePhone(false)}>Email</button>
            <button type="button" className={`toggle-btn ${usePhone ? 'active' : ''}`} onClick={() => setUsePhone(true)}>Phone</button>
          </div>

          {!usePhone ? (
            <div className="field-group">
              <label>Email</label>
              <input
                type="email" name="email" value={form.email}
                onChange={handleChange} placeholder="juandelacruz@example.com"
                className={errors.email ? 'input-error' : ''}
              />
              {errors.email && <span className="error-label">{errors.email}</span>}
            </div>
          ) : (
            <div className="field-group">
              <label>Phone Number</label>
              <input
                type="tel" name="phone_number" value={form.phone_number}
                onChange={handleChange} placeholder="09XXXXXXXXX"
                className={errors.phone_number ? 'input-error' : ''}
              />
              {errors.phone_number && <span className="error-label">{errors.phone_number}</span>}
            </div>
          )}

          <div className="field-group">
            <label>Password</label>
            <div className="password-wrap">
              <input
                type={showPass ? 'text' : 'password'} name="password" value={form.password}
                onChange={handleChange} placeholder="Enter your password"
                className={errors.password ? 'input-error' : ''}
              />
              <button type="button" className="eye-btn" onClick={() => setShowPass((p) => !p)}>
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.password && <span className="error-label">{errors.password}</span>}
          </div>

          <div className="forgot-link-row">
            <Link to="/forgot-password" className="forgot-link">Forgot password?</Link>
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? <Loader2 size={18} className="spin" /> : 'Login'}
          </button>
        </form>

        <div className="divider"><span>or continue with</span></div>

        <div className="google-btn-wrap">
          <GoogleLogin
            onSuccess={handleGoogle}
            onError={() => toast.error('Google login failed')}
            theme="outline"
            shape="rectangular"
            width="100%"
          />
        </div>

        <p className="auth-footer">
          Don't have an account? <Link to="/register" className="auth-link">Register here</Link>
        </p>
      </div>

      <Link to="/" className="back-home">← Back to Home</Link>
    </div>
  );
}
