import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { STORAGE_KEYS } from '../constants/market';
import { ApiError, registerUnauthorizedHandler } from '../services/api/client';
import { authService, RegisterPayload, UpdateProfilePayload } from '../services/auth/authService';
import { User } from '../types';
import { useNetwork } from './NetworkContext';

interface AuthContextValue {
  user: User | null;
  isGuest: boolean;
  bootstrapping: boolean;
  hasSeenOnboarding: boolean;
  sessionNotice: string;
  clearSessionNotice: () => void;
  completeOnboarding: () => Promise<void>;
  continueAsGuest: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<{ user: User; verificationEmailPreviewed: boolean }>;
  updateProfile: (payload: UpdateProfilePayload) => Promise<User>;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { reconnectedTick } = useNetwork();
  const [user, setUser] = useState<User | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [bootstrapping, setBootstrapping] = useState(true);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(false);
  const [sessionNotice, setSessionNotice] = useState('');
  const [pendingSessionValidation, setPendingSessionValidation] = useState(false);

  const clearToken = useCallback(async () => {
    await SecureStore.deleteItemAsync(STORAGE_KEYS.AUTH_TOKEN).catch(() => undefined);
  }, []);

  const handleUnauthorized = useCallback(async () => {
    await clearToken();
    setUser(null);
    setPendingSessionValidation(false);
    setSessionNotice('Your session expired. Please sign in again.');
  }, [clearToken]);

  useEffect(() => {
    registerUnauthorizedHandler(handleUnauthorized);
    return () => registerUnauthorizedHandler(null);
  }, [handleUnauthorized]);

  const validateStoredSession = useCallback(async () => {
    const token = await SecureStore.getItemAsync(STORAGE_KEYS.AUTH_TOKEN).catch(() => null);
    if (!token) {
      setUser(null);
      setPendingSessionValidation(false);
      return;
    }

    try {
      const data = await authService.getMe();
      setUser(data.user);
      setIsGuest(false);
      setPendingSessionValidation(false);
    } catch (error) {
      if (error instanceof ApiError && error.kind === 'auth') {
        await clearToken();
        setUser(null);
        setPendingSessionValidation(false);
      } else {
        // Keep token intact when offline or backend is temporarily unreachable.
        setPendingSessionValidation(true);
      }
    }
  }, [clearToken]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const seen = await SecureStore.getItemAsync(STORAGE_KEYS.ONBOARDING_SEEN).catch(() => null);
        if (active) {
          setHasSeenOnboarding(seen === 'true');
        }
        await validateStoredSession();
      } finally {
        if (active) setBootstrapping(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [validateStoredSession]);

  // Re-validate session automatically when internet connectivity returns.
  useEffect(() => {
    if (reconnectedTick > 0 && pendingSessionValidation) {
      void validateStoredSession();
    }
  }, [reconnectedTick, pendingSessionValidation, validateStoredSession]);

  const completeOnboarding = async () => {
    await SecureStore.setItemAsync(STORAGE_KEYS.ONBOARDING_SEEN, 'true');
    setHasSeenOnboarding(true);
  };

  const continueAsGuest = async () => {
    await completeOnboarding();
    setIsGuest(true);
  };

  const login = async (email: string, password: string): Promise<User> => {
    const data = await authService.login(email, password);
    await SecureStore.setItemAsync(STORAGE_KEYS.AUTH_TOKEN, data.token);
    await completeOnboarding();
    setUser(data.user);
    setIsGuest(false);
    setPendingSessionValidation(false);
    setSessionNotice('');
    return data.user;
  };

  const register = async (
    payload: RegisterPayload
  ): Promise<{ user: User; verificationEmailPreviewed: boolean }> => {
    const data = await authService.register(payload);
    await SecureStore.setItemAsync(STORAGE_KEYS.AUTH_TOKEN, data.token);
    await completeOnboarding();
    setUser(data.user);
    setIsGuest(false);
    setPendingSessionValidation(false);
    setSessionNotice('');
    return { user: data.user, verificationEmailPreviewed: data.verificationEmailPreviewed ?? false };
  };

  const updateProfile = async (payload: UpdateProfilePayload): Promise<User> => {
    const data = await authService.updateMe(payload);
    setUser(data.user);
    return data.user;
  };

  const refreshUser = useCallback(async () => {
    await validateStoredSession();
  }, [validateStoredSession]);

  const logout = async () => {
    await authService.logout().catch(() => undefined);
    await clearToken();
    setUser(null);
    setIsGuest(true);
    setPendingSessionValidation(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isGuest,
        bootstrapping,
        hasSeenOnboarding,
        sessionNotice,
        clearSessionNotice: () => setSessionNotice(''),
        completeOnboarding,
        continueAsGuest,
        login,
        register,
        updateProfile,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
