-- Ajoute le réglage « prévenez-moi quand mon récap de fin d'année est prêt » aux notifications (aucune donnée existante modifiée).
alter table public.push_subscriptions add column if not exists notify_year_recap boolean not null default true;
