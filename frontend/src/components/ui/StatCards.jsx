// FOUR CARDS — ALWAYS ONE ROW — DO NOT CHANGE GRID
import { C } from '../../styles/ng';

const BAR_COLORS = ['#4E8C55','#D4900A','#4E8C55','#D4900A'];

export default function StatCards({ cards }) {
  // cards = [{ label, value, icon: ReactNode }]
  return (
    <div style={{
      display: 'grid', gridTemplateColumns: 'repeat(4,1fr)',
      gap: 16, marginBottom: 28,
    }}>
      {cards.map((c, i) => (
        <div key={c.label} style={{
          background: C.dark, borderRadius: 14,
          padding: '20px 24px', display: 'flex',
          flexDirection: 'column', gap: 10,
        }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
            <span style={{
              fontSize: 10, fontWeight: 700, letterSpacing: '.08em',
              textTransform: 'uppercase', color: 'rgba(251,247,238,.45)',
            }}>{c.label}</span>
            <div style={{
              width: 34, height: 34, borderRadius: 9,
              background: i % 2 === 0
                ? 'rgba(107,168,114,.15)' : 'rgba(212,144,10,.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>{c.icon}</div>
          </div>
          <div style={{
            fontFamily: "'Fraunces',serif", fontSize: 34,
            fontWeight: 900, color: '#FBF7EE', letterSpacing: '-.03em',
            lineHeight: 1,
          }}>{c.value}</div>
          <div style={{
            height: 3, borderRadius: 2, width: '55%',
            background: `linear-gradient(90deg,${BAR_COLORS[i]} 0%,transparent 100%)`,
          }}/>
        </div>
      ))}
    </div>
  );
}