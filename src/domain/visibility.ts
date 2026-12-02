import { normalizeEmail } from './birthday';
import type { Celebration, Id } from './types';

/** La celebración es el cumpleaños del usuario logueado: la app no le muestra nada de su regalo. */
export function isOwnCelebration(c: Celebration, userEmail: string | null): boolean {
  if (userEmail === null || c.personEmail === undefined) return false;
  return normalizeEmail(c.personEmail) === normalizeEmail(userEmail);
}

/**
 * Cargas por organizador sin contar la celebración propia del usuario: si no,
 * comparando cargas con las filas visibles se deduce quién organiza la suya.
 */
export function visibleLoads(loads: Record<Id, number>, celebrations: Celebration[], userEmail: string | null): Record<Id, number> {
  const out = { ...loads };
  for (const c of celebrations) {
    if (c.organizerId !== undefined && isOwnCelebration(c, userEmail) && (out[c.organizerId] ?? 0) > 0) {
      out[c.organizerId] = (out[c.organizerId] ?? 0) - 1;
    }
  }
  return out;
}
