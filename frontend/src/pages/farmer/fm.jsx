import React, { useState, useEffect, useCallback } from 'react';
import { useAuth, api } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const CROP_EMOJI = { Vegetables:'🥬', Fruits:'🍈', Rice:'🌾', Herbs:'🌿', 'Root Crops':'🥔', Legumes:'🫘', Others:'🌱' };
const CATEGORIES = ['all','Vegetables','Fruits','Rice','Herbs','Root Crops','Legumes','Others'];

export default function FarmerMarketplace() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [products, setProducts] = useState([]);
  const [search,   setSearch]   = useState('');
  const [cat,      setCat]      = useState('all');
  const [loading,  setLoading]  = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (cat !== 'all') params.set('category', cat);
      if (search)        params.set('search', search);
      const { data } = await api.get(`/marketplace/products?${params}`);
      setProducts(data.data ?? data ?? []);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [cat, search]);

  useEffect(() => { load(); }, [load]);

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 className="page-title">Marketplace</h1>
        <p className="page-sub">See how your products appear alongside others</p>
      </div>

      <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        <input
          className="input"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="🔍 Search products…"
          style={{ flex: '1 1 260px', maxWidth: 400 }}
        />
      </div>

      <div className="tab-bar" style={{ marginBottom: 24 }}>
        {CATEGORIES.map(c => (
          <button key={c} onClick={() => setCat(c)}
            className={`tab-btn ${cat === c ? 'active' : 'inactive'}`}>
            {c === 'all' ? 'All' : `${CROP_EMOJI[c]} ${c}`}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card-grid">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 240, borderRadius: 'var(--r-lg)' }} />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🌾</div>
          <h3>No products found</h3>
          <p>Try adjusting your filters or check back later</p>
        </div>
      ) : (
        <div className="card-grid">
          {products.map(p => {
            const isOwn = p.seller_id === user?.id;
            return (
              <div key={p.id} className="card"
                style={{ padding: 0, overflow: 'hidden', cursor: 'pointer',
                  border: isOwn ? '2px solid var(--g400)' : undefined }}
                onClick={() => isOwn ? nav('/my-products') : undefined}>

                {isOwn && (
                  <div style={{ background: 'var(--g400)', color: 'white', fontSize: '.72rem',
                    fontWeight: 700, textAlign: 'center', padding: '3px 0', letterSpacing: '.04em' }}>
                    YOUR LISTING
                  </div>
                )}

                <div style={{ height: 130, background: 'var(--g50)', display: 'flex',
                  alignItems: 'center', justifyContent: 'center', fontSize: 56, overflow: 'hidden' }}>
                  {p.image_url
                    ? <img src={p.image_url} alt={p.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : CROP_EMOJI[p.category] ?? '🌱'}
                </div>

                <div style={{ padding: '12px 14px' }}>
                  <span className="badge" style={{ background: 'var(--g50)', color: 'var(--g500)', fontSize: '.65rem' }}>
                    {p.category}
                  </span>
                  <h3 style={{ fontWeight: 700, fontSize: '.95rem', margin: '6px 0 2px' }}>{p.name}</h3>
                  <p style={{ fontSize: '.78rem', color: 'var(--n400)', marginBottom: 6 }}>
                    {p.profiles?.full_name} · {p.profiles?.barangay}
                  </p>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700,
                      fontSize: '1.05rem', color: 'var(--g700)' }}>
                      ₱{p.price_per_unit}/{p.unit}
                    </span>
                    <span style={{ fontSize: '.75rem', color: 'var(--n400)' }}>
                      {p.stock_qty} {p.unit}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}