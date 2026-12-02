import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { copy } from '../copy/es';
import { makeCelebration, makePerson } from '../test/factories';
import { renderAt, setupStores } from '../test/renderWithStores';
import { MyBirthdays } from './MyBirthdays';

const ORG = 'o@x.com';

describe('Mis cumpleaños', () => {
  it('lista solo lo que organiza el usuario, con el estado de la colecta', async () => {
    await setupStores({
      people: [makePerson({ id: 'o', email: ORG })],
      celebrations: [
        makeCelebration({ personId: 'a', personName: 'Ana', date: '2027-03-01', organizerId: 'o', organizerEmail: ORG }),
        makeCelebration({
          personId: 'b', personName: 'Beto', date: '2027-04-01', organizerId: 'o', organizerEmail: ORG,
          collection: { amountPerPerson: 1000, contributors: { x: { name: 'X', paid: true }, y: { name: 'Y', paid: false } } },
        }),
        makeCelebration({ personId: 'c', personName: 'Caro', date: '2027-05-01', organizerId: 'z', organizerEmail: 'z@x.com' }),
      ],
    }, { role: 'member', email: ORG });
    renderAt(<MyBirthdays />);
    expect(screen.getByRole('link', { name: /Ana/ })).toHaveAttribute('href', '/mis-cumpleanos/2027_a');
    expect(screen.getByText(copy.mine.noCollection)).toBeInTheDocument();
    expect(screen.getByText(copy.mine.collectedOf('$ 1.000', '$ 2.000'))).toBeInTheDocument();
    expect(screen.queryByText(/Caro/)).not.toBeInTheDocument();
  });

  it('separa los cumpleaños pasados', async () => {
    await setupStores({
      celebrations: [
        makeCelebration({ personId: 'a', personName: 'Ana', year: 2026, date: '2026-03-01', organizerId: 'o', organizerEmail: ORG }),
      ],
    }, { role: 'member', email: ORG });
    renderAt(<MyBirthdays />);
    expect(screen.getByText(copy.mine.past)).toBeInTheDocument();
    expect(screen.getByText(copy.mine.emptyUpcoming)).toBeInTheDocument();
  });

  it('sin cumpleaños asignados muestra un estado vacío', async () => {
    await setupStores({}, { role: 'member', email: ORG });
    renderAt(<MyBirthdays />);
    expect(screen.getByText(copy.mine.empty)).toBeInTheDocument();
  });
});
