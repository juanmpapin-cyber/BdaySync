import { describe, expect, it } from 'vitest';
import { makePerson } from '../test/factories';
import { collectionTotals, syncContributors } from './collection';
import type { Collection } from './types';

describe('collectionTotals', () => {
  it('suma esperado, recaudado, pendiente y saldo', () => {
    const c: Collection = {
      amountPerPerson: 1000,
      giftCost: 2000,
      contributors: {
        a: { name: 'A', paid: true },
        b: { name: 'B', paid: true, amount: 500 },
        c: { name: 'C', paid: false },
      },
    };
    expect(collectionTotals(c)).toEqual({ expected: 2500, collected: 1500, pending: 1000, giftCost: 2000, balance: -500 });
  });

  it('sin costo de regalo cuenta 0', () => {
    expect(collectionTotals({ amountPerPerson: 10, contributors: {} }).giftCost).toBe(0);
  });
});

describe('syncContributors', () => {
  const people = [
    makePerson({ id: 'cumple', name: 'Cumple', teamId: 't1' }),
    makePerson({ id: 'a', name: 'A', teamId: 't1' }),
    makePerson({ id: 'b', name: 'B', teamId: 't2' }),
    makePerson({ id: 'x', name: 'X', excludedFromParticipating: true }),
    makePerson({ id: 'i', name: 'I', active: false }),
    makePerson({ id: 'o', name: 'O', excludedFromOrganizing: true }),
  ];

  it('crea la colecta con toda la oficina menos el cumpleañero y los excluidos', () => {
    const c = syncContributors(undefined, people, 'cumple', 800);
    expect(c.amountPerPerson).toBe(800);
    expect(Object.keys(c.contributors).sort()).toEqual(['a', 'b', 'o']);
    expect(c.contributors.a).toEqual({ name: 'A', paid: false });
  });

  it('conserva pagos y montos, actualiza nombres y quita a quien ya no corresponde', () => {
    const prev: Collection = {
      amountPerPerson: 500,
      giftDescription: 'Libro',
      contributors: { a: { name: 'Viejo', paid: true, amount: 300 }, x: { name: 'X', paid: true } },
    };
    const c = syncContributors(prev, people, 'cumple', 800);
    expect(c.amountPerPerson).toBe(500);
    expect(c.giftDescription).toBe('Libro');
    expect(c.contributors.a).toEqual({ name: 'A', paid: true, amount: 300 });
    expect(c.contributors.x).toBeUndefined();
    expect(c.contributors.b).toEqual({ name: 'B', paid: false });
  });
});
