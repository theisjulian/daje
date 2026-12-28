# Konto löschen: einspielen, freischalten, testen

Stand 22.12.2026. Pflicht für den App Store (Apple Guideline 5.1.1(v): Konto in der App löschbar) und DSGVO Art. 17.

## Was schon gebaut ist

- **App** (`portal/dist/konto.js`): Konto-Dialog → ganz unten „Konto löschen“ → eigene Bestätigungsseite mit
  - Liste, was gelöscht wird (Name, E-Mail, Passwort, Lernstand im Konto; bei Lehrkräften Klassensitzungen mit Ergebnissen und Antrag),
  - Wahl „Lernstand auf diesem Gerät: behalten / auch hier löschen“,
  - Eingabe der eigenen E-Mail-Adresse (erst dann wird „Konto endgültig löschen“ aktiv),
  - danach Abmelden, lokale Kontoverknüpfung entfernen (`daje-sync-v1`, `daje-auth-v1`, `daje-auth-kurz`), Seite „Konto gelöscht“.
  - Administratorkonten sehen den Knopf nicht (Löschen per SQL).
- **Datenbank** (`supabase/migrations/20261228_daje_konto_loeschen.sql`, eingespielt am 28.12.2026):
  `daje_delete_account()` (SECURITY DEFINER, nur für angemeldete Konten) und `daje_delete_account_ready()`.
- **Sperre, solange die Migration fehlt:** `ACCOUNT_DELETE_READY = false` in `konto.js`. Die App fragt nach der Anmeldung
  einmal `daje_delete_account_ready()` ab. Antwortet die Datenbank nicht mit `true`, gibt es **keinen** Löschknopf, sondern
  den Hinweis „Konto löschen lassen: hallo@theisapps.de“ (funktionierender Weg, kein toter Knopf).

## Eingespielt am 28.12.2026

Migration `daje_konto_loeschen` (Datei `supabase/migrations/20261228_daje_konto_loeschen.sql`). Vorher gab es seit 01.11.2026 eine Fassung ohne
`daje_delete_account_ready()`; deshalb zeigte die App nur die E-Mail-Adresse. Alte Fassung und Entwurf vom 22.12. übersahen `orario_store`
(Spalte `owner`): Beim Löschen des Logins wären diese Daten per Kaskade mitgegangen. Jetzt bleibt der Login, sobald irgendeine Tabelle außerhalb
von `auth` und `daje_*` mit Fremdschlüssel auf `auth.users` eine Zeile der Person hat. Neue Tabellen anderer Apps brauchen dafür einen solchen Fremdschlüssel.

Geprüft mit fünf erfundenen Konten in einer zurückgerollten Transaktion: Lernende und Lehrkraft (samt Sitzung, Teilnehmenden, Ergebnissen) ganz gelöscht;
Konto mit orario- bzw. Fitness-Daten behält Login und diese Daten, Name und Rolle werden entfernt; Admin → `admin_account`; ohne Anmeldung → Fehler;
`anon` ohne Ausführungsrecht; übriger Bestand unverändert. Oberfläche mit nachgebildetem Server geprüft (alle drei Abläufe).

Offen: einmal mit einem echten Wegwerf-Konto auf dem Gerät durchspielen (Registrieren → üben → Konto löschen → Anmelden schlägt fehl).

Löschlauf für Klassensitzungen (`daje-sitzungen-aufraeumen`): 24.–28.12.2026 täglich erfolgreich gelaufen, keine abgelaufenen Sitzungen vorhanden.

## Für App Store Connect

- Account deletion: „In der App: Konto → Konto löschen“. Datenschutz-URL: `https://theisapps.de/datenschutz.html`.
- Impressum: in der App unter Rechtliches (Fußzeile, Einstellungen → Rechtliches). Die genaue Impressum-Adresse fehlt noch
  im Code (`LEGAL.impressum` in `portal/dist/app.js` zeigt bisher auf `https://theisapps.de`).
