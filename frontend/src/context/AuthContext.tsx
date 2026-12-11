import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  AUTH_EXPIRED_EVENT,
  clearStoredToken,
  getStoredToken,
  setStoredToken,
} from '../services/apiClient';
import { authApi } from '../services/authApi';
import type { User } from '../types/api';
import { AuthContext, type AuthContextValue } from './authContextValue';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      const token = getStoredToken();
      if (!token) {
        if (active) setIsLoading(false);
        return;
      }

      try {
        const currentUser = await authApi.me();
        if (active) {
          setUser(currentUser);
        }
      } catch {
        clearStoredToken();
        if (active) {
          setUser(null);
          setSessionNotice('Your session expired. Please log in again.');
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void restoreSession();

    const handleExpired = () => {
      setUser(null);
      setSessionNotice('Your session expired or became invalid. Please log in again.');
    };

    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpired);
    return () => {
      active = false;
      window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired);
    };
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<User> => {
    const result = await authApi.login({ email, password });
    setStoredToken(result.token);
    setUser(result.user);
    setSessionNotice(null);
    return result.user;
  }, []);

  const register = useCallback(
    async (name: string, email: string, password: string): Promise<User> => {
      const result = await authApi.register({ name, email, password });
      setStoredToken(result.token);
      setUser(result.user);
      setSessionNotice(null);
      return result.user;
    },
    [],
  );

  const logout = useCallback(() => {
    clearStoredToken();
    setUser(null);
  }, []);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'ADMIN',
      sessionNotice,
      clearSessionNotice,
      login,
      register,
      logout,
    }),
    [user, isLoading, sessionNotice, clearSessionNotice, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
