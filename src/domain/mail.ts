import { daysBetween } from './birthday';
import type { Celebration, Id, ReminderKind } from './types';

/** Días antes del cumpleaños en que sale cada recordatorio. */
export const REMINDER_DAYS: Record<ReminderKind, number> = { d20: 20, d7: 7 };

export interface AssignmentNotice {
  organizerEmail: string;
  organizerName: string;
  /** Todos sus cumpleaños futuros de ese equipo y año, por fecha. */
  celebrations: Celebration[];
}

/**
 * Organizadores que tienen que recibir el mail de asignación de un equipo y
 * año: los que tienen algún cumpleaños futuro que todavía no se les avisó
 * (nuevo, o porque cambió el organizador).
 */
export function organizersToNotify(celebrations: Celebration[], teamId: Id, year: number, today: string): AssignmentNotice[] {
  const byEmail = new Map<string, Celebration[]>();
  for (const c of celebrations) {
    if (c.teamId !== teamId || c.year !== year || c.date < today || c.organizerEmail === undefined) continue;
    byEmail.set(c.organizerEmail, [...(byEmail.get(c.organizerEmail) ?? []), c]);
  }
  return [...byEmail.entries()]
    .filter(([email, list]) => list.some((c) => c.notifiedTo !== email))
    .map(([email, list]) => {
      const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date));
      return { organizerEmail: email, organizerName: sorted[0]?.organizerName ?? email, celebrations: sorted };
    })
    .sort((a, b) => a.organizerEmail.localeCompare(b.organizerEmail));
}

export interface DueReminder {
  celebration: Celebration;
  kind: ReminderKind;
}

/**
 * Recordatorios que corresponde mandar hoy. Solo para cumpleaños cuyo
 * organizador ya recibió el mail de asignación; cada uno una vez por
 * organizador. Si se pasó la ventana del de 20 días, va directo el de 7.
 */
export function dueReminders(celebrations: Celebration[], today: string): DueReminder[] {
  const out: DueReminder[] = [];
  const sorted = [...celebrations].sort((a, b) => a.personId.localeCompare(b.personId));
  for (const c of sorted) {
    const email = c.organizerEmail;
    if (email === undefined || c.notifiedTo !== email || c.date < today) continue;
    const days = daysBetween(today, c.date);
    if (days <= REMINDER_DAYS.d7) {
      if (c.reminders?.d7 !== email) out.push({ celebration: c, kind: 'd7' });
    } else if (days <= REMINDER_DAYS.d20 && c.reminders?.d20 !== email) {
      out.push({ celebration: c, kind: 'd20' });
    }
  }
  return out;
}
