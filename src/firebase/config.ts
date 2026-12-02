import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';

// No es información sensible: identifica el proyecto, no autoriza nada por
// sí sola. La seguridad real la dan las reglas de Firestore y el login.
const firebaseConfig = {
  apiKey: 'AIzaSyDg-cU12hZJp0xm7U01ynV3-iG2TwRbmb8',
  authDomain: 'bdaysynch.firebaseapp.com',
  projectId: 'bdaysynch',
  storageBucket: 'bdaysynch.firebasestorage.app',
  messagingSenderId: '190244267204',
  appId: '1:190244267204:web:9dc4933505427a0efe1591',
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Cache local persistente con soporte multi-pestaña: la app sigue mostrando
// lo último cargado aunque se corte la conexión.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});
