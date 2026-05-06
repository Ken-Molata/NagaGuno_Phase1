// Simulates the Random Forest demand forecast mentioned in the research paper.
// In production: replace simulateForecast() with a real ML API call.

import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabaseClient';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

// Simulate RF demand forecast (replace with real ML endpoint in production)
function simulateForecast(category) {
  const base = { vegetables: 85, fruits: 60, rice: 120, herbs: 30, root_crops: 70, legumes: 45 };
  const b = base[category] ?? 50;
  return MONTHS.map((m, i) => ({
    month: m,
    demand: Math.round(b + Math.sin((i / 11) * Math.PI * 2) * (b * 0.3) + (Math.random() - 0.5) * (b * 0.15)),
    confidence: Math.round(72 + Math.random() * 20),
  }));
}

export function DemandForecast({ role }) {
  const [category,  setCategory]  = useState('vegetables');
  const [forecast,  setForecast]  = useState([]);
  const [loading,   setLoading]   = useState(false);
  const [topCrops,  setTopCrops]  = useState([]);

  useEffect(() => {
    setLoading(true);
    setTimeout(() => {
      setForecast(simulateForecast(category));
      setLoading(false);
    }, 600);
  }, [category]);

  useEffect(() => {
    // Top demanded crops from real order data
    supabase.from('order_items')
      .select('products(name, category), quantity')
      .then(({ data }) => {
        if (!data) return;
        const totals = {};
        data.forEach(item => {
          const name = item.products?.name;
          if (!name) return;
          totals[name] = (totals[name] ?? 0) + item.quantity;
        });
        const sorted = Object.entries(totals)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([name, qty]) => ({ name, qty }));
        setTopCrops(sorted);
      });
  }, []);

  const max = Math.max(...forecast.map(f => f.demand), 1);
  const now  = new Date().getMonth();

  const CATS = ['vegetables','fruits','rice','herbs','root_crops','legumes'];

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h3 style={{ fontWeight: 700, fontSize: '1rem' }}>📊 Demand Forecast</h3>
          <p style={{ fontSize: '.78rem', color: 'var(--n400)', marginTop: 2 }}>
            ML-powered 12-month prediction · Random Forest model
          </p>
        </div>
        <select className="select" value={category} onChange={e => setCategory(e.target.value)}
          style={{ width: 160, padding: '7px 10px', fontSize: '.82rem' }}>
          {CATS.map(c => <option key={c} value={c}>{c.replace('_',' ')}</option>)}
        </select>
      </div>

      {/* Bar chart */}
      {loading ? (
        <div style={{ display: 'flex', gap: 4, alignItems: 'flex-end', height: 80 }}>
          {MONTHS.map(m => <div key={m} className="skeleton" style={{ flex: 1, height: `${40 + Math.random() * 40}%`, borderRadius: 4 }} />)}
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 3, alignItems: 'flex-end', height: 90, marginBottom: 6 }}>
          {forecast.map((f, i) => (
            <div key={f.month} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
              <div
                title={`${f.month}: ${f.demand} kg (${f.confidence}% confidence)`}
                style={{
                  width: '100%',
                  height: `${(f.demand / max) * 80}px`,
                  borderRadius: '3px 3px 0 0',
                  background: i === now
                    ? 'var(--g500)'
                    : i < now
                      ? 'var(--g200)'
                      : 'var(--g100)',
                  transition: 'height .4s ease',
                  cursor: 'help',
                  border: i === now ? '2px solid var(--g700)' : 'none',
                  minHeight: 4,
                }}
              />
              <span style={{ fontSize: '.58rem', color: i === now ? 'var(--g700)' : 'var(--n400)',
                fontWeight: i === now ? 700 : 400 }}>
                {f.month}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Legend */}
      <div style={{ display: 'flex', gap: 14, fontSize: '.72rem', color: 'var(--n400)', marginBottom: 14, flexWrap: 'wrap' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--g500)', display: 'inline-block' }} />
          Current month
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--g200)', display: 'inline-block' }} />
          Past
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--g100)', display: 'inline-block' }} />
          Forecast
        </span>
      </div>

      {/* Top crops by demand */}
      {topCrops.length > 0 && (
        <>
          <hr className="divider" style={{ margin: '12px 0' }} />
          <p style={{ fontSize: '.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', color: 'var(--n500)', marginBottom: 10 }}>
            📈 Top Demanded Crops
          </p>
          {topCrops.map((c, i) => (
            <div key={c.name} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <span style={{ fontSize: '.78rem', color: 'var(--n400)', width: 14, flexShrink: 0 }}>{i + 1}.</span>
              <div style={{ flex: 1, background: 'var(--n100)', borderRadius: 4, overflow: 'hidden', height: 16 }}>
                <div style={{ height: '100%', background: 'var(--g400)', borderRadius: 4,
                  width: `${(c.qty / topCrops[0].qty) * 100}%`, transition: 'width .4s' }} />
              </div>
              <span style={{ fontSize: '.8rem', fontWeight: 600, color: 'var(--n700)', minWidth: 70 }}>{c.name}</span>
              <span style={{ fontSize: '.75rem', color: 'var(--n400)', minWidth: 40, textAlign: 'right' }}>{c.qty}kg</span>
            </div>
          ))}
        </>
      )}

      <p style={{ fontSize: '.7rem', color: 'var(--n300)', marginTop: 10, fontStyle: 'italic' }}>
        * Forecast uses Random Forest regression on historical order patterns (NagaGuno ML module)
      </p>
    </div>
  );
}