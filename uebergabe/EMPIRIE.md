# EMPIRIE · Evidenzbasis für die Weiterentwicklung von daje

Stand: 23.12.2026. Zweck: Maßstab für die Prüfrunden (Schüler·in, Lehrkraft, UI-Fachperson, Lernpsychologie, Barrierefreiheit, Wohlbefinden). Erst die Befunde, dann was daraus für daje folgt, dann Prüffragen. Am Ende stehen eine **Checkliste** (Abschnitt 7) und **„Was das für daje konkret heißt“** (Abschnitt 8) mit dem Abgleich zum heutigen Code.

## 0 · Wie diese Datei zu lesen ist

**Prüfstand jeder Quelle**
- **[✓]**: Bibliografie und Kernaussage am 23.12.2026 online bestätigt (Websuche: Verlag, PubMed-Eintrag, Repositorium oder Volltext-Auszug). Effektstärken mit [✓] sind ebenfalls online bestätigt.
- **[✓B]**: Nur die Bibliografie (und meist die Richtung des Befunds) ist online bestätigt. Die genannte Effektstärke stammt aus der Literaturkenntnis und ist **vor einem Zitat im Original zu prüfen**.
- **[L]**: Nach Literaturkenntnis, nicht online nachgeprüft. Die bibliografischen Angaben sind nach bestem Wissen genau, wurden aber in dieser Sitzung nicht gegengeprüft.
- Gesperrt waren in dieser Sitzung u. a. `w3.org` und `pubmed.ncbi.nlm.nih.gov`. Die Seiten der Apple-HIG lieferten keinen lesbaren Text (JavaScript). Deshalb sind WCAG- und HIG-Wortlaute aus der Literaturkenntnis wiedergegeben [L] und sollten bei Bedarf auf der Originalseite nachgelesen werden.

**Belastbarkeit (wie sicher die Aussage ist)**
- **belastbar**: mehrere Metaanalysen oder eine große Metaanalyse mit robusten Moderatoren, über Altersgruppen und Inhalte repliziert.
- **mittel**: eine Metaanalyse oder mehrere konsistente Einzelstudien. Übertragung auf 12- bis 17-Jährige oder auf Italienisch als 3. Fremdsprache ist plausibel, aber nicht direkt geprüft.
- **schwach**: Einzelstudie, kleine Stichprobe, umstrittene Replikation oder Fachpraxis ohne kontrollierte Studien.
- **Norm**: verbindlicher Standard oder offizielle Richtlinie (WCAG, Apple HIG, ICO-Code). Er gilt als Anforderung, auch wo die Empirie dünn ist.

**Grundsätze für die Auslegung**
1. Effektstärken aus Labor- und Hochschulstudien sind nicht 1:1 auf eine App für Jugendliche übertragbar. Laborwerte sind meist größer als Klassenzimmerwerte (vgl. Mackey & Goo 2007 unten).
2. Hohe Heterogenität (I² > 75 %) bedeutet: Es kommt auf die Umsetzung an. Ein Durchschnittswert ist kein Versprechen.
3. Was nicht belegt ist, behauptet daje nicht. Das gilt in der App (Tipps, Texte) und in dieser Datei.

---

## 1 · Lernpsychologie und Gedächtnis

### 1.1 Abrufüben (Testing-Effekt, retrieval practice)
**Befunde**
- Rowland, C. A. (2014). The effect of testing versus restudy on retention: A meta-analytic review of the testing effect. *Psychological Bulletin, 140*(6), 1432–1463. doi:10.1037/a0037559. **Abruf schlägt erneutes Lernen mit g = 0,50**, stärker mit Rückmeldung und bei Abrufformaten mit Eigenleistung (Erinnern statt Wiedererkennen). [✓] (g = 0,50 online bestätigt; Moderatoren [L]) · **belastbar**
- Adesope, O. O., Trevisan, D. A., & Sundararajan, N. (2017). Rethinking the use of tests: A meta-analysis of practice testing. *Review of Educational Research, 87*(3), 659–701. doi:10.3102/0034654316689306. **Üben mit Tests ist wirksamer als Wiederlesen und alle anderen Vergleichsbedingungen**, auch in Schulen. Die mittlere Effektstärke liegt nach Literaturkenntnis bei g ≈ 0,61 insgesamt und g ≈ 0,51 gegenüber Wiederlesen. Online fanden sich widersprüchliche Sekundärangaben, deshalb gilt sie als [✓B], vor einem Zitat prüfen. · **belastbar**
- Dunlosky, J., Rawson, K. A., Marsh, E. J., Nathan, M. J., & Willingham, D. T. (2013). Improving students' learning with effective learning techniques. *Psychological Science in the Public Interest, 14*(1), 4–58. doi:10.1177/1529100612453266. Von zehn Techniken haben nur **Üben mit Tests und verteiltes Üben „hohen Nutzen“**. Wiederlesen, Markieren und Zusammenfassen haben geringen Nutzen. Die **Schlüsselwort-Mnemotechnik** ist für Vokabeln kurzfristig wirksam, wird wegen schwacher Langzeitbefunde aber als gering eingestuft. [✓] · **belastbar**
- Rawson, K. A., Dunlosky, J., & Sciartelli, S. M. (2013). The power of successive relearning. *Educational Psychology Review, 25*(4), 523–548. **Erst bis zu einem richtigen Abruf üben, dann an späteren Tagen erneut** (successive relearning) bringt große, dauerhafte Behaltensvorteile. [L] · **mittel**
- Kornell, N., & Bjork, R. A. (2008). Optimising self-regulated study: The benefits—and costs—of dropping flashcards. *Memory, 16*(2), 125–136. Lernende **nehmen Karten zu früh aus dem Stapel**, sie überschätzen ihr Wissen. [L] · **mittel**

**Gestaltungsregeln für daje**
- Vor jeder Lösung steht ein Abrufversuch. Lösung erst auf Aktion, nie automatisch nach Zeit.
- Erinnern (Schreiben, Karten mit echtem Versuch) zählt mehr als Wiedererkennen (Auswählen, Zuordnen). Wiedererkennen ist ein Einstieg, kein Lernnachweis.
- Ein falsch gelöstes Wort kommt **in derselben Runde** wieder (nach einigen anderen Wörtern) und an späteren Tagen.
- Selbsteinschätzung („Gewusst“) ist unzuverlässig. Eine Stufe steigt deshalb nicht allein durch Selbsteinschätzung bis „sicher“, ein späteres Schreiben bestätigt sie.

**Prüffragen:** Sieht man irgendwo eine Lösung, bevor man es versucht hat? Kommen Fehler in der Runde noch einmal? Kann ein Wort nur durch „Gewusst“-Tippen als gelernt gelten?

### 1.2 Verteiltes Üben (spacing)
- Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D. (2006). Distributed practice in verbal recall tasks: A review and quantitative synthesis. *Psychological Bulletin, 132*(3), 354–380. 839 Vergleiche aus 317 Experimenten: **Verteilt schlägt massiert**. Der beste Abstand wächst mit dem gewünschten Behaltenszeitraum. [✓] · **belastbar**
- Cepeda, N. J., Vul, E., Rohrer, D., Wixted, J. T., & Pashler, H. (2008). Spacing effects in learning: A temporal ridgeline of optimal retention. *Psychological Science, 19*(11), 1095–1102. Der optimale Abstand ist **kein fester Anteil**. Bei einer Woche liegt er bei 20–40 % davon, bei einem Jahr bei **5–10 %** (Abstract, geprüft 29.12.2026). [✓] · **mittel**
- Kim, S. K., & Webb, S. (2022). The effects of spaced practice on second language learning: A meta-analysis. *Language Learning, 72*(1), 269–319. doi:10.1111/lang.12479. 48 Experimente, 3.411 Teilnehmende, **mittlerer bis großer Effekt** fürs Fremdsprachenlernen. Kurze Abstände helfen sofort genauso, im verzögerten Test aber weniger. **Gleichbleibende und wachsende Abstände unterscheiden sich kaum.** [✓] (Sekundärangabe: g ≈ 0,58 sofort, g ≈ 0,80 verzögert) · **belastbar**

**Gestaltungsregeln:** Die Abstandsregel (im Code 1, 1, 3, 7, 14, 30, 60, 120 Tage) ist vertretbar, aber **keine validierte Optimierung**. So steht es bereits in der App, und das ist richtig. Sinnvoller als ein exakter Plan: fällige Wörter zuerst, keine Bestrafung fürs Verschieben, über Schuljahre wiederkehren. Vor Schulaufgaben hilft ein Hinweis wie „Beginne 1–2 Wochen vorher, nicht am Vorabend“.
**Prüffragen:** Schlägt „Für heute üben“ zuerst fällige Wörter vor? Gibt es Massenlernen (50 Wörter am Stück) ohne Hinweis?

### 1.3 Verschachteltes Üben (interleaving): Nuancen beachten
- Brunmair, M., & Richter, T. (2019). Similarity matters: A meta-analysis of interleaved learning and its moderators. *Psychological Bulletin, 145*(11), 1029–1052. doi:10.1037/bul0000209. 59 Studien, 238 Effekte: **insgesamt g = 0,42**, stark heterogen. Groß bei schwer unterscheidbaren Kategorien (Malstile, Mathematik-Aufgabentypen). **Bei Wörtern negativ** (im Preprint g ≈ –0,39) und bei Sachtexten schwach. Die Autoren raten bei Wortlisten ausdrücklich ab. [✓] (g = 0,42 und Warnung zu Wörtern bestätigt; –0,39 nur im Snippet) · **mittel–belastbar**
- Pan, S. C., Tajran, J., Lovelett, J., Osuna, J., & Rickard, T. C. (2019). Does interleaved practice enhance foreign language learning? The effects of training schedule on Spanish verb conjugation skills. *Journal of Educational Psychology, 111*(7), 1172–1188. Bei **Verbkonjugation** (Zeiten unterscheiden) **hilft Verschachteln**, wenn über **zwei Sitzungen** geübt wird; innerhalb einer Sitzung kein Vorteil (Studierende). [✓] · **mittel (wenige Studien)**

**Für daje heißt das:** Verschachteln lohnt sich bei **Grammatik-Unterscheidungen** (passato prossimo vs. imperfetto, essere/avere, Artikel il/lo/l’, Präpositionen). „Gemischt“ im Wortschatz mischt dagegen **Übungsarten**, nicht ähnliche Wortkategorien. Das ist durch 1.1 (Abstufung erkennen → erinnern → schreiben) und durch Abwechslung gedeckt, **nicht durch den Interleaving-Effekt**. So darf es auch nicht beworben werden.
**Prüffragen:** Gibt es eine gemischte Wiederholung über Grammatikthemen nach geblockter Einführung? Behauptet ein Tipp, dass Mischen von Wörtern besser lernen lässt?

### 1.4 Rückmeldung (Feedback)
- Hattie, J., & Timperley, H. (2007). The power of feedback. *Review of Educational Research, 77*(1), 81–112. Vier Ebenen: Aufgabe, Prozess, Selbstregulation, Selbst. **Rückmeldung auf Ebene der Person („Du bist toll“) ist am wenigsten wirksam.** Leitfragen: Wohin? Wie stehe ich? Was als Nächstes? [L] · **Rahmenwerk, belastbar**
- Wisniewski, B., Zierer, K., & Hattie, J. (2020). The power of feedback revisited: A meta-analysis of educational feedback research. *Frontiers in Psychology, 10*, 3087. doi:10.3389/fpsyg.2019.03087. 435 Studien, N > 61.000: **d = 0,48** mit großer Heterogenität. **Je mehr Information, desto wirksamer.** Lob, Strafe und Belohnung wirken gering. [✓] · **belastbar**
- Van der Kleij, F. M., Feskens, R. C. W., & Eggen, T. J. H. M. (2015). Effects of feedback in a computer-based learning environment on students' learning outcomes: A meta-analysis. *Review of Educational Research, 85*(4), 475–511. doi:10.3102/0034654314564881. 40 Studien, 70 Effekte. **Erläuternde Rückmeldung (elaborated feedback) > Angabe der richtigen Lösung > bloß „richtig/falsch“.** Nach Literaturkenntnis: EF g ≈ 0,49, Lösung g ≈ 0,32, nur richtig/falsch g ≈ 0,05, vor allem bei höheren Lernzielen. [✓B] · **mittel–belastbar**
- Shute, V. J. (2008). Focus on formative feedback. *Review of Educational Research, 78*(1), 153–189. Rückmeldung soll spezifisch, knapp, auf die Aufgabe bezogen und nicht vergleichend sein (kein Ranking). Für Schwächere eher sofort und geführt. [L] · **Übersichtsarbeit, mittel**

**Gestaltungsregeln:** Bei Fehlern **richtige Form plus kurze Begründung** („Artikel: lo vor s+Konsonant“), nicht nur „Falsch“. Teilrichtiges benennen (Akzent, Endung, Artikel). Kein Vergleich mit anderen. Hinweise gestuft auf Wunsch.

### 1.5 Fehler, Hyperkorrektur, erwünschte Erschwernisse
- Metcalfe, J. (2017). Learning from errors. *Annual Review of Psychology, 68*, 465–489. doi:10.1146/annurev-psych-010416-044022. **Fehler in risikoarmen Lernsituationen mit anschließender Korrektur sind lernförderlich**, Fehlervermeidung ist nicht nötig. [✓] · **mittel–belastbar**
- Butterfield, B., & Metcalfe, J. (2001). Errors committed with high confidence are hypercorrected. *Journal of Experimental Psychology: Learning, Memory, and Cognition, 27*(6), 1491–1494. **Mit hoher Sicherheit begangene Fehler werden nach Korrektur besonders gut behoben.** [✓B] (Titel bestätigt) · **mittel**
- Bjork, E. L., & Bjork, R. A. (2011). Making things hard on yourself, but in a good way: Creating desirable difficulties to enhance learning. In M. A. Gernsbacher et al. (Hrsg.), *Psychology and the real world* (S. 56–64). Worth. Außerdem Soderstrom, N. C., & Bjork, R. A. (2015). Learning versus performance: An integrative review. *Perspectives on Psychological Science, 10*(2), 176–199. **Leistung beim Üben ≠ Lernen.** Was sich beim Üben schwer anfühlt (Abruf, Abstände), führt oft zu besserem Behalten. Erschwernisse sind nur „erwünscht“, wenn sie lösbar sind. [L] · **belastbar (Grundsatz)**

**Für daje:** Fehler sind normal und werden sachlich behandelt (kein rotes Blinken, kein Ton der Enttäuschung). Ergebnisse beim Üben sind **kein Zeugnis**, und das darf man sagen („Fehler beim Üben helfen beim Behalten“). Auf „Gefühlt sicher?“-Abfragen verzichten, sie kosten Zeit.

### 1.6 Generierungseffekt, Lösungsbeispiele, kognitive Belastung
- Bertsch, S., Pesta, B. J., Wiscott, R., & McDaniel, M. A. (2007). The generation effect: A meta-analytic review. *Memory & Cognition, 35*(2), 201–210. 86 Studien: **Selbst erzeugte Antworten werden besser behalten als gelesene, d ≈ 0,40.** [✓] · **belastbar**
- Sweller, J., van Merriënboer, J. J. G., & Paas, F. (2019). Cognitive architecture and instructional design: 20 years later. *Educational Psychology Review, 31*, 261–292. Für Neulinge: Lösungsbeispiele, schrittweise Hilfe, keine unnötigen Elemente. [L] · **belastbar**
- Kalyuga, S., Ayres, P., Chandler, P., & Sweller, J. (2003). The expertise reversal effect. *Educational Psychologist, 38*(1), 23–31. **Was Anfängern hilft (ausführliche Beispiele, Hilfen), stört Fortgeschrittene.** Hilfen deshalb ausblendbar machen und mit wachsendem Können zurücknehmen. [L] · **mittel–belastbar**
- Mayer, R. E. (2021). *Multimedia learning* (3. Aufl.). Cambridge University Press. Prinzipien u. a.: **Kohärenz** (Dekoratives weglassen), **Signalisierung** (Wichtiges hervorheben), **räumliche und zeitliche Nähe** (Erklärung neben der Aufgabe), **Redundanz** (gleicher Text nicht gleichzeitig gesprochen und geschrieben bei Bildschirmtext, Ausnahme Fremdsprache: s. 2.4), **Segmentierung**. [L] · **belastbar (viele Experimente, meist Studierende)**
- Pashler, H., McDaniel, M., Rohrer, D., & Bjork, R. (2008). Learning styles: Concepts and evidence. *Psychological Science in the Public Interest, 9*(3), 105–119. **Keine belastbare Evidenz für die Anpassung an „Lerntypen“.** [L] · **belastbar**

**Für daje:** Merkkasten neben bzw. direkt über der Aufgabe (räumliche Nähe). Kein Dekor in Übungsflächen. Hinweise gestuft und abschaltbar (expertise reversal). Keine Lerntypen-Tests.

### 1.7 Rezeptiv vs. produktiv
- Laufer, B., & Goldstein, Z. (2004). Testing vocabulary knowledge: Size, strength, and computer adaptiveness. *Language Learning, 54*(3), 399–436. Schwierigkeitsfolge: **Wiedererkennen der Bedeutung < Erinnern der Bedeutung < Wiedererkennen der Form < aktives Erinnern der Form.** [L] · **mittel**
- Schmitt, N. (2008). Instructed second language vocabulary learning. *Language Teaching Research, 12*(3), 329–363. Rezeptives Wissen geht produktivem voraus. Für Produktion braucht es gezieltes Abrufen der Form. [L] · **Übersicht, belastbar**

**Für daje:** Die Abstufung in „Gemischt“ (erkennen → Karten → schreiben) folgt genau dieser Reihenfolge. Die Richtung IT→DE (rezeptiv) zuerst, dann DE→IT schreiben (produktiv). Hinweis: Die Owner-Regel „keine DE→IT-Übersetzungstests“ bezieht sich auf Prüfungsaufgaben, nicht auf das Abrufen einzelner Vokabeln. Das bei Bedarf mit dem Betreiber klären, nicht eigenmächtig ändern.

---

## 2 · Fremdsprachenlernen (SLA)

### 2.1 Wortschatz
- Nation, I. S. P. (2013). *Learning vocabulary in another language* (2. Aufl.). Cambridge University Press. Vier Stränge im Gleichgewicht: bedeutungsorientierter Input, bedeutungsorientierter Output, **bewusstes Sprachlernen** (Karten, Listen) und Flüssigkeit. Bewusstes Vokabellernen ist effizient, aber nur ein Viertel. Wort**wissen** hat viele Teile (Form, Bedeutung, Gebrauch, Kollokationen, Genus). [L] · **Standardwerk**
- Webb, S. (2007). The effects of repetition on vocabulary knowledge. *Applied Linguistics, 28*(1), 46–65. Mehr Begegnungen → mehr Wortwissen auf mehreren Dimensionen. Etwa 10 Begegnungen bringen deutliche Zugewinne, aber kein vollständiges Wissen. [L] · **mittel**
- Uchihara, T., Webb, S., & Yanagisawa, A. (2019). The effects of repetition on incidental vocabulary learning: A meta-analysis of correlational studies. *Language Learning, 69*(3), 559–599. **Mittlere positive Korrelation zwischen Anzahl der Begegnungen und Lernerfolg.** Wiederholung allein erklärt nur einen Teil der Varianz: **r = .34**, rund 12 % (26 Studien, N = 1.918; Abstract). [✓] · **mittel–belastbar**
- Inzidentell vs. intentional: Bewusstes Lernen bringt pro Minute deutlich mehr als beiläufiges Lernen beim Lesen und Hören. Beiläufiges Lernen braucht viele Begegnungen und großen Input (Nation 2013; Schmitt 2008). [L] · **belastbar**

**Für daje:** Beispielsatz, Genus/Artikel, Plural und Verwendung zeigen (ist im Datenmodell vorhanden). Wörter aus den Hörübungen in Wortschatz-Listen verknüpfen (ist vorhanden: „Wörter aus den Hörübungen“). Ein Wort gilt erst nach mehreren erfolgreichen Abrufen an verschiedenen Tagen als „sicher“.

### 2.2 Grammatik, explizite Instruktion, korrektive Rückmeldung
- Norris, J. M., & Ortega, L. (2000). Effectiveness of L2 instruction: A research synthesis and quantitative meta-analysis. *Language Learning, 50*(3), 417–528. Gezielte Instruktion wirkt **groß (d ≈ 0,96)**, **explizite > implizite**, Effekte halten an. [L] (online nicht gefunden; Wert nach Literaturkenntnis) · **belastbar (aber Testformate begünstigen explizites Wissen)**
- Spada, N., & Tomita, Y. (2010). Interactions between type of instruction and type of language feature: A meta-analysis. *Language Learning, 60*(2), 263–308. doi:10.1111/j.1467-9922.2010.00562.x. 41 Studien. **Explizite Instruktion wirkt bei einfachen und komplexen Strukturen besser**, auch auf freien Gebrauch. [✓B] (Studie bestätigt, Ergebnis [L]) · **mittel–belastbar**
- Lyster, R., & Saito, K. (2010). Oral feedback in classroom SLA: A meta-analysis. *Studies in Second Language Acquisition, 32*(2), 265–302. 15 Klassenstudien, N = 827. **Korrektive Rückmeldung wirkt deutlich und dauerhaft, bei jüngeren Lernenden stärker.** Aufforderungen zur Selbstkorrektur (prompts) wirken stärker als bloßes Vorsagen (recasts) [L]. [✓] · **belastbar**
- Li, S. (2010). The effectiveness of corrective feedback in SLA: A meta-analysis. *Language Learning, 60*(2), 309–365. Mittlerer Effekt (d ≈ 0,61), Laborwerte größer als Klassenzimmerwerte. [L] · **belastbar**
- Mackey, A., & Goo, J. (2007). Interaction research in SLA: A meta-analysis and research synthesis. In A. Mackey (Hrsg.), *Conversational interaction in second language acquisition* (S. 407–452). Oxford University Press. Klassenzimmer d = 0,57 sofort, Labor d = 0,96. [✓] (Werte über Sekundärquelle) · **mittel**

**Für daje:** Merkkasten (explizit) + Übungen + **Rückmeldung mit der Regel**. Bei einem Fehler zuerst ein Hinweis zur Selbstkorrektur („Prüfe die Endung“), erst dann die Lösung: Das entspricht „prompt vor recast“ und ist in `grading.js` schon so angelegt.

### 2.3 Hörverstehen, Untertitel, Transkript
- Montero Perez, M., Van Den Noortgate, W., & Desmet, P. (2013). Captioned video for L2 listening and vocabulary learning: A meta-analysis. *System, 41*(3), 720–739. **Fremdsprachige Untertitel (captions) fördern Hörverstehen und Wortschatz deutlich** (nach Literaturkenntnis große Effekte, g ≈ 0,99 Verstehen, ≈ 0,87 Wortschatz). Teststellung: Verstehen mit Untertitel gemessen. [✓B] · **mittel**
- Vandergrift, L., & Goh, C. C. M. (2012). *Teaching and learning second language listening: Metacognition in action*. Routledge. Strategieorientiertes Hören (vorhersagen, mehrfach hören, prüfen, reflektieren). [L] · **Standardwerk**

**Für daje:** Erst ohne, dann mit Transkript bzw. Untertitel hören. Mehrfach hören erlauben. Aufgaben vorher lesen lassen (macht hoerblatt.js schon). Zeitmarken zu Erklärungen (sind vorhanden: `timeLinks`).

### 2.4 Apps und mobiles Sprachenlernen (MALL)
- Sung, Y.-T., Chang, K.-E., & Yang, J.-M. (2015). How effective are mobile devices for language learning? A meta-analysis. *Educational Research Review, 16*, 68–84. 44 Studien, N = 9.154, **mittlerer Gesamteffekt 0,55**. [✓] (über Sekundärquelle) · **mittel** (Studien meist kurz, Vergleich oft gegen „kein Zusatz“)
- Burston, J. (2015). Twenty years of MALL project implementation: A meta-analysis of learning outcomes. *ReCALL, 27*(1), 4–20. Wenige methodisch belastbare Studien, kurze Laufzeiten, kleine Stichproben. [L] · **kritische Übersicht**
- Loewen, S., Crowther, D., Isbell, D. R., Kim, K. M., Maloney, J., Miller, Z. F., & Rawal, H. (2019). Mobile-assisted language learning: A Duolingo case study. *ReCALL, 31*(3), 293–311. doi:10.1017/S0958344019000065. 9 Teilnehmende, ein Semester: Zugewinne korrelieren mit der Übungszeit. **Gamification wurde geschätzt, aber Motivation schwankte, und es gab Frust über Inhalte.** [✓] · **schwach (Fallstudie)**
- Loewen, S., Isbell, D. R., & Sporn, Z. (2020). The effectiveness of app-based language instruction for developing receptive linguistic knowledge and oral communicative ability. *Foreign Language Annals, 53*(2), 209–233. Zuwachs rezeptiv **und mündlich** (54 Personen, 12 Wochen); stärkster Prädiktor war die Übungszeit. [✓] · **schwach–mittel**

**Für daje:** Apps ergänzen den Unterricht, sie ersetzen ihn nicht. Das passt zu daje als Begleiter zum Lehrwerk. Daraus folgt: Inhalte nah am Unterricht (Lernjahr/Lektion) sind wichtiger als Spielmechanik.

### 2.5 Aussprache und Sprachausgabe
- Lee, J., Jang, J., & Plonsky, L. (2015). The effectiveness of second language pronunciation instruction: A meta-analysis. *Applied Linguistics, 36*(3), 345–366. Ausspracheunterricht wirkt (groß, d ≈ 0,89), stärker mit Rückmeldung und auf kontrollierte Aufgaben. [L] · **mittel**
- Thomson, R. I., & Derwing, T. M. (2015). The effectiveness of L2 pronunciation instruction: A narrative review. *Applied Linguistics, 36*(3), 326–344. [L]
- Zur Qualität synthetischer Stimmen für Lernende gibt es nur wenige, uneinheitliche Studien. Dazu ist hier keine Aussage gesichert.

**Für daje:** Vorlesen per Sprachausgabe als Hilfe für Lautbild und Betonung ist sinnvoll. Kennzeichnen, dass es eine synthetische Stimme ist (macht hoerblatt.js schon: „gelesen mit synthetischer Stimme“). Keine Aussprachebewertung versprechen, die die App nicht leisten kann. Mayers Redundanzprinzip gilt hier ausdrücklich nicht: Text und Ton zugleich ist für Fremdsprachenlernende hilfreich (vgl. 2.3).

---

## 3 · Motivation und Psychologie Jugendlicher (12–17)

### 3.1 Selbstbestimmungstheorie
- Ryan, R. M., & Deci, E. L. (2000). Self-determination theory and the facilitation of intrinsic motivation, social development, and well-being. *American Psychologist, 55*(1), 68–78. Außerdem Ryan & Deci (2017). *Self-determination theory*. Guilford. Drei Grundbedürfnisse: **Autonomie, Kompetenz, soziale Eingebundenheit**. Kontrollierende Sprache („Du musst“) schwächt die Motivation, informierende stärkt sie. [L] · **belastbar (Theorie mit breiter Evidenz)**
- Deci, E. L., Koestner, R., & Ryan, R. M. (1999). A meta-analytic review of experiments examining the effects of extrinsic rewards on intrinsic motivation. *Psychological Bulletin, 125*(6), 627–668. 128 Studien. **Erwartete, an die Aufgabe gebundene greifbare Belohnungen untergraben intrinsische Motivation** (leistungsabhängig d = –0,28, erledigungsabhängig –0,36, beteiligungsabhängig –0,40). **Verbale, informierende Rückmeldung stärkt sie eher.** [✓] (Teilwerte bestätigt; Gesamtwert für greifbare Belohnungen d ≈ –0,34 [L]) · **belastbar**

**Für daje:** Autonomie: selbst gewähltes Tagesziel, Wahl der Übungsart, Pausen ohne Strafe. Kompetenz: sichtbarer Fortschritt, passende Schwierigkeit, informierende Rückmeldung. Eingebundenheit: Klassenlink, Lehrkraft sieht Ergebnisse. Keine Abzeichen-Inflation, keine Belohnungen für bloßes Erscheinen.

### 3.2 Gamification
- Sailer, M., & Homner, L. (2020). The gamification of learning: A meta-analysis. *Educational Psychology Review, 32*(1), 77–112. doi:10.1007/s10648-019-09498-w. **Kleine positive Effekte**: kognitiv g = 0,49, motivational g = 0,36, verhaltensbezogen g ≈ 0,25 [L]. **Nur der kognitive Effekt hält in methodisch strengen Studien.** Geschichte/Fiktion und Wettbewerb kombiniert mit Kooperation wirkten günstig. [✓] (kognitiv/motivational bestätigt) · **mittel**
- Bai, S., Hew, K. F., & Huang, B. (2020). Does gamification improve student learning outcome? Evidence from a meta-analysis and synthesis of qualitative data in educational contexts. *Educational Research Review, 30*, 100322. doi:10.1016/j.edurev.2020.100322. 30 Interventionen: **g = 0,50**. Kürzere Interventionen zeigen größere Effekte (Hinweis auf Neuheitseffekt). In qualitativen Daten werden Bestenlisten teils als demotivierend erlebt. [✓] (g bestätigt; Band 30 vs. 33 widersprüchlich, DOI maßgeblich) · **mittel**
- Hanus, M. D., & Fox, J. (2015). Assessing the effects of gamification in the classroom: A longitudinal study on intrinsic motivation, social comparison, satisfaction, effort, and academic performance. *Computers & Education, 80*, 152–161. **Bestenliste + Abzeichen über 16 Wochen: weniger intrinsische Motivation, Zufriedenheit und Selbstwirksamkeit, schlechtere Abschlussprüfung** (über Motivation vermittelt). [✓] (rund 71 Studierende; Corrigendum 2018, Bd. 127, S. 298, Inhalt nicht geprüft) · **mittel (eine Längsschnittstudie, Studierende)**

**Für daje:** Gut belegt sind **Fortschrittsanzeige, unmittelbare Rückmeldung, klare Ziele**. Riskant sind **Bestenlisten** (soziale Vergleiche, vor allem für Schwächere), Punkte/XP als Selbstzweck und Belohnungen, die die Aufgabe ersetzen. Neuheitseffekte verblassen.

### 3.3 Lernserien (streaks) und Tagesziele
- Silverman, J., & Barasch, A. (2023). On or off track: How (broken) streaks affect consumer decisions. *Journal of Consumer Research, 49*(6), 1095–1117. doi:10.1093/jcr/ucac029. Sieben Studien: **Intakte Serien motivieren zum Weitermachen. Nach einem Abriss sinkt das Engagement deutlich** (stärker, wenn man sich selbst die Schuld gibt). Kann man reparieren, ist der Abriss weniger schädlich. In einer Sprach-App wechselten Nutzende nach einem Abriss eher zu einer anderen Sprache als neu zu beginnen. [✓] (über Sekundärquellen) · **mittel (Konsumentenforschung, Erwachsene)**
- Verlustaversion (Kahneman & Tversky 1979, Prospect Theory, *Econometrica, 47*(2), 263–291) erklärt, warum „Serie verlieren“-Botschaften Druck erzeugen. [L] Zur **Wirkung von Serien auf Lernerfolg bei Jugendlichen** fand sich **keine** kontrollierte Studie. Das bleibt offen.
- Zielsetzung: Selbst gewählte, erreichbare Nahziele stärken Selbstwirksamkeit (Bandura & Schunk 1981, *Journal of Personality and Social Psychology, 41*(3), 586–598). [L] · **mittel**

**Für daje:** Serie zeigen ist vertretbar, aber **ohne Verlust-Rahmung**: keine Benachrichtigung „Deine Serie ist in Gefahr“, keine Strafe, kein Zurücksetzen-Drama. Besser ist eine Wochensicht („an 4 von 7 Tagen geübt“), die einen fehlenden Tag verzeiht. Das Tagesziel bleibt klein und selbst gewählt.

### 3.4 Mindset-Botschaften: Replikationslage beachten
- Sisk, V. F., Burgoyne, A. P., Sun, J., Butler, J. L., & Macnamara, B. N. (2018). To what extent and under which circumstances are growth mind-sets important to academic achievement? Two meta-analyses. *Psychological Science, 29*(4), 549–571. doi:10.1177/0956797617739704. **Schwache Zusammenhänge und schwache Interventionseffekte** (nach Literaturkenntnis r ≈ 0,10 bzw. d ≈ 0,08). [✓] (Schlussfolgerung „schwach“ bestätigt; Zahlen [L]) · **belastbar (für „klein“)**
- Macnamara, B. N., & Burgoyne, A. P. (2023). Do growth mindset interventions impact students' academic achievement? *Psychological Bulletin, 149*(3–4), 133–173. **d = 0,05**, nach Korrektur für Publikationsbias nicht signifikant. [✓]
- Burnette, J. L., et al. (2023). A systematic review and meta-analysis of growth mindset interventions: For whom, how, and why might such interventions work? *Psychological Bulletin, 149*(3–4), 174–205. Für gezielte Teilgruppen bei hoher Umsetzungstreue d = 0,14 (Leistung), d = 0,32 (psychische Gesundheit). Sehr große Streuung. [✓]
- Yeager, D. S., et al. (2019). A national experiment reveals where a growth mindset improves achievement. *Nature, 573*, 364–369. Kleiner Effekt, vor allem bei leistungsschwächeren Jugendlichen. [L]

**Für daje:** Keine Mindset-Sprüche („Dein Gehirn ist ein Muskel!“) als Motivationsersatz. Sachlich und belegbar ist: „Fehler beim Üben helfen beim Behalten“ (1.5).

### 3.5 Lob
- Mueller, C. M., & Dweck, C. S. (1998). Praise for intelligence can undermine children's motivation and performance. *Journal of Personality and Social Psychology, 75*(1), 33–52. Lob für Intelligenz („Du bist klug“) führte nach Misserfolg zu weniger Ausdauer als Lob für Anstrengung. [✓]
- **Replikation:** Li, Y., & Bates, T. C. (2019). You can't change your basic ability, but you work at things, and that's how we get hard things done: Testing the role of growth mindset on response to setbacks, educational attainment, and cognitive ability. *Journal of Experimental Psychology: General, 148*(9), 1640–1655. doi:10.1037/xge0000669. Drei Studien mit 624 Kindern: **keine Replikation** der Motivationseffekte. Die Replikation ist umstritten (Dweck & Yeager 2019). [✓] (DOI, Stichprobe und Ergebnis bestätigt; Band/Seiten [L]) · **Befundlage: unsicher**
- Brummelman, E., Thomaes, S., Orobio de Castro, B., Overbeek, G., & Bushman, B. J. (2014). „That's not just beautiful—that's incredibly beautiful!“: The adverse impact of inflated praise on children with low self-esteem. *Psychological Science, 25*(3), 728–735. **Überschwängliches Lob lässt Kinder mit niedrigem Selbstwert Herausforderungen meiden.** [✓] · **mittel**
- Henderlong, J., & Lepper, M. R. (2002). The effects of praise on children's intrinsic motivation: A review and synthesis. *Psychological Bulletin, 128*(5), 774–795. Lob wirkt günstig, wenn es **aufrichtig, spezifisch, auf Vorgehen bezogen** ist, Autonomie fördert und nicht vergleicht. [L] · **belastbar (Übersicht)**

**Für daje:** Kurzes, ehrliches Lob passend zum Ergebnis ist in Ordnung. **Nie die Person loben** („Du bist ein Sprachgenie“), nie übertreiben, nie vergleichen. Bei schwachem Ergebnis statt Floskel **Information plus nächster Schritt**.

### 3.6 Selbstregulation und Metakognition
- Dent, A. L., & Koenka, A. C. (2016). The relation between self-regulated learning and academic achievement across childhood and adolescence: A meta-analysis. *Educational Psychology Review, 28*(3), 425–474. Metakognitive Strategien (planen, überwachen) hängen mit Leistung zusammen. [L] · **mittel**
- Zimmerman, B. J. (2002). Becoming a self-regulated learner: An overview. *Theory Into Practice, 41*(2), 64–70. [L]
- Siehe Kornell & Bjork (2008, Abschnitt 1.1): Lernende schätzen ihr Wissen falsch ein. Ehrliche Rückmeldung über „fällig/sicher“ unterstützt die Planung.

**Für daje:** „Was ist als Nächstes dran?“, fällige und schwierige Wörter, Wochenübersicht helfen bei der Planung (sind vorhanden). Kurze Tipps zum Lernen mit Quelle (learning-tips.js) sind die richtige Form.

### 3.7 Digitales Wohlbefinden und Schutz Minderjähriger
- ICO (UK Information Commissioner's Office) (2020). *Age appropriate design: A code of practice for online services* (Children's Code), 15 Standards, u. a. **Standard 7: hohe Privatsphäre als Voreinstellung**, **Standard 13: keine Nudge-Techniken**, die zu mehr Datenpreisgabe oder schwächerem Schutz verleiten, Datenminimierung, Profiling standardmäßig aus. https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/ [✓] · **Norm (UK; als Orientierung)**
- Verordnung (EU) 2022/2065 (Digital Services Act). **Art. 25** verbietet täuschende Gestaltung (dark patterns) für Online-Plattformen, **Art. 28** verlangt ein hohes Maß an Privatsphäre, Sicherheit und Schutz Minderjähriger. Ob daje als „Online-Plattform“ im Sinne des DSA gilt, ist rechtlich zu prüfen. Als Gestaltungsmaßstab taugt er in jedem Fall. Die Leitlinien der EU-Kommission zu Art. 28 (2025) nennen u. a. das Abschalten von Funktionen, die übermäßige Nutzung fördern (z. B. Serien-Druck, endloses Scrollen). [L] · **Norm (EU)**
- Gray, C. M., Kou, Y., Battles, B., Hoggatt, J., & Toombs, A. L. (2018). The dark (patterns) side of UX design. *CHI '18*, Paper 534. Typologie: nagging, obstruction, sneaking, interface interference, forced action. [L]

**Für daje:** Erinnerungen nur auf Wunsch (Voreinstellung aus), keine Verlustdrohung, keine Endlosschleifen, kein „Nur noch eine Runde!“-Drängen, kein Teilen-Zwang, Konto freiwillig und löschbar (vorhanden: KONTO-LOESCHEN.md).

---

## 4 · UI/UX nach aktuellem Stand

### 4.1 Apple Human Interface Guidelines (iOS/iPadOS 26, Liquid Glass)
- Apple (2025/2026). *Human Interface Guidelines*. https://developer.apple.com/design/human-interface-guidelines/ – Kernaussagen [Original gelesen 29.12.2026]: **44 × 44 pt ist die Standardgröße, 28 × 28 pt das Minimum**; Trefferfläche von Knöpfen mindestens 44 × 44 pt. **Liquid Glass gehört in die Steuerungs- und Navigationsebene, die über dem Inhalt schwebt, nicht in den Inhalt selbst.** Glas nicht auf Glas stapeln. Lesbarkeit hat Vorrang. Dynamic Type unterstützen, Systemeinstellungen respektieren.
- Apple Developer Documentation: *Adopting Liquid Glass*. https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass – Nutzer können **„Transparenz reduzieren“, „Kontrast erhöhen“ und „Bewegung reduzieren“** wählen, wodurch Effekte entfallen oder sich ändern. **Eigene Hintergründe in Steuerelementen und Navigation reduzieren**, sie stören das Glas. [✓] · **Norm**
- Budiu, R. (2025). *Liquid Glass is cracked, and usability suffers in iOS 26*. Nielsen Norman Group. https://www.nngroup.com/articles/liquid-glass/ – Kritik: geringere **Lesbarkeit** (Text über bewegtem, durchscheinendem Grund) und Vorhersagbarkeit. Apple führte daraufhin eine Einstellung für weniger Transparenz ein. [✓] (über Sekundärberichte; Expertenbewertung, keine kontrollierte Studie) · **schwach–mittel**

**Für daje:** Glas nur für Leisten (Tab-Leiste, Kopf), nie hinter Übungstext. Kontrast über Glas gegen den **ungünstigsten** Hintergrund prüfen. `prefers-reduced-transparency` und `prefers-contrast: more` respektieren. In der App zusätzlich die iOS-Einstellungen über native.js auslesen, falls WebKit die Medienabfrage nicht meldet.

### 4.2 Bedienflächen, Fitts, Daumen
- Fitts, P. M. (1954). The information capacity of the human motor system in controlling the amplitude of movement. *Journal of Experimental Psychology, 47*(6), 381–391. Zeigezeit wächst mit Entfernung und sinkt mit Zielgröße. [L] · **belastbar**
- Hoober, S. (2013). How do users really hold mobile devices? *UXmatters*, 18.02.2013. https://www.uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php – 1.333 Beobachtungen im Alltag: etwa 49 % einhändig, 36 % in der Hand gestützt (cradled), 15 % beidhändig. Griffe wechseln häufig. [✓B] (Artikel bestätigt; 36 %/15 % in Sekundärquelle, Rest [L]) · **mittel (Beobachtung, keine Peer-Review)**
- WCAG 2.2, 2.5.8 Target Size (Minimum), AA: Ziele mindestens **24 × 24 CSS-px** oder ausreichender Abstand. 2.5.5 (AAA): 44 × 44. [L] · **Norm**

**Für daje:** Primäraktionen (Prüfen, Weiter, Gewusst/Nochmal) groß, unten, in Daumenreichweite auf dem iPhone. Auf dem iPad nicht über die volle Breite strecken. Am Computer/Beamer zusätzlich Tastenkürzel (sind vorhanden: Ziffern 1–4, Eingabe).

### 4.3 Eingaben, Fehlermeldungen
- WCAG 2.2: **3.3.1** Fehler erkennen (A), **3.3.3** Korrekturvorschlag (AA), **3.3.7 Redundant Entry** (A): bereits eingegebene Daten nicht erneut verlangen. **3.3.8 Accessible Authentication (Minimum)** (AA): keine kognitiven Funktionstests zum Anmelden, Einfügen und Passwort-Manager erlauben. [L] · **Norm**
- Nielsen Norman Group: Fehlermeldungen sichtbar am Ort des Fehlers, in Klartext, mit Lösungsweg, ohne Schuldzuweisung (Neusesser, T., & Sunwall, E. (2023). *Error-message guidelines*. NN/g). [L] · **Fachpraxis**
- Baymard Institute (Formular-Usability, E-Commerce-Kontext): Inline-Validierung erst nach Verlassen des Felds, nicht während des Tippens. Für daje nur beim Konto/Anmelden relevant. [L] · **Fachpraxis**

**Für daje:** Eingabefelder in Übungen: `autocapitalize="off"`, `autocorrect="off"`, `spellcheck="false"`, `lang="it"` (iOS-Autokorrektur „korrigiert“ sonst italienische Wörter ins Deutsche). Italienische Akzente leicht erreichbar (Akzentleiste). Tippfehler als Hinweis, nicht als „falsch“ (ist vorhanden).

### 4.4 Kognitive Last in der Oberfläche
- Hick, W. E. (1952). On the rate of gain of information. *Quarterly Journal of Experimental Psychology, 4*(1), 11–26. Außerdem Hyman, R. (1953). *Journal of Experimental Psychology, 45*(3), 188–196. Die Entscheidungszeit wächst logarithmisch mit der Zahl gleichwertiger Optionen. Für Menüs mit Suche oder vertrauten Positionen gilt das nur eingeschränkt. [L] · **belastbar (Laborgesetz), Übertragung begrenzt**
- Progressive disclosure (Nielsen, J. (2006). *Progressive disclosure*. NN/g): Wichtiges zuerst, Seltenes eine Ebene tiefer. [L] · **Fachpraxis**

**Für daje:** Pro Ansicht eine klare Hauptaktion (Build 7 hat das auf der Startseite umgesetzt). Lehrkräfte-Werkzeuge nicht in der Schüleransicht. Einstellungen gruppiert.

### 4.5 Lesen auf Bildschirmen, Schrift, Legasthenie
- Dyson, M. C. (2004). How physical text layout affects reading from screen. *Behaviour & Information Technology, 23*(6), 377–393. **Längere Zeilen (bis ~100 Zeichen) werden teils schneller gelesen, mittlere (≈ 55–70) aber bevorzugt und als angenehmer empfunden.** Die oft zitierte Spanne 45–75 Zeichen ist typografische Praxis (Bringhurst), kein harter Befund. [L] · **mittel**
- Rello, L., & Baeza-Yates, R. (2013). Good fonts for dyslexia. *ASSETS '13*, Article 14. 48 Personen mit Dyslexie, 12 Schriften: **serifenlose, nicht kursive, gleichbreite Schriften schnitten besser ab. OpenDyslexic brachte keinen Vorteil.** Kursiv vermeiden. [✓] · **mittel (spanischsprachige Erwachsene)**
- Wery, J. J., & Diliberto, J. A. (2017). The effect of a specialized dyslexia font, OpenDyslexic, on reading rate and accuracy. *Annals of Dyslexia, 67*(2), 114–127. **Kein Vorteil für OpenDyslexic** (Einzelfalldesign, kleine Stichprobe). [✓B] · **schwach**
- Kuster, S. M., van Weerdenburg, M., Gompel, M., & Bosman, A. M. T. (2018). Dyslexie font does not benefit reading in children with or without dyslexia. *Annals of Dyslexia, 68*(1), 25–42. [✓] (über Sekundärquelle) · **mittel**
- **Atkinson Hyperlegible** (Braille Institute) wurde für Sehbehinderung gestaltet. Eine **peer-reviewte Wirksamkeitsstudie wurde nicht gefunden**. Sie ist als Wahlmöglichkeit sinnvoll, als Lesbarkeits-Versprechen aber nicht belegt.
- Schriftgröße: Für Jugendliche gibt es keine belastbare Mindestgröße, die über Erwachsenenwerte hinausgeht. Systemgröße (iOS Body 17 pt) und Dynamic Type/Browser-Zoom respektieren. WCAG **1.4.4** (Text 200 % ohne Verlust) und **1.4.12** (Textabstände anpassbar) gelten. [L] · **Norm**

### 4.6 Hell/Dunkel
- Piepenbrock, C., Mayr, S., Mund, I., & Buchner, A. (2013). Positive display polarity is advantageous for both younger and older adults. *Ergonomics, 56*(7), 1116–1124. **Dunkle Schrift auf hellem Grund wird genauer gelesen**, auch bei Älteren (Pupille enger, schärfere Abbildung). [L] (online nicht gefunden) · **mittel**
- Dunkelmodus ist trotzdem als Wahl berechtigt (Blendung abends, Lichtempfindlichkeit). Daraus folgt: **Hell als Voreinstellung bzw. Systemvorgabe folgen**, Dunkel gut ausgearbeitet und nicht reinschwarz mit reinweißer Schrift (Überstrahlung). Letzteres ist Fachpraxis, kein Studienbefund.

### 4.7 Bewegung
- WCAG 2.2, **2.3.3 Animation from Interactions** (AAA) und **2.2.2 Pause, Stop, Hide** (A). Vestibuläre Störungen: Parallaxe, Zoom und große Flugbewegungen können Schwindel auslösen. `prefers-reduced-motion` respektieren. [L] · **Norm (empirische Prävalenzdaten hier nicht geprüft)**

### 4.8 Antwortzeiten, Ladezustände
- Nielsen, J. (1993). *Usability engineering*. Academic Press, Kap. 5: **0,1 s** fühlt sich unmittelbar an, **1 s** hält den Gedankenfluss, **10 s** ist die Grenze der Aufmerksamkeit. Bei mehr als 1 s Rückmeldung zeigen, bei mehr als 10 s Fortschritt. Die Werte gehen auf Miller (1968) zurück. [L] · **belastbar als Faustregel**
- Doherty, W. J., & Thadani, A. J. (1982). *The economic value of rapid response time* (IBM-Bericht GE20-0752). „Doherty-Schwelle“ 400 ms. **Firmenbericht, nicht peer-reviewt.** [L] · **schwach**
- Skelettanzeigen: Die Evidenz ist uneinheitlich, Studien sind klein. NN/g empfiehlt sie für Ladezeiten von etwa 2–10 s bei Seiten mit vorhersehbarem Aufbau. [L] · **schwach**

**Für daje:** Tippen → sichtbare Reaktion < 100 ms (auch haptisch). Ansichtswechsel < 1 s (offline gemessen, 7j). Keine künstlichen Wartezeiten. Die Startanimation (≈ 2,5 s) kommt beim ersten Start, nach neuer Fassung und in der App beim ersten Öffnen des Tages (Wunsch des Inhabers; danach ≈ 1 s), ist jederzeit überspringbar und respektiert „Bewegung reduzieren“. Länger oder häufiger darf sie nicht werden.

### 4.9 Onboarding
- NN/g (Joyce, A. (2020). *Mobile-app onboarding: An analysis of components and techniques*): **Lange Einführungstouren werden überblättert und kaum behalten. Kontextbezogene Hinweise im Moment der Nutzung sind besser.** Einführung nur, wenn die App sonst unverständlich ist. [L] · **Fachpraxis (Nutzertests)**

**Für daje:** Keine Tour. Erster Besuch: eine Frage (Klasse/Lernjahr) und eine Hauptaktion (ist so seit Build 7). Kurzanleitungen direkt an der Übung (vorhanden: Etikett „Karten / Schreiben …“ mit Kurzanleitung).

### 4.10 WCAG 2.2 AA – Kriterien mit besonderem Bezug zu daje
W3C (2023, aktualisiert 12.12.2024). *Web Content Accessibility Guidelines (WCAG) 2.2*. W3C Recommendation. https://www.w3.org/TR/WCAG22/ [L, Seite gesperrt]. Neu in 2.2 und für daje relevant:
- **2.4.11 Focus Not Obscured (Minimum), AA**: Fokus nie vollständig von Leisten verdeckt (Tab-Leiste, Prüfen-Leiste, Toast). Mit `scroll-padding` lösen.
- **2.5.7 Dragging Movements, AA**: **Jede Ziehen-Funktion braucht eine Ein-Zeiger-Alternative ohne Ziehen** (Antippen, Pfeile).
- **2.5.8 Target Size (Minimum), AA**: ≥ 24 × 24 CSS-px.
- **3.2.6 Consistent Help, A**: Hilfe immer an derselben Stelle.
- **3.3.7 Redundant Entry, A**: Name, Klasse usw. nicht erneut abfragen.
- **3.3.8 Accessible Authentication (Minimum), AA**: kein Merken/Abtippen von Codes ohne Einfügen bzw. Alternative (Klassencodes: Link/QR ist die Alternative).
Bestehend und weiterhin zentral: **1.4.3** Kontrast Text 4,5:1 (groß 3:1), **1.4.11** Nicht-Text-Kontrast 3:1 (Fokusring, Rahmen von Eingabefeldern, Fortschrittsring), **1.4.1** Farbe nicht als einziges Merkmal (richtig/falsch auch mit Symbol und Text), **4.1.3** Statusmeldungen (Toast als `role="status"`), **2.1.1** Tastatur.

---

## 5 · Lehrkräfte und Unterricht

- Scherer, R., Siddiq, F., & Tondeur, J. (2019). The technology acceptance model (TAM): A meta-analytic structural equation modeling approach to explaining teachers' adoption of digital technology in education. *Computers & Education, 128*, 13–35. doi:10.1016/j.compedu.2018.09.009. 114 Studien: **Wahrgenommene Nützlichkeit und Bedienbarkeit erklären die Nutzungsabsicht gut.** Nützlichkeit wiegt schwerer. [✓] · **belastbar**
- Venkatesh, V., Morris, M. G., Davis, G. B., & Davis, F. D. (2003). User acceptance of information technology: Toward a unified view (UTAUT). *MIS Quarterly, 27*(3), 425–478. Leistungserwartung, Aufwandserwartung, sozialer Einfluss, unterstützende Bedingungen. [L]
- Mishra, P., & Koehler, M. J. (2006). Technological pedagogical content knowledge: A framework for teacher knowledge. *Teachers College Record, 108*(6), 1017–1054. Technik nur im Verbund mit Fach und Didaktik sinnvoll. [L] · **Rahmenwerk**
- Dillenbourg, P. (2013). Design for classroom orchestration. *Computers & Education, 69*, 485–492. doi:10.1016/j.compedu.2013.04.013. **Werkzeuge müssen die Lehrkraft in Echtzeit unterstützen**: geringer Vorbereitungsaufwand, Sichtbarkeit des Klassenstands, Flexibilität bei Zeitdruck, Robustheit (z. B. wenn Geräte ausfallen), Minimalismus. [✓] · **Rahmenwerk, breit rezipiert**
- Black, P., & Wiliam, D. (1998). Assessment and classroom learning. *Assessment in Education: Principles, Policy & Practice, 5*(1), 7–74. Formative Beurteilung (Lernstand sichtbar machen, Rückmeldung, Unterricht anpassen) wirkt deutlich. Die oft genannten Effekte von 0,4–0,7 sind **umstritten**: Kingston, N., & Nash, B. (2011). Formative assessment: A meta-analysis and a call for research. *Educational Measurement: Issues and Practice, 30*(4), 28–37 fanden eher ≈ 0,20. [L] · **mittel**
- Projektor/Beamer: **Keine belastbaren Studien zu Mindestschriftgrößen gefunden.** Gesichert ist nur die Physik: Projektion verliert Kontrast, besonders bei Tageslicht. Fachpraxis: Text ab etwa 24 pt bei Präsentationsfolien, dicke Linien, keine hellgrauen Hilfstexte. Als Maßstab dienen WCAG 1.4.3 und 1.4.6 (7:1, AAA) **bei voller Raumhelligkeit**. Kennzeichnung: Fachpraxis, nicht empirisch geprüft.

**Für daje:** Lehrkräfte entscheiden nach Nützlichkeit, darum zählen sofort einsetzbare Inhalte, die zum Lehrwerk passen. Klassenlink in ≤ 3 Schritten, Ergebnisübersicht live (vorhanden: „Übersicht öffnen“), Beamer-Ansicht mit großer Schrift (vorhanden: „Groß zeigen“). Kein Konto für Schüler·innen nötig. Funktioniert offline weiter (7j).

---

## 6 · Was ausdrücklich NICHT belegt ist (nicht behaupten, nicht bauen)
- Lerntypen-Anpassung (Pashler et al. 2008).
- Spezielle Legasthenie-Schriften verbessern das Lesen (Rello & Baeza-Yates 2013; Wery & Diliberto 2017; Kuster et al. 2018).
- Ein exakt optimaler Wiederholungsplan für alle (Cepeda et al. 2008; Kim & Webb 2022).
- Mindset-Botschaften als nennenswerter Leistungshebel (Sisk et al. 2018; Macnamara & Burgoyne 2023).
- Bestenlisten motivieren alle (Hanus & Fox 2015).
- Verschachteln von Wortlisten verbessert das Vokabellernen (Brunmair & Richter 2019: eher nachteilig).
- Lernserien steigern den Lernerfolg Jugendlicher (keine Studie gefunden).

---

## 7 · CHECKLISTE für die Prüfrunden

Priorität: **M** = muss, **S** = soll, **K** = kann. Verweis = Abschnitt dieser Datei. Status je Runde eintragen (✓ / ✗ / n. z.).

### Schüler·in (12–17)
| # | Prüfpunkt | Prio | Evidenz |
|---|---|---|---|
| S1 | Ich finde in ≤ 2 Tipps zu „Für heute üben“ bzw. Weitermachen. | M | 4.4, 5 (Dillenbourg) |
| S2 | Jede Übung sagt in einem Satz, was zu tun ist (direkt an der Aufgabe). | M | 1.6 Mayer, 4.9 |
| S3 | Bei falscher Antwort erfahre ich **warum** (Regel/Hinweis), nicht nur die Lösung. | M | 1.4 Van der Kleij, 2.2 |
| S4 | Erst kommt ein Hinweis zur Selbstkorrektur, dann die Lösung. | S | 2.2 Lyster & Saito |
| S5 | Falsche Wörter kommen in derselben Runde wieder. | S | 1.1 Rawson et al. |
| S6 | Ich kann ohne Druck pausieren: kein Verlust, keine Drohung. | M | 3.3, 3.7 |
| S7 | Das Tagesziel wähle ich selbst, es ist klein. | M | 3.1, 3.3 |
| S8 | Lob ist kurz, ehrlich, nie übertrieben, nie über meine Person. | M | 3.5 |
| S9 | Bei schwachem Ergebnis bekomme ich einen konkreten nächsten Schritt. | M | 1.4 Hattie & Timperley |
| S10 | Ich sehe meinen Fortschritt (fällig/sicher/Woche) verständlich, ohne Fachwörter. | S | 3.6 |
| S11 | Keine Vergleiche mit anderen, keine Bestenliste. | M | 3.2 Hanus & Fox, 1.4 Shute |
| S12 | Ein Tipp auf „Weiter“ reagiert sofort (< 0,1 s sichtbar). | M | 4.8 |

### Lehrkraft
| # | Prüfpunkt | Prio | Evidenz |
|---|---|---|---|
| L1 | Eine Übung für die Klasse ist in ≤ 3 Schritten verteilt (Link/QR). | M | 5 Dillenbourg |
| L2 | Ich sehe live, wer was geübt hat und welche Aufgaben schwierig sind. | M | 5 Black & Wiliam |
| L3 | Beamer-Ansicht: im hellen Raum aus der letzten Reihe lesbar (Kontrast ≥ 7:1, große Schrift). | M | 5, 4.10 |
| L4 | Inhalte passen erkennbar zu Lernjahr/Lektion (Nützlichkeit). | M | 5 Scherer et al. |
| L5 | Keine Schülerkonten nötig, Datenschutz in einem Satz erklärbar. | M | 3.7 |
| L6 | Funktioniert bei schlechtem WLAN bzw. offline weiter. | S | 5 Dillenbourg (Robustheit) |
| L7 | Am Computer ist alles per Tastatur bedienbar, Kürzel sind sichtbar. | S | 4.10 (2.1.1) |
| L8 | Lösungen und Erklärungen lassen sich im Unterricht zeigen und verbergen. | S | 5 |
| L9 | Arbeitsblatt/Druck ohne Nacharbeit nutzbar. | K | 5 (Vorbereitungsaufwand) |
| L10 | Lehrkräfte-Werkzeuge stören die Schüleransicht nicht. | S | 4.4 |

### UI-Fachperson
| # | Prüfpunkt | Prio | Evidenz |
|---|---|---|---|
| U1 | Eine Hauptaktion pro Ansicht, visuell eindeutig. | M | 4.4 |
| U2 | Glas nur in Leisten, nie hinter Übungstext; Kontrast gegen ungünstigsten Grund geprüft. | M | 4.1 |
| U3 | Bedienflächen ≥ 44 pt in der App, ≥ 24 px im Web, Abstände ausreichend. | M | 4.2 |
| U4 | Primäraktionen in Daumenreichweite (iPhone), sinnvoll begrenzt (iPad/Desktop). | S | 4.2 Hoober |
| U5 | Übungseingaben: keine Autokorrektur, `lang="it"`, Akzente erreichbar. | M | 4.3 |
| U6 | Fehlermeldungen am Ort, in Klartext, mit Lösungsweg. | M | 4.3 |
| U7 | Zeilenlänge Lesetexte ≈ 50–75 Zeichen, Zeilenhöhe ≥ 1,4. | S | 4.5 Dyson |
| U8 | Hell und Dunkel gleichwertig ausgearbeitet; Dunkel ohne Reinweiß auf Reinschwarz. | S | 4.6 |
| U9 | Ansichtswechsel < 1 s, keine künstlichen Wartezeiten. | M | 4.8 |
| U10 | Keine Einführungstour; Hilfen kontextbezogen. | S | 4.9 |
| U11 | Gleiche Funktion = gleicher Name, gleiche Stelle (Suche, Hilfe, Zurück). | M | 4.10 (3.2.3/3.2.6) |
| U12 | Meldungen (Toast) verdecken nie Fokus oder Bedienelemente. | M | 4.10 (2.4.11) |
| U13 | iPad: Layout nutzt die Breite (zwei Spalten wo sinnvoll), keine gestreckten Handy-Ansichten. | S | 4.1 HIG |
| U14 | Fenster/Blätter liegen in sicheren Bereichen, nichts abgeschnitten. | M | 4.1 HIG |

### Lernpsychologie
| # | Prüfpunkt | Prio | Evidenz |
|---|---|---|---|
| P1 | Abruf vor Lösung, überall. | M | 1.1 |
| P2 | Fällige Wörter zuerst, Abstände über Tage. | M | 1.2 |
| P3 | Abstufung erkennen → erinnern → schreiben; „sicher“ erst nach produktivem Abruf. | M | 1.1, 1.7 |
| P4 | Selbsteinschätzung allein macht kein Wort „sicher“. | S | 1.1 Kornell & Bjork |
| P5 | Grammatik: Merkkasten + Übung + regelbezogene Rückmeldung. | M | 2.2 |
| P6 | Grammatik-Unterscheidungen auch gemischt üben (nach geblockter Einführung). | S | 1.3 Pan et al. |
| P7 | Wortlisten werden nicht als „Interleaving“ beworben. | M | 1.3, 6 |
| P8 | Hinweise gestuft und für Fortgeschrittene zurücknehmbar. | S | 1.6 Kalyuga |
| P9 | Hörübungen: Aufgaben vorher lesen, mehrfach hören, dann Transkript. | S | 2.3 |
| P10 | Wörter mit Beispiel, Genus, Plural; Hörwortschatz verknüpft. | S | 2.1 |
| P11 | Lerntipps nennen Quelle und Grenzen, nichts Unbelegtes. | M | 6 |
| P12 | Vor Prüfungen: Hinweis auf verteiltes statt Last-minute-Lernen. | K | 1.2 |

### Barrierefreiheit
| # | Prüfpunkt | Prio | Evidenz |
|---|---|---|---|
| A1 | Jede Zieh-Aufgabe ist per Antippen und per Tastatur lösbar. | M | 4.10 (2.5.7) |
| A2 | VoiceOver: Ordnen/Zuordnen bedienbar und Zustand angesagt (Platz n von m, zugeordnet zu …). | M | 4.10 (4.1.2) |
| A3 | Kontrast Text ≥ 4,5:1, Bedienelemente/Fokus ≥ 3:1, in allen Farbwelten, hell und dunkel. | M | 4.10 (1.4.3/1.4.11) |
| A4 | Richtig/falsch nie nur über Farbe. | M | 4.10 (1.4.1) |
| A5 | 200 % Zoom bzw. größte Dynamic-Type-Stufe ohne Abschneiden. | M | 4.5 (1.4.4) |
| A6 | `prefers-reduced-motion`: keine Flug-/Zoom-Animationen. | M | 4.7 |
| A7 | `prefers-reduced-transparency` / `prefers-contrast`: Glas wird deckend, Kontrast steigt. | S | 4.1 |
| A8 | Statusmeldungen werden angesagt (`role="status"`), ohne Fokus zu stehlen. | M | 4.10 (4.1.3) |
| A9 | Sichtbarer Fokus, nicht verdeckt. | M | 4.10 (2.4.7/2.4.11) |
| A10 | Schriftwahl als Option, ohne Wirksamkeitsversprechen. | S | 4.5 |

### Wohlbefinden / Schutz Minderjähriger
| # | Prüfpunkt | Prio | Evidenz |
|---|---|---|---|
| W1 | Erinnerungen nur auf Wunsch, Voreinstellung aus. | M | 3.7 ICO Std. 7 |
| W2 | Keine Verlust-Botschaften („Serie verloren“, „Du fällst zurück“). | M | 3.3 |
| W3 | Keine Endlos- oder Drängelmechanik („nur noch eine“). Rundenende ist ein echtes Ende. | M | 3.7 DSA |
| W4 | Keine Belohnungen fürs bloße Öffnen; Erfolgsanzeigen an Lernen gebunden. | S | 3.1 Deci et al. |
| W5 | Datensparsam: kein Tracking, Konto freiwillig, löschbar. | M | 3.7 ICO |
| W6 | Ton: sachlich, freundlich, „du“, nie beschämend. | M | 3.5, 1.5 |
| W7 | Haptik/Ton dezent und abschaltbar. | K | 4.7 |
| W8 | Serie, falls gezeigt, verzeiht einzelne Pausentage (Wochensicht). | S | 3.3 Silverman & Barasch |

(Insgesamt 66 Punkte, davon 40 M.)

---

## 8 · Was das für daje konkret heißt: 15 Empfehlungen, abgeglichen mit dem Code (Stand Build 7, 23.12.2026)

> **Überholt seit Build 49:** Zeile 8 (Lernserie) – es gibt nur noch die Woche mit selbst gewähltem Ziel. Zeile 10 („Bleib dran!“) und Zeile 14 („leicht lesbar“) sind im Code längst ersetzt.

| # | Empfehlung (Evidenz) | daje heute (Fundstelle) | Bewertung / nächster Schritt |
|---|---|---|---|
| 1 | **Zieh-Aufgaben ohne Ziehen lösbar** (WCAG 2.5.7) | `uebung-ui.js`: Ordnen per Antippen → Satzzeile, Listen mit Pfeilen oder zwei Einträge nacheinander antippen. Zuordnen: Karte antippen, Feld antippen. Tastatur: Enter auf Feld, Fokus wandert zum Nachbarn. | **Erfüllt.** Offen: VoiceOver-Ansagen der Position/Zuordnung auf echtem Gerät prüfen (A2). |
| 2 | **Erläuternde Rückmeldung statt nur Lösung** (Van der Kleij 2015; Lyster & Saito 2010) | `grading.js hint()`: gezielte Hinweise zu Artikel, Genus/Endung, Akzent, Tippfehler („Noch nicht als richtig gewertet“). Hilfe auf Knopfdruck gestuft. Grammatik/Hören: Lösung + Erklärung je Aufgabe (`views.js` ~885). Wortschatz falsch: „Das übst du noch. Die Lösung lautet: …“ (`app.js` 874). | **Gut.** Wortschatz-Fehler ohne Hinweisfall zeigen nur die Lösung. Wo vorhanden, `usage`/Beispielsatz direkt mit anzeigen (Elaboration ohne neuen Inhalt). |
| 3 | **Prompt vor Lösung** (Lyster & Saito 2010) | Teilrichtiges → `status: 'hint'`, erneuter Versuch möglich. | **Erfüllt** für Akzent/Artikel/Tippfehler. |
| 4 | **Fehler in derselben Runde wiederholen** (Rawson et al. 2013) | „Fehler wiederholen (n)“ am Rundenende (Build 7). In der Runde selbst kommen falsche Wörter nicht nachweislich wieder (nicht geprüft). | **Prüfen/ergänzen:** falsch beantwortetes Wort 3–5 Karten später erneut einreihen. Das ist der stärkste Hebel mit wenig Aufwand. |
| 5 | **Selbsteinschätzung nicht überbewerten** (Kornell & Bjork 2008; Laufer & Goldstein 2004) | Karten: „Nochmal / Gewusst“ (`app.js` 543). In „Gemischt“ steigt die Stufe beim Erkennen nicht, ab Stufe 1 wird geschrieben. | **Gut gelöst in Gemischt.** Im reinen Kartenmodus prüfen, ob „Gewusst“ allein bis zur höchsten Stufe führt. Wenn ja, Obergrenze bis zu einem Schreib-Abruf. |
| 6 | **Verschachteln nur, wo es hilft** (Brunmair & Richter 2019; Pan et al. 2019) | „Gemischt“ mischt Übungs**arten** (begründet mit Abstufung, 7k-gemischt). Grammatik ist thematisch geblockt. | **Texte prüfen**, ob „Mischen“ als wissenschaftlich besser beworben wird (darf nicht). **Kann:** gemischte Wiederholung über bereits geübte Grammatikthemen (z. B. passato prossimo/imperfetto). |
| 7 | **Verteilt üben, fällig zuerst** (Cepeda 2006; Kim & Webb 2022) | 1/3/7/14-Regel, ehrlich als „einfache Produktregel, kein validierter Plan“ ausgewiesen (i18n-rows.js). „Für heute üben“ startet Gemischt mit fälligen Wörtern. | **Erfüllt und vorbildlich ehrlich formuliert.** |
| 8 | **Lernserie ohne Verlust-Rahmung** (Silverman & Barasch 2023; DSA/ICO) | `features.js learningStreak()`: „n Tage in Folge“ als Kapsel auf der Startseite und im Fortschritt, Toast „Tagesziel erreicht. Bravo! n Tage in Folge.“ Reißt nach einem ganzen fehlenden Tag. Keine Verlustmeldung gefunden. | **Akzeptabel.** **Soll:** Bei einem Abriss nicht „0“ groß zeigen, sondern ausblenden oder Wochensicht „an n von 7 Tagen“ (verzeiht Pausen, entspricht der vorhandenen Wochenleiste). Nie eine Benachrichtigung über drohenden Abriss einbauen. |
| 9 | **Tagesziel klein, selbst gewählt** (SDT; Bandura & Schunk 1981) | 5/10/20 wählbar, Text „Dein selbst gewähltes Tagesziel“, „Ein kleines Ziel, das zu deinem Tag passt.“ Ring auf der Startseite. | **Erfüllt.** |
| 10 | **Lob: ergebnisbezogen, nicht übertrieben, nicht personenbezogen** (Brummelman 2014; Henderlong & Lepper 2002; Wisniewski 2020) | `views.js ergebnisLob`: „Alles richtig! / Sehr gut! (≥ 80 %) / Gut gemacht! (≥ 50 %) / Bleib dran!“. „Richtig. Gut erinnert!“, „Tagesziel geschafft. Bravo!“. Kein Personenlob, keine Superlative. | **Gut.** **Soll:** „Bleib dran!“ (< 50 %) ist eine Floskel ohne Information. Ersetzen durch informierend-ermutigend, z. B. „Diese Wörter brauchen noch Übung.“ + direkt „Fehler wiederholen“ (Knopf ist schon da). Optional der sachliche Satz „Fehler beim Üben helfen beim Behalten.“ (Metcalfe 2017). Texte über i18n-Zeilen ändern. |
| 11 | **Gamification sparsam: Fortschritt ja, Wettbewerb nein** (Sailer & Homner 2020; Hanus & Fox 2015) | Medaille als Ring mit Anteil, Goldpunkt bei 100 %, Wochenbalken, Kapitelfortschritt. **Keine** Bestenliste, keine XP/Punkte-Währung, kein Konfetti gefunden. | **Erfüllt. So lassen.** Keine Bestenliste für Klassen einführen (Lehrkraft-Übersicht nur für die Lehrkraft, nicht für die Klasse am Beamer mit Namen und Rang). |
| 12 | **Erinnerungen opt-in** (ICO Std. 7/13) | `native.js`: tägliche Erinnerung, Voreinstellung `on: false`, Uhrzeit wählbar. | **Erfüllt.** Text der Mitteilung prüfen: einladend, ohne Verlustdrohung. |
| 13 | **Glas lesbar, Systemeinstellungen respektieren** (Apple *Adopting Liquid Glass*; NN/g 2025) | Tab-Leiste 92 % deckend (7k-app6). `prefers-reduced-transparency` nur für Farbwelt „Glas“ (1 Regel, `app.css` ~8997). `prefers-contrast` nicht verwendet. | **Soll:** Reduced-Transparency für **alle** Farbwelten (Tab-Leiste, Blätter, Kopf deckend). `prefers-contrast: more` ergänzen (dunklere Hilfstexte, Rahmen). In der App ggf. iOS-Einstellung über native.js abfragen. |
| 14 | **Schriftwahl ohne Versprechen** (Rello & Baeza-Yates 2013; Wery & Diliberto 2017) | `app.js fontList`: „Atkinson · leicht lesbar“, „Lora · wie im Buch“. Keine OpenDyslexic. | **Kann:** Bezeichnung „leicht lesbar“ ist ein unbelegtes Versprechen → z. B. „Atkinson · klare Buchstaben“. Kursiv in Übungstexten sparsam halten (Rello & Baeza-Yates: Kursiv senkt Lesbarkeit). Achtung: Merkkästen nutzen `_…_` für Beispiele. |
| 15 | **Keine Tour, kurzer Start, schnelle Antwort** (NN/g Onboarding; Nielsen 1993) | Erster Besuch: Klassenwahl als einzige Hauptaktion. Startanimation ≈ 2,5 s bei erstem Start, neuer Fassung und in der App einmal am Tag (sonst ≈ 1 s), überspringbar, reduzierte Fassung bei „Bewegung reduzieren“. Offline-Ladezeit gemessen (7j). | **Erfüllt.** Bei jeder neuen Animation dieselben Regeln einhalten. |

**Zusätzlich bemerkt (für die Runden):**
- Übungseingaben: Prüfen, ob alle Schreibfelder `autocorrect="off" autocapitalize="off" spellcheck="false"` und `lang` der Zielsprache haben (U5). Sonst „korrigiert“ iOS italienische Wörter.
- Beamer: Hilfstexte in Hellgrau (`muted`) im hellen Klassenraum mit 7:1 prüfen (L3).
- Toast: ist `pointer-events: none` und unten platziert. Prüfen, dass er keinen fokussierten Knopf verdeckt (2.4.11) und als `role="status"` angesagt wird.

---

## 9 · Quellenzählung (Prüfstand dieser Fassung)
- **Online bestätigt [✓]: 30** (Bibliografie und Kernaussage; davon mit online bestätigter Effektstärke u. a. Rowland g = 0,50; Brunmair & Richter g = 0,42; Wisniewski d = 0,48; Sailer & Homner g = 0,49/0,36; Bai et al. g = 0,504; Kim & Webb; Bertsch d ≈ 0,40; Macnamara & Burgoyne d = 0,05; Burnette d = 0,14/0,32; Sung et al. 0,55; Mackey & Goo; Deci et al. Teilwerte).
- **Nur Bibliografie bestätigt [✓B]: 9** (Effektstärken vor Zitat im Original prüfen: Adesope, Cepeda 2008, Van der Kleij, Butterfield & Metcalfe, Uchihara, Spada & Tomita, Montero Perez, Wery & Diliberto, Hoober).
- **Nach Literaturkenntnis [L]: ≈ 49** (darunter WCAG 2.2 und Apple HIG im Wortlaut, weil die Seiten in dieser Sitzung gesperrt bzw. nicht lesbar waren).
- Nicht aufgenommen, weil nicht belegbar: konkrete Studien zu Mindestschriftgrößen am Beamer, zu Lernserien bei Jugendlichen, zur Wirksamkeit von Atkinson Hyperlegible.


## 10 · Build 49: neue Abfrageformen, Anreize, Quellenverzeichnis (29.12.2026)

**Maßgebliches Verzeichnis:** `uebergabe/quellen.json` (90 Quellen, je mit Befund, Nutzung, Belastbarkeit, Prüfstand). `python3 werkzeuge/quellen-bauen.py` erzeugt daraus `portal/dist/quellen.js`; angezeigt wird es unter Hilfe → Quellen. Nur eintragen, was gebaut ist und geprüft wurde. Unbestätigte Effektstärken stehen dort nicht.

| Form | Grundlage | Umsetzung | Grenze |
|---|---|---|---|
| Im Satz | Butowska 2024, Folse 2006 | Lücke im eigenen Beispielsatz, zählt wie Schreiben, in „Gemischt“ ab Stufe 2 im Wechsel | rund die Hälfte der Wörter hat einen passenden Satz |
| Buchstaben verschwinden | Finley 2011, Fiechter & Benjamin 2018, Qu 2026 | höchstens 5 Wörter, 4 Durchgänge, letzter ohne Hilfe; hebt die Stufe nicht | nützt vor allem bei Schwerem |
| Hören und schreiben (experimentell) | Cheng & Matthews 2018 | nur mit italienischer Stimme; hebt die Stufe nicht | nur Zusammenhang belegt |
| Was weißt du noch? (experimentell) | Karpicke, Blunt & Smith 2016 | freies Aufschreiben, danach kurze Runde mit dem Rest | keine direkte Studie zu Fremdsprachenvokabeln |

**Geändert, weil widerlegt:** „Bedeutung raten“ bei neuen Wörtern (Butowska 2022: Raten schadet), „Fünf Minuten an vier Tagen schlagen eine Stunde“ (gilt nur bei gleicher Gesamtzeit), Bild vor der Antwort bei Italienisch → Deutsch (van den Broek 2021).

**Anreize:** Etappen zu 10 *sicheren* Wörtern (nahes Ziel, Kompetenz sichtbar), Wochenziel 3/4/5 Tage mit Luft (Sharif & Shu 2017, Silverman & Barasch 2023), Wenn-dann-Plan (Gollwitzer & Sheeran 2006, Duckworth 2011), einmal angeboten, nur auf dem Gerät. **Nicht bauen:** Punkte, Abzeichen, Ranglisten, Serien, Zufallsbelohnungen, Verlustmeldungen.

## 11 · Build 60–64: Aussehen und Bedienung (29.12.2026)

| Änderung | Grundlage | Grenze |
|---|---|---|
| „Mein Fortschritt“ halb so lang, höchstens drei Themen mit „Üben“-Knopf, Rest eingeklappt | Kaliisa u. a. 2024: Anzeigen allein verbessern die Leistung nicht nachweislich | dass der Knopf hilft, ist eine Ableitung, kein Befund |
| Formen im deutschen Merkkasten als Tabelle mit fetten Endungen (66 Merkkästen); am Handy Personen untereinander | Alpizar u. a. 2020 (Signaling, d = 0,38) | multimediale Materialien, nicht Grammatiktabellen |
| Startseite und Themenseite: nächster Schritt oben; Hören als Liste; „Merkkasten ansehen“ im Ergebnis | Bedienung, keine Lernstudie | nicht mit Lernenden getestet |

Nicht übernommen: Segmenting (Rey u. a. 2019) – betrifft Lernvideos und Animationen, nicht unsere Übungen.

## 12 · Build 76–78: Motivation, Rundengestaltung, neue Abfrageformen (30.12.2026)

Gesucht in PubMed, ERIC und Crossref. Alle Angaben an der Zusammenfassung geprüft, nicht am Volltext.

| Änderung | Grundlage | Grenze |
|---|---|---|
| Die Runde endet mit dem sichersten Wort (`gutesEnde` in app.js) | Finn 2010; Finn & Miele 2016; Finn, Miele & Wigfield 2025 (570 Kinder, Klasse 3 und 6) | Matheaufgaben mit mehreren leichteren Aufgaben, bei uns nur ein Wort |
| Ergebnis nennt Wörter, die zuletzt noch nicht saßen und jetzt gewusst wurden (`s.vorher`) | Gürel u. a. 2020 (583, 8–16 Jahre) | gemessen wurde Stolz, nicht Lernerfolg |
| Nach 7 Tagen Pause: Begrüßung ohne Vorwurf, kurze Runde | Hwang u. a. 2024 (3670 Erwachsene) | Zusammenhang, keine Ursache; Erwachsene |
| Tipp und Plan „abends, und morgens noch einmal“ | Mazza u. a. 2016 | 40 Personen |
| Übungsart-Blatt: eine Empfehlung groß, der Rest als Kacheln | Chernev u. a. 2015 | Kaufentscheidungen |
| „Frag mich ab“ (zu zweit) | Abruf mit Rückmeldung (Abschnitt 1), lautes Sprechen (MacLeod 2010), Leung 2019 | die Form selbst ist nicht untersucht; zählt wie Karten |
| „Zeichnen“ (experimentell) | Wammes u. a. 2016 und 2018, Ou u. a. 2018 (52 Kinder) | kaum Studien zu Fremdsprachen; hebt die Stufe nicht |
| Schmuck nur auf Kacheln, nie in der Aufgabe | Sundararajan & Adesope 2020 | bestätigt den Bestand |

**Bestätigt, nichts geändert:** keine Punkte und Ranglisten (Li u. a. 2024: g = 0,26 auf die Lust am Lernen, kaum Wirkung aufs Können; Rodrigues u. a. 2022: Wirkung lässt nach vier Wochen nach).

**Bewusst nicht gebaut:**
- „85 % richtig ist ideal“ (Wilson u. a. 2019): stammt aus Computermodellen, nicht von Lernenden.
- Eselsbrücken-Methode als eigene Form: Dunlosky u. a. 2013 stufen sie als wenig nützlich ein, der Gewinn hält oft nicht an.
- Sätze wie „Das brauchst du im Urlaub“: Hinweise von außen auf den Nutzen können schwächere Lernende entmutigen (Canning & Harackiewicz); wirksam war, den Nutzen selbst aufzuschreiben (Hulleman & Harackiewicz 2009).
- Fortschrittsbalken schönrechnen (Villar u. a. 2013: Balken senken Abbrüche insgesamt nicht nachweisbar).
