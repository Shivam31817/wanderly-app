import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import { errMsg, inr } from '../utils';
import { useAuth } from '../context/AuthContext';
import DestImage from '../components/DestImage';

export default function DestinationDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [d, setD] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [b, setB] = useState({ travelDate: '', travelers: 1 });
  const [r, setR] = useState({ rating: 5, comment: '' });
  const [msg, setMsg] = useState('');

  const load = async () => {
    try {
      setD((await api.get(`/destinations/${id}`)).data);
      setReviews((await api.get(`/reviews/destination/${id}`)).data);
    } catch (e) { setMsg(errMsg(e)); }
  };
  useEffect(() => { load(); }, [id]);

  const need = () => { if (!user) { nav('/login', { state: { from: `/destinations/${id}` } }); return true; } };
  const book = async () => {
    if (need()) return;
    try { await api.post('/bookings', { destination: id, ...b }); nav('/bookings'); } catch (e) { setMsg(errMsg(e)); }
  };
  const review = async () => {
    if (need()) return;
    try { await api.post('/reviews', { destination: id, ...r }); setR({ rating: 5, comment: '' }); setMsg(''); load(); }
    catch (e) { setMsg(errMsg(e)); }
  };

  if (!d) return <div className="wrap"><p className="muted">{msg || 'Loading...'}</p></div>;
  return (
    <div className="wrap">
      <div className="banner"><DestImage d={d} /><h1>{d.name}</h1></div>
      <div className="split">
        <div>
          <p className="lead">{d.description}</p>
          <p><strong>Best season:</strong> {d.bestSeason} &nbsp; <strong>Suggested stay:</strong> {d.days} days &nbsp; <strong>Rating:</strong> {d.rating.toFixed(1)} ({d.reviewCount} reviews)</p>
          <div className="tags">{d.tags.map((t) => <span key={t} className="chip dark">{t}</span>)}</div>
          <button className="btn ghost" onClick={() => nav('/planner', { state: { id } })}>Generate AI itinerary for {d.name}</button>

          <h2>Traveler reviews</h2>
          {reviews.length === 0 && <p className="muted">No reviews yet. Be the first to share your trip.</p>}
          {reviews.map((v) => (
            <div key={v._id} className="review">
              <div className="row"><strong>{v.user?.name}</strong><span className={`badge ${v.sentiment}`}>{v.sentiment}</span></div>
              <div className="muted">{v.rating} / 5</div><p>{v.comment}</p>
            </div>
          ))}
          <div className="box">
            <h3>Write a review</h3>
            <select value={r.rating} onChange={(e) => setR({ ...r, rating: +e.target.value })}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} stars</option>)}</select>
            <textarea rows="3" placeholder="How was your trip?" value={r.comment} onChange={(e) => setR({ ...r, comment: e.target.value })} />
            <button className="btn" onClick={review}>Post review</button>
          </div>
        </div>
        <aside className="box sticky">
          <h3>{inr(d.price)} <small className="muted">per person</small></h3>
          <label>Travel date<input type="date" value={b.travelDate} onChange={(e) => setB({ ...b, travelDate: e.target.value })} /></label>
          <label>Travelers<input type="number" min="1" max="20" value={b.travelers} onChange={(e) => setB({ ...b, travelers: +e.target.value })} /></label>
          <p className="total">Total: {inr(d.price * (b.travelers || 1))}</p>
          <button className="btn big full" onClick={book}>Book this trip</button>
          {msg && <p className="error">{msg}</p>}
        </aside>
      </div>
    </div>
  );
}