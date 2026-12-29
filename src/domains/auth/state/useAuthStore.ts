/**
 * Isolated Zustand store for Firebase Authentication state and modal visibility.
 * Dynamically imports authService so vendor-firebase stays out of the initial entry bundle.
 */

import { create } from 'zustand';
import { isFirebaseEnvConfigured } from '../../../lib/firebaseEnv';
import { useTrackerStore } from '../../tracker/state/store';
import { AUTH_ACCOUNT_COPY } from '../config/authCopy';
import type { AuthUser } from '../services/authService';

export type AuthStatus = 'idle' | 'loading' | 'authenticated' | 'unauthenticated';
export type AuthModalMode = 'login' | 'signup' | 'forgot';

interface AuthState {
  readonly user: AuthUser | null;
  readonly status: AuthStatus;
  readonly isConfigured: boolean;
  readonly authModalOpen: boolean;
  readonly authModalMode: AuthModalMode;
  readonly isSigningOut: boolean;
  initAuthListener: () => () => void;
  setAuthenticatedUser: (user: AuthUser | null) => void;
  openAuthModal: (mode?: AuthModalMode) => void;
  closeAuthModal: () => void;
  setAuthModalMode: (mode: AuthModalMode) => void;
  signOut: () => Promise<void>;
}

let activeUnsubscribe: (() => void) | null = null;
let listenerInitialized = false;

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  status: isFirebaseEnvConfigured() ? 'idle' : 'unauthenticated',
  isConfigured: isFirebaseEnvConfigured(),
  authModalOpen: false,
  authModalMode: 'login',
  isSigningOut: false,

  initAuthListener: () => {
    if (!isFirebaseEnvConfigured()) {
      set({ isConfigured: false, status: 'unauthenticated', user: null });
      return () => {};
    }
    if (listenerInitialized) return activeUnsubscribe ?? (() => {});
    listenerInitialized = true;
    let cancelled = false;
    set({ status: 'loading', isConfigured: true });

    void import('../services/authService').then(({ subscribeToAuthState }) => {
      if (cancelled) return;
      activeUnsubscribe = subscribeToAuthState((user) => {
        set({ user, status: user ? 'authenticated' : 'unauthenticated' });
      });
    });

    return () => {
      cancelled = true;
      if (activeUnsubscribe) {
        activeUnsubscribe();
        activeUnsubscribe = null;
      }
      listenerInitialized = false;
    };
  },

  setAuthenticatedUser: (user) => set({ user, status: user ? 'authenticated' : 'unauthenticated' }),
  openAuthModal: (mode = 'login') => set({ authModalOpen: true, authModalMode: mode }),
  closeAuthModal: () => set({ authModalOpen: false }),
  setAuthModalMode: (authModalMode) => set({ authModalMode }),

  signOut: async () => {
    set({ isSigningOut: true });
    const { logoutUser } = await import('../services/authService');
    const res = await logoutUser();
    set({ isSigningOut: false });
    const toast = useTrackerStore.getState().showToast;
    if (!res.ok) { toast(res.error, { tone: 'warning' }); return; }
    set({ user: null, status: 'unauthenticated' });
    toast(AUTH_ACCOUNT_COPY.signOutSuccess, { tone: 'info' });
  },
}));
