import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem('wanderly_token')) { setLoading(false); return; }
    api.get('/auth/me').then((r) => setUser(r.data.user)).catch(() => localStorage.removeItem('wanderly_token')).finally(() => setLoading(false));
  }, []);

  const authenticate = useCallback(async (path, body) => {
    const { data } = await api.post(`/auth/${path}`, body);
    localStorage.setItem('wanderly_token', data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = () => { localStorage.removeItem('wanderly_token'); setUser(null); };

  const toggleFavorite = async (id) => {
    const { data } = await api.post(`/auth/favorites/${id}`);
    setUser(data.user);
    return data.saved;
  };

  const updateProfile = async (body) => {
    const { data } = await api.put('/auth/me', body);
    setUser(data.user);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login: (b) => authenticate('login', b), register: (b) => authenticate('register', b), logout, toggleFavorite, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}
