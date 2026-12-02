import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { copy } from '../copy/es';
import { createMemoryRepository } from '../data/memoryRepository';
import { useAuthStore } from '../store/authStore';
import { useDataStore } from '../store/dataStore';
import { useSessionStore, type Role } from '../store/sessionStore';
import { App } from './App';

function renderApp(route = '/') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <App />
    </MemoryRouter>,
  );
}

function signIn(role: Role) {
  useAuthStore.setState({ status: 'signedIn', user: { email: 'yo@x.com', displayName: 'Yo', photoURL: null } });
  useSessionStore.setState({ role, email: 'yo@x.com' });
}

const ADMIN_NAV = [copy.nav.home, copy.nav.people, copy.nav.teams, copy.nav.draw, copy.nav.mine, copy.nav.settings];

describe('App', () => {
  beforeEach(() => {
    useAuthStore.setState({ status: 'loading', user: null, error: null });
    useSessionStore.setState({ role: 'loading', email: null });
    useDataStore.getState().configure(createMemoryRepository(), () => '2026-12-02');
  });

  it('muestra el botón de Google sin sesión', () => {
    useAuthStore.setState({ status: 'signedOut' });
    renderApp();
    expect(screen.getByRole('button', { name: copy.login.action })).toBeInTheDocument();
  });

  it('muestra el estado de carga mientras arranca', () => {
    renderApp();
    expect(screen.getByText(copy.login.loading)).toBeInTheDocument();
  });

  it('sin acceso muestra el aviso y permite cerrar sesión', () => {
    signIn('none');
    renderApp();
    expect(screen.getByText(copy.noAccess.title)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: copy.nav.signOut })).toBeInTheDocument();
  });

  it('un admin ve las seis secciones', () => {
    signIn('admin');
    renderApp();
    for (const label of ADMIN_NAV) expect(screen.getByRole('link', { name: label })).toBeInTheDocument();
  });

  it('un organizador solo ve Mis cumpleaños y /personas lo redirige', async () => {
    signIn('member');
    renderApp('/personas');
    expect(screen.getByRole('link', { name: copy.nav.mine })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: copy.nav.people })).not.toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: copy.mine.title })).toBeInTheDocument();
  });
});
