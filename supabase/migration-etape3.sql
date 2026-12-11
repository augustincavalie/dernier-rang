-- À exécuter dans Supabase (SQL Editor > New query) AVANT de mettre en ligne l'étape 3
alter table screenings add column if not exists directors text[] default '{}';
alter table screenings add column if not exists countries text[] default '{}';
alter table screenings add column if not exists original_language text;
