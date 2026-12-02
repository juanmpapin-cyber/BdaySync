import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { copy } from '../copy/es';
import type { Collection } from '../domain/types';
import { makeCelebration, makePerson } from '../test/factories';
import { renderAt, setupStores } from '../test/renderWithStores';
import { useDataStore } from '../store/dataStore';
import { MyBirthdayDetail } from './MyBirthdayDetail';

const ORG = 'o@x.com';
const people = [
  makePerson({ id: 'a', name: 'Ana', teamId: 't1' }),
  makePerson({ id: 'o', name: 'Olga', teamId: 't1', email: ORG }),
  makePerson({ id: 'x', name: 'Xavi', teamId: 't2' }),
  makePerson({ id: 'n', name: 'Nora', teamId: 't2', excludedFromParticipating: true }),
];

async function open(collection?: Collection) {
  const repo = await setupStores({
    people,
    settings: { currency: '$', defaultAmountPerPerson: 1000 },
    celebrations: [makeCelebration({
      personId: 'a', personName: 'Ana', date: '2027-03-01', organizerId: 'o', organizerEmail: ORG,
      ...(collection === undefined ? {} : { collection }),
    })],
  }, { role: 'member', email: ORG });
  renderAt(<MyBirthdayDetail />, '/mis-cumpleanos/2027_a', '/mis-cumpleanos/:celebrationId');
  return repo;
}

function stat(label: string): HTMLElement {
  return screen.getByText(label).closest('.stat') as HTMLElement;
}

describe('Detalle de la colecta', () => {
  it('armar la lista incluye a toda la oficina menos el cumpleañero y los excluidos', async () => {
    await open();
    await userEvent.click(screen.getByRole('button', { name: copy.mine.buildList }));
    const table = screen.getByRole('table');
    expect(within(table).getByText('Olga')).toBeInTheDocument();
    expect(within(table).getByText('Xavi')).toBeInTheDocument();
    expect(within(table).queryByText('Ana')).not.toBeInTheDocument();
    expect(within(table).queryByText('Nora')).not.toBeInTheDocument();
    expect(stat(copy.mine.totalExpected)).toHaveTextContent('$ 2.000');
  });

  it('marcar "pagó" actualiza lo recaudado', async () => {
    await open({ amountPerPerson: 1000, contributors: { o: { name: 'Olga', paid: false }, x: { name: 'Xavi', paid: false } } });
    expect(stat(copy.mine.totalCollected)).toHaveTextContent('$ 0');
    await userEvent.click(screen.getByLabelText(copy.mine.paidLabel('Xavi')));
    expect(stat(copy.mine.totalCollected)).toHaveTextContent('$ 1.000');
    expect(stat(copy.mine.totalPending)).toHaveTextContent('$ 1.000');
  });

  it('un monto distinto cambia lo esperado', async () => {
    await open({ amountPerPerson: 1000, contributors: { o: { name: 'Olga', paid: false }, x: { name: 'Xavi', paid: false } } });
    await userEvent.type(screen.getByLabelText(copy.mine.amountLabel('Xavi')), '500');
    expect(stat(copy.mine.totalExpected)).toHaveTextContent('$ 1.500');
  });

  it('guarda la colecta', async () => {
    const repo = await open({ amountPerPerson: 1000, contributors: { x: { name: 'Xavi', paid: false } } });
    await userEvent.type(screen.getByLabelText(copy.mine.giftDescription), 'Auriculares');
    await userEvent.type(screen.getByLabelText(copy.mine.giftCost), '900');
    await userEvent.click(screen.getByLabelText(copy.mine.paidLabel('Xavi')));
    await userEvent.click(screen.getByRole('button', { name: copy.mine.save }));
    const [saved] = await repo.listCelebrations(2027);
    expect(saved?.collection).toEqual({
      amountPerPerson: 1000, giftDescription: 'Auriculares', giftCost: 900,
      contributors: { x: { name: 'Xavi', paid: true } },
    });
    expect(stat(copy.mine.totalBalance)).toHaveTextContent('$ 100');
  });

  it('una celebración que no organiza no se muestra', async () => {
    await setupStores({}, { role: 'member', email: ORG });
    renderAt(<MyBirthdayDetail />, '/mis-cumpleanos/2027_zzz', '/mis-cumpleanos/:celebrationId');
    expect(screen.getByText(copy.mine.notFound)).toBeInTheDocument();
  });

  it('si los datos llegan después de abrir el link, muestra la colecta guardada', async () => {
    await setupStores({}, { role: 'member', email: ORG });
    renderAt(<MyBirthdayDetail />, '/mis-cumpleanos/2027_a', '/mis-cumpleanos/:celebrationId');
    act(() => {
      useDataStore.setState({
        mine: [makeCelebration({
          personId: 'a', personName: 'Ana', date: '2027-03-01', organizerId: 'o', organizerEmail: ORG,
          collection: { amountPerPerson: 1000, contributors: { x: { name: 'Xavi', paid: true } } },
        })],
      });
    });
    expect(stat(copy.mine.totalCollected)).toHaveTextContent('$ 1.000');
  });
});
