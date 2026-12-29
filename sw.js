// Keeps a copy of the game on the phone, so it opens quickly and works offline.
// VERSION must change whenever any file changes, or players keep the old copy. The build script sets it.
const VERSION = 'cfa311eb7f', NAME = 'starbase-' + VERSION, FONTS = 'starbase-fonts', FILES = ["./", "advisor.js", "board.js", "clean.js", "data.js", "fields.js", "globe.js", "icon-180.png", "icon-192.png", "icon-512.png", "icon-round-512.png", "manifest.json", "playtest.js", "scene.js", "science.js", "settings.js", "sim.js", "sound.js", "sprites.js", "style.css", "ui.js", "worlds.js"];
addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('starbase-') && k != NAME && k != FONTS).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener('message', e => { if (e.data == 'go') skipWaiting() });
addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method != 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith(caches.open(FONTS).then(async c => { const hit = await c.match(e.request.url); if (hit) return hit; const r = await fetch(e.request); if (r.ok || r.type == 'opaque') c.put(e.request.url, r.clone()); return r }));
  if (u.origin != location.origin) return;
  // your feedback settings are always fetched fresh, so changing them needs no new version
  if (u.pathname.endsWith('/settings.js')) return e.respondWith(fetch(e.request, { cache: 'no-cache' }).catch(() => caches.match(e.request, { ignoreSearch: true })));
  // only this version's copy is used, so files from two versions never mix
  e.respondWith(caches.open(NAME).then(c => c.match(e.request.mode == 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))) });
