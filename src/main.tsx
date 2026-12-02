import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './app/App';
import { ErrorBoundary } from './app/ErrorBoundary';
import { createFirebaseAuthProvider } from './auth/firebaseAuthProvider';
import { auth } from './firebase/config';
import { useAuthStore } from './store/authStore';
import './styles/modernist.css';
import './styles/app.css';
import './styles/theme.css';

useAuthStore.getState().configureProvider(createFirebaseAuthProvider(auth));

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
