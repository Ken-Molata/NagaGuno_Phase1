// src/pages/DashboardPage.jsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText, Package, TrendingUp, Store,
  Wheat, Calendar, Users, ShieldCheck, Sun, Sunset, Moon, User,
} from 'lucide-react';
import { useAuth, api } from '../context/AuthContext';

// ── Time-based greeting ───────────────────────────────────────
function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour >= 5  && hour < 12) return { text: 'Good morning',   Icon: Sun    };
  if (hour >= 12 && hour < 18) return { text: 'Good afternoon', Icon: Sunset };
  return                               { text: 'Good evening',   Icon: Moon   };
}

// ── Stat card ─────────────────────────────────────────────────
function StatCard({ label, value, Icon, color }) {
  const accents = {
    green:  { bar:'#6BA872', glow:'rgba(78,140,85,.18)',  icon:'#91C297' },
    yellow: { bar:'#E8A828', glow:'rgba(212,144,10,.18)', icon:'#F5C65A' },
    blue:   { bar:'#5B9BD5', glow:'rgba(59,130,246,.18)', icon:'#93C5FD' },
    red:    { bar:'#E07A60', glow:'rgba(192,57,43,.18)',  icon:'#FCA5A5' },
  };
  const a = accents[color] ?? accents.green;
  return (
    <div style={{ background:'#1E2410', borderRadius:16,
      padding:'18px 20px 15px', display:'flex', flexDirection:'column',
      gap:12, position:'relative', overflow:'hidden',
      border:'1px solid #2E3D1E' }}>
      {[...Array(4)].map((_,i) => (
        <div key={i} style={{ position:'absolute', left:0, right:0,
          top:`${18+i*18}%`, height:1, background:'#ffffff05' }}/>
      ))}
      <div style={{ display:'flex', justifyContent:'space-between',
        alignItems:'flex-start', position:'relative' }}>
        <span style={{ fontSize:9, fontWeight:700, color:'rgba(245,198,90,.55)',
          textTransform:'uppercase', letterSpacing:'.1em' }}>{label}</span>
        <div style={{ width:36, height:36, borderRadius:10,
          background:a.glow, display:'flex', alignItems:'center',
          justifyContent:'center', border:`1px solid ${a.bar}33` }}>
          <Icon size={17} color={a.icon}/>
        </div>
      </div>
      <div style={{ position:'relative' }}>
        <div style={{ fontFamily:"'Fraunces', serif", fontSize:28,
          fontWeight:900, color:'#FBF7EE', lineHeight:1,
          letterSpacing:'-.04em' }}>{value}</div>
      </div>
      <div style={{ height:3, borderRadius:2,
        background:`${a.bar}33`, position:'relative', overflow:'hidden' }}>
        <div style={{ position:'absolute', left:0, top:0, bottom:0,
          width:'55%', background:a.bar, borderRadius:2 }}/>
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

  const roleBadge = {
    farmer: { bg:'#FEF4D3', color:'#7A4F00' },
    vendor: { bg:'#EDE9FE', color:'#4527A0' },
    buyer:  { bg:'#DCF5E0', color:'#1B5E20' },
    admin:  { bg:'#FCE4EC', color:'#880E4F' },
  }[user.role] ?? { bg:'#DCF5E0', color:'#1B5E20' };

  return (
    <div style={{ display:'flex', justifyContent:'space-between',
      alignItems:'flex-start', marginBottom:26, flexWrap:'wrap', gap:16 }}>
      <div>
        <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:5 }}>
          <GreetingIcon size={14} color="#D4900A"/>
          <span style={{ fontSize:12, color:'#7E7D70' }}>{greeting}</span>
        </div>
        <h1 style={{ fontFamily:"'Fraunces', serif", fontWeight:900,
          fontSize:30, color:'#1A1A12', letterSpacing:'-.04em',
          lineHeight:1.1, marginBottom:5 }}>
          Welcome, <span style={{ color:'#336640' }}>{firstName}!</span>
        </h1>
        <p style={{ color:'#7E7D70', fontSize:13 }}>{roleSubtitle}</p>
      </div>
      <div style={{ background:'#fff', borderRadius:14, padding:'14px 18px',
        border:'1px solid #E8E7DF', display:'flex', alignItems:'center',
        gap:14, flexShrink:0 }}>
        <div style={{ width:46, height:46, borderRadius:'50%',
          background:roleBadge.bg, display:'flex', alignItems:'center',
          justifyContent:'center', fontSize:18, fontWeight:700,
          color:roleBadge.color, fontFamily:"'Fraunces',serif",
          border:`2px solid ${roleBadge.color}22`,
          outline:`1.5px solid ${roleBadge.color}33`, outlineOffset:2 }}>
          {user.full_name?.charAt(0).toUpperCase()}
        </div>
        <div>
          <p style={{ fontWeight:700, fontSize:14,
            fontFamily:"'Fraunces',serif", marginBottom:5 }}>
            {user.full_name}
          </p>
          <span style={{ display:'inline-flex', alignItems:'center', gap:4,
            padding:'3px 10px', borderRadius:100, fontSize:10,
            fontWeight:700, textTransform:'uppercase', letterSpacing:'.05em',
            background:roleBadge.bg, color:roleBadge.color }}>
            <span style={{ width:5, height:5, borderRadius:'50%',
              background:roleBadge.color }}/>
            {user.role.charAt(0).toUpperCase()+user.role.slice(1)}
          </span>
        </div>
      </div>
    </div>
  );
}

// ── Panel wrapper ─────────────────────────────────────────────
function Panel({ title, icon: Icon, children, to, cta }) {
  return (
    <div style={{ background:'#fff', borderRadius:16,
      border:'1px solid #E8E7DF', padding:'18px 20px' }}>
      <div style={{ display:'flex', justifyContent:'space-between',
        alignItems:'center', marginBottom:16 }}>
        <h3 style={{ fontWeight:700, fontSize:14, color:'#1A1A12',
          display:'flex', alignItems:'center', gap:7 }}>
          <Icon size={14} color="#44443A"/>
          {title}
        </h3>
        {to && (
          <Link to={to} style={{ fontSize:12, color:'#4E8C55',
            fontWeight:700, textDecoration:'none',
            display:'flex', alignItems:'center', gap:3 }}>
            {cta ?? 'View all'} →
          </Link>
        )}
      </div>
      {children}
    </div>
  );
}

// ── Empty state ───────────────────────────────────────────────
function EmptyState({ EmptyIcon, message, hint, to, btnLabel }) {
  return (
    <div style={{ textAlign:'center', padding:'24px 0' }}>
      <div style={{ width:48, height:48, borderRadius:13,
        background:'#F0EFE7', display:'flex', alignItems:'center',
        justifyContent:'center', margin:'0 auto 12px' }}>
        <EmptyIcon size={22} color="#A09F94"/>
      </div>
      <p style={{ fontWeight:600, fontSize:13, color:'#44443A', marginBottom:4 }}>
        {message}
      </p>
      {hint && <p style={{ fontSize:12, color:'#A09F94', marginBottom:14 }}>{hint}</p>}
      {to && (
        <Link to={to} style={{ display:'inline-flex', alignItems:'center',
          gap:6, padding:'8px 16px', borderRadius:100,
          background:'#1E2410', color:'#F5C65A', fontSize:12,
          fontWeight:700, textDecoration:'none' }}>
          {btnLabel} →
        </Link>
      )}
    </div>
  );
}

// ── Quick action button ───────────────────────────────────────
function QBtn({ to, icon: Icon, children }) {
  return (
    <Link to={to} style={{ display:'inline-flex', alignItems:'center', gap:8,
      padding:'9px 18px', borderRadius:100,
      background:'#fff', border:'1.5px solid #E8E7DF',
      fontSize:13, fontWeight:600, color:'#44443A',
      textDecoration:'none', transition:'all .15s',
      whiteSpace:'nowrap' }}
      onMouseEnter={e => {
        e.currentTarget.style.background  = '#1E2410';
        e.currentTarget.style.color       = '#F5C65A';
        e.currentTarget.style.borderColor = '#1E2410';
      }}
      onMouseLeave={e => {
        e.currentTarget.style.background  = '#fff';
        e.currentTarget.style.color       = '#44443A';
        e.currentTarget.style.borderColor = '#E8E7DF';
      }}>
      <Icon size={14}/>
      {children}
    </Link>
  );
}

// ── Farmer Dashboard ──────────────────────────────────────────
function FarmerDashboard({ user, stats }) {
  const s = stats || {};
  const farmerStats = [
    { label:'Active Agreements', value:s.active_agreements ?? 0,                          Icon:FileText,  color:'green'  },
    { label:'Total Orders',      value:s.total_orders      ?? 0,                          Icon:Package,   color:'yellow' },
    { label:'This Month',        value:`₱${(s.this_month   ?? 0).toLocaleString()}`,      Icon:TrendingUp,color:'green'  },
    { label:'Next Harvest',      value:s.next_harvest      ?? '—',                        Icon:Calendar,  color:'yellow' },
  ];
  return (
    <>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)',
        gap:12, marginBottom:22 }}>
        {farmerStats.map(s => <StatCard key={s.label} {...s}/>)}
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr',
        gap:16, marginBottom:16 }}>
        <Panel title="Active Agreements" icon={FileText} to="/agreements">
          <EmptyState EmptyIcon={FileText} message="No active agreements yet"
            hint="Agreements from buyers will appear here"
            to="/agreements" btnLabel="View Agreements"/>
        </Panel>
        <Panel title="My Production" icon={Wheat} to="/production" cta="Manage">
          <EmptyState EmptyIcon={Wheat} message="No crop plans yet"
            hint="Add your first crop to start planning your harvest"
            to="/production" btnLabel="Go to Production"/>
        </Panel>
      </div>
      <div style={{ background:'#fff', borderRadius:16,
        border:'1px solid #E8E7DF', padding:'18px 20px' }}>
        <h3 style={{ fontWeight:700, fontSize:14, marginBottom:14,
          display:'flex', alignItems:'center', gap:7 }}>
          <ShieldCheck size={14} color="#44443A"/> Quick Actions
        </h3>
        <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
          <QBtn to="/production"  icon={Wheat}>Add Crop Plan</QBtn>
          <QBtn to="/agreements"  icon={ShieldCheck}>View Agreements</QBtn>
          <QBtn to="/orders"      icon={Package}>View Orders</QBtn>
          <QBtn to="/marketplace" icon={Store}>Browse Marketplace</QBtn>
          <QBtn to="/profile"     icon={User}>My Profile</QBtn>
        </div>
      </div>
    </>
  );
}

// ── Vendor Dashboard ──────────────────────────────────────────
function VendorDashboard({ user, stats }) {
  const s = stats || {};
  const vendorStats = [
    { label:'Active Listings',  value:s.active_listings   ?? 0,                          Icon:Store,     color:'green'  },
    { label:'Total Orders',     value:s.total_orders      ?? 0,                          Icon:Package,   color:'yellow' },
    { label:'This Month',       value:`₱${(s.this_month   ?? 0).toLocaleString()}`,      Icon:TrendingUp,color:'green'  },
    { label:'Agreements',       value:s.active_agreements ?? 0,                          Icon:FileText,  color:'yellow' },
  ];
  return (
    <>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)',
        gap:12, marginBottom:22 }}>
        {vendorStats.map(s => <StatCard key={s.label} {...s}/>)}
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr',
        gap:16, marginBottom:16 }}>
        <Panel title="My Listings" icon={Store} to="/listings" cta="Manage Listings">
          <EmptyState EmptyIcon={Store} message="No listings yet"
            hint="Add your first product to start selling"
            to="/listings" btnLabel="Go to Listings"/>
        </Panel>
        <Panel title="Recent Orders" icon={Package} to="/orders">
          <EmptyState EmptyIcon={Package} message="No orders yet"
            hint="Your recent orders will appear here"
            to="/orders" btnLabel="View All Orders"/>
        </Panel>
      </div>
      <div style={{ background:'#fff', borderRadius:16,
        border:'1px solid #E8E7DF', padding:'18px 20px' }}>
        <h3 style={{ fontWeight:700, fontSize:14, marginBottom:14,
          display:'flex', alignItems:'center', gap:7 }}>
          <ShieldCheck size={14} color="#44443A"/> Quick Actions
        </h3>
        <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
          <QBtn to="/listings"    icon={Store}>My Listings</QBtn>
          <QBtn to="/agreements"  icon={ShieldCheck}>View Agreements</QBtn>
          <QBtn to="/orders"      icon={Package}>View Orders</QBtn>
          <QBtn to="/marketplace" icon={Store}>Browse Marketplace</QBtn>
          <QBtn to="/profile"     icon={User}>My Profile</QBtn>
        </div>
      </div>
    </>
  );
}

// ── Buyer Dashboard ───────────────────────────────────────────
function BuyerDashboard({ user, stats }) {
  const s = stats || {};
  const buyerStats = [
    { label:'Active Agreements', value:s.active_agreements ?? 0,                         Icon:FileText,  color:'green'  },
    { label:'Total Orders',      value:s.total_orders      ?? 0,                         Icon:Package,   color:'yellow' },
    { label:'This Month',        value:`₱${(s.this_month   ?? 0).toLocaleString()}`,     Icon:TrendingUp,color:'green'  },
    { label:'Saved Farmers',     value:s.saved_farmers     ?? 0,                         Icon:Store,     color:'yellow' },
  ];
  return (
    <>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)',
        gap:12, marginBottom:22 }}>
        {buyerStats.map(s => <StatCard key={s.label} {...s}/>)}
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr',
        gap:16, marginBottom:16 }}>
        <Panel title="Active Agreements" icon={FileText} to="/marketplace" cta="Browse Marketplace">
          <EmptyState EmptyIcon={FileText} message="No active agreements yet"
            hint="Visit the marketplace to create your first agreement"
            to="/marketplace" btnLabel="Browse Marketplace"/>
        </Panel>
        <Panel title="Recent Orders" icon={Package} to="/orders">
          <EmptyState EmptyIcon={Package} message="No orders yet"
            hint="Your recent orders will appear here"
            to="/orders" btnLabel="View All Orders"/>
        </Panel>
      </div>
      <div style={{ background:'#fff', borderRadius:16,
        border:'1px solid #E8E7DF', padding:'18px 20px' }}>
        <h3 style={{ fontWeight:700, fontSize:14, marginBottom:14,
          display:'flex', alignItems:'center', gap:7 }}>
          <ShieldCheck size={14} color="#44443A"/> Quick Actions
        </h3>
        <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
          <QBtn to="/marketplace" icon={Store}>Browse Marketplace</QBtn>
          <QBtn to="/agreements"  icon={ShieldCheck}>View Agreements</QBtn>
          <QBtn to="/orders"      icon={Package}>Track Orders</QBtn>
          <QBtn to="/profile"     icon={User}>My Profile</QBtn>
        </div>
      </div>
    </>
  );
}

// ── Admin Dashboard ───────────────────────────────────────────
function AdminDashboard({ user, stats }) {
  const s = stats || {};
  const adminStats = [
    { label:'Total Users',       value:s.total_users       ?? 0,                         Icon:Users,      color:'green'  },
    { label:'Total Products',    value:s.total_products    ?? 0,                         Icon:Store,      color:'yellow' },
    { label:'Platform Revenue',  value:`₱${(s.revenue     ?? 0).toLocaleString()}`,      Icon:TrendingUp, color:'green'  },
    { label:'Active Agreements', value:s.active_agreements ?? 0,                         Icon:ShieldCheck,color:'yellow' },
  ];
  return (
    <>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)',
        gap:12, marginBottom:22 }}>
        {adminStats.map(s => <StatCard key={s.label} {...s}/>)}
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr',
        gap:16, marginBottom:16 }}>
        <Panel title="Platform Overview" icon={TrendingUp} to="/admin">
          <EmptyState EmptyIcon={TrendingUp} message="Analytics will appear here"
            hint="As users transact, data will populate here"
            to="/admin" btnLabel="View Analytics"/>
        </Panel>
        <Panel title="Recent Activity" icon={Users} to="/admin" cta="Manage Users">
          <EmptyState EmptyIcon={Users} message="No recent activity"
            hint="User actions will appear here"
            to="/admin" btnLabel="Manage Users"/>
        </Panel>
      </div>
      <div style={{ background:'#fff', borderRadius:16,
        border:'1px solid #E8E7DF', padding:'18px 20px' }}>
        <h3 style={{ fontWeight:700, fontSize:14, marginBottom:14,
          display:'flex', alignItems:'center', gap:7 }}>
          <ShieldCheck size={14} color="#44443A"/> Admin Actions
        </h3>
        <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
          <QBtn to="/admin" icon={Users}>Manage Users</QBtn>
          <QBtn to="/admin" icon={Store}>Moderate Listings</QBtn>
          <QBtn to="/admin" icon={TrendingUp}>View Analytics</QBtn>
        </div>
      </div>
    </>
  );
}

// ── Main Dashboard Page ───────────────────────────────────────
export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (!user) return;
    const endpoints = {
      farmer: '/dashboard/farmer',
      vendor: '/dashboard/vendor',
      buyer:  '/dashboard/buyer',
      admin:  '/admin/analytics',
    };
    const endpoint = endpoints[user.role];
    if (!endpoint) return;

    api.get(endpoint)
      .then(({ data }) => {
        if (user.role === 'admin' && data.data) {
          const d = data.data;
          const totalUsers    = (d.users    || []).reduce((s, r) => s + parseInt(r.count), 0);
          const totalProducts = (d.products || []).reduce((s, r) => s + parseInt(r.count), 0);
          const active        = (d.agreements || []).find(a => a.status === 'active');
          setStats({
            total_users:       totalUsers,
            total_products:    totalProducts,
            revenue:           parseFloat(d.revenue?.total || 0),
            active_agreements: parseInt(active?.count || 0),
          });
        } else {
          // farmer / vendor / buyer — use dashboard endpoint response directly
          const d = data.data ?? data ?? {};
          setStats({
            active_agreements: parseInt(d.active_agreements ?? 0),
            total_orders:      parseInt(d.total_orders      ?? 0),
            this_month:        parseFloat(d.this_month      ?? 0),
            next_harvest:      d.next_harvest               ?? '—',
            saved_farmers:     parseInt(d.saved_farmers     ?? 0),
            active_listings:   parseInt(d.active_listings   ?? 0),
          });
        }
      })
      .catch(() => {});
  }, [user]);

  if (!user) return null;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,700;0,9..144,900;1,9..144,400&family=DM+Sans:wght@300;400;500;600&display=swap');
        .dashboard-page { font-family: 'DM Sans', system-ui, sans-serif; }
        @keyframes fadeUp { from { opacity:0; transform:translateY(10px) } to { opacity:1; transform:translateY(0) } }
      `}</style>
      <div className="dashboard-page" style={{ minHeight:'100vh',
        background:'#FBF7EE', padding:'28px 32px',
        animation:'fadeUp .35s ease both' }}>
        <WelcomeHeader user={user}/>
        {user.role === 'farmer' && <FarmerDashboard user={user} stats={stats}/>}
        {user.role === 'vendor' && <VendorDashboard user={user} stats={stats}/>}
        {user.role === 'buyer'  && <BuyerDashboard  user={user} stats={stats}/>}
        {user.role === 'admin'  && <AdminDashboard  user={user} stats={stats}/>}
      </div>
    </>
  );
}