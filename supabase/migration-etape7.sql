-- À exécuter APRÈS avoir importé le CSV des cinémas dans une table nommée cinemas_ref
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'cinemas_ref' and column_name = 'X') then
    alter table public.cinemas_ref rename column "X" to lon;
  end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'cinemas_ref' and column_name = 'Y') then
    alter table public.cinemas_ref rename column "Y" to lat;
  end if;
end $$;
create extension if not exists unaccent with schema extensions;
alter table public.cinemas_ref add column if not exists search text;
update public.cinemas_ref set search = lower(extensions.unaccent(coalesce(name, '') || ' ' || coalesce(com_nom, '') || ' ' || coalesce(marque, '')));
alter table public.cinemas_ref enable row level security;
drop policy if exists "lecture cinemas_ref" on public.cinemas_ref;
create policy "lecture cinemas_ref" on public.cinemas_ref for select using (auth.role() = 'authenticated');
grant select on public.cinemas_ref to authenticated;
alter table public.cinemas add column if not exists osm_id text unique;
alter table public.cinemas add column if not exists lat double precision;
alter table public.cinemas add column if not exists lon double precision;
drop policy if exists "cinemas ajout" on public.cinemas;
create policy "cinemas ajout" on public.cinemas for insert with check (auth.role() = 'authenticated' and osm_id is not null);
