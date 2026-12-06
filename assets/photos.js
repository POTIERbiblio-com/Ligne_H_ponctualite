const PHOTOS_LOCALES = new Map([
  [138, "quai"], [145, "rame"], [188, "pontoise"], [289, "interieur"],
  [179, "hall-paris-nord"], [198, "hall-saint-denis"], [308, "epinay"], [402, "voyageurs-paris-nord"],
]);
const photoData = () => fetch("assets/photos.json.gz").then(jsonCompresse);

function miniature(photo, largeur = 500) {
  const locale = PHOTOS_LOCALES.get(photo[0]);
  if (locale) return `assets/media/${locale}.webp`;
  const url = new URL(photo[8]);
  const filename = url.pathname.split("/").at(-1);
  return `${url.origin}${url.pathname.replace("/commons/", "/commons/thumb/")}/${largeur}px-${filename}`;
}

function creditsPhoto(photo, label = "Fiche source") {
  return `${echapper(photo[4])} · <a href="${echapper(photo[6] || photo[7])}" rel="noopener" target="_blank">${echapper(photo[5])}</a> ·
    <a href="${echapper(photo[7])}" rel="noopener" target="_blank">${label}</a>`;
}

function gererPhotos(container) {
  for (const img of container.querySelectorAll("img[data-original]")) {
    img.addEventListener("error", () => {
      if (img.dataset.original) {
        const original = img.dataset.original;
        delete img.dataset.original;
        img.src = original;
      } else {
        const link = document.createElement("a");
        link.className = "image-absente";
        link.href = img.closest("a")?.href || "#";
        link.textContent = "Ouvrir la photo originale";
        const parent = img.closest("a");
        if (parent) parent.replaceWith(link);
      }
    });
  }
}
