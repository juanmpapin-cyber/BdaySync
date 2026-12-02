import { celebrationDate, celebrationId } from './birthday';
import { canOrganize, isCelebrated } from './eligibility';
import { pick, shuffle } from './rng';
import type { Celebration, Id, Person } from './types';

export interface DrawInput {
  year: number;
  teamId: Id;
  /** Todas las personas del equipo. */
  people: Person[];
  /** Celebraciones del equipo en ese año. */
  existing: Celebration[];
  mode: 'fill' | 'redraw';
  /** YYYY-MM-DD */
  today: string;
  /** ISO, para createdAt/updatedAt. */
  now: string;
}

export type DrawWarning =
  | { kind: 'noOrganizer'; personId: Id }
  | { kind: 'unevenLoad'; min: number; max: number };

export interface DrawResult {
  /** Solo las celebraciones creadas o cambiadas. */
  writes: Celebration[];
  /** Estado final del equipo en ese año. */
  all: Celebration[];
  /** Carga final de cada organizador posible. */
  loads: Record<Id, number>;
  warnings: DrawWarning[];
}

const MAX_ATTEMPTS = 20;

function withoutOrganizer(c: Celebration): Celebration {
  const { organizerId: _id, organizerName: _name, organizerEmail: _email, ...rest } = c;
  return rest;
}

function withOrganizer(c: Celebration, o: Person, now: string): Celebration {
  const base: Celebration = {
    ...withoutOrganizer(c), organizerId: o.id, organizerName: o.name, assignment: 'draw', updatedAt: now,
  };
  return o.email === undefined ? base : { ...base, organizerEmail: o.email };
}

function newCelebration(p: Person, year: number, now: string): Celebration {
  const base: Celebration = {
    id: celebrationId(year, p.id),
    year,
    date: celebrationDate(year, p.birthday),
    personId: p.id,
    personName: p.name,
    teamId: p.teamId,
    assignment: 'draw',
    createdAt: now,
    updatedAt: now,
  };
  return p.email === undefined ? base : { ...base, personEmail: p.email };
}

function spread(loads: Record<Id, number>): { min: number; max: number } {
  const values = Object.values(loads);
  return values.length === 0 ? { min: 0, max: 0 } : { min: Math.min(...values), max: Math.max(...values) };
}

/**
 * Sortea quién organiza cada cumpleaños de un equipo en un año.
 * Reglas: nadie organiza el propio; entre los candidatos de menor carga se
 * elige al azar; lo fijo (manual, en revisión, pasado, y en `fill` lo ya
 * asignado) no se toca.
 */
export function drawTeam(input: DrawInput, rng: () => number): DrawResult {
  const { year, people, existing, mode, today, now } = input;
  const organizers = people.filter(canOrganize);
  const byId = new Map(existing.map((c) => [c.id, c]));

  // 1. Partir de lo existente y agregar los cumpleaños futuros que falten.
  const start: Celebration[] = [...existing];
  for (const p of people.filter(isCelebrated)) {
    const id = celebrationId(year, p.id);
    if (!byId.has(id) && celebrationDate(year, p.birthday) >= today) start.push(newCelebration(p, year, now));
  }

  // 2. Separar lo fijo de lo que se asigna.
  const isFixed = (c: Celebration): boolean =>
    c.assignment === 'manual' || c.needsReview === true || c.date < today
    || (mode === 'fill' && c.organizerId !== undefined);
  const fixed = start.filter(isFixed);
  const open = start.filter((c) => !isFixed(c)).map(withoutOrganizer);

  const baseLoads: Record<Id, number> = Object.fromEntries(organizers.map((o) => [o.id, 0]));
  for (const c of fixed) {
    if (c.organizerId !== undefined && c.organizerId in baseLoads) baseLoads[c.organizerId] = (baseLoads[c.organizerId] ?? 0) + 1;
  }

  // 3. Varios intentos; se queda con el de menos huecos y menor diferencia de carga.
  let best: { assigned: Celebration[]; loads: Record<Id, number>; unassigned: number; gap: number } | undefined;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const loads = { ...baseLoads };
    const assigned = shuffle(open, rng).map((c) => {
      const candidates = organizers.filter((o) => o.id !== c.personId);
      if (candidates.length === 0) return c;
      const min = Math.min(...candidates.map((o) => loads[o.id] ?? 0));
      const chosen = pick(candidates.filter((o) => (loads[o.id] ?? 0) === min), rng);
      if (chosen === undefined) return c;
      loads[chosen.id] = (loads[chosen.id] ?? 0) + 1;
      return withOrganizer(c, chosen, now);
    });
    const unassigned = assigned.filter((c) => c.organizerId === undefined).length;
    const { min, max } = spread(loads);
    const gap = max - min;
    if (best === undefined || unassigned < best.unassigned || (unassigned === best.unassigned && gap < best.gap)) {
      best = { assigned, loads, unassigned, gap };
    }
    if (best.gap <= 1 && best.unassigned === 0) break;
  }

  const assigned = best?.assigned ?? [];
  const loads = best?.loads ?? baseLoads;
  const finalById = new Map([...fixed, ...assigned].map((c) => [c.id, c]));
  const all = start.map((c) => finalById.get(c.id) ?? c).sort((a, b) => a.date.localeCompare(b.date));

  const writes = assigned.filter((c) => {
    const before = byId.get(c.id);
    return before === undefined || before.organizerId !== c.organizerId;
  });

  const warnings: DrawWarning[] = assigned
    .filter((c) => c.organizerId === undefined)
    .map((c) => ({ kind: 'noOrganizer' as const, personId: c.personId }));
  const { min, max } = spread(loads);
  if (max - min > 1) warnings.push({ kind: 'unevenLoad', min, max });

  return { writes, all, loads, warnings };
}
