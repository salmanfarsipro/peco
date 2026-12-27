/* Offline support for the public panel. Admin files are never cached or intercepted. */
'use strict';
const CACHE = 'peco-v1';
const SHELL = ['./', 'index.html', 'style.css', 'app.css', 'core.js', 'season.js', 'app.js', 'data.json', 'manifest.webmanifest',
  'icon.svg', 'icon-192.png', 'anek-bengali.woff2', 'anek-latin.woff2', 'tiro-bengali.woff2', 'tiro-latin.woff2'];
const BASE = new URL('./', self.location).pathname;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {}))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('peco-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(BASE)) return;
  const file = url.pathname.slice(BASE.length);
  if (file.includes('/') || /^admin\b/.test(file)) return;

  const key = url.origin + url.pathname;
  const fixed = /\.(woff2|png|svg|jpg)$/.test(file) && !url.search;

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(key, { ignoreVary: true });
    if (hit && fixed) return hit;
    const net = fetch(url.href, { cache: 'no-cache' }).then(async res => {
      if (res.ok) await cache.put(key, res.clone());
      return res;
    });
    if (!hit) {
      return net.catch(async () => (request.mode === 'navigate' && await cache.match(url.origin + BASE + 'index.html')) || Response.error());
    }
    e.waitUntil(net.catch(() => {}));
    // newest copy when the network answers quickly, cached copy otherwise
    return Promise.race([
      net.then(res => (res.ok ? res : hit), () => hit),
      new Promise(done => setTimeout(() => done(hit), 3500)),
    ]);
  })());
});
