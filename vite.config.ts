import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  const base = process.env.VITE_BASE_PATH || '/';

  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icon.svg', 'apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png'],
        manifest: {
          id: base,
          name: 'ECG PROFESSIONAL — Simulador Electrocardiográfico',
          short_name: 'ECG PRO',
          description:
            'Plataforma profesional de simulación, entrenamiento e interpretación electrocardiográfica de 12 derivaciones. Aprende. Interpreta. Responde.',
          theme_color: '#0B1220',
          background_color: '#0B1220',
          display: 'standalone',
          orientation: 'portrait',
          start_url: base,
          scope: base,
          lang: 'es',
          icons: [
            {
              src: `${base}pwa-192x192.png`,
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${base}pwa-512x512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${base}pwa-maskable-512x512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          globIgnores: [
            '**/assets/aistudio/**',
            '**/vendor-pdf*.js',
            '**/pdf.worker*',
            'src/assets/**',
          ],
          runtimeCaching: [
            {
              urlPattern: /assets\/(?:vendor-pdf|pdf\.worker).*\.(?:js|mjs)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'pdf-reader-cache',
                expiration: {
                  maxEntries: 6,
                  maxAgeSeconds: 60 * 60 * 24 * 90,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /assets\/.*\.jpg$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'atlas-images-cache',
                expiration: {
                  maxEntries: 48,
                  maxAgeSeconds: 60 * 60 * 24 * 180,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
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
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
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
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          // Omit unreferenced AI Studio chat screenshots/recordings from production dist & APK builds
          const distAistudio = path.resolve(distDir, 'assets/aistudio');
          if (fs.existsSync(distAistudio)) {
            fs.rmSync(distAistudio, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            const normalized = id.replace(/\\/g, '/');
            if (normalized.includes('/node_modules/')) {
              if (normalized.includes('/pdfjs-dist/')) return 'vendor-pdf';
              if (normalized.includes('/three/')) return 'vendor-three';
              if (
                normalized.includes('/react-dom/') ||
                normalized.includes('/react/') ||
                normalized.includes('/scheduler/') ||
                normalized.includes('/zustand/')
              ) {
                return 'vendor-react';
              }
              if (normalized.includes('/lucide-react/') || normalized.includes('/motion/')) {
                return 'vendor-ui';
              }
            }
            if (normalized.includes('/src/data/ecg500/categories.ts')) {
              return undefined;
            }
            if (normalized.includes('/src/data/ecg500/')) return 'data-ecg500';
            if (normalized.includes('/src/data/rhythms')) return 'data-rhythms';
            if (
              normalized.includes('/src/data/visualAtlases.ts') ||
              normalized.includes('/src/data/whiteboardClasses.ts')
            ) {
              return 'data-atlases';
            }
            if (
              normalized.includes('/src/data/academy.ts') ||
              normalized.includes('/src/data/emergencies.ts') ||
              normalized.includes('/src/data/evaluations.ts') ||
              normalized.includes('/src/data/bibliography.ts')
            ) {
              return 'data-curriculum';
            }
            return undefined;
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
