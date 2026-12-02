import type { Access, Celebration, Person, Settings, Team } from '../domain/types';
import type { BdayRepository, WriteOp } from './repository';

interface Seed {
  teams?: Team[];
  people?: Person[];
  celebrations?: Celebration[];
  access?: Access[];
  settings?: Settings;
}

const clone = <T>(value: T): T => structuredClone(value);

/** Implementación en memoria: para tests y para cuando no hay sesión. */
export function createMemoryRepository(seed: Seed = {}): BdayRepository {
  const teams = new Map((seed.teams ?? []).map((t) => [t.id, clone(t)]));
  const people = new Map((seed.people ?? []).map((p) => [p.id, clone(p)]));
  const celebrations = new Map((seed.celebrations ?? []).map((c) => [c.id, clone(c)]));
  const access = new Map((seed.access ?? []).map((a) => [a.email, clone(a)]));
  let settings: Settings | null = seed.settings === undefined ? null : clone(seed.settings);

  function apply(op: WriteOp): void {
    if (op.op === 'delete') {
      ({ teams, people, celebrations, access })[op.collection].delete(op.id);
      return;
    }
    switch (op.collection) {
      case 'teams': teams.set(op.doc.id, clone(op.doc)); break;
      case 'people': people.set(op.doc.id, clone(op.doc)); break;
      case 'celebrations': celebrations.set(op.doc.id, clone(op.doc)); break;
      case 'access': access.set(op.doc.email, clone(op.doc)); break;
      case 'settings': settings = clone(op.doc); break;
    }
  }

  return {
    async getAccess(email) {
      const a = access.get(email);
      return a === undefined ? null : clone(a);
    },
    async listAccess() {
      return [...access.values()].map(clone);
    },
    async getSettings() {
      return settings === null ? null : clone(settings);
    },
    async listTeams() {
      return [...teams.values()].map(clone);
    },
    async listPeople() {
      return [...people.values()].map(clone);
    },
    async listCelebrations(year) {
      return [...celebrations.values()].filter((c) => c.year === year).map(clone);
    },
    async listOrganizedBy(email) {
      return [...celebrations.values()].filter((c) => c.organizerEmail === email).map(clone);
    },
    async commit(ops) {
      ops.forEach(apply);
    },
    async updateCollection(celebrationId, collection, updatedAt) {
      const c = celebrations.get(celebrationId);
      if (c === undefined) throw new Error(`No existe la celebración ${celebrationId}`);
      celebrations.set(celebrationId, { ...c, collection: clone(collection), updatedAt });
    },
  };
}
