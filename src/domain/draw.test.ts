import { describe, expect, it } from 'vitest';
import { makeCelebration, makePerson } from '../test/factories';
import { drawTeam, type DrawInput } from './draw';
import { seededRng } from './rng';
import type { Person } from './types';

const NOW = '2026-12-02T10:00:00.000Z';

function team(n: number, over: (i: number) => Partial<Person> = () => ({})): Person[] {
  return Array.from({ length: n }, (_, i) =>
    makePerson({ id: `p${i}`, name: `P${i}`, email: `p${i}@x.com`, birthday: { month: 3 + i, day: 10 }, ...over(i) }));
}

function input(over: Partial<DrawInput>): DrawInput {
  return { year: 2027, teamId: 't1', people: [], existing: [], mode: 'fill', today: '2026-12-02', now: NOW, ...over };
}

function loadsOf(all: { organizerId?: string }[]): number[] {
  const m: Record<string, number> = {};
  for (const c of all) if (c.organizerId) m[c.organizerId] = (m[c.organizerId] ?? 0) + 1;
  return Object.values(m).sort();
}

describe('drawTeam', () => {
  it('nadie organiza su propio cumpleaños', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const r = drawTeam(input({ people: team(5) }), seededRng(seed));
      expect(r.all).toHaveLength(5);
      for (const c of r.all) expect(c.organizerId).not.toBe(c.personId);
      for (const c of r.all) expect(c.organizerId).toBeDefined();
    }
  });

  it('reparte parejo: 5 personas, 5 cumpleaños → uno cada una', () => {
    const r = drawTeam(input({ people: team(5) }), seededRng(7));
    expect(loadsOf(r.all)).toEqual([1, 1, 1, 1, 1]);
    expect(r.warnings).toEqual([]);
  });

  it('reparte parejo con excluidos de organizar: 3 organizadores, 5 cumpleaños → 2,2,1', () => {
    const people = team(5, (i) => ({ excludedFromOrganizing: i >= 3 }));
    for (let seed = 1; seed <= 10; seed++) {
      const r = drawTeam(input({ people }), seededRng(seed));
      expect(loadsOf(r.all)).toEqual([1, 2, 2]);
      expect(r.all.every((c) => c.organizerId === undefined || ['p0', 'p1', 'p2'].includes(c.organizerId))).toBe(true);
    }
  });

  it('es determinístico con la misma semilla', () => {
    const a = drawTeam(input({ people: team(6) }), seededRng(42));
    const b = drawTeam(input({ people: team(6) }), seededRng(42));
    expect(a.all).toEqual(b.all);
  });

  it('no crea cumpleaños ya pasados', () => {
    const people = [
      makePerson({ id: 'a', birthday: { month: 1, day: 5 } }),
      makePerson({ id: 'b', birthday: { month: 12, day: 20 } }),
      makePerson({ id: 'c', birthday: { month: 12, day: 25 } }),
    ];
    const r = drawTeam(input({ year: 2026, people, today: '2026-12-02' }), seededRng(1));
    expect(r.all.map((c) => c.personId).sort()).toEqual(['b', 'c']);
  });

  it('copia nombres, emails, fecha y marca assignment draw', () => {
    const people = [makePerson({ id: 'a', name: 'Ana', email: 'ana@x.com', birthday: { month: 2, day: 29 } }),
      makePerson({ id: 'b', name: 'Beto', email: 'beto@x.com' })];
    const r = drawTeam(input({ people }), seededRng(1));
    const ana = r.all.find((c) => c.personId === 'a');
    expect(ana).toMatchObject({
      id: '2027_a', year: 2027, date: '2027-02-28', personName: 'Ana', personEmail: 'ana@x.com', teamId: 't1',
      organizerId: 'b', organizerName: 'Beto', organizerEmail: 'beto@x.com', assignment: 'draw',
      createdAt: NOW, updatedAt: NOW,
    });
  });

  it('fill mantiene lo ya asignado y solo escribe lo nuevo', () => {
    const people = team(4);
    const existing = [makeCelebration({ personId: 'p0', date: '2027-03-10', organizerId: 'p1', organizerName: 'P1' })];
    const r = drawTeam(input({ people, existing }), seededRng(3));
    expect(r.all.find((c) => c.personId === 'p0')?.organizerId).toBe('p1');
    expect(r.writes.map((c) => c.personId).sort()).toEqual(['p1', 'p2', 'p3']);
    expect(loadsOf(r.all)).toEqual([1, 1, 1, 1]);
  });

  it('redraw mantiene manuales y pasadas, y reasigna las futuras sorteadas', () => {
    const people = team(4);
    const manual = makeCelebration({ personId: 'p0', date: '2027-03-10', organizerId: 'p1', assignment: 'manual' });
    const past = makeCelebration({ personId: 'p1', date: '2026-11-01', organizerId: 'p2', year: 2026 });
    const future = makeCelebration({ personId: 'p2', date: '2027-05-10', organizerId: 'p3' });
    let changed = false;
    for (let seed = 1; seed <= 10; seed++) {
      const r = drawTeam(input({ people, existing: [manual, past, future], mode: 'redraw' }), seededRng(seed));
      expect(r.all.find((c) => c.id === manual.id)).toEqual(manual);
      expect(r.all.find((c) => c.id === past.id)).toEqual(past);
      const f = r.all.find((c) => c.id === future.id);
      expect(f?.organizerId).toBeDefined();
      expect(f?.organizerId).not.toBe('p2');
      if (f?.organizerId !== 'p3') changed = true;
    }
    expect(changed).toBe(true);
  });

  it('dos personas se organizan mutuamente', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const r = drawTeam(input({ people: team(2) }), seededRng(seed));
      expect(r.all.find((c) => c.personId === 'p0')?.organizerId).toBe('p1');
      expect(r.all.find((c) => c.personId === 'p1')?.organizerId).toBe('p0');
      expect(r.warnings).toEqual([]);
    }
  });

  it('equipo de una sola persona: queda sin organizador y avisa', () => {
    const r = drawTeam(input({ people: team(1) }), seededRng(1));
    expect(r.all[0]?.organizerId).toBeUndefined();
    expect(r.warnings).toContainEqual({ kind: 'noOrganizer', personId: 'p0' });
  });

  it('sin organizadores posibles: todas sin organizador, sin excepción', () => {
    const people = team(3, () => ({ excludedFromOrganizing: true }));
    const r = drawTeam(input({ people }), seededRng(1));
    expect(r.all.every((c) => c.organizerId === undefined)).toBe(true);
    expect(r.warnings.filter((w) => w.kind === 'noOrganizer')).toHaveLength(3);
  });

  it('avisa carga despareja por asignaciones manuales', () => {
    const people = team(5, (i) => ({ excludedFromOrganizing: i >= 3 }));
    const existing = ['p2', 'p3', 'p4'].map((pid, i) =>
      makeCelebration({ personId: pid, date: `2027-0${5 + i}-10`, organizerId: 'p0', assignment: 'manual' }));
    const r = drawTeam(input({ people, existing }), seededRng(1));
    expect(r.warnings).toContainEqual({ kind: 'unevenLoad', min: 1, max: 3 });
  });

  it('redraw conserva la colecta', () => {
    const people = team(3);
    const collection = { amountPerPerson: 1000, contributors: {} };
    const existing = [makeCelebration({ personId: 'p0', date: '2027-03-10', organizerId: 'p1', collection })];
    const r = drawTeam(input({ people, existing, mode: 'redraw' }), seededRng(5));
    expect(r.all.find((c) => c.personId === 'p0')?.collection).toEqual(collection);
  });

  it('ignora personas inactivas o excluidas de participar', () => {
    const people = team(4, (i) => (i === 0 ? { active: false } : i === 1 ? { excludedFromParticipating: true } : {}));
    const r = drawTeam(input({ people }), seededRng(1));
    expect(r.all.map((c) => c.personId).sort()).toEqual(['p2', 'p3']);
    expect(r.all.every((c) => ['p2', 'p3'].includes(c.organizerId ?? ''))).toBe(true);
  });

  it('informa las cargas de todos los organizadores posibles', () => {
    const r = drawTeam(input({ people: team(3) }), seededRng(1));
    expect(r.loads).toEqual({ p0: 1, p1: 1, p2: 1 });
  });

  it('redraw no toca celebraciones en revisión', () => {
    const people = team(4);
    const review = makeCelebration({ personId: 'p0', date: '2027-03-10', organizerId: 'p1', needsReview: true });
    for (let seed = 1; seed <= 10; seed++) {
      const r = drawTeam(input({ people, existing: [review], mode: 'redraw' }), seededRng(seed));
      expect(r.all.find((c) => c.id === review.id)).toEqual(review);
    }
  });
});
