import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppUser, AuthProvider } from '../auth/authProvider';
import { EMAIL_FOR_LINK_KEY, useAuthStore } from './authStore';
import { copy } from '../copy/es';

function makeFakeProvider(): AuthProvider & { emit(user: AppUser | null): void } {
  let listener: ((user: AppUser | null) => void) | undefined;
  return {
    onUserChange(callback) {
      listener = callback;
      return () => { listener = undefined; };
    },
    signInWithGoogle: vi.fn(async () => {}),
    signOut: vi.fn(async () => {}),
    sendSignInLink: vi.fn(async () => {}),
    isSignInLink: vi.fn((url: string) => url.includes('oobCode=')),
    completeSignInLink: vi.fn(async () => {}),
    emit(user) {
      listener?.(user);
    },
  };
}

describe('authStore', () => {
  beforeEach(() => {
    useAuthStore.setState({ provider: makeFakeProvider(), user: null, status: 'loading', error: null, linkSentTo: null, linkStatus: 'idle' });
    localStorage.clear();
  });

  it('arranca en loading hasta que el proveedor informa el usuario', () => {
    const provider = makeFakeProvider();
    useAuthStore.getState().configureProvider(provider);
    expect(useAuthStore.getState().status).toBe('loading');

    provider.emit(null);
    expect(useAuthStore.getState().status).toBe('signedOut');
  });

  it('pasa a signedIn cuando el proveedor informa un usuario', () => {
    const provider = makeFakeProvider();
    useAuthStore.getState().configureProvider(provider);

    const user: AppUser = { email: 'juanm@example.com', displayName: 'Juan', photoURL: null };
    provider.emit(user);

    expect(useAuthStore.getState().status).toBe('signedIn');
    expect(useAuthStore.getState().user).toEqual(user);
  });

  it('signInWithGoogle delega en el proveedor configurado', async () => {
    const provider = makeFakeProvider();
    useAuthStore.getState().configureProvider(provider);

    await useAuthStore.getState().signInWithGoogle();

    expect(provider.signInWithGoogle).toHaveBeenCalledOnce();
  });

  it('signOut delega en el proveedor configurado', async () => {
    const provider = makeFakeProvider();
    useAuthStore.getState().configureProvider(provider);

    await useAuthStore.getState().signOut();

    expect(provider.signOut).toHaveBeenCalledOnce();
  });

  it('guarda un mensaje de error si signInWithGoogle rechaza, y lo limpia al reintentar', async () => {
    const provider = makeFakeProvider();
    provider.signInWithGoogle = vi.fn(async () => { throw new Error('popup bloqueado'); });
    useAuthStore.getState().configureProvider(provider);

    await useAuthStore.getState().signInWithGoogle();
    expect(useAuthStore.getState().error).toBe(copy.login.signInError);

    // Un reintento (aunque también falle) arranca limpiando el error viejo.
    provider.signInWithGoogle = vi.fn(async () => {});
    await useAuthStore.getState().signInWithGoogle();
    expect(useAuthStore.getState().error).toBeNull();
  });

  it('guarda un mensaje de error si signOut rechaza', async () => {
    const provider = makeFakeProvider();
    provider.signOut = vi.fn(async () => { throw new Error('red caída'); });
    useAuthStore.getState().configureProvider(provider);

    await useAuthStore.getState().signOut();
    expect(useAuthStore.getState().error).toBe(copy.login.signOutError);
  });

  it('desinscribe del proveedor anterior al reconfigurarse', () => {
    const providerA = makeFakeProvider();
    const providerB = makeFakeProvider();
    const userA: AppUser = { email: 'a@example.com', displayName: 'A', photoURL: null };
    const userB: AppUser = { email: 'b@example.com', displayName: 'B', photoURL: null };

    // Configurar con A
    useAuthStore.getState().configureProvider(providerA);
    providerA.emit(userA);
    expect(useAuthStore.getState().user).toEqual(userA);

    // Reconfigurarse con B
    useAuthStore.getState().configureProvider(providerB);
    providerB.emit(userB);
    expect(useAuthStore.getState().user).toEqual(userB);

    // El listener de A debe estar desuscrito: emitir con A no debe cambiar el estado
    providerA.emit({ email: 'changed@example.com', displayName: 'Changed', photoURL: null });
    expect(useAuthStore.getState().user).toEqual(userB);
  });

  describe('link por email', () => {
    const LINK = 'https://bdaysynch.web.app/?apiKey=x&oobCode=abc&mode=signIn';

    it('envía el link con el email normalizado y lo recuerda en el dispositivo', async () => {
      const provider = makeFakeProvider();
      useAuthStore.getState().configureProvider(provider, 'https://bdaysynch.web.app/');
      await useAuthStore.getState().sendLink('  Ana@Oficina.com ');
      expect(provider.sendSignInLink).toHaveBeenCalledWith('ana@oficina.com');
      expect(useAuthStore.getState().linkSentTo).toBe('ana@oficina.com');
      expect(localStorage.getItem(EMAIL_FOR_LINK_KEY)).toBe('ana@oficina.com');
    });

    it('rechaza un email inválido sin llamar al proveedor', async () => {
      const provider = makeFakeProvider();
      useAuthStore.getState().configureProvider(provider, 'https://bdaysynch.web.app/');
      await useAuthStore.getState().sendLink('no-es-mail');
      expect(provider.sendSignInLink).not.toHaveBeenCalled();
      expect(useAuthStore.getState().error).toBe(copy.login.invalidEmail);
    });

    it('si el envío falla muestra un error', async () => {
      const provider = makeFakeProvider();
      provider.sendSignInLink = vi.fn(async () => { throw new Error('cuota'); });
      useAuthStore.getState().configureProvider(provider, 'https://bdaysynch.web.app/');
      await useAuthStore.getState().sendLink('ana@x.com');
      expect(useAuthStore.getState().error).toBe(copy.login.linkSendError);
      expect(useAuthStore.getState().linkSentTo).toBeNull();
    });

    it('al abrir el link en el mismo dispositivo completa el ingreso solo', async () => {
      localStorage.setItem(EMAIL_FOR_LINK_KEY, 'ana@x.com');
      const provider = makeFakeProvider();
      useAuthStore.getState().configureProvider(provider, LINK);
      await vi.waitFor(() => expect(provider.completeSignInLink).toHaveBeenCalledWith('ana@x.com', LINK));
      await vi.waitFor(() => expect(useAuthStore.getState().linkStatus).toBe('idle'));
      expect(localStorage.getItem(EMAIL_FOR_LINK_KEY)).toBeNull();
    });

    it('en otro dispositivo pide el email y después completa', async () => {
      const provider = makeFakeProvider();
      useAuthStore.getState().configureProvider(provider, LINK);
      expect(useAuthStore.getState().linkStatus).toBe('needsEmail');
      expect(provider.completeSignInLink).not.toHaveBeenCalled();
      await useAuthStore.getState().completeLink('Ana@x.com');
      expect(provider.completeSignInLink).toHaveBeenCalledWith('ana@x.com', LINK);
      expect(useAuthStore.getState().linkStatus).toBe('idle');
    });

    it('si el link venció avisa y vuelve al ingreso normal', async () => {
      const provider = makeFakeProvider();
      provider.completeSignInLink = vi.fn(async () => { throw new Error('expired'); });
      useAuthStore.getState().configureProvider(provider, LINK);
      await useAuthStore.getState().completeLink('ana@x.com');
      expect(useAuthStore.getState().error).toBe(copy.login.linkError);
      expect(useAuthStore.getState().linkStatus).toBe('idle');
    });

    it('una URL normal no dispara nada', () => {
      const provider = makeFakeProvider();
      useAuthStore.getState().configureProvider(provider, 'https://bdaysynch.web.app/');
      expect(useAuthStore.getState().linkStatus).toBe('idle');
      expect(provider.completeSignInLink).not.toHaveBeenCalled();
    });
  });
});
