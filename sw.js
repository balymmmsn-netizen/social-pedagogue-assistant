/**
 * Opens the journal without internet.
 * Only the files of the app are stored here. Entries stay in the page's own storage and never pass through this worker.
 */
'use strict';
const version = '2.0.0';
const prefix = 'social-pedagogue-assistant-';
const cacheName = prefix + version;
const files = [
  './',
  'manifest.webmanifest',
  'css/app.css',
  'js/calendar.js',
  'js/catalogue.js',
  'js/locales/kk.js',
  'js/locales/ru.js',
  'js/locales/en.js',
  'js/i18n.js',
  'js/model.js',
  'js/docx.js',
  'js/reports.js',
  'js/store.js',
  'js/views.js',
  'js/app.js',
  'assets/icon.svg',
  'assets/icon-192.png',
  'assets/arrow.svg',
  'assets/valley.svg',
  'assets/fonts/golos-latin.woff2',
  'assets/fonts/golos-cyrillic.woff2',
  'assets/fonts/golos-cyrillic-ext.woff2',
];

self.addEventListener('install', event => {
  // "reload" skips the browser cache, so files of two versions are never mixed.
  const requests = files.map(file => new Request(file, {cache: 'reload'}));
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(requests)));
});

self.addEventListener('activate', event => {
  const removeOld = async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(prefix) && name !== cacheName).map(name => caches.delete(name)));
    await self.clients.claim();
  };
  event.waitUntil(removeOld());
});

// The page asks for this when the user chooses "Update".
self.addEventListener('message', event => {
  if (event.data === 'activate') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const {request} = event;
  const path = request.url.split(/[?#]/)[0].replace(self.registration.scope, '');
  const file = path === '' || path === 'index.html' ? './' : path;
  // Everything else, such as the single-file download, loads as usual.
  if (request.method !== 'GET' || !files.includes(file)) return;
  const answer = async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(file)) || fetch(request);
  };
  event.respondWith(answer());
});
