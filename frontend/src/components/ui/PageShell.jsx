import { C } from '../../styles/ng';

export default function PageShell({ children }) {
  return (
    <div style={{
      minHeight: '100vh', background: C.cream,
      fontFamily: "'DM Sans', system-ui, sans-serif",
    }}>
      {children}
    </div>
  );
}