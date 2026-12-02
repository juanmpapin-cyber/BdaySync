import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { copy } from '../copy/es';
import type { Role } from '../store/sessionStore';
import { useAuthStore } from '../store/authStore';
import { makeCelebration, makePerson, makeTeam } from '../test/factories';
import { setupStores } from '../test/renderWithStores';
import { App } from './App';

/** Qué ve cada rol al entrar (por Google o por link: el rol depende solo del email). */
const seed = {
  teams: [makeTeam({ id: 't1', name: 'Ventas' })],
  people: [
    makePerson({ id: 'ana', name: 'Ana', email: 'ana@x.com', birthday: { month: 12, day: 10 } }),
    makePerson({ id: 'beto', name: 'Beto', email: 'beto@x.com', birthday: { month: 12, day: 20 } }),
    makePerson({ id: 'caro', name: 'Caro', email: 'caro@x.com', birthday: { month: 12, day: 28 } }),
  ],
  celebrations: [
    makeCelebration({ personId: 'beto', personName: 'Beto', year: 2026, date: '2026-12-20', organizerId: 'ana', organizerName: 'Ana', organizerEmail: 'ana@x.com' }),
    makeCelebration({ personId: 'caro', personName: 'Caro', year: 2026, date: '2026-12-28', organizerId: 'beto', organizerName: 'Beto', organizerEmail: 'beto@x.com' }),
  ],
};

const ADMIN_NAV = [copy.nav.home, copy.nav.people, copy.nav.teams, copy.nav.draw, copy.nav.mine, copy.nav.settings];

async function enterAs(role: Role, email: string, route = '/') {
  await setupStores(seed, { role, email });
  useAuthStore.setState({ status: 'signedIn', user: { email, displayName: null, photoURL: null }, error: null });
  return render(<MemoryRouter initialEntries={[route]}><App /></MemoryRouter>);
}

describe('roles', () => {
  beforeEach(() => {
    useAuthStore.setState({ status: 'loading', user: null, error: null });
  });

  it('admin: ve las seis secciones y los organizadores de los demás', async () => {
    await enterAs('admin', 'jefa@x.com');
    for (const label of ADMIN_NAV) expect(screen.getByRole('link', { name: label })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: copy.home.title })).toBeInTheDocument();
    expect(screen.getByText('Caro')).toBeInTheDocument();
  });

  it('organizador: solo Mis cumpleaños, con los que organiza y nada de los demás', async () => {
    await enterAs('member', 'ana@x.com');
    expect(screen.getByRole('link', { name: copy.nav.mine })).toBeInTheDocument();
    for (const label of ADMIN_NAV.filter((l) => l !== copy.nav.mine)) {
      expect(screen.queryByRole('link', { name: label })).not.toBeInTheDocument();
    }
    expect(await screen.findByRole('heading', { name: copy.mine.title })).toBeInTheDocument();
    expect(screen.getByText(/Beto/)).toBeInTheDocument();
    expect(screen.queryByText(/Caro/)).not.toBeInTheDocument();
  });

  it.each(['/personas', '/equipos', '/sorteo', '/ajustes', '/'])('organizador: %s lo devuelve a Mis cumpleaños', async (route) => {
    await enterAs('member', 'ana@x.com', route);
    expect(await screen.findByRole('heading', { name: copy.mine.title })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: copy.people.title })).not.toBeInTheDocument();
  });

  it('organizador sin asignaciones: lista vacía con mensaje', async () => {
    await enterAs('member', 'caro@x.com');
    expect(await screen.findByText(copy.mine.empty)).toBeInTheDocument();
  });

  it('el cumpleañero no ve quién organiza el suyo ni la colecta', async () => {
    await enterAs('member', 'beto@x.com');
    await screen.findByRole('heading', { name: copy.mine.title });
    // Beto organiza el de Caro, pero el suyo (organizado por Ana) no aparece.
    expect(screen.getByText(/Caro/)).toBeInTheDocument();
    expect(screen.queryByText(/Ana/)).not.toBeInTheDocument();
  });

  it('sin acceso: aviso con su email y botón para salir, sin menú', async () => {
    await enterAs('none', 'extra@gmail.com');
    expect(screen.getByText(copy.noAccess.title)).toBeInTheDocument();
    expect(screen.getByText(/extra@gmail.com/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: copy.nav.signOut })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: copy.nav.mine })).not.toBeInTheDocument();
  });
});
