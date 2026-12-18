-- Statistiques d'activation : uniquement des totaux, aucune séance ni adresse e-mail.
-- La vue est dans un schéma privé (admin_stats), non exposé par l'API : les utilisateurs de l'app ne peuvent pas la lire.
-- À consulter dans Supabase > Table Editor (schéma admin_stats) ou SQL Editor : select * from admin_stats.activation;
create schema if not exists admin_stats;
revoke all on schema admin_stats from anon, authenticated;

create or replace view admin_stats.activation with (security_invoker = false) as
with u as (select id, created_at, last_sign_in_at, raw_user_meta_data from auth.users),
     s as (select user_id, count(*) n, max(created_at) last_at from public.screenings group by user_id),
     sub as (select distinct user_id from public.subscriptions),
     p as (select distinct user_id from public.push_subscriptions)
select
  (select count(*) from u)                                                         as comptes,
  (select count(*) from u where created_at > now() - interval '7 days')            as comptes_crees_7j,
  (select count(*) from s)                                                         as avec_1_seance,
  round(100.0 * (select count(*) from s) / nullif((select count(*) from u), 0), 1) as pct_activation,
  (select count(*) from s where n >= 2)                                            as avec_2_seances_ou_plus,
  (select count(*) from s where n >= 5)                                            as avec_5_seances_ou_plus,
  (select count(*) from u where raw_user_meta_data->>'favorite_cinema_id' is not null) as avec_cinema_habituel,
  (select count(*) from sub)                                                       as avec_abonnement,
  (select count(*) from p)                                                         as avec_notifications,
  (select count(*) from s where last_at > now() - interval '7 days')               as actifs_7j,
  (select count(*) from u where not exists (select 1 from s where s.user_id = u.id) and u.created_at < now() - interval '3 days') as sans_seance_apres_3j,
  round((select avg(n) from s), 1)                                                 as seances_par_utilisateur_actif;

revoke all on admin_stats.activation from anon, authenticated;
