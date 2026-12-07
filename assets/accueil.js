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
