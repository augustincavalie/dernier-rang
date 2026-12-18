-- Notifications push : abonnements des appareils, clés d'envoi (jamais lisibles depuis l'app), planification quotidienne.
-- Pour annuler : voir supabase/rollback-notifications.sql

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  notify_inactivity boolean not null default true,
  notify_recap boolean not null default true,
  last_sent_at timestamptz,
  last_inactivity_at timestamptz,
  last_recap_for text,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
create policy "push_select_own" on public.push_subscriptions for select to authenticated using (user_id = auth.uid());
create policy "push_insert_own" on public.push_subscriptions for insert to authenticated with check (user_id = auth.uid());
create policy "push_update_own" on public.push_subscriptions for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "push_delete_own" on public.push_subscriptions for delete to authenticated using (user_id = auth.uid());

-- Clés d'envoi et jeton de la tâche planifiée : table fermée (aucune règle d'accès pour l'app).
create table if not exists public.push_config (
  id int primary key check (id = 1),
  vapid_public text,
  vapid_private text,
  cron_token text not null default encode(extensions.gen_random_bytes(24), 'hex')
);
alter table public.push_config enable row level security;
revoke all on public.push_config from anon, authenticated;
insert into public.push_config (id) values (1) on conflict (id) do nothing;

-- Seule la partie publique de la clé est lisible par l'app.
create or replace function public.get_vapid_public_key()
returns text language sql stable security definer set search_path = public as $$
  select vapid_public from public.push_config where id = 1
$$;
revoke all on function public.get_vapid_public_key() from public, anon;
grant execute on function public.get_vapid_public_key() to authenticated;

-- Tâche planifiée quotidienne (16 h UTC) — annulation : select cron.unschedule('push-daily');
select cron.schedule('push-daily', '0 16 * * *', $$
  select net.http_post(
    url := 'https://dieokfrbdlctjogcqrex.supabase.co/functions/v1/send-notifications',
    headers := jsonb_build_object('x-cron-token', (select cron_token from public.push_config where id = 1), 'Content-Type', 'application/json'),
    body := '{}'::jsonb
  );
$$);
