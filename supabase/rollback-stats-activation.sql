-- Annule les statistiques d'activation (ne touche à aucune donnée d'utilisateur).
drop view if exists admin_stats.activation;
drop schema if exists admin_stats;
