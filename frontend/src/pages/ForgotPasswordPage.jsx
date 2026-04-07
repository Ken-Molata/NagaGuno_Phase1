// phase1/frontend/src/pages/ForgotPasswordPage.jsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sprout, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const PH_PHONE_REGEX = /^(\+63|0)9\d{9}$/;

export default function ForgotPasswordPage() {
  const { forgotPassword, resetPassword } = useAuth();
  const navigate = useNavigate();

  const [step, setStep]         = useState(1); // 1=request OTP, 2=reset
  const [usePhone, setUsePhone] = useState(false);
  const [userId, setUserId]     = useState('');
  const [loading, setLoading]   = useState(false);
  const [errors, setErrors]     = useState({});

  const [form, setForm] = useState({
    email: '', phone_number: '',
    otp: '', new_password: '', confirm_password: '',
  });

  const handleChange = e => {
    const { name, value } = e.target;
    setForm(p => ({ ...p, [name]: value }));
    setErrors(p => ({ ...p, [name]: '' }));
  };

  // Client-side validation for step 1
  const validateStep1 = () => {
    const errs = {};
    if (!usePhone && !form.email) {
      errs.email = 'Email is required';
    } else if (!usePhone && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      errs.email = 'Please enter a valid email address';
    }
    if (usePhone && !form.phone_number) {
      errs.phone_number = 'Phone number is required';
    } else if (usePhone && !PH_PHONE_REGEX.test(form.phone_number)) {
      errs.phone_number = 'Enter a valid Philippine phone number (09XXXXXXXXX)';
    }
    return errs;
  };

  const validateStep2 = () => {
    const errs = {};
    if (!form.otp || form.otp.length !== 6 || !/^\d+$/.test(form.otp))
      errs.otp = 'Enter the 6-digit code sent to you';
    if (!form.new_password)
      errs.new_password = 'New password is required';
    else if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/.test(form.new_password))
      errs.new_password = 'Password must be 8+ chars with uppercase, lowercase, number, and special char';
    if (!form.confirm_password)
      errs.confirm_password = 'Please confirm your password';
    else if (form.new_password !== form.confirm_password)
      errs.confirm_password = 'Passwords do not match';
    return errs;
  };

  const handleRequest = async e => {
    e.preventDefault();
    const errs = validateStep1();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    try {
      const payload = usePhone ? { phone_number: form.phone_number } : { email: form.email };
      const data    = await forgotPassword(payload);
      if (data.data?.user_id) setUserId(data.data.user_id);
      toast.success('Reset code sent! Check your email or SMS.');
      setStep(2);
    } catch (err) {
      const res = err.response?.data;
      if (res?.errors) setErrors(res.errors);
      else toast.error(res?.message || 'Failed to send reset code');
    } finally { setLoading(false); }
  };

  const handleReset = async e => {
    e.preventDefault();
    const errs = validateStep2();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    try {
      const data = await resetPassword({
        user_id:          userId,
        otp:              form.otp,
        new_password:     form.new_password,
        confirm_password: form.confirm_password,
      });
      toast.success(data.message || 'Password reset! Please login.');
      navigate('/login');
    } catch (err) {
      const res = err.response?.data;
      if (res?.errors) setErrors(res.errors);
      else toast.error(res?.message || 'Reset failed. Please try again.');
    } finally { setLoading(false); }
  };

  return (
    <div className="auth-bg">
      <div className="auth-card">
        <div className="auth-logo"><Sprout size={28} color="#2d8a4e" /><span>NagaGuno</span></div>
        <h1 className="auth-title">Reset Password</h1>

        {/* Step indicator */}
        <div style={{ display:'flex', gap:8, justifyContent:'center', marginBottom:16 }}>
          {[1,2].map(n => (
            <div key={n} style={{
              width: 32, height: 6, borderRadius: 3,
              background: step >= n ? 'var(--green-primary)' : 'var(--gray-200)',
              transition: 'background 0.3s',
            }} />
          ))}
        </div>

        {step === 1 && (
          <form onSubmit={handleRequest} noValidate>
            <p className="auth-subtitle">Enter your email or phone to receive a 6-digit reset code.</p>

            <div className="toggle-row">
              <button type="button" className={`toggle-btn ${!usePhone ? 'active' : ''}`} onClick={() => setUsePhone(false)}>Email</button>
              <button type="button" className={`toggle-btn ${usePhone  ? 'active' : ''}`} onClick={() => setUsePhone(true)}>Phone Number</button>
            </div>

            {!usePhone ? (
              <div className="field-group">
                <label>Email</label>
                <input type="email" name="email" value={form.email} onChange={handleChange}
                  placeholder="juandelacruz@example.com"
                  className={errors.email ? 'input-error' : ''} />
                {errors.email && <span className="error-label">{errors.email}</span>}
              </div>
            ) : (
              <div className="field-group">
                <label>Phone Number</label>
                <input type="tel" name="phone_number" value={form.phone_number} onChange={handleChange}
                  placeholder="09XXXXXXXXX or +639XXXXXXXXX"
                  className={errors.phone_number ? 'input-error' : ''} />
                {errors.phone_number && <span className="error-label">{errors.phone_number}</span>}
              </div>
            )}

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? <Loader2 size={18} className="spin" /> : 'Send Reset Code'}
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleReset} noValidate>
            <p className="auth-subtitle">Enter the 6-digit code sent to you and your new password.</p>

            <div className="field-group">
              <label>6-Digit Reset Code</label>
              <input type="text" name="otp" value={form.otp} onChange={handleChange}
                placeholder="123456" maxLength={6} inputMode="numeric"
                className={errors.otp ? 'input-error' : ''}
                style={{ letterSpacing: '0.3em', fontSize: 20, textAlign: 'center' }} />
              {errors.otp && <span className="error-label">{errors.otp}</span>}
            </div>

            <div className="field-group">
              <label>New Password</label>
              <input type="password" name="new_password" value={form.new_password} onChange={handleChange}
                placeholder="Min 8 chars: uppercase, lowercase, number, special"
                className={errors.new_password ? 'input-error' : ''} />
              {errors.new_password && <span className="error-label">{errors.new_password}</span>}
            </div>

            <div className="field-group">
              <label>Confirm New Password</label>
              <input type="password" name="confirm_password" value={form.confirm_password} onChange={handleChange}
                placeholder="Repeat your new password"
                className={errors.confirm_password ? 'input-error' : ''} />
              {errors.confirm_password && <span className="error-label">{errors.confirm_password}</span>}
            </div>

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? <Loader2 size={18} className="spin" /> : 'Reset Password'}
            </button>

            <button type="button" className="btn-cancel" style={{ width:'100%', marginTop:8 }}
              onClick={() => setStep(1)}>
              ← Resend Code
            </button>
          </form>
        )}

        <p className="auth-footer">
          <Link to="/login" className="auth-link">← Back to Login</Link>
        </p>
      </div>
    </div>
  );
}
