-- CORRECTIF URGENT — Supabase > SQL Editor. Réexécutable sans risque de doublon.
begin;

-- 1. Vérifie si l'utilisateur connecté est administrateur.
create or replace function public.galances_est_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select coalesce((select a.is_admin from public.animateurs a where a.id = auth.uid()), false)
$$;
revoke all on function public.galances_est_admin() from public, anon;
grant execute on function public.galances_est_admin() to authenticated, service_role;

-- 2. Seul un administrateur peut attribuer ou retirer is_admin depuis l'application.
--    SQL Editor et clé service_role ne sont pas bloqués.
create or replace function public.galances_protege_is_admin()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated')
     and not public.galances_est_admin()
     and (
       (tg_op = 'INSERT' and coalesce(new.is_admin, false))
       or (tg_op = 'UPDATE' and new.is_admin is distinct from old.is_admin)
     )
  then
    raise exception 'Modification des droits administrateur refusée' using errcode = '42501';
  end if;
  return new;
end;
$$;
drop trigger if exists galances_protege_is_admin on public.animateurs;
create trigger galances_protege_is_admin
  before insert or update on public.animateurs
  for each row execute function public.galances_protege_is_admin();

-- 3. Annuaire lisible uniquement par les personnes connectées.
--    Conséquence : /profile/[id] n'affiche plus rien aux visiteurs sans compte.
drop policy if exists "Lecture publique" on public.animateurs;
drop policy if exists "Lecture par les membres connectés" on public.animateurs;
create policy "Lecture par les membres connectés"
  on public.animateurs for select to authenticated using (true);
revoke select, insert, update, delete on public.animateurs from anon;

commit;
