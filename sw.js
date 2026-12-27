/* Cache aset statis saja. API Apps Script (domain lain) tidak pernah di-cache. Naikkan VERSI setiap rilis. */
const VERSI = 'erte-1.0.0';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSI).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(VERSI).then(c => c.match(e.request).then(ada => {
    const baru = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (e.request.mode === 'navigate' || u.pathname.endsWith('config.js')) return baru.catch(() => ada);
    if (ada) { baru.catch(() => {}); return ada; }
    return baru;
  })));
});
