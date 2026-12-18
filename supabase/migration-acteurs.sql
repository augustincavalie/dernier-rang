-- Acteurs de chaque film (crédités au générique, hors rôles « uncredited », 30 maximum), pour les stats.
-- Colonne ajoutée sans valeur : les séances existantes sont complétées par l'application à l'ouverture des stats.
alter table public.screenings add column if not exists actors text[];
