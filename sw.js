// Service worker minimal : permet d'installer Ponctu'H comme une appli.
// Les pages et les styles sont mis en cache ; les données restent toujours en direct.
const CACHE = "ponctuh-v1";
const FICHIERS = ["./", "index.html", "itineraire.html", "trains.html", "train.html", "qualite.html", "apropos.html",
  "assets/style.css", "assets/app.js", "assets/icone.svg", "manifest.json"];

self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // données Supabase : jamais en cache
  e.respondWith(fetch(e.request).then((r) => {
    const copie = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copie)); return r;
  }).catch(() => caches.match(e.request)));
});
