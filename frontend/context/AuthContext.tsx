'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { User } from '../types';
import { fetchApi } from '../lib/api';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (details: {
    name: string;
    email: string;
    password: string;
    companyName: string;
    phone: string;
    state: string;
    city: string;
    postalCode: string;
    businessAddress: string;
    gstin?: string;
  }) => Promise<{ user: User; verificationEmailPreviewed: boolean }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function syncAdminSession(token?: string): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    if (token) {
      await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
    } else {
      await fetch('/api/auth/session', { method: 'DELETE' });
    }
  } catch {
    // Keep UI auth state authoritative; middleware will re-check on /admin/*.
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  // Prevents an in-flight bootstrap /auth/me check from clearing a newer login.
  const sessionGeneration = useRef(0);

  const refreshUser = useCallback(async () => {
    const generation = sessionGeneration.current;
    try {
      const res = await fetchApi<{ success: boolean; user: User }>('/auth/me');
      if (generation !== sessionGeneration.current) return;
      if (res.success && res.user) {
        setUser(res.user);
        await syncAdminSession(localStorage.getItem('token') || undefined);
      } else {
        setUser(null);
        localStorage.removeItem('token');
        await syncAdminSession();
      }
    } catch {
      if (generation !== sessionGeneration.current) return;
      setUser(null);
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
      }
      await syncAdminSession();
    } finally {
      if (generation === sessionGeneration.current) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string): Promise<User> => {
    const res = await fetchApi<{ success: boolean; token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    sessionGeneration.current += 1;
    if (res.token && typeof window !== 'undefined') {
      localStorage.setItem('token', res.token);
    }
    setUser(res.user);
    await syncAdminSession(res.token);
    return res.user;
  };

  const register = async (details: {
    name: string;
    email: string;
    password: string;
    companyName: string;
    phone: string;
    state: string;
    city: string;
    postalCode: string;
    businessAddress: string;
    gstin?: string;
  }): Promise<{ user: User; verificationEmailPreviewed: boolean }> => {
    const res = await fetchApi<{
      success: boolean;
      token: string;
      user: User;
      verificationEmailPreviewed?: boolean;
    }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(details),
    });

    sessionGeneration.current += 1;
    if (res.token && typeof window !== 'undefined') {
      localStorage.setItem('token', res.token);
    }
    setUser(res.user);
    await syncAdminSession(res.token);
    return { user: res.user, verificationEmailPreviewed: res.verificationEmailPreviewed ?? false };
  };

  const logout = async () => {
    // Reflect logged-out UI state immediately while the final Bearer logout
    // request still carries the token so the backend can revoke it.
    sessionGeneration.current += 1;
    setUser(null);
    try {
      await fetchApi('/auth/logout', { method: 'POST' });
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
      }
      await syncAdminSession();
    }
  };

  const isAdmin = user?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAdmin,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
