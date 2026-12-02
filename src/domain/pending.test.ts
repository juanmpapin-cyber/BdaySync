import { describe, expect, it } from 'vitest';
import { makeCelebration, makePerson } from '../test/factories';
import { nextPending, pendingForYear } from './pending';

const today = '2026-12-02';
const people = [
  makePerson({ id: 'm', name: 'Mañana', birthday: { month: 12, day: 3 } }),
  makePerson({ id: 'd', name: 'Diciembre', birthday: { month: 12, day: 20 } }),
  makePerson({ id: 'n', name: 'Noviembre', birthday: { month: 11, day: 10 } }),
  makePerson({ id: 'x', name: 'Excluida', birthday: { month: 12, day: 5 }, excludedFromParticipating: true }),
];

describe('pendingForYear', () => {
  it('lista los cumpleaños futuros del año que todavía no se sortearon', () => {
    const out = pendingForYear(people, [], 2026, today);
    expect(out.map((p) => [p.personId, p.date])).toEqual([['m', '2026-12-03'], ['d', '2026-12-20']]);
  });

  it('en el año siguiente incluye a todos los que participan', () => {
    expect(pendingForYear(people, [], 2027, today).map((p) => p.personId)).toEqual(['n', 'm', 'd']);
  });

  it('no incluye los que ya tienen celebración', () => {
    const cel = [makeCelebration({ personId: 'm', year: 2026, date: '2026-12-03' })];
    expect(pendingForYear(people, cel, 2026, today).map((p) => p.personId)).toEqual(['d']);
  });
});

describe('nextPending', () => {
  it('usa el próximo cumpleaños de cada persona (este año o el siguiente)', () => {
    const out = nextPending(people, [], today);
    expect(out.map((p) => [p.personId, p.date])).toEqual([['m', '2026-12-03'], ['d', '2026-12-20'], ['n', '2027-11-10']]);
  });
});
