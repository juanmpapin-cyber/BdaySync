import { readFileSync } from 'node:fs';
import {
  assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection, doc, getDoc, getDocs, query, setDoc, updateDoc, where,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

let testEnv: RulesTestEnvironment;

const ADMIN = 'admin@x.com';
const ORG = 'org@x.com';
const MEMBER = 'member@x.com';

function as(email: string) {
  return testEnv.authenticatedContext(email, { email }).firestore();
}

describe('firestore.rules', () => {
  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'bdaysync-rules-test',
      firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
    });
  });

  afterAll(async () => {
    await testEnv.cleanup();
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, `access/${ADMIN}`), { email: ADMIN, role: 'admin' });
      await setDoc(doc(db, `access/${ORG}`), { email: ORG, role: 'member' });
      await setDoc(doc(db, `access/${MEMBER}`), { email: MEMBER, role: 'member' });
      await setDoc(doc(db, 'people/p1'), { id: 'p1', name: 'Uno' });
      await setDoc(doc(db, 'celebrations/2027_p1'), {
        id: '2027_p1', year: 2027, personId: 'p1', organizerId: 'o1', organizerEmail: ORG,
      });
      await setDoc(doc(db, 'celebrations/2027_p2'), {
        id: '2027_p2', year: 2027, personId: 'p2', organizerId: 'o2', organizerEmail: 'otro@x.com',
      });
    });
  });

  it('sin sesión no se lee nada', async () => {
    const guest = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(guest, 'people/p1')));
  });

  it('un email sin acceso no lee personas', async () => {
    await assertFails(getDoc(doc(as('extrano@x.com'), 'people/p1')));
  });

  it('un member lee personas, equipos y ajustes pero no escribe', async () => {
    await assertSucceeds(getDoc(doc(as(MEMBER), 'people/p1')));
    await assertSucceeds(getDoc(doc(as(MEMBER), 'teams/t1')));
    await assertSucceeds(getDoc(doc(as(MEMBER), 'settings/general')));
    await assertFails(setDoc(doc(as(MEMBER), 'people/p9'), { id: 'p9' }));
    await assertFails(setDoc(doc(as(MEMBER), 'settings/general'), { currency: '$' }));
  });

  it('un member lee su propio acceso pero no el de otros ni lo escribe', async () => {
    await assertSucceeds(getDoc(doc(as(MEMBER), `access/${MEMBER}`)));
    await assertFails(getDoc(doc(as(MEMBER), `access/${ADMIN}`)));
    await assertFails(setDoc(doc(as(MEMBER), `access/${MEMBER}`), { email: MEMBER, role: 'admin' }));
  });

  it('el admin escribe en todo y lee todas las celebraciones', async () => {
    const db = as(ADMIN);
    await assertSucceeds(setDoc(doc(db, 'teams/t1'), { id: 't1', name: 'A' }));
    await assertSucceeds(setDoc(doc(db, 'people/p9'), { id: 'p9' }));
    await assertSucceeds(setDoc(doc(db, 'access/nuevo@x.com'), { email: 'nuevo@x.com', role: 'member' }));
    await assertSucceeds(setDoc(doc(db, 'settings/general'), { currency: '$' }));
    await assertSucceeds(getDoc(doc(db, 'celebrations/2027_p2')));
    await assertSucceeds(updateDoc(doc(db, 'celebrations/2027_p2'), { organizerId: 'o1' }));
    await assertSucceeds(getDocs(query(collection(db, 'celebrations'), where('year', '==', 2027))));
  });

  it('el organizador lee la que organiza y no la de otro', async () => {
    await assertSucceeds(getDoc(doc(as(ORG), 'celebrations/2027_p1')));
    await assertFails(getDoc(doc(as(ORG), 'celebrations/2027_p2')));
    await assertSucceeds(getDocs(query(collection(as(ORG), 'celebrations'), where('organizerEmail', '==', ORG))));
    await assertFails(getDocs(query(collection(as(ORG), 'celebrations'), where('year', '==', 2027))));
  });

  it('el organizador actualiza la colecta pero no el organizador', async () => {
    const ref = doc(as(ORG), 'celebrations/2027_p1');
    await assertSucceeds(updateDoc(ref, { collection: { amountPerPerson: 1, contributors: {} }, updatedAt: 'x' }));
    await assertFails(updateDoc(ref, { organizerId: 'o9' }));
    await assertFails(setDoc(doc(as(ORG), 'celebrations/2027_p9'), { id: '2027_p9', organizerEmail: ORG }));
  });

  it('el email del login se compara en minúsculas', async () => {
    const db = testEnv.authenticatedContext('u-ana', { email: 'Member@X.com' }).firestore();
    await assertSucceeds(getDoc(doc(db, 'people/p1')));
  });

  it('solo un admin crea, lee y borra pedidos de mails; un member no', async () => {
    const req = { id: '2027_t1', teamId: 't1', year: 2027, requestedAt: 'x', requestedBy: ADMIN };
    await assertSucceeds(setDoc(doc(as(ADMIN), 'mailRequests/2027_t1'), req));
    await assertSucceeds(getDocs(collection(as(ADMIN), 'mailRequests')));
    await assertFails(setDoc(doc(as(ORG), 'mailRequests/2027_t2'), { ...req, id: '2027_t2' }));
    await assertFails(getDocs(collection(as(ORG), 'mailRequests')));
  });
});
