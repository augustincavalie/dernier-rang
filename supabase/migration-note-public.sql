-- Note moyenne des spectateurs TMDB et nombre de votes, copiées à l'ajout d'une séance (pour comparer avec la note de l'utilisateur).
-- Colonnes ajoutées sans valeur : les séances existantes sont complétées par l'application à l'ouverture des stats.
alter table public.screenings add column if not exists vote_average numeric, add column if not exists vote_count int;
