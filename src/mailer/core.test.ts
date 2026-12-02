import { describe, expect, it, vi } from 'vitest';
import type { Celebration, MailRequest } from '../domain/types';
import { makeCelebration, makeTeam } from '../test/factories';
import { runMailer, type MailStore, type OutgoingMail } from './core';

const today = '2026-12-02';

function fakeStore(celebrations: Celebration[], requests: MailRequest[]) {
  const cels = new Map(celebrations.map((c) => [c.id, structuredClone(c)]));
  const reqs = new Map(requests.map((r) => [r.id, r]));
  const store: MailStore = {
    listMailRequests: async () => [...reqs.values()],
    listCelebrations: async (years) => [...cels.values()].filter((c) => years.includes(c.year)).map((c) => structuredClone(c)),
    listTeams: async () => [makeTeam({ id: 't1', name: 'Ventas' })],
    getSettings: async () => ({ currency: '$' }),
    markNotified: async (ids, email) => { for (const id of ids) { const c = cels.get(id); if (c) c.notifiedTo = email; } },
    markReminder: async (id, kind, email) => { const c = cels.get(id); if (c) c.reminders = { ...c.reminders, [kind]: email }; },
    deleteMailRequest: async (id) => { reqs.delete(id); },
  };
  return { store, cels, reqs };
}

const req: MailRequest = { id: '2026_t1', teamId: 't1', year: 2026, requestedAt: '', requestedBy: 'jefa@x.com' };
const ana = { organizerId: 'ana', organizerName: 'Ana Paz', organizerEmail: 'ana@x.com' };

describe('runMailer', () => {
  it('manda la asignación, la marca, borra el pedido y no repite en la siguiente pasada', async () => {
    const { store, cels, reqs } = fakeStore([
      makeCelebration({ personId: 'b', personName: 'Beto', year: 2026, date: '2026-12-28', ...ana }),
      makeCelebration({ personId: 'c', personName: 'Caro', year: 2026, date: '2026-12-30', ...ana }),
    ], [req]);
    const sent: OutgoingMail[] = [];
    const send = vi.fn(async (m: OutgoingMail) => { sent.push(m); });
    const r = await runMailer({ store, send, today, appUrl: 'https://app' });
    expect(r).toEqual({ assignments: 1, reminders: 0, failures: 0 });
    expect(sent[0]?.to.email).toBe('ana@x.com');
    expect(sent[0]?.text).toContain('Ventas 2026');
    expect(sent[0]?.text).toContain('Beto — 28 de diciembre');
    expect(sent[0]?.text).toContain('Caro — 30 de diciembre');
    expect(cels.get('2026_b')?.notifiedTo).toBe('ana@x.com');
    expect(reqs.size).toBe(0);
    await runMailer({ store, send, today, appUrl: 'https://app' });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('con un envío fallido deja el pedido para reintentar', async () => {
    const { store, reqs, cels } = fakeStore([makeCelebration({ personId: 'b', year: 2026, date: '2026-12-28', ...ana })], [req]);
    const r = await runMailer({ store, send: async () => { throw new Error('Brevo caído'); }, today, appUrl: 'https://app' });
    expect(r.failures).toBe(1);
    expect(reqs.size).toBe(1);
    expect(cels.get('2026_b')?.notifiedTo).toBeUndefined();
  });

  it('manda los recordatorios que tocan, con la colecta en el de 7 días, una sola vez', async () => {
    const { store, cels } = fakeStore([
      makeCelebration({ personId: 'b', personName: 'Beto', year: 2026, date: '2026-12-09', notifiedTo: 'ana@x.com', ...ana,
        collection: { amountPerPerson: 2000, contributors: { x: { name: 'X', paid: true }, y: { name: 'Y', paid: false } } } }),
      makeCelebration({ personId: 'n', personName: 'Nico', year: 2027, date: '2026-12-22', notifiedTo: 'ana@x.com', ...ana }),
    ], []);
    const sent: OutgoingMail[] = [];
    const send = async (m: OutgoingMail) => { sent.push(m); };
    const r = await runMailer({ store, send, today, appUrl: 'https://app' });
    expect(r.reminders).toBe(2);
    const week = sent.find((m) => m.subject.includes('Beto'));
    expect(week?.subject).toBe('⏰ Falta una semana para el cumpleaños de Beto');
    expect(week?.text).toContain('Colecta: $ 2.000 de $ 4.000 juntados (faltan $ 2.000).');
    expect(week?.text).toContain('https://app/mis-cumpleanos/2026_b');
    expect(cels.get('2026_b')?.reminders?.d7).toBe('ana@x.com');
    await runMailer({ store, send, today, appUrl: 'https://app' });
    expect(sent).toHaveLength(2);
  });

  it('escapa el HTML de los nombres', async () => {
    const { store } = fakeStore([makeCelebration({ personId: 'b', personName: '<b>Beto</b>', year: 2026, date: '2026-12-28', ...ana })], [req]);
    const sent: OutgoingMail[] = [];
    await runMailer({ store, send: async (m) => { sent.push(m); }, today, appUrl: 'https://app' });
    expect(sent[0]?.html).toContain('&lt;b&gt;Beto&lt;/b&gt;');
    expect(sent[0]?.html).not.toContain('<b>Beto</b>');
  });
});
