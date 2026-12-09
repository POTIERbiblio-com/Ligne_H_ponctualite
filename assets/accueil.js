const formRapide = document.getElementById("depart-rapide");
const depRapide = document.getElementById("rapide-dep");
const arrRapide = document.getElementById("rapide-arr");
const etatRapide = document.getElementById("rapide-etat");

const jourRapide = document.getElementById("rapide-jour");
const aujourdHuiParis = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(new Date());
jourRapide.min = aujourdHuiParis;
jourRapide.value = aujourdHuiParis;

listeGares().then((gares) => {
  if (!gares.length) throw new Error("Liste vide");
  for (const select of [depRapide, arrRapide]) {
    const options = gares.map(({nom}) => new Option(nom, nom));
    select.append(...options);
  }
  document.getElementById("depart-champs").hidden = false;
  document.getElementById("rapide-secours").hidden = true;
  const principal = typeof trajetPrincipal === "function" ? trajetPrincipal() : null;
  if (principal) { depRapide.value = principal.dep.nom; arrRapide.value = principal.arr.nom; if (principal.heure) document.getElementById("rapide-heure").value = principal.heure; }
  document.getElementById("rapide-favori")?.addEventListener("click", () => {
    const dep = gares.find((g) => g.nom === depRapide.value), arr = gares.find((g) => g.nom === arrRapide.value);
    if (!dep || !arr || dep.id === arr.id) { toast("Choisissez deux gares différentes.", "erreur"); return; }
    try {
      ajouterTrajetFavori({ id: dep.id, nom: dep.nom }, { id: arr.id, nom: arr.nom }, document.getElementById("rapide-heure").value);
      toast("Trajet enregistré dans Mon espace");
      afficherMonTrajet("mon-trajet");
    } catch (err) { toast(err.message, "erreur"); }
  });
}).catch(() => {
  etatRapide.textContent = "Le choix rapide des gares est indisponible. Vous pouvez ouvrir le guide.";
});

document.getElementById("rapide-inverser").addEventListener("click", () => {
  [depRapide.value, arrRapide.value] = [arrRapide.value, depRapide.value];
  arrRapide.setCustomValidity("");
});
formRapide.addEventListener("input", () => arrRapide.setCustomValidity(""));
formRapide.addEventListener("submit", (event) => {
  if (depRapide.value !== arrRapide.value) return;
  event.preventDefault();
  arrRapide.setCustomValidity("Choisissez une gare différente de votre départ.");
  arrRapide.reportValidity();
});

const actualiserAvisAccueil = async () => {
  const box = document.getElementById("voyage-avis");
  try {
    const avis = await lignesPaginees("perturbations?active=eq.true&order=debut.desc.nullslast,id");
    const pertinents = avis.filter((item) => !estAscenseur(item) && etatPerturbation(item) === "en cours");
    const incidentMajeur = pertinents.find((item) => /interromp|suspend|supprim|fortement perturb/i.test(item.titre ?? ""));
    const impact = incidentMajeur ?? pertinents[0];
    document.getElementById("trafic-accueil").dataset.etat = incidentMajeur ? "interruption" : impact ? "perturbe" : "calme";
    box.textContent = impact?.titre || (pertinents.length
      ? "Des avis sont en cours sur la ligne."
      : "Aucune perturbation en cours dans le flux consulté. Vérifiez vos prochains départs.");
  } catch {
    delete document.getElementById("trafic-accueil").dataset.etat;
    box.textContent = "Consultez les prochains trains et les avis sur la ligne.";
  }
};
actualiserAvisAccueil();
setInterval(actualiserAvisAccueil, 300000);
