-- À exécuter une fois dans Supabase : SQL Editor > New query
create table cinemas (id uuid primary key default gen_random_uuid(), name text not null, city text,
  created_by uuid default auth.uid() references auth.users on delete set null);
create table subscriptions (id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null, price numeric not null, period text not null check (period in ('mois','an')),
  start_date date not null, end_date date);
create table screenings (id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  tmdb_id int not null, title text not null, poster_path text, release_year int, runtime int, genres text[] default '{}',
  seen_on date not null check (seen_on >= date '2026-11-01'), seen_time time,
  cinema_id uuid references cinemas, language text check (language in ('VF','VO')), format text,
  subscription_id uuid references subscriptions, price_paid numeric default 0,
  with_who text, rating int check (rating between 1 and 10), notes text, created_at timestamptz default now());
create function no_future() returns trigger language plpgsql as $$
begin if new.seen_on > current_date + 1 then raise exception 'Date dans le futur'; end if; return new; end $$;
create trigger screenings_no_future before insert or update on screenings for each row execute function no_future();
alter table cinemas enable row level security; alter table subscriptions enable row level security; alter table screenings enable row level security;
create policy "cinemas lisibles" on cinemas for select using (auth.role() = 'authenticated');
create policy "cinemas ajout" on cinemas for insert with check (auth.role() = 'authenticated');
create policy "mes abonnements" on subscriptions for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "mes seances" on screenings for all using (user_id = auth.uid()) with check (user_id = auth.uid());
