import { create } from 'zustand';
import type { AppUser, AuthProvider } from '../auth/authProvider';
import { copy } from '../copy/es';

const noopProvider: AuthProvider = {
  onUserChange(callback) {
    callback(null);
    return () => {};
  },
  async signInWithGoogle() {},
  async sendSignInLink() {},
  isSignInLink: () => false,
  async completeSignInLink() {},
  async signOut() {},
};

/** Dónde se recuerda el email al que se pidió el link, para completar el ingreso sin volver a pedirlo. */
export const EMAIL_FOR_LINK_KEY = 'bdaysync.emailForSignIn';

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
function remember(email: string): void {
  try { storage()?.setItem(EMAIL_FOR_LINK_KEY, email); } catch { /* modo privado: se pedirá el email al volver */ }
}
function recall(): string | null {
  try { return storage()?.getItem(EMAIL_FOR_LINK_KEY) ?? null; } catch { return null; }
}
function forget(): void {
  try { storage()?.removeItem(EMAIL_FOR_LINK_KEY); } catch { /* nada que limpiar */ }
}
/** Saca el código del link de la barra de direcciones (sirve una sola vez). */
function cleanUrl(): void {
  try { window.history.replaceState(null, '', '/'); } catch { /* sin history: no importa */ }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const normalize = (email: string) => email.trim().toLowerCase();

interface AuthState {
  provider: AuthProvider;
  user: AppUser | null;
  status: 'loading' | 'signedOut' | 'signedIn';
  error: string | null;
  /** Email al que se mandó el último link, para mostrar "revisa tu correo". */
  linkSentTo: string | null;
  /** needsEmail: se abrió un link en un dispositivo que no recuerda el email. */
  linkStatus: 'idle' | 'sending' | 'needsEmail' | 'completing';
  configureProvider(provider: AuthProvider, currentUrl?: string): void;
  signInWithGoogle(): Promise<void>;
  sendLink(email: string): Promise<void>;
  completeLink(email: string): Promise<void>;
  resetLink(): void;
  signOut(): Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => {
  let unsubscribePrevious: (() => void) | undefined;
  let linkUrl: string | null = null;

  return {
    provider: noopProvider,
    user: null,
    status: 'loading',
    error: null,
    linkSentTo: null,
    linkStatus: 'idle',

    configureProvider(provider, currentUrl) {
      // Clean up previous listener before subscribing to the new provider
      if (unsubscribePrevious) {
        unsubscribePrevious();
      }

      set({ provider, status: 'loading' });
      unsubscribePrevious = provider.onUserChange((user) => {
        set({ user, status: user === null ? 'signedOut' : 'signedIn' });
      });

      linkUrl = currentUrl !== undefined && provider.isSignInLink(currentUrl) ? currentUrl : null;
      if (linkUrl === null) return;
      const stored = recall();
      if (stored === null) set({ linkStatus: 'needsEmail' });
      else void get().completeLink(stored);
    },

    async sendLink(raw) {
      const email = normalize(raw);
      if (!EMAIL_RE.test(email)) {
        set({ error: copy.login.invalidEmail });
        return;
      }
      set({ error: null, linkStatus: 'sending' });
      try {
        await get().provider.sendSignInLink(email);
        remember(email);
        set({ linkSentTo: email, linkStatus: 'idle' });
      } catch {
        set({ error: copy.login.linkSendError, linkStatus: 'idle' });
      }
    },

    async completeLink(raw) {
      const url = linkUrl;
      if (url === null) return;
      const email = normalize(raw);
      set({ error: null, linkStatus: 'completing' });
      try {
        await get().provider.completeSignInLink(email, url);
        set({ linkStatus: 'idle', linkSentTo: null });
      } catch {
        set({ error: copy.login.linkError, linkStatus: 'idle' });
      } finally {
        linkUrl = null;
        forget();
        cleanUrl();
      }
    },

    resetLink() {
      set({ linkSentTo: null, error: null });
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
