import React, { createContext, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { api } from '../lib/api';
import { User } from '../types';

interface AuthValue {
  user: User | null;
  loading: boolean;
  hasSeenOnboarding: boolean;
  completeOnboarding: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (details: Record<string, string>) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(false);

  useEffect(() => {
    (async () => {
      const onboarding = await SecureStore.getItemAsync('seen_onboarding');
      setHasSeenOnboarding(onboarding === 'true');
      const token = await SecureStore.getItemAsync('auth_token');
      if (token) {
        try {
          const data = await api<{ success: boolean; user: User }>('/auth/me');
          setUser(data.user);
        } catch {
          await SecureStore.deleteItemAsync('auth_token');
        }
      }
      setLoading(false);
    })();
  }, []);

  const completeOnboarding = async () => {
    await SecureStore.setItemAsync('seen_onboarding', 'true');
    setHasSeenOnboarding(true);
  };

  const login = async (email: string, password: string) => {
    const data = await api<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    await SecureStore.setItemAsync('auth_token', data.token);
    setUser(data.user);
  };

  const register = async (details: Record<string, string>) => {
    const data = await api<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(details),
    });
    await SecureStore.setItemAsync('auth_token', data.token);
    setUser(data.user);
  };

  const logout = async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
    await SecureStore.deleteItemAsync('auth_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, hasSeenOnboarding, completeOnboarding, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
