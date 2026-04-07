// src/pages/DashboardPage.jsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText, Package, TrendingUp, Store,
  Wheat, Calendar, Users, ShieldCheck, Sun, Sunset, Moon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../context/AuthContext';

// ── Time-based greeting ──────────────────────────────────────
function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour >= 5  && hour < 12) return { text: 'Good morning',  Icon: Sun };
  if (hour >= 12 && hour < 18) return { text: 'Good afternoon', Icon: Sunset };
  return { text: 'Good evening', Icon: Moon };
}

// ── Stat card ─────────────────────────────────────────────────
function StatCard({ label, value, Icon, color }) {
  return (
    <div className="stat-card">
      <div className="stat-info">
        <span className="stat-label">{label}</span>
        <span className="stat-value">{value}</span>
      </div>
      <div className={`stat-icon-wrap ${color}`}>
        <Icon size={22} />
      </div>
    </div>
  );
}

// ── Welcome header ────────────────────────────────────────────
function WelcomeHeader({ user }) {
  const { text: greeting, Icon: GreetingIcon } = getTimeGreeting();
  const firstName = user.full_name?.split(' ')[0] || 'User';

  const roleSubtitle = {
    farmer: 'Manage your crops, agreements, and connect with buyers',
    vendor: 'Manage your products, orders, and grow your business',
    buyer:  'Browse fresh crops, create agreements, and track your orders',
    admin:  'Monitor and manage the NagaGuno platform',
  }[user.role] || '';

  const roleBadgeColors = {
    farmer: { bg: '#d1fae5', color: '#065f46' },
    vendor: { bg: '#dbeafe', color: '#1e40af' },
    buyer:  { bg: '#fef9c3', color: '#854d0e' },
    admin:  { bg: '#ede9fe', color: '#5b21b6' },
  };
  const badge = roleBadgeColors[user.role] || roleBadgeColors.buyer;

  return (
    <div className="welcome-header">
      {/* Left: greeting text */}
      <div className="welcome-text">
        <div className="welcome-greeting">
          <GreetingIcon size={20} style={{ color: '#ca8a04', flexShrink: 0 }} />
          <span>{greeting},</span>
        </div>
        <h1 className="welcome-name">
          Welcome, <span className="welcome-username">{firstName}!</span>
        </h1>
        <p className="welcome-sub">{roleSubtitle}</p>
      </div>

      {/* Right: avatar + role badge */}
      <div className="welcome-avatar-wrap">
        <div className="welcome-avatar">
          {user.full_name?.charAt(0).toUpperCase()}
        </div>
        <div>
          <p className="welcome-fullname">{user.full_name}</p>
          <span
            className="welcome-role-badge"
            style={{ background: badge.bg, color: badge.color }}
          >
            {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
          </span>
        </div>
      </div>
    </div>
  );
}

// ── Farmer Dashboard ──────────────────────────────────────────
function FarmerDashboard({ user, stats }) {
  const s = stats || {};
  const farmerStats = [
    { label: 'Active Agreements', value: s.active_agreements ?? 0,  Icon: FileText,   color: 'green'  },
    { label: 'Total Orders',      value: s.total_orders      ?? 0,  Icon: Package,    color: 'yellow' },
    { label: 'This Month',        value: `₱${(s.this_month ?? 0).toLocaleString()}`, Icon: TrendingUp, color: 'green' },
    { label: 'Next Harvest',      value: s.next_harvest      ?? '—', Icon: Calendar,  color: 'green'  },
  ];

  return (
    <>
      <div className="stats-grid">
        {farmerStats.map((s) => <StatCard key={s.label} {...s} />)}
      </div>
      <div className="dash-panels">
        <div className="panel">
          <h2 className="panel-title">Active Agreements</h2>
          <div className="panel-empty">
            <FileText size={40} className="empty-icon" />
            <p>No active agreements yet</p>
            <small>Agreements from buyers will appear here</small>
            <Link to="/marketplace" className="panel-btn">Browse Marketplace</Link>
          </div>
        </div>
        <div className="panel">
          <h2 className="panel-title">My Production</h2>
          <div className="panel-empty">
            <Wheat size={40} className="empty-icon" />
            <p>No crop plans yet</p>
            <small>Add your first crop to start planning your harvest</small>
            <Link to="/production" className="panel-btn">Go to Production Planning</Link>
          </div>
        </div>
      </div>
      <div className="quick-actions">
        <h2 className="panel-title">Quick Actions</h2>
        <div className="qa-grid">
          <Link to="/production"     className="qa-btn"><Wheat size={16} />      Add Crop Plan</Link>
          <Link to="/agreements/new" className="qa-btn"><ShieldCheck size={16} /> Create Agreement</Link>
          <Link to="/orders"         className="qa-btn"><Package size={16} />     View Orders</Link>
        </div>
      </div>
    </>
  );
}

// ── Vendor Dashboard ──────────────────────────────────────────
function VendorDashboard({ user, stats }) {
  const s = stats || {};
  const vendorStats = [
    { label: 'Active Listings',   value: s.active_listings   ?? 0,  Icon: Store,      color: 'green'  },
    { label: 'Total Orders',      value: s.total_orders      ?? 0,  Icon: Package,    color: 'yellow' },
    { label: 'This Month',        value: `₱${(s.this_month ?? 0).toLocaleString()}`, Icon: TrendingUp, color: 'green' },
    { label: 'Agreements',        value: s.active_agreements ?? 0,  Icon: FileText,   color: 'green'  },
  ];

  return (
    <>
      <div className="stats-grid">
        {vendorStats.map((s) => <StatCard key={s.label} {...s} />)}
      </div>
      <div className="dash-panels">
        <div className="panel">
          <h2 className="panel-title">My Listings</h2>
          <div className="panel-empty">
            <Store size={40} className="empty-icon" />
            <p>No listings yet</p>
            <small>Add your first product to start selling</small>
            <Link to="/products/new" className="panel-btn">Add Product</Link>
          </div>
        </div>
        <div className="panel">
          <h2 className="panel-title">Recent Orders</h2>
          <div className="panel-empty">
            <Package size={40} className="empty-icon" />
            <p>No orders yet</p>
            <small>Your recent orders will appear here</small>
            <Link to="/orders" className="panel-btn">View All Orders</Link>
          </div>
        </div>
      </div>
      <div className="quick-actions">
        <h2 className="panel-title">Quick Actions</h2>
        <div className="qa-grid">
          <Link to="/products/new"   className="qa-btn"><Store size={16} />       Add Product</Link>
          <Link to="/agreements/new" className="qa-btn"><ShieldCheck size={16} /> Create Agreement</Link>
          <Link to="/orders"         className="qa-btn"><Package size={16} />      View Orders</Link>
        </div>
      </div>
    </>
  );
}

// ── Buyer Dashboard ───────────────────────────────────────────
function BuyerDashboard({ user, stats }) {
  const s = stats || {};
  const buyerStats = [
    { label: 'Active Agreements', value: s.active_agreements ?? 0,  Icon: FileText,   color: 'green'  },
    { label: 'Total Orders',      value: s.total_orders      ?? 0,  Icon: Package,    color: 'yellow' },
    { label: 'This Month',        value: `₱${(s.this_month ?? 0).toLocaleString()}`, Icon: TrendingUp, color: 'green' },
    { label: 'Saved Farmers',     value: s.saved_farmers     ?? 0,  Icon: Store,      color: 'green'  },
  ];

  return (
    <>
      <div className="stats-grid">
        {buyerStats.map((s) => <StatCard key={s.label} {...s} />)}
      </div>
      <div className="dash-panels">
        <div className="panel">
          <h2 className="panel-title">Active Agreements</h2>
          <div className="panel-empty">
            <FileText size={40} className="empty-icon" />
            <p>No active agreements yet</p>
            <small>Visit the marketplace to create your first agreement</small>
            <Link to="/marketplace" className="panel-btn">Browse Marketplace</Link>
          </div>
        </div>
        <div className="panel">
          <h2 className="panel-title">Recent Orders</h2>
          <div className="panel-empty">
            <Package size={40} className="empty-icon" />
            <p>No orders yet</p>
            <small>Your recent orders will appear here</small>
            <Link to="/orders" className="panel-btn">View All Orders</Link>
          </div>
        </div>
      </div>
      <div className="quick-actions">
        <h2 className="panel-title">Quick Actions</h2>
        <div className="qa-grid">
          <Link to="/marketplace"    className="qa-btn"><Store size={16} />       Browse Marketplace</Link>
          <Link to="/agreements/new" className="qa-btn"><ShieldCheck size={16} /> Create Agreement</Link>
          <Link to="/orders"         className="qa-btn"><Package size={16} />      Track Orders</Link>
        </div>
      </div>
    </>
  );
}

// ── Admin Dashboard ───────────────────────────────────────────
function AdminDashboard({ user, stats }) {
  const s = stats || {};
  const adminStats = [
    { label: 'Total Users',       value: s.total_users       ?? 0,  Icon: Users,      color: 'green'  },
    { label: 'Total Products',    value: s.total_products    ?? 0,  Icon: Store,      color: 'yellow' },
    { label: 'Platform Revenue',  value: `₱${(s.revenue ?? 0).toLocaleString()}`, Icon: TrendingUp, color: 'green' },
    { label: 'Active Agreements', value: s.active_agreements ?? 0,  Icon: ShieldCheck, color: 'green' },
  ];

  return (
    <>
      <div className="stats-grid">
        {adminStats.map((s) => <StatCard key={s.label} {...s} />)}
      </div>
      <div className="dash-panels">
        <div className="panel">
          <h2 className="panel-title">Platform Overview</h2>
          <div className="panel-empty">
            <TrendingUp size={40} className="empty-icon" />
            <p>Analytics will appear here</p>
            <small>As users transact, data will populate here</small>
            <Link to="/admin" className="panel-btn">View Analytics</Link>
          </div>
        </div>
        <div className="panel">
          <h2 className="panel-title">Recent Activity</h2>
          <div className="panel-empty">
            <Users size={40} className="empty-icon" />
            <p>No recent activity</p>
            <small>User actions will appear here</small>
            <Link to="/admin" className="panel-btn">Manage Users</Link>
          </div>
        </div>
      </div>
      <div className="quick-actions">
        <h2 className="panel-title">Admin Actions</h2>
        <div className="qa-grid">
          <Link to="/admin"   className="qa-btn"><Users size={16} />      Manage Users</Link>
          <Link to="/admin"   className="qa-btn"><Store size={16} />      Moderate Listings</Link>
          <Link to="/admin"   className="qa-btn"><TrendingUp size={16} /> View Analytics</Link>
        </div>
      </div>
    </>
  );
}

// ── Main Dashboard Page ───────────────────────────────────────
export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);

  // Fetch live dashboard stats (non-blocking — shows 0 if API not ready yet)
  useEffect(() => {
    if (!user) return;
    const endpoints = {
      farmer: '/profile',
      vendor: '/profile',
      buyer:  '/profile',
      admin:  '/admin/analytics',
    };
    const endpoint = endpoints[user.role];
    if (!endpoint) return;

    api.get(endpoint)
      .then(({ data }) => {
        if (user.role === 'admin' && data.data) {
          const d = data.data;
          const totalUsers = (d.users || []).reduce((s, r) => s + parseInt(r.count), 0);
          const totalProducts = (d.products || []).reduce((s, r) => s + parseInt(r.count), 0);
          const active = (d.agreements || []).find(a => a.status === 'active');
          setStats({
            total_users:       totalUsers,
            total_products:    totalProducts,
            revenue:           parseFloat(d.revenue?.total || 0),
            active_agreements: parseInt(active?.count || 0),
          });
        } else if (data.data?.profile) {
          const p = data.data.profile;
          setStats({
            active_agreements: parseInt(p.total_agreements || 0),
            total_orders:      0,
            this_month:        0,
            next_harvest:      p.farm_name ? '—' : undefined,
            saved_farmers:     parseInt(p.saved_farmers_count || 0),
            active_listings:   0,
          });
        }
      })
      .catch(() => {}); // fail silently — zeros shown
  }, [user]);

  if (!user) return null;

  return (
    <div className="dashboard-page">
      {/* ── Prominent Welcome Greeting ── */}
      <WelcomeHeader user={user} />

      {/* ── Role dashboards ── */}
      {user.role === 'farmer' && <FarmerDashboard user={user} stats={stats} />}
      {user.role === 'vendor' && <VendorDashboard user={user} stats={stats} />}
      {user.role === 'buyer'  && <BuyerDashboard  user={user} stats={stats} />}
      {user.role === 'admin'  && <AdminDashboard  user={user} stats={stats} />}
    </div>
  );
}
