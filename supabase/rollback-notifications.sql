-- Annule les notifications : supprime la tâche planifiée, la fonction et les tables.
select cron.unschedule('push-daily') where exists (select 1 from cron.job where jobname = 'push-daily');
drop function if exists public.get_vapid_public_key();
drop table if exists public.push_subscriptions;
drop table if exists public.push_config;
