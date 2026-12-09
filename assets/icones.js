// Ponctu'H — pictogrammes (dessins originaux, traits arrondis, couleur héritée du texte)
const ICONES = {
  train: '<path d="M7 3h10a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z"/><path d="M4 10h16M8 14.5h.01M16 14.5h.01M8 18l-2 3M16 18l2 3"/>',
  gare: '<path d="M3 10 12 4l9 6"/><path d="M5 10v10h14V10M9 20v-5h6v5"/>',
  horloge: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  alerte: '<path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17.5h.01"/>',
  travaux: '<path d="M4 20h16M6 20 10 6h4l4 14"/><path d="M7.5 14.5h9M8.8 10h6.4"/>',
  ascenseur: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="m9 9 1.5-2L12 9M12 15l1.5 2 1.5-2M12 3v18"/>',
  fauteuil: '<circle cx="11" cy="4.5" r="1.6"/><path d="M11 7v6h5l2 5"/><path d="M8 10.5A6 6 0 1 0 15.5 19"/>',
  foule: '<circle cx="8" cy="7" r="2.5"/><circle cx="16" cy="7" r="2.5"/><path d="M3.5 19c0-3 2-5 4.5-5s4.5 2 4.5 5M11.5 19c0-3 2-5 4.5-5s4.5 2 4.5 5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
  cible: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  fleche: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  calendrier: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  supprime: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
  personne: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
  courbe: '<path d="M3 3v18h18"/><path d="m7 15 4-5 3 3 5-6"/>',
  trophee: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>',
  etoile: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z"/>',
  loupe: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  soleil: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  nuage: '<path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18z"/>',
  base: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  ecran: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  telephone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  aide: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01"/>',
  livre: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5z"/><path d="M4 19a2 2 0 0 1 2-2h13"/>',
  message: '<path d="M4 5h16v11H9l-5 4V5z"/>',
  pouce: '<path d="M7 11v9H4v-9h3zM7 11l4-8a2 2 0 0 1 2 2v4h5.5a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.3 20H7"/>',
  regle: '<path d="M3 17 17 3l4 4L7 21l-4-4z"/><path d="m7 13 2 2M10 10l2 2M13 7l2 2"/>',
  ok: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.5 2.5L16 9.5"/>',
};
function icone(nom, taille = 18, titre = "") {
  return `<svg class="ico" width="${taille}" height="${taille}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${titre ? `role="img" aria-label="${titre}"` : 'aria-hidden="true"'}>${titre ? `<title>${titre}</title>` : ""}${ICONES[nom] ?? ICONES.info}</svg>`;
}

// Petite courbe (sparkline) de valeurs 0–100, avec seuil de 95 %
function courbe(valeurs, { largeur = 120, hauteur = 34, min = 70 } = {}) {
  const v = valeurs.filter((x) => x != null);
  if (v.length < 2) return `<span class="courbe-vide">${v.length ? "1 jour mesuré" : "pas encore de données"}</span>`;
  const y = (p) => hauteur - 3 - ((Math.max(min, Math.min(100, p)) - min) / (100 - min)) * (hauteur - 6);
  const pas = (largeur - 6) / (v.length - 1);
  const pts = v.map((p, i) => `${(3 + i * pas).toFixed(1)},${y(p).toFixed(1)}`).join(" ");
  const dernier = v.at(-1), couleur = dernier >= 95 ? "var(--r-ok)" : dernier >= 85 ? "var(--r-moyen)" : "var(--r-ko)";
  return `<svg class="courbe" width="${largeur}" height="${hauteur}" viewBox="0 0 ${largeur} ${hauteur}" role="img" aria-label="Ponctualité des ${v.length} derniers jours, dernier jour ${Math.round(dernier)} %">
    <line x1="0" x2="${largeur}" y1="${y(95).toFixed(1)}" y2="${y(95).toFixed(1)}" class="seuil"/>
    <polyline points="${pts}" fill="none" stroke="${couleur}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${(3 + (v.length - 1) * pas).toFixed(1)}" cy="${y(dernier).toFixed(1)}" r="3" fill="${couleur}"/></svg>`;
}

// Petit histogramme (affluence par heure)
function barres(valeurs, { largeur = 120, hauteur = 30 } = {}) {
  if (!valeurs.length) return `<span class="courbe-vide">affluence non publiée</span>`;
  const max = Math.max(...valeurs.map((x) => x.v), 1), l = largeur / valeurs.length;
  return `<svg class="barres" width="${largeur}" height="${hauteur}" viewBox="0 0 ${largeur} ${hauteur}" role="img" aria-label="Affluence selon l'heure">
    ${valeurs.map((x, i) => { const h = Math.max(1.5, (x.v / max) * (hauteur - 2)); const c = x.v >= 0.8 * max ? "var(--r-ko)" : x.v >= 0.5 * max ? "var(--r-moyen)" : "#7d93b8";
      return `<rect x="${(i * l + 0.6).toFixed(1)}" y="${(hauteur - h).toFixed(1)}" width="${Math.max(1, l - 1.2).toFixed(1)}" height="${h.toFixed(1)}" rx="1" fill="${c}"><title>${x.h} h</title></rect>`; }).join("")}</svg>`;
}

// Jauge horizontale colorée
function jauge(p) {
  const c = p >= 95 ? "var(--r-ok)" : p >= 85 ? "var(--r-moyen)" : "var(--r-ko)";
  return `<span class="jauge-h" role="img" aria-label="${pct(p, 0)} à l'heure"><i style="width:${Math.max(3, Math.min(100, p ?? 0))}%;background:${c}"></i></span>`;
}

// Prévision du jour : pastille de risque de retard
const NIVEAUX_RISQUE = {
  faible: ["r-ok", "Risque faible"], moyen: ["r-moyen", "Risque moyen"], "élevé": ["r-ko", "Risque élevé"], inconnu: ["r-inconnu", "Pas assez de jours"],
};
function badgeRisque(p, court = false) {
  if (!p) return "";
  const [cls, lib] = NIVEAUX_RISQUE[p.niveau] ?? NIVEAUX_RISQUE.inconnu;
  const detail = (p.raisons ?? []).join(" · ");
  return `<span class="risque ${cls}" title="${echapper(`Prévision du jour : ${lib.toLowerCase()}. ${detail}`)}">${icone(p.niveau === "élevé" ? "alerte" : "horloge", 13)} ${court ? lib.replace("Risque ", "") : lib}${p.niveau !== "inconnu" && !court ? ` · ${p.risque} %` : ""}</span>`;
}
async function previsions(numeros) {
  try {
    const l = await rpc("prevision_jour", numeros ? { p_numeros: numeros } : {});
    return Object.fromEntries((l ?? []).map((p) => [p.numero, p]));
  } catch { return {}; }
}

// Couleurs d'identification des autres lignes (Plan B, pastilles)
const COULEURS_LIGNES = {
  "RER A": "#e3051c", "RER B": "#5291ce", "RER C": "#ffbe00", "RER D": "#00814f", "RER E": "#c04191",
  "Ligne J": "#cec73d", "Ligne K": "#9b9842", "Ligne L": "#c4a4cc", "Ligne N": "#00a092", "Ligne P": "#f58f53", "Ligne R": "#f49fb3", "Ligne U": "#b90845",
};
function pastilleLigne(nom) {
  const mode = nom.split(" ")[0];
  const code = nom.replace(/^(RER|Ligne|Métro|Tram) /, "");
  const c = COULEURS_LIGNES[nom] ?? (mode === "Métro" ? "#4a5a72" : mode === "Tram" ? "#6c4bb4" : "#8a94a6");
  const forme = mode === "RER" ? "rond" : mode === "Métro" ? "rond" : "";
  return `<span class="pastille-mini ${forme}" style="--c:${c}" title="${echapper(nom)}">${mode === "Métro" ? "M" : ""}${echapper(code)}</span>`;
}
