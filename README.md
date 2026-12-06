# Ponctu'H — la Ligne H en direct

Outil d'aide à la décision pour les voyageurs de la Ligne H (Transilien) : retards en temps réel, fiabilité de chaque train, conseil « Quel train prendre ? » et analyse qualité (cartes de contrôle, Pareto).

Projet personnel et indépendant de Julie Potier (BUT QLIO). Sans lien avec SNCF ni Île-de-France Mobilités.

## Architecture

| Élément | Rôle |
|---|---|
| Fonction Supabase `collecte-ligne-h` | Toutes les 2 min : API PRIM `estimated-timetable` (SIRI Lite) → table `passages` |
| Fonction Supabase `collecte-meteo` | Toutes les heures : Open-Meteo → table `meteo` |
| Fonction Supabase `collecte-trafic` | Toutes les 5 min : info trafic, travaux et pannes d'ascenseur (PRIM line_reports) → `perturbations` |
| Fonction Supabase `import-opendata` | Chaque lundi : affluence, validations, accessibilité (IDFM) et régularité officielle (SNCF) |
| Fonction Supabase `envoi-alertes` | Toutes les 2 min : notifications Web Push aux abonnés dont le train est en retard ou supprimé |
| Vues `stats_*` (rafraîchies toutes les 10 min) | Fiches train, indicateurs journaliers, Pareto gares, tranches horaires, météo |
| Fonction SQL `quel_train()` | Probabilité d'arriver à temps pour chaque train d'un trajet |
| Ce dépôt (GitHub Pages) | Site statique HTML/JS, installable comme une appli (PWA) |

## Pages

- `index.html` : trains en circulation et ponctualité du jour
- `itineraire.html` : « Quel train prendre ? »
- `trains.html` / `train.html?n=…` : fiches train, avec alerte sur téléphone
- `gares.html` : accessibilité, ascenseurs, affluence horaire, validations et ponctualité par gare
- `qualite.html` : carte p, carte X-mR, Pareto, ponctualité par heure, effet de la pluie
- `apropos.html` : méthode, définitions, sources, limites

## Définitions

- À l'heure : retard < 5 min ; un arrêt supprimé compte comme non ponctuel.
- Note : A ≥ 95 %, B ≥ 90 %, C ≥ 85 %, D ≥ 75 %, E en dessous.

## Sources

Données temps réel : Île-de-France Mobilités (PRIM). Météo : Open-Meteo (CC BY 4.0).
