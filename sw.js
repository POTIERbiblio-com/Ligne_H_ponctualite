// Service worker : installation comme une appli, cache des pages, et réception des alertes.
// Les données restent toujours en direct.
const CACHE = "ponctuh-v15";
const FICHIERS = ["./", "indicateurs.html", "assets/voyage.css", "assets/accueil.js", "direct.html", "galerie.html", "assets/dashboard.js", "assets/carte.js", "assets/icones.js", "assets/trajet.js", "assets/espace.js", "assets/stickers.js", "espace.html", "historique.html", "planb.html", "bilan.html", "assets/visuels.css", "assets/itineraire.js", "assets/photos.js", "assets/galerie.js", "index.html", "itineraire.html", "trains.html", "train.html", "gares.html", "qualite.html", "apropos.html", "aide.html", "assets/aide.js",
  "assets/style.css", "assets/app.js", "assets/icone.svg", "manifest.json"];

self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith("ponctuh-") && x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // données Supabase : jamais en cache
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) {
      const copie = r.clone();
      e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copie)).catch(() => {}));
    }
    return r;
  }).catch(() => caches.match(e.request)));
});

// Alertes de retard
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { titre: "Ponctu'H", corps: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.titre || "Ponctu'H", {
    body: d.corps || "", icon: "assets/icone.svg", badge: "assets/icone.svg", data: { url: d.url || "./" }, tag: d.titre,
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = e.notification.data?.url || "./";
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then((liste) => {
    for (const c of liste) if (c.url === url && "focus" in c) return c.focus();
    return clients.openWindow(url);
  }));
});
