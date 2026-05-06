import { C } from '../../styles/ng';

export default function SectionCard({ children, style = {} }) {
  return (
    <div style={{
      background: C.white, border: `1px solid ${C.border}`,
      borderRadius: 14, padding: '20px 24px', ...style,
    }}>
      {children}
    </div>
  );
}