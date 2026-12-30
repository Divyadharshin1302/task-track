import { createContext, useContext, useEffect, useState } from 'react';
import { api, TOKEN_KEY } from './api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));
  const [error, setError] = useState('');

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }

  // Restore the session after a page reload
  useEffect(() => {
    window.addEventListener('session-expired', logout);
    if (localStorage.getItem(TOKEN_KEY)) {
      api('/auth/me')
        .then((data) => setUser(data.user))
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false));
    }
    return () => window.removeEventListener('session-expired', logout);
  }, []);

  // mode is "login" or "register"
  async function authenticate(mode, form) {
    const data = await api(`/auth/${mode}`, { method: 'POST', body: form });
    localStorage.setItem(TOKEN_KEY, data.token);
    setError('');
    setUser(data.user);
  }

  return (
    <AuthContext.Provider value={{ user, loading, error, authenticate, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
