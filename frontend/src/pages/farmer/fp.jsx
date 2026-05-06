import React, { useState, useRef } from 'react';
import { useAuth, api } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import SectionCard from '../../components/ui/SectionCard';
import { C, inputSt, btnPrimary } from '../../styles/ng';
import { Camera } from 'lucide-react';

export default function FarmerProfile() {
  const { user, profile, refreshProfile } = useAuth();
  const imgRef = useRef();
  const [editing,   setEditing]   = useState(false);
  const [focused,   setFocused]   = useState('');
  const [saving,    setSaving]    = useState(false);
  const [farmPhoto, setFarmPhoto] = useState(profile?.farm_photo_url ?? null);
  const [form,      setForm]      = useState({
    full_name:    user?.full_name       ?? '',
    phone_number: user?.phone_number    ?? '',
    barangay:     user?.barangay        ?? '',
    farm_name:    profile?.farm_name    ?? '',
    farm_address: profile?.farm_address ?? '',
    about_farm:   profile?.about_farm   ?? '',
  });

  const upd = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handlePhoto = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setFarmPhoto(ev.target.result);
    reader.readAsDataURL(file);
    // TODO: upload to storage and persist URL
  };

  async function save() {
    setSaving(true);
    try {
      await api.patch('/profiles/me', {
        full_name:    form.full_name,
        phone_number: form.phone_number,  // ← correct field name
        barangay:     form.barangay,
        farm_name:    form.farm_name,
        farm_address: form.farm_address,
        about_farm:   form.about_farm,    // ← correct field name
      });
      toast.success('Profile updated! ✅');
      await refreshProfile();
      setEditing(false);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to save profile.';
      toast.error(msg);
      console.error('Save error:', err.response?.data);
    } finally {
      setSaving(false);
    }
  }

  const initials = (user?.full_name ?? '')
    .split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'F';

  const FIELDS = [
    { label: 'Full Name',            key: 'full_name',    src: 'user',    type: 'text' },
    { label: 'Phone Number',         key: 'phone_number', src: 'user',    type: 'tel'  },
    { label: 'Barangay',             key: 'barangay',     src: 'user',    type: 'text' },
    { label: 'Farm Name',            key: 'farm_name',    src: 'profile', type: 'text' },
    { label: 'Farm / Field Address', key: 'farm_address', src: 'profile', type: 'text', wide: true },
  ];

  // Helper: get display value from correct source
  const displayVal = (f) => f.src === 'user' ? user?.[f.key] : profile?.[f.key];

  return (
    <div style={{ padding: '32px 36px' }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,700;0,9..144,900&family=DM+Sans:wght@400;500;600&display=swap');`}</style>

      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: "'Fraunces',serif", fontSize: 28, fontWeight: 700,
          color: C.text, letterSpacing: '-.03em', marginBottom: 4 }}>My Profile</h1>
        <p style={{ fontSize: 14, color: C.muted }}>
          Manage your farm info and public description
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 24, maxWidth: 960 }}>

        {/* Left column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* Avatar card */}
          <SectionCard style={{ textAlign: 'center' }}>
            <div style={{ width: 80, height: 80, borderRadius: '50%',
              background: '#FEF9C3', display: 'flex', alignItems: 'center',
              justifyContent: 'center', fontFamily: "'Fraunces',serif",
              fontSize: 28, fontWeight: 700, color: '#92400E',
              margin: '0 auto 14px' }}>
              {initials}
            </div>
            <p style={{ fontWeight: 700, fontSize: 16, color: C.text, marginBottom: 6 }}>
              {user?.full_name || 'Your Name'}
            </p>
            <span style={{ background: '#FEF9C3', color: '#92400E', fontSize: 11,
              fontWeight: 700, padding: '3px 12px', borderRadius: 100,
              textTransform: 'uppercase', letterSpacing: '.05em' }}>
              • Farmer
            </span>
            <p style={{ fontSize: 12, color: C.muted, marginTop: 8 }}>{user?.email}</p>
            {user?.barangay && (
              <p style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>
                📍 {user.barangay}, Naga City
              </p>
            )}
            <button
              onClick={() => {
                setEditing(!editing);
                setForm({
                  full_name:    user?.full_name       ?? '',
                  phone_number: user?.phone_number    ?? '',
                  barangay:     user?.barangay        ?? '',
                  farm_name:    profile?.farm_name    ?? '',
                  farm_address: profile?.farm_address ?? '',
                  about_farm:   profile?.about_farm   ?? '',
                });
              }}
              style={{ marginTop: 16, padding: '7px 18px', borderRadius: 10,
                border: `1.5px solid ${editing ? C.border : C.green}`,
                background: 'transparent',
                color: editing ? C.muted : C.green,
                fontFamily: 'inherit', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
              {editing ? 'Cancel' : 'Edit Profile'}
            </button>
          </SectionCard>

          {/* Farm photo card */}
          <SectionCard>
            <p style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
              letterSpacing: '.07em', color: C.muted, marginBottom: 10 }}>
              Farm Photo
            </p>
            {farmPhoto ? (
              <div style={{ position: 'relative' }}>
                <img src={farmPhoto} alt="farm"
                  style={{ width: '100%', height: 140, objectFit: 'cover',
                    borderRadius: 10, border: `1px solid ${C.border}` }} />
                <button onClick={() => imgRef.current.click()} style={{
                  position: 'absolute', bottom: 8, right: 8,
                  background: 'rgba(30,36,16,.8)', color: '#fff',
                  border: 'none', borderRadius: 8, padding: '6px 10px',
                  fontSize: 12, cursor: 'pointer', display: 'flex',
                  alignItems: 'center', gap: 4, fontFamily: 'inherit',
                }}>
                  <Camera size={12} /> Change
                </button>
              </div>
            ) : (
              <button onClick={() => imgRef.current.click()} style={{
                width: '100%', padding: '24px 16px', border: `2px dashed ${C.border}`,
                borderRadius: 10, background: C.cream2, cursor: 'pointer',
                display: 'flex', flexDirection: 'column', alignItems: 'center',
                gap: 8, fontFamily: 'inherit',
              }}>
                <Camera size={22} color={C.muted} />
                <span style={{ fontSize: 13, fontWeight: 600, color: C.muted }}>
                  Upload farm photo
                </span>
                <span style={{ fontSize: 11, color: C.muted }}>PNG, JPG up to 5MB</span>
              </button>
            )}
            <input ref={imgRef} type="file" accept="image/*"
              style={{ display: 'none' }} onChange={handlePhoto} />
          </SectionCard>
        </div>

        {/* Right: form */}
        <SectionCard>
          <p style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
            letterSpacing: '.07em', color: C.muted, marginBottom: 20 }}>
            Farm Information
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr',
            gap: 16, marginBottom: 16 }}>
            {FIELDS.map(f => (
              <div key={f.key} style={{ gridColumn: f.wide ? 'span 2' : 'span 1' }}>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700,
                  textTransform: 'uppercase', letterSpacing: '.06em',
                  color: '#7E7D70', marginBottom: 6 }}>{f.label}</label>
                {editing ? (
                  <input
                    type={f.type}
                    value={form[f.key] ?? ''}
                    onChange={e => upd(f.key, e.target.value)}
                    style={{ ...inputSt('', focused, f.key) }}
                    onFocus={() => setFocused(f.key)}
                    onBlur={() => setFocused('')}
                  />
                ) : (
                  <p style={{ fontSize: '.95rem',
                    color: displayVal(f) ? C.text : C.muted,
                    fontStyle: displayVal(f) ? 'normal' : 'italic' }}>
                    {displayVal(f) || 'Not set'}
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* About My Farm */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700,
              textTransform: 'uppercase', letterSpacing: '.06em',
              color: '#7E7D70', marginBottom: 6 }}>About My Farm</label>
            {editing ? (
              <textarea
                value={form.about_farm ?? ''}
                onChange={e => upd('about_farm', e.target.value)}
                rows={5}
                placeholder="Describe your farm — crops you grow, farming practices, certifications, etc."
                style={{
                  width: '100%', padding: '11px 14px', boxSizing: 'border-box',
                  border: `1.5px solid ${focused === 'about_farm' ? C.green : C.border}`,
                  borderRadius: 10, fontSize: 14, fontFamily: 'inherit',
                  background: '#fff', color: C.text, outline: 'none', resize: 'vertical',
                  boxShadow: focused === 'about_farm' ? '0 0 0 3px rgba(78,140,85,.12)' : 'none',
                  transition: 'border-color .2s, box-shadow .2s',
                }}
                onFocus={() => setFocused('about_farm')}
                onBlur={() => setFocused('')}
              />
            ) : (
              <p style={{ fontSize: '.95rem', lineHeight: 1.7,
                color: profile?.about_farm ? C.text : C.muted,
                fontStyle: profile?.about_farm ? 'normal' : 'italic' }}>
                {profile?.about_farm || 'No farm description yet'}
              </p>
            )}
          </div>

          {editing && (
            <button onClick={save} disabled={saving}
              style={{ ...btnPrimary, borderRadius: 10, opacity: saving ? .7 : 1 }}>
              {saving ? '⏳ Saving…' : '💾 Save Changes'}
            </button>
          )}
        </SectionCard>
      </div>
    </div>
  );
}