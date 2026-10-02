import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-in">
        <div>
          <div className="logo">wanderly</div>
          <p className="muted-light">AI-assisted trip planning for India and beyond. MSc IT final-year project.</p>
        </div>
        <div className="footer-links">
          <Link to="/destinations">Destinations</Link>
          <Link to="/planner">AI planner</Link>
          <Link to="/trips">My trips</Link>
        </div>
      </div>
    </footer>
  );
}
