# Journal des modifications — Ponctu'H

Seules les actions réellement effectuées et vérifiées sont listées.

## 2026-12-22 — Correctif de sécurité Supabase
- Alerte Supabase « Table publicly accessible » (rls_disabled_in_public), reçue le 20/12/2026.
- Cause : 6 tables créées le 09/12 (gares_branches, hist_train_jour, hist_gare_heure, hist_distribution, anomalies, previsions_journal) sans sécurité au niveau des lignes (RLS). La migration qui devait l'activer n'avait pas été validée dans Supabase.
- Correctif : RLS activée sur les 6 tables, lecture seule pour le public (règle `lecture_publique`), droits d'ajout, de modification et de suppression retirés aux rôles anon et authenticated.
- Vérifié : plus aucune table du schéma public sans RLS ; écriture refusée pour anon ; lecture du site conservée.
- Contrôle d'intégrité : historique recalculé depuis les passages bruts (upsert), 0 ligne orpheline dans hist_train_jour, hist_gare_heure et previsions_journal. Ces tables ne contiennent que des statistiques calculées, aucune donnée personnelle.

## 2026-12-09
- Système de qualité des données (schéma dq) : 20 contrôles toutes les 15 min, historique des résultats, incidents.
- Historique quotidien (hist_*), détection d'anomalies (carte p), journal des prévisions et vue eval_previsions.
- Distinction observé / estimé dans calculs.passages_obs (colonne confirme).
- Page Trains : choix de période (RPC trains_periode) ; site plus sobre ; aide intégrée (menu Aide, visite guidée, page aide.html, formulaire « Nous écrire »).
