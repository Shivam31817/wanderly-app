import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api, { errorMessage } from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import Cover from '../components/Cover.jsx';
import Stars from '../components/Stars.jsx';
import DestinationCard from '../components/DestinationCard.jsx';
import { inr, fmtDate } from '../utils';

const todayStr = () => new Date().toISOString().slice(0, 10);

export default function DestinationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, toggleFavorite } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [booking, setBooking] = useState({ startDate: todayStr(), nights: 3, travelers: 2, notes: '' });
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [review, setReview] = useState({ rating: 5, comment: '' });

  const load = useCallback(() => {
    api.get(`/destinations/${id}`).then((r) => { setData(r.data); setBooking((b) => ({ ...b, nights: r.data.destination.suggestedDays - 1 || 3 })); }).catch((e) => setError(errorMessage(e)));
  }, [id]);
  useEffect(() => { setData(null); load(); }, [load]);

  if (error) return <div className="page center-note">{error}</div>;
  if (!data) return <div className="page center-note">Loading…</div>;

  const { destination: d, reviews, similar, sentiment } = data;
  const total = d.pricePerDay * Number(booking.nights || 0) * Number(booking.travelers || 0);
  const saved = user?.favorites?.some((f) => f === d._id);
  const needLogin = () => navigate('/login', { state: { from: `/destinations/${id}` } });

  const book = async (e) => {
    e.preventDefault();
    if (!user) return needLogin();
    try {
      const { data: b } = await api.post('/bookings', { destinationId: d._id, ...booking });
      setMsg({ type: 'ok', text: `Booked! Reference ${b.reference}. ${fmtDate(b.startDate)} for ${b.nights} nights.` });
    } catch (err) { setMsg({ type: 'err', text: errorMessage(err) }); }
  };

  const postReview = async (e) => {
    e.preventDefault();
    if (!user) return needLogin();
    try {
      await api.post(`/reviews/${d._id}`, review);
      setReview({ rating: 5, comment: '' });
      load();
    } catch (err) { setMsg({ type: 'err', text: errorMessage(err) }); }
  };

  const totalReviews = reviews.length || 1;

  return (
    <div className="detail">
      <Cover dest={d} tall />
      <div className="wrap detail-grid">
        <div>
          <div className="title-row">
            <div>
              <h1>{d.name}</h1>
              <p className="muted">{d.region ? `${d.region}, ` : ''}{d.country}</p>
            </div>
            <button className={`btn ${saved ? 'btn-primary' : 'btn-outline'}`} onClick={() => (user ? toggleFavorite(d._id) : needLogin())}>
              {saved ? 'Saved' : 'Save'}
            </button>
          </div>
          <div className="facts">
            <span><small>Best season</small><strong>{d.bestSeason}</strong></span>
            <span><small>Suggested stay</small><strong>{d.suggestedDays} days</strong></span>
            <span><small>From</small><strong>{inr(d.pricePerDay)} /person/day</strong></span>
            <span><small>Rating</small><strong>{d.rating ? `${d.rating.toFixed(1)} (${d.reviewCount})` : 'No reviews yet'}</strong></span>
          </div>

          <p className="lead">{d.description}</p>
          <h2>Highlights</h2>
          <ul className="ticks">{d.highlights.map((h) => <li key={h}>{h}</li>)}</ul>
          <p><Link className="btn btn-outline" to="/planner" state={{ destinationId: d._id }}>Plan {d.name} with AI</Link></p>

          <h2>Traveller reviews</h2>
          {reviews.length > 0 && (
            <div className="sentiment" aria-label="Review sentiment">
              {['positive', 'neutral', 'negative'].map((k) => (
                <div key={k} className={`sent sent-${k}`} style={{ flexGrow: Math.max(sentiment[k], 0.15) }}>
                  {sentiment[k] > 0 ? `${Math.round((sentiment[k] / totalReviews) * 100)}% ${k}` : ''}
                </div>
              ))}
            </div>
          )}
          {reviews.length === 0 && <p className="muted">Be the first to review {d.name}.</p>}
          {reviews.map((r) => (
            <article key={r._id} className="review">
              <div className="review-top">
                <strong>{r.user?.name || 'Traveller'}</strong>
                <Stars value={r.rating} size={14} />
                <span className={`tag tag-${r.sentiment?.label}`}>{r.sentiment?.label}</span>
              </div>
              <p>{r.comment}</p>
            </article>
          ))}

          <form className="panel" onSubmit={postReview}>
            <h3>Write a review</h3>
            <Stars value={review.rating} onChange={(rating) => setReview({ ...review, rating })} size={26} />
            <textarea required maxLength={1000} rows={3} value={review.comment} onChange={(e) => setReview({ ...review, comment: e.target.value })} placeholder="What was it like?" />
            <button className="btn btn-primary">Post review</button>
          </form>
        </div>

        <aside>
          <form className="ticket sticky" onSubmit={book}>
            <h3>Book your trip</h3>
            <label>Start date<input type="date" min={todayStr()} required value={booking.startDate} onChange={(e) => setBooking({ ...booking, startDate: e.target.value })} /></label>
            <div className="two">
              <label>Nights<input type="number" min="1" max="30" required value={booking.nights} onChange={(e) => setBooking({ ...booking, nights: e.target.value })} /></label>
              <label>Travellers<input type="number" min="1" max="20" required value={booking.travelers} onChange={(e) => setBooking({ ...booking, travelers: e.target.value })} /></label>
            </div>
            <label>Notes (optional)<input value={booking.notes} onChange={(e) => setBooking({ ...booking, notes: e.target.value })} placeholder="Anniversary, dietary needs…" /></label>
            <div className="perforation" />
            <div className="total"><span>Total</span><strong>{inr(total)}</strong></div>
            <button className="btn btn-accent block">{user ? 'Confirm booking' : 'Log in to book'}</button>
            {msg.text && <p className={`note note-${msg.type}`} role="status">{msg.text} {msg.type === 'ok' && <Link to="/trips">View trips</Link>}</p>}
          </form>
        </aside>
      </div>

      {similar.length > 0 && (
        <div className="wrap">
          <h2>Similar destinations</h2>
          <div className="grid">{similar.map((s) => <DestinationCard key={s._id} dest={s} />)}</div>
        </div>
      )}
    </div>
  );
}
