// src/pages/admin/ad.jsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../context/AuthContext';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import StatusBadge from '../../components/ui/StatusBadge';
import toast from 'react-hot-toast';
import { Users, FileText, Package, TrendingUp, Search } from 'lucide-react';
import { C, BADGE } from '../../styles/ng';

// ── Bar colors for stat cards (alternating green/amber) ──────────
const BAR_COLORS = ['#4E8C55', '#D4900A', '#4E8C55', '#D4900A'];

// ── Stat Card ────────────────────────────────────────────────────
function StatCard({ label, value, icon, index }) {
  return (
    <div style={{
      background: C.dark, borderRadius: 14,
      padding: '20px 24px', display: 'flex',
      flexDirection: 'column', gap: 10,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <span style={{
          fontSize: 10, fontWeight: 700, letterSpacing: '.08em',
          textTransform: 'uppercase', color: 'rgba(251,247,238,.45)',
        }}>{label}</span>
        <div style={{
          width: 34, height: 34, borderRadius: 9,
          background: index % 2 === 0
            ? 'rgba(107,168,114,.15)' : 'rgba(212,144,10,.15)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>{icon}</div>
      </div>
      <div style={{
        fontFamily: "'Fraunces',serif", fontSize: 34,
        fontWeight: 900, color: '#FBF7EE',
        letterSpacing: '-.03em', lineHeight: 1,
      }}>{value ?? 0}</div>
      <div style={{
        height: 3, borderRadius: 2, width: '55%',
        background: `linear-gradient(90deg,${BAR_COLORS[index]} 0%,transparent 100%)`,
      }}/>
    </div>
  );
}

// ── Role mini card ───────────────────────────────────────────────
function RoleCard({ label, count, badge }) {
  const b = BADGE[badge] ?? BADGE.buyer;
  return (
    <div style={{
      background: C.white, border: `1px solid ${C.border}`,
      borderRadius: 14, padding: '18px 20px', textAlign: 'center',
    }}>
      <p style={{
        fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
        letterSpacing: '.07em', color: C.muted, marginBottom: 8,
      }}>{label}</p>
      <p style={{
        fontFamily: "'Fraunces',serif", fontSize: 32,
        fontWeight: 900, color: C.text, marginBottom: 10,
      }}>{count}</p>
      <span style={{
        background: b.background, color: b.color,
        padding: '3px 12px', borderRadius: 100,
        fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
        letterSpacing: '.05em',
      }}>{label}</span>
    </div>
  );
}

// ── Main Component ───────────────────────────────────────────────
export default function AdminDashboard() {
  const [stats,       setStats]       = useState(null);
  const [users,       setUsers]       = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [search,      setSearch]      = useState('');
  const [blockTarget, setBlockTarget] = useState(null);

  // ── Load data ──
  useEffect(() => {
    async function load() {
      try {
        const [analyticsRes, usersRes] = await Promise.all([
          api.get('/admin/analytics'),
          api.get('/admin/users?limit=50'),
        ]);

        const d             = analyticsRes.data?.data ?? analyticsRes.data ?? {};
        const totalUsers    = (d.users    ?? []).reduce((s, r) => s + parseInt(r.count || 0), 0);
        const totalProducts = (d.products ?? []).reduce((s, r) => s + parseInt(r.count || 0), 0);
        const activeAgr     = (d.agreements ?? []).find(a => a.status === 'active');
        const revenue       = parseFloat(d.revenue?.total || 0);

        const byRole = (d.users ?? []).reduce((acc, r) => {
          acc[r.role] = parseInt(r.count || 0);
          return acc;
        }, {});

        setStats({
          total_users:       totalUsers,
          total_products:    totalProducts,
          revenue,
          active_agreements: parseInt(activeAgr?.count || 0),
          buyers:            byRole.buyer  ?? 0,
          farmers:           byRole.farmer ?? 0,
          vendors:           byRole.vendor ?? 0,
        });

        setUsers(usersRes.data?.data ?? usersRes.data ?? []);
      } catch (e) {
        console.error(e);
        toast.error('Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  // ── Block / Unblock ──
  async function toggleBlock(userId, currentStatus) {
    const newStatus = currentStatus === 'blocked' ? 'active' : 'blocked';
    try {
      await api.patch(`/admin/users/${userId}`, { account_status: newStatus });
      toast.success(`User ${newStatus === 'blocked' ? 'blocked' : 'unblocked'} successfully.`);
      setUsers(prev => prev.map(u =>
        u.id === userId ? { ...u, account_status: newStatus } : u
      ));
    } catch {
      toast.error('Failed to update user status.');
    }
    setBlockTarget(null);
  }

  // ── Filtered users ──
  const filtered = users.filter(u =>
    u.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  // ── Loading skeletons ──
  if (loading) return (
    <div style={{ padding: '32px 36px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 24 }}>
        {[...Array(4)].map((_, i) => (
          <div key={i} className="skeleton" style={{ height: 110, borderRadius: 14 }}/>
        ))}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {[...Array(5)].map((_, i) => (
          <div key={i} className="skeleton" style={{ height: 54, borderRadius: 10 }}/>
        ))}
      </div>
    </div>
  );

  // ── Render ──
  return (
    <div style={{ padding: '32px 36px', fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,700;0,9..144,900&family=DM+Sans:wght@400;500;600&display=swap');`}</style>

      {/* Page header */}
{/* Page header */}
<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
  <div>
    <h1 style={{
      fontFamily: "'Fraunces',serif", fontSize: 28, fontWeight: 700,
      color: C.text, letterSpacing: '-.03em', marginBottom: 4,
    }}>Admin Dashboard</h1>
    <p style={{ fontSize: 14, color: C.muted }}>NagaGuno platform overview</p>
  </div>
  <button
    onClick={async () => {
      try { await api.post('/auth/logout'); } catch {}
      localStorage.removeItem('access_token');
      window.location.href = '/login';
    }}
    style={{
      display: 'flex', alignItems: 'center', gap: 6,
      padding: '9px 18px', borderRadius: 10,
      border: '1.5px solid #fca5a5', background: '#fef2f2',
      color: '#dc2626', fontSize: 13, fontWeight: 600,
      fontFamily: 'inherit', cursor: 'pointer',
    }}>
    ↪ Logout
  </button>
</div>
      {/* ── FOUR STAT CARDS (always one row) ── */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(4,1fr)',
        gap: 16, marginBottom: 24,
      }}>
        {[
          { label: 'Total Users',        value: stats?.total_users,       icon: <Users      size={16} color={C.lgreen}/> },
          { label: 'Active Agreements',  value: stats?.active_agreements, icon: <FileText   size={16} color={C.amber}/> },
          { label: 'Total Products',     value: stats?.total_products,    icon: <Package    size={16} color={C.lgreen}/> },
          { label: 'Platform Revenue',   value: `₱${(stats?.revenue ?? 0).toLocaleString()}`, icon: <TrendingUp size={16} color={C.amber}/> },
        ].map((card, i) => (
          <StatCard key={card.label} {...card} index={i}/>
        ))}
      </div>

      {/* ── Role breakdown (3 mini cards) ── */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(3,1fr)',
        gap: 16, marginBottom: 24,
      }}>
        <RoleCard label="Buyers"  count={stats?.buyers  ?? 0} badge="buyer"/>
        <RoleCard label="Farmers" count={stats?.farmers ?? 0} badge="farmer"/>
        <RoleCard label="Vendors" count={stats?.vendors ?? 0} badge="vendor"/>
      </div>

      {/* ── User management table ── */}
      <div style={{
        background: C.white, border: `1px solid ${C.border}`,
        borderRadius: 14, padding: '20px 24px',
      }}>
        {/* Table header row */}
        <div style={{
          display: 'flex', justifyContent: 'space-between',
          alignItems: 'center', marginBottom: 20,
          flexWrap: 'wrap', gap: 12,
        }}>
          <p style={{ fontWeight: 700, fontSize: 15, color: C.text }}>
            User Management
          </p>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            {/* Search */}
            <div style={{ position: 'relative' }}>
              <Search size={14} color={C.muted} style={{
                position: 'absolute', left: 12,
                top: '50%', transform: 'translateY(-50%)',
              }}/>
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search users…"
                style={{
                  padding: '8px 12px 8px 34px',
                  border: `1.5px solid ${C.border}`,
                  borderRadius: 9, fontSize: 13,
                  fontFamily: 'inherit', background: C.white,
                  color: C.text, outline: 'none', width: 220,
                }}
              />
            </div>
            <Link to="/admin/users">
              <button style={{
                padding: '8px 16px', background: C.dark, color: C.gold,
                border: 'none', borderRadius: 9, fontSize: 13,
                fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer',
              }}>View All Users</button>
            </Link>
          </div>
        </div>

        {/* Empty state */}
        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 0', color: C.muted }}>
            <Users size={28} color={C.muted} style={{ marginBottom: 8 }}/>
            <p style={{ fontSize: 14 }}>
              {search ? `No results for "${search}"` : 'No users registered yet.'}
            </p>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                {['Name', 'Email', 'Role', 'Barangay', 'Status', 'Actions'].map(h => (
                  <th key={h} style={{
                    textAlign: 'left', padding: '10px 12px',
                    fontSize: 11, fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '.06em', color: C.muted,
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(u => (
                <tr key={u.id} style={{ borderBottom: `1px solid ${C.border}` }}>

                  {/* Name + avatar */}
                  <td style={{ padding: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{
                        width: 34, height: 34, borderRadius: '50%',
                        background: BADGE[u.role]?.background ?? C.cream2,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontFamily: "'Fraunces',serif", fontSize: 13,
                        fontWeight: 700, color: BADGE[u.role]?.color ?? C.muted,
                        flexShrink: 0,
                      }}>
                        {u.full_name?.charAt(0)?.toUpperCase() ?? '?'}
                      </div>
                      <span style={{ fontWeight: 600, color: C.text }}>{u.full_name}</span>
                    </div>
                  </td>

                  {/* Email */}
                  <td style={{ padding: '12px', color: C.muted, fontSize: 13 }}>
                    {u.email}
                  </td>

                  {/* Role badge — uses shared StatusBadge */}
                  <td style={{ padding: '12px' }}>
                    <StatusBadge status={u.role}/>
                  </td>

                  {/* Barangay */}
                  <td style={{ padding: '12px', color: C.muted, fontSize: 13 }}>
                    {u.barangay || '—'}
                  </td>

                  {/* Account status badge — uses shared StatusBadge */}
                  <td style={{ padding: '12px' }}>
                    <StatusBadge status={u.account_status ?? 'active'}/>
                  </td>

                  {/* Actions */}
                  <td style={{ padding: '12px' }}>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <Link to={`/admin/users/${u.id}`}>
                        <button style={{
                          padding: '5px 12px', background: 'transparent',
                          color: C.green, border: `1.5px solid ${C.green}`,
                          borderRadius: 9, fontSize: 12, fontWeight: 600,
                          fontFamily: 'inherit', cursor: 'pointer',
                        }}>View</button>
                      </Link>

                      {u.account_status !== 'blocked' ? (
                        <button
                          onClick={() => setBlockTarget({ id: u.id, name: u.full_name, action: 'block' })}
                          style={{
                            padding: '5px 12px', background: '#FEE2E2',
                            color: C.err, border: 'none', borderRadius: 9,
                            fontSize: 12, fontWeight: 600,
                            fontFamily: 'inherit', cursor: 'pointer',
                          }}>Block</button>
                      ) : (
                        <button
                          onClick={() => setBlockTarget({ id: u.id, name: u.full_name, action: 'unblock' })}
                          style={{
                            padding: '5px 12px', background: C.dark,
                            color: C.gold, border: 'none', borderRadius: 9,
                            fontSize: 12, fontWeight: 600,
                            fontFamily: 'inherit', cursor: 'pointer',
                          }}>Unblock</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* ── Quick admin actions ── */}
      <div style={{
        background: C.white, border: `1px solid ${C.border}`,
        borderRadius: 14, padding: '20px 24px', marginTop: 20,
      }}>
        <p style={{ fontWeight: 700, fontSize: 15, color: C.text, marginBottom: 14 }}>
          Admin Actions
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {[
            ['Manage Users',      '/admin/users'      ],
            ['Moderate Listings', '/admin/listings'   ],
            ['View Analytics',    '/admin/analytics'  ],
            ['All Orders',        '/admin/orders'     ],
            ['All Agreements',    '/admin/agreements' ],
          ].map(([label, to]) => (
            <Link key={label} to={to} style={{ textDecoration: 'none' }}>
              <button style={{
                padding: '9px 18px', background: C.dark, color: C.gold,
                border: 'none', borderRadius: 9, fontSize: 13,
                fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer',
              }}>{label}</button>
            </Link>
          ))}
        </div>
      </div>

      {/* ── Block / Unblock confirmation dialog ── */}
      {blockTarget && (
        <ConfirmDialog
          message={
            blockTarget.action === 'block'
              ? `Block ${blockTarget.name}? They will not be able to log in.`
              : `Unblock ${blockTarget.name}? They will regain access.`
          }
          danger={blockTarget.action === 'block'}
          onConfirm={() => toggleBlock(
            blockTarget.id,
            blockTarget.action === 'block' ? 'active' : 'blocked'
          )}
          onCancel={() => setBlockTarget(null)}
        />
      )}
    </div>
  );
}