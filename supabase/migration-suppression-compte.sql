-- Suppression du compte par l'utilisateur lui-même (droit à l'effacement, RGPD art. 17)
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  delete from public.screenings where user_id = auth.uid();
  delete from public.subscriptions where user_id = auth.uid();
  delete from auth.users where id = auth.uid();
end; $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
