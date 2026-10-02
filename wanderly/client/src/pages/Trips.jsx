import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import { ItineraryView } from './Planner.jsx';
import { inr, fmtDate } from '../utils';

export default function Trips() {
  const { user, updateProfile } = useAuth();
  const [tab, setTab] = useState('bookings');
  const [bookings, setBookings] = useState([]);
  const [plans, setPlans] = useState([]);
  const [open, setOpen] = useState(null);
  const [interests, setInterests] = useState((user?.interests || []).join(', '));
  const [saved, setSaved] = useState('');
  const [error, setError] = useState('');

  const load = () => {
    api.get('/bookings/mine').then((r) => setBookings(r.data));
    api.get('/ai/itineraries').then((r) => setPlans(r.data));
  };
  useEffect(load, []);

  const cancel = async (id) => {
    if (!window.confirm('Cancel this booking?')) return;
    try { await api.patch(`/bookings/${id}/cancel`); load(); } catch (e) { setError(errorMessage(e)); }
  };
  const removePlan = async (id) => { await api.delete(`/ai/itineraries/${id}`); setOpen(null); load(); };
  const saveInterests = async (e) => {
    e.preventDefault();
    await updateProfile({ interests });
    setSaved('Interests saved. Your recommendations will update.');
  };

  return (
    <div className="wrap">
      <h1>My trips</h1>
      <div className="tabs" role="tablist">
        {[['bookings', 'Bookings'], ['plans', 'Saved plans'], ['profile', 'Interests']].map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>
      {error && <p className="note note-err">{error}</p>}

      {tab === 'bookings' && (bookings.length === 0 ? (
        <div className="empty"><h3>No bookings yet</h3><p className="muted">Find a destination and book your first trip.</p><Link className="btn btn-primary" to="/destinations">Browse destinations</Link></div>
      ) : (
        <div className="passes">
          {bookings.map((b) => (
            <article key={b._id} className={`ticket pass-card ${b.status}`}>
              <div className="pass-top">
                <div><small>Destination</small><h3>{b.destination?.name}</h3><span className="muted small">{b.destination?.country}</span></div>
                <div className="pass-ref"><small>Reference</small><strong>{b.reference}</strong></div>
              </div>
              <div className="perforation" />
              <div className="pass-grid">
                <span><small>Date</small>{fmtDate(b.startDate)}</span>
                <span><small>Nights</small>{b.nights}</span>
                <span><small>Travellers</small>{b.travelers}</span>
                <span><small>Total</small><strong>{inr(b.totalPrice)}</strong></span>
              </div>
              <div className="pass-actions">
                <span className={`tag tag-${b.status === 'confirmed' ? 'positive' : 'negative'}`}>{b.status}</span>
                {b.status === 'confirmed' && <button className="btn btn-outline" onClick={() => cancel(b._id)}>Cancel</button>}
              </div>
            </article>
          ))}
        </div>
      ))}

      {tab === 'plans' && (plans.length === 0 ? (
        <div className="empty"><h3>No saved plans</h3><p className="muted">Plans you generate are saved here.</p><Link className="btn btn-primary" to="/planner">Open the planner</Link></div>
      ) : (
        <div className="plans-layout">
          <ul className="plan-list">
            {plans.map((p) => (
              <li key={p._id}>
                <button className={open?._id === p._id ? 'active' : ''} onClick={() => setOpen(p)}>
                  <strong>{p.title}</strong><small>{p.params.travelers} travellers · {p.params.style} · {inr(p.budget?.total)}</small>
                </button>
              </li>
            ))}
          </ul>
          <div>
            {open ? (<><ItineraryView plan={open} /><button className="btn btn-outline" onClick={() => removePlan(open._id)}>Delete plan</button></>) : <div className="empty"><p className="muted">Select a plan to view it.</p></div>}
          </div>
        </div>
      ))}

      {tab === 'profile' && (
        <form className="panel narrow-panel" onSubmit={saveInterests}>
          <h3>Your travel interests</h3>
          <p className="muted small">Separate with commas. The home page uses these to rank destinations for you.</p>
          <input value={interests} onChange={(e) => setInterests(e.target.value)} placeholder="beach, honeymoon, street food" />
          <button className="btn btn-primary">Save interests</button>
          {saved && <p className="note note-ok" role="status">{saved}</p>}
        </form>
      )}
    </div>
  );
}
