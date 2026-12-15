import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'prompt',
        includeAssets: ['icon.svg', 'apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png', 'pwa-maskable-512x512.png'],
        manifest: {
          id: '/',
          name: 'ShiGeCi World — 十个词',
          short_name: 'ShiGeCi World',
          description: 'Offline-capable Mandarin Chinese trainer with 10 new words per day, FSRS spaced repetition, native TTS audio, and interactive stroke-order writing.',
          theme_color: '#76c8bf',
          background_color: '#96e0d1',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          orientation: 'portrait-primary',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          // Activate on install so a normal navigation can use the new build.
          skipWaiting: true,
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          globIgnores: ['world/{dusk,jiangnan,journey,temple}.webp'],
          globPatterns: ['strokes/ARPHICPL.TXT','voice/starter-*.pack','voice/dialog.pack','voice/CREDITS.txt','**/*.{js,css,html,ico,png,svg,webp,woff,woff2,json}'],
          runtimeCaching: [
            {
              urlPattern: /\/voice\/words-[a-f0-9]+\.pack$/i,
              handler: 'CacheFirst',
              options: {cacheName:'shigeci-voice', expiration:{maxEntries:36}}
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/cdn\.jsdelivr\.net\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'jsdelivr-hsk-strokes-cache',
                expiration: {
                  maxEntries: 500,
                  maxAgeSeconds: 60 * 60 * 24 * 90,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
          type: 'module',
        },
      }),
      {
        name: 'cleanup-stale-dev-sw',
        apply: 'serve',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const urlPath = (req.url || '').split('?')[0];
            if (urlPath === '/dev-sw.js' || urlPath === '/sw.js') {
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
              res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
              res.end(
                `self.addEventListener('install', () => { self.skipWaiting(); });\n` +
                  `self.addEventListener('activate', (event) => {\n` +
                  `  event.waitUntil(\n` +
                  `    caches.keys()\n` +
                  `      .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))\n` +
                  `      .then(() => self.registration.unregister())\n` +
                  `  );\n` +
                  `});\n`
              );
              return;
            }
            next();
          });
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      proxy: { '/api': 'http://127.0.0.1:3010' },
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // In Vite 8, server.ws must also be disabled when HMR is off so /@vite/client never triggers location.reload() on proxy WS disconnect.
      ws: process.env.DISABLE_HMR === 'true' ? false : undefined,
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
