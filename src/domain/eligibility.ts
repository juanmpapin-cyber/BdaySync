import type { Person } from './types';

/** Se le festeja el cumpleaños. */
export function isCelebrated(p: Person): boolean {
  return p.active && !p.excludedFromParticipating;
}

/** Puede organizar cumpleaños de su equipo. */
export function canOrganize(p: Person): boolean {
  return isCelebrated(p) && !p.excludedFromOrganizing;
}

/** Aporta dinero a los regalos (de toda la oficina, salvo el propio). */
export function isContributor(p: Person): boolean {
  return isCelebrated(p);
}
