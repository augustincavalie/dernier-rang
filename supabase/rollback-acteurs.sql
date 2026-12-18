-- Retire la colonne des acteurs (ne supprime que cette information, recalculable depuis TMDB).
alter table public.screenings drop column if exists actors;
