import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { ReactNode } from 'react';
import { api, setToken, getToken } from '@/lib/api';
import type { UserProfile } from '@/lib/api';

interface AuthState {
  user: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (name: string, email: string, password: string, phone?: string) => Promise<{ user: UserProfile; verificationCode: string }>;
  googleLogin: () => Promise<UserProfile>;
  logout: () => void;
  refresh: () => Promise<void>;
  verify: (code: string) => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!getToken()) { setUser(null); setLoading(false); return; }
    try {
      const { user } = await api.get('/auth/me');
      setUser(user);
    } catch {
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const login = async (email: string, password: string) => {
    const data = await api.post('/auth/login', { email, password });
    setToken(data.token);
    setUser(data.user);
    return data.user as UserProfile;
  };

  const register = async (name: string, email: string, password: string, phone?: string) => {
    const data = await api.post('/auth/register', { name, email, password, phone });
    setToken(data.token);
    setUser(data.user);
    return { user: data.user as UserProfile, verificationCode: data.verificationCode as string };
  };

  const googleLogin = async () => {
    // Simulated Google OAuth — in production this would follow the OAuth 2.0 redirect flow
    const data = await api.post('/auth/google', { email: 'traveler.google@gmail.com', name: 'Google Traveler' });
    setToken(data.token);
    setUser(data.user);
    return data.user as UserProfile;
  };

  const verify = async (code: string) => {
    const { user } = await api.post('/auth/verify', { code });
    setUser(user);
  };

  const logout = () => {
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, googleLogin, logout, refresh, verify }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
