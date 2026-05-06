import React, { useState } from 'react';
import { useAuth, api } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import SectionCard from '../../components/ui/SectionCard';
import { C, inputSt, btnPrimary } from '../../styles/ng';

export default function BuyerProfile() {
  const { user, profile, refreshProfile } = useAuth();
  const [editing, setEditing] = useState(false);
  const [focused, setFocused] = useState('');
  const [form,    setForm]    = useState({
    full_name:    user?.full_name    ?? '',
    phone_number: user?.phone_number ?? '',
    barangay:     user?.barangay     ?? '',
    about_me:     profile?.about_me  ?? '',
  });
  const [saving,  setSaving]  = useState(false);
  const [errors,  setErrors]  = useState({});

  const upd = (k, v) => {
    setForm(f => ({ ...f, [k]: v }));
    setErrors(e => ({ ...e, [k]: '' }));
  };

  function validate() {
    const errs = {};
    if (!form.barangay?.trim()) {
      errs.barangay = 'Barangay is required.';
    }
    if (form.phone_number && !/^\d{11}$/.test(form.phone_number.trim())) {
      errs.phone_number = 'Phone must be exactly 11 digits (e.g. 09XXXXXXXXX).';
    }
    return errs;
  }

  async function save() {
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    setSaving(true);
    try {
      await api.patch('/profiles/me', {
        full_name:    form.full_name,
        phone_number: form.phone_number,
        barangay:     form.barangay,
        about_me:     form.about_me,
      });
      toast.success('Profile updated!');
      await refreshProfile();
      setEditing(false);
      setErrors({});
    } catch (err) {
      const msg = err.response?.data?.message
               || err.response?.data?.error
               || 'Failed to save profile.';
      toast.error(msg);
      console.error('Save error:', err.response?.data);
    } finally {
      setSaving(false);
    }
  }

  const initials = (user?.full_name ?? '')
    .split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?';

  const FIELDS = [
    { label: 'Full Name', key: 'full_name',    src: 'user', type: 'text', placeholder: 'Juan dela Cruz' },
    { label: 'Phone',     key: 'phone_number', src: 'user', type: 'tel',  placeholder: '09XXXXXXXXX', maxLength: 11 },
    { label: 'Barangay',  key: 'barangay',     src: 'user', type: 'text', placeholder: 'e.g. Triangulo', required: true },
  ];

  const displayVal = (f) => f.src === 'user' ? user?.[f.key] : profile?.[f.key];

  return (
    <div style={{ padding: '32px 36px' }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,700;0,9..144,900&family=DM+Sans:wght@400;500;600&display=swap');`}</style>

      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: "'Fraunces',serif", fontSize: 28, fontWeight: 700,
          color: C.text, letterSpacing: '-.03em', marginBottom: 4 }}>My Profile</h1>
        <p style={{ fontSize: 14, color: C.muted }}>Manage your personal information</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 24, maxWidth: 900 }}>

        {/* Left: avatar card */}
        <SectionCard style={{ textAlign: 'center' }}>
          <div style={{ width: 80, height: 80, borderRadius: '50%',
            background: '#DCFCE7', display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontFamily: "'Fraunces',serif",
            fontSize: 28, fontWeight: 700, color: '#166534',
            margin: '0 auto 14px' }}>
            {initials}
          </div>
          <p style={{ fontWeight: 700, fontSize: 16, color: C.text, marginBottom: 6 }}>
            {user?.full_name || 'Your Name'}
          </p>
          <span style={{ background: '#DCFCE7', color: '#166534', fontSize: 11,
            fontWeight: 700, padding: '3px 12px', borderRadius: 100,
            textTransform: 'uppercase', letterSpacing: '.05em' }}>
            • Buyer
          </span>
          <p style={{ fontSize: 12, color: C.muted, marginTop: 10 }}>{user?.email}</p>
          {user?.barangay && (
            <p style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>
              📍 {user.barangay}, Naga City
            </p>
          )}
          <button
            onClick={() => {
              setEditing(!editing);
              setForm({
                full_name:    user?.full_name    ?? '',
                phone_number: user?.phone_number ?? '',
                barangay:     user?.barangay     ?? '',
                about_me:     profile?.about_me  ?? '',
              });
              setErrors({});
            }}
            style={{
              marginTop: 16, padding: '7px 18px', borderRadius: 10,
              border: `1.5px solid ${editing ? C.border : C.green}`,
              background: 'transparent',
              color: editing ? C.muted : C.green,
              fontFamily: 'inherit', fontSize: 13, fontWeight: 600, cursor: 'pointer',
            }}>
            {editing ? 'Cancel' : 'Edit Profile'}
          </button>
        </SectionCard>

        {/* Right: info / edit form */}
        <SectionCard>
          <p style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
            letterSpacing: '.07em', color: C.muted, marginBottom: 20 }}>
            Personal Information
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
            {FIELDS.map(f => (
              <div key={f.key}>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700,
                  textTransform: 'uppercase', letterSpacing: '.06em',
                  color: '#7E7D70', marginBottom: 6 }}>
                  {f.label}
                  {f.required && <span style={{ color: '#dc2626', marginLeft: 2 }}>*</span>}
                </label>
                {editing ? (
                  <>
                    <input
                      type={f.type}
                      value={form[f.key] ?? ''}
                      placeholder={f.placeholder ?? ''}
                      maxLength={f.maxLength}
                      onChange={e => upd(f.key, e.target.value)}
                      style={{
                        ...inputSt('', focused, f.key),
                        border: `1.5px solid ${errors[f.key] ? '#dc2626' : (focused === f.key ? C.green : C.border)}`,
                        background: errors[f.key] ? '#fef2f2' : '#fff',
                      }}
                      onFocus={() => setFocused(f.key)}
                      onBlur={() => setFocused('')}
                    />
                    {errors[f.key] && (
                      <p style={{ fontSize: 11, color: '#dc2626', marginTop: 4, fontWeight: 500 }}>
                        ⚠ {errors[f.key]}
                      </p>
                    )}
                  </>
                ) : (
                  <p style={{ fontSize: '.95rem', color: displayVal(f) ? C.text : C.muted }}>
                    {displayVal(f) || 'Not set'}
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* About Me */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700,
              textTransform: 'uppercase', letterSpacing: '.06em',
              color: '#7E7D70', marginBottom: 6 }}>About Me</label>
            {editing ? (
              <textarea
                value={form.about_me ?? ''}
                onChange={e => upd('about_me', e.target.value)}
                rows={4}
                placeholder="Tell farmers a bit about yourself — what you usually buy, your preferences, etc."
                style={{
                  width: '100%', padding: '11px 14px', boxSizing: 'border-box',
                  border: `1.5px solid ${focused === 'about_me' ? C.green : C.border}`,
                  borderRadius: 10, fontSize: 14, fontFamily: 'inherit',
                  background: '#fff', color: C.text, outline: 'none', resize: 'vertical',
                  boxShadow: focused === 'about_me' ? '0 0 0 3px rgba(78,140,85,.12)' : 'none',
                  transition: 'border-color .2s, box-shadow .2s',
                }}
                onFocus={() => setFocused('about_me')}
                onBlur={() => setFocused('')}
              />
            ) : (
              <p style={{ fontSize: '.95rem',
                color: profile?.about_me ? C.text : C.muted,
                fontStyle: profile?.about_me ? 'normal' : 'italic' }}>
                {profile?.about_me || 'No bio yet'}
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