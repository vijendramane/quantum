/* Lets the site open without a connection.
   The network always comes first, so a new version shows up straight away;
   the saved copy is used only when the network fails. */
const NAME = 'quantum-v1';
const FILES = ['./', 'index.html', 'css/style.css', 'icon.svg', 'icon-192.png', 'manifest.webmanifest',
  ...['physics', 'core', 'checks', 'cloud', 'hero', 'zoom', 'quanta', 'atoms', 'slits', 'wave', 'superposition', 'uncertainty', 'tunnelling', 'exclusion', 'laser', 'entanglement', 'grover', 'finale', 'main', 'study', 'site'].map(f => `js/${f}.js`),
  ...['anybody', 'atkinson', 'stix-latin', 'stix-greek', 'stix-latin-ext'].map(f => `fonts/${f}.woff2`)];

self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(all => Promise.all(all.filter(k => k.startsWith('quantum-') && k !== NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const saved = await caches.open(NAME);
    try {
      const fresh = await fetch(request);
      if (fresh.ok && fresh.status === 200) e.waitUntil(saved.put(request, fresh.clone()));
      return fresh;
    } catch (err) {
      return await saved.match(request, { ignoreSearch: true }) || (request.mode === 'navigate' && await saved.match('./')) || Response.error();
    }
  })());
});
