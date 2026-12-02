import {
  collection, doc, getDoc, getDocs, query, updateDoc, where, writeBatch, type Firestore,
} from 'firebase/firestore';
import type { Access, Celebration, MailRequest, Person, Settings, Team } from '../domain/types';
import { MAX_OPS_PER_COMMIT, type BdayRepository, type WriteOp } from './repository';

const SETTINGS_ID = 'general';

function docIdOf(op: Extract<WriteOp, { op: 'put' }>): string {
  switch (op.collection) {
    case 'access': return op.doc.email;
    case 'settings': return SETTINGS_ID;
    default: return op.doc.id;
  }
}

export function createFirestoreRepository(db: Firestore): BdayRepository {
  async function list<T>(name: string): Promise<T[]> {
    const snap = await getDocs(collection(db, name));
    return snap.docs.map((d) => d.data() as T);
  }

  return {
    async getAccess(email) {
      const snap = await getDoc(doc(db, 'access', email));
      return snap.exists() ? (snap.data() as Access) : null;
    },
    listAccess: () => list<Access>('access'),
    async getSettings() {
      const snap = await getDoc(doc(db, 'settings', SETTINGS_ID));
      return snap.exists() ? (snap.data() as Settings) : null;
    },
    listTeams: () => list<Team>('teams'),
    listPeople: () => list<Person>('people'),
    async listCelebrations(year) {
      const snap = await getDocs(query(collection(db, 'celebrations'), where('year', '==', year)));
      return snap.docs.map((d) => d.data() as Celebration);
    },
    async listOrganizedBy(email) {
      const snap = await getDocs(query(collection(db, 'celebrations'), where('organizerEmail', '==', email)));
      return snap.docs.map((d) => d.data() as Celebration);
    },
    listMailRequests: () => list<MailRequest>('mailRequests'),
    async commit(ops) {
      if (ops.length > MAX_OPS_PER_COMMIT) throw new Error(`Demasiadas operaciones en un commit (${ops.length})`);
      const batch = writeBatch(db);
      for (const op of ops) {
        if (op.op === 'delete') batch.delete(doc(db, op.collection, op.id));
        else batch.set(doc(db, op.collection, docIdOf(op)), op.doc);
      }
      await batch.commit();
    },
    async updateCollection(celebrationId, value, updatedAt) {
      await updateDoc(doc(db, 'celebrations', celebrationId), { collection: value, updatedAt });
    },
  };
}
