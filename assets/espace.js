// Ponctu'H — espace personnel. Tout est gardé sur l'appareil (localStorage), sans compte.
// Seule l'adresse technique de notification et les trajets à surveiller sont envoyés au serveur,
// et seulement si l'utilisateur active les alertes.
const CLE_ESPACE = "ph_espace";
const JOURS_COURTS = ["lun", "mar", "mer", "jeu", "ven", "sam", "dim"];

const espaceVide = () => ({ prenom: "", trajets: [], trains: [], prefs: { seuil: 5, avis: true, alertes: false, accessibilite: false } });
const idCourt = () => Math.random().toString(36).slice(2, 9);
const decaler = (hhmm, minutes) => {
  const [h, m] = hhmm.split(":").map(Number);
  const t = Math.min(23 * 60 + 59, Math.max(0, h * 60 + m + minutes));
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};

function nouveauTrajet(dep, arr, heure = "", nom = "") {
  return { id: idCourt(), nom, dep, arr, heure, jours: [1, 2, 3, 4, 5],
    debut: heure ? decaler(heure, -100) : "06:00", fin: heure || "10:00", alerte: true, principal: false };
}

function lireEspace() {
  let e = null;
  try { e = JSON.parse(localStorage.getItem(CLE_ESPACE) ?? "null"); } catch { e = null; }
  if (!e) {
    e = espaceVide();
    // Reprise du trajet enregistré par la version précédente
    try {
      const ancien = JSON.parse(localStorage.getItem("ph_trajet") ?? "null");
      if (ancien?.dep?.id && ancien?.arr?.id) e.trajets.push({ ...nouveauTrajet(ancien.dep, ancien.arr, ancien.heure ?? ""), principal: true });
    } catch { /* rien */ }
  }
  const base = espaceVide();
  return { ...base, ...e, prefs: { ...base.prefs, ...(e.prefs ?? {}) }, trajets: e.trajets ?? [], trains: e.trains ?? [] };
}

function ecrireEspace(e, { synchro = true } = {}) {
  try { localStorage.setItem(CLE_ESPACE, JSON.stringify(e)); } catch { /* stockage indisponible */ }
  document.dispatchEvent(new CustomEvent("espace-maj", { detail: e }));
  if (synchro && e.prefs.alertes) synchroniserAlertes(e).catch(() => {});
}

const trajetPrincipal = (e = lireEspace()) => e.trajets.find((t) => t.principal) ?? e.trajets[0] ?? null;

function ajouterTrajetFavori(dep, arr, heure = "") {
  const e = lireEspace();
  let t = e.trajets.find((x) => x.dep.id === dep.id && x.arr.id === arr.id);
  if (t) { if (heure) { t.heure = heure; t.debut = decaler(heure, -100); t.fin = heure; } }
  else {
    if (e.trajets.length >= 10) throw new Error("Vous avez déjà 10 trajets favoris.");
    t = nouveauTrajet(dep, arr, heure);
    if (!e.trajets.length) t.principal = true;
    e.trajets.push(t);
  }
  ecrireEspace(e);
  return t;
}

function suivreTrain(numero, actif = true) {
  const e = lireEspace();
  const i = e.trains.findIndex((x) => x.numero === numero);
  if (actif && i < 0) e.trains.push({ numero, alerte: true, ajoute: new Date().toISOString().slice(0, 10) });
  if (!actif && i >= 0) e.trains.splice(i, 1);
  ecrireEspace(e);
}
const trainSuivi = (numero) => lireEspace().trains.some((x) => x.numero === numero);

// Notifications : synchronisation des trajets et trains à surveiller pour cet appareil
async function synchroniserAlertes(e = lireEspace()) {
  if (!pushDisponible() || Notification.permission !== "granted") return false;
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: cleVapid(VAPID_PUBLIQUE) });
  const j = sub.toJSON();
  await rpc("synchroniser_alertes", {
    p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_avis: !!e.prefs.avis,
    p_trajets: e.trajets.filter((t) => t.alerte).map((t) => ({ id: t.id, nom: t.nom, dep_id: t.dep.id, dep_nom: t.dep.nom, arr_id: t.arr.id, arr_nom: t.arr.nom,
      jours: t.jours, debut: t.debut, fin: t.fin, seuil: e.prefs.seuil })),
    p_trains: e.trains.filter((x) => x.alerte).map((x) => ({ numero: x.numero, seuil: e.prefs.seuil })),
  });
  return true;
}
async function activerAlertesAppareil() {
  if (!pushDisponible()) throw new Error("indisponible");
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw new Error("permission");
  const e = lireEspace();
  e.prefs.alertes = true;
  ecrireEspace(e, { synchro: false });
  await synchroniserAlertes(e);
}
async function desactiverAlertesAppareil() {
  const e = lireEspace();
  e.prefs.alertes = false;
  ecrireEspace(e, { synchro: false });
  try {
    const sub = await abonnementActuel();
    if (sub) { await rpc("se_desabonner", { p_endpoint: sub.endpoint }); await sub.unsubscribe(); }
  } catch { /* rien */ }
}

// Petit message de confirmation
function toast(texte, type = "ok") {
  let zone = document.getElementById("zone-toast");
  if (!zone) { zone = document.createElement("div"); zone.id = "zone-toast"; zone.setAttribute("role", "status"); zone.setAttribute("aria-live", "polite"); document.body.append(zone); }
  const t = document.createElement("div");
  t.className = `toast ${type}`;
  t.innerHTML = `${typeof icone === "function" ? icone(type === "ok" ? "ok" : "alerte", 18) : ""}<span>${echapper(texte)}</span>`;
  zone.append(t);
  setTimeout(() => t.classList.add("sort"), 3200);
  setTimeout(() => t.remove(), 3700);
}

// Pastilles de jours (lun… dim)
const libJours = (jours) => {
  const j = [...(jours ?? [])].sort();
  if (j.join() === "1,2,3,4,5") return "du lundi au vendredi";
  if (j.length === 7) return "tous les jours";
  if (j.join() === "6,7") return "le week-end";
  return j.map((x) => JOURS_COURTS[x - 1]).join(", ");
};
