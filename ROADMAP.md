# Feuille de route — Ponctu'H

## En attente de validation
- Migration « analyses » (fonctions ana_gares, ana_branches, ana_heures, ana_serie, ana_distribution, ana_meteo, ana_recurrents, comparer_periodes, ana_perturbations, table catalogue_kpi, durcissement de calculs.rafraichir / calculs.appeler / trains_periode) : refusée faute de confirmation dans Supabase le 09/12, à relancer.

## À faire
- Page « Qualité des données » et page « Analyses » (export Excel et PDF), comparateur de trains.
- Simulation « temps gagné » sur données réelles ; questionnaire voyageurs ; fiche de suivi des volontaires.
- Archivage des passages bruts avant d'atteindre 500 Mo (projection : avril 2027).
- Versionner dans le dépôt le code des fonctions serveur (seules collecte-ligne-h et collecte-trafic y sont) ; supprimer la fonction de test test-prim après accord.
- GitHub Actions : contrôle qualité quotidien avec alerte, rapport hebdomadaire.
- Documentation : dictionnaire des données, SQL, catalogue des indicateurs, méthodologie, rapport de tests.

## Points de vigilance
- Quota PRIM : 720 appels par jour sur 1 000 autorisés.
- Open-Meteo répond souvent en erreur 503 ; MET Norway sert de secours.
