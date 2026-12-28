# Entwurf: Anfrage an den Verlag (Wortlisten nach „Ecco più“ 1–3)

Stand: 28.12.2026 · Entwurf für den Betreiber, **noch nicht versendet**. Platzhalter in eckigen Klammern vor dem Versand ausfüllen.
Empfänger: Cornelsen Verlag, Abteilung Rechte und Lizenzen (Adresse bitte auf der Verlagsseite nachsehen).
Hintergrund: Prüfbericht Runde 10, IN-2 (`UEBERGABE-OPUS.md`, Abschnitt 7k-b10-inhalte). Keine Rechtsberatung.

---

**Betreff:** Bitte um Nutzungserlaubnis: Vokabelverzeichnisse „Ecco più“ 1–3 in einer kostenlosen Lern-App

Sehr geehrte Damen und Herren,

ich bin [Funktion, z. B. Lehrkraft für Italienisch an einem bayerischen Gymnasium] und entwickle in meiner Freizeit die Lern-App **daje** für Italienisch als dritte Fremdsprache (Jahrgangsstufen 8 bis 13). Sie ist kostenlos, ohne Werbung und ohne Tracking. Sie läuft im Browser unter https://daje.theisapps.de; eine Veröffentlichung für iPhone und iPad im App Store von Apple ist geplant.

Im Unterricht arbeiten wir mit „Ecco più“. Damit die Schülerinnen und Schüler den passenden Wortschatz wiederholen können, enthält daje Wortlisten nach den Vokabelverzeichnissen der Bände 1 bis 3. Dafür bitte ich Sie um Ihre Erlaubnis.

**Aus dem Lehrwerk übernommen sind**
- die Auswahl der Wörter und Wendungen und ihre Reihenfolge nach Lektionen und Abschnitten (76 Listen mit rund 2.640 Einträgen),
- die deutschen Entsprechungen,
- bei rund 800 Einträgen die Hinweise auf verwandte Wörter in anderen Sprachen.

**Nicht übernommen sind** Lektionstexte, Übungen, Abbildungen und Hörtexte. Die Erklärungen auf Italienisch, die Beispielsätze und die Übungsformen in der App sind eigene Arbeiten.

**Ich bitte um die Erlaubnis,** diese Wortlisten unentgeltlich
- in der Web-App und in der App für iPhone und iPad öffentlich zugänglich zu machen,
- in Übungen, Wortschatztests und ausdruckbaren Arbeitsblättern zu verwenden,
- um eigene Erklärungen, Beispielsätze und weitere richtige Antworten zu ergänzen.

Den Wortlaut einer Quellenangabe übernehme ich gern nach Ihren Vorgaben; derzeit nennt die App das Lehrwerk nicht beim Namen. Falls eine Lizenz oder eine Einschränkung nötig ist, etwa ein Zugang nur für Klassen, die mit „Ecco più“ arbeiten, teilen Sie mir bitte die Bedingungen mit.

Weil Apple bei der Prüfung einen Nachweis über Rechte an fremden Inhalten verlangen kann, wäre ich für eine schriftliche Antwort dankbar, möglichst bis zum [Datum]. Wenn Sie der Nutzung nicht zustimmen, nehme ich die Listen aus der App und ersetze sie durch eigene, nach Themen gegliederte Listen.

Für Rückfragen stehe ich gern zur Verfügung.

Mit freundlichen Grüßen
[Name]
[Anschrift, E-Mail]

---

## Hinweise für den Betreiber (nicht mitschicken)
- Zahlen aus dem aktuellen Grundstock: 76 Listen, 2.641 Einträge (Band 1: 28 Listen/1.026, Band 2: 32/1.066, Band 3: 16/549); 800 Einträge mit Verweisen auf verwandte Wörter (Feld `related`).
- Lehrwerk und Verlag stehen so in der Git-Historie (u. a. Commit 30bd590: „Ecco più 1 und 2, Cornelsen“; „Ecco più 3 (Cornelsen)“). Bitte Titel und genaue Ausgabe vor dem Versand am Buch prüfen.
- Die Quellenangabe in den Paketen (`sources[0].citation`) und auf der Seite „Rechtliches und Quellen“ sagt schon jetzt „Anfrage beim Verlag läuft“. Nach der Antwort beides anpassen (`werkzeuge/lernjahre.py`, Konstante `BOOK_CITATION`; `portal/dist/app.js`, Abschnitt `quellen-wortschatz`; Übersetzung in `werkzeuge/i18n/rows_b10inhalte.py`).
- Die Git-Historie enthält weiterhin die alten Abschriften (Prüfbericht IN-4). Das ist unabhängig von dieser Anfrage zu klären.
