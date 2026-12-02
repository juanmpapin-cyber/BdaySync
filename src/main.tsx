import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './app/App';
import { ErrorBoundary } from './app/ErrorBoundary';
import { createFirebaseAuthProvider } from './auth/firebaseAuthProvider';
import { createFirestoreRepository } from './data/firestoreRepository';
import { auth, db } from './firebase/config';
import { useAuthStore } from './store/authStore';
import { useDataStore } from './store/dataStore';
import { useSessionStore } from './store/sessionStore';
import './styles/modernist.css';
import './styles/app.css';
import './styles/theme.css';

const repo = createFirestoreRepository(db);
useSessionStore.getState().configure(repo);
useDataStore.getState().configure(repo);

// login → rol → datos. Las pantallas solo leen los stores.
useAuthStore.subscribe((state, prev) => {
  if (state.user?.email === prev.user?.email) return;
  void useSessionStore.getState().resolve(state.user?.email ?? null);
});
useSessionStore.subscribe((state, prev) => {
  if (state.role === prev.role && state.email === prev.email) return;
  const { email } = state;
  if (email === null) return;
  // Un admin también puede organizar cumpleaños: carga ambas cosas.
  if (state.role === 'admin') void useDataStore.getState().loadAdmin().then(() => useDataStore.getState().loadMine(email));
  else if (state.role === 'member') void useDataStore.getState().loadMine(email);
});
useAuthStore.getState().configureProvider(createFirebaseAuthProvider(auth), window.location.href);

const root = document.getElementById('root');
if (!root) throw new Error('No existe #root en index.html');

createRoot(root).render(
  <StrictMode>
    <BrowserRouter>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </BrowserRouter>
  </StrictMode>,
);
