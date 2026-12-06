import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api/client.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem('sahulat_token'));

  useEffect(() => {
    if (!localStorage.getItem('sahulat_token')) return;
    api.get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => localStorage.removeItem('sahulat_token'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener('sahulat:logout', onLogout);
    return () => window.removeEventListener('sahulat:logout', onLogout);
  }, []);

  const finish = (data) => {
    localStorage.setItem('sahulat_token', data.token);
    setUser(data.user);
    return data.user;
  };
  const login = useCallback(async (email, password) => finish((await api.post('/auth/login', { email, password })).data), []);
  const register = useCallback(async (payload) => finish((await api.post('/auth/register', payload)).data), []);
  const logout = useCallback(() => { localStorage.removeItem('sahulat_token'); setUser(null); }, []);
  const refreshUser = useCallback(async () => { const res = await api.get('/auth/me'); setUser(res.data.user); }, []);

  const value = useMemo(() => ({ user, loading, login, register, logout, refreshUser }), [user, loading, login, register, logout, refreshUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
