// Service worker 1di5 (PWA)
// Strategia prudente: network-first per HTML/JS/CSS/manifest, cosi' dopo
// ogni aggiornamento caricato da Gabriele l'app usa subito i file nuovi
// e la cache serve solo come riserva offline. Cache-first solo per le
// icone. Nessuna cache per Firebase/API o richieste non GET.
const CACHE = "1di5-pwa-v3";
const SHELL = [
  "./",
  "./index.html",
  "./style.css",
  "./script.js",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-192.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      // Uno per uno: se un file manca sul sito (es. un'icona non
      // caricata), gli altri entrano comunque nella cache offline.
      .then((cache) => Promise.all(SHELL.map((f) => cache.add(f).catch(() => {}))))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Solo file del sito: Firebase, Google Fonts, CDN ecc. passano diretti.
  if (url.origin !== self.location.origin) return;

  const isIcon = /\.(png|jpg|jpeg|webp|svg|ico)$/i.test(url.pathname);
  if (isIcon) {
    // Cache subito, aggiornamento in sottofondo: se un'icona viene
    // sostituita sul sito, la nuova arriva senza restare bloccata
    // per sempre nella cache.
    event.respondWith(
      caches.match(req).then((hit) => {
        const aggiornamento = fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        }).catch(() => hit);
        return hit || aggiornamento;
      })
    );
    return;
  }

  // Network-first per pagina, JS, CSS, manifest e dati del sito (xlsx ecc.):
  // sempre la versione fresca se c'e' rete, cache solo offline.
  event.respondWith(
    // no-store: salta anche la cache HTTP del browser, cosi' l'app
    // installata non resta mai con JS/CSS/HTML vecchi.
    fetch(req, { cache: "no-store" })
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match("./index.html")))
  );
});
