// Ponctu'H — fonctions communes à toutes les pages
const SUPABASE_URL = "https://bqkxlnylwaglbgxnsisj.supabase.co";
const SUPABASE_CLE = "sb_publishable_itfzY3rjlIvmzjPQSBna_g_oVfk0Zcg"; // clé publique (lecture seule)
const VAPID_PUBLIQUE = "BL5bzpUI48LtX6n8d37RRsSqLm0lVPel2VNdAPT7Zd1HELo1Uhc6Fps8E_U4mgiD-I-rW4wNkLVGl03EFNRFGrw";

async function api(chemin) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${chemin}`, { headers: { apikey: SUPABASE_CLE } });
  if (!r.ok) throw new Error(`Erreur ${r.status} sur ${chemin}`);
  return r.json();
}

async function jsonCompresse(response) {
  if (!response.ok) throw new Error("Fichier indisponible");
  const buffer = new Uint8Array(await response.arrayBuffer());
  if (buffer[0] !== 31 || buffer[1] !== 139) return JSON.parse(new TextDecoder().decode(buffer));
  return new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream("gzip"))).json();
}

async function lignesPaginees(query) {
  const rows = [];
  for (let offset = 0; ; offset += 500) {
    const page = await api(`${query}&limit=500&offset=${offset}`);
    rows.push(...page);
    if (page.length < 500) return rows;
  }
}

async function rpc(fonction, params) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fonction}`, {
    method: "POST",
    headers: { apikey: SUPABASE_CLE, "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!r.ok) throw new Error(`Erreur ${r.status} sur ${fonction}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

// Compteur de visites anonyme (aucun cookie, aucune donnée personnelle)
function compterVisite() {
  try {
    let id = localStorage.getItem("ph_visiteur");
    if (!id) { id = Math.random().toString(36).slice(2, 12); localStorage.setItem("ph_visiteur", id); }
    fetch(`${SUPABASE_URL}/rest/v1/visites`, {
      method: "POST",
      headers: { apikey: SUPABASE_CLE, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({ page: (location.pathname.split("/").pop() || "index.html").slice(0, 80), visiteur: id }),
    }).catch(() => {});
  } catch (e) { /* stockage indisponible : on ignore */ }
}

const PAGES = [
  ["index.html", "Accueil"],
  ["itineraire.html", "Préparer mon trajet"],
  ["direct.html", "En direct"],
  ["gares.html", "Gares"],
  ["planb.html", "Plan B"],
  ["bilan.html", "Mon bilan"],
  ["galerie.html", "Photothèque"],
];

function habillage() {
  const ici = location.pathname.split("/").pop() || "index.html";
  const nav = PAGES.map(([f, t]) => `<a href="${f}" ${f === ici ? 'class="actif" aria-current="page"' : ""}>${t}</a>`).join("");
  document.body.insertAdjacentHTML("afterbegin", `
    <header class="site"><div class="barre">
      <a class="logo" href="index.html"><span class="pastille">H</span> Ponctu'H</a>
      <nav class="menu" aria-label="Navigation principale">${nav}</nav>
    </div></header>`);
  document.body.insertAdjacentHTML("beforeend", `
    <footer class="site"><div>
      Ponctu'H est un projet indépendant, sans lien avec SNCF ni Île-de-France Mobilités.
      Données temps réel : Île-de-France Mobilités (plateforme PRIM) · Météo : Open-Meteo.
      Les tableaux en direct s’appuient sur les horaires et les estimations transmises par PRIM.
      <a href="apropos.html">Méthode et sources</a> · <a href="trains.html">Fiches train</a> · <a href="indicateurs.html">Indicateurs de la ligne</a>.
    </div></footer>`);
  compterVisite();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
}

// Mise en forme
const minSec = (s) => {
  if (s === null || s === undefined) return "–";
  const neg = s < 0; s = Math.abs(Math.round(s));
  const m = Math.floor(s / 60), r = s % 60;
  return (neg ? "-" : "") + (m ? `${m} min ${String(r).padStart(2, "0")}` : `${r} s`);
};
const pct = (x, d = 1) => (x === null || x === undefined ? "–" : `${Number(x).toFixed(d).replace(".", ",")} %`);
const heureLocale = (iso) => new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
const typeJourDe = (d = new Date()) => {
  const j = new Date(d.toLocaleString("en-US", { timeZone: "Europe/Paris" })).getDay();
  return j === 6 ? "samedi" : j === 0 ? "dimanche" : "semaine";
};
function badgeRetard(s, supprime) {
  if (supprime) return `<span class="badge b-ko">Supprimé</span>`;
  if (s === null || s === undefined) return `<span class="badge b-neutre">–</span>`;
  if (s < 60) return `<span class="badge b-ok">À l'heure</span>`;
  if (s < 300) return `<span class="badge b-moyen">+${minSec(s)}</span>`;
  return `<span class="badge b-ko">+${minSec(s)}</span>`;
}
const noteHtml = (n) => `<span class="note note-${n}" title="Note de fiabilité">${n}</span>`;
const echapper = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

async function listeGares() {
  const g = await api("gares?select=id,nom&order=nom");
  return g.sort((a, b) => (a.nom === "Paris Gare du Nord" ? -1 : b.nom === "Paris Gare du Nord" ? 1 : a.nom.localeCompare(b.nom, "fr")));
}

// Info trafic : classement et affichage
const nomNormalise = (nom) => String(nom ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const concerneGare = (avis, nom) => (avis.gares ?? []).some((gare) => nomNormalise(gare.replace(/ \(.*\)$/, "")) === nomNormalise(nom));
const estAscenseur = (p) => /ascenseur/i.test(`${p.type} ${p.titre}`);
function etatPerturbation(p) {
  const maintenant = Date.now();
  if (p.active && (!p.debut || Date.parse(p.debut) <= maintenant) && (!p.fin || Date.parse(p.fin) > maintenant)) return "en cours";
  if (p.debut && Date.parse(p.debut) > maintenant && (!p.fin || Date.parse(p.fin) > maintenant)) return "à venir";
  return "terminé";
}
const dateCourte = (iso) => iso ? new Date(iso).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" }) : "?";
function cartePerturbation(p) {
  const etat = etatPerturbation(p);
  const badge = etat === "en cours" ? (/bloqu|interromp|supprim/i.test(p.gravite + p.message) ? "b-ko" : "b-moyen") : "b-neutre";
  const genre = estAscenseur(p) ? "ascenseur" : /travaux|chantier/i.test(`${p.type} ${p.titre} ${p.message}`) ? "travaux" : etat === "en cours" ? "alerte" : "info";
  const pict = typeof icone === "function" ? `<span class="ico-avis t-${genre}">${icone(genre === "ascenseur" ? "ascenseur" : genre, 18)}</span>` : "";
  return `<details class="perturbation t-${genre}">
    <summary>${pict}<span class="badge ${badge}">${etat}</span> <strong>${echapper(p.titre || "Information")}</strong>
      <span class="petit">· ${echapper((p.gares ?? []).map((g) => g.replace(/ \(.*\)$/, "")).slice(0, 4).join(", "))}${(p.gares ?? []).length > 4 ? "…" : ""}</span></summary>
    <p style="white-space:pre-line">${echapper(p.message)}</p>
    <p class="petit">Du ${dateCourte(p.debut)} au ${dateCourte(p.fin)} · ${echapper(p.type)}</p>
  </details>`;
}

// Alertes sur téléphone (Web Push)
function cleVapid(b64) {
  const p = "=".repeat((4 - (b64.length % 4)) % 4);
  const brut = atob((b64 + p).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...brut].map((c) => c.charCodeAt(0)));
}
const pushDisponible = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
async function abonnementActuel() {
  if (!pushDisponible()) return null;
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}
async function activerAlerte(numero, seuil) {
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw new Error("permission");
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: cleVapid(VAPID_PUBLIQUE) });
  const j = sub.toJSON();
  await rpc("sabonner", { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_numero: numero, p_seuil: seuil });
}
async function desactiverAlerte() {
  const sub = await abonnementActuel();
  if (!sub) return;
  await rpc("se_desabonner", { p_endpoint: sub.endpoint });
  await sub.unsubscribe();
}

document.addEventListener("DOMContentLoaded", habillage);
