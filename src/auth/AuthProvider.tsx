import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import type { AuthUser } from '../../shared/types';
import { fetchCurrentUser, login as loginRequest, logout as logoutRequest, register as registerRequest } from '@/lib/auth-api';

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  login: (payload: { email: string; password: string }) => Promise<void>;
  register: (payload: { name: string; email: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const me = await fetchCurrentUser();
      setUser(me);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void refreshUser();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      login: async (payload) => {
        const authenticatedUser = await loginRequest(payload);
        setUser(authenticatedUser);
      },
      register: async (payload) => {
        const authenticatedUser = await registerRequest(payload);
        setUser(authenticatedUser);
      },
      logout: async () => {
        await logoutRequest();
        setUser(null);
      },
      refreshUser,
    }),
    [isLoading, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth precisa ser usado dentro de AuthProvider.');
  }

  return context;
}
