import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header className="nav">
      <Link to="/" className="logo" onClick={close}>wanderly</Link>
      <button className="nav-toggle" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen(!open)}>Menu</button>
      <nav className={open ? 'open' : ''}>
        <NavLink to="/destinations" onClick={close}>Destinations</NavLink>
        <NavLink to="/planner" onClick={close}>AI planner</NavLink>
        {user && <NavLink to="/trips" onClick={close}>My trips</NavLink>}
        {user?.role === 'admin' && <NavLink to="/admin" onClick={close}>Dashboard</NavLink>}
        <span className="nav-spacer" />
        {user ? (
          <>
            <span className="nav-user">Hi, {user.name.split(' ')[0]}</span>
            <button className="btn btn-ghost-light" onClick={() => { logout(); close(); navigate('/'); }}>Log out</button>
          </>
        ) : (
          <>
            <NavLink to="/login" onClick={close}>Log in</NavLink>
            <Link className="btn btn-accent" to="/register" onClick={close}>Create account</Link>
          </>
        )}
      </nav>
    </header>
  );
}
