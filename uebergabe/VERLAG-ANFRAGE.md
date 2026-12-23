# Entwurf: Anfrage an den Verlag (Wortlisten nach „Ecco più“ 1–3)

Stand: 23.12.2026 · Entwurf für den Betreiber, **noch nicht versendet**. Platzhalter in eckigen Klammern vor dem Versand ausfüllen.
Empfänger: Cornelsen Verlag, Abteilung Rechte und Lizenzen (Adresse bitte auf der Verlagsseite nachsehen).
Hintergrund: Prüfbericht Runde 10, IN-2 (`UEBERGABE-OPUS.md`, Abschnitt 7k-b10-inhalte). Keine Rechtsberatung.

---

**Betreff:** Anfrage zur Nutzung der Vokabelverzeichnisse aus „Ecco più“ 1–3 in einer kostenlosen Lern-App für Schülerinnen und Schüler

Sehr geehrte Damen und Herren,

ich bin [Name], [Funktion, z. B. Lehrkraft für Italienisch an einem bayerischen Gymnasium] und entwickle die kostenlose Lern-App **daje** für Italienisch als dritte Fremdsprache (Jahrgangsstufen 8 bis 13). Die App ist ohne Werbung und ohne Tracking und ist für Schülerinnen und Schüler sowie Lehrkräfte gedacht. Sie läuft im Browser und als iPhone-/iPad-App.

Im Unterricht arbeiten wir mit Ihrem Lehrwerk „Ecco più“. Damit die Schülerinnen und Schüler den Wortschatz passend zum Unterricht wiederholen können, enthält daje Wortlisten, die sich an den Vokabelverzeichnissen (Lista cronologica) der Bände 1, 2 und 3 orientieren. In der App heißen sie „Primo anno“, „Secondo anno“ und „Terzo anno“.

**Was aus dem Lehrwerk stammt**
- die Auswahl der Wörter und Wendungen und ihre Reihenfolge nach Lektionen und Abschnitten (zusammen rund 2.600 Einträge in 76 Listen),
- die deutschen Entsprechungen,
- bei einem Teil der Einträge die Hinweise auf verwandte Wörter in anderen Sprachen (Englisch, Französisch, Latein).

**Was nicht aus dem Lehrwerk stammt**
- Erklärungen auf Italienisch und Beispielsätze: eigene Formulierungen,
- Übungsformen (Karteikarten, Zuordnen, Schreiben, Wiederholung nach Abstand): eigene Umsetzung.
Lektionstexte, Übungen, Abbildungen, Hörtexte und Seitenzahlen des Lehrwerks übernehmen wir nicht.

**Wie die Listen genutzt werden**
- kostenlos und werbefrei, ohne Verkauf und ohne Bezahlfunktionen,
- zum Wiederholen des Wortschatzes durch Schülerinnen und Schüler, die mit dem Lehrwerk lernen,
- mit Quellenangabe in der App: „Wortauswahl, Reihenfolge und deutsche Entsprechungen nach dem Lehrwerk ‚Ecco più‘ 1–3 (Cornelsen), Vokabelverzeichnis“. Den Wortlaut passen wir gern an Ihre Vorgaben an.

**Unsere Bitte**
Dürfen wir die Wortlisten in dieser Form weiter anbieten? Falls ja: Zu welchen Bedingungen (z. B. Wortlaut der Quellenangabe, Hinweis auf das Lehrwerk, Beschränkung auf angemeldete Klassen, Laufzeit)? Falls eine Lizenz nötig ist, schicken Sie uns bitte die Bedingungen. Falls Sie der Nutzung nicht zustimmen, nehmen wir die Listen aus dem öffentlichen Angebot und stellen auf eigene, thematisch gegliederte Listen um.

Für Rückfragen stehe ich gern zur Verfügung.

Mit freundlichen Grüßen
[Name]
[E-Mail]
[Schule oder Anschrift, falls gewünscht]
[Link zur App bzw. zum Impressum]

---

## Hinweise für den Betreiber (nicht mitschicken)
- Zahlen aus dem aktuellen Grundstock: 76 Listen, 2.641 Einträge (Band 1: 28 Listen/1.026, Band 2: 32/1.066, Band 3: 16/549); 800 Einträge mit Verweisen auf verwandte Wörter (Feld `related`).
- Lehrwerk und Verlag stehen so in der Git-Historie (u. a. Commit 30bd590: „Ecco più 1 und 2, Cornelsen“; „Ecco più 3 (Cornelsen)“). Bitte Titel und genaue Ausgabe vor dem Versand am Buch prüfen.
- Die Quellenangabe in den Paketen (`sources[0].citation`) und auf der Seite „Rechtliches und Quellen“ sagt schon jetzt „Anfrage beim Verlag läuft“. Nach der Antwort beides anpassen (`werkzeuge/lernjahre.py`, Konstante `BOOK_CITATION`; `portal/dist/app.js`, Abschnitt `quellen-wortschatz`; Übersetzung in `werkzeuge/i18n/rows_b10inhalte.py`).
- Die Git-Historie enthält weiterhin die alten Abschriften (Prüfbericht IN-4). Das ist unabhängig von dieser Anfrage zu klären.
