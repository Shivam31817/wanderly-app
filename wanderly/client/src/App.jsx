import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import ChatWidget from './components/ChatWidget.jsx';
import { useAuth } from './context/AuthContext.jsx';
import Home from './pages/Home.jsx';
import Destinations from './pages/Destinations.jsx';
import DestinationDetail from './pages/DestinationDetail.jsx';
import Planner from './pages/Planner.jsx';
import Trips from './pages/Trips.jsx';
import Auth from './pages/Auth.jsx';
import Admin from './pages/Admin.jsx';

function Guard({ children, admin }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="page center-note">Loading…</div>;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (admin && user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { pathname } = useLocation();
  
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/destinations" element={<Destinations />} />
          <Route path="/destinations/:id" element={<DestinationDetail />} />
          <Route path="/planner" element={<Guard><Planner /></Guard>} />
          <Route path="/trips" element={<Guard><Trips /></Guard>} />
          <Route path="/admin" element={<Guard admin><Admin /></Guard>} />
          <Route path="/login" element={<Auth mode="login" />} />
          <Route path="/register" element={<Auth mode="register" />} />
          <Route path="*" element={<div className="page center-note">That page doesn't exist. <a href="/">Go home</a></div>} />
        </Routes>
      </main>
      <Footer />
      <ChatWidget />
    </>
  );
}