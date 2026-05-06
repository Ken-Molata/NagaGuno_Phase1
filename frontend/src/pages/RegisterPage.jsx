// src/pages/RegisterPage.jsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Loader2 } from 'lucide-react';

// ── unchanged ──
const ROLES = [
  { value: 'buyer',  emoji: '🛒', label: 'Buyer',  desc: 'Browse and purchase fresh produce from local farmers' },
  { value: 'farmer', emoji: '🌾', label: 'Farmer', desc: 'List your crops, manage production, connect with buyers' },
  { value: 'vendor', emoji: '🏪', label: 'Vendor', desc: 'Source produce from farmers and sell to your customers' },
];

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [step, setStep]           = useState(1);
  const [role, setRole]           = useState('');
  const [form, setForm]           = useState({ full_name:'', email:'', password:'', confirm:'', phone:'', barangay:'' });
  const [showPass, setShowPass]   = useState(false);
  const [showConf, setShowConf]   = useState(false);
  const [loading, setLoading]     = useState(false);
  const [errors, setErrors]       = useState({});
  const [focused, setFocused]     = useState('');

  // ── unchanged ──
  const upd = (k, v) => {
    setForm(f => ({ ...f, [k]: v }));
    setErrors(e => ({ ...e, [k]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!role || role === 'admin') { toast.error('Please select a role.'); return; }

    const errs = {};
if (!form.full_name.trim())
  errs.full_name = 'Full name is required.';
else if (form.full_name.trim().length < 2)
  errs.full_name = 'Full name must be at least 2 characters.';
else if (form.full_name.trim().length > 50)
  errs.full_name = 'Full name must not exceed 50 characters.';

if (!form.email.trim())
  errs.email = 'Email address is required.';
else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
  errs.email = 'Please enter a valid email address.';

if (form.phone.trim()) {
  const digits = form.phone.replace(/\s/g, '');
  if (!/^[0-9]+$/.test(digits))
    errs.phone = 'Phone number must contain digits only.';
  else if (digits.length !== 11)
    errs.phone = 'Phone number must be exactly 11 digits (e.g. 09123456789).';
}

if (form.barangay.trim() && form.barangay.trim().length < 2)
  errs.barangay = 'Barangay must be at least 2 characters.';

if (!form.password)
  errs.password = 'Password is required.';
else if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&.])[A-Za-z\d@$!%*?&.]{8,}$/.test(form.password))
  errs.password = 'Password must be 8+ chars with Uppercase, Lowercase, Number, and Special Char (dots allowed).';

if (!form.confirm)
  errs.confirm = 'Please confirm your password.';
else if (form.password !== form.confirm)
  errs.confirm = 'Passwords do not match.';

if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    try {
      await register({
        full_name:    form.full_name.trim(),
        email:        form.email.trim(),
        password:     form.password,
        role,
        phone_number: form.phone    || undefined,
        barangay:     form.barangay || undefined,
      });
      toast.success('Account created! Welcome to NagaGuno. 🌾');
      navigate('/dashboard');
    } catch (err) {
      const res = err.response?.data;
      if (res?.errors) setErrors(res.errors);
      else toast.error(res?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const iStyle = (name, extraPr) => ({
    width: '100%', padding: `12px ${extraPr ?? 14}px 12px 14px`,
    boxSizing: 'border-box',
    border: `1.5px solid ${errors[name] ? '#c0392b' : focused === name ? '#4E8C55' : '#dddcd4'}`,
    borderRadius: 10, fontSize: 14, fontFamily: 'inherit',
    background: '#fff', color: '#1a1a12', outline: 'none',
    boxShadow: errors[name]
      ? '0 0 0 3px rgba(192,57,43,0.1)'
      : focused === name ? '0 0 0 3px rgba(78,140,85,0.12)' : 'none',
    transition: 'border-color .2s, box-shadow .2s',
  });

  const selectedRole = ROLES.find(r => r.value === role);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,700;0,9..144,900;1,9..144,400&family=DM+Sans:wght@300;400;500;600&display=swap');
        *{margin:0;padding:0;box-sizing:border-box}
        @keyframes lgUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
        @keyframes spin{to{transform:rotate(360deg)}}
        .rg-animate{animation:lgUp .4s ease both}
        .rg-spin{animation:spin .7s linear infinite}
        .rg-btn:hover:not(:disabled){background:#122118 !important}
        .rg-btn:disabled{opacity:.6;cursor:not-allowed}
        .rg-back:hover{color:#4E8C55 !important}
        .rg-eye:hover{color:#4E8C55 !important}
        .rg-role:hover{border-color:#6BA872 !important}
        .rg-cont:hover:not(:disabled){background:#122118 !important}
        .rg-cont:disabled{opacity:.5;cursor:not-allowed}
        .rg-stepback:hover{background:#ede9e1 !important}
        @media(max-width:768px){.rg-panel{display:none !important}.rg-root{grid-template-columns:1fr !important}}
      `}</style>

      <div className="rg-root" style={{
        minHeight: '100vh', display: 'grid', gridTemplateColumns: '1fr 1fr',
        fontFamily: "'DM Sans', system-ui, sans-serif", background: '#FBF7EE',
      }}>

        {/* ── Left brand panel ── */}
        <div className="rg-panel" style={{
          position: 'relative', background: '#1E2410', overflow: 'hidden',
          display: 'flex', flexDirection: 'column',
          justifyContent: 'space-between', padding: 52,
        }}>
          <div style={{ position:'absolute', width:500, height:500, borderRadius:'50%',
            bottom:-120, left:-130, pointerEvents:'none',
            background:'radial-gradient(circle,rgba(78,140,85,.2) 0%,transparent 70%)' }}/>
          <div style={{ position:'absolute', width:300, height:300, borderRadius:'50%',
            top:30, right:-80, pointerEvents:'none',
            background:'radial-gradient(circle,rgba(212,144,10,.1) 0%,transparent 70%)' }}/>
          <div style={{ position:'absolute', inset:0, pointerEvents:'none', opacity:.03,
            backgroundImage:'radial-gradient(circle,#fff 1px,transparent 1px)',
            backgroundSize:'26px 26px' }}/>

          <Link to="/" style={{ position:'relative', display:'flex',
            alignItems:'center', gap:12, textDecoration:'none' }}>
            <img src="/logo.png" alt="NagaGuno"
              style={{ width:90, height:90, objectFit:'contain' }}
              onError={e => { e.target.style.display = 'none'; }}/>
            <span style={{ fontFamily:"'Fraunces',serif", fontSize:22,
              fontWeight:700, color:'#F5C65A', letterSpacing:'-.02em' }}>
              NagaGuno
            </span>
          </Link>

          <div style={{ position:'relative', flex:1, display:'flex',
            flexDirection:'column', justifyContent:'center', padding:'52px 0' }}>
            <div style={{ display:'inline-block', marginBottom:22,
              background:'rgba(212,144,10,.16)', border:'1px solid rgba(212,144,10,.32)',
              color:'#D4900A', fontSize:10, fontWeight:600, letterSpacing:'2px',
              textTransform:'uppercase', padding:'4px 12px', borderRadius:100,
              width:'fit-content' }}>
              Join the Community
            </div>
            <h1 style={{ fontFamily:"'Fraunces',serif", fontSize:36, fontWeight:900,
              color:'#FBF7EE', lineHeight:1.15, letterSpacing:'-.04em', marginBottom:18 }}>
              Grow with<br/>
              <em style={{ fontStyle:'italic', color:'#F5C65A' }}>NagaGuno</em>
            </h1>
            <p style={{ color:'rgba(251,247,238,.45)', fontSize:14, lineHeight:1.85,
              maxWidth:320, marginBottom:36 }}>
              Whether you're a farmer, vendor, or buyer — join hundreds of locals
              building a sustainable food community in Naga City.
            </p>
            {[
              ['Pre-order crops before harvest',    'scroll'],
              ['Track orders from farm to table',   'package'],
              ['Smart agreements, fair prices',     'handshake'],
              ['Hyper-local, barangay-level',       'pin'],
            ].map(([text, icon]) => (
              <div key={text} style={{ display:'flex', alignItems:'center',
                gap:12, marginBottom:14 }}>
                <div style={{ width:32, height:32, background:'rgba(255,255,255,.07)',
                  borderRadius:9, display:'flex', alignItems:'center',
                  justifyContent:'center', flexShrink:0 }}>
                  <svg width={15} height={15} viewBox="0 0 24 24" fill="none"
                    stroke="#6BA872" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                    {icon === 'scroll'    && <><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="15" y2="17"/></>}
                    {icon === 'package'  && <><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></>}
                    {icon === 'handshake'&& <><path d="M20.42 4.58a5.4 5.4 0 00-7.65 0l-.77.78-.77-.78a5.4 5.4 0 00-7.65 0C1.46 6.7 1.33 10.28 4 13l8 8 8-8c2.67-2.72 2.54-6.3.42-8.42z"/></>}
                    {icon === 'pin'      && <><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></>}
                  </svg>
                </div>
                <span style={{ color:'rgba(251,247,238,.55)', fontSize:14 }}>{text}</span>
              </div>
            ))}
          </div>

          <div style={{ position:'relative', color:'rgba(251,247,238,.18)',
            fontSize:10, letterSpacing:'.3px' }}>
            GUNO GIKAN SA KOMUNIDAD, PARA SA KOMUNIDAD · © NagaGuno 2026
          </div>
        </div>

        {/* ── Right form panel ── */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'center',
          padding:'48px 36px', background:'#FBF7EE', overflowY:'auto' }}>
          <div className="rg-animate" style={{ width:'100%', maxWidth:420 }}>

            <Link to="/" className="rg-back" style={{
              display:'inline-flex', alignItems:'center', gap:6, color:'#A09F94',
              fontSize:13, textDecoration:'none', marginBottom:28, transition:'color .2s',
            }}>← Back to Home</Link>

            {/* Step indicator */}
            <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:28 }}>
              {[1, 2].map((s, i) => (
                <React.Fragment key={s}>
                  <div style={{ width:28, height:28, borderRadius:'50%',
                    display:'flex', alignItems:'center', justifyContent:'center',
                    fontSize:13, fontWeight:700,
                    background: step >= s ? '#1E2410' : '#E8E7DF',
                    color: step >= s ? '#F5C65A' : '#A09F94',
                    transition:'background .3s, color .3s' }}>
                    {s}
                  </div>
                  {i === 0 && (
                    <div style={{ flex:1, height:2, borderRadius:2,
                      background: step >= 2 ? '#1E2410' : '#E8E7DF',
                      transition:'background .3s' }}/>
                  )}
                </React.Fragment>
              ))}
              <span style={{ fontSize:12, color:'#A09F94', marginLeft:4 }}>
                {step === 1 ? 'Choose role' : 'Your details'}
              </span>
            </div>

            {/* ── STEP 1 ── */}
            {step === 1 && (
              <>
                <h1 style={{ fontFamily:"'Fraunces',serif", fontSize:26, fontWeight:700,
                  color:'#1A1A12', letterSpacing:'-.03em', marginBottom:6 }}>
                  Choose your role
                </h1>
                <p style={{ color:'#A09F94', fontSize:14, marginBottom:24 }}>
                  How will you be using NagaGuno?
                </p>

                <div style={{ display:'flex', flexDirection:'column',
                  gap:12, marginBottom:28 }}>
                  {ROLES.map(r => (
                    <div key={r.value} className="rg-role"
                      onClick={() => setRole(r.value)}
                      style={{ padding:'16px 18px', borderRadius:14, cursor:'pointer',
                        border:`2px solid ${role === r.value ? '#4E8C55' : '#E0DCD4'}`,
                        background: role === r.value ? '#F2FAF3' : '#fff',
                        display:'flex', alignItems:'center', gap:14,
                        transition:'all .18s' }}>
                      <span style={{ fontSize:28, flexShrink:0 }}>{r.emoji}</span>
                      <div style={{ flex:1 }}>
                        <p style={{ fontWeight:700, fontSize:15,
                          color: role === r.value ? '#1E2410' : '#2E2E22',
                          marginBottom:3 }}>{r.label}</p>
                        <p style={{ fontSize:13, color:'#A09F94' }}>{r.desc}</p>
                      </div>
                      <div style={{ width:20, height:20, borderRadius:'50%', flexShrink:0,
                        border:`2px solid ${role === r.value ? '#4E8C55' : '#DDDCD4'}`,
                        background: role === r.value ? '#4E8C55' : 'transparent',
                        display:'flex', alignItems:'center', justifyContent:'center',
                        fontSize:11, color:'#fff', transition:'all .18s' }}>
                        {role === r.value ? '✓' : ''}
                      </div>
                    </div>
                  ))}
                </div>

                <button disabled={!role} onClick={() => setStep(2)}
                  className="rg-cont"
                  style={{ width:'100%', padding:'13px 20px',
                    background: role ? '#1E2410' : '#E8E7DF',
                    color: role ? '#F5C65A' : '#A09F94',
                    border:'none', borderRadius:12, fontSize:14, fontWeight:600,
                    fontFamily:'inherit', cursor: role ? 'pointer' : 'not-allowed',
                    transition:'background .2s' }}>
                  Continue as {selectedRole?.label ?? '…'} →
                </button>

                <p style={{ textAlign:'center', marginTop:20, fontSize:14, color:'#A09F94' }}>
                  Already have an account?{' '}
                  <Link to="/login" style={{ color:'#336640',
                    fontWeight:700, textDecoration:'none' }}>Sign in</Link>
                </p>
              </>
            )}

            {/* ── STEP 2 ── */}
            {step === 2 && (
              <>
                <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:24 }}>
                  <button onClick={() => setStep(1)} className="rg-stepback"
                    style={{ background:'#EDE9E1', border:'none', borderRadius:9,
                      padding:'7px 12px', fontSize:13, color:'#605F52',
                      cursor:'pointer', fontFamily:'inherit', transition:'background .2s' }}>
                    ← Back
                  </button>
                  <div>
                    <h1 style={{ fontFamily:"'Fraunces',serif", fontSize:22,
                      fontWeight:700, color:'#1A1A12', letterSpacing:'-.02em' }}>
                      Your Details
                    </h1>
                    <p style={{ fontSize:13, color:'#A09F94', marginTop:2 }}>
                      Registering as {selectedRole?.emoji} {selectedRole?.label}
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSubmit} noValidate>
                  {/* Full Name */}
                  <div style={{ marginBottom:16 }}>
                    <label style={{ display:'block', fontSize:11, fontWeight:700,
                      textTransform:'uppercase', letterSpacing:'.07em',
                      color:'#7E7D70', marginBottom:7 }}>Full Name *</label>
                    <input value={form.full_name}
                      onChange={e => upd('full_name', e.target.value)}
                      placeholder="e.g. Juan dela Cruz" autoComplete="name"
                      style={iStyle('full_name')}
                      onFocus={() => setFocused('full_name')}
                      onBlur={() => setFocused('')}/>
                    {errors.full_name && (
                      <span style={{ display:'block', fontSize:12,
                        color:'#c0392b', marginTop:5 }}>{errors.full_name}</span>
                    )}
                  </div>

                  {/* Email */}
                  <div style={{ marginBottom:16 }}>
                    <label style={{ display:'block', fontSize:11, fontWeight:700,
                      textTransform:'uppercase', letterSpacing:'.07em',
                      color:'#7E7D70', marginBottom:7 }}>Email Address *</label>
                    <input type="email" value={form.email}
                      onChange={e => upd('email', e.target.value)}
                      placeholder="you@example.com" autoComplete="email"
                      style={iStyle('email')}
                      onFocus={() => setFocused('email')}
                      onBlur={() => setFocused('')}/>
                    {errors.email && (
                      <span style={{ display:'block', fontSize:12,
                        color:'#c0392b', marginTop:5 }}>{errors.email}</span>
                    )}
                  </div>

                  {/* Phone + Barangay */}
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:16 }}>
  <div>
    <label style={{ display:'block', fontSize:11, fontWeight:700,
      textTransform:'uppercase', letterSpacing:'.07em',
      color:'#7E7D70', marginBottom:7 }}>
      Phone
      <span style={{ color:'#A09F94', fontWeight:400,
        textTransform:'none', letterSpacing:0, marginLeft:4, fontSize:10 }}>
        (11 digits)
      </span>
    </label>
    <input type="tel" value={form.phone}
      onChange={e => {
        // only allow digits and spaces
        const val = e.target.value.replace(/[^0-9\s]/g, '');
        upd('phone', val);
      }}
      placeholder="09123456789"
      maxLength={11}
      style={iStyle('phone')}
      onFocus={() => setFocused('phone')}
      onBlur={() => setFocused('')}/>
    {errors.phone && (
      <span style={{ display:'block', fontSize:12,
        color:'#c0392b', marginTop:5 }}>{errors.phone}</span>
    )}
  </div>
  <div>
    <label style={{ display:'block', fontSize:11, fontWeight:700,
      textTransform:'uppercase', letterSpacing:'.07em',
      color:'#7E7D70', marginBottom:7 }}>Barangay</label>
    <input value={form.barangay}
      onChange={e => upd('barangay', e.target.value)}
      placeholder="e.g. San Felipe"
      style={iStyle('barangay')}
      onFocus={() => setFocused('barangay')}
      onBlur={() => setFocused('')}/>
    {errors.barangay && (
      <span style={{ display:'block', fontSize:12,
        color:'#c0392b', marginTop:5 }}>{errors.barangay}</span>
    )}
  </div>
</div>
                  {/* Password + Confirm */}
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr',
                    gap:12, marginBottom:16 }}>
                    <div>
                      <label style={{ display:'block', fontSize:11, fontWeight:700,
                        textTransform:'uppercase', letterSpacing:'.07em',
                        color:'#7E7D70', marginBottom:7 }}>Password *</label>
                      <div style={{ position:'relative' }}>
                        <input type={showPass ? 'text' : 'password'}
                          value={form.password}
                          onChange={e => upd('password', e.target.value)}
                          placeholder="Min. 8 chars" autoComplete="new-password"
                          style={iStyle('password', 38)}
                          onFocus={() => setFocused('password')}
                          onBlur={() => setFocused('')}/>
                        <button type="button" onClick={() => setShowPass(p => !p)}
                          className="rg-eye"
                          style={{ position:'absolute', right:11, top:'50%',
                            transform:'translateY(-50%)', background:'none',
                            border:'none', cursor:'pointer', color:'#C5C4BA',
                            display:'flex', alignItems:'center', padding:0,
                            transition:'color .2s' }}>
                          {showPass ? <EyeOff size={15}/> : <Eye size={15}/>}
                        </button>
                      </div>
                      {errors.password && (
                        <span style={{ display:'block', fontSize:12,
                          color:'#c0392b', marginTop:5 }}>{errors.password}</span>
                      )}
                    </div>
                    <div>
                      <label style={{ display:'block', fontSize:11, fontWeight:700,
                        textTransform:'uppercase', letterSpacing:'.07em',
                        color:'#7E7D70', marginBottom:7 }}>Confirm *</label>
                      <div style={{ position:'relative' }}>
                        <input type={showConf ? 'text' : 'password'}
                          value={form.confirm}
                          onChange={e => upd('confirm', e.target.value)}
                          placeholder="Repeat" autoComplete="new-password"
                          style={iStyle('confirm', 38)}
                          onFocus={() => setFocused('confirm')}
                          onBlur={() => setFocused('')}/>
                        <button type="button" onClick={() => setShowConf(p => !p)}
                          className="rg-eye"
                          style={{ position:'absolute', right:11, top:'50%',
                            transform:'translateY(-50%)', background:'none',
                            border:'none', cursor:'pointer', color:'#C5C4BA',
                            display:'flex', alignItems:'center', padding:0,
                            transition:'color .2s' }}>
                          {showConf ? <EyeOff size={15}/> : <Eye size={15}/>}
                        </button>
                      </div>
                      {errors.confirm && (
                        <span style={{ display:'block', fontSize:12,
                          color:'#c0392b', marginTop:5 }}>{errors.confirm}</span>
                      )}
                    </div>
                  </div>

                  {/* Mismatch warning — unchanged condition */}
                  {form.password && form.confirm && form.password !== form.confirm && !errors.confirm && (
                    <p style={{ fontSize:13, color:'#C8602A', marginBottom:10 }}>
                      ⚠ Passwords do not match
                    </p>
                  )}

                  <p style={{ fontSize:12, color:'#A09F94', marginBottom:16, lineHeight:1.6 }}>
                    8+ chars with uppercase, lowercase, number & special char (@$!%*?&.)
                  </p>

                  <button type="submit" disabled={loading} className="rg-btn"
                    style={{ width:'100%', padding:'13px 20px',
                      background:'#1E2410', color:'#F5C65A',
                      border:'none', borderRadius:12, fontSize:14, fontWeight:600,
                      fontFamily:'inherit', cursor:'pointer', transition:'background .2s',
                      display:'flex', alignItems:'center', justifyContent:'center',
                      gap:8, marginTop:8 }}>
                    {loading
                      ? <Loader2 size={17} className="rg-spin"/>
                      : 'Create Account →'}
                  </button>
                </form>

                <p style={{ textAlign:'center', marginTop:20, fontSize:14, color:'#A09F94' }}>
                  Already have an account?{' '}
                  <Link to="/login" style={{ color:'#336640',
                    fontWeight:700, textDecoration:'none' }}>Sign in</Link>
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}