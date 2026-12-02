import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { copy } from '../copy/es';
import { makePerson, makeTeam } from '../test/factories';
import { renderAt, setupStores } from '../test/renderWithStores';
import { Teams } from './Teams';

describe('Equipos', () => {
  it('lista equipos con su cantidad de personas activas', async () => {
    await setupStores({
      teams: [makeTeam({ id: 't1', name: 'Ventas' })],
      people: [makePerson({ id: 'a', teamId: 't1' }), makePerson({ id: 'b', teamId: 't1', active: false })],
    });
    renderAt(<Teams />);
    const row = screen.getByText('Ventas').closest('tr') as HTMLElement;
    expect(within(row).getByText('1')).toBeInTheDocument();
  });

  it('crea un equipo nuevo', async () => {
    const repo = await setupStores({});
    renderAt(<Teams />);
    await userEvent.click(screen.getByRole('button', { name: copy.teams.new }));
    await userEvent.type(screen.getByLabelText(copy.teams.name), '  Marketing ');
    await userEvent.click(screen.getByRole('button', { name: copy.drawer.save }));
    expect((await repo.listTeams()).map((t) => t.name)).toEqual(['Marketing']);
  });

  it('no deja crear un equipo sin nombre', async () => {
    const repo = await setupStores({});
    renderAt(<Teams />);
    await userEvent.click(screen.getByRole('button', { name: copy.teams.new }));
    await userEvent.click(screen.getByRole('button', { name: copy.drawer.save }));
    expect(screen.getByText(copy.teams.nameRequired)).toBeInTheDocument();
    expect(await repo.listTeams()).toEqual([]);
  });

  it('deshabilita eliminar un equipo con personas', async () => {
    await setupStores({
      teams: [makeTeam({ id: 't1', name: 'Ventas' }), makeTeam({ id: 't2', name: 'Vacío' })],
      people: [makePerson({ id: 'a', teamId: 't1' })],
    });
    renderAt(<Teams />);
    const ventas = screen.getByText('Ventas').closest('tr') as HTMLElement;
    expect(within(ventas).getByRole('button', { name: copy.drawer.delete })).toBeDisabled();
    const vacio = screen.getByText('Vacío').closest('tr') as HTMLElement;
    expect(within(vacio).getByRole('button', { name: copy.drawer.delete })).toBeEnabled();
  });
});
