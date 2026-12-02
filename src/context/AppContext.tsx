import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as fbSignOut, type User } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { syncUserAccount } from '../services/firestoreService';
import { TRANSLATIONS } from '../lib/i18n';
import type { LanguageCode, UserPrivateInfo, UserPublicProfile } from '../types/fashion';

export interface ProviderStatus {
  gemini: { configured: boolean; model: string };
  stripe: { configured: boolean; webhookConfigured: boolean };
  shopify: { configured: boolean };
  woocommerce: { configured: boolean };
  videoRendering: { configured: boolean; note: string };
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface AppContextValue {
  user: User | null;
  authReady: boolean;
  userProfile: UserPublicProfile | null;
  userPrivate: UserPrivateInfo | null;
  isAdmin: boolean;
  providerStatus: ProviderStatus | null;
  language: LanguageCode;
  setGuestLanguage: (lang: LanguageCode) => void;
  t: (typeof TRANSLATIONS)['en'];
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshAccount: () => Promise<void>;
  updateLocalCredits: (newBalance: number) => void;
  apiFetch: <T = unknown>(url: string, init?: RequestInit) => Promise<T>;
  notify: (type: ToastMessage['type'], text: string) => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const ADMIN_EMAIL = 'sevenjoel326@gmail.com';

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [idToken, setIdToken] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<UserPublicProfile | null>(null);
  const [userPrivate, setUserPrivate] = useState<UserPrivateInfo | null>(null);
  const [providerStatus, setProviderStatus] = useState<ProviderStatus | null>(null);
  const [guestLanguage, setGuestLanguage] = useState<LanguageCode>('en');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((type: ToastMessage['type'], text: string) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const refreshAccount = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) return;
    try {
      const token = await current.getIdToken();
      setIdToken(token);
      const synced = await syncUserAccount(current);
      setUserProfile(synced.publicProfile);
      setUserPrivate(synced.privateInfo);
    } catch (err) {
      console.error('Account sync error:', err);
    }
  }, []);

  useEffect(() => {
    fetch('/api/providers/status')
      .then((r) => r.json())
      .then((d: ProviderStatus) => setProviderStatus(d))
      .catch(() => {});

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      if (fbUser) {
        try {
          const token = await fbUser.getIdToken();
          setIdToken(token);
          const synced = await syncUserAccount(fbUser);
          setUserProfile(synced.publicProfile);
          setUserPrivate(synced.privateInfo);
        } catch (err) {
          console.error('Failed to sync profile:', err);
        }
      } else {
        setIdToken(null);
        setUserProfile(null);
        setUserPrivate(null);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const token = await result.user.getIdToken();
      setIdToken(token);
      const synced = await syncUserAccount(result.user);
      setUserProfile(synced.publicProfile);
      setUserPrivate(synced.privateInfo);
      notify('success', `Welcome to Fashion Verse AI, ${synced.publicProfile.displayName}.`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Google sign-in was canceled or blocked.';
      notify('error', message);
      throw err;
    }
  }, [notify]);

  const signOut = useCallback(async () => {
    await fbSignOut(auth);
    setIdToken(null);
    setUserProfile(null);
    setUserPrivate(null);
    notify('info', 'Signed out of Fashion Verse AI.');
  }, [notify]);

  const updateLocalCredits = useCallback((newBalance: number) => {
    setUserPrivate((prev) => (prev ? { ...prev, creditsBalance: newBalance } : prev));
  }, []);

  const apiFetch = useCallback(
    async <T = unknown>(url: string, init: RequestInit = {}): Promise<T> => {
      const current = auth.currentUser;
      const freshToken = current ? await current.getIdToken() : idToken;
      const headers = new Headers(init.headers);
      if (freshToken) {
        headers.set('Authorization', `Bearer ${freshToken}`);
      }
      if (!(init.body instanceof FormData) && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      const res = await fetch(url, { ...init, headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
      }
      return data as T;
    },
    [idToken]
  );

  const language: LanguageCode = userPrivate?.language || guestLanguage;
  const isAdmin = Boolean(user?.emailVerified && user?.email?.toLowerCase() === ADMIN_EMAIL);

  return (
    <AppContext.Provider
      value={{
        user,
        authReady,
        userProfile,
        userPrivate,
        isAdmin,
        providerStatus,
        language,
        setGuestLanguage,
        t: TRANSLATIONS[language],
        signInWithGoogle,
        signOut,
        refreshAccount,
        updateLocalCredits,
        apiFetch,
        notify,
        toasts,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
