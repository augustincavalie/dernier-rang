-- Date minimale d'une séance : 1er novembre 2026 -> 1er janvier 2026 (règle assouplie, aucune donnée modifiée).
alter table public.screenings drop constraint if exists screenings_seen_on_check;
alter table public.screenings add constraint screenings_seen_on_check check (seen_on >= date '2026-01-01');
