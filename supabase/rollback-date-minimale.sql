-- Retour à la règle d'origine. Échoue (sans rien supprimer) s'il existe déjà des séances avant le 1er novembre 2026 :
-- dans ce cas, ne pas l'appliquer tant que ces séances sont là.
alter table public.screenings drop constraint if exists screenings_seen_on_check;
alter table public.screenings add constraint screenings_seen_on_check check (seen_on >= date '2026-11-01');
