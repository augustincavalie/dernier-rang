-- Annule l'ajout du réglage « récap de fin d'année ».
alter table public.push_subscriptions drop column if exists notify_year_recap;
