import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../context/AuthContext';
import { Bell } from 'lucide-react';

const TYPE_ICON = {
  order_placed:      '📦',
  order_confirmed:   '✅',
  order_preparing:   '📦',
  order_dispatched:  '🚚',
  order_delivered:   '✅',
  order_cancelled:   '❌',
  agreement_new:     '📋',
  proof_uploaded:    '📎',
  agreement_confirmed: '🎉',
  proof_rejected:    '⚠️',
  agreement_fulfilled: '✅',
  account_blocked:   '🚫',
};

const TYPE_ROUTE = {
  order_placed:        '/orders',
  order_confirmed:     '/orders',
  order_preparing:     '/orders',
  order_dispatched:    '/orders',
  order_delivered:     '/orders',
  order_cancelled:     '/orders',
  agreement_new:       '/smart-agreements',
  proof_uploaded:      '/smart-agreements',
  agreement_confirmed: '/smart-agreements',
  proof_rejected:      '/smart-agreements',
  agreement_fulfilled: '/smart-agreements',
};

export default function NotificationBell() {
  const nav = useNavigate();
  const ref = useRef();
  const [open,          setOpen]          = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unread,        setUnread]        = useState(0);

  // ── Close on outside click ──
  useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // ── Fetch notifications ──
  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications');
      const list = data.data ?? data ?? [];
      setNotifications(list);
      setUnread(list.filter(n => !n.is_read).length);
    } catch {
      // silent — bell shouldn't break the page
    }
  }, []);

  // Poll every 30s while mounted
  useEffect(() => {
    load();
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, [load]);

  // ── Open dropdown ──
  function handleOpen() {
    setOpen(o => !o);
    if (!open) load(); // refresh on open
  }

  // ── Mark single as read + navigate ──
  async function handleItem(n) {
    if (!n.is_read) {
      try {
        await api.patch(`/notifications/${n.id}/read`);
        setNotifications(prev =>
          prev.map(x => x.id === n.id ? { ...x, is_read: true } : x)
        );
        setUnread(u => Math.max(0, u - 1));
      } catch { /* silent */ }
    }
    const route = TYPE_ROUTE[n.type];
    if (route) { setOpen(false); nav(route); }
  }

  // ── Mark all as read ──
  async function markAllRead() {
    try {
      await api.patch('/notifications/read-all');
      setNotifications(prev => prev.map(x => ({ ...x, is_read: true })));
      setUnread(0);
    } catch { /* silent */ }
  }

  const timeAgo = (dateStr) => {
    const diff = Math.floor((Date.now() - new Date(dateStr)) / 1000);
    if (diff < 60)   return 'just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return new Date(dateStr).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' });
  };

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      {/* Bell button */}
      <button
        onClick={handleOpen}
        style={{
          position: 'relative', width: 38, height: 38, borderRadius: '50%',
          border: '1.5px solid #E8E7DF', background: open ? '#F0EFE7' : '#fff',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer', transition: 'background .15s',
        }}
      >
        <Bell size={17} color="#44443A" />
        {unread > 0 && (
          <span style={{
            position: 'absolute', top: -3, right: -3,
            minWidth: 17, height: 17, borderRadius: 99,
            background: '#DC2626', color: '#fff',
            fontSize: 10, fontWeight: 700,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '0 4px', border: '2px solid #fff',
          }}>
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div style={{
          position: 'absolute', top: 46, right: 0,
          width: 340, background: '#fff',
          borderRadius: 14, border: '1px solid #E8E7DF',
          boxShadow: '0 8px 32px rgba(0,0,0,.12)',
          zIndex: 999, overflow: 'hidden',
        }}>
          {/* Header */}
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '14px 16px', borderBottom: '1px solid #E8E7DF',
          }}>
            <span style={{ fontWeight: 700, fontSize: 14, color: '#1A1A12' }}>
              Notifications {unread > 0 && (
                <span style={{ marginLeft: 6, background: '#DC2626', color: '#fff',
                  fontSize: 10, fontWeight: 700, padding: '2px 7px',
                  borderRadius: 99 }}>{unread}</span>
              )}
            </span>
            {unread > 0 && (
              <button onClick={markAllRead} style={{
                fontSize: 12, color: '#4E8C55', fontWeight: 600,
                background: 'none', border: 'none', cursor: 'pointer',
                fontFamily: 'inherit',
              }}>
                Mark all read
              </button>
            )}
          </div>

          {/* List */}
          <div style={{ maxHeight: 360, overflowY: 'auto' }}>
            {notifications.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '32px 20px' }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>🔔</div>
                <p style={{ fontSize: 13, color: '#A09F94', fontWeight: 500 }}>
                  No notifications yet
                </p>
              </div>
            ) : (
              notifications.map(n => (
                <div
                  key={n.id}
                  onClick={() => handleItem(n)}
                  style={{
                    display: 'flex', gap: 12, padding: '12px 16px',
                    borderBottom: '1px solid #F5F4EE',
                    background: n.is_read ? '#fff' : '#F0FDF4',
                    cursor: TYPE_ROUTE[n.type] ? 'pointer' : 'default',
                    transition: 'background .12s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = '#F5F4EE'}
                  onMouseLeave={e => e.currentTarget.style.background = n.is_read ? '#fff' : '#F0FDF4'}
                >
                  {/* Icon */}
                  <div style={{
                    width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
                    background: '#F0EFE7', display: 'flex', alignItems: 'center',
                    justifyContent: 'center', fontSize: 16,
                  }}>
                    {TYPE_ICON[n.type] ?? '🔔'}
                  </div>

                  {/* Content */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{
                      fontSize: 13, color: '#1A1A12', lineHeight: 1.4,
                      fontWeight: n.is_read ? 400 : 600,
                      marginBottom: 3,
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    }}>
                      {n.message ?? n.title}
                    </p>
                    <p style={{ fontSize: 11, color: '#A09F94' }}>
                      {timeAgo(n.created_at)}
                    </p>
                  </div>

                  {/* Unread dot */}
                  {!n.is_read && (
                    <div style={{
                      width: 8, height: 8, borderRadius: '50%',
                      background: '#4E8C55', flexShrink: 0, marginTop: 4,
                    }} />
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}