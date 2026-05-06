import React, { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, Leaf, MapPin, Calendar, Package, ChevronDown, X, Upload, FileText, ShoppingBag, TrendingUp, AlertTriangle } from 'lucide-react';

// ─── Design tokens ────────────────────────────────────────────────────────────
const C = {
  green:   '#4E8C55',
  g50:     '#F0F7F1',
  g100:    '#D6EDD9',
  g400:    '#4E8C55',
  g700:    '#2D5A34',
  gold:    '#C9962A',
  dark:    '#1C2B1E',
  text:    '#1C2B1E',
  muted:   '#7A8C7C',
  cream:   '#FAF8F2',
  cream2:  '#F3F0E7',
  border:  '#E4DFD0',
  err:     '#DC2626',
  amber:   '#F59E0B',
};

const CATEGORIES = ['vegetables','fruits','rice','herbs','root_crops','legumes','others'];
const CROP_EMOJI = { vegetables:'🥬', fruits:'🍈', rice:'🌾', herbs:'🌿', root_crops:'🥔', legumes:'🫘', others:'🌱' };
const UNIT_OPTIONS = ['kg','bundle','piece','sack','tray','crate'];

const STAGE_COLOR = {
  planted:    { bg: '#FEF9C3', text: '#92400E', dot: '#F59E0B' },
  growing:    { bg: '#D6EDD9', text: '#2D5A34', dot: '#4E8C55' },
  harvesting: { bg: '#FDE68A', text: '#92400E', dot: '#D97706' },
  done:       { bg: '#E5E7EB', text: '#4B5563', dot: '#9CA3AF' },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function daysUntil(dateStr) {
  if (!dateStr) return null;
  return Math.ceil((new Date(dateStr) - new Date()) / 86400000);
}

function fmtDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
}

// ─── Stage Badge ──────────────────────────────────────────────────────────────
function StageBadge({ stage }) {
  const s = STAGE_COLOR[stage] ?? STAGE_COLOR.planted;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      background: s.bg, color: s.text,
      padding: '3px 10px', borderRadius: 100,
      fontSize: 11, fontWeight: 700, textTransform: 'capitalize', letterSpacing: '.04em',
    }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
      {stage}
    </span>
  );
}

// ─── Harvest Countdown ────────────────────────────────────────────────────────
function HarvestCount({ date }) {
  const days = daysUntil(date);
  if (days === null) return null;
  const urgent = days <= 7 && days >= 0;
  const overdue = days < 0;
  return (
    <span style={{
      fontSize: 12, fontWeight: 600,
      color: overdue ? C.err : urgent ? '#D97706' : C.muted,
    }}>
      {overdue ? `${Math.abs(days)}d overdue` : days === 0 ? 'Today!' : `${days}d to harvest`}
    </span>
  );
}

// ─── Image Upload Zone ────────────────────────────────────────────────────────
function ImageUploadZone({ value, onChange }) {
  const ref = useRef();
  return (
    <div>
      <label style={{ fontSize: 12, fontWeight: 600, color: C.text, display: 'block', marginBottom: 6 }}>
        Crop Photo <span style={{ color: C.muted, fontWeight: 400 }}>(optional)</span>
      </label>
      {value ? (
        <div style={{ position: 'relative', display: 'inline-block' }}>
          <img src={URL.createObjectURL(value)} alt="preview"
            style={{ width: 120, height: 90, objectFit: 'cover', borderRadius: 10, border: `1px solid ${C.border}` }} />
          <button type="button" onClick={() => onChange(null)} style={{
            position: 'absolute', top: -6, right: -6,
            width: 20, height: 20, borderRadius: '50%',
            background: C.err, color: '#fff', border: 'none',
            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}><X size={11} /></button>
        </div>
      ) : (
        <button type="button" onClick={() => ref.current.click()} style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '10px 16px', border: `1.5px dashed ${C.green}`,
          borderRadius: 10, background: 'rgba(78,140,85,.05)',
          color: C.green, fontWeight: 600, fontSize: 13,
          cursor: 'pointer', fontFamily: 'inherit',
        }}>
          <Upload size={14} /> Upload Photo
        </button>
      )}
      <input ref={ref} type="file" accept="image/*"
        style={{ display: 'none' }} onChange={e => onChange(e.target.files[0] || null)} />
    </div>
  );
}

// ─── Crop Form ────────────────────────────────────────────────────────────────
function CropForm({ initial, onSave, onClose, saving }) {
  const empty = {
    name: '', category: 'vegetables', quantity: '', unit: 'kg',
    field_location: '', planting_date: '', expected_harvest_date: '', notes: '', photo: null,
  };
  const [form, setForm] = useState(initial ? { ...empty, ...initial, photo: null } : empty);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim())                    return toast.error('Crop name is required.');
    if (!form.quantity || form.quantity <= 0) return toast.error('Enter a valid quantity.');
    if (!form.field_location.trim())          return toast.error('Field location is required.');
    if (!form.planting_date)                  return toast.error('Planting date is required.');
    if (!form.expected_harvest_date)          return toast.error('Expected harvest date is required.');
    if (form.expected_harvest_date <= form.planting_date)
      return toast.error('Harvest date must be after planting date.');
    onSave(form);
  };

  const inputStyle = {
    width: '100%', padding: '9px 12px', borderRadius: 8,
    border: `1px solid ${C.border}`, background: '#fff',
    fontFamily: 'inherit', fontSize: 13, color: C.text,
    outline: 'none', boxSizing: 'border-box',
  };
  const labelStyle = { fontSize: 12, fontWeight: 600, color: C.text, display: 'block', marginBottom: 5 };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(28,43,30,.45)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000, padding: 16,
    }}>
      <div style={{
        background: C.cream, borderRadius: 18, padding: 28,
        width: '100%', maxWidth: 540, maxHeight: '90vh',
        overflowY: 'auto', boxShadow: '0 24px 64px rgba(0,0,0,.22)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
          <h2 style={{ fontFamily: "'Fraunces',serif", fontSize: 22, fontWeight: 700, color: C.text }}>
            {initial ? 'Edit Crop Plan' : 'Add Crop Plan'}
          </h2>
          <button onClick={onClose} style={{
            background: C.cream2, border: 'none', borderRadius: 8,
            width: 32, height: 32, cursor: 'pointer', display: 'flex',
            alignItems: 'center', justifyContent: 'center',
          }}><X size={16} color={C.muted} /></button>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={labelStyle}>Crop Name *</label>
              <input style={inputStyle} value={form.name} onChange={e => set('name', e.target.value)}
                placeholder="e.g. Pechay, Kamote, Sili" />
            </div>
            <div>
              <label style={labelStyle}>Category *</label>
              <select style={inputStyle} value={form.category} onChange={e => set('category', e.target.value)}>
                {CATEGORIES.map(c => (
                  <option key={c} value={c}>{CROP_EMOJI[c]} {c.replace('_',' ')}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Expected Quantity *</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input style={{ ...inputStyle, flex: 2 }} type="number" min="0.1" step="0.1"
                  value={form.quantity} onChange={e => set('quantity', e.target.value)} placeholder="0" />
                <select style={{ ...inputStyle, flex: 1 }} value={form.unit} onChange={e => set('unit', e.target.value)}>
                  {UNIT_OPTIONS.map(u => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={labelStyle}>Field Location *</label>
              <input style={inputStyle} value={form.field_location}
                onChange={e => set('field_location', e.target.value)}
                placeholder="e.g. Barangay San Felipe — East Plot" />
            </div>
            <div>
              <label style={labelStyle}>Planting Date *</label>
              <input style={inputStyle} type="date" value={form.planting_date}
                onChange={e => set('planting_date', e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>Expected Harvest *</label>
              <input style={inputStyle} type="date" value={form.expected_harvest_date}
                onChange={e => set('expected_harvest_date', e.target.value)} />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={labelStyle}>Notes <span style={{ color: C.muted, fontWeight: 400 }}>(optional)</span></label>
              <textarea style={{ ...inputStyle, resize: 'vertical', minHeight: 72 }}
                value={form.notes} onChange={e => set('notes', e.target.value)}
                placeholder="Variety, soil prep, fertilizer notes…" />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <ImageUploadZone value={form.photo} onChange={v => set('photo', v)} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 22 }}>
            <button type="button" onClick={onClose} style={{
              flex: 1, padding: '10px 0', borderRadius: 10,
              border: `1px solid ${C.border}`, background: 'transparent',
              fontFamily: 'inherit', fontSize: 14, fontWeight: 600,
              color: C.muted, cursor: 'pointer',
            }}>Cancel</button>
            <button type="submit" disabled={saving} style={{
              flex: 2, padding: '10px 0', borderRadius: 10,
              border: 'none', background: C.green,
              fontFamily: 'inherit', fontSize: 14, fontWeight: 700,
              color: '#fff', cursor: saving ? 'not-allowed' : 'pointer',
              opacity: saving ? .7 : 1,
            }}>
              {saving ? 'Saving…' : initial ? 'Save Changes' : 'Add Crop Plan 🌱'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Crop Card ────────────────────────────────────────────────────────────────
function CropCard({ crop, onEdit, onDelete }) {
  const [showMenu, setShowMenu] = useState(false);
  const days = daysUntil(crop.expected_harvest_date);
  const pct = (() => {
    if (!crop.planting_date || !crop.expected_harvest_date) return 0;
    const total   = new Date(crop.expected_harvest_date) - new Date(crop.planting_date);
    const elapsed = new Date() - new Date(crop.planting_date);
    return Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)));
  })();

  return (
    <div style={{
      background: '#fff', borderRadius: 16,
      border: `1px solid ${C.border}`, overflow: 'hidden',
      boxShadow: '0 2px 8px rgba(28,43,30,.06)',
      transition: 'box-shadow .2s, transform .2s',
    }}
      onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 8px 24px rgba(28,43,30,.12)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 2px 8px rgba(28,43,30,.06)'; e.currentTarget.style.transform = 'none'; }}
    >
      <div style={{
        height: 120, background: C.g50,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 56, position: 'relative', overflow: 'hidden',
      }}>
        {crop.image_url
          ? <img src={crop.image_url} alt={crop.name}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : CROP_EMOJI[crop.category] ?? '🌱'
        }
        <div style={{ position: 'absolute', top: 10, left: 10 }}>
          <StageBadge stage={crop.stage ?? 'planted'} />
        </div>
        <div style={{ position: 'absolute', top: 8, right: 8 }}>
          <button onClick={() => setShowMenu(m => !m)} style={{
            width: 28, height: 28, borderRadius: 8,
            background: 'rgba(255,255,255,.85)',
            border: `1px solid ${C.border}`, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}><ChevronDown size={13} color={C.muted} /></button>
          {showMenu && (
            <div style={{
              position: 'absolute', top: 32, right: 0,
              background: '#fff', borderRadius: 10,
              border: `1px solid ${C.border}`, padding: 4,
              boxShadow: '0 8px 24px rgba(0,0,0,.12)', zIndex: 10, minWidth: 130,
            }}>
              <button onClick={() => { setShowMenu(false); onEdit(crop); }} style={{
                display: 'flex', alignItems: 'center', gap: 8,
                width: '100%', padding: '8px 12px', border: 'none',
                background: 'transparent', cursor: 'pointer',
                fontFamily: 'inherit', fontSize: 13, color: C.text, borderRadius: 7,
              }}>
                <Edit2 size={13} color={C.green} /> Edit
              </button>
              <button onClick={() => { setShowMenu(false); onDelete(crop.id); }} style={{
                display: 'flex', alignItems: 'center', gap: 8,
                width: '100%', padding: '8px 12px', border: 'none',
                background: 'transparent', cursor: 'pointer',
                fontFamily: 'inherit', fontSize: 13, color: C.err, borderRadius: 7,
              }}>
                <Trash2 size={13} color={C.err} /> Delete
              </button>
            </div>
          )}
        </div>
      </div>

      <div style={{ padding: '14px 16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
          <h3 style={{ fontFamily: "'Fraunces',serif", fontWeight: 700, fontSize: '1rem', color: C.text }}>
            {crop.name}
          </h3>
          <span style={{ fontSize: 11, color: C.muted, textTransform: 'capitalize' }}>
            {CROP_EMOJI[crop.category]} {crop.category?.replace('_',' ')}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 8, color: C.muted, fontSize: 12 }}>
          <MapPin size={11} /> {crop.field_location ?? '—'}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, fontSize: 12 }}>
          <span style={{ color: C.muted }}>
            <Package size={11} style={{ verticalAlign: 'middle' }} />
            {' '}{crop.quantity} {crop.unit}
          </span>
          <HarvestCount date={crop.expected_harvest_date} />
        </div>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 11, color: C.muted }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
              <Calendar size={10} /> Planted {fmtDate(crop.planting_date)}
            </span>
            <span>{pct}%</span>
          </div>
          <div style={{ height: 5, background: C.cream2, borderRadius: 10, overflow: 'hidden' }}>
            <div style={{
              height: '100%', borderRadius: 10, width: `${pct}%`,
              background: pct >= 100 ? C.gold : pct >= 70 ? '#D97706' : C.green,
              transition: 'width .6s ease',
            }} />
          </div>
          <p style={{ fontSize: 10, color: C.muted, marginTop: 4, textAlign: 'right' }}>
            Harvest: {fmtDate(crop.expected_harvest_date)}
          </p>
        </div>
        {crop.notes && (
          <p style={{
            marginTop: 10, fontSize: 11, color: C.muted,
            fontStyle: 'italic', lineHeight: 1.5,
            borderTop: `1px solid ${C.cream2}`, paddingTop: 8,
          }}>
            💬 "{crop.notes}"
          </p>
        )}
      </div>
    </div>
  );
}

// ─── Delete Modal ─────────────────────────────────────────────────────────────
function DeleteModal({ onConfirm, onClose }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(28,43,30,.45)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1001, padding: 16,
    }}>
      <div style={{
        background: C.cream, borderRadius: 16, padding: 28,
        maxWidth: 360, width: '100%', textAlign: 'center',
        boxShadow: '0 16px 48px rgba(0,0,0,.18)',
      }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>🗑️</div>
        <h3 style={{ fontFamily: "'Fraunces',serif", fontSize: 20, marginBottom: 8, color: C.text }}>
          Delete this crop plan?
        </h3>
        <p style={{ fontSize: 13, color: C.muted, marginBottom: 20 }}>
          This action cannot be undone. The crop plan will be permanently removed.
        </p>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={onClose} style={{
            flex: 1, padding: '10px 0', borderRadius: 10,
            border: `1px solid ${C.border}`, background: 'transparent',
            fontFamily: 'inherit', fontSize: 14, fontWeight: 600,
            color: C.muted, cursor: 'pointer',
          }}>Go Back</button>
          <button onClick={onConfirm} style={{
            flex: 1, padding: '10px 0', borderRadius: 10,
            border: 'none', background: C.err,
            fontFamily: 'inherit', fontSize: 14, fontWeight: 700,
            color: '#fff', cursor: 'pointer',
          }}>Yes, Delete</button>
        </div>
      </div>
    </div>
  );
}

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────
export default function MyProduction() {
  const [crops,     setCrops]     = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [showForm,  setShowForm]  = useState(false);
  const [editCrop,  setEditCrop]  = useState(null);
  const [deleteId,  setDeleteId]  = useState(null);
  const [saving,    setSaving]    = useState(false);
  const [filterCat, setFilterCat] = useState('all');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/production');
      setCrops(data.data ?? data ?? []);
    } catch {
      setCrops([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = filterCat === 'all'
    ? crops
    : crops.filter(c => c.category === filterCat);

  async function handleSave(form) {
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (k === 'photo' && v) fd.append('photo', v);
        else if (k !== 'photo' && v !== null && v !== undefined) fd.append(k, v);
      });
      if (editCrop) {
        await api.patch(`/production/${editCrop.id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        toast.success('Crop plan updated ✅');
      } else {
        await api.post('/production', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        toast.success('Crop plan added! 🌱');
      }
      setShowForm(false);
      setEditCrop(null);
      load();
    } catch {
      toast.error('Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    try {
      await api.delete(`/production/${deleteId}`);
      toast.success('Crop plan deleted.');
      setDeleteId(null);
      load();
    } catch {
      toast.error('Failed to delete.');
    }
  }

  const active   = crops.filter(c => !['done'].includes(c.stage)).length;
  const upcoming = crops.filter(c => { const d = daysUntil(c.expected_harvest_date); return d !== null && d >= 0 && d <= 30; }).length;
  const urgent   = crops.filter(c => { const d = daysUntil(c.expected_harvest_date); return d !== null && d >= 0 && d <= 7; }).length;

  // ── Dashboard-style stat cards config ──
  const STATS = [
    {
      label: 'TOTAL PLANS',
      value: crops.length,
      Icon: Leaf,
      iconBg: 'rgba(78,140,85,.25)',
      iconColor: '#A3D9A5',
      accent: C.green,
    },
    {
      label: 'ACTIVE CROPS',
      value: active,
      Icon: TrendingUp,
      iconBg: 'rgba(201,150,42,.25)',
      iconColor: '#E8C56A',
      accent: C.gold,
    },
    {
      label: 'HARVESTING SOON',
      value: upcoming,
      Icon: Calendar,
      iconBg: 'rgba(217,119,6,.25)',
      iconColor: '#FBD38D',
      accent: '#D97706',
    },
    {
      label: 'HARVEST URGENT',
      value: urgent,
      Icon: AlertTriangle,
      iconBg: 'rgba(220,38,38,.25)',
      iconColor: '#FCA5A5',
      accent: C.err,
    },
  ];

  return (
    <div style={{ padding: '32px 36px', fontFamily: "'DM Sans', sans-serif", color: C.text }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,700;0,9..144,900&family=DM+Sans:wght@400;500;600&display=swap');
        * { box-sizing: border-box; }
        input:focus, select:focus, textarea:focus { outline: none; border-color: ${C.green} !important; box-shadow: 0 0 0 3px rgba(78,140,85,.15); }
        button:focus-visible { outline: 2px solid ${C.green}; outline-offset: 2px; }
      `}</style>

      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontFamily: "'Fraunces',serif", fontSize: 28, fontWeight: 700, letterSpacing: '-.03em', marginBottom: 4 }}>
            My Production
          </h1>
          <p style={{ fontSize: 14, color: C.muted }}>
            Track your crop plans from planting to harvest
          </p>
        </div>
        <button onClick={() => { setEditCrop(null); setShowForm(true); }} style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '10px 20px', borderRadius: 12,
          border: 'none', background: C.green, color: '#fff',
          fontFamily: 'inherit', fontSize: 14, fontWeight: 700,
          cursor: 'pointer', boxShadow: '0 4px 14px rgba(78,140,85,.35)',
        }}>
          <Plus size={16} /> Add Crop Plan
        </button>
      </div>

      {/* ── Stat Cards — dashboard style ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 28 }}>
        {STATS.map(s => (
          <div key={s.label} style={{
            background: C.dark,
            borderRadius: 16,
            padding: '20px 22px',
            position: 'relative',
            overflow: 'hidden',
            boxShadow: '0 4px 20px rgba(28,43,30,.18)',
          }}>
            {/* Label */}
            <p style={{
              fontSize: 10, fontWeight: 700, letterSpacing: '.08em',
              color: 'rgba(255,255,255,.45)', marginBottom: 12,
            }}>{s.label}</p>

            {/* Value */}
            <p style={{
              fontFamily: "'Fraunces',serif",
              fontSize: 36, fontWeight: 700, lineHeight: 1,
              color: '#fff', marginBottom: 0,
            }}>{s.value}</p>

            {/* Icon — top right */}
            <div style={{
              position: 'absolute', top: 18, right: 18,
              width: 36, height: 36, borderRadius: 9,
              background: s.iconBg,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <s.Icon size={17} color={s.iconColor} />
            </div>

            {/* Bottom accent line */}
            <div style={{
              position: 'absolute', bottom: 0, left: 0, right: 0,
              height: 3, background: s.accent,
              borderRadius: '0 0 16px 16px',
            }} />
          </div>
        ))}
      </div>

      {/* ── Category Filter Tabs ── */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 24 }}>
        {['all', ...CATEGORIES].map(c => (
          <button key={c} onClick={() => setFilterCat(c)} style={{
            padding: '6px 14px', borderRadius: 100, border: 'none',
            fontFamily: 'inherit', fontSize: 12, fontWeight: 600,
            cursor: 'pointer', textTransform: 'capitalize',
            background: filterCat === c ? C.dark : C.cream2,
            color: filterCat === c ? C.gold : C.muted,
            transition: 'background .15s',
          }}>
            {c === 'all' ? '🌾 All' : `${CROP_EMOJI[c]} ${c.replace('_',' ')}`}
          </button>
        ))}
      </div>

      {/* ── Grid ── */}
      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
          {[...Array(6)].map((_, i) => (
            <div key={i} style={{
              height: 280, borderRadius: 16,
              background: 'linear-gradient(90deg, #f0f0f0 25%, #e8e8e8 50%, #f0f0f0 75%)',
              backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite',
            }} />
          ))}
          <style>{`@keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }`}</style>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{
          background: '#fff', borderRadius: 16, padding: '56px 24px',
          textAlign: 'center', border: `1px solid ${C.border}`,
        }}>
          <div style={{ fontSize: 56, marginBottom: 12 }}>🌱</div>
          <h3 style={{ fontFamily: "'Fraunces',serif", fontSize: 20, marginBottom: 8, color: C.text }}>
            {filterCat === 'all' ? 'No crop plans yet' : `No ${filterCat.replace('_',' ')} crops`}
          </h3>
          <p style={{ fontSize: 13, color: C.muted, marginBottom: 20 }}>
            {filterCat === 'all'
              ? 'Start tracking your harvest by adding your first crop plan.'
              : 'Try a different category or add a new crop plan.'}
          </p>
          {filterCat === 'all' && (
            <button onClick={() => { setEditCrop(null); setShowForm(true); }} style={{
              padding: '10px 24px', borderRadius: 10,
              border: 'none', background: C.green, color: '#fff',
              fontFamily: 'inherit', fontSize: 14, fontWeight: 700, cursor: 'pointer',
            }}>
              + Add First Crop Plan
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
          {filtered.map(crop => (
            <CropCard key={crop.id} crop={crop}
              onEdit={c => { setEditCrop(c); setShowForm(true); }}
              onDelete={id => setDeleteId(id)} />
          ))}
        </div>
      )}

      {showForm && (
        <CropForm
          initial={editCrop}
          onSave={handleSave}
          onClose={() => { setShowForm(false); setEditCrop(null); }}
          saving={saving}
        />
      )}
      {deleteId && (
        <DeleteModal onConfirm={handleDelete} onClose={() => setDeleteId(null)} />
      )}
    </div>
  );
}