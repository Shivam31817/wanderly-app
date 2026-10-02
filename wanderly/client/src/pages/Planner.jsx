import { useEffect, useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import api, { errorMessage } from '../api';
import { inr } from '../utils';

export default function Planner() {
  const location = useLocation();
  const [destinations, setDestinations] = useState([]);
  const [form, setForm] = useState({ destinationId: location.state?.destinationId || '', days: 3, travelers: 2, style: 'standard', interests: '' });
  const [plan, setPlan] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [engine, setEngine] = useState('');

  useEffect(() => {
    api.get('/destinations').then((r) => {
      setDestinations(r.data);
      setForm((f) => ({ ...f, destinationId: f.destinationId || r.data[0]?._id || '' }));
    });
    api.get('/ai/status').then((r) => setEngine(r.data.engine)).catch(() => {});
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const generate = async (e) => {
    e.preventDefault();
    setBusy(true); setError(''); setPlan(null);
    try {
      const { data } = await api.post('/ai/itinerary', form);
      setPlan(data);
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  };

  return (
    <div className="wrap planner">
      <div>
        <h1>AI trip planner</h1>
        <p className="muted">Engine: {engine || '…'}. Plans are saved automatically to My trips.</p>
        <form className="panel" onSubmit={generate}>
          <label>Destination
            <select required value={form.destinationId} onChange={set('destinationId')}>
              {destinations.map((d) => <option key={d._id} value={d._id}>{d.name}, {d.country}</option>)}
            </select>
          </label>
          <div className="two">
            <label>Days<input type="number" min="1" max="10" value={form.days} onChange={set('days')} /></label>
            <label>Travellers<input type="number" min="1" max="20" value={form.travelers} onChange={set('travelers')} /></label>
          </div>
          <label>Travel style
            <select value={form.style} onChange={set('style')}>
              <option value="budget">Budget</option>
              <option value="standard">Standard</option>
              <option value="luxury">Luxury</option>
            </select>
          </label>
          <label>Interests
            <textarea rows={3} maxLength={300} value={form.interests} onChange={set('interests')} placeholder="street food, photography, slow mornings…" />
          </label>
          <button className="btn btn-primary block" disabled={busy}>{busy ? 'Planning your trip…' : 'Generate itinerary'}</button>
          {error && <p className="note note-err" role="alert">{error}</p>}
        </form>
      </div>

      <div>
        {!plan && !busy && <div className="empty"><h3>Your plan appears here</h3><p className="muted">Choose a destination and press Generate itinerary.</p></div>}
        {busy && <div className="empty"><p>Putting the days together…</p></div>}
        {plan && <ItineraryView plan={plan} />}
      </div>
    </div>
  );
}

export function ItineraryView({ plan }) {
  const b = plan.budget || {};
  return (
    <article className="plan">
      <div className="plan-head">
        <h2>{plan.title}</h2>
        <span className="tag">{plan.source === 'llm' ? 'Written by Claude' : 'Local planner'}</span>
      </div>
      <p className="lead">{plan.summary}</p>

      <div className="budget">
        <div><small>Estimated total</small><strong>{inr(b.total)}</strong></div>
        <div><small>Per person</small><strong>{inr(b.perPerson)}</strong></div>
        {b.breakdown && Object.entries(b.breakdown).map(([k, v]) => (
          <div key={k}><small>{k}</small><strong>{inr(v)}</strong></div>
        ))}
      </div>

      <ol className="timeline">
        {plan.days.map((d) => (
          <li key={d.day}>
            <h3>Day {d.day}: {d.title}</h3>
            <ul>{d.activities.map((a, i) => <li key={i}><b>{a.time}</b> {a.text}</li>)}</ul>
          </li>
        ))}
      </ol>

      {plan.tips?.length > 0 && (<><h3>Good to know</h3><ul className="ticks">{plan.tips.map((t) => <li key={t}>{t}</li>)}</ul></>)}
      {plan.destination?._id && <Link className="btn btn-accent" to={`/destinations/${plan.destination._id}`}>Book this trip</Link>}
    </article>
  );
}
