// src/styles/ng.js
export const C = {
  dark:    '#1E2410',
  darker:  '#141A0C',
  green:   '#4E8C55',
  lgreen:  '#6BA872',
  gold:    '#F5C65A',
  amber:   '#D4900A',
  cream:   '#FBF7EE',
  cream2:  '#F3EFE3',
  text:    '#1A1A12',
  muted:   '#A09F94',
  border:  '#E8E7DF',
  white:   '#FFFFFF',
  err:     '#c0392b',
};

export const FONTS = `
  @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,700;0,9..144,900;1,9..144,400&family=DM+Sans:wght@300;400;500;600&display=swap');
`;

// 4 stat cards — NEVER break this into more/fewer columns
export const statRow = {
  display: 'grid',
  gridTemplateColumns: 'repeat(4, 1fr)',
  gap: 16,
  marginBottom: 28,
};

export const statCard = (barColor = '#4E8C55') => ({
  background: '#1E2410',
  borderRadius: 14,
  padding: '20px 24px',
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
  position: 'relative',
  overflow: 'hidden',
});

export const card = {
  background: '#FFFFFF',
  border: '1px solid #E8E7DF',
  borderRadius: 14,
  padding: '20px 24px',
};

export const pageWrap = {
  minHeight: '100vh',
  background: '#FBF7EE',
  fontFamily: "'DM Sans', system-ui, sans-serif",
};

export const inputSt = (err, focused, name) => ({
  width: '100%', padding: '11px 14px', boxSizing: 'border-box',
  border: `1.5px solid ${err ? '#c0392b' : focused === name ? '#4E8C55' : '#E8E7DF'}`,
  borderRadius: 10, fontSize: 14, fontFamily: 'inherit',
  background: '#fff', color: '#1A1A12', outline: 'none',
  boxShadow: err ? '0 0 0 3px rgba(192,57,43,.1)'
    : focused === name ? '0 0 0 3px rgba(78,140,85,.12)' : 'none',
  transition: 'border-color .2s, box-shadow .2s',
});

export const btnPrimary = {
  padding: '11px 22px', background: '#1E2410', color: '#F5C65A',
  border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 600,
  fontFamily: "'DM Sans', sans-serif", cursor: 'pointer',
};

export const btnOutline = {
  padding: '9px 18px', background: 'transparent', color: '#4E8C55',
  border: '1.5px solid #4E8C55', borderRadius: 10, fontSize: 13,
  fontWeight: 600, fontFamily: "'DM Sans', sans-serif", cursor: 'pointer',
};

export const BADGE = {
  pending:   { background: '#FEF9C3', color: '#92400E' },
  confirmed: { background: '#D1FAE5', color: '#065F46' },
  preparing: { background: '#DBEAFE', color: '#1E40AF' },
  dispatched:{ background: '#EDE9FE', color: '#5B21B6' },
  delivered: { background: '#D1FAE5', color: '#065F46' },
  cancelled: { background: '#FEE2E2', color: '#991B1B' },
  active:    { background: '#D1FAE5', color: '#065F46' },
  fulfilled: { background: '#F3EFE3', color: '#A09F94' },
  buyer:     { background: '#DCFCE7', color: '#166534' },
  farmer:    { background: '#FEF9C3', color: '#92400E' },
  vendor:    { background: '#EDE9FE', color: '#5B21B6' },
  admin:     { background: '#FEE2E2', color: '#991B1B' },
};