import type { Access, Celebration, Collection, Id, MailRequest, Person, Settings, Team } from '../domain/types';

export type WriteOp =
  | { op: 'put'; collection: 'teams'; doc: Team }
  | { op: 'put'; collection: 'people'; doc: Person }
  | { op: 'put'; collection: 'celebrations'; doc: Celebration }
  /** Id = `doc.email`. */
  | { op: 'put'; collection: 'access'; doc: Access }
  /** Id = 'general'. */
  | { op: 'put'; collection: 'settings'; doc: Settings }
  | { op: 'put'; collection: 'mailRequests'; doc: MailRequest }
  | { op: 'delete'; collection: 'teams' | 'people' | 'celebrations' | 'access' | 'mailRequests'; id: string };

/** Límite de Firestore por batch. */
export const MAX_OPS_PER_COMMIT = 500;

/** Toda la persistencia de BdaySync pasa por acá. */
export interface BdayRepository {
  getAccess(email: string): Promise<Access | null>;
  listAccess(): Promise<Access[]>;
  getSettings(): Promise<Settings | null>;
  listTeams(): Promise<Team[]>;
  listPeople(): Promise<Person[]>;
  listCelebrations(year: number): Promise<Celebration[]>;
  /** Celebraciones de cualquier año que organiza ese email. */
  listOrganizedBy(email: string): Promise<Celebration[]>;
  /** Pedidos de "Enviar emails" que la tarea de mails todavía no procesó. */
  listMailRequests(): Promise<MailRequest[]>;
  /** Atómico: o se aplican todas las operaciones o ninguna. */
  commit(ops: WriteOp[]): Promise<void>;
  /** Escribe solo `collection` y `updatedAt` (lo único que puede tocar un organizador). */
  updateCollection(celebrationId: Id, collection: Collection, updatedAt: string): Promise<void>;
}
