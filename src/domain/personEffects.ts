import { canOrganize, isCelebrated } from './eligibility';
import type { Celebration, Id, Person } from './types';

export interface CelebrationChanges {
  put: Celebration[];
  delete: Id[];
}

function setOptional<K extends 'personEmail' | 'organizerEmail'>(c: Celebration, key: K, value: string | undefined): Celebration {
  const copy = { ...c };
  if (value === undefined) delete copy[key];
  else copy[key] = value;
  return copy;
}

function unassign(c: Celebration): Celebration {
  const { organizerId: _i, organizerName: _n, organizerEmail: _e, ...rest } = c;
  return { ...rest, assignment: 'draw' };
}

/**
 * Qué escribir en las celebraciones cuando cambia una persona. Solo toca
 * celebraciones de hoy en adelante: las pasadas son historia.
 */
export function personEffects(
  prev: Person | null,
  next: Person,
  celebrations: Celebration[],
  today: string,
  now: string,
): CelebrationChanges {
  const out: CelebrationChanges = { put: [], delete: [] };
  if (prev === null) return out;

  const movedTeam = prev.teamId !== next.teamId;
  const lostCelebration = !isCelebrated(next) || movedTeam;
  const lostOrganizer = !canOrganize(next) || movedTeam;

  for (const original of celebrations) {
    if (original.date < today) continue;
    let c = original;

    if (c.personId === next.id) {
      if (lostCelebration) {
        if (c.collection === undefined) {
          out.delete.push(c.id);
          continue;
        }
        c = { ...c, needsReview: true };
      }
      if (c.personName !== next.name) c = { ...c, personName: next.name };
      if (c.personEmail !== next.email) c = setOptional(c, 'personEmail', next.email);
    }

    if (c.organizerId === next.id) {
      if (lostOrganizer) {
        c = unassign(c);
      } else {
        if (c.organizerName !== next.name) c = { ...c, organizerName: next.name };
        if (c.organizerEmail !== next.email) c = setOptional(c, 'organizerEmail', next.email);
      }
    }

    if (c !== original) out.put.push({ ...c, updatedAt: now });
  }
  return out;
}
