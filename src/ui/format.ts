/** Presentación: el dominio trabaja con números y fechas YYYY-MM-DD; acá se decide cómo se ven. */
import type { Birthday } from '../domain/types';

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'] as const;

export const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
] as const;

export function formatBirthday(b: Birthday): string {
  return `${b.day} ${MONTHS[b.month - 1] ?? '?'}`;
}

/** 'YYYY-MM-DD' → '3 dic'. */
export function formatDay(date: string): string {
  const [, m, d] = date.split('-').map(Number);
  return formatBirthday({ month: m ?? 1, day: d ?? 1 });
}

export function formatMoney(amount: number, currency: string): string {
  const sign = amount < 0 ? '-' : '';
  const digits = Math.round(Math.abs(amount)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}${currency} ${digits}`;
}
