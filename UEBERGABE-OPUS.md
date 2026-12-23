# daje · Übergabe an den nächsten Chat (Stand 26.10.2026)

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
- Konto löschen: eigene Bestätigungsseite im Konto-Dialog (`konto.js` `accDeleteHTML`), Lernstand auf dem Gerät behalten oder löschen. Sichtbar erst, wenn `daje_delete_account_ready()` true liefert oder `ACCOUNT_DELETE_READY = true`; vorher Hinweis auf hallo@theisapps.de. Migration `supabase/migrations/20261222_daje_konto_loeschen.sql` noch nicht eingespielt: `uebergabe/KONTO-LOESCHEN.md`.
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
- **Wortlisten (IN-2, Inhaberentscheidung „erst den Verlag fragen“):** Listen bleiben. Die Quelle aller 76 Pakete ist jetzt `kind: external`, `rights: needs_review`, Zitat „Wortauswahl, Reihenfolge, deutsche Entsprechungen und Verweise auf verwandte Wörter nach dem Lehrwerk „Ecco più N“ (Cornelsen), Vokabelverzeichnis; Erklärungen und Beispielsätze: eigene Formulierungen (daje). Anfrage beim Verlag läuft.“ (Titel und Verlag aus der Git-Historie, Commit 30bd590). `werkzeuge/lernjahre.py` schreibt dieselbe Angabe (`BOOK_CITATION`). Achtung: Das weicht bewusst von der älteren Regel aus 5e3a834 („keine Verlags- oder Lehrwerksnamen“) ab – die neue Inhaberentscheidung verlangt die ehrliche Herkunft. Entwurf der Anfrage: `uebergabe/VERLAG-ANFRAGE.md` (Platzhalter, keine persönlichen Daten, noch nicht versendet).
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
