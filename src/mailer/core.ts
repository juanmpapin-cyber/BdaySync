import { dueReminders, organizersToNotify } from '../domain/mail';
import type { Celebration, Id, MailRequest, ReminderKind, Settings, Team } from '../domain/types';
import { assignmentEmail, reminderEmail, type Email } from './templates';

/** Lo que la tarea necesita de la base (en producción, Firestore con firebase-admin). */
export interface MailStore {
  listMailRequests(): Promise<MailRequest[]>;
  listCelebrations(years: number[]): Promise<Celebration[]>;
  listTeams(): Promise<Team[]>;
  getSettings(): Promise<Settings | null>;
  markNotified(celebrationIds: Id[], email: string): Promise<void>;
  markReminder(celebrationId: Id, kind: ReminderKind, email: string): Promise<void>;
  deleteMailRequest(id: Id): Promise<void>;
}

export interface OutgoingMail extends Email {
  to: { email: string; name: string };
}

export interface MailerResult {
  assignments: number;
  reminders: number;
  failures: number;
}

/**
 * Una pasada de la tarea: procesa los pedidos de "Enviar emails" y después
 * manda los recordatorios que tocan hoy. Marca cada envío en la base para
 * no repetirlo; si un envío falla, queda pendiente para la próxima pasada.
 */
export async function runMailer(opts: {
  store: MailStore;
  send(mail: OutgoingMail): Promise<void>;
  today: string;
  appUrl: string;
  log?(line: string): void;
}): Promise<MailerResult> {
  const { store, send, today, appUrl } = opts;
  const log = opts.log ?? (() => {});
  const year = Number(today.slice(0, 4));
  const result: MailerResult = { assignments: 0, reminders: 0, failures: 0 };
  const teams = await store.listTeams();
  const teamName = (id: Id) => teams.find((t) => t.id === id)?.name ?? '';

  // 1. Pedidos de "Enviar emails".
  const requests = await store.listMailRequests();
  if (requests.length > 0) {
    const celebrations = await store.listCelebrations([...new Set(requests.map((r) => r.year))]);
    for (const req of requests) {
      let failed = false;
      for (const notice of organizersToNotify(celebrations, req.teamId, req.year, today)) {
        const email = assignmentEmail({
          organizerName: notice.organizerName, teamName: teamName(req.teamId), year: req.year,
          celebrations: notice.celebrations, appUrl,
        });
        try {
          await send({ ...email, to: { email: notice.organizerEmail, name: notice.organizerName } });
          await store.markNotified(notice.celebrations.map((c) => c.id), notice.organizerEmail);
          for (const c of notice.celebrations) c.notifiedTo = notice.organizerEmail;
          result.assignments++;
          log(`asignación → ${notice.organizerEmail} (${notice.celebrations.length})`);
        } catch (e) {
          failed = true;
          result.failures++;
          log(`ERROR asignación → ${notice.organizerEmail}: ${e instanceof Error ? e.message : String(e)}`);
        }
      }
      if (!failed) await store.deleteMailRequest(req.id);
    }
  }

  // 2. Recordatorios (este año y el siguiente: en diciembre ya entran los de enero).
  const currency = (await store.getSettings())?.currency ?? '$';
  const all = await store.listCelebrations([year, year + 1]);
  for (const { celebration: c, kind } of dueReminders(all, today)) {
    const to = c.organizerEmail ?? '';
    try {
      await send({ ...reminderEmail({ kind, celebration: c, currency, appUrl }), to: { email: to, name: c.organizerName ?? to } });
      await store.markReminder(c.id, kind, to);
      result.reminders++;
      log(`recordatorio ${kind} → ${to} (${c.personName})`);
    } catch (e) {
      result.failures++;
      log(`ERROR recordatorio ${kind} → ${to}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  return result;
}
