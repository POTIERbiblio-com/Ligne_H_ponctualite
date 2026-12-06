const q = (id) => document.getElementById(id);
const query = new URLSearchParams(location.search);
const initial = query.get("photo");
const PAGE_SIZE = 24;
let photos = [];
let limit = PAGE_SIZE;
let focusPhoto = initial != null;

function afficherPhotos() {
  const search = nomNormalise(q("photo-recherche").value);
  const term = ["parisgaredunord", "garedunord"].includes(search) ? "parisnord" : search;
  const collection = q("photo-rubrique").value;
  const trouvees = photos.filter((photo) => (!collection || photo[2] === collection)
    && (!term || nomNormalise([photo[1],photo[3],photo[4]].join(" ")).includes(term)));
  const visible = focusPhoto ? trouvees.filter((photo) => String(photo[0]) === initial) : trouvees;
  q("photo-nb").textContent = focusPhoto ? "Photo sélectionnée" : `${visible.length} photo${visible.length !== 1 ? "s" : ""} · ${photos.length} au catalogue`;
  q("photo-grille").innerHTML = visible.slice(0,limit).map((photo) => `<figure>
    <a href="${echapper(photo[7])}" target="_blank" rel="noopener"><img src="${echapper(miniature(photo))}" data-original="${echapper(photo[8])}" loading="lazy" decoding="async" alt="${echapper(photo[1])}"></a>
    <figcaption><strong>${echapper(photo[3])}</strong>${echapper(photo[1])}<br><span class="petit">${echapper(photo[9])} · ${creditsPhoto(photo)}</span></figcaption>
  </figure>`).join("");
  gererPhotos(q("photo-grille"));
  q("photo-suite").hidden = !focusPhoto && visible.length <= limit;
  q("photo-suite").textContent = focusPhoto ? "Voir toute la photothèque" : "Afficher plus de photos";
}

photoData().then((rows) => {
  photos = rows;
  q("photo-recherche").value = query.get("q") || "";
  const collections = [...new Set(photos.map((photo) => photo[2]))].sort((a,b)=>a.localeCompare(b,"fr"));
  q("photo-rubrique").insertAdjacentHTML("beforeend", collections.map((name) => `<option>${echapper(name)}</option>`).join(""));
  [q("photo-recherche"), q("photo-rubrique")].forEach((input) => input.addEventListener("input", () => {
    focusPhoto = false;
    limit = PAGE_SIZE;
    afficherPhotos();
  }));
  q("photo-suite").addEventListener("click", () => {
    if (focusPhoto) focusPhoto = false;
    else limit += PAGE_SIZE;
    afficherPhotos();
  });
  afficherPhotos();
}).catch(() => { q("photo-nb").textContent = "Le catalogue est momentanément indisponible."; });
