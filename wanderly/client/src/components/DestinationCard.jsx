import { Link } from 'react-router-dom';
import Cover from './Cover.jsx';
import Stars from './Stars.jsx';
import { inr } from '../utils';

export default function DestinationCard({ dest }) {
  return (
    <Link to={`/destinations/${dest._id}`} className="card dest-card">
      <Cover dest={dest}>
        {dest.matchScore ? <span className="match">{dest.matchScore}% match</span> : null}
      </Cover>
      <div className="card-body">
        <h3>{dest.name}</h3>
        <p className="muted small">{dest.tagline || dest.country}</p>
        <div className="card-foot">
          <span className="rating"><Stars value={dest.rating} size={14} /> <small>{dest.rating ? dest.rating.toFixed(1) : 'New'}</small></span>
          <span className="price"><strong>{inr(dest.pricePerDay)}</strong><small> /day</small></span>
        </div>
      </div>
    </Link>
  );
}
