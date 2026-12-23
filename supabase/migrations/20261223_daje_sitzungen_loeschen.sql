-- daje: Klassensitzungen nach Ablauf (30 Tage) samt Teilnehmenden und Ergebnissen automatisch löschen.
-- daje_participants und daje_results hängen per ON DELETE CASCADE an daje_lessons.
create extension if not exists pg_cron;

create or replace function public.daje_sitzungen_aufraeumen()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare n integer;
begin
  delete from public.daje_lessons where expires_at < now();
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke all on function public.daje_sitzungen_aufraeumen() from public, anon, authenticated;

-- täglich um 03:17 UTC
select cron.schedule('daje-sitzungen-aufraeumen', '17 3 * * *', $$select public.daje_sitzungen_aufraeumen()$$);
