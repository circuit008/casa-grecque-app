import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { fetchMe } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkAuth = useCallback(async () => {
    // Skip when returning from OAuth — AuthCallback establishes the session first.
    if (window.location.hash?.includes('access_token=')) { setLoading(false); return; }
    try {
      const res = await fetchMe();
      setUser(res.user || null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { checkAuth(); }, [checkAuth]);

  const signIn = (data) => setUser({
    email: data.user.email,
    name: data.user.name,
    picture: data.user.picture,
    phone: data.user.phone || '',
    address: data.user.address || '',
  });
  const updateProfile = (profile) => setUser((current) => current ? { ...current, ...profile } : current);
  const signOut = () => setUser(null);

  return <AuthContext.Provider value={{ user, loading, signIn, signOut, updateProfile, refresh: checkAuth }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
