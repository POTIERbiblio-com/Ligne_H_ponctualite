const champ = (id) => document.getElementById(id);
const form = champ("trajet-form");
const responseBox = champ("res");
const MIN_CASES = 10;
const MIN_COVERAGE = 0.8;
const VOLUMES = { equilibre: [0.45, 0.25, 0.3], risque: [0.8, 0.05, 0.15], affluence: [0.15, 0.75, 0.1], duree: [0.16, 0.04, 0.8] };
const PERIODES = [
  ["Matin", 0, 12 * 3600], ["Après-midi", 12 * 3600, 18 * 3600], ["Soir", 18 * 3600, Infinity],
];
const dateParis = () => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(new Date());
const fuseau = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
const jourType = (date) => {
  const day = new Date(date + "T12:00:00Z").getUTCDay();
  return day === 0 ? "dimanche" : day === 6 ? "samedi" : "semaine";
};
const asSeconds = (value) => value ? value.split(":").reduce((seconds, item, i) => seconds + Number(item) * [3600, 60, 1][i], 0) : null;
const hhmm = (seconds) => {
  const minutes = Math.floor(seconds / 60);
  return `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}${minutes >= 1440 ? " (+1 j)" : ""}`;
};
const dateLongue = (date) => new Date(date + "T12:00:00Z").toLocaleDateString("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" });
const numeroId = (id) => Number(id.split(":").at(-2));
const filtre = (value) => encodeURIComponent(value);
let stations = [];
let referentiel;
let recherche = 0;

async function horaires() {
  const local = fetch("assets/horaires.json.gz", { cache: "no-cache" }).then(jsonCompresse);
  try {
    const remote = await fetch("https://raw.githubusercontent.com/POTIERbiblio-com/Ligne_H_ponctualite/main/assets/horaires.json.gz",
      { signal: AbortSignal.timeout(2500) }).then(jsonCompresse);
    const bundled = await local.catch(() => null);
    return !bundled || remote.dates.at(-1) >= bundled.dates.at(-1) ? remote : bundled;
  } catch {
    return local;
  }
}

function trainsDuJour(feed, date, departure, arrival) {
  const todayIndex = feed.dates.indexOf(date);
  const patterns = feed.parcours.map((route) => {
    const from = route.indexOf(departure);
    return [from, route.indexOf(arrival, from + 1), route.at(-1)];
  });
  const result = [];
  if (todayIndex < 0) return result;
  for (const [numero, mission, route, days, calls] of feed.trains) {
    const [from, to, destination] = patterns[route];
    if (from < 0 || to < 0 || !days.includes(todayIndex)) continue;
    if (!(calls[from][2] & 1) || !(calls[to][2] & 2)) continue;
    const departureTime = calls[from][1], arrivalTime = calls[to][0];
    result.push({ numero, mission, departureTime, arrivalTime, duration: arrivalTime - departureTime,
      destination: feed.gares[destination] });
  }
  return result.sort((a, b) => a.departureTime - b.departureTime);
}

function activeCalls(rows, depart, arrivee) {
  const courses = new Map();
  for (const call of rows) {
    if (!courses.has(call.course)) courses.set(call.course, {});
    courses.get(call.course)[call.gare_id === depart ? "from" : "to"] = call;
  }
  const numbers = new Map();
  for (const { from, to } of courses.values()) {
    if (!from || !to || !from.numero || from.gare_id !== depart || to.gare_id !== arrivee
        || Date.parse(to.heure_prevue) <= Date.parse(from.heure_prevue)) continue;
    if (!numbers.has(from.numero)) numbers.set(from.numero, []);
    numbers.get(from.numero).push({ from, to });
  }
  return numbers;
}

function historique(train, historic, deadline) {
  const n = historic ? historic.delais.length + historic.suppressions : 0;
  if (n < MIN_CASES || n / historic.passages < MIN_COVERAGE) return { risk: null, n, total: historic?.passages ?? 0 };
  const limite = deadline == null ? 300 : deadline - train.arrivalTime;
  const late = historic.delais.filter((delay) => deadline == null ? delay >= limite : delay > limite).length;
  return { risk: (late + historic.suppressions) / n, n, total: historic.passages };
}

function evaluer(train, historyById, occupancy, liveById, deadline) {
  const history = historique(train, historyById.get(train.numero), deadline);
  const options = liveById.get(train.numero) ?? [];
  const live = options.find(({ from }) => {
    const difference = Math.abs(asSeconds(fuseau.format(new Date(from.heure_prevue))) - train.departureTime) % 86400;
    return Math.min(difference, 86400 - difference) <= 120;
  });
  const heure = Math.floor(train.departureTime / 3600) % 24;
  return { ...train, ...history, occupancy: occupancy.get(heure) ?? null, live,
    cancelled: live?.from.statut === "SUPPRIME" || live?.to.statut === "SUPPRIME" };
}

function ordonner(trains, priority) {
  const weights = VOLUMES[priority];
  const ranges = ["risk", "occupancy", "duration"].map((key, index) => {
    const values = trains.map((train) => train[key]);
    if (values.some((value) => value == null)) return null;
    return { key, min: Math.min(...values), spread: Math.max(...values) - Math.min(...values) || 1, weight: weights[index] };
  }).filter(Boolean);
  const score = (train) => ranges.reduce((sum, range) => sum + range.weight * (train[range.key] - range.min) / range.spread, 0);
  return { trains: [...trains].sort((a, b) => Number(a.cancelled) - Number(b.cancelled) || score(a) - score(b) || a.departureTime - b.departureTime),
    criteria: ranges.map((range) => ({ risk: "historique de retard", occupancy: "fréquentation de la gare", duration: "durée prévue" })[range.key]) };
}

function aideVoyage(profile, departure, arrival, { notices, trafficAvailable, day }) {
  const official = '<a href="https://www.transilien.com/fr/page-deplacements/accessibilite-handicap" target="_blank" rel="noopener">Vérifier l’accessibilité et l’assistance sur Transilien ↗</a>';
  const pertinent = notices.filter((p) => [departure.nom, arrival.nom].some((station) => concerneGare(p, station)))
    .filter((p) => (!p.debut || p.debut.slice(0, 10) <= day) && (!p.fin || p.fin.slice(0, 10) >= day))
    .filter((p) => profile === "mobilite" || !estAscenseur(p));
  const fiches = [departure, arrival].map((station) => `<a href="gares.html?g=${filtre(station.nom)}">${echapper(station.nom)}</a>`);
  if (profile === "aucun" && !pertinent.length) return "";
  const profilTexte = profile === "mobilite"
    ? `<p>Le référentiel IDFM indique les conditions ci-dessous. Confirmez le cheminement et les équipements auprès de Transilien avant le trajet.</p>
         <ul>${[departure, arrival].map((station,i) => `<li>${fiches[i]} · ${echapper(station.accessible || "Accessibilité inconnue")}</li>`).join("")}</ul><p>${official}</p>`
    : profile === "audition"
      ? `<p>Les avis de ce trajet sont consultables par écrit. Assist’en Gare propose aussi un contact par opérateur traducteur pour les personnes sourdes ou malentendantes. ${official}</p>` : "";
  const avisTexte = trafficAvailable
    ? pertinent.slice(0, 3).map(cartePerturbation).join("") || '<p class="petit">Aucun avis ciblant les deux gares pour cette date dans le flux reçu.</p>'
    : '<p class="petit">Les avis trafic sont indisponibles pour le moment.</p>';
  return `<section class="carte"><h3>${profile === "aucun" ? "Avis sur votre trajet" : "Accessibilité et informations voyageurs"}</h3>${profilTexte}${avisTexte}</section>`;
}

function carteTrain(train, deadline, premier, header, afficherMarge = false) {
  const { numero, mission, departureTime, arrivalTime, duration, destination, n, total, risk, occupancy, live, cancelled } = train;
  const risqueLabel = deadline == null ? "Retard ≥ 5 min ou suppression" : "Arrivée après votre limite ou suppression";
  const heureLive = live?.from.heure_estimee;
  const marge = afficherMarge && deadline != null
    ? `<div class="marge-train"><strong>${Math.floor((deadline - arrivalTime) / 60)} min</strong><span>de marge avant ${hhmm(deadline)}</span></div>`
    : "";
  const metrics = `<div class="result-metrics">
      <div>Durée prévue<strong>${Math.round(duration / 60)} min</strong></div>
      <div>${risqueLabel}<strong>${risk == null ? "Historique insuffisant" : pct(risk * 100, 0)}</strong>${risk == null ? "" : `<span>${n} cas documentés sur ${total} jours collectés</span>`}</div>
      <div>Validations de la gare à cette heure<strong>${occupancy == null ? "Non renseignées" : pct(occupancy)}</strong></div>
    </div>`;
  const direction = `${mission ? echapper(mission) + " · " : ""}vers ${echapper(destination)}`;
  return `<article class="train-option" data-premier="${premier}" data-supprime="${cancelled}">
    <div class="aligne"><h3>${numero ? `<a href="train.html?n=${filtre(numero)}">Train ${echapper(numero)}</a>` : "Train direct"}</h3>
      <span class="badge ${cancelled ? "b-ko" : "b-neutre"}">${cancelled ? "Arrêt supprimé" : header || "Horaire théorique IDFM"}</span></div>
    <p class="petit court">${direction}</p>
    <div class="temps-train">
      <div><span>Départ prévu</span><strong>${hhmm(departureTime)}</strong></div>
      <span class="rail" aria-hidden="true"></span>
      <div><span>Arrivée prévue</span><strong>${hhmm(arrivalTime)}</strong></div>
    </div>
    ${marge}
    ${heureLive && !cancelled ? `<p class="petit">Départ indiqué dans le flux en direct à ${heureLocale(heureLive)}.</p>` : ""}
    ${afficherMarge ? `<details class="train-details"><summary>Durée, affluence et historique</summary>${metrics}</details>` : metrics}
  </article>`;
}

function comparatifMarge(trains, deadline, stationHasConstraints) {
  if (deadline == null || stationHasConstraints) return "";
  const disponible = trains.filter((train) => !train.cancelled)
    .sort((a, b) => b.departureTime - a.departureTime || a.arrivalTime - b.arrivalTime);
  if (disponible.length < 2) return "";
  const dernier = disponible[0];
  const precedent = disponible.find((train) => train.departureTime < dernier.departureTime);
  if (!precedent) return "";
  const plusTot = Math.round((dernier.departureTime - precedent.departureTime) / 60);
  const margeEnPlus = Math.round((dernier.arrivalTime - precedent.arrivalTime) / 60);
  const margeTexte = margeEnPlus > 0
    ? `en partant ${plusTot} min plus tôt, vous gagnez environ ${margeEnPlus} min de marge sur l’horaire prévu.`
    : margeEnPlus < 0
      ? `le train précédent part ${plusTot} min plus tôt, mais son arrivée est prévue plus tard.`
      : `les deux trains laissent à peu près la même marge sur l’horaire prévu.`;
  return `<section class="carte comparatif-decision"><h3>Dernier train possible ou celui d’avant&nbsp;?</h3>
    <p class="comparatif-explication"><strong>Pour arriver avant ${hhmm(deadline)},</strong> ${margeTexte}</p>
    <div class="choix-grille">${carteTrain(dernier, deadline, margeEnPlus < 0, "Dernier départ compatible", true)}
    ${carteTrain(precedent, deadline, margeEnPlus > 0, "Départ précédent", true)}</div>
    <p class="petit comparer-suite">La marge est calculée sur les horaires prévus. La fréquence passée des retards apparaît quand l’historique est suffisant.</p></section>`;
}

function plage(label, trains, deadline, priority, stationHasConstraints) {
  if (!trains.length) return `<section class="carte"><h3>${label}</h3><p class="petit">Aucun train direct prévu sur ce créneau.</p></section>`;
  const order = ordonner(trains, priority);
  const first = order.trains[0];
  const onlyOne = order.trains.filter((train) => !train.cancelled).length <= 1;
  const suggestion = first.cancelled || stationHasConstraints || onlyOne ? "" : "En tête du comparatif";
  const more = order.trains.slice(3);
  return `<section class="carte"><div class="aligne"><h3>${label}</h3><span class="petit">${trains.length} train${trains.length > 1 ? "s" : ""} · ${order.criteria.join(", ")}</span></div>
    ${order.trains.slice(0,3).map((train,i) => carteTrain(train, deadline, i === 0 && Boolean(suggestion), i === 0 ? suggestion : "")).join("")}
    ${more.length ? `<details><summary>Voir ${more.length} autre${more.length > 1 ? "s trains" : " train"}</summary>${more.map((train) => carteTrain(train,deadline,false)).join("")}</details>` : ""}</section>`;
}

async function initialiserGuide() {
  const [gtfs, gares] = await Promise.allSettled([horaires(), api("gares?select=id,nom,accessible&order=nom")]);
  if (gtfs.status !== "fulfilled") {
    champ("guide-source").textContent = "Le calendrier théorique est indisponible. Utilisez l’itinéraire officiel Transilien.";
    champ("chercher").disabled = true;
    return;
  }
  referentiel = gtfs.value;
  stations = gares.status === "fulfilled" ? gares.value : Object.entries(referentiel.gares).map(([id, nom]) => ({id:`STIF:StopArea:SP:${id}:`, nom}));
  const query = new URLSearchParams(location.search);
  const options = stations.map((station) => `<option value="${echapper(station.id)}">${echapper(station.nom)}</option>`).join("");
  for (const [field, preferred] of [["dep","Pontoise"],["arr","Paris Gare du Nord"]]) {
    const input = champ(field);
    input.innerHTML = options;
    input.value = (stations.find((item) => item.nom === query.get(field)) || stations.find((item) => item.nom === preferred) || stations[0]).id;
  }
  const date = champ("date-trajet");
  date.min = dateParis();
  date.max = referentiel.dates.at(-1);
  const jour = query.get("jour");
  date.value = referentiel.dates.includes(jour) && jour >= date.min ? jour : date.min;
  const heureLimite = query.get("avant") ?? "";
  if (/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(heureLimite)) champ("arrivee-heure").value = heureLimite;
  const priorite = query.get("priorite");
  if (Object.hasOwn(VOLUMES, priorite)) champ("priorite").value = priorite;
  const besoin = [...form.querySelectorAll('input[name="besoin"]')].find((item) => item.value === query.get("besoin"));
  if (besoin) besoin.checked = true;
  champ("guide-source").innerHTML = `Calendrier disponible jusqu’au ${dateLongue(date.max)} · <a href="${echapper(referentiel.source)}">Horaires théoriques IDFM</a>`;
  if (query.get("lancer") === "1") form.requestSubmit();
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!referentiel) return;
  const request = ++recherche;
  const departure = stations.find((station) => station.id === champ("dep").value);
  const arrival = stations.find((station) => station.id === champ("arr").value);
  const day = champ("date-trajet").value;
  const early = asSeconds(champ("depart-heure").value);
  let deadline = asSeconds(champ("arrivee-heure").value);
  const profile = new FormData(form).get("besoin");
  const priority = champ("priorite").value;
  if (!departure || !arrival || departure.id === arrival.id) {
    responseBox.innerHTML = '<p class="carte alerte">Choisissez deux gares différentes.</p>';
    return;
  }
  if (!referentiel.dates.includes(day)) {
    responseBox.innerHTML = '<p class="carte alerte">Le calendrier officiel chargé ne couvre pas cette date.</p>';
    return;
  }
  if (early != null && deadline != null && deadline < early && early >= 20 * 3600 && deadline < 4 * 3600) deadline += 86400;
  if (early != null && deadline != null && deadline < early) {
    responseBox.innerHTML = '<p class="carte alerte">L’heure limite d’arrivée doit suivre l’heure de départ.</p>';
    return;
  }
  responseBox.innerHTML = '<p class="carte">Recherche des horaires et conditions de voyage…</p>';
  const type = jourType(day);
  const routes = trainsDuJour(referentiel, day, numeroId(departure.id), numeroId(arrival.id));
  const today = day === dateParis();
  const [history, crowd, live, traffic] = await Promise.allSettled([
    rpc("historique_guide_h", { p_depart: departure.id, p_arrivee: arrival.id, p_date: day }),
    api(`affluence?gare_nom=eq.${filtre(departure.nom)}&type_jour=eq.${type}&select=tranche,part`),
    today ? lignesPaginees(`passages?jour=eq.${day}&gare_id=in.(${filtre(departure.id)},${filtre(arrival.id)})&select=id,course,numero,gare_id,heure_prevue,heure_estimee,statut,maj&order=id`) : Promise.resolve([]),
    lignesPaginees(`perturbations?or=(active.eq.true,debut.gte.${day}T00:00:00Z)&order=debut.asc.nullsfirst,id`),
  ]);
  if (request !== recherche) return;
  const historyById = new Map((history.value ?? []).map((item) => [item.numero, item]));
  const occupancy = new Map((crowd.value ?? []).filter((item) => item.part != null).map((item) => [parseInt(item.tranche, 10), Number(item.part)]));
  const current = asSeconds(fuseau.format(new Date()));
  const liveById = activeCalls((live.value ?? []).filter((row) => Date.now() - Date.parse(row.maj) < 10 * 60000), departure.id, arrival.id);
  const trains = routes.map((train) => evaluer(train, historyById, occupancy, liveById, deadline));
  const future = trains.filter((t) => !today || Math.max(t.departureTime, asSeconds(t.live?.from.heure_estimee ? fuseau.format(new Date(t.live.from.heure_estimee)) : null) ?? 0) >= current);
  const compatible = future.filter((t) => (early == null || t.departureTime >= early) && (deadline == null || t.arrivalTime <= deadline));
  const notices = traffic.value ?? [];
  const restrictions = profile === "mobilite" && ([departure, arrival].some((station) => !/autonomie/i.test(station.accessible ?? ""))
    || notices.some((notice) => estAscenseur(notice) && [departure, arrival].some((station) => concerneGare(notice, station))));
  const alternatives = future.filter((t) => !t.cancelled && !compatible.includes(t))
    .filter((t) => (early != null && t.departureTime < early && early - t.departureTime <= 3600)
      || (deadline != null && t.arrivalTime > deadline && t.arrivalTime - deadline <= 3600));
  const noTime = early == null && deadline == null;
  const orderedDay = ordonner(compatible, priority);
  const premier = orderedDay.trains.find((train) => !train.cancelled);
  const plus = noTime && premier && !restrictions ? `<section class="carte"><h3>Option à retenir sur la journée</h3>
    <p class="petit">Comparaison selon ${orderedDay.criteria.join(", ")}.</p>${carteTrain(premier, deadline, true, "")}</section>` : "";
  const comparatif = comparatifMarge(compatible, deadline, restrictions);
  const groups = noTime ? PERIODES.map(([label, start, end]) =>
    plage(label, compatible.filter((t) => t.departureTime >= start && t.departureTime < end), deadline, priority, restrictions)).join("")
    : plage("Trains dans vos horaires", compatible, deadline, priority, restrictions);
  const note = history.status === "rejected" ? '<p class="petit">L’historique est temporairement indisponible.</p>' : "";
  responseBox.innerHTML = `<div class="section-titre"><h2>${echapper(departure.nom)} → ${echapper(arrival.nom)}</h2><p class="petit">${dateLongue(day)}</p></div>
    ${note}${aideVoyage(profile, departure, arrival, { notices, trafficAvailable: traffic.status === "fulfilled", day })}
    ${comparatif}${plus}${comparatif ? `<details class="carte"><summary>Voir tous les trains dans vos horaires</summary>${groups}</details>` : groups}${alternatives.length ? plage("Si vous pouvez décaler votre trajet (± 1 h)", alternatives, deadline, priority, restrictions) : ""}
    ${!routes.length ? '<p class="carte">Le GTFS ne contient aucun train direct pour ces gares à cette date. <a href="https://www.transilien.com/fr/itineraires">Chercher un trajet avec correspondance</a>.</p>' : ''}`;
  responseBox.focus();
});
initialiserGuide().catch(() => {
  champ("guide-source").textContent = "Impossible de charger le guide. Utilisez l’itinéraire officiel Transilien.";
  champ("chercher").disabled = true;
});
