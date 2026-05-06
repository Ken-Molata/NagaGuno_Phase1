import { BADGE } from '../../styles/ng';

export default function StatusBadge({ status }) {
  const s = BADGE[status] || { background: '#F3EFE3', color: '#A09F94' };
  return (
    <span style={{
      ...s, padding: '3px 12px', borderRadius: 100,
      fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
      letterSpacing: '.05em', whiteSpace: 'nowrap',
    }}>{status}</span>
  );
}