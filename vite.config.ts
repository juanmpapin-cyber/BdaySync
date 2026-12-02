/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    // PWA: instalable y abre sin conexión. Ver
    // docs/superpowers/specs/2026-11-01-pwa-design.md.
    VitePWA({
      // Con aviso: la versión nueva se activa cuando el usuario toca
      // "Actualizar" (src/app/UpdateBanner.tsx), que también la registra.
      registerType: 'prompt',
      injectRegister: false,
      devOptions: { enabled: false },
      manifest: {
        name: 'BdaySync',
        short_name: 'BdaySync',
        description: 'Organización de regalos de cumpleaños',
        lang: 'es',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#f8fafc',
        theme_color: '#1d4ed8',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        // Toda ruta de la app sin red → el index.html guardado. Menos las
        // rutas reservadas de Firebase y los assets (uno inexistente da 404).
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/__\//, /^\/assets\//],
        cleanupOutdatedCaches: true,
        // Solo Google Fonts: Firestore, Auth, y Auth no
        // pasan por el service worker.
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\//,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts-css' },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-files',
              expiration: { maxEntries: 30, maxAgeSeconds: 31536000 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  build: {
    // Firebase solo (Firestore + Auth) ya pesa ~630 KB sin comprimir: el aviso
    // por defecto de 500 KB saltaría siempre sin que haya nada que hacer.
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        // Las librerías van en archivos propios: casi nunca cambian, así que
        // con la caché de un año de los assets (firebase.json) sobreviven a
        // los deploys, y después de uno solo se vuelve a bajar el código
        // propio en vez del bundle entero.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (/node_modules\/(firebase|@firebase|re2js|idb)\//.test(id)) return 'firebase';
          if (/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//.test(id)) return 'react';
          return undefined;
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    exclude: ['**/node_modules/**', 'src/**/*.emulator.test.ts'],
  },
});
