import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../context/AuthContext';
import SectionCard from '../../components/ui/SectionCard';
import StatusBadge from '../../components/ui/StatusBadge';
import EmptyState from '../../components/ui/EmptyState';
import { C } from '../../styles/ng';
import { Package } from 'lucide-react';
import toast from 'react-hot-toast';

const TABS = ['all', 'pending', 'confirmed', 'preparing', 'out for delivery', 'delivered', 'cancelled'];

const TRACK_STEPS = ['Placed', 'Confirmed', 'Preparing', 'Dispatched', 'Delivered'];
const STATUS_TO_STEP = {
  pending:          0,
  confirmed:        1,
  preparing:        2,
  'out for delivery': 3,
  dispatched:       3,
  delivered:        4,
};

function TrackBar({ current }) {
  return (
    <div style={{ marginTop: 16 }}>
      <p style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
        letterSpacing: '.07em', color: C.muted, marginBottom: 12 }}>
        Order Tracking
      </p>
      <div style={{ display: 'flex', alignItems: 'flex-start' }}>
        {TRACK_STEPS.map((s, i) => (
          <React.Fragment key={s}>
            <div style={{ display: 'flex', flexDirection: 'column',
              alignItems: 'center', flex: 1 }}>
              <div style={{
                width: 14, height: 14, borderRadius: '50%', marginBottom: 6,
                background: i <= current ? '#4E8C55' : '#E8E7DF',
                border: i <= current ? '2px solid #4E8C55' : '2px solid #E8E7DF',
                boxShadow: i === current ? '0 0 0 3px rgba(78,140,85,.2)' : 'none',
              }} />
              <span style={{
                fontSize: 10, textAlign: 'center', lineHeight: 1.3,
                color: i <= current ? C.green : C.muted,
                fontWeight: i <= current ? 600 : 400,
              }}>{s}</span>
            </div>
            {i < TRACK_STEPS.length - 1 && (
              <div style={{
                height: 2, flex: 1, marginTop: 6,
                background: i < current ? C.green : '#E8E7DF',
                borderRadius: 2,
              }} />
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

export default function BuyerOrders() {
  const [orders,   setOrders]   = useState([]);
  const [tab,      setTab]      = useState('all');
  const [loading,  setLoading]  = useState(true);
  const [expanded, setExpanded] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = tab !== 'all' ? `?status=${tab}` : '';
      const { data } = await api.get(`/orders${params}`);
      setOrders(data.data ?? data ?? []);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => { load(); }, [load]);

  async function cancelOrder(id) {
    try {
      await api.patch(`/orders/${id}`, { status: 'cancelled' });
      toast.success('Order cancelled.');
      load();
    } catch {
      toast.error('Failed to cancel.');
    }
  }

  return (
    <div style={{ padding: '32px 36px' }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,700;0,9..144,900&family=DM+Sans:wght@400;500;600&display=swap');`}</style>

      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: "'Fraunces',serif", fontSize: 28, fontWeight: 700,
          color: C.text, letterSpacing: '-.03em', marginBottom: 4 }}>My Orders</h1>
        <p style={{ fontSize: 14, color: C.muted }}>Track your purchases from local farmers</p>
      </div>

      {/* Tab bar */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 24 }}>
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding: '6px 16px', borderRadius: 100, border: 'none',
            fontFamily: 'inherit', fontSize: 13, fontWeight: 600, cursor: 'pointer',
            textTransform: 'capitalize',
            background: tab === t ? C.dark : C.cream2,
            color: tab === t ? C.gold : C.muted,
            transition: 'background .15s',
          }}>{t}</button>
        ))}
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[...Array(3)].map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 90, borderRadius: 14 }} />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <SectionCard>
          <EmptyState
            icon={<Package size={22} color={C.muted} />}
            title={`No ${tab !== 'all' ? tab : ''} orders yet`.trim()}
            sub="Orders you place will appear here with real-time tracking"
          />
        </SectionCard>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {orders.map(o => (
            <SectionCard key={o.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between',
                alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  {/* Farmer avatar */}
                  <div style={{ width: 44, height: 44, borderRadius: '50%',
                    background: '#FEF9C3', display: 'flex', alignItems: 'center',
                    justifyContent: 'center', fontFamily: "'Fraunces',serif",
                    fontSize: 16, fontWeight: 700, color: '#92400E' }}>
                    {(o.farmer?.full_name ?? o.profiles?.full_name ?? 'F').charAt(0)}
                  </div>
                  <div>
                    <p style={{ fontWeight: 600, fontSize: 14, color: C.text }}>
                      {o.farmer?.full_name ?? o.profiles?.full_name ?? 'Farmer'}
                    </p>
                    <p style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>
                      📍 {o.farmer?.barangay ?? o.profiles?.barangay} ·{' '}
                      {new Date(o.created_at).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}
                    </p>
                    <p style={{ fontSize: 11, color: C.muted }}>
                      #{o.id?.slice(0, 8).toUpperCase()}
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <StatusBadge status={o.status} />
                  <span style={{ fontFamily: "'Fraunces',serif", fontSize: 18,
                    fontWeight: 700, color: C.green }}>
                    ₱{(o.total_amount ?? o.total_price ?? 0).toLocaleString()}
                  </span>
                  {o.status === 'pending' && (
                    <button onClick={() => cancelOrder(o.id)} style={{
                      padding: '5px 12px', borderRadius: 8, border: `1px solid ${C.err}`,
                      background: 'transparent', color: C.err, fontFamily: 'inherit',
                      fontSize: 12, fontWeight: 600, cursor: 'pointer',
                    }}>Cancel</button>
                  )}
                  <button onClick={() => setExpanded(expanded === o.id ? null : o.id)} style={{
                    padding: '5px 12px', borderRadius: 8, border: `1px solid ${C.border}`,
                    background: 'transparent', color: C.muted, fontFamily: 'inherit',
                    fontSize: 12, fontWeight: 600, cursor: 'pointer',
                  }}>
                    {expanded === o.id ? 'Hide' : 'Details'}
                  </button>
                </div>
              </div>

              {/* Expanded order items */}
              {expanded === o.id && o.order_items && (
                <div style={{ marginTop: 14, paddingTop: 14, borderTop: `1px solid ${C.border}` }}>
                  {o.order_items.map((item, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between',
                      padding: '7px 0', borderBottom: `1px solid ${C.cream2}` }}>
                      <span style={{ fontSize: 13 }}>
                        {item.quantity} {item.products?.unit} × {item.products?.name}
                      </span>
                      <span style={{ fontWeight: 600, fontSize: 13 }}>
                        ₱{item.subtotal?.toLocaleString()}
                      </span>
                    </div>
                  ))}
                  {o.notes && (
                    <p style={{ marginTop: 10, fontSize: 12, color: C.muted, fontStyle: 'italic' }}>
                      💬 "{o.notes}"
                    </p>
                  )}
                </div>
              )}

              {/* Tracking bar */}
              <TrackBar current={STATUS_TO_STEP[o.status] ?? 0} />
            </SectionCard>
          ))}
        </div>
      )}
    </div>
  );
}