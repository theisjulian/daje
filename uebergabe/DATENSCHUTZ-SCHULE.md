# daje · Klassensitzungen: Informationen für Schulleitung und Datenschutzbeauftragte

Stand: 24.12.2026 (Build 15). Diese Seite beschreibt, **was die App heute tatsächlich tut**. Grundlage sind der Quelltext
(`portal/dist/aufgabe.js`, `konto.js`, `app.js`) und die Übergabe (`UEBERGABE-OPUS.md`, Abschnitt Backend).
Sie ist **keine Rechtsauskunft** und kein Vertrag. Punkte mit **zu klären** sind offen und müssen mit dem Anbieter
(theis, hallo@theisapps.de) bzw. rechtlich geklärt werden.

In der App steht eine Kurzfassung im Fenster „Für Schulleitung und Datenschutz“, auch **ohne Konto** erreichbar:
Startseite der Lehrkräfte (Karte „Klassensitzungen“), Fenster „Mit Klasse teilen“, „Klassensitzungen“ und
„Rechtliches und Quellen“ → „Datenschutz kurz erklärt“. Das Fenster hat „Drucken“ (ein Blatt zum Weitergeben).

## 1. Was ohne Klassensitzung passiert

- Üben, Arbeitsblätter/PDF, Beamer-Ansicht und der **Link ohne Anmeldung** übertragen keine Daten von Lernenden.
  Lernstand und Antworten bleiben im Speicher des Browsers auf dem Gerät.
- Ohne Konto ist die einzige Anfrage an den Server das Laden redaktioneller Korrekturen (ohne Personenbezug im Inhalt,
  höchstens alle 6 Stunden, ohne Cookies; `konto.js`, Build 13). Technisch wird dabei die IP-Adresse an Supabase übertragen.

## 1a. Auslieferung der App (Hosting)

- Die Web-App wird über **GitHub Pages** ausgeliefert (`.github/workflows/veroeffentlichen.yml`, `portal/dist/CNAME` =
  `daje.theisapps.de`). Wer daje oder den QR-Code einer Sitzung öffnet, überträgt dabei technisch seine **IP-Adresse**
  an GitHub; sie kann in den Server-Protokollen des Hosters stehen. Umfang und Speicherdauer bestimmt GitHub:
  **zu klären** (Unterlagen beim Hoster).
- In der iOS-App liegen die Dateien der App auf dem Gerät (`ios-app/`, Capacitor); das Laden der App selbst überträgt
  dort nichts.

## 2. Klassensitzung: welche Daten

| Wer | Daten | Quelle im Code |
|---|---|---|
| Lernende | ein **Name**, frei gewählt (höchstens 40 Zeichen; Vorname oder Spitzname genügt, Pseudonym möglich). Kein Konto, keine E-Mail. | `klPage`, `klJoin` |
| Lernende | je Übung: erledigt/begonnen, richtig von gesamt, Zahl der Versuche, Zeitpunkt | `klReport` |
| Lernende | je Frage: richtig/falsch und die **Eingabe** (Lücken, Sätze, Auswahl), gekürzt auf 300 Zeichen; je Lücke die falsche Eingabe (40 Zeichen) | `klReport` |
| Lernende | **nicht** übertragen: längere Texte aus offenen Aufgaben (Schreiben, Sprachmittlung) | `GRADED` in `portal.js` |
| Lernende | „zuletzt aktiv“, Meldung (✋), ggf. Sperre mit Grund durch die Lehrkraft | `klCheckOpen`, Übersicht |
| Lehrkraft | Konto: E-Mail-Adresse, Passwort (verschlüsselt), Vor- und Nachname; für die Freischaltung die Schule | `konto.js`, `app.js` (Datenschutz kurz erklärt) |
| Lernende (freiwillig, ohne Bezug zur Sitzung) | **Konto**: E-Mail-Adresse, Passwort (verschlüsselt), Name, Rolle, eine Kopie des Lernstands (Tabelle `daje_progress`), damit er auf allen Geräten gleich ist. Bei der Registrierung: „Unter 16: nur mit Einverständnis deiner Eltern.“ Lernstand und Konto lassen sich in der App löschen. Für Klassensitzungen ist **kein** Konto nötig. | `konto.js` |
| Sitzung | Titel (z. B. „9a · …“), Liste der Übungen, ggf. eigene Übungen der Lehrkraft, Code (10 Zeichen) | `klCreate` |

## 3. Wer sieht die Daten

- **In der App** nur die Lehrkraft, die die Sitzung angelegt hat (freigeschaltetes Konto; Zugriffsregeln in der
  Datenbank laut Übergabe: „nur die Lehrkraft (teacher_id)“).
- **Technisch** haben außerdem Zugriff: der Betreiber (theis) als Administrator der Datenbank (es gibt eine Admin-Rolle,
  z. B. für die Freischaltung von Lehrkräften und redaktionelle Korrekturen) und der Hoster Supabase.
- Lernende sehen nur sich selbst. Sie gelangen nur über Funktionen mit Code und geheimem Schlüssel an ihre Sitzung.
- **In der Beamer-Ansicht zeigt daje keine Namen** (Build 14): nur Klassenwerte je Übung und anonyme Fehlerstellen.
  daje weiß aber nicht, was projiziert wird: Die eigene Ansicht der Lehrkraft zeigt Namen und Werte je Person. Wird
  das Gerät (iPad, Laptop) **gespiegelt**, sieht die Klasse sie. Build 15: Nach „Beamer beenden“ bleiben Namen und
  Werte je Person zugeklappt, bis die Lehrkraft „Namen zeigen“ wählt; die Steuerung (Anhalten, Nachricht, Timer,
  Übung nachschieben, Fehler-Runde) geht ohne die Beamer-Ansicht zu verlassen.
- Die Einzelansicht einer Person (für Gespräche) zeigt keine anderen Namen und keine Werte der Klasse.

## 4. Wo und wie lange

- Speicherort: Supabase, Projekt in der Region eu-central-1 (Frankfurt) – laut Übergabe (`UEBERGABE-OPUS.md`, Backend).
- **Supabase als Auftragsverarbeiter** (Datenbank, Anmeldung, Server-Funktionen): Firmensitz von Supabase, Vertrag
  zur Auftragsverarbeitung und Grundlage für mögliche Übermittlungen in Drittländer sind im Repository nicht
  dokumentiert: **zu klären**. Ebenso, ob und wie lange Supabase Zugriffs-/API-Protokolle mit IP-Adressen speichert.
- Laufzeit: Eine Sitzung läuft 30 Tage (`expires_at`). **Löschung nach 30 Tagen vorgesehen (Löschlauf eingerichtet,
  Prüfung offen):** Ein täglicher Lauf (pg_cron, 03:17 UTC; `supabase/migrations/20261223_daje_sitzungen_loeschen.sql`)
  soll die Sitzung samt Teilnehmenden und Ergebnissen löschen. Dass der Lauf in der Datenbank wirklich aktiv ist, wurde
  nicht geprüft (kein Datenbankzugriff in den Prüfrunden). So steht es auch im Fenster der App.
- Die Lehrkraft kann eine Sitzung jederzeit beenden oder mit allen Ergebnissen löschen; Personen einzeln entfernen.
- Löscht eine Lehrkraft ihr Konto, werden ihre Sitzungen mitgelöscht (`20261222_daje_konto_loeschen.sql`).

## 4a. Rechte der Betroffenen (Auskunft, Berichtigung, Löschung)

- Lernende in Sitzungen haben kein Konto. Sie können ihre Sitzungsdaten in der App **nicht selbst** einsehen oder
  löschen (außer dem Lernstand auf dem eigenen Gerät). Der Weg führt über die Lehrkraft: Sie kann Namen ändern
  („Umbenennen“), Personen mit ihren Ergebnissen entfernen und die Sitzung löschen.
- Konten (Lehrkräfte, freiwillig Lernende): Lernstand exportieren, im Konto löschen, Konto löschen – in der App.
- Anfragen an den Anbieter: hallo@theisapps.de. **Zu klären:** ein fester Ablauf (wer antwortet, Fristen, Abstimmung
  Schule/Anbieter).

## 5. Was daje nicht tut

- Keine Werbung, keine Analyse- oder Tracking-Dienste, keine Cookies.
- Keine Noten, keine Rangliste, keine Leistungsdiagnose („Beobachtete Antworten dieser Sitzung“).
- Keine Weitergabe an KI-Dienste.

## 6. Zu klären (vor dem Einsatz an einer Schule)

- **Verantwortlichkeit:** Ist die Schule Verantwortliche und theis Auftragsverarbeiter? Wird ein Vertrag zur
  Auftragsverarbeitung (Art. 28 DSGVO) angeboten? (Entscheidung des Anbieters, nicht im Code.)
- **Freigabe durch die Schule:** In Bayern gelten für digitale Werkzeuge mit personenbezogenen Schülerdaten eigene
  Vorgaben (u. a. BayEUG Art. 85 und Ausführungsbestimmungen). Die genaue Fundstelle ist hier **nicht geprüft**;
  bitte rechtlich bzw. beim behördlichen Datenschutzbeauftragten klären.
- **Verzeichnis der Verarbeitungstätigkeiten** der Schule: Eintrag durch die Schule.
- **Technische und organisatorische Maßnahmen** der Hoster (Supabase, GitHub): Unterlagen beim Anbieter anfragen.
- **Hosting der App über GitHub Pages:** IP-Adressen in Server-Protokollen; Umfang, Speicherdauer, Übermittlung.
- **Supabase:** Firmensitz, Vertrag zur Auftragsverarbeitung, Übermittlungsgrundlage, Protokolle.
- **Löschlauf:** Prüfen, ob der pg_cron-Lauf aktiv ist (Datenbank, nur durch den Eigentümer).
- Ob der Sitzungscode verwechselbare Zeichen (l/1, o/0) meidet, ist offen.

## 7. Empfehlungen für Lehrkräfte (ohne Rechtsverbindlichkeit)

- Vorher klären, ob die Schule daje für Klassensitzungen freigegeben hat (Hinweis steht im Fenster „Mit Klasse teilen“).
- Lernende nur Vorname + Initial oder ein vereinbartes Kürzel eingeben lassen.
- Ohne Freigabe: Link ohne Anmeldung oder Arbeitsblatt nutzen (keine Daten bei daje).
- Sitzung nach der Besprechung löschen, wenn die Ergebnisse nicht mehr gebraucht werden.
