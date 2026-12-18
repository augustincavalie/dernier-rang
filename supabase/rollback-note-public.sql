-- Retire ces deux colonnes (ne supprime que cette information, recalculable depuis TMDB).
alter table public.screenings drop column if exists vote_average, drop column if exists vote_count;
