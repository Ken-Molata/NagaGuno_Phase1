import { C } from '../../styles/ng';

export default function EmptyState({ icon, title, sub, action }) {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      padding: '36px 20px', gap: 8,
    }}>
      <div style={{
        width: 52, height: 52, background: C.cream2, borderRadius: 14,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        marginBottom: 4,
      }}>{icon}</div>
      <p style={{ fontWeight: 600, fontSize: 15, color: C.text }}>{title}</p>
      <p style={{ fontSize: 13, color: C.muted, textAlign: 'center', maxWidth: 280 }}>{sub}</p>
      {action && <div style={{ marginTop: 8 }}>{action}</div>}
    </div>
  );
}