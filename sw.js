/* OncoPlatform · service worker: apre il sito e le schede anche senza connessione.
   Aumentare VERSIONE quando cambiano i file dell'app (non serve per i soli dati). */
const VERSIONE = "onco-1.2.0";
const BASE = ["./", "./index.html", "./style.css", "./app.js", "./pdfgen.js", "./pwa.js", "./manifest.webmanifest",
  "./data/mechanisms.json", "./icon-192.png", "./icon-512.png", "./icon-maskable-192.png",
  "./icon-maskable-512.png", "./apple-touch-icon.png", "./favicon-32.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSIONE).then(c => c.addAll(BASE)));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== VERSIONE).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});

// prima la rete (arrivano gli aggiornamenti), senza rete la copia salvata
function reteOCopia(req, chiave) {
  return fetch(req).then(r => {
    if (r.ok) { const c = r.clone(); caches.open(VERSIONE).then(x => x.put(chiave || req, c)); }
    return r;
  }).catch(() => caches.match(chiave || req, { ignoreSearch: true }));
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;            // link esterni (PubMed, registro trial): sempre dalla rete
  if (req.mode === "navigate") { e.respondWith(reteOCopia(req, "./index.html")); return; }
  if (url.pathname.endsWith("/data/mechanisms.json")) { e.respondWith(reteOCopia(req)); return; }
  // file dell'app: risposta immediata dalla copia salvata, aggiornata in background
  e.respondWith(caches.match(req).then(hit => {
    const rete = fetch(req).then(r => {
      if (r.ok) { const c = r.clone(); caches.open(VERSIONE).then(x => x.put(req, c)); }
      return r;
    });
    if (hit) { e.waitUntil(rete.catch(() => {})); return hit; }
    return rete;
  }));
});

self.addEventListener("message", e => { if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting(); });
