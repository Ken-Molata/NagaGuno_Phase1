import React, { useState, useEffect, useRef, useCallback } from 'react';
import { api } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import SectionCard from '../../components/ui/SectionCard';
import StatusBadge from '../../components/ui/StatusBadge';
import EmptyState from '../../components/ui/EmptyState';
import { C, btnPrimary, btnOutline } from '../../styles/ng';
import { FileText, Upload, X, Info, Plus } from 'lucide-react';

const TABS  = ['all', 'pending', 'active', 'fulfilled', 'cancelled'];
const UNITS = ['kg', 'bundle', 'piece', 'sack', 'tray', 'liter'];

// ─── Proof Uploader ───────────────────────────────────────────────────────────
function ProofUploader({ agreementId, onUploaded }) {
  const ref = useRef();
  const [file,      setFile]      = useState(null);
  const [preview,   setPreview]   = useState(null);
  const [uploading, setUploading] = useState(false);

  const handleFile = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    const reader = new FileReader();
    reader.onload = ev => setPreview(ev.target.result);
    reader.readAsDataURL(f);
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('proof', file);
      await api.post(`/agreements/${agreementId}/proof`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Payment proof uploaded! Awaiting farmer verification.');
      setPreview(null);
      setFile(null);
      onUploaded?.();
    } catch {
      toast.error('Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{ marginTop: 14, padding: 14, background: C.cream2,
      borderRadius: 10, border: `1px solid ${C.border}` }}>
      <p style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
        letterSpacing: '.07em', color: C.muted, marginBottom: 10 }}>
        Proof of Payment
      </p>
      <div style={{ display: 'flex', gap: 8, padding: '8px 12px',
        background: 'rgba(78,140,85,.06)', borderRadius: 8,
        border: '1px solid rgba(78,140,85,.15)', marginBottom: 12 }}>
        <Info size={14} color={C.green} style={{ flexShrink: 0, marginTop: 1 }} />
        <p style={{ fontSize: 12, color: '#2D5A34', lineHeight: 1.6 }}>
          Upload your GCash screenshot or payment photo. The farmer will verify
          manually before confirming. This proof is stored permanently as a record.
        </p>
      </div>
      {preview ? (
        <div style={{ position: 'relative', display: 'inline-block', marginBottom: 12 }}>
          <img src={preview} alt="proof"
            style={{ width: 140, height: 100, objectFit: 'cover',
              borderRadius: 8, border: `1px solid ${C.border}` }} />
          <button onClick={() => { setPreview(null); setFile(null); }} style={{
            position: 'absolute', top: -6, right: -6, width: 20, height: 20,
            borderRadius: '50%', background: C.err, color: '#fff',
            border: 'none', cursor: 'pointer', display: 'flex',
            alignItems: 'center', justifyContent: 'center',
          }}><X size={12} /></button>
        </div>
      ) : (
        <button onClick={() => ref.current.click()} style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '10px 16px', border: `1.5px dashed ${C.green}`,
          borderRadius: 10, background: 'rgba(78,140,85,.05)',
          color: C.green, fontWeight: 600, fontSize: 13,
          cursor: 'pointer', marginBottom: 12, fontFamily: 'inherit',
        }}>
          <Upload size={15} /> Upload Payment Screenshot
        </button>
      )}
      <input ref={ref} type="file" accept="image/*"
        style={{ display: 'none' }} onChange={handleFile} />
      {preview && (
        <button onClick={handleUpload} disabled={uploading}
          style={{ ...btnPrimary, fontSize: 13, borderRadius: 9, opacity: uploading ? .6 : 1 }}>
          {uploading ? 'Uploading…' : 'Submit Proof →'}
        </button>
      )}
    </div>
  );
}

// ─── Create Agreement Modal ───────────────────────────────────────────────────
function CreateAgreementModal({ onClose, onCreated }) {
  const [farmers,  setFarmers]  = useState([]);
  const [products, setProducts] = useState([]);
  const [saving,   setSaving]   = useState(false);
  const [form, setForm] = useState({
    seller_id:       '',
    product_id:      '',
    product_name:    '',
    quantity:        '',
    unit:            'kg',
    price_per_unit:  '',
    delivery_date:   '',
    delivery_address:'',
    notes:           '',
  });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  // Load marketplace products to pick from
  useEffect(() => {
    api.get('/marketplace/products')
      .then(({ data }) => {
        const prods = data.data ?? data ?? [];
        setProducts(prods);
        // Extract unique farmers
        const seen = new Set();
        const f = [];
        prods.forEach(p => {
          if (!seen.has(p.seller_id)) {
            seen.add(p.seller_id);
            f.push({ id: p.seller_id, name: p.seller_name, barangay: p.seller_barangay });
          }
        });
        setFarmers(f);
      })
      .catch(() => {});
  }, []);

  // When farmer changes, reset product selection
  function handleFarmerChange(sellerId) {
    set('seller_id', sellerId);
    set('product_id', '');
    set('product_name', '');
    set('price_per_unit', '');
    set('unit', 'kg');
  }

  // When product is selected, auto-fill price and unit
  function handleProductChange(productId) {
    const p = products.find(p => p.id === productId);
    if (p) {
      set('product_id',     p.id);
      set('product_name',   p.name);
      set('price_per_unit', p.price_per_unit);
      set('unit',           p.unit);
    } else {
      set('product_id',   '');
      set('product_name', productId); // manual entry
    }
  }

  const farmerProducts = products.filter(p => p.seller_id === form.seller_id);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.seller_id)     return toast.error('Please select a farmer.');
    if (!form.product_name)  return toast.error('Please select or enter a product.');
    if (!form.quantity)      return toast.error('Quantity is required.');
    if (!form.price_per_unit)return toast.error('Price is required.');

    setSaving(true);
    try {
      const { data } = await api.post('/agreements', {
        seller_id:        form.seller_id,
        product_id:       form.product_id || null,
        product_name:     form.product_name,
        quantity:         parseFloat(form.quantity),
        unit:             form.unit,
        price_per_unit:   parseFloat(form.price_per_unit),
        delivery_date:    form.delivery_date || null,
        delivery_address: form.delivery_address || null,
        notes:            form.notes || null,
      });
      if (data.success) {
        toast.success('Agreement created! Farmer will be notified. 🎉');
        onCreated?.();
        onClose();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create agreement.');
    } finally {
      setSaving(false);
    }
  }

  const inputSt = {
    width: '100%', padding: '10px 13px', boxSizing: 'border-box',
    border: `1.5px solid ${C.border}`, borderRadius: 10,
    fontSize: 14, fontFamily: 'inherit', background: '#fff',
    color: C.text, outline: 'none',
  };
  const labelSt = {
    display: 'block', fontSize: 11, fontWeight: 700,
    textTransform: 'uppercase', letterSpacing: '.06em',
    color: '#7E7D70', marginBottom: 6,
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000, padding: 16,
    }}>
      <div style={{
        background: '#fff', borderRadius: 18, padding: 28,
        width: '100%', maxWidth: 540, maxHeight: '90vh',
        overflowY: 'auto', position: 'relative',
        boxShadow: '0 24px 64px rgba(0,0,0,.18)',
      }}>
        <button onClick={onClose} style={{
          position: 'absolute', top: 16, right: 16, background: 'none',
          border: 'none', cursor: 'pointer', color: C.muted,
        }}><X size={20} /></button>

        <h2 style={{ fontFamily: "'Fraunces',serif", fontSize: 22, fontWeight: 700,
          color: C.text, marginBottom: 6 }}>
          📋 New Smart Agreement
        </h2>
        <p style={{ fontSize: 13, color: C.muted, marginBottom: 24 }}>
          Pre-order directly from a farmer with payment proof
        </p>

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>

            {/* Farmer select */}
            <div style={{ gridColumn: 'span 2' }}>
              <label style={labelSt}>Select Farmer *</label>
              <select value={form.seller_id} onChange={e => handleFarmerChange(e.target.value)}
                style={inputSt}>
                <option value="">— Choose a farmer —</option>
                {farmers.map(f => (
                  <option key={f.id} value={f.id}>
                    {f.name} {f.barangay ? `· ${f.barangay}` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Product select */}
            <div style={{ gridColumn: 'span 2' }}>
              <label style={labelSt}>Product *</label>
              {farmerProducts.length > 0 ? (
                <select value={form.product_id} onChange={e => handleProductChange(e.target.value)}
                  style={inputSt}>
                  <option value="">— Choose a product —</option>
                  {farmerProducts.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} — ₱{p.price_per_unit}/{p.unit}
                    </option>
                  ))}
                </select>
              ) : (
                <input value={form.product_name}
                  onChange={e => set('product_name', e.target.value)}
                  placeholder="e.g. Fresh Pechay"
                  style={inputSt} />
              )}
            </div>

            {/* Quantity + Unit */}
            <div>
              <label style={labelSt}>Quantity *</label>
              <input type="number" min="0.1" step="0.1"
                value={form.quantity} onChange={e => set('quantity', e.target.value)}
                placeholder="0" style={inputSt} />
            </div>

            <div>
              <label style={labelSt}>Unit *</label>
              <select value={form.unit} onChange={e => set('unit', e.target.value)} style={inputSt}>
                {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>

            {/* Price */}
            <div style={{ gridColumn: 'span 2' }}>
              <label style={labelSt}>Price per unit (₱) *</label>
              <input type="number" min="0" step="0.01"
                value={form.price_per_unit} onChange={e => set('price_per_unit', e.target.value)}
                placeholder="0.00" style={inputSt} />
              {form.quantity && form.price_per_unit && (
                <p style={{ fontSize: 12, color: C.green, marginTop: 6, fontWeight: 600 }}>
                  Total: ₱{(parseFloat(form.quantity) * parseFloat(form.price_per_unit)).toLocaleString()}
                </p>
              )}
            </div>

            {/* Delivery date */}
            <div>
              <label style={labelSt}>Delivery Date</label>
              <input type="date" value={form.delivery_date}
                onChange={e => set('delivery_date', e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                style={inputSt} />
            </div>

            {/* Delivery address */}
            <div>
              <label style={labelSt}>Delivery Address</label>
              <input value={form.delivery_address}
                onChange={e => set('delivery_address', e.target.value)}
                placeholder="e.g. Brgy. Triangulo"
                style={inputSt} />
            </div>

            {/* Notes */}
            <div style={{ gridColumn: 'span 2' }}>
              <label style={labelSt}>Notes <span style={{ color: C.muted, fontWeight: 400 }}>(optional)</span></label>
              <textarea value={form.notes} onChange={e => set('notes', e.target.value)}
                rows={3} placeholder="Special instructions, preferred variety, etc."
                style={{ ...inputSt, resize: 'vertical' }} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
            <button type="button" onClick={onClose} style={{
              flex: 1, padding: '11px', borderRadius: 10,
              border: `1.5px solid ${C.border}`, background: 'transparent',
              color: C.muted, fontFamily: 'inherit', fontSize: 14,
              fontWeight: 600, cursor: 'pointer',
            }}>Cancel</button>
            <button type="submit" disabled={saving} style={{
              ...btnPrimary, flex: 2, borderRadius: 10, opacity: saving ? .7 : 1,
            }}>
              {saving ? '⏳ Creating…' : '📋 Create Agreement'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function BuyerSmartAgreements() {
  
  const [agreements,  setAgreements]  = useState([]);
  const [tab,         setTab]         = useState('all');
  const [loading,     setLoading]     = useState(true);
  const [expanded,    setExpanded]    = useState(null);
  const [showCreate,  setShowCreate]  = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = tab !== 'all' ? `?status=${tab}` : '';
      const { data } = await api.get(`/agreements${params}`);
      setAgreements(data.data ?? data ?? []);
    } catch {
      setAgreements([]);
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => { load(); }, [load]);

  async function cancelAgreement(id) {
    try {
      await api.patch(`/agreements/${id}`, { status: 'cancelled' });
      toast.success('Agreement cancelled.');
      load();
    } catch {
      toast.error('Failed to cancel agreement.');
    }
  }

  return (
    <div style={{ padding: '32px 36px' }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,700;0,9..144,900&family=DM+Sans:wght@400;500;600&display=swap');`}</style>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between',
        alignItems: 'flex-start', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontFamily: "'Fraunces',serif", fontSize: 28, fontWeight: 700,
            color: C.text, letterSpacing: '-.03em', marginBottom: 4 }}>
            Smart Agreements
          </h1>
          <p style={{ fontSize: 14, color: C.muted }}>
            Pre-order commitments with secure payment proof
          </p>
        </div>
        <button onClick={() => setShowCreate(true)}
          style={{ ...btnPrimary, borderRadius: 10, display: 'flex',
            alignItems: 'center', gap: 6, padding: '10px 20px' }}>
          <Plus size={16} /> New Agreement
        </button>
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
            <div key={i} className="skeleton" style={{ height: 100, borderRadius: 14 }} />
          ))}
        </div>
      ) : agreements.length === 0 ? (
        <SectionCard>
          <EmptyState
            icon={<FileText size={22} color={C.muted} />}
            title={`No ${tab !== 'all' ? tab : ''} agreements yet`.trim()}
            sub="Create a smart agreement to pre-order directly from farmers"
            action={
              <button onClick={() => setShowCreate(true)}
                style={{ ...btnPrimary, fontSize: 13, borderRadius: 9 }}>
                + New Agreement
              </button>
            }
          />
        </SectionCard>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {agreements.map(a => {
            const farmerName = a.seller_name ?? a.farmer?.full_name ?? 'Farmer';
            const product    = a.product_name ?? a.product?.name   ?? 'Product';
            const unit       = a.unit         ?? a.product?.unit   ?? '';
            const total      = a.total_price  ?? a.total_amount    ?? 0;
            const delivery   = a.delivery_date
              ? new Date(a.delivery_date).toLocaleDateString('en-PH',
                  { month: 'short', day: 'numeric', year: 'numeric' })
              : 'TBD';

            return (
              <SectionCard key={a.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between',
                  alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>

                  {/* Farmer info */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 44, height: 44, borderRadius: '50%',
                      background: '#FEF9C3', display: 'flex', alignItems: 'center',
                      justifyContent: 'center', fontFamily: "'Fraunces',serif",
                      fontSize: 16, fontWeight: 700, color: '#92400E' }}>
                      {farmerName.charAt(0)}
                    </div>
                    <div>
                      <p style={{ fontWeight: 600, fontSize: 14, color: C.text }}>
                        {farmerName}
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
                        ₱{Number(total).toLocaleString()}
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

                {/* Proof uploader for pending/active */}
                {['pending', 'active'].includes(a.status) && (
                  <ProofUploader agreementId={a.id} onUploaded={load} />
                )}

                {/* Expanded notes */}
                {expanded === a.id && a.notes && (
                  <div style={{ marginTop: 12, paddingTop: 12,
                    borderTop: `1px solid ${C.border}` }}>
                    <p style={{ fontSize: 12, color: C.muted, fontStyle: 'italic' }}>
                      💬 "{a.notes}"
                    </p>
                  </div>
                )}

                {/* Action buttons */}
                <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
                  {a.status === 'pending' && (
                    <button onClick={() => cancelAgreement(a.id)} style={{
                      ...btnOutline, fontSize: 13, padding: '8px 16px',
                      color: C.err, borderColor: C.err,
                    }}>Cancel</button>
                  )}
                  {a.notes && (
                    <button onClick={() => setExpanded(expanded === a.id ? null : a.id)}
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

      {/* Create Agreement Modal */}
      {showCreate && (
        <CreateAgreementModal
          onClose={() => setShowCreate(false)}
          onCreated={load}
        />
      )}
    </div>
  );
}