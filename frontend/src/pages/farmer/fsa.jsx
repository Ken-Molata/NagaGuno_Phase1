import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import SectionCard from '../../components/ui/SectionCard';
import StatusBadge from '../../components/ui/StatusBadge';
import EmptyState from '../../components/ui/EmptyState';
import { C, btnPrimary, btnOutline } from '../../styles/ng';
import { FileText, CheckCircle, XCircle, Clock, Info } from 'lucide-react';

const TABS = ['all', 'pending', 'active', 'fulfilled', 'cancelled'];

// ─── Proof Review Panel (Farmer-side) ────────────────────────────────────────
// Shown when buyer has uploaded payment proof.
// Farmer verifies manually (checks GCash / cash) then confirms or rejects.
function ProofReviewPanel({ agreement, onAction }) {
  const [acting, setActing] = useState(false);

  async function handleConfirm() {
    setActing(true);
    try {
      await api.patch(`/agreements/${agreement.id}`, {
        proof_status: 'verified',
        status:       'active',
      });
      toast.success('Agreement confirmed! Payment verified ✅');
      onAction?.();
    } catch {
      toast.error('Failed to confirm agreement.');
    } finally {
      setActing(false);
    }
  }

  async function handleReject() {
    setActing(true);
    try {
      await api.patch(`/agreements/${agreement.id}/proof`, {
        proof_status: 'rejected',
      });
      toast.success('Proof rejected. Buyer will be notified to re-upload.');
      onAction?.();
    } catch {
      toast.error('Failed to reject proof.');
    } finally {
      setActing(false);
    }
  }

  return (
    <div style={{ marginTop: 14, padding: 14, background: '#FEFCE8',
      borderRadius: 10, border: '1px solid #FDE68A' }}>

      <p style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
        letterSpacing: '.07em', color: '#92400E', marginBottom: 10 }}>
        📎 Payment Proof Received
      </p>

      {/* Info */}
      <div style={{ display: 'flex', gap: 8, padding: '8px 12px',
        background: 'rgba(212,144,10,.08)', borderRadius: 8,
        border: '1px solid rgba(212,144,10,.2)', marginBottom: 12 }}>
        <Info size={14} color={C.amber ?? '#D4900A'} style={{ flexShrink: 0, marginTop: 1 }} />
        <p style={{ fontSize: 12, color: '#78350F', lineHeight: 1.6 }}>
          Verify the payment manually (check your GCash or receive cash) before confirming.
          Once confirmed, proof is stored permanently as a history record.
        </p>
      </div>

      {/* Proof thumbnail + meta */}
      {agreement.payment_proof_url && (
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 12 }}>
          <img src={agreement.payment_proof_url} alt="proof"
            style={{ width: 120, height: 80, objectFit: 'cover',
              borderRadius: 8, border: `1px solid ${C.border}` }} />
          <div>
            <p style={{ fontSize: 12, fontWeight: 600, color: C.text, marginBottom: 4 }}>
              Uploaded by buyer
            </p>
            {agreement.proof_uploaded_at && (
              <p style={{ fontSize: 11, color: C.muted }}>
                🕐 {new Date(agreement.proof_uploaded_at).toLocaleString('en-PH', {
                  month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                })}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Action buttons */}
      <div style={{ display: 'flex', gap: 10 }}>
        <button onClick={handleConfirm} disabled={acting}
          style={{ ...btnPrimary, fontSize: 13, borderRadius: 9, padding: '8px 18px',
            opacity: acting ? .6 : 1, display: 'flex', alignItems: 'center', gap: 6 }}>
          <CheckCircle size={14} /> Confirm Agreement
        </button>
        <button onClick={handleReject} disabled={acting} style={{
          ...btnOutline, fontSize: 13, padding: '8px 16px',
          color: '#DC2626', borderColor: '#DC2626',
          opacity: acting ? .6 : 1, display: 'flex', alignItems: 'center', gap: 6,
        }}>
          <XCircle size={14} /> Reject Proof
        </button>
      </div>
    </div>
  );
}

// ─── Fulfilled Banner ─────────────────────────────────────────────────────────
function FulfilledBanner() {
  return (
    <div style={{ marginTop: 12, padding: '10px 14px',
      background: '#DCFCE7', borderRadius: 10,
      border: '1px solid #86EFAC', display: 'flex', alignItems: 'center', gap: 8 }}>
      <CheckCircle size={16} color="#166534" />
      <p style={{ fontSize: 13, color: '#166534', fontWeight: 600 }}>
        Payment verified · Proof stored in agreement history
      </p>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function FarmerSmartAgreements() {
  const [agreements, setAgreements] = useState([]);
  const [tab,        setTab]        = useState('all');
  const [loading,    setLoading]    = useState(true);
  const [expanded,   setExpanded]   = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = tab !== 'all' ? `?status=${tab}&role=farmer` : '?role=farmer';
      const { data } = await api.get(`/agreements${params}`);
      setAgreements(data.data ?? data ?? []);
    } catch {
      setAgreements([]);
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => { load(); }, [load]);

  async function markFulfilled(id) {
    try {
      await api.patch(`/agreements/${id}`, { status: 'fulfilled' });
      toast.success('Agreement marked as fulfilled ✅');
      load();
    } catch {
      toast.error('Failed to update agreement.');
    }
  }

  return (
    <div style={{ padding: '32px 36px' }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,700;0,9..144,900&family=DM+Sans:wght@400;500;600&display=swap');`}</style>

      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: "'Fraunces',serif", fontSize: 28, fontWeight: 700,
          color: C.text, letterSpacing: '-.03em', marginBottom: 4 }}>
          Smart Agreements
        </h1>
        <p style={{ fontSize: 14, color: C.muted }}>
          Pre-order commitments from buyers — verify payment proof to confirm
        </p>
      </div>

      {/* Tabs */}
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

      {/* Content */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[...Array(3)].map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 110, borderRadius: 14 }} />
          ))}
        </div>
      ) : agreements.length === 0 ? (
        <SectionCard>
          <EmptyState
            icon={<FileText size={22} color={C.muted} />}
            title={`No ${tab !== 'all' ? tab : ''} agreements yet`.trim()}
            sub="Agreements created by buyers for your produce will appear here"
          />
        </SectionCard>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {agreements.map(a => {
            const buyerName  = a.buyer_name   ?? 'Buyer';
            const product    = a.product_name ?? 'Product';
            const unit       = a.unit         ?? '';
            const total      = a.total_amount ?? 0;
            const delivery   = a.delivery_date
              ? new Date(a.delivery_date).toLocaleDateString('en-PH', {
                  month: 'short', day: 'numeric', year: 'numeric'
                })
              : 'TBD';

            const hasProof   = !!a.payment_proof_url;
            const proofStatus = a.proof_status; // 'pending' | 'verified' | 'rejected' | undefined

            return (
              <SectionCard key={a.id}>
                {/* Top row */}
                <div style={{ display: 'flex', justifyContent: 'space-between',
                  alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>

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
                      <p style={{ fontSize: 12, color: C.muted }}>
                        {product} · {a.quantity} {unit} · 📅 {delivery}
                      </p>
                      <p style={{ fontSize: 11, color: C.muted }}>
                        #{a.id?.slice(0, 8).toUpperCase()}
                      </p>
                    </div>
                  </div>

                  {/* Price + status */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ textAlign: 'right' }}>
                      <p style={{ fontFamily: "'Fraunces',serif", fontSize: 18,
                        fontWeight: 700, color: C.green }}>
                        ₱{total.toLocaleString()}
                      </p>
                      {a.price_per_unit && (
                        <p style={{ fontSize: 12, color: C.muted }}>
                          ₱{a.price_per_unit} / {unit}
                        </p>
                      )}
                    </div>
                    <StatusBadge status={a.status} />
                  </div>
                </div>

                {/* ── State-driven panels ── */}

                {/* PENDING + no proof: waiting for buyer */}
                {a.status === 'pending' && !hasProof && (
                  <div style={{ marginTop: 12, padding: '10px 14px',
                    background: C.cream2, borderRadius: 10,
                    border: `1px solid ${C.border}`, display: 'flex',
                    alignItems: 'center', gap: 8 }}>
                    <Clock size={15} color={C.muted} />
                    <p style={{ fontSize: 13, color: C.muted }}>
                      Waiting for buyer to upload payment proof…
                    </p>
                  </div>
                )}

                {/* PENDING + proof uploaded: review panel */}
                {a.status === 'pending' && hasProof && proofStatus !== 'verified' && (
                  <ProofReviewPanel agreement={a} onAction={load} />
                )}

                {/* ACTIVE: confirmed, in-progress */}
                {a.status === 'active' && (
                  <div style={{ marginTop: 12, padding: '10px 14px',
                    background: '#DCFCE7', borderRadius: 10,
                    border: '1px solid #86EFAC', display: 'flex',
                    alignItems: 'center', gap: 8 }}>
                    <CheckCircle size={15} color="#166534" />
                    <p style={{ fontSize: 13, color: '#166534', fontWeight: 600 }}>
                      Agreement active — prepare and deliver by {delivery}
                    </p>
                  </div>
                )}

                {/* FULFILLED: history record */}
                {a.status === 'fulfilled' && <FulfilledBanner />}

                {/* Expanded notes */}
                {expanded === a.id && a.notes && (
                  <div style={{ marginTop: 12, paddingTop: 12,
                    borderTop: `1px solid ${C.border}` }}>
                    <p style={{ fontSize: 12, color: C.muted, fontStyle: 'italic' }}>
                      💬 "{a.notes}"
                    </p>
                    {a.buyer?.phone && (
                      <p style={{ fontSize: 12, color: C.muted, marginTop: 6 }}>
                        📞 {a.buyer.phone}
                      </p>
                    )}
                  </div>
                )}

                {/* Action row */}
                <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
                  {/* Mark fulfilled when active */}
                  {a.status === 'active' && (
                    <button onClick={() => markFulfilled(a.id)}
                      style={{ ...btnPrimary, fontSize: 13, borderRadius: 9, padding: '8px 18px' }}>
                      ✅ Mark as Fulfilled
                    </button>
                  )}
                  {/* View details / notes */}
                  {a.notes && (
                    <button
                      onClick={() => setExpanded(expanded === a.id ? null : a.id)}
                      style={{ ...btnOutline, fontSize: 13, padding: '8px 16px' }}>
                      {expanded === a.id ? 'Hide Notes' : 'View Notes'}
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