import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import type { Firestore } from 'firebase/firestore';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { createFirestoreRepository } from './firestoreRepository';
import { describeRepositoryContract } from './repositoryContract';

let testEnv: RulesTestEnvironment;

// El contrato prueba la implementación, no la seguridad (eso es firestoreRules.emulator.test.ts):
// corre con reglas abiertas para poder escribir cualquier colección.
const OPEN_RULES = "rules_version = '2'; service cloud.firestore { match /{document=**} { allow read, write: if true; } }";

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'bdaysync-repo-test',
    firestore: { rules: OPEN_RULES, host: '127.0.0.1', port: 8080 },
  });
});

afterAll(async () => {
  await testEnv.cleanup();
});

afterEach(async () => {
  await testEnv.clearFirestore();
});

describeRepositoryContract('firestoreRepository', async () => {
  const db = testEnv.unauthenticatedContext().firestore() as unknown as Firestore;
  return createFirestoreRepository(db);
});
