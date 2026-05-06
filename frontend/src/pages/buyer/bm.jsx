import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../context/AuthContext';

const CATEGORIES = ['all', 'vegetables', 'fruits', 'rice', 'herbs', 'root_crops', 'legumes', 'others'];
const CROP_EMOJI  = { vegetables:'🥬', fruits:'🍈', rice:'🌾', herbs:'🌿', root_crops:'🥔', legumes:'🫘', others:'🌱' };

export default function BuyerMarketplace() {
  const nav = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState('');
  const [cat,      setCat]      = useState('all');
  const [sort,     setSort]     = useState('newest');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (cat !== 'all') params.set('category', cat);
      if (search)        params.set('search', search);
      params.set('sort', sort);
      const { data } = await api.get(`/marketplace/products?${params}`);
      setProducts(data.data ?? data ?? []);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [cat, search, sort]);

  useEffect(() => { load(); }, [load]);

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 className="page-title">Marketplace</h1>
        <p className="page-sub">Fresh produce directly from Naga City farmers</p>
      </div>

      {/* Search + sort row */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <input
          className="input"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="🔍 Search crops…"
          style={{ flex: '1 1 260px', maxWidth: 400 }}
        />
        <select
          className="select"
          value={sort}
          onChange={e => setSort(e.target.value)}
          style={{ width: 180 }}>
          <option value="newest">Newest First</option>
          <option value="price_asc">Price: Low → High</option>
          <option value="price_desc">Price: High → Low</option>
        </select>
      </div>

      {/* Category tabs */}
      <div className="tab-bar" style={{ marginBottom: 24 }}>
        {CATEGORIES.map(c => (
          <button key={c} onClick={() => setCat(c)}
            className={`tab-btn ${cat === c ? 'active' : 'inactive'}`}>
            {c === 'all' ? 'All' : `${CROP_EMOJI[c]} ${c.replace('_', ' ')}`}
          </button>
        ))}
      </div>

      {/* Grid */}
      {loading ? (
        <div className="card-grid">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div className="skeleton" style={{ height: 140 }} />
              <div style={{ padding: 16 }}>
                {[60, 80, 40].map((w, j) => (
                  <div key={j} className="skeleton"
                    style={{ height: 12, width: `${w}%`, marginBottom: 10 }} />
                ))}
              </div>
            </div>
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
          {products.map(p => (
            <div key={p.id} className="card"
              onClick={() => nav(`/marketplace/${p.id}`)}
              style={{ padding: 0, overflow: 'hidden', cursor: 'pointer' }}>

              {/* Image / emoji */}
              <div style={{ height: 140, background: 'var(--g50)', display: 'flex',
                alignItems: 'center', justifyContent: 'center',
                fontSize: 64, overflow: 'hidden' }}>
                {p.image_url
                  ? <img src={p.image_url} alt={p.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  : CROP_EMOJI[p.category] ?? '🌱'}
              </div>

              {/* Info */}
              <div style={{ padding: '14px 16px' }}>
                <span className="badge"
                  style={{ background: 'var(--g50)', color: 'var(--g500)', fontSize: '.65rem' }}>
                  {p.category?.replace('_', ' ')}
                </span>
                <h3 style={{ margin: '8px 0 2px', fontSize: '1rem', fontWeight: 700 }}>
                  {p.name}
                </h3>
                <p style={{ fontSize: '.8rem', color: 'var(--n400)', marginBottom: 10 }}>
                  {p.stock_qty} {p.unit} available
                </p>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 12 }}>
                  <span style={{ fontSize: '1.2rem', fontWeight: 700,
                    color: 'var(--g700)', fontFamily: 'var(--font-display)' }}>
                    ₱{p.price_per_unit}
                  </span>
                  <span style={{ fontSize: '.78rem', color: 'var(--n400)' }}>/ {p.unit}</span>
                </div>

                {/* Farmer info */}
                {p.profiles && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8,
                    paddingTop: 10, borderTop: '1px solid var(--n100)' }}>
                    <div style={{ width: 28, height: 28, borderRadius: '50%',
                      background: 'var(--g100)', display: 'flex', alignItems: 'center',
                      justifyContent: 'center', fontSize: 12, fontWeight: 700,
                      color: 'var(--g700)' }}>
                      {p.profiles.full_name?.charAt(0)}
                    </div>
                    <div>
                      <p style={{ fontSize: '.78rem', fontWeight: 600 }}>
                        {p.profiles.full_name}
                      </p>
                      <p style={{ fontSize: '.7rem', color: 'var(--n400)' }}>
                        📍 {p.profiles.barangay}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}