# Konto löschen: einspielen, freischalten, testen

Stand 22.12.2026. Pflicht für den App Store (Apple Guideline 5.1.1(v): Konto in der App löschbar) und DSGVO Art. 17.

## Was schon gebaut ist

- **App** (`portal/dist/konto.js`): Konto-Dialog → ganz unten „Konto löschen“ → eigene Bestätigungsseite mit
  - Liste, was gelöscht wird (Name, E-Mail, Passwort, Lernstand im Konto; bei Lehrkräften Klassensitzungen mit Ergebnissen und Antrag),
  - Wahl „Lernstand auf diesem Gerät: behalten / auch hier löschen“,
  - Eingabe der eigenen E-Mail-Adresse (erst dann wird „Konto endgültig löschen“ aktiv),
  - danach Abmelden, lokale Kontoverknüpfung entfernen (`daje-sync-v1`, `daje-auth-v1`, `daje-auth-kurz`), Seite „Konto gelöscht“.
  - Administratorkonten sehen den Knopf nicht (Löschen per SQL).
- **Datenbank** (`supabase/migrations/20261222_daje_konto_loeschen.sql`, **noch nicht eingespielt**):
  `daje_delete_account()` (SECURITY DEFINER, nur für angemeldete Konten) und `daje_delete_account_ready()`.
- **Sperre, solange die Migration fehlt:** `ACCOUNT_DELETE_READY = false` in `konto.js`. Die App fragt nach der Anmeldung
  einmal `daje_delete_account_ready()` ab. Antwortet die Datenbank nicht mit `true`, gibt es **keinen** Löschknopf, sondern
  den Hinweis „Konto löschen lassen: hallo@theisapps.de“ (funktionierender Weg, kein toter Knopf).

## Achtung: ältere Fassung in der Datenbank?

`UEBERGABE-OPUS.md` (Abschnitt 6z) beschreibt eine schon früher direkt in Supabase angelegte `daje_delete_account()` mit
Sonderregel für die Fitness-App „forza“ (Login bleibt, wenn forza ihn nutzt). Im Repo lag dazu kein SQL. Die neue Migration
ersetzt diese Fassung (`drop function … ; create function …`). Deshalb vorher Schritt 1.

## Schritt 1: Vorabprüfung (SQL-Editor in Supabase, nur lesen)

```sql
-- Gibt es schon eine Fassung? Dann den Text sichern und mit der Migration vergleichen.
select pg_get_functiondef('public.daje_delete_account'::regproc);

-- Spalten, auf die sich die Migration verlässt
select table_name, column_name from information_schema.columns
 where table_schema = 'public'
   and (table_name, column_name) in (('daje_progress','user_id'),('daje_teachers','user_id'),('daje_admins','user_id'),
        ('daje_lessons','teacher_id'),('daje_participants','lesson_id'),('daje_results','participant_id'));
-- erwartet: 6 Zeilen. Fehlt eine, bricht die Migration mit Hinweis ab und ändert nichts.

-- Welche forza-Tabellen würden den Login „festhalten“? (alles in public außer daje_*, Spalte user_id bzw. profiles.id)
select c.table_name, c.column_name from information_schema.columns c
  join information_schema.tables t using (table_schema, table_name)
 where c.table_schema = 'public' and t.table_type = 'BASE TABLE' and c.table_name not like 'daje\_%'
   and c.data_type = 'uuid' and (c.column_name = 'user_id' or (c.table_name = 'profiles' and c.column_name = 'id'));

-- Legt forza für JEDES neue Konto automatisch eine profiles-Zeile an (Trigger auf auth.users)?
select tgname, pg_get_triggerdef(oid) from pg_trigger where tgrelid = 'auth.users'::regclass and not tgisinternal;
```

Wenn ein Trigger für jedes neue Konto eine `profiles`-Zeile anlegt, würde der Login nie gelöscht. Dann in der Migration
die Bedingung `or (c.table_name = 'profiles' and c.column_name = 'id')` streichen oder durch die echte forza-Regel aus
der alten Fassung ersetzen. Die App meldet in diesem Fall ehrlich: „Deine Anmeldedaten bleiben bestehen, weil du sie
auch für eine andere App von theis nutzt.“

## Schritt 2: Migration einspielen

Supabase → SQL Editor → Inhalt von `supabase/migrations/20261222_daje_konto_loeschen.sql` einfügen → Run
(oder `supabase db push` / MCP `apply_migration` mit Name `daje_konto_loeschen`). Läuft in einer Transaktion.

## Schritt 3: freischalten

Nichts nötig: Die App erkennt die Funktion selbst (`daje_delete_account_ready()`). Wer den Knopf ohne Abfrage zeigen
möchte: in `portal/dist/konto.js` `const ACCOUNT_DELETE_READY = true;` setzen (nur nach Schritt 2!).

## Schritt 4: testen (mit Wegwerf-Konten, nie mit echten)

1. Lernende: neues Konto anlegen, zwei Übungen lösen, warten bis „gespeichert“. Konto → Konto löschen → falsche E-Mail
   eingeben (Knopf bleibt grau) → richtige E-Mail → „Behalten“ → löschen. Erwartet: Seite „Konto gelöscht“, abgemeldet,
   Lernstand im Browser noch da.
   ```sql
   select count(*) from auth.users where email = '<test-adresse>';                      -- 0
   select count(*) from public.daje_progress where user_id = '<uuid>';                  -- 0
   ```
2. Lehrkraft: Konto anlegen, per SQL freischalten (`update daje_teachers set status = 'approved' …`), Klassensitzung
   anlegen, mit zweitem Gerät beitreten und eine Aufgabe abgeben. Konto löschen mit „Auch hier löschen“. Erwartet:
   `daje_lessons`, `daje_participants`, `daje_results` dieser Sitzung leer, `daje_teachers`-Zeile weg, Browser leer.
3. Administrator: kein Löschknopf; direkter Aufruf `select daje_delete_account();` als Admin → Fehler `admin_account`.
4. Nicht angemeldet: `POST /rest/v1/rpc/daje_delete_account` nur mit dem öffentlichen Schlüssel → 401/403 (kein Recht für `anon`).
5. forza-Konto (falls vorhanden): Login bleibt, App zeigt den Hinweis zu den bleibenden Anmeldedaten.

## Für App Store Connect

- Account deletion: „In der App: Konto → Konto löschen“. Datenschutz-URL: `https://theisapps.de/datenschutz`.
- Impressum: in der App unter Rechtliches (Fußzeile, Einstellungen → Rechtliches). Die genaue Impressum-Adresse fehlt noch
  im Code (`LEGAL.impressum` in `portal/dist/app.js` zeigt bisher auf `https://theisapps.de`).
