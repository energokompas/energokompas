#!/usr/bin/env node
/**
 * Generates dist/sw.js directly via workbox-build (replaces @vite-pwa/astro).
 * Keeps App Shell precache minimal (uk/ + core chunks) and isolates runtime caches.
 */

import fs from 'node:fs';
import path from 'node:path';
import { generateSW } from 'workbox-build';

const DIST = path.join(process.cwd(), 'dist');

const { count, size, warnings } = await generateSW({
  globDirectory: DIST,
  swDest: path.join(DIST, 'sw.js'),
  mode: 'production',
  sourcemap: false,
  skipWaiting: false,
  clientsClaim: true,
  cleanupOutdatedCaches: true,
  navigateFallback: null,
  directoryIndex: 'index.html',
  dontCacheBustURLsMatching: /^_astro\/.+\.[a-zA-Z0-9_-]{8}\.(js|css)$/,
  globPatterns: ['**/*.{html,js,css,svg,png,webmanifest}'],
  globIgnores: [
    'ru/index.html',
    'en/index.html',
    '**/guides/**',
    'guides/**',
    '**/guides-meta.json',
    'guides-meta.json',
    '**/guides-svg/**',
    'guides-svg/**',
    '**/og/**',
    'og/**',
    '**/.well-known/**',
    '.well-known/**',
    'icons/icon-512.png',
    'icons/icon-maskable-512.png',
    '**/privacy/**',
    'privacy/**',
    '**/about/**',
    'about/**',
    '**/print-pack/**',
    'print-pack/**',
    '**/*.md',
    'guides-search.js',
    // Lazy non-default locale shells, secondary tabs, OSBB tools, and blog CSS are runtime-cached on demand
    '_astro/AppShellRu.*.js',
    '_astro/AppShellEn.*.js',
    '_astro/ru.*.js',
    '_astro/en.*.js',
    '_astro/uk.*.js',
    '_astro/TariffsTab.*.js',
    '_astro/ResourcesTab.*.js',
    '_astro/tariffsUk.*.js',
    '_astro/tariffsRu.*.js',
    '_astro/tariffsEn.*.js',
    '_astro/resourcesUk.*.js',
    '_astro/resourcesRu.*.js',
    '_astro/resourcesEn.*.js',
    '_astro/GuidesTab.*.js',
    '_astro/QuickSetupWizard.*.js',
    '_astro/OsbbToolsHub.*.js',
    '_astro/EnergyEngineerSections.*.js',
    '_astro/engineerUk.*.js',
    '_astro/engineerRu.*.js',
    '_astro/engineerEn.*.js',
    '_astro/solidFuel.*.js',
    '_astro/tco.*.js',
    '_astro/EmergencyCardDialog.*.js',
    '_astro/FooterSettings.*.js',
    '_astro/v2.*.js',
    '_astro/programs.*.js',
    '_astro/printTarget.*.js',
    '_astro/blog.*.css',
    '_astro/index.*.css',
    'sw.js',
    'workbox-*.js',
    '_headers',
  ],
  manifestTransforms: [
    (entries) => {
      const seen = new Set();
      const manifest = [];
      for (const entry of entries) {
        let url = entry.url;
        // Match Cloudflare Workers Static Assets canonical 200 OK routes (zero 307 redirects)
        if (url === 'index.html') {
          url = '/';
        } else if (url === '404.html') {
          url = '404';
        } else if (url.endsWith('/index.html')) {
          url = url.slice(0, -'index.html'.length);
        }
        if (seen.has(url)) continue;
        seen.add(url);
        manifest.push({ ...entry, url });
      }
      return { manifest, warnings: [] };
    },
  ],
  runtimeCaching: [
    {
      urlPattern: ({ url, sameOrigin }) =>
        sameOrigin && /^\/icons\/icon-(?:maskable-)?512\.png$/.test(url.pathname),
      handler: 'CacheFirst',
      options: {
        cacheName: 'energokompas-static-v2',
        expiration: {
          maxEntries: 8,
          maxAgeSeconds: 60 * 60 * 24 * 90,
        },
      },
    },
    {
      urlPattern: ({ url, sameOrigin }) =>
        sameOrigin &&
        (/^\/(ru|en)\/$/.test(url.pathname) ||
          /^\/_astro\/(AppShellRu|AppShellEn|ru|en)\..*\.js$/.test(url.pathname)),
      handler: 'StaleWhileRevalidate',
      options: {
        cacheName: 'energokompas-locales-v2',
        expiration: {
          maxEntries: 32,
          maxAgeSeconds: 60 * 60 * 24 * 90,
        },
        precacheFallback: {
          fallbackURL: '/uk/',
        },
      },
    },
    {
      urlPattern: ({ url, sameOrigin }) =>
        sameOrigin &&
        /^\/_astro\/(?:OsbbToolsHub|uk)\..*\.js$/.test(url.pathname),
      handler: 'CacheFirst',
      options: {
        cacheName: 'energokompas-osbb-v2',
        expiration: {
          maxEntries: 16,
          maxAgeSeconds: 60 * 60 * 24 * 90,
        },
      },
    },
    {
      urlPattern: ({ url, sameOrigin }) =>
        sameOrigin &&
        /^\/_astro\/(?:TariffsTab|ResourcesTab|tariffs(?:Uk|Ru|En)|resources(?:Uk|Ru|En)|engineer(?:Uk|Ru|En)|solidFuel|tco|GuidesTab|QuickSetupWizard|EnergyEngineerSections|EmergencyCardDialog|v2|programs|printTarget)\..*\.js$/.test(
          url.pathname,
        ),
      handler: 'CacheFirst',
      options: {
        cacheName: 'energokompas-tabs-v2',
        expiration: {
          maxEntries: 24,
          maxAgeSeconds: 60 * 60 * 24 * 90,
        },
      },
    },
    {
      urlPattern: ({ url, sameOrigin }) =>
        sameOrigin &&
        (/^\/(uk|ru|en)\/(guides\/.*|guides-meta\.json)$/.test(url.pathname) ||
          url.pathname === '/guides-search.js' ||
          /^\/_astro\/(?:blog|index)\..*\.css$/.test(url.pathname)),
      handler: 'StaleWhileRevalidate',
      options: {
        cacheName: 'energokompas-guides-v2',
        expiration: {
          maxEntries: 160,
          maxAgeSeconds: 60 * 60 * 24 * 90,
        },
      },
    },
    {
      urlPattern: ({ url, sameOrigin }) =>
        sameOrigin && /^\/(uk|ru|en)\/(privacy|about|print-pack)\/.*$/.test(url.pathname),
      handler: 'StaleWhileRevalidate',
      options: {
        cacheName: 'energokompas-static-v2',
        expiration: {
          maxEntries: 20,
          maxAgeSeconds: 60 * 60 * 24 * 90,
        },
      },
    },
    {
      urlPattern: ({ url, sameOrigin }) =>
        sameOrigin && /^\/guides-svg\/.*\.svg$/.test(url.pathname),
      handler: 'StaleWhileRevalidate',
      options: {
        cacheName: 'energokompas-svg-v2',
        expiration: {
          maxEntries: 60,
          maxAgeSeconds: 60 * 60 * 24 * 90,
        },
      },
    },
  ],
});

for (const w of warnings) {
  console.warn(`⚠ [workbox-build] ${w}`);
}

// Purge superseded v1 runtime caches upon SW activation so upgrading clients receive consistent HTML + chunks
fs.appendFileSync(
  path.join(DIST, 'sw.js'),
  '\nself.addEventListener("activate",(e)=>{e.waitUntil(caches.keys().then((ks)=>Promise.all(ks.filter((k)=>/^energokompas-.*-v1$/.test(k)).map((k)=>caches.delete(k)))));});\n',
  'utf8',
);

console.log(
  `✓ workbox-build generated dist/sw.js (${count} precache entries, ${(size / 1024).toFixed(2)} KiB uncompressed).`,
);
