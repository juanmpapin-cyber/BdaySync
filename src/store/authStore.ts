import { create } from 'zustand';
import type { AppUser, AuthProvider } from '../auth/authProvider';
import { copy } from '../copy/es';

const noopProvider: AuthProvider = {
  onUserChange(callback) {
    callback(null);
    return () => {};
  },
  async signInWithGoogle() {},
  async signOut() {},
};

interface AuthState {
  provider: AuthProvider;
  user: AppUser | null;
  status: 'loading' | 'signedOut' | 'signedIn';
  error: string | null;
  configureProvider(provider: AuthProvider): void;
  signInWithGoogle(): Promise<void>;
  signOut(): Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => {
  let unsubscribePrevious: (() => void) | undefined;

  return {
    provider: noopProvider,
    user: null,
    status: 'loading',
    error: null,

    configureProvider(provider) {
      // Clean up previous listener before subscribing to the new provider
      if (unsubscribePrevious) {
        unsubscribePrevious();
      }

      set({ provider, status: 'loading' });
      unsubscribePrevious = provider.onUserChange((user) => {
        set({ user, status: user === null ? 'signedOut' : 'signedIn' });
      });
    },

    async signInWithGoogle() {
      set({ error: null });
      try {
        await get().provider.signInWithGoogle();
      } catch {
        // Popup bloqueado, cerrado por la persona, o error de red: son
        // comunes en producción y antes no dejaban ninguna señal visible.
        set({ error: copy.login.signInError });
      }
    },

    async signOut() {
      set({ error: null });
      try {
        await get().provider.signOut();
      } catch {
        set({ error: copy.login.signOutError });
      }
    },
  };
});
