import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { copy } from '../copy/es';
import { makeCelebration, makePerson, makeTeam } from '../test/factories';
import { renderAt, setupStores } from '../test/renderWithStores';
import { Home } from './Home';

const people = [
  makePerson({ id: 'a', name: 'Ana' }),
  makePerson({ id: 'o', name: 'Olga', email: 'olga@x.com' }),
  makePerson({ id: 'n', name: 'Nico' }),
  makePerson({ id: 'yo', name: 'Admin', email: 'admin@x.com' }),
];

describe('Inicio', () => {
  it('muestra los cumpleaños de los próximos 60 días y no los lejanos', async () => {
    await setupStores({
      teams: [makeTeam({ id: 't1', name: 'Ventas' })],
      people,
      celebrations: [
        makeCelebration({ personId: 'a', personName: 'Ana', year: 2026, date: '2026-12-12', organizerId: 'o', organizerName: 'Olga' }),
        makeCelebration({ personId: 'n', personName: 'Nico', year: 2027, date: '2027-03-02', organizerId: 'o', organizerName: 'Olga' }),
      ],
    });
    renderAt(<Home />);
    const row = screen.getByText('Ana').closest('tr');
    expect(row).not.toBeNull();
    expect(within(row as HTMLElement).getByText('Olga')).toBeInTheDocument();
    expect(within(row as HTMLElement).getByText('Ventas')).toBeInTheDocument();
    expect(screen.queryByText('Nico')).not.toBeInTheDocument();
  });

  it('oculta el organizador del cumpleaños propio del admin', async () => {
    await setupStores({
      people,
      celebrations: [makeCelebration({
        personId: 'yo', personName: 'Admin', personEmail: 'admin@x.com', year: 2026, date: '2026-12-20',
        organizerId: 'o', organizerName: 'Secreto',
      })],
    });
    renderAt(<Home />);
    expect(screen.getByText(copy.home.ownHidden)).toBeInTheDocument();
    expect(screen.queryByText('Secreto')).not.toBeInTheDocument();
  });

  it('avisa cuántos cumpleaños no tienen organizador', async () => {
    await setupStores({
      people: [
        makePerson({ id: 'a', name: 'Ana', birthday: { month: 12, day: 12 } }),
        makePerson({ id: 'n', name: 'Nico', birthday: { month: 5, day: 12 } }),
      ],
      celebrations: [
        makeCelebration({ personId: 'a', year: 2026, date: '2026-12-12' }),
        makeCelebration({ personId: 'n', year: 2027, date: '2027-05-12' }),
      ],
    });
    renderAt(<Home />);
    expect(screen.getByText(copy.home.unassigned(2))).toBeInTheDocument();
    expect(screen.getAllByText(copy.home.noOrganizer).length).toBeGreaterThan(0);
  });

  it('avisa de organizadores sin email', async () => {
    await setupStores({
      people,
      celebrations: [makeCelebration({ personId: 'o', year: 2027, date: '2027-05-12', organizerId: 'a', organizerName: 'Ana' })],
    });
    renderAt(<Home />);
    expect(screen.getByText(copy.home.organizersWithoutEmail(1))).toBeInTheDocument();
  });

  it('permite resolver una celebración para revisar', async () => {
    const repo = await setupStores({
      people,
      celebrations: [makeCelebration({ personId: 'a', personName: 'Ana', year: 2027, date: '2027-05-12', needsReview: true })],
    });
    renderAt(<Home />);
    expect(screen.getByText(copy.home.needsReview(1))).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: copy.home.reviewDelete }));
    expect(await repo.listCelebrations(2027)).toEqual([]);
  });
});

describe('Inicio sin sorteo', () => {
  it('muestra los cumpleaños próximos aunque todavía no se hayan sorteado', async () => {
    await setupStores({
      teams: [makeTeam({ id: 't1', name: 'Ventas' })],
      people: [makePerson({ id: 'm', name: 'Mañana', birthday: { month: 12, day: 3 } })],
    });
    renderAt(<Home />);
    expect(screen.queryByText(copy.home.empty)).not.toBeInTheDocument();
    const row = screen.getByText('Mañana').closest('tr') as HTMLElement;
    expect(within(row).getByText(copy.home.notDrawn)).toBeInTheDocument();
    expect(screen.getByText(copy.home.unassigned(1))).toBeInTheDocument();
  });
});
