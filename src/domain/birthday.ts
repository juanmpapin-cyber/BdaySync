import type { Birthday, Id } from './types';

const DAY_MS = 86_400_000;

function isLeap(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** Fecha en que se festeja el cumpleaños ese año. El 29/2 pasa al 28/2 si el año no es bisiesto. */
export function celebrationDate(year: number, b: Birthday): string {
  const day = b.month === 2 && b.day === 29 && !isLeap(year) ? 28 : b.day;
  return `${year}-${pad(b.month)}-${pad(day)}`;
}

export function celebrationId(year: number, personId: Id): string {
  return `${year}_${personId}`;
}

/** Día y mes posibles en algún año (acepta el 29/2). */
export function isValidBirthday(b: Birthday): boolean {
  if (!Number.isInteger(b.month) || !Number.isInteger(b.day)) return false;
  if (b.month < 1 || b.month > 12 || b.day < 1) return false;
  // Año bisiesto de referencia, para que el 29/2 sea válido.
  const daysInMonth = new Date(Date.UTC(2000, b.month, 0)).getUTCDate();
  return b.day <= daysInMonth;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function toUtc(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return Date.UTC(y ?? 0, (m ?? 1) - 1, d ?? 1);
}

/** Días de `from` a `to` (fechas YYYY-MM-DD), en UTC para no depender del horario de verano. */
export function daysBetween(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
}

export function nowIso(): string {
  return new Date().toISOString();
}

/** Fecha local de hoy como YYYY-MM-DD. */
export function todayLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
