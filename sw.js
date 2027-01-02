// Service worker della casa: si apre anche senza rete e mostra l'ultima copia salvata.
// Il portafoglio ha il suo service worker nella cartella portafoglio/.
const NOME = 'casa-v74';
const BASE = ['./', './index.html', './dati.js', './stile.css', './icone.js', './ora.js', './villa.js', './salute.js', './ricette.js', './aggiorna.js', './manifest.json', './villa-192.png', './villa-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(NOME).then(c => c.addAll(BASE))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('casa-') && n !== NOME).map(n => caches.delete(n)))));
  self.clients.claim();
});
// Prima la rete (dati sempre freschi), poi la copia salvata se manca la connessione.
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/portafoglio/')) return;
  // no-cache: chiede sempre al sito se c'è una versione nuova (GitHub Pages altrimenti tiene la vecchia per 10 minuti)
  e.respondWith(fetch(r, {cache: 'no-cache'}).then(res => {
    const copia = res.clone();
    caches.open(NOME).then(c => c.put(r, copia));
    return res;
  }).catch(() => caches.match(r).then(x => x || caches.match('./index.html'))));
});
