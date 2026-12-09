const element = (id) => document.getElementById(id);
const moisFR = (value, format = "long") => new Intl.DateTimeFormat("fr-FR", {
  month: format, year: format === "long" ? "numeric" : undefined, timeZone: "UTC",
}).format(new Date(value + "T12:00:00Z"));

async function dashboardOfficiel() {
  const box = element("monthly");
  try {
    const rows = await api("regularite_officielle?ligne=eq.H&select=mois,taux&order=mois.desc&limit=12");
    const mois = rows.filter((row) => row.taux != null && Number.isFinite(Number(row.taux))).reverse();
    if (!mois.length) {
      box.textContent = "Aucun mois publié dans les données disponibles.";
      return;
    }
    const scale = mois.every((row) => Number(row.taux) <= 1) ? 100 : 1;
    const latest = mois.at(-1);
    element("official-value").textContent = pct(latest.taux * scale);
    element("official-month").textContent = moisFR(latest.mois);
    box.innerHTML = `<div class="tendance" aria-hidden="true" style="--colonnes:${mois.length}">${mois.map((row) => {
      const rate = row.taux * scale;
      return `<figure title="${moisFR(row.mois)} · ${pct(rate)}"><span class="barre-valeur" style="height:${Math.min(100, Math.max(0, rate))}px"></span><figcaption>${moisFR(row.mois, "short").replace(".", "")}</figcaption></figure>`;
    }).join("")}</div><details><summary>Voir les valeurs mensuelles</summary><ul>${mois.map((row) => `<li>${moisFR(row.mois)} · ${pct(row.taux * scale)}</li>`).join("")}</ul></details>`;
  } catch {
    box.textContent = "Les données officielles sont temporairement indisponibles.";
  }
}

async function dashboardArrivees() {
  const today = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(new Date());
  element("dashboard-date").textContent = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" }).format(new Date());
  const box = element("delay-bands");
  try {
    const rows = await lignesPaginees(`passages?jour=eq.${today}&select=id,arrivee_prevue,arrivee_reelle,statut&order=id`);
    const confirmations = rows.filter((row) => row.statut !== "SUPPRIME" && row.arrivee_reelle);
    element("confirmed-value").textContent = confirmations.length.toLocaleString("fr-FR");
    element("cancelled-value").textContent = rows.filter((row) => row.statut === "SUPPRIME").length.toLocaleString("fr-FR");
    const delays = confirmations.filter((row) => row.arrivee_prevue).map((row) => (new Date(row.arrivee_reelle) - new Date(row.arrivee_prevue)) / 60000);
    if (!delays.length) {
      box.textContent = "Aucune arrivée confirmée et comparable aujourd’hui.";
      return;
    }
    const bands = [["Moins de 5 min", delays.filter((value) => value < 5).length, "ponctuel"],
      ["De 5 à moins de 10 min", delays.filter((value) => value >= 5 && value < 10).length, "retard"],
      ["10 min ou plus", delays.filter((value) => value >= 10).length, "retard-long"]];
    box.innerHTML = bands.map(([name, count, level]) => `<div class="aligne"><span>${name}</span><strong>${count}</strong></div><meter class="retard-mesure" data-niveau="${level}" title="${name}" aria-label="${name}" min="0" max="${delays.length}" value="${count}"></meter>`).join("")
      + `<p class="petit">${delays.length} arrivées comparables dans les données collectées.</p>`;
  } catch {
    box.textContent = "Les données d’arrivée sont temporairement indisponibles.";
  }
}

async function dashboardTrafic() {
  try {
    const now = new Date().toISOString();
    const avis = await lignesPaginees(`perturbations?or=(active.eq.true,debut.gt.${now})&order=debut.asc.nullsfirst,id`);
    const futurs = avis.filter((p) => !estAscenseur(p) && etatPerturbation(p) === "à venir");
    const enCours = avis.filter((p) => !estAscenseur(p) && etatPerturbation(p) === "en cours");
    const ascenseurs = avis.filter((p) => estAscenseur(p) && etatPerturbation(p) === "en cours");
    element("notices-value").textContent = enCours.length;
    element("notices-label").textContent = `Avis en cours · ${futurs.length} à venir`;
    element("dashboard-notices").innerHTML = [...enCours, ...futurs].slice(0, 3).map(cartePerturbation).join("")
      || '<p class="petit">Aucun avis en cours ou à venir dans les données reçues.</p>';
    element("elevators").textContent = ascenseurs.length
      ? `${ascenseurs.length} avis en cours concernant des ascenseurs.`
      : "Aucun avis d’ascenseur en cours dans le flux.";
  } catch {
    element("dashboard-notices").textContent = "Informations trafic momentanément indisponibles.";
    element("elevators").textContent = "Le flux de signalements est indisponible.";
  }
}

async function dashboardChaleur() {
  const box = element("chaleur");
  try {
    const rows = await api("stats_jour_heure?select=jour,heure,nb,ponctualite,retard_moyen_s&order=jour.desc,heure&limit=2000");
    if (!rows.length) { box.textContent = "Pas encore assez de passages mesurés."; return; }
    const jours = [...new Set(rows.map((r) => r.jour))].slice(0, 21);
    const heures = [];
    for (let h = Math.min(...rows.map((r) => r.heure)); h <= Math.max(...rows.map((r) => r.heure)); h++) heures.push(h);
    const cle = Object.fromEntries(rows.map((r) => [`${r.jour}|${r.heure}`, r]));
    const couleur = (p) => p >= 98 ? "#1d7a46" : p >= 95 ? "#58b27a" : p >= 90 ? "#c7e3a6" : p >= 80 ? "#f3c26b" : "#d9534f";
    const libJour = (j) => new Date(j + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
    box.style.gridTemplateColumns = `auto repeat(${heures.length}, minmax(22px, 1fr))`;
    box.innerHTML = `<span></span>${heures.map((h) => `<span class="lib-h">${h}h</span>`).join("")}`
      + jours.map((j) => `<span class="lib-j">${libJour(j)}</span>` + heures.map((h) => {
        const r = cle[`${j}|${h}`];
        return r ? `<span class="c" style="background:${couleur(r.ponctualite)}" title="${libJour(j)}, ${h} h : ${pct(r.ponctualite)} à l’heure · retard moyen ${minSec(r.retard_moyen_s)} · ${r.nb} passages"></span>`
          : `<span class="c" style="background:#eceff3" title="${libJour(j)}, ${h} h : pas de passage mesuré"></span>`;
      }).join("")).join("");
  } catch {
    box.textContent = "Carte de chaleur momentanément indisponible.";
  }
}

Promise.allSettled([dashboardOfficiel(), dashboardArrivees(), dashboardChaleur()]);
// Raccourcis illustrés
document.querySelectorAll(".r-ico[data-ico]").forEach((e) => { e.innerHTML = icone(e.dataset.ico, 22); });
setInterval(() => dashboardArrivees(), 300000);
