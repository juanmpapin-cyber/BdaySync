import { describe, expect, it } from 'vitest';
import { makeCelebration } from '../test/factories';
import { dueReminders, organizersToNotify } from './mail';

const today = '2026-12-02';
const cel = (personId: string, date: string, org: string | undefined, extra = {}) => makeCelebration({
  personId, personName: personId.toUpperCase(), year: Number(date.slice(0, 4)), date, teamId: 't1',
  ...(org === undefined ? {} : { organizerId: org, organizerName: `Org ${org}`, organizerEmail: `${org}@x.com` }),
  ...extra,
});

describe('organizersToNotify', () => {
  it('agrupa por organizador todos sus cumpleaños futuros del equipo y año', () => {
    const out = organizersToNotify([
      cel('b', '2026-12-20', 'ana'), cel('c', '2026-12-10', 'ana'), cel('d', '2026-12-15', 'beto'),
    ], 't1', 2026, today);
    expect(out.map((n) => [n.organizerEmail, n.celebrations.map((c) => c.personId)]))
      .toEqual([['ana@x.com', ['c', 'b']], ['beto@x.com', ['d']]]);
  });

  it('omite a quien ya recibió su lista, pero si se le suma uno nuevo le manda la lista completa', () => {
    const out = organizersToNotify([
      cel('b', '2026-12-20', 'ana', { notifiedTo: 'ana@x.com' }),
      cel('d', '2026-12-15', 'beto', { notifiedTo: 'beto@x.com' }),
      cel('e', '2026-12-28', 'beto'),
    ], 't1', 2026, today);
    expect(out.map((n) => [n.organizerEmail, n.celebrations.map((c) => c.personId)])).toEqual([['beto@x.com', ['d', 'e']]]);
  });

  it('si cambió el organizador avisa al nuevo', () => {
    const out = organizersToNotify([cel('b', '2026-12-20', 'caro', { notifiedTo: 'ana@x.com' })], 't1', 2026, today);
    expect(out.map((n) => n.organizerEmail)).toEqual(['caro@x.com']);
  });

  it('ignora pasados, sin organizador o sin email, otros equipos y otros años', () => {
    const noEmail = cel('f', '2026-12-20', undefined, { organizerId: 'x', organizerName: 'X' });
    const out = organizersToNotify([
      cel('a', '2026-11-01', 'ana'), cel('b', '2026-12-20', undefined), noEmail,
      cel('c', '2026-12-20', 'ana', { teamId: 't2' }), cel('d', '2027-01-20', 'ana'),
    ], 't1', 2026, today);
    expect(out).toEqual([]);
  });
});

describe('dueReminders', () => {
  const notified = (personId: string, date: string, extra = {}) =>
    cel(personId, date, 'ana', { notifiedTo: 'ana@x.com', ...extra });

  it('manda el de 20 días entre 20 y 8 días antes, y el de 7 desde 7 días antes', () => {
    const out = dueReminders([
      notified('a', '2026-12-22'), // 20 días
      notified('b', '2026-12-23'), // 21: todavía no
      notified('c', '2026-12-09'), // 7
      notified('d', '2026-12-02'), // hoy
      notified('e', '2026-12-10'), // 8: el de 20
    ], today);
    expect(out.map((r) => [r.celebration.personId, r.kind])).toEqual([['a', 'd20'], ['c', 'd7'], ['d', 'd7'], ['e', 'd20']]);
  });

  it('cada recordatorio sale una sola vez por organizador', () => {
    const out = dueReminders([
      notified('a', '2026-12-22', { reminders: { d20: 'ana@x.com' } }),
      notified('c', '2026-12-09', { reminders: { d20: 'ana@x.com', d7: 'ana@x.com' } }),
      notified('e', '2026-12-10', { reminders: { d20: 'otro@x.com' } }),
    ], today);
    expect(out.map((r) => [r.celebration.personId, r.kind])).toEqual([['e', 'd20']]);
  });

  it('si se asignó con menos de 7 días va solo el de 7; nada sin el mail de asignación ni en el pasado', () => {
    const out = dueReminders([
      notified('c', '2026-12-05'),
      cel('x', '2026-12-10', 'ana'), // nunca se envió la asignación
      notified('p', '2026-11-30'),
    ], today);
    expect(out.map((r) => [r.celebration.personId, r.kind])).toEqual([['c', 'd7']]);
  });
});
