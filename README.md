# Ponctu'H — la Ligne H en direct

Ponctu’H rapproche les horaires en direct de la Ligne H et les résultats passés par train. Le comparateur aide à choisir une heure de départ quand il dispose d’assez d’arrivées confirmées.

Projet personnel de Julie Potier (BUT QLIO), réalisé à partir de données publiques d’Île-de-France Mobilités.

[Ouvrir le comparateur](https://potierbiblio-com.github.io/Ligne_H_ponctualite/itineraire.html)

## Architecture

| Élément | Rôle |
|---|---|
| Fonction Supabase `collecte-ligne-h` | Toutes les 2 min : API PRIM `estimated-timetable` (SIRI Lite) → table `passages` |
| Fonction Supabase `collecte-meteo` | Toutes les heures : Open-Meteo → table `meteo` |
| Fonction Supabase `collecte-trafic` | Toutes les 5 min : info trafic, travaux et pannes d'ascenseur (PRIM line_reports) → `perturbations` |
| Fonction Supabase `import-opendata` | Chaque lundi : affluence, validations, accessibilité (IDFM) et régularité officielle (SNCF) |
| Fonction Supabase `envoi-alertes` | Toutes les 2 min : notifications Web Push aux abonnés dont le train est en retard ou supprimé |
| Vues `stats_*` (rafraîchies toutes les 10 min) | Fiches train, indicateurs journaliers, Pareto gares, tranches horaires, météo |
| Fonction SQL `quel_train()` | Fréquence d’arrivée à temps par train, sur les jours documentés du trajet |
| Fonction Supabase `import-trace` | Chaque mois : tracé réel des voies de la Ligne H (IDFM) → `trace_ligne`, pour la carte |
| Ce dépôt (GitHub Pages) | Site statique HTML/JS, installable comme une appli (PWA) |

## Pages

- `index.html` : trains en circulation et ponctualité du jour
- `itineraire.html` : « Quel train prendre ? »
- `trains.html` / `train.html?n=…` : fiches train, avec alerte sur téléphone
- `gares.html` : accessibilité, ascenseurs, affluence horaire, validations et ponctualité par gare
- `qualite.html` : carte p, carte X-mR, Pareto, ponctualité par heure, effet de la pluie
- `apropos.html` : méthode, définitions, sources, limites

## Visuels

- Carte en direct (accueil, En direct) : fond de plan détaillé ou satellite, autres lignes RER et Transilien pour se repérer (`trace_contexte`), bouton « Me localiser » avec la gare la plus proche, tracé réel des voies, gares, trains positionnés entre deux gares et colorés selon leur retard, gares avec avis ou ascenseur en panne (`assets/carte.js`, Leaflet, fond CARTO/OpenStreetMap).
- Fiche gare : tableau des prochains départs et mini-carte.
- Fiche train : frise du parcours arrêt par arrêt, avec la fiabilité de chaque arrêt et la position du jour.
- Listes illustrées : fiches train en cartes (note, mini-trajet, jauge, courbe des derniers jours via `stats_trains_jours`), grille des gares (photo, jauge, histogramme d'affluence, pictogrammes accessibilité/ascenseur), trains en direct sur une barre de trajet, avis trafic avec pictogramme par type (`assets/icones.js`).
- Indicateurs : carte de chaleur de la ponctualité par jour et par heure (`stats_jour_heure`).

## Fonctionnalités voyageur

- **Mon trajet** (accueil, `assets/trajet.js`) : trajet habituel gardé sur l'appareil (localStorage) ; prochains trains directs en direct avec retard et risque du jour, conseil du train le plus sûr (`quel_train`), lien Plan B si la ligne est perturbée.
- **Prévision du jour** (`prevision_jour()`) : risque de retard de chaque train aujourd'hui = part historique de passages non ponctuels (même type de jour), ajustée par la pluie prévue quand l'effet de la pluie est mesuré, majorée en cas d'incident en cours ou de travaux annoncés. Niveau « inconnu » sous 3 jours mesurés.
- **Plan B** (`planb.html`) : état de la ligne, bus de remplacement repérés dans les avis, gares d'autres lignes (RER, Transilien, métro, tram) à moins de 4 km (`gares_contexte`), avec temps de marche et lignes qui rejoignent aussi la destination.
- **Mon bilan** (`bilan.html`, `bilan_trajet()`) : minutes perdues jour par jour sur le trajet habituel (retard du dernier train prévu pour arriver à l'heure, ou attente du train suivant s'il est supprimé), image à partager dessinée dans le navigateur.

## Espace personnel et historique

- **Mon espace** (`espace.html`, `assets/espace.js`) : prénom, jusqu'à 10 trajets favoris (jours, plage horaire d'alerte), trains suivis, préférences, code de transfert entre appareils. Stockage local (`localStorage`, clé `ph_espace`), sans compte. Les alertes sont synchronisées par appareil via `synchroniser_alertes()` (tables `alertes_trajets`, `alertes_trains`) et envoyées par la fonction `envoi-alertes` (retard ≥ seuil, suppression, nouvel incident).
- **Remonter le temps** (`historique.html`, `calendrier()`) : un trajet, un train ou une gare à une date et une heure passées (heures prévues et réelles), et calendrier mensuel de la ponctualité.
- **Explorer les gares** : schéma par branche, tableau ou cartes ; filtres (branche, accessibilité, ascenseur en panne, avis) ; coloration par ponctualité, fréquentation ou accessibilité.
- **Autocollants** (`assets/stickers.js`) : dessins originaux du projet (aucun élément de marque SNCF ou IDFM).

## Comment lire les chiffres

- En direct, la page affiche les derniers horaires transmis par PRIM et leur heure de mise à jour. Le flux peut fournir des estimations.
- Les fiches train affichent la couverture, en jours. La note indicative A à E apparaît à partir de 10 jours.
- Dans le comparateur, choisissez deux gares, une heure limite et un type de jour. Le calcul utilise un résultat par train et par jour. Il compte les arrivées confirmées et les suppressions explicites. Une arrivée estimée reste hors de l’historique utilisé pour le conseil.
- Un conseil apparaît quand un train atteint le seuil choisi sur au moins 10 jours comparables. L’indicateur est une fréquence passée. Les journées où le flux est incomplet peuvent réduire la couverture.

## Sources

- [Île-de-France Mobilités – PRIM](https://prim.iledefrance-mobilites.fr/) pour les horaires et les perturbations.
- [Open-Meteo](https://open-meteo.com/) pour les données météo.
- [SNCF Voyageurs](https://ressources.data.sncf.com/explore/dataset/ponctualite-mensuelle-transilien/) pour l’indicateur officiel mensuel Transilien.
