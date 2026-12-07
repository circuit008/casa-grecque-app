import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { fetchMe } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const authVersion = useRef(0);

  const checkAuth = useCallback(async () => {
    // Skip when returning from OAuth — AuthCallback establishes the session first.
    if (window.location.hash?.includes('access_token=')) { setLoading(false); return; }
    const version = authVersion.current;
    try {
      const res = await fetchMe();
      if (version === authVersion.current) setUser(res.user || null);
    } catch {
      if (version === authVersion.current) setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { checkAuth(); }, [checkAuth]);

  const signIn = useCallback((data) => {
    authVersion.current += 1;
    setUser({
      email: data.user.email,
      name: data.user.name,
      picture: data.user.picture,
      phone: data.user.phone || '',
      address: data.user.address || '',
    });
  }, []);
  const updateProfile = (profile) => setUser((current) => current ? { ...current, ...profile } : current);
  const signOut = () => { authVersion.current += 1; setUser(null); };

  return <AuthContext.Provider value={{ user, loading, signIn, signOut, updateProfile, refresh: checkAuth }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
