// src/pages/RegisterPage.jsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Sprout, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

// ADMIN IS REMOVED: Only public-facing roles allowed here
const ROLES = [
  { value: 'farmer', label: 'Farmer', desc: 'I grow crops and want to sell directly' },
  { value: 'vendor', label: 'Vendor', desc: 'I am a business seller / reseller' },
  { value: 'buyer',  label: 'Buyer',  desc: 'I want to buy fresh crops from farmers' },
];

export default function RegisterPage() {
  const { register, googleLogin } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: '', email: '', phone_number: '', password: '', role: 'buyer',
  });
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
    
    // EXTRA PROTECTION: Ensure someone didn't try to force an 'admin' role
    if (form.role === 'admin') {
      toast.error('Invalid role selected.');
      return;
    }

    setLoading(true);
    setErrors({});

    const payload = {
      full_name: form.full_name,
      password: form.password,
      role: form.role,
      ...(usePhone ? { phone_number: form.phone_number } : { email: form.email }),
    };

    try {
      const data = await register(payload);
      toast.success(data.message);
      navigate('/dashboard');
    } catch (err) {
      const res = err.response?.data;
      if (res?.errors) setErrors(res.errors);
      else toast.error(res?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async (credentialResponse) => {
    setLoading(true);
    try {
      const data = await googleLogin({ id_token: credentialResponse.credential, role: form.role });
      toast.success(data.message);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Google sign-up failed');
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

        <h1 className="auth-title">Create Account</h1>
        <p className="auth-subtitle">Join the farm-to-table revolution</p>

        <form onSubmit={handleSubmit} noValidate>
          <div className="field-group">
            <label>Full Name</label>
            <input
              type="text" name="full_name" value={form.full_name}
              onChange={handleChange} placeholder="Juan Dela Cruz"
              className={errors.full_name ? 'input-error' : ''}
            />
            {errors.full_name && <span className="error-label">{errors.full_name}</span>}
          </div>

          <div className="toggle-row">
            <button type="button" className={`toggle-btn ${!usePhone ? 'active' : ''}`} onClick={() => setUsePhone(false)}>Email</button>
            <button type="button" className={`toggle-btn ${usePhone ? 'active' : ''}`} onClick={() => setUsePhone(true)}>Phone Number</button>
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
                onChange={handleChange} placeholder="Create a strong password"
                className={errors.password ? 'input-error' : ''}
              />
              <button type="button" className="eye-btn" onClick={() => setShowPass((p) => !p)}>
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.password && <span className="error-label">{errors.password}</span>}
          </div>

          <div className="field-group">
            <label>Register as a</label>
            <div className="role-group">
              {ROLES.map((r) => (
                <label key={r.value} className={`role-option ${form.role === r.value ? 'selected' : ''}`}>
                  <input
                    type="radio" name="role" value={r.value}
                    checked={form.role === r.value} onChange={handleChange} hidden
                  />
                  <div className="role-content">
                    <span className="role-name">{r.label}</span>
                    <span className="role-desc">{r.desc}</span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {!usePhone && (
            <>
              <div className="divider"><span>or sign up with</span></div>
              <div className="google-btn-wrap">
                <GoogleLogin
                  onSuccess={handleGoogle}
                  onError={() => toast.error('Google sign-up failed')}
                  theme="outline" shape="rectangular" width="100%"
                />
              </div>
            </>
          )}

          <button type="submit" className="btn-yellow" disabled={loading}>
            {loading ? <Loader2 size={18} className="spin" /> : 'Create Account'}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login" className="auth-link">Login here</Link>
        </p>
      </div>

      <Link to="/" className="back-home">← Back to Home</Link>
    </div>
  );
}