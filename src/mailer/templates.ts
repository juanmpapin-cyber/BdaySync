/* eslint-disable no-restricted-syntax -- Los mails no pueden usar las variables CSS
   de la app: los clientes de correo solo respetan colores escritos en línea. */
import { collectionTotals } from '../domain/collection';
import type { Celebration, ReminderKind } from '../domain/types';
import { MONTH_NAMES, formatMoney } from '../ui/format';

export interface Email {
  subject: string;
  html: string;
  text: string;
}

const PLUM = '#6a3fb0';
const INK = '#3d2856';
const BG = '#fff6f8';

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** 'YYYY-MM-DD' → '20 de diciembre'. */
export function longDate(date: string): string {
  const [, m, d] = date.split('-').map(Number);
  return `${d ?? 1} de ${(MONTH_NAMES[(m ?? 1) - 1] ?? '').toLowerCase()}`;
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

function layout(bodyHtml: string, buttonLabel: string, url: string): string {
  return `<!doctype html><html lang="es"><body style="margin:0;background:${BG};font-family:Arial,Helvetica,sans-serif;color:${INK}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BG};padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;padding:28px">
<tr><td style="font-size:20px;font-weight:bold;color:${PLUM};padding-bottom:16px">🎁 BdaySync</td></tr>
<tr><td style="font-size:15px;line-height:1.55">${bodyHtml}</td></tr>
<tr><td style="padding-top:20px"><a href="${escapeHtml(url)}" style="display:inline-block;background:${PLUM};color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px">${escapeHtml(buttonLabel)}</a></td></tr>
</table>
<p style="font-size:12px;color:#7f7294;margin-top:16px">Recibiste este mail porque te toca organizar un cumpleaños en BdaySync.</p>
</td></tr></table></body></html>`;
}

export function assignmentEmail(args: {
  organizerName: string; teamName: string; year: number; celebrations: Celebration[]; appUrl: string;
}): Email {
  const { organizerName, teamName, year, celebrations, appUrl } = args;
  const hi = `Hola ${firstName(organizerName)}:`;
  const intro = `En el sorteo de ${teamName} ${year} te tocó organizar:`;
  const outro = 'Unos días antes te mandamos un recordatorio. En BdaySync puedes anotar quién pagó y cuánto se juntó.';
  const items = celebrations.map((c) => `${c.personName} — ${longDate(c.date)}`);
  return {
    subject: '🎁 Te toca organizar cumpleaños en BdaySync',
    text: [hi, '', intro, ...items.map((i) => `• ${i}`), '', outro, '', `Entra a BdaySync: ${appUrl}`].join('\n'),
    html: layout(
      `<p>${escapeHtml(hi)}</p><p>${escapeHtml(intro)}</p><ul style="padding-left:20px">${
        celebrations.map((c) => `<li><strong>${escapeHtml(c.personName)}</strong> — ${escapeHtml(longDate(c.date))}</li>`).join('')
      }</ul><p>${escapeHtml(outro)}</p>`,
      'Abrir BdaySync',
      appUrl,
    ),
  };
}

export function reminderEmail(args: {
  kind: ReminderKind; celebration: Celebration; currency: string; appUrl: string;
}): Email {
  const { kind, celebration: c, currency, appUrl } = args;
  const days = kind === 'd20' ? 20 : 7;
  const url = `${appUrl.replace(/\/$/, '')}/mis-cumpleanos/${encodeURIComponent(c.id)}`;
  const hi = `Hola ${firstName(c.organizerName ?? '')}:`;
  const main = `El ${longDate(c.date)} es el cumpleaños de ${c.personName} y te toca organizar el regalo.`;
  let money: string;
  if (c.collection === undefined) {
    money = 'Todavía no empezaste la colecta.';
  } else {
    const t = collectionTotals(c.collection);
    money = `Colecta: ${formatMoney(t.collected, currency)} de ${formatMoney(t.expected, currency)} juntados`
      + (kind === 'd7' && t.pending > 0 ? ` (faltan ${formatMoney(t.pending, currency)}).` : '.');
  }
  return {
    subject: kind === 'd20'
      ? `⏰ En ${days} días es el cumpleaños de ${c.personName}`
      : `⏰ Falta una semana para el cumpleaños de ${c.personName}`,
    text: [hi, '', main, money, '', `Ver la colecta: ${url}`].join('\n'),
    html: layout(`<p>${escapeHtml(hi)}</p><p>${escapeHtml(main)}</p><p>${escapeHtml(money)}</p>`, 'Ver la colecta', url),
  };
}
