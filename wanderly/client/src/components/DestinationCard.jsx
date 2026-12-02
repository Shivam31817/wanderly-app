import { Link } from 'react-router-dom';
import { inr } from '../utils';
import DestImage from './DestImage';

export default function DestinationCard({ d, note }) {
  return (
    <Link to={`/destinations/${d._id}`} className="card">
      <div className="thumb">
        <DestImage d={d} />
        <span className="chip">{d.category}</span>
      </div>
      <div className="cbody">
        <div className="row"><h3>{d.name}</h3><span className="rate">{d.rating.toFixed(1)} / 5</span></div>
        <p className="muted">{d.description.slice(0, 80)}...</p>
        {note && <p className="why">{note}</p>}
        <div className="row"><strong>{inr(d.price)}</strong><span className="muted">{d.days} days</span></div>
      </div>
    </Link>
  );
}