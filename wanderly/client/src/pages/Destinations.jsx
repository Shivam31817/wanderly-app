import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api';
import DestinationCard from '../components/DestinationCard.jsx';
import { CATEGORIES } from '../utils';

export default function Destinations() {
  const [params, setParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState(params.get('q') || '');

  const category = params.get('category') || 'all';
  const sort = params.get('sort') || 'featured';
  const maxPrice = params.get('maxPrice') || '';
  const query = params.get('q') || '';

  useEffect(() => {
    setLoading(true);
    api.get('/destinations', { params: { q: query, category, sort, maxPrice } })
      .then((r) => setItems(r.data))
      .finally(() => setLoading(false));
  }, [query, category, sort, maxPrice]);

  const update = (key, value) => {
    const next = new URLSearchParams(params);
    if (value && value !== 'all') next.set(key, value); else next.delete(key);
    setParams(next);
  };

  return (
    <div className="wrap">
      <h1>Destinations</h1>
      <form className="filters" onSubmit={(e) => { e.preventDefault(); update('q', q.trim()); }}>
        <input className="grow" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Describe a trip, e.g. romantic lakes and palaces" aria-label="Search" />
        <select value={category} onChange={(e) => update('category', e.target.value)} aria-label="Category">
          <option value="all">All types</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={maxPrice || 'all'} onChange={(e) => update('maxPrice', e.target.value)} aria-label="Budget">
          <option value="all">Any budget</option>
          <option value="3500">Up to ₹3,500/day</option>
          <option value="5000">Up to ₹5,000/day</option>
          <option value="7000">Up to ₹7,000/day</option>
        </select>
        <select value={sort} onChange={(e) => update('sort', e.target.value)} aria-label="Sort" disabled={Boolean(query)}>
          <option value="featured">Featured</option>
          <option value="rating">Top rated</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
        </select>
        <button className="btn btn-primary">Search</button>
      </form>

      {query && <p className="muted">Results ranked by how well they match "{query}".</p>}
      {loading ? <p className="center-note">Loading destinations…</p> : items.length === 0 ? (
        <div className="empty"><h3>No matches</h3><p className="muted">Try fewer words, a different type, or a higher budget.</p></div>
      ) : (
        <div className="grid">{items.map((d) => <DestinationCard key={d._id} dest={d} />)}</div>
      )}
    </div>
  );
}
