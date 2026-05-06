// src/pages/LoginPage.jsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm]         = useState({ email: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading]   = useState(false);
  const [errors, setErrors]     = useState({});
  const [focused, setFocused]   = useState('');

  // ── unchanged ──
  const handle = (e) => {
    const { name, value } = e.target;
    setForm(p => ({ ...p, [name]: value }));
    setErrors(p => ({ ...p, [name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login({ email: form.email.trim(), password: form.password });
      toast.success('Welcome back! 🌱');
      navigate('/dashboard');
    } catch (err) {
      const res = err.response?.data;
      if (res?.errors) setErrors(res.errors);
      else toast.error(res?.message || 'Wrong email or password.');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = (name) => ({
    width: '100%', padding: '12px 14px', boxSizing: 'border-box',
    border: `1.5px solid ${errors[name] ? '#c0392b' : focused === name ? '#4E8C55' : '#dddcd4'}`,
    borderRadius: 10, fontSize: 14, fontFamily: 'inherit',
    background: '#fff', color: '#1a1a12', outline: 'none',
    boxShadow: errors[name]
      ? '0 0 0 3px rgba(192,57,43,0.1)'
      : focused === name ? '0 0 0 3px rgba(78,140,85,0.12)' : 'none',
    transition: 'border-color .2s, box-shadow .2s',
  });

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,700;0,9..144,900;1,9..144,400&family=DM+Sans:wght@300;400;500;600&display=swap');
        *{margin:0;padding:0;box-sizing:border-box}
        @keyframes lgUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
        @keyframes spin{to{transform:rotate(360deg)}}
        .lg-animate{animation:lgUp .4s ease both}
        .lg-spin{animation:spin .7s linear infinite}
        .lg-btn:hover:not(:disabled){background:#122118 !important}
        .lg-btn:active:not(:disabled){transform:scale(.99)}
        .lg-btn:disabled{opacity:.6;cursor:not-allowed}
        .lg-link:hover{color:#4E8C55 !important}
        .lg-eye:hover{color:#4E8C55 !important}
        @media(max-width:768px){.lg-panel{display:none !important}.lg-root{grid-template-columns:1fr !important}}
      `}</style>

      <div className="lg-root" style={{
        minHeight: '100vh', display: 'grid', gridTemplateColumns: '1fr 1fr',
        fontFamily: "'DM Sans', system-ui, sans-serif", background: '#FBF7EE',
      }}>

        {/* ── Left brand panel ── */}
        <div className="lg-panel" style={{
          position: 'relative', background: '#1E2410', overflow: 'hidden',
          display: 'flex', flexDirection: 'column',
          justifyContent: 'space-between', padding: 52,
        }}>
          {/* Glows */}
          <div style={{ position:'absolute', width:500, height:500, borderRadius:'50%',
            bottom:-120, left:-130, pointerEvents:'none',
            background:'radial-gradient(circle,rgba(78,140,85,.2) 0%,transparent 70%)' }}/>
          <div style={{ position:'absolute', width:300, height:300, borderRadius:'50%',
            top:30, right:-80, pointerEvents:'none',
            background:'radial-gradient(circle,rgba(212,144,10,.1) 0%,transparent 70%)' }}/>
          {/* Dot grid */}
          <div style={{ position:'absolute', inset:0, pointerEvents:'none', opacity:.03,
            backgroundImage:'radial-gradient(circle,#fff 1px,transparent 1px)',
            backgroundSize:'26px 26px' }}/>
          {/* Wheat watermark */}
          <div style={{ position:'absolute', bottom:-20, right:-20, opacity:.05, pointerEvents:'none' }}>
            <svg width={240} height={300} viewBox="0 0 24 24" fill="none"
              stroke="#D4900A" strokeWidth={.5} strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2v20M8 6c0-2.2 1.8-4 4-4s4 1.8 4 4M7 10c0-2.2 1.8-4 4-4"/>
              <path d="M17 10c0-2.2-1.8-4-4-4M7 14c0-2.2 1.8-4 4-4"/>
              <path d="M17 14c0-2.2-1.8-4-4-4M7 18c0-2.2 1.8-4 4-4"/>
              <path d="M17 18c0-2.2-1.8-4-4-4"/>
            </svg>
          </div>

          {/* Logo */}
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

          {/* Hero */}
          <div style={{ position:'relative', flex:1, display:'flex',
            flexDirection:'column', justifyContent:'center', padding:'52px 0' }}>
            <div style={{ display:'inline-block', marginBottom:22,
              background:'rgba(212,144,10,.16)', border:'1px solid rgba(212,144,10,.32)',
              color:'#D4900A', fontSize:10, fontWeight:600, letterSpacing:'2px',
              textTransform:'uppercase', padding:'4px 12px', borderRadius:100,
              width:'fit-content' }}>
              Naga City · Camarines Sur
            </div>
            <h1 style={{ fontFamily:"'Fraunces',serif", fontSize:38, fontWeight:900,
              color:'#FBF7EE', lineHeight:1.15, letterSpacing:'-.04em', marginBottom:18 }}>
              Farm-to-Table,<br/>
              <em style={{ fontStyle:'italic', color:'#F5C65A' }}>Direct & Fresh</em>
            </h1>
            <p style={{ color:'rgba(251,247,238,.45)', fontSize:14, lineHeight:1.85,
              maxWidth:320, marginBottom:40 }}>
              Connect with local farmers, secure pre-orders through smart agreements,
              and support sustainable agriculture in your community.
            </p>
            <div style={{ display:'flex', gap:36 }}>
              {[['200+','Local Farmers'],['50+','Crop Varieties'],['3','Barangays']].map(([v,l]) => (
                <div key={l}>
                  <div style={{ fontFamily:"'Fraunces',serif", fontSize:28,
                    fontWeight:900, color:'#6BA872', letterSpacing:'-.03em' }}>{v}</div>
                  <div style={{ fontSize:11, color:'rgba(251,247,238,.35)', marginTop:3 }}>{l}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ position:'relative', color:'rgba(251,247,238,.18)',
            fontSize:10, letterSpacing:'.3px' }}>
            GUNO GIKAN SA KOMUNIDAD, PARA SA KOMUNIDAD · © NagaGuno 2026
          </div>
        </div>

        {/* ── Right form panel ── */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'center',
          padding:'48px 36px', background:'#FBF7EE' }}>
          <div className="lg-animate" style={{ width:'100%', maxWidth:400 }}>

            <Link to="/" className="lg-link" style={{
              display:'inline-flex', alignItems:'center', gap:6, color:'#A09F94',
              fontSize:13, textDecoration:'none', marginBottom:36, transition:'color .2s',
            }}>← Back to Home</Link>

            <h1 style={{ fontFamily:"'Fraunces',serif", fontSize:28, fontWeight:700,
              color:'#1A1A12', letterSpacing:'-.03em', marginBottom:6 }}>
              Welcome back
            </h1>
            <p style={{ color:'#A09F94', fontSize:14, marginBottom:30 }}>
              Sign in to your NagaGuno account
            </p>

            {/* Role cards */}
            <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)',
              gap:10, marginBottom:28 }}>
              {[
                { iconPath: <><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></>, label:'Buyer',  desc:'Fresh produce' },
                { iconPath: <><path d="M12 22V12"/><path d="M12 12C12 7 8 4 4 4c0 4 3 7.5 8 8z"/><path d="M12 12c0-5 4-8 8-8 0 4-3 7.5-8 8z"/></>,                   label:'Farmer', desc:'Sell harvest'  },
                { iconPath: <><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></>,                               label:'Vendor', desc:'Source & resell'},
              ].map(r => (
                <div key={r.label} style={{ background:'#fff',
                  border:'1.5px solid #E8E7DF', borderRadius:12,
                  padding:'14px 8px', textAlign:'center' }}>
                  <div style={{ display:'flex', justifyContent:'center', marginBottom:8 }}>
                    <svg width={20} height={20} viewBox="0 0 24 24" fill="none"
                      stroke="#4E8C55" strokeWidth={1.6}
                      strokeLinecap="round" strokeLinejoin="round">
                      {r.iconPath}
                    </svg>
                  </div>
                  <span style={{ fontSize:12, fontWeight:700,
                    color:'#2E2E22', display:'block' }}>{r.label}</span>
                  <span style={{ fontSize:11, color:'#C5C4BA',
                    display:'block', marginTop:2 }}>{r.desc}</span>
                </div>
              ))}
            </div>

            <form onSubmit={handleSubmit} noValidate>
              {/* Email */}
              <div style={{ marginBottom:18 }}>
                <label style={{ display:'block', fontSize:11, fontWeight:700,
                  textTransform:'uppercase', letterSpacing:'.07em',
                  color:'#7E7D70', marginBottom:7 }}>
                  Email Address
                </label>
                <input type="email" name="email" value={form.email}
                  onChange={handle} placeholder="you@example.com"
                  autoComplete="email" style={inputStyle('email')}
                  onFocus={() => setFocused('email')}
                  onBlur={() => setFocused('')}/>
                {errors.email && (
                  <span style={{ display:'block', fontSize:12,
                    color:'#c0392b', marginTop:5 }}>{errors.email}</span>
                )}
              </div>

              {/* Password */}
              <div style={{ marginBottom:10 }}>
                <label style={{ display:'block', fontSize:11, fontWeight:700,
                  textTransform:'uppercase', letterSpacing:'.07em',
                  color:'#7E7D70', marginBottom:7 }}>
                  Password
                </label>
                <div style={{ position:'relative' }}>
                  <input type={showPass ? 'text' : 'password'} name="password"
                    value={form.password} onChange={handle}
                    placeholder="••••••••" autoComplete="current-password"
                    style={{ ...inputStyle('password'), paddingRight:42 }}
                    onFocus={() => setFocused('password')}
                    onBlur={() => setFocused('')}/>
                  <button type="button" onClick={() => setShowPass(p => !p)}
                    className="lg-eye"
                    style={{ position:'absolute', right:13, top:'50%',
                      transform:'translateY(-50%)', background:'none',
                      border:'none', cursor:'pointer', color:'#C5C4BA',
                      display:'flex', alignItems:'center', padding:0,
                      transition:'color .2s' }}>
                    {showPass ? <EyeOff size={16}/> : <Eye size={16}/>}
                  </button>
                </div>
                {errors.password && (
                  <span style={{ display:'block', fontSize:12,
                    color:'#c0392b', marginTop:5 }}>{errors.password}</span>
                )}
              </div>

              <div style={{ display:'flex', justifyContent:'flex-end', marginBottom:24 }}>
                <Link to="/forgot-password" style={{ fontSize:13,
                  color:'#4E8C55', textDecoration:'none', fontWeight:600 }}>
                  Forgot password?
                </Link>
              </div>

              <button type="submit" disabled={loading} className="lg-btn"
                style={{ width:'100%', padding:'13px 20px',
                  background:'#1E2410', color:'#F5C65A',
                  border:'none', borderRadius:12, fontSize:14,
                  fontWeight:600, fontFamily:'inherit', cursor:'pointer',
                  transition:'background .2s', display:'flex',
                  alignItems:'center', justifyContent:'center', gap:8 }}>
                {loading ? <Loader2 size={17} className="lg-spin"/> : 'Sign In →'}
              </button>
            </form>

            <p style={{ textAlign:'center', marginTop:24, fontSize:14, color:'#A09F94' }}>
              Don't have an account?{' '}
              <Link to="/register" style={{ color:'#336640',
                fontWeight:700, textDecoration:'none' }}>
                Register here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}