// Ponctu'H — autocollants originaux (dessins propres au projet, aucun élément de marque tiers).
// sticker(nom, taille) renvoie un SVG « découpé » : liseré blanc épais, ombre, légère inclinaison.
const STICKERS = {
  heure: { fond: "#1f8a4c", texte: "À L’HEURE !", rot: -6, dessin: '<circle cx="50" cy="42" r="17" fill="none" stroke="#fff" stroke-width="5"/><path d="M50 32v11l7 5" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/>' },
  retard: { fond: "#e08a12", texte: "RETARD", rot: 5, dessin: '<circle cx="50" cy="42" r="17" fill="none" stroke="#fff" stroke-width="5"/><path d="M50 32v11M50 49v.5" stroke="#fff" stroke-width="5" stroke-linecap="round"/>' },
  supprime: { fond: "#c0392b", texte: "SUPPRIMÉ", rot: -4, dessin: '<rect x="35" y="26" width="30" height="32" rx="7" fill="#fff"/><path d="m42 34 16 16M58 34 42 50" stroke="#c0392b" stroke-width="5" stroke-linecap="round"/>' },
  calme: { fond: "#5b7fb8", texte: "QUAI CALME", rot: 4, dessin: '<path d="M33 54h34M38 54V38a12 12 0 0 1 24 0v16" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/><text x="62" y="32" font-size="13" font-weight="900" fill="#fff">z</text><text x="69" y="24" font-size="10" font-weight="900" fill="#fff">z</text>' },
  planb: { fond: "#6c4bb4", texte: "PLAN B", rot: -5, dessin: '<path d="M32 52 46 38h20M58 30l8 8-8 8M32 30l9 9" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' },
  favori: { fond: "#f2b705", texte: "MON TRAJET", rot: 6, encre: "#3b2a00", dessin: '<path d="m50 23 6.5 13.3 14.5 2.1-10.5 10.2 2.5 14.4L50 56.2 37 63l2.5-14.4L29 38.4l14.5-2.1z" fill="#fff"/>' },
  semaine: { fond: "#14243a", texte: "SEMAINE PARFAITE", rot: -3, petit: true, dessin: '<path d="m50 22 6 12 13 2-9.5 9 2.3 13L50 52l-11.8 6 2.3-13-9.5-9 13-2z" fill="#ffd35c"/>' },
  bienvenue: { fond: "#84653d", texte: "BON TRAJET !", rot: 4, dessin: '<rect x="34" y="22" width="32" height="34" rx="8" fill="#fff"/><rect x="39" y="28" width="22" height="10" rx="2" fill="#84653d"/><circle cx="42" cy="47" r="3" fill="#84653d"/><circle cx="58" cy="47" r="3" fill="#84653d"/><path d="M40 60l-4 5M60 60l4 5" stroke="#fff" stroke-width="4" stroke-linecap="round"/>' },
  alerte: { fond: "#d6336c", texte: "ALERTE ON", rot: -6, dessin: '<path d="M38 52h24l-3-5V39a9 9 0 0 0-18 0v8z" fill="#fff"/><path d="M46 56a4 4 0 0 0 8 0" stroke="#fff" stroke-width="4" fill="none"/>' },
  historique: { fond: "#2b7a8c", texte: "AVANT", rot: 5, dessin: '<path d="M36 42a14 14 0 1 0 4-10" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M34 26v8h8M50 36v7l5 3" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' },
};
let numeroSticker = 0;
function sticker(nom, taille = 96, titre = "") {
  const s = STICKERS[nom] ?? STICKERS.bienvenue;
  const id = `st${++numeroSticker}`;
  const encre = s.encre ?? "#fff";
  const tailleTexte = s.petit ? 9.5 : s.texte.length > 9 ? 10.5 : 12.5;
  return `<svg class="sticker" width="${taille}" height="${taille}" viewBox="0 0 100 100" role="img" aria-label="${echapper(titre || s.texte.toLowerCase())}" style="transform:rotate(${s.rot}deg)">
    <defs><filter id="${id}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="2.5" stdDeviation="2.5" flood-color="#14243a" flood-opacity=".28"/></filter></defs>
    <g filter="url(#${id})"><circle cx="50" cy="50" r="46" fill="#fff"/><circle cx="50" cy="50" r="40" fill="${s.fond}"/></g>
    <g>${s.dessin}</g>
    <text x="50" y="80" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-size="${tailleTexte}" letter-spacing=".3" fill="${encre}">${echapper(s.texte)}</text>
  </svg>`;
}
