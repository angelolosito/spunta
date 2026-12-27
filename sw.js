// Copia l'app sul telefono così si apre anche senza rete. A ogni pubblicazione cambia VERSIONE.
const VERSIONE = 'spunta-v1.0.0';
const FILE = ['./', 'index.html', 'css/stile.css', 'js/app.js', 'js/logica.js', 'js/magazzino.js', 'js/viste.js', 'font/baloo2.woff2', 'font/rubik.woff2', 'manifest.webmanifest', 'icone/icona.svg', 'icone/icona-192.png', 'icone/icona-512.png', 'icone/icona-piena-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSIONE).then((c) => c.addAll(FILE.map((f) => new Request(f, { cache: 'reload' }))))));
// Cancella solo le proprie copie: altri programmi possono stare sullo stesso indirizzo github.io.
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('spunta-') && x !== VERSIONE).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('message', (e) => { if (e.data === 'attiva') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSIONE).then(async (c) => (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && await c.match('index.html')) || fetch(e.request)));
});
