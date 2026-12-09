// Ponctu'H — « Mon trajet » : trajet habituel enregistré sur l'appareil (aucun compte, rien envoyé au serveur)
const CLE_TRAJET = "ph_trajet";
function lireTrajet() {
  try { const t = JSON.parse(localStorage.getItem(CLE_TRAJET) ?? "null"); return t?.dep?.id && t?.arr?.id ? t : null; } catch { return null; }
}
function enregistrerTrajet(t) { try { localStorage.setItem(CLE_TRAJET, JSON.stringify(t)); } catch { /* stockage indisponible */ } }
function oublierTrajet() { try { localStorage.removeItem(CLE_TRAJET); } catch { /* rien */ } }
const lienHoraires = (t) => `itineraire.html?dep=${encodeURIComponent(t.dep.nom)}&arr=${encodeURIComponent(t.arr.nom)}${t.heure ? `&avant=${t.heure}` : ""}&lancer=1`;

// Prochains trains directs de dep vers arr d'après le flux en direct (2 h à venir)
async function prochainsTrains(dep, arr) {
  const de = new Date(Date.now() - 2 * 60000).toISOString(), a = new Date(Date.now() + 3 * 3600000).toISOString();
  const departs = await api(`passages?gare_id=eq.${encodeURIComponent(dep)}&heure_prevue=gte.${de}&heure_prevue=lte.${a}&order=heure_prevue&limit=80&select=course,numero,mission,destination,heure_prevue,heure_estimee,retard_s,statut`);
  const futurs = departs.filter((d) => d.statut !== "REALISE" && Date.parse(d.heure_estimee ?? d.heure_prevue) >= Date.now() - 60000);
  if (!futurs.length) return [];
  const courses = [...new Set(futurs.map((d) => d.course))];
  const arrivees = await api(`passages?gare_id=eq.${encodeURIComponent(arr)}&course=in.(${courses.map((c) => `"${c}"`).join(",")})&select=course,heure_prevue,heure_estimee,retard_s,statut`);
  const parCourse = Object.fromEntries(arrivees.map((x) => [x.course, x]));
  return futurs.filter((d) => parCourse[d.course] && Date.parse(parCourse[d.course].heure_prevue) > Date.parse(d.heure_prevue))
    .map((d) => ({ ...d, arrivee: parCourse[d.course] })).slice(0, 4);
}

function formulaireTrajet(el, gares, actuel, surEnregistrement) {
  const opts = (sel) => gares.map((g) => `<option value="${echapper(g.id)}" ${g.id === sel ? "selected" : ""}>${echapper(g.nom)}</option>`).join("");
  const parDefaut = (nom) => gares.find((g) => g.nom === nom)?.id;
  el.innerHTML = `<form class="form-trajet">
    <label>Je pars de <select name="dep">${opts(actuel?.dep.id ?? parDefaut("Pontoise"))}</select></label>
    <label>Je vais à <select name="arr">${opts(actuel?.arr.id ?? parDefaut("Paris Gare du Nord"))}</select></label>
    <label>J’arrive avant <small>(facultatif)</small><input type="time" name="heure" value="${actuel?.heure ?? ""}"></label>
    <button class="bouton" type="submit">${icone("ok", 16)} Enregistrer mon trajet</button>
    ${actuel ? `<button type="button" class="bouton-lien" data-annuler>Annuler</button>` : ""}
  </form>
  <p class="petit">Le trajet est gardé uniquement sur cet appareil. Rien n’est envoyé à Ponctu’H.</p>`;
  const f = el.querySelector("form");
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    const dep = gares.find((g) => g.id === f.dep.value), arr = gares.find((g) => g.id === f.arr.value);
    if (!dep || !arr || dep.id === arr.id) { alerteForm(f, "Choisissez deux gares différentes."); return; }
    enregistrerTrajet({ dep: { id: dep.id, nom: dep.nom }, arr: { id: arr.id, nom: arr.nom }, heure: f.heure.value || "" });
    surEnregistrement();
  });
  el.querySelector("[data-annuler]")?.addEventListener("click", surEnregistrement);
}
function alerteForm(f, texte) {
  let p = f.querySelector(".erreur-form");
  if (!p) { p = document.createElement("p"); p.className = "erreur-form"; p.setAttribute("role", "alert"); f.append(p); }
  p.textContent = texte;
}

async function afficherMonTrajet(idElement) {
  const el = document.getElementById(idElement);
  if (!el) return;
  const gares = await listeGares().catch(() => []);
  const t = lireTrajet();
  const rafraichir = () => afficherMonTrajet(idElement);
  if (!t) {
    el.innerHTML = `<div class="mt-entete"><span class="mt-ico">${icone("train", 22)}</span><div><h2>Mon trajet</h2>
      <p>Enregistrez votre trajet habituel : à chaque visite, vos prochains trains, leur retard et le meilleur choix s’affichent ici.</p></div></div><div id="${idElement}-form"></div>`;
    formulaireTrajet(document.getElementById(`${idElement}-form`), gares, null, rafraichir);
    return;
  }
  el.innerHTML = `<div class="mt-entete"><span class="mt-ico">${icone("train", 22)}</span>
      <div><h2>Mon trajet</h2><p class="mt-trajet"><strong>${echapper(t.dep.nom)}</strong> ${icone("fleche", 16)} <strong>${echapper(t.arr.nom)}</strong>${t.heure ? ` · arrivée avant ${t.heure}` : ""}</p></div>
      <div class="mt-actions"><button type="button" class="bouton-lien" data-inverser title="Afficher le trajet retour">⇄ Retour</button><button type="button" class="bouton-lien" data-modifier>Modifier</button></div></div>
    <div id="${idElement}-alerte"></div>
    <div class="mt-grille">
      <section><h3>${icone("horloge", 16)} Prochains trains</h3><div id="${idElement}-trains"><p class="vide">Chargement…</p></div></section>
      <section><h3>${icone("ok", 16)} Notre conseil</h3><div id="${idElement}-conseil"><p class="vide">Chargement…</p></div></section>
    </div>
    <div class="mt-liens"><a href="${lienHoraires(t)}">${icone("calendrier", 15)} Tous les horaires</a><a href="bilan.html">${icone("info", 15)} Mon bilan</a><a href="planb.html?g=${encodeURIComponent(t.dep.nom)}">${icone("alerte", 15)} Plan B</a></div>`;
  el.querySelector("[data-modifier]").addEventListener("click", () => {
    el.innerHTML = `<div class="mt-entete"><span class="mt-ico">${icone("train", 22)}</span><div><h2>Modifier mon trajet</h2></div>
      <div class="mt-actions"><button type="button" class="bouton-lien" data-oublier>Supprimer</button></div></div><div id="${idElement}-form"></div>`;
    formulaireTrajet(document.getElementById(`${idElement}-form`), gares, t, rafraichir);
    el.querySelector("[data-oublier]").addEventListener("click", () => { oublierTrajet(); rafraichir(); });
  });
  el.querySelector("[data-inverser]").addEventListener("click", () => { enregistrerTrajet({ dep: t.arr, arr: t.dep, heure: "" }); rafraichir(); });

  // Ligne perturbée ? Lien vers le Plan B mis en avant
  lignesPaginees("perturbations?active=eq.true&order=id").then((avis) => {
    const enCours = avis.filter((p) => etatPerturbation(p) === "en cours" && !estAscenseur(p) && !/information/i.test(p.gravite ?? "")
      && Date.parse(p.debut ?? 0) > Date.now() - 86400000);
    if (enCours.length) document.getElementById(`${idElement}-alerte`).innerHTML = `<a class="mt-planb" href="planb.html?g=${encodeURIComponent(t.dep.nom)}">
      ${icone("alerte", 20)}<span><strong>Ligne perturbée :</strong> ${echapper(enCours[0].titre || "avis en cours")}. Voir les solutions de repli depuis ${echapper(t.dep.nom)} →</span></a>`;
  }).catch(() => {});

  // Prochains trains en direct + prévision du jour
  try {
    const trains = await prochainsTrains(t.dep.id, t.arr.id);
    const prev = trains.length ? await previsions([...new Set(trains.map((x) => x.numero))]) : {};
    document.getElementById(`${idElement}-trains`).innerHTML = trains.length ? trains.map((x) => {
      const supp = x.statut === "SUPPRIME" || x.arrivee.statut === "SUPPRIME";
      const r = x.retard_s ?? 0, dep = x.heure_estimee ?? x.heure_prevue, arr = x.arrivee.heure_estimee ?? x.arrivee.heure_prevue;
      // Seulement tant que l'heure visée n'est pas passée : utile pour le trajet du moment
      const avantObjectif = t.heure && heureLocale(new Date()) < t.heure;
      const enRetard = !supp && avantObjectif && heureLocale(arr) > t.heure;
      return `<a class="mt-train ${supp ? "supprime" : ""}" href="train.html?n=${encodeURIComponent(x.numero)}">
        <span class="mt-heures"><b>${heureLocale(dep)}</b>${r >= 60 && !supp ? `<s>${heureLocale(x.heure_prevue)}</s>` : ""}</span>
        <span class="mt-fleche">${icone("fleche", 14)}</span>
        <span class="mt-heures"><b>${heureLocale(arr)}</b><small>${echapper(t.arr.nom)}</small></span>
        <span class="mt-etat">${badgeRetard(r, supp)}${enRetard ? `<span class="risque r-ko">après ${t.heure}</span>` : ""}${badgeRisque(prev[x.numero], true)}</span>
      </a>`;
    }).join("") : `<p class="vide">Aucun train direct annoncé dans le flux en direct pour les 3 prochaines heures. <a href="${lienHoraires(t)}">Voir les horaires prévus</a>.</p>`;
  } catch {
    document.getElementById(`${idElement}-trains`).innerHTML = `<p class="vide">Données en direct indisponibles pour le moment.</p>`;
  }

  // Conseil : le train le plus sûr pour arriver à l'heure voulue
  const conseil = document.getElementById(`${idElement}-conseil`);
  if (!t.heure) { conseil.innerHTML = `<p class="vide">Indiquez une heure d’arrivée (Modifier) pour savoir quel train prendre.</p>`; return; }
  try {
    const l = await rpc("quel_train", { p_depart: t.dep.id, p_arrivee: t.arr.id, p_heure: t.heure, p_type: typeJourDe() });
    const fiables = (l ?? []).filter((x) => x.nb_jours >= 3 && x.a_temps_pct >= 90);
    const c = fiables[0] ?? (l ?? []).filter((x) => x.nb_jours >= 3).sort((a, b) => b.a_temps_pct - a.a_temps_pct)[0];
    conseil.innerHTML = c ? `<div class="mt-conseil"><span class="mt-gros">${c.depart}</span><div>Train <a href="train.html?n=${encodeURIComponent(c.numero)}">${echapper(c.numero)}</a>, arrivée prévue ${c.arrivee}.
        <br><strong>${c.a_temps_pct} %</strong> des jours, il est arrivé avant ${t.heure} (${c.nb_jours} jours mesurés).</div></div>
        ${jauge(Number(c.a_temps_pct))}`
      : `<p class="vide">Pas encore assez de jours mesurés sur ce trajet pour conseiller un train. Revenez dans quelques jours.</p>`;
  } catch {
    conseil.innerHTML = `<p class="vide">Conseil indisponible pour le moment.</p>`;
  }
}
