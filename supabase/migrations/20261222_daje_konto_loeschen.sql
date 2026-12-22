-- daje · Konto löschen (Apple App Store Guideline 5.1.1(v), DSGVO Art. 17)
-- Noch NICHT eingespielt. Anleitung, Vorabprüfung und Test: uebergabe/KONTO-LOESCHEN.md
--
-- Legt an:
--   public.daje_delete_account()        löscht alle daje-Daten der aufrufenden Person und, wenn keine andere App
--                                       im selben Supabase-Projekt (forza) den Login nutzt, auch den Login (auth.users).
--                                       Rückgabe: {"login_deleted": true|false}
--   public.daje_delete_account_ready()  gibt true zurück; daran erkennt die App, dass das Löschen bereitsteht.
--
-- Was mit wem passiert:
--   daje_progress      eigene Zeile                                  → gelöscht
--   daje_teachers      eigener Antrag                                → gelöscht
--   daje_lessons       eigene Klassensitzungen (teacher_id)          → gelöscht
--   daje_participants  Teilnehmende dieser Sitzungen (ohne Konto)    → gelöscht (gehören zur Sitzung der Lehrkraft)
--   daje_results       Ergebnisse dieser Teilnehmenden               → gelöscht
--   daje_admins        Administratorkonten werden NICHT gelöscht (Fehler 'admin_account'; Pflege per SQL)
--   auth.users         nur, wenn in keiner anderen Tabelle (public, ohne daje_*) eine Zeile mit user_id/id = Person steht
-- Lernende in Klassensitzungen haben kein Konto (Beitritt nur mit Namen); ihr Konto, falls vorhanden, ist davon getrennt.

begin;

-- Vorabprüfung: bricht mit verständlicher Meldung ab, wenn das Schema anders aussieht als angenommen.
do $$
declare
  need text[][] := array[
    ['daje_progress', 'user_id'],
    ['daje_teachers', 'user_id'],
    ['daje_admins', 'user_id'],
    ['daje_lessons', 'teacher_id'],
    ['daje_participants', 'lesson_id'],
    ['daje_results', 'participant_id']
  ];
  i int;
begin
  for i in 1 .. array_length(need, 1) loop
    if not exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = need[i][1] and column_name = need[i][2]
    ) then
      raise exception 'daje_konto_loeschen: Spalte %.% fehlt. Bitte die Funktion an das Schema anpassen (uebergabe/KONTO-LOESCHEN.md, Schritt 1).', need[i][1], need[i][2];
    end if;
  end loop;
end $$;

-- Eine ältere Fassung (ohne Rückgabewert) ersetzen; create or replace kann den Rückgabetyp nicht ändern.
drop function if exists public.daje_delete_account();

create function public.daje_delete_account()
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

  -- Klassensitzungen der Lehrkraft mit Teilnehmenden und Ergebnissen
  delete from public.daje_results res
   using public.daje_participants p, public.daje_lessons l
   where res.participant_id = p.id and p.lesson_id = l.id and l.teacher_id = v_uid;
  delete from public.daje_participants p
   using public.daje_lessons l
   where p.lesson_id = l.id and l.teacher_id = v_uid;
  delete from public.daje_lessons l where l.teacher_id = v_uid;

  -- Lernstand und Antrag als Lehrkraft
  delete from public.daje_progress where user_id = v_uid;
  delete from public.daje_teachers where user_id = v_uid;

  -- Nutzt eine andere App im selben Projekt (z. B. forza) diesen Login? Dann bleibt er bestehen.
  for r in
    select c.table_name, c.column_name
      from information_schema.columns c
      join information_schema.tables t on t.table_schema = c.table_schema and t.table_name = c.table_name
     where c.table_schema = 'public'
       and t.table_type = 'BASE TABLE'
       and c.table_name not like 'daje\_%'
       and c.data_type = 'uuid'
       and (c.column_name = 'user_id' or (c.table_name = 'profiles' and c.column_name = 'id'))
  loop
    execute format('select exists (select 1 from public.%I where %I = $1)', r.table_name, r.column_name)
      into v_used using v_uid;
    exit when v_used;
  end loop;

  if not v_used then
    delete from auth.users where id = v_uid;
  end if;

  return jsonb_build_object('login_deleted', not v_used);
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

commit;
