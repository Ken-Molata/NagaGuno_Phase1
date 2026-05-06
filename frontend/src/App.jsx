// src/App.jsx
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { Sprout, LayoutDashboard, Store, FileText, Package, User, LogOut, Wheat, ShieldCheck } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';

// Pages
import LoginPage           from './pages/LoginPage';
import RegisterPage        from './pages/RegisterPage';
import DashboardPage       from './pages/DashboardPage';

// Farmer
import FarmerMarketplace   from './pages/farmer/fm';
import FarmerOrders        from './pages/farmer/fo';
import FarmerProfile       from './pages/farmer/fp';
import FarmerSmartAgreements from './pages/farmer/fsa';
import FarmerMyProducts from './pages/farmer/fmkt';
import FarmerProduction  from './pages/farmer/fprod';

// Vendor
import VendorMarketplace   from './pages/vendor/vm';
import VendorOrders        from './pages/vendor/vo';
import VendorProfile       from './pages/vendor/vp';
import VendorSmartAgreements from './pages/vendor/vsa';
import VendorMyListings  from './pages/vendor/vmkt';

// Buyer
import BuyerMarketplace    from './pages/buyer/bm';
import BuyerOrders         from './pages/buyer/bo';
import BuyerProfile        from './pages/buyer/bp';
import BuyerSmartAgreements from './pages/buyer/bsa';

// Admin
import AdminDashboard      from './pages/admin/ad';

// UI
import NotificationBell    from './components/ui/NotificationBell';

import './App.css';

// ── Route Guards ──────────────────────────────────────────────
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="page-loader"><div className="loader-spinner" /><p>Loading NagaGuno...</p></div>;
  return user ? children : <Navigate to="/login" replace />;
};

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="page-loader"><div className="loader-spinner" /><p>Loading NagaGuno...</p></div>;
  return user ? <Navigate to="/dashboard" replace /> : children;
};

const RoleRoute = ({ children, roles }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="page-loader"><div className="loader-spinner" /><p>Loading NagaGuno...</p></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return children;
};

// ── Navbar ────────────────────────────────────────────────────
const NAV_LINKS = {
  farmer: [
    { to: '/dashboard',   label: 'Dashboard',        Icon: LayoutDashboard },
    { to: '/marketplace', label: 'Marketplace',      Icon: Store           },
    { to: '/production',  label: 'My Production',    Icon: Wheat           },
    { to: '/my-products',  label: 'My Products',     Icon: Package         },
    { to: '/agreements',  label: 'Smart Agreements', Icon: FileText        },
    { to: '/orders',      label: 'Orders',           Icon: Package         },
    { to: '/profile',     label: 'Profile',          Icon: User            },
  ],
  vendor: [
    { to: '/dashboard',   label: 'Dashboard',        Icon: LayoutDashboard },
    { to: '/marketplace', label: 'Marketplace',      Icon: Store           },
    { to: '/my-listings',  label: 'My Listings',     Icon: Package         },
    { to: '/agreements',  label: 'Smart Agreements', Icon: FileText        },
    { to: '/orders',      label: 'Orders',           Icon: Package         },
    { to: '/profile',     label: 'Profile',          Icon: User            },
  ],
  buyer: [
    { to: '/dashboard',   label: 'Dashboard',        Icon: LayoutDashboard },
    { to: '/marketplace', label: 'Marketplace',      Icon: Store           },
    { to: '/agreements',  label: 'Smart Agreements', Icon: FileText        },
    { to: '/orders',      label: 'Orders',           Icon: Package         },
    { to: '/profile',     label: 'Profile',          Icon: User            },
  ],
};

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const links = (user && user.role !== 'admin') ? (NAV_LINKS[user.role] || []) : [];
  if (!user || user.role === 'admin') return null;
  const currentPath = window.location.pathname;

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        <Sprout size={22} /> NagaGuno
      </Link>
      <div className="navbar-links">
        {links.map(({ to, label, Icon }) => (
          <Link key={to} to={to}
            className={`nav-link ${currentPath === to ? 'nav-link-active' : ''}`}>
            <Icon size={15} /> {label}
          </Link>
        ))}
      </div>
      <div className="navbar-right">
        {/* Notification Bell */}
        <NotificationBell />

        <span className={`role-badge role-${user.role}`}>
          ● {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
        </span>
        <button className="logout-btn"
          onClick={async () => { await logout(); navigate('/login'); }}>
          <LogOut size={15} /> Logout
        </button>
      </div>
    </nav>
  );
}

// ── Role-aware routers ────────────────────────────────────────
function MarketplaceRouter() {
  const { user } = useAuth();
  if (user?.role === 'farmer') return <FarmerMarketplace />;
  if (user?.role === 'vendor') return <VendorMarketplace />;
  if (user?.role === 'buyer')  return <BuyerMarketplace />;
  return null;
}

function AgreementsRouter() {
  const { user } = useAuth();
  if (user?.role === 'farmer') return <FarmerSmartAgreements />;
  if (user?.role === 'vendor') return <VendorSmartAgreements />;
  if (user?.role === 'buyer')  return <BuyerSmartAgreements />;
  return null;
}

function OrdersRouter() {
  const { user } = useAuth();
  if (user?.role === 'farmer') return <FarmerOrders />;
  if (user?.role === 'vendor') return <VendorOrders />;
  if (user?.role === 'buyer')  return <BuyerOrders />;
  return null;
}

function ProfileRouter() {
  const { user } = useAuth();
  if (user?.role === 'farmer') return <FarmerProfile />;
  if (user?.role === 'vendor') return <VendorProfile />;
  return <BuyerProfile />;
}

// ── Landing Page ──────────────────────────────────────────────
function LandingPage() {
  return (
    <div className="landing">
      <nav className="land-nav">
        <div className="land-brand"><Sprout size={22} color="#2d8a4e" /> NagaGuno</div>
        <div>
          <Link to="/login" className="btn-outline-sm">Login</Link>
          <Link to="/register" className="btn-yellow-sm">Register</Link>
        </div>
      </nav>
      <div className="hero">
        <h1>Farm-to-Table Digital Marketplace</h1>
        <p>Connect farmers and buyers through smart agreements. Pre-order crops, track production, and support sustainable agriculture.</p>
        <div className="hero-btns">
          <Link to="/register" className="btn-primary-lg">Get Started</Link>
          <Link to="/marketplace" className="btn-outline-lg">Browse Marketplace</Link>
        </div>
      </div>
      <div className="features">
        {[
          { Icon: Sprout,      title: 'Direct from Farmers',  desc: 'Connect directly with local farmers and get fresh produce straight from the source.',  color: 'green'  },
          { Icon: ShieldCheck, title: 'Smart Agreements',     desc: 'Secure pre-orders with transparent smart agreements that protect both parties.',        color: 'yellow' },
          { Icon: FileText,    title: 'Track Production',     desc: 'Monitor your orders from planting to harvest with real-time updates.',                  color: 'green'  },
          { Icon: User,        title: 'Community Driven',     desc: 'Join a community supporting sustainable farming and local agriculture in Naga City.',   color: 'green'  },
        ].map(({ Icon, title, desc, color }) => (
          <div key={title} className="feature-card">
            <div className={`feature-icon ${color}`}><Icon size={22} /></div>
            <h3>{title}</h3>
            <p>{desc}</p>
          </div>
        ))}
      </div>
      <footer className="land-footer">
        <p>GUNO GIKAN SA KOMUNIDAD, PARA SA KOMUNIDAD.</p>
        <p>© NagaGuno 2026</p>
      </footer>
    </div>
  );
}

// ── App Layout ────────────────────────────────────────────────
function AppLayout({ children }) {
  return (
    <>
      <Navbar />
      <main className="main-content">{children}</main>
    </>
  );
}

// ── Forgot Password ───────────────────────────────────────────
function ForgotPasswordPage() {
  const { forgotPassword, resetPassword } = useAuth();
  const navigate = useNavigate();
  const [step,     setStep]     = React.useState(1);
  const [form,     setForm]     = React.useState({ email: '', phone_number: '', otp: '', new_password: '', confirm_password: '' });
  const [userId,   setUserId]   = React.useState('');
  const [usePhone, setUsePhone] = React.useState(false);
  const [loading,  setLoading]  = React.useState(false);
  const [errors,   setErrors]   = React.useState({});

  const handleChange = (e) => {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }));
    setErrors(p => ({ ...p, [e.target.name]: '' }));
  };

  const handleRequest = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = usePhone ? { phone_number: form.phone_number } : { email: form.email };
      const data = await forgotPassword(payload);
      if (data.data?.user_id) setUserId(data.data.user_id);
      setStep(2);
      import('react-hot-toast').then(({ default: toast }) => toast.success(data.message));
    } catch (err) {
      const res = err.response?.data;
      if (res?.errors) setErrors(res.errors);
      else import('react-hot-toast').then(({ default: toast }) => toast.error(res?.message || 'Failed'));
    } finally { setLoading(false); }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    if (form.new_password !== form.confirm_password) { setErrors({ confirm_password: 'Passwords do not match' }); return; }
    setLoading(true);
    try {
      const data = await resetPassword({ user_id: userId, otp: form.otp, new_password: form.new_password, confirm_password: form.confirm_password });
      import('react-hot-toast').then(({ default: toast }) => toast.success(data.message));
      navigate('/login');
    } catch (err) {
      const res = err.response?.data;
      if (res?.errors) setErrors(res.errors);
      else import('react-hot-toast').then(({ default: toast }) => toast.error(res?.message || 'Failed'));
    } finally { setLoading(false); }
  };

  return (
    <div className="auth-bg">
      <div className="auth-card">
        <div className="auth-logo"><Sprout size={28} color="#2d8a4e" /><span>NagaGuno</span></div>
        <h1 className="auth-title">Reset Password</h1>
        {step === 1 && (
          <form onSubmit={handleRequest} noValidate>
            <p className="auth-subtitle">Enter your email or phone to receive a reset code.</p>
            <div className="toggle-row">
              <button type="button" className={`toggle-btn ${!usePhone ? 'active' : ''}`} onClick={() => setUsePhone(false)}>Email</button>
              <button type="button" className={`toggle-btn ${usePhone ? 'active' : ''}`} onClick={() => setUsePhone(true)}>Phone</button>
            </div>
            {!usePhone ? (
              <div className="field-group">
                <label>Email</label>
                <input type="email" name="email" value={form.email} onChange={handleChange}
                  placeholder="your@email.com" className={errors.email ? 'input-error' : ''} />
                {errors.email && <span className="error-label">{errors.email}</span>}
              </div>
            ) : (
              <div className="field-group">
                <label>Phone Number</label>
                <input type="tel" name="phone_number" value={form.phone_number} onChange={handleChange}
                  placeholder="09XXXXXXXXX" className={errors.phone_number ? 'input-error' : ''} />
                {errors.phone_number && <span className="error-label">{errors.phone_number}</span>}
              </div>
            )}
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Sending...' : 'Send Reset Code'}
            </button>
          </form>
        )}
        {step >= 2 && (
          <form onSubmit={handleReset} noValidate>
            <p className="auth-subtitle">Enter the 6-digit code and your new password.</p>
            <div className="field-group">
              <label>6-Digit OTP Code</label>
              <input type="text" name="otp" value={form.otp} onChange={handleChange}
                placeholder="123456" maxLength={6} className={errors.otp ? 'input-error' : ''} />
              {errors.otp && <span className="error-label">{errors.otp}</span>}
            </div>
            <div className="field-group">
              <label>New Password</label>
              <input type="password" name="new_password" value={form.new_password} onChange={handleChange}
                placeholder="Min 8 chars, uppercase, number, special char"
                className={errors.new_password ? 'input-error' : ''} />
              {errors.new_password && <span className="error-label">{errors.new_password}</span>}
            </div>
            <div className="field-group">
              <label>Confirm New Password</label>
              <input type="password" name="confirm_password" value={form.confirm_password} onChange={handleChange}
                placeholder="Repeat new password"
                className={errors.confirm_password ? 'input-error' : ''} />
              {errors.confirm_password && <span className="error-label">{errors.confirm_password}</span>}
            </div>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>
        )}
        <p className="auth-footer"><Link to="/login" className="auth-link">← Back to Login</Link></p>
      </div>
    </div>
  );
}

// ── App Routes ────────────────────────────────────────────────
function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/"                element={<LandingPage />} />
      <Route path="/login"           element={<PublicRoute><LoginPage /></PublicRoute>} />
      <Route path="/register"        element={<PublicRoute><RegisterPage /></PublicRoute>} />
      <Route path="/forgot-password" element={<PublicRoute><ForgotPasswordPage /></PublicRoute>} />

      {/* Protected — shared role-aware */}
      <Route path="/dashboard"
        element={<ProtectedRoute><AppLayout><DashboardPage /></AppLayout></ProtectedRoute>} />

      <Route path="/marketplace"
        element={<ProtectedRoute><AppLayout><MarketplaceRouter /></AppLayout></ProtectedRoute>} />

      <Route path="/agreements"
        element={<ProtectedRoute><AppLayout><AgreementsRouter /></AppLayout></ProtectedRoute>} />

      <Route path="/orders"
        element={<ProtectedRoute><AppLayout><OrdersRouter /></AppLayout></ProtectedRoute>} />

      <Route path="/profile"
        element={<ProtectedRoute><AppLayout><ProfileRouter /></AppLayout></ProtectedRoute>} />

      {/* Farmer only */}
      <Route path="/production"
        element={
          <RoleRoute roles={['farmer']}>
            <AppLayout><FarmerProduction /></AppLayout>
          </RoleRoute>
        }
      />
      <Route path="/my-products"
        element={
          <RoleRoute roles={['farmer']}>
            <AppLayout><FarmerMyProducts /></AppLayout>
          </RoleRoute>
        }
      />

      {/* Vendor only */}
      <Route path="/my-listings"
        element={
          <RoleRoute roles={['vendor']}>
            <AppLayout><VendorMyListings /></AppLayout>
          </RoleRoute>
        }
      />

      {/* Admin only */}
      <Route path="/admin"
        element={
          <RoleRoute roles={['admin']}>
            <AppLayout><AdminDashboard /></AppLayout>
          </RoleRoute>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

// ── Root ──────────────────────────────────────────────────────
export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
  
}

