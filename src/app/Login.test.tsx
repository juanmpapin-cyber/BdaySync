import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthProvider } from '../auth/authProvider';
import { copy } from '../copy/es';
import { useAuthStore } from '../store/authStore';
import { Login } from './Login';

function fakeProvider(over: Partial<AuthProvider> = {}): AuthProvider {
  return {
    onUserChange(cb) { cb(null); return () => {}; },
    signInWithGoogle: vi.fn(async () => {}),
    signOut: vi.fn(async () => {}),
    sendSignInLink: vi.fn(async () => {}),
    isSignInLink: (url) => url.includes('oobCode='),
    completeSignInLink: vi.fn(async () => {}),
    ...over,
  };
}

describe('Login', () => {
  beforeEach(() => {
    useAuthStore.setState({ error: null, linkSentTo: null, linkStatus: 'idle' });
    localStorage.clear();
  });

  it('ofrece Google y el link por email', () => {
    useAuthStore.getState().configureProvider(fakeProvider(), 'https://app/');
    render(<Login />);
    expect(screen.getByRole('button', { name: copy.login.action })).toBeInTheDocument();
    expect(screen.getByLabelText(copy.login.emailLabel)).toBeInTheDocument();
  });

  it('pide el link y muestra a dónde se envió, con el aviso de correo no deseado', async () => {
    const provider = fakeProvider();
    useAuthStore.getState().configureProvider(provider, 'https://app/');
    render(<Login />);
    await userEvent.type(screen.getByLabelText(copy.login.emailLabel), 'ana@oficina.com');
    await userEvent.click(screen.getByRole('button', { name: copy.login.sendLink }));
    expect(provider.sendSignInLink).toHaveBeenCalledWith('ana@oficina.com');
    expect(screen.getByText(copy.login.linkSent('ana@oficina.com'))).toBeInTheDocument();
    expect(screen.getByText(copy.login.checkSpam)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: copy.login.otherEmail }));
    expect(screen.getByLabelText(copy.login.emailLabel)).toBeInTheDocument();
  });

  it('con un link abierto en otro dispositivo pide confirmar el email', async () => {
    const provider = fakeProvider();
    useAuthStore.getState().configureProvider(provider, 'https://app/?oobCode=1');
    render(<Login />);
    expect(screen.getByText(copy.login.confirmTitle)).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText(copy.login.emailLabel), 'ana@x.com');
    await userEvent.click(screen.getByRole('button', { name: copy.login.confirmAction }));
    expect(provider.completeSignInLink).toHaveBeenCalledWith('ana@x.com', 'https://app/?oobCode=1');
  });

  it('muestra el error de email inválido', async () => {
    useAuthStore.getState().configureProvider(fakeProvider(), 'https://app/');
    render(<Login />);
    await userEvent.type(screen.getByLabelText(copy.login.emailLabel), 'nope');
    await userEvent.click(screen.getByRole('button', { name: copy.login.sendLink }));
    expect(screen.getByRole('alert')).toHaveTextContent(copy.login.invalidEmail);
  });
});
