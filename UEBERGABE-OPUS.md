# daje · Übergabe an den nächsten Chat (Stand 26.10.2026)

> **Dieses Repository ist öffentlich.** Briefe, Rechtliches, Verträge, Datenschutz-Abstimmung und Organisatorisches gehören **nie** hierher,
> sondern in das private Repository `theisjulian/theis-quelle`, Ordner `daje/` (Entscheidung vom 29.12.2026). Nicht nach `theisjulian/app`: daraus wird die Website gebaut.

Dieses Dokument ersetzt für den Einstieg `START-HIER.md` und die älteren Dateien unter `uebergabe/01–07` (die noch den alten Namen „ripassà“ und frühere Stände enthalten). Neuere Entscheidungen: `uebergabe/08-ENTSCHEIDUNGEN.md`.

## 1. Was ist daje?

Buildlose Browser-Anwendung für Lehrkräfte und Lernende (viel iPad/iPhone) von Julian Theis (Marke „theis“, Lehrer für Englisch/Italienisch, OVMG München):
- **Hörverstehen**: Katalog von Hörübungen (Audio, YouTube-Einbettung, Film-Karte, Weblink-Karte, Browser-Sprachausgabe) mit Aufgaben (7 Typen), Korrektur mit Erklärungen, Transkript-Hilfe, Lehrkräfteansicht (Aufgabenblatt/Lösungsschlüssel als A4/PDF/Word, QR-Code, Einbett-Link).
- **Wortschatz**: Lehrbuch-Listen (Primo anno und 2,; Lernjahr folgt) nach Buch → Unità/Lezione/Seiten wählbar; Üben (Karten, Schreiben, Zuordnen, Definitionen, Bildimpulse), Spaced Repetition, Druck/Word-Dokumente, Verbentrainer (5 Zeiten, regelmäßig + unregelmäßig).
- Lernprofile lokal im Browser (Export/Import), 12 Farbwelten, wählbare Schriften, UI-Sprachen DE/IT/EN/FR + einfache Formen (IT/EN/FR).
- Repo: `https://github.com/theisjulian/daje` (nur dorthin pushen). Veröffentlichung: GitHub Pages über `.github/workflows/veroeffentlichen.yml` (bündelt den Grundstock, lädt `portal/dist` hoch). Geplante Adresse `daje.theisapps.de`; aktuell `theisjulian.github.io/daje/`.

## 2. Verbindliche Regeln des Auftraggebers (nicht verletzen)

- Push nur nach `theisjulian/daje`. API-Schlüssel nie in Chat oder Repo (nur `werkzeuge/schluessel.env`, gitignored).
- **Keine Liedtexte, Arbeitsblätter, Filmdialoge im öffentlichen Repo.** Liedtext-Lückentexte nur als privater Import durch die Lehrkraft.
- Marke immer klein „theis“; theis-Logo unten (Fußzeile/Seitenleiste), nie angeschnitten; Copyright-Zeile „© 2026“ + Logo. Keine Knöpfe für nicht existierende Funktionen (z. B. Konto).
- iPad/iPhone zuerst; Karten mit wenig Text; volle Bildschirmbreite; Schriftknöpfe zeigen ihre Schrift als Vorschau.
- Updates dürfen nie Nutzerdaten verlieren (localStorage-Schlüssel behalten ihre alten Namen `ripassa-*` **absichtlich**).
- Erfundene Namen nur in Demos. DE→IT-Übersetzungstests unerwünscht. Nicht mit Funktionen überladen – bei Überladung „Stopp“ sagen.
- **Audios NIEMALS mit KI erzeugen, nur authentisches Material** (echte Aufnahmen, die genutzt oder verlinkt werden dürfen). Verbindlich, 29.12.2026. Hörübungen kennen keine Computerstimme mehr (Editor, CILS); alte eigene Übungen mit `media.type: speech` bleiben lesbar. Die Gerätestimme bleibt nur als Aussprachehilfe bei Wörtern, Verben und Zahlen (vom Auftraggeber am 29.12.2026 bestätigt).
- Inhalte: nichts erfinden; Quellen nennen; Herkunft/Prüfhinweise nie in den sichtbaren Transkripttext.
- Lehrwerk-Importe: jedes Wort muss dem richtigen Kapitel/der richtigen Seite zugeordnet sein; bei Zweifel Scan erneut lesen.
- Commits enden mit `Co-Authored-By: Claude … <noreply@anthropic.com>` und `Claude-Session: …`.

## 3. Aufbau des Quellcodes

```
portal/dist/            ← die gesamte App (statisch, kein Build). Nur <script defer> in index.html; Reihenfolge zählt,
                          spätere Dateien überschreiben Funktionen früherer (z. B. printTeaching in dialog.js).
  index.html            Einstieg, Skriptreihenfolge; eine Stildatei app.css
  data.js features.js app.js      Lernlogik Wortschatz (Karten/Schreiben/Zuordnen), Sitzung, Fortschritt
  grading.js            Antwortbewertung (Artikel-/Akzent-/Tippfehler-Toleranz, Synonyme)
  content-contract.js   Paketschema 1.0–1.2 + validatePackage (entfernt unbekannte Felder!)
  portal.js views.js    Hörverstehen: Katalog, Übungsseite, Lehrkräfteansicht, Profil/Backup
  hoerblatt.js docs.js dialog.js   Druck/Word: Aufgabenblatt, Vokabeldokument, Dokumentdialog (Vorschau + Anpassen)
  wortschatz.js         Wortschatz-Hub (Buchcover-Kacheln, Lektions-/Seitenwahl, Auswahl)
  verlauf.js            Browserverlauf (Zurück-Taste/Wischgeste, ?seite=, ?buch=, ?hoeren=); zuletzt geladen, umhüllt nav/openListening/renderSession
  aufgabe.js            Klassenlink: Sitzung (Supabase, ?k=code) mit Namen und Übersicht; ohne Konto Link ?aufgabe=<base64 {t,i}> (alte Links gehen weiter)
  konto.js              Optionales Konto (Supabase): Login, Lernstand-Sync, Admin-Bearbeiten (daje_overrides), Stärken/Schwächen
  verbs.js              Verbmaschine (VB_DATA [inf, de, gruppe, klasse, overrides] → vbBuild)
  studio.js             Redaktion „Eigene Übungen“: anlegen/bearbeiten (Entwurf in draft, gültiges Paket in payload), Teilen per ?eigene=<z|j+base64url> (deflate-raw), empfangene Pakete in daje-geteilt-v1
  shell.js extras2.js catalog.js instr.js publish.js qr.js   Navigation (Markenzeichen DAJE_MARK), Titelbildsuche/JSON-Bearbeitung, Live stellen (GitHub, nur Betreiber), QR, Anweisungstexte
  beamer.js             Lehrkraft am Beamer (Build 36, nach gate.js): Vergleichen, Mappe als Stundenfolge, Leiste mit „…“, Wortschatz-Karten
  i18n.js i18n-rows.js i18n-simple.js   UI-Texte (Zeilen [de,it,en,fr,it-simple]); *-simple.js für EN/FR einfach
  listening-data.js review-data.js stock-data.js listening-extra.js   Inhalte (Seeds; stock-data.js GENERIERT)
  app.css               Gestaltung, zusammengeführt aus den früheren 10 Dateien (Abschnittsköpfe zeigen die Herkunft); Reihenfolge zählt
  assets/ examples/ imports/(KI-Kommandodatei.md v2.0, KI-Wortschatz.md v1.0)  ki.js (KI-Antwort → Paket, Belegprüfung)
portal/tests/           npm test (ki, speech, content, grading, progress, verbs, cils) + e2e.test.cjs (Playwright, 39 Prüfungen)
grundstock/listening/   25 Lied-/Film-Pakete (GENERIERT aus werkzeuge/hoeren)
grundstock/vocabulary/  60 Wortschatzpakete (GENERIERT aus werkzeuge/ecco*/…)
inhalte/                die 15 älteren Hörpakete im Original (Seeds liegen in listening-data/review-data)
werkzeuge/              Automatisierung (siehe 4)
uebergabe/              ältere Doku 01–07, neu: 08-ENTSCHEIDUNGEN.md
```

Daten-/Speicherschlüssel: `ripassa-ui-language-v1`, `ripassa-doc-v1`, `ripassa-editor-v1`, Lernstand-Schlüssel `ripassa-lernstand-…`; neu: `daje-hausaufgabe-v1` (Entwurf Lehrkraft), `daje-aufgaben-v1` (erhaltene Hausaufgaben), `daje-geteilt-v1` (geteilte eigene Übungen), `daje-fokus-v1`, `daje-lehrkraft-ok`. Profile liegen in localStorage (je Adresse getrennt!).

## 4. Automatisierung der Inhalte (Prozesse – hier soll Opus ansetzen)

| Prozess | Eingabe | Werkzeug | Ausgabe |
|---|---|---|---|
| Lehrbuch-Wortschatz | Scan-PDF (nur bei Julian) → **manuell abgetippte** `werkzeuge/ecco1|2/lista-*.txt`, `related-*.txt` (E/F/L-Spalte), `defs-*.txt` (Erklärung+Beispiel) | `python3 werkzeuge/ecco_import.py` | `grundstock/vocabulary/*.json` |
| Hörpakete Lieder/Filme | entfernt (26.10.2026, siehe 6f); neue nur über Redaktion/`ki_grundstock.py` | – | `grundstock/listening/*.json` |
| Erweiterung alter Pakete | `werkzeuge/hoeren/alt.py` | `python3 werkzeuge/hoeren/alt.py` | `portal/dist/listening-extra.js` |
| Bündeln/Validieren | alle `grundstock/**` | `node werkzeuge/bundle_stock.cjs` | `portal/dist/stock-data.js` (committet; CI bündelt erneut) |
| KI-Erzeugung Hören | `videos.csv` + Transkripte | `ki_grundstock.py transkripte/hoeren/chat/einlesen/uebernehmen` (Claude, OpenAI, Gemini oder Chat ohne Schlüssel; nutzt `ki_paket.cjs` → `ki.js`) | Entwürfe + BERICHT.csv → prüfen → übernehmen → bündeln |
| KI-Erzeugung alt | `woerter.csv`, `suchthemen.csv` | `gemini_grundstock.py` (Videoanalyse, überlastungsanfällig; noch für Suche und Wortschatz) | Pakete → bündeln |
| Qualitätsprüfung | `grundstock/` | `python3 werkzeuge/qualitaet.py [--ipa]` | Befundliste (Exit 1 bei harten Fehlern) |
| Tests | – | `cd portal && npm test; node tests/e2e.test.cjs` (Server: `python3 -m http.server 8765` in `portal/dist`) | – |

**Grammatikübungen (seit Build 59):** einzige Quelle ist `grundstock/grammar/<id>.json`. `grammatik.py` legt nur noch neue Übungen an, die Textdateien unter `werkzeuge/grammatik/` sind für vorhandene Übungen überholt.

Reihenfolge nach Inhaltsänderung: Generator → `bundle_stock.cjs` → Tests → Commit (generierte Dateien mit committen).

### Schwächen der Automatisierung (Prüfauftrag)
1. Generierte `stock-data.js` (43.000 Zeilen) liegt im Git; Doppelpflege Generator/Ausgabe. Idee: nur Quellen committen, CI generiert, oder Pakete als JSON nachladen (Ladezeit, Offline!).
2. ~~CI führt keine Tests~~ **erledigt (26.10.2026):** Job `pruefen` läuft bei jedem Push/PR: Generatoren neu ausführen → `bundle_stock.cjs` (bricht bei ungültigem Paket ab) → Abgleich, ob generierte Dateien committet sind → `qualitaet.py` → `npm test` → e2e. Veröffentlicht wird nur von `main` und nur, wenn alles grün ist.
3. Hörpakete entstehen aus Python-Quelltext (`Q`-Helfer). Es gibt kein Format „Aufgabe schreiben, ohne Python zu können“. Überlegen: YAML/Markdown-Quelle + Prüfer.
4. Lehrwerk-Import ist manuelle Abschrift aus Scans. OCR + Gegenprüfung (Seitenzuordnung!) automatisieren; Kapitelzuordnung muss exakt sein.
5. KI-Pipeline (Gemini) ist gebaut, aber nie gelaufen; Schlüssel liegt bei Julian. Ablauf, Prompt-Qualität (10–20 Aufgaben in Blöcken, Typenmix, Transkript-Treue) und Validierung gegen `qualitaet.py` testen.
6. Aufgabenqualität: Die 25 Lied-/Film-Pakete wurden **ohne Zugriff auf Audio/Video** geschrieben (nur Fakten/Allgemeinwissen). Echte Hör-Aufgaben brauchen Transkript (privater Import) → Pipeline „Transkript → Aufgaben → Prüfung“ bauen.
7. `qualitaet.py` findet: bei 74 Einzelauswahl-Aufgaben ist die richtige Option die längste (Test-Trick), 167 Wörter ohne Beispielsatz (v. a. Redemittel/Arbeitsaufträge).
8. `MANIFEST-SHA256.json`, `PRUEFPROTOKOLL.txt`, `SOURCE-SNAPSHOT.json`, `provenance.json` stammen vom alten Paket und sind veraltet (nicht mehr generiert). **Aktualisiert (22.11.2026):** `pruefen.py` führt alle Node-Tests wie `npm test` aus (optional `--browser`), `INHALTSINVENTAR.json` passt wieder zu `inhalte/` (die drei 2026 entfernten Demos gestrichen) und wird von `uebergabe/validate-inventory.cjs` gegen den Ordner abgeglichen.
9. Erklärungen/Beispielsätze der Wortschatzpakete sind eigene KI-Formulierungen (kein Buchtext), fachlich nicht von einer Lehrkraft geprüft; `reviewNotes` sagen das.

## 5. Stand der Inhalte
- Hören: 25 Lied-/Film-Pakete (50 Special, American Pie, C’è ancora domani, Don’t Look Back in Anger, Don’t Look Up, Fairytale of New York, I Want It That Way, La vita è bella, Lay All Your Love On Me, Perfetti sconosciuti, Stan, Tu si a fine do’ munno) in Stufen; 15 ältere Pakete mit Transkript (davon 12 erweitert; Rai-Paket entfernt). Katalog zeigt 42.
- Wortschatz: Primo anno und 2 vollständig (Wortliste), Anhang A (Alphabet-Redemittel, Arbeitsaufträge, **Zahlen 0–2 Mrd., Ordnungszahlen, Wochentage, Monate**). Feld `contrast` = „Unterscheide“-Kasten, `related` = E/F/L-Verwandte, `definition`/`example` eigene Texte.
- Verben: ~80 Verben; Abgleich mit Scan Lernjahr 2 S. 186–191 und 194–195 erfolgt; **S. 188–189, 192–193, 196–197 nicht gesichtet**.
- Medientyp `link` (BBC/NPR/TED) vorhanden, aber noch ohne Paket.

## 6. Letzte Änderungen (diese Sitzung)
Cover-Kacheln; 50 Special nur Lied; alte Pakete 11–24 Aufgaben; Rai entfernt; Erklärungen für alle Wörter; Umbenennung in daje (Icon C = Ohr); Hörseiten mobil neu (`mobile.css`, heute Abschnitt in `app.css`); iOS-Druckfehler (nur 1 Seite) behoben: `do-print` hält `printing-teaching` bis `afterprint`; Seitenumbruchberechnung (`dlgPaginate`) korrigiert; Dokumentdialog mit großer echter Vorschau, Design als Chips, „Anpassen“-Blatt; Unterscheide-Kästen; EN/FR einfach; Qualitätsskript; fachliche Überarbeitung aller Hörpakete (`werkzeuge/hoeren/review.py`).

## 6a. Analyse und Überarbeitung (26.10.2026, Opus)
Geprüft auf iPhone (320/390 px), iPad (820/1024 px) und Desktop (1440 px), Rolle Lernende und Lehrkräfte.
Behoben:
- **Lernende sahen Redaktionsvermerke** in 55 Erklärungen („laut übermittelter Mitschrift …“, „Audioabgleich offen“, „laut Gemini“). An der Quelle umformuliert (`review-data.js`, `inhalte/*.json`); Prüfstatus steht weiter in `reviewNotes` (nur Lehrkräfte). Drei Ausschnitte (Rom, Italien kennenlernen, Vita in Italia) starten/enden jetzt im Player.
- „Arbeitsfassung“ (Hinweisleiste, Karten-Etikett, Filter, „Nicht am Audio geprüft“) und der Redaktionszugang nur noch für Lehrkräfte. Leere Karten („keine Wortliste“, „kein Transkript“) werden Lernenden nicht gezeigt.
- Lehrkräfte-Start am Handy rechts abgeschnitten (Grid ohne `minmax(0,1fr)`); Überschrift am Desktop ausgewogen umbrochen.
- 320 px: Fortschritt-Kacheln und Lerntipps-Schritte liefen über.
- Meldung nach der Korrektur lag über dem Prüfknopf → am Handy oben; Text „x von y richtig“.
- „Mehr“-Blatt ohne Lücken im Raster.
- **Zurück-Taste/Wischgeste** verließ die App → `verlauf.js`; Ansichten sind direkt verlinkbar (`?seite=fortschritt`, `?seite=vokabeln&buch=…`).
Bewusst nicht geändert: Reihenfolge im Buch (Anhang A zuerst) folgt der Wortliste (S. 161 ff.).
Weitere Ideen: Dialoge (Übungsauswahl, Darstellung) beim Zurückwischen nur schließen; Startseite für neue Nutzer ohne „0/0/0“-Kacheln; CSS-Schichten (10 Dateien, spätere überschreiben frühere) zusammenführen.

## 6b. Neues Erscheinungsbild (26.10.2026)
- **Farbwelt „daje“** (Abschnitte themes.css/skins.css in app.css, Standard für neue Nutzer; gespeicherte Wahl bleibt): warmes Papier `#f6f2ea`, Tinte `#1c1a17`, Indigo `#2b3bb5` für Aktionen, Tomatenrot `#c7361d` (accent2) für Marke, Fortschritt, Hervorhebung; flache Karten ohne Glas/Unschärfe; Dunkelmodus. Kontraste ≥ 4,7:1.
- **Hör-Cover** (portal.js `generatedCoverHTML`): typografische Titelbilder, Farbe nach Sprache (IT rot, EN blau, FR türkis), Art (Lied/Film/Video/Audio/Dialog). Seit 6m wieder mit Video-Titelbildern (siehe dort).
- **Startseite Lernende**: Tagesziel-Ring, „Weitermachen/Zum Einstieg“, drei Schnellzugriffe, „Für dich“ als waagerechte Leiste am Handy; Zähler erst, wenn es etwas zu zählen gibt.
- Zurückwischen schließt geöffnete Dialoge/Blätter, ohne die Seite zu wechseln.

## 6c. Ausbau (26.10.2026, zweite Runde)
- **Fokus-Modus**: eine Aufgabe pro Bildschirm (Standard < 900 px), Weiter/Zurück, Abschnittsetikett aus Präfix („Prima dell’ascolto: …“), Hinweis auf offene Aufgaben.
- **Hausaufgabe** (aufgabe.js), **Eigene Übungen** (studio.js) mit Teilen per Link ohne Server.
- **Lernserie** (features.js `learningStreak`), Lob bei Tagesziel und „Alles richtig“.
- **Icon**: das ursprüngliche Ohr-Icon bleibt (Wunsch des Auftraggebers); klein neben dem Namen in der Kopfzeile; PNG 180/512 daraus erzeugt, manifest.webmanifest (display „browser“, damit der Lernstand nicht in einen getrennten Homescreen-Speicher wandert).
- **Darstellung**: 5 Farbwelten (daje, heft, graphit, wald, tag), 3 Schriften (Standard, Atkinson, Lora); alte Wahl wird abgebildet (app.js `RETIRED_SKINS`).
- **Bedienung**: Wörter nachschlagen über alle Listen; Lehrkräfte-Ansicht fragt einmal nach (Lösungen sichtbar); „Eigene Übungen“ in der Navigation für Lehrkräfte; iOS-Eingabezoom verhindert.
- **CSS**: 10 Dateien → app.css, Regeln entfernter Farbwelten/Schriften gestrichen; Pixelvergleich aller Ansichten vorher/nachher.
- Redaktion (Lehrkräfte) bewusst nur auf Deutsch; Lernenden-Texte in IT/EN/FR übersetzt.
- e2e: 25 Prüfungen (Fokus-Modus, Hausaufgabe, Redaktion neu).

## 6d. Druck (26.10.2026)
- Aufgabenblatt: Abschnittsüberschriften aus den Präfixen, kurze Antworten zweispaltig, Link-Kasten mit QR rechts, Seitenzahlen und „daje · theis“ im Seitenrand (@page hb, Chrome; Safari ignoriert es), Quellenangabe ohne interne Prüfvermerke.
- Lösungen: Kurzantworten zeigen jetzt die Lösung (vorher leer).
- Neu: „Kurzer Schlüssel“ (eine Tabellenzeile pro Aufgabe, Punkte, Summe), meist eine Seite.
- Wortlisten: Seitenaufteilung exakt (267 mm Druckhöhe), gleiche Schriftgröße/Zeilenhöhe in Vorschau und Druck; vorher Überlauf bzw. halbleere Seiten.
- Prüfskripte zum Nachbauen: Playwright `page.pdf()` nach `printTeaching(0|1|2)` bzw. `openVocabDoc(id)`, Klasse `printing-teaching` setzen, `emulateMedia({media:'print'})`.

## 6e. KI-Workflow (26.10.2026)
- Icon: Ohr-Zeichnung unverändert, Hintergrund Fuchsia (#f565c0 → #c8288f); Akzent der Farbwelt daje #b8237f.
- KI-Kommandodatei v2.0: eine Datei für Gemini, ChatGPT, Claude; Transkript ist Pflichtgrundlage; die KI liefert nur Inhalte (title, description, questions, vocabulary, teacherNotes, reviewNotes), Technik ergänzt `ki.js`. Jede Aufgabe trägt `evidence` (wörtliches Zitat), das automatisch gegen das Transkript geprüft wird. Gemini-Folgeprompt entfällt. Schemaerweiterungen: neues Feld erst in content-contract.js, dann Kommandodatei Abschnitt 3/4 und `ki.js` anpassen; unbekannte Felder werden ignoriert, Wünsche der KI landen als SCHEMAWUNSCH in reviewNotes.
- Redaktion: „Hörübung mit KI erstellen“ in 3 Schritten (Link + Transkript → Auftrag kopieren → Antwort einfügen); Entwurf bleibt bei Neuladen erhalten (`daje-ki-entwurf-v1`); Ergebnis sofort als eigene Übung mit Teilen-Link/QR.
- Grundstock: `werkzeuge/ki_grundstock.py` (siehe GRUNDSTOCK-ANLEITUNG.md). Lieder/Filme: Transkript und Belege werden nicht gespeichert. Tests: `tests/ki.test.cjs`.

## 6f. Inhalte bereinigt, Unterrichtsplan mehrsprachig (26.10.2026)
- Alle 25 Lied-/Film-Pakete (American Pie, Stan, 50 Special …) und die zwei Pakete ohne Transkript (Kuba, Klimawandel) entfernt: Aufgaben waren ohne Hörtext erzeugt und nicht belegbar. Generatoren `werkzeuge/hoeren/{build,en1,en2,en3,it1,it2,review}.py` gelöscht (Git-Historie). Neue Lied-/Filmübungen nur über die Redaktion mit Transkript (KI-Schnellweg) oder von Hand.
- Verbleibend 12 Hörübungen, jede Aufgabe am Transkript geprüft.
- Unterrichtsplan und Kurzbeschreibung: deutscher Grundtext + Übersetzungen in `werkzeuge/hoeren/notizen.py` → `UI_ROWS_CONTENT` in listening-extra.js, von i18n.js wie UI-Zeilen übersetzt. Neue Übung = neuer Eintrag in notizen.py (assert prüft Vollständigkeit).
- Fehler behoben: unveränderte Redaktionsfassungen (Zeitstempel `SEED_STAMP`) verdeckten Zusatzaufgaben und Unterrichtsplan; entfernte Vorlagen werden aus dem Redaktionsspeicher gelöscht, bearbeitete Fassungen bleiben.

## 6g. Druck, Wortschatz mit KI, Einreichen (26.10.2026)
- Hörblatt: echte A4-Seiten in Vorschau und Druck (dialog.js `hbPaginate`): Aufgaben nie geteilt, Abschnittstitel bei der ersten Aufgabe, Quellenzeile bei der letzten, Kopfzeile ab Seite 2, Seitenzahl auf jeder Seite (ohne @page-Randfelder, daher auch Safari). Bleibt die letzte Seite fast leer, verdichtet `.hb.dense` die Abstände, wenn das eine Seite spart. Druck: `.paper.pg` 266 mm feste Höhe, Fuß unten. Word-Export nutzt die ungeteilte Fassung (`hbFlatHTML`). Design-/Schriftwechsel und Nachladen von Schriften teilen neu auf (`dlgRelayout`). Prüfskript-Idee: Seitenzahl Vorschau = PDF (alle 36 Fälle gleich).
- Inhalte: Kernaufgaben ohne Abschnitt werden „beim Hören“ (withExtra), Doppelungen in alt.py (DROPX) entfernt, interne Vermerke aus Erklärungen und Quellenzeilen entfernt, unsichere Stellen im Transkript als „[…]“. Kurzantwort: eine Schreiblinie.
- Wortschatz mit KI: `imports/KI-Wortschatz.md` 1.0 (Quelle Buchseiten-Fotos oder Text; ersetzt Vokabel-Kommandodatei), `DajeKI.buildVocabulary/promptForVocab` (Grundform, Doppelungen, Fundstellen im Text), Redaktion „Wortliste mit KI erstellen“ (`VK_KEY daje-ki-wortschatz-v1`).
- „An daje schicken“: E-Mail an hallo@theisapps.de mit Link `?einreichung=…` (zu lang → Datei), Name und Einverständnis landen in reviewNotes/sources. Betreiber öffnet den Link → „In die Redaktion übernehmen“ → „Live stellen“. „Datei importieren“ jetzt direkt in der Redaktion.

## 6h. 16 Aufgabentypen (26.10.2026)
- Neu: true_false_ng, word_select, gap_choice, note_fill, table_fill, error_correction, speaker_match, categorize, open_answer (zusätzlich zu den sieben bisherigen). Gruppen in `FORMAT_GROUPS` (portal.js): Ankreuzen, Ergänzen, Zuordnen und ordnen, Frei schreiben.
- Je Typ angepasst: content-contract.js (Prüfung + assessAnswer, `QUESTION_TYPES`), views.js (questionHTML, solutionText, `gapHTML`), portal.js (Labels, Punktzahl ohne open_answer), instr.js (Anweisungen/Labels it/en/fr/es), hoerblatt.js (Blatt, Lösungen, kurzer Schlüssel, Punkte, HB_TXT in 5 Sprachen), studio.js (Formulare mit Textkurzformen, Gruppen beim Hinzufügen), app.css (Bildschirm + Druck), KI-Kommandodatei 2.1, ki.js (kein Beleg nötig bei open_answer und „nicht im Text“).
- Beispiel: `examples/listening-weitere-aufgabentypen.json`; Tests: content.test (Bewertung je Typ), e2e „Neun weitere Aufgabentypen“.
- Neuer Typ später: dieselben Stellen anfassen; Druck mit `mkpdf`-Prüfung (Seitenzahl Vorschau = PDF, kein Überlauf).

## 6i. Hördurchgänge, Satzergänzung, Wortkasten (27.10.2026)
- Abschnitte: `PHASES` (views.js) je Sprache: vorab, 1./2./3. Hören (global → Details → genau), während, Sprache, danach. Zwei Aufbauten (Hördurchgänge oder vor/während/nach). Präfix im prompt bleibt das Datenformat; `promptPhase()` zerlegt es. Redaktion: Auswahl „Abschnitt“ je Aufgabe, neue Aufgaben übernehmen den Abschnitt der vorherigen. Lernende: Zwischenüberschriften je Abschnitt (Etikett nur noch im Fokus-Modus). Druck: Überschrift wird auf Folgeseiten wiederholt („· …“).
- Neuer Typ `sentence_completion` (17 Typen): items {start, acceptedAnswers = Schlüsselwörter, modelAnswer}; richtig, wenn die Ergänzung ein Schlüsselwort enthält. Lückentext: optional `wordBank` + `extraWords` (Wortkasten).
- KI-Kommandodatei 2.2 (Tabelle der Abschnitte in it/en/fr/es, Typen je Abschnitt), KI-Panel „Aufbau“.

## 6j. Sprachausgabe (27.10.2026)
- `speech.js`: `speakable(text, lang)` macht Wörterbuch-Schreibweisen sprechbar (Endungen bello/-a → „bello, bella“, il/la, Grammatikklammern (-sc-) entfallen, Formen „andare (vado)“, Abkürzungen qn/qc/qs, sb/sth, qqn/qqch, „…“, einzelner Buchstabe wie „è“ wird nicht buchstabiert). `pickVoice(lang)` wählt die beste Gerätestimme (Premium/Enhanced/Neural zuerst). Genutzt in app.js (Wortkarten), portal.js (Hörtext), verbs.js. Test: tests/speech.test.cjs.
- Grenze: Klang hängt von der Stimme des Geräts ab (iOS: unter Einstellungen → Bedienungshilfen → Gesprochene Inhalte → Stimmen eine „Erweitert“-Stimme laden). Für perfekte Aussprache einzelner Wörter: eigene Aufnahmen im Feld `audio` der Wortliste.
- Wortlisten-Feld `say` (Sprechform, optional): wird statt `target` gesprochen; KI-Wortschatz.md 1.1 erklärt, wann die KI es füllt.
- Kein Fokusrahmen um #main und [tabindex=-1] (iOS zeigte bei jedem Tippen einen blauen Rahmen).

## 6k. Rechte und Live stellen (28.10.2026)
- Quelle und Rechte: `edRightsHTML` (studio.js) als Frage mit drei Antworten (Eigenes Material / Nutzung erlaubt / Noch unklar); solange unklar, oben und hervorgehoben, Status „zum Teilen fehlt nur noch …“ mit „Jetzt klären“; Teilen und Freigeben springen dorthin (`edShowRights`). Kopien von Katalogübungen übernehmen „Noch unklar“.
- publish.js neu: „Live stellen“ immer aktiv, gibt im eigenen Katalog automatisch frei, Token wird beim Eintippen gespeichert, „Zugang prüfen“, verständliche Fehlermeldungen (401/403/404/409/422), einmaliger Neuversuch bei Konflikt, Link zum Actions-Fortschritt.
- qualitaet.py: doppelte Aufgabenstellung nur noch Hinweis (hätte sonst bei Live gestellten Übungen die ganze Veröffentlichung blockiert).

## 6l. Rechte vereinfacht, Farbwelten daje und Pop (28.10.2026)

- **YouTube = Nutzung erlaubt.** `edAutoRights(x)` in studio.js setzt bei Hörübungen mit gültigem YouTube-Link `needs_review` automatisch auf `cleared` (beim Öffnen, Speichern und Kopieren aus dem Katalog; bestehende Entwürfe werden so mit umgestellt). Keine Rückfrage mehr. ki.js: KI-Pakete mit YouTube und Wortlisten aus Buchseiten starten mit `cleared`. Die Rückfrage erscheint nur noch bei Audio- oder Textquellen mit „Noch unklar“.
- **daje neu:** Porzellanweiß (#f6f5fb) mit Farbschleiern in Fuchsia, Violett und Aprikose statt Beige; weiße Karten, violette Knöpfe mit Verlauf, Fuchsia als Markenakzent, Fortschritt als Verlauf. Dunkel: Aubergine mit Leuchten. theme-color #f6f5fb.
- **Pop (neu, für Jüngere):** Sticker-Look mit 2-px-Kontur und versetztem Schatten, bunter Verlauf im Hintergrund, Violett/Pink, gelber Marker für Auswahl und Navigation, kräftige Überschriften. Dunkel: Neon auf Nachtblau mit pinken Konturen. Variablen `--ink` (Kontur) und `--marker` (Auswahl).
- e2e: Farbwelten-Test mit 6 Welten; Live-Test prüft, dass eine YouTube-Kopie ohne Rückfrage `cleared` ist.

## 6m. YouTube-Titelbilder, Kopieren auf dem iPad (28.10.2026)

- **Video-Titelbilder überall** (Kacheln, Weitermachen, Player): `youtubeThumb(x)` in portal.js. Reihenfolge: `YT_THUMBS` (yt-thumbs.js, beim Veröffentlichen von `werkzeuge/yt_titelbilder.cjs` mit 1280×720-Bildern nach `assets/yt/` gefüllt; im Repo ein leerer Platzhalter) → `LOCAL_VIDEO_THUMBNAILS` (480×270, schwarze Balken abgeschnitten) → direkt von i.ytimg.com (maxresdefault, Ersatz mqdefault) für eigene Übungen. Lädt nichts, erscheint das gestaltete Cover (`<template>` hinter dem Bild). `hasPhotoCover(x)` blendet dann den Titel unter dem Bild ein. Eigene Fotos (`coverImage`) haben Vorrang.
  - **Stand 22.12.2026: abgeschaltet** (`VIDEO_THUMBS = false` in portal.js). Grund: Titelbilder fremder Videos sind urheberrechtlich geschützt (Kanal), lokale Kopien im öffentlichen Repo/auf Pages sind nicht durch YouTube-Einbettung gedeckt; das direkte Laden von i.ytimg.com widersprach dem Hinweis „Verbindung zu YouTube erst beim Abspielen“. Die 14 Kopien in `assets/` und der Workflow-Schritt `yt_titelbilder.cjs` sind entfernt; alle Videos zeigen das gestaltete Cover.
- **Kopieren blockiert (Safari):** Der KI-Auftrag wurde erst nach dem Laden der Kommandodatei kopiert; Safari erlaubt Kopieren nur direkt nach dem Tippen. `copyLater(promise)` in studio.js nutzt `ClipboardItem` mit Promise, sonst `writeText`, sonst `execCommand('copy')`; erst danach das Textfeld zum Markieren.

## 6n. Wortschatz: dritte Spalte, Lehrwerk-Angaben, Titelbilder für Listen (28.10.2026)

- **Schema:** Wortlisteneinträge haben zusätzlich `synonyms` (≈), `antonyms` (↔), `family` (Wortfamilie, →), jeweils Text bis 300 Zeichen; dazu wie bisher `related` (E/F/L/S/D), `contrast`, `usage`, `definition`. Karteikarte zeigt sie auf der Rückseite, Druck/Word als wählbare Spalten. `coverImage`/`coverCredit` jetzt auch für Wortlisten (`coverFields()` in content-contract.js).
- **KI-Wortschatz 1.2:** `definition` Pflicht, dritte Spalte wie im Schulbuch (bei Buchseiten übernehmen, sonst ergänzen), Abschnitt 4a „Beispielsätze auf dem Können der Lernenden“ (Niveau, Länge, Lebenswelt 13–18), `say` nur mit Wörtern des Eintrags.
- **Import (ki.js `buildVocabulary`):** Lehrwerk als Reihe + Band + Lektion + Abschnitt + Verlag (Formular hat diese Felder; „Lernjahr più“ wird zu Reihe „Lernjahr“, Band 3). Titel „Terzo anno · Unità 1“, Sammlung „Terzo anno“, damit das Buch neben Primo anno und 2 steht. Übersetzungen „der/die X“ und „Zuschauer/in“ bleiben zusammen. `cleanSay` entfernt Sprechformen, die nicht zum Eintrag gehören.
- **Terzo anno · Unità 1** (grundstock/vocabulary/eigen-mvrwii4ucilr.json, ID unverändert wegen Lernstand): Angaben angeglichen, zwei Übersetzungen und eine falsche Sprechform korrigiert. Erklärungen und dritte Spalte fehlen noch: mit KI-Wortschatz 1.2 neu einlesen.
- **Titelbild für Listen:** Redaktion → „Titelbild“: eigenes Foto (wird verkleinert eingebettet), freies Foto suchen (Openverse) oder entfernen. Im Wortschatz erscheint das erste Foto einer Sammlung auf dem Buch bzw. oben auf der Themenkarte.

## 6o. Terzo anno komplett (28.10.2026)

- **Quelle:** `werkzeuge/ecco3/quelle-ecco3.txt` (aus dem Scan der Wortliste S. 166–185 abgetippt). Eine Datei mit sechs Spalten: Zielwort | Übersetzungen | Hinweis | dritte Spalte laut Buch | eigene Erklärung | eigener Beispielsatz (B1, Lebenswelt 13–18; die Lückensätze des Buchs wurden nicht übernommen). „Per comunicare“-Kästen als eigene Abschnitte mit Redemitteln.
- **Import:** `werkzeuge/ecco_import.py` liest jetzt auch `quelle-*.txt`; die dritte Spalte wird für alle Bände aufgeteilt (`≠` → antonyms, `▸` → family, `=` → synonyms, Rest → related). „qn/qs“ wird als Antwort nicht verlangt (`acceptedAnswers`). 16 Pakete `it-ecco3-*`, 549 Einträge; die vorläufige Liste `eigen-mvrwii4ucilr` (nur Unità 1) ist entfernt.
- **Training:** Karteikarten erhalten jetzt dritte Spalte und Sprechform (`say`) aus allen drei Wortzuordnungen (portal.js, wortschatz.js); vorher fehlte `say` beim Üben. Lange Wörter brechen nach „/“ um.

## 6p. Terzo anno korrigiert, Verbtrainer nach Band (28.10.2026)

- **Fehler „Deutsch in den verwandten Wörtern“:** `ecco_import.py` las `quelle-*.txt` zusätzlich als related-/defs-Datei; jeder Eintrag ohne dritte Spalte bekam den Rest der Zeile als `related`. Behoben (related/defs nur für `lista-*.txt`). Fünf Beispielsätze verbessert. Vollständigkeit gegen die Wortpositionen im Scan geprüft (pdftotext -bbox): alle Stichwörter enthalten; Band 3 hat laut Verlag vier Lektionen.
- **Verbtrainer (verbs.js) neu:** Band-Wahl Primo anno/2/3 (kumulativ, gespeichert in `daje-verben-v1`). Zeiten mit Band: 1 Presente, Passato prossimo · 2 Imperfetto, Futuro, Condizionale, Imperativo (tu/Lei/noi/voi), stare + Gerundio, Trapassato · 3 Congiuntivo presente/passato/imperfetto/trapassato, Condizionale passato. Formen regelbasiert (Congiuntivo aus 1. Person Präsens, Congiuntivo imperfetto aus Imperfekt-Stamm, Imperativ reflexiv mit angehängtem Pronomen), Ausnahmen in VB_DATA. 30 Verben aus Terzo anno ergänzt; VB_LATER/VB_NO steuern Band und fehlende Formen.
- **Übungen:** Tabelle, Blitzrunde (auch „Gemischt“), Im Satz (Lücke tippen, VB_SENT mit ~95 Sätzen), Welche Form? (antippen; Ablenker = dieselbe Person in anderen Zeiten + andere Personen), Hilfsverb (avere/essere antippen, dann Partizip). Akzenttasten (à è é ì ò ù '), Tipp-Knopf (Anfang der Form). Tests: verbs.test.cjs (Formen, Sätze, Band), e2e „Verben“.

## 6q. Grammatik, Zahlen, Arbeitsblatt-Mappe (28.10.2026)

- Grammatik-Bereich (`grammatik.js`): Primo anno Unità 1–5, 32 Themen mit Merkkasten, 279 Übungen in drei Stufen (einfach, mittel, schwer). Pakete `kind: "grammar"` (`grammar.topic`, `topicTitle`, `difficulty`, `origin`, `rule`, `order`), Ansicht über `renderListening` ohne Player.
- Quelle: `werkzeuge/grammatik/anno1/unita*.txt` (DSL, siehe Kopf von `werkzeuge/grammatik.py`), erzeugt `grundstock/grammar/g-ecco1-*.json`. `@mehr <thema>` hängt Übungen an ein Thema an, ohne vorhandene IDs (und damit Lernstände) zu verschieben. Nach Änderungen: `python3 werkzeuge/grammatik.py && node werkzeuge/bundle_stock.cjs`.
- Trainer: Verben (`verbs.js`, nach Band), Zahlen/Uhrzeit/Datum (`zahlen.js`).
- Arbeitsblatt-Mappe (`worksheet.js`): Lehrkräfte sammeln Übungen, ordnen per Ziehen auf mehrere Blätter, drucken mit Lösungsblatt.
- Lückenbreite richtet sich nach der Lösung (`gapSize` in `views.js`); Satzergänzung wertet ohne Satzzeichen.

## 6r. Grammatik mit KI, Betreiber-Korrekturen (28.10.2026)

- Redaktion „Grammatik mit KI einlesen“: Modus eigen (neue Übungen nach Buchvorlage, `origin: adapted`), genau (Buchübungen unverändert, `origin: original`, bleibt privat: nicht einreichbar, nicht live stellbar, vom Bündler und qualitaet.py abgewiesen), thema (ohne Vorlage). Kommandodatei `imports/KI-Grammatik.md`, `DajeKI.buildGrammar`/`promptForGrammar`. Editor kann Grammatikübungen (Thema, Stufe, Herkunft, Merkkasten).
- Veröffentlichte Inhalte bearbeiten/entfernen (nur mit GitHub-Token im Browser): Knopf „Veröffentlichte Fassung bearbeiten“; „Live stellen“ schreibt dann nach `grundstock/korrekturen/<id>.json` (ersetzt das Paket gleicher ID, auch eingebaute Hörübungen), „Entfernen“ schreibt `{ "format": "daje-entfernt", "id" }`. Die Generatoren schreiben nie in `korrekturen/`; `STOCK_REMOVED` in stock-data.js filtert in `contentList`.
- Wortliste bearbeiten: unveränderte Zeilen behalten alle Felder; Reihenname „Lernjahr più“ wird Lernjahr Band 3 zugeordnet.

## 6s. Zielsprachige Grammatik, Lernjahre, Lehrplan (28.10.2026)

- Vokabel-/Grammatikreihe heißt intern `Corso daje` (`COURSE_SERIES`, `ANNO_NAMES` in `portal.js`; `isCourseSeries` erkennt auch alte Reihennamen). Anzeige: „Primo/Secondo/Terzo anno“, Lektionen „1 · La città“ usw. (`werkzeuge/lernjahre.py`), keine Buchseiten. Paket-IDs (`ecco1-…`, `g-ecco1-…`) bleiben, damit Lernstände erhalten bleiben.
- Rohlisten der Bücher liegen nur noch lokal in `werkzeuge/privat/` (gitignored); in der Git-Historie sind sie noch enthalten.
- Grammatik komplett auf Italienisch: Anweisung, Merkkasten, Erklärung; Deutsch per Knopf (`promptHelp`, `ruleHelp`, `explanationHelp`; DSL `… || deutsch`, `#regel-de`). `#lehrplan` → `catalog.curriculum` (LehrplanPLUS, nur für Lehrkräfte sichtbar).
- Primo anno: Lektionen 0–7 plus „Extra 1 · In giro per l’Italia“ (`unita8-extra.txt`: stare + gerundio, doppia negazione, condizionale, imperativo + pronomi, domande, -issimo, passato prossimo riflessivo/piacere, qualcuno/qualcosa). Zusammen 51 Themen, 489 Übungen, je Stufe mindestens drei.
- Mindestlänge: `qualitaet.py` meldet Grammatikübungen unter 8 Einheiten als Fehler (CI bricht ab). Die KI-Kommandos (`KI-Grammatik.md` 1.1, `KI-Kommandodatei.md` 2.3) verlangen dieselbe Länge und Anweisungen/Erklärungen in der Zielsprache mit deutscher Hilfe.
- Übersetzungen der Oberfläche: Zeilen in `werkzeuge/i18n/rows_*.py`, `python3 werkzeuge/i18n/bauen.py` schreibt `portal/dist/i18n-rows-2.js`.

## 6t. Antippen und Ziehen, Stunden-Link, Lückentext aus Text (28.10.2026)

- `uebung-ui.js` (nach `views.js` geladen): Ordnen als Satzbaukasten (kurze Teile) bzw. Liste (Griff, Pfeile, Tauschen), Zuordnen mit Karten (antippen oder ziehen, Kartenstapel scrollt mit, wenn klein), Auswahl-Lücken als Knöpfe im Satz, Wortkasten antippen/ziehen. Speicherformat unverändert. Hinweise in der Zielsprache über `instr.js`.
- Bewertung Ordnen: gleich lautende Teile dürfen Plätze tauschen (`content-contract.js`). Lücken je Aufgabe bis 30, Text bis 6000 Zeichen.
- Stunden-Link (`aufgabe.js`): Mappe → „Als Link für die Klasse“, Grammatik erlaubt (`g:`), eigene Übungen gepackt im Parameter `pakete` (landen bei Lernenden in `daje-geteilt-v1`), QR für den Beamer (nur bis 1800 Zeichen Link), nach der Korrektur „Nächste Aufgabe“.
- KI-Grammatik 1.2, Modus D · TEXT: Lückentext aus eingefügtem Text (jedes n-te Wort, C-Test, Schwerpunkt Verben/Artikel/…); fremde Texte → `origin: original` (privat), eigene → `own`.
- Druck: sichere Seitenhöhe 252 mm (Safari/iPad), Fußzeile per `margin-top:auto !important`, Merkkasten-Listen kompakt.
- Übersetzungen: `werkzeuge/i18n/rows_3.py`.

## 6u. Tastatur, Druck ohne Lücken, mehr Verben, Neu würfeln (28.10.2026)

- Eingabetaste in Lücken springt zur nächsten Lücke (auch über Aufgaben hinweg), gibt nie ab; Tastaturtaste „Weiter/Fertig“ (`views.js`). Verbtabelle ebenso.
- Kein automatisches Fokussieren auf Touch-Geräten, außer direkt nach dem Tippen (`autoFocusOK`), sonst sprang die Tastatur beim Antippen von Einstellungen auf. Bei offener Tastatur verschwinden Tab-Leiste und Pillen (`body.kb-open`).
- Druck: `hbSplitter` (dialog.js) teilt lange Aufgaben an Zeilengrenzen (Lückentext-Zeilen, Tabellenzeilen, Satzlisten, Antwortzeilen), damit keine halbleeren Seiten entstehen.
- Verben: rund 70 weitere (Primo/Secondo anno), Futur der Verben auf -iare korrigiert (sveglierò), Verben mit Fehlern kommen öfter dran (`daje-verben-fehler-v1`).
- Neu würfeln (`wuerfel.js`, Ansicht `wuerfeln`): Artikel bestimmt/unbestimmt, Plural, Adjektivendungen, Verben; Wörter aus den Wortlisten des Lernjahrs bis zur gewählten Lektion; Plural nur für zählbare, heimische Nomen nach sicheren Regeln. Runde = Paket `wf-<übung>-<stufe>`, gespeichert in `daje-wuerfel-v1`.

## 6v. Konto, Klassensitzungen, Admin-Bearbeiten (Supabase), Startseite (01.11.2026)

**Backend:** Supabase-Projekt „forza“ (`holpayuwppblpupcgulo`, eu-central-1), eigene Tabellen mit Präfix `daje_`, getrennt von forza (forza: profiles, sessions, exercises … unberührt). Migrationen `daje_schema_v1`, `daje_is_admin_no_anon`. Öffentlicher Schlüssel (publishable) steht in `konto.js` (nur mit Zugriffsregeln nutzbar). Bibliothek lokal: `vendor/supabase-2.117.2.js`.

| Tabelle | Inhalt | Zugriff (RLS) |
|---|---|---|
| `daje_admins` | Administratoren (user_id) | nur eigene Zeile lesbar; Pflege per SQL |
| `daje_overrides` | bearbeitete/entfernte Übungen (id, kind, payload, removed) | lesen: alle; schreiben: `daje_is_admin()` |
| `daje_progress` | Lernstand je Konto (Browser-Schlüssel siehe `SYNC_KEYS` in konto.js) | nur eigene Zeile |
| `daje_lessons` | Klassensitzungen (code 10 Zeichen, items, packages, 30 Tage gültig, closed) | nur die Lehrkraft (teacher_id) |
| `daje_participants` | Name (Vorname + Kürzel), secret | Lehrkraft der Sitzung lesen/löschen |
| `daje_results` | je Person und Aufgabe: correct, total, done, answers {qid: {ok, a}} | Lehrkraft der Sitzung lesen |

Lernende ohne Login nur über Funktionen (SECURITY DEFINER, prüfen Code/Ablauf/secret): `daje_lesson_get(code)`, `daje_lesson_join(code, name)` (gleiche Namen → „(2)“), `daje_lesson_report(participant, secret, task, correct, total, answers, done)`. Geprüft: falscher secret abgewiesen, fremde Konten sehen nichts, anonym keine Tabelle lesbar.

**Einrichtung offen (Supabase-Dashboard, nur dort möglich):** Authentication → URL Configuration: `https://daje.theisapps.de` als Redirect-URL eintragen (Bestätigungs- und Passwort-Links). Optional: Leaked Password Protection einschalten. Weitere Administratoren: `insert into daje_admins(user_id) values ('<uuid>')`.

**App:**
- `konto.js`: Anmelden/Registrieren/Passwort vergessen (E-Mail + Passwort), Konto-Knopf oben. Sync: jede Änderung an `SYNC_KEYS` wird nach 4 s hochgeladen; beim Anmelden Abgleich, bei Konflikt Auswahl „Konto laden“ / „Gerät übernehmen“; Abmelden optional mit Löschen vom Gerät. Overrides werden beim Start aus dem Cache und dann frisch geladen und in `STOCK_PACKAGES`/`STOCK_REMOVED` angewendet. Admin: „Bearbeiten“ bei jeder Übung (auch Lernenden-Ansicht), im Editor „Sofort für alle speichern“, „Für alle entfernen“, „Zur ursprünglichen Fassung zurück“. „Stärken und Schwächen“ auf „Mein Fortschritt“.
- `aufgabe.js`: Hausaufgabe entfernt. Unterrichtsmappe → „Klassenlink“: mit Konto Sitzung (kurzer QR, Beamer, Übersicht `?sitzung=code`, alle 20 s aktualisiert, Klassenschnitt, häufige Fehler, beenden/löschen), ohne Konto Link ohne Namen. Lernende: `?k=code`, Vorname + Kürzel, Liste, „Nächste Aufgabe“, Rückweg zur Liste, Ergebnisse offline gepuffert (`daje-klasse-queue-v1`).
- `worksheet.js`: „Unterrichtsmappe“, „In die Mappe“, Sprache/Niveau je Übung, Warnung bei mehreren Sprachen, „5 Übungen schnell zusammenstellen“ (Sprache, Art, Lernjahr, Stufe, Stichwort; austauschen, entfernen, neu mischen).
- Startseite (views.js `learnerHome`/`teacherHome`): alle Bereiche gleichwertig, Lernsprache (`daje-lernsprache-v1`, `lernSwitch`), Hörkatalog standardmäßig nur in der Lernsprache. Navigation: Start, Grammatik, Wortschatz, Hörverstehen.
- Grammatik: Suche über alle Lernjahre. KI-Import ordnet in vorhandene Themen ein (`gkMatchTopic`). Lückentext-Quelle: URL/Autor:in/Titel/Medium/Datum → APA 7 (`DajeKI.apaCite`), `sources[].meta`, fehlende Angaben werden genannt.
- Tests: e2e 37 (Klassensitzung und Lehrer-Übersicht mit nachgebildetem Server, Schnellzusammenstellung), Einheiten-Tests inkl. APA.
- Übersetzungen: `werkzeuge/i18n/rows_4.py`.

## 6w. ChatGPT-Übungen, Themenregister Lernjahre 1–6, Arbeitsblatt-Anweisungen (01.11.2026)

- **Themenregister** `portal/dist/themen-data.js` (`GR_REGISTER`, 179 Themen, Lernjahre 1–6): legt Lernjahr, Lektion, Abschnitt und Reihenfolge fest, nicht das zuerst geladene Paket. Erzeugt von `werkzeuge/gpt_import.py` aus dem Katalog der Übergabe (ohne Lehrwerknamen und Seiten). Lernjahr 1 behält die bisherige Reihenfolge (Unità 1–7, Extra); Lernjahr 2–3 nach Lektion und Abschnitt (Per cominciare, Parte A, Parte B, Ripasso, Laboratorio), innerhalb des Abschnitts nach Lehrwerksfolge. Lernjahre 4–6 (Quarto/Quinto/Sesto anno) nach Lehrplan (Sprachliche Mittel, Kompetenzen und Themen). Themen ohne Übungen werden nicht angezeigt.
- **181 Übungen übernommen** (`g-daje-202-*` A1/A2, `g-daje-b1b2-*` B1/B2), bereinigt: Titel ohne Nummer/deutschen Zusatz, Hinweise direkt an der Lücke statt „Indizi“-Liste, kurze Anweisung in der Zielsprache plus Deutsch, Quellen ohne Buchnamen. Neu ausführen: `python3 -I werkzeuge/gpt_import.py <ordner-a1a2> <ordner-b1b2>`, dann `node werkzeuge/bundle_stock.cjs`.
- **Noch nicht übernommen:** 223 Aufgaben im Redaktionsformat (Leseverstehen mit gemeinsamem Grundtext, Schreiben, Analyse, Umformung, Satzstellung). Dafür braucht es einen gemeinsamen Lesetext je Aufgabenblock und offene Antworten, die nicht schon durch Nichtleere als richtig zählen.
- **Qualitätsprüfung:** lange Lückentexte (ab 600 Zeichen) brauchen mindestens 3 statt 8 Lücken.
- **Arbeitsblatt:** genau eine Anweisung je Aufgabe (`hbHead` in hoerblatt.js). Grammatik: die Aufgabenanweisung, darunter klein der Hinweis zur Papierform nur bei Zuordnen, Ordnen, Sortieren, Fehler, Sprecher. „Zielsprache“ druckt keine deutsche Klammer, „Deutsch“ ersetzt die Anweisung.
- **Keine Zeitangaben** mehr in App und Druck (`estimatedMinutes` bleibt nur als Datenfeld).

## 6x. CILS-Training, Lehrkräfte-Dashboard, Registrierung, Einstellungen (01.11.2026)

- **CILS-Training** (`cils.js`, `imports/cils/`, Ansicht `?seite=cils`): Generator je **Aufgabentyp** der CILS A1 bis C2 (22 Typen in `DajeCILS.TYPES`, je Typ Niveaus und Vorgaben `spec(level)`; Kommandodateien `imports/cils/KI-CILS.md` (Grundregeln) + `imports/cils/<typ>.md`). Lehrkraft wählt Niveau, Zielgruppe, Typ, ggf. Anzahl (1–3) und Thema, kopiert den Auftrag, fügt die Antwort ein; `DajeCILS.build` macht Pakete (Lesen mit `reading`, Auswahl, Mehrfachauswahl „informazioni presenti“ bis 14 Optionen, Ordnen, Lücken, Umformen als short_answer, Schreiben/Sprechen als open_answer). Hörverstehen nur mit eigener Aufnahme: YouTube, Audio-Link oder Vorlesen des eigenen Transkripts; die KI schreibt keine Hörtexte. Sätze in `daje-cils-v1` (alte Sätze bleiben lesbar); Druck mit Lösungen und Transkripten, Klassensitzung per `klLinkDialog`. Test: `tests/cils.test.cjs` (jeder Typ auf jedem Niveau).
- **Lesetext** `reading: { title?, text }` im Vertrag (bis 8000 Zeichen), in der Übung links neben den Aufgaben und auf dem Arbeitsblatt als Kasten.
- **Lehrkräfte-Start = Dashboard** (`teacherHome` in views.js, Live-Daten `tdashLoad` in aufgabe.js): Begrüßung, Schnellaktionen, Kennzahlen (laufende Sitzungen, heute aktiv, heute erledigt, richtig im Schnitt), laufende Sitzungen mit Fortschritt je Person (alle 30 s aktualisiert), Mappe, CILS, eigene Übungen, Material.
- **Lernende geben nur ihren Namen ein** (kein Kürzel mehr); gleiche Namen bekommen „(2)“.
- **Registrierung**: Vor- und Nachname, Rolle (Lernende/Lehrkraft), Passwortstärke, Einwilligung, Bestätigungsseite mit „erneut senden“. Metadaten im Konto: `first_name`, `last_name`, `full_name`, `role`, `lang`. Lehrkräfte landen nach der ersten Anmeldung in der Lehrkräfte-Ansicht.
- **E-Mail-Vorlagen** `supabase/emails/confirm.html`, `recovery.html` (DE/IT/EN/FR nach `lang`). Einrichtung im Supabase-Dashboard: `supabase/emails/ANLEITUNG.md`.
- **Einstellungen** (`einstellungen.js`, Zahnrad oben bzw. „Mehr“ am Handy): Konto, Oberflächensprache, Lernsprache, Arbeitsanweisungen, Fokus-Modus, Ansicht, Darstellung.
- **CI**: `werkzeuge/grammatik.py` löscht beim vollständigen Lauf keine importierten Pakete (`g-daje-*`) mehr; das hatte die Prüfung seit dem Import scheitern lassen.

## 7. Offene Punkte
- Supabase: Redirect-URL eintragen (siehe 6v); Klassensitzung einmal live mit zwei iPads durchspielen.
- Bedienung Ziehen/Antippen auf echtem iPad prüfen (Safari, Stift).
- Grammatik Secondo/Terzo anno: Themen nach Inhaltsverzeichnis anlegen (Vorlage `werkzeuge/grammatik/anno1`).
- Verbtabellen-Scan S. 188–189, 192–193, 196–197 prüfen; fehlende Verben ergänzen.
- Lernjahr più importieren (nach Scan, exakte Kapitelzuordnung).
- Grundstock mit `ki_grundstock.py` aufbauen (erst `--limit 3`); echter API-Lauf noch nicht erfolgt (nur mit simulierter Antwort getestet).
- mebis-Einbettung (`?hoeren=ID&embed=1`) in mebis selbst testen; BBC/NPR/TED-Pakete anlegen.
- Supabase/gemeinsames theis-Login: nur Konzept (`uebergabe/08`), nichts gebaut/angelegt.
- IPA: Feld vorhanden, keine Daten; Quelle/Prüfung klären.
- Druck: Kästchen/Buchstaben (A–D) im iOS-PDF auf echtem Gerät prüfen (Seitenaufteilung jetzt berechnet, siehe 6d).
- Domain `daje.theisapps.de` einrichten (CNAME in `portal/dist/CNAME` prüfen).
- ~~Test-/Prüf-Doku modernisieren~~ **erledigt (22.11.2026):** `uebergabe/05` neu, `portal/README.md` neu, ältere Übergabedateien 01–07 als historisch markiert.

## 8. Schnellstart
```sh
cd portal/dist && python3 -m http.server 8765      # App auf http://localhost:8765
cd portal && npm install && npm test && node tests/e2e.test.cjs   # e2e startet eigenen Server; passt die Playwright-Version nicht zum installierten Browser: CHROMIUM_PATH=/pfad/zu/chrome
python3 werkzeuge/hoeren/alt.py && python3 werkzeuge/ecco_import.py && node werkzeuge/bundle_stock.cjs
python3 werkzeuge/qualitaet.py --ipa
python3 pruefen.py --browser                       # alles auf einmal (Syntax, npm test, Inventar, e2e)
```
Hinweis: Das Repo enthält keine Scans, keine Liedtexte, keine Schlüssel.

### 6y · Übrige ChatGPT-Aufgaben (Redaktionsformat) eingebaut

- `werkzeuge/gpt_redaktion.py` (aufgerufen von `gpt_import.py`) wandelt die 221 Redaktionsaufgaben in vorhandene Aufgabentypen um, IDs `g-daje-202-NNN` / `g-daje-b1b2-NNN` wie bei den nativen Paketen; A1/A2-Ersatz 091/160 aus dem Nachtrag ist berücksichtigt. Lesetexte über `reading` (Grundtext nur, wenn keine Lücken-/Ordnungs-/Korrekturaufgabe daran arbeitet), Tabellen als Gruppenzuordnung, Lückenliste oder offene Antwort; Ordnen langer Blöcke über Buchstaben im Lesetext; Schreiben/Umformen als offene Antworten mit vollständigem Mustertext.
- Offene Antworten zählen weiter nicht in die Punktzahl; Übungen ganz ohne automatisch bewertbare Aufgaben zeigen „Gespeichert“ statt „Alles richtig“.
- Sachquellen aus `quellen.json` (Grundtexte und `factual_reference`) erscheinen als externe Quelle mit Link.
- Pronomen-Auswahllücken (b1b2-046, -095): Hinweise entfernt, Ablenker gleicher Art in `distraktoren.json`.
- Zu dünn und nicht übernommen (202-184, b1b2-045) sowie entfernte Folgeaufgaben: `werkzeuge/gpt-nacharbeit.md`.

### 6z · CILS nach Heften abgeglichen, Konto löschen

- CILS-Katalog nach den Heften UNO-B1 Adolescenti (2016) und DUE-B2 Adolescenti (2024): Hören B1 Lückentext 28, Auswahl 7×4, vero/falso 12; Lesen Auswahl 7×4, vero/falso 14, Text ordnen 11 Teile (A vorgegeben, Buchstaben gemischt, Reihenfolge eintragen); Strutture B1 Artikel/Präpositionen 20, B2 Pronomen/Determinanten 20, Verben 20, Wortschatz-Auswahl 15×4, Situationen 10×4; Mündlich 4 Gesprächsthemen bzw. 4 Monologthemen. C1/C2 als Fortschreibung markiert (`DajeCILS.HEFT`). Kommandodateien erzeugt `werkzeuge/cils_kommandos.py`.
- Konto löschen: RPC `daje_delete_account()` (SECURITY DEFINER). Löscht alle daje-Daten; den Login nur, wenn er nicht auch von der Fitness-App im selben Supabase-Projekt („forza“: profiles, sessions, …) genutzt wird. Admin-Konten ausgenommen. Oberfläche: Konto-Dialog ganz unten „Konto löschen“, Bestätigung per E-Mail-Adresse.
- Registrierung: „Signups not allowed“ ist die Projekteinstellung in Supabase (Authentication → Sign In / Providers → „Allow new users to sign up“); gilt auch für die Fitness-App.

### 7a · Anmeldepflicht, Prüfungstraining, E-Mail-Vorlagen

- `gate.js` (letztes Skript): Ohne Konto zeigt daje eine Willkommensseite (Anmelden, Konto erstellen, Klassencode, drei Probeübungen `SAMPLES`). Erlaubt ohne Konto: Klassensitzung und Aufgabenlink mit genau den freigegebenen Übungen, Quellen. Angemeldet gilt auch eine gespeicherte Supabase-Sitzung (kein Aufblitzen). Die Sperre wirkt in der Oberfläche; die Übungsdateien sind weiterhin statisch. Echter Schutz: Inhalte aus der Datenbank laden (mit eigenem Supabase-Projekt für daje). Tests setzen `window.DAJE_E2E`.
- `pruefung.js`: Bereich „Prüfungstraining“ (Navigation, Mehr-Blatt): CILS-Übungen (`catalog.tags` „cils“) nach Niveau A1–C2 und Prüfungsteil; eigene sind markiert. Admin: im CILS-Generator je Satz „Für alle freigeben“ (über `daje_overrides`). CILS-Übungen erscheinen nicht mehr in den Grammatikthemen.
- E-Mail-Vorlagen neu: Sprachweichen nur innerhalb einer Tabellenzelle (robust beim Einfügen). SMTP-Fehler in den Logs: Host `ionos.smtp.com` existiert nicht, richtig `smtp.ionos.de` (Anleitung ergänzt).

### 7b · CILS 1:1 nach den Heften, Registrierung (02.11.2026)

- **Katalog** (`portal/dist/cils.js`, `TYPES[].cfg`): je Typ und Niveau Prova-Nummer, Originalanweisung (`consegna`, setzt daje
  selbst ein) und Anzahlen nach den Heften A1/A2 Adolescenti, UNO-B1, DUE-B2, TRE-C1 (2023/2018), QUATTRO-C2 (2017).
  Mechanik: B1/B2 „informazioni presenti“ je Aussage vero/falso, C1/C2 die 6 (Ascolto) bzw. 7 (Lettura) aus 15 (A–O) als
  multiple_choice (Vertrag jetzt bis 15 Optionen); Ricostruzione 11 (B1/B2) bzw. 16 Teile (C1/C2), A = 1, Nummer je
  Buchstabe; `str-parola` (C1/C2, offen), `str-trasforma` = „Riscrivi le frasi“ mit Satzanfang (`inizio`); `str-registro`
  entfernt (nicht im Heft); `str-situazioni` nur B1/B2, `str-pronomi` nur B2. Zahlen werden **streng** geprüft
  (Lücken, Teile, Optionen, Anzahl zutreffender Aussagen). Beispiel (0) über das Feld `esempio`.
- **Schreiben:** Wortzahlen nur für C1 belegt (160–180 / 100–120); übrige Niveaus Richtwerte (in der Oberfläche markiert,
  `SCRITTA_HEFT`).
- **Thema:** ohne Wunsch zufällig aus `TEMI`, die letzten 8 werden übersprungen (`CILS.recent`).
- **Textgrundlage** (`TEXTO`-Typen): „Echter Text aus dem Netz“ (KI sucht und adaptiert, liefert `fonte`), „Eigener Text
  oder Link“, „Frei geschrieben“. `fonte` → Quelle `kind: external`, `rights: needs_review`, `catalog.origin: media`.
- **Druck** `cilsSheetHTML`: Kopf „Sezione – Prova n. X“, Anweisung fett kursiv, Lesetext im grauen Kasten mit Titel in
  Versalien, Nummerierung je Prova; Schlüssel mit Spalte Prova.
- Kommandodateien: `python3 werkzeuge/cils_kommandos.py portal/dist/imports/cils`; Grundregeln `KI-CILS.md` v3.0.
- **Sync:** `daje-cils-v1` und `daje-pruefung-v1` sind jetzt in `SYNC_KEYS` (CILS-Sätze geräteübergreifend).
- **Registrierung:** Passwort wiederholen (Live-Abgleich), Augen-Symbol für beide Felder, Sprache der E-Mails
  (`user_metadata.lang`, steuert die Vorlage), „Angemeldet bleiben“ bei der Anmeldung (abgewählt: `daje-auth-kurz` +
  sessionStorage `daje-auth-tab`; beim nächsten Start ohne Tab-Markierung wird `daje-auth-v1` vor dem Verbinden gelöscht).
  gate.js erkennt die gespeicherte Sitzung jetzt am richtigen Schlüssel `daje-auth-v1`.
- **E-Mail:** iCloud-Ablehnung HM08 → SPF/DMARC prüfen (siehe `supabase/emails/ANLEITUNG.md`). forza und daje teilen
  Vorlagen und Absender.

### 7c · CILS-Übungsprüfungen, Toleranz, Navigation, Konto-Fenster (04.11.2026)

- Lückenzahl: Abweichung bis etwa 10 % (mind. 1) wird angenommen und als Hinweis gezeigt (`gapCount`, `build().warnings`).
- Titel: `EXAM · Teil Prova · Typ · Texttitel oder Thema`; Teilnamen als „titolo“ der KI werden ignoriert.
- CILS-Übungen: Zurück führt ins Prüfungstraining (Niveau bleibt), Hinweis „Arbeitsfassung“ für adaptierte Netztexte.
- Übungsprüfung (Simulazione) in `pruefung.js`: je Prova des Hefts eine Übung, Speicher `daje-esami-v1` (in SYNC_KEYS),
  Druck über `window.cilsPrint`, Klassensitzung über `klLinkDialog`. Leere Prove verlinken in den Generator (`cilsSetForm`).
- Konto-Fenster: gruppierte Liste (Lernen, Konto mit Name/E-Mail-Sprache/Passwort, Daten, Abmelden, Konto löschen).

### 7d · Glas-Farbwelt, Auszeichnungen, Druck (04.11.2026)

- Farbwelt **Glas** (Liquid Glass wie Namo/theisapps.de): `:root[data-skin='glas']` hell und dunkel in app.css, Eintrag in
  `themeList` (app.js) und `SKIN_NOTE` (einstellungen.js). Respektiert `prefers-reduced-transparency`.
- Auszeichnungen: `rich()` in views.js (**fett**, *kursiv*/_kursiv_, __unterstrichen__, ~~durchgestrichen~~, ==markiert==),
  ohne Lookbehind (ältere Safari). Eingesetzt in Lesetext, Aufgabenstellung, Optionen, Lückentexten (`gapHTML` mit
  Platzhaltern, Auszeichnung über Lücken hinweg), Erklärungen, Merkkästen und allen Druckfassungen. `plainRich()` für
  Titel und Bildschirmleser. KI-Kommandodateien nennen die erlaubten Auszeichnungen.
- CILS: Auswahlantworten fest gemischt (`choice` → `shuffle(o, id + prompt)`); vorher stand die Lösung oft bei A.
- Druck: Lesetext wird an Absätzen geteilt (`hbSplitter` für `.hb-reading`, fette Zwischenüberschrift bleibt beim Absatz);
  Druckfläche 240 mm (Reserve für Safari mit Kopf-/Fußzeile); drei Designs (Schlicht, Klassisch, Heft);
  Quellen bei CILS nur die echte Textquelle, Standardsätze auf Italienisch (`printSources`).
- Fortschrittsbalken der Aufgaben springen zur Aufgabe (vorher Anker-Link → Router → falsche Seite).

### 7e · Gesamtprüfung der Übungen, Teilpunkte, Grammatik für die Lernjahre 2–6 (22.11.2026)

**Fachliche Prüfung des Bestands** (jede Übung gelesen, Maßstab: nichts Falsches lernen, keine richtige Antwort als falsch werten):
- Grammatik Primo anno (`werkzeuge/grammatik/anno1/*.txt`): rund 230 Zeilen korrigiert (Ablenker, die auch richtig waren, z. B. Präsens
  neben stare + gerundio, „in casa“, nachgestelltes già/ancora; fehlende zweite Lösungen; mehrdeutige Zuordnungen und Reihenfolgen;
  Fehleraufgaben ohne echten Fehler; Pleonasmen „a me mi“ in Mustersätzen).
- Importierte Übungen (`g-daje-202-*`, `g-daje-b1b2-*`): rund 170 Dateien korrigiert. Häufigste Mängel: nur eine Zeit/Präposition/Artikelform
  hinterlegt, obwohl mehrere richtig sind; Klammerhinweise ohne Zeit/Modus; vom Imperativ getrennte Pronomen („tieni le“); Hinweise, die die
  Lösung verraten. Diese Pakete haben keine Quelle mehr im Repository (der Import lief aus einem privaten Ordner): **die JSON-Dateien
  sind jetzt die Quelle; `gpt_import.py` nicht erneut über sie laufen lassen**, sonst gehen die Korrekturen verloren.
- Schablonen-Anweisungen entfernt, die die App nicht erfüllen kann („spiega la tua scelta“, „motiva …“, „sono accettabili varianti“),
  inhaltsleere Erklärungen („Controlla ogni forma nel contesto.“) gestrichen, leere Kategorien entfernt, 16 falsch einsortierte Übungen
  dem passenden Thema zugeordnet, Thementitel „Essere und avere“ → „Testi e forme: ripasso“.
- Wortschatz: 146 Erklärungen/Beispielsätze korrigiert (falsche Bedeutung, Germanismen, falsche verwandte Wörter), kaputte
  `acceptedAnswers` bei Stichwörtern mit Klammern („ilfilm“, „a da“) repariert, Platzhalter „Abc“ in `usage` durch Formenangaben ersetzt.
- Hörverstehen: eine falsche Lösung (Via del Corso: 1 km e mezzo), 23 Aufgaben mit zu engen Antwortlisten, Hörfehler der Untertitel im
  sichtbaren Transkript, Aufgaben, die einander die Lösung verraten. Offen (am Audio prüfen): „Vittorio Emanuele I“ im Rom-Transkript
  (richtig wäre II), „chiesa francescana“ bei Trinità dei Monti (vermutlich „francese“).
- Trainer: Zahlen (centotré, milletré; „e tre quarti“; Datum mit Vorspann), Verben (weibliches Subjekt verlangt die feminine Form;
  vivere/appartenere mit beiden Hilfsverben; perduto, siederò, debbo), Würfeln (Nomen mit l’ kamen nie vor; falsche Plurale von
  Fremdwörtern und unzählbaren Nomen; Nomen mit zwei Geschlechtern).

**Bewertung und Bedienung:**
- **Teilpunkte** (`TheisContent.scoreAnswer`): jede Lücke, jedes Paar, jeder Satz zählt einzeln. Vorher machte eine falsche Lücke von
  dreißig die ganze Aufgabe falsch („0 von 1“). `lastResult.correct/total` sind jetzt Punkte; ältere gespeicherte Ergebnisse bleiben gültig.
  Rückmeldung je Aufgabe „Teilweise richtig 5 / 8“, Lösungen nur zu den falschen Stellen als Liste (`solutionListHTML`).
- **Satzergänzung** wertet den Schlüssel nur noch als ganze Wörter (`containsKey`): „si vanno“ enthält „si va“ nicht mehr.
- Merkkasten in der Übung ist am Handy zugeklappt (Aufgabe sofort sichtbar), breite Merkkasten-Tabellen wischen im Rahmen (vorher war die
  Themenseite am Handy 51 px zu breit), Korrekturfelder so breit wie die Lösung, Wortkasten ohne Dopplung „Hai/hai“, Themenliste nennt die
  Aufgabenart statt „1 Aufgabe“, gewähltes Lernjahr 4–6 wird gemerkt, Text „ohne Anmeldung“ auf der Startseite entfernt.
- Vertrag: Zuordnung bis 10 Paare, Satzergänzung bis 12 Sätze.

**Neue Grammatikübungen** (alle aus DSL-Quellen, je Thema Merkkasten it/de, drei Stufen, zweite unabhängige Gegenprüfung):
`werkzeuge/grammatik/anno2/` (Secondo anno, alle Lektionen), `anno3/` (Terzo anno), `anno4/` (Jgst. 11, Präfix `it11`),
`anno5/`, `anno6/` (Präfixe `it12`, `it13`). `grammatik.py` kennt die Lernjahre 4–6.
  Zusammen 589 neue Übungen zu 71 Themen (Secondo anno 314, Terzo anno 154, Lernjahr 4: 75, 5: 19, 6: 27); der Bestand hat jetzt 1490
  Grammatikübungen. Übersetzungsaufgaben DE→IT kommen in den neuen Übungen nicht vor (nur Zuordnen italienischer Sätze zur Bedeutung).
- Neues Prüfwerkzeug `werkzeuge/pruef_uebung.py <pakete>`: formale Fehler, die beim Schreiben typisch sind (Lösung nicht in den Optionen,
  doppelte Optionen, Zusatzwort = Lösung, zu kurze Schlüssel, leere Kategorien, fehlende deutsche Hilfe).

**Didaktische Einschätzung (aus Sicht einer Fremdsprachenlehrkraft), offen:**
- 89 importierte Übungen bestehen nur aus offenen Antworten (Formenanalyse, Schreiben). Im Selbstlernen gibt es dafür keine Rückmeldung;
  sinnvoll nur mit Lehrkraft. In der Themenliste jetzt als „Offene Antwort“ erkennbar.
- 26 Formentabellen mit 24–30 gleichartigen Lücken in einer Aufgabe: als Drill brauchbar, aber eintönig.
- Mehrere Lesetexte werden in drei bis fünf Übungen wiederverwendet; wer eine gelöst hat, kennt Teile der nächsten.
- Elf Textrekonstruktionen (Blöcke per Buchstabe) lassen teils mehrere stimmige Reihenfolgen zu, gewertet wird eine.
- Ordnungsaufgaben im Primo anno geben den Zielsatz auf Deutsch vor; das ist nah an einer Übersetzung DE→IT.
- Lernjahre 4–6: Die Kompetenz- und Themenfelder des Lehrplans (Mediation, Hören, Landeskunde) haben weiterhin keine Übungen.

### 7e · Gesamtprüfung aller Übungen, live (22.11.2026)

- Branch `claude/keen-brown-p3irjq` (Lernjahre 2–6, Teilpunkte je Lücke, 1490 Grammatikübungen) zusammengeführt und veröffentlicht.
- Neuer Test `portal/tests/uebungen.test.cjs` (in `npm test`): jede ausgelieferte Aufgabe (Grundstock, Hören samt Erweiterungen,
  Arbeitskatalog) – Musterlösung voll richtig und volle Teilpunkte, Gegenteil/Teilauswahl/vertauschte Reihenfolge/jeder einzeln
  unkorrigierte Fehler/leere Antwort werden abgelehnt, keine doppelten Optionen.
- Bewertung: Fehlerkorrektur, bei der nur die Großschreibung falsch ist („Dicembre“ → „dicembre“), prüft jetzt die Schreibung
  (`fixedError` in content-contract.js, auch in `scoreAnswer` und der Markierung je Feld). Vorher zählte der unveränderte Fehler.
- Fachliche Durchsicht aller Quellen (anno1–6, g-daje-202, g-daje-b1b2, Hören): rund 100 Korrekturen – Auswahl mit zwei richtigen
  Lösungen, fehlende gleichwertige Antworten, als Fehler markierte korrekte Formen, falsche Fehlerzahlen, Übersetzungen,
  Vittoriano (Vittorio Emanuele II), Hörfragen, die dem Transkript nicht entsprachen.
- Nachgezogen: `claude/getrennt-abmelden` (Abmelden nur lokal, forza bleibt angemeldet) und `claude/upbeat-babbage-h49zwd`
  (8.11.: Druck, Übungskorrekturen, Wortschatz-Übersetzungen). Bei Konflikten gilt die am 22.11. geprüfte Fassung, zusätzliche
  richtige Varianten des älteren Stands sind übernommen. Satzergänzung: Schlüssel als ganze Wörter, nicht verneint
  (außer der Satzanfang gibt „non …“ vor), keine längere Uhrzeit („alle nove e mezza“ ≠ „alle nove“).

### 7f · Neues Icon, offline, Barrierefreiheit, iPad-Layout, deutsche Hilfen (22.12.2026)
- **Neues App-Icon:** Abendrot-Verlauf (Violett → Koralle) mit weißem „d“ und goldenem Punkt. Vorlagen in `werkzeuge/icon/` (`final.svg` abgerundet, `full.svg` randlos für iOS, `mask.svg` für Android); alle PNG-Größen mit `CHROMIUM_PATH=… node werkzeuge/icon/png.cjs`.
- **Offline-Betrieb:** `portal/dist/sw.js` (nur über https registriert, in `app.js`). Netz zuerst, gespeicherte Fassung nur ohne Netz; fremde Adressen (Supabase, YouTube) unberührt. Bei grundlegenden Änderungen `CACHE` hochzählen. → seit 7j mit Prüfsummen-Verzeichnis (`versionen.json`) und vollständigen Fassungen.
- **Bündel kompakter:** `stock-data.js` ein Paket je Zeile (7,3 → 5,9 MB).
- **„Nur die falschen noch einmal“** im Ergebnis von Grammatik-/Hörübungen: falsche Teile werden geleert, richtige bleiben grün und gesperrt (nur im Speicher, keine neuen Schlüssel). e2e-Prüfung ergänzt.
- **Barrierefreiheit (axe-core, 19 Ansichten, hell/dunkel, iPhone/iPad):** keine ernsten/kritischen Befunde mehr (u. a. `aria-pressed` landete auf `<html>`, Kontrast der Akzent-Chips, Rückmeldungen über dauerhafte Live-Region `#sr-live`). Offen: Überschriftenebenen in Hören/Wortschatzrunde, Pop-Pink-Kontrast (Gestaltungsentscheidung).
- **iPhone/iPad-Layout:** kein Querscrollen mehr (Fehlerkorrektur), keine iOS-Zoom-Felder unter 16 px, Seitenleiste im iPad-Querformat kompakt (theis-Logo sichtbar), Druckvorschau/Unterrichtsmappe auf iPhone SE, Tippflächen ≥ 40 px. Auf echtem Gerät prüfen: Safari-Höhe quer, Tastatur, Ziehen.
- **Deutsche Hilfen:** alle 417 fehlenden `promptHelp`/`explanationHelp` in `g-daje-202-*`/`g-daje-b1b2-*` als echte Übersetzung der jeweiligen Anweisung (keine Sammeltexte je Aufgabentyp; Lösungen werden nicht verraten).

### 7g · Gestaltung in vier Bereichen, je 3–4 Runden (22.12.2026)
- Farbklang aus dem neuen Icon (Indigo/Violett → Pflaume/Magenta → Koralle, Goldpunkt) durchgängig im Skin „daje“; andere Farbwelten behalten ihren Akzent.
- `app.css` endet mit vier Blöcken: „Rahmen & Start“, „Übungen“, „Willkommen & Konto“, „Trainer“ (je mit Kopfkommentar). Spätere Änderungen dort vornehmen.
- Willkommensseite: Bühne mit großem Icon und drei Karten aus echten Inhalten (dekorativ), Funktions-Pillen, Probier-Kacheln mit echter Dauer. `#impressum`/`#datenschutz` aus der Gast-Liste entfernt (Seiten gibt es in der App nicht; Datenschutz-Link führt nach theisapps.de).
- Übungen: Lücken im Lesefluss, Rückmeldung mit Farbe + Zeichen, Ergebnis als „Medaille“. Trainer: Lernkarte als gestapelte Karte mit 3D-Umdrehen, Verbtabelle am Handy zeilenweise.
- Gestaltetes Ersatz-Cover im Videoplayer zeigt keinen Titel mehr (kollidierte mit „Video abspielen“, wenn YouTube-Bilder gesperrt sind).
- Offen (Gestaltung): Überschriftenebenen Hören/Wortschatzrunde; breite Merkkasten-Tabellen in der schmalen Seitenspalte scrollen seitlich; Zeitmarken im Transkript sind reiner Text.  → erledigt in 7h.

### 7h · Zweite Prüfrunde: Inhalte, Funktionen, Bedienung, Feinschliff (22.12.2026)
- Schüler-PR [theisjulian/daje#2](https://github.com/theisjulian/daje/pull/2) (nur Doku) mit seiner Urheberschaft übernommen.
- Inhalte (alle Bestände, 8 Prüfer): Fehler, Mehrdeutigkeiten, Verräter (Lösung steht in einer anderen Aufgabe/im Hinweis), Doppelungen zwischen Paketen, Herkunfts-/Prüfhinweise im sichtbaren Text („…è inventato“, „immaginario“) entfernt; Ablenker so lang wie die richtige Antwort. Bewusst behalten: Schreibaufträge, die zum Erfinden auffordern (Datenschutz).
- Neues Werkzeug `werkzeuge/pruef_redundanz.py`: Verräter + gleiche Sätze in Paketen eines Themas (Hinweise, keine harten Fehler; restliche Treffer geprüft und vertretbar).
- Hören: neu gefasste Fragen haben KEIN `evidenceAt` – Zeitstelle erst am Video prüfen, nicht schätzen.
- Funktionen: neuer Browsertest `portal/tests/aufgabentypen.e2e.cjs` (alle 17 Typen, alle Pakete mit Musterlösung, Tastatur/Ziehen/Touch, Wiederholen, Druck; ~8 min, `OHNE_ALLE=1`/`NUR_BEREICHE=1`), in `pruefen.py --browser`. Drei Tastaturfehler in `uebung-ui.js` behoben.
- Bedienung: Ergebnis wird nach dem Korrigieren in den Blick geholt; „Nächste Übung“ im Thema; „Noch eine Runde“ im Wortschatz; Lehrkräfte-Hinweise nur für Lehrkräfte; Merkliste/Verlauf mit Grammatik; Wortschatz-Fortschritt je Lernjahr; einheitlich „Lernjahr“, „Mein Fortschritt“, „Merkliste“. Block „Bedienung (UX-Runde)“ am Ende von app.css.
- Feinschliff: Block „Gestaltung: Feinschliff gesamt (Runde 2)“ (vor „Bedienung“): ein Knopfverlauf `--rf-btn`, Radienskala, Dunkelmodus satt violett statt Pastell, Merkkasten-Tabellen gestapelt in der Seitenspalte, Zeitmarken im Transkript als `<span class="ts">`.
- Offen: CILS für Lernende ohne Freigabe = Sackgasse; „Tagesziel erreicht“ zählt geübt, nicht richtig; ausgegraute Niveaufilter B2–C2 im Hörkatalog; it11-riflessivi nutzt deutsche Einzelverben als Hinweis; Pantheon-Ticketangaben (202-076/112/148) an der offiziellen Seite prüfen; Ziehen am unteren Rand scrollt erst in den untersten 60 px (unter der Korrekturleiste) – ein Versuch, das anzuheben, ließ Zielfelder wegrutschen und wurde zurückgenommen.

### 7z · Rechtliches und Konto löschen (22.12.2026)

- Route `quellen` heißt jetzt „Rechtliches und Quellen“ (`app.js` `sources()`, Konstanten `LEGAL`, `LEGAL_PRIVACY`, `LEGAL_LIBS`): Karten Impressum (theisapps.de) / Datenschutz / Lizenzen, Datenschutz-Kurzfassung aufklappbar (nur aus dem Code belegt), Open-Source- und Schriftlizenzen mit beiliegenden Lizenztexten (neu: `vendor/LICENSE-qrcode.txt`), danach Bildnachweise. Erreichbar über Fußzeile/Seitenleiste (Impressum · Datenschutz · Quellen), Einstellungen → Rechtliches, Mehr-Blatt „Rechtliches“, Konto-Dialog; auch ohne Konto (Gast-Route).
- Konto löschen: eigene Bestätigungsseite im Konto-Dialog (`konto.js` `accDeleteHTML`), Lernstand auf dem Gerät behalten oder löschen. Sichtbar erst, wenn `daje_delete_account_ready()` true liefert oder `ACCOUNT_DELETE_READY = true`; vorher Hinweis auf hallo@theisapps.de. Migration `supabase/migrations/20261228_daje_konto_loeschen.sql` noch nicht eingespielt: `uebergabe/KONTO-LOESCHEN.md`.
- Übersetzungen: `werkzeuge/i18n/rows_recht.py`.

### 7i · Mitschriften fremder Videos entfernt, TED/BBC-Pakete gelöscht (22.12.2026)
- Eigentümerentscheidung nach Lizenzprüfung: Mitschriften fremder Videos (YouTube-Kanäle, Verlage) werden weder angezeigt noch ausgeliefert. Video-Einbettung, Aufgaben und Quellenangabe bleiben; alle Hörfragen sind mit dem Video lösbar.
- Neues Paketfeld `transcriptPublic` (Inhaltsvertrag `content-contract.js`, optional, `true`/`false`) und Regel `TheisContent.transcriptVisible(x)`: Mitschrift nur bei `transcriptPublic: true` (eigenes Material, gemeinfrei, offene Lizenz); ohne Angabe sind fremde Videos (`youtube`, `film`, `link`) aus, eigene Texte/Audio an. Gilt gleich für Lernende, Lehrkräfte-Ansicht (`views.js` Werkzeugleiste), Hörblatt/Druck (`hoerblatt.js`, `dialog.js`) und CILS-Druck. Statt der Karte steht unter „Quelle und Hinweise“: „Keine Mitschrift: Die Rechte am gesprochenen Text liegen beim Kanal …“.
- Entfernt (Text gelöscht, `transcriptPublic: false`): it-a2-hobby-interviste, -ordine-al-bar, -tempo-libero-cinema, -weekend-scena-tre, -cucina-tiramisu, -conoscere-italia, -vita-italia, -roma-citta, -informazioni-strada (in `review-data.js` und `inhalte/`), grundstock `eigen-roma-monumenti-e-luoghi-fa-4c9x`, `eigen-interview-with-a-101-year--k5lj` (dort zusätzlich `transcriptOrigin` entfernt, `evidence` auf kurze Belegzitate von wenigen Wörtern gekürzt; `evidenceAt` bleibt). it-b1/b2-Pakete in `inhalte/` hatten keinen Text, jetzt ebenfalls `transcriptPublic: false`. VOA (`en-voa-welcome`, gemeinfrei) behält die Mitschrift mit `transcriptPublic: true`.
- TED „en-b2-secrets-learning-language“ (Lýdia Machová) und BBC „en-b1-carbon-footprint“ vollständig gelöscht: `review-data.js`, `inhalte/`, `werkzeuge/hoeren/alt.py` + `notizen.py` (→ `listening-extra.js`), `i18n-rows.js`, `i18n-simple.js`, `INHALTSINVENTAR.json`, `MANIFEST-SHA256.json` (Altbestand), Dateikarte markiert. Gespeicherte, unveränderte Redaktionskopien werden beim Start entfernt (vorhandene Logik in `portal.js`).
- Studio: Transkript-Feld dient der Aufgabenprüfung; Freigabe für Lernende per Häkchen (Standard aus bei fremden Videos). KI-Assistent: „Transkript als Hilfe anzeigen“ jetzt standardmäßig aus und setzt `transcriptPublic`. CILS-Hören (eigene Aufnahme der Lehrkraft) setzt `transcriptPublic: true`.
- Prüfung: `portal/tests/content.test.cjs` bricht ab, wenn ein ausgeliefertes fremdes Video eine Mitschrift enthält oder TED/BBC wieder auftauchen. `qualitaet.py` meldet „kein Transkript“ nicht mehr für Pakete mit `transcriptPublic: false`.
- **Wichtig, offen (Eigentümerentscheidung, nicht durchgeführt):** Die entfernten Mitschriften und die TED/BBC-Pakete stehen weiterhin in der **Git-Historie** des öffentlichen Repos (frühere Commits von `review-data.js`, `inhalte/*.json`, `grundstock/listening/*.json`, `stock-data.js`). Vollständig bereinigen lässt sich das nur durch ein History-Rewrite (z. B. `git filter-repo` + Force-Push, danach alle Klone/Forks neu aufsetzen, ggf. GitHub-Support für Cache/Forks). Das ist ein Eingriff in die gemeinsame Historie und bleibt dem Eigentümer vorbehalten.
- Offen: Kanal der Videos it-a2-hobby-interviste, -ordine-al-bar, -tempo-libero-cinema, -weekend-scena-tre ist unbekannt (Quellenangabe bleibt „Video auf YouTube“, nichts ergänzt); Loescher-/Colibrì-Angaben in `inhalte/` stammen aus Gemini und sind unbestätigt. Der gespeicherte KI-Formularstand (`KI_KEY`) älterer Sitzungen kann „Transkript anzeigen“ noch angehakt haben.

### 7j · Ladezeit gemessen, Wiederaufruf und Offline-Betrieb (22.12.2026)
- Messung (Playwright, Handy-Profil: CPU 4× gedrosselt, „Slow 4G“ 562 ms RTT / 1,5 Mbit/s, Server wie GitHub Pages mit gzip und HTTP/2, Median aus 5): **Erstbesuch** ≈ 10,6 s bis zur Startseite, fast nur Netz (1,69 MB gzip, 60 Anfragen; `stock-data.js` allein 0,9 MB gzip = 53 %). Skriptarbeit nur ≈ 1,2–1,5 s (davon `stock-data.js` Parsen/Kompilieren ≈ 0,4 s, `app.js` Start ≈ 0,25 s). **Wiederaufruf** nach Ablauf des Browser-Caches (GitHub Pages: 10 min) vorher ≈ 2,6–2,8 s mit 59 Nachfragen beim Server, jetzt ≈ 2,1–2,4 s mit 2 Anfragen; bei sehr schwachem Netz (2 s RTT) ≈ 5,8 s → ≈ 3,3–5 s.
- `sw.js` neu: Startseite online weiterhin immer vom Netz; dazu `versionen.json` (Prüfsumme je Datei, `werkzeuge/versionen.cjs`, nur im build-Schritt, nicht committet). Unveränderte Dateien kommen ohne Netz aus dem Speicher, geänderte frisch und erst nach Prüfsummen-Vergleich gespeichert. Jede Fassung wird vollständig abgelegt (`daje-app-<Fassung>`), bevor sie die vorige ersetzt: ohne Netz nie alte App mit neuen Daten gemischt. Ohne/unpassendes Verzeichnis: altes Verhalten (Netz zuerst, Ablage `daje-offline-v1`). Lernstände (localStorage) werden nicht berührt. Test: `portal/tests/offline.e2e.cjs` (CI und `pruefen.py --browser`).
- Geprüft und verworfen: Grundstock als JSON (`JSON.parse`) statt JS-Literal: ≈ 0,3 s weniger Skriptzeit, aber +10 MB Speicher (Zeichenketten werden nicht mehr geteilt) – schlecht für alte Handys. Gemeinsame Zeichenketten-Tabelle im Bündel: nur −3,6 % gzip.
- Größter offener Hebel für den Erstbesuch: Grammatikpakete (5,1 MB roh / ≈ 0,74 MB gzip) erst nach der Startseite laden. Dafür müssten alle ≈ 60 synchronen Zugriffe (`contentList('grammar')`, `findTask`, `STOCK_PACKAGES` in portal/konto/publish/hoerblatt/gate/grammatik/cils/pruefung/aufgabe/worksheet/views/…) mit „noch nicht geladen“ umgehen; die Startseite zeigt u. a. „Weitermachen“ mit Grammatik aus dem Verlauf. Nicht umgesetzt (sichtbares Nachladen, hohes Risiko); würde den Erstbesuch auf ≈ 6 s bringen.

### 7k-grammatik-3-6 · Fachprüfung Grammatik Lernjahre 3–6 (22.12.2026)
- Quellen `werkzeuge/grammatik/anno3–6/*.txt` vollständig gelesen (jedes Thema, jeder Merkkasten, alle Fehler-/Sortier-/Lückenaufgaben). Italienisch, Lösungen und Sachangaben (Dante, Leonardo, Galileo, Regionen) waren fast durchweg korrekt.
- Hauptbefund: Merkkasten-Beispiele waren oft wörtlich Lösungen der Übungen (z. B. „Il modulo va compilato“, „In vacanza ci si alza tardi“, „Chi arriva tardi non trova posto“, „Studio italiano da due anni“). Rund 80 Beispielsätze in Merkkästen it/de durch gleichwertige neue ersetzt; Übungen unverändert.
- DE→IT-Übersetzung entfernt: „si“ (Jgst. 11) mc „Qual è la traduzione giusta?“ → „Quale frase è corretta?“ (deutsche Bedeutung nur in der Hilfe); „Riflessivi“ Tabelle mit italienischer Umschreibung statt deutschem Stichwort, Lückentext mit italienischem Infinitiv (deutsches Verb nur zum Vergleich).
- Einzelkorrekturen: mehrdeutige Option (a patto che … riporti), Zustandspassiv „è aperta“ → „viene aperta“, Komma zwischen Subjekt-Relativsatz und Verb (chiunque …) entfernt, „c’ho messo“ nicht mehr als Lösung. IDs und Aufgabenzahl unverändert.

### 7k-werkzeuge · Alle Werkzeuge geprüft: Bewertung, Tastatur, Neuladen (22.12.2026)
- **Faire Bewertung:** Akzent am Wortende als Apostroph getippt („e'“, „E'“, „perche’“, „sara'“, „ventitre'“, „lunedi'“) zählt als richtig, in Übungen (`content-contract.js` `sameText`: Lücken, Tabellen, Kurzantwort, Fehlerkorrektur, Satzergänzung, Sofortmarkierung), Wortschatz (`grading.js`, Rückmeldung „Richtig. Mit Akzent: …“), Verben und Zahlen (Status `apos`). Umgekehrt nicht: „pò“ bleibt falsch für „po'“; Fehlerkorrektur nimmt den unveränderten Fehler nie an. Zahlen hören: „1 000“ = 1000.
- **Tastatur:** Nach dem Prüfen liegt der Fokus auf „Weiter“/„Nächstes Verb“ (Eingabetaste prüft, zweite Eingabetaste führt weiter) in Wortschatz, Verben (alle Modi), Zahlen; Wortschatz-Runde setzt den Fokus ins Antwortfeld, Karten auf „Lösung zeigen“; Zuordnen und Mappen-Pfeile behalten den Fokus nach dem Neuzeichnen.
- **Fehler wiederholen:** Ergebnis von Verben-Runden und Zahlen bietet „Fehler wiederholen (n)“ (wie „Schwierige Wörter noch einmal“ im Wortschatz).
- **Neuladen:** Wortschatz-Runde (inkl. Entwurf) übersteht Neuladen (`app.js` `saveRound`/`restoreRound`, nur `sessionStorage` `daje-runde-v1`, Bewertungen werden nicht doppelt gezählt; Verlassen löscht sie). Lernende ohne Konto, die mitten in einer Übung aus Klassensitzung/Link neu laden, bleiben in der Übung statt auf der Willkommensseite (`aufgabe.js` `klRememberCtx`/`klRestoreCtx`, `sessionStorage` `daje-kontext-v1`).
- **Fehler behoben:** Einstellungen (Tagesziel, Sprache, Ansicht …) in einer offenen Übung sprangen auf „Heute üben“ (`render()` kennt jetzt `hoeruebung`). Sicherung eines zweimal importierten Profils ließ sich nicht mehr öffnen (Name > 40 Zeichen, Zusatz „· importiert“ jetzt nur einmal). Unterrichtsmappe zählte gelöschte Übungen mit und die Pfeile tauschten mit unsichtbaren Einträgen. Leere KI-Antwort: klare Meldung statt „kein JSON-Objekt“. Tagesziel-Text „verschiedene Wörter pro Tag“ (zählt Wörter, nicht Übungen). Kasten „Live stellen (nur Betreiber)“ nur noch mit GitHub-Zugang oder als Administrator. Lautsprecher in Verben/Zahlen als Liniensymbol statt Emoji.
- **Tests:** `portal/tests/werkzeuge.e2e.cjs` (11 Prüfungen, in `pruefen.py --browser` und CI), Ergänzungen in `grading`, `verbs`, `zahlen`, `uebungen`, `ki`-Tests. Übersetzungen: `werkzeuge/i18n/rows_werkzeuge.py`.
- **Geprüft ohne Befund:** Hörübungen (Antworten überstehen Neuladen), Merkliste/Verlauf, Konto-Formular (Meldungen ohne Netz), QR-Dialog, Studio-Import mit kaputter Datei, CILS-Generator.
- **Offen:** Verben-/Zahlen-Runden (10 Aufgaben) überstehen Neuladen nicht (bewusst, kurz); „Tagesziel“ zählt Wortschatz, nicht Grammatik/Hören; QR-/Reihen-Links (`?hoeren=`, `?reihe=`) führen Lernende ohne Konto auf die Willkommensseite (Anmeldepflicht – Klassenlink nutzen); Supabase-Teile (Klassensitzung live, Konto-Sync) nur Client-Logik geprüft.

### 7k-Geräte · iPhone, iPad, Computer und Beamer (22.12.2026)
- Bestandsaufnahme mit Bildschirmfotos (16 Abläufe × 11 Geräte: iPhone 15/SE als App mit sicheren Bereichen, iPhone quer im Browser, iPad 11″ hoch/quer, 13″ quer, Split View 320/375/507 px, Computer 1440×900, Beamer 1280×720; hell und dunkel). Skript: Arbeitsordner `geraete/inv.cjs` (nicht im Repo), App-Nachbildung = `native.js`/`native.css` eingebunden, `Capacitor.isNativePlatform` vorgetäuscht, `env(safe-area-inset-*)` durch feste Werte ersetzt.
- **App, Statusleiste (Fehler):** Mit `contentInset: never` begann der Inhalt bei y = 0, Logo und Umschalter lagen unter Uhr/Dynamic Island, beim Scrollen lief Text unter die Statusleiste. Jetzt: Handy rückt den Arbeitsbereich um den sicheren Bereich ein, iPad lässt Kopfzeile/Seitenleiste wie eine iOS-Navigationsleiste darunter reichen, dazu ein Glasstreifen über der Statusleiste (nur `html.native-app`).
- **App, Wischen = Zurück:** `DajeBridgeViewController.capacitorDidLoad` setzt `allowsBackForwardNavigationGestures` (WKWebView kennt die Geste sonst nicht; `verlauf.js` führt jede Ansicht als Verlaufseintrag). Auf echtem Gerät prüfen.
- **Handy/iPad hochkant:** Tab-Leiste weicht beim Herunterscrollen aus und kommt beim Hochscrollen/am Seitenende zurück (wie iOS 26); die Korrekturleiste rückt dann an den unteren Rand (Daumenreichweite). `body.tb-min` aus `shell.js`, nur ≤ 860 px. iPhone quer/geringe Höhe: flache Tab-Leiste (Symbol neben Text), Lernkarte passt in die Höhe.
- **Grammatikübung:** 403 Übungen haben keinen eigenen Merkkasten – 196 davon zeigen jetzt den Merkkasten ihres Themas (`grammarRuleOf` in `views.js`). Übungen ganz ohne Seiteninhalt stehen am Computer/iPad quer in einer ruhigen Spalte (`.is-solo`) statt neben einer leeren Spalte. Merkkasten aufgeklappt nur, wo er neben der Übung steht (> 860 px); iPad hochkant/Handy eingeklappt.
- **Beamer-Ansicht (Lehrkräfte, ab 861 px):** Knopf mit Bildschirm-Symbol in der Kopfzeile. Ohne Navigation, Kopf-/Fußzeilen-Links und Lehrkräfte-Leiste, Inhalt vergrößert (`zoom`, drei Stufen A−/A+, Schlüssel `daje-beamer-v1`), am Computer Vollbild; „Lösungen einblenden“ in der Beamer-Leiste, wenn die Übung es anbietet. Esc, „Beamer beenden“ oder Wechsel zu Lernenden beendet. theis-Logo/© bleiben in der Fußzeile.
- **Tastatur:** Strg/⌘ + Eingabe korrigiert die geöffnete Übung (Computer, iPad mit Tastatur); Eingabe springt wie bisher zur nächsten Lücke.
- Lehrkräfte-Werkzeuge einer Übung am Handy zweispaltig; Verben-Lernjahr-Reiter in Split View 320 px ohne Querscrollen.
- Alles in einem CSS-Block am Ende von `app.css` („Geräte: iPhone, iPad, Computer und Beamer“); JS am Ende von `shell.js`; Texte `werkzeuge/i18n/rows_geraete.py`.
- Geprüft und belassen: untere Tab-Leiste auf dem iPhone (passt, keine Änderung der Navigation); Querscrollen auf keinem Gerät/Ablauf; Hover-Zustände für Maus/Trackpad vorhanden.
- Offen (echtes Gerät): Wischgeste und Glasstreifen in der App; Tastatur-Verhalten mit `tb-min`; Ziehen (Drag) in der Beamer-Ansicht (CSS `zoom`) mit Maus prüfen.

### 7k-Orientierung · Suche, Anordnung, Zurück-Wege (22.12.2026)
- Aufgabentests mit Playwright (iPhone 390 px, Computer 1440 px; Skripte und Bilder im Scratchpad, nicht im Repo): 12 typische Aufgaben von Lernenden (Jgst. 9 und 12) und Lehrkräften, Taps und Irrwege vorher/nachher gezählt.
- **Neue Suche** (`suche.js`, Ansicht `suche`, `?seite=suche`): Lupe oben (Computer: Aktionsleiste; iPhone/iPad: neben dem Umschalter), Suchfeld auf beiden Startseiten (Lehrkräfte: ersetzt die alte „Material suchen“-Suche, die nur Hörübungen fand). Treffer in Gruppen: Bereiche (Verben, Einstellungen, Rechtliches …; Mappe/Klassenlink nur für Lehrkräfte), Grammatikthemen (mit Lernjahr · Klasse · Lektion), Lektionen der Lernjahre („Lektion 3“, „Roma“ → Buch öffnet sich an der Lektion) und Wörter, Hörübungen. Nutzt nur vorhandene Knöpfe/Handler (`data-nav`, `data-gr-topic`, `data-lesson`, `data-ws-open` …).
- **Deutsche Fachbegriffe** (`dajeSuche.match`, Liste `GRAMMATIK` in `suche.js`): „Perfekt“ → passato prossimo, „Konjunktiv“ → congiuntivo, „Zukunft/Futur“ → futuro, „Imperfekt“, „Passiv“, „indirekte Rede“, „Bedingungssatz“, „Relativsatz“ … Nur Zuordnung gängiger Grammatikbegriffe zu Wörtern der Thementitel, kein neuer Inhalt; gilt nur für den Thementitel (sonst fände „Zukunft“ alles aus „Lavoro e futuro“) und nur am Wortanfang („passato prossimo“ nicht in „trapassato prossimo“). Auch in der Grammatiksuche und in „Übungen schnell zusammenstellen“ der Mappe.
- **Lernjahr = Klasse** wie bei den Büchern im Wortschatz: Lernjahr-Reiter in Grammatik, Verben, Neu würfeln zeigen „Klasse 8 … 13“ (Lj. n = Jgst. 7 + n, belegt durch die Lehrplan-Kürzel It8–It12/13 im Themenregister).
- **Wortschatz:** „Ganze Lektion üben“ an jeder Lektion (nur deren Abschnitte, ohne frühere Lernjahre). Ohne eigene Auswahl zählen frühere Lernjahre nicht mehr als „ausgewählt“ (vorher stand ohne Häkchen „1026 Wörter · 28 Abschnitte ausgewählt“ und „Auswahl üben“ übte das ganze Primo anno).
- **Zurück einheitlich** (`.back-link` oben links): Verben, Neu würfeln → Grammatik; Heute üben, Wörter nachschlagen, Buchansicht → Wortschatz (vorher teils fehlend, teils „← Wortschatz“ als Text).
- **Keine Sackgassen:** „Klasse starten“ mit leerer Mappe öffnet die Mappe mit „Übungen schnell zusammenstellen“ (vorher nur Hinweis). Prüfungstraining ohne Übungen bietet Lernenden „Grammatik üben“ und „Hörverstehen“. „Grammatik/Wortliste/Hörübung mit KI“ auf der Lehrkräfte-Startseite öffnen direkt das passende Formular (vorher drei Knöpfe mit demselben Ziel). Das „Mehr“-Blatt benennt Bereiche wie die Seitenleiste (Lehrkräfte: „Meine Sammlung“, „Lernübersicht“).
- **Textgröße** (Einstellungen → Darstellung: normal / größer / groß): `prefs.textSize` im bisherigen Schlüssel `ecco-look-v1`, `html[data-textsize]`, CSS-`zoom` nur auf `#main` (Druck unverändert). Grund: in der iOS-App ist Zoomen gesperrt. **Auf echtem iPhone/iPad prüfen**, ob Ziehen in Übungen bei „groß“ trifft (Chromium geprüft: Trefferflächen stimmen, kein Querscrollen).
- Grammatik am Handy: die drei Trainer als kompakte Reihe, Suche/Lernjahr/Themen rücken nach oben.
- CSS: ein Block „Orientierung: Suche, Zurück, Lernjahr/Klasse, Textgröße“ am Ende von `app.css`. Übersetzungen: `werkzeuge/i18n/rows_suche.py`.
- Offen: Hörübungen gibt es nur auf A2/B1 (B2-Aufgabe nicht lösbar, Inhaltsfrage). Lernjahr 5 und 6 haben dieselben 17 Themen (It12/13). „Weitermachen“ kennt nur Grammatik und Hören, nicht Wortschatzrunden. CILS-Training (Generator) und Prüfungstraining (Bibliothek) sind zwei Namen für Verwandtes – bei Bedarf umbenennen.

### 7k-Lernfluss · Weitermachen, Lernjahr 5/6, Namen, erster Besuch (22.12.2026)
- **Weitermachen** (Startseite Lernende, genau eine Karte, `views.js` `weiterKarte`): offene Wortschatz-Runde hat Vorrang („Weitermachen · Wortschatz · Karten“, „Lektion 3 · Roma“, „Secondo anno · Klasse 9 · Karte 4 von 10“, Knopf „Runde fortsetzen“). Sonst das Neueste aus Grammatik/Hörübung (Verlauf im Profil) und Wortschatz/Verben/Zahlen. Neuer Schlüssel `daje-weiter-v1` (je Lernprofil-ID: nur Auswahl + Übungsart; Wortschatz als Abschnitt-Schlüssel `{secs, opt}`, Einzelliste als Wort-IDs ≤ 800, „Für heute üben“ als `{rec:1}`), keine Bewertungen. Verben (Blitzrunde/Tabelle geprüft) und Zahlen (Runde gestartet) melden sich über `weiterMerken`.
- Runde pausieren: Wechsel über Navigation löscht die Runde in `daje-runde-v1` nicht mehr (Zeitstempel `t`, Name `me`, Herkunft `fr` neu im Eintrag, alte Einträge bleiben lesbar). Schließen (×), Rundenende, „Zur Auswahl“ und Profilwechsel löschen sie.
- **Zurück aus der Runde** (`app.js` `leaveRound`): × und „Zur Auswahl“ führen dorthin, wo die Runde begann (offenes Buch im Wortschatz, Hörübung, Startseite), vorher immer auf die alte Seite „Heute üben“ (Primo anno, Unità 1).
- **Lernjahr 5/6 = ein Reiter** „5./6. Lernjahr · Klasse 12/13“ (`grammatik.js` `grYear`, `grMerged`, `grTwin`): LehrplanPLUS It12/13 ist eine gemeinsame Qualifikationsphase. Gleichnamige Themen (it12-…/it13-…) sind eine Karte („Klasse 12 und 13“), die Themenseite schaltet zwischen Klasse 12 und 13 um (jeweils eigene Übungen und Merkkasten). Themen- und Aufgaben-IDs unverändert; gespeichertes Lernjahr 6 (`daje-grammatik-v1`) wird als 5 gelesen. Auch: „Als Nächstes in der Grammatik“, Themenzahl auf der Startseite, Mappe „schnell zusammenstellen“ (jetzt mit Quarto und Klasse 12/13), Lernübersicht (Klasse 12/13 am Thema).
- **Namen:** Bibliothek bleibt „Prüfungstraining“ (Lernende und Lehrkräfte); der KI-Generator für Lehrkräfte heißt „CILS-Aufgaben erstellen“ (vorher „CILS-Training“ bzw. „CILS-Generator“). Dashboard-Karte „CILS-Aufgaben“.
- **Erster Besuch:** Karte „In welcher Klasse bist du?“ (8–13) auf der Startseite, solange noch nichts geübt und nichts gewählt wurde; stellt Grammatik, Verben und Neu würfeln aufs Lernjahr (Schlüssel `daje-jahrgang-v1`), verschwindet danach.
- Kleinigkeiten: iPhone-Tab „Mehr“ ist im Prüfungstraining markiert; Kachel „Zahlen, Uhrzeit, Datum“ heißt überall gleich.
- Tests: `werkzeuge.e2e.cjs` +3 (Weitermachen mit Wortschatz inkl. Zurück ins Buch, Reiter 5/6 inkl. Übernahme von Lernjahr 6, Klassenwahl). Übersetzungen `werkzeuge/i18n/rows_lernfluss.py`. CSS-Block „Lernfluss“ am Ende von `app.css`.
- **Offen:** Prüfungstraining hat für Lernende auf keinem Niveau freigegebene Übungen (Inhaltsfrage; Seite bietet Grammatik/Hören an). Merkkasten-Tabellen im Lernjahr 5/6 auf dem iPhone sehr schmal (Design). Neu würfeln meldet sich nicht bei „Weitermachen“. Willkommensseite (ohne Konto) nicht verändert.

### 7k-design4 · Design-Runde 4: Feinschliff, Zoom-Sicherheit, Start ohne Springen (22.12.2026)
- Vorgehen in drei Durchgängen (Bildschirmfotos iPhone 393×852 als App, iPad 1194×834, Computer 1440×900, Beamer 1280×720; hell/dunkel; Farbwelten heft, graphit) → Kritik → Änderung. Skripte und Bilder im Arbeitsordner `design4/` (nicht im Repo).
- **Kopfzeile (Computer, iPad quer):** vorher halbtransparent mit nach unten ausblendender Maske – beim Scrollen schimmerten Kacheln und Text halb lesbar durch (z. B. Zahlen-Trainer). Jetzt oben ohne Grund, ab 4 px Scrollen deckendes Glas (93 % Fläche + Unschärfe) mit Haarlinie, wie eine iOS-Navigationsleiste (`body.is-scrolled` aus `shell.js`). In der App ebenso der Glasstreifen unter der Statusleiste (oben kein sichtbares Band mehr). Glas-Farbwelt bleibt durchscheinender (80 %).
- **Rückmeldung Verben/Zahlen:** „Lösung: …“ war schwarz. Jetzt Farben wie in den Übungen: falsch rot mit ✕-Kreis, richtig grün mit ✓, Akzent orange mit „!“; die eingetippte Antwort ist farbig umrandet. Tabelle der Verben: falsche Zeile rot.
- **Ziehen bei `zoom` (Risiko Textgröße/Beamer):** Umstellung auf rem geprüft und verworfen (676 `font-size` in px gegen 143 in rem; zu groß und riskant). Stattdessen `dajeZoom` in `uebung-ui.js`: misst einmal, ob der Browser `getBoundingClientRect` in Bildschirm-Pixeln liefert (Chromium ≥ 128) oder durch den zoom teilt (älteres WebKit), und rechnet Rechtecke immer in Bildschirm-Pixel um; der Zieh-Schatten bekommt den zoom des Originals. Genutzt in Übungen (Ordnen, Zuordnen, Wortkasten) und in der Mappe (`worksheet.js`).
- **Fehler behoben:** In der Beamer-Ansicht überschrieb eine gewählte Textgröße die Beamer-Stufe (A−/A+ ohne Wirkung). Jetzt gilt in der Beamer-Ansicht nur die Beamer-Stufe.
- **Zurück = vorige Stelle:** `verlauf.js` merkt die Scrollposition je Verlaufseintrag (`history.scrollRestoration = 'manual'`); neue Ansichten beginnen oben, Zurück/Wischen führt an die vorige Stelle.
- **Start ohne Springen:** Seitenleiste, Kopf- und Fußzeile aus `index.html` werden in `setupShell` umgebaut und sprangen am Computer beim Start (CLS 0,15). Bis `html.shell-ready` unsichtbar (spätestens nach 2,5 s sichtbar, falls ein Skript fehlt): CLS jetzt ≈ 0,002 (iPhone war schon 0).
- **Kleinkram:** Beamer-Knopf-Symbol in der Kopfzeile mittig; Beamer-Leiste im Ruhezustand lesbarer (55 → 82 %), Hover/Antippen; Suche am Computer auf 860 px Zeilenlänge, Fokusring und Antippen wie bei den Karten; Antippen-Rückmeldung (scale 0,97) einheitlich auf Knöpfen, Chips, Reitern (nicht bei reduzierter Bewegung); ausgewogene Umbrüche (`text-wrap: balance`) für Merkkasten-Titel, Suchtreffer, Kacheln, Zurück-Links. Textgröße heißt jetzt „normal / groß / sehr groß“ (vorher „größer“ vor „groß“, missverständlich; Übersetzung `werkzeuge/i18n/rows_design4.py`).
- **Tests:** `werkzeuge.e2e.cjs` +4 Prüfungen: Ziehen bei Textgröße „sehr groß“, in der Beamer-Ansicht (größte Stufe zusammen mit Textgröße), mit nachgebildetem älterem WebKit (schlägt ohne `dajeZoom` fehl), Zurück an die vorige Scrollposition.
- CSS: Block „Design-Runde 4: Feinschliff der neuen Teile …“ am Ende von `app.css`; JS am Ende von `shell.js`.
- **Offen (echtes Gerät):** Ziehen mit Finger bei Textgröße „sehr groß“ auf iPhone/iPad (nur Chromium und nachgebildetes WebKit geprüft); ob die WebKit-Fassung der App `getBoundingClientRect` schon standardisiert liefert, misst `dajeZoom.isLegacy()` zur Laufzeit.

### 7k-schlusspruefung · Schlussprüfung vor TestFlight-Build 5 (22.12.2026)
- **Neuer Test `portal/tests/rundgang.e2e.cjs`** (in `pruefen.py --browser` und CI-Job „pruefen“, ca. 35 s, ohne Bilder; `RUNDGANG_FOTOS=<Ordner>` legt Bildschirmfotos ab, `RUNDGANG_GERAETE=iphone,…` grenzt ein): 38 Ansichten (alle `PAGES` aus `verlauf.js`, dazu Grammatikthema/-übung korrigiert, Verben-Abfrage, Wortschatz-Buch und -Runden Karten/Schreiben/Zuordnen, Hörübung, Einstellungen, „Mehr“-Blatt, Lehrkräfte: Start, Unterricht, Klassen, CILS, Mappe, Beamer mit Textgröße) auf iPhone 393×852 als App (native.js/native.css eingebunden, sichere Bereiche 59/34 px), iPad quer/hoch, Computer 1440×900 und 320 px, hell und dunkel (304 Ansichten). Meldet Seitenfehler/console.error, Querscrollen, Elemente über dem Rand, abgeschnittenen Text, Überlappung in der Kopfzeile, umbrechenden Umschalter, sichtbaren Beamer-Knopf auf dem iPhone.
- **Befunde → behoben:** Umschalter Lernende/Lehrkräfte brach bei 320 px (iPhone SE 1, Split View) in zwei Zeilen (unter 360 px nur App-Symbol ohne Schriftzug). Platzhalter des Suchfelds auf der Startseite brach bei 320 px um und wurde abgeschnitten (jetzt einzeilig mit „…“). Abstand Suchfeld → nächste Karte 54–58 px (jetzt 32–36). Beamer auf 1280-px-Projektor/iPad quer: zwei Spalten nach dem Vergrößern zu schmal (Ergebnis Wort für Wort, Korrekturleiste gequetscht) → unter 1500 px eine Spalte. Wortschatz-Auswahlleiste: bei eingeklappter Tab-Leiste blieb eine leere Leiste „0 Wörter · 0 Abschnitte“ stehen und Inhalt lief darunter durch (jetzt am unteren Rand; ebenso 861–899 px). „Weitermachen“ steht vor der Klassenwahl. Lehrkräfte: Seitentitel „Meine Sammlung“ wie in der Navigation (vorher „MERKLISTE“).
- **App (`ios-app/web`):** Beamer-Knopf auf dem iPhone ausgeblendet (`html.native-phone`), auf dem iPad bleibt er (AirPlay/Adapter). Eigene Dateien mit `target="_blank"` (Lizenztexte, CILS-Aufträge `.md`) öffneten in WKWebView nichts → Safari-Ansicht der Webfassung. `web-kopieren.cjs` lässt auch `versionen.json` weg (läuft: 120 Dateien, 11,8 MB, `suche.js` dabei). `uebergabe/IOS-APP.md`: Punkte 7/9 ergänzt, Text „Was testen?“ für Build 5.
- **Geprüft ohne Befund:** axe-core (WCAG 2.1 AA, ernst/kritisch) auf Start, Suche, Grammatikübung, Lehrkräfte-Start, Beamer – hell/dunkel, iPhone/iPad/Computer: keine Befunde; Symbolknöpfe (Suche, Beamer, A−/A+, Teilen, Darstellung) haben Namen; bei „Bewegung reduzieren“ laufen keine Animationen beim Seitenwechsel. Texte der Hauptansichten (du-Form, Merkliste, Lernjahr/Klasse, Akzente): keine Fehler gefunden. Downloads laufen alle über `a[download]` (vom Teilen-Menü abgefangen); `navigator.share` in der Redaktion fällt auf Download zurück.
- CSS: Block „Schlussprüfung Build 5“ am Ende von `app.css`.
- **Offen:** Startseite (wiederkehrend) nennt „0 von 10 Wörtern“ im Ring und im Satz daneben (doppelt, Textänderung bräuchte neue Übersetzungen). Auf echtem Gerät: AirPlay mit Beamer-Ansicht, Safari-Ansicht für lokale Dateien (setzt veröffentlichte Webfassung unter daje.theisapps.de voraus).

### 7k-gemischt · Wortschatz „Gemischt“: Übungsarten im Wechsel (23.12.2026)
- **Neue Übungsart „Gemischt“** (`mode: 'mix'`) überall, wo die Übungsart gewählt wird: Wortschatz-Dialog (Lektion/Auswahl, `wortschatz.js`), Wortlisten-Dialog (`portal.js showVocabularySet`), „Heute üben“ (`app.js home`), Link-Parameter `?modus=mix`. Logik in **`portal/dist/gemischt.js`** (neu, in `index.html` nach `features.js`).
- **Abstufung je Wort** nach Lernstand: neu/schwierig → erkennen (Zuordnen-Block aus 4–5 eindeutigen Paaren, je 8 solcher Wörter ein Block, höchstens 2; sonst „Auswählen“ und Karten im Wechsel); einmal geübt (Stufe 0) → Karten; ab Stufe 1 → Schreiben. Reihenfolge: erkennen → erinnern → schreiben. Gibt es nur eine Art (z. B. lauter sichere Wörter), wird mit der nächstliegenden abgewechselt.
- **„Auswählen“** (neu, nur in Gemischt): italienisches Wort, vier deutsche Bedeutungen (Bausteine `.vb-opts/.vb-opt` aus dem Verbtrainer), falsche Bedeutungen möglichst gleicher Form (Nomen/Verb/Ausruf); Zifferntasten 1–4, danach Eingabetaste „Weiter“.
- **Ankündigung:** über jeder Karte Etikett „Karten / Schreiben / Auswählen / Zuordnen“ mit Kurzanleitung; nach der Antwort „Als Nächstes: …“, wenn die Art wechselt. Zähler „n / gesamt“ zählt Wörter (auch im Zuordnen-Block).
- **Bewertung:** Karten und Schreiben wie bisher. Erkennen beim ersten Versuch zählt fürs Tagesziel, die Stufe steigt nicht (`rateAssistedWord` bei neuen Wörtern, bei bekannten nur Aktivität); falsch ausgewählt = nicht gewusst (Stufe 0). Falsche Paare beim Zuordnen landen nur in „Schwierige Wörter noch einmal“ (wie im Modus Zuordnen).
- **Neuladen/Weitermachen:** `daje-runde-v1` speichert zusätzlich `ks` (Arten), `bk` (Blöcke), `ch` (Auswahlmöglichkeiten), `mt` (angefangener Zuordnen-Block); „Weitermachen · Wortschatz · Gemischt“ (`views.js WEITER_MODES`). Rundenende zeigt, wie viele Wörter in welcher Art geübt wurden. Haptik (App): Auswählen und jedes Paar beim Zuordnen (auch im Modus Zuordnen).
- Texte: `werkzeuge/i18n/rows_gemischt.py`. CSS: Block „Gemischte Wortschatz-Runde“ am Ende von `app.css`. Tests: zwei Prüfungen in `portal/tests/werkzeuge.e2e.cjs`.

### 7k-app6 · App-Build 6: Fenster, Antippen, Farbwelten gekürzt, daje-Feinschliff (23.12.2026)
- **Befunde aus TestFlight Build 5 (iPhone, Fotos des Betreibers):**
  - „Welchen Lernstand behalten?“ ohne Innenabstand, Text links abgeschnitten. Ursache: Der Konto-Dialog behielt nach dem Anmelden die Klasse `is-auth` (Anmelde-Aussehen mit `padding: 0`), `syncChoose` (konto.js) nahm sie nicht weg → jetzt entfernt. Kein WebKit-Fehler.
  - Einstellungen unten abgeschnitten, oben unter der Statusleiste: Fenster `max-height: 90vh` mittig im ganzen Bildschirm, darin der Scrollbereich `100dvh − 120 px` mit `overflow: hidden` außen → das Ende lag außerhalb. Jetzt Spalte (Kopf fest, Inhalt scrollt, `padding-bottom` mit `env(safe-area-inset-bottom)`), auf dem Handy (≤ 640 px) ein Blatt von unten bis zum Rand, oben 10 px unter der Statusleiste.
  - Regel für alle Fenster (`dialog[open]` außer Blättern): mittig zwischen Statusleiste und Home-Balken (`top/bottom` = sichere Bereiche), höchstens `--dlg-max` = sichtbare Höhe − sichere Bereiche − 24 px. Anmelde-Fenster: rechte Spalte nie höher als das Fenster, bei geringer Höhe (iPhone quer) scrollt es als Ganzes (vorher Vorteile-Liste links abgeschnitten). Toast in der App unter der Statusleiste.
- **Antippen (Rundgang mit Finger, 393×852 als App, ~550 Elemente in 18 Ansichten, je Tipp frisch geladen):** jede Fläche reagiert beim ersten Tippen (Ansicht, Zustand, Fenster oder Safari-Ansicht). Gefunden und behoben: (1) Hör-Karten zeigten das Abspiel-Symbol nur bei `:hover` (opacity 0 → 1) – auf iOS schluckt WebKit dann den ersten Tipp; auf Touch jetzt immer sichtbar. (2) „Ausprobieren“ bei Hör- und Wortschatz-Tipps warf in features.js einen Fehler (Tipp nicht in `LEARNING_TIPS`; extras2.js führte die Aktion trotzdem aus). Externe Links (Impressum, Studien) gehen über native.js in die Safari-Ansicht (geprüft: `Browser.open`). `touch-action: manipulation` für alle Bedienelemente in der App. Skript: Arbeitsordner `app6/antippen.cjs` (nicht im Repo, dauert ~10 min).
- **Farbwelten:** Graphit, Wald und Tageslicht (`graphit`, `wald`, `tag`) entfernt (app.js `themeList`, einstellungen.js, intro.js; 24 CSS-Regeln mit Skript, nur Regeln, deren Selektoren ausschließlich diese Farbwelten betrafen). Gespeicherte Wahl (auch die früher umgeleiteten salbei, laguna, apple, klar) → `daje`, sofort gespeichert; Schlüssel `ecco-look-v1`, Helligkeit und Schrift bleiben. Übrig: daje, Pop, Glas, Heft. Test in e2e.test.cjs (Schritt Farbwelten).
- **daje-Feinschliff (drei Durchgänge, Fotos iPhone hell/dunkel, iPad, Computer):** Einstellungen als gruppierte Liste wie in iOS (getönter Grund, weiße Karten, Haarlinien 0,5 px, Kopf mit Haarlinie erst beim Scrollen); Auswahl als Segment (heller „Daumen“ mit feinem Schatten, Schrift in Akzentfarbe statt violettem Vollblock; auf dem Handy volle Breite, einzeilig); Farbwelt-Karten mit kleiner Vorschau, Haken, ohne Silbentrennung. Gewählte Chips/Pillen sonst (z. B. „Alle Stufen“) getönt mit Akzentschrift. Fenster: 28 px Rundung, Schatten in Schichten, ruhiger Hintergrund. Lernstand-Frage: zwei Wege mit Hinweis mittig darunter. „Mehr“-Blatt: Karten auf getöntem Grund, Symbole in getönten Kreisen. Tab-Leiste: dichteres Glas (92 %, Inhalt schimmerte durch), aktiver Bereich als getönte Pille. Kontraste geprüft (Akzentschrift auf Segment/Chip ≥ 7:1 hell, ≥ 10:1 dunkel). Gemischte Wortschatz-Runde (7k-gemischt) in hell/dunkel durchgesehen; Titel im Übungsfenster bricht nicht mehr vor „·“ um.
- **Test:** `rundgang.e2e.cjs` prüft jetzt jedes Fenster/Blatt (Einstellungen, Mehr, Lernstand-Frage nach Anmeldung, Konto, Teilen, QR, Wortschatz üben, Vokabelset, Mappe, Klassenlink, Unterricht): liegt es zwischen Statusleiste und Home-Balken, Inhalt ≥ 14 px vom Rand, nach dem Scrollen ans Ende alles sichtbar. Mit dem Stand von Build 5 meldet er 16 Befunde (die beiden Fotos des Betreibers eingeschlossen), jetzt keine.
- CSS: Blöcke „Fenster und Blätter: sichere Bereiche …“ und „daje-Farbwelt, Feinschliff 5 …“ am Ende von `app.css`.
- **Offen (echtes Gerät):** Blatt-Höhe mit eingeblendeter Tastatur (Einstellungen haben keine Eingabefelder, Anmelde-Fenster schon); Verben-Chips zeigen ihre Wahl nur mit Klasse `on` (kein `aria-pressed`), deshalb ohne den neuen getönten Stil.

### 7k-a11y7 · App-Build 7: iPhone, iPad und Barrierefreiheit (23.12.2026)
- **Vorgehen** in drei Durchgängen (Bestand → Behebung → Kontrolle) mit Skripten im Arbeitsordner `b7/` (nicht im Repo): axe-core 4 (WCAG 2.1 AA + best practice) auf 33 Ansichten × iPhone-App/iPad quer/Computer × hell/dunkel; eigene Prüfungen (Namen, h1, Landmarken, Fokus, Tippflächen samt unsichtbarer `::after`-Fläche, Treffer-Test „was liegt unter der Mitte jedes Knopfs“), Tastatur am iPad/Computer, Bildschirmtastatur nachgebildet (Höhe 500 px nach Tippen ins Feld), Textgröße „sehr groß“ auf iPhone 15 und SE. Fotos: Arbeitsordner `b7-geraete/`.
- **Befunde → behoben:**
  - Hinweis oben (Toast, 4 s) lag auf dem iPhone über Lernende/Lehrkräfte und Suche und **fing die Tipps ab** → `pointer-events: none`.
  - Fokus blieb nach dem Seitenwechsel auf dem Navigationsknopf bzw. fiel auf `body` → nach Eingabe (Tippen/Klick/Taste) springt er auf die h1 der neuen Ansicht (`nav`, `openListening`, `hwShow`, `klOpen`, Rundenbeginn; nicht beim Laden, nicht wenn die Ansicht selbst ein Feld fokussiert), ohne sichtbaren Rahmen (`.focus-target`). JS am Ende von `shell.js`.
  - Wortschatz-Runden (Karten, Schreiben, Zuordnen, Gemischt) hatten keine Überschrift → unsichtbare h1 mit dem Namen der Übungsart.
  - `lang="it"` fehlte an Übungstiteln (h1, Karten-Titel), Grammatikthema, „Verbi.“, „Numeri e ore.“, Lernjahr-Büchern und an der vorgelesenen Aufgabenstellung (`legend`) → ergänzt (Inhalt der Aufgaben war schon ausgezeichnet). VoiceOver liest damit mit italienischer Stimme.
  - Fenster: Tab lief aus dem Fenster heraus → bleibt im Fenster (Esc und Rückkehr zum Auslöser gab es schon). Pfeiltasten in Auswahlgruppen (Lücken-Auswahl, Reiter, Segmente, Verben-Chips, Antwortknöpfe) wechseln den Fokus. Lücken-Auswahl: nach der Wahl blieb kein Fokus (letzte Lücke) und der gewählte Knopf hatte keinen Namen → Fokus bleibt, Name „Lücke n: … (ändern)“.
  - Tippflächen auf Touch < 44 px (Knöpfe 40–42, Pillen 38, Schließen 36, Reiter/Chips 40, Fußzeilen-Links 19–20, Fragen-Punkte 39, Lücken-Auswahl 33 breit) → 44 px, meist unsichtbar über `::after` (Aussehen gleich), `.button` mindestens 44 px.
  - Kontrast: Phasen-Etikett („Primo ascolto“) 4,43 : 1 → dunkler (AA). Video-Knopf: Name passte nicht zum sichtbaren Text (axe) → Name = „Video abspielen“.
  - Bildschirmtastatur: Verben-Blitzrunde „Prüfen“ lag knapp unter der Tastatur → wird mit eingeblendet, wenn Feld und Knopf zusammen passen (Verben, Zahlen, Wortschatz schreiben). Akzent-Tasten brachen mit „'“ allein in eine zweite Zeile → eine Reihe (≤ 480 px). Anmelden mit Tastatur: Kopfbild nur noch Marke, E-Mail/Passwort bleiben über der Tastatur.
  - Textgröße „sehr groß“: Lernjahr-Bücher schnitten „Klasse 8“ ab → wachsen mit.
  - Verben-Chips (daje): gewählter Chip getönt mit Akzentschrift wie alle übrigen Chips (vorher violette Vollfläche).
- **Geprüft, ohne Befund bzw. belassen:** Landmarken (header/nav/main/footer), Esc schließt alle Fenster und gibt den Fokus zurück, Live-Region `#sr-live` liest Ergebnisse vor, Bewegung reduzieren, axe ernst/kritisch nach den Änderungen: keine. iPad 11″/13″ quer/hoch, Split View 507/375 px: Fenster mittig als Formblatt, zwei Spalten bei Übung + Merkkasten, keine Überläufe. Belassen (axe „moderate“, best practice): Kartenlisten mit h3 direkt unter der h1 (Hören, Neu würfeln, Wortschatz-Buch, Werkzeuge der Hörübung) – Überschriften-Navigation funktioniert; Ändern hieße neue Zwischenüberschriften (Texte).
- **Test neu:** `portal/tests/a11y.e2e.cjs` (ca. 10 s, in `pruefen.py --browser` und CI-Job „pruefen“, 61 Prüfungen): Namen, genau eine h1 je Ansicht, Tippflächen ≥ 44 px (iPhone), Live-Region und Ansage nach dem Korrigieren, `lang="it"`, Toast nicht antippbar, Fokus auf h1 nach Seitenwechsel, Tab bleibt im Fenster, Esc + Fokus zurück, Pfeiltasten und Fokus in der Lücken-Auswahl. Mit dem Stand von Build 6 schlagen 32 von 53 Prüfungen fehl.
- **Nach Zusammenführen mit 7k-start7 geprüft:** Meldung (Popover, `role="status"`) wird angesagt und fängt keine Tipps ab; Ergebnis-Medaille `.erg-medal` hat ihren Namen („x von y richtig“). Die einheitlichen Ergebnisse `.erg` (Verben, Zahlen, Wortschatz-Runde) wurden von der dauerhaften Live-Region nicht vorgelesen (neu eingefügt) → `shell.js` liest Medaille + Lob vor; im Test geprüft.
- CSS: Block „App-Build 7: iPhone, iPad und Barrierefreiheit“ am Ende von `app.css`.
- **Offen (echtes Gerät):** VoiceOver in WKWebView (Fokus auf h1, italienische Stimme), Verhalten der echten Tastatur (WKWebView verkleinert nur die sichtbare Fläche; nachgebildet wurde mit kleinerem Fenster), Hardware-Tastatur am iPad.

### 7k-start7 · Startseite, Meldungen, Ergebnisse, „Für heute üben“ gemischt (23.12.2026, für App-Build 7)
- **Meldung (toast):** vorher dunkler Balken oben, in der App unter der Statusleiste über Logo/Umschalter. Jetzt kleine Kapsel unten mittig, immer über den Leisten am unteren Rand: `toastPlace` (app.js) misst beim Zeigen Tab-Leiste, Korrigieren-Leiste, Wortschatz-Auswahl, Klassen-/Beamer-Leiste und setzt `--toast-bottom`. `#toast` ist ein Popover (`popover="manual"`, oberste Ebene), dadurch auch über offenen Fenstern sichtbar; ohne Popover-Unterstützung wie bisher. Nimmt keine Tipps an (`pointer-events: none`). Hell dunkle Kapsel, dunkel helleres Glas.
- **Meldungen ausgedünnt:** Nach dem Korrigieren kam „x von y richtig. Ergebnis gespeichert.“ zusätzlich zum Ergebniskasten → nur noch, wenn Speichern scheitert. Klassenwahl: „Klasse 9 ist eingestellt.“ statt „Klasse 9: Grammatik zeigt jetzt das 2. Lernjahr.“. Übrige Meldungen geprüft: Fehler, Bestätigungen von Nutzeraktionen (Kopieren, Sicherung, Konto) oder Lehrkräfte-Werkzeuge – bleiben.
- **Startseite Lernende:** Tagesziel nur im Ring (Satz „4 von 10 Wörtern heute geübt“ entfernt; stattdessen nur „n Wörter warten auf ein Wiedersehen.“ bzw. „Tagesziel geschafft. Bravo!“). Erster Besuch ohne leeren Ring „0 von 10“. Reihenfolge: Begrüßung → **eine Hauptaktion** (Weitermachen, beim ersten Besuch die Klassenwahl) → Suchfeld → Bereiche → zwei Grammatik-Vorschläge → drei Hörübungen (eine Reihe statt zwei) → Fortschritt/Merkliste. „Weitermachen“ als ruhige Karte mit Bereichssymbol statt großem Titelbild (das den Titel doppelt nannte); Untertitel Grammatik = Thema · Stufe statt „Italienisch · A1 · 1 Aufgabe“. Kacheltexte gekürzt (auch in der Grammatik-Übersicht gleich). Klassenwahl-Text kürzer.
- **Suche doppelt? Bewusst belassen:** Lupe in der Kopfzeile bleibt auf jeder Seite an derselben Stelle (Ausblenden nur auf der Startseite ließ den Umschalter beim Tab-Wechsel springen); das Suchfeld ist der große Einstieg auf der Startseite.
- **Ergebnisse einheitlich** (`views.js` `ergebnisMedaille`, `ergebnisLob`): Medaille mit Anteil als Ring (Goldpunkt bei alles richtig), Lob nach Ergebnis (Alles richtig! / Sehr gut! ≥ 80 % / Gut gemacht! ≥ 50 % / Bleib dran!), dann der nächste Schritt. Übung: „Fehler wiederholen“ (vorher „Nur die falschen noch einmal“), „Nächste Übung“. Wortschatz-Runde: Eyebrow „Wortschatz · Art“, „Fehler wiederholen (n)“ (vorher „Schwierige Wörter noch einmal“), „Noch eine Runde“ bzw. „Diese Wörter schreiben“, „Fertig“ (vorher „Zur Auswahl“ + „Mein Fortschritt“). Verben und Zahlen: eigene Ergebniskarte statt Einführungskarte mit Ergebniszeile. Fachwörter raus („Wiederholungsstufe“, „Einträge“, „Hilfestellung“).
- **Wortschatz-Übersicht:** „Aus den Hörübungen“ / „Wörter aus den Hörübungen“ / „Aus Hörübungen“ (dreimal) → Abschnitt „Hörverstehen“, Karte „Wörter aus den Hörübungen“.
- **„Für heute üben“ / „Runde starten“ / „Jetzt wiederholen“ / Weitermachen der Empfehlung** starten jetzt **Gemischt** (`features.js startRecommended`, Modus `mix`). Mit 1–3 fälligen Wörtern geprüft: kein Zuordnen-Block (braucht 4–5 Paare), stattdessen Auswählen/Karten/Schreiben; Runde endet, „Weitermachen · Wortschatz · Gemischt“.
- Lehrkräfte-Start: CILS-Karte kürzer. Lernende-Texte geprüft (Paket, Arbeitsfassung, Grundstock erscheinen nur für Lehrkräfte).
- Tests `werkzeuge.e2e.cjs` +4 (Startseite ohne doppeltes Tagesziel, Meldung über Tab-/Korrigieren-Leiste und über Fenstern, Ergebnis überall gleich, Empfehlung gemischt mit 1–3 Wörtern); Ergebnis-Abfragen in `aufgabentypen.e2e.cjs` lesen jetzt `.erg-medal[aria-label]`. Texte: `werkzeuge/i18n/rows_start7.py`. CSS: Block „Build 7: Startseite, Meldungen, Ergebnisse“ am Ende von `app.css`.
- **Offen:** Toast-Popover auf echtem iOS (WebKit ≥ 17 kann Popover) prüfen; Tab-Leiste weicht beim Scrollen aus – die Kapsel wird nur beim Zeigen platziert.

### 7k-empirie · Evidenzbasis für die Prüfrunden (23.12.2026)
- Neue Datei `uebergabe/EMPIRIE.md`: Befunde → Gestaltungsregeln → Prüffragen zu Lernpsychologie (Abruf, Abstände, Verschachteln mit Nuance „bei Wortlisten eher nachteilig“, Rückmeldung, Fehler, kognitive Last), Fremdsprachenlernen (Wortschatz, explizite Grammatik, korrektive Rückmeldung, Untertitel, MALL/Duolingo), Motivation (SDT, Gamification, Lernserien, Mindset-Replikationslage, Lob), UI (Apple HIG/Liquid Glass, WCAG 2.2, Fitts/Daumen, Schrift/Legasthenie, Hell/Dunkel, Antwortzeiten, Onboarding), Lehrkräfte (TAM, Orchestrierung, formative Beurteilung, Beamer).
- Jede Quelle mit Prüfstand: [✓] online bestätigt (30), [✓B] nur Bibliografie (9), [L] Literaturkenntnis (≈ 49; w3.org und PubMed waren gesperrt). Abschnitt 6 listet, was ausdrücklich nicht belegt ist.
- **Checkliste** (66 Punkte, M/S/K, nach Perspektive) in Abschnitt 7 – in jeder Runde abarbeiten. Abschnitt 8: 15 Empfehlungen mit Abgleich zum Code (Build 7). Größte offene Hebel: falsche Wörter in derselben Runde wieder einreihen; „Bleib dran!“ durch informierende Rückmeldung ersetzen; Serie bei Abriss nicht als Verlust zeigen (Wochensicht); `prefers-reduced-transparency` für alle Farbwelten und `prefers-contrast`; „Atkinson · leicht lesbar“ ohne Wirksamkeitsversprechen benennen; Kartenmodus: „Gewusst“ allein nicht bis zur höchsten Stufe.

### 7k-b8-lehrkraft · Lehrkraft-Seite, Build 8 (23.12.2026)
Grundlage: Prüfbericht `runde8/lehrkraft.md` (L2–L25) und Schüler-Befunde S8-13/17/18. Test: `portal/tests/lehrkraft.e2e.cjs` (12 Prüfungen, nachgebauter Supabase-Client `tests/fixtures/klasse-mock.js`, keine Tabelle/RPC geändert).
- **Fehleranalyse je Lücke (L2):** `klReport` sendet je Frage zusätzlich `u` ({Lücke: 1 | falsche Eingabe | 0}) im bestehenden JSON-Feld `answers` (keine Migration). Die Übersicht wertet `u` aus, bei Altdaten die Rohantwort `a` über `scoreAnswer`; nie Roh-JSON. Anzeige je Übung (höchstens 5, je 3 Stellen): „Lücke 2 · Anche Giulia (venire) ___ → è venuta · 12 von 12 falsch · häufig: «è venuto»“. Fragen ohne Teile: Antwort lesbar (Auswahl → Text).
- **Beamer-Übersicht (L3):** Namen automatisch „Person n“ (Nummer nach Beitritt), Reihenfolge nach Beitritt, keine Sortierknöpfe, keine Prozente je Person, keine Menüs, Meldungen nur als Anzahl. Schalter „Namen auch am Beamer“ (nur außerhalb des Beamers, Schlüssel `daje-klasse-ansicht-v1.beamerNames`).
- **Auffrischen ohne Sprung (L6):** `klApply` ersetzt nur geänderte Bereiche (`data-kl-part`); aufgeklappte Kästen, Scrollposition und Fokus bleiben.
- **Kacheln (L25):** nummerierte Schritte mit Legende, „begonnen“ schraffiert (nicht nur Farbe).
- **Beamer in der Übung (L4/L5/L10/L11/L20/L21/L22, shell.js):** Lücken nummeriert, mit „Lösungen einblenden“ steht die Lösung grün in der Lücke; Hinweis „Lösungen sind eingeblendet.“; Notiz und „Neue Runde“ ausgeblendet; Hilfsfarben/Chips ≥ 7:1; gedrückter Lösungsknopf beim Überfahren blau (dunkel 6,2:1); Leiste nach Mausklick wieder halbtransparent, oben Platz; „Zur Übung“ in der Leiste; Beamer ab 768 px, auf dem iPad hochkant über „Beamer-Ansicht“ im Kasten „Für den Unterricht“.
- **Mappe (L7):** ↑ ↓ ✕ 36 px (Touch 44 px), Aktionsleiste unten fest, „Alles leeren“ ohne Rückfrage mit „Rückgängig“, links abgesetzt. Lernjahr-Knöpfe „Kl. 8 … Kl. 12/13“ (L23, nur Zusammensteller).
- **Druck (L8/L18/L19, dialog.js, worksheet.js, hoerblatt.js):** kurze Übungen (≤ 45 % einer Seite) werden nicht geteilt; verdichtete Fassung wird immer probiert und genommen, wenn sie Seiten spart; Mappe im Fließsatz (`hb-flow`). 7 Übungen passato prossimo: 5 → 4 Seiten (Aufgaben und Lösungen), keine halbleere Seite unter 60 %. ≤ 3 Seiten ist mit diesen Übungen ohne zu kleine Schreibzeilen nicht erreichbar (Inhalt ≈ 3,2 Seiten). Auswahl-Lücken mit echten Klammern (PDF zeigte „()“), Quelle „Esercizio originale daje“ / „Übung von daje“ statt „Eigene Übung (daje)“.
- **Klassenlink (L9/L12/L17):** „Link für die Klasse“ im Kasten „Für den Unterricht“ und im Fenster „Material und Druck“ (öffnet das Klassenlink-Fenster nur für diese Übung, Mappe bleibt). Ohne Konto ehrlich: Ergebnisse kommen nicht zurück; „Groß zeigen (Beamer)“ auch hier; bei fehlender Freischaltung zusätzlich der Link ohne Anmeldung. Startkarte nennt die Freischaltung. Teilen-Fenster nennt Grammatik- bzw. Hörübung. „1 Aufgabe · 8 Lücken“, Hinweis ohne „Medium“ bei Grammatik.
- **CILS (L13):** „Echter Text aus dem Netz“ entfernt (alte Einstellung → „Neu geschrieben“). Nur neu geschriebene oder eigene/frei lizenzierte Texte (CC0, CC BY, CC BY-SA) mit Urheber und Quelle; Quelle dann `rights: 'cleared'` mit Lizenz auf dem Blatt. KI-CILS.md: keine Internetsuche. Kopf Prüfungstraining angepasst.
- **Datenschutz Lernende (L14):** Namensfeld `autocomplete="off"`, Hinweis „Vorname oder Spitzname genügt“, Satz nennt Name, Antworten (auch geschriebene Sätze) und Ergebnisse. „Nach 30 Tagen gelöscht“ **nicht** behauptet, weil serverseitig nicht geprüft (offen, Supabase).
- **Startseite (L15/L24):** „Eigene Übungen“ zählt keine Katalog-Arbeitsfassungen; Material-Karte füllt die Lücke im Raster.
- **Aufgabenliste (S8-13/17/18):** Grammatik mit Thema; Wortliste mit Leiste „x von y Wörtern geübt · erledigt ab z“; nur geprüfte Antworten zählen (Karten „Gewusst“ = Selbsteinschätzung nicht); nach einer Wortschatzrunde „Zur Aufgabenliste“ und Stand statt Wortschatz-Übersicht.
- Offen: L1 (Merkkasten-Tabellen, views.js) und L16 (CILS-Grundstock) nicht hier; L9 im Registrieren-Fenster (konto.js) nicht geändert; Löschung nach 30 Tagen in Supabase prüfen.

### 7k-b8-gestaltung · Build 8: Gestaltungssystem, Auswahl, Schließen, iPad hoch, Glas (23.12.2026)
- **Stufen** (oben in `app.css`, `:root`): Schrift `--fs-2xs` 12 · `--fs-xs` 13 · `--fs-sm` 15 · `--fs-base` 16 · `--fs-md` 19 · `--fs-lg` 22 · `--fs-xl` 28 · `--fs-2xl` 34 (Computer 40), Zeilenhöhen `--lh-tight/snug/body`, Abstände `--sp-1…10` (4-pt: 4 … 64), Rundungen `--r-xs` 6 · `--r-sm` 10 · `--r-md` 14 · `--r-lg` 20 · `--r-xl` 28 · `--r-pill`, Tippfläche `--tap` 44. **Neue Regeln nur noch mit diesen Stufen.** Umgestellt (Block „Build 8: Gestaltungssystem“ am Ende): Ortstitel, Einstellungen (vorher 23 Größen, u. a. 13,12/13,44/13,76 px → 5 Stufen), Fenster allgemein, „Für deinen Unterricht“ (Abschnitt 23 px > Titel 22 px → 17/19 px unter 22 px, Text ≥ 13 px), Grammatik-Kacheln (12,48/13,12 → 12/13), Ergebnisknöpfe, Mehr-Blatt.
- **Ortstitel (UI8-07):** Grammatik, Wortschatz, Hören (Lehrkräfte: Hörmaterial), Mein Fortschritt, Merkliste/Meine Sammlung, Verlauf, Lerntipps: h1 = Name des Bereichs (Klasse `place-head`), Werbesatz und Überzeile entfernt, Erklärsatz als Unterzeile (Telefon höchstens zwei Zeilen). Kopf auf dem iPhone ≈ 90 px (vorher 165–300).
- **Auswahl (UI8-08, daje):** Segment = heller Daumen + Akzentschrift, im Dunkeln jetzt auch (vorher violetter Vollblock); Chips („Gesamt“, CILS-Niveau) getönt mit Akzentschrift; Auswahlkarte („Karten“) 2-px-Kontur; Liste behält Kreis/Haken; Tab-Leiste Pille.
- **Schließen (UI8-15):** alle `.dialog-head`/`.qr-head`-Knöpfe „Schließen“ sehen per CSS wie ein runder ×-Knopf aus (44 px, Name bleibt „Schließen“, Übersetzung wie bisher); Einstellungen gleich. Mehr-Blatt: Titel „Mehr“ mit × (`.dlg-x`), unterer „Schließen“-Knopf entfernt (shell.js).
- **Mehr-Blatt (UI8-18):** zwei gruppierte Listen wie in iOS (Symbol links, Pfeil rechts, gleiche Zeilenhöhe) statt 3er-Raster mit leerer Zelle.
- **Ergebnisse (UI8-20):** Grammatik, Wortschatz, Verben, Zahlen: Knöpfe 50 px, sekundär getönt mit Akzentschrift, tertiär Text.
- **Zuordnen (UI8-05, UI8-19):** läuft immersiv wie Karten/Schreiben (×, Fortschritt, „n / gesamt“, ohne Kopf und Tab-Leiste; `features.js renderMatching`), Anleitung nur einmal (Startrückmeldung leer, auch in gemischt.js), Hinweis „zählt nicht für Tagesziel …“ als eine Zeile; falsches Paar: beide Felder rot umrandet (+ kurzes Schütteln, nicht bei „Bewegung reduzieren“) bis zum nächsten Tipp.
- **iPad hochkant (UI8-06):** 744–860 px: Kopf, Inhalt, Fußzeile höchstens 720 px mittig, Tab-Leiste als Kapsel ≤ 560 px, Korrigieren-Leiste ≤ 560 px.
- **Glas (UI8-11):** `prefers-reduced-transparency` für alle Farbwelten (Flächen deckend, kein Weichzeichner), `prefers-contrast: more` (Nebentext, Haarlinien, Konturen kräftiger). Korrigieren-Leiste bei reduzierter Transparenz deckend. Die Lage der Leisten (Spalt zwischen Korrigieren- und Tab-Leiste) gehört zu UI8-01 (Übungsseite).
- **Heft (UI8-12):** Karten deckend und ohne Linien (`--sk-img: none`), Lernkarte nur mit roter Randlinie; Linien nur auf dem Seitengrund.
- **Beamer (UI8-14):** Titel `clamp(2.4rem, 3vw, 3rem)` (Stufe 1 ≈ 54 px), Merkkasten/Aufgabentext 17,5 px × Zoom 1,4 ≈ 24,5 px, Beispiele aufrecht in Akzentfarbe.
- **Leisten (UI8-22):** Stufen-Chips bis an den Rand mit Ausblendung, Lernjahr-Segment längere Ausblendung, Bücher/Schienen mit Ausblendung rechts.
- **Rechtliches/Logo (UI8-24, UI8-23):** Seitenleiste ohne Impressum/Datenschutz/Quellen und Logo – beides nur noch in der Fußzeile jeder Seite (theis-Logo unten). Tab vom Seitenanfang bis zum Inhalt: 10 statt 14 Schritte („Zum Inhalt“ gab es schon).
- **Schrift (EMPIRIE Empf. 14):** „Atkinson · leicht lesbar“ → „Atkinson Hyperlegible“ (Eigenname, kein Wirkungsversprechen); im Segment „Atkinson“.
- Texte: `werkzeuge/i18n/rows_b8gestaltung.py`. Test: `werkzeuge.e2e.cjs` +7 Schritte „Gestaltung: …“ (Ortstitel/Kopfhöhe, Mehr-Blatt, ×-Knopf und Hierarchie im Lehrkräfte-Fenster, Zuordnen immersiv + falsches Paar, Logo einmal, iPad hoch, Heft/Beamer/Schriftname). `aufgabentypen.e2e.cjs` erwartet „Merkliste“ statt „Für später“.
- **Offen:** Rest von `app.css` schrittweise auf die Stufen umstellen (Feinschliff-Blöcke auflösen); Auswahlsystem für Pop/Glas/Heft (eigene Handschrift, hier nur daje); reduzierte Transparenz/Kontrast auf echtem iPhone prüfen (Chromium nur nachgebildet).

### 7k-b8-wortschatz · Build 8: Bewertung, Wiederholung in der Runde, Empfehlung nach Klasse (23.12.2026)
- **Artikelform** (`grading.js`): „il zaino“, „la amica“, „i studenti“, „un zaino“ sind kein „richtig“ mehr, sondern Hinweis `article_form` mit der Regel (lo/uno/gli vor s + Konsonant, z, gn, ps, x, y; l’/un’ vor Vokal); zweiter Versuch möglich. Bei bestimmt ↔ unbestimmt gilt die Regel nur, wenn sie zur gedruckten Form passt (`articleFor`). Alle 1343 Nomen-Formen der Listen geprüft: keine Abweichung.
- **Schrägstrich-Einträge** (`variantsOf(text, lang)`): „biondo/-a“ → biondo, bionda; „tra/fra“, „lui/lei“ → jede Form; „il/la ragazzo/-a“ → il ragazzo, la ragazza (Artikel und Endung gepaart, „la ragazzo“ bleibt falsch); „l’avvocato/-essa“; „antico/-a, antichi/-e“ → Grundform vor dem Komma; Platzhalter qn/qs bzw. jdn/etw. dürfen am Anfang/Ende fehlen. Deutsch: „der/die Lehrer/in“, „jede/r/s“, „er/sie/es“. Alle 437 + 212 Einträge mit „/“ per Skript durchgesehen. Grenzfälle (unverändert, aus der alten Teilung bei „ / “): „Guarda il testo / la vignetta / la foto.“ akzeptiert auch „la foto“ allein; „arrivare puntualmente / puntuale / in ritardo“ auch „in ritardo“; „il/la prof(essore/-ssa)“ nur „il/la prof“; „weggehen/-fahren“, „Alters-/Zeitgenosse“ nur teilweise aufgelöst.
- **Für heute üben / Runde starten / Noch eine Runde** (`features.js startRecommended`): fällige Wörter aus allen Listen zuerst, nach Termin (älteste zuerst, `dueByDate`); sonst die Lektion des Lernjahrs der gewählten Klasse (`daje-jahrgang-v1`: 8 → Primo, 9 → Secondo, ab 10 → Terzo anno; ohne Klasse das zuletzt geübte Lernjahr): die zuletzt geübte Lektion, solange sie neue Wörter hat, sonst die nächste; Pflichtwörter vor Zusatzwörtern, Buchreihenfolge. Die alte Grundliste (`data.js WORDS`) nur noch, wenn keine Lernjahrlisten da sind.
- **Doppelte Grundliste** (113 Wörter, `legacyTwins`): gleiche Schreibweise → der alte Lernstand wird auf die Lernjahr-ID kopiert, wenn er neuer ist (`legacySync`); alte Einträge bleiben stehen. Fällig/schwierig/„verschiedene Einträge“/Startseite zählen ohne die alten Doppel (`lernWoerter`).
- **Falsch → noch einmal in derselben Runde** (`app.js requeueWord`): falsch geschrieben, „Weiß ich nicht“, „Nochmal“, falsch ausgewählt, falsches Paar in Gemischt → das Wort kommt einmal 3–4 Karten später (Zuordnen: nach dem Block als Auswählen). Zähler zeigt die neue Gesamtzahl; „Kommt gleich noch einmal.“ in der Rückmeldung. Die Wiederholung zählt nur als Aktivität (`secondTry`), nicht für Stufe und Ergebnis; Ergebnis „n Wörter beim zweiten Versuch gewusst“. `daje-runde-v1` speichert `rp`, `sc`, `nw`, `wi`, `an`.
- **Gemischt**: neue Wörter auf Karten = neue Art `kennen` (Italienisch → Deutsch, „Gewusst“ wie Erkennen, Stufe bleibt). Falsches Paar beim Zuordnen wird gespeichert (nicht gewusst, Tagesziel, „Fehler wiederholen“).
- **Selbsteinschätzung** hebt höchstens bis Stufe 2 (`rateWord`, method `self`); „fällige/schwierige Wörter“ in „Mein Fortschritt“ starten Gemischt (Plural „1 fälliges Wort“).
- **Rückmeldung**: „Noch nicht richtig.“ + „Deine Antwort: ~~…~~“ + „Richtig: …“ + Beispielsatz; Auswählen falsch: „Gewählt: hinten = in fondo“. Karte umgedreht: Frage klein über der Lösung. Schreibfeld mit Akzent-Tasten (`vbKeys` aus verbs.js) und `autocorrect="off" autocapitalize="off" spellcheck="false" lang`; Grammatik-Lücken und Freitext-Felder bekamen `autocorrect="off"` (Freitext behält Großschreibung am Satzanfang).
- **Ergebnis**: Runde mit neuen Wörtern → „n neue Wörter kennengelernt“, Medaille nur für schon Geübtes; „Bleib dran!“ → „n Wörter brauchen noch Übung – sie kommen bald wieder.“
- **Mein Fortschritt**: „an n von 7 Tagen“ statt „Tage in Folge“; Balken je Lernjahr mit dunklem Teil „sicher“ (Stufe ≥ 3).
- **iOS-Erinnerung**: entfällt heute bei erreichtem Tagesziel (siehe `uebergabe/IOS-APP.md`).
- Tests: `grading.test.cjs` (Artikelform, Schrägstriche, keine falschen Paare), `werkzeuge.e2e.cjs` +4 (Wiederholung inkl. Neuladen, Empfehlung je Klasse + Übernahme alter Lernstände + älteste fällige zuerst, Gemischt Kennenlernen/falsches Paar/Stufe 2, Fortschritt). Texte `werkzeuge/i18n/rows_b8wortschatz.py`. CSS-Block „Build 8 · Wortschatz“ am Ende von `app.css`.
- **Offen:** Stufe 5 (30 Tage) nicht umgesetzt (LP-14 „kann“); Gemischt-Schreiben folgt weiter der Richtung (LP-13, nicht in diesem Auftrag); Erinnerung nur auf Gerät prüfbar; Akzent-Tasten erscheinen nach einem Neuladen mitten in der Runde erst ab der nächsten Karte (verbs.js lädt nach app.js).

### 7k-b8-uebung · Build 8: Übungsseite, Grammatik und Hören (23.12.2026)
- **Erstes Bild auf dem Handy (UI8-01):** Auf der Übungsseite (`body.in-uebung`, gesetzt in `uebung-ui.js`) ist die Tab-Leiste ab ≤ 860 px ausgeblendet. Lernende sehen dort auch die Kopfzeile nicht, denn der Rückweg „‹ …“ steht oben auf der Seite. Die Korrigieren-Leiste sitzt 10 px über dem sicheren Rand. Bis 899 px kommen Aufgaben vor Merkkasten und Werkzeugen (`.l-side{display:contents}`). Bis 640 px sind der Kopf und der Merkkasten kompakt. Messwerte auf dem iPhone 393×852 (Grammatik): erste Antwort bei y 770 → 456. Die Leiste liegt nicht mehr unter der Tab-Leiste. Auf dem SE 375×667 ist die Leiste jetzt ganz sichtbar; vorher war sie abgeschnitten. Beim Hören ist die erste Antwort bei 1219 → 799.
- **Zähler (UI8-02):** „d / t beantwortet“ zählt jetzt Lücken und Teile (`answerUnits` in views.js), nicht mehr Aufgaben. Bei nur einer Aufgabe zeigt `.qsteps.is-single` einen anteiligen Balken. Er ist nicht mehr voll und im Heft nicht mehr rot.
- **Nach dem Prüfen (UI8-04, S8-05):** Die Korrigieren-Leiste verschwindet. Sie kommt wieder, sobald sich eine Antwort ändert, und heißt dann „Erneut prüfen“. Im Ergebnis ist „Fehler wiederholen“ die Hauptaktion (primary). Das Lob „Bleib dran!“ ist ersetzt durch „Das braucht noch Übung.“
- **Lösung erst auf Wunsch (LP-5):** Lernende sehen beim ersten Prüfen richtig/falsch, die Fast-richtig-Hinweise und die Erklärung. Bei Hörübungen gehört die Erklärung mit zur Lösung, weil sie die Belegstelle nennt. Die Lösung erscheint mit „Lösung zeigen“ oder ab dem zweiten Prüfen (`state.tries`). Auswahlaufgaben markieren die nicht gewählte richtige Antwort erst dann grün. Lehrkräfte und der Beamer sehen alles sofort (`solutionOpen` in views.js). „Neu beginnen“ und „Neu würfeln“ setzen `tries` zurück.
- **Fast richtig (UI8-16, S8-10):** `TheisContent.nearMiss` meldet „Prüfe den Akzent.“ (nur der Akzent fehlt oder ist falsch) oder „Ein Buchstabe stimmt noch nicht.“ (genau eine Änderung, erst ab 4 Buchstaben). Das gilt für gap_fill, note_fill, table_fill, error_correction und short_answer. Die Lücke wird orange umrandet. An der Wertung ändert sich nichts.
- **Merkkasten-Tabellen (L1):** Eine Kopfzeile gibt es nur bei einer Trennzeile `|---|`. Sonst sind alle Zeilen Daten, und keine Zeile wird mehr verborgen, auch nicht in der Seitenspalte. Geprüft sind 1168 Tabellen in 957 Paketen (tests/uebung.e2e.cjs).
- **Übungen zählen (S8-04):** Neuer Schlüssel `daje-uebtage-v1` mit dem Aufbau {profil:{days:{datum:[ids]}, first:{id:iso}}}. Er hält 120 Tage. Geprüfte Grammatik-, Hör-, Verb- und Zahlenübungen zählen in die Wochenbalken und den Lauf (`progressV2`/`activeDays` umhüllt). Das Tagesziel zählt weiter nur Wörter. Die Startseite zeigt „heute n Übungen“. Im Fortschritt gibt es eigene Abschnitte für Grammatik, Prüfungstraining und Hören, mit richtigem Plural. **Offen:** Dieser Schlüssel ist noch nicht in Sicherung, Import und Kontosync.
- **„Sitzt schon“ (LP-8):** Ein Thema gilt erst als „Sitzt schon“ bei ≥ 80 % mit einem Ergebnis frühestens 7 Tage nach dem ersten Üben (`uebFirst` oder das früheste Ergebnis). Davor steht „in ein paar Tagen wiederholen“. Die Startseite schlägt ein Thema als „Wiederholen“ vor (`reviewGrammar`): zuletzt vor 7–28 Tagen geübt, das schwächste zuerst.
- **Stelle noch einmal hören (LP-9):** Ist eine Antwort falsch und hat die Aufgabe `evidenceAt`, startet der Knopf ab evidenceAt − 3 s. Beim Audio wird `currentTime` gesetzt. Bei YouTube startet der Player mit `start=` und `autoplay=1`; das gilt auch für yt.html in der App.
- **Prüfungstraining (S8-06, L16):** Für Lernende ohne freigegebene CILS-Übungen erscheint es weder in der Suche noch im Menü. Die Seite selbst zeigt dann einen ehrlichen Hinweis mit den Wegen zu Grammatik und Hören. Ab Klasse 11 steht im Hörkatalog ein Hinweis, dass es noch kein B2 gibt.
- **„Heute üben“ (UI8-03):** In app.js sind die kaputte Sprachauswahl (`</option value=…>`) und die toten Band-Knöpfe weg. Die Ansicht selbst bleibt, weil sie die Übungsseite der Grundwörter von Unità 1 ist (wortschatz.js → `nav('lernen')`).
- **Merkkasten-Sprache (S8-12):** Die Wahl wird in `daje-merkkasten-sprache-v1` gemerkt. Steht „Arbeitsanweisungen“ auf Deutsch, ist Deutsch voreingestellt. Ein Wechsel der Einstellung löscht die gemerkte Wahl.
- **Neue Tests:** tests/uebung.e2e.cjs (15 Prüfungen, auch in pruefen.py und der CI). In uebungen.test.cjs gibt es einen Teil zu nearMiss. Angepasst wurden die Zähler in e2e und aufgabentypen, das Lob in werkzeuge sowie das leere Prüfungstraining in aufgabentypen.
- **Nicht hier:** S8-17 und S8-18 betreffen aufgabe.js und liegen beim Lehrkräfte-Build.

### 7k-b9-wortschatz · Build 9: Rückmeldung, Kennenlernen, Ergebnis, Startseite, Lernjahr-Seite, Ganze Lektion, Schnell erkennen (23.12.2026)
- **Bewertung (FD-1):** `variantsOf` (grading.js) nimmt auch Bedeutungen mit „hier: …“, „+ Akk./Dat.“ und Wortteilen in Klammern an („nie(mals)“ → nie/niemals, „dein(e/r/s)“). Prüfung über den ganzen Grundstock in grading.test.cjs: keine gedruckte Bedeutung wird mehr abgelehnt.
- **Rückmeldung sichtbar (S9-01):** `sessionReveal()` (app.js) rollt nach dem Prüfen/Umdrehen so, dass die Rückmeldung über der festen „Weiter“-Leiste steht (auch iPhone SE mit großer Schrift). Auswahl zeigt nach dem Prüfen nur richtige und gewählte Option. Der Tipp steht direkt unter dem Eingabefeld (S9-10).
- **Kennenlernen (S9-05):** Neue Wörter: „Bedeutung zeigen“, dann „Neu für mich“ / „Kannte ich schon“. „Neu für mich“ ist kein Fehler (`mixSeen`, method 'self', Stufe 0, morgen fällig); das Wort kommt in der Runde als Auswahl wieder (`session.seenOnly`).
- **Zähler (S9-17):** „3 / 10 +1“ statt wachsender Gesamtzahl.
- **Ergebnis (S9-04/06/12):** Medaille und Lob, eine aufklappbare Zeile „N Wörter noch nicht gewusst[, K davon beim zweiten Versuch richtig] – sie kommen morgen wieder.“; keine Übungsarten-Zeile mehr; „mit Tipp“ statt „mit Hilfestellung“ (S9-18). Tagesziel in der Runde: keine Meldung, sondern „Tagesziel geschafft“ im Ergebnis; außerhalb einer Runde nur „Tagesziel erreicht. Bravo!“ ohne „Tage in Folge“ (S9-13).
- **Startseite (S9-03/21/13/23):** Ohne „Weitermachen“ genau eine Hauptkarte `heuteKarte` (features.js): fällige Wörter → fällige Grammatik-Wiederholung (mit Grund „vor 9 Tagen geübt · 6 von 10 richtig“) → erste/nächste Runde der Lektion zur Klasse (`data-weiter="heute"`). Woche statt Serie (`wocheHTML`, „an n von 7 Tagen“). Klasse 8 bekommt nur A1-Hörvorschläge.
- **Lernjahr-Seite (S9-07):** Häkchen, „Bis Abschnitt … alles“ und frühere Lernjahre erst nach „Mehrere Abschnitte wählen …“; Sprungleiste zu den Lektionen; Auswahlfeld bleibt im Bildschirm.
- **Übungsart-Blatt:** „Gemischt“ (Empfohlen) zuerst, dann „Ganze Lektion abfragen“ (sessionStorage `daje-ganz-v1`: Runden à `config.count`, Fehler kommen wieder, bis alles einmal richtig war) und „Schnell erkennen (1 Minute)“ (FD-5, nur ab 6 Wörtern mit Stufe ≥ 3, zwei Bedeutungen, Tasten 1/2, Ergebnis je Profil in `daje-schnell-v1`, ändert keine Stufe). Einzelne Übungsarten darunter.
- **Verben (S9-09):** `vbDiagnose` erkennt fehlendes/falsches Hilfsverb, falsche Person, Tippfehler und falsche Endung. Im Abfragen gibt es nach dem ersten solchen Fehler einen Hinweis und einen zweiten Versuch („Richtig – mit Tipp.“); danach „Lösung / Deine Antwort / Grund“.
- **Zuordnen und Endungen (S9-14/22):** `wordHTML` (app.js) hält „/-a“, „/-essa“ am Wort und erlaubt Umbruch nach „/“ und „)“; Kacheln mit langen Wörtern etwas kleiner (`tile-long`, `tile-xlong`), Silbentrennung nach Sprache, kein Umbruch mitten im Wort.
- **Daten (FD P3):** VB_SENT „Luca ha detto che …“ mit 'm'; Zahlen „mille e uno“/„un milione e uno“ gelten; Grundstock: „Mi lavo le mani …“, „un’app“, „die Schulaufgabe“ bei il compito in classe, „il per cento“ als Antwort bei il percento. stock-data.js neu gebündelt.
- **Gestaltung (UI9-05/16):** Gedrückt-Zustand für Verben-Liste, Chips, Lektions-Knöpfe, Übungsarten; Tabellenziffern in Zählern und Ergebnis. CSS nur im Block „Build 9 · Wortschatz“ am Ende von app.css.
- **Texte:** werkzeuge/i18n/rows_b9wortschatz.py.
- **Tests:** werkzeuge.e2e.cjs (5 neue Build-9-Schritte, Ergebnistexte angepasst), grading/verbs/zahlen.test.cjs, aufgabentypen (Mehrfachauswahl erst aufklappen).

### 7k-b9-gestaltung · Build 9: Querformat, Drücken, Titelstufen, Farbwelten, Textgröße, Leerzustand, offline (23.12.2026)
- **Querformat (UI9-01, UI9-02):** iPhone quer 852×393/844×390 hat die Tab-Leiste mittig (Regel aus 36f686d, jetzt mit Test). iPhone Pro Max quer (932×430) behält bewusst die Seitenleiste: Apples Größenklassen geben Plus/Max-iPhones quer die „reguläre Breite“ (Mail, Einstellungen zeigen dort ebenfalls eine Seitenleiste), und alle 37 Umbruchregeln hängen an 860/861 px. Neu: Seitenleiste und Inhalt rücken um `env(safe-area-inset-left/right)` ein (Logo/Symbole nicht mehr unter der Sensorinsel), bei Höhe ≤ 500 px kompakte Seitenleiste und einzeilige Kopfzeile (Ortsname steht ja markiert in der Seitenleiste). Telefon mit Tab-Leiste quer: Kopfzeile ebenfalls aus den sicheren Bereichen. Die Korrigieren-Leiste quer gehört zur Übungsseite (UI9-03).
- **Drücken (UI9-05):** Basisregel mit Spezifität 0 (`:where`) – jedes antippbare Element ohne eigene Rückmeldung dimmt beim Drücken auf 60 % (keine Bewegung, gilt also auch bei „Bewegung reduzieren“). Elemente mit eigener Skalierung sind ausgenommen (Liste im Block). Grammatik-Antwortfelder `.gc-o` und Farbwelt-Pillen: Tönung + Skalierung 0,97.
- **Titelstufen (UI9-06/07):** Seitentitel (`.page-head`, `.place-head`, `.today-copy`) 34 px · 700 (Computer 40, ≤ 360 px 28), Abschnitte (`.sec-head h2`) 22 px · 700, Kartentitel 19 px · 650. Neue Stufe `--fs-3xs` 11 px nur für Tab-Beschriftungen (vorher 10,5). Tab-Leiste `--r-xl`, „daje“ 22 px, Umschalter Pille, Textknöpfe 15 px, Chips 15 px, Kleintext auf 12/13, daje-Karten `--r-lg` (`--sk-r`). Die Übungsseite (`.lesson-head h1`, Aufgabentext) bleibt beim Übungs-Build.
- **Auswahl (UI9-08):** Verben-/Zahlen-Übungsart gewählt = Tönung + 2-px-Kontur + Akzentschrift in allen Farbwelten (Pop zusätzlich mit Versatz), kein Vollverlauf mehr.
- **Kontrast (UI9-09):** Pop hell Überzeile #c4126c (5,5 : 1), Stufen-Etiketten dunkler; Pop dunkel aktiver Tab/Chip dunkle Schrift auf Pink (statt Weiß 3,5 : 1); Glas hell Tab-Beschriftungen und Auswahl-Akzent #2a45e0; Heft „einfach“-Etikett. Nachgemessen in 7 Ansichten × hell/dunkel: keine Werte unter 4,5 : 1 mehr (Verlaufsschrift ausgenommen).
- **Farbwelten (UI9-10):** Konto-Karte (Anmelden, Schloss) in Pop/Glas/Heft in `--blue`/`--on-accent`; Glas dunkel: gewählte Segment-Option ist jetzt die hellste Fläche; Heft-Einstellungen ohne Pop-Versatzschatten; Pop „Fehler wiederholen“ in Pop-Handschrift. Die Markenfläche im Anmeldefenster bleibt daje (Marke).
- **Textgröße (UI9-11):** `--text-zoom` wirkt auf `#main` und jetzt auch auf Fenster und Blätter (Einstellungen, Wortschatz üben, Mehr); Anmeldefenster (eigene Zweispalten-Gestaltung) und Tab-Leiste bewusst nicht (HIG: Tab-Beschriftungen folgen Dynamic Type nicht). „normal“ folgt auf iPhone/iPad der Systemtextgröße: `app.js systemTextZoom()` misst `font: -apple-system-body` (Standard 17 px) → `--sys-zoom` (höchstens 1,35); andere Systeme 1. Reflow 320 px × „sehr groß“: Raster mit `minmax(min(…px, 100%), 1fr)`, Abschnittsköpfe umbrechend, Schienen-Rand durch Zoom geteilt – kein waagerechtes Scrollen mehr auf Start, Verben, Fortschritt, Grammatik, Wortschatz, Zahlen, Lerntipps, Buchseite, Hörübung (vorher bis 400 px).
- **Leerzustand und offline (UI9-12):** `emptyPortal(…, sym)` (views.js) mit Symbol – Merkliste, Verlauf, Suche ohne Treffer gleich (Symbol 56 px, Titel 19 px, Satz, eine Aktion); Suche ohne Treffer mit antippbaren Vorschlägen. Ohne Netz: Kapsel „Offline – gespeicherte Inhalte“ unter der Kopfzeile, YouTube-Kacheln entsättigt mit „Video braucht Internet“ (shell.js, nur Anzeige).
- **Bewegung (UI9-14):** Seitenwechsel mit Richtung (`app.js pageIn`, `PAGE_DEPTH`): tiefer = von rechts, zurück = von links, Tabs nur Überblenden; ohne Bewegung bei „Bewegung reduzieren“; Tokens `--dur-1/2/3`, `--ease`. Die View Transitions API wird bewusst **nicht** benutzt: `startViewTransition` ruft das Neuzeichnen asynchron auf, viele Stellen (und alle Tests) erwarten nach `nav()` sofort die neue Ansicht. Liegen feste Leisten im Inhalt (Korrigieren-Leiste), nur Überblenden (ein `transform` würde sie mitschieben).
- **Haptik (UI9-15):** `native.js`: nicht mehr an „Bewegung reduzieren“ gekoppelt (iOS-„Systemhaptik“ regelt das selbst); neu `dajeHaptik('auswahl')` = `selectionStart` (einmal) + `selectionChanged` bei Tab, Segment, Chip, Stufe (shell.js, nicht beim schon Gewählten). **Auf dem Gerät prüfen.** Zuordnen-Paar (features.js) nicht angebunden (Wortschatz-Build).
- **Symbole/Schließen (UI9-19, UI9-21):** eine Linienstärke 1,8 (`icon()`, Rechtliches-Symbole, `svg.ico`); `.set-x` war seit Build 8 schon die SVG-Maske; Konto-Fenster `.auth-x` jetzt 44 × 44 mit 32-px-Kreis und derselben ×-Maske.
- **Startanimation (UI9-22):** nur beim ersten Start und nach neuer `VERSION` in intro.js, nicht mehr nach 7 Tagen Pause (uebergabe/START-ANIMATION.md angepasst).
- **Ladezeit (UI9-13) – nicht umgesetzt, gemessen:** iPhone-App, CPU 4×, Median aus 3: vorher FCP ≈ 680 ms, LCP ≈ 930 ms, längste Aufgabe ≈ 180–200 ms, Summe ≈ 310–350 ms; nachher gleich (FCP ≈ 680, LCP ≈ 950, längste ≈ 185–207). Obergrenze des Gewinns, gemessen mit leerem `stock-data.js`: FCP ≈ 420 ms, LCP ≈ 670 ms, längste Aufgabe ≈ 135 ms. Trotzdem nicht nachgeladen: die Startseite selbst braucht die Grammatikpakete („Als Nächstes in der Grammatik“, „Weitermachen“), ebenso Suche, Verlauf, Merkliste, Klassenlinks und ≈ 60 synchrone Stellen (siehe 7j) – Nachladen hieße Neuzeichnen nach dem ersten Bild (Springen, CLS) und Fehler bei direktem Tippen. Weg dorthin: `bundle_stock.cjs` erzeugt ein kleines Verzeichnis (id, Titel, Thema, Stufe, Lernjahr) für den Start und die Aufgabeninhalte getrennt; `contentList('grammar')` liefert Verzeichnis-Einträge, `openListening` lädt den Inhalt nach. Eigener Umbau mit Offline-Test.
- Texte: `werkzeuge/i18n/rows_b9gestaltung.py`. Test: **neu `tests/gestaltung.e2e.cjs` (14 Prüfungen, auch in pruefen.py und CI)** mit App-Nachbildung und sicheren Bereichen hoch/quer (Tab-Leiste quer mittig, Pro Max quer, Startanimation nach Pause, Drücken, Titelstufen, Auswahl Verben, Leerzustand/Suchvorschläge, Richtung, Haptik, Textgröße in Fenstern, 44-px-×, offline, 320 px × sehr groß, Farbwelten). Fotos vorher/nachher: Scratchpad `b9-gestaltung/`.
- **Offen:** Querformat auf echtem iPhone 16 Pro Max prüfen (sichere Bereiche, Tastatur); Auswahl-Haptik und Dynamic Type auf dem Gerät; Anmeldefenster bei großer Systemschrift; Bündel teilen (siehe oben).

### 7k-b9-uebung · Build 9: Merkkasten-Tabellen, Themenseite, Querformat, Übungskopf, Grammatikinhalte (23.12.2026)
- **Merkkasten-Tabellen (S9-02, N1):** Ursache war `td:first-child { white-space: nowrap }` (app.css ~10158) zusammen mit `overflow-wrap: anywhere` und dem Raster `minmax(2.2em, max-content)` der Seitenspalte. `ruleHTML` (views.js) setzt jetzt Klassen: `rt-long` (eine Zelle > 24 Zeichen), `rt-key` (erste Spalte ≤ 18 Zeichen, darf ohne Umbruch stehen), `rt-pair` (zwei gleichwertige Spalten → auf breiten Flächen 50/50, erste Spalte nicht fett), `rt-cN`, `rt-labelled`. Eine erste Zeile nur aus **fett** (ohne `|---|`) heißt `rt-headrow`; ihre Texte stehen als `data-label` an den Zellen. In einem Merkkasten-Rahmen unter 560 px (Container-Abfrage auf `.rule-body`, gilt auch für die Seitenspalte) stapeln sich `rt-long`-Tabellen zu Karten mit kleinem Etikett. Umbruch nur zwischen Wörtern; Konjugationstabellen, die nicht passen, wischen mit Rand-Schatten (wie die breiten). Prüfung über alle 137 verschiedenen Tabellen bei 375 groß, 393, 834, 1194 und 1440 px: keine Zelle schmaler als ihr längstes Wort, keine Zeile über 400 px (vorher bis 1618 px).
- **Themenseite (N2):** `.gr-page .gr-ex-text { flex: 1 1 240px; min-width: min(15em, 100%) }`; die Knöpfe brechen um. Titelblock bei 1280–1800 px ≥ 432 px (vorher 7 px bei 1350).
- **Querformat (UI9-02/03):** Bei `max-height: 640px`, Querformat, ≤ 1100 px: Etiketten und Beschreibung ausgeblendet, Merkkasten einzeilig, „Aufgaben · n / m“ nur für Vorleseprogramme, Korrigieren als 52-px-Kapsel rechts unten. 852×393: erster Aufgabenkopf bei y 216 (vorher 395, außerhalb). Seitenleiste 861–1100 px rückt um `env(safe-area-inset-left)` ein (Pro Max quer), Lernende sehen dort keine Kopfzeile.
- **Übungskopf (UI9-04, S9-19):** `lessonSaveButton` (views.js): Lesezeichen-Knopf 44×44, gefüllt wenn gemerkt, Name „Merken“, Zustand in `aria-pressed`. Etikett „Italienisch“ nur noch bei anderer Sprache; Etiketten brechen um (keine Ausblend-Maske mehr), das Lektions-Etikett ist ganz zu sehen.
- **Merkkasten-Sprache (S9-11):** Ohne gemerkte Wahl und ohne ausdrücklich gesetzte Arbeitsanweisungs-Sprache (`daje-instr-v1` fehlt) sehen Lernende der Klassen 8 und 9 zuerst Deutsch; Lehrkräfte und Klassen ab 10 Italienisch.
- **Lösungsliste (S9-15) und Sprache der Rückmeldung (S9-16):** Nach dem Prüfen tragen falsche Lücken eine kleine Nummer (`sup.gap-n`), dieselbe wie in der Lösungsliste und in „Lücke n: …“; das Folgewort steht grau und normal. Die Rückmeldung (richtig/teilweise, Hinweise, „Lösung zeigen“) folgt jetzt der Oberfläche wie die Ergebniskarte (instr.js übersetzt nur noch den Teil vor `.listen-feedback`); Anweisung, Optionen, Merkkasten und Erklärung bleiben in der Zielsprache.
- **Zuordnen in Gruppen (beim Prüfen gefunden):** Auf dem iPad hoch und in der Seitenspalte war der Satz 0 px breit (ein Wort je Zeile, Knöpfe darüber). Container-Abfrage auf `.q-options`: unter 900 px Satz oben, Knöpfe als volle Leiste darunter.
- **Umbruch (UI9-17):** `text-wrap: pretty/balance` auf der Übungs- und Themenseite; `hyphens: auto` nur bei Elementen mit `lang` (Merkkasten, deutsche Hilfe), nie in Lücken, Optionen, Lösungsliste und Tabellen.
- **Typografie (UI9-18):** gerade Apostrophe in den Hörpaketen `eigen-*` und in review-data.js → ’ (Zitat einer fremden Videoquelle unverändert). Grammatik und Wortschatz hatten keine. Drei „...“ in Wortschatz-Definitionen (it-ecco1-u3-approccio, -u6-6b) nicht geändert: Wortschatz-Bereich, Quelle der Generierung privat.
- **Inhalte:** FD-2 Prüfskript (Lückentexte mit Infinitiv in Klammern, gemischte Erzählperson ich/wir, Satz ohne Personenmerkmal) → 30 Kandidaten, von Hand geprüft; in 202-082/157/172 werden 14 ebenso richtige Formen der anderen Person akzeptiert. FD-6: 202-101/139/144/161/169 und b1b2-062 nehmen bei essere beide Genera, die Vorgabe „maschile“ ist weg (Partizip-Listen „maschile singolare“ als Zitierform bleiben); 202-161 g17 „morire · lui/lei → è morto/è morta“. FD-11: Merkkasten Imperativ mit sta’/stai. FD-4: sieben Form-Items durch Bedeutungs-Items ersetzt (passati-contrasto, posizione-pronomi, già/ancora, doppia negazione, cui, chi, si impersonale); vorhandene Bedeutungs-Items gab es schon in trapassato, pronomi combinati, ci/ne, pronomi nel testo, verbi pronominali. FD-14: offene Grammatikaufgaben zeigen nach dem Abgeben „Achte auf: <Thema>“ (i18n `rows_b9uebung.py`).
- **Nicht geändert:** FD-12 (g-ecco3-tempo-m2): Die Anweisung verlangt ausdrücklich „la parola di tempo giusta“; „Ho aspettato un’ora“ ist richtiges Italienisch, erfüllt aber die Aufgabe nicht. FD-2 g3 „era/è stata“ (202-172) bleibt, weil vom Prüfer selbst als unsicher markiert.
- **Tests:** tests/uebung.e2e.cjs +16 Prüfungen (Tabellen in fünf Größen, Kontrast 50/50 und Karten, Themenseite 1280–1800, drei Querformate, sicherer Rand, Übungskopf, Merkkasten-Sprache, Lücken-Nummern und Sprache der Rückmeldung, Inhalte, Zuordnen in Gruppen).

### 7k-b9-lehrkraft · Lehrkraft-Seite, Build 9 (23.12.2026)
Grundlage: Prüfbericht `runde9/lehrkraft.md` (N4–N20, L9/L23) und `ui.md` UI9-20. Test: `portal/tests/lehrkraft.e2e.cjs` (21 Prüfungen, davon 9 neu „B9 …“; Mock `tests/fixtures/klasse-mock.js` um `upsert` ergänzt). Keine Datenbankänderung.
- **Neuladen (N6, aufgabe.js):** app.js zeichnet `?hoeren=…` vor aufgabe.js/worksheet.js; nach `DOMContentLoaded` wird einmal neu gezeichnet, wenn „Link für die Klasse“ fehlt. Jetzt immer 8 Knöpfe.
- **Beamer (N5, N20, UI9-20):** „Beamer-Ansicht“ auf Karten öffnet erst die Übung (`data-bm-enter="<id>"`). Beamer standardmäßig hell, auch bei dunklem Gerät; „Dunkel“ in der Leiste (Schlüssel `daje-beamer-dunkel-v1`), danach gilt wieder die Geräteeinstellung. „Beamer beenden (Esc)“ als Tooltip, `aria-keyshortcuts`. Esc beendete schon vorher (nicht reproduzierbar, nur Hinweis ergänzt).
- **PDF (N4, dialog.js):** Fehler im Testlauf nicht reproduziert (7 Läufe im Wechsel). Absicherung: Regeln der eigenen Stylesheets als `<style>` in den html2canvas-Klon, Prüfung „gestaltet?“ (body-Rand 0, A4-Seite flex), sonst ein zweiter Versuch, sonst Fehlermeldung mit Weg über „Drucken“. Tooltips nennen „Drucken → Als PDF sichern“ für Text-PDF (geprüft: Druckweg liefert 3 Seiten mit echtem Text). Bild-PDF bleibt (fester Dateiname, gleiches Bild wie Vorschau).
- **Druck (N12, hoerblatt.js, dialog.js):** Schreiblinie nach Lösung: ≥ 3,5 cm bei Leerzeichen oder > 6 Zeichen, sonst 2,8 cm, 0,32 cm je Zeichen, höchstens 9 cm (Lösungsblatt gleich breit). Teilaufgaben a–d einer Übung der Mappe (`data-exg`) bleiben zusammen, wenn sie zusammen ≤ 45 % einer Seite sind.
- **Umfang (N13/L17):** `wsSize`/`wsUnits` (worksheet.js): „10 Zuordnungen“, „11 Lücken“, „5 Aufgaben + 3 Lücken“ in Mappe und Themenkarten (Lehrkraft); Summe „21 Teilaufgaben“. Keine Minuten.
- **Differenzierung (N7):** Mappe „Nach Stufe auf Blätter verteilen“ (mit Rückgängig; gelöschte Übungen bleiben gespeichert), Blattkopf „Stufe 1 · einfach“, je Blatt „Link für dieses Blatt“ (eigene Sitzung, Titel „… · Stufe 2“). Lernende sehen „Stufe 1/2/3“ nur, wenn eine Liste mehrere Stufen mischt (ohne „einfach“). **Nicht umgesetzt:** Wahlaufgaben („2 Pflicht, 1 Wahl“) – `items` ist ein Feld der Sitzungstabelle, das Schema liegt nicht im Repo; ein Kennzeichen darin könnte serverseitige Prüfungen (`daje_lesson_report`) brechen. Offen, braucht DB-Prüfung durch den Betreiber.
- **Elterngespräch (N8):** „⋯ → Nur diese Person zeigen“: Name, je Übung Stand, „x von y richtig“ und ihre falschen Stellen mit Lösung; keine anderen Namen, keine Klassenwerte; „Drucken“ druckt nur diese Ansicht (Druck-CSS). Nie am Beamer. Kein Export.
- **Freischaltung (N10, L9):** Es gibt keine E-Mail zur Freischaltung (`supabase/emails`: nur Bestätigung/Passwort). Texte daher ohne Versprechen: „von Hand, ohne feste Frist und ohne E-Mail; bis dahin Link ohne Anmeldung“ – im Klassenlink-Fenster, auf der Startkarte und neu im Registrieren-Fenster (konto.js).
- **Vertretungsstunde (N11):** Schnellweg auf der Startseite; Zusammensteller-Modus „ganzes Lernjahr“ (je Thema eine Übung, reihum) → „In die Mappe und weiter zum Klassenlink“ öffnet den Klassenlink nur mit den neuen Übungen. Auch „Klasse starten“ bei leerer Mappe springt danach zum Link. Vorgabe-Lernjahr aus Grammatik (`GR_STATE.band`), nicht fest Kl. 8.
- **Bezeichnungen (L23, N16):** „Kl. 8 · 1. Lernjahr“ im Zusammensteller, in der Auswahl, in der Suche und im Themenkopf; Hinweis „Klasse bei Beginn in Klasse 8. Später begonnen? Nach dem Lernjahr wählen.“ (keine eigene Einstellung).
- **Kleinigkeiten:** N14 Kasten „Für den Unterricht“ unter 700 px eingeklappt („Werkzeuge zeigen“, gemerkt in `daje-unterricht-kasten-v1`); N17 Kopfleiste einheitlich 13 px/600; N18 CILS-Karte „CILS-Aufgabe erstellen“; N19 Fußzeilen-Links alle unterstrichen. CSS: ein Block „Build 9 · Lehrkraft“ am Ende von app.css; Texte in `werkzeuge/i18n/rows_b9lehrkraft.py`.

### 7k-b10-inhalte · Build 10: Herkunft der Wortlisten, Prüfstand getrennt von Rechten, Fachkorrekturen (23.12.2026)
Grundlage: Prüfbericht `runde10/inhalte.md` (IN-1 … IN-13). IN-1 (Zeitungstext De Cecco) hatte die Hauptsitzung schon entfernt. Keine Datenbank.
- **Wortlisten (IN-2):** Quelle aller 76 Pakete: `kind: external`, `rights: needs_review`, neutrale Herkunftsangabe (`werkzeuge/lernjahre.py`, `BOOK_CITATION`). Alles Weitere zu Rechten liegt im privaten Repository.
- **Quellenseite (IN-2, IN-8, app.js):** Abschnitt „Wortschatz und Grammatik“ neu (Lehrwerk für die Wortlisten; Grammatik, Merkkästen, Lesetexte eigene Texte, Sachangaben mit Quelle je Übung) und neuer Abschnitt „Hörübungen und KI-Unterstützung“ (eingebettete Kanäle, gemeinfreie VOA-Aufnahmen, Mitschriften nur bei freien Rechten, Hinweis bei ungeprüften Übungen, KI-Entwürfe redaktionell durchgesehen).
- **Prüfstand und Rechte getrennt (IN-5, IN-3):** neues Paketfeld `reviewStatus` (`unchecked` | `checked`, content-contract.js). `isUncheckedLesson(x)` steuert, was Lernende sehen: kleiner Hinweis „Noch nicht am Audio geprüft. Kommt dir eine Lösung falsch vor? Frag deine Lehrkraft.“ unter dem Übungskopf und ein Etikett auf der Karte. `lessonRightsOpen(x)` (sources[].rights) nur für Lehrkräfte: Etikett „Rechte offen“, Satz in der Arbeitsfassung-Leiste; „Für alle freigeben“ bleibt gesperrt. `isWorkingLesson` umfasst beides (Filter „Arbeitsfassungen ausblenden“). Die 9 A2-Hörübungen (review-data.js) tragen `reviewStatus: 'unchecked'`. Wortschatz: Lehrkräfte sehen auf der Lernjahr-Seite „Rechte offen“ mit der Quellenangabe (wortschatz.js, kein Knopf).
- **Hörquellen (IN-3, IN-6):** Kanal und Titel waren im Repo nicht zu finden (YouTube im Prüfaufbau gesperrt). Die 4 Seeds mit „Video auf YouTube“ und die 2 eigenen Hörpakete heißen jetzt „Video auf YouTube (Kanal und Originaltitel noch nicht ermittelt)“; die eigenen Pakete stehen auf `needs_review` statt `cleared`. Offen: Kanal · Titel · Abrufdatum am Video nachtragen, dann `reviewStatus: 'checked'` bzw. Rechte freigeben.
- **Fachkorrekturen:** IN-7 posizione-pronomi-l1 q8 „Chi è «la» nella seconda frase?“; Distraktor „una persona in particolare“ (chi-relativo-l3, si-m3); negazione-doppia-l3 „In cortile non ho visto neanche una persona.“ IN-9 „l’“ in den getippten Lücken posizione-pronomi-s2 g8, pronomi-testo-m1 g1, 202-142 g2, b1b2-012 g5 (die Auswahl-Lücken in oggetto-diretto-indiretto-l2/pronomi-testo-l2 bleiben: „lo aiuto“ ist richtig, l’ kann dort nicht getippt werden, das Thema heißt „Lo aiuto, gli telefono“). IN-10 Merkkästen messa-rilievo und focalizzazione: Dislokation mit gli/le „soprattutto/tipico del parlato“ (b1b2-075/149 unverändert: wörtliche Rede). IN-11 b1b2-198 → it12-grammatica, b1b2-181 und -140 → it11-ripasso; Themen ohne Merkkasten zeigen „Ohne Merkkasten. Hier wendest du an, was du schon kennst …“ (grammatik.js), keine neuen Merkkästen. IN-12/FD-10 sospensione „der (zeitweilige) Ausschluss vom Unterricht“ statt Schulverweis, patria „das Vaterland“ statt „(Wohn-)Sitz“, fama + „der Ruhm“, cifra + „der Betrag“, „die Summe“, lavare ohne „hier: nass spritzen“, confrontare Beispiel „Il giudice confronta i due testimoni.“ IN-13 b1b2-198 q2b vierteilig, b1b2-153 Handlung stimmig (Blätter erst von der Wand genommen).
- **Nicht umgesetzt:** 195 b1b2-Items ohne Erklärung (IN-11, braucht Durchsicht); IN-4 (Git-Historie, nur Inhaber).
- **Tests:** `portal/tests/inhalte.test.cjs` (343 Datenprüfungen, in `npm test`), `tests/uebung.e2e.cjs` +1 Schritt (Lernende/Lehrkraft, Wortschatz, Thema ohne Merkkasten, Quellenseite). Texte: `werkzeuge/i18n/rows_b10inhalte.py`. CSS: Block „Build 10 · Inhalte“ am Ende von app.css.

### 7k-b10-wortschatz · Build 10: Wortschatz über Wochen – „schwierig“ löst sich, „Für heute“ mischt Fälliges und Neues, Ganze Lektion schreibt (23.12.2026)
Grundlage: Prüfbericht `runde10/schueler.md` (R10-01 bis R10-18, Drei-Wochen-Verläufe). Keine Datenbank, keine neuen Übungsarten (Stopp R10-14). Simulation, Skripte und Fotos: Scratchpad `b10-wortschatz/` (`sim.cjs`, `ganz.cjs`, `shots.cjs`, `sim21.out`). Drei Wochen „Für heute“ mit dem Schülermodell aus Runde 10: vorher 20 Wörter geübt · 5 sicher · 15 schwierig; jetzt 74 · 40 sicher · 6 schwierig.
- **Lernstand (gemischt.js, R10-01/10/11):** `mixLevel` trennt „ohne Lernstand“ (3) von „zuletzt falsch“ (0). Neue Wörter kommen in der ersten Begegnung immer als „Neues Wort“ (kein Raten beim Zuordnen/Auswählen), Zuordnen und Auswählen nur noch für zuletzt falsche Wörter. `mixRecognized`: richtig erkannt an einem **späteren** Tag als der Fehler → `difficult = false` (Stufe 0), dann Karte, dann Schreiben. Rückseite von „Neues Wort“ heißt „Bedeutung“.
- **Ergebnis (app.js, R10-05/15):** `secondTry` zählt „beim zweiten Versuch“ nur Wörter aus `missed` (einmal je Wort, `secondIds`, übersteht Neuladen). Nach einer Runde mit neuen Wörtern heißt der Knopf „Diese n nochmal“ statt „Fehler wiederholen (n)“.
- **„Für heute“ (features.js `heutePlan`, `heuteKarte`, `startRecommended`, R10-02/06/09):** Runde = fällige (zuletzt falsche zuerst, dann die von früher) + mindestens 3 neue der empfohlenen Lektion (bei kleinen Runden höchstens ein Drittel); bei mehr als 30 fälligen keine neuen. Am Tag höchstens `HEUTE_MAX` = 20 Wörter über „Für heute“ (gezählt: heute geübte Wörter); danach Karte „Für heute geschafft · Weitere n warten – morgen geht’s weiter“ mit „Noch eine Runde“ (`data-weiter="heute-extra"`, über die Grenze hinaus). Titel je nach Lage: „7 wiederholen, 3 neue“, „10 Wörter wiederholen“, „3 neue Wörter“, „Deine erste Runde“. Startseite, Wortschatz-Kachel und Empfehlung nennen bei mehr als 20 fälligen nie die ganze Zahl („Für heute: 10 Wörter. Der Rest kommt in den nächsten Tagen.“). Tagesring nach dem Ziel: „✓ 22 heute“.
- **Weitermachen (views.js `weiterKarte`, R10-03/06/07):** nur bei offener Runde (sessionStorage), heute angefangener „Ganze Lektion abfragen“ oder Einträgen von heute; „Für heute“-Runden erzeugen nie eine Weitermachen-Karte. Grammatik-Weitermachen nur am selben und nächsten Tag; danach als erste Karte „Angefangen“ unter „Als Nächstes in der Grammatik“. Übungstitel gleich Thema → Unterzeile nur die Stufe.
- **Ganze Lektion abfragen (wortschatz.js, gemischt.js `mixPlan(…, { ganz })`, R10-04/12):** jedes Wort wird geschrieben (Richtung „Richtung beim Schreiben“ im Blatt, gilt auch hier); neue Wörter vorher einmal als „Neues Wort“ (`rep = 2`, zählt nicht und blockiert keine Wiederholung). „Einmal richtig“ nur ohne Tipp (`session.hinted`). Stand je Profil zusätzlich in localStorage **`daje-ganz-lokal-v1`** (neuer Schlüssel; `daje-ganz-v1` in sessionStorage bleibt), mit Tag, verfällt nach 2 Tagen; Wörter einer nicht beendeten Runde (`cur`) kommen zuerst wieder. Am selben Tag Startkarte „Weiter in der Lektion“ (`data-weiter="ganz"`), am Folgetag wieder „Für heute“. Richtig geschriebene neue Wörter werden über 1–3 Tage fällig (R10-09). Blatt: „102 Wörter · etwa 11 Runden“; gleiche offene Auswahl → „56 / 102 schon richtig – weiter, wo du aufgehört hast“.
- **Mein Fortschritt (R10-08):** oben die aktuelle Lektion („Lektion 0 · Primi passi · 0 von 26 sicher“, Balken geübt/sicher), darunter die Lernjahre; „schwierige Wörter“ → „Wörter zum Festigen“ (zuletzt falsch); „jetzt zur Wiederholung“ → „heute wiederholen“; „n von m wiederholen“ bei mehr als 20.
- **Schnell erkennen (R10-13):** frei ab 6 Wörtern mit Stufe ≥ 2 (nicht schwierig) – aus der Auswahl, sonst aus allen geübten; auch auf „Mein Fortschritt“ (`data-ws="schnell-alle"`). Falsch 600 ms rot mit richtiger grün, richtig kurz grün. Texte ohne „Stufe“: „nur zum Spaß“, „Nur zum Spaß, zählt nicht fürs Wiederholen.“ Titel „Schnell erkennen“, „1 Minute“ in der Unterzeile (kein Dreizeiler).
- **Kleines:** Lektionsknopf „Lektion üben“, Nicht-Lektion „Alles abfragen“ (R10-14); Grammatik-Vorschläge: Themen mit ≥ 3 gemachten Übungen rücken nach hinten, die ersten drei offenen wechseln täglich vorne (R10-18); Buch öffnen gleitet von rechts (`pageIn('vokabeln:buch')`, R10-16); Lernjahr-Seite ohne Auswahl ohne Leiste „Auswahl üben“ (R10-17); „Die ältesten zuerst“ → „Die von früher zuerst“.
- **Nicht umgesetzt:** R10-15 deutscher Thementitel für Klasse 8 – die Grammatikthemen haben nur italienische Titel (GR_REGISTER), ein deutscher Titel wäre Inhaltsarbeit (Agent Inhalte). Minutenangaben in der Unterzeile (R10-06) – nicht gemessen, daher nicht angezeigt.
- Texte: `werkzeuge/i18n/rows_b10wortschatz.py`; CSS-Block „Build 10 · Wortschatz“ am Ende von app.css. Tests: `tests/werkzeuge.e2e.cjs` +5 Prüfungen „Build 10: …“ mit `page.clock` über mehrere Tage (schwierig→Karte→Schreiben, zweiter Versuch, „Für heute“-Plan/Grenze/Folgetag, Ganze Lektion mit Schließen der App, Grammatik-Hauptkarte/Vorschläge, Fortschritt je Lektion, Schnell erkennen); 5 ältere Prüfungen an das neue Verhalten angepasst. `NUR="Build 10"` führt nur passende Prüfungen aus.
- **Offen:** Mit Konto könnte `difficult` über den Abgleich anders zurückkommen (DB nicht geprüft). Auf dem Gerät prüfen: App wirklich beenden und am selben Abend „Weiter in der Lektion“.

### 7k-b10-app · Build 10: App & System – Rückfragen, Tastatur, Hover auf Touch, Links, Registrierung, Kartenstufen (23.12.2026)
Grundlage: Prüfbericht `runde10/ui.md` (R10-03 … R10-25). CSS nur im Abschlussblock „Build 10 · App & System“ am Ende von `app.css`. Test: `portal/tests/gestaltung.e2e.cjs` (+8 Prüfungen „B10 …“, jetzt 22). Bilder vorher/nachher im Arbeitsordner `b10-app/`.
- **Rückfragen (R10-05):** `window.dajeFrage({ titel, text, ok, abbrechen, destruktiv, eingabe })` in `dialogs.js` → Promise (`true/false`; mit `eingabe` Text oder `null`; `abbrechen: null` = nur „OK“). `<dialog class="daje-frage" role="alertdialog">`, Titel, klare Verben, destruktiv rot (#c8303f, Kontrast zu Weiß 5,3:1), Esc = Abbrechen, Enter im Feld = OK. Alle 24 `confirm/alert/prompt` umgestellt (app, aufgabe 6, cils, konto 3, portal 4, pruefung 2, publish, qr, studio 5). Umschalter Lehrkräfte: „Bist du Lehrkraft?“ – „Nein“ / „Ja, ich bin Lehrkraft“. Kopier-Ersatz (qr, Einbett-Code) als Feld zum Markieren mit „Fertig“. Tests: alte Browser-Tests bestätigen die Rückfrage über `FRAGE_JA` (MutationObserver klickt OK, wie früher `dialog.accept()`), abschaltbar mit `window.DAJE_FRAGE_MANUELL = true`.
- **Tastatur (R10-06):** `@capacitor/keyboard` 8.0.7 in `ios-app/package.json` (+ Lock), `capacitor.config.json` `plugins.Keyboard { resize: "native", resizeOnFullScreen: true }`, `native.js` ruft `Keyboard.setAccessoryBarVisible({ isVisible: false })`. `CapApp-SPM/Package.swift` mit `npx cap sync ios` neu erzeugt (in einer Kopie geprüft: `npm ci`, `web-kopieren`, `cap sync` findet 8 Plugins) – der nächste iOS-Build in `ios.yml` braucht nichts Neues.
- **Hover auf Touch (R10-07):** `shell.js` (`stripTouchHover`) entfernt bei `(hover: none)` alle `:hover`-Teile aus den Stylesheets (außer in `@media (hover: hover)` und `:not(:hover)`); CSS-Ersatz im Block. Geprüft in daje hell/dunkel, Pop, Glas dunkel, Heft: 664 Prüfungen ohne Abweichung nach dem Antippen; mit Maus bleiben alle Hover-Regeln.
- **Registrierung (R10-08):** Nachname „(freiwillig)“, nur der Vorname ist Pflicht; `full_name` ohne leeres Leerzeichen; Satz „Unter 16: nur mit Einverständnis deiner Eltern.“ unter der Einwilligung. Keine Datenbankänderung (Nachname liegt nur in den Metadaten des Kontos; E-Mails nutzen `first_name`).
- **Fremde Links (R10-09):** in der App über `window.open` → Safari außerhalb der App (Capacitors `createWebViewWith`); eigene Dateien (`target=_blank`, gleiche Herkunft) weiter in der Safari-Ansicht. `IOS-APP.md` (Altersfreigabe, „Was testen?“) angepasst.
- **Merkkasten (R10-10):** `views.js` erkennt eine schlichte Kopfzeile aus kurzen Wörtern (z. B. „articolo / quando? / esempio“) als Kopf → Etiketten statt verwaister erster Karte. Ab 500 px Rahmenbreite (Container `rulebody`, auch iPad 13″ hoch und Beamer) wieder eine echte Tabelle über die ganze Breite. Gestapelt: bei kurzer Schlüsselspalte (`rt-key`) ist die erste Zelle fett der Titel ohne Etikett; Kontrasttabellen behalten alle Etiketten.
- **Beamer (R10-11):** Inhalt beginnt unter der Leiste (`html.is-beamer .workspace` + 82 px).
- **Knöpfe (R10-13):** `.button.large` überall 50 px (auch Korrigieren-Leiste, Karten-Runde; vorher 44/46/47/48/51/53), Kapsel statt 18 px; sonst 44 px. Querformat-Kapsel (Build 9) bleibt 44.
- **Karten (R10-14), Chips/Segmente (R10-15, R10-16):** Farbwelt daje: Flächenkarten `--r-lg` 20, Kacheln `--r-md` 14, Lernkarte `--r-xl` 28; Schatten `--sh-card-shadow`, angehoben nur mit Maus; Innenabstände 20 (Filter 16). Chips ≥ 36 px sichtbar; Segmente außen `--r-md`, innen `--r-sm`. Pop/Heft dunkel: gewählte Option heller als die Schiene.
- **Klein (R10-18 … R10-22, R10-25):** Schrift-Ausreißer auf die Stufen; „Weiß ich nicht“ als Sekundärknopf, in der App Textknöpfe ohne Unterstrich; keine Textauswahl auf `label.opt`, `label.dlg-check`, `.gc-o`, Logo; Gummiband senkrecht wieder an (nicht bei offenen Fenstern); Willkommensseite: Inhalts-Liste und „un/uno/una“ ohne Knopf-Optik, Lupe ausgeblendet (R10-03); Karten-Schiene rastete 14 px verschoben am Bildschirmrand ein → `scroll-padding-inline`.
- **Nicht umgesetzt:** R10-01 (Gastmodus, Entscheidung offen), R10-02 (Migration Konto löschen – nur vermerkt), R10-04 nur Fakten in `IOS-APP.md` („Transkript“ gestrichen, Hinweis auf R10-01), R10-12 (Store-Fotos später), R10-17 (Intro/Splash, eigene Datei `intro.css`; zweiter Teil hängt an R10-01), R10-23 (nach dem Store-Start), R10-24 (App-Store-Connect-Mails prüfen).
- **Auf dem Gerät prüfen:** Tastatur ohne Zubehörleiste und Leisten darüber, Gummiband, Hover nach Antippen, Safari für fremde Links, Wischen-zurück an Schienen.

### 7k-b10-lehrkraft · Lehrkraft-Seite, Build 10: ruhiger statt voller (23.12.2026)
Grundlage: Prüfbericht `runde10/lehrkraft.md` (L1–L17). Test: `portal/tests/lehrkraft.e2e.cjs` (25 Prüfungen, 4 neu „B10 …“; Mock `tests/fixtures/klasse-mock.js` um `insert`/`single` ergänzt), `content.test.cjs` (Zuordnungen im Grundstock). Keine Datenbankänderung.
- **Stopp/Überladung (L5, L6):** Startseite nur noch 3 Schnellwege (Stunde planen · Klasse starten · Vertretungsstunde); CILS und Übung erstellen bleiben als Karten. Ohne Anmeldung eine Konto-Karte statt zwei (KPI-Kasten „Klasse live verfolgen“ in „Klassensitzungen“ aufgegangen). Karte „Zuletzt angesehen“ ersetzt durch eine Zeile **„Zuletzt:“** im Kopf (L12, bis 3 Themen mit „Kl. 8/Kl. 10“; Schlüssel `daje-lehrkraft-zuletzt-v1`, Ersatz aus dem Verlauf). Themenseite: je Karte nur „In die Mappe“ (48 → 16 Knöpfe); „Link für die Klasse“/„Beamer-Ansicht“ nur in der geöffneten Übung, ein Satz weist darauf hin.
- **Frühere Mappen (L1, worksheet.js):** neuer Schlüssel `daje-mappen-frueher-v1` (höchstens 10, gleiche Stände einmal, im Konto-Abgleich `SYNC_KEYS`/`SYNC_KEYS_NEU`). Gesichert beim Start einer Sitzung, beim Druck/PDF, bei „Alles leeren“, „Neue Mappe beginnen“ und vor „Wiederherstellen“. Nach einer Sitzung leise Zeile „Für eine Sitzung verwendet: 8b · … · Neue Mappe beginnen“ (Feld `used` im bestehenden Mappen-JSON). Jede Zeile nennt „Kl. 8 · 1. Lernjahr“; gemischte Klassen → „Achtung: Übungen für mehrere Klassen“. „Alles leeren“ leert jetzt auch den Titel (Rückgängig bleibt).
- **Wiederholung von … bis … (L2):** zweites Feld „ab Thema“; ohne Wahl ab dem ersten Thema des Lernjahrs von „bis“ (Kl. 10 bekommt Kl.-10-Stoff, keine Zahlen aus Kl. 8). Titel „Wiederholung A bis B“.
- **Vertretung bis Lektion (L7):** Chips „Stoff bis Lektion 1 … 7 · ganzes Jahr“, vorgewählt nach dem zuletzt geöffneten Thema des Lernjahrs (sonst ganzes Jahr, Satz ehrlich: „auch spätere“). Lehrplan-/Extra-Themen nur bei „ganzes Jahr“.
- **Löschdatum (L3, aufgabe.js):** aus `expires_at` (Server: `now() + 30 Tage`, pg_cron löscht täglich 03:17 UTC samt Teilnehmenden/Ergebnissen – Angabe der Hauptsitzung): Liste und Übersicht „läuft bis 22.01. · danach automatisch gelöscht“, beendet „Ergebnisse bis … sichtbar“, Rückfrage „Sitzung beenden?“ mit Datum, Einzelansicht „Wird am … automatisch gelöscht. Vorher drucken, wenn du es für ein Gespräch brauchst.“
- **Zuordnung eindeutig (L4, hoerblatt.js):** gleich lautende rechte Werte stehen auf Papier einmal mit einem Buchstaben (`hbMatchRight`), Lösungsblatt und Schlüssel damit eindeutig; digital zählte schon der Text. Inhaltstest: Ablenker nie gleich einer richtigen Antwort, keine Sammel-Ablenker; getauschte gleiche Karten richtig. **L17:** Sammel-Ablenker in `anno3/unita1.txt` in drei einzelne geteilt (neu gebaut).
- **Druck (L8, L9, L10, L16):** offene Aufgabe mit nummerierter Liste im Auftrag → je Eintrag eine Schreiblinie (`hbList`, Lösung je Zeile aus `modelAnswer`). Merkkästen: in der Mappe standardmäßig aus (bis zur eigenen Wahl, `ruleSet`), nie im Lösungsblatt. Merkkasten-Tabelle im Druck ohne Rand-Schatten, gleichmäßige Spalten. PDF-Dateiname nur ASCII („·“ → „-“, ü → ue).
- **Klasse im Titel (L11):** optionales Feld „Klasse“ im Klassenlink-Fenster, Titel „8b · …“ im bestehenden Feld `title`; die letzten 3 als Chips (`daje-klassennamen-v1`, nur Gerät). **L13:** Beamer-QR zeigt den Sitzungstitel statt „Aufgaben für heute“. **L14:** Grammatik für Lehrkräfte „Wähle Lernjahr und Thema.“, Karten mit Zahl der Übungen statt eigenem Fortschritt.
- Nebenbei: `e2e.test.cjs` klickt `button[data-audience=…]` (vorher traf `[data-audience]` das `<html>`-Element und klickte in die Seitenmitte).
- Nicht umgesetzt: geschätzte Seitenzahl neben „Arbeitsblatt (PDF)“ (L9-Vorschlag, Stopp: mehr Anzeige), L15 nur Mappe/Zuletzt vereinheitlicht (Beamer-Chip, Kacheln „Ü1“ offen). CSS: Block „Build 10 · Lehrkraft“ am Ende von app.css; Texte `werkzeuge/i18n/rows_b10lehrkraft.py`.

### 7k-b11-layout · Build 11: Übungsseite je Fenstergröße – Text immer erreichbar, iPad zweispaltig, Mini-Player, Laptop-Leiste (23.12.2026)
Grundlage: `runde11/aufgaben-layout.md` (AL-03, -05, -06, -07, -11, -13, -14, -15, -17). Neue Datei **`portal/dist/layout.js`** (nach `uebung-ui.js` geladen), CSS-Block „Build 11 · Layout“ am Ende von app.css, Texte `werkzeuge/i18n/rows_b11layout.py`. Test: `portal/tests/gestaltung.e2e.cjs`, 8 Schritte „Layout B11 …“ (393×852, 834×1194, 1194×834, 1032×1376, 1440×900, 1920×1080). Kein neuer Speicherschlüssel.
- **Größenklassen der Übung:** kompakt < 700 px · mittel 700–1279 · groß ≥ 1280. `views.js` setzt am `.listening-layout` `lay-text` (Lesetext oder Hören) bzw. `lay-regel` (nur Merkkasten); `is-solo` bleibt.
- **iPad (AL-06/07):** In der Übung (`body.in-uebung`) ist die Seitenleiste von 861 bis 1279 px aus (wie Tab-Leiste auf iPhone/iPad hoch; zurück über „‹ Thema“). Ab 700 px Text bzw. Video links mitlaufend (44/56, ab 1000 px 5:6), Aufgaben rechts: iPad 11″ hoch 308 | 392 px statt eine Spalte, iPad 11″ quer Aufgaben 592 statt 454 px. Merkkasten ohne Text: ab 1000 px linke Spalte (42/58), 700–999 px Kapsel „Merkkasten“ → Seitenblatt von rechts (400 px, nicht modal, Esc/×). Merkkasten-Tabellen stehen damit auch auf dem iPad 13″ hoch gestapelt wie in jeder Seitenspalte (Test R10-10 angepasst).
- **iPhone (AL-03):** gewählt: **Kapsel + Halbblatt** statt Umschalter „Text | Fragen“. Begründung: Beim Umschalter sieht man immer nur eins (Text oder Frage) und muss den Text im Arbeitsgedächtnis halten (geteilte Aufmerksamkeit, Chandler & Sweller 1991); das Halbblatt zeigt Frage oben und Text unten gleichzeitig (räumliche Nähe, Mayer 2021; Schroeder & Cenkci 2018). Die Kapsel erscheint erst, wenn der Text aus dem Bild ist (kein Dauer-Bedienelement), sitzt über der Korrigieren-Leiste; Leseposition bleibt je Übung. Gleiches Blatt für den Merkkasten.
- **Hören (AL-05):** Mini-Player, sobald der gestartete Player aus dem Bild ist: YouTube klein oben rechts angedockt (nur Lage ändert sich, kein Neuladen; × blendet aus), Audio als Leiste ▶︎/‖ · −5 s · +5 s · Zeit. ±5 s bei YouTube **nicht** möglich (Einbettung ohne `enablejsapi`, in der App doppelt verschachtelt über `yt.html`) – dort die eigenen YouTube-Bedienelemente. Ab 700 px braucht es keinen Mini-Player: das Video steht in der mitlaufenden linken Spalte neben „Durante l’ascolto“.
- **Laptop (AL-13/17):** Übung ohne Seitenspalte: Textmaß 46 rem (≈ 70 Zeichen); ab 1400 px steht die Korrigieren-Leiste rechts daneben und läuft mit. Zweispaltig höchstens 1440 px. Kürzel-Hinweis in der Leiste nur mit `hover: hover` + `pointer: fine`, zeigt nur Vorhandenes: „↵ nächste Lücke“, neu **Ziffern 1–n wählen die Antwort** in der fokussierten bzw. aktuellen Auswahlaufgabe (layout.js), „⌘/Strg ↵ korrigieren“. Mitlaufende Spalte unter der echten Kopfzeilenhöhe (`--ex-top`, vorher 24 px darunter).
- **Lesetext (AL-14):** Viele Texte trennen Absätze nur mit einem Zeilenumbruch; bei langen Zeilen (Ø > 100 Zeichen) gilt jede Zeile als Absatz (Dialoge/Gedichte bleiben Zeilen). Absatzabstand 0,75 em, Lesebreite max. 68 ch.
- **Fokus-Modus (AL-15):** Notiz, „Neue Runde beginnen“ und „Zum Weiterdenken“ erst bei der letzten Aufgabe; Quelle/Wörter mit Abstand.
- **Verben „Tabelle“ (AL-11):** Verbliste (bis 70 Chips) in `<details class="vb-pick">` „Verb parlare · anderes wählen“, klappt nach der Wahl zu; nach Wahl der Übungsart springt die Seite zur Übung (Zeit, Verb, Tabelle).
- **Nebenbei:** iPad 13″ hoch ließ sich auf jeder Seite 10 px waagerecht schieben (Kopfzeilen-Hintergrund 3,4 vw breiter als der rechte Innenabstand) → `.workspace { overflow-x: clip }` ab 861 px. Test „Willkommensseite ohne Lupe“ überspringt im Gastmodus (keine Willkommensseite mehr).
- **Auf dem Gerät prüfen:** Mitlaufen des YouTube-iframes in WKWebView (fixed + Scrollen), Halbblatt mit offener Tastatur, iPad-Split-View-Breiten.
- **Nicht umgesetzt (Stopp/andere Bereiche):** Absatznummern (AL-14 optional, nicht überladen); Lücken-Leiste/Zeilenhöhe (Agent Lücken), Zuordnen/Wortkasten/Kategorisieren/Ordnen (Agent Zuordnen); Symbolleiste statt ausgeblendeter Seitenleiste auf dem iPad.

### 7k-b11-luecken · Build 11: Lückentexte auf iPhone und iPad – dichter Satz, Lücken-Leiste über der Tastatur, Fortschritt (23.12.2026)
Grundlage: `runde11/aufgaben-layout.md` (AL-01, AL-04, AL-08, AL-18, AL-19; Top-10 #1, #2, #7). Neue Datei `portal/dist/luecken-leiste.js` (nach `uebung-ui.js` in `index.html`; sw.js liest die Skripte aus `index.html`, die App kopiert `dist` ganz). CSS: ein Block `/* ===== Build 11 · Lückentexte (luecken) … */` am Ende von `app.css`. i18n: `werkzeuge/i18n/rows_b11luecken.py`. Test: `portal/tests/uebung.e2e.cjs`, drei Schritte „Lückentext dichter (AL-01)“, „Lücken-Leiste über der Tastatur (AL-04)“, „Fortschritt in der Korrigieren-Leiste (AL-08)“ bei 375×667 und 393×852.
- **Dichter Satz (AL-01):** `.gap-text` Zeilenhöhe 2,55 → 1,8. Lücken (`input.gap`) 44 px hoch mit je 4 px durchsichtigem Rand oben/unten (`background-clip: padding-box`, sichtbar 36 px), Rand −9 px: sie ragen in den Zeilenabstand, ohne die Zeile zu heben. Fokus jetzt als Innenring. Auswahl-Lücken (gap_choice): Optionen 34 px sichtbar, Trefferfläche über `::after` 44 px hoch, mind. 44 px breit. Gemessen (iPhone 16 Pro / SE): längster Lückentext `g-daje-b1b2-069` 5.619 → 4.013 px (−29 %, 6,6 → 4,7 Bildschirme), `g-daje-b1b2-074` (gap_choice) 5.988 → 4.107 px (−31 %), error_correction −26 %, Wortkasten −23 %, 30 Lücken −27 %.
- **Lücken-Leiste (AL-04):** nur bei `pointer: coarse`, solange eine Lücke (`input[data-part]`: Lückentext, Fehlerkorrektur, Tabelle, Satzergänzung) den Fokus hat. Eine Zeile, 52 px: `‹ 3 / 19 ›` (ab 430 px „Lücke 3 von 19“; Tabelle „Feld“, Satzergänzung „Satz“) · `à è é ì ò ù` · „Fertig“. Gesetzt per `transform` an die Unterkante von `visualViewport` (Safari: nur der visualViewport schrumpft; App mit `Keyboard.resize = native`: das ganze Fenster – gleiche Rechnung); zusätzlich `keyboardDidShow`/`keyboardWillHide` (Fenster-Ereignisse des Capacitor-Plugins). Akzent-Tasten sind die von Verben/Wortschatz (`data-vb-key`, `vbLastInput` aus verbs.js). `mousedown` auf der Leiste wird verhindert, damit iOS die Tastatur nicht schließt. ‹ › springen wie die Eingabetaste auch in die nächste Aufgabe (Fokus-Modus). Die aktive Lücke kommt auf etwa 30 % der sichtbaren Höhe (nur bei offener Tastatur – Plugin-Ereignis oder sichtbare Höhe ≥ 120 px unter der größten gesehenen –, nur wenn sie außerhalb 12–50 % liegt und kein Finger unten ist, sonst läuft beim Ziehen aus dem Wortkasten das Ziel weg), damit die Angabe dahinter („(venire, condizionale)“) zu sehen ist; `uebung-ui.js` (Mitte-Scrollen) hält sich dann heraus (`body.ll-on`).
- **Fortschritt (AL-08):** links in der Korrigieren-Leiste „7 von 19 ausgefüllt“ (iPhone/Kapsel: „7 / 19 ausgefüllt“) mit Balken, im Fokus „Lücke 3 von 19“; Antippen → nächste leere Lücke (auch gap_choice). Zählung = `answerUnits()`. Unter der Hälfte ausgefüllt tritt „Antworten korrigieren“ zurück (`.is-early`, ruhigere Fläche, gleicher Knopf). Nur bei Übungen mit Lücken. Kapsel im Querformat bleibt rechts (UI9-03). Am Laptop mit schmaler Aufgabenspalte (Leiste ≤ 600 px, Container-Abfrage) ersetzt die Zählung den Hinweistext, sonst steht der Hinweis zweizeilig daneben.
- **AL-19:** Tabellenzellen „-zione“, „in-“ (Affix bis 12 Zeichen) bekommen `td.tf-affix` (`white-space: nowrap`, views.js).
- **AL-18:** „Auf Deutsch“ hat auf Touch schon eine unsichtbare Fläche von 46 px (`.q-help-btn::after`, Build 7); geprüft, nichts geändert. Lücken und gap_choice-Optionen jetzt 44 px (s. o.).
- **„Lücke für Lücke“ nicht gebaut:** Mit 1 + 2 + 7 sind im ersten Bild 5–6 statt 3 Lücken, die Angabe bleibt bei offener Tastatur sichtbar, der Weg ist sichtbar. Eine neue Bedienform wäre Überladung, solange das echte Gerät nichts anderes zeigt.
- **Auf dem Gerät prüfen:** Lage der Leiste und Scrollen in Safari (visualViewport) und in der App (native resize), Tastatur bleibt beim Antippen der Leiste offen, iPad mit Hardware-Tastatur (Leiste steht dann am unteren Rand).

### 7k-b11-zuordnen · Build 11: Zuordnen-Aufgaben je Bildschirm – Blatt, Streifen, Sortierstapel, Körbe, Antipp-Folge (23.12.2026)
Grundlage: `runde11/aufgaben-layout.md` (AL-02, AL-09, AL-10, AL-12; Top-10 Nr. 3, 8, 9). Neue Datei `portal/dist/blatt.js` (nach `instr.js` in `index.html`; Service Worker/iOS-Kopie nehmen sie automatisch mit). Bewertung und Speicherformat unverändert: Blätter, Streifen und Körbe bedienen dieselben Felder (`data-ix-slot`, `input.gap`, Radioknöpfe).
- **Blatt (`dajeBlatt`)**: `<dialog class="sheet ix-blatt">` modal (Fokus bleibt drin), Esc, Antippen außerhalb, nach unten wischen am Griff schließen; Einblenden nur ohne „Bewegung reduzieren“. Ein Blatt zur Zeit.
- **„Schmal mit Finger“** = Fenster < 600 px oder Aufgabenspalte < 500 px bei `pointer: coarse` (iPad quer mit Seitenleiste). Mit Maus bleibt es bei Nebeneinander und normalem Tippen.
- **Zuordnen (AL-02):** schmal + lange Paare → Karten als mitlaufender Streifen oben (waagerecht wischen schiebt, senkrecht ziehen legt ab), **Feld antippen öffnet das Blatt** mit den freien Karten; Karte antippen setzt ein und springt zum nächsten leeren Feld, das über dem Blatt sichtbar bleibt (Test: Feld nie unter dem Blatt → kein Scrollweg). Kurze Paare (≤ 28 Zeichen) und alles ab 500 px: Felder links, Kartenstapel rechts mitlaufend (`.mt.is-seite`). Messung iPhone 16 Pro: Aufgabe 2,20 → 1,62 Bildschirme, Weg Karte→Feld 1.764 px → 0.
- **Wortkasten (AL-10):** schmal → Streifen oben, Lücken mit `inputmode="none"`; Lücke antippen öffnet das Wortblatt (Satzumgebung der Lücke im Kopf, benutzte Wörter blass), weiter zur nächsten leeren Lücke; „Selbst schreiben ⌨︎“ schaltet die Aufgabe auf Tippen um (Tastatur geht auf). Breiter: Wortkasten läuft über dem Text mit (max. 32 vh).
- **Kategorisieren / „Chi lo dice?“ (AL-09):** Handy → Sortierstapel (ein Wort groß, Kategorien als große Knöpfe, nach dem Antippen weiter, „‹ Zurück“/„Weiter ›“ für Tastatur, am Ende Übersicht aller Zeilen „Alles zugeordnet …“). Nach dem Korrigieren Liste. Ab 420 px Spalte und ≥ 150 px je Kategorie (2–4 Kategorien): **Körbe**, Wörter wandern beim Antippen in ihren Korb; Ziehen am Wort (Maus) bzw. Griff ⠿ (Finger) in einen Korb geht auch. iPhone: 2,0 → 0,46 Bildschirme; iPad hoch 1,41 → 0,77; Laptop 1,88 → 0,80.
- **Ordnen langer Sätze (AL-12, P2):** Fenster < 600 px → „der Reihe nach antippen“ (`.sb.sq`, gleiche Speicherung wie Satzbaukasten): nummerierte Reihenfolge oben (Zeilen auf 2 Zeilen gekürzt), Stapel darunter voll lesbar; Ziehen am Griff ⠿ senkrecht (`data-axis="y"`).
- Texte: Übungshinweise in `INSTR` (blatt.js, it/en/fr/es) und `werkzeuge/i18n/rows_b11zuordnen.py`. CSS: Block „Build 11 · Zuordnen je Bildschirm“ am Ende von `app.css`.
- Tests (`aufgabentypen.e2e.cjs`): `solveReal` bedient Sortierstapel und Antipp-Folge (Ziehen am Griff), tippt Wortkasten-Lücken mit `inputmode="none"` nicht an; neun neue Schritte bei 393×852, 834×1194 und 1440×900 (Blatt per Finger und Tastatur, Esc, Fokus zurück, kurze Paare nebeneinander, Wortblatt + „Selbst schreiben“, Stapel mit Zurück und Übersicht, Antipp-Folge per Tippen und Ziehen, mitlaufender Stapel/Wortkasten, Körbe per Tippen, Ziehen und Tastatur).
- Hinweis: Jedes Blatt ist ein `<dialog>`; verlauf.js legt dafür einen Verlaufseintrag an (Zurück schließt das Blatt) und nimmt ihn beim Schließen mit `history.back()` zurück. Tests, die direkt danach `page.goto` aufrufen, laden bei `ERR_ABORTED` einmal neu (`oeffne`).
- **Auf dem Gerät prüfen:** `inputmode="none"` + Fokus in WKWebView (keine Tastatur), Wischen im Streifen vs. Ziehen, Wischen am Blattgriff.

### 7k-b12-lehrkraft · Lehrkraft-Seite, Build 12: Beamer zeigt Lösungen in der Aufgabe, Sitzung am Beamer und iPhone, Vertretung in einem Fenster (23.12.2026)
Grundlage: `runde12/lehrkraft.md` (L1–L17). CSS: Block „Build 12 · Lehrkraft“ am Ende von `app.css`. i18n: `werkzeuge/i18n/rows_b12lehrkraft.py`. Tests: neun Schritte „B12 …“ in `portal/tests/lehrkraft.e2e.cjs` (32/32).
- **L1 Beamer-Lösungen in der Aufgabe (shell.js, IIFE „Beamer · Lösungen“):** `bmShowInline` markiert bei „Lösungen einblenden“ direkt in der Aufgabe: Auswahl/Richtig-Falsch/Wortauswahl (`bm-ok`), Kategorisieren (richtiger Korb je Wort), Zuordnen (leere Felder zeigen die Lösung als grünen Platzhalter `bm-sol-ph`, falsch gesetzte Karten „→ richtig“), Auswahl-Lücken (richtige Option grün, falsche Wahl „→ x“). Der Fließtext-Schlüssel `.q-key` ist dann ausgeblendet. Lücken/Fehler/Tabellen nutzen `bmPartSol`. Alles idempotent und beim Ausblenden vollständig zurückgenommen (kein Beobachter-Kreislauf).
- **L4 Merkkasten am Beamer:** unter 1500 px Breite (eine Spalte, iPad quer) klappt der Merkkasten beim Start der Beamer-Ansicht zu und beim Beenden wieder auf; wer ihn selbst aufklappt, behält das (je Übung, `ruleUser`). iPad quer: Aufgabe 1.351 → 663 px.
- **L6 Merkkasten verrät die Lösung:** `ruleReveals(x)` (views.js): Zuordnen mit ≥ 50 % der Paare wörtlich im Merkkasten, Tabellen mit ≥ 50 % der Antworten (≥ 4 Buchstaben) → 35 von 1.549 Grammatikübungen. Dort ist der Merkkasten zu, mit „Enthält die Lösungen: erst selbst versuchen, dann aufklappen.“. Druck einzeln: Merkkasten aus (`hbRuleOn`, eigene Wahl gewinnt). Mappe: mit Merkkästen erscheint „Der Merkkasten verrät hier die Lösungen: …“ mit den Übungstiteln. Kein Inhalt geändert.
- **L2 Sitzung am Beamer (aufgabe.js `klDashPage`):** keine Kacheln/Tabelle je Person, keine Meldungen ✋, keine Rangfolge; erstes Bild: Kopf, „Je Übung“ (Balken, „18 von 24 erledigt · 63 % richtig“) und QR zum Beitreten, darunter „Hier gab es die meisten Fehler“; Bedienung in „Steuerung“ eingeklappt. Bei 1080p Fehlerliste 1.365 → 835 px.
- **L9 Sitzung auf dem iPhone (< 600 px):** Reihenfolge Kopf · Meldungen · Je Übung · Fehler · Steuerung · Beitritt · Personen; Sprungknöpfe „Fehler ↓“ „Personen ↓“; Kacheln zu zweit. Seite 5.204 → 4.111 px, Fehler 4.266 → 926 px.
- **L3 Druck dichter (dialog.js):** Vorschau und PDF teilen nach 265 mm Nutzhöhe (vorher wie Druck 240 mm). „Drucken“ teilt vor `print()` für 240 mm neu und nach `afterprint` zurück (`hbRepaginate`). Kurze Übungen (≤ 45 % Seite) bleiben ganz. Mappe aus 4 kurzen Übungen: 3 → 2 Seiten; 10 Übungen Kl. 10: 8 → 7. Test B9 N12 angepasst: Gruppe a–d ist bei 265 mm 69 % einer Seite, also nicht mehr „kurz“; geprüft wird jetzt, dass kein Teil in sich geteilt wird.
- **L7 Vertretung (worksheet.js `vtDialog`):** Schnellweg „Vertretungsstunde“ öffnet ein Fenster mit zwei Fragen: Klasse (Kl. 8–13) und „Stoff bis Lektion“ (Lektionen mit Namen). Vorschlag: zuletzt geöffnetes Thema auf dem Gerät, sonst nach Datum im Schuljahr (12.9.–20.7.), mit ehrlichem Satz dazu. „Stunde zusammenstellen“ wählt 5 selbstkorrigierende Übungen (keine offenen Antworten, kein „schwer“, je Thema reihum). Danach: Arbeitsblatt (PDF), Lösungsblatt (PDF), QR-Code für die Klasse (Klassenlink mit genau diesen Übungen), drei Sätze für die Klasse, „Rückmeldung an die Fachlehrkraft“ (mit Konto: Sitzungsübersicht; ohne: Ergebnisse bleiben auf den Geräten → auf dem Blatt notieren und einsammeln). Die bisherige Mappe wird vorher gesichert (`wsArchive('ersetzt')`). „Selbst anpassen“ führt in die bisherige Zusammenstellung (`wsVertretung`/Composer). Keine DB-Änderung.
- **L8 CILS-Karte:** ohne fertige Pakete „CILS-Aufgaben selbst erstellen · Noch keine fertigen Aufgaben in daje“, Satz, was daje daraus macht, kein „Neu“ im Kopf; mit Paketen heißt der Kopfknopf „Erstellen“.
- **L12 Mappentitel:** ohne eigenen Titel aus den Themen vorbelegt (`wsAutoTitle`, `autoTitle`-Flag; eigener Titel bleibt). **L13:** „Vorschlagen“ im Composer bleibt aus, solange bei „bis Lektion“ keine Lektion gewählt ist. **L15:** Kartenköpfe brechen lange Titel („Unterrichts-mappe“) statt an „Öffnen“ zu stoßen; Schnellweg-Untertitel „Blatt, Lösung und QR-Code“.
- **Nicht hier:** L11/L14 (Agent Leisten), L17 (Entscheidung Eigentümer). Offen ohne DB: Fachlehrkraft sieht Ergebnisse einer von der Vertretung gestarteten Sitzung nicht.
- **Auf dem Gerät prüfen:** Drucken aus Safari/iPad (afterprint-Zeitpunkt für das Zurückteilen), Beamer per AirPlay mit iPad quer.

### 7k-b12-inhalte · Build 12: Sprachmittlung mit echten Texten, längere Wortschatz-Abstände, Wortkästen, „Noch nicht fertig“ (23.12.2026)
Grundlage: `runde12/fachdidaktik.md` (FD-02, -03, -05/-06, -07, -12, -13), Schülerrunde (S12-02, -07, -12, -14), P12. Speicher-Schlüssel unverändert.
- **Sprachmittlung (neu, IT→DE):** Thema „Sprachmittlung“ je Lernjahr 10–13 (`werkzeuge/grammatik/anno3–6/sprachmittlung.txt`, Pakete `g-ecco3-sprachmittlung-m1/m2`, `g-it11-…-m1`, `g-it12-…-s1`, `g-it13-…-s1`). Nur **echte Texte** von cultura.gov.it (Ministero della Cultura), Lizenz laut Note legali **CC BY 3.0** („Salvo diversa indicazione …“); wörtliche Auszüge, Auslassungen mit […], Titel „(gekürzt)“. Aufgabe (deutsch) nach ISB-Muster: Situation, Adressat, Zweck, Textsorte, Umfang; Hinweis „sinngemäß in eigenen Worten, nicht Wort für Wort“; deutsche Musterlösung (≈ ⅓ des Textes); Checkliste „Prüfe selbst“ (Inhalt/Auswahl, Adressat und Zweck, eigene Worte, Sprache; Kl. 12/13 mit ISB-Gewichtung 40 : 60). `reviewStatus: unchecked` (Hinweis „Noch nicht fachlich geprüft“). **DE→IT fehlt:** keine erreichbare deutsche Quelle mit offener Lizenz (de.wikipedia/de.wikinews gesperrt).
- `grammatik.py` kann in einer `%übung` jetzt `#text <Titel>` (Lesetext → `reading`), `#quelle URL | Urheber | Titel | Website | Datum | Zitierzeile` (→ `sources[]` external/cleared mit `meta`) und `#pruefstand unchecked`.
- **FD-02:** Wortschatz-Abstände `WORD_INTERVALS = [1, 1, 3, 7, 14, 30, 60, 120]` (app.js), Stufen 0–7 (Import prüft ≤ 7), „sicher“ weiter ab Stufe 3. Simulation mit dem echten App-Code (Klasse 8, 365 Tage, 1 Runde/Tag): Tag 365 125 → 328 Wörter im Umlauf (sicher 111 → 309); 2 Runden/Tag 224 → 605. Das Modell vergisst nicht über lange Abstände, die Zahlen sind optimistisch.
- **FD-03 a:** falsche/teilweise richtige Grammatikaufgabe ohne eigene Erklärung → Zeile „Regel: Merkkasten · Thema“ (Knopf); öffnet breit die Seitenspalte, schmal das Merkkasten-Blatt. **FD-03 b:** 68 kurze Regelsätze (it || de) für Kl.-8-Aufgaben (già/ancora, Verneinung, non, Adjektivstellung, Fragewörter, Imperativ, Imperativ + Pronomen, höfliche Bitten). Ohne Erklärung bleiben 311 von 652 Kl.-8-Aufgaben (meist offene Aufgaben, Tabellen, Zuordnen).
- **FD-05/06:** Alle 62 Wortkästen ohne Zusatzwörter haben jetzt 2 Ablenker (Formvarianten, die an keiner Stelle passen); Anweisung „Due parole non servono.“ Test in `content.test.cjs`: jeder Wortkasten außer Buchstaben-Kästen ≥ 2 Zusatzwörter, keins ist eine Lösung.
- **FD-07:** 10 Block-Ordnen-Pakete: Buchstaben der Blöcke werden jetzt aus einem Wortkasten angetippt statt eingetippt (gap_fill mit `wordBank`); Anweisung nennt Pronomen, Konnektoren und Zeiten als Hilfe; `g-daje-b1b2-016` (16 Blöcke, mehrere Lösungen) → Selbstvergleich mit Vorschlag und festen Verknüpfungen.
- **FD-12:** `g-daje-202-150` mischt passato prossimo, presente, futuro unter die imperfetto-Lücken (Anweisung sagt es).
- **S12-02:** Leer prüfen → nur Hinweis, nichts gespeichert. Weniger als die Hälfte ausgefüllt (mehr als 3 Stellen) → Banner „Noch nicht fertig“ (`s.openResult`, kein `lastResult`, keine Versuche/Statistik), Knopf „Weiter ausfüllen“. Klassen-/Hausaufgaben-Kontext unverändert. (portal.js `checkListening`, views.js `resultBanner`.)
- **S12-07:** „Arbeitsanweisungen: Deutsch“ zeigt die deutsche Anweisung als Hauptzeile, die italienische klein darunter (`.q-prompt-ziel`).
- **S12-12:** `g-daje-b1b2-047` verweist nicht mehr auf nicht vorhandene Buchstaben; e1 aus dem Kontext erschließbar.
- **P12/S12-14:** „Ganze Lektion abfragen“: Stand 14 statt 2 Tage gespeichert; Hinweis „1–2 Wochen vorher, 2–3 Runden pro Tag“; ab 3 Runden am Tag „Für heute reicht es …“.
- **FD-13** (Wortabdeckung der Lesetexte) nicht umgesetzt: ohne Lemmatisierung gegen die Lernjahr-Listen wäre der Hinweis unzuverlässig.
- Lehrkraft-Ansicht (`isTeacher()`) ist von S12-02 ausgenommen (Lösung sofort, LP-5). Bestehende Browsertests, die leer oder zu einem Bruchteil abgegeben haben, um an das Ergebnis zu kommen (e2e „Nur die falschen“, aufgabentypen „Tastatur … zurücknehmen“ und „Neu würfeln“, a11y Live-Region, uebung 202-003/Wochenbalken, werkzeuge „Ergebnis überall gleich“), füllen jetzt alles aus. `aufgabentypen.e2e.cjs`: Helfer `neueRunde` wartet, bis die asynchron bestätigte Rückfrage die Antworten geleert hat (zeitabhängiger Fehlschlag „Antworten nach Neuladen weg“, auch auf dem alten Stand nachgestellt).
- Tests: `tests/inhalte12.e2e.cjs` (8 Schritte), `content.test.cjs` (Wortkästen, Sprachmittlung), `progress.test.cjs` (Stufe 7 gültig, 8 ungültig). CSS-Block „Build 12 · Inhalte“ am Ende von `app.css`; Texte in `werkzeuge/i18n/rows_b12inhalte.py`.
- **Offen:** Musterlösung und Antwortfeld von `open_answer` tragen `lang` der Paketsprache (it) – bei deutschen Musterlösungen falsche Silbentrennung („Stoc-kwerken“) und Aussprache im Vorleser. Braucht ein Feld wie `answerLanguage` im Vertrag + Renderer (Bereich Aufgaben).

### 7k-b12-aufgaben · Build 12: Aufgabentypen – Lücken ohne Überlappung, Ordnen mit Teilpunkten, Körbe im Blick, Wortkasten ohne Großbuchstaben-Hinweis (23.12.2026)
Grundlage: `runde12/{schueler,ui,fachdidaktik,lehrkraft}.md` (UI12-01, S12-03, S12-04, S12-06, S12-10, UI12-13, L5, S12-13, FD-01, FD-04, FD-11). CSS: ein Block „Build 12 · Aufgabentypen“ am Ende von `app.css`. Texte: `werkzeuge/i18n/rows_b12aufgaben.py`, Übungshinweise in `INSTR` (blatt.js).
- **Lücken (UI12-01, S12-06):** `input.gap` sichtbar 30 px, Trefferfläche 44 px über 7 px durchsichtigen Rand **ringsum** (vorher nur oben/unten → Pop/Heft zeigten „[ ]“). Rahmen je Farbwelt als Innenring + Unterlinie über `--gap-rand`, `--gap-linie`, `--gap-d`, `--gap-u` (Pop 2 px/4 px Tinte; Glas/Heft Haarlinie + Akzent). Fokus/`is-target`: `z-index: 2`, Ring 2 px. Zeilenhöhe Fließtext 1,8 → 2,0 (6 px Luft zwischen übereinanderstehenden Lücken; AL-01-Test jetzt ≤ 2,0 und ≥ 18 % kürzer als 2,55; Auswahl-Lücken gap_choice passend 30 px sichtbar, Optionen weiter 44 px Trefferfläche), **Listenform** (`.gap-text.is-liste`, `gapListe()`: ≥ 3 Zeilen, ≥ 60 % enden mit Lücke) 2,65 (auch die 44-px-Flächen überlappen nicht). Breite: `--gap-ch` (views.js `gapCh()`, Antwortlänge + 1, 4–16) × 0,88 ch; im **Wortkasten gleich für alle Lücken** nach dem längsten Wort im Kasten (verrät nichts). `g-daje-202-012` iPhone: 176–207 px → 150 px. `size` bleibt für Druck/Altstellen.
- **Ordnen (S12-03):** `scoreAnswer` zählt je Teil an der richtigen Stelle (`units` je Teil-ID), wie die grün/rote Markierung; „ganz richtig“ (`assessAnswer`) unverändert. Ein Tausch bei 8 Sätzen: „0 von 1“ → „6 von 8“. Begründung gegen „längste richtige Folge“: Punkte stimmen 1:1 mit dem sichtbaren Grün/Rot überein (ehrlich, S8), und „Fehler wiederholen“ kann genau diese Plätze sperren; Grenzfall „ein Satz ganz nach vorn gezogen“ gibt dafür wenig Punkte (offen, s. u.). **„Fehler wiederholen“** (`ixOrderKept`, uebung-ui.js): richtige Teile stehen fest (🔒, grün, `disabled`), die Zeile hat nummerierte Plätze (`.sb-slots`, `data-ix-pos`), Antippen füllt den nächsten freien Platz; Liste (breit): feste Zeilen werden von Pfeilen/Tauschen übersprungen. Ziehen ist in diesem Zustand aus. Speicherformat `{ teil: platz }` unverändert. Ergebnis-Satz „Schau dir den Merkkasten an“ nur, wenn es einen Merkkasten gibt (`grammarRuleOf`).
- **Folgen für gespeicherte Ergebnisse/Lehrkraft:** `max` einer Ordnen-Aufgabe ist jetzt die Zahl der Teile (Klassen-Ergebnisse `p_total`, Umfang „n Teile“). Alte Ergebnisse bleiben, wie sie gespeichert sind. Fehlerstellen der Lehrkraft: `klUnitInfo` kennt Ordnen („Teil n · Platz k“); alte Datensätze ohne `u` werden aus der Rohantwort nachgerechnet (vorhandener Weg).
- **Text ohne Leerzeichen (S12-04):** `overflow-wrap: anywhere` für Lesetext, Anweisung und Lückentext; `g-daje-202-009` `scrollWidth` 6.652 → 393 px. Die Übung selbst (170 Wörter abtippen) bleibt inhaltlich „Stopp“ → offen für Inhalte.
- **Körbe (S12-10, UI12-13, L5; blatt.js):** Körbe in eigener Spalte `.cat-korb-spalte`. Ab 600 px Aufgabenbreite (Container-Abfrage) **rechts neben** den offenen Wörtern und mitlaufend (sticky); schmaler über den Wörtern, mitlaufend solange ≤ ⅓ Bildhöhe. Im Korb: Wort ohne Auswahlleiste, mit „×“ (Zurücklegen, `data-cat-weg`) und Zähler „· 3“. Antippen: das Wort gleitet in den Korb (FLIP, 320 ms; bei „Bewegung reduzieren“ nur Aufleuchten des Korbs). Offene Wörter mit Auswahl in einer Zeile. Körbe nur noch, wenn ein Korb ≥ 150 px (bei langen Sätzen ≥ 230 px) breit wird, sonst Liste (z. B. „Chi lo dice?“ neben dem Text). iPad quer/Laptop ohne Text: Körbe-Übungen bis 62 rem breit statt 46 rem.
- **Zuordnen Laptop (S12-13):** Felder und Karten 1:1, keine Silbentrennung auf Karten/Feldern; `scroll-margin-bottom` 170 px für Felder, Zeilen, Satzzeile.
- **Wortkasten (FD-01, FD-11):** Wörter am Satzanfang klein (`ixKlein`: nicht bei Eigennamen = im Paket mitten im Satz großgeschrieben, z. B. Europeana, Paolo; nicht bei Abkürzungen). Beim Einsetzen in eine Lücke am Satzanfang (`data-satz`) wird groß geschrieben. Bewertung war und bleibt ohne Groß-/Kleinschreibung. „più volte / mehrmals“ in der Anweisung (oder `reuse: true`): benutzte Wörter werden nicht blass.
- **Satzbau (FD-04):** erste Kachel klein (`ixKlein`), Schlusszeichen der letzten Kachel fest am Zeilenende (`.sb-line[data-end]::after`), nur wenn keine andere Kachel auf Satzzeichen endet. Bewertung über Teil-IDs, Druck/Lösung mit Originaltext.
- Tests: `uebungen.test.cjs` (Ordnen-Teilpunkte), `e2e.test.cjs` („Alle sieben Aufgabentypen“: 11 statt 9 Einheiten, auch „n / m beantwortet“ zählt Ordnen-Teile), `aufgabentypen.e2e.cjs` (Ordnen-Einheiten; „falsch“ = um eins verschoben statt umgedreht, sonst bekäme die Mitte einen Punkt), `uebung.e2e.cjs` neun neue Schritte (Lücken in vier Farbwelten, Ordnen 6/8 → Wiederholen, Lesetext, Wortkasten, Satzbau, Körbe, Zuordnen).
- **Offen / auf dem Gerät prüfen:** Safari-Darstellung der Lücken (Innenring bei `background-clip`); „Text ohne Leerzeichen“ als Übung (Inhalte/Owner: kürzen oder „Wortgrenzen antippen“); Ordnen-Grenzfall „ein Teil verschoben“; Korrigieren-Leiste über dem letzten Feld beim ersten Bild (Leisten-Agent).

### 7k-b12-leisten · Build 12: Leisten und Blätter – eine untere Werkzeugleiste, eine Blatt-Familie, eine Stapelreihenfolge (23.12.2026)
Grundlage: `runde12/ui.md` (UI12-02 … UI12-12, UI12-14) und `runde12/schueler.md` (S12-01, -05, -08, -09, -11, -15, -16). Dateien: `layout.js` (Teil Kapseln/Blatt/Mini-Player neu), `luecken-leiste.js`, `blatt.js` (nur `dajeBlatt`, Stapel-Pfeile, Haptik), eine Zeile in `verbs.js`, CSS-Block „Build 12 · Leisten“ am Ende von `app.css`, Texte `werkzeuge/i18n/rows_b12leisten.py`. Tests: `gestaltung.e2e.cjs` 9 Schritte „Leisten B12 …“ (375×667, 393×852, 852×393, 932×430, 834×1194, 1194×834, 960×1100, 1440×900, „sehr groß“), `uebung.e2e.cjs` 6 Schritte (S12-01/-08/-09/-11, UI12-09/10, UI12-14). Kein neuer Speicherschlüssel.
- **Eine untere Leiste (UI12-05):** Die schwebenden Kapseln „Text ansehen“/„Merkkasten“ (`#ex-kapseln`) gibt es nicht mehr. Dieselben Knöpfe (`#ex-werkzeuge`, Symbol 44 × 44 mit Namen, `aria-controls="ex-blatt"`) stehen links **in** der Korrigieren-Leiste: iPhone `[≡] [💡] · 3/10 ▬ · [Antworten korrigieren]` über die volle Breite; passt der Knopf nicht mehr daneben (große Schrift), rutscht er in eine zweite Zeile. Im Fokus-Modus (Korrigieren-Leiste erst am Ende) eine eigene mitlaufende Gruppe vor „Zurück/Weiter“, ab 700 px mit Beschriftung. Die Knöpfe stehen immer da, wo es Text/Merkkasten gibt (Werkzeugleisten wechseln ihre Knöpfe nicht beim Scrollen) – dadurch keine Layoutverschiebung. Fokusreihenfolge jetzt nach der Aufgabe statt nach der Fußzeile (UI12-09).
- **Leistung (UI12-07):** layout.js hört nicht mehr auf `scroll`; `sync()` nur aus IntersectionObserver (Mini-Player), `resize` und Inhaltsänderung, alle Schreibzugriffe „nur bei Änderung“, `--ex-top` nur bei Seitenwechsel/Größe. Gemessen (Chromium, 4× CPU-Drosselung, 182 Bilder Scrollen, `b12-leisten/perf-{vorher,nachher}.txt`): Stil-Neuberechnungen 216–241 → 25–27, Stilzeit 263–734 → 9–22 ms, Skriptzeit 695–1001 → 43–69 ms, Bildzeit p95 19,5–35,7 → 17,6–18,5 ms, lange Aufgaben beim Scrollen bis 77 ms → keine, **CLS 0,07–0,30 → 0**.
- **Halbblatt (UI12-02, S12-05):** Anker = zuletzt berührtes/fokussiertes Teil (Lücke, Feld, Karte, Stapelkarte `.cat-row.is-jetzt`), sonst das Teil bei 35 % der Höhe; es kommt zwischen Kopf und Blattkante (40 % des freien Raums). Blatt 50 dvh statt 56 vh. Beim Schließen zurück an die alte Stelle, wenn man dazwischen nicht selbst gescrollt hat.
- **Eine Blatt-Familie (UI12-06):** `#ex-blatt` wie `dajeBlatt`: Ecken 28 px, Griff, Augenbraue („TEXT“/„MERKKASTEN“) + Titel des Lesetexts bzw. Themas, runder ×-Knopf (`dlg-x`), deckend `--grp-bg` (in Glas dunkel schimmerte vorher Aufgabentext durch), gleiche Einblendung (bei „Bewegung reduzieren“ ohne). **Zwei Stufen:** Griff antippen/nach oben ziehen → groß (fast ganze Höhe), nach unten → halb bzw. zu. Bleibt nicht modal (Aufgabe darüber bedienbar).
- **Offene Tastatur, Stapelreihenfolge (UI12-03):** Inhalt → Korrigieren-Leiste (mit Tastatur im Fluss) → Mini-Player (z 43; mit Tastatur 136 px breit) → Text-Blatt (z 45) → Lücken-Leiste (z 90) → modale Blätter (Lücken-Leiste dann aus). Neue Taste **„Text“ links in der Lücken-Leiste** (nur iPhone mit Lesetext): Blatt erscheint **zwischen Lücke und Leiste** (halbe sichtbare Höhe, `--ll-blatt-top/-h`), der Fokus bleibt in der Lücke (Tastatur bleibt offen), die Lücke rückt darüber; × gibt den Fokus nicht an einen Knopf. `keepInView` rechnet mit Mini-Player-Unterkante und Blatt.
- **iPhone quer (UI12-04):** Korrigieren-Leiste weicht beim Scrollen nach unten (wie die Safari-Leiste), kommt beim Scrollen nach oben und am Ende zurück; nur Richtungsvergleich, kein Layout je Bild; `scroll-padding-bottom`. Nebenbei gefunden: **Pro Max quer 932×430** – Kapsel schrumpfte auf 8 px (Container-Abfrage + `fit-content`), „Antworten korrigieren“ lag außerhalb des Bilds → behoben.
- **iPad (UI12-08):** Auswahlblatt (`dajeBlatt` mit `anker`) ab 700 px Fensterbreite als **Popover am Feld** (≤ 360 px, darunter oder darüber, Pfeil, folgt beim Weiterspringen dem nächsten Feld). Merkkasten-Seitenblatt: unter 900 px leicht abgedunkelt (Antippen daneben schließt), ab 900 px **schiebt** es die Aufgabe zur Seite. (c) gemeinsame Grenze `fingerSchmal()` für Ordnen/Zuordnen nicht angefasst (Darstellung der Aufgabentypen, Agent Aufgaben).
- **Lücken-Leiste (UI12-09/10, S12-01, S12-11):** Trefferflächen 44 px hoch, Akzente ohne tote Lücke (Chip innen, wie iOS-Tastatur), ‹ › 44 × 44, „Fertig“ auf dem iPhone als ✓ (Name bleibt), Position „Lücke 3 von 10“ für VoiceOver immer lesbar (`.ll-long` sr-only statt `display: none`), Akzente mit Namen („e mit Akut“). Mini-Player-× 44 × 44. **S12-01:** Wortkasten-Lücken ohne Tastatur (`inputmode="none"`) bekommen keine Leiste mehr – sie schob sich auf dem SE beim ersten Antippen einer Lücke am unteren Rand unter den Finger, das Wortblatt kam nie. Leiste aus, solange ein modales Blatt offen ist. **S12-11:** Leiste auch in der Verben-Tabelle („Feld 2 von 6“, Akzente, ‹ ›); nach „Tabelle“ springt die Seite zur Tabellenkarte, wenn Einstellungen + Tabelle nicht zusammen ins Bild passen.
- **Ein Zähler (UI12-11, S12-16):** Zählt unten die Korrigieren-Leiste („3 / 10“), steht die Aufgaben-Navigation oder ein Sortierstapel da, ist „n / m beantwortet“ im Kopf nur noch für Vorleseprogramme; der Balken bleibt. In der iPhone-Leiste nur die Zahl (Satz für VoiceOver).
- **Große Schrift (UI12-12, S12-15):** Werkzeuge stecken in der (mit `#main` gezoomten) Leiste und wachsen mit; Leiste bricht um statt abzuschneiden; Lücken-Leiste und Mini-Player: Schrift mit, gedeckelt bei 1,2 (Ziele bleiben 44 px); Text-Blatt-Inhalt mit `--text-zoom`. Sortierstapel auf dem iPhone: Leiste läuft nicht mit (lag bei „sehr groß“ auf den Kategorie-Knöpfen), sie steht nach dem Stapel.
- **Fokus-Modus + Stapel (S12-08):** Stapel-Navigation nur noch Pfeile ‹ › (44 px, „Vorige/Nächste Karte“) und „1 / 6“; das große „Weiter“ der Aufgaben-Navigation ist kontur-leise, solange im Stapel noch Karten offen sind.
- **Hören im Fokus-Modus (S12-09):** Unter dem Player „Fragen vorab lesen · Primo ascolto (4)“ (zuklappbar, nur bei ≥ 2 Fragen im Durchgang); Antippen springt zur Frage.
- **Haptik (UI12-14):** `dajeHaptik('auswahl')` bei Karte/Wort aus dem Blatt, Kategorie-Wahl (Änderungs-Handler der Kategorien), Werkzeug, Blattstufe, Lücken-Leiste; `'karte'` beim Wegwischen eines Blatts.
- **Nicht umgesetzt:** UI12-08c (gemeinsame Breitenregel der Aufgabentypen – Agent Aufgaben), UI12-15 (Sprache der Blatt-Titel – Owner-Entscheidung), UI12-17/18/19 und S12-18 (P3, nicht in diesem Auftrag).
- **Auf dem Gerät prüfen:** Blatt zwischen Lücke und Lücken-Leiste in WKWebView (`resize: native`) und Safari (visualViewport), Fokus bleibt beim Antippen von „Text“/× in der Lücke (iOS), Popover am Feld auf dem iPad, Wischen am Griff (Stufen).

### 7k-b12-echtetexte · Build 12: Sprachmittlung in beide Richtungen und Leseverstehen nur mit echten, offen lizenzierten Texten (23.12.2026)
Auftrag des Owners: „Texte nicht selber generieren … echte Artikel, korrekt zitiert, sofern wir sie benutzen dürfen.“ Speicher-Schlüssel und alle bestehenden Paket-IDs unverändert (neue Übungen nur angehängt).
- **ISB-Format (Grundlage):** Abitur ab 2026 (gA/eA): Hören 20 %, Schreiben 55 %, Sprachmittlung 25 % (60 min). Ausgangstext **deutsch**, 400–650 Wörter (auch mehrere/diskontinuierlich), Aufgabe in der Fremdsprache, situativ und adressatenbezogen; Zieltext etwa ⅓ des Ausgangstextes. Bewertung Inhalt 40 % / Sprache 60 %. LehrplanPLUS It3: Jgst. 10 „vom Deutschen ins Italienische, gelegentlich auch umgekehrt“, 11 „meist DE→IT“, 12/13 nur DE→IT. Quellen: KMS „Schriftliche Prüfungsformen“, Leitfaden PuLSt 04/25, IlluPA (Schrebergärten gA, Abendbrot eA), ISB-Serviceaufgaben (Inklusion im Fußball), Operatorenliste ISB 06/2024.
- **Sprachmittlung DE→IT (neu, 5 Pakete):** `g-it11-sprachmittlung-m2` (Einwegpfand), `-m3` (Weihnachtsmarkt), `g-it12-sprachmittlung-s2` (Duale Ausbildung), `-s3` (Erasmus-Programm), `g-it13-sprachmittlung-s2` (Italiener in Deutschland). Text: wörtliche Auszüge aus **de.wikipedia** (feste Version `oldid`, CC BY-SA 4.0), Kürzungen mit […]. Aufgabe italienisch im ISB-Stil („Basandoti sulle informazioni del testo tedesco, scrivi …; Spiega …“) mit deutscher Hilfe, Musterlösung italienisch (≈ ⅓–½ des Ausgangstextes), Checkliste „Controlla (1)–(4)“ / „Prüfe selbst“ mit 40:60.
- **Sprachmittlung IT→DE (bestehend, 5 Pakete):** jetzt `answerLanguage: 'de'` (`?frei de |`), Lehrplanzeile nennt die Richtung (12/13: Vorübung, Abitur ist DE→IT). UNESCO-Zitat ergänzt (Listen typografisch vereinheitlicht, „-MIPAAF“ weggelassen). Alle Auszüge erneut wörtlich gegen das gespeicherte Original geprüft (cultura.gov.it war beim Build nicht erreichbar).
- **Leseverstehen (neu, Thema `leseverstehen`, 4 Pakete):** `g-ecco3-leseverstehen-m1` (Palio di Siena), `g-it11-leseverstehen-m1` (Commedia dell’arte), `g-it12-leseverstehen-s1` (Statuto speciale Trentino-Alto Adige), `g-it13-leseverstehen-s1` (Emigrazione italiana). Text aus **it.wikipedia** (CC BY-SA 4.0, `oldid`). Je 6 Aufgaben: single_choice, true_false mit Belegstelle (`evidence`, Erklärung „Nel testo: «…»“) und offene Fragen mit ISB-Operatoren (Elenca, Spiega, Riassumi, Confronta).
- **Technik:** Vertrag `reading.language` und `open_answer.answerLanguage` (Sprachen der App + `de`; gleich der Paketsprache → nicht gespeichert). `views.js`: Lesekarte `lang` + Kopf „Text“ bei deutschem Text, Antwortfeld und Musterlösung mit `answerLanguage`; `hoerblatt.js` ebenso. `grammatik.py`: `#text-de`, `?frei de`, Typ `vf` (→ true_false), `>> Belegstelle` (→ `evidence`, muss wörtlich im Lesetext stehen, sonst Abbruch).
- Tests: `content.test.cjs` (Sprachmittlung beide Richtungen, Leseverstehen: Quelle/Lizenz/`oldid`/Belege, Vertrag Text- und Antwortsprache), `inhalte12.e2e.cjs` (+3 Schritte: `lang` IT→DE, DE→IT auf iPhone ohne Überlauf, Beleg im Feedback).
- **Nicht genutzt:** de.wikinews (nur datierte Meldungen 2005–2010), bpb (Lexikon ohne CC-Hinweis; CC-Texte meist BY-NC-ND → keine Kürzung erlaubt), istat und cultura.gov.it (beim Build nicht erreichbar).
- **Offen:** fachliche Durchsicht aller 14 Pakete durch eine Lehrkraft (`reviewStatus: unchecked`); 94 Pakete mit Lesetext sind eigene/KI-erstellte Übungstexte (v. a. `g-daje-202-*`, `g-daje-b1b2-*`, Jgst. 8–12) – Empfehlung: nicht löschen, als „Übungstext (eigener Text)“ kennzeichnen und schrittweise durch echte Texte ersetzen (Owner-Entscheidung).

### 7k-b13-echtetexte · Build 13: Eigene Übungstexte gekennzeichnet, 26 Lesetexte Kl. 10–12 durch bearbeitete echte Texte ersetzt (23.12.2026)
Entscheidungen der Inhaberin: nur echte, offen lizenzierte Texte; Anpassen für die Übung erlaubt („nach: … bearbeitet“); eigene Texte sichtbar kennzeichnen und schrittweise ersetzen. Paket-IDs und Speicher-Schlüssel unverändert.
- **Kennzeichnung:** Vertrag `reading.origin` (nur `"own"`). Gesetzt in 99 Paketen ohne fremde Textquelle (Format der JSON-Dateien erhalten), in `grammatik.py` (Lesetext ohne `#quelle`) und `gpt_import.py`. Anzeige „Übungstext (eigener Text)“: Lesekarte neben „Testo“ (`views.js`), Lehrkraft-Übungsliste (`grammatik.js`), Text-Blatt (`layout.js`), Druck (`hoerblatt.js`). CSS-Block am Ende von `app.css`, i18n `rows_b13echtetexte.py`.
- **Ersetzt (alle it.wikipedia, feste Version `oldid`, CC BY-SA 4.0, „bearbeitet“, `reviewStatus: unchecked`):** Kl. 12 vollständig (139, 175, 176, 182, 189, 198); Kl. 11 bis auf 152 (091, 107, 109, 113, 119, 122, 127, 131, 133, 138, 150, 162, 173, 187, 196); Kl. 10: 014, 067, 068, 086, 087. Übungsziel (Grammatik/Aufgabentyp) je Paket beibehalten; Belege der Auswahlaufgaben stehen wörtlich im Text (Test). Quelltabelle: `uebergabe/QUELLEN-LIZENZEN.md`.
- **Fehlerkorrektur nebenbei:** `ki.js` `apaCite` stürzte bei Gruppenautoren wie „Wikipedia-Autorinnen und -Autoren (Versionsgeschichte)“ ab (`x[0]` von leerem Teil) → Lehrkraft-Ansicht dieser Pakete brach ab. Gruppenautor mit Klammerzusatz bleibt ungeteilt; Test in `ki.test.cjs`.
- **Tests:** `content.test.cjs` (jeder Lesetext: Quelle mit Lizenz-Link + „gekürzt/bearbeitet“ oder `origin own`; ersetzte Pakete: „nach:“, oldid, Versionsgeschichte, BY-SA-Satz, Belege, Apostrophe; Vertrag lehnt andere Herkunft ab), `inhalte12.e2e.cjs` (+1: Hinweis sichtbar auf iPhone, ersetzter Text ohne Hinweis, mit Lizenz, kein Überlauf).
- **Offen:** 73 eigene Übungstexte bleiben gekennzeichnet: Kl. 10 (18: 202-156, b1b2-001, 002, 005, 007, 011, 016, 017, 029, 038, 051, 053, 056, 061, 073, 075, 083, 089), Kl. 11 b1b2-152 (sechs erfundene Schülermeinungen – Textsorte ohne offen lizenziertes Gegenstück), Kl. 8/9 (54, g-daje-202-*). Briefe, E-Mails und Dialoge (z. B. 016, 038, 051, 073) brauchen eine andere Lösung (Textsorte ändern oder bewusst eigener Text). Lückentexte ohne Lesekarte (z. B. b1b2-069, 108, 121, 195) sind ebenfalls eigene Sätze und noch nicht gekennzeichnet (kein `reading`). Fachliche Durchsicht der 26 ersetzten Pakete durch eine Lehrkraft.

### 7k-b13-leistung · Build 13: Startzeit, Beamer-Leiste, „Für heute“ für seltene Übende (24.12.2026)
Grundlage: Befunde UI13-08, UI13-10, R13-16. Messungen und Skripte: `scratchpad/b13-leistung/` (`ab.cjs` = abwechselnd alter/neuer Stand, Chromium, 4× CPU-Drosselung; `trace.cjs`, `prof2.cjs`, `netz.cjs`, `beam2.cjs`, Simulation `sim/`). Kein Datenbank-Zugriff, kein Schema geändert; Speicher-Schlüssel unverändert, neu nur `daje-hover-v1` (Cache) und `daje-overrides-zeit-v1` (Zeitstempel).
- **Hover auf Touch (UI13-08a):** `stripTouchHover` aus `shell.js` in neue `hover.js` (synchron als erstes Skript im `<body>`, vor dem ersten Layout → keine zweite Stil-Neuberechnung). Ergebnis wird gemerkt (`daje-hover-v1`: Signatur je Stylesheet `href:Regelzahl:Bytes` + Liste der Änderungen); beim nächsten Start wird nur nach Prüfung jeder gemerkten Regel (Selektor muss gleich sein) angewendet, sonst voller Gang. Ergebnis gleich dem vollen Gang (Test `gestaltung` „Hover B10“). Rest-Kosten ≈ 30–45 ms = Kopie des Stylesheets beim ersten `deleteRule`. **Plan:** Hover-Regeln in der Quelle in `@media (hover: hover)` legen, dann entfällt hover.js ganz (erst, wenn niemand parallel an `app.css` arbeitet).
- **Bei Bedarf laden (UI13-08b):** Supabase-SDK (`vendor/supabase-2.117.2.js`, 190 KB) ist in `index.html` ein `<script type="text/x-daje-bei-bedarf" src=…>` – `sw.js` legt es weiter in die Offline-Fassung, der Browser führt es nicht aus. `dajeSkript(src)` (shell.js) lädt, `dajeSb()` (konto.js) erzeugt den Client (Promise, bei Fehler erneut versuchbar). Sofort geladen nur, wenn eine Sitzung gespeichert ist oder die URL Anmelde-Parameter trägt; sonst beim Öffnen des Konto-Fensters (Formular erscheint sofort), beim Klassenlink (`klOpen`/`klJoin`/Ergebnis senden), `?sitzung`. `gate.js` hört auf das Ereignis `daje-konto` statt auf `sb.auth`. iOS-App: `web-kopieren.cjs` kopiert dist unverändert, keine Änderung nötig. QR (56 KB, synchron in vier Dateien genutzt) und `worksheet.js` (umhüllt Funktionen) bleiben – Risiko größer als Gewinn; jsPDF/html2canvas waren schon bei Bedarf (`dlgLoad`).
- **Weitere Startarbeit:** `verbs.js` baut die Verbtabellen erst beim ersten Gebrauch (`vbAlle()`, sonst im Leerlauf nach `load`); `lernWoerter()` merkt sich das Ergebnis innerhalb einer Aufgabe; Tab-Leisten-Beobachter fragt `scrollY` nur, wenn nötig; `is-scrolled` erst nach DOMContentLoaded.
- **stock-data.js (UI13-08c) nicht aufgeteilt:** synchron gelesen von `findTask`, `contentList`, `grTopics`, `lessonStatus`, Arbeitsblatt, Suche, `ovrApply`, Hörblatt. Gemessen: JSON.parse-Fassung (ready 1203 ms, Heap 37 MB) und faule Getter (1203–1261 ms, 32–35 MB) beide schlechter als heute (V8 parst im Hintergrund, 158 ms). **Plan:** Index (id, Titel, Lektion, Zahl der Fragen) + Teile je Lernjahr, asynchron nachladen; Voraussetzung: die acht Aufrufer auf `await` umstellen.
- **`daje_overrides` (Art. 25 DSGVO):** Die Abfrage holt die Korrekturen/Entfernungen der Redaktion für alle Nutzer (ohne Personenbezug, nur Lesen mit dem öffentlichen Schlüssel). Jetzt: erst im Leerlauf nach `load` (≤ 5 s), höchstens alle 6 Stunden (`daje-overrides-zeit-v1`), ohne SDK per `fetch` mit `credentials: 'omit'`, `referrerPolicy: 'no-referrer'`, `cache: 'no-store'`; nach Admin-Anmeldung sofort. Ohne Konto ist das die **einzige** Anfrage an supabase.co (vorher: SDK + Abfrage bei jedem Start). **Offen:** RLS der Tabelle nicht geprüft (DB-Zugriff nur Hauptsitzung).
- **Messung (Median von 9 Läufen je Seite, abwechselnd, `ab-kalt-1.txt`/`ab-warm-1.txt`, Rechner geteilt → absolute Werte schwanken):** kalt: erste Darstellung 2388 → 2020 ms, DOMContentLoaded 2853 → 2370, bereit 2953 → 2510 (gepaarte Differenz −528 ms); warm (Service Worker): erste Darstellung 1420 → 988, DOMContentLoaded 1911 → 1195, bereit 1994 → 1243 (−429 ms), Summe langer Aufgaben 771 → 689 ms, längste 264 → 231 ms. Erste Antippen-Reaktion unverändert (gepaart +1 ms). Trace warm: Hover 92 → 29–45 ms, app.js 119–174 → 88–91 ms, DOMContentLoaded-Arbeit 151–173 → 65 ms, verbs.js 40 → 0 ms.
- **Beamer (UI13-10):** Korrigieren-Leiste in der Beamer-Ansicht einzeilig, 64 px statt 153 px (Gegen-Zoom zu `--beamer-zoom`), ohne Kürzel-Zeile und Hinweistext. Tastenkürzel nur noch hinter „?“ in der Beamer-Leiste (`#beamer-hilfe`, Esc schließt erst die Hilfe, zweites Esc beendet den Beamer). Beamer-Leiste wird beim Lesen nach unten blass (`bm-ruhig`, 30 %), Mausbewegung holt sie. Texte: `werkzeuge/i18n/rows_b13leistung.py`.
- **„Für heute“ für seltene Übende (R13-16):** Mit der echten App simuliert (`sim/`, Tage 1–7, 15–18, 30, 45, 75, 140): Ab Tag 30 lagen bei jedem Besuch 31–39 Wörter fällig → nie neue Wörter, Wortschatz blieb bei 41. Neu (`heutePlan`): bei 31–60 fälligen in der ersten Runde des Tages 2 neue („8 wiederholen, 2 neue“), danach und über 60 fällig wie bisher nur Wiederholen. Simulation nachher: 41 → 49 Wörter bis Tag 140, ohne dass der Rückstand wächst (dueAll 33–39). Stufe 6/7 wird bei 5 Besuchen in 4 Monaten bewusst nicht erreicht (Stufe = Zahl richtiger Tage im Abstand).
- **Tests:** `werkzeuge.e2e` +2 (R13-16; Start ohne SDK, Konto lädt nach, Overrides einmal/6 h), `gestaltung.e2e` Hover-Schritt erweitert (gemerkt = voll, veränderte Liste → voller Gang), `lehrkraft.e2e` +1 (Beamer 1280×720 ≤ 64 px, „?“, Esc, Leiste tritt zurück), `offline.e2e` +1 (SDK und hover.js in der Offline-Fassung, ohne Netz ladbar).

### 7k-b13-schreiben · Build 13: Schreiben – Auftrag vor dem Text, Wortzähler, Selbstcheck 40/60, Vergleich, Schreibleiste, Lösungsblatt, Abitur-Karte (24.12.2026)
Nur Darstellung und Logik (Inhalte .txt/.json unverändert, die tauscht `echtetexte2`). Gilt für Pakete der Themen `*-sprachmittlung` und `*-leseverstehen` (`schreibArt(x)` in views.js). Neue Texte der Oberfläche: `werkzeuge/i18n/rows_b13schreiben.py`. CSS: ein Block „Build 13 · Schreiben“ am Ende von app.css.
- **Auftrag zuerst (R13-06):** Sprachmittlung: Karte „Zuerst den Auftrag lesen“ (Auftrag, „Umfang: 100–150 Wörter“, „Zum Antwortfeld“) vor dem Lesetext, im Zwei-Spalten-Layout ausgeblendet (dort steht die Aufgabe ohnehin daneben). Leseverstehen: „Zuerst die Fragen lesen · 6 Fragen“ (zuklappbar, Antippen springt zur Frage). Aufgabenblatt: Auftrag (`hb-auftrag`) vor dem Text, Schreiblinien danach.
- **Schreibfeld (R13-07/08, R13-20):** „Deine Antwort (auf Deutsch|auf Italienisch)“, wächst mit, Wortzähler „54 Wörter · Ziel 100–150“ (Umfang aus dem Auftrag: erste Angabe „circa/etwa/ca. N(–M) parole/Wörter“, die Länge des Ausgangstexts in Klammern zählt nicht). **Unter 30 % des Mindestumfangs** gilt der Text nicht als abgegeben: Hinweis „Noch nicht fertig …“ + „Trotzdem Lösung ansehen“ (zeigt Lösung, speichert kein Ergebnis, Banner „Noch nicht fertig · Weiter schreiben“). Aufträge offener Fragen nicht mehr ganz fett.
- **Rückmeldung (UI13-09):** „Vergleiche selbst – daje bewertet freie Texte nicht automatisch.“ Container < 400 px (iPhone, iPad hoch): Umschalter „Meine Antwort | Mögliche Lösung“; breiter zwei Spalten. Darunter **Abhakliste** aus der Erklärung („Controlla (1) **Contenuto:** …“), bei Sprachmittlung gruppiert „Inhalt und Textstruktur · im Abitur 40 %“ (Inhalt, Adressat, Textart) und „Sprache · im Abitur 60 %“ (eigene Worte, Sprache) nach ISB-Bewertungsraster. Haken lokal in `daje-selbstcheck-v1` (`{paketId: {frageId: [bool]}}`, neu, nicht im Konto).
- **Im Text zeigen (R13-10):** bei Fragen mit `evidence`; markiert die Stelle (`mark.evid-mark`, auch über Knotengrenzen), iPhone im Text-Blatt, sonst scrollt nur die Textspalte.
- **Schreibleiste (R13-09, UI13-04):** luecken-leiste.js auch für das Schreibfeld (`is-schreib`): Text-Knopf (Fokus bleibt), „8 / 100–150 Wörter“, Akzente nur bei italienischer Antwort, ✓. Text-Blatt mit Tastatur: einzeiliger Kopf. Feld mit Tastatur niedriger (4 Zeilen). Laptop (UI13-03): Korrigieren-Leiste steht beim Schreiben/Hinweis im Fluss statt über dem Feld.
- **Lösungsblatt (R13-03, R13-14):** Musterlösung und Erklärung mit `rich()` (keine `**`, Absätze), Abhakliste gruppiert (Italienisch bei Anweisungen in der Zielsprache); Lesetext nicht wiederholt („Testo: vedi la scheda di lavoro (1)“).
- **Abitur-Karte (R13-11):** ab Klasse 10 (`klassenLernjahr() ≥ 3`) auf der Startseite „Klasse 12 · Abitur-Training“ mit Sprachmittlung/Leseverstehen des eigenen Jahrgangs (Fortschritt „0 von 3 Übungen“); Grammatik-Übersicht ab Band 3 mit Abschnitt „Abitur-Training: Sprachmittlung · Leseverstehen“ zuerst. Hör-Vorschläge: ab Kl. 10 keine A1-, ab Kl. 11 keine A2-Übungen.
- **Lehrkraft/Beamer (R13-12/13):** „Mögliche Lösung“ + Abhakliste direkt unter dem Auftrag; Arbeitsfassung bei Lesetexten „noch nicht fachlich geprüft“ (statt „am Audio“).
- **Quellen (R13-18):** Quellenseite nennt Wikipedia (CC BY-SA 4.0) und cultura.gov.it (CC BY 3.0); ältere eigene Übungstexte sind an der Übung als „Übungstext (eigener Text)“ gekennzeichnet.
- Tests: `inhalte12.e2e.cjs` +10 Schritte „B13 …“ (22/22). Screenshots: `scratchpad/b13-schreiben/`.
- **Offen / auf dem Gerät prüfen:** Fokus und Schreibleiste in WKWebView (Tastatur echt), Selbstcheck nicht in „Mein Fortschritt“ und nicht im Konto, Prüfungszeit-Modus (Kl. 12/13) nicht umgesetzt.

### 7k-b13-uebung · Build 13: Übungsseite – eine untere Leiste, Fokus-Leiste statt Kapsel, Schreibfeld frei, Lücken gleich breit, Ordnen lesbar (24.12.2026)
Grundlage: `runde13/rollen.md` (R13-02, -04, -05, -15, -17) und `runde13/ui.md` (UI13-02, -03, -05, -06, -07, -11, -12, UI12-16, UI12-18). Dateien: `views.js` (Fokus-Leiste, `submitLabelHTML`, `kb-open`, Lückenbreite, „Text ohne Leerzeichen“), `layout.js` (Werkzeuge in der Fokus-Leiste; neuer Block am Ende: Leiste messen, Schreibfeld wächst, Ordnen „Ganze Sätze zeigen“, schlanker Kopf), `luecken-leiste.js` (nur Stand), `uebung-ui.js` (Kartentext in `.ix-chip-t`), `app.js` (`toastPlace`), CSS-Block „Build 13 · Übung“ am Ende von `app.css`, Texte `werkzeuge/i18n/rows_b13uebung.py`. Tests: `uebung.e2e.cjs` 7 Schritte „B13 …“; angepasst: AL-08 (Leiste zeigt nur den Stand), gestaltung „Layout B11 iPhone“ (Werkzeug in `.focus-nav`) und „Leisten B12“ (Leistenhöhe ohne sicheren Bereich). Kein neuer Speicherschlüssel.
- **Eine Leistenform (UI13-06, R13-05, UI13-05):** iPhone (< 700 px): Korrigieren- bzw. Fokus-Leiste sind EINE Werkzeugleiste über die volle Breite, bündig am unteren Rand (Innenabstand = sicherer Bereich, Glasgrund 92 % deckend) – unter ihr ist kein halb sichtbarer Inhalt mehr, den man antippen will und dabei „Antworten korrigieren“ trifft. Raster `[≡][💡] · Stand · [Hauptaktion]`, immer eine Zeile (`.button` nicht mehr `width: 100%`). Volle Breite über `--ex-rand-l/-r` (layout.js misst, auch bei gezoomtem `#main`). `--ex-leiste-h` → `scroll-padding-bottom`/`scroll-margin-bottom`: „nächste leere Lücke“, Wortblatt-Weiter und Fokus landen über der Leiste. iPad/Laptop: Kapsel wie bisher. **Nicht gebaut:** „Korrigieren erst nach 300 ms ohne Scrollen“ – Playwright/VoiceOver tippen unmittelbar nach dem Scrollen; die deckende Leiste löst das Fehltipp-Problem ohne Verzögerung.
- **Zähler (UI13-06):** Stand = Zahl mit Balken („3/10“, breit „3 von 10 ausgefüllt“), nur in der Korrigieren-Leiste. Position = „Aufgabe 2 von 6“ (iPhone „2 von 6“) ohne Balken in der Fokus-Leiste, „Lücke 6 von 10“ nur in der Lücken-Leiste. Kopfzahl „n / m beantwortet“ bleibt für Vorleseprogramme (Tests).
- **Fokus-Leiste (UI13-02):** `.focus-nav` ist selbst die mitlaufende Leiste `[≡][💡] ‹ Aufgabe 2 von 6 [Weiter]`; die freie Kapsel `.ex-werkzeuge.is-frei` gibt es nicht mehr (CSS bleibt ungenutzt stehen). `refreshFocusNav` behält Werkzeuge und Fokus. Letzte Aufgabe: Fokus-Leiste im Fluss, die Korrigieren-Leiste übernimmt. Wird „n von m“ zu eng (große Schrift), wird die Leiste dichter (`.fn-eng`).
- **Schreiben (UI13-03):** Solange ein `textarea` im Übungsformular den Fokus hat, läuft keine Leiste mit; das Antwortfeld wächst mit dem Text (kein Scrollen im Feld).
- **Große Schrift (UI13-12):** Passt „Antworten korrigieren“ nicht, zeigt der Knopf „Korrigieren“ (`.cb-eng`, Name bleibt lang). SE „sehr groß“: Bedienzeile ≤ 80 px statt 132 px.
- **Wortkasten (R13-04):** `kb-open` nur bei Feldern, die eine Tastatur öffnen (nicht `inputmode="none"`/`readonly`) – Kopf und Leiste bleiben nach dem Wortblatt stehen.
- **Lückenbreite (UI13-07):** eine Breite je Aufgabe (längste Lösung bzw. längstes Wort im Kasten), auch die schmale Endungs-Lücke nur, wenn ALLE Lösungen ≤ 3 Zeichen sind. `g-daje-202-053`: 57/140 → 140 px; `g-daje-b1b2-069`: 99–182 → 182 px.
- **Ordnen (R13-02, R13-15):** Grün/Rot + ✓/✕ je Satz auch in der Antipp-Folge (Spezifität). Sätze bis 3 Zeilen; ist einer länger (13 Sätze im Bestand, v. a. `g-daje-b1b2-110`), klappt „Ganze Sätze zeigen“ unter der Reihenfolge alle auf (am Satz selbst nicht, Antippen legt ihn zurück).
- **Schlanker Kopf (UI13-11):** iPhone, sobald der Übungstitel aus dem Bild ist: `‹ Titel` (44 px) + 2-px-Fortschritt unter der Statusleiste (der Statusleisten-Streifen selbst kann nichts tragen – Uhr/Dynamic Island). Mitlaufende Streifen oben rücken darunter (`--ix-top`). Mit Tastatur, offenem Blatt und am Beamer aus. Ziehen (`uebung-ui.js`): Das Mitscrollen am oberen Rand beginnt unter dem Kopf und läuft auch, wenn der Finger über Kopf/Leiste steht (vorher brach es außerhalb der Aufgabe ab – im Test „Ordnen langer Sätze, Ziehen am Griff“ aufgefallen).
- **„Text ohne Leerzeichen“ (R13-17):** Entscheidung: auf dem iPhone kein Abtippen von 170 Wörtern, sondern „Wortgrenzen im Kopf finden, Lösung aufdecken, vergleichen“ (`.oa-handy`, ohne Korrigieren-Leiste). Begründung: Der Lerngewinn (Wörter erkennen, Segmentieren) entsteht beim Lesen, nicht beim Tippen; „Wortgrenzen antippen“ bräuchte Ziele von ~9 px je Buchstabe (unter 44 px) und eine neue Bedienform (Überladung). iPad/Computer mit Tastatur: unverändert. Inhaltlich bleibt der Text ein eigener Übungstext (Owner-Entscheidung „kennzeichnen und ersetzen“, Inhalts-Agent).
- **UI12-16:** Kartenstreifen kürzt sauber nach zwei Zeilen (Text in `.ix-chip-t`; Knöpfe können in WebKit/Chromium nicht zeilenweise kürzen). **UI12-18:** Meldungen weichen auch Fokus-Leiste, Lücken-Leiste, Text-Blatt und Mini-Player aus.
- **Auf dem Gerät prüfen:** Glasgrund der Leiste bis zum Home-Indikator (WKWebView), schlanker Kopf unter der Dynamic Island, Fokus-Leiste mit VoiceOver („Aufgabe 2 von 6“), Wachsen des Schreibfelds in Safari.

### 7k-b14-unterricht · Build 14: Unterricht – Beamer-Schrift nach Bildgröße, Fehler-Runde, ein Weg zum Teilen, Namen nie am Beamer (24.12.2026)
Grundlage: `runde14/unterricht.md` (U14-02 … U14-20). CSS: Block „Build 14 · Unterricht“ am Ende von `app.css`. i18n: `werkzeuge/i18n/rows_b14unterricht.py`. Tests: 9 Schritte „B14 …“ in `portal/tests/lehrkraft.e2e.cjs` (44/44); Mock `tests/fixtures/klasse-mock.js` merkt `update` (`__updates`) und wendet es mit `__mockApply` an (`__mockLesson`). Keine Datenbankänderung.
- **U14-02 (aufgabe.js `klDashPage`):** Schnitt je Übung nur über Ergebnisse mit `total > 0`. Übungen ohne automatische Prüfung (`GRADED`, offene Antworten/Sprachmittlung): „5 von 24 abgegeben · Selbstkontrolle“ (Je Übung, Beamer, Tabelle „✓“, Kachel neutral `self`, Legende, Einzelansicht).
- **U14-03 (shell.js):** vier Stufen `[1,3 · 1,5 · 1,75 · 2,05]` × Bildfaktor `clamp(1, min(innerHeight/720, innerWidth/1280), 2)`; Voreinstellung 1,75 (Schlüssel `daje-beamer-v1` unverändert, Index). Rechnung (Annahme 1,25 m Bildhöhe, letzte Reihe 8 m, x-Höhe 0,53 em): Übungstext 17,5 px × 2,63 = 46 px bei 1080p = 53 mm Schrift, x-Höhe 28 mm ≈ **12,1′** (720p: 30,6 px, gleich groß; vorher 1080p 6,5′). Beamer immer einspaltig, Merkkasten bei jeder Breite zu Beginn zu (eigene Wahl bleibt).
- **U14-05:** Beim Betreten des Beamers und beim Öffnen einer Übung im Beamer Sprung zur ersten Aufgabe (`window.bmZurAufgabe`, auch „Zur Übung“); bei Lesetexten zum Text.
- **U14-06:** Am Beamer sind Lösungen in „Hier gab es die meisten Fehler“ verdeckt („Lösung zeigen“, bleibt beim Auffrischen offen). „Fehler-Runde“: Vollbild-Fenster je Stelle – Satz, häufige falsche Antwort, „Was stimmt hier nicht? Besprecht es zu zweit.“; Leertaste/Antippen deckt auf, ← zurück, Esc beendet (Beamer bleibt). Ohne QR-Code.
- **U14-07:** „Je Übung“ je Zeile „Öffnen“ (am Beamer „Zeigen“), je Fehlergruppe „Lösungen am Beamer“ (1 Tap: Übung im Beamer mit eingeblendeten Lösungen). Zurück über „Zur Sitzung“ in der Beamer-Leiste bzw. „Zurück zur Sitzung“.
- **U14-08:** Laptop/iPad: Kopf · Steuerung · Meldungen · **Je Übung + Fehler** (ab 1100 px nebeneinander, 3 Stellen, Rest „Weitere Fehlerstellen“) · Beitritt · Personen. 1440×900: Fehler bei y = 640 statt 1.520. Untere Legende entfallen (Nummern stehen in „Je Übung“).
- **U14-09 (Stopp → vereinfacht):** Regel: Beamer zeigt nie Namen. „Namen auch am Beamer“ und „Namen ausblenden“ entfernt (`hide_names` alter Sitzungen gilt weiter, dann „Namen wieder zeigen“). Neu ein Schalter „Beamer-Ansicht“ im Kopf („Sieht die Klasse mit? …“); in der Beamer-Steuerung der Satz „Am Beamer stehen nie Namen …“. Pills 10 → 8.
- **U14-10 (Stopp):** „QR-Code zeigen“ aus „Für den Unterricht“ entfernt (views.js); „Link für die Klasse“ heißt „Mit Klasse teilen“ (Fenster ebenso; ohne Konto bleibt dort der Link ohne Ergebnisse). Kopf-„Teilen“ unverändert (allgemeines Teilen).
- **U14-11 (ohne DB):** Mappe mit mehreren Stufen-Blättern: „Eine Sitzung, alle Stufen“ – Titel endet auf „· alle Stufen“ (Kennzeichen im bestehenden Feld `title`). Lernende wählen „Stufe 1/2/3/alle“ (gemerkt in `daje-klasse-v1` → `stufe`), Liste, „Nächste Aufgabe“ und Startkarte nur mit dieser Stufe. Lehrkraft: Stufe je Person aus den bearbeiteten Übungen („Stufe ?“ vorher), „fertig“ je Stufe, Je Übung mit Stufe. Zuweisen durch die Lehrkraft bräuchte eine Spalte (offen).
- **U14-12 (ohne DB):** „Übung nachschieben“ mit Wahl „Für alle“ / „Zusatz für Schnelle“. Zusatz: nur auf dem Lehrkraft-Gerät gemerkt (`daje-klasse-zusatz-v1` `{code: [ids]}`), zählt nicht zu „fertig“, markiert „Zusatz“/„+n“; Lernende erfahren es über die Nachricht an alle („Zusatzübung „…“: freiwillig, für alle, die fertig sind.“). **Plan mit DB:** Kennzeichen je Aufgabe (z. B. Spalte `extras text[]` in `daje_lessons`, von `daje_lesson_state` mitgeliefert), dann sehen Lernende den Zusatz erst nach ihren Pflichtübungen und andere Geräte der Lehrkraft zählen gleich.
- **U14-04:** Beitrittssatz und Datenschutz kurz erklärt ehrlich („Eingaben in Lücken und Sätzen … längere Texte bleiben auf dem Gerät“). „Texte einsammeln“: nicht gebaut, Plan im Bericht (DB-Frage: Länge von `answers`).
- **U14-13:** Fenster „Für Schulleitung und Datenschutz“ (`klSchuleDialog`) aus „Klassensitzungen“ und dem Fenster „Mit Klasse teilen“ (dort: „Kläre vorher, ob deine Schule daje … freigegeben hat.“). Offenes als „zu klären“.
- **Ausbau 3 (worksheet.js):** `klCreate` merkt den Code in `wsDraft.used.code`; Aufgabenblatt dieser Mappe (≤ 30 Tage) trägt oben den QR-Code der Sitzung (Häkchen „QR-Code der Klassensitzung“, Feld `sessionQr`), nie im Lösungsblatt.
- **P3:** U14-14 Timer am Beamer tickt (letzte Minute in Sekunden, 15 s „Zeit ist um“, auch in der Schülerleiste, kein Ton); U14-15 nur größerer QR (240 px statt 190); „Code eingeben“ nicht gebaut (Stopp: zusätzliches Feld auf der Startseite aller Lernenden, Adresse steht am Beamer); U14-16 Beamer: Fehlerkarten mit Fläche und 2-px-Rand, Balkenspur ≥ 3:1; U14-18 Seitenende mit Platz für die schwebende „Mappe“; U14-19 Touch-Pills 44 px; U14-20 einzelnes Blatt: „Blatt 1 verwendet · Blatt 2, 3 noch nicht“ statt „Neue Mappe beginnen“ (`usedSheets`).
- Angepasste ältere Tests: `gestaltung` (Zurück-Link am Seitenanfang gemessen, Beamer springt zur Aufgabe), `werkzeuge` (größte Stufe 2,05).

### 7k-b14-didaktik · Build 14: Umformungen prüfen das Geübte, Kern und „Mehr Übung“, nur eA, Gemischt wiederholen, Lesen ausgewertet, Prüflisten je Textsorte, Redemittel (24.12.2026)
Grundlage: `runde14/didaktik.md` (D14-01, -02, -04, -06, -07, -08, -09, -10, -11, -16, Erweiterungen 1 und 5). Lernstand bleibt: alle Paket-IDs unverändert, neue Schlüssel nur dazu.
- **Umformungen (D14-01):** Satzergänzungen kennen `reject` (Wörter, die nach der Umformung nicht mehr stehen dürfen, z. B. domani, questo, ieri, das ersetzte Nomen), `require` (Pflichtteile, Alternativen mit „|“, z. B. Agens „da …“ im Passiv) und `hint` (≤ 160 Zeichen). In den .txt-Quellen: `| nicht: a, b | muss: x/y, z | tipp: …` (grammatik.py). Prüfung `completionCheck()` in content-contract.js (Wortgrenzen, Akzente egal); falsch markiert mit „Achte auf: …“ (`.sc-hint`). 138 Sätze in 28 Paketen (indirekte Rede, Passiv mit Agens, Pronomen statt Nomen). Inhaltstest in content.test.cjs (keine reject-Wörter in Schlüssel/Musterlösung, Musterlösung erfüllt require).
- **Sammelpakete Kl. 10/11 (D14-02):** 62 `g-daje-b1b2-*` in zehn Themen unter der Einheit „Wiederholung und Formen-Training“ (z. B. `daje3-ripasso-preposizioni`, `it11-ripasso-pronomi`, `it11-riferimenti`, `daje3-formen`, `it11-formen`), Stoffangabe als Abschnitt („Wiederholung · Stoff Kl. 8“), Stufe/GER nach Material. Formen-Themen (`*-formen`) mit Hinweis „Formen-Training … Zum Verbtrainer“. Nichts gelöscht. Skript: scratchpad `u14/d1402.py`; GR_REGISTER nicht geändert (neue Themen-IDs fallen auf Paketfelder zurück).
- **Kern und „Mehr Übung“ (D14-16, D14-08):** `grKern(t)` wählt je Thema bis zu fünf Übungen in der Folge Erkennen → Bilden → Bilden → Anwenden → Frei (`grPhase()` aus dem Aufgabentyp; Themen ≤ 6 Übungen ganz). Themenseite: „Kern · 2 von 5“, Rest eingeklappt in `details.gr-mehr` nach Stufen (für Lehrkräfte offen). Übersicht: „x von 5 im Kern“ bzw. „Kern geschafft · d von n“. Lehrkräfte: Phasen-Chip je Übung, „Alle in die Mappe“ legt den Kern als Stundenfolge in die Unterrichtsmappe. „Nächste Übung“ und „Als Nächstes“ folgen dem Kern.
- **nur eA (D14-06):** Chip „nur eA“ (Curriculum enthält „eA“) an Themen und Übungen, Zeile „Prüfungsstoff nur auf erhöhtem Niveau.“ Kl. 12/13: einmalige Karte „Grundlegendes oder erhöhtes Niveau?“ (`daje-niveau-v1` = gA | eA | ?); bei gA lassen „Als Nächstes“, Wiederholung und Gemischt eA-Stoff aus (alles bleibt erreichbar). Einstellungen → Üben: neue Zeilen „Klasse“ (8–13, vorher nur beim ersten Besuch wählbar) und „Niveau“ (ab Kl. 12 oder wenn gesetzt). Ohne gespeichertes Lernjahr öffnet die Grammatik im Lernjahr der Klasse.
- **Gemischt wiederholen (D14-07, Erweiterung 1):** Karte unter „Als Nächstes in der Grammatik“ und auf der Grammatik-Übersicht (kein Menüpunkt), sobald im eigenen Lernjahr Übungen aus ≥ 2 Themen vor heute geübt sind. 6–9 Einheiten (Einzelsatz aus Satzergänzung, einzeilige Lücke, Auswahlfrage ohne Lesetext), je Thema ≤ 3, Themen im Wechsel; Thema steht erst in der Erklärung („Tema: …“). Einmal am Tag: `daje-gr-gemischt-v1` = { d, band, refs }, Lernstand unter der Paket-ID `gr-gemischt` (synthetisch über `window.findTask`, ohne Merken, Rückweg zur Grammatik).
- **Lesen ausgewertet (D14-09):** 47 Kurzfragen → `short_answer` mit Varianten, 12 Ja/Nein-Fragen → `true_false` mit `evidence` (Beleg wörtlich im Text) in 13 Paketen (`g-daje-202-002/-007/-037/-052/-062/-076/-092/-109/-117/-149/-194`, `g-daje-b1b2-029`). Offen bleiben Fragen, die Formulieren verlangen (perché …, Verweise mit Kontext, Vergleiche). Skript: scratchpad `u14/d1409.py`.
- **Umschreiben (D14-10):** `g-daje-b1b2-113`, `-061`, `-068` als `gap_fill` nur über die Formen, die sich ändern (Originalform in Klammern, 8/18/16 Lücken). `-119` bleibt Schreibaufgabe (Text wird umgebaut, Lücken nicht eindeutig).
- **Prüflisten je Textsorte (D14-11):** `textsorte(x, q)` erkennt bei freien Schreibaufgaben Kl. 8–11 aus dem Auftrag E-Mail/Nachricht, Erzählung, Beschreibung/Präsentation, Stellungnahme (nicht bei „Riscrivi …“, „Scrivi 5 frasi“, Umformungen); Rückmeldung und Lehrkraft-Lösung zeigen dann drei Prüfpunkte als Abhakliste (gleiche Darstellung wie Sprachmittlung, Haken in `daje-selbstcheck-v1`), Lösungsblatt auf Deutsch. 37 Aufgaben. Punkte allgemein nach den Kompetenzerwartungen „Schreiben“ im LehrplanPLUS, eigene Zusammenstellung (kein ISB-Wortlaut).
- **Hören (D14-04, sofort):** Filter aus Build 13 geprüft (Kl. ≥ 11 keine A1/A2-Empfehlung, Karte entfällt, wenn nichts passt); Test ergänzt. Neues Material (offen lizenzierte Audios) bleibt offen.
- **Redemittel (Erweiterung 5):** Themenliste „Redemittel Oberstufe“ im Wortschatz: `it-redemittel-discussione` (15), `-mediazione` (13), `-riassunto` (12); Quelle „Eigene Zusammenstellung (daje)“, nur allgemein gebräuchliche Wendungen.
- **Oberfläche:** CSS-Block „Build 14 · Didaktik“ am Ende von app.css; i18n `werkzeuge/i18n/rows_b14didaktik.py`.
- **Tests:** content.test.cjs (D14-01, -09, -10), uebung.e2e.cjs +6 Schritte „Build 14 …“; Screenshots `scratchpad/b14-didaktik/`.
- **Offen:** Klassensitzungen mit den neuen `short_answer`-/`gap_fill`-Fragen (Auswertung in der Datenbank) auf dem Server prüfen – in diesem Build ohne Datenbankzugriff; `gr-gemischt` in Klassensitzungen bewusst nicht vorgesehen; Prüflisten-Text von einer Fachlehrkraft gegenlesen lassen.

### 7k-b15-sitzung · Build 15: Sitzung – Leiste der Lernenden frei, Steuerung am Beamer, Namen nach dem Beamer zugeklappt, Kern für alle, ein Name „Mit Klasse teilen“, Schul-Datenschutz (24.12.2026)
Grundlage: `runde15/lehrkraft.md` (L15-01, -02, -03, -10, -11, -23, Vereinfachen, Datenschutz). Keine Datenbank-Änderung, localStorage-Schlüssel unverändert (neu nur `daje-klasse-namenzu-v1`).
- **Leiste der Lernenden (L15-01):** `klLiveBar()` zeichnet Nachricht (Karte mit ×, nach 10 s eingeklappt zum Chip „Nachricht“), Zusatz-Hinweis und die Chips Timer/✋ Melden. `klLivePlace()` misst feste untere Leisten (Korrigieren-Leiste, Hörleiste, Tab-Leiste …) und setzt die Leiste darüber; `--kl-live-pad` hält den Inhalt frei. „Antworten korrigieren“ bleibt auf iPhone SE, 393 px und iPad quer klickbar.
- **Zusatz (L15-03, L15-23):** keine Dauer-Nachricht mehr; Lernende sehen „Zusatzübung, freiwillig: …“ mit ×, ausgeblendet je Nachricht (`zusHid` im Sitzungs-Speicher). Zusatz/„Mehr Übung“ zählt nicht zu „x von n erledigt“ und steht unter „Mehr Übung · freiwillig“. Erkennung weiter über den Nachrichtentext (keine Spalte).
- **Beamer-Steuerung (L15-02, L15-10):** In der Beamer-Leiste „Steuerung“ (Fenster `#kl-ctl`: Anhalten, Nachricht an alle, Timer, Übung nachschieben) und „Fehler-Runde (n)“ ohne Scrollen. Nach „Beamer beenden“ sind Namen und Werte je Person zugeklappt („Namen zeigen (n Personen)“, `daje-klasse-namenzu-v1` je Code), Seite oben.
- **Übung nachschieben:** schlägt zuerst „Mehr Übung · Thema“ der Sitzungsthemen vor (höchstens 8, mit Stufe), Suchfeld bekommt dann keinen Fokus.
- **Lösungen am Beamer (L15-11):** `bm-key-on` an `html` blendet die Korrigieren-Leiste der Lernenden aus.
- **Kern und Stufen:** Mappe „Differenzieren“ (`wsKernThema`, `wsDiffKern`): Blatt 1 „Kern · für alle“, dann je Stufe bis zu 2 „Mehr Übung“. Sitzung „alle Stufen“ (`klKernTeile`): ganzer Kern eines Themas = Pflicht ohne Stufe, Rest freiwillig. „5 Übungen zusammenstellen“ nach genau einem Thema liefert den Kern in Stundenfolge (Hinweis „Kern des Themas …“). Kern kommt zur Laufzeit aus `grKern()` (grammatik.js).
- **Vereinfachen:** weg sind „QR groß“, die Kennzahlen-Zeile auf der Startseite der Lehrkräfte, „Link für dieses Blatt“, „Aktualisieren“ in der Sitzung; „Einbett-Code kopieren“ steht unter „Material und Druck“ der Übung.
- **Ein Name:** überall „Mit Klasse teilen“ (Mappe, Vertretung, Startseite, Suche, Teilen-Fenster).
- **Datenschutz:** Fenster „Für Schulleitung und Datenschutz“ neu aufgebaut (`KL_SCHULE`), ohne Konto erreichbar (Startseite, Teilen-Fenster, „Rechtliches und Quellen“) und druckbar. Neu: Auslieferung über GitHub Pages (IP-Adressen), Supabase als Auftragsverarbeiter (Sitz/Übermittlung „zu klären“), technischer Zugriff von Betreiber und Hoster, Beamer-Ansicht ohne Namen + Spiegeln, Konten für Lernende, Rechte der Betroffenen, Löschung „vorgesehen nach 30 Tagen (Löschlauf eingerichtet, Prüfung offen)“. Ohne Konto: Freischaltung ehrlich als „von Hand, ohne feste Frist“.
- **Oberfläche:** CSS-Block „Build 15 · Sitzung“ am Ende von app.css; i18n `werkzeuge/i18n/rows_b15sitzung.py`.
- **Tests:** lehrkraft.e2e.cjs +8 Schritte „B15 …“, bestehende angepasst (Beamer-Steuerung in der Leiste, Namen zugeklappt, kein „Link für dieses Blatt“). Screenshots `scratchpad/b15-sitzung/`.
- **Offen:** pg_cron-Löschlauf prüfen; Supabase-Sitz/Vertrag; Zusatz als eigene Spalte (`extras`) statt Nachrichtentext. Löschtexte in der Sitzung (Kopf, Beenden, Einzelansicht, Beitritt) heißen jetzt durchgängig „Löschung vorgesehen“, bis der Löschlauf geprüft ist.

### 7k-b15-lernpfad · Build 15: Umformungen fair bewertet, eine Empfehlung, Kern-Schritt statt Dauerwiederholung, Wendungen nur erkennen, Wortzähler überall, „Geschrieben“ im Fortschritt (24.12.2026)
Grundlage: `runde15/lernende-ui.md` (L15-01 … -12, -17, -24) und `runde15/lehrkraft.md` (Phase „Frei“, Wortzähler). Lernstand bleibt: alle Paket-IDs und Speicherschlüssel unverändert.
- **L15-01 Umformungen (content-contract.js, Inhalte):** `completionCheck` vergleicht bei Umformungen (`reject`/`require`/`hint`) kanonisch: Elision beidseitig (`lo/la + Vokal` ↔ `l’`), `l’indomani`/`il giorno seguente|successivo` = `il giorno dopo`, `il giorno precedente` = `il giorno prima`; Agens mit erweiterter Nominalgruppe („da un ingegnere giovane“) zählt. Rückgabe zusätzlich `missingPart`. Schlüssel in 8 Txt-Dateien auf Pronomen + Verb gekürzt, Zeitangaben als `muss:` (Stellung frei), kombinierte Pronomen (Glielo/Gliela/daglielo …), „Telefono loro“, „a lui piaceva“, Passiv mit Tempuswechsel (è stata scritta/dipinta) zusätzlich angenommen. „Achte auf …“ nur, wenn genau diese Regel verletzt ist; sonst „«x» passt im umgeformten Satz nicht mehr.“ bzw. „«x» gehört auch in den Satz.“ Weiter falsch (Bedeutung ändert sich): „la sera prima“, „di buon’ora“.
- **L15-02/-09:** `.sc-start` mit `rich()` (fett statt `**`; auch Hörblatt, Aufgabe-Kontext ohne Sterne). Umformungs-/Kurzantwortfeld ist `textarea.sc-input` (eine Zeile, wächst mit, Eingabetaste = nächstes Feld; layout.js `wachsen`).
- **L15-03/-04 Startseite:** feste Plätze unter „Als Nächstes“: Platz 1 = angefangene Übung, sonst nächster offener Kern-Schritt des zuletzt geübten Themas (`naechsterKernSchritt`), sonst neues Thema; Platz 2 = „Gemischt wiederholen“ ODER eine Themenwiederholung. `gr-gemischt` nie „Angefangen“/„Weitermachen“; Karte „Angefangen · x von n“. Gemischt erst ab ≥ 2 Themen mit je ≥ 2 Kern-Übungen. Wiederholung ohne Trefferquote („vor n Tagen geübt · nochmal sichern“); `reviewGrammar` öffnet zuerst den offenen Kern-Schritt (kein Thema doppelt). Karten zeigen „Kern i von n“.
- **L15-24:** Grammatik-Übersicht für Lernende nur „Kern x/5“ (Stufenzählung nur für Lehrkräfte bzw. gewählte Stufe).
- **Phase „Frei“ (grammatik.js `grFrei`):** nur mit Umfang („90–120 parole“) oder Schreibanlass (Scrivi/Racconta/Immagina …, Sprachmittlungsauftrag); Formanalyse, Umformen, Lückentexte als offene Antwort → „Anwenden“ (z. B. 202-112, -156, b1b2-085, -151, -176). Kern-Unterzeile nennt „frei schreiben“ nur, wenn der Kern eine echte Frei-Übung hat.
- **Einsortierung:** `it11-riferimenti` (b1b2-107/-109/-150) → Einheit „Lehrplan · Leseverstehen“; `g-daje-b1b2-143` (Artikel und Pronomen) → Thema `it11-ripasso-pronomi` (direkt in grundstock/grammar/*.json, da kein Generator).
- **L15-05:** Wortzähler + „Noch nicht fertig“ für alle Schreibaufgaben mit Umfang (`schreibFeld`), auch Bereiche ohne „circa“ und „non più di N“; eine Zählerform „n / 70–100 Wörter“ (Schreibleiste blendet den Feldzähler aus).
- **L15-06/-07 Wendungen:** Listen `it-redemittel-*` heißen „Wendungen“, nur Italienisch → Bedeutung (kein Schreiben/DE→IT, Gemischt wählt Auswahl statt Schreiben, Synonyme nicht „falsch“), Fenster ohne Richtungswahl. Kl. 11–13 ohne eigene Wortliste: „Für heute“ bringt neue Wendungen (`redemittelLesson`), alte Wörter nur als fällige Wiederholung.
- **L15-10:** Sprachmittlung: Auftrag einmal (Karte oben); am Feld „Auftrag oben · 70–100 Wörter · Ganzer Auftrag ↑“. Ab 700 px (Text links) steht der Auftrag wie bisher an der Aufgabe.
- **L15-11:** „Mein Fortschritt“ → „Geschrieben“: Texte (Sprachmittlung, Leseverstehen, freies Schreiben) mit „selbst geprüft: h von p Punkten abgehakt“, ohne Punktzahl, „Ansehen“.
- **L15-12:** `grTopics()` merkt sich das Ergebnis bis zum nächsten Task (gleiche Paketliste). Messung (A/B, iPhone-Nachbildung, 4× CPU, warm, 7 Läufe): Long-Task-Summe −35 ms, Tap −10 ms, Bereit +8 ms (Rauschen).
- **L15-17:** Fortschritts-Segmente der Fokusleiste `aria-hidden`, Segmente `tabindex=-1` (Mausklick springt weiter).
- **Oberfläche:** CSS-Block „Build 15 · Lernpfad“ am Ende von app.css; i18n `werkzeuge/i18n/rows_b15lernpfad.py`.
- **Tests:** content.test.cjs „L15-01“ (alle 138 Umformungen, 184 erzeugte richtige Varianten + Gegenproben); uebung.e2e.cjs neuer Schritt „Build 15 Lernpfad“, Gemischt- und Schreib-Schritt angepasst; werkzeuge (Kl. 12 → Wendungen), inhalte12 (Zählerform), aufgabentypen/e2e (Textfeld statt `input`). Screenshots `scratchpad/b15-lernpfad/`.
- **Offen:** Klassensitzungen mit `textarea.sc-input` und neuen Umformungs-Varianten serverseitig nicht geprüft (ohne Datenbankzugriff). „Neues Wort“ in der Runde heißt bei Wendungen noch so.

### 7k-b15-ui · Build 15: Lernende UI – deckende Leiste auf iPad/Laptop, Werkzeuge mit Namen, „Weiter ausfüllen“, Antwortsprache, VoiceOver (24.12.2026)
Grundlage: `runde15/lernende-ui.md` (L15-08, -13, -14, -15, -17, -18, -22) und `runde13/rollen.md` (R13-19/-20/-21). Dateien: `layout.js` (Build-13-Block: `leiste()` umgebaut, neu `andocken()`, `werkzeugPlatz()`, `werkzeugTipp()`; Build-12-Block: `is-frei` entfernt), `uebung-ui.js` (neuer Block am Ende), `luecken-leiste.js` (Name „Text“ an der ≡-Taste), `views.js` (nur Ring-Text „Noch nicht fertig“, Augenbraue „Text“, `aria-label` „Aufgabe n“, Selektor Merkkasten-Sprung), `instr.js` (Antwortsprache in der Anweisungssprache, Wortzähler nicht übersetzt), `portal.js` (eine Zeile: Abstand beim Sprung zum Ergebnis), CSS-Block „Build 15 · Lernende UI“ am Ende von `app.css`, Texte `werkzeuge/i18n/rows_b15ui.py`. Tests: `uebung.e2e.cjs` 9 Schritte „B15 …“ (5 Geräte L15-08, Fokus-Modus iPad, Werkzeugnamen, „Noch nicht fertig“, Antwortsprache + „Achte auf“); angepasst: „Stage Manager 700×600“ (jetzt angedockt statt Kapsel rechts). Neuer Speicherschlüssel `daje-werkzeug-tipp-v1` (nur „Sprechblase schon gezeigt“).
- **Deckende Leiste ab 700 px (L15-08):** Korrigieren- bzw. Fokus-Leiste sind wie auf dem iPhone EINE deckende Werkzeugleiste, bündig am unteren Rand (`#listening-form.ex-dock`, layout.js `andocken()`): einspaltig bis an den Rand des Inhaltsbereichs (rechts Fensterrand, links Seitenleiste bzw. Fensterrand), zweispaltig von der Mitte des Spaltenabstands bis zum Fensterrand – der Text links bleibt frei. Inhalt bündig mit der Aufgabenspalte, Hintergrund deckend (`--grp-bg`), Höhe 61 px. Eine Zeile: `[Werkzeuge] · 3 von 10 ausgefüllt ▬ · [Hinweis/Tastenkürzel, wenn Platz] · [Antworten korrigieren]` (Container-Abfragen: Kürzel ab 720 px Leistenbreite, Hinweis nur ohne Zähler). `scroll-padding-bottom`/`scroll-margin-bottom` = Leistenhöhe + 16 px auch ab 700 px: nächste leere Lücke, Fokus, Sprünge landen über der Leiste. **Ausgenommen:** Beamer, die eigene rechte Spalte (≥ 1400 px, Übung ohne Seitenspalte) und iPhone quer (`max-height: 500px` quer – dort bleibt die Kapsel, die beim Scrollen ausweicht, UI12-04). Gemessen (Matrix `b15-ui/vorher/matrix-gross.log` → `nachher/m-light.log`): vorher Kapsel 560–770 px breit, 58–146 px hoch, links daneben halb sichtbare Lücken/Schreibfeld; nachher volle Spaltenbreite, 61 px, nichts Sichtbares daneben oder darunter.
- **Werkzeuge mit Namen (R13-19/L15-22):** iPhone: Name klein unter dem Symbol (Tab-Leisten-Stil, Ziel ≥ 44 × 44), iPad/Laptop: neben dem Symbol. Wird es eng, verlieren zuerst die Werkzeuge ihre Namen (`.wz-eng`), erst dann wird „Antworten korrigieren“ zu „Korrigieren“. Ohne Namen erklärt beim ersten Mal eine Sprechblase die Symbole (5 s, `aria-hidden`, die Knöpfe tragen ihre Namen). Lücken-/Schreibleiste über der Tastatur: „Text“ unter ≡.
- **Antwortsprache (R13-20/L15-13):** „La tua risposta (in tedesco/in italiano)“ statt „(auf Deutsch)“ – folgt der Anweisungssprache (INSTR), mit „Anweisungen auf Deutsch“ bleibt es deutsch. Augenbraue der Lesekarte immer „Text“ in der Oberflächensprache (vorher „TESTO“ auf der Karte, „TEXT“ im Blatt).
- **„Noch nicht fertig“ (R13-21/L15-15):** neutraler Stand-Ring (blau, „3 von 10 ausgefüllt“, `.is-stand`) statt Noten-Ring „2 von 3“; drei kurze Sätze. „Weiter ausfüllen“ fokussiert die erste leere Stelle (Lücke, Auswahl-Lücke, Antwortgruppe, Schreibfeld; im Fokus-Modus mit Aufgabenwechsel), zeigt 2,6 s einen Ring (`.ex-ziel`, ohne Bewegung bei „Bewegung reduzieren“) und sagt „Weiter bei Aufgabe 2.“ über `#sr-live`. **Nicht gebaut:** Grün/Rot der geprüften Lücken stehen lassen (ändert den Prüfzustand – Bereich Lernpfad/Prüflogik).
- **VoiceOver:** „Achte auf …“ unter einem Umformungssatz ist per `aria-describedby` mit dem Feld verbunden (uebung-ui.js, nach jedem Zeichnen – unabhängig davon, ob das Feld `input` oder `textarea` ist). Ergebnis-Ansage: vorhandene Live-Region `#sr-live` (shell.js) liest jetzt „3 von 10 ausgefüllt Noch nicht fertig“. Fortschritts-Segmente (L15-17) auf Touch-Geräten nur Anzeige (`aria-hidden`, nicht fokussierbar), Name „Aufgabe n“.
- **Kleinere P3:** L15-14 ein sichtbarer Zähler bei offener Tastatur (der unter dem Feld bleibt für VoiceOver), „Ziel ca. 130“ statt erst „circa“, dann „ca.“. L15-18 Sprung zum Ergebnis rechnet mit der stehenden Kopfzeile (`--ex-top`, Laptop 128 statt 84 px).
- **Aufgeräumt:** `.ex-werkzeuge.is-frei` (CSS + JS-Umschalter) und `.ex-kapseln`/`.ex-kapsel` (Build 11) – nirgends mehr erzeugt, Tests prüfen nur ihr Fehlen; Klammerprüfung app.css ausgeglichen. Dabei gefunden: der Merkkasten-Sprung (`[data-rule-jump]`) suchte noch `.ex-kapsel` und fiel auf dem iPhone/iPad hoch ins Leere – jetzt `#ex-werkzeuge [data-ex-blatt="regel"]`.
- **Offen / nicht in diesem Auftrag:** L15-23 (Ordnen-Leiste ohne Stand – braucht eine Zählung für Ordnen), L15-16/-19/-20/-21/-24 (Inhalte/Lernpfad), L15-12 (Startzeit). Klassen-Sitzungsleiste `.kl-livebar`: nur ihre Lage angepasst (ab 700 px über der angedockten Leiste statt auf „Antworten korrigieren“), Inhalt/Gestaltung bleiben Bereich Sitzung. **Auf dem Gerät prüfen:** angedockte Leiste mit Home-Indikator auf dem iPad (WKWebView), VoiceOver-Ansage „Weiter bei …“ und Vorlesen von „Achte auf“ beim Feld.

### 7k-b16-inhalt1011 · Build 16: Inhalte Kl. 10/11 – Lehrplanthemen mit echten Texten, Sprachmittlung DE→IT ab Kl. 10, Rezeptives nur erkennen (24.12.2026)
Grundlage: `runde16/inhalt-kl10-11.md` (K16-01 … -23). Lernstand bleibt: keine Paket-ID geändert; neue Übungen nur am Themenende oder als neue Themen. Alle neuen/geänderten Pakete `reviewStatus: unchecked`. Quellen in `uebergabe/QUELLEN-LIZENZEN.md` (Abschnitt Build 16).
- **K16-02 Text fehlt:** b1b2-037 (Text aus 072), -060 (Text aus 055, „Un colloquio diverso“), -070 (Text aus 056) bekommen den eigenen Übungstext als Lesetext; -135 den Text aus 086 (Zusammenfassung ≤ 50 parole, neue Musterlösung); -105 ohne Verweis auf einen fehlenden „testo su Venezia“. Neuer Test in `content.test.cjs` („K16-02“, alle Grammatikpakete): Arbeitsanweisung verweist auf einen Text (»…«, „nel/dal/del testo“, „testo su …“), das Paket hat weder Lesetext noch Lückentext > 250 Zeichen → Fehler. Ausnahme-Liste: `g-daje-b1b2-097` (Kl. 12, offen).
- **K16-08 Artikel:** 006 g4/g8/g10/g11/g12 und 120 g1/g6 nur noch der richtige Artikel, Erklärung (neu vs. bekannt). Prüfskript für Doppelannahmen im Scratchpad; übrige Doppelungen vertretbar.
- **K16-01 Sprachmittlung DE→IT Kl. 10:** `g-ecco3-sprachmittlung-m3` (FSJ → E-Mail an Brieffreund) und `-m4` (Maibaum → Artikel für die Schülerzeitung der Partnerschule), Format wie it11-m2 (Situation, Adressat, Umfang, Musterlösung, Checkliste mit 40/60-Hinweis). Test: DE→IT jetzt ab `grade >= 10`. `#lehrplan` von ecco3-sprachmittlung nennt beide Richtungen.
- **K16-05 rezeptiv:** it11-si: Merkkasten „Tempi composti: in 11ª classe basta riconoscerli“; s1 ohne zusammengesetzte Zeiten; s2 Erkennen (Auswahl statt Bilden); s3 Präsens. it11-implicite: Merkkasten-Zeile (gerundio composto, angehängte Pronomen nur erkennen); m1 ohne Pronomen; s1 Fehler mit einfachem Gerundium/Partizip; m2 Auswahl (vorher/gleichzeitig); s2 als „Approfondimento“ markiert. Kern bleibt Erkennen → Anwenden.
- **K16-09 Corriere dei Piccoli (122/127):** Gründe für das Entfernen der Sprechblasen nach der Quelle (Vorurteil + Drucktechnik), 122 q1r6 neu. **K16-07** Puzzles 067/196/162 mit eindeutigen Signalen. **K16-17** Meta-Satz in 014/086/122 ersetzt, Distraktoren plausibel, 014-Beleg mit „La Nazione“.
- **K16-04/-10 neue Lehrplanthemen (neue Dateien `werkzeuge/grammatik/anno3/themen.txt`, `anno4/themen.txt`):** Kl. 10 `ecco3-credenze` (Venerdì 17 und cornetto: Lesen, congiuntivo nach si crede che, Podcast-Skript) und `ecco3-medici` (Lorenzo il Magnifico; Reiseführer Wikivoyage „Sulle tracce dei Medici“; E-Mail Klassenfahrt). Kl. 11 in bisher leeren Registerthemen: `it11-risorgimento` (Spedizione dei Mille mit passato remoto zum Erkennen; Intervista immaginaria), `it11-made-italy` (Formazione scuola-lavoro; Bewerbungs-E-Mail ordnen + Register; eigene Bewerbung), `it11-citta` (Iperturismo/Venezia mit Zahlen; Leserbrief), `it11-arte` (Commedia dell’arte: neuer canovaccio). Textsorten jetzt auch Reiseführer, Bewerbung, Leserbrief, Interview, Podcast, Tagebuch.
- **Kreativ in bestehenden Themen (am Themenende):** `ecco3-subordinate-congiuntivo-s4` Debatte „Palio sì o no?“ (pro/contro + Eröffnungsrede), `ecco3-trapassato-s4` Tagebuch eines Angelo del fango (als Fiktion gekennzeichnet).
- **P3:** K16-16 (verbi pronominali: „-la“-Verben), K16-19 («Aspettami!»), K16-20 (Palio: „dati fino al 2007“, neuer Distraktor), K16-21 (m3: „in moltissime città tedesche“, „mandorle caramellate“), K16-23 (colui che = formale). K16-15 war schon erledigt.
- **Offen:** K16-12 „il finale“ (nur am Lehrwerksscan entscheiden, nicht geändert); K16-03 Hörverstehen Kl. 10/11; K16-06 Kern von ecco3-narrazione; K16-11 Themenglossare Kl. 11; K16-13 Blog-Rezension; K16-14 Worterklärungen zu Kl.-10-IT→DE; K16-18 (068 Rahmung); K16-22 doppelte Texte Kl. 10/11; b1b2-097 (Kl. 12) Text fehlt; Themen Erdbeben (Friuli-Text abgerufen), Jugendroman, Nord–Süd mit ISTAT-Daten, organisierte Kriminalität. Neue Kl.-10-Themen liegen unter „Extra · Lehrplanthemen“ (nicht im Themenregister) – Einordnung in eine Lektion entscheidet die Inhaberin.

### 7k-b16-abitur · Build 16: Abitur Kl. 12/13 – Teil B mit echter Literatur, Kolloquium, Sprachmittlung nur DE→IT, ehrliche Abitur-Karte (24.12.2026)
Grundlage: `runde16/inhalt-kl12-13.md` (F16-01 … F16-20). Quellen und Rechtslage: `uebergabe/QUELLEN-LIZENZEN.md` (Abschnitt Build 16). Test: `portal/tests/abitur.test.cjs` (in `npm test`).
- **Werkzeug `werkzeuge/grammatik.py`:** neu `#niveau gA|eA|beide` (→ `catalog.niveau`, eA hängt „ · nur eA“ an den Lehrplanbezug → Chip „nur eA“) und `#verschieben <thema> | <band> | <klasse> | <cefr> | <lehrplan>` (Paket wandert in ein anderes Thema/Jahr, **ID bleibt**; eigener Merkkasten entfällt, das Zielthema gilt). `content-contract.js` kennt `catalog.niveau`.
- **F16-02 Sprachmittlung:** LehrplanPLUS 12/13 und Abitur: nur Deutsch → Italienisch. Die IT→DE-Pakete `g-it12-sprachmittlung-s1` (Akragas) und `g-it13-sprachmittlung-s1` (UNESCO) stehen jetzt in Kl. 11 (`it11-sprachmittlung`). Neu DE→IT: `g-it12-sprachmittlung-s4` „Il Deutschlandticket“ (E-Mail an eine Austauschschülerin, 130–150 parole) und `g-it13-sprachmittlung-s3` „La raccolta differenziata in Germania“ (Website-Artikel, Ausgangstext ≈ 450 Wörter, **ohne Zielwortzahl** wie im Abitur, kulturspezifische Erläuterungen als eA-Punkt). F16-16: steht im Auftrag nur „(Testo tedesco: circa N parole.)“, zeigt die App „Richtwert (etwa ein Drittel des Textes)“ (± 20 %) statt N als Ziel (`views.js` `wortZiel`).
- **F16-07 Teil B (neues Thema `scrittura`, Kl. 12 und 13):** B.1 Riassumete (30 %), B.2 Analizzate … tenendo conto anche della lingua e dello stile (40 %), B.3 Scegliete 3.1/3.2 (30 %); voi-Form, keine Wortzahl, realistische Muster, Checkliste IT/DE mit 40/60. Kl. 12: „Televisione in Italia“ (Themenfeld 1, Wikipedia), Verga „Rosso Malpelo“ (Themenfeld 3, gA, kreativ: Tagebuch Malpelos). Kl. 13: „Iperturismo“ (Themenfeld 5, offener Brief an den Bürgermeister von Venedig / Blog „turismo responsabile“), Pirandello „Ciàula scopre la luna“ (eA, innerer Monolog), De Amicis „Sull’Oceano“ (gA, Brief einer Auswanderin / Kommentar gestern–heute). Literatur wörtlich mit „Annotazioni“.
- **F16-15 Kolloquium (neues Thema `kolloquium`, Kl. 13):** je Themenfeld 1/3/4/5 eine Karte „Kurzreferat vorbereiten“: Material (Verfassung Art. 21, 3, 9; UNWTO-Strategien aus „Iperturismo“), Stichwortzettel als Muster, eine Nachfrage der Kommission mit Musterantwort. Keine Aufnahme, keine Bewertung des Sprechens.
- **F16-01/F16-06 App:** `ABI_THEMA`/`ABI_TEILE` (views.js) umfassen Sprachmittlung, Schreiben (Teil B), Leseverstehen, Kolloquium – Karte, Grammatik-Abschnitt „Abitur-Training: …“ (nennt nur, was es gibt), Fortschritt „Geschrieben“. Kartentext ab Kl. 12: „… mit echten Texten und Quellenangabe. Hörverstehen im Abiturformat ist noch im Aufbau.“ „Hörverstehen für dich“ auf der Startseite in Kl. 12/13 ausgeblendet (die B1-Vorschläge passten nicht; „Hörverstehen“ bleibt erreichbar). Abitur-Themen nicht in „Als Nächstes“/„Gemischt“. Selbstcheck: „Lingua e stile del testo“ (B.2) zählt zum Inhalt; „Il modello mostra …“ steht als Hinweis unter der Liste; „Prüft selbst“ (ihr-Form) wird erkannt.
- **F16-04/05/12 passato remoto an Literatur statt Märchen (IDs bleiben):** it12-remoto-prod-l3 (Verga, Personen), it13-remoto-prod-l3 (Pirandello, remoto/imperfetto), -m2 (Ende von Malpelo ordnen), -s2 (Ciàulas Erinnerung: remoto/imperfetto/trapassato/congiuntivo).
- **F16-13/F16-18 Wortschatz:** it13-lessico: Merkkasten „Nominal- oder Verbalstil?“ + neue Übung `g-it13-lessico-s4` „Rendi più scorrevole“ (hinten angehängt). it12-lessico: falsche Freunde für Schule/Sprachmittlung (voto/nota, mensa/cantina, tazza/tassa, dottorato/promozione, rivista/magazzino) statt A1-Paaren.
- **F16-14 Redemittel:** neu `it-redemittel-analisi`, `-grafico`, `-referat`, `-operatori` (Kl. 12, B2, „Redemittel Oberstufe“, nur wiedererkennen über das ID-Präfix). `redemittelLesson()` nimmt nur Listen bis zur eigenen Klasse, die unteren zuerst.
- **F16-03/F16-08/F16-09/F16-11:** b1b2-097/-144/-177 mit Lesetext; b1b2-142/-169/-170/-171 Sachangaben nach it.wikipedia statt der verschwundenen ESA-Kids-Seite; Sachfehler/Überladungen in b1b2-102/-163/-184/-190/-195/-198 und den Sprachmittlungen (Erasmus 1987, 590.000 Italiener 2020, „gemeinsam errichteten“) korrigiert. Alles Neue/Geänderte `reviewStatus: unchecked`.
- **Offen:** siehe Bericht Build 16 (Kl. 10/11-Pakete b1b2-037/-050/-060/-070/-077/-105/-135 verweisen auf Texte, die im Paket fehlen – im Test als Ausnahme geführt; Hörverstehen im Abiturformat; fachliche Durchsicht der neuen Muster durch eine Lehrkraft).

### 7k-b16-inhalt89 · Build 16: Inhalte Klasse 8/9 – Progression nach LehrplanPLUS, freier Schritt im Kern, Ordnen ohne deutschen Zielsatz, Sprachmittlung mit echtem Text, Wortschatzprofil (24.12.2026)
Grundlage: `runde16/inhalt-kl8-9.md` (K-01 … K-17, Ideen C-01 … C-12). Nur Kl. 8/9 (anno1/anno2, g-daje-202 Band 1/2, Wortlisten Band 1/2). IDs und Speicherschlüssel unverändert; geänderte/neue Pakete `reviewStatus: unchecked`.
- **K-02 pronomi doppi (Jgst. 10) raus:** 075/087/106/147/180/194/195/196/200 ohne glielo/te lo („Domani lo porto a scuola“, „lo manderò anche a te“). **K-12:** 075 neu „Piccole decisioni insieme: lo, la, li, le“ (10 Lücken, ohne Wortkasten).
- **K-01 Formen späterer Jahrgänge:** Kl.-8-Texte ohne imperfetto/futuro/congiuntivo umgeschrieben (176, 091, 084/121, 041/152, 094, 076/112, 018/050/074, 110/111/116/141, 165, 167, 179/190); nach Kl. 9 verschoben: 102/113 → `ecco2-raccontare`, 099/129 → `ecco2-bello`, 192/134 → `ecco2-passati-contrasto` (134 als Aspekt-Lückentext ohne trapassato).
- **K-05/K-07 `grammar.kern: false`:** neues Feld (content-contract.js lässt nur `false` durch; grammatik.py: Zeile `#kern aus` unter `%übung`). `grKern` nimmt solche Übungen nie in den Kern (Thema nie leer). Gesetzt: 009, 096, 129, 130, 091, 126 und in `ecco2-sequenza-congiuntivo` die vier Übungen mit Konjunktionen (benché/prima che/affinché/a patto che = Jgst. 10). 135 ist jetzt freie Erinnerungsaufgabe (60–80 parole, Controlla).
- **K-04 freier Schritt:** 26 neue Schreibaufgaben (je Modelltext, „Controlla: (1) **Label:** …“ + „Prüfe selbst“), u. a. kreativ: Profil für die Austauschklasse (are-presente, C-01), „Non sono io!“ (non), Indovinelli (pronomi-diretti, C-03), Video der Camera (questo), Capsula del tempo (futuro, C-06), Foto da piccolo (passati-contrasto, C-07), Due città (comparativo, C-08), Guida per ragazzi (superlativo). Nur noch ohne F: kleine Formthemen (alterati-ino, soggetto, numeri, ordinali, possessivi-tempo, preposizioni-ripasso, avverbi-formazione, dare-dire-indiretto, oggetto-diretto-indiretto) und daje-lettura/testi.
- **K-06:** 113 Ordnen-Aufträge mit italienischem Situationsimpuls statt deutschem Zielsatz (Skript im Scratchpad, Text direkt in den txt); vier Kacheln mit kompletter Zielform geteilt (Benché | sia stanca, facevo | i compiti …).
- **K-17/K-13:** 026/047/059/083/170 mit konkreter, abhakbarer Liste; Umfänge 026/047 70–90, 083 80–100, 170 130–160 Wörter.
- **K-14/K-15:** deutsche Personen-Hinweise in Lücken → italienisch (possessivi-2, pronomi-indiretti-2), „amico di Daria“, „voglio leggere“, „parco del Valentino“, „E la matematica?“, messa in rilievo akzeptiert „È stato Marco a …“, Titel 130/157, Wortlisten: meglio (it-ecco1-u6-6b), essere in grado di (it-ecco2-m-uno-stage). `g-ecco2-date-storiche-s1` („dal 1946“) war richtig, nicht geändert.
- **K-09 Sprachmittlung Kl. 8/9 (neu):** `g-ecco1-sprachmittlung-m1` „Che cos’è il Kaiserschmarrn?“ (de.wikipedia, Version 271159575) und `g-ecco2-sprachmittlung-m1` „L’Oktoberfest con la famiglia“ (Version 272148031); wörtliche Auszüge mit […], CC BY-SA 4.0, Lesetext unter derselben Lizenz. views.js: Abitur-Gewichtung 40 %/60 % in der Prüfliste nur ab Klasse 10.
- **K-03 Wortschatzprofil:** `werkzeuge/wortschatzprofil.cjs [8|9]` (Lernwortschatz des Jahrgangs + Verbformen + Internationalismen, Glossen zählen als erklärt). Kern-Lesetexte ≤ 12 % (Begründung im Test). Glossen „**Parole utili:** …“ unter 001, 025, 030, 037, 052, 062, 076, 084, 090/115, 105, 109/110, 117, 124, 176, 179, 189.
- **Tests:** neu `portal/tests/inhalt89.test.cjs` (im npm-test): Formen späterer Jahrgänge, pronomi doppi, kern:false nie im Kern (echter grKern), F im Kern je Thema, abhakbare Listen, Ordnen ohne deutschen Zielsatz, Einzelkorrekturen, Sprachmittlungsquellen, Wortschatzprofil. Angepasst: content.test (DE→IT in Kl. 8/9 nur Alltags-Sprachmittlung, 40/60 % erst ab Kl. 10), uebung.e2e (047: eigene Liste, 70–90).
- **Offen:** fachliche Prüfung aller `unchecked`-Pakete durch eine Lehrkraft; Wortschatzprofil nur jahrgangs-, nicht einheitengenau; Lernwortschatzlisten Band 1 fehlen Grundwörter (finestra, lavoro …); Klassensitzungen mit geänderten Paketen serverseitig nicht geprüft (kein Datenbankzugriff).

### 7k-b17-korrektur · Build 17: Korrektur nach der Nachprüfung von Build 16 (N17-01 … N17-25) (24.12.2026)

Grundlage: `runde17/nachpruefung-b16.md` (fachdidaktische Nachprüfung, nur lesend). Alle Änderungen in den txt-Quellen unter
`werkzeuge/grammatik/` (danach `grammatik.py`, `bundle_stock.cjs`, `qualitaet.py`: 0 harte Fehler); ohne txt-Quelle direkt im JSON
(`g-daje-b1b2-041/-058/-059/-060`, `it-redemittel-grafico`). IDs unverändert, geänderte Pakete `reviewStatus: unchecked`.
- **Bewertung (P1):** `g-it13-lessico-s4` nimmt alle richtigen Varianten an (Browser vorher 3/8, jetzt 8/8), s8 mit „siccome …“ (kausales
  *perché* am Satzanfang ist markiert; „perché …“ wird weiter gewertet). `g-it11-implicite-m2`: drei (vier) Sätze, in denen der Distraktor
  (gerundio semplice) richtiges Italienisch war, durch eindeutig vorzeitige Handlungen ersetzt (auch „Pur facendo molti errori …“).
  `g-ecco2-messa-rilievo-m2`: „Sono io **a** cucinare …“ wird gewertet; Merkkasten nennt *a* + Infinitiv auch fürs Präsens.
- **Belege (P1):** Musteranalysen zitieren nur, was im Auszug steht (`it13-scrittura-s3` ohne «vidi», `it12-scrittura-s1` ohne
  «palinsesto»); «regressione»/«vedere» ohne Guillemets (Fachbegriff/Betonung, kein Zitat). Neuer allgemeiner Test: jedes «…» in
  Musterlösungen von Analyseaufgaben (B.2, „Analizz…“) steht wörtlich im Lesetext des Pakets – ohne Ausnahmen.
- **N17-10:** „Iperturismo“ nur noch in Kl. 11. `g-it13-scrittura-s1` (Teil B) und `g-it13-kolloquium-m4` jetzt mit it.wikipedia
  „Turismo responsabile“ (oldid 152742592, CC BY-SA 4.0), **verschiedene** Abschnitte (Teil B: Einleitung/Storia/Descrizione; Kolloquium:
  „I principi generali“); B.1–B.3 und Gliederung neu, Quelle in `uebergabe/QUELLEN-LIZENZEN.md`. Kein selbst geschriebener Lesetext.
- **Weitere:** B.1-Muster Kl. 12 im Präsens (wie Merkkasten/Operator), „permisero“ und „ÖPNV/fahren“ mit Vermerk in der Zitierzeile,
  Interview-Muster mit „Lei“, Matching-Ablenker als zwei Karten, neutrale „Argumente“ gestrichen, Kl.-8-Muster idiomatisch
  („Sul treno abbiamo trovato troppa gente“), „(ambito tematico: …)“ statt „(Themenfeld …)“ in italienischen Titeln und Texten,
  „la mediazione“ statt „la sprachmittlung“, Grafik-Redemittel ohne erfundene Zahlen („del X %“, „Nell’anno X“), Kleinkorrekturen N17-15 … -25.
- **Tests:** neu `portal/tests/korrektur17.test.cjs` (im npm-test, 163 Prüfungen: je Befund, Prüfstand, Apostrophe);
  `abitur.test.cjs` an neue Quelle und Titel angepasst; `aufgabentypen.e2e.cjs` kennt `NUR=id1,id2,…` (Teil 1 nur für diese Pakete,
  auch mit `OHNE_ALLE=1`).
- **Offen:** fachliche Freigabe der `unchecked`-Pakete; ISB-Format Teil B/Kolloquium weiter nicht an einer ISB-Quelle verifiziert;
  `werkzeuge/gpt_import.py` würde die b1b2-Korrektur bei einem Neuimport überschreiben (nur aus den Originalordnern).

### 7k-b18-themen1011 · Build 18: Pflichtthemen Kl. 10/11 und Textersatz (24.12.2026)

Nur Kl. 10/11 (anno3/, anno4/, g-daje-b1b2-* dieser Klassen). Neue Übungen in den txt-Quellen (`anno3/themen.txt`, `anno3/unita2.txt`,
`anno3/sprachmittlung.txt`, `anno4/themen.txt`), importierte Pakete direkt im JSON. Alle neuen/geänderten Pakete `reviewStatus: unchecked`,
IDs unverändert. Quellen: `uebergabe/QUELLEN-LIZENZEN.md`, Abschnitt Build 18.
- **Kl. 10, neue Themen unter „Extra · Lehrplanthemen“:** `ecco3-terremoto` (Friaul 1976: Leseverstehen mit Belegen, Passiv
  essere/venire, Dankesbrief «Il Friuli ringrazia e non dimentica»), `ecco3-nordsud` (Lombardei – Kalabrien mit Zahlen und Stichtag:
  Tabelle, Vergleiche, Kurzvortrag mit Quellenangabe), `ecco3-romanzo` (De Amicis, «Cuore», gemeinfrei: Auszug mit „Parole utili“,
  passato remoto → passato prossimo, Tagebuchseite). **Nord–Süd steht in Kl. 10, nicht 11:** LehrplanPLUS It10 nennt die
  Nord-Süd-Problematik anhand von zwei Regionen (Kalabrien – Lombardei), das Lehrwerk Bd. 3, Lektion 4 heißt „Nord e Sud“.
- **Kl. 11:** Registerthema `it11-societa` (bisher leer) mit Falcone/Borsellino (Leseverstehen, passato remoto erkennen), Libera
  (Pflicht mit *andare* + Partizip vs. *venire*-Passiv) und einer Rede zur Benennung eines Raums (erfundene Situation, Fakten aus dem Text).
  **K16-13:** `g-it11-arte-s2` Blog-Rezension zu «Nuovo Cinema Paradiso» (Handlung nach Wikipedia; Szenen zeigt die Lehrkraft).
- **K16-22 (Texte in zwei Schuljahren):** `b1b2-138` (Tuta → Nuovo Cinema Paradiso, Relativpronomen), `b1b2-196` (Angeli del fango →
  Falcone/Borsellino-Puzzle), `b1b2-152` („Se potessimo scegliere“ → Libera, Formen bestimmen mit congiuntivo aus dem Text), zusätzlich
  `b1b2-135` (Crusca-Text, schon in Kl. 10 → Zusammenfassung des Libera-Texts). Neuer Test: kein Kl.-11-Lesetext steht auch in Kl. 10.
  (Der Crusca-Text steht weiter in Kl. 10 und 12: `b1b2-086/-087`, `-182` – Kl. 12 nicht im Auftrag.)
- **Textersatz:** `202-156` (trapassato) jetzt Friaul-Text statt eigenem Text. Kl. 11 hat keinen eigenen Lesetext mehr. In Kl. 10 bleiben
  20 eigene, gekennzeichnete Texte (`b1b2-001/-002/-005/-007/-011/-016/-017/-029/-037/-038/-051/-053/-056/-060/-061/-070/-073/-075/-083/-089`):
  Puzzles, Dialoge und Alltagssituationen, deren Aufgaben am Wortlaut hängen; eine passende echte Quelle gibt es dafür nicht.
- **K16-06:** `b1b2-001` und `-017` mit `grammar.kern = false`; Kern von `ecco3-narrazione` jetzt l1, s1, s2, s3 und neu s4 (freie
  interkulturelle Erzählung). Lösung von 001 nennt die Signalwörter in der richtigen Reihenfolge.
- **K16-14:** Worthilfen (IT → DE) am Ende der beiden Kl.-10-Sprachmittlungen, in der Zitierzeile als eigene Zusammenstellung benannt.
- **K16-18:** `b1b2-068` ausdrücklich als Grammatikübung gerahmt („esercizio di grammatica, non cronaca“).
- **K16-11:** Themenwortschatz Kl. 11 `it-glossario-legalita`, `-citta`, `-lavoro` (Themenliste „Themenwortschatz Oberstufe“, i18n in
  `werkzeuge/i18n/rows_b18themen1011.py`); Beispielsätze wörtlich aus den Lesetexten (Test prüft das).
- **Tests:** neu `portal/tests/themen1011.test.cjs` (im npm-test). Werkzeuge: Zitierzeilen und JSON-Änderungen wurden mit Skripten
  im Arbeitsordner erzeugt; maßgeblich sind die Dateien im Repo.
- **Offen:** fachliche Freigabe; K16-12 (nur am Lehrwerksscan), K16-03 (Hören Kl. 10/11), b1b2-097 (Kl. 12); Einordnung der neuen
  Kl.-10-Themen in eine Lektion; Crusca-Text Kl. 10/12; `werkzeuge/gpt_import.py` würde JSON-Änderungen an b1b2/202 bei einem Neuimport
  überschreiben.

### 7k-b18-themen89 · Build 18: Lehrplanthemen Klasse 8/9 mit echten Texten (K-08, K-11, C-10, C-11, C-12) (24.12.2026)
Grundlage: `runde16/inhalt-kl8-9.md` (K-08 fehlende Themengebiete, K-10, K-11, Ideen C-02/C-04/C-10/C-11/C-12), Lehren aus `runde17/nachpruefung-b16.md`.
Nur Kl. 8/9. Neue Quelldateien `werkzeuge/grammatik/anno1/themen.txt` (Kl. 8) und `anno2/themen.txt` (Kl. 9), Einheit „Extra · Lehrplanthemen“
(wie Kl. 10), Lehrplanbezug je Thema. 8 Themen, 19 Pakete, alle `reviewStatus: unchecked`; keine bestehende ID geändert.
- **Aufbau je Thema:** Lesetext nach it.wikipedia (feste oldid, CC BY-SA 4.0, Titel „(nach Wikipedia, bearbeitet)“, Zitierzeile „Nach Wikipedia bearbeitet für die Übung (vereinfacht, daje)“), nur Zeiten des Jahrgangs (Kl. 8 presente/passato prossimo; Kl. 9 + imperfetto/futuro, kein congiuntivo imperfetto), Glossen „**Parole utili:**“ (Wortschatzprofil 2–6 %) → geschlossene Fragen mit Beleg (`>>`) → Sprachaufgabe → freie Aufgabe mit Muster und „Controlla: (1) … (4)“.
- **Kl. 8:** `feste` (Befana, Ferragosto; Reaktionen hai ragione / (non) sono d’accordo / anch’io / io no = K-11 Kl. 8; Nachricht an die Partnerklasse), `geografia` (Alpen, Apennin, Po, Inseln; a/in, c’è/ci sono; Postkarte = C-05), `personaggi` (Dante, Leonardo, Galileo, Verdi; „Intervista impossibile“ passato prossimo in der Ich-Form; Rätsel „Chi sono?“).
- **Kl. 9:** `sagre` (Text; Klassenchat futuro/si impersonale; formelle Mail an den Comune = C-12), `made-in-italy` (Text; Forumsbeitrag mit perciò, comunque, non solo … ma anche, da una parte … dall’altra, tutto sommato = K-11 Kl. 9), `scienziate` (Levi-Montalcini, Hack; Interviewfragen mit Lei; „Intervista immaginata“ = C-10), `sanremo` (Geschichte und Abstimmung, **keine Liedtexte**; Ordnungszahlen; Klassenrangliste mit Superlativ = C-11), `latino-italiano` (Sprachreflexion: latino volgare, Placito capuano, Commodilla-Inschrift, causa → cosa/causa, vitium → vezzo/vizio – nur in der Quelle belegte Etymologien).
- **Distraktoren:** jede Auswahl-Lücke einzeln geprüft (kein zweites richtiges Paar, z. B. „Non solo … ma anche“ nicht in der „Da una parte“-Zeile; keine Präsensform als Ablenker, wo sie richtig wäre).
- **Tests:** neu `portal/tests/themen89.test.cjs` (im npm-test, 397 Prüfungen: Quellen/oldid/Lizenz, QUELLEN-LIZENZEN.md, Glossen, Wortschatzprofil ≤ 10 %, Progression je Thema, Prüflisten, Musterumfang, Fakten-Stichprobe, keine Liedtexte, Konnektoren/Reaktionen, Distraktoren).
- **Nicht umgesetzt:** K-10 (A1-Hören, nur Hinweis: eigene Kurzdialoge mit Sprachausgabe wären nötig, keine Audioproduktion in dieser Runde); C-02 (Rollenkarten Bar/Gelateria) und C-04 (Menü Klassenfest) – bräuchten selbst geschriebene Dialoge/Preislisten ohne echte Quelle; Fibonacci/Volta/Marconi, Verwaltungsgliederung, Stadt/Land; weitere Wortpaare Latein → Italienisch (it.wiktionary im Netz der Arbeitsumgebung gesperrt).
- **Offen:** fachliche Prüfung der 19 `unchecked`-Pakete durch eine Lehrkraft; Klassensitzungen serverseitig nicht geprüft (kein Datenbankzugriff).

### 7k-b19-korrektur · Build 19: Korrektur nach der Nachprüfung von Build 18 (N19-01 … N19-19) (24.12.2026)
Grundlage: `runde19/nachpruefung-b18.md`. Änderungen in den txt-Quellen (`anno1/themen.txt`, `anno2/themen.txt`, `anno3/themen.txt`,
`anno3/unita2.txt`, `anno4/themen.txt`, `anno4/mezzi2.txt`, `anno4/leseverstehen.txt`), `g-daje-b1b2-152` direkt im JSON.
IDs unverändert, alle geänderten Pakete `reviewStatus: unchecked`. Neuer Test `portal/tests/korrektur19.test.cjs` (im npm-test).
- **P1:** N19-01 scienziate-m2: beide Zeiten zählen (studiava, lavorava, ha creduto, ha mai creduto) + Satz in der Erklärung.
  N19-02 Friaul (m1/m2/s1): erfundener Zusatz „controllato con rigore“ ersetzt durch quellennahen Satz (Zamberletti mit der Region,
  in Zusammenarbeit mit den Gemeinden; danach „attenta ed efficiente gestione delle risorse“); m1 q4 und m2 q2 s3 (Passiv „Le risorse
  erano/venivano gestite dalla Regione“) angepasst. N19-03 «Cuore»: Halbsatz „e piccolo, che pareva un nostro compagno …“ und „serve“
  wieder eingesetzt; jede Auslassung mit […]; Zitierzeile: „Auslassungen mit […] markiert“. Der Test prüft jeden Satz des Auszugs gegen
  den Wikisource-Wortlaut (oldid 3681334, im Test hinterlegt, gemeinfrei).
- **Zitat-Prüfung erweitert (aus Build 17):** Zitate in «…» in Erklärungen aller Verstehensfragen mit Beleg (`evidence`) müssen wörtlich
  im Lesetext stehen (alle Pakete mit Lesetext; Ausnahme „voce «…»“ = Titel einer anderen Quelle). Auf alle Erklärungen ausgedehnt gäbe
  es ~55 Fehlalarme (Redemittel, Umformungen), deshalb nur Verstehensfragen. Dabei 4 ungenaue Zitate korrigiert (medici-m1 q4,
  it11-risorgimento-m1 q2, it11-societa-m1 q1, it11-leseverstehen-m1 q5).
- **P2:** N19-04 „è stato scritto“, „per ora basta riconoscerlo“ (auch medici, risorgimento, mezzi2). N19-05 Vergleich mit Enrico im
  Auftrag. N19-06 Zeitlinie „Nel marzo 1980“, Muster ohne Trapassato. N19-07 Austausch in Bologna, Mail an den Comune di Bologna.
  N19-08 Tabelle nordsud-m1: CSS-Block am Ende von app.css (Tabellen mit ≤ 3 Spalten in Rahmen ≤ 420 px: weniger Innenabstand,
  Eingabefelder mind. 56 px; per Container-Abfrage, breitere Tabellen scrollen wie bisher), weiches Trennzeichen in „disoccupazione“,
  weitere Schreibweisen (ca. 423, 4.9 %, 14,6 per cento …). Messung über alle 62 Pakete mit Tabelle: nur Verbesserungen
  (nordsud passt jetzt bei 296–358 px Rahmen; bei 258 px/iPhone SE 1 noch 5 px). N19-09 Eurostat statt ISTAT für 14,6 %.
  N19-10 „(non) sono d’accordo“ nur bei Meinungen, Hinweis „Ma no, non è vero!“.
- **P3:** N19-11 „Secondo molti“. N19-12 b1b2-152: beim Indikativ genügt die Zeit („presente“), beim congiuntivo muss der Modus stehen;
  „articolo (in)determinato“ zählt. N19-13 „all’undicesimo“ zählt. N19-14, N19-16, N19-17, N19-19 wie vorgeschlagen. N19-15 g7 wie
  vorgeschlagen; g4 dritte Option **„Si cominciamo“** statt „Comincia“ (Abweichung: „Ok. Comincia alle sei“ wäre mit „la sagra“ als
  Subjekt ebenfalls richtig, „si + 1. Person Plural“ ist der typische Lernfehler).
- **N19-18 Progression:** LehrplanPLUS It10 (Lernbereich Sprachliche Mittel) nennt das passato remoto nicht (trapassato, indirekte Rede II,
  condizionale composto, congiuntivo imperfetto); die App führt es rezeptiv in Jgst. 11 (`anno4/mezzi2.txt`, Thema remoto). Darum:
  Cuore-Text bleibt in Kl. 10; die Zuordnung passato remoto → passato prossimo steht jetzt als Vorgriff in **neuem Paket
  `g-ecco3-romanzo-m2`** (`grammar.kern = false`, „Mehr Übung“, gekennzeichnet „Anticipo“/„Vorgriff auf Klasse 11“); im Kern ersetzt
  eine Aufgabe zur indirekten Rede II (Sätze aus dem Text) die frühere q4.
- **Offen:** fachliche Freigabe der `unchecked`-Pakete; die übrigen breiten Konjugationstabellen scrollen auf dem iPhone weiterhin waagrecht
  (bewusst nicht angefasst).

### 7k-b20-hoeren · Build 20: Hörverstehen Kl. 10–13 aus offen lizenzierten Quellen – Machbarkeit, nicht gebaut (24.12.2026)
- **Ergebnis Phase 1:** nicht sauber machbar → nichts gebaut (Inhaberregel: keine Aufgaben ohne belegbaren Hörtext, vgl. 6f/Entfernung der Pakete ohne Transkript). Lizenzen und Belege: `uebergabe/QUELLEN-LIZENZEN.md`, Abschnitt Build 20.
- **Technik wäre da:** Lokales Audio spielt die App schon (`views.js` `<audio>` mit `localMedia`, Tempo 0,8×/1×, Mini-Leiste ±5 s, „Stelle noch einmal hören“ über `evidenceAt`). Achtung für später: `sw.js` lässt Anfragen mit `Range`-Kopf durch (`req.headers.has('range')` → kein Cache) – Safari/iOS lädt Audio per Range, offline spielt eine MP3 deshalb nur, wenn der Service Worker Range-Antworten aus dem Cache bildet (eigener Umbau + Offline-Test).
- **Blocker:** governo.it-Videos nur über YouTube (gesperrt, Drittanbieter, auf den Medienseiten CC-BY-NC-SA); direkt gehostet sind nur ≈ 30-s-Radiospots ohne veröffentlichten Text, mit Musikbett und teils Prominenten-Stimmen; senato.it verbietet Veränderung (kein Kürzen), camera.it nicht erreichbar.
- **Was der Inhaber tun könnte:** (1) eine Quelle mit amtlichem Wortlaut UND direkt herunterladbarem Audio freigeben/erlauben (z. B. Host der Senats-/Kammer-Webtv, wenn deren Lizenz Ausschnitte erlaubt; oder RaiPlay Sound nur mit ausdrücklicher Erlaubnis); (2) eigene Aufnahmen: Lehrkraft liest einen offen lizenzierten Text (z. B. governo.it-Pressemitteilung, CC BY 3.0) ein – Transkript = Quelltext, Weg existiert schon (CILS-Hören, `transcriptPublic: true`); (3) Radiospots nur nach Rückfrage bei notelegali@governo.it zu Musik/Stimmen und mit Spot-Text durch die Lehrkraft am Audio geprüft.
- Startseiten-Hinweis „Hörverstehen im Abiturformat ist noch im Aufbau“ bleibt bewusst stehen.

### 7k-b21-oberstufe · Build 21: Oberstufe Kl. 12/13 – echte Texte, keine verratenen Lösungen, zwei neue Abitur-Aufgaben (24.12.2026)
Grundlage: `runde16/inhalt-kl12-13.md` (F16-10, -11, -17, -19, -20), `runde17/nachpruefung-b16.md`, `runde19/nachpruefung-b18.md`.
IDs unverändert, alle geänderten und neuen Pakete `reviewStatus: unchecked`. Quellen: `uebergabe/QUELLEN-LIZENZEN.md` (Build 21).
b1b2-Pakete haben keine txt-Quelle: direkt im JSON geändert (`gpt_import.py` würde sie beim Neuimport überschreiben).
- **097** (it12-remoto-prod): statt des eigenen Kl.-11-Textes „Il cartografo“ jetzt Verga, *Cavalleria rusticana* (Anfang, wikisource,
  gemeinfrei) mit Annotazioni; Aufgabe: die Geschichte aus Lolas Sicht weitererzählen (remoto/imperfetto/trapassato, 120–160 Wörter), eA.
  Ausnahme in `content.test.cjs` (K16-02, `bekannt`) entfernt; `abitur.test.cjs` prüft 097 weiter positiv (Lesetext > 300 Zeichen).
- **128**: statt 24 Formen ohne Kontext Lückentext im selben Verga-Text (15 Lücken, nur Infinitiv, remoto ↔ imperfetto, „seppe/sapeva“).
- **169/171** (F16-20, F16-11): nicht mehr derselbe eigene Sputnik-Text mit „(vedere, trapassato prossimo)“: 169 = Vostok 1 (Kern),
  171 = Sputnik 1 (`kern:false`, „Mehr Übung“), beide echte Wikipedia-Texte; wo zwei Zeiten gehen, zählen beide.
- **184/190** (F16-20, F16-11): ein Text, zwei Hälften – 184 = Irenes Vorschlag, 190 = Samueles Vorschlag; nur Infinitiv in der Klammer;
  Ablenker eindeutig falsch (kein „vorrei che … possa“, kein „avesse“/„sia“/„possiamo“ als zweite richtige Lösung).
- **102** (F16-11): Modusangaben aus den Klammern entfernt; gleichwertige Lösungen zählen (è/sia, registra/registri, debba/dovrebbe …).
- **182** (Crusca-Doppelung mit Kl. 10): neuer Text „Itanglese“ (Wikipedia); Aufgaben: ibridismo/pseudoanglicismo/doppiaggese zuordnen,
  Hybridverben in formeller Mail ersetzen, zwei Verständnisfragen mit Beleg – statt Wortarten (Kl.-8-Stoff).
- **198** (F16-10): q1b (Personenformen ohne Kontext) → Sätze aus dem Alinari-Text, remoto → passato prossimo „wie eine Museumsführerin“
  mit Partizipangleichung (l’hanno fondata).
- **156** (F16-10): Pronomen-Drill (Stoff Kl. 9/10) als „Ripasso“ nach Kl. 11 (Thema it11-ripasso-pronomi), `kern:false`, kein Verweis
  mehr auf einen fehlenden Text.
- **Neu `g-it12-leseverstehen-s2`** „Due fonti, due numeri: quanto è alto il Monte Bianco?“ (aus `anno5/leseverstehen.txt`): zwei
  Wikipedia-Artikel mit verschiedenen Höhen (4.810 m ohne Jahr ↔ Messreihe bis 4.807,3 m 2025, Fels 4.792 m), Quellenkritik, Nachricht an
  einen Mitschüler; niveau beide. `content.test.cjs` (Leseverstehen) erlaubt dafür genau zwei Quellen.
- **Neu `g-it13-scrittura-s4`** Teil B eA: Matteotti, Rede vom 30.5.1924 (wikisource, gemeinfrei) mit Zwischenrufen; B.1/B.2/B.3
  (3.1 Zeitungsartikel vom 31.5.1924 mit condizionale di cronaca, 3.2 Kommentar). Alle Zitate der Muster stehen wörtlich im Auszug.
  `abitur.test.cjs` erlaubt eine zweite Quelle nur für „Sachangaben“ der Premessa.
- **F16-17**: `anno6/mezzi.txt` Glossen `(ted. *beliebig*)`, `anno6/leseverstehen.txt` «nuova emigrazione», «fuga di cervelli».
  Neues Prüfwerkzeug `python3 werkzeuge/anfuehrungszeichen.py [Klassen]` (Standard 12 13; Kl. 11 hat noch 46 Fundstellen – nicht im Auftrag).
- **F16-19**: `#niveau beide` für it12-leseverstehen-s1, it12-sprachmittlung-s2/-s3, it13-leseverstehen-s1, it13-sprachmittlung-s2,
  it13-kolloquium-m1…m4.
- **Test** `portal/tests/oberstufe21.test.cjs` (in `npm test`).
- **Offen:** 177 (Kl. 13) nutzt denselben eigenen Text wie 184/190 (Kl. 12); Rosso Malpelo in Kl. 12 und 13 (verschiedene Stellen);
  Sputnik-Thema in Kl. 11 (170, eigener Text) und Kl. 12 (171, echter Text); Matteotti-Wikisource nur Qualitätsstufe 50 % – vor Freigabe mit
  Druckausgabe abgleichen; ISPRA/Art. 9 nicht gebaut; fachliche Freigabe aller `unchecked`-Pakete.

### 7k-b21-hoeren · Build 21: Audio offline (Range) und Hörpakete mit Link auf echte Videobotschaften (24.12.2026)
- **Inhaberregel (verbindlich, 24.12.2026):** Beim Hören nur echte Audios/Videos, die wir verwenden dürfen, am besten nur verlinken. **Nichts Generiertes, keinerlei KI-/Computerstimme, kein Einlesen als Ersatz.** Der zunächst geplante Weg „Lehrkraft liest einen Text ein“ (7k-b20, Punkt 2) wurde deshalb verworfen; es gibt keine Aufnahmepakete und keine Aufnahme-Anleitung.
- **Service Worker (`portal/dist/sw.js`):** Anfragen mit `Range`-Kopf auf eigenes Audio (`assets/…/*.mp3|m4a`, Regex `AUDIO`) beantwortet er jetzt aus der vollständig gespeicherten Datei: `206 Partial Content` mit `Content-Range`, `Content-Length`, `Accept-Ranges: bytes`; unerfüllbarer Bereich → `416` mit `Content-Range: bytes */Größe` (`sliceRange`). Fehlt die Datei im Speicher, lädt `audioRange` sie einmal ganz (geprüfte Fassung: Prüfsumme aus versionen.json, sonst Laufzeit-Ablage) und liefert daraus den Teil. Nach jeder vollständig abgelegten Fassung speichert `precacheAudio` die Audiodateien des Verzeichnisses vorab (nebenbei, die Fassung gilt auch ohne sie als vollständig; auch für schon vorhandene Fassungen). Alle anderen Range-Anfragen gehen wie bisher direkt ans Netz. Laufzeit-Ablage `daje-offline-v1` → `daje-offline-v2` (alte wird beim Aktivieren gelöscht, wie bisher üblich).
- **iOS-App:** unverändert und nicht betroffen – dort gibt es keinen Service Worker (Anmeldung nur über https, `sw.js` wird nicht ins App-Paket kopiert); Capacitor 8 liefert lokale Dateien selbst mit Range/206 (`WebViewAssetHandler`, mp3/m4a als Medien).
- **Hörpakete (`listening-data.js`, Kopie in `inhalte/` und `INHALTSINVENTAR.json`):** fünf Pakete mit `media.type: 'link'` (vorhandener Weg: Knopf „Beim Anbieter öffnen“, neuer Tab, nichts eingebettet, keine Anfrage vor dem Tippen) auf Seiten von www.governo.it, die **das Video (Player der Seite) und den amtlichen Wortlaut** zeigen. Aufgaben nur aus dem Wortlaut; jede Aufgabe hat `evidence` = Satz aus dem Wortlaut, die Lösung zeigt ihn als „Belegsatz: «…»“. Keine Mitschrift in daje (`transcriptPublic: false`), der ganze Text steht auf der verlinkten Seite. `reviewStatus: 'unchecked'` (Lernende sehen „Noch nicht am Audio geprüft“). Beschreibung beginnt mit Klasse und „Audio/Video auf der offiziellen Seite (externer Link)“.
  - B1 · Kl. 10/11: `it-b1-gov-colletta-alimentare` (196 Wörter), `it-b1-gov-corri-libera` (188), `it-b1-gov-cucina-unesco` (299)
  - B2 · Kl. 12/13 · Abitur Teil A: `it-b2-gov-italofonia` (419), `it-b2-gov-norcia-basilica` (266)
  - Aufgabentypen: Einfach-/Mehrfachauswahl, vero/falso, Kurzantwort auf Italienisch, Notizen (note_fill); Wortschatz vor dem Hören (8–10 Wörter); „Vor dem Hören“: erst Aufgaben lesen, den Text auf der Seite erst nach dem Lösen; B2 mit Weiterdenken-Auftrag zu Bildern/Wiederholungen der Rede.
- **Offen / ehrlich:** Die Videos selbst konnten nicht angesehen werden (der Player auf governo.it ist YouTube, im Arbeitsnetz gesperrt): Wortgleichheit von Rede und Text und die Länge (Schätzung 1,5–3,5 min aus der Wortzahl, je Paket in `reviewNotes`) bitte einmal am Video prüfen, dann `reviewStatus` auf `checked`. Alle fünf sind Botschaften der Regierungschefin (politische Rede; Aufgaben fragen nur Inhalte ab). Die Abitur-Karte sagt weiter „Hörverstehen im Abiturformat ist noch im Aufbau“; der Hinweis „Hörübungen auf B2 gibt es noch nicht“ im Hörkatalog entfällt automatisch, weil es jetzt B2-Pakete gibt.
- **UI:** Hinweis am Link-Player neu formuliert (ohne „BBC, NPR, TED“; „Lies zuerst die Aufgaben. Steht dort auch der Text, lies ihn erst nach dem Lösen.“), eigener „Keine Mitschrift“-Satz für Link-Pakete; i18n in `werkzeuge/i18n/rows_b8hoeren21.py`.
- **Belege:** wörtlich wie auf governo.it, nur gerade Apostrophe typografisch (’) wie im übrigen Bestand (Regel aus uebung.e2e „typografische Apostrophe“); `citation` behält die Originaltitel.
- **Tests:** `portal/tests/hoeren21.test.cjs` (in `npm test`: Range-Logik des Service Workers, Pakete, Belege gegen den hinterlegten Wortlaut `tests/fixtures/governo-wortlaut.json`), `offline.e2e.cjs` zwei neue Schritte (offline: Audio vorab gespeichert, `Range: bytes=0-1023` → 206 mit richtigen Kopfzeilen, Suffix/offenes Ende/416, `<audio>` erreicht readyState ≥ 2 und springt; ohne versionen.json: erste Teilanfrage lädt die Datei einmal ganz und speichert sie). `uebung.e2e.cjs` Schritt LP-9 trägt jetzt selbst eine Antwort ein (vorher hing er zufällig am Zustand aus Schritt LP-5, der durch die neuen Pakete eine andere Übung trifft).

### 7k-b22-korrektur · Build 22: Korrektur Oberstufe Kl. 11–13 nach der Nachprüfung von Build 21 (24.12.2026)
Grundlage: `runde22/nachpruefung-b21-oberstufe.md` (N22-01 … N22-21). IDs unverändert, alle geänderten Pakete `reviewStatus: unchecked`.
Quellen: `uebergabe/QUELLEN-LIZENZEN.md` (Build 22). Test: `portal/tests/korrektur22.test.cjs` (in `npm test`).
- **N22-01** 102: neuer echter Text – it.wikipedia „Itanglese“ (oldid 152791016), **nur Abschnitt „Dibattito“** (182 nutzt Einleitung und
  „Manifestazioni“); 10 Lücken mit echten Kontexten (sostiene che sia/è, evidenzia come stia/sta, sebbene affidino, benché sia, che ritiene/adotta,
  sarebbe meglio, secondo la sua tesi costituirebbe/costituisce). Titel „Itanglese: il dibattito“. Test: kein Satz von 102 in einem Paket eines
  anderen Jahrgangs (und nicht in 161/182). N22-14 entfällt damit („(cambiare)“ gibt es nicht mehr).
- **N22-02/-03** Ablenker 184 g5 `sarebbe|fosse|era`, g7 `conserverebbe|conservasse|conservava`, 190 g3 `significherebbe|significasse|significava`.
- **N22-04** 184 und 190 mit eigener Erklärung (nur Formen der eigenen Hälfte; Test prüft jedes Beispiel gegen Text/Lösungen). **N22-20** „che esca“.
- **N22-05** steht „si“ vor der Lücke (169, 171), zählt die Form mit und ohne „si“; Hinweis in der Aufgabe. 128 hat keine solchen Lücken mehr.
- **N22-06** 128 = Fortsetzung der Novelle (Wikisource 3861426, S. 131–133, „Di faccia a compare Alfio …“ bis „… non parlava d’altro.“), 15 Lücken;
  wo Verga imperfetto schreibt, aber auch passato remoto geht (rispondeva/rispose, cominciava/cominciò, fingeva/finse, stava/stette), zählen beide.
- **N22-07** 182 q2 rechts nur die Verben. **N22-17** 097: „Non contraddire i fatti del brano; pensieri e piccoli gesti li puoi immaginare.“
- **N22-08 Matteotti (s4)**: Auszug Wort für Wort mit dem amtlichen Protokoll abgeglichen (storia.camera.it `leg27/sed004.pdf`, S. 57–60, 64)
  und darauf umgestellt: Wikisource wich ab (Kommas „o, per meglio dire,“ · „a priori che,“ · „possano esporre, in contraddittorio“ ·
  „veramente, rovinate“, „dico:“ statt „dico;“, „governo“, modernisierte Akzente) und ließ „Molto danno avevano fatto le dominazioni straniere.“
  stillschweigend aus. Jetzt Schreibweise des Protokolls (perchè, poichè, sè, contradditorio, „ha dimostrato, di“), neu der zusammenhängende Teil
  „A rinforzare tale proposito …“ mit Zwischenrufen (Vi scotta la milizia!, Presidente: si attenga all’argomento, E le guardie rosse?) –
  ≈ 700 Wörter (eA „circa 600–700“). Muster (B.1–B.3) angepasst; N22-09 („elezione della maggioranza“ raus), N22-10 („convalida“ raus),
  N22-11 (Premessa „da Wikipedia, adattata“, Quellenzeile „nach Wikipedia bearbeitet, teilweise wörtlich“), N22-12 (Länge), N22-13
  („estrema sinistra“ = Sitzordnung, keine Parteizuordnung). Bleibt `unchecked`, aber nicht mehr Arbeitsfassung-bedürftig.
- **N22-15** neue Direktive `#lehrplan-übung` in `werkzeuge/grammatik.py` (Lehrplanbezug je Übung) → s2 „Sachtexte vergleichen, Quellenkritik“.
  **N22-16** q5 „per quasi ogni misura della vetta“, Muster „il dato più recente (dicembre 2025)“.
- **N22-18** Deutsch im italienischen Text (nur Kl. 11–13): Lesetitel „(nach Wikipedia, bearbeitet)“ → „(da Wikipedia, adattato)“, „(Wikipedia,
  gekürzt)“ → „(da Wikipedia, ridotto)“, „(gekürzt)“ → „(testo ridotto)“; „Mehr Übung.“ aus 171 (Badge reicht). Kl. 8–10 bewusst unverändert.
- **Kl. 11 «…»**: 46 Fundstellen behoben (anno4/*.txt, anno5/anno6 sprachmittlung). `werkzeuge/anfuehrungszeichen.py` prüft jetzt Kl. 11–13
  und nimmt Aufgaben mit `answerLanguage: "de"` (IT → DE) aus; der F16-17-Test in `oberstufe21.test.cjs` ebenso.
- N22-19 (171 ↔ 170) und N22-21 (156): kein Handlungsbedarf laut Bericht, nicht geändert.

### 7k-b24-schueler · Build 24: Schüler-UI nach Runde 23 (S23-01 … S23-24) (24.12.2026)
Grundlage: `runde23/schueler-ui.md`. CSS als ein Block „Build 24 · Schüler-UI“ am Ende von `app.css`, Texte in `werkzeuge/i18n/rows_b24schueler.py`.
Tests: `uebung.e2e.cjs` und `inhalte12.e2e.cjs` (Schritte „B24 …“).
- **S23-01** `resultBanner` (views.js): auch nach einer Abgabe ohne Bewertung ein nächster Schritt (`offenWeiterHTML`): „Nächste Übung“ im Thema,
  sonst „Zurück zum Thema“ bzw. „Alle Hörübungen“; nicht in Klassensitzung/Aufgabe (dort hängt aufgabe.js „Nächste Aufgabe“ an).
- **S23-08** `submitLabelHTML(again, x)`: ohne bewertbare Frage „Abgeben und vergleichen“ (kurz „Abgeben“, erneut „Erneut abgeben“).
- **S23-02** `hoerZielRang` (views.js): Hörliste und „Hörverstehen für dich“ nach Klasse (Kl. 8/9 A1/A2, Kl. 10/11 B1, Kl. 12/13 B2 zuerst;
  Lehrkräfte und ohne Klasse wie bisher). Weblink-Karten mit ↗ statt ▶ (`.lcard-play.is-extern`).
- **S23-03** `hoerVorherHTML`: Weblink-Hören zeigt „Zuerst die Fragen lesen“ (alle Aufgaben, voller Wortlaut, antippbar) und „Wörter zu dieser
  Übung“ vor den Aufgaben (bis 899 px; daneben stehen die Aufgaben ohnehin). Die Wörterkarte steht dort statt unten in den Werkzeugen.
- **S23-04** Grammatik: Sprungmarke „Weitere Lehrplanthemen (n)“ unter dem Stufen-Filter → `#gr-extra-lp`. `nextGrammar`: wer im Lernjahr den
  Kern eines Themas geschafft hat, bekommt jeden dritten Tag ein offenes „Extra · Lehrplanthemen“-Thema vorne. Platz der Themen unverändert
  (**offen, Inhaberin**: endgültiger Ort/Name; „Passend dazu“ in der Lektion nicht gebaut, weil der Ort offen ist).
- **S23-05** `CLASSROOM_NOTE_2`: „… zeigen:“, „… mitbringen:“, „Bildimpuls:“, Partner-/Klasseninterview, Klassenumfrage, „in Paaren“ nur für
  Lehrkräfte (184 → 168 sichtbare Notizen). Test über alle Pakete.
- **S23-06** suche.js: Kolloquium → colloquio, Mediazione/Mediation → Sprachmittlung, Abitur → Prüfungsteile, „Teil A“/„Teil B“ als Begriff;
  Grammatik nach genauem Titel, Titel enthält, eigenem Jahrgang; neue Gruppe „Übungen“ (eigener Übungstitel, z. B. Malpelo); Themenwortschatz und
  Redemittel als Wortlisten-Treffer.
- **S23-07** Abitur-Karte Kl. 12/13: „Hörverstehen: 2 Hörtexte als Weblink (noch nicht am Audio geprüft).“ (aus den Daten gezählt; ohne B2-Pakete
  bleibt „noch im Aufbau“) und Kachel „Hörverstehen“ → Hörliste auf B2. Damit ist die Entscheidung aus 7k-b21 („noch im Aufbau“ bleibt) auf Wunsch
  der Hauptsitzung ersetzt. Wege brechen jetzt um (vorher ragten ab vier Wege auf dem iPhone über den Rand). Kl. 10: Vorschläge B1 vor A2.
- **S23-09** `promptWahlHTML`: „**3.1** … **3.2** …“ als zwei eingerückte Punkte (Wortlaut unverändert).
- **S23-10** `readingHTML`: „Parole utili“, „Annotazioni“, „Worthilfen“ (Absatz mit „·“) als zugeklappte Liste direkt unter dem Texttitel.
  Nach dem Merge mit „Build 24 · Lehrkraft“: Lernende sehen auch die mehrzeiligen Worterklärungen (`lesetextTeile` → `annot`) oben
  zugeklappt; Lehrkräfte/Beamer und Druck behalten den Kasten am Textende (L23-06).
- **S23-11** Weblink: Chip „ca. 1,5 Min.“ (aus der Beschreibung), in der App (`.native-app`) „Öffnet Safari. Zurück zu daje: oben links ‹◀ daje›.“
- **S23-12** `scalettaVorlage`: Scaletta-Aufgaben mit „divise in …“ haben je Teil eine Zeile im Feld („Introduzione: “ …); gespeichert wird erst
  Getipptes; kein Wortzähler (auch nicht in der Schreibleiste).
- **S23-13** nur „Schreiben (Teil B)“ → „Schreiben“ in Kl. 11 (`abiName`). Einheitliches Namensschema (Prüfungsformate/Abitur-Training,
  „Extra · Lehrplanthemen“, Quellenzusatz Kl. 8–10) **offen, Inhaberin**.
- **S23-14** Fortschritt: „abgegeben“ statt „0 / 0“. **S23-15** Themenkarte ohne Oberzeile, die nur die Abschnittsüberschrift wiederholt.
- **S23-16** `GR_WORTLISTEN` (grammatik.js): Themenseite „Passend dazu“ mit Themenwortschatz/Redemittel (Zuordnung über Lesetexte bzw.
  Zweck in der Listenbeschreibung).
- **S23-17** „Noch nicht fachlich geprüft.“ einzeilig; „Kommt dir eine Lösung falsch vor? Frag deine Lehrkraft.“ unter „Quelle und Hinweise“.
- **S23-18** vor der ersten Antwort „7 Aufgaben“ statt „0 / 9 beantwortet“ (nur bei mehreren Aufgaben mit Teilantworten).
- **S23-20** „(ambito tematico: …)“ als kleine Zeile unter dem Titel (Übungskopf, Themenseite), nicht in der Kopfzeile.
- **S23-21** „Zum Einstieg“ vor dem Text. **S23-22** „-ino“ bricht nicht um (`<span class="nw">` in `rich`). **S23-23** keine Zeile
  „Achte auf: <Thementitel>“ bei Lehrplanthemen. **S23-24** Fortschritt ab Kl. 11: Wortlisten der Lernjahre 1–3 eingeklappt.
- **Nicht gemacht:** S23-19 (Fortschrittsangaben vereinheitlichen; braucht eine Entscheidung zu „im Kern“ vs. „geübt“).
- **Offener Punkt Tastatur + Textblatt (852 px):** nachgestellt (Höhe 852 − 336). Beim Öffnen blieb das Feld sichtbar; beim Tippen rutschte das
  wachsende Feld aber unter das Blatt. Jetzt ruft `luecken-leiste.js` bei Eingabe mit offenem Halbblatt `keepInView` (rAF). Am echten Gerät noch
  einmal prüfen.
### 7k-b23-rest · Build 23: Itanglese Wort für Wort, Texte nur in einer Klasse, italienische Lesetitel überall, Art. 9 und ISPRA (24.12.2026)
Aus den offenen Listen von 7k-b21-oberstufe, 7k-b22-korrektur, 7k-b18-themen1011 und 7k-b19-korrektur. Nur Inhalte (keine Änderungen an
`portal/dist/*.js|css` außer der generierten `stock-data.js`). IDs unverändert, alle geänderten/neuen Pakete `reviewStatus: unchecked`.
Quellen: `uebergabe/QUELLEN-LIZENZEN.md` (Build 23). Test: `portal/tests/rest23.test.cjs` (in `npm test`), Wortlaut der Quellen in
`portal/tests/fixtures/rest23-quellen.json`.
- **Itanglese (102/182)** mit oldid 152791016 neu abgerufen und Wort für Wort verglichen (Test prüft jedes Stück und jede Lücke):
  102 hatte ein selbst gesetztes Satzende („… in sempre più ambiti.“) – jetzt „[…] secondo la sua tesi … in sempre più ambiti […].“;
  182 ohne Abweichung im Fließtext, gekürzte Tabellenzeile „bootare“ jetzt in der Quellenzeile genannt. Quellenzeilen gestrafft (≤ 1000 Zeichen).
- **Texte in zwei Schuljahren:** 177 (Kl. 13) jetzt echter Text „Ora legale“ (Wikipedia, Vor- und Nachteile, EU-Befragung 2018) mit
  gleichem Auftrag (zwei Positionen vergleichen, Lösung, Risiko, Prüfung; Muster nur mit Zahlen aus dem Text). 170 (Kl. 11) jetzt
  „San Marco 1“ (Wikipedia, erster italienischer Satellit) statt eigenem Sputnik-Text; Präpositionen des Originals, Ablenker einzeln geprüft
  (kein „fra“ neben „tra“, kein „per“ als zweite mögliche Lösung). **Rosso Malpelo** Kl. 12 (Anfang, Teil B; Unglück in der Cava) und Kl. 13
  (Ende, Ordnen-Übung `it13-remoto-prod-m2`): verschiedene Stellen, nur in Kl. 12 Teil B → so belassen.
- **Neuer allgemeiner Test:** kein Lesetext (reading.text oder Aufgabentext ≥ 300 Zeichen) mit ≥ 2 gleichen Sätzen (≥ 8 Wörter) in zwei
  Klassen. Begründete Ausnahmen: keine. **Liste OFFEN (58 Paare, Altbestand des b1b2/202-Imports):** eigene gekennzeichnete Übungstexte, die in
  benachbarten Klassen für andere Grammatik wiederverwendet werden (Kl. 8↔9: 202-…; Kl. 10↔11: b1b2-…; Kl. 10/11↔12: 159, 163, 195).
  Die Liste darf nur kürzer werden (der Test meldet auch erledigte Paare).
- **Deutsch in italienischen Lesetiteln Kl. 8–10** wie in Kl. 11–13: „(da Wikipedia, adattato)“, „(da Wikivoyage, adattato)“, „(da Wikipedia,
  ridotto)“, „(testo ridotto)“, „(testo ridotto e leggermente adattato)“; N22-18-Test in `korrektur22.test.cjs` auf alle Klassen ausgedehnt,
  `themen89`/`content`-Tests angepasst. Deutsche Texte (DE → IT) behalten deutsche Titel.
- **Neu `g-it13-lessico-s5`** „Costituzione, articolo 9: un commento (come all’esame, B.3)“: Wortlaut und Quelle wie im Kolloquium, Kommentar
  für die Schülerzeitung mit Einwand; steht unter „Lessico tematico e registro“ (Teil B verlangt drei Aufgaben B.1–B.3).
- **Neu `g-it12-lessico-s2`** „Dal comunicato al giornale radio: i rifiuti urbani nel 2024“: ISPRA-Mitteilung vom 11.12.2025 (CC BY 4.0, auf
  den Note legali geprüft), wörtliche Auszüge; Datenzettel (Tabelle, 7 Werte, Schreibvarianten zählen), zwei Auswahlfragen mit Beleg,
  Radionachricht 110–140 Wörter. Kein Bild übernommen, Zahlen nur als Text/Tabelle.
- **Kl. 10, 20 eigene Texte (7k-b18-themen1011):** ersetzt **089** (Satzzeichen setzen) durch den Anfang von Collodis «Pinocchio»
  (Wikisource, gemeinfrei; Musterlösung = Original). Die übrigen 19 bleiben gekennzeichnet: 001/002/038/051/083/016 (Puzzle- und
  Ordnungsaufgaben, deren Blöcke am eigenen Text hängen), 029/075/056/070 (zwei bzw. sechs Meinungen mit Personen – echte Quelle mit dieser
  Struktur fehlt), 007/053/011 (Bezüge von ci/ne/Pronomen, Wortarten – brauchen dichte Formen im Text), 061 (Umformung „la studentessa“ →
  Plural), 073 (informelle Notiz → Lei), 017 (Präsens → Vergangenheit; möglich mit einer Film-Handlung in Wikipedia, nicht umgesetzt),
  005 (Gegensätze im Text; möglich, nicht umgesetzt), 037/060 (Lese- und Schreibaufgabe zu Schulsituationen).
- **Offen:** fachliche Freigabe; Kl.-12-Doppelungen 159 (↔ 111/081), 163 (↔ 158), 195 (↔ 093/096) und die übrigen OFFEN-Paare; 017 und 005
  wären mit echten Texten machbar; `werkzeuge/gpt_import.py` würde direkte JSON-Änderungen an b1b2/202 bei einem Neuimport überschreiben.

### 7k-b24-lehrkraft · Build 24: Lehrkraft-Review Runde 23 (L23-01 … L23-17) (24.12.2026)
- **Hören nur mit Freigabe (L23-03, Inhaberregel):** `contentList('listening')` filtert für Lernende (`!isTeacher()`) alle Pakete mit `listeningHiddenForLearners(x)`: offene Rechte (`rights: needs_review`), alle `LISTENING_REVIEW_SEEDS` („Keine Freigabe“), Quellen/Prüfhinweise mit „KI-Unterstützung“, „noch nicht ermittelt“ (Kanal unbekannt). Lehrkräfte sehen sie weiter mit Hinweis; keine Daten gelöscht. Lernende sehen derzeit nur die 5 governo.it-Pakete. „Mit Klasse teilen“ nennt solche Pakete („Für Lernende ausgeblendet …“). Testschalter nur für Browsertests der YouTube-Ansicht: `window.DAJE_E2E_ALLE_HOEREN` (wirkt nur mit `DAJE_E2E`).
- **Lesetexte (L23-01/02/06):** `lesetextTeile(x)` (views.js) zerlegt Absätze gleich für App, Beamer und Druck (`hbReading`). Oberstufe (Kl. 12/13; Kl. 11 bei Leseverstehen/Sprachmittlung/Schreiben; ab 200 Wörtern) hat **Absatznummern [1] …** (in App, Beamer, Druck gleich – die verlässliche Fundstelle) und **Zeilennummern je 5. Zeile** am Rand: gemessen über `Range.getClientRects()` (`zeilenNummern`), in App/Beamer ab 520 px Textbreite mit ResizeObserver (Größe, A±, Zoom), im Druck nach jedem Seitenumbruch (`hbPaginate`-Hülle in worksheet.js, zählt über geteilte Seiten weiter). Zeilennummern gelten je Medium (Beamer ≠ Blatt); deshalb zitieren Musterlösungen mit Absatz: `belegAbsatz` hängt an wörtliche «Zitate» die Fundstelle „[3]“ an (App und Lösungsblatt). Worterklärungen („**Annotazioni**“, „**Worthilfen**“, „**Parole utili**“ + `Begriff: Erklärung · …`) als `<dl class="annot">` (Begriff fett, zweispaltig), im Druck eigener Kasten `li.hb-annot`. Beamer: Lesetext ohne 70-vh-Kasten, Seitenspalte nicht sticky.
- **Kleinere:** Material und Druck nennt bei Lese-/Schreibaufgaben nur noch „noch nicht fachlich geprüft“ (L23-04, `workingStatusHTML`); Umfang auf Übungskarten „Text ≈ 490 Wörter → 100–130 Wörter“ (L23-08, keine Minuten ohne Quelle); Hörblatt/Mappe mit offizieller Adresse + QR (L23-09); Beamer-Weblink flach, Knopf im Bild, `scroll-padding-top` gegen die Leiste (L23-10/L23-15); eingeklappter Überblick „Noch nicht fachlich geprüft“ auf der Grammatikseite der Lehrkräfte (Zahl je Klasse, Liste je Klasse → Thema → Übung mit Grund und reviewNotes; L23-11); Niveau-Chip gA / eA / gA + eA aus `catalog.niveau` (L23-12); Medium-Filter nur mit vorhandenen Medien, kein „Stimme“ (L23-13); Teilen-Fenster „1 Übung“ + Hinweis zu freien Texten (L23-14); Mappentitel „Abitur-Training: …“ (L23-17).
- **Nicht umgesetzt:** L23-05 (Wortzahl/Häkchen an die Lehrkraft) – ob `daje_lesson_report` zusätzliche Schlüssel in `p_answers` speichert, ist ohne DB-Zugriff nicht prüfbar; scheitert der Bericht, käme „abgegeben“ nicht mehr an, außerdem müsste der Datenschutztext geändert werden → Inhaber. L23-16/18/19/21 offen (P3, Inhalt/Entscheidung). L23-07, L23-20 beim Lernenden-Agenten.
- Tests: `tests/lehrkraft.e2e.cjs` Schritte „B24 …“; angepasst: e2e (Hörkatalog ≥ 5 für Lernende, Druck als Lehrkraft, Fokus-Modus mit governo-Paket), uebung (Prüfstand mit governo-Paket, YouTube-Schritte mit Testschalter).

### 7k-b24-doppelt · Build 24: Texte nur in einer Klasse – OFFEN-Liste von 58 auf 14 Paare (24.12.2026)

- **Ziel:** Schülerinnen und Schüler treffen denselben eigenen Übungstext nicht in zwei Jahrgängen, und kein Paket verrät die
  Lösungen eines anderen. Je Paar wurde eine Seite durch einen **echten, offen lizenzierten Text** ersetzt (it.wikipedia,
  it.wikivoyage, it.wikinews mit fester Version/oldid; De Amicis, «Cuore», über it.wikisource, gemeinfrei, † 1908). Paket-ID,
  Aufgabentyp, Thema und Grammatikschwerpunkt bleiben; `reviewStatus` „unchecked“; Lösungen sind die Formen des Originals,
  Ablenker, Fehlerstellen, Klammerangaben und Anwendungssätze sind eigene (in der Quellenangabe so benannt).
- **Neu gebaut (20):** Kl. 12: b1b2-163 Sondaggio d’opinione, 195 Ponte di Rialto. Kl. 11: 202 Podcasting, 111 Licenze Creative
  Commons, 185 Modellismo ferroviario, 161 Dizionario, 160 Museo Egizio, 136 Raccolta differenziata, 120 Orto botanico di Padova,
  146 Matera (Wikivoyage), 112 Bebe Vio, 106 Pane di Altamura, 192 Imposta di soggiorno, 143/149 «Cuore»: Il mio compagno Coretti.
  Kl. 10: 081 Europeana, 099 Grembiule, 083 «Cuore»: Una disgrazia (Ordnen A–J), 038 «Cuore»: Una palla di neve (Ordnen A–J).
  Kl. 9: 202-148 Wikinews „Auguri dallo spazio“ (futuro). Quellen und Bearbeitung: `uebergabe/QUELLEN-LIZENZEN.md`, Abschnitt Build 24.
- **Test:** `portal/tests/rest23.test.cjs` Abschnitt 6 prüft gegen `portal/tests/fixtures/rest24-quellen.json` (Wortlaut der
  Quelle): Lücken mit Kontext wörtlich in der Quelle, richtige Antworten zählen, Ablenker/Zusatzwörter zählen nicht, Korrekturen
  ergeben den Originaltext, Ordnungsblöcke in Quellreihenfolge, «Zitate» in Erklärungen stammen aus Text oder Aufgabe, oldid,
  Lizenz, Eintrag in QUELLEN-LIZENZEN.md. Prüfung der Gemeinfreiheit für Wikisource jetzt im Format „Gemeinfrei: … gestorben“
  (content.test).
- **Bleibt offen (14 Paare, nur Kl. 8 ↔ 9, Begründung je Zeile in OFFEN):** 202-018|164, 041|192, 081|166, 084|134, 084|177,
  109|110, 109|111, 109|116, 121|177, 137|167, 145|167, 166|187, 167|168, 181|189. Echte Texte, die den Grammatikstand
  (inhalt89: Kl. 8 ohne imperfetto/futuro, Kl. 9 ohne congiuntivo imperfetto, keine pronomi doppi) und das Wortschatzprofil
  Kl. 8 einhalten und zugleich die geübte Form oft genug enthalten (bello/quello, passato prossimo + imperfetto, -mente,
  Dialoge mit modali/cortesia), wurden in diesem Build nicht gefunden. Möglich: Wikinews-Meldungen (CC BY 4.0) für die
  passati-Pakete der Kl. 9 (134, 177, 192) – Suche begonnen, kein passender Text.
- **Offen außerdem:** fachliche Freigabe der 20 Pakete; `werkzeuge/gpt_import.py` würde direkte JSON-Änderungen an b1b2/202 bei
  einem Neuimport überschreiben.

### 7k-b25-korrektur · Build 25: Korrektur nach der Nachprüfung der Builds 23/24 (N25-01 … N25-16) (24.12.2026)
Nur Inhalte plus eine kleine Anzeigeänderung (Wortkasten mit Buchstaben). IDs unverändert, alle geänderten Pakete `reviewStatus: unchecked`.
Test: `portal/tests/korrektur25.test.cjs` (in `npm test`), dazu Schritt „Wortkasten Ordnen A–J“ in `tests/uebung.e2e.cjs` (393×852).
- **202-148 (Kl. 9):** Satz 3 der Anwendung sachlich richtig („Alcuni esperti hanno risposto alle domande del pubblico e dei giornalisti“),
  neutraler Auftrag; Erklärung nennt „è stata denominata/data“ als passato prossimo im Passiv; Stufe „leicht“ (3 Lücken).
- **Akzeptanz:** 120 la/una (g11), un/il (g7, g10); 099 di/in (g6); 111 In sostanza/Dunque austauschbar (g4, g7), g8 auch „tuttavia“;
  ISPRA c7 „214,4 euro/abitante“, „214,4€“, „… per abitante“, „… all’anno“, c1 „+ 2,3 %“, „+2,3 per cento“. Dafür kennt
  `werkzeuge/grammatik.py` jetzt „\/“ als Schrägstrich in einer Lösung (sonst trennt „/“ die Varianten).
- **160 (Kl. 11):** kein passato remoto mehr zu bilden (Lehrplan: nur erkennen). fu inviato / venne posta / fu pubblicato stehen im Text
  und werden im Auftrag genannt; neue Lücken aus dem Original: „era stato“ (trapassato prossimo), „regolato“ (Partizip). 9 Lücken.
- **038:** zweite schlüssige Reihenfolge A–C–H–E zählt (g5 H/C, g6 C/H). **Glossen Kl. 10** mit passato prossimo (038, 083).
- **083/038** jetzt im Thema „Un romanzo per ragazzi: «Cuore»“ (Extra · Lehrplanthemen) statt „2 · Vivere all’estero“.
- **Wortkasten aus einzelnen Großbuchstaben** (Ordnen A–J): `views.js` lässt die Buchstaben groß (kein `ixKlein`) und setzt
  `.word-bank.is-buchstaben`; CSS-Block „Build 25 · korrektur“ am Ende von `app.css`: im Handy-Streifen umbrechen statt seitlich scrollen.
- **Texte/Quellen:** 177 Terna-Satz wieder vor der Zahl, Muster „In Italia, secondo Terna, …“ und klarerer Schlusssatz; 170 „diventata“
  (Quellenzeile: „Concordanza corretta“); «[…]» in 081, 099, 083 (J); 089 „ebbe visto = aveva visto“; 102/182 Versionsgeschichte einmal;
  146 Version vom 19.4.2026; ISPRA ohne erfundenes Tagesdatum („Dezember 2025“ laut Seitenadresse); it13-lessico-s5 in der du-Form
  (auch italienisch: Scrivi/Porta/considera) und „(circa 250 parole)“.
- **Wikisource live geprüft** (index.php `action=render`, API weiter 429): Cuore 3681340, 3681250, 3681323 und Pinocchio 3720659 stimmen
  mit den Fixtures überein (siehe QUELLEN-LIZENZEN.md, Build 25).
- **Offen:** fachliche Freigabe; scoreAnswer bewertet Lücken einzeln – in 038 würde „C“ in Platz 5 und 6 zugleich zählen (benutzte Chips werden nur
  ausgegraut, Tippen bleibt möglich); 195 g9 „restaurato“ (nur über Weltwissen ausschließbar) bleibt.

### 7k-b26-offen · Build 26: offene Punkte aus 7k-b24-doppelt und 7k-b25-korrektur (25.12.2026)
Test: `portal/tests/offen26.test.cjs` (in `npm test`), dazu in `tests/uebung.e2e.cjs` die Schritte „B26“ (393×852; einzeln mit `NUR="B26"`).
- **Wortkasten: benutztes Wort gesperrt.** Ein eingesetztes Wort ist `aria-disabled` (grau, durchgestrichen, `cursor: not-allowed`) und
  reagiert weder auf Antippen noch auf Ziehen noch im Handy-Blatt; es wird frei, sobald es aus der Lücke entfernt wird. Steht ein Wort
  mehrfach im Kasten (Lösungen + Zusatzwörter, `data-ix-n`), ist es erst nach so vielen Einsätzen gesperrt; „più volte/mehrmals“-Kästen
  (`data-reuse`) sperren nie. Der Zustand wird schon beim Aufbau gesetzt (gespeicherte Antworten). Ordnen-Aufgaben (`ordering`, Zuordnen)
  verschieben Karten ohnehin und brauchten keine Änderung. Selbst tippen bleibt möglich.
- **Wertung Ordnen mit Buchstaben** (`singleUseGaps` in `content-contract.js`): Sind alle Lösungen einzelne Großbuchstaben und die ersten
  Lösungen verschieden (10 Pakete: 202-126, 202-175, b1b2-001, -038, -051, -067, -083, -162, -187, -196) oder ist `singleUse: true` gesetzt
  (neu im Vertrag), zählt jede Antwort nur so oft, wie sie unter den ersten Lösungen steht – bei Buchstaben einmal, die erste richtige Stelle.
  038 „C“ in Platz 5 und 6 → 9/10, Platz 6 rot. `assessAnswer`, `scoreAnswer` und die Markierung je Lücke nutzen dieselbe Funktion.
  Normale Wortkästen sind unverändert.
- **\*\*fett\*\*/\*kursiv\***: Lückentexte (`gap_fill`) laufen jetzt wie `gap_choice` über `gapHTML` (erst escapen, dann auszeichnen) – App,
  Druckblatt und Hörblatt; außerdem die deutsche Anweisung bei „Anweisungen: Deutsch“, Unterrichtsnotizen („Zum Einstieg“) und das
  Lösungsblatt im Druck. Browser-Durchlauf aller Pakete mit Sternchen (Lehrkraft, geprüft): danach keine wörtlichen ** mehr (vorher:
  it11-remoto-m1/-l2 im Lückentext, ecco2-infinito-verbi-* in der Notiz). Daten blieben unverändert. Deckt auch QA-Runde 26 F26-03
  (`noteList`: „_Al posto tuo …_“, 37 Pakete) und F26-04 (gap_fill, it11-remoto-m1, it13-remoto-prod-m3 „_Divina Commedia_“) ab:
  Schritt „B26 Markdown“ öffnet alle 39 gemeldeten Pakete (`tests/fixtures/offen26-markdown-ids.txt`) als Lernende und Lehrkraft und
  findet keine wörtlichen `**`, `__`, `_…_`, `*…*` (mit `esc` statt `rich` in `noteList` schlägt er fehl – gegengeprüft).
- **Kl. 8 ↔ 9: OFFEN-Liste 14 → 0** (`rest23.test.cjs`). Je Gruppe wurde eine Seite ersetzt, so dass kein Paar mehr gemeinsame Sätze hat:
  084 + 121 „Capsula del tempo“, 018 „Biblioteca Salaborsa“/„Sala Borsa“, 041 „Bottega“, 181 (Aufgabe 1) „Cartapesta“, 167 „Steve Wozniak“
  (alle Kl. 8, nach Wikipedia vereinfacht: presente/passato prossimo, Worthilfen, Wortschatzprofil 5–8 %, 041 14 % mit Lösungswörtern),
  109 (Kl. 9) „Piedibus“ mit zehn neuen Leseaufgaben (IDs q1r1–q1r10 wie bisher). 166 (Modalverben, Dialog im Kulturzentrum) hat jetzt
  keinen Lesetext mehr, sondern zehn eigene Einzelsituationen – ein echter Dialog im Kl.-8-Profil war nicht zu finden. IDs, Aufgabentypen und
  Grammatikschwerpunkte bleiben; Titel nennen das neue Thema; alle `reviewStatus: unchecked`. Quellen: `uebergabe/QUELLEN-LIZENZEN.md`, Build 26;
  Klartext der Abschnitte in `portal/tests/fixtures/offen26-quellen.json` (Test: jede Zahl und jeder Name des Textes steht in der Quelle;
  benannt sind „negli Stati Uniti“ (nur zu Boston, steht in der Voce) und „Verrocchio“ statt der Schreibung „Verocchio“; Build 27:
  „in Francia“ und „Atlanta, negli Stati Uniti“ entfernt, Normandie „nel cimitero americano“ wie in der Voce, siehe 7k-b27-korrektur).
- **Offen:** fachliche Freigabe der 8 Pakete; im Handy-Blatt lässt sich ein gesperrtes Wort nicht direkt umsetzen (erst die andere Lücke mit
  einem anderen Wort füllen oder „Selbst schreiben“); `werkzeuge/gpt_import.py` würde die 202-Pakete bei einem Neuimport überschreiben.

### 7k-b27-korrektur · Build 27: Korrektur nach der Nachprüfung von Build 26 (N27-01 … N27-16) (25.12.2026)

Nur Inhalte der 8 neu geschriebenen Pakete (grundstock/grammar/g-daje-202-*.json → `bundle_stock.cjs`); IDs, Aufgabentypen und
`reviewStatus: unchecked` bleiben; `content-contract.js`/`sameText` unverändert (Varianten je Lücke in den Daten).
- **N27-01/02 (P1) 084 + 121:** „Atlanta, negli Stati Uniti,“ → „Atlanta“; „In Normandia, in Francia,“ → „In Normandia, nel cimitero
  americano,“ (Voce: „Cimitero e monumento alla memoria americano in Normandia“), Worthilfe „il cimitero = der Friedhof“. QUELLEN-LIZENZEN-Zeile
  angepasst („negli Stati Uniti“ nur zu Boston, aus der Voce). `offen26.test.cjs`: „Francia“ nicht mehr in der Allgemeinwissen-Liste,
  Fixture-Liste `_nicht_in_der_quelle` (Test: diese Wendungen fehlen im Text). 121: Worthilfe „il sacerdote (pl. i sacerdoti)“ gekürzt (Auftrag ≤ 1000 Zeichen).
- **N27-03/09 018:** g9 nur „antico“ („dell’interno giardino“ falsch), g8 behält interno/antico; „la Virtus Bologna“ → „la squadra di pallacanestro Virtus“.
- **N27-04/05/06 109:** zusätzliche richtige Antworten (q1r4 Jacken, q1r6 „L’ha inventata …“/„È stato …“, q1r10 „con i piedi“/„Vuol dire …“).
- **N27-07 084:** je Lücke „inf (tempo)“, „inf – tempo“, „inf — tempo“; g9/g10 zusätzlich „presente indicativo“/„indicativo presente“.
- **N27-08/10/11/16 166:** Satz 9 „sapere + Infinitiv“ (usare bene la macchina fotografica), Satz 6 „la sala del corso di fotografia“,
  Satz 4 „il cellulare“, Satz 8 „Se volete fare il corso“; Lösungen unverändert.
- **N27-12/14 181:** g4/g6 grandi ↔ famosi beide richtig; Worthilfen „il Cinquecento“, „il Settecento“, „la metà“ – bewusst ohne
  „la seconda metà …“ aus dem Vorschlag, weil das die Lösung von g13 („seconda“) verraten würde.
- **N27-13 041:** Erklärung (it/de) nennt „Una bottega“/„un artista“ statt „sempre «una» o «un»“.
- **Quellenzeile sichtbar:** 018/041/121/167/181 (kein Lesetext) haben die volle Angabe nur unter „Quelle und Hinweise“ (zugeklappt);
  jetzt steht im Auftrag „Completa il testo (da Wikipedia, adattato) …“ / „Ergänze den Text (nach Wikipedia, bearbeitet) …“.
- **N27-15** (084 ↔ 121 gleicher Text, 084 nennt die Formen von 121): nur Hinweis, nicht geändert (Sequenz Erkennen → Bilden).
- Tests: `tests/korrektur27.test.cjs` (npm test, scoreAnswer/assessAnswer für alle neuen Varianten, „interno“ in 018 g9 abgelehnt),
  `offen26.test.cjs` (Abwesenheit der Ortsangaben), `uebung.e2e.cjs` Schritt „B27 Quelle“ (Browser, 393×852).
- **Offen:** fachliche Freigabe der 8 Pakete.

### 7k-b27-fehler · Build 27: Fehler aus der QA-Runde 26 (F26-01, -02, -05 … -12) (25.12.2026)
Grundlage: `scratchpad/runde26/fehler.md`; Skripte/Messungen dieser Runde: `scratchpad/b27fehler/`. Kein DB-Zugriff. Speicher-Schlüssel unverändert.
- **F26-01 Speicher robust:** `read(key, fallback)` (app.js) liefert den Ersatzwert, wenn die Art nicht passt (Liste/Objekt/Text/Zahl/Wahrheitswert;
  Ersatz `null` = ohne Prüfung). Der Eintrag selbst bleibt liegen, nichts wird gelöscht. Zusätzlich: `sharedPackages`/`klStorePackages`/`receiveShared`
  überspringen Nicht-Objekte, `hwInbox` nur Einträge mit Code + Liste, `klStore` sorgt für `sessions` als Objekt aus Objekten, `klMyItems` nur Text-IDs,
  `klQueue` nur Objekte, `grRecent`/`grRemember` nur Listen. `daje-auth-v1` mit Datenmüll (Zahl/Text/Liste/kein JSON) wird beim Start entfernt
  (`sbSitzungOk`, konto.js) – vorher lud das die Supabase-Bibliothek und warf. Konto-Abgleich `syncApply`: Werte mit falscher Form (`syncFormOk`:
  `daje-geteilt-v1`/`daje-mappen-frueher-v1` Liste, alle anderen Objekt) werden nicht übernommen, der Gerätestand bleibt.
- **F26-02 Satzergänzung „mehrere Lösungen“:** `completionCheck(it, given, q)` (content-contract.js) mit `scStuffed`/`scTooLong`: Aufzählungen mit
  / | ; oder bzw. or zählen nie; mit „,“ „o“ „oppure“ nur, wenn daneben ein Gegenkandidat steht (gleiche Lösung mit einem anderen Wort, Lösung eines
  anderen Satzes, bei Ein-Wort-Lösungen ein Wort aus den anderen Lösungen). Ausnahmen: Kontrast „non …, …“, genau der Mustersatz (auch „A. / B.“),
  weitere eigene Lösungen. Längendeckel max(2× längste Lösung + 25, Mustersatz + 25, Satzanfang + Lösung + 25) Zeichen. Rückmeldung am Satz
  („Bitte nur eine Lösung …“ / „Zu lang …“, i18n `rows_b27fehler.py`). Test `tests/fehler27.test.cjs` (in `npm test`): 5.800 richtige Antworten
  bleiben richtig, Aufzählungen der 174 Befund-Pakete (`tests/fixtures/sc-stuffing-ids.txt`) zählen nicht.
- **F26-05 Ladeanzeige:** `index.html` hat in `<main>` eine kleine Ladeanzeige (`.boot`: „daje“, „Wird geladen …“, drei ruhige Balken, nach 8 s ein Satz
  zum langsamen Netz; Stil inline im `<head>`), die die erste Ansicht ersetzt. Ein Inline-Skript setzt Hell/Dunkel vor dem ersten Bild wie in den
  Einstellungen (`ecco-look-v1`, sonst System). Rahmen (Seitenleiste/Kopf/Fuß) bleiben unsichtbar, solange die Ladeanzeige steht (Notfall nach 30 s
  statt 2,5 s – kein Aufblitzen des alten Fußes). Gemessen (slow 4G + 4× CPU, gzip, iPhone): FCP 6,5 s → 4,0–4,5 s (Ladeanzeige), first-paint 3,6 s
  (gleich, app.css bestimmt ihn), shell-ready ≈ 14 s (gleich; wartet auf stock-data.js, 1,2 MB gz). **stock-data.js** ist schon `defer`; `async` oder
  nach dem ersten Bild laden geht nicht ohne Verhaltensänderung (acht Aufrufer lesen `STOCK_PACKAGES` synchron beim Start, siehe 7k-b13) – nur mit
  dem großen Umbau (Index + Teile je Lernjahr, `await`).
- **F26-06 Fokus:** Nach „Antworten korrigieren“ bekommt das Ergebnis (`.result-banner`, `tabIndex -1`) den Fokus ohne Scrollen (`resultFocus`,
  portal.js); Ring nur bei Tastatur.
- **F26-07 Suche:** Treffer nach 150 ms Tipp-Pause (`suFlush`), Leeren/Enter/Vorschlag sofort; Ergebnis identisch.
- **F26-08 Merkkasten-Tabellen:** Ist die erste Zeile Spaltenname (fett, typische Namen oder leere Ecke „| | io | tu |“), steht sie zusätzlich als
  unsichtbarer `<thead class="sr-only rt-srhead">` mit `<th scope="col">`; die sichtbare Zeile hat `aria-hidden`. Bei leerer Ecke tragen die ersten
  Zellen der Zeilen `role="rowheader"`. Sichtbare Gestaltung unverändert (alle Layout-Regeln hängen an `<td>`; deshalb keine `<td>`→`<th>`-Umstellung).
- **F26-09:** „Quelle und Hinweise“ wird übersetzt (i18n-Ausnahme jetzt `.listen-sources > :not(summary)`; Quellenangaben bleiben im Original).
  „Deine Notiz zu dieser Übung“ war in EN schon übersetzt (Lehrkraft: „Note for lesson planning“).
- **F26-10:** Absende-Knöpfe des Übungsformulars sind während der Korrektur gesperrt (kein „Form submission canceled …“ beim Doppelklick);
  bleibt das Formular stehen (z. B. leer abgegeben), sind sie sofort wieder frei.
- **F26-11 Inhalt:** g-daje-202-112 q2 und g-daje-b1b2-021 q2 von `open_answer` zu `gap_fill` (Schlüssel aus der Musterlösung; 112 g5 zusätzlich
  „sul“ quaderno, 021 g4 utilissimi/utilissime, g5/g7 „relativo“ oder „relativo di maggioranza/minoranza“); g-daje-202-200 q2 und g-daje-b1b2-031 q2:
  Lücke steht jetzt im Satz statt „__ … → ___“. IDs gleich, alle vier `reviewStatus: unchecked`.
- **F26-12 Supabase beim Start:** Geprüft mit umgeleitetem DNS (alle Verbindungen zu *.supabase.co gezählt, auch an Playwright vorbei): ohne Konto
  geht beim Start genau **eine** Anfrage raus – die Korrekturen der Redaktion (`ovrFetch`, im Leerlauf, ≤ 1×/6 h, ohne SDK/Cookies/Referrer, 7k-b13).
  Kein preconnect, kein SDK, kein Service Worker. Der einzige ungewollte Weg (kaputtes `daje-auth-v1` → SDK + Anfrage) ist behoben.
  **Offen (Entscheidung Inhaberin):** auch die Korrekturen-Abfrage erst nach einer Konto-/Klassenaktion? Dann erreichen Korrekturen/Entfernungen
  der Redaktion Lernende ohne Konto erst mit der nächsten Veröffentlichung (Alternative: Korrekturen beim Veröffentlichen als Datei mitliefern).
- **Tests:** neu `tests/robust27.e2e.cjs` (kaputter Speicher: alle 61 Schlüssel × 8 Werte zugleich + anfällige Schlüssel einzeln, `VOLL=1` ganze Matrix;
  gültige Daten unverändert; Konto-Abgleich; Auth-Müll; Supabase beim Start; Fokus; Doppelklick; Satzergänzung im Browser; Suche; Kopfzellen;
  EN-Übersetzung; Ladeanzeige hell/dunkel) und `tests/fehler27.test.cjs`. Angepasst: `gestaltung.e2e` (Suche wartet auf Treffer), `rundgang.e2e`
  (Suche mit Enter), `uebung.e2e` (Zeilenzählung ohne unsichtbaren Kopf).

### 7k-b27-darstellung · Build 27: Darstellung – Gestaltungsstufen ergänzt, Lückenliste als Spalte, Stopp bei Weblink/Hörkatalog/Fortschritt (25.12.2026)
Grundlage: `runde26/darstellung.md` (D26-01 … D26-25). CSS nur im Block „Build 27 · Darstellung“ am Ende von `app.css`; keine alte Regel gelöscht.
Texte: `werkzeuge/i18n/rows_b27darstellung.py`. Test: Schritte „Darstellung B27 …“ in `portal/tests/gestaltung.e2e.cjs`.
- **Stufen** (`:root`): `--fs-cap 12px`, `--chip-h 26px`, `--btn-h-lg 50 / --btn-h 44 / --btn-h-sm 36`, `--card-pad 20 (Telefon 16) / --card-pad-y 18`,
  Schatten `--e1` (Kachel) · `--e2 = --lift` (Karte) · `--e3` (Leiste/Blatt). Angewandt auf: Knöpfe in #main/Fenstern (44 px, 15 px; vorher 42/44, 14/15),
  kleine Chips (Niveau, Stufe, Meta, „Noch nicht geprüft“: 26 px statt 23/25/27), Karten-Innenabstand (next-card, jg-wahl, tdc, note-card, panel …),
  Überzeilen (650), Fußzeilen-Links (13 px). Fließtext bleibt 16 px: 17 px bricht in der Lückenliste auf dem iPhone mehr Zeilen um und verlängert den
  Wortkasten-Lückentext um ~10 % (896 → 986 px); kein Überlauf, aber schlechter – deshalb nicht umgestellt.
- **D26-01:** `portal.js ergebnisAbstand()` scrollt das Ergebnis unter den schlanken iPhone-Kopf (Höhe über `.ex-kopf-mass`, da der Kopf erst nach dem Scrollen erscheint).
- **D26-02/11:** `views.js gapZeilen()` legt in der Listenform jede Zeile in `<span class="gl">` (Flex-Zeile, Feld bündig rechts, Haarlinie). Die rote Fehlerziffer
  `sup.gap-n` sitzt als Abzeichen an der Kapselecke (Liste: absolut; Fließtext: ohne Breite im Textfluss); am Beamer ausgeblendet (dort steht `.bm-gapno`).
- **D26-05 (Stopp):** Weblink-Player: ein Satz „Öffnet Safari · zurück oben links „◀ daje““ (nur App) und „Lies zuerst die Aufgaben. Steht dort auch der Text, lies ihn erst nach dem Lösen.“ statt zweier Absätze (der Satz ist in hoeren21.test geschützt).
- **D26-06 (Stopp):** Hörkatalog für Lernende: Suche/Filter erst ab 9 Hörübungen (`.page.is-wenige`), Sprach-Chip nur bei mehreren Sprachen (`einSprache()`),
  „Noch nicht geprüft“ als Punkt in der Metazeile, Beschreibung auf dem Telefon einzeilig. Lehrkraft-Ansicht (15 Pakete) unverändert mit Suche.
- **D26-07/08/09:** Werkzeug-Kacheln immer 3 Spalten, Symbole auf einer Höhe; Lernjahr-Reiter ab 700 px gleich breit über die Spur; Stufen-Zeile auf dem Telefon mit
  Ausblendung; Platzhalter „Thema suchen“ / „Material suchen“.
- **D26-10:** Wortkasten-Streifen bricht um (zwei Zeilen sichtbar, dann senkrecht scrollen), kein seitliches Scrollen mehr.
- **D26-12:** Beamer-Leiste deckend; beim Lesen nach unten tritt sie ganz zurück (statt 30 % Deckkraft über dem Text), `#main` beginnt 64 px tiefer.
- **D26-13 (Stopp):** „Mein Fortschritt“ leer: Überzeile, Titel, ein Satz, Knopf „Erste Übung“ (→ Grammatik); Konto-Hinweis/„keine Note“ erst mit Ergebnissen.
- **D26-14/15:** Niveau-Karte Kl. 12/13 in einem Satz; Trennpunkt der „Für heute“-Zeile mit geschütztem Leerzeichen; Themen-Überzeile `grEyebrow()` = „Kl. 8 · La città“,
  Stufe („Per cominciare“) als Chip unter dem Titel.
- **D26-16/17:** Unterrichtsfenster: Beschreibung, die den Titel enthält, entfällt; eine Faktenkachel ganze Breite; Druckknöpfe auf dem Telefon 1 + 2.
  Lehrkraft-Start „Klassensitzungen“: ein Satz + Knopf, Freischaltung/Datenschutz hinter `details.tdc-mehr` „Mehr dazu“.
- **D26-18:** 861–1399 px in der Übung (Seitenleiste aus): einspaltige Übung mittig, 920 px, Korrigieren-Knopf innerhalb der Spalte.
- **D26-19/20:** Zuordnen auf dem Telefon kompakter (Zeile 6 px Innenabstand, Ablage 44 px), Ablage-Spalte oben bündig. Fokus-Modus: Formular mindestens
  Bildschirmhöhe, die Leiste dockt unten an.
- **P3:** schlanker Kopf 97 % deckend (D26-21), alte Meldung verschwindet beim Seitenwechsel (D26-22, `nav()`; Meldungen der letzten 600 ms bleiben),
  Aufgabennummer immer ruhig (D26-23), Segment im Dunkelmodus deutlich (D26-25).
- **Bewusst gelassen:** „Weiter“ im Kategorien-Stapel bleibt umrandet, bis alle Wörter zugeordnet sind (S12-08), und die innere „‹ 1/10 ›“-Navigation bleibt
  (Punktreihe wäre neue Bedienung); Weblink-Beschreibung im Kopf (Inhaltstext) nicht gekürzt; Hörkarten-Cover bleiben orange; Titel „Zahlen, Uhrzeit, Datum“ unverändert.
- **Tests angepasst:** `e2e.test.cjs` (Katalogsuche in der Lehrkraft-Ansicht, wenn Lernende < 9 Hörübungen haben), `lehrkraft.e2e.cjs` („Mehr dazu“ öffnen),
  `gestaltung.e2e.cjs` B9-Drücken (Textknopf in den Blick scrollen).

**Nachträge 7k-b27-darstellung (nach Koordination):**
- K27: Bei 393 px mit Maus/Trackpad standen die Tastenkürzel in der einzeiligen Korrigieren-Leiste und drückten „Korrigieren“ links ab (g-daje-202-018). ≤699 px: `.ex-kuerzel` in der Leiste aus, Hauptaktion `flex-shrink: 0; min-width: max-content`. Test: gestaltung „Darstellung B27 (K27)“ (393 Maus, 393/375 App, sehr große Schrift; 018/003/012).
- Ladeanzeige (F26-05 aus Build 27 · Fehler) an die Stufen gebunden: `--fs-2xl`/`--fs-sm`/`--fs-xs`, `--r-xs`, Balken im Dunkeln `--fill-2` (mit `--fill` kaum sichtbar).
- Merge: Lückenliste (`gapZeilen`) trennt jetzt auch an `<br>` (Markdown-Lückentext aus Build 26 offen); Ergebnis-Scroll behält `ergebnisAbstand()` und ruft `resultFocus()` aus Build 27 · Fehler.

### 7k-b28-hotfix · Build 28: Hotfix zweier Rückschritte aus Build 27 (R28-01 … R28-07) (25.12.2026)
Grundlage: Nachprüfung runde28/nachpruefung.md (HEAD 781f1db).
- **R28-01 Lückenliste:** `gapListe()` (views.js) nur noch, wenn JEDE Zeile genau eine Lücke hat und danach nur Satzzeichen stehen (vorher ≥ 60 % der Zeilen mit End-Lücke). 15 Pakete mit zwei Lücken je Zeile bzw. Text nach der Lücke sind wieder Fließtext. Listen-Aufgaben 94 → 79 (Pakete 75 → 60). `gapZeilen()` legt den Text in `.gl-t`, Satzzeichen danach in `.gl-e`; CSS-Block „Build 28 · Hotfix“: `.gl` umbricht (`flex-wrap: wrap`), `.gl-t { flex: 1 1 12ch }`, nie Trennung mitten im Wort, Feld höchstens `min(240px, 100%)` – bei „sehr groß“ rutscht das Feld bündig rechts in die nächste Zeile. Druck: gleiche Spalte, Zeile nicht über Seitenwechsel.
- **R28-05** (Hinweis in Klammern nach der Lücke): nicht umgesetzt – einziges Paket (b1b2-021 q2) hat in Zeile 8/9 Text nach der Lücke und bleibt deshalb ohnehin Fließtext; kein anderes Paket gewinnt.
- **R28-02 Satzergänzung:** `scTooLong` (content-contract.js) lehnt Länge allein nie mehr ab, nur zusammen mit einem Trenner (/ | ; oder bzw.), der nicht in Lösung/Mustersatz steht. Mustersatz + „ insieme ai suoi amici di scuola“: vorher 576 abgelehnt, jetzt 0 aus Längengründen (übrig nur Mustersätze mit „A. / B.“ und verbotene Wörter – gewollt).
- **R28-03:** englisch „or“ gehört zu den schwachen Trennern (wie „o“, „oppure“): „more or less“, „or so“ zählen; „Lösung or Gegenkandidat“ weiterhin nicht.
- **R28-04** (Ortsergänzung als „mehrere Lösungen“): bewusst belassen (P3, Kompromiss).
- **R28-06:** b1b2-021 g9 + „tra i“, „fra i“; 202-112 g4 + „all’ingresso“ (gerades Apostroph über die Wertung). stock-data.js neu gebündelt.
- **R28-07:** verbrauchtes Wort im Wortkasten/Blatt ohne Deckkraft-Abschwächung: Schrift `--label-2` (dunkel ≈ 8:1, hell ≈ 5:1), durchgestrichen, gestrichelter Rand, ohne Fläche.
- Tests: `tests/hotfix28.test.cjs` (in `npm test`), `fehler27.test.cjs` angepasst (Länge ohne Trenner = richtig), gestaltung.e2e Schritt „Hotfix B28 (R28-01)“: alle Listen-Aufgaben × 393 px × normal/sehr groß – Text ≥ 8ch, kein Wort über zwei Zeilen (Range-Rechtecke), Felder bündig, kein Seitwärtsscrollen.

### 7k-b29-darstellung · Build 29: Darstellung nach Runde 28 (D28-01 … D28-21, Stopp-Liste, Stufen-Treue) (25.12.2026)
Grundlage: `runde28/darstellung2.md`. CSS nur im Block „Build 29 · Darstellung“ am Ende von `app.css`. **Gelöscht** (veraltet, ersetzt): `.ws-pill { bottom … }` samt Media-Abfrage,
U14-18 (`html:has(#ws-pill…)` scroll-padding / `.workspace` padding-bottom für die schwebende Mappe), `.qr-url { word-break: break-all }`, der gestrichelte Rand von `.empty`.
Texte: `werkzeuge/i18n/rows_b29darstellung.py` (6 Zeilen). Test: Schritte „Darstellung B29 …“ in `portal/tests/gestaltung.e2e.cjs` (12 Schritte, messbar).
- **D28-01 (P1):** Druckvorschau (`#teaching-print.dlg-mode`) mit `env(safe-area-inset-*)`-Innenabstand oben/links/rechts, Vorschau/Seitenleiste unten mit Home-Indikator; beim Drucken 0.
- **D28-02 (P1, Stopp):** Mappe ≤ 699 px: Einleitung hinter `details.ws-intro` „So funktioniert die Mappe“; Fußleiste „Arbeitsblatt (PDF)“ ganze Breite, darunter „Mit Klasse teilen“ + „…“
  (`details.ws-mehr`: Lösungsblatt, + Neues Blatt, Alles leeren). Computer: alle Knöpfe wie bisher (`worksheet.js wsBar()`, `wsHandy()`).
- **D28-03 (P2):** keine schwebende Mappe-Kapsel mehr: Computer `#ws-pill` als Kopfzeilen-Knopf (Symbol + Zahl), Telefon/iPad hoch Zähler `.tab-zahl` am Reiter „Mehr“
  und Knopf „Mappe“ oben im Mehr-Blatt (`[data-ws-open]` schließt das Blatt).
- **D28-04 (P2):** Merkliste (Grammatik/Hören) und Verlauf in einer Zeilenform `portal.js savedRow()` (Überzeile, Titel 16 px, Untertitel · Datum); Wortschatz-Merkliste bleibt Kachel.
- **D28-05 (P2):** iPhone quer (≤ 500 px hoch): Übung einspaltig, Fragen-Karte vor dem Text, Seitenspalte und Aufgabenleiste nicht klebend.
- **D28-06/07 (P2):** iPad: Zahlen-, Verben-Karte und Klassensitzungs-Leiste ohne max-width; Lernjahr-Segment füllt; Verben-Kacheln 700–1100 px 3 Spalten, keine Silbentrennung.
- **D28-08 (P2):** QR: Adresse ohne `https://`, `<wbr>` nach `/ ? = &` (`qr.js qrUrlHTML`), Untertitel aus, wenn gleich dem Titel.
- **D28-09 (P2):** PDF: laufender Kopf `kurzTitel()` ≤ 60 Zeichen an Trennstelle, einzeilig; Abschnitts-Etikett nur bei ≤ 40 Zeichen, sonst weg (nie „…“);
  automatischer Mappentitel höchstens zwei Themen + „ …“.
- **D28-10:** Beamer zeigt „Zuerst die Fragen lesen“ ungekürzt. **D28-11 (Stopp):** Wortschatz-Ergebnis „alles neu“ mit `ergebnisMedaille()`; ein Hauptknopf, „Noch eine Runde“/„Fertig“
  als Textknöpfe in einer Zeile; Überzeile „Wortschatz“ doppelt entfernt (D28-18).
- **D28-12:** Weblink offline: `a.link-go` ruht, Hinweis „Braucht Internet“. **D28-13:** Karten aus dem `--lift`-System auf `--e2` (im daje-Stil `--r3-depth`); Kontrast-Modus unverändert.
- **D28-14/15/16/17/19/20 (P3):** Prüfen + Tipp in einer Zeile (Wortschatz, Verben), Leerzustand ohne Rahmen, Suchfeld mit Lupe, Sprachmittlung im Druck normal stark,
  abgegeben nur „✓“ im Ring (Wort `sr-only`), Textgrößen-Knöpfe in 15/17/19 px, Atkinson nicht fetter.
- **Stopp-Liste:** Sprachmittlung/Kolloquium: Auftrag > 300 Zeichen auf dem Telefon nach 5 Zeilen eingeklappt („Ganzen Auftrag lesen“), Umfang nur noch am Antwortfeld-Zähler
  (`uebung.e2e` angepasst); Start: „heute n Übungen“ in der Wochenzeile; Lehrkraft-Übung: Unterzeile weg, Bearbeiten/Live-Bearbeiten im „…“-Menü (`details.tb-mehr`), Lösungen-Knopf bleibt sichtbar.
- **Stufen-Treue:** Ausreißer der Messung auf die Stufen gebracht (Schrift `--fs-*`, Radius `--r-*`, Knopfhöhe `--btn-h`), Liste am Blockende; Beamer/Druck ausgenommen.
- **Tests angepasst:** `e2e.test.cjs` Mappe auf dem Handy über Reiter „Mehr“ → „Mappe“ und „…“ → „+ Neues Blatt“; `uebung.e2e.cjs` Auftrag-Verweis ohne Umfang.
- **Flaky „393×852 Zuordnen (kurze Paare)“** (`aufgabentypen.e2e.cjs`): Ursache war `verlauf.js` – nach dem Schließen eines Fensters ruft es per `setTimeout(0)` `history.back()`;
  lief das während `page.goto()` des nächsten Schritts, landete die Seite wieder bei der vorigen Übung (Nachstellung: 9/30 falsch, mit Warten 0/30). `oeffne()` wartet jetzt,
  bis kein Fenster offen und `history.state.d` weg ist, und danach, bis `?hoeren=<id>` mit Formular steht. Behauptungen unverändert. Neu: `SCHRITT=` / `WDH=` zum gezielten Wiederholen.
- **Bewusst gelassen:** Chip-Schatten, Segment-Radien, Höhe der Zurück-Links, `q-help-btn`, Chip „Noch nicht fachlich geprüft“; D28-21 („d“ allein im Intro) ist der gewollte
  gestaffelte Buchstabenaufbau (55 ms je Buchstabe), kein Fehler – Einzelbilder 200–2000 ms geprüft. Lückenliste, Satzlängen-Grenze und Wortkasten-Kontrast (Hotfix) nicht angefasst.

### 7k-b31-lehrkraft · Build 31: Lehrkraft nach Runde 30 (R30-01 … R30-15) (25.12.2026)
Grundlage: `runde30/nachpruefung.md`. CSS nur im Block „Build 31 · Lehrkraft“ am Ende von `app.css`. Texte: `werkzeuge/i18n/rows_b31lehrkraft.py` (5 Zeilen).
Test: Schritte „B31 …“ in `portal/tests/lehrkraft.e2e.cjs` (9 Schritte, messbar; `SCHRITT=B31` führt nur sie aus).
- **R30-01 (P1) Beamer:** Die Übungsspalte war als Rasterelement mit `margin-inline: auto` nur so breit wie ihr Inhalt (576 von 1440 px), Tabellen
  wurden abgeschnitten. `html.is-beamer .listening-layout { width: 100% }` → 92 % der Breite (1920: 1600 px, Grenze `#main` 1500/zoom).
  Fortschritt `cb-prog-t` einzeilig ohne Kürzung, `.tbl-wrap` im Beamer ohne eigenes Scrollen. Test: jeder Aufgabentyp (16 + 3-Spalten-Tabelle) × 1280×720/1440×900/1920×1080.
- **R30-09 Beamer-Sprungziel:** `bmZurAufgabe()` (shell.js) scrollt unter die Leiste (+16 px). Liegt der Übungstitel bzw. „Aufgaben“ nah genug
  (Aufgabe bleibt in der oberen Bildhälfte), beginnt das Bild mit dem Titel; ein Titelrest oben wird ganz hinausgeschoben. Keine halb angeschnittene Überschrift, kein Text unter der Leiste.
- **R30-02 Mappe beim Sammeln (Telefon/iPad hoch):** `toast(text, { label, attr })` (app.js) – Meldung mit Knopf; „In der Mappe · n Übungen [Öffnen]“
  (`wsGesammelt()`, auch „Kern in die Mappe“), 5 s, Esc, Tippen auf „Öffnen“ schließt; `role=status` bleibt. Beim Hinzufügen wird `tb-min` aufgehoben →
  Zähler am Reiter „Mehr“ sichtbar. Aus Liste und Übung je 1 Tap zur Mappe (vorher 1 Geste + 2 Taps bzw. 3 Taps).
- **R30-13:** Offene Meldung verschwindet beim Öffnen jeder Druckvorschau (Beobachter auf `body.previewing-teaching`).
- **R30-03 Mappe (≤ 699 px):** Reihenfolge Kopf → Zusammenfassung → Liste → `details.ws-setup` „Blatt einrichten“ (Verteilen/Differenzieren, Titel,
  Merkkästen, Schnell zusammenstellen, Frühere Mappen, Einleitung); leere Mappe wie bisher. Ein Scrollbereich (`.ws-sheets` ohne max-height, auch
  bei ≤ 500 px Höhe), Zeile: Titel (2 Zeilen) + ↑↓✕ rechts, Angaben 2 Zeilen. 393×852: 4 Übungen sichtbar (vorher 0), sehr groß 3 (vorher 0). Computer unverändert.
- **R30-11:** „Alles leeren“ zuletzt (die alte Regel `#ws-dialog .ws-bar [data-ws-clear] { order: -1 }` gewann), Trennlinie, gleicher Einzug.
- **R30-04 Sprachmittlung eingeklappt:** `auftragKlemme()` (views.js) misst den Auftrag und klemmt bis zum Ende des Satzes mit dem Umfang
  (mind. 5 Zeilen; passt fast alles → nicht eingeklappt). Der Umfang steht weiter nur einmal (Build-29-Regel bleibt). Alle 16 langen Aufträge: Umfang
  eingeklappt sichtbar, normal und sehr groß; Kl. 13 s3 (nur Länge des Ausgangstextes) zeigt den Richtwert in der Meta-Zeile.
- **R30-05 QR iPhone quer:** ≤ 500 px Höhe zwei Spalten (QR links in Fensterhöhe, rechts Titel mit `titelAmbito()`, Adresse, Knöpfe), kein Scrollen.
- **R30-06:** Zahl-Abzeichen dunkel `#1b1730` auf `#ff7ac8` (≈ 7:1). **R30-12:** „Mappe“ als Wort am Kopfzeilen-Knopf ab 1280 px.
- **R30-07/R30-08 (Druck): nicht umgesetzt** – auf Anweisung der Koordination an die eigene Druck-Serie übergeben (dort wird die gesamte PDF-Ausgabe neu gestaltet).
  Messung für diese Serie: Mappe mit 5 Übungen (003, 012, 020, it12-scrittura-s1, colori-s2) = 6 Seiten Arbeitsblatt und 6 Seiten Lösungsblatt; Ursache: `hbSplitter` (dialog.js) kann
  einen Lückentext-Absatz ohne Zeilenumbrüche und Musterlösungen (`.hb-sol.hb-model`) nicht teilen → ganze Aufgabe auf die nächste Seite. B.3 im Druck: `hbHead` (hoerblatt.js) nutzt `rich()` statt `promptWahlHTML()`.
- **R30-10:** Ein Name je Funktion in beiden Rollen: „Merkliste“, „Verlauf“, „Mein Fortschritt“ (Mehr-Blatt, Seitenleiste, Reiter, Seitentitel);
  Umschalter „Merkliste | Verlauf“ statt „Gemerkt | Zuletzt geöffnet“. „Meine Sammlung“ war dieselbe Funktion (Favoriten) und entfällt.
- **R30-14:** Merkliste/Verlauf-Zeile: Übungstitel als Überschrift, Thema darunter; Datum `zeitRelativ()` „heute, 06:36“ / „gestern, 18:10“.
- **R30-15 iPhone quer:** Liegt beim Öffnen einer Seite ein Bedienelement unter der schwebenden Tab-Leiste, startet sie eingeklappt (`tb-min`);
  Scrollen holt sie wie gewohnt zurück.

### 7k-b32-druck · Build 32: Druck, Runde 2 von 4 – neue Gestaltung, ein Seitenmodell, Drucktest (25.12.2026)

**Ein Seitenmodell (WP2).** Vorschau = Druck = PDF: Blatt 210 × 297 mm, Ränder oben 14 / rechts 15 / unten 11 / **links 20 mm (Lochung)**,
Satzspiegel 272 mm inkl. Fußzeile (`DRUCK_MM`, `hbPageMM = 272` in `dialog.js`). `@page theisblatt { size: A4; margin: 0 }`; zusätzlich setzt
`dlgPageRule()` (`<style id="druck-seite">`) die randlose Seite nur, solange die Druckvorschau offen ist (bei `beforeprint` und „Drucken“),
damit andere Drucke ihre Ränder behalten. **Entfernt:** `hbRepaginate(240)` (Neuaufteilung beim Drucken), `hbPageMM = 265`.
Vorher wichen in 11 von 52 Fällen PDF-Seitenzahl und Vorschau ab, jetzt in keinem.

**Gestaltung (WP1/WP4/WP5).** Ein Block „Build 32 · Druck“ am Ende von `app.css`: isoliert über `#teaching-print#teaching-print` und
`.pages :where(:not(svg, svg *)) { all: revert }`, eigene Tokens (`--p-*`), nur Schwarz/Grautöne, keine Flächen. Drei Gestaltungen:
**Standard** (Inter), **Leicht lesbar** (Atkinson Hyperlegible, 11,5 pt, mehr Zeilenabstand), **Klassisch** (Lora für Titel und Lesetexte).
Schrift- und Farbwahl entfallen (alte Werte bleiben im Speicher `ripassa-doc-v1`, unbekannte Gestaltungen → Standard). Kopf: Sprache · Niveau |
Blattart, Titel, Name/Klasse/Datum als Linien; ab Seite 2 laufender Kopf mit Titel und Namensfeld. Fuß: theis-Logo, © 2026, „Seite n von N“
in der Blattsprache (de/it/en/fr/es). Lücken je Aufgabe gleich breit (aus der längsten Lösung, 28–60 mm), Schreiblinien 9 mm, Tabellen nur
mit waagerechten Linien, Kästchen mit Kreuz bei Lösungen. B.3-Wahlaufgabe zeigt jetzt die Themen (`promptWahlHTML`, R30-08).
`→` und `†` fehlen in den mitgelieferten Schriften – sie werden in der Vorschau als kleine SVG gesetzt (`druckZeichen()`, `.pz` mit
`aria-label`), sonst bettete Chrome „LiberationSans“ ein. CILS-Blätter (`cils.js`) nutzen jetzt dieselbe Listenstruktur und Seitenteilung.

**Teilen langer Einheiten (WP6).** `hbSplitter` teilt Lückentexte ohne Zeilenumbruch an Satzgrenzen (`hbInlineUnits`) und Lösungen mit langer
Musterlösung + Prüfliste zwischen den Teilen und innerhalb der Musterlösung; Fortsetzung nie kürzer als zwei Zeilen; die Quellenzeile bleibt
an der letzten Einheit, wandert aber mit, wenn sie sonst nicht passt.

**PDF.** „PDF speichern“ im Browser geht jetzt über den Druckdialog (Text-PDF, markierbar) mit Hinweis „Als PDF sichern“.
Nur in der iOS-App (`DAJE_NATIVE`) bleibt das Bild-PDF über html2canvas (Teilen-Menü).

**Daten (P1-08).** Interne Notizen aus Quellenangaben entfernt: „Kanal und Originaltitel noch nicht ermittelt“ → „… unbekannt“
(2 Hörpakete, `review-data.js`), „Build NN: ersetzt …“-Sätze in 37 Grammatik-/Wortschatz-Zitaten gestrichen, `stock-data.js` neu gebündelt.

**Tote Regeln gelöscht.** 62 einzeilige Regeln `#teaching-print[data-design='modern|kontrast|heft|pastell|elegant|minimal|schulbuch']` in
`app.css` (diese Gestaltungen gibt es nicht mehr). Ältere Druckregeln ohne Gestaltungsbezug sind geblieben; der neue Block überschreibt sie.

**Test.** Neu `portal/tests/druck.e2e.cjs`: 60 Fälle (Mappen, Lesen, Hören, Wortlisten, Gestaltungen, deutsch, CILS, Lösungen) mit R1–R15:
Vorschau = Druck (Einheiten ±1 px) = PDF-Seitenzahl, Blattgröße/Ränder, Fuß mit Logo/©/Seitenzahl, Schriftgröße ≥ 8 pt, keine Überschrift
am Seitenende, keine geteilten Zuordnungen, Linien 9 mm, gleiche Lückenbreiten, Zeilenzähler, QR ≥ 18 mm, Kontrast, keine internen Notizen,
nur Inter/Atkinson/Lora im PDF (pdffonts). `ALLE=1` prüft alle Grammatik- und Hörpakete (nur DOM), `FALL=`, `PDF=0`, `AUS=`.
`lehrkraft.e2e` B12 L3 neu: Drucken nutzt genau die Seiten der Vorschau.

**Offen (bitte am Gerät prüfen):** iPad/iPhone-Safari und die App: randlose `@page` mit `margin: 0` – falls das Gerät eigene Ränder
erzwingt, greift die Rückfallregel `@supports (-webkit-touch-callout: none)` (Blatt 175 mm breit, Höhe frei). Nicht am echten Gerät getestet.
**Runde 3/4:** kurze Quellenzeile unter Texten + vollständige Angabe am Ende (WP7), kompakte Lösungsschlüssel (WP8), Wortliste mit laufendem
Kopf/Testfassung (WP9), Anpassen-Dialog (WP10), Punkte „/ 10“, Titel mit „(2)“ (P3-01), Word-Export, Druckwege Schulleitung/Elterngespräch.

### 7k-b33-druck · Build 33: Druck, Runde 3 von 4 – Quellen, Schlüssel, Punkte, Wortliste, Anpassen, weitere Druckwege (25.12.2026)

**Quellen (WP7).** `druckQuellen(xs, L, extra)` in `worksheet.js` liefert je Übung eine **Kurzzeile** (Titel/Website · Lizenz · „vollständige
Angabe [n]“), die direkt unter dem Text steht (`.hb-srck`, im Lese-Block oder als `li.hb-srck-li` nach einer Lückenübung, in der Seitenaufteilung
„stick“), und am Ende **eine** Liste „Quellen/Fonti/Sources/Fuentes“ (`footer.hb-src`, je Angabe ein `<p>`, dedupliziert). Eigene Übungen nur
noch als eine neutrale Zeile („Übungen: eigene (daje).“ bzw. „Esercizi: originali daje.“), keine Lehrwerksnamen. `druckZitat()` kürzt lange
Zitate (Versionslink `action=history`, Lizenz-Nachsatz → „Bearbeitung unter derselben Lizenz.“, Bearbeitungsvermerke → „Gekürzt und
vereinfacht.“ / „Wörtlich, gekürzt.“, „Apostrophe typografisch vereinheitlicht“ gestrichen, Versionslinks auch mit Klammern im Titel): Gesamtlänge der Fremdzitate 100 057 → 62 666 Zeichen. „Übungstext (eigener Text)“ entfällt im Druck.

**Kurzer Schlüssel (WP8).** `hbKeyHTML/hbKeyLi/hbKeyMark` (hoerblatt.js): fließende Zeile mit kleinen Indizes (`1 sono  2 sei …`), Punkte je
Aufgabe rechts, Kopf „Nur für Lehrkräfte · Punkte: N“; Fehlerkorrektur als ~~falsch~~ richtig, Ordnen „von oben nach unten 1 · 6 …“,
offene Aufgaben mit kompakter Musterlösung. Übungsüberschriften im Schlüssel (`li.hb-kth`) kleben an ihrer ersten Zeile. Gilt für Mappen,
Hörblätter und CILS (`cils.js`). m-10-key, m-pp7-key, c-cils-key: je 1 Seite.

**Punkte (/ n).** Rechts an jedem Auftrag (`.hb-pts`, `hbPoints`), abschaltbar („Punkte je Aufgabe“). Der Drucktest vergleicht die Summe im
Blatt mit dem Schlüssel (m-pp7 56/56, m-10 95/95, h-bar 18/18, r-lesev-kl13 7/7).

**Titel (P3-01).** `druckTitel()` entfernt „(2)“-Endungen; gleiche Titel in einer Mappe werden in Blattreihenfolge neu nummeriert „(1), (2)“;
`druckAuftrag()` streicht „(parte 1/2)“ u. ä. aus Aufträgen. h1 entfällt, wenn es dem einzigen Aufgabentitel gleicht.

**Wortliste (WP9).** `vocabDocHTML` neu: Kopf „Sprache · N Einträge | Wortliste/Test“, laufender Kopf ab Seite 2 (`.hb-run`, im Test mit
Namensfeld), bis 37+ Zeilen je Seite (`.many`, dichte Stufe `.dense`, wenn sie eine Seite spart). **Testfassung**: Zielsprache oder Deutsch
leer (`docState.layout = test-de | test-it`), mit Name/Klasse/Datum. Testfassung hat bewusst höhere Zeilen (Schreibraum): 37 Einträge = 2 Seiten.

**Anpassen (WP10).** `dlgAusgabe()` mit Beschreibung je Wahl („Für die Klasse, mit Namensfeld“ / „Ausgefüllt, mit Erklärungen“ / „Kompakt
zum Korrigieren, mit Punkten“), `dlgZusaetze()` nur mit vorhandenen Funktionen (Punkte, Zeilennummern nur bei Lesetexten, Regel nur bei
Grammatik mit Regel, QR nur bei Sitzung). Jede Änderung → `saveDocState()` + `dlgRelayout()` (Vorschau sofort). i18n:
`werkzeuge/i18n/rows_b33druck.py`.

**Seitenfüllung.** `hbPaginate` probiert nach dem Normalplan Varianten (dicht / Lesetext teilen / Stufe 2 `dense2`) und nimmt die mit weniger
Seiten oder besser gefüllten vorderen Seiten (Seiten vor einem Blattwechsel zählen als voll); zuletzt kürzt es höchstens zwei Schreiblinien
einer langen Schreibaufgabe, wenn das eine Seite spart. Lesetexte werden nur geteilt, wenn auf beiden Seiten ≥ 3 Zeilen stehen; Schreiblinien nur mit ≥ 2 Linien je Seite (auch bei 4–5 Linien).
Seiten gesamt über die 60 alten Fälle: 171 → 161 (u. a. m-pp7 4→3, m-10 7→6, m-5-merk 5→4, m-kl12 5→4, t-rf-kurz/t-auswahl 2→1).

**Weitere Druckwege (WP12).** Schulleitungsblatt (`klSchuleDruck`, aufgabe.js) und Einzelansicht/Elterngespräch (`klSoloDruck`) laufen jetzt
durch die normale Druckvorschau: A4, theis-Logo, © 2026, „Seite n von N“, kein Emoji (✋ → „Handzeichen“), Gestaltungswahl. Alte Wege
(`#kl-schule-print`, `body.printing-schule`, `window.print()` der Ansicht) sind ersetzt, ihre CSS-Regeln gelöscht.
**Word** (`docWordHTML/docWordFile`, docs.js): gleiche Gliederung wie das PDF, Lücken als Unterstriche, Kästchen ☐/☒, Zuordnen als Tabelle,
Schreiblinien, Schlüssel als Fließzeile, Quellen am Ende, „theis · © 2026“, Schrift wie gewählt mit Arial/Georgia als Ersatz, schwarz-weiß.
**CILS**: Übungen ohne Prüfungsteil tragen ihren Titel statt „CILS“, kein leerer Auftrag. **Toter Code entfernt:** `printTeaching` in
portal.js/instr.js/docs.js/hoerblatt.js (nur noch dialog.js), `printBody` (views.js), `docControls/designPicker/showDoc` (docs.js).

**iOS/Safari.** WebKit ist hier nicht verfügbar (nur Chromium). Die Ersatzregeln in `@supports (-webkit-touch-callout: none)` sind jetzt robust:
Blatt als Block in Inhaltshöhe, `zoom: 0.94` (≤ 256 × 165 mm), nie geteilt, danach Seitenwechsel, nichts abgeschnitten. `IOS=1 node
tests/druck.e2e.cjs` druckt diese Regeln in Chromium mit 6/12/15/20 mm Geräterand nach – gleiche Seitenzahl wie die Vorschau.
**Bitte am echten iPhone/iPad prüfen.**

**Test.** `druck.e2e.cjs` jetzt 64 Fälle (neu: v-liste-test, d-ohne-punkte-zeilen, s-schule, s-einzelansicht mit `__mockSb`) und Regeln
WP7 (Kurzzeile am Text, Verweise [n] vorhanden, Liste am Ende, keine Dubletten/Vermerke), WP8 (Überschrift nie ohne erste Schlüsselzeile),
Pkt (Punkte an jedem Auftrag, Summe Kopf = Zeilen, Blatt = Schlüssel), P3 (Titelnummern in Reihenfolge, kein „(parte“), R6 (Lesetext ≥ 3
Zeilen nach Umbruch), R7 hart (vordere Seiten ≥ 70 %, letzte ≥ 20 %, Seite vor Blattwechsel = letzte; begründete Ausnahmen `R7_AUSNAHMEN`).
Netz im Test: toter Proxy (bypass 127.0.0.1) + `serviceWorkers: 'block'`.

**Runde 4 (offen):** Schlüssel für Wortlisten-Test (Lösungsblatt); Einzelansicht/Schulleitung in weiteren Sprachen; Word-Export am echten
Word prüfen; Anfangsseiten bei unteilbaren Zuordnungen (m-kl12-loes S.1 65 %); Testfassung der Wortliste ggf. enger (37 Zeilen auf 1 Seite).

### 7k-b34-druck · Build 34: Druck, Runde 4 von 4 – Korrektur nach der unabhängigen Prüfung (P4-01 … P4-29) (25.12.2026)

**Schriften (P4-03).** Blätter nutzen statische Schnitte `'Inter Druck'` und `'Lora Druck'` (400/600, je normal und kursiv; @fontsource,
OFL, unverändert – Lora hat einen reservierten Namen, darum keine eigenen Instanzen) in `dist/assets/fonts/*-latin-*.woff2`. Chrome bettet sie
als TrueType ein; vorher Variable Fonts → Type 3 (unscharf in manchen Viewern). Die App selbst behält ihre Schriften. `dlgShow` lädt nur die
Schnitte der gewählten Gestaltung und baut danach neu auf. Zeichen, die den Schnitten fehlen (→ † ↔ ≈ ✓ ✗), setzt `druckZeichen` als kleine SVG.
Die Schriftdateien kommen über `versionen.json` automatisch in den Offline-Speicher.
**Typografie (P4-01, P4-15, P4-22).** Tabellenziffern nur an Zahlen (`.zn, .hb-pts, .doc-pn, .n, .kn …`), Fließtext proportional; `druckTypo()`
setzt geschützte Leerzeichen zwischen Zahl und Einheit, typografische Apostrophe und Anführungszeichen je Sprache («» it/fr/es, „“ de, “” en).
**Sprache (P4-02).** `lang` am Blatt (Sprache der Oberfläche), `lang="it"` (bzw. Textsprache) an Aufgaben, Lesetexten, Titeln, CILS; deutsche
Aufträge `lang="de"`. Die italienischen Trennmuster in Chrome (Windows/Linux) trennen falsch („ent-rato“, „bigli-etto“) → italienischer Text im Druck
**ohne automatische Trennung** (Flattersatz). Deutsch weiter mit Trennung.
**Umbrüche (P4-04, P4-06).** Fortsetzung einer geteilten Aufgabe beginnt mit Nummer + „Fortsetzung/continua“ (`hbContMark`); Schreiblinien zu
einem Text tragen Nummer + „Deine Antwort/La tua risposta“. Schreibaufgaben werden lieber um höchstens 25 % gekürzt als geteilt; kurze
Schreibaufträge (≤ 8 Linien) bleiben ganz; nie eine Seite mit nackten Linien. Mappen mit mehreren Blättern: je Blatt eigener Kopf mit
Namensfeld, Seitenzahl „Blatt k · Seite i von N_k“, Lauf-Kopf „Titel · Blatt k“; der Schlüssel läuft ohne erzwungenen Umbruch durch.
**Teil B / Punkte (P4-05, P4-23, P4-24).** B.1/B.2/B.3 als Nummer, Gewicht in % statt Punkten; Kolloquium ohne Punkte. Offene Aufgaben:
Punkte aus `q.points`, sonst aus „N frasi/domande“, sonst aus Linienzahl (2–6). Lange Texte (> 150 Wörter) → Hinweis „Schreibe deinen Text auf
Linienpapier“ + 6 Linien „Notizen“. Gleicher Auftrag in Teilaufgaben nur einmal (`.hb-qh.same`, mit Punkten in eigener Zeile).
**Schlüssel/Lösungen (P4-11, P4-26).** Kurze offene Antworten im Schlüssel gesammelt in einer Zeile (`hbKeyLiKurz`); Lösungsfassung bei
Auswahlaufgaben nur mit der richtigen Option.
**Wortliste (P4-07).** Spaltenbreiten einmal aus dem Inhalt gemessen (nie schmaler als das längste Wort, Rest nach Textmenge) und als
`<colgroup>` mit `table-layout: fixed` auf jede Seite übernommen; Testfassung: Schreibspalte 55 %, mind. 60 mm, nur eine Linie je Zeile.
Lernfassung heißt jetzt „Zum Lernen und als Lösung zum Test“ (i18n `rows_b34druck.py`).
**Inhalt (P4-09, P4-10, P4-17, P4-27).** Keine internen Vermerke/Pfade im Druck (Schulleitungsblatt verweist auf „Datenschutzerklärung,
theisapps.de/datenschutz.html“); keine Verlagsnamen – Video-Quellen neutral „Video «Titel» · YouTube · Link“; Kasten „Tipp/Consigli“ bei
Prüfungsformaten; Einzelansicht nennt „Gezeigt werden nur falsche und offene Antworten“. QR zu Hörtexten auf Aufgabenblatt und CILS.
**Word (P4-14).** Leerzeichen nach Nummern, Punkte „(8 P.)“, Kästchen nicht umbrechend, Schreiblinien als Tabelle, Überschriften in Druckschrift.

**Test.** `druck.e2e.cjs` neue Regeln P4-01 (Ziffern/Wortabstand), P4-02 (lang, keine Trennung im Italienischen, PDF ohne „ent-rato“),
P4-03 (keine Type-3-Schrift), P4-04 (Fortsetzungsmarke, ≥ 3 Linien je Seite), P4-06 (Blattkopf, Seitenzahl je Blatt), P4-07 (Spalten auf allen
Seiten gleich, Schreibspalte ≥ 60 mm), Pkt (Punkte überdecken nie Tabellen/Optionen). Ergebnis: 64/64; R7-Ausnahme `m-5` begründet.
Prüfer-Matrix (167 Fälle, Werkzeug in scratchpad/druck5/tools): 162/167 ohne Befund, Rest weich (R7, begründet: Lesetext-Seiten vor Teil B,
letzte Seite eines Kurzschlüssels).

**Offen (Inhaber/Gerät):** iPhone/iPad-Druck am echten Gerät; Word-Export in echtem Word; zehn Hörtexte sind für Schüler ausgeblendet
(listeningHiddenForLearners), Druck nur durch Lehrkräfte – bewusst so?; Verlagskanäle in Video-Quellen werden weggelassen (rechtlich ok?);
KI-Hinweis in CILS-Fassungen bleibt.

### 7k-b35-druck · Build 35: Druck, Runde 5 – Lückentexte als Zeilenblöcke, einsprachige Quellen, Sichtprüfung (25.12.2026)

**Lückentexte (Befund der Leitung).** Mehrzeilige Lückentexte (`gap_fill`, `gap_choice`, `error_correction` mit Zeilen im Text) werden
nicht mehr als ein Fließabsatz mit `<br>` gesetzt, sondern als `div.hb-gap.hb-gis` mit einem `p.hb-gi` je Zeile (`hbGapBlock`, hoerblatt.js):
gleicher Abstand zwischen den Zeilen (2,4 mm; dicht 1,5 / 1 mm), `break-inside: avoid`, und die Seitenaufteilung (`hbSplitter`, Art `kids`)
teilt nur **zwischen** den Zeilen – „«Non tornare tardi!»“ auf Seite 1 und „→ … di non ___ tardi.“ auf Seite 2 gibt es nicht mehr.
Ein einzelner Absatz bleibt Fließtext (Teilung an Satzgrenzen). Die Lücke macht die Zeile nicht mehr höher: `.gp` 1,1 em hoch, die Schreibhöhe
kommt aus dem einheitlichen Zeilenabstand 1,95 (≈ 7,6 mm; Klammerwahl 1,6). Gilt auch für Lösungen (`.gp.filled`) und `note_fill`;
Word-Export: eine Zeile je Absatz, Zeilenabstand 2. Lösungsblatt: Ordnen-Kästchen werden nie mehr zwischen „Fortsetzung“ geteilt.

**Quellen einsprachig (Befund der Leitung, P4-08).** Auf italienischen Blättern (CILS und Blätter mit Anweisungen auf Italienisch)
steht auch die vollständige Quellenliste auf Italienisch: `druckZitatIt()` + `DZ_IT` (worksheet.js) übersetzen die Bausteine der Datenpflege
(Voce, versione … del, consultato il, Autori: vedi la cronologia della voce, Licenza, Adattamento con la stessa licenza, Pubblico dominio,
Atto ufficiale …), Datum italienisch („29 giugno 2026“, „1º gennaio“, „dell’11“), «…» statt „…“ (innen “…”), freie Bearbeitungsvermerke knapp
(„Testo originale, ridotto.“). Titel, Adressen, Lizenzen bleiben unverändert. Alle 137 Angaben im Bestand geprüft: kein deutsches Wort mehr.
Kurzzeilen unter Texten ebenfalls italienisch; ein gekürzter Titel bekommt sein schließendes Anführungszeichen (`dzKurz`), Titel mit
Zitat innen in zweiter Form (`dzInnen`: de ‚…‘, it “…”). Deutsche Blätter bleiben deutsch.

**Sichtprüfung (173 Fälle, alle Gestaltungen, Blatt/Lösung/Schlüssel/Wortliste/Test/Lehrkraft/CILS/Mappen, Word).**
Adressen brechen nur nach „/“ bzw. vor „?“, „&“, „-“, „_“ um (`dzUrl`, Stücke als unteilbare Blöcke) – nie mehr „…/licenses/by-“ am Zeilenende;
gilt für Quellen, Hör-Links (Hörblatt, Mappe, CILS). Ankreuzraster: Spaltenköpfe gleich breit (21 mm) und umbrechend (vorher im PDF
„A — sostenitoriB — critici“). Pfeile → stehen mit dem folgenden Wort zusammen. Klammerwahl ohne Luft in den Klammern. Kopfzeile einer
Aufgabe ohne Auftrag behält eine Zeile Höhe (Punkte überdeckten die erste Zeile).

**Test.** `druck.e2e.cjs`: neue Regeln P5-01 (gleiche Zeilenhöhe in Lückentexten, Zeilenblöcke statt `<br>`, gleiche Abstände, nichts im Fuß),
P5-02 (italienisches Blatt: keine deutschen Quellwörter, keine „…“, Anführungszeichen geschlossen), P5-03 (PDF: Adresse nie am Bindestrich
umbrochen), P5-04 (Tabellenkopf nie breiter als seine Spalte); R9 misst die Schreibhöhe am Zeilenabstand. Neue Fälle t-luecke-zeilen(-loes),
t-raster-leicht, c-cils-quellen. `CASES=<json>` ersetzt die Fälle (Prüfmatrix), `WORD=*` legt den Word-Export neben die PDF.
Matrix (scratchpad/druck6): 168/173 ohne Befund, Rest weich R7 (vordere Seite 68–69 %: Übung danach unteilbar – Zeilen eines Lückentexts
werden bewusst nicht mehr geteilt; letzte Seite eines Kurzschlüssels 18 %).

**Offen (Inhaber).** Italienische Quellen auf allen Blättern mit italienischen Anweisungen (nicht nur CILS) – so gewollt? Zeilen eines
Lückentexts werden nie geteilt; bei sehr langen Zeilen (ganze Absätze „A — …“) bleibt dadurch auf der Seite davor mehr Platz frei.

### 7k-b36-lehrkraft · Build 36: Lehrkraft am Beamer – Vergleichen, Mappe als Stundenfolge, Wortschatz abfragen (25.12.2026)
Grundlage: Auftrag der Koordination (Freigabe des Inhabers: Lehrerfunktionen im Klassenzimmer, „absolut ausgefeilt“). Neue Datei
`portal/dist/beamer.js` (nach `gate.js` in `index.html`; Service Worker nimmt sie automatisch mit). CSS nur im Block
„Build 36 · Lehrkraft am Beamer“ am Ende von `app.css`. Texte: `werkzeuge/i18n/rows_b36lehrkraft.py` (47 Zeilen; Zahlen als `{n}`).
Test: `portal/tests/beamer36.e2e.cjs` (27 Schritte; `npm run test:beamer36`, in `pruefen.py --browser` und im Workflow).
Bewusst **nicht** gebaut: Timer, Zufallsnamen, Lärmampel, Gruppen, Umfragen, Noten.

- **V1/F1 Vergleichen** (ersetzt am Beamer „Lösungen einblenden“ und „Antworten korrigieren“): Knopf „Vergleichen k / n“ (`[data-bm-vgl]`,
  `aria-pressed`, Taste V). Alle Lösungsstellen sind verdeckt; die Nummer der Lücke ist der Deckel (`.bm-cv.is-nr`), sonst ein „?“ bzw. „Lösung“
  (Auswahl, Ordnen, Kurzantwort, Musterlösung als ein Schritt). Tippen auf eine Stelle, Leertaste oder → deckt die nächste auf, ← verdeckt die
  letzte, „Alle zeigen“/A alles, Esc beendet. Bild↓/Bild↑ (Presenter) erst aufdecken/verdecken, danach nächste/vorige Übung der Mappe – auch aus
  einem Feld heraus (Leertaste im Feld schreibt weiter). Strg/⌘+↵ startet am Beamer das Vergleichen. Getippte Antworten bleiben stehen: richtig
  leise grün, falsch mit „→ Lösung“, kein rotes ✗, kein Ergebnis-Banner, keine Korrigieren-Leiste am Beamer. Ansage je Schritt in `#bm-live`
  („Lösung 3 von 8: abbiamo preso“). Alle Typen: Lücken, Auswahl-Lücken, Zuordnen, Ordnen, Kategorisieren (am Beamer immer als Liste, nicht als
  Körbe – `catModus` in blatt.js), Fehlerkorrektur, Auswahl, Richtig/Falsch, Kurzantwort, offene Antwort, Tabellen, Sprecherzuordnung, Wortwahl.
  Grundlage sind `bmPartSol`, `bmRight`, `bmShowInline` aus shell.js (`window.bmTeile`). „Lösungen am Beamer“ aus der Sitzungsübersicht öffnet
  das Vergleichen mit allen Lösungen.
- **F5 Kein eigener Lernstand im Lehrkraft-Modus** (ohne Klassensitzung/Aufgabenlink): Übungsstand nur bis zum Neuladen, kein „geübt“,
  keine Wortschatz-Stufen, keine Tagesaktivität (`lessonProgress`, `rateWord`, `rateAssistedWord`, `addActivity`, `mixSeen`/`mixRecognized`).
  „Zuletzt geöffnet“ bleibt. Offen: Verbmaschine und Zahlen-Trainer zählen weiter (eigene Speicher, nicht angefasst).
- **V2 Mappe als Stundenfolge:** „Am Beamer zeigen“ in der Mappe (ab 768 px, nicht für Lernende) schließt die Mappe (nichts davon auf der
  Leinwand), öffnet Übung 1 und den Beamer. Leiste „‹ 2 / 5 ›“, Bild↓/Bild↑ und N/P; Hörübungen öffnen wie sonst. In einer Klassensitzung
  („Zur Sitzung“) gibt es keine Folge.
- **V4 dichte Beamer-Ansicht:** kleine Titelzeile über den Aufgaben (`.bm-titel`), Kopf „Aufgaben“/Schritte ausgeblendet, „Auf Deutsch“ als
  leiser kleiner Knopf; 1920 × 1080: „Domenica sulla neve“ mit Titel und allen 8 Lücken im ersten Bild (Lücken 390…1034 px).
- **F7 Beamer-Leiste:** sichtbar höchstens „Zur Sitzung“/Folge, „Vergleichen“, „Alle zeigen“, „…“, „Beamer beenden“; im Menü „…“
  (`#bm-mehr-menu`): Zur Übung, Schrift A−/A+, Dunkle Darstellung, Tastenkürzel. Esc schließt erst das Menü, dann die Hilfe, dann das
  Vergleichen, dann den Beamer. 1180 × 820, 820 × 1180, 1366 × 1024, 1920 × 1080 ohne Überlappung.
- **V3 Wortschatz am Beamer abfragen:** „Am Beamer abfragen“ im Wortschatz-Fenster und im Übungsart-Blatt (Lehrkraft, ab 768 px).
  Vollbild-Karten Italienisch → Deutsch (mit Beispiel), Runden zu 10 in zufälliger Folge, Leertaste/Tippen deckt auf, →/Bild↓ weiter, ←/Bild↑
  zurück, Ende „10 Wörter wiederholt.“ mit „Noch n“. Keine Bewertung, nichts gespeichert, hell wie der Beamer (eigene Beamer-Wahl „dunkel“ gilt);
  das Wortschatz-Fenster bleibt darunter offen, der Fokus kehrt zum Knopf zurück.
- **F6 Startseite ohne Konto:** Klassensitzungen als schmale Zeile am Ende („Anmelden oder registrieren“, „Mehr dazu“), die übrigen Karten
  je halbe Breite. Schnellweg „Mit Klasse teilen · Link und QR-Code“ (vorher „Klasse starten · QR-Code für die iPads“), Suche entsprechend.
- **Angepasste Tests:** lehrkraft.e2e (Vergleichen statt Schlüssel, Menü „…“, Startseite), werkzeuge.e2e (A+ im Menü).

**Offen (Inhaber).** Auf echtem iPad/AirPlay und mit einem Presenter (Bild↓/Bild↑) nicht geprüft, nur im Browser nachgestellt.
Hoher Kontrast: die Lückenfelder am Beamer haben (schon vor Build 36) sehr dicke Rahmen. Verbmaschine/Zahlen zählen im Lehrkraft-Modus weiter.

### 7k-b38-druck · Build 38: Druck, Runde 6 – alle 25 Befunde des Druck-Reviews runde36 (P1-1 … P3-7) (25.12.2026)

Grundlage: unabhängiges Review aller Ausdrucke (126 Fälle, drei Gestaltungen, Word). Jeder Befund an der Ursache behoben und mit einer
Regel in `druck.e2e.cjs` abgesichert (neue Regelgruppe **R38**, Meldungen tragen die Befundnummer, z. B. „R38: P1-1: …“).

**P1 – sichtbar im Unterricht.**
- *P1-1 Satzergänzung* (`hbScRows`, hoerblatt.js; auch `hbList` und Kurzantwort-Drills): drei Formen statt „30-mm-Linie neben
  umbrochenem Satz“: `.hb-sc-row1` (kurzer Satzanfang, Linie rechts bis zum Rand), `.hb-sc-lng` (Satz als Absatz, 1–3 volle Linien
  darunter; Lösung `.hb-sc-ans` darunter), `.hb-sc-inl` (kurze Antwort ≤ 3 Wörter: Lücke im Satz, ab 6 Zeilen zweispaltig, wenn jede
  Zeile in die halbe Breite passt). Ein Hinweis in Klammern am Satzende („(dopo che …)“) bricht nie in der Klammer um (`.nw`).
- *P1-2 Wortschatztest*: Testfassung (`doc-test`) wird nie verdichtet, Zeilen ≥ 8 mm (lieber eine Seite mehr); die letzte Seite
  trägt mindestens drei Einträge (`dlgPaginate`).
- *P1-3 Kurzschlüssel der Mappe*: einzelne „Possibile soluzione“ behält ihren Buchstaben; Buchstaben a … k, m … (ohne „l“, `WS_ABC`).
- *P1-4 Seitenenden* (`hbPaginate`, dialog.js): `ausgleich()` – steht am Ende eines Blatts nur Quellen, nur eine wiederholte Überschrift
  oder weniger als ~5 Zeilen (< 50 mm), wird die Seite davor schrittweise (6 mm) knapper gesetzt, solange sie ≥ 74 % voll bleibt und die
  Seitenzahl gleich bleibt (`opt.caps`). Lesetext: Zwischenüberschrift nie allein am Seitenfuß (auch im Rückfall), Mindestmenge je Teil
  über die Zeilenregeln statt „2 Sätze“ (vorher zog „Parole utili“ einen ganzen Absatz mit; personaggi S. 1 jetzt 77 %). Nach dem Laden der
  Schrift (Lora) wird jede Vorschau neu aufgeteilt (`dlgLast` → `dlgRelayout`), sonst ragte CILS S. 1 8 px in den Fuß. Schreiblinien, die
  allein auf die letzte Seite laufen („continua“ + 3 Linien), füllen diese Seite.
- *P1-5 Gleiche Anweisung als Einzelaufgaben* (`wsDrill`, worksheet.js): ≥ 3 Kurzantworten hintereinander mit gleichem Auftrag bis
  zum «Wort» → eine Aufgabe („Sostituisci con il contrario richiesto:“) mit nummerierten Wörtern, zweispaltig, Punkte gleich. 172: 2 → 1 Seite.
  „Frase 2: riordina …“ → „Riordina …“ (Großbuchstabe); `same` blendet den Auftrag nur aus, wenn die Aufgabe eigenen Inhalt hat.

**P2.**
- *P2-1* Hinweiszeile (`hbInsFor`): nie, wenn der Auftrag sie schon enthält; gleiches Verb → nur der Teil nach „:“; je Aufgabentyp nur beim
  ersten Mal; im Markup nach dem Auftrag (Word-Reihenfolge).
- *P2-2* Schreibraum über 150 Wörter: Hinweis „foglio a righe“, Notizlinien füllen den Rest der Seite (`.hb-fl`, nach der Aufteilung
  gemessen); reichen die Linien dann für den ganzen Text (≈ 10 Wörter je Linie), heißt es wieder „La tua risposta“ und der Hinweis entfällt.
- *P2-3* „Belegsatz:“ → Etikett in der Sprache des Blatts (`hbExpl`, `HB_BELEG`).
- *P2-4* Quellen (`druckQuellen`, `dqBundle`): Autorschaft/Lizenz gleicher Art einmal („[1]–[4] Autori: … Licenza: …“); Kurzschlüssel
  (Arbeitsblatt, Hörblatt, CILS-Chiavi) nur „Fonti vedi la scheda di lavoro.“; Lösung ohne die Lesetexte; Mappe: Quellen je Blatt am
  Blattende (`li.hb-srcl`), WP7 prüft je Blatt.
- *P2-5* Kopf der Mappe: Niveaus sortiert als Spanne („A1–B2“, `wsNiveaus`), je Blatt eigene Niveaus (`data-top`); CILS-Kopf sortiert.
- *P2-6/P2-7* Schlüssel: „anche:“ ohne Dubletten/Artikelvarianten (`hbAlso`, max. 3); Mehrfachwahl-Buchstaben sortiert; Kategorien
  gruppiert („label: 1, 4, 7“); Tabellen als Minitabelle (`.hb-ktbl`); „Possibile soluzione“ als Etikett über der Lösung.
- *P2-8* Lücken nummeriert wie im Schlüssel (`hbGn`/`hbGapNums`): eine Lücke je Zeile → hängende Nummer, sonst hochgestellt dicht vor der
  Lücke; entfällt bei eigener Zeilennummer oder nur einer Lücke.
- *P2-9* Ordnen von Satzbausteinen in einer Zeile (`.hb-ord`, `hbFrag`); Lösung/Schlüssel mit dem fertigen Satz; eine Erklärung, die nur
  den Satz wiederholt, entfällt (`hbExDup`).
- *P2-10* Formen-Drill „n. a — b — c → [[g]]“ (≥ 6 Zeilen) als Tabelle mit ausgerichteten Spalten und Schreiblinie (`hbDrill`, `.hb-drt`, 9 mm).
- *P2-11* Wortliste ab fünf Spalten: Hinweis/Unterscheide/Synonyme/Gegenteil/Wortfamilie/Verwandte klein unter dem Eintrag (`DOC_SIDE`),
  Legende der Kürzel („E = Englisch · F = Französisch · L = Latein“) unter der Liste auf der letzten Seite. u6-6b: 4 → 3 Seiten.
- *P2-12* `dzUrl`: nie am Bindestrich, Klammern/Satzzeichen am ersten bzw. letzten Stück, `decodeURI` für die Anzeige; gedruckte Links
  ohne „index.html“ (`dajeLinkBase`, qr.js).
- *P2-13* Word-Export: Kopfkasten als eigene Absätze, Adressen als echte Links, Richtig/Falsch und Ordnen-Bausteine in einer Zeile,
  Hinweiszeile normal 9 pt grau, Stile für die neuen Klassen; `.pz` als eigenes Zeichen (vorher immer „→“).

**P3.** Sterne als SVG (kein Type 3 mehr); typografische Anführungszeichen (it «…», „...“ → „…“); Regelkasten-Paare ungeteilt
(`wsRegelPaare`); Ausfülltabelle ohne Doppellinie; „continua“ im Schlüssel mit Nummer; Titel des Lesetexts entfällt, wenn er dem Blatttitel
gleicht (`hbTitelGleich`); Absätze mit einfachem Zeilenumbruch je Block als Absätze (`lesetextTeile`, gilt auch in der App);
Prüfliste ohne Etikett, das die Gruppenüberschrift wiederholt („Lingua“ unter „Lingua“); „(außerhalb der App)“/„(fuori dall’app)“ nicht auf
Papier (`druckAuftrag`); Kopfzeile des Lösungs-Hörblatts „Hörverstehen · Lösungen“.

**Inhalt.** `g-ecco3-verbi-pronominali-s3` q1 ordnete die Teile eines **deutschen** Satzes (DE→IT, verboten) → italienische Bedeutung
„Significato: non ho avuto il coraggio di partire da sola.“ + Erklärung (sentirsela = avere il coraggio), nur Material des Pakets
(Quelle `werkzeuge/grammatik/anno3/unita4.txt`). `g-daje-b1b2-047`: „Trovale“ bei bereits markierten Wörtern → „… parole o espressioni
segnate … Scrivi al loro posto quella giusta.“

**Test.** `druck.e2e.cjs`: Regelgruppe R38 (je Befund eine Prüfung: Satzanfang neben Linie einzeilig, Testzeilen ≥ 7,9 mm und nie dicht,
Nummer vor jeder Schlüsselaufgabe/Fortsetzung, keine Seite nur mit Quellen, keine Zwischenüberschrift am Fuß, keine dreifache
Einzelanweisung, Hinweis ≠ Auftrag und nicht doppelt, kein „Belegsatz“ auf fremdsprachigen Blättern, keine vollständigen Quellen im
Kurzschlüssel, Niveaus sortiert, Lücken nummeriert, kein „index.html“/„%C3“/App-Verweis, Drill-Zeilen ≥ 8,5 mm, Wortliste ≤ 5 Spalten +
Legende, Regelkasten-Paare einzeilig, keine Doppellinie, kein doppelter Titel, Notizlinien bis zum Seitenende). WP7 kennt Quellen je Blatt.
P5-03 auch „⏎ -…“, „⏎ )“ und „( ⏎ https“. R7-Ausnahme `mx-8-blatt` (S. 7: Regelkasten mit Aufgabe 7 unteilbar).
`aufgabentypen.e2e`: eine Drill-Aufgabe zählt so viele Aufgaben wie sie Zeilen hat, `.hb-sc-ans` gilt als Lösung.
Läufe: druck.e2e 68/68 (normal, IOS=1, ALLE=1 PDF=0 mit 1670 Paketen ohne Befund); Matrix runde36 126 Fälle und druck6 173 Fälle
(alle drei Gestaltungen, Word) – offen nur drei weiche R7-Befunde aus druck6 (67–69 %, schon vorher so); e2e 40/40, gestaltung 68/68,
lehrkraft 67/67, offline 9/9, a11y 61, beamer36 27/27, aufgabentypen (OHNE_ALLE=1) 56/56. Vorher/Nachher-Bilder:
`scratchpad/runde36/umsetzung-druck/crops/`.

**Offen (Inhaber).** 19 weitere Ordnen-Aufgaben mit **deutschem** Satz (ecco3 congiuntivo-imperfetto-m4, indiretto-passato-m3,
ipotetico-passato-m3, ipotetico-realta-m3, statistiche-m3) – wie s3 umstellen? Zeilennummern im Lesetext (P3-4) als
Inhaltsentscheidung; Punkte in der Mappe gemischt „%“ und „/“; Hinweis „noch nicht geprüft / zu klären“ auf dem Blatt für die
Schulleitung (Datenbank, hier nicht geprüft); Druck aus der iOS-App (Capacitor) nicht auf einem Gerät getestet.
### 7k-b37-darstellung · Build 37: Darstellung nach dem Design-Review Runde 36 (D36-01 … D36-24) (25.12.2026)

Grundlage: `scratchpad/runde36/design-review.md`. Geprüft mit Bildschirmfotos vorher/nachher auf iPhone 393×852 (App-Nachbildung mit
native.js/native.css), iPad 820×1180 und 1180×820, Computer 1440×900, je hell und dunkel. CSS als ein Block am Ende von `app.css`
(„Build 37 · Darstellung“); Beamer, Druck, Lehrkraft-Start (D36-13) und Mappe-Fenster (D36-14) bewusst **nicht** angefasst.

**Übungen.**
- D36-01 Mehrfachauswahl korrigiert: nur ✓/✕, das gedrehte Rahmen-Häkchen der Ankreuzbox ist weg.
- D36-02 Korrigierte Lücken zeigen die eigene Antwort ganz: `gapChFest()` (views.js) – nach dem Prüfen Breite = Eingabe + 3 Zeichen
  (höchstens 32, max-width 100 %); CSS rechnet für ✓/✕ 18 px mehr (Grundbreite kannte nur 26 px Rand+Innenabstand), kurze Lücken
  (`.gap-short`) und die Listenform (240-px-Deckel) eingeschlossen. Vor dem Prüfen unverändert (verrät nichts). Gemessen über alle
  Lücken-Pakete auf 393 px: abgeschnitten vorher 435 (richtig) / 528 (falsch) Lücken, nachher 0 / 0.
- D36-04 Rückmeldung in einem 6-px-Rhythmus; „Lösung zeigen“ ohne sichtbare 44-px-Fläche (Trefferfläche bleibt auf Touch), Regel-Verweis fließt.
- D36-05 Fehlerziffer und Lücke untrennbar: `mitNr()` hüllt beide in `span.gap-paar` (nowrap), Ziffer hängt oben links an der Lücke.
  Listenform unverändert.
- D36-07 Zuordnen korrigiert, Vorrat leer: eine Spalte. D36-08 Ordnen falsch: äußerer Rahmen neutral, ✓/✕ innen rechts (18 px).
- D36-09 Klassifizieren mit 4 Körben auf ≤ 499 px als 2 × 2. D36-15 Auswahl-Lücken als kurze Liste (`gcListe()`: ≥ 4 Zeilen, je eine
  Lücke, ≤ 32 Zeichen) ab 700 px zweispaltig (`.gc-liste`, nicht im Beamer).
- D36-18 Volle Punktzahl: keine Unterzeile „Alles richtig.“ unter „Alles richtig!“. D36-20 Aufgabenstellung 590 statt 650, Zeilenabstand 1,38.
- D36-24 Schlanker Kopf (iPhone) ohne zweite Fortschrittslinie, solange die Aufgaben-Leiste darunter zu sehen ist (layout.js
  `stepsBeobachten`, eigener IntersectionObserver; Rand oben = Kopfhöhe samt sicherem Bereich).

**Seiten.**
- D36-03 Meldung gleitet mit, wenn die Tab-Leiste zurückkommt (app.js beobachtet `body.tb-min` und misst `toastPlace` neu).
- D36-06 Schrift: „Kl. 8“ las sich wie „KI. 8“. `assets/inter.woff2` ist neu aus Inter 4.001 Variable (OFL, npm `inter-ui@4.1.1`,
  `variable/InterVariable.woff2`) mit denselben 230 Zeichen untergruppiert, das kleine l in der Zeichentabelle fest auf cv05
  („l mit Haken“) gelegt – eine `font-feature-settings`-Regel ginge an jeder `font`-Kurzschreibweise verloren. 71,7 kB (vorher 72,9 kB),
  Dateiname gleich, Offline-Liste (versionen.json, beim Bauen erzeugt) unverändert. Druckschriften ('Inter Druck' u. a.) unberührt.
- D36-10 Einstellungen dunkel: gewähltes Segment in voller Schriftfarbe.
- D36-11 Fortschritt ganz leer: nur „Stärken und Schwächen“ + Tagesziel in voller Breite, keine Nullen-Wochenleiste/-Kacheln/-„Nächstes“
  (konto.js, nur solange wirklich nichts geübt ist). D36-12 Hörkarten für Lernende ohne Beschreibung, ohne „Noch nicht bearbeitet“ und
  leere Leiste (erscheinen, sobald etwas bearbeitet ist; Lehrkraft unverändert).
- D36-16 Würfeln: keine Stufe vorgewählt (alle drei gleichrangig). D36-17 Suchfelder Grammatik/Hören/Wortschatz mit Lupe wie das Startfeld.
- D36-19 Start auf dem Telefon mit Übungsstand: „Weiter geht’s.“ einzeilig, Ring 72 px rechts, Wochenzeile darunter einzeilig.
- D36-21 Weblink: Dauer in der Adresszeile („governo.it · ca. 1,5 Min.“). D36-22 Mit Klasse teilen (nicht angemeldet): ein Satz, Wartezeit
  hinter „Mehr dazu“; Wortschatz-Hinweis gekürzt auf „1–2 Wochen vorher beginnen, 2–3 Runden pro Tag.“ (i18n `rows_b37darstellung.py`).
- D36-23 Verben: „Alle“ zuerst, Wähler in einer Zeile.

**Test.** `portal/tests/darstellung37.e2e.cjs` (16 Prüfungen, in `pruefen.py --browser`; gezielt `NUR=D36-02,D36-05`). Gegen den Stand
vor Build 37 schlagen alle 16 fehl.

**Zurückgestellt.** D36-13 (Lehrkraft-Start) und D36-14 (Mappe-Fenster) – eigene Runde; Beamer-Teil von D36-15 unverändert.

### 7k-b39-nacharbeit · Build 39: Nacharbeit nach Build 36–38 – Inhalt, Druck, Lehrkraft-Start, Mappe, Beamer (25.12.2026)

**Inhalt (Regel: keine Übersetzung DE → IT).** 35 Ordnen-Aufgaben ließen einen *deutschen* Satz auf Italienisch ordnen – im Kern eine
Übersetzung. Umgestellt wie `verbi-pronominali-s3` in Build 38: italienischer Auftrag aus dem Material des Pakets, Teile und Lösung
unverändert. 19 in ecco3 (`statistiche-m3` 4 · Umfrageergebnis, `congiuntivo-imperfetto-m4` 4 · Situation, `ipotetico-realta-m3` 4 ·
Situation, `ipotetico-passato-m3` 4 · „Realtà: …“ wie die Übung davor, `indiretto-passato-m3` 3 · direkte Frage „Riferisci la domanda“),
dazu beim Durchsuchen des ganzen Grundstocks 16 in it11 (`passivo-andare-m3` · „Bisogna …“ → andare + participio, `causativi-m3` ·
Situation, `implicite-m4` · explizite Form → „in forma implicita“, `focalizzazione-m3` · „Metti in rilievo …“). Quellen:
`werkzeuge/grammatik/anno3/unita1–4.txt`, `anno4/mezzi1.txt`, `mezzi2.txt`; neu gebaut mit `grammatik.py` + `bundle_stock.cjs`.
Nicht geändert (Absicht): Sprachmittlung (erlaubt), Zuordnen „Abbina … alla traduzione“ (Erkennen IT → DE, 15 Pakete),
`causativi-l2` (deutsche „lassen“-Sätze nach fare/lasciare sortieren – Sprachvergleich, keine Übersetzung; offene Frage an den Inhaber).
Test: `portal/tests/nacharbeit39.test.cjs` (in `npm test`): die 35 Aufgaben, Stichproben der Lösungen und **im ganzen Grundstock kein
Ordnen-Auftrag mit deutschem Satz in Anführungszeichen**. `korrektur22.test.cjs` prüfte noch den alten deutschen Satz → angepasst.

**Druck.** Der Hinweis „(dopo che …)“ blieb im PDF schon seit Build 38 zusammen (`.nw` in `hbScRows`); im **Word-Export** galt
`white-space: nowrap` nicht → `docWordHTML` setzt in `.nw` geschützte Leerzeichen. Neue Regel **R39** in `druck.e2e.cjs`
(jede Klammer einer Satzergänzung auf einer Zeile, per Range gemessen; schlägt ohne `.nw` an) und Fall `t-satz-klammer-kl13`
(`g-it13-lessico-s4`).

**Lehrkraft-Modus (F5-Rest).** Verbmaschine und Zahlen-Trainer zählten weiter: `beamer.js` umhüllt `window.dajeUebung`
(Übungstage, Wochenbalken, Serie) und `vbMark` (Fehlergewichtung `daje-verben-fehler-v1`) – im Lehrkraft-Modus ohne Wirkung.
Gewählte Übungsart/Stufe (`daje-verben-v1`, `daje-zahlen-v1`) und „Zuletzt geöffnet“ bleiben (Einstellungen, kein Lernstand).

**Hoher Kontrast (forced-colors).** Lückenfelder hatten `border: 7px solid transparent !important` (Platz für die box-shadow-Umrandung);
im Kontrastmodus wurde der Rand schwarz und am Beamer (Zoom 2,6) überlappten die Felder die Nachbarzeilen. Jetzt `forced-color-adjust: none`
nur für diese Felder: Rand durchsichtig, Fläche `Canvas` nur im Feld, Linie 2 px `CanvasText`, Fokus 3 px `Highlight`, korrigiert ohne
Rot/Grün (Systemfarben; Nummern und Rückmeldung zeigen falsch/richtig).

**Design (aus runde36/design-review.md).**
- D36-13 Lehrkraft-Start: drei Schnellstart-Kacheln ab 740 px in einer Reihe (vorher 2 + 1 bis 1100 px); Kartentitel und Kacheln ab 740 px
  ohne automatische Trennung; Knöpfe in den Karten ab 700 px einzeilig; mit Konto zwischen 1101 und 1279 px (iPad quer) zwei gleich breite
  Spalten statt 8 + 4 und einer Dreierreihe, „Material“ allein in der letzten Reihe über die volle Breite.
- D36-14 Mappe: Fenster am Computer 980 px; Fußleiste links „Alles leeren“ · „+ Neues Blatt“, rechts als Gruppe `.ws-bar-akt`
  „Am Beamer zeigen“ · „Mit Klasse teilen“ · „Lösungsblatt“ · **„Arbeitsblatt (PDF)“ rechts außen**. Reicht die Breite nicht (iPad hoch),
  rückt die Gruppe als Ganzes rechtsbündig in die zweite Zeile – die Hauptaktion steht nie allein. Einleitung/Zeilenangaben 14 px.
- D36-15 Beamer: gemessen bei 1920 × 1080 (Zoom 2,63, Textbreite 559 px) und 1180 × 820 (1,75, 571 px): nur 6 der 87 Auswahl-Listen
  haben Zeilen ≤ halbe Breite; feste zwei Spalten würden die übrigen 81 mitten in der Zeile umbrechen. Deshalb misst `beamer.js`
  (`bmSpalten`) bei neuem Inhalt, Beamer an/aus, Schriftstufe und Fenstergröße und setzt `.bm-2sp` nur, wenn jede Zeile passt.
  „il / la / lo parco“ (10 Zeilen) passt damit bei 1920 × 1080 ganz ins Bild (vorher bis 1207 px, also scrollen).

**Tests.** `portal/tests/nacharbeit39.e2e.cjs` (16 Schritte, in `pruefen.py --browser`, `npm run test:nacharbeit39`): Trainer im
Lehrkraft-Modus mit Gegenprobe als Lernende, Kontrast am Beamer (zwei Größen) und am iPhone nach dem Korrigieren, Listen am Beamer
(zwei Größen, Vergleichen), Start (820/1180/1440, mit Konto), Mappe (1920/1440/1180/820), Word-Export.
Bildschirmfotos vorher/nachher: Sitzungsordner `runde39/vorher`, `runde39/nachher`.

### 7k-b40-nachpruefung · Build 40: Nachprüfung von Build 39 – Beamer-Tastatur, Vollbild, Presenter, Sätze ergänzen, Inhalt, Druck (25.12.2026)

Grundlage: unabhängige Nachprüfung `runde40/nachpruefung.md` (3 × P1, 8 × P2, 8 × P3). Alle behoben außer P3-8 (offene Frage an den Inhaber).

**P1-1 Tastatur am Beamer (`beamer.js`, Keydown).** Läuft das Vergleichen, gehören Leertaste, → und ← dem Aufdecken – auch mit Fokus auf
einem Knopf der Leiste, im Menü „…“ oder auf einem Deckel (`frei = !knopf || (an && (inLeiste || deckelFokus …))`); Eingabe löst Knöpfe
weiter aus (Eingabe auf „Vergleichen“ beendet). Ohne laufendes Vergleichen bleiben Knöpfe Knöpfe (Leertaste auf „…“ öffnet das Menü).
Fokusführung: „Vergleichen“ per Tastatur bzw. V aus der Leiste → Fokus auf die nächste verdeckte Stelle (`fokusInsBild`, mit zweitem
Versuch nach zwei Frames, weil `shell.js` den Deckel umhängt); nach dem Aufdecken eines fokussierten Deckels → nächster Deckel
(`fokusWeiter`); „A“/„Alle zeigen“ → Fokus auf „Vergleichen“; Esc auf einem Deckel → Fokus auf „Vergleichen“; Esc im Menü → Fokus auf „…“.
Gehaltenes Esc (`e.repeat`) wird überall ignoriert.

**P1-2 Vollbild und Esc (`shell.js`).** Im Vollbild nimmt der Browser das erste Esc. Deshalb:
- Chrome/Edge: nach `requestFullscreen` `navigator.keyboard.lock(['Escape'])` → Esc kommt bei der Seite an, die Esc-Reihenfolge gilt auch
  im Vollbild: Menü → Hilfe → Vergleichen → Beamer beenden („einen Schritt zurück, zuletzt Beamer beenden“).
- Andere Browser (oder langes Esc): endet das Vollbild, nimmt `onFs` genau **einen** Schritt zurück (Hilfe zu / `bmSchrittZurueck()`:
  Menü zu, sonst Vergleichen beenden) und der Beamer läuft **im Fenster** weiter; ist nichts offen, endet der Beamer wie bisher. Kam
  im selben Moment ein Esc bei der Seite an (< 700 ms bzw. gedrückt), hat der Keydown den Schritt schon genommen → kein zweiter.
- Neuer Menüpunkt „…“ → **„Vollbild“** (`data-beamer="vollbild"`, `aria-pressed`, nur bei feinem Zeiger und verfügbarer API) holt das
  Vollbild zurück oder verlässt es. Wortschatz-Karten im Vollbild sperren Esc ebenso.
- Nicht am echten Gerät geprüft (nur Headless-Chromium 159/161 und Simulation): Verhalten von Safari/Firefox beim Vollbild-Esc.

**P1-3 Sätze ergänzen (173 Pakete) am Beamer.** Je Zeile (`.sc-row textarea[data-part]`) eine Stelle (Art `satz`), Zeilen nummeriert
(`.bm-gapno` in `.sc-start`), Deckel an der Zeile, Lösung (`modelAnswer` bzw. erste akzeptierte Antwort) als grüner Platzhalter **in der
Zeile**; eingetragen und falsch: „→ Lösung“ unter der Zeile. Der Lösungsblock am Ende bleibt am Beamer verborgen.

**P2-1 Presenter allein (Bild↓/Bild↑).** Bild↓: läuft kein Vergleichen und hat die Übung Stellen → Vergleichen starten und Lösung 1 zeigen;
dann je Druck die nächste Lösung; nach der letzten → nächste Übung der Mappe (ohne Mappe: Ansage „Alle n Lösungen sind aufgedeckt.“).
Bild↑: letzte Lösung verdecken, davor vorige Übung – eine schon verglichene Übung erscheint dann **ganz aufgedeckt** (wie „zurück“ in
Folien). N/P und ‹ › springen weiter direkt zwischen den Übungen. Tastenkürzel-Hilfe erklärt es je nach Lage.
Lesen geht vor: steht die erste Stelle noch unter dem Bildschirm (Lesetext, Worterklärungen), blättert Bild↓ erst eine Seite weiter;
sind ohne Mappe alle Lösungen auf, blättert Bild↓ bis zum Seitenende und sagt erst dann „Alle n Lösungen sind aufgedeckt.“
(`lehrkraft.e2e` B24 L23-01 „Bild ab erreicht die Worterklärungen“). Der Sprung zur Aufgabe hält die Leiste nur bis `scrollend` sichtbar.

**P2-2** Hörübungen am Beamer ohne „Arbeitsfassung … Redaktion“ und „← Alle Hörübungen“ (`.draftbar`, `.back-link` am Beamer aus).
**P2-3** Unsichtbare Leiste auf Touch-Geräten: `pointer-events: none` (nur `hover: none`); ein Tipp in ihren Bereich holt sie zurück und
wird verschluckt (löst weder „Beamer beenden“ noch darunter etwas aus). Beim programmierten Sprung zur Aufgabe bleibt sie sichtbar (`bmSprung`).
**P2-4** Ordnen: Lösung als fertiger Satz (`window.dajeOrdSatz`, aus `hbSatz`), auch im Lösungsschlüssel der Lehrkraft.
**P2-5** Hoher Kontrast: aufgedeckte Lösung in `CanvasText`, fett, Rand `CanvasText` (vorher GrayText = im Emulator Dunkelrot).
**P2-6** `verlauf.js`: zwei kurz nacheinander geschlossene Dialoge lösen nur ein `history.back()` aus (`dialogBack` synchron gesetzt,
im popstate ggf. Dialog-Eintrag neu angelegt). `lehrkraft.e2e` B15 (L15-02/L15-10) danach 5 × grün; `dash()` im Test nutzt `nav()`.
**P2-7/P3-6 Inhalt** (`anno4/mezzi1.txt`, `mezzi2.txt`, `anno3/unita1/2/4.txt`, neu gebaut): Sara statt „tu … da sola“, Luca statt
„mi … sarei tornato“, „Parla Anna“ bei einer weiteren Ich-Aufgabe mit fester Endung; Aufträge als ganze Sätze („Riscrivi con andare +
participio e metti le parole in ordine.“, „Riscrivi in forma implicita e metti le parti in ordine.“), „finiscono le vacanze, ma tu e la tua
famiglia vorreste …“, „Fai una previsione: come sarà il suo inglese?“, „10 % … È poco“ mit geschützten Leerzeichen.
Nebenbei: doppelte Zeile „In 11ª classe gerundio composto …“ in der Regel von `g-it11-implicite-*` (mezzi2.txt) entfernt (im Druck sichtbar).
**P2-8** Auswahl-Lücke: Nummer und Deckel stehen **vor** der Wahl in einer nicht umbrechenden Klammer `.bm-wahl-paar`.
**P3-1** Kategorisieren am Beamer: eine kompakte Zeile je Wort (Subgrid: Wort · Korb-Chips · Deckel), bei 1920 × 1080 etwa 7 Wörter je Bild (vorher 3), 20 Wörter auf ≤ 3 statt 7 Bildschirmen.
**P3-2** Wortschatz-Endkarte: nur ein „Beenden“, Bild↓/→ = „Noch n“; nach der letzten Runde „Neu mischen“.
**P3-3** Neu laden am Beamer: Beamer (ohne Vollbild, das braucht eine Geste) und Stundenfolge laufen weiter (`sessionStorage`
`daje-beamer-lauf-v1`, `daje-beamer-folge-v1`, nur dieser Tab; nach „Beamer beenden“ gelöscht). Keine localStorage-Schlüssel geändert.
**P3-4** Tastenkürzel: „⌘/Strg ↵ Vergleichen aus einem Feld heraus“. **P3-5** Druck Ordnen: gemeinsamer Auftragsanfang nur in der ersten
Zeile (`hbSaetze`, `hbHead`). **P3-7** Lange korrigierte Eingabe endet sichtbar mit „…“ (statt hart abgeschnitten).
**P3-8 offen:** Wortschatztest „test-de“ (DE vorgegeben, IT schreiben) – unverändert, Entscheidung des Inhabers.

**i18n:** `werkzeuge/i18n/rows_b40.py` (7 Zeilen). **Tests:** `portal/tests/nachpruefung40.e2e.cjs` (23 Schritte; `pruefen.py --browser`,
`npm run test:nachpruefung40`, CI-Workflow); `beamer36.e2e` V2 an Bild↓-Ablauf angepasst; `korrektur22.test`/`nacharbeit39.test` an
neue Aufträge; `gestaltung.e2e` B10 misst das erste sichtbare Bedienelement (Zurück-Link am Beamer aus).
Nebenbei (Chromium 161): Startseite ohne Konto bei 820 px – „Mehr dazu“ rutschte in der Zeile „Klassensitzungen“ in eine zweite Reihe
(`beamer36` F6 schlug unter 161 schon vor Build 40 fehl); Text darf schmaler beginnen (`flex: 1 1 15em`).
Bildschirmfotos: Sitzungsordner `runde40/umsetzung`.

### 7k-b41-inhalt · Build 41: Inhaltsdurchsicht Italienisch – Varianten, eindeutige Aufgaben, Zitat Rialto (25.12.2026)

Grundlage: `runde41/inhalt.md` (24 Einträge, 9 × P2, 15 × P3), jeder Eintrag vor der Änderung an der Quelle geprüft. Alle umgesetzt,
Nr. 4, 5, 19 leicht abweichend vom Vorschlag. Test: `portal/tests/inhalt41.test.cjs` (in `npm test`) prüft mit `scoreAnswer`: neue Variante zählt,
typische Fehler nicht.

**Grundsätze (gelten auch für neue Aufgaben)**
- **nulla = niente**, wenn „niente“ nicht vorgegeben ist. Nennt der Auftrag, die Klammer oder der Ausgangssatz „niente“, bleibt es dabei.
- **Ordnen** zählt genau eine Reihenfolge (die Bewertung kennt keine Alternativen). Also Karten so schneiden, dass nur eine möglich ist:
  Satzzeichen an die letzte Karte, nur zusammenfassen, was nicht geübt wird. „già“/„ancora“ ist im Thema `gia-ancora` immer eine eigene Karte.
  Kein Auftrag verspricht Varianten.
- **Satzergänzung** sucht den Schlüssel **in** der Antwort. Wer Kurzformen ergänzt («il più lungo d’Italia»), muss den geübten Fehler
  mit `nicht:` sperren («il fiume **il** più lungo d’Italia» enthält die Kurzform). Dazu `tipp:`, der das gesperrte Wort nennt.
- **Kurzantworten zum Text**: neben dem Bruchstück auch den kurzen ganzen Satz hinterlegen.
- **Zitate**: Sprachfehler des Originals nur berichtigen, wenn der Quellenvermerk es nennt; `rest23.test` (`BERICHTIGT`) verlangt das.

**Dabei gefundene Lücken in der Bewertung (nicht in der Liste, behoben):** «la montagna la più alta del mondo», «più peggiore del primo»,
«più meglio di Anna» und «molto buonissimo» zählten als richtig. 29 Sätze haben jetzt eine Sperre (`nicht:`): 7 in `superlativo-relativo-s2`,
3 in `comparativo-s3`, 2 in `avverbi-confronto-m2`, 17 mit -issimo.

**Rialto (`g-daje-b1b2-195`)**: Die zitierte Voce nennt den Markt „sulla sponda orientale“. it.wikipedia widerspricht dem selbst: „Rialto
(Venezia)“ (Markt um San Giacomo di Rialto), „San Polo (sestiere di Venezia)“ (Rialto mit Markt gehört zu San Polo; das Viertel grenzt im Norden und Westen an Santa Croce,
sonst an den Canal Grande) → Westufer. Die Angabe ist im Zitat mit […] ausgelassen, nicht umgeschrieben.

**Bewusst nicht ergänzt:** «dell’Italia» beim Superlativ (üblich ist «d’Italia», Merkkasten); «nulla» bei vorgegebenem «niente» (9 Stellen);
Sprachnamen mit Artikel bei reiner Umformung (Vorlage ohne Artikel).

### 7k-b45-inhalt · Build 45: Wortschatz, Regelkästen, Lesetexte 202/b1b2, Sperren in Satzergänzungen (26.12.2026)

Grundlage: `runde42/wortschatz-erklaerungen.md` (Abschnitte 2, 4, 5; S1–S4 und Synonyme: Build 42). Test: `portal/tests/inhalt45.test.cjs` (in `npm test`).

**Wortschatz:** Übersetzungen, Beispiele und Hinweise in 37 Einträgen berichtigt. Keine id, Lektion oder Reihenfolge geändert; der Lernstand hängt an
`Paket-id-Eintrags-id`, eine Umstellung war deshalb nicht nötig. Nur ein Stichwort neu geschrieben (`it-ecco2-u5-approccio` 027: „ci vuole + sg. / ci
vogliono + pl.“, alte Schreibung zählt weiter). Grundsatz: Eine nur ungenaue Buchübersetzung bleibt als weitere Lösung stehen, die treffendere kommt davor
(basare su, fortunato, professionista). Gestrichen ist nur „Zeitgenosse“ (= contemporaneo). `schifo!` und „das Finale“ prüft die Eigentümerseite am Buch.

**Regeln:** -co → -chissimo oder -cissimo nach dem männlichen Plural (bianchi/simpatici) · camminare, viaggiare, ballare, nuotare mit avere ·
ci: Ort, an dem man ist oder wohin man geht (da nur mit Person), nicht Herkunft · Verdopplung im Imperativ nicht bei gli · uno wie lo auch vor ps, gn, y.

**Maxiprocesso:** Die Quellen nennen für den 16.12.1987 verschiedene Zahlen (342, 346, 360) → überall „più di 300 condanne“, Vermerk in der Quelle.

**Sperren (`nicht:`), neue Regel für Satzergänzungen:** Der Schlüssel wird IN der Antwort gesucht. Kann der geübte Fehler um den Schlüssel herum stehen
(«**la** voglio comprarla», «**la** mia madre», «**la gente** si beve», «con cui esco **con lei**», «da due anni **fa**»), muss er gesperrt sein, mit `tipp:`.
326 Sperren in 226 Sätzen (50 Übungen) ergänzt. Lücken und Kurzantworten vergleichen ganz und sind nicht betroffen. Falsches Hilfsverb und falsche
Angleichung waren schon dicht. Die Nebenwirkung einer Sperre (Satz gilt als „Umformung“, la una = l’una) war ein Fehler und ist seit Build 46 weg.
**Bewusst nicht gesperrt:** Wiederholung mit Komma, wo Pronomen nicht das Thema sind («non l’ho ancora visto, il film» ist gesprochenes Italienisch).

### 7k-b46-nachpruefung · Build 46: Nachprüfung von Build 41–45 (26.12.2026)

Grundlage: `runde45/nachpruefung.md` (N45-01 … N45-15), alle umgesetzt. Tests: `portal/tests/nachpruefung46.test.cjs` (`npm test`) und
`portal/tests/nachpruefung46.e2e.cjs` (9 Schritte; `pruefen.py --browser`, `npm run test:nachpruefung46`, CI-Workflow).

**N45-01 Wertung.** „Umformung“ (Zeitangaben und Agens gleichwertig) ist ein Satz nur noch mit `require`, nicht mehr durch `reject` oder `hint`.
Ausgeschriebenes lo/la vor Vokal zählt nur mit dem neuen Feld `elision` („lo“ **oder** „la“; `elision:` in der Textquelle, 11 Sätze mit
Objektpronomen). Vorher galten beide überall: «lo ho cercata», «la una», «lo albergo». „l’ ora“ mit Leerzeichen zählt nur bei `require`/`elision`.
**N45-02 Tipps.** In der Textquelle gehört ein `tipp:` zu den `nicht:` davor, mehrere Paare je Satz sind möglich:
`| nicht: la maglietta | tipp: … | nicht: l’ho comprato | tipp: …`. Daraus entsteht `rejectHints` ({Sperre: Tipp}), wo der Tipp von `hint` abweicht.
Jede Sperre braucht einen Tipp (Test). Meldung ohne Tipp: „«…» passt hier nicht.“
**N45-09/10 Sperren.** Ganze Wortfolgen sperren, nicht einzelne Wörter («alla prof», nicht «prof»; «in tre giorni», nicht «in»); beim doppelten Pronomen
auch den ganzen Satzanfang («lo voglio comprarlo»). Betontes «al cinema ci vado» bleibt gesperrt, der Tipp sagt, dass man es so spricht.
**N45-03/14 Suche.** `woerter()` macht aus c’è, c'e, c´è, „c e“ dasselbe Wort, ebenso cos’è und dov’è. Der Test sucht jeden Thementitel in sechs Schreibungen.
**N45-04 Aufgabenlink.** `hwListe()` (aufgabe.js) ist die eine Quelle für Pflicht, Freiwilliges und Stufe in Ergebnis und Rundenende. Ohne gewählte Stufe
führt nach dem Kern nur „Zur Aufgabenliste“ weiter.
**N45-06 Bedeutungen.** Ganzer Wortschatz durchgesehen: gut 540 Stichwörter mit weiteren deutschen Bedeutungen (`acceptedTranslations`, nur Wertung). Bei gleichen
Stichwörtern in allen Listen. Angezeigte Übersetzungen, ids und Lektionen unverändert. **N45-07** „und“/„e“/„ed“ trennen Bedeutungen wie „oder“.
**N45-08** `istNomen()` (app.js): ohne Angabe zur Wortart zählt der Artikel in beiden Sprachen (lo sportivo = l’atleta).
**N45-12 Teilen.** Hörübungen, die Lernende nicht öffnen können: kein Link, kein QR-Code, kein „Mit Klasse teilen“ (`hwTeilbar`), nur der Hinweis; die Beamer-Ansicht
bleibt. Ein alter Link meldet Lernenden „Diese Hörübung zeigt dir deine Lehrkraft im Unterricht.“
**Darstellung** (Block „Build 46“ am Ende von app.css): N45-05 Lernjahre behalten ihre Breite, dazu Würfeln und Verben ohne waagrechtes Schieben bei 320 px;
N45-13 Druckfenster dunkel; N45-15 Übungsart-Blatt einspaltig, wenn es eng wird, Stufenwahl in einer Zeile, „Lektion 1“ ungetrennt, Luft auf dem Buchdeckel.

**i18n:** `rows_b46.py`.

### 7k-b43-vorbereitung · Build 43: Vorbereitung der Lehrkraft – Suche, Wortschatztest, Teilen, Aufgabenlink mit Stufen, Sitzung am Beamer (25.12.2026)

Grundlage: Prüfrunde 41 (`runde41/lehrkraft.md`, L41-01 … L41-21, Vorschläge V1/V2). Umgesetzt: L41-02 bis L41-05, L41-07 bis L41-21 und V1.
**Nicht umgesetzt:** L41-01 (Namenskollision `wsUnits`, Build 42), L41-06/V2 (Wortschatz in die Mappe – Entscheidung des Inhabers, Rechte offen).

**L41-04/05 Suche (`suche.js`).** Zwei Listen am Anfang der Datei: `GRAMMATIK` (Begriff → Anfänge von Thementiteln, **Reihenfolge = Rang**) und
`THEMEN` (Sachthemen → ganze italienische Wörter in Lektions-, Übungs- und Hörtiteln). Links nur die Grundform eintragen: Mehrzahl, Beugung, ae/oe/ue
und Zusammensetzungen erkennen `stamm()`/`begriff()`. `vorbereitung43.test` prüft, dass jeder Anfang etwas trifft und kein Begriff doppelt steht.
`zerlegen()` liest Klasse („Kl. 9“, „9. Klasse“, „9b“, „Jgst.“, „12/13“), Lernjahr („2. Lernjahr“, „Secondo anno“), Oberstufe und Lektion heraus; sie
grenzen ein. Eine Zahl am Ende („passato prossimo 9“) bevorzugt nur. Rang: genauer Titel, Wort im Titel, Fachbegriff in Listenfolge, Lektion/Übungstitel,
Lehrplanbezug; bei Gleichstand die eigene Klasse. Kurze Wörter (≤ 3) erst als ganzes Wort, ein Tippfehler wird nur verziehen, wenn sonst nichts passt
(„Gezeigt werden Treffer für …“). Dieselben Funktionen nutzen „Thema suchen“ in der Grammatik (`dajeSuche.themen`) und das Stichwortfeld der Mappe
(`dajeSuche.uebungen`; eine Klasse im Feld gilt vor dem gewählten Lernjahr). Was daje nicht hat (Diktat, Aussprache, Alphabet, Begrüßung), findet weiter nichts.

**L41-02** `cum` (frühere Lernjahre) ist aus und beim Öffnen eines Buchs wieder aus. Eingeschaltet nennt die Leiste „dazu 1026 aus Primo anno · zusammen
1172 Wörter, als Liste etwa 31 Seiten“ (Schätzung mit 38 Wörtern je Seite; die genaue Zahl steht in der Vorschau).
**L41-07** Der Test hat eigene Spalten: neues Feld `testCols` in `ripassa-doc-v1`, `cols` gilt nur noch für die Liste (alte Werte bleiben lesbar).
`DOC_TEST_COLS` (docs.js) erlaubt je Richtung nur Spalten, die die Lösung nicht zeigen; kommt das Wort in einer Erklärung vor, steht dort „…“.
**V1** Nur beim Test: Blatt „Test | Lösungsblatt“, „alle · 10 · 20 · 30“, „Neu mischen“. Vorgabe: bis 30 Wörter alle, sonst 20. „alle“ bleibt in
Listenfolge mit Abschnitten, eine Stichprobe steht gemischt ohne Abschnitte; doppelte Wörter nur einmal. Zustand nur im Speicher (`docTest`), neu bei jeder Vorschau.
Über dem Blatt steht „20 von 141 Wörtern · 1 Seite“ (`.doc-zahl`, nie gedruckt).
**L41-08** Mit Auswahl heißt der Knopf „Auswahl aufheben“; im Übungsart-Blatt der Lehrkraft „Als Liste drucken oder Word“ für die ganze Lektion.
**L41-03** `verlauf.js` `dajeSeitenLink()`: Teilen gibt die offene Seite weiter (Thema, Buch, Werkzeug, Hörliste, Aufgabe); auf anderen Seiten ist der Knopf
ausgeblendet. „lernen“ teilt weiter die Trainingsauswahl.
**L41-10** Aufgabenlink mit Titel „… · alle Stufen“ (auch schon verteilte): „Für alle“ (Kern) und „Mehr Übung – freiwillig“ mit Stufenwahl; Zähler und Startkarte
zählen den Kern. Stufe im Eintrag von `daje-aufgaben-v1` (Feld `stufe`), nur auf dem Gerät. Andere Links bleiben eine flache Liste. Klassensitzungen unverändert.
**L41-12** Ausgeblendete Hörübung im Link: „Eine Übung zeigt dir deine Lehrkraft im Unterricht.“ (`hoerenVerborgen`); auf der Karte „nur für dich sichtbar“.
**L41-09** Sitzung am Beamer ohne Personen: keine Nullzeile, QR-Code an die Fensterhöhe gebunden, Adresse daneben. **L41-11** Korbnamen brechen um.
**L41-13** Zahl „passende Übungen“ nach 200 ms Tipp-Pause. **L41-14** Titelzeile am Beamer misst die Leiste (`titelPlatz`). **L41-15** Beamer-Start schließt die Meldung.
**L41-16** Feste Mindestbreite von `.ws-add`. **L41-17** „Arbeitsblatt“ und „Lösungsblatt“ überall (auch gedruckte Kopfzeile auf Deutsch); „Kurzer Schlüssel“ und die
CILS-Bezeichnungen bleiben. **L41-18** „seit 1 Min.“; nach dem Ende keine Meldungen und kein „gerade aktiv“. **L41-19** Schalter nur, wenn etwas übrig bleibt.
**L41-20** Keine Lernstand-Texte für Lehrkräfte; Titel aus der Auswahl. **L41-21** Wellenlinie statt Durchstreichen.

**i18n:** `werkzeuge/i18n/rows_b43.py`. **Tests:** `portal/tests/vorbereitung43.test.cjs` (`npm test`), `portal/tests/vorbereitung43.e2e.cjs`
(22 Schritte; `pruefen.py --browser`, `npm run test:vorbereitung43`, CI-Workflow). Bildschirmfotos: Sitzungsordner `runde43`.
**Offen beim Inhaber:** L41-06/V2 (Wortschatz in der Mappe), P3-8 (Test „Italienisch eintragen“, unverändert vorhanden).

### 7k-b42-lernweg · Build 42 · Lernweg und Wertung im Wortschatz

Grundlage: `runde41/lernweg.md` (L41-01 … L41-22) und die Bewertungs-Abschnitte S1–S4 aus `runde42/wortschatz-erklaerungen.md`.

**Wertung (`grading.js`, beide Richtungen).** Zuerst wird die ganze Eingabe verglichen. Ist sie nicht richtig, wird sie an `, ; /`, „oder“
(„o“, „oppure“) zerlegt (`compare` → `compareOne` je Teil; ein Trennzeichen darf zur Lösung gehören):
- alle Teile richtig → **richtig**, Reihenfolge und Trennzeichen egal; eine Bedeutung genügt weiterhin;
- ein Teil falsch, aber mindestens so viele richtige wie falsche → **kein „Richtig“**, sondern Hinweis `mixed` („Ein Teil stimmt. Das passt nicht: …“), zählt danach „mit Tipp“;
- mehr falsche als richtige → **falsch** (kein Durchprobieren);
- nur Ungenaues (Tippfehler, Umlaut, Artikel) neben Richtigem → dessen Hinweis.

Weiter: „il lago, i laghi“ nimmt die Grundform (S1; ganze Sätze ausgenommen), ß = ss, ä = ae …, „Kuche“ = Hinweis `umlaut`; „jemandem“ = „jdm“,
„etwas“ = „etw.“, „qualcosa“ = „qs“; „weggehen/-fahren“ → „wegfahren“ (`TRENNBAR`) (S4). Artikel: `article_un_m`/`article_un_f` (un’armadio, un amica),
`article_accent(_wrong)` (citta), `apostrophe_missing` (l armadio); unbekanntes Geschlecht → `article_unsure` statt Lob. Tipp: Artikel sofort, je Tipp ein Buchstabe.
IT → DE kennt die Bedeutungen desselben Stichworts in anderen Listen (`app.js` `gleicheStichwoerter`, S3): „Auch richtig! Hier gesucht: …“.
Getrennt bleibt, was sich in Artikel, Geschlecht, Groß-/Kleinschreibung oder ! ? unterscheidet (il/la finale, Natale/natale, Perché?/perché).

**Daten** (`grundstock/vocabulary`, ids und Lektionen unverändert; Schlüssel des Lernstands = Paket-id + Eintrags-id, daher keine Umstellung):
Wörter mit l’ haben `grammar.gender` (`common` = beide); 10 Einträge mit Komma-Übersetzung aufgeteilt; „la zuppa / la minestra“;
neues optionales Feld **`acceptedTranslations`** (nur Wertung IT → DE, nie angezeigt; `content-contract.js`) bei gut zwei Dutzend Einträgen.

**Oberfläche.** Ein Übungsart-Blatt für Lektion und einzelnen Abschnitt (`wsListeUeben`; `#vocabulary-set-dialog` gibt es nicht mehr);
Lösung mit Lautsprecher auch bei „Richtig.“; Zähler „Neu 3 / 10“; Suche „Lektion 3“ (`wsLektionen`, vorher von `wsUnits` aus worksheet.js überschrieben);
`weiterKnopf` (auch nach bewerteten Übungen „Zurück zum Thema“/„Alle Hörübungen“, nach Neuladen über DOMContentLoaded in grammatik.js);
Ergebnis nennt falsche und leere Aufgaben, wird beim Blättern eine Zeile (`.is-klein`); „Fehler wiederholen“ springt nur zu Falschem (`focusZiel`);
Lernjahr in der Mitte (`grBandMitte`); Rückweg an die alte Stelle: Verlaufseinträge merken sich in `p`, was darunter liegt (`verlaufZurueck`).

**Namenskollisionen:** `lernweg42.test` bricht ab, wenn zwei global geladene Skripte denselben Namen anlegen; gewollte Umhüllungen stehen mit Grund in `ABSICHT`.
**i18n:** `rows_b42.py`. **Tests:** `lernweg42.test.cjs` (alle Einträge, beide Richtungen), `lernweg42.e2e.cjs` (16 Schritte; `pruefen.py --browser`,
`npm run test:lernweg42`, CI). Bildschirmfotos: Sitzungsordner `runde42/lernweg`.

### 7k-b44-druck · Build 44: Druck, Runde 7 – die 25 Befunde aus runde41 (Nummern, Word, Seitenaufteilung, Tempo) (26.12.2026)

Grundlage: Druck-Review `runde41/druck.md` (3 × P1, 14 × P2, 8 × P3). CSS in **einem** Block am Ende von `app.css`
(„Build 44 · Druck Runde 7“). Keine neuen Oberflächentexte, daher keine `rows_b44.py`. Kein Datenbankzugriff.

**Eine Zählung für alles (Befunde 2, 11, 14, 23).** `hbNums(q)` in `hoerblatt.js` ist die einzige Stelle, die Nummern vergibt. Blatt,
Lösung (`hbGap`, `hbGapNums`) und Schlüssel (`hbKeyHTML`) lesen daraus, Word wandelt deren HTML um. **Nie wieder** `i + 1` in einer Ausgabe
zählen. Arten: `keine` (eine Lücke), `eigen` (die Zeile trägt ihre Nummer, z. B. 31–36; mehrere Lücken in der Zeile: 7a, 7b), `folge`
(„1. ___ · 2. ___“, Text ordnen → Nummer + Kästchen als Paar), `zeile` (eine Lücke je Zeile, Nummer hängend), `hoch` (kleine Nummer vor
der Lücke, in Textreihenfolge). Aufgabennummern (1, 2 / a, b / leer bei einer einzigen Aufgabe) kommen aus `hbAufgNr`, auch bei CILS.
`hbAnswer` und `hbKeyTable` (unbenutzt) sind entfernt.

**Nachweis:** `portal/tests/fixtures/druck-nummern.js` liest nur das fertige DOM und die Übungsdaten, nicht `hbNums`: Jede sichtbare
Nummer auf Blatt und Lösung muss im Schlüssel genau einmal stehen und zur Antwort der Daten führen (Lücken, Tabellen, Zuordnen über den
Buchstaben, Kategorien, Ordnen, Auswahl, Drill, CILS, Mappe); `wordPruefen` vergleicht die Nummernfolge in Word und die Hervorhebung.
`druck.e2e`: fester Satz (16 Fälle) in jedem Lauf, ganzer Bestand mit `ALLE=1`. Vorher: 19 Pakete mit 314 falschen Stellen.

**Word (1, 9):** Lösung fett **und** unterstrichen, falsches Wort durchgestrichen (auch auf dem Lösungsblatt); Abstand nach Nummern;
„Mögliche Lösung“ und Zusatzangaben der Wortliste in eigener Zeile; Texte nur für Bildschirmleser entfallen.

**Seitenaufteilung (`dialog.js`):**
- 4/10: Nummer, Lücke und Satzzeichen danach stehen in `.gz` (`white-space: nowrap`); die Lösung in der Lücke darf umbrechen.
- 5: Geteilte Aufgaben merken ihre Teile (`teil`); landen beide auf derselben Seite, fügt `vereint()` sie zusammen.
- 6: `hbHead` legt den vollen Auftrag in `template.hb-voll` bereit; beginnt eine Seite mit so einer Teilaufgabe, setzt ihn `mitAuftrag()` ein.
- 22: Es wird nie so geteilt, dass auf der Folgeseite nur die Erklärung steht (`nurEx`).
- Seiten unter 70 %: Die Fassung mit besser gefüllten vorderen Seiten gilt schon ab 72 % der Rechnung (Abstände am Seitenende zählen dort mit).
- **Tempo:** `splitQ` maß jede mögliche Trennstelle einzeln, jedes Mal mit neuem Umbruch des ganzen Blatts. Jetzt Halbieren und Zwischenspeicher
  je Aufgabe und Dichte (`teilerVon`). Ergebnis in 651 Fällen zeichengleich; große Mappen etwa dreimal so schnell (Mappe mit acht Übungen unter Last 8,0 → 2,3 s).

**Ordnen (3):** Hinweis „Scrivi i numeri da 1 a n“ je Aufgabe berechnet; ändert sich n in einer Übung, steht „(1–5)“ hinter dem Auftrag
(`hbHintNeu`, `hbSpanne`). Alle 40 Pakete mit wechselnder Zahl geprüft.

**Punkte für Schreibaufgaben (8).** Nennt der Auftrag eine Textlänge (`wortZiel`), gilt: **je 20 Wörter ein Punkt**, gerechnet mit der
Mitte der Spanne, gerundet, mindestens 2, höchstens 10. Beispiele: 40–60 → 3, 70–90 → 4, 80–100 → 5, 100–130 → 6, 120–150 → 7, ab 200 → 10.
Zahlen im Auftrag wie „mindestens zwei Fragen“ zählen dann nicht mehr. Unverändert: `q.points`, Teil B (Prozent), Kolloquium (ohne Punkte), CILS.

**Sprache der Erklärung (17):** deutsches Blatt → `explanationHelp`; sonst nur Erklärungen in der Sprache des Blatts (`hbErkl`). Belege aus
dem Text („«…»“) und Gegenüberstellungen mit „=“ gelten auf beiden.

**Kleinere:** 7 „(stile formale)“ doppelt (Quelle `mezzi2.txt`); 12 Abstand beim Zuordnen; 13 Lösung mittig; 15 hängender Einzug;
16 kurze Klammern ungeteilt; 18 Zeichen ≠ ʃ ʒ ☺ ☹ ↑ ↓ ₂ ⅓ Ė in `DRUCK_ZEICHEN` gezeichnet, weiches Trennzeichen aus „disoccupazione“
entfernt; 19 Linie im Wortschatztest 4 mm kürzer (Schreibspalte mit Zusatzspalten 42 bzw. 36 % statt 55 %); 20 breitere Spalten bei langen Köpfen (`.weit`); 21 fast leere Spalte der
Wortliste wird Zusatzangabe; 24 Wortkasten ohne Satzanfänge (`HB_KLEIN`, geschlossene Liste, Bestandstest).

**Kein Fehler (25, Testhilfe):** CILS „La formazione scuola-lavoro“ hat unter Chromium 161 vier statt drei Seiten, weil ein Absatz dort eine
Zeile länger läuft; auch die dichteste Fassung passt dann nicht auf drei. Das nicht druckbare `eigen-interview-with-a-101-year--k5lj` ist
englisch und wird niemandem angeboten (`LERN_ACTIVE`); die 58 Wortlisten rief das Skript des Reviews mit der falschen Funktion auf.

**Tests:** Regelgruppe `R44` und Nummernnachweis in `druck.e2e`. Nebenbei: Der dritte Teil einer geteilten Aufgabe hieß auf
italienischen Blättern „Fortsetzung“ statt „continua“ (`hbContL`). Bildschirmfotos und Messungen: Sitzungsordner `runde44`.

### 7k-b47-druck · Build 47: Druck, Runde 8 – die 20 Befunde aus runde47 und die Beobachtungen a–g (26.12.2026)

**Das deutsche Blatt steht für sich (D47-01, D47-02).** Auf dem deutschen Blatt wird nur `promptHelp` gedruckt. Darum gehört in
`promptHelp` alles, was man zum Lösen braucht und was nicht schon im Aufgabenkörper steht: Ausgangssatz, Situation, Felder, Beispiel,
Wortliste, „Parole utili“. Diese Zeilen stehen auf Italienisch unter der deutschen Anweisung, je in eigener Zeile (in den
txt-Quellen als `\n`, `werkzeuge/grammatik.py` macht daraus einen Umbruch). Der Vertrag erlaubt dafür 1500 statt 500 Zeichen.
Gedruckt werden sie in normaler Schrift und mit `lang="it"` (`zeilen` in `hbHead`). In der App steht die italienische Anweisung
daneben; `hilfeDaneben(q)` (views.js) lässt dort die Zeilen weg, die wörtlich auch in ihr stehen.

**Dauerhafte Prüfung über den ganzen Bestand** (`portal/tests/fixtures/druck-inhalt.js`, läuft in jedem druck.e2e ohne `FALL`/`CASES`,
mit `ALLE=1` auch mit Seitenaufteilung): Jedes Textstück der Daten steht auf dem fertigen Blatt und in Word, deutsch und
italienisch. Zitate, die der deutsche Auftrag nur übersetzt, stehen von Hand geprüft in `UEBERSETZT`. Schlägt die Prüfung bei einer
neuen Übung an, gehört die Vorgabe in `promptHelp`; nur eine echte Übersetzung kommt in die Liste. `inhaltDaten` prüft außerdem
Anrede/Gruß/Sprecherwechsel in eigener Zeile, „tra parentesi“ und „riquadro“ gegen die Darstellung, Verweise auf nicht gedruckte
Texte und Punkte = Raster.

**Briefe und Dialoge (e, D47-03).** Anrede, Text, Gruß und Name bzw. jeder Sprecher stehen in den Daten in eigenen Zeilen. In
`reading.text` trennt eine Leerzeile die Teile (einzelne Umbrüche werden dort nur bei langen Zeilen zu Absätzen). Lücken-Ids und ihre
Folge, Nummern und Wertung sind gleich geblieben (alter gegen neuer Bestand verglichen). Bewusst unverändert: literarische
Originale (b1b2-038, -083, -143, -149) und kurze Übungszeilen „– Frage? – Antwort“.

**Punkte (g, D47-13).** Hat die Erklärung ein Raster „(0–6) … (0–10)“, gilt dessen Summe (`hbRaster`), auch vor `points`. Sonst
bleibt „20 Wörter = 1 Punkt“.

**Schreiblinien (c, D47-06, D47-09, D47-10).** `td.blank::after` mit echtem Rand, 0,4 pt in `--p-line`, wie `.hb-line`; keine Farbverläufe
mehr. Ab drei Spalten hat der Wortschatztest eine Haarlinie je Zeile. In Word stehen Linie, Höhe und Spaltenbreite direkt am Element,
weil Textprogramme sie aus Klassen und `colgroup` nicht verlässlich lesen.

**Test (b).** Rechts oben „Test · ___ / n“ (kurze Linie für die erreichten Punkte), n = Zahl der Wörter, auch in Word, nicht im Dateinamen; nicht auf Wortliste und Lösungsblatt. Der Schalter „Punkte je
Aufgabe“ gilt dort nicht, weil es ihn im Wortschatz-Dialog nicht gibt.

**Kleineres.** Nummern bei Fortsetzung und „La tua risposta“ gleich (a). „…“ statt „….“, kein Umbruch in „nato/-a“ (f). Gleicher
Anfang im Auftrag wird nur gekürzt, wenn der Rest neu ist (D47-04). Musterlösung ohne einzelnen Schlusssatz auf der Folgeseite
(D47-08). Schlüssel mit mindestens 6 mm bis zu den Punkten (D47-11). „(parte 1/2)“ nicht im CILS-Heft (D47-17). 3.1/3.2 hängend
(D47-18). Titel in Mappen nicht doppelt (D47-19). Word: Schrift der Gestaltung statt Georgia (D47-05), „Inhalt · im Abitur 40 %“ (D47-20).
Regeln: `R47` und „Inhalt“/„Daten“ in druck.e2e.

## Build 48–54 (29.12.2026): Handy und Tablet, neue Abfrageformen, Quellen

- **48–49:** Lernjahre als Kacheln (`lernjahr.js`), Vokabelüben neu gestaltet, Abfrageformen in `kreativ.js`, Etappen, Wochenziel und Wenn-dann-Plan in `anreiz.js`. Quellenverzeichnis: Daten in `uebergabe/quellen.json`, `werkzeuge/quellen-bauen.py` erzeugt `portal/dist/quellen.js`. Quellen nie direkt in der erzeugten Datei ändern.
- **50:** Kurzlisten ab 700 px zweispaltig, nur wenn die längste Zeile passt (`--gc-b`).
- **51:** Zuordnen: Sind alle Karten verteilt, stehen Paare in einer Zeile. Kein Fokusrahmen nach Fingertipp (`html.per-touch`), Tab-Taste schaltet ihn wieder ein.
- **52:** Artikel- und Plurallisten am Handy mit Wort und Bedeutung in einer Spalte (`gcZeilen` in `views.js`); Verbfilter je eine wischbare Reihe.
- **53–54:** Hören, Rückfragen, Vertretungsstunde und Unterrichtsmappe am Handy; Prüfliste mit eigenem Pfeil.
- Durchsicht aller Hauptseiten auf vier Breiten: `portal/tests/darstellung50.e2e.cjs`.

## Build 60–64 (29.12.2026): Aussehen und Bedienung

- **Mein Fortschritt** (`features.js` progressV2, `konto.js` skillsHTML, `portal.js` portalProgressSummary): halb so lang, „Hier lohnt sich Üben“ mit höchstens drei Themen, Rest eingeklappt.
- **Start** (`views.js` learnerHome): Grammatikvorschläge direkt unter der Hauptkarte, danach Etappen und Planfrage.
- **Hören** (`lessonCard`, `.lcard.is-zeile`): Lernende sehen Zeilen, Lehrkräfte weiter Karten mit Material.
- **Merkkästen**: 66 deutsche Fassungen haben jetzt dieselben Formentabellen wie die italienischen (`ruleHelp` in 568 Paketen). `ruleHoch()` stellt breite Tabellen unter 600 px hochkant (nur Anzeige); `.rt-eng` setzt vier- und fünfspaltige enger.
- **Themenseite** (`grLos`): „Erste Übung starten / Übung fortsetzen / Nächste Übung“ im Kopf.
- **Ergebnis**: „Merkkasten ansehen“ unter der Hälfte der Punkte; kurze Körbe (io, tu …) zu dritt.
- Quellen: Kaliisa 2024, Alpizar 2020 (90 Einträge), EMPIRIE.md Abschnitt 11.

## Build 55–59 (29.12.2026): Lehrplan-Ansicht, Durchsicht aller Übungen

- **Lehrplan:** `portal/dist/lehrplan-data.js` hält je Klasse Etappen, Punkte und zugehörige Themen; `lehrplan.js` zeigt sie. Zuordnung ist eigene Arbeit nach dem LehrplanPLUS, keine amtliche Freigabe: In der App steht deshalb „orientiert sich“. Punkte ohne Übung bleiben sichtbar. Zwillingsthemen von Kl. 12 und 13 zählt `lpEinmal` nur einmal.
- **Neues Thema anlegen:** Paket in `grundstock/grammar`, Verweis in `lehrplan-data.js`; `lehrplan55.e2e.cjs` meldet jedes Thema ohne Platz und jeden Verweis ohne Ziel.
- **Durchsicht:** rund 1650 Übungen einzeln gelesen (Italienisch, Didaktik, Länge, Stufe, Zeitangabe), rund 700 geändert. Doppelnde Übungen stehen mit `grammar.kern: false` nur unter „Mehr Übung“ (Vertrag erlaubt nur `false`). Alte Lernstände wurden gegen alle geänderten Übungen geprüft.
- **Neu:** Regionen, Ferien, Karneval, Dialekte (Wikipedia, Istat), Institutionen/Staat und Kirche (Verfassung), Aussprache, Plurale, Einstiege und Lücken Kl. 9–13. Jedes Thema hat einen Merkkasten; Tabellen darin ohne Trennzeile `|---|`, erste Zeile fett.
- **Nicht geprüft:** Die Jahre 1870, 1929 und 1984 in `g-daje12-istituzioni-m2` stützen sich auf Wikipedia und Suchauszüge, nicht auf den amtlichen Volltext. Neue Übungen mit fremden Quellen tragen „Noch nicht fachlich geprüft“, bis eine Lehrkraft sie freigibt.
- **Einstieg** (`teacherNotes.warmup`) nur bei der ersten Übung eines Themas und so formuliert, dass er allein zu Hause funktioniert.
- **Quelle der Übungen:** Die Durchsicht änderte die JSON-Dateien direkt. Der alte Generator hätte sie im Veröffentlichungslauf überschrieben (Lauf zu ecb4ffa brach deshalb ab). Vor dem Veröffentlichen immer auch `hoeren/alt.py`, `grammatik.py` und `rundgang.e2e.cjs` laufen lassen.

## Build 65–67 (29.12.2026): übrige Seiten auf Handy und iPad

- **Eigenes Lernjahr:** Verben und „Neu würfeln“ beginnen im Lernjahr der gewählten Klasse (`eigenesLernjahr()` in `features.js`). Eine eigene
  Wahl dort bleibt bestehen, bis die Klasse wechselt (Feld `selbst` in `daje-verben-v1` und `daje-wuerfel-v1`). Im Wortschatz trägt die Kachel
  des eigenen Lernjahrs die Marke „Dein n. Lernjahr“.
- **Verben:** am Handy Übungsarten kompakt in zwei Reihen; ab 760 px steht die Tabelle zweispaltig (Einzahl links, Mehrzahl rechts), auch nach
  dem Prüfen. Achtung: Die Zeilenklasse `empty` erbt sonst `grid-column: 1 / -1` von den Leerhinweisen.
- **Vokabelüben:** Übungsarten laufen auf dem iPad quer nicht mehr aus der Karte. Fortschritt: „Eine Runde üben“ startet direkt die Tagesrunde.
- **Start:** Kachel „Merkliste · noch leer / n gemerkt“ statt nackter Null. **Hilfe:** Belege gut antippbar, Bildfolge in einer Zeile.
- **Lehrkraft:** „Hörübung mit KI“ heißt „Aufgaben zu einer Aufnahme“ (die Aufnahme ist immer echt). „Klassensitzungen“ ohne Anmeldung zeigt drei
  Schritte, „Eigene Übungen“ einen ordentlichen Leerzustand.
- Test: `darstellung50.e2e.cjs`, Schritt „Verben: eigenes Lernjahr vorgewählt …“.
- **Build 67 – laufende Runde (Verben, Zahlen):** nur Kopfzeile und Aufgabe (`rundenKopf()`, `.is-runde`). „Auswahl ändern“ blendet die
  Einstellungen ein, die Runde läuft weiter (`quiz.offen`), bis etwas anderes gewählt wird.

## Build 68–70 (29.12.2026): Auswahl-Listen, Merkkasten, Startseite, Hörseite

- **Auswahl-Listen („il / la / lo parco“):** Zeilen, die mit der Lücke beginnen, haben einen Umschalter (`gcReihe()`, `ixChoicePick()` in
  `uebung-ui.js`, CSS `.gc-reihe`). Alle Möglichkeiten bleiben nach der Wahl sichtbar, ändern mit einem Tipp; Wörter stehen in einer Spalte.
  Zwei Spalten je nach Breite der Aufgabe (`.gc-rahmen`, Container-Abfrage), nicht des Fensters. Gilt nur für kurze Möglichkeiten (zusammen
  höchstens 12 Zeichen, höchstens 4). Beamer und Druck unverändert.
- **Merkkasten:** Reihen ab fünf Paaren „essere → sarò, …“ stehen am Bildschirm als Raster (`rulePaare()` in `views.js`). Der Text bleibt
  gleich; ein Test vergleicht ihn für alle Themen.
- **Start:** Grammatikkarten mit Zeichen und Pfeil, „Hörverstehen für dich“ als Liste. **Hörseite:** Weblink und Film mit warmer Fläche.
- **Vokabelüben (Handy):** Arten als Kacheln in zwei Spalten. **Zahlen:** Startknopf neben „Zehn Aufgaben“, ohne Scrollen sichtbar.

## Build 71–75 (29.12.2026): Lernjahr-Kacheln, fachliche Durchsicht, Umbrüche

- **Kacheln:** `lernjahr.js` zeichnet je Lernjahr eine Linienzeichnung (Torino, Roma, Siena e Venezia, danach ein Buch) und je Lektion ein kleines Zeichen nach dem Titel.
- **Wortlisten:** 361 zusätzliche richtige Antworten, rund 40 berichtigte Einträge. Eingeklammertes („(be)zahlen“) gilt mit und ohne Klammerteil (`grading.js`).
- **Übungen:** alle 1723 gelesen; 90 Dateien mit weiteren richtigen Antworten oder klareren Erklärungen. Keine falsche Lösung gefunden. Die 24 mit „Noch nicht fachlich geprüft“ warten weiter auf die Lehrkraft.
- **Umbrüche:** alle Übungen auf neun Breiten (320–1366 px) gemessen. `dajeZeilenhalt` (`uebung-ui.js`) hält „…“, „·“ und Satzzeichen am vorigen Wort – nur in der Anzeige. Kurzlisten sind ein Raster (vorher dritte Spalte außerhalb des Bildschirms). Im Merkkasten keine automatische Silbentrennung (trennte Italienisch nach deutschen Regeln).
- Prüfungen: `darstellung50.e2e.cjs` (letzter Schritt), `grading.test.cjs`.

## Build 76–78 (30.12.2026): Kacheln Lernjahr 4–6, Empirie, Vokabelbereich, Prüfpakete

- **Kacheln:** `lernjahr.js` zeichnet Jahr 4 (Milano: Dom, Straßenbahn; LehrplanPLUS 11) und 5/6 (Firenze: Kuppel, Glockenturm; LehrplanPLUS 12/13). Eigene Farben über `data-vol` 4 (Ocker) und 5 (Olive); `lpKopf` begrenzt `data-vol` nicht mehr auf 4.
- **Neue Abfrageformen** (`kreativ.js`): `abfragen` („Frag mich ab“, bewertet wie Karten über `data-rate`), `zeichnen` (Durchgang 1 malen, 4 schreiben; Striche in `s.bild`, nur in sessionStorage der Runde). `krPhasen(kind)` fasst die Formen in Durchgängen zusammen.
- **Runde:** `gutesEnde()` setzt das sicherste Wort ans Ende; `s.vorher` merkt Wörter, die beim letzten Mal schwierig waren (`.erg-selbst` im Ergebnis).
- **Karten:** Klammerzusatz klein (`.wort-zusatz`), geübtes Wort im Beispielsatz fett, lange Auswahlantworten einspaltig.
- **Prüfpakete:** `werkzeuge/pruefpakete.py schreiben ORDNER` packt alle ungeprüften Grammatikübungen für einen eigenen Chat, `einlesen … --uebernehmen` übernimmt das Ergebnis.
- **Belege:** `EMPIRIE.md` Abschnitt 12, 101 Quellen im Verzeichnis (`quellen.json`).

## Fachprüfung (31.12.2026): Ergebnis des Prüfchats übernommen

- **Ergebnis:** 287 Grammatikübungen geprüft: 65 ohne Befund, 162 korrigiert (227 jetzt `reviewStatus: checked`, der Hinweis „Noch nicht fachlich geprüft“ entfällt). Doppelte `acceptedAnswers` (nur Apostroph, Groß-/Kleinschreibung, Schlusspunkt) entfernt; Merkkästen mit gleichem altem Wortlaut in allen Paketen angeglichen.
- **60 Klärungsfälle** sind berichtigt, bleiben aber `unchecked`, bis sie jemand gegengelesen hat (`werkzeuge/pruefpakete.py schreiben ORDNER` gibt genau diese 60 aus, 5 Pakete).
- **Quellenvermerk:** Wo ein übernommener Text sachlich oder sprachlich berichtigt wurde, steht in der Quellenangabe „Berichtigt am 31.12.2026 (daje): …“. Die Wortlauttests (`rest23`, `offen26`) erlauben Abweichungen nur für einzeln aufgeführte Übungen mit diesem Vermerk.
- **Abitur:** Kolloquium (zwei Teile zu etwa 15 Minuten, Sprache 60 %, Inhalt 40 %) und Textlängen (höchstens 800 Wörter gA, 1000 eA) nach den ISB-Blättern „Übersicht“ und „Hinweise zur mündlichen Prüfung“, Stand Juni 2025.
- **Vertragsgrenze:** höchstens 20 `acceptedAnswers` je Tabellenzelle, sonst bricht `bundle_stock.cjs` ab.
- Weiterhin offen: 7 Wortlisten (`it-redemittel-*`, `it-glossario-*`) und die Hörübungen, die mit der Aufnahme verglichen werden müssen.

## Build 79 (31.12.2026): Startanimation, Kopfzeile, App-Leiste, Einstellungen

- **Startanimation** neu (`VERSION` 2): Rom im Abendlicht, „j“ vollständig, in der App täglich einmal ganz, danach kurz. Alles in `uebergabe/START-ANIMATION.md`. Startbilder mit `ios-app/scripts/icons.cjs` neu erzeugt.
- **Zeichen in der Kopfzeile:** `assets/daje-zeichen.svg` ohne SVG-Filter (Safari rastert Filter in einfacher Auflösung, daher unscharf). `daje-icon.svg` bleibt für große Darstellungen.
- **Umschalter Lernende/Lehrkräfte:** oben nur auf bestätigten Lehrkraft-Geräten (`html.kann-lehren`: Lehrkraft-Ansicht aktiv oder `daje-lehrkraft-ok`). Sonst in den Einstellungen („Ansicht“) und als „Ich bin Lehrkraft“ auf der Startseite bei der Klassenwahl. „Lernende“ in den Einstellungen nimmt den Umschalter oben wieder weg, der Umschalter oben selbst nicht.
- **App-Leiste:** gleitende Kapsel über `--tab` (CSS `:has`), Lesbarkeit durch dichteren Grund.
- **Einstellungen:** Konto, Ansicht, Üben, Aussehen, Sprache, Rechtliches; Zeilen mit Symbol (`ZEILE`). Unter 600 px zeigt jede Zeile den Wert und klappt auf (`details name=einstellung`).
- Tests: `gestaltung.e2e.cjs` (Startanimation, Umschalter).
