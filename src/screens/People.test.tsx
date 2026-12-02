import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { copy } from '../copy/es';
import { makePerson, makeTeam } from '../test/factories';
import { renderAt, setupStores } from '../test/renderWithStores';
import { People } from './People';

const teams = [makeTeam({ id: 't1', name: 'Ventas' }), makeTeam({ id: 't2', name: 'IT' })];

describe('Personas', () => {
  it('sin equipos muestra un estado vacío con enlace a Equipos', async () => {
    await setupStores({});
    renderAt(<People />);
    expect(screen.getByText(copy.people.noTeams)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: copy.people.goToTeams })).toHaveAttribute('href', '/equipos');
  });

  it('el filtro por equipo oculta a las personas de otros equipos', async () => {
    await setupStores({
      teams,
      people: [makePerson({ id: 'a', name: 'Ana', teamId: 't1' }), makePerson({ id: 'b', name: 'Beto', teamId: 't2' })],
    });
    renderAt(<People />);
    expect(screen.getByText('Beto')).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText(copy.people.filterTeam), 't1');
    expect(screen.getByText('Ana')).toBeInTheDocument();
    expect(screen.queryByText('Beto')).not.toBeInTheDocument();
  });

  it('oculta inactivas salvo que se pidan', async () => {
    await setupStores({ teams, people: [makePerson({ id: 'a', name: 'Ana', active: false })] });
    renderAt(<People />);
    expect(screen.queryByText('Ana')).not.toBeInTheDocument();
    await userEvent.click(screen.getByLabelText(copy.people.showInactive));
    expect(screen.getByText('Ana')).toBeInTheDocument();
  });

  it('busca por nombre', async () => {
    await setupStores({
      teams,
      people: [makePerson({ id: 'a', name: 'Ana' }), makePerson({ id: 'b', name: 'Beto' })],
    });
    renderAt(<People />);
    await userEvent.type(screen.getByLabelText(copy.people.search), 'be');
    expect(screen.queryByText('Ana')).not.toBeInTheDocument();
    expect(screen.getByText('Beto')).toBeInTheDocument();
  });

  it('muestra las marcas de exclusión', async () => {
    await setupStores({
      teams,
      people: [makePerson({ id: 'a', name: 'Ana', excludedFromOrganizing: true, excludedFromParticipating: true })],
    });
    renderAt(<People />);
    expect(screen.getByText(copy.people.tagNoParticipa)).toBeInTheDocument();
    expect(screen.getByText(copy.people.tagNoOrganiza)).toBeInTheDocument();
  });
});
