import { useEffect, useState } from 'react';
import api, { errorMessage } from '../api';
import { CATEGORIES, inr, fmtDate } from '../utils';

const EMPTY = { name: '', country: 'India', region: '', category: 'beach', tagline: '', description: '', highlights: '', tags: '', bestSeason: '', pricePerDay: 4000, suggestedDays: 4, image: '', featured: false };

function Bars({ rows, valueKey, labelKey, format = (v) => v }) {
  const max = Math.max(...rows.map((r) => r[valueKey]), 1);
  return (
    <div className="bars">
      {rows.map((r) => (
        <div className="bar-row" key={r[labelKey]}>
          <span className="bar-label">{r[labelKey]}</span>
          <div className="bar-track"><div className="bar-fill" style={{ width: `${(r[valueKey] / max) * 100}%` }} /></div>
          <span className="bar-val">{format(r[valueKey])}</span>
        </div>
      ))}
    </div>
  );
}

export default function Admin() {
  const [stats, setStats] = useState(null);
  const [destinations, setDestinations] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState('');

  const load = () => {
    api.get('/admin/stats').then((r) => setStats(r.data));
    api.get('/destinations').then((r) => setDestinations(r.data));
    api.get('/admin/bookings').then((r) => setBookings(r.data));
  };
  useEffect(load, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const save = async (e) => {
    e.preventDefault();
    try {
      if (editing) await api.put(`/destinations/${editing}`, form); else await api.post('/destinations', form);
      setMsg(editing ? 'Destination updated' : 'Destination added');
      setForm(EMPTY); setEditing(null); load();
    } catch (err) { setMsg(errorMessage(err)); }
  };

  const edit = (d) => {
    setEditing(d._id);
    setForm({ ...EMPTY, ...d, highlights: d.highlights.join(', '), tags: d.tags.join(', ') });
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
  };

  const remove = async (d) => {
    if (!window.confirm(`Delete ${d.name} and its reviews?`)) return;
    await api.delete(`/destinations/${d._id}`);
    load();
  };

  if (!stats) return <div className="page center-note">Loading dashboard…</div>;
  const totalSent = stats.sentiment.positive + stats.sentiment.neutral + stats.sentiment.negative || 1;

  return (
    <div className="wrap">
      <h1>Admin dashboard</h1>
      <div className="stat-grid">
        <div className="stat"><small>Revenue</small><strong>{inr(stats.revenue)}</strong></div>
        <div className="stat"><small>Bookings</small><strong>{stats.bookings}</strong></div>
        <div className="stat"><small>Users</small><strong>{stats.users}</strong></div>
        <div className="stat"><small>Destinations</small><strong>{stats.destinations}</strong></div>
        <div className="stat"><small>Reviews</small><strong>{stats.reviews}</strong></div>
      </div>

      <div className="two-col">
        <section className="panel"><h3>Revenue by category</h3><Bars rows={stats.byCategory} valueKey="revenue" labelKey="_id" format={inr} /></section>
        <section className="panel"><h3>Most booked</h3><Bars rows={stats.topDestinations} valueKey="bookings" labelKey="name" /></section>
      </div>

      <section className="panel">
        <h3>Review sentiment (AI-analysed)</h3>
        <div className="sentiment">
          {['positive', 'neutral', 'negative'].map((k) => (
            <div key={k} className={`sent sent-${k}`} style={{ flexGrow: Math.max(stats.sentiment[k], 0.15) }}>{stats.sentiment[k] ? `${Math.round((stats.sentiment[k] / totalSent) * 100)}% ${k}` : ''}</div>
          ))}
        </div>
      </section>

      <h2>Recent bookings</h2>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Ref</th><th>Traveller</th><th>Destination</th><th>Date</th><th>Total</th><th>Status</th></tr></thead>
          <tbody>
            {bookings.slice(0, 10).map((b) => (
              <tr key={b._id}><td>{b.reference}</td><td>{b.user?.name}</td><td>{b.destination?.name}</td><td>{fmtDate(b.startDate)}</td><td>{inr(b.totalPrice)}</td><td>{b.status}</td></tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Manage destinations</h2>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Type</th><th>Price/day</th><th>Rating</th><th></th></tr></thead>
          <tbody>
            {destinations.map((d) => (
              <tr key={d._id}>
                <td>{d.name}, {d.country}</td><td>{d.category}</td><td>{inr(d.pricePerDay)}</td><td>{d.rating || '-'}</td>
                <td className="row-actions"><button className="link-btn" onClick={() => edit(d)}>Edit</button><button className="link-btn danger" onClick={() => remove(d)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form className="panel" onSubmit={save}>
        <h3>{editing ? 'Edit destination' : 'Add a destination'}</h3>
        <div className="two">
          <label>Name<input required value={form.name} onChange={set('name')} /></label>
          <label>Country<input required value={form.country} onChange={set('country')} /></label>
        </div>
        <div className="two">
          <label>Region<input value={form.region} onChange={set('region')} /></label>
          <label>Type<select value={form.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
        </div>
        <label>Tagline<input value={form.tagline} onChange={set('tagline')} /></label>
        <label>Description<textarea required rows={3} value={form.description} onChange={set('description')} /></label>
        <label>Highlights (comma separated)<input value={form.highlights} onChange={set('highlights')} /></label>
        <label>Tags (comma separated, used by the AI matcher)<input value={form.tags} onChange={set('tags')} /></label>
        <div className="two">
          <label>Best season<input value={form.bestSeason} onChange={set('bestSeason')} /></label>
          <label>Price per person per day (₹)<input type="number" min="0" required value={form.pricePerDay} onChange={set('pricePerDay')} /></label>
        </div>
        <div className="two">
          <label>Suggested days<input type="number" min="1" value={form.suggestedDays} onChange={set('suggestedDays')} /></label>
          <label>Image URL (optional)<input value={form.image} onChange={set('image')} placeholder="https://…" /></label>
        </div>
        <label className="check"><input type="checkbox" checked={form.featured} onChange={set('featured')} /> Show as featured</label>
        <div className="row-actions">
          <button className="btn btn-primary">{editing ? 'Save changes' : 'Add destination'}</button>
          {editing && <button type="button" className="btn btn-outline" onClick={() => { setEditing(null); setForm(EMPTY); }}>Cancel</button>}
        </div>
        {msg && <p className="note note-ok" role="status">{msg}</p>}
      </form>
    </div>
  );
}
