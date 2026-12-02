import { create } from 'zustand';
import { copy } from '../copy/es';
import { createMemoryRepository } from '../data/memoryRepository';
import type { BdayRepository, WriteOp } from '../data/repository';
import { normalizeEmail, nowIso, todayLocal } from '../domain/birthday';
import { hasCollectionActivity } from '../domain/collection';
import { drawTeam, type DrawResult } from '../domain/draw';
import { canOrganize } from '../domain/eligibility';
import { personEffects } from '../domain/personEffects';
import { seededRng } from '../domain/rng';
import type { Access, Celebration, Collection, Id, MailRequest, Person, Settings, Team } from '../domain/types';
import { useSessionStore } from './sessionStore';

export const DEFAULT_SETTINGS: Settings = { currency: '$', defaultAmountPerPerson: 0 };

type Status = 'idle' | 'loading' | 'ready' | 'error';

interface DataState {
  repo: BdayRepository;
  today: () => string;
  /** Año elegido en el Sorteo (el actual o el siguiente). */
  year: number;
  teams: Team[];
  people: Person[];
  /** Celebraciones del año actual y del siguiente. */
  celebrations: Celebration[];
  /** Celebraciones que organiza el usuario logueado. */
  mine: Celebration[];
  settings: Settings;
  access: Access[];
  /** Pedidos de "Enviar emails" todavía sin procesar. */
  mailRequests: MailRequest[];
  status: Status;

  configure(repo: BdayRepository, today?: () => string): void;
  currentYear(): number;
  loadAdmin(): Promise<void>;
  loadMine(email: string): Promise<void>;
  setYear(year: number): void;
  saveTeam(team: Team): Promise<void>;
  deleteTeam(id: Id): Promise<void>;
  savePerson(person: Person): Promise<void>;
  deletePerson(id: Id): Promise<void>;
  previewDraw(teamId: Id, mode: 'fill' | 'redraw', seed?: number): DrawResult;
  confirmDraw(result: DrawResult): Promise<void>;
  /** Borra los cumpleaños futuros sorteados del equipo en el año elegido, salvo los que tienen colecta en curso. */
  clearDraw(teamId: Id): Promise<{ deleted: number; kept: number }>;
  /** Deja en cola el envío de los mails de asignación del equipo en el año elegido. */
  requestMail(teamId: Id): Promise<void>;
  assignOrganizer(celebrationId: Id, organizerId: Id | null): Promise<void>;
  resolveReview(celebrationId: Id, action: 'keep' | 'delete'): Promise<void>;
  saveCollection(celebrationId: Id, collection: Collection): Promise<void>;
  saveSettings(settings: Settings): Promise<void>;
  setAdmin(email: string, isAdmin: boolean): Promise<void>;
}

function normalizePerson(p: Person): Person {
  const { email, ...rest } = p;
  const clean = email === undefined ? '' : normalizeEmail(email);
  return clean === '' ? rest : { ...rest, email: clean };
}

function withoutOrganizer(c: Celebration): Celebration {
  const { organizerId: _i, organizerName: _n, organizerEmail: _e, ...rest } = c;
  return rest;
}

/** Email con el que la persona entra a la app (solo si está activa). */
function loginEmail(p: Person | undefined): string | undefined {
  return p?.active ? p.email : undefined;
}

export const useDataStore = create<DataState>((set, get) => {
  const put = <T extends WriteOp>(op: T): T => op;

  async function reload(): Promise<void> {
    await get().loadAdmin();
  }

  async function relatedCelebrations(personId: Id): Promise<Celebration[]> {
    const y = get().currentYear();
    const [a, b] = await Promise.all([get().repo.listCelebrations(y), get().repo.listCelebrations(y + 1)]);
    return [...a, ...b].filter((c) => c.personId === personId || c.organizerId === personId);
  }

  return {
    repo: createMemoryRepository(),
    today: todayLocal,
    year: new Date().getFullYear(),
    teams: [],
    people: [],
    celebrations: [],
    mine: [],
    settings: DEFAULT_SETTINGS,
    access: [],
    mailRequests: [],
    status: 'idle',

    configure(repo, today = todayLocal) {
      const year = Number(today().slice(0, 4));
      set({ repo, today, year, teams: [], people: [], celebrations: [], mine: [], access: [], mailRequests: [], status: 'idle' });
    },

    currentYear() {
      return Number(get().today().slice(0, 4));
    },

    async loadAdmin() {
      const { repo } = get();
      const y = get().currentYear();
      set({ status: 'loading' });
      try {
        const [teams, people, thisYear, nextYear, settings, access, mailRequests] = await Promise.all([
          repo.listTeams(), repo.listPeople(), repo.listCelebrations(y), repo.listCelebrations(y + 1),
          repo.getSettings(), repo.listAccess(), repo.listMailRequests(),
        ]);
        set({
          teams, people, celebrations: [...thisYear, ...nextYear], settings: settings ?? DEFAULT_SETTINGS, access, mailRequests,
          status: 'ready',
        });
      } catch {
        set({ status: 'error' });
      }
    },

    async loadMine(email) {
      const { repo } = get();
      set({ status: 'loading' });
      try {
        const [mine, people, settings] = await Promise.all([
          repo.listOrganizedBy(normalizeEmail(email)), repo.listPeople(), repo.getSettings(),
        ]);
        set({ mine, people, settings: settings ?? DEFAULT_SETTINGS, status: 'ready' });
      } catch {
        set({ status: 'error' });
      }
    },

    setYear(year) {
      set({ year });
    },

    async saveTeam(team) {
      await get().repo.commit([put({ op: 'put', collection: 'teams', doc: { ...team, name: team.name.trim() } })]);
      await reload();
    },

    async deleteTeam(id) {
      if (get().people.some((p) => p.teamId === id)) throw new Error(copy.teams.hasPeople);
      await get().repo.commit([{ op: 'delete', collection: 'teams', id }]);
      await reload();
    },

    async savePerson(raw) {
      const next = normalizePerson({ ...raw, name: raw.name.trim() });
      const prev = get().people.find((p) => p.id === next.id) ?? null;
      const access = get().access;
      const ops: WriteOp[] = [{ op: 'put', collection: 'people', doc: next }];

      const prevEmail = loginEmail(prev ?? undefined);
      const nextEmail = loginEmail(next);
      if (prevEmail !== undefined && prevEmail !== nextEmail
        && access.find((a) => a.email === prevEmail)?.role === 'member') {
        ops.push({ op: 'delete', collection: 'access', id: prevEmail });
      }
      if (nextEmail !== undefined && access.find((a) => a.email === nextEmail)?.role !== 'admin') {
        ops.push({ op: 'put', collection: 'access', doc: { email: nextEmail, role: 'member', personId: next.id } });
      }

      const effects = personEffects(prev, next, await relatedCelebrations(next.id), get().today(), nowIso());
      for (const c of effects.put) ops.push({ op: 'put', collection: 'celebrations', doc: c });
      for (const id of effects.delete) ops.push({ op: 'delete', collection: 'celebrations', id });

      await get().repo.commit(ops);
      await reload();
    },

    async deletePerson(id) {
      const person = get().people.find((p) => p.id === id);
      if (person === undefined) return;
      const related = await relatedCelebrations(id);
      if (related.length > 0) {
        await get().savePerson({ ...person, active: false, updatedAt: nowIso() });
        return;
      }
      const ops: WriteOp[] = [{ op: 'delete', collection: 'people', id }];
      const email = loginEmail(person);
      if (email !== undefined && get().access.find((a) => a.email === email)?.role === 'member') {
        ops.push({ op: 'delete', collection: 'access', id: email });
      }
      await get().repo.commit(ops);
      await reload();
    },

    previewDraw(teamId, mode, seed) {
      const { year, people, celebrations } = get();
      const members = people.filter((p) => p.teamId === teamId);
      const memberIds = new Set(members.map((p) => p.id));
      return drawTeam({
        year,
        teamId,
        people: members,
        // También las de miembros que vienen de otro equipo (p. ej. en revisión
        // con colecta): si no, el sorteo crearía otra con el mismo id y la pisaría.
        existing: celebrations.filter((c) => c.year === year && (c.teamId === teamId || memberIds.has(c.personId))),
        mode,
        today: get().today(),
        now: nowIso(),
      }, seededRng(seed ?? Math.floor(Math.random() * 2 ** 32)));
    },

    async confirmDraw(result) {
      const ops: WriteOp[] = result.writes.map((doc) => ({ op: 'put', collection: 'celebrations', doc }));
      if (ops.length > 0) await get().repo.commit(ops);
      await reload();
    },

    async clearDraw(teamId) {
      const { year, celebrations } = get();
      const today = get().today();
      const future = celebrations.filter((c) => c.year === year && c.teamId === teamId && c.date >= today);
      const doomed = future.filter((c) => !hasCollectionActivity(c.collection));
      if (doomed.length > 0) {
        await get().repo.commit(doomed.map((c) => ({ op: 'delete', collection: 'celebrations', id: c.id })));
        await reload();
      }
      return { deleted: doomed.length, kept: future.length - doomed.length };
    },

    async requestMail(teamId) {
      const { year } = get();
      const doc: MailRequest = {
        id: `${year}_${teamId}`, teamId, year, requestedAt: nowIso(), requestedBy: useSessionStore.getState().email ?? '',
      };
      await get().repo.commit([{ op: 'put', collection: 'mailRequests', doc }]);
      await reload();
    },

    async assignOrganizer(celebrationId, organizerId) {
      const c = get().celebrations.find((x) => x.id === celebrationId);
      if (c === undefined) throw new Error(copy.draw.invalidOrganizer);
      let next: Celebration = { ...withoutOrganizer(c), assignment: 'manual', updatedAt: nowIso() };
      if (organizerId !== null) {
        const o = get().people.find((p) => p.id === organizerId);
        if (o === undefined || o.teamId !== c.teamId || !canOrganize(o) || o.id === c.personId) {
          throw new Error(copy.draw.invalidOrganizer);
        }
        next = { ...next, organizerId: o.id, organizerName: o.name };
        if (o.email !== undefined) next = { ...next, organizerEmail: o.email };
      }
      await get().repo.commit([{ op: 'put', collection: 'celebrations', doc: next }]);
      await reload();
    },

    async resolveReview(celebrationId, action) {
      const c = get().celebrations.find((x) => x.id === celebrationId);
      if (c === undefined) return;
      if (action === 'delete') {
        await get().repo.commit([{ op: 'delete', collection: 'celebrations', id: celebrationId }]);
      } else {
        const { needsReview: _r, ...rest } = c;
        await get().repo.commit([{ op: 'put', collection: 'celebrations', doc: { ...rest, updatedAt: nowIso() } }]);
      }
      await reload();
    },

    async saveCollection(celebrationId, collection) {
      const updatedAt = nowIso();
      await get().repo.updateCollection(celebrationId, collection, updatedAt);
      const patch = (c: Celebration): Celebration => (c.id === celebrationId ? { ...c, collection, updatedAt } : c);
      set((s) => ({ mine: s.mine.map(patch), celebrations: s.celebrations.map(patch) }));
    },

    async saveSettings(settings) {
      await get().repo.commit([{ op: 'put', collection: 'settings', doc: settings }]);
      set({ settings });
    },

    async setAdmin(rawEmail, isAdmin) {
      const email = normalizeEmail(rawEmail);
      const person = get().people.find((p) => loginEmail(p) === email);
      if (isAdmin) {
        const doc: Access = person === undefined ? { email, role: 'admin' } : { email, role: 'admin', personId: person.id };
        await get().repo.commit([{ op: 'put', collection: 'access', doc }]);
      } else {
        if (email === useSessionStore.getState().email) throw new Error(copy.settings.cannotRemoveSelf);
        const admins = get().access.filter((a) => a.role === 'admin');
        if (admins.length <= 1) throw new Error(copy.settings.lastAdmin);
        await get().repo.commit([
          person === undefined
            ? { op: 'delete', collection: 'access', id: email }
            : { op: 'put', collection: 'access', doc: { email, role: 'member', personId: person.id } },
        ]);
      }
      await reload();
    },
  };
});
