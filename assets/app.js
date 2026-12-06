// Ponctu'H — fonctions communes à toutes les pages
const SUPABASE_URL = "https://bqkxlnylwaglbgxnsisj.supabase.co";
const SUPABASE_CLE = "sb_publishable_itfzY3rjlIvmzjPQSBna_g_oVfk0Zcg"; // clé publique (lecture seule)

async function api(chemin) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${chemin}`, { headers: { apikey: SUPABASE_CLE } });
  if (!r.ok) throw new Error(`Erreur ${r.status} sur ${chemin}`);
  return r.json();
}

async function rpc(fonction, params) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fonction}`, {
    method: "POST",
    headers: { apikey: SUPABASE_CLE, "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!r.ok) throw new Error(`Erreur ${r.status} sur ${fonction}`);
  return r.json();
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
  ["index.html", "En direct"],
  ["itineraire.html", "Quel train prendre ?"],
  ["trains.html", "Fiches train"],
  ["qualite.html", "Analyse qualité"],
  ["apropos.html", "À propos"],
];

function habillage() {
  const ici = location.pathname.split("/").pop() || "index.html";
  const nav = PAGES.map(([f, t]) => `<a href="${f}" class="${f === ici ? "actif" : ""}">${t}</a>`).join("");
  document.body.insertAdjacentHTML("afterbegin", `
    <header class="site"><div class="barre">
      <a class="logo" href="index.html"><span class="pastille">H</span> Ponctu'H</a>
      <nav class="menu">${nav}</nav>
    </div></header>`);
  document.body.insertAdjacentHTML("beforeend", `
    <footer class="site"><div>
      Ponctu'H est un projet indépendant, sans lien avec SNCF ni Île-de-France Mobilités.
      Données temps réel : Île-de-France Mobilités (plateforme PRIM) · Météo : Open-Meteo.
      Les chiffres sont calculés à partir des passages observés depuis le 6 décembre 2026.
      <a href="apropos.html">Méthode et sources</a>.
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

document.addEventListener("DOMContentLoaded", habillage);
