import React, { useState, useEffect, useRef } from 'react';
import { api } from '../../context/AuthContext';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, Eye, EyeOff, Camera, X } from 'lucide-react';
import { C, btnPrimary } from '../../styles/ng';
import SectionCard from '../../components/ui/SectionCard';

const CATEGORIES = ['Vegetables', 'Fruits', 'Rice', 'Herbs', 'Root Crops', 'Legumes', 'Others'];
const UNITS      = ['kg', 'bundle', 'piece', 'sack', 'tray', 'liter'];

const CATEGORY_EMOJI = {
  Vegetables: '🥬', Fruits: '🍎', Rice: '🌾',
  Herbs: '🌿', 'Root Crops': '🥕', Legumes: '🫘', Others: '📦',
};

const STATUS_COLOR = {
  live:   { bg: '#DCFCE7', color: '#166534' },
  hidden: { bg: '#F3F4F6', color: '#6B7280' },
};

const emptyForm = {
  name: '', category: 'Vegetables', unit: 'kg',
  price_per_unit: '', stock_qty: '', description: '', barangay: '',
};

export default function VendorMyListings() {
  const { user } = useAuth();
  const imgRef   = useRef();

  const [products, setProducts] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [modal,    setModal]    = useState(null); // null | 'add' | 'edit'
  const [form,     setForm]     = useState(emptyForm);
  const [editId,   setEditId]   = useState(null);
  const [photo,    setPhoto]    = useState(null);   // File object
  const [preview,  setPreview]  = useState(null);   // base64 for preview
  const [saving,   setSaving]   = useState(false);
  const [deleting, setDeleting] = useState(null);   // product id being deleted
  const [filter,   setFilter]   = useState('all');  // all | live | hidden

  // ── Load products ────────────────────────────────────────
  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get('/products');
      if (data.success) setProducts(data.data);
    } catch {
      toast.error('Failed to load products.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  // ── Helpers ──────────────────────────────────────────────
  const upd = (k, v) => setForm(f => ({ ...f, [k]: v }));

  function openAdd() {
    setForm(emptyForm);
    setPhoto(null);
    setPreview(null);
    setEditId(null);
    setModal('add');
  }

  function openEdit(p) {
    setForm({
      name:           p.name,
      category:       p.category,
      unit:           p.unit,
      price_per_unit: p.price_per_unit,
      stock_qty:      p.stock_qty,
      description:    p.description || '',
      barangay:       p.barangay    || '',
    });
    setPhoto(null);
    setPreview(p.image_url || null);
    setEditId(p.id);
    setModal('edit');
  }

  function closeModal() {
    setModal(null);
    setPhoto(null);
    setPreview(null);
    setEditId(null);
  }

  function handlePhoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    setPhoto(file);
    const reader = new FileReader();
    reader.onload = ev => setPreview(ev.target.result);
    reader.readAsDataURL(file);
  }

  // ── Save (add or edit) ───────────────────────────────────
  async function save() {
    if (!form.name.trim() || !form.price_per_unit || !form.stock_qty) {
      toast.error('Name, price, and stock are required.');
      return;
    }
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => { if (v !== '') fd.append(k, v); });
      if (photo) fd.append('photo', photo);

      if (modal === 'add') {
        const { data } = await api.post('/products', fd);
        if (data.success) {
          toast.success('Product added! 🌱');
          closeModal();
          load();
        }
      } else {
        const { data } = await api.patch(`/products/${editId}`, fd);
        if (data.success) {
          toast.success('Product updated!');
          closeModal();
          load();
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  }

  // ── Toggle visibility ────────────────────────────────────
  async function toggle(id) {
    try {
      const { data } = await api.patch(`/products/${id}/toggle`);
      if (data.success) {
        toast.success(data.message);
        setProducts(ps => ps.map(p => p.id === id ? { ...p, status: data.data.status } : p));
      }
    } catch {
      toast.error('Failed to toggle product.');
    }
  }

  // ── Delete ───────────────────────────────────────────────
  async function del(id) {
    setDeleting(id);
    try {
      const { data } = await api.delete(`/products/${id}`);
      if (data.success) {
        toast.success('Product deleted.');
        setProducts(ps => ps.filter(p => p.id !== id));
      }
    } catch {
      toast.error('Failed to delete product.');
    } finally {
      setDeleting(null);
    }
  }

  // ── Filtered list ────────────────────────────────────────
  const displayed = filter === 'all' ? products : products.filter(p => p.status === filter);

  // ── Styles ───────────────────────────────────────────────
  const inputSt = {
    width: '100%', padding: '10px 13px', boxSizing: 'border-box',
    border: `1.5px solid ${C.border}`, borderRadius: 10,
    fontSize: 14, fontFamily: 'inherit', background: '#fff',
    color: C.text, outline: 'none',
  };

  return (
    <div style={{ padding: '32px 36px' }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,700;0,9..144,900&family=DM+Sans:wght@400;500;600&display=swap');`}</style>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontFamily: "'Fraunces',serif", fontSize: 28, fontWeight: 700,
            color: C.text, letterSpacing: '-.03em', marginBottom: 4 }}>My Listings</h1>
          <p style={{ fontSize: 14, color: C.muted }}>
            Manage your listings — visible to buyers on the marketplace
          </p>
        </div>
        <button onClick={openAdd} style={{
          ...btnPrimary, borderRadius: 10, display: 'flex',
          alignItems: 'center', gap: 6, padding: '10px 20px',
        }}>
          <Plus size={16} /> Add Listing
        </button>
      </div>

      {/* Filter tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        {['all', 'live', 'hidden'].map(f => (
          <button key={f} onClick={() => setFilter(f)} style={{
            padding: '6px 18px', borderRadius: 20, fontSize: 13, fontWeight: 600,
            border: 'none', cursor: 'pointer', fontFamily: 'inherit',
            background: filter === f ? C.green : '#F3F4F6',
            color: filter === f ? '#fff' : C.muted,
            textTransform: 'capitalize',
          }}>{f} {f === 'all' ? `(${products.length})` : `(${products.filter(p => p.status === f).length})`}</button>
        ))}
      </div>

      {/* Product grid */}
      {loading ? (
        <p style={{ color: C.muted, fontSize: 14 }}>Loading products…</p>
      ) : displayed.length === 0 ? (
        <SectionCard style={{ textAlign: 'center', padding: '48px 24px' }}>
          <p style={{ fontSize: 40, marginBottom: 12 }}>🌱</p>
          <p style={{ fontWeight: 700, color: C.text, marginBottom: 6 }}>No listings yet</p>
          <p style={{ fontSize: 13, color: C.muted, marginBottom: 20 }}>
            Add your first listing to start selling on the marketplace
          </p>
          <button onClick={openAdd} style={{ ...btnPrimary, borderRadius: 10 }}>
            + Add Product
          </button>
        </SectionCard>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 20 }}>
          {displayed.map(p => (
            <ProductCard
              key={p.id}
              product={p}
              onEdit={() => openEdit(p)}
              onToggle={() => toggle(p.id)}
              onDelete={() => del(p.id)}
              deleting={deleting === p.id}
            />
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      {modal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 20,
        }}>
          <div style={{
            background: '#fff', borderRadius: 16, width: '100%', maxWidth: 540,
            maxHeight: '90vh', overflowY: 'auto', padding: 32, position: 'relative',
          }}>
            <button onClick={closeModal} style={{
              position: 'absolute', top: 16, right: 16, background: 'none',
              border: 'none', cursor: 'pointer', color: C.muted,
            }}><X size={20} /></button>

            <h2 style={{ fontFamily: "'Fraunces',serif", fontSize: 22, fontWeight: 700,
              color: C.text, marginBottom: 24 }}>
              {modal === 'add' ? '🏪 Add New Listing' : '✏️ Edit Listing'}
            </h2>

            {/* Photo upload */}
            <div style={{ marginBottom: 20 }}>
              <label style={labelSt}>Product Photo</label>
              {preview ? (
                <div style={{ position: 'relative', display: 'inline-block' }}>
                  <img src={preview} alt="preview"
                    style={{ width: 120, height: 120, objectFit: 'cover',
                      borderRadius: 10, border: `1.5px solid ${C.border}` }} />
                  <button onClick={() => { setPhoto(null); setPreview(null); }} style={{
                    position: 'absolute', top: -8, right: -8,
                    background: '#ef4444', color: '#fff', border: 'none',
                    borderRadius: '50%', width: 22, height: 22,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer',
                  }}><X size={12} /></button>
                </div>
              ) : (
                <button onClick={() => imgRef.current.click()} style={{
                  width: 120, height: 120, border: `2px dashed ${C.border}`,
                  borderRadius: 10, background: '#F9F9F7', cursor: 'pointer',
                  display: 'flex', flexDirection: 'column', alignItems: 'center',
                  justifyContent: 'center', gap: 6, color: C.muted,
                  fontFamily: 'inherit',
                }}>
                  <Camera size={22} />
                  <span style={{ fontSize: 11, fontWeight: 600 }}>Add Photo</span>
                </button>
              )}
              <input ref={imgRef} type="file" accept="image/*"
                style={{ display: 'none' }} onChange={handlePhoto} />
            </div>

            {/* Fields grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
              <div style={{ gridColumn: 'span 2' }}>
                <label style={labelSt}>Product Name *</label>
                <input value={form.name} onChange={e => upd('name', e.target.value)}
                  placeholder="e.g. Fresh Pechay" style={inputSt} />
              </div>

              <div>
                <label style={labelSt}>Category *</label>
                <select value={form.category} onChange={e => upd('category', e.target.value)}
                  style={{ ...inputSt }}>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div>
                <label style={labelSt}>Unit *</label>
                <select value={form.unit} onChange={e => upd('unit', e.target.value)}
                  style={{ ...inputSt }}>
                  {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>

              <div>
                <label style={labelSt}>Price per unit (₱) *</label>
                <input type="number" min="0" step="0.01"
                  value={form.price_per_unit} onChange={e => upd('price_per_unit', e.target.value)}
                  placeholder="0.00" style={inputSt} />
              </div>

              <div>
                <label style={labelSt}>Available Stock *</label>
                <input type="number" min="0"
                  value={form.stock_qty} onChange={e => upd('stock_qty', e.target.value)}
                  placeholder="0" style={inputSt} />
              </div>

              <div style={{ gridColumn: 'span 2' }}>
                <label style={labelSt}>Barangay / Location</label>
                <input value={form.barangay} onChange={e => upd('barangay', e.target.value)}
                  placeholder="e.g. Triangulo" style={inputSt} />
              </div>

              <div style={{ gridColumn: 'span 2' }}>
                <label style={labelSt}>Description</label>
                <textarea value={form.description} onChange={e => upd('description', e.target.value)}
                  rows={3} placeholder="Describe your product — freshness, how it's grown, etc."
                  style={{ ...inputSt, resize: 'vertical' }} />
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
              <button onClick={closeModal} style={{
                flex: 1, padding: '11px', borderRadius: 10,
                border: `1.5px solid ${C.border}`, background: 'transparent',
                color: C.muted, fontFamily: 'inherit', fontSize: 14,
                fontWeight: 600, cursor: 'pointer',
              }}>Cancel</button>
              <button onClick={save} disabled={saving} style={{
                ...btnPrimary, flex: 2, borderRadius: 10,
                opacity: saving ? .7 : 1,
              }}>
                {saving ? '⏳ Saving…' : modal === 'add' ? '🏪 Add Listing' : '💾 Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Product Card ─────────────────────────────────────────────
function ProductCard({ product: p, onEdit, onToggle, onDelete, deleting }) {
  const [confirmDel, setConfirmDel] = useState(false);
  const st = STATUS_COLOR[p.status] || STATUS_COLOR.hidden;

  return (
    <div style={{
      background: '#fff', borderRadius: 14, border: `1.5px solid ${C.border}`,
      overflow: 'hidden', transition: 'box-shadow .2s',
      boxShadow: '0 1px 4px rgba(0,0,0,.06)',
    }}>
      {/* Image */}
      <div style={{
        height: 140, background: '#F9F9F7',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 52, position: 'relative',
      }}>
        {p.image_url
          ? <img src={p.image_url} alt={p.name}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : <span>{CATEGORY_EMOJI[p.category] || '📦'}</span>
        }
        {/* Status badge */}
        <span style={{
          position: 'absolute', top: 10, left: 10,
          background: st.bg, color: st.color,
          fontSize: 10, fontWeight: 700, padding: '3px 10px',
          borderRadius: 100, textTransform: 'uppercase', letterSpacing: '.05em',
        }}>
          {p.status === 'live' ? '● Live' : '○ Hidden'}
        </span>
      </div>

      {/* Info */}
      <div style={{ padding: '14px 16px' }}>
        <p style={{ fontSize: 11, color: C.muted, fontWeight: 700,
          textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 4 }}>
          {p.category}
        </p>
        <p style={{ fontWeight: 700, fontSize: 15, color: C.text, marginBottom: 6 }}>{p.name}</p>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
          <span style={{ fontSize: 18, fontWeight: 800, color: C.green }}>
            ₱{parseFloat(p.price_per_unit).toFixed(2)}
            <span style={{ fontSize: 12, fontWeight: 500, color: C.muted }}>/{p.unit}</span>
          </span>
          <span style={{ fontSize: 13, color: C.muted }}>
            {p.stock_qty} {p.unit} left
          </span>
        </div>
        {p.barangay && (
          <p style={{ fontSize: 12, color: C.muted, marginBottom: 10 }}>📍 {p.barangay}</p>
        )}

        {/* Actions */}
        {confirmDel ? (
          <div style={{ background: '#FEF2F2', borderRadius: 8, padding: '10px 12px', marginTop: 8 }}>
            <p style={{ fontSize: 12, color: '#dc2626', fontWeight: 600, marginBottom: 8 }}>
              Delete this product?
            </p>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => setConfirmDel(false)} style={{
                flex: 1, padding: '6px', borderRadius: 8, border: `1px solid ${C.border}`,
                background: '#fff', fontSize: 12, cursor: 'pointer', fontFamily: 'inherit',
              }}>Cancel</button>
              <button onClick={() => { onDelete(); setConfirmDel(false); }} disabled={deleting}
                style={{
                  flex: 1, padding: '6px', borderRadius: 8, border: 'none',
                  background: '#dc2626', color: '#fff', fontSize: 12,
                  cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600,
                }}>
                {deleting ? '…' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <button onClick={onEdit} style={{
              flex: 1, padding: '8px', borderRadius: 8,
              border: `1.5px solid ${C.border}`, background: '#fff',
              color: C.text, fontSize: 13, fontWeight: 600,
              cursor: 'pointer', display: 'flex', alignItems: 'center',
              justifyContent: 'center', gap: 4, fontFamily: 'inherit',
            }}>
              <Edit2 size={13} /> Edit
            </button>
            <button onClick={onToggle} title={p.status === 'live' ? 'Hide from marketplace' : 'Show on marketplace'}
              style={{
                padding: '8px 10px', borderRadius: 8,
                border: `1.5px solid ${C.border}`, background: '#fff',
                color: C.muted, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
              {p.status === 'live' ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
            <button onClick={() => setConfirmDel(true)}
              style={{
                padding: '8px 10px', borderRadius: 8,
                border: `1.5px solid #FCA5A5`, background: '#FEF2F2',
                color: '#dc2626', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
              <Trash2 size={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const labelSt = {
  display: 'block', fontSize: 11, fontWeight: 700,
  textTransform: 'uppercase', letterSpacing: '.06em',
  color: '#7E7D70', marginBottom: 6,
};