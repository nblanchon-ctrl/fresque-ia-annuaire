-- CORRECTIF CRM — Supabase > SQL Editor. Tout coller, puis Run. Réexécutable.
-- Ne supprime aucune donnée. Les membres connectés gardent leurs accès.
begin;

-- 1. Plus aucun accès aux tables sans être connecté.
do $$
declare p record;
begin
  for p in select tablename, policyname from pg_policies
           where schemaname = 'public' and roles && array['public','anon']::name[]
  loop
    execute format('alter policy %I on public.%I to authenticated', p.policyname, p.tablename);
  end loop;
  for p in select distinct tablename from pg_policies where schemaname = 'public'
  loop
    execute format('alter table public.%I enable row level security', p.tablename);
  end loop;
end $$;
revoke all on all tables in schema public from anon;

-- 2. Document d'événement : suppression par son auteur ou un admin (comme dans l'app).
drop policy if exists docs_delete on public.crm_evenement_documents;
create policy docs_delete on public.crm_evenement_documents for delete to authenticated
  using (uploaded_by = auth.uid() or public.galances_est_admin());

-- 3. Notifications lues : chacun ne gère que les siennes.
drop policy if exists notif_lu_all on public.notification_lectures;
create policy notif_lu_all on public.notification_lectures for all to authenticated
  using (animateur_id = auth.uid()) with check (animateur_id = auth.uid());

-- 4. Liens piégés : seuls http:// et https:// sont acceptés (nouveaux enregistrements).
alter table public.crm_evenement_documents drop constraint if exists galances_url_sure;
alter table public.crm_evenement_documents add constraint galances_url_sure
  check (file_url ~* '^https?://') not valid;
alter table public.documents drop constraint if exists galances_url_sure;
alter table public.documents add constraint galances_url_sure
  check (url ~* '^https?://') not valid;
alter table public.tdf_documents drop constraint if exists galances_url_sure;
alter table public.tdf_documents add constraint galances_url_sure
  check (file_url ~* '^https?://') not valid;

commit;

-- 5. Fichiers : un visiteur sans compte ne peut plus en obtenir la liste.
--    Les liens existants continuent de fonctionner.
begin;
do $$
declare p record;
begin
  for p in select policyname from pg_policies
           where schemaname = 'storage' and tablename = 'objects'
             and roles && array['public','anon']::name[]
  loop
    execute format('alter policy %I on storage.objects to authenticated', p.policyname);
  end loop;
end $$;
commit;

-- 6. Contrôle final. Attendu : 0 sur les trois lignes.
select 'Règles encore ouvertes sans connexion' as controle, count(*) as resultat, string_agg(tablename || '.' || policyname, ', ') as detail
from pg_policies where schemaname in ('public','storage') and roles && array['public','anon']::name[]
union all
select 'Tables sans protection RLS', count(*), string_agg(c.relname, ', ')
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('r','p') and not c.relrowsecurity
union all
select 'Tables lisibles sans connexion', count(*), string_agg(c.relname, ', ')
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('r','p','v','m') and has_table_privilege('anon', c.oid, 'select');
