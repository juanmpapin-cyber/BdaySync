import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// App monta UpdateBanner: sin esto intentaría registrar un service worker en
// jsdom. Los tests del aviso usan su propio mock de './pwa'.
vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({
    needRefresh: [false, () => {}],
    offlineReady: [false, () => {}],
    updateServiceWorker: async () => {},
  }),
}));
