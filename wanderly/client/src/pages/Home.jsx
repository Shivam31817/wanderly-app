import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import DestinationCard from '../components/DestinationCard.jsx';
import { CATEGORIES } from '../utils';

export default function Home() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('all');
  const [feed, setFeed] = useState({ items: [], personalised: false });

  useEffect(() => {
    api.get('/ai/recommendations').then((r) => setFeed(r.data)).catch(() => {});
  }, [user]);

  const search = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (category !== 'all') params.set('category', category);
    navigate(`/destinations?${params}`);
  };

  return (
    <>
      <section className="hero">
        <div className="wrap hero-in">
          <h1>Where to next?</h1>
          <p className="hero-sub">Describe the trip you have in mind. Wanderly matches it to places, plans the days and works out the budget.</p>

          <form className="pass" onSubmit={search}>
            <label className="pass-field pass-main">
              <span>Trip idea</span>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="quiet beach, honeymoon, tiger safari…" />
            </label>
            <label className="pass-field">
              <span>Type</span>
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="all">Any</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <button className="btn btn-accent pass-go">Find trips</button>
          </form>
        </div>
      </section>

      <section className="wrap">
        <div className="section-head">
          <div>
            <h2>{feed.personalised ? 'Picked for you' : 'Popular right now'}</h2>
            <p className="muted">
              {feed.personalised
                ? 'Ranked by how closely each place matches your interests, favourites and past trips.'
                : <>Create an account and add interests to get matches ranked for you. <Link to="/register">Sign up</Link></>}
            </p>
          </div>
          <Link to="/destinations" className="btn btn-outline">See all</Link>
        </div>
        <div className="grid">
          {feed.items.map((d) => <DestinationCard key={d._id} dest={d} />)}
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <h2>What the AI does for you</h2>
          <div className="feature-grid">
            <article><h3>Smart matching</h3><p>Search by meaning, not just names. Text similarity (TF-IDF) scores every destination against what you type.</p></article>
            <article><h3>Itinerary planner</h3><p>Get a day-by-day plan and budget split for any destination, trip length and travel style.</p></article>
            <article><h3>Travel assistant</h3><p>Ask questions in plain language. Answers are grounded in the destinations stored in the database.</p></article>
            <article><h3>Review sentiment</h3><p>Every review is analysed so you see at a glance how travellers really felt.</p></article>
          </div>
        </div>
      </section>
    </>
  );
}
