/**
 * Tarea de mails de BdaySync. La corre GitHub Actions (.github/workflows/mailer.yml)
 * cada hora: procesa los pedidos de "Enviar emails" y manda los recordatorios
 * a 20 y 7 días. La lógica está en src/mailer/core.ts; acá solo se conecta
 * con Firestore (firebase-admin) y con Brevo.
 *
 * Variables de entorno:
 *   FIREBASE_MAILER_SA  JSON de la cuenta de servicio (rol "Cloud Datastore User").
 *   BREVO_API_KEY       clave de la API de Brevo.
 *   MAIL_FROM_EMAIL     remitente verificado en Brevo.
 *   MAIL_FROM_NAME      nombre del remitente (por defecto "BdaySync").
 *   APP_URL             link de los mails (por defecto https://bdaysynch.web.app).
 *   MAIL_TZ             zona horaria para calcular "hoy" (por defecto Argentina).
 *   DRY_RUN=1           no manda ni marca nada: solo muestra qué haría.
 */
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import type { Celebration, MailRequest, Settings, Team } from '../src/domain/types';
import { runMailer, type MailStore, type OutgoingMail } from '../src/mailer/core';

const env = process.env;
const missing = ['FIREBASE_MAILER_SA', 'BREVO_API_KEY', 'MAIL_FROM_EMAIL'].filter((k) => !env[k]);
if (missing.length > 0) {
  console.log(`Faltan los secrets ${missing.join(', ')}: no se manda nada. Ver README → "Mails".`);
  process.exit(0);
}

const dryRun = env.DRY_RUN === '1';
const appUrl = env.APP_URL || 'https://bdaysynch.web.app';
const timeZone = env.MAIL_TZ || 'America/Argentina/Buenos_Aires';
// en-CA da el formato YYYY-MM-DD.
const today = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

initializeApp({ credential: cert(JSON.parse(env.FIREBASE_MAILER_SA ?? '{}')) });
const db = getFirestore();

const store: MailStore = {
  async listMailRequests() {
    return (await db.collection('mailRequests').get()).docs.map((d) => d.data() as MailRequest);
  },
  async listCelebrations(years) {
    const out: Celebration[] = [];
    for (const year of years) {
      out.push(...(await db.collection('celebrations').where('year', '==', year).get()).docs.map((d) => d.data() as Celebration));
    }
    return out;
  },
  async listTeams() {
    return (await db.collection('teams').get()).docs.map((d) => d.data() as Team);
  },
  async getSettings() {
    const snap = await db.doc('settings/general').get();
    return snap.exists ? (snap.data() as Settings) : null;
  },
  async markNotified(ids, email) {
    if (dryRun) return;
    const batch = db.batch();
    for (const id of ids) batch.update(db.doc(`celebrations/${id}`), { notifiedTo: email });
    await batch.commit();
  },
  async markReminder(id, kind, email) {
    if (dryRun) return;
    await db.doc(`celebrations/${id}`).update({ [`reminders.${kind}`]: email });
  },
  async deleteMailRequest(id) {
    if (dryRun) return;
    await db.doc(`mailRequests/${id}`).delete();
  },
};

async function sendWithBrevo(mail: OutgoingMail): Promise<void> {
  if (dryRun) {
    console.log(`[DRY_RUN] ${mail.to.email}: ${mail.subject}`);
    return;
  }
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': env.BREVO_API_KEY ?? '', 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { email: env.MAIL_FROM_EMAIL, name: env.MAIL_FROM_NAME || 'BdaySync' },
      to: [mail.to],
      subject: mail.subject,
      htmlContent: mail.html,
      textContent: mail.text,
    }),
  });
  if (!res.ok) throw new Error(`Brevo respondió ${res.status}: ${await res.text()}`);
}

const result = await runMailer({ store, send: sendWithBrevo, today, appUrl, log: (l) => console.log(l) });
console.log(`Hoy ${today}: ${result.assignments} asignaciones, ${result.reminders} recordatorios, ${result.failures} errores.`);
if (result.failures > 0) process.exit(1);
