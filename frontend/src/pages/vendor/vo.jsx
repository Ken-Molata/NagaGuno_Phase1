import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import SectionCard from '../../components/ui/SectionCard';
import StatusBadge from '../../components/ui/StatusBadge';
import EmptyState from '../../components/ui/EmptyState';
import { C, btnPrimary, btnOutline } from '../../styles/ng';
import { Package, CheckCircle, XCircle, Info } from 'lucide-react';

const TABS = ['all', 'pending', 'confirmed', 'preparing', 'dispatched', 'delivered', 'cancelled'];
const DIRECTION_TABS = ['sales', 'sourcing'];

const NEXT_STATUS = {
  pending:    'confirmed',
  confirmed:  'preparing',
  preparing:  'dispatched',
  dispatched: 'delivered',
};
const NEXT_LABEL = {
  pending:    '✓ Confirm Order',
  confirmed:  '→ Mark Preparing',
  preparing:  '🚚 Mark Dispatched',
  dispatched: '✅ Mark Delivered',
};

// ─── Order Tracking Bar ───────────────────────────────────────
const TRACK_STEPS = ['Placed', 'Confirmed', 'Preparing', 'Dispatched', 'Delivered'];
const STEP_KEY    = ['pending', 'confirmed', 'preparing', 'dispatched', 'delivered'];

function TrackBar({ status }) {
  const current = STEP_KEY.indexOf(status);
  return (
    <div style={{ marginTop: 16 }}>
      <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase',
        letterSpacing: '.07em', color: C.muted, marginBottom: 10 }}>
        Order Status
      </p>
      <div style={{ display: 'flex', alignItems: 'flex-start' }}>
        {TRACK_STEPS.map((s, i) => (
          <React.Fragment key={s}>
            <div style={{ display: 'flex', flexDirection: 'column',
              alignItems: 'center', flex: 1 }}>
              <div style={{
                width: 13, height: 13, borderRadius: '50%', marginBottom: 5,
                background: i <= current ? C.green : '#E8E7DF',
                border: `2px solid ${i <= current ? C.green : '#E8E7DF'}`,
                boxShadow: i === current ? '0 0 0 3px rgba(78,140,85,.2)' : 'none',
              }} />
              <span style={{
                fontSize: 10, textAlign: 'center', lineHeight: 1.3,
                color: i <= current ? C.green : C.muted,
                fontWeight: i <= current ? 700 : 400,
              }}>{s}</span>
            </div>
            {i < TRACK_STEPS.length - 1 && (
              <div style={{
                height: 2, flex: 1, marginTop: 5,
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

// ─── Payment Proof Panel (sales direction — buyer uploaded) ───
function PaymentProofPanel({ proof, onConfirm, onReject }) {
  return (
    <div style={{ marginTop: 14, padding: 14, background: C.cream2,
      borderRadius: 10, border: `1px solid ${C.border}` }}>
      <p style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
        letterSpacing: '.07em', color: C.muted, marginBottom: 10 }}>
        Payment Proof from Buyer
      </p>
      <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <img src={proof.url} alt="payment proof"
          style={{ width: 130, height: 90, objectFit: 'cover',
            borderRadius: 8, border: `1px solid ${C.border}`, flexShrink: 0 }} />
        <div style={{ flex: 1 }}>
          <p style={{ fontSize: 12, color: C.muted, marginBottom: 8 }}>
            Uploaded: {new Date(proof.uploaded_at).toLocaleString('en-PH', {
              month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
            })}
          </p>
          <div style={{ display: 'flex', gap: 7, padding: '8px 12px',
            background: 'rgba(212,144,10,.07)', borderRadius: 8,
            border: '1px solid rgba(212,144,10,.2)', marginBottom: 12 }}>
            <Info size={13} color="#D4900A" style={{ flexShrink: 0, marginTop: 1 }} />
            <p style={{ fontSize: 12, color: '#7A4F00', lineHeight: 1.6 }}>
              Verify this payment manually (GCash / Cash) before confirming.
              Confirming is <strong>permanent</strong> and activates the agreement.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button onClick={onConfirm}
              style={{ ...btnPrimary, fontSize: 13, borderRadius: 9, padding: '7px 14px',
                display: 'flex', alignItems: 'center', gap: 6 }}>
              <CheckCircle size={14} /> Confirm Payment
            </button>
            <button onClick={onReject} style={{
              display: 'flex', alignItems: 'center', gap: 6,
              fontSize: 13, padding: '7px 14px', borderRadius: 9,
              background: '#FEE2E2', color: '#991B1B', border: 'none',
              fontFamily: 'inherit', fontWeight: 600, cursor: 'pointer',
            }}>
              <XCircle size={14} /> Reject / Request New
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Inline Cancel Confirmation Dialog ────────────────────────
function CancelDialog({ onConfirm, onCancel }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 999 }}>
      <div style={{ background: '#fff', borderRadius: 16, padding: '28px 32px',
        maxWidth: 400, width: '90%', boxShadow: '0 8px 40px rgba(0,0,0,.15)' }}>
        <h3 style={{ fontFamily: "'Fraunces',serif", fontSize: 20, fontWeight: 700,
          color: C.text, marginBottom: 10 }}>Cancel this order?</h3>
        <p style={{ fontSize: 14, color: C.muted, marginBottom: 24 }}>
          This action cannot be undone. The farmer will be notified.
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button onClick={onCancel} style={{
            ...btnOutline, fontSize: 13, padding: '8px 18px', borderRadius: 10,
          }}>Go Back</button>
          <button onClick={onConfirm} style={{
            fontSize: 13, padding: '8px 18px', borderRadius: 10, border: 'none',
            background: '#DC2626', color: '#fff', fontFamily: 'inherit',
            fontWeight: 700, cursor: 'pointer',
          }}>Yes, Cancel</button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────
export default function VendorOrders() {
  const [orders,    setOrders]    = useState([]);
  const [tab,       setTab]       = useState('all');
  const [direction, setDirection] = useState('sales');
  const [loading,   setLoading]   = useState(true);
  const [expanded,  setExpanded]  = useState(null);
  const [cancelId,  setCancelId]  = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('role', direction === 'sales' ? 'vendor_seller' : 'vendor_buyer');
      if (tab !== 'all') params.set('status', tab);
      const { data } = await api.get(`/orders?${params}`);
      setOrders(data.data ?? data ?? []);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [tab, direction]);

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

  async function cancelOrder(id) {
    try {
      await api.patch(`/orders/${id}`, { status: 'cancelled' });
      toast.success('Order cancelled.');
      load();
    } catch {
      toast.error('Failed to cancel order.');
    } finally {
      setCancelId(null);
    }
  }

  async function confirmProof(orderId) {
    try {
      await api.patch(`/orders/${orderId}`, { proof_status: 'verified', status: 'confirmed' });
      toast.success('Payment confirmed. Agreement activated. ✅');
      load();
    } catch {
      toast.error('Failed to confirm payment.');
    }
  }

  async function rejectProof(orderId) {
    try {
      await api.patch(`/orders/${orderId}`, { proof_status: 'rejected' });
      toast.success('Proof rejected. Buyer has been notified.');
      load();
    } catch {
      toast.error('Failed to reject proof.');
    }
  }

  return (
    <div style={{ padding: '32px 36px' }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,700;0,9..144,900&family=DM+Sans:wght@400;500;600&display=swap');`}</style>

      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: "'Fraunces',serif", fontSize: 28, fontWeight: 700,
          color: C.text, letterSpacing: '-.03em', marginBottom: 4 }}>Orders</h1>
        <p style={{ fontSize: 14, color: C.muted }}>
          Manage your sales to buyers and sourcing from farmers
        </p>
      </div>

      {/* Direction toggle */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {DIRECTION_TABS.map(d => (
          <button key={d} onClick={() => setDirection(d)} style={{
            padding: '7px 20px', borderRadius: 100, border: 'none',
            fontFamily: 'inherit', fontSize: 13, fontWeight: 700, cursor: 'pointer',
            background: direction === d ? '#1E2410' : C.cream2,
            color: direction === d ? '#F5C65A' : C.muted,
            transition: 'background .15s',
          }}>
            {d === 'sales' ? '🛒 Sales (to Buyers)' : '🌾 Sourcing (from Farmers)'}
          </button>
        ))}
      </div>

      {/* Status tabs */}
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

      {/* Loading */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[...Array(3)].map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 90, borderRadius: 14 }} />
          ))}
        </div>

      /* Empty */
      ) : orders.length === 0 ? (
        <SectionCard>
          <EmptyState
            icon={<Package size={22} color={C.muted} />}
            title={`No ${tab !== 'all' ? tab : ''} ${direction} orders`.trim()}
            sub={direction === 'sales'
              ? 'Orders from buyers for your listings will appear here'
              : 'Your sourcing orders from farmers will appear here'}
          />
        </SectionCard>

      /* List */
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {orders.map(o => {
            const counterpart = direction === 'sales'
              ? (o.buyer?.full_name   ?? o.profiles?.full_name ?? 'Buyer')
              : (o.farmer?.full_name  ?? o.profiles?.full_name ?? 'Farmer');
            const counterpartLoc = direction === 'sales'
              ? (o.buyer?.barangay   ?? o.profiles?.barangay  ?? '')
              : (o.farmer?.barangay  ?? o.profiles?.barangay  ?? '');
            const nextStep = NEXT_STATUS[o.status];

            return (
              <SectionCard key={o.id}>

                {/* Header row */}
                <div style={{ display: 'flex', justifyContent: 'space-between',
                  alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>

                  {/* Counterpart info */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 44, height: 44, borderRadius: '50%',
                      background: direction === 'sales' ? '#DCFCE7' : '#FEF9C3',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontFamily: "'Fraunces',serif", fontSize: 16, fontWeight: 700,
                      color: direction === 'sales' ? '#166534' : '#92400E' }}>
                      {counterpart.charAt(0)}
                    </div>
                    <div>
                      <p style={{ fontWeight: 600, fontSize: 14, color: C.text }}>
                        {counterpart}
                      </p>
                      <p style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>
                        {counterpartLoc && `📍 ${counterpartLoc} · `}
                        {new Date(o.created_at).toLocaleDateString('en-PH', {
                          month: 'short', day: 'numeric',
                        })}
                      </p>
                      <p style={{ fontSize: 11, color: C.muted }}>
                        #{o.id?.slice(0, 8).toUpperCase()}
                      </p>
                    </div>
                  </div>

                  {/* Status + actions */}
                  <div style={{ display: 'flex', alignItems: 'center',
                    gap: 10, flexWrap: 'wrap' }}>
                    <StatusBadge status={o.status} />
                    <span style={{ fontFamily: "'Fraunces',serif", fontSize: 18,
                      fontWeight: 700, color: C.green }}>
                      ₱{(o.total_amount ?? o.total_price ?? 0).toLocaleString()}
                    </span>

                    {/* Sales: advance status */}
                    {direction === 'sales' && nextStep && (
                      <button onClick={() => advanceStatus(o)}
                        style={{ ...btnPrimary, fontSize: 13, borderRadius: 9,
                          padding: '6px 14px' }}>
                        {NEXT_LABEL[o.status]}
                      </button>
                    )}

                    {/* Sourcing: cancel if pending */}
                    {direction === 'sourcing' && o.status === 'pending' && (
                      <button onClick={() => setCancelId(o.id)} style={{
                        padding: '5px 12px', borderRadius: 8,
                        border: `1px solid ${C.err}`, background: 'transparent',
                        color: C.err, fontFamily: 'inherit',
                        fontSize: 12, fontWeight: 600, cursor: 'pointer',
                      }}>Cancel</button>
                    )}

                    <button onClick={() => setExpanded(expanded === o.id ? null : o.id)}
                      style={{ padding: '5px 12px', borderRadius: 8,
                        border: `1px solid ${C.border}`, background: 'transparent',
                        color: C.muted, fontFamily: 'inherit',
                        fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                      {expanded === o.id ? 'Hide' : 'Details'}
                    </button>
                  </div>
                </div>

                {/* Payment proof panel (sales only) */}
                {direction === 'sales' && o.payment_proof_url && (
                  <PaymentProofPanel
                    proof={{ url: o.payment_proof_url, uploaded_at: o.proof_uploaded_at }}
                    onConfirm={() => confirmProof(o.id)}
                    onReject={() => rejectProof(o.id)}
                  />
                )}

                {/* Expanded details */}
                {expanded === o.id && (
                  <div style={{ marginTop: 14, paddingTop: 14,
                    borderTop: `1px solid ${C.border}` }}>

                    {/* Order items with thumbnail */}
                    {o.order_items?.map((item, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between',
                        alignItems: 'center', padding: '7px 0',
                        borderBottom: `1px solid ${C.cream2}` }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{ width: 34, height: 34, borderRadius: 8,
                            background: 'var(--g50)', display: 'flex',
                            alignItems: 'center', justifyContent: 'center',
                            fontSize: 16, overflow: 'hidden', flexShrink: 0 }}>
                            {item.products?.image_url
                              ? <img src={item.products.image_url} alt=""
                                  style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              : '🌿'}
                          </div>
                          <span style={{ fontSize: 13 }}>
                            {item.quantity} {item.products?.unit} × {item.products?.name}
                          </span>
                        </div>
                        <span style={{ fontWeight: 600, fontSize: 13 }}>
                          ₱{item.subtotal?.toLocaleString()}
                        </span>
                      </div>
                    ))}

                    {o.notes && (
                      <p style={{ marginTop: 10, fontSize: 12,
                        color: C.muted, fontStyle: 'italic' }}>
                        💬 "{o.notes}"
                      </p>
                    )}

                    {/* Tracking bar */}
                    <TrackBar status={o.status} />
                  </div>
                )}
              </SectionCard>
            );
          })}
        </div>
      )}

      {/* Cancel confirmation dialog */}
      {cancelId && (
        <CancelDialog
          onConfirm={() => cancelOrder(cancelId)}
          onCancel={() => setCancelId(null)}
        />
      )}
    </div>
  );
}