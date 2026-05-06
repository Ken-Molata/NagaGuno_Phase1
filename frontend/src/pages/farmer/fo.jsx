import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import SectionCard from '../../components/ui/SectionCard';
import StatusBadge from '../../components/ui/StatusBadge';
import EmptyState from '../../components/ui/EmptyState';
import { C, btnPrimary } from '../../styles/ng';
import { Package } from 'lucide-react';

const TABS = ['all', 'pending', 'confirmed', 'preparing', 'dispatched', 'delivered', 'cancelled'];

const NEXT_STATUS = {
  pending:   'confirmed',
  confirmed: 'preparing',
  preparing: 'dispatched',
  dispatched: 'delivered',
};

const NEXT_LABEL = {
  pending:   '✓ Confirm Order',
  confirmed: '→ Mark Preparing',
  preparing: '🚚 Mark Dispatched',
  dispatched: '✅ Mark Delivered',
};

export default function FarmerOrders() {
  const [orders,   setOrders]   = useState([]);
  const [tab,      setTab]      = useState('all');
  const [loading,  setLoading]  = useState(true);
  const [expanded, setExpanded] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = tab !== 'all' ? `?status=${tab}&role=farmer` : '?role=farmer';
      const { data } = await api.get(`/orders${params}`);
      setOrders(data.data ?? data ?? []);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => { load(); }, [load]);

  async function advanceStatus(order) {
    const next = NEXT_STATUS[order.status];
    if (!next) return;
    try {
      await api.patch(`/orders/${order.id}`, { status: next });
      toast.success(`Order marked as ${next} ✅`);
      load();
    } catch {
      toast.error('Failed to update order.');
    }
  }

  return (
    <div style={{ padding: '32px 36px' }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,700;0,9..144,900&family=DM+Sans:wght@400;500;600&display=swap');`}</style>

      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: "'Fraunces',serif", fontSize: 28, fontWeight: 700,
          color: C.text, letterSpacing: '-.03em', marginBottom: 4 }}>Incoming Orders</h1>
        <p style={{ fontSize: 14, color: C.muted }}>
          Manage and update order status for your buyers
        </p>
      </div>

      {/* Tab bar */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 24 }}>
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding: '6px 16px', borderRadius: 100, border: 'none',
            fontFamily: 'inherit', fontSize: 13, fontWeight: 600,
            cursor: 'pointer', textTransform: 'capitalize',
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
            sub="Buyer orders will appear here for you to confirm"
          />
        </SectionCard>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {orders.map(o => {
            const nextStep = NEXT_STATUS[o.status];
            const buyerName = o.buyer?.full_name ?? o.profiles?.full_name ?? 'Buyer';
            const barangay  = o.buyer?.barangay  ?? o.profiles?.barangay  ?? '';

            return (
              <SectionCard key={o.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between',
                  alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>

                  {/* Buyer info */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 44, height: 44, borderRadius: '50%',
                      background: '#DCFCE7', display: 'flex', alignItems: 'center',
                      justifyContent: 'center', fontFamily: "'Fraunces',serif",
                      fontSize: 16, fontWeight: 700, color: '#166534' }}>
                      {buyerName.charAt(0)}
                    </div>
                    <div>
                      <p style={{ fontWeight: 600, fontSize: 14, color: C.text }}>
                        {buyerName}
                      </p>
                      <p style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>
                        {barangay && `📍 ${barangay} · `}
                        {new Date(o.created_at).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                      <p style={{ fontSize: 11, color: C.muted }}>
                        #{o.id?.slice(0, 8).toUpperCase()}
                      </p>
                    </div>
                  </div>

                  {/* Status + amount */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <StatusBadge status={o.status} />
                    <span style={{ fontFamily: "'Fraunces',serif", fontSize: 18,
                      fontWeight: 700, color: C.green }}>
                      ₱{(o.total_amount ?? o.total_price ?? 0).toLocaleString()}
                    </span>
                    <button
                      onClick={() => setExpanded(expanded === o.id ? null : o.id)}
                      style={{ padding: '5px 12px', borderRadius: 8,
                        border: `1px solid ${C.border}`, background: 'transparent',
                        color: C.muted, fontFamily: 'inherit', fontSize: 12,
                        fontWeight: 600, cursor: 'pointer' }}>
                      {expanded === o.id ? 'Hide' : 'Details'}
                    </button>
                  </div>
                </div>

                {/* Payment proof panel (if buyer uploaded) */}
                {o.payment_proof_url && (
                  <div style={{ marginTop: 12, padding: 12, background: C.cream2,
                    borderRadius: 10, border: `1px solid ${C.border}` }}>
                    <p style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
                      letterSpacing: '.06em', color: C.muted, marginBottom: 8 }}>
                      Payment Proof from Buyer
                    </p>
                    <img src={o.payment_proof_url} alt="proof"
                      style={{ width: 120, height: 80, objectFit: 'cover',
                        borderRadius: 8, border: `1px solid ${C.border}` }} />
                    <p style={{ fontSize: 12, color: C.muted, marginTop: 6 }}>
                      Verify manually (GCash / Cash) before confirming.
                    </p>
                  </div>
                )}

                {/* Expanded order items */}
                {expanded === o.id && o.order_items && (
                  <div style={{ marginTop: 12, paddingTop: 12, borderTop: `1px solid ${C.border}` }}>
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
                    {o.buyer?.phone && (
                      <p style={{ marginTop: 8, fontSize: 12, color: C.muted }}>
                        📞 {o.buyer.phone}
                      </p>
                    )}
                  </div>
                )}

                {/* Status action buttons */}
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
                  {nextStep && (
                    <button onClick={() => advanceStatus(o)}
                      style={{ ...btnPrimary, fontSize: 13, borderRadius: 9, padding: '8px 18px' }}>
                      {NEXT_LABEL[o.status]}
                    </button>
                  )}
                  {/* Confirm payment & agreement if proof exists and order is pending */}
                  {o.payment_proof_url && o.status === 'pending' && (
                    <button onClick={() => advanceStatus(o)}
                      style={{ ...btnPrimary, fontSize: 13, borderRadius: 9,
                        padding: '8px 18px', background: C.green }}>
                      ✓ Confirm Payment & Order
                    </button>
                  )}
                </div>
              </SectionCard>
            );
          })}
        </div>
      )}
    </div>
  );
}