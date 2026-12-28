-- daje · Konto löschen (Apple App Store Guideline 5.1.1(v), DSGVO Art. 17)
-- Ersetzt den nie eingespielten Entwurf vom 22.12.2026 und die ältere Fassung in der Datenbank (Migration daje_delete_account, 01.11.2026).
-- Anleitung und Tests: uebergabe/KONTO-LOESCHEN.md
--
--   daje_delete_account()        löscht alle daje-Daten der angemeldeten Person. Den Login (auth.users) nur, wenn keine andere App
--                                im selben Projekt ihn nutzt: geprüft wird jede Tabelle außerhalb von auth und daje_*, deren
--                                Fremdschlüssel auf auth.users zeigt. Neue Tabellen anderer Apps sind damit von selbst geschützt.
--                                Administratorkonten werden nicht gelöscht (Fehler admin_account).
--   daje_delete_account_ready()  true; daran erkennt die App, dass das Löschen bereitsteht.

create or replace function public.daje_delete_account()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_used boolean := false;
  r record;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if exists (select 1 from public.daje_admins a where a.user_id = v_uid) then
    raise exception 'admin_account';
  end if;

  -- Teilnehmende und Ergebnisse der Sitzungen gehen per Kaskade mit
  delete from public.daje_lessons where teacher_id = v_uid;
  delete from public.daje_progress where user_id = v_uid;
  delete from public.daje_teachers where user_id = v_uid;
  update public.daje_teachers set decided_by = null where decided_by = v_uid;
  update public.daje_overrides set updated_by = null where updated_by = v_uid;

  for r in
    select n.nspname, c.relname, a.attname
      from pg_catalog.pg_constraint k
      join pg_catalog.pg_class c on c.oid = k.conrelid
      join pg_catalog.pg_namespace n on n.oid = c.relnamespace
      join pg_catalog.pg_attribute a on a.attrelid = k.conrelid and a.attnum = k.conkey[1]
     where k.contype = 'f'
       and k.confrelid = 'auth.users'::regclass
       and n.nspname <> 'auth'
       and not (n.nspname = 'public' and c.relname like 'daje\_%')
  loop
    execute format('select exists (select 1 from %I.%I where %I = $1)', r.nspname, r.relname, r.attname)
      into v_used using v_uid;
    exit when v_used;
  end loop;

  if v_used then
    -- Login bleibt für die andere App; die nur für daje erhobenen Angaben gehen
    update auth.users
       set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) - 'first_name' - 'last_name' - 'full_name' - 'role' - 'lang'
     where id = v_uid;
  else
    delete from auth.users where id = v_uid;
  end if;

  return jsonb_build_object('login_deleted', not v_used, 'login_kept', v_used);
end;
$$;

create or replace function public.daje_delete_account_ready()
returns boolean
language sql
stable
set search_path = ''
as $$ select true $$;

revoke all on function public.daje_delete_account() from public, anon;
grant execute on function public.daje_delete_account() to authenticated;
revoke all on function public.daje_delete_account_ready() from public, anon;
grant execute on function public.daje_delete_account_ready() to authenticated;
