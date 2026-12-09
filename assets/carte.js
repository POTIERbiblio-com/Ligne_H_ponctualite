// Ponctu'H — carte de la Ligne H : tracé réel des voies, gares et trains en direct.
// Nécessite Leaflet (chargé par la page) et assets/app.js.
const COULEUR_LIGNE = "#84653d";
const GARES_REPERES = new Set(["Paris Gare du Nord", "Saint-Denis", "Ermont - Eaubonne", "Pontoise", "Valmondois",
  "Persan - Beaumont", "Montsoult - Maffliers", "Luzarches", "Creil", "Épinay - Villetaneuse", "Sarcelles - Saint-Brice"]);
const GARES_REPERES_MOBILE = new Set(["Paris Gare du Nord", "Ermont - Eaubonne", "Pontoise", "Persan - Beaumont", "Luzarches", "Creil"]);

const classeRetard = (s, supprime) => supprime ? "r-ko" : s == null ? "r-inconnu" : s < 60 ? "r-ok" : s < 300 ? "r-moyen" : "r-ko";
const texteRetard = (s) => s == null ? "retard inconnu" : s < 60 ? "à l'heure" : `+${Math.round(s / 60)} min`;

// Trains en circulation : dernier arrêt passé et prochain arrêt, à partir des passages récents
function calculerCirculations(rows, maintenant = Date.now()) {
  const parCourse = {};
  rows.forEach((r) => (parCourse[r.course] ??= []).push(r));
  const liste = [];
  for (const appels of Object.values(parCourse)) {
    appels.sort((a, b) => Date.parse(a.heure_prevue) - Date.parse(b.heure_prevue));
    const actifs = appels.filter((a) => a.statut !== "SUPPRIME");
    const t = (a) => Date.parse(a.heure_estimee ?? a.heure_prevue);
    const passes = actifs.filter((a) => t(a) <= maintenant), avenir = actifs.filter((a) => t(a) > maintenant);
    if (!passes.length || !avenir.length) continue;
    const A = passes[passes.length - 1], B = avenir[0];
    liste.push({ course: appels[0].course, numero: appels[0].numero, destination: appels[0].destination, mission: appels[0].mission,
      A, B, tA: t(A), tB: t(B), retard: B.retard_s ?? A.retard_s, suppressions: appels.length - actifs.length });
  }
  return liste;
}

// Bandeau « en direct » au-dessus d'une carte
function resumeDirect(idElement, d) {
  const el = document.getElementById(idElement);
  if (!el) return;
  if (!d) { el.innerHTML = `<span>Données en direct indisponibles</span>`; return; }
  el.innerHTML = `<span><i class="pastille-vivante"></i>${d.nb} train${d.nb > 1 ? "s" : ""} en circulation</span>
    <span style="color:var(--r-ok)">${d.aLHeure} à l'heure</span>
    <span style="color:${d.enRetard ? "var(--r-ko)" : "var(--doux)"}">${d.enRetard} en retard de 5 min ou plus</span>
    ${d.avis ? `<span style="color:#9a5a00">${d.avis} avis trafic</span>` : ""}
    ${d.maj ? `<span>Mis à jour à ${heureLocale(d.maj)}</span>` : ""}`;
}

async function creerCarteLigne(idElement, options = {}) {
  const el = document.getElementById(idElement);
  if (!el || typeof L === "undefined") { if (el) el.innerHTML = `<p class="vide">Carte indisponible.</p>`; return null; }
  const carte = L.map(el, { scrollWheelZoom: false, zoomControl: true, attributionControl: true, preferCanvas: false });
  L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
    subdomains: "abcd", maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a> · Tracé : IDFM',
  }).addTo(carte);
  carte.on("click", () => carte.scrollWheelZoom.enable());
  carte.on("mouseout", () => carte.scrollWheelZoom.disable());

  const [trace, gares, avis] = await Promise.allSettled([
    api("trace_ligne?select=coords"), api("gares?select=id,nom,lat,lon"),
    lignesPaginees("perturbations?active=eq.true&order=id"),
  ]);
  const troncons = (trace.value ?? []).map((t) => t.coords);
  const listeGares = (gares.value ?? []).filter((g) => g.lat && g.lon);
  const parId = Object.fromEntries(listeGares.map((g) => [g.id, g]));
  const parNom = Object.fromEntries(listeGares.map((g) => [g.nom, g]));
  const enCours = (avis.value ?? []).filter((p) => etatPerturbation(p) === "en cours");

  if (troncons.length) {
    L.polyline(troncons, { color: "#ffffff", weight: 9, opacity: 0.9, interactive: false }).addTo(carte);
    L.polyline(troncons, { color: COULEUR_LIGNE, weight: 5, opacity: 0.95, interactive: false }).addTo(carte);
  }
  const limites = L.latLngBounds([...troncons.flat(), ...listeGares.map((g) => [g.lat, g.lon])]);

  // Gares
  const coucheGares = L.layerGroup().addTo(carte);
  for (const g of listeGares) {
    const asc = enCours.filter((p) => estAscenseur(p) && concerneGare(p, g.nom));
    const inc = enCours.filter((p) => !estAscenseur(p) && concerneGare(p, g.nom));
    const choisie = false;
    const m = L.circleMarker([g.lat, g.lon], {
      radius: choisie ? 9 : GARES_REPERES.has(g.nom) ? 6 : 4.5,
      color: asc.length ? "#c0392b" : COULEUR_LIGNE, weight: asc.length ? 3.5 : 2.5,
      fillColor: choisie ? COULEUR_LIGNE : inc.length ? "#f0a24b" : "#ffffff", fillOpacity: 1,
    }).addTo(coucheGares);
    const details = [asc.length ? `<span class="carte-alerte">Ascenseur en panne</span>` : "", inc.length ? `<span class="carte-incident">${echapper(inc[0].titre || "Avis en cours")}</span>` : ""].join("");
    const reperes = el.clientWidth < 600 ? GARES_REPERES_MOBILE : GARES_REPERES;
    const permanente = options.etiquettes !== false && reperes.has(g.nom);
    m.bindTooltip(permanente ? echapper(g.nom) : `<strong>${echapper(g.nom)}</strong>${details}`, {
      direction: "top", offset: [0, -6], permanent: permanente, className: "etiquette-gare",
    });
    if (permanente && details) m.bindPopup(`<strong>${echapper(g.nom)}</strong>${details}<br><a href="gares.html?g=${encodeURIComponent(g.nom)}">Voir la fiche de la gare</a>`);
    if (!(permanente && details)) m.on("click", () => { location.href = `gares.html?g=${encodeURIComponent(g.nom)}`; });
  }

  // Légende, sous la carte pour ne pas masquer la ligne
  if (options.legende !== false && !el.nextElementSibling?.classList.contains("legende-carte")) {
    el.insertAdjacentHTML("afterend", `<div class="legende-carte"><span><i class="pt r-ok"></i>Train à l'heure</span><span><i class="pt r-moyen"></i>1 à 5 min de retard</span><span><i class="pt r-ko"></i>5 min et plus</span>
      <span><i class="pt gare-asc"></i>Ascenseur en panne</span><span><i class="pt gare-inc"></i>Gare avec avis trafic</span></div>`);
  }

  if (!options.gare && limites.isValid()) carte.fitBounds(limites, { padding: [18, 18] });

  // Trains en direct, déplacés en continu entre deux gares
  const coucheTrains = L.layerGroup().addTo(carte);
  const marqueurs = new Map();
  let circulations = [];
  const position = (c, maintenant = Date.now()) => {
    const a = parId[c.A.gare_id], b = parId[c.B.gare_id];
    if (!a || !b) return null;
    const f = Math.max(0, Math.min(1, (maintenant - c.tA) / Math.max(1, c.tB - c.tA)));
    return [a.lat + (b.lat - a.lat) * f, a.lon + (b.lon - a.lon) * f];
  };
  const icone = (c) => L.divIcon({
    className: "", iconSize: [26, 26], iconAnchor: [13, 13],
    html: `<span class="train-pin ${classeRetard(c.retard)}" title="Train ${echapper(c.numero)}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="3" width="12" height="14" rx="3" fill="#fff"/><rect x="8" y="6" width="8" height="4" rx="1" fill="currentColor"/><circle cx="9.5" cy="13.5" r="1.2" fill="currentColor"/><circle cx="14.5" cy="13.5" r="1.2" fill="currentColor"/><path d="M8 20l2-3m6 3-2-3" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg></span>`,
  });
  const deplacer = () => {
    const maintenant = Date.now();
    for (const c of circulations) { const p = position(c, maintenant); const m = marqueurs.get(c.course); if (p && m) m.setLatLng(p); }
  };
  async function actualiserTrains() {
    if (options.trains === false) return;
    try {
      const depuis = new Date(Date.now() - 6 * 60 * 1000).toISOString();
      const rows = await lignesPaginees(`passages?maj=gte.${depuis}&select=course,numero,mission,destination,gare_id,heure_prevue,heure_estimee,retard_s,statut,maj&order=course,heure_prevue`);
      circulations = calculerCirculations(rows);
      const vus = new Set();
      for (const c of circulations) {
        const p = position(c); if (!p) continue;
        vus.add(c.course);
        const contenu = `<strong>Train ${echapper(c.numero)}</strong> → ${echapper(c.destination)}<br>
          ${texteRetard(c.retard)} · prochain arrêt ${echapper(parId[c.B.gare_id]?.nom ?? "?")} à ${heureLocale(c.B.heure_estimee ?? c.B.heure_prevue)}
          ${c.suppressions ? `<br><span class="carte-alerte">${c.suppressions} arrêt(s) supprimé(s)</span>` : ""}
          <br><a href="train.html?n=${encodeURIComponent(c.numero)}">Voir la fiche du train</a>`;
        let m = marqueurs.get(c.course);
        if (!m) { m = L.marker(p, { icon: icone(c), keyboard: true, title: `Train ${c.numero}` }).addTo(coucheTrains); marqueurs.set(c.course, m); }
        else { m.setLatLng(p); m.setIcon(icone(c)); }
        m.bindPopup(contenu);
        m.bindTooltip(`${echapper(c.numero)} · ${texteRetard(c.retard)}`, { direction: "right", offset: [12, 0] });
      }
      for (const [k, m] of marqueurs) if (!vus.has(k)) { coucheTrains.removeLayer(m); marqueurs.delete(k); }
      const derniere = rows.reduce((x, r) => Math.max(x, Date.parse(r.maj) || 0), 0);
      options.onDonnees?.({ nb: circulations.length, enRetard: circulations.filter((c) => (c.retard ?? 0) >= 300).length,
        aLHeure: circulations.filter((c) => (c.retard ?? 0) < 60).length, maj: derniere, ascenseurs: enCours.filter(estAscenseur).length,
        avis: enCours.filter((p) => !estAscenseur(p)).length });
    } catch (e) { options.onDonnees?.(null); }
  }
  await actualiserTrains();
  setInterval(actualiserTrains, 60000);
  setInterval(deplacer, 3000);

  let surbrillance = null;
  const centrerSur = (nom, zoom = 13) => {
    const g = parNom[nom]; if (!g) return;
    carte.setView([g.lat, g.lon], zoom);
    if (surbrillance) carte.removeLayer(surbrillance);
    surbrillance = L.circleMarker([g.lat, g.lon], { radius: 15, color: COULEUR_LIGNE, weight: 2, fillColor: COULEUR_LIGNE, fillOpacity: 0.18, interactive: false }).addTo(carte);
  };
  if (options.gare) centrerSur(options.gare, options.zoom ?? 13);
  return { carte, centrerSur };
}
