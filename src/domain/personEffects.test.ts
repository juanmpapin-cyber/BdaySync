import { describe, expect, it } from 'vitest';
import { makeCelebration, makePerson } from '../test/factories';
import { personEffects } from './personEffects';

const TODAY = '2026-12-02';
const NOW = '2026-12-02T10:00:00.000Z';

describe('personEffects', () => {
  it('renombrar actualiza la copia en celebraciones futuras y no en las pasadas', () => {
    const prev = makePerson({ id: 'a', name: 'Ana' });
    const next = { ...prev, name: 'Ana María' };
    const future = makeCelebration({ personId: 'b', date: '2027-01-10', organizerId: 'a', organizerName: 'Ana' });
    const past = makeCelebration({ personId: 'c', year: 2026, date: '2026-03-01', organizerId: 'a', organizerName: 'Ana' });
    const own = makeCelebration({ personId: 'a', date: '2027-06-15', personName: 'Ana' });
    const r = personEffects(prev, next, [future, past, own], TODAY, NOW);
    expect(r.put.find((c) => c.id === future.id)?.organizerName).toBe('Ana María');
    expect(r.put.find((c) => c.id === own.id)?.personName).toBe('Ana María');
    expect(r.put.find((c) => c.id === past.id)).toBeUndefined();
    expect(r.delete).toEqual([]);
  });

  it('cambiar el email actualiza personEmail y organizerEmail', () => {
    const prev = makePerson({ id: 'a', email: 'a@x.com' });
    const next = { ...prev, email: 'nuevo@x.com' };
    const own = makeCelebration({ personId: 'a', date: '2027-06-15', personEmail: 'a@x.com' });
    const org = makeCelebration({ personId: 'b', date: '2027-02-15', organizerId: 'a', organizerEmail: 'a@x.com' });
    const r = personEffects(prev, next, [own, org], TODAY, NOW);
    expect(r.put.find((c) => c.id === own.id)?.personEmail).toBe('nuevo@x.com');
    expect(r.put.find((c) => c.id === org.id)?.organizerEmail).toBe('nuevo@x.com');
  });

  it('quitar el email lo quita de las copias', () => {
    const prev = makePerson({ id: 'a', email: 'a@x.com' });
    const { email: _e, ...next } = prev;
    const org = makeCelebration({ personId: 'b', date: '2027-02-15', organizerId: 'a', organizerEmail: 'a@x.com' });
    const r = personEffects(prev, next, [org], TODAY, NOW);
    expect(r.put[0]).not.toHaveProperty('organizerEmail');
  });

  it('pasar a inactiva borra su celebración futura sin colecta y marca la que tiene colecta', () => {
    const prev = makePerson({ id: 'a' });
    const next = { ...prev, active: false };
    const plain = makeCelebration({ personId: 'a', date: '2027-06-15' });
    const withCol = makeCelebration({ personId: 'a', year: 2026, date: '2026-12-20', collection: { amountPerPerson: 1, contributors: {} } });
    const r = personEffects(prev, next, [plain, withCol], TODAY, NOW);
    expect(r.delete).toEqual([plain.id]);
    expect(r.put.find((c) => c.id === withCol.id)?.needsReview).toBe(true);
  });

  it('cambiar de equipo afecta igual que dejar de participar', () => {
    const prev = makePerson({ id: 'a', teamId: 't1' });
    const next = { ...prev, teamId: 't2' };
    const own = makeCelebration({ personId: 'a', date: '2027-06-15' });
    const org = makeCelebration({ personId: 'b', date: '2027-02-15', organizerId: 'a', organizerName: 'A' });
    const r = personEffects(prev, next, [own, org], TODAY, NOW);
    expect(r.delete).toEqual([own.id]);
    expect(r.put.find((c) => c.id === org.id)?.organizerId).toBeUndefined();
  });

  it('excluirla de organizar deja sin organizador lo que organizaba', () => {
    const prev = makePerson({ id: 'a', email: 'a@x.com' });
    const next = { ...prev, excludedFromOrganizing: true };
    const org = makeCelebration({ personId: 'b', date: '2027-02-15', organizerId: 'a', organizerName: 'A', organizerEmail: 'a@x.com', assignment: 'manual' });
    const r = personEffects(prev, next, [org], TODAY, NOW);
    const c = r.put[0];
    expect(c?.organizerId).toBeUndefined();
    expect(c).not.toHaveProperty('organizerName');
    expect(c).not.toHaveProperty('organizerEmail');
    expect(c?.assignment).toBe('draw');
    expect(c?.updatedAt).toBe(NOW);
  });

  it('no toca celebraciones pasadas aunque la persona se vaya', () => {
    const prev = makePerson({ id: 'a' });
    const next = { ...prev, active: false };
    const past = makeCelebration({ personId: 'a', year: 2026, date: '2026-01-10' });
    const r = personEffects(prev, next, [past], TODAY, NOW);
    expect(r).toEqual({ put: [], delete: [] });
  });

  it('persona nueva: sin efectos', () => {
    expect(personEffects(null, makePerson({ id: 'a' }), [], TODAY, NOW)).toEqual({ put: [], delete: [] });
  });
});
