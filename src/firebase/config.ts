// PROVISIONAL: valores reales del proyecto de Firebase de BdaySync en la Tarea 14.
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';

// No es información sensible: identifica el proyecto, no autoriza nada por
// sí sola. La seguridad real la dan las reglas de Firestore y el login.
const firebaseConfig = {
  apiKey: 'PENDIENTE',
  authDomain: 'bdaysync-dev.firebaseapp.com',
  projectId: 'bdaysync-dev',
  storageBucket: 'bdaysync-dev.firebasestorage.app',
  messagingSenderId: 'PENDIENTE',
  appId: 'PENDIENTE',
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Cache local persistente con soporte multi-pestaña: es lo que da el
// offline-first pedido en el spec sin escribir motor de sync propio.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});
