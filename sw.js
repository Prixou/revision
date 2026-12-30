// Cache d'abord : l'application s'ouvre tout de suite, même sans réseau ou avec un réseau très lent.
// VERSION est écrite par tools/build.js. Quand elle change, le navigateur télécharge la nouvelle version en arrière-plan,
// en entier ou pas du tout ; js/ui/updates.js propose alors de recharger la page.
const VERSION = '5f65cef42c';
const CACHE = 'dcg-' + VERSION;
const AUDIO = 'dcg-audio'; // cours enregistrés, gérés par js/ui/recordings.js : une mise à jour ne les efface pas
const MANIFEST = 'data/manifest.json';
const fresh = (path) => new Request(path, { cache: 'no-cache' });

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const manifest = await (await fetch(fresh(MANIFEST))).json();
    if (manifest.version !== VERSION) throw new Error('publication en cours : nouvel essai plus tard');
    const cache = await caches.open(CACHE);
    await cache.addAll([MANIFEST, ...manifest.shell, ...manifest.files].map(fresh));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const old = (await caches.keys()).filter((k) => k !== CACHE && k !== AUDIO);
    await Promise.all(old.map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

async function respond(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request.mode === 'navigate' ? 'index.html' : request, { ignoreSearch: true });
  return hit || fetch(request);
}

self.addEventListener('fetch', (e) => {
  if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(respond(e.request));
});
