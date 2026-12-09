// Aide de Ponctu'H : bouton Aide, bulles « ? », visite guidée, définitions au survol et détail au clic.
// Le même contenu sert à la page aide.html (guide complet).

const INFOS = {
  ponctualite: { titre: "Taux à l’heure (ponctualité)", icone: "horloge",
    court: "Part des passages en gare avec moins de 5 min de retard. Un arrêt supprimé compte comme « pas à l’heure ».",
    long: "On regarde chaque passage du train dans chaque gare. S’il arrive avec <strong>moins de 5 minutes</strong> de retard, il est « à l’heure ». S’il est supprimé, il compte comme <strong>pas à l’heure</strong>. Le taux est le nombre de passages à l’heure divisé par le nombre total de passages.<br>Exemple : 90 % = 9 passages sur 10 à l’heure." },
  retard_moyen: { titre: "Retard moyen", icone: "horloge",
    court: "Retard moyen à chaque arrêt, en minutes et secondes (les trains en avance comptent pour 0).",
    long: "Pour chaque arrêt desservi, on mesure l’écart entre l’heure prévue et l’heure réelle (ou estimée). On fait la moyenne de tous ces écarts. Les avances ne réduisent pas la moyenne : elles comptent pour 0." },
  p90: { titre: "« 9 fois sur 10 »", icone: "cible",
    court: "Dans 9 cas sur 10, le retard est inférieur à cette valeur. C’est le retard « à prévoir » pour être tranquille.",
    long: "On classe tous les retards du plus petit au plus grand et on prend celui qui est dépassé seulement 1 fois sur 10 (c’est le « 90e centile »). Si vous partez avec cette marge, vous arriverez à l’heure 9 fois sur 10." },
  suppression: { titre: "Arrêts supprimés", icone: "supprime",
    court: "Part des arrêts prévus où le train n’est finalement pas passé (train supprimé ou arrêt sauté).",
    long: "Un arrêt est « supprimé » quand l’information voyageurs l’annonce supprimé : le train ne circule pas, ou ne s’arrête pas dans cette gare. C’est le pire cas pour le voyageur, c’est pourquoi il compte comme non ponctuel." },
  jours: { titre: "Jours observés", icone: "calendrier",
    court: "Nombre de jours où ce train a été vu dans les données. Plus il y en a, plus les chiffres sont fiables.",
    long: "La collecte a commencé le 6 décembre 2026. Un train n’apparaît que les jours où il circule (semaine, samedi ou dimanche selon sa grille). Avec moins de 10 jours, les chiffres sont indicatifs." },
  fiabilite: { titre: "Niveau de fiabilité", icone: "cible",
    court: "Un résumé en un mot du taux à l’heure : de « Très fiable » (95 % et plus) à « À éviter » (moins de 75 %).",
    long: `<ul class="echelle-fiab">
      <li><span class="fiab fiab-A"><span class="fiab-barres"><i></i><i></i><i></i><i></i><i></i></span>Très fiable</span> 95 % ou plus à l’heure</li>
      <li><span class="fiab fiab-B"><span class="fiab-barres"><i></i><i></i><i></i><i></i><i></i></span>Fiable</span> 90 à 95 %</li>
      <li><span class="fiab fiab-C"><span class="fiab-barres"><i></i><i></i><i></i><i></i><i></i></span>Moyen</span> 85 à 90 %</li>
      <li><span class="fiab fiab-D"><span class="fiab-barres"><i></i><i></i><i></i><i></i><i></i></span>Peu fiable</span> 75 à 85 %</li>
      <li><span class="fiab fiab-E"><span class="fiab-barres"><i></i><i></i><i></i><i></i><i></i></span>À éviter</span> moins de 75 %</li></ul>
      Les barres fonctionnent comme le réseau d’un téléphone : 5 barres = très fiable. En gris tant qu’il y a moins de 10 jours mesurés.` },
  risque: { titre: "Risque aujourd’hui", icone: "alerte",
    court: "Estimation du risque de retard pour aujourd’hui, d’après les jours passés, la météo prévue et les avis trafic.",
    long: "Le site regarde comment le train s’est comporté les jours précédents, ajoute la météo annoncée (pluie, vent, gel) et les incidents en cours. Il en déduit un risque <strong>faible, moyen ou élevé</strong>. « Inconnu » s’affiche tant qu’il y a moins de 3 jours de données. Ce n’est pas une garantie." },
  courbe: { titre: "Petite courbe", icone: "courbe",
    court: "La ponctualité de chaque jour mesuré, de gauche (le plus ancien) à droite (le plus récent). Le pointillé marque 95 %.",
    long: "Chaque point est un jour. Plus la courbe est haute, plus le train était à l’heure ce jour-là. Une courbe qui descend vers la droite signale un train qui se dégrade." },
  circulations: { titre: "Circulations estimées", icone: "train",
    court: "Nombre de trains qui roulent en ce moment sur la ligne (entre leur premier et leur dernier arrêt).",
    long: "Un train est compté s’il a déjà quitté sa gare de départ et n’a pas encore atteint son terminus, d’après les horaires réels ou estimés." },
  en_retard: { titre: "Trains en retard maintenant", icone: "alerte",
    court: "Trains en circulation qui ont 5 minutes de retard ou plus au prochain arrêt.",
    long: "On regarde le retard annoncé au prochain arrêt de chaque train en circulation. À partir de 5 minutes, le train est compté en retard." },
  ponct_jour: { titre: "Ponctualité d’aujourd’hui", icone: "horloge",
    court: "Part des passages d’aujourd’hui (depuis le premier train) arrivés avec moins de 5 min de retard.",
    long: "Calculé uniquement sur les passages déjà effectués aujourd’hui, dans toutes les gares de la ligne. Les suppressions comptent comme non ponctuelles." },
  supprimes_jour: { titre: "Arrêts supprimés aujourd’hui", icone: "supprime",
    court: "Nombre d’arrêts annoncés supprimés depuis ce matin sur toute la ligne.",
    long: "Un train supprimé sur 10 arrêts compte pour 10 arrêts supprimés : c’est le nombre de fois où un voyageur aurait trouvé le train absent." },
};

const AIDE_PAGES = {
  "index.html": { titre: "Accueil", icone: "gare", intro: "La page d’accueil répond à la question : « quel train prendre, et la ligne va-t-elle bien ? »", etapes: [
    { sel: "#depart-rapide", texte: "Choisissez votre gare de départ, d’arrivée et l’heure : le site compare les trains possibles et vous dit lequel est le plus sûr." },
    { sel: "#mon-trajet", texte: "Votre trajet favori s’affiche ici avec ses prochains trains. Enregistrez un trajet avec ☆ pour le retrouver à chaque visite." },
    { sel: "#titre-carte", texte: "La carte montre la ligne et les trains en ce moment. Vert : à l’heure, orange : petit retard, rouge : 5 min et plus." },
    { sel: "#titre-usages", texte: "Des raccourcis vers les autres outils : Plan B, historique, bilan…" }] },
  "itineraire.html": { titre: "Itinéraire", icone: "fleche", intro: "Trouver le train le plus fiable pour arriver à l’heure.", etapes: [
    { sel: "#trajet-form", texte: "Indiquez la gare de départ, la gare d’arrivée et l’heure à laquelle vous devez être arrivé, puis lancez la recherche." },
    { sel: "#res", texte: "Les trains proposés, du plus conseillé au moins conseillé, avec leur taux à l’heure. Cliquez sur un train pour voir sa fiche." }] },
  "direct.html": { titre: "En direct", icone: "train", intro: "Ce qui se passe sur la ligne en ce moment, mis à jour toutes les minutes.", etapes: [
    { sel: "#kpis", texte: "Les 4 chiffres de la journée. Passez la souris (ou le doigt) sur un chiffre pour sa définition." },
    { sel: "#titre-carte", texte: "Chaque pastille est un train ; sa couleur indique son retard. + et − pour zoomer, la cible pour vous situer." },
    { h2: "Vers Paris", texte: "Les trains en route, avec leur avancement entre le départ et le terminus. Cliquez sur un numéro pour ouvrir la fiche du train." },
    { h2: "Info trafic", texte: "Les travaux, incidents et ascenseurs en panne annoncés sur la ligne." }] },
  "gares.html": { titre: "Gares", icone: "gare", intro: "Tout savoir sur une gare, et comparer les gares entre elles.", etapes: [
    { sel: "#kpis", texte: "Les chiffres clés de la gare choisie : ponctualité, fréquentation, accessibilité." },
    { h2: "Prochains départs", texte: "Les prochains trains au départ de cette gare, avec leur retard estimé." },
    { sel: "#titre-explorer", texte: "Toutes les gares : choisissez une vue (schéma, tableau ou cartes), puis filtrez et triez." },
    { sel: "#legende-indic", texte: "Choisissez ce que montrent les couleurs : ponctualité, fréquentation ou accessibilité." }] },
  "trains.html": { titre: "Trains", icone: "train", intro: "Les fiches de chaque train : d’abord les trains qui vous concernent et les chiffres clés, puis la recherche.", etapes: [
    { sel: "#pour-vous", texte: "Les trains qui correspondent à vos trajets favoris (Mon espace), ou qui passent près de chez vous." },
    { sel: "#podiums", texte: "Les trains à surveiller : les plus en retard, les plus fiables, les plus supprimés, sur la période choisie." },
    { sel: "#repartition", texte: "Combien de trains sont fiables ou non : chaque couleur est un niveau de fiabilité." },
    { sel: "#recherche", texte: "Cherchez un numéro, ou filtrez par gare, moment de la journée et fiabilité, puis triez." }] },
  "train.html": { titre: "Fiche train", icone: "train", intro: "Tout sur un train précis : sa fiabilité, son parcours et son historique.", etapes: [
    { sel: "#kpis", texte: "Les chiffres du train. Passez dessus pour la définition, cliquez pour le détail jour par jour." },
    { sel: "#bloc-alerte", texte: "Ajoutez ce train à Mon espace pour le retrouver et être prévenu de ses retards." },
    { h2: "Le parcours", texte: "Chaque arrêt avec sa fiabilité habituelle et, aujourd’hui, le passage réel du train." },
    { h2: "Retard au dernier arrêt", texte: "Une barre par jour : plus elle est haute, plus le train est arrivé en retard. Rouge = suppression." }] },
  "historique.html": { titre: "Historique", icone: "horloge", intro: "Revoir ce qui s’est passé un jour et à une heure donnés.", etapes: [
    { sel: "#f", texte: "Choisissez quoi revoir (un trajet, un train ou une gare), puis le jour et l’heure." },
    { sel: "#dates-rapides", texte: "Raccourcis pour aller vite : hier, la semaine dernière…" },
    { sel: "#titre-cal", texte: "Le calendrier colore chaque jour selon sa ponctualité. Cliquez sur un jour pour l’afficher." }] },
  "planb.html": { titre: "Plan B", icone: "alerte", intro: "Que faire quand la ligne est perturbée.", etapes: [
    { sel: "#etat", texte: "Le site vérifie s’il y a un problème sur la ligne en ce moment." },
    { h2: "Autres lignes", texte: "Les RER, métros et trams accessibles à pied depuis les gares de la ligne H, pour contourner la panne." },
    { h2: "Conseils", texte: "Les bons réflexes en cas de perturbation." }] },
  "bilan.html": { titre: "Mon bilan", icone: "cible", intro: "Combien de temps vos retards vous ont coûté sur votre trajet habituel.", etapes: [
    { sel: "#reglage", texte: "Choisissez un de vos trajets favoris et la période à analyser." },
    { sel: "#contenu", texte: "Votre bilan : minutes perdues, trains à l’heure et badges gagnés. Vous pouvez le partager en image." }] },
  "espace.html": { titre: "Mon espace", icone: "fauteuil", intro: "Vos réglages, vos trajets et vos alertes, sans compte ni mot de passe.", etapes: [
    { sel: "#profil", texte: "Votre prénom (pour vous accueillir) et vos besoins d’accessibilité." },
    { sel: "#trajets", texte: "Vos trajets favoris : l’étoile ★ marque le trajet principal affiché sur l’accueil." },
    { sel: "#trains", texte: "Les trains que vous suivez. L’interrupteur active l’alerte pour ce train." },
    { sel: "#alertes", texte: "Activez les notifications sur cet appareil et choisissez à partir de combien de minutes être prévenu." },
    { sel: "#donnees", texte: "Récupérez vos réglages sur un autre appareil avec le code de transfert, ou effacez tout." }] },
  "indicateurs.html": { titre: "Indicateurs", icone: "courbe", intro: "Les grands chiffres de la ligne.", etapes: [
    { h2: "La ligne aujourd", texte: "La ponctualité officielle du mois et les mesures du jour." },
    { h2: "Comprendre la ponctualité", texte: "Comment la ponctualité évolue de mois en mois, et la taille des retards." },
    { h2: "heure par heure", texte: "Chaque case est une heure d’un jour : plus elle est rouge, plus il y avait de retards." }] },
  "qualite.html": { titre: "Analyse qualité", icone: "cible", intro: "Les outils qualité utilisés en entreprise, expliqués simplement.", etapes: [
    { sel: "#meteo-ligne", texte: "Le résumé en un coup d’œil : la ligne va-t-elle bien, et où sont les problèmes ?" },
    { sel: ".sommaire-qualite", texte: "Les 5 questions auxquelles répond la page. Cliquez pour aller directement à l’une d’elles." },
    { sel: "#s1", texte: "Chaque point est un jour. S’il sort de la zone verte, ce jour-là a été anormal. Lisez d’abord l’encadré « Ce qu’il faut retenir »." },
    { sel: "#s3", texte: "Les gares classées de la plus touchée à la moins touchée : les barres orange sont celles où agir en premier." },
    { sel: ".lexique-qualite", texte: "Les mots techniques expliqués en une phrase." }] },
  "galerie.html": { titre: "Photothèque", icone: "gare", intro: "Des photos des gares de la ligne, avec leurs auteurs.", etapes: [
    { sel: "#photo-grille", texte: "Cliquez sur une photo pour l’agrandir et voir son auteur et sa licence." }] },
  "apropos.html": { titre: "À propos", icone: "info", intro: "Qui fait ce site, avec quelles données et comment.", etapes: [
    { sel: "#chiffres-projet", texte: "Les chiffres du projet, mis à jour en direct." },
    { sel: "#chemin-donnees", texte: "Le chemin des données, de la SNCF jusqu’à votre écran." }] },
};

const pageCourante = () => location.pathname.split("/").pop() || "index.html";
const ancreAide = (f) => f.replace(".html", "");

function trouverCible(e) {
  if (e.sel) return document.querySelector(e.sel);
  const titres = [...document.querySelectorAll("main h1, main h2")];
  return titres.find((h) => h.textContent.toLowerCase().includes(e.h2.toLowerCase())) ?? null;
}

// ---------- Bulle flottante (survol rapide) ----------
let bulle;
function montrerBulle(el, html) {
  bulle ??= Object.assign(document.createElement("div"), { className: "bulle-info", role: "tooltip" });
  if (!bulle.isConnected) document.body.append(bulle);
  bulle.innerHTML = html;
  bulle.hidden = false;
  const r = el.getBoundingClientRect(), l = Math.min(innerWidth - 300, Math.max(8, r.left + r.width / 2 - 140));
  const dessous = r.bottom + 160 < innerHeight;
  bulle.style.left = `${l + scrollX}px`;
  bulle.style.top = `${(dessous ? r.bottom + 8 : r.top - 8) + scrollY}px`;
  bulle.classList.toggle("au-dessus", !dessous);
}
const cacherBulle = () => { if (bulle) bulle.hidden = true; };

// ---------- Fenêtre de détail ----------
function ouvrirFenetre(titre, html, icone_) {
  document.querySelector(".fenetre-fond")?.remove();
  const fond = document.createElement("div");
  fond.className = "fenetre-fond";
  fond.innerHTML = `<div class="fenetre" role="dialog" aria-modal="true" aria-labelledby="fenetre-titre">
    <div class="fenetre-tete">${typeof icone === "function" ? `<span class="fenetre-ico">${icone(icone_ ?? "info", 22)}</span>` : ""}<h2 id="fenetre-titre">${titre}</h2>
    <button type="button" class="fenetre-fermer" aria-label="Fermer">×</button></div>
    <div class="fenetre-corps">${html}</div></div>`;
  document.body.append(fond);
  const fermer = () => { fond.remove(); document.removeEventListener("keydown", echap); };
  const echap = (e) => { if (e.key === "Escape") fermer(); };
  fond.addEventListener("click", (e) => { if (e.target === fond || e.target.closest(".fenetre-fermer")) fermer(); });
  document.addEventListener("keydown", echap);
  fond.querySelector(".fenetre-fermer").focus();
  return fond;
}

// Les pages peuvent fournir un détail chiffré : window.DETAILS_INFO[cle] = (el) => html
window.DETAILS_INFO ??= {};
function brancherInfos(racine = document) {
  racine.querySelectorAll("[data-info]:not([data-info-ok])").forEach((el) => {
    const info = INFOS[el.dataset.info];
    if (!info) return;
    el.dataset.infoOk = "1";
    el.classList.add("a-info");
    if (!el.matches("a, button")) { el.tabIndex = 0; el.setAttribute("role", "button"); }
    el.setAttribute("aria-label", `${info.titre} : voir le détail`);
    const periode = () => el.dataset.periode ? `<span class="bi-periode">${icone ? icone("calendrier", 12) : ""} ${echapper(el.dataset.periode)}</span>` : "";
    const court = () => `<strong>${info.titre}</strong><span>${info.court}</span>${periode()}<em>Cliquer pour le détail</em>`;
    el.addEventListener("mouseenter", () => montrerBulle(el, court()));
    el.addEventListener("mouseleave", cacherBulle);
    el.addEventListener("focus", () => montrerBulle(el, court()));
    el.addEventListener("blur", cacherBulle);
    const ouvrir = (e) => {
      if (e.target.closest("a") && e.target.closest("a") !== el) return;
      e.preventDefault(); cacherBulle();
      const detail = window.DETAILS_INFO[el.dataset.info]?.(el) ?? "";
      ouvrirFenetre(info.titre, `${el.dataset.periode ? `<p class="fenetre-periode">${icone("calendrier", 15)} <strong>Période :</strong> ${echapper(el.dataset.periode)}</p>` : ""}
        <div class="fenetre-def"><p class="fenetre-court">${info.court}</p><p>${info.long}</p></div>${detail}
        <p class="fenetre-lien"><a href="aide.html#lexique">Toutes les définitions</a></p>`, info.icone);
    };
    el.addEventListener("click", ouvrir);
    el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") ouvrir(e); });
  });
}

// ---------- Bulles « ? » de la page ----------
function placerBulles() {
  const page = AIDE_PAGES[pageCourante()];
  if (!page) return;
  page.etapes.forEach((e, i) => {
    const cible = trouverCible(e);
    if (!cible || cible.querySelector(":scope > .aide-bulle") || cible.dataset.aidePose) return;
    cible.dataset.aidePose = "1";
    const b = document.createElement("button");
    b.type = "button"; b.className = "aide-bulle"; b.textContent = "?";
    b.setAttribute("aria-label", "Aide sur cette partie");
    b.addEventListener("click", (ev) => {
      ev.preventDefault(); ev.stopPropagation();
      montrerBulle(b, `<strong>${i + 1}. En bref</strong><span>${e.texte}</span>
        <span class="bi-actions"><button type="button" data-visite="${i}">Visite guidée</button><a href="aide.html#${ancreAide(pageCourante())}">Aide complète</a></span>`);
      bulle.querySelector("[data-visite]").onclick = () => { cacherBulle(); visiteGuidee(i); };
    });
    const titre = /^H[123]$/.test(cible.tagName) ? cible : cible.firstElementChild?.matches("h2, h3") ? cible.firstElementChild : null;
    if (titre) titre.append(b);
    else { cible.classList.add("porte-bulle"); cible.append(b); }
  });
}
document.addEventListener("click", (e) => { if (bulle && !bulle.hidden && !e.target.closest(".bulle-info, .aide-bulle")) cacherBulle(); });

// ---------- Visite guidée ----------
function visiteGuidee(depart = 0) {
  const page = AIDE_PAGES[pageCourante()];
  if (!page) return;
  const etapes = page.etapes.map((e) => ({ ...e, el: trouverCible(e) })).filter((e) => e.el);
  if (!etapes.length) return;
  document.querySelector(".visite")?.remove();
  const v = document.createElement("div");
  v.className = "visite";
  v.innerHTML = `<div class="visite-halo"></div><div class="visite-carte" role="dialog" aria-live="polite"></div>`;
  document.body.append(v);
  const halo = v.querySelector(".visite-halo"), carte = v.querySelector(".visite-carte");
  let i = Math.min(depart, etapes.length - 1);
  const fermer = () => { v.remove(); removeEventListener("resize", placer); removeEventListener("scroll", placer); };
  function placer() {
    const r = etapes[i].el.getBoundingClientRect();
    Object.assign(halo.style, { left: `${r.left - 8}px`, top: `${r.top - 8}px`, width: `${r.width + 16}px`, height: `${Math.min(r.height, innerHeight * .6) + 16}px` });
    const bas = r.top + Math.min(r.height, innerHeight * .6) + 24;
    carte.style.top = `${bas + 190 < innerHeight ? bas : Math.max(12, r.top - 200)}px`;
    carte.style.left = `${Math.min(innerWidth - Math.min(360, innerWidth - 24) - 12, Math.max(12, r.left))}px`;
  }
  function afficher() {
    etapes[i].el.scrollIntoView({ block: "center", behavior: "instant" });
    carte.innerHTML = `<div class="visite-num">${i + 1}<small>/${etapes.length}</small></div>
      <p>${etapes[i].texte}</p>
      <div class="visite-boutons"><button type="button" class="lien" data-a="fin">Quitter</button>
      ${i ? `<button type="button" class="bouton secondaire" data-a="prec">← Précédent</button>` : ""}
      <button type="button" class="bouton" data-a="suiv">${i === etapes.length - 1 ? "Terminer ✓" : "Suivant →"}</button></div>`;
    setTimeout(placer, 30);
    carte.querySelector('[data-a="suiv"]').focus();
  }
  carte.addEventListener("click", (e) => {
    const a = e.target.closest("[data-a]")?.dataset.a;
    if (a === "fin" || (a === "suiv" && i === etapes.length - 1)) return fermer();
    if (a === "suiv") i++; if (a === "prec") i--;
    if (a) afficher();
  });
  v.addEventListener("keydown", (e) => { if (e.key === "Escape") fermer(); });
  addEventListener("resize", placer); addEventListener("scroll", placer, { passive: true });
  afficher();
}
window.visiteGuidee = visiteGuidee;

// ---------- Bouton Aide en haut de page ----------
function boutonAide() {
  const barre = document.querySelector("header.site .barre");
  if (!barre || barre.querySelector(".bouton-aide")) return;
  const ici = pageCourante();
  const a = document.createElement("a");
  a.className = `bouton-aide${ici === "aide.html" ? " actif" : ""}`;
  a.href = `aide.html${AIDE_PAGES[ici] ? `#${ancreAide(ici)}` : ""}`;
  a.title = "Aide de cette page";
  a.innerHTML = `<span class="rond-aide" aria-hidden="true">?</span><span>Aide</span>`;
  barre.querySelector(".bouton-espace")?.before(a);
  // Proposition de visite guidée à la première venue sur la page
  if (AIDE_PAGES[ici]) {
    let vues = {};
    try { vues = JSON.parse(localStorage.getItem("ph_aide_vues") ?? "{}"); } catch { /* rien */ }
    if (!vues[ici] && !new URLSearchParams(location.search).has("visite")) {
      const p = document.createElement("div");
      p.className = "propose-visite";
      p.innerHTML = `<span class="rond-aide">?</span><span>Première fois sur cette page ?</span><button type="button" class="bouton" data-v="oui">Visite guidée (30 s)</button><button type="button" class="lien" data-v="non" aria-label="Non merci">Non merci</button>`;
      document.body.append(p);
      p.addEventListener("click", (e) => {
        const v = e.target.closest("[data-v]")?.dataset.v;
        if (!v) return;
        vues[ici] = 1; try { localStorage.setItem("ph_aide_vues", JSON.stringify(vues)); } catch { /* rien */ }
        p.remove();
        if (v === "oui") visiteGuidee(0);
      });
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  setTimeout(() => {
    boutonAide();
    brancherInfos(); placerBulles();
    if (new URLSearchParams(location.search).has("visite")) setTimeout(() => visiteGuidee(0), 1200);
  }, 0);
  // Les contenus chargés plus tard reçoivent aussi leurs bulles et définitions
  let t;
  new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => { brancherInfos(); placerBulles(); }, 250); })
    .observe(document.querySelector("main") ?? document.body, { childList: true, subtree: true });
});
