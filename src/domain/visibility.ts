import { normalizeEmail } from './birthday';
import type { Celebration } from './types';

/** La celebración es el cumpleaños del usuario logueado: la app no le muestra nada de su regalo. */
export function isOwnCelebration(c: Celebration, userEmail: string | null): boolean {
  if (userEmail === null || c.personEmail === undefined) return false;
  return normalizeEmail(c.personEmail) === normalizeEmail(userEmail);
}
