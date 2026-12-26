# Quellen und Lizenzen der Texte in daje

## Lizenzprüfung echte Texte (Sprachmittlung, Leseverstehen) – 23.12.2026

Frage der Inhaberin: Dürfen wir die Artikel verwenden, oder müssen wir die Autorinnen und Autoren erst fragen?
Ergebnis: Eine Anfrage ist nicht nötig, solange die Lizenzbedingungen eingehalten werden. Beide Quellen erteilen die
Nutzungserlaubnis vorab und für alle (offene Lizenz).

| Quelle | Lizenz (Primärquelle geprüft) | Bedingungen | in daje umgesetzt |
|---|---|---|---|
| de./it.wikipedia.org | CC BY-SA 4.0 – „Texte dürfen auch für kommerzielle Zwecke verwendet werden und sie dürfen verändert werden. Es müssen die Autoren genannt werden und der Text und jede daraus abgeleitete Form muss ebenfalls wieder unter derselben Lizenz stehen.“ (de.wikipedia.org, Wikipedia:Weiternutzung; Autorennennung per Link auf die Versionsgeschichte ist dort ausdrücklich vorgesehen) | Namensnennung (Link auf Versionsgeschichte), Lizenzname + Link, Änderungen kennzeichnen, Weitergabe des (gekürzten) Textes unter CC BY-SA 4.0 | Zitat mit fester Version (oldid), Link zur Versionsgeschichte, Lizenz + Link, „gekürzt ([…])“, Satz „Der Lesetext in diesem Paket steht unter derselben Lizenz“ |
| cultura.gov.it (Ministero della Cultura) | Note legali: „Salvo diversa indicazione, tutti i contenuti pubblicati su questo sito sono soggetti alla licenza Creative Commons – Attribuzione – versione 3.0 … possibile riprodurre, distribuire, trasmettere e adattare liberamente … a condizione che venga citata la fonte.“ Ausgenommen: Bilder, Logos, Marken. Die verwendeten Seiten tragen nur „© MiC“, keinen abweichenden Hinweis. | Quelle nennen, Lizenz + Link, Änderungen kennzeichnen | Zitat mit Seite, Stand, Abrufdatum, Lizenz + Link, „gekürzt ([…])“; nur Text, keine Bilder |

Sichtbarkeit geprüft (Skript, 23.12.2026): Die vollständige Quellenangabe steht in der App unter „Quelle und Hinweise“
jeder Übung und auf dem gedruckten Arbeitsblatt (PDF).
Nicht verwendet: bpb.de (Texte meist CC BY-NC-ND → keine Kürzung erlaubt; Lexikon ohne CC-Hinweis), de.wikinews.org (nur datierte Meldungen).
Regel für neue Texte: nur Quellen mit ausdrücklicher offener Lizenz (CC BY / CC BY-SA / CC0), die Bearbeitung erlaubt; Lizenzseite
lesen und hier eintragen; „ND“ (keine Bearbeitung) nur ungekürzt; „NC“ nur nach Rücksprache. Sonst: Rechteinhaber anfragen.

## Bearbeitete Texte und eigene Übungstexte (Build 13, 23.12.2026)

Entscheidung der Inhaberin: Echte Texte dürfen für die Übung angepasst werden. Umsetzung:
- **Zitierform:** „Text nach: Voce „…“. In: Wikipedia, l’enciclopedia libera (it.wikipedia.org), Bearbeitungsstand …, Version …: <oldid-Link>“, Autorinnen und Autoren über die Versionsgeschichte, Art der Änderung („gekürzt“ = wörtliche Auszüge, „bearbeitet“ = vereinfacht/umgestellt/umgeschrieben), Lizenz CC BY-SA 4.0 mit Link. Der bearbeitete Lesetext steht unter derselben Lizenz (BY-SA bleibt BY-SA). Lesetitel endet auf „(nach Wikipedia, bearbeitet)“.
- **Keine neuen Domains:** Build 13 nutzt nur it.wikipedia.org (Lizenz oben geprüft). Die früheren „Sachangaben“ aus ESA/Crusca-Seiten in b1b2-086/-087/-182/-189 sind durch bearbeitete Wikipedia-Texte ersetzt.
- **Eigene Übungstexte:** Lesetexte ohne fremde Textquelle tragen `reading.origin: "own"` und zeigen für Lernende und Lehrkräfte „Übungstext (eigener Text)“ (Lesekarte, Lehrkraft-Liste, Text-Blatt, Druck). Ein Test (`content.test.cjs`) verlangt: jeder Lesetext hat entweder eine freigegebene Textquelle mit Lizenz-Link und „gekürzt/bearbeitet“ oder ist als eigener Text gekennzeichnet.
- **In Build 13 ersetzt (26 Pakete, IDs unverändert):** g-daje-b1b2-014, 067, 068, 086, 087, 091, 107, 109, 113, 119, 122, 127, 131, 133, 138, 139, 150, 162, 173, 175, 176, 182, 187, 189, 196, 198 – Quellartikel: Angeli del fango, Alluvione di Firenze del 1966, Inquinamento luminoso, Neologismo, Accademia della Crusca, Giovanni Dondi dell’Orologio, Fra Mauro, Corriere dei Piccoli, Fratelli Alinari, Telerilevamento, Tuta, Thayaht, Opificio delle pietre dure, Compiti a casa, Barriera architettonica, Ostello della gioventù, Sentiero Italia, Zibaldone di pensieri, Sorelle Fontana (genaue Version je Paket in `sources`).


## Neue Texte Kl. 10/11 (Build 16, 24.12.2026)

Neue Domain: **it.wikivoyage.org** – Lizenz wie Wikipedia (Wikimedia Foundation): CC BY-SA 4.0. Geprüft am 24.12.2026 im Seitenfuß der
verwendeten Version (Lizenzlink creativecommons.org/licenses/by-sa/4.0). Bedingungen und Umsetzung wie bei Wikipedia: Autorennennung über die
Versionsgeschichte, fester Versionslink (oldid), Kennzeichnung „gekürzt/bearbeitet“, bearbeiteter Text unter derselben Lizenz.
Alle anderen Texte stammen aus de./it.wikipedia.org (Lizenz oben geprüft); jede Version per Seitenaufruf abgerufen, oldid und Lizenzlink im Seitenfuß festgehalten.

| Paket(e) | Quelle (feste Version) | Lizenz | Art der Nutzung |
|---|---|---|---|
| g-ecco3-sprachmittlung-m3 | de.wikipedia „Freiwilliges Soziales Jahr“, oldid 273324296 | CC BY-SA 4.0 | wörtliche Auszüge, gekürzt; Aufzählung als Fließtext |
| g-ecco3-sprachmittlung-m4 | de.wikipedia „Maibaum“, oldid 267386336 | CC BY-SA 4.0 | wörtliche Auszüge, gekürzt |
| g-ecco3-credenze-m1, -s1 | it.wikipedia „Eptacaidecafobia“, oldid 150323315, und „Corno portafortuna“, oldid 146218573 | CC BY-SA 4.0 | bearbeitet (Auswahl, vereinfacht, zusammengeführt) |
| g-ecco3-medici-m1 | it.wikipedia „Lorenzo de’ Medici“, oldid 153762462; Verse der „Canzona di Bacco“ (gemeinfrei) | CC BY-SA 4.0 | bearbeitet (passato prossimo, vereinfacht) |
| g-ecco3-medici-m2, -s1 | it.wikivoyage „Firenze“, oldid 949916 | CC BY-SA 4.0 | Auszüge, gekürzt, leicht bearbeitet |
| g-it11-risorgimento-m1, -s1 | it.wikipedia „Spedizione dei Mille“, oldid 153927931 | CC BY-SA 4.0 | bearbeitet (Auswahl, vereinfacht, passato remoto beibehalten) |
| g-it11-made-italy-m1 | it.wikipedia „Formazione scuola-lavoro“, oldid 153942855 | CC BY-SA 4.0 | bearbeitet |
| g-it11-citta-m1, -s1 | it.wikipedia „Iperturismo“, oldid 153000686 | CC BY-SA 4.0 | bearbeitet; Zahlen unverändert übernommen |
| g-ecco3-trapassato-s4 (Tagebuch) | it.wikipedia „Angeli del fango“, oldid 149805635 (Text wie b1b2-068) | CC BY-SA 4.0 | bearbeitet (Build 13) |
| g-it11-arte-s1 (canovaccio) | it.wikipedia „Commedia dell’arte“, oldid 153400491 (Text wie it11-leseverstehen-m1) | CC BY-SA 4.0 | wörtliche Auszüge, gekürzt |

Geprüft, aber nicht verwendet: it.wikipedia „Malocchio“ (Stand Dezember 2026 sprachlich schwach, teils maschinell übersetzt wirkend), „Terremoto del Friuli del 1976“ (abgerufen, oldid 153949421, für eine spätere Runde).
Fiktion ist gekennzeichnet: Tagebuch eines „Angelo del fango“, „Intervista immaginaria“ mit Garibaldi, Bewerbungsanzeigen und Personen der Bewerbungsaufgaben.

## Build 16 · Abitur Kl. 12/13: neue Quellen (24.12.2026)

Neu sind gemeinfreie Literatur (it.wikisource.org) und amtliche Texte. Wikipedia-Artikel wie oben (CC BY-SA 4.0, fester Link mit `oldid`, Autoren über die Versionsgeschichte).

| Quelle | Rechtslage (geprüft) | verwendet in |
|---|---|---|
| Giovanni Verga, „Rosso Malpelo“ (Vita dei campi, Ausgabe 1881), it.wikisource.org Version 3769336 | gemeinfrei: Verga † 1922 (mehr als 70 Jahre). Wikisource-Seite: „Il testo è disponibile secondo la licenza Creative Commons Attribuzione-Condividi allo stesso modo“ (gilt für die Transkription; der Text selbst ist frei) | g-it12-scrittura-s2 (Teil B, wörtlicher Anfang), g-it12-remoto-prod-l3, g-it13-remoto-prod-m2 (Sätze bearbeitet) |
| Luigi Pirandello, „Ciàula scopre la Luna“ (1912; Novelle per un anno VIII, Bemporad 1925), it.wikisource.org Version 3797042 | gemeinfrei: Pirandello † 1936. Wikisource-Seite CC BY-SA 3.0/4.0 (Transkription) | g-it13-scrittura-s2 (Teil B, wörtlicher Schluss, eA), g-it13-remoto-prod-l3, -s2 (bearbeitet) |
| Edmondo De Amicis, „Sull’Oceano“ (1889), Kap. „L’imbarco degli emigranti“, it.wikisource.org Version 3828448 | gemeinfrei: De Amicis † 1908. Wikisource-Seite CC BY-SA 3.0/4.0 (Transkription) | g-it13-scrittura-s3 (Teil B, gekürzt) |
| Costituzione della Repubblica Italiana, Art. 3, 9, 21 (it.wikisource.org Version 3969143) | amtliches Werk: Art. 5 Legge 22 aprile 1941, n. 633 – „Le disposizioni di questa legge non si applicano ai testi degli atti ufficiali dello Stato e delle amministrazioni pubbliche, sia italiane che straniere.“ | g-it13-kolloquium-m1, -m2, -m3 |
| it.wikipedia „Televisione in Italia“ (Version 152717041), „Sputnik 1“ (148130566), „Telerilevamento“ (148813852) | CC BY-SA 4.0 (wie oben) | g-it12-scrittura-s1; Sachangaben b1b2-142/-169/-170/-171 (ersetzen die nicht mehr abrufbare Seite „ESA Kids“) |
| de.wikipedia „Deutschlandticket“ (Version 272278953), „Mülltrennung“ (272396628) | CC BY-SA 4.0 (wie oben) | g-it12-sprachmittlung-s4, g-it13-sprachmittlung-s3 (DE→IT) |

Bearbeitung: Literatur im Teil B wörtlich (Schreibweise der Ausgabe, z. B. „perchè“, „bujo“), Auszüge mit […]; Worterklärungen
(„Annotazioni“) und die „Premessa“ zu Pirandello sind eigene Zusammenstellung und als solche benannt. Für Grammatikübungen
(passato remoto) sind Sätze „nach“ Verga/Pirandello gekürzt und vereinfacht („bearbeitet“). Bei „Iperturismo“ drei Tippfehler des
Originals berichtigt (in der Zitierzeile genannt). Nicht verwendet: Liedtexte (z. B. „Fischia il vento“ – Rechtelage der Melodie und
Bearbeitungen unklar), it.wikinews (nur datierte Meldungen).

## Build 17 · Korrektur nach der Nachprüfung (24.12.2026)

| Quelle | Lizenz | verwendet in | Art der Nutzung |
|---|---|---|---|
| it.wikipedia „Turismo responsabile“ (Weiterleitung von „Turismo sostenibile“), Version 152742592 (Stand 3. Oktober 2026): https://it.wikipedia.org/w/index.php?title=Turismo_responsabile&oldid=152742592 | CC BY-SA 4.0 | g-it13-scrittura-s1 (Teil B: Einleitung, „Storia“, „Descrizione“), g-it13-kolloquium-m4 (Abschnitt „I principi generali“) | wörtliche Auszüge, gekürzt ([…]); Fettdruck und Einzelnachweise entfernt; ein Formfehler berichtigt („al Mondo“ → „al mondo“); die beiden Pakete nutzen **verschiedene** Abschnitte. Sätze mit „senza fonte“ nicht übernommen. |

- **N17-10:** „Iperturismo“ (oldid 153000686) steht nur noch in Kl. 11 (g-it11-citta-m1, -s1). Bisher auch in g-it13-scrittura-s1 (Teil B) und g-it13-kolloquium-m4 – wer Kl. 11 bearbeitet hatte, kannte den Teil-B-Text schon. Beide Kl.-13-Pakete jetzt mit „Turismo responsabile“ (siehe Tabelle); IDs unverändert.
- **N17-09:** it.wikipedia „Televisione in Italia“ (152717041): Formfehler der Quelle „permetterono“ → „permisero“ berichtigt, in der Zitierzeile vermerkt.
- **N17-23:** de.wikipedia „Deutschlandticket“ (272278953): „ÖVPN“ → „ÖPNV“; die seltene Konjunktiv-II-Form „führen“ (zu fahren) durch „fahren“ ersetzt; in der Zitierzeile vermerkt.


## Build 18 · Pflichtthemen Kl. 10/11 und Textersatz (24.12.2026)

Alle Wikipedia-Texte: it.wikipedia, CC BY-SA 4.0, fester Link mit `oldid` (abgerufen am 24.12.2026), Autorinnen und Autoren über
die Versionsgeschichte; der bearbeitete Lesetext steht unter derselben Lizenz. Bearbeitung: Auswahl, gekürzt, einfachere Sätze,
Apostrophe typografisch; die genaue Auswahl steht in der Zitierzeile jedes Pakets. Aufgaben, Lösungen, Erklärungen, Worthilfen und
„Parole utili“: eigene (daje).

| Quelle | Rechtslage (geprüft) | verwendet in |
|---|---|---|
| „Terremoto del Friuli del 1976“, Version 153949421 (Stand 23.12.2026) | CC BY-SA 4.0. Abschnitte mit „[senza fonte]“ (US-Hilfe, österreichisches Heer) **nicht** verwendet | g-ecco3-terremoto-m1/-m2/-s1; g-daje-202-156 (ins Präsens gesetzt als Ausgangstext für die Umformung) |
| „Mezzogiorno (Italia)“ 153251741, „Questione meridionale“ 153941477, „Lombardia“ 153862101, „Calabria“ 153954128 | CC BY-SA 4.0. Zahlen wie in der Quelle (ISTAT/Eurostat laut Wikipedia), mit Jahr bzw. Stichtag; PIL pro capite der Lombardei nicht verwendet (Beleg in der Quelle unsicher) | g-ecco3-nordsud-m1, -s1 |
| Edmondo De Amicis, „Cuore“ (1886), „Il primo giorno di scuola“, it.wikisource.org (Ausgabe 1889), Version 3681334 | gemeinfrei: De Amicis † 1908. Wikisource-Transkription CC BY-SA | g-ecco3-romanzo-m1, -m2 (gekürzt, Auslassungen mit […] markiert, Dialogstriche durch «» ersetzt, wenige veraltete Formen modernisiert – Liste in der Zitierzeile; Build 19: Halbsatz „e piccolo, che pareva un nostro compagno …“ und „serve“ wieder eingesetzt) |
| „Giovanni Falcone“ 153850209, „Paolo Borsellino“ 153631714 | CC BY-SA 4.0 | g-it11-societa-m1, -s1; g-daje-b1b2-196 (Puzzle) |
| „Libera. Associazioni, nomi e numeri contro le mafie“ 150807886 | CC BY-SA 4.0 | g-it11-societa-m2; g-daje-b1b2-152, -135 |
| „Nuovo Cinema Paradiso“ 153223867 | CC BY-SA 4.0. Nur die Handlung bis zur Abreise nach Rom; keine Filmausschnitte, keine Dialoge, kein Bild | g-it11-arte-s2 (Blog-Rezension), g-daje-b1b2-138 |
| Themenwortschatz `it-glossario-legalita`, `-citta`, `-lavoro` | Beispielsätze wörtlich aus den bearbeiteten Lesetexten der Kl.-11-Pakete (Quellen wie dort: Falcone/Borsellino/Libera, „Iperturismo“, „Formazione scuola-lavoro“); Wortauswahl und Erklärungen eigene | Wortschatz, Themenliste „Themenwortschatz Oberstufe“ |

Sprachmittlung Kl. 10 (`g-ecco3-sprachmittlung-m1/-m2`, cultura.gov.it): Worthilfen am Textende sind eigene Zusammenstellung und in
der Zitierzeile so benannt; der Ausgangstext ist unverändert. Nicht verwendet: „Vespa (motoveicolo)“ (Seite existiert nicht).

## Build 18 · Lehrplanthemen Kl. 8/9 (24.12.2026)

Alle Texte von it.wikipedia (CC BY-SA 4.0, fester Link mit `oldid`, Autorinnen und Autoren über die Versionsgeschichte), abgerufen am 24.12.2026 mit
User-Agent „daje-lizenzpruefung/1.0 (Bildungs-App)“. **Bearbeitung:** für die Übung vereinfacht (Auswahl, kürzere Sätze, nur Zeiten des Jahrgangs:
Kl. 8 presente/passato prossimo, Kl. 9 zusätzlich imperfetto/futuro, kein congiuntivo imperfetto); Fakten unverändert; Zitierzeile „Nach Wikipedia
bearbeitet für die Übung (vereinfacht, daje)“; Lesetexte unter derselben Lizenz. Fragen, Muster und Prüflisten: eigene (daje).

| Paket(e) | Quelle | Lizenz | Art der Nutzung |
|---|---|---|---|
| g-ecco1-feste-m1, -s1 | it.wikipedia „Befana“, oldid 153873742; „Ferragosto“, oldid 153600305 | CC BY-SA 4.0 | bearbeitet; „feriae Augusti“ als verbreitete Annahme („Secondo molti“), weil die Quelle die Herleitung als nicht belegt bezeichnet |
| g-ecco1-geografia-m1, -s1 | it.wikipedia „Geografia dell’Italia“, oldid 153304491; „Appennini“, oldid 153602173 | CC BY-SA 4.0 | bearbeitet; Monte Bianco 4810,90 m → „circa 4810 metri“ |
| g-ecco1-personaggi-m1, -m2, -s1 | it.wikipedia „Dante Alighieri“, oldid 153961096; „Leonardo da Vinci“, oldid 153861852; „Galileo Galilei“, oldid 153723213; „Giuseppe Verdi“, oldid 153926241 | CC BY-SA 4.0 | bearbeitet (passato prossimo); Jupitermonde ohne Jahr (Fernrohr 1609, Entdeckung 1610) |
| g-ecco2-sagre-m1, -s1 | it.wikipedia „Sagra (festa)“, oldid 151822423 | CC BY-SA 4.0 | bearbeitet (-m2: Chat ohne Lesetext, eigene Übungssätze) |
| g-ecco2-made-in-italy-m1, -s1 | it.wikipedia „Made in Italy“, oldid 153912327 | CC BY-SA 4.0 | bearbeitet; Rankings (Statista/KPMG) nicht übernommen |
| g-ecco2-scienziate-m1, -m2, -s1 | it.wikipedia „Rita Levi-Montalcini“, oldid 153727981; „Margherita Hack“, oldid 153923879 | CC BY-SA 4.0 | bearbeitet; Interview im Paket -s1 als „Intervista immaginata“ gekennzeichnet |
| g-ecco2-sanremo-m1, -s1 | it.wikipedia „Festival di Sanremo“, oldid 153927233 | CC BY-SA 4.0 | bearbeitet; **keine Liedtexte**, nur Titel („Grazie dei fiori“) und Fakten zum Festival (Geschichte, Abstimmung) |
| g-ecco2-latino-italiano-m1, -s1 | it.wikipedia „Lingua italiana“, oldid 153320436 | CC BY-SA 4.0 | bearbeitet; Placito capuano (960) und Inschrift der Commodilla-Katakombe wörtlich wie in der Voce (gemeinfrei); nur die dort belegten Etymologien (causa → cosa/causa, vitium → vezzo/vizio) |

Nicht verwendet: it.wiktionary (vom Netz der Arbeitsumgebung nicht erreichbar) – deshalb keine weiteren Wortpaare wie *aqua → acqua*;
Liedtexte (Inhaberregel); sanremo.rai.it (Rechte unklar).

## Build 20 · Hörverstehen aus offen lizenzierten Quellen – Machbarkeit (24.12.2026, **nicht umgesetzt**)

Geprüft am 24.12.2026 (nur Hosts, die im Netz der Arbeitsumgebung erlaubt sind; nichts umgangen):

| Quelle | Lizenzaussage (wörtlich, URL) | Medien | Ergebnis |
|---|---|---|---|
| www.governo.it | https://www.governo.it/it/note-legali: „Salvo ove diversamente indicato, i contenuti pubblicati sul presente sito (testi, immagini, fotografie, video, ecc.) sono messi a disposizione con licenza CC-BY 3.0, il cui testo integrale è disponibile al seguente indirizzo: http://creativecommons.org/licenses/by/3.0/it/legalcode“ | **Videos** (Pressekonferenzen, Reden, Comunicazioni im Parlament): nur als YouTube-Einbettung (`youtube-nocookie.com`, im Netz gesperrt; App-seitig Drittanbieter-Anfrage). Auf diesen Medienseiten steht abweichend: „Immagini messe a disposizione con licenza CC-BY-NC-SA 3.0 IT“ (= „diversamente indicato“). **Audio**: nur Radiospots der „Campagne di comunicazione“ als MP3 auf www.governo.it (`/sites/governo.it/files/…mp3`, rund 60 Stück, je ≈ 30 s). | Nicht verwendbar: Videos nicht erreichbar und NC-SA; Radiospots ohne veröffentlichten Spot-Text (Seite beschreibt nur die Kampagne), mit durchgehendem Musikbett (ffmpeg silencedetect: keine Pause > 0,4 s unter −40 dB), teils mit Schauspielern/Moderatoren (z. B. Nancy Brilli, Carlo Conti), produziert von den jeweiligen Ministerien/Agenturen – Rechte an Musik und Stimmen nicht ausdrücklich geklärt; 30 s sind für Abitur Teil A (mehrminütige Texte) zu kurz. |
| www.senato.it | https://www.senato.it/guida-al-sito/avviso-legale: CC-BY 3.0 IT, aber „garantendo l'integrità degli elementi riprodotti“ und „È fatto divieto di modificare le informazioni testuali, come anche gli elementi multimediali“ | Video auf webtv.senato.it (im Netz nicht erlaubt) | Nicht verwendbar: Kürzen verboten, Medien nicht erreichbar. |
| www.camera.it | Avviso legale liegt auf comunicazione.camera.it (im Netz gesperrt) – Lizenz nicht prüfbar | Video auf webtv.camera.it (gesperrt) | Nicht verwendbar. |

Folge: keine Hörpakete gebaut, keine Medien ins Repo aufgenommen.

## Build 21 · Oberstufe Kl. 12/13: echte Texte statt eigener Texte, neue Abitur-Aufgaben (24.12.2026)

Abgerufen am 24.12.2026 (it.wikipedia/it.wikisource über `index.php?action=raw|render|info`; die API antwortete mit HTTP 429). Wikipedia-Texte:
CC BY-SA 4.0, fester Link mit `oldid`, Autorinnen und Autoren über die Versionsgeschichte, Lesetexte unter derselben Lizenz. Wikisource-Texte:
gemeinfrei (Autor mehr als 70 Jahre tot). Aufgaben, Muster, Prüflisten, Premesse und Annotazioni: eigene (daje).

| Paket(e) | Quelle | Lizenz | Art der Nutzung |
|---|---|---|---|
| g-daje-b1b2-097, -128 | it.wikisource „Vita dei campi (1881)/Cavalleria rusticana“, Version 3861426 (Qualität 100 %, nach „Vita dei campi.djvu“) | gemeinfrei (Giovanni Verga † 1922) | wörtlich, Anfang der Novelle bis „… quando passava.“; Schreibweise 1881 (nè, chè, s’imbattè); -128 als Lückentext (Infinitiv statt Verbform) |
| g-daje-b1b2-169 | it.wikipedia „Vostok 1“, oldid 147326667 (21.10.2025), Abschnitt „Missione“ | CC BY-SA 4.0 | wörtlich, gekürzt; Lückentext |
| g-daje-b1b2-171 | it.wikipedia „Sputnik 1“, oldid 148130566 (22.11.2025), Einleitung | CC BY-SA 4.0 | wörtlich, gekürzt; Lückentext |
| g-daje-b1b2-182 | it.wikipedia „Itanglese“, oldid 152791016 (06.10.2026), Einleitung und „Manifestazioni del fenomeno“ | CC BY-SA 4.0 | wörtliche Auszüge, gekürzt; zwei Tabellen als Listen (Auswahl der Zeilen); ersetzt den Neologismo-Text (Doppelung mit Kl. 10, b1b2-086/087) |
| g-it12-leseverstehen-s2 | it.wikipedia „Alpi italiane“, oldid 153476193 (21.11.2026), und „Monte Bianco“, oldid 153614342 (30.11.2026), Abschnitt „Altezza“ | CC BY-SA 4.0 | wörtlich, gekürzt; Quelle A nennt 4.810 m ohne Jahr, Quelle B die Messreihe 1986–2025 (zuletzt 4.807,3 m, Dez. 2025) und 4.792 m Fels; „Dicembre“ → „dicembre“ |
| g-it13-scrittura-s4 | it.wikisource „Italia - 30 maggio 1924, Discorso alla Camera dei Deputati di denuncia di brogli elettorali“, Version 3710903 | gemeinfrei (Giacomo Matteotti † 1924) | ausgewählte Stellen, wörtlich, gekürzt; Tippfehler „dei mio“ → „del mio“; **Wikisource-Qualitätsstufe 50 %, keine Druckvorlage genannt** – vor Freigabe mit einer gedruckten Ausgabe (Atti parlamentari) abgleichen |
| g-it13-scrittura-s4 (Premessa) | it.wikipedia „Giacomo Matteotti“, oldid 153761914 (10.12.2026) | CC BY-SA 4.0 | nur Sachangaben (Daten), in eigenen Worten |

Nicht verwendet: ISPRA-Daten und Kommentar zu Art. 9 Cost. (Lizenz/Text nicht geprüft, aus Zeitgründen zurückgestellt); Anmerkungen der
Wikisource-Bearbeiter zur Matteotti-Rede.

## Build 21 · Hören mit Link auf echte Videobotschaften (24.12.2026, **umgesetzt**)

Inhaberregel: nur echte Audios/Videos, die wir verwenden dürfen, nur verlinken; nichts Generiertes. Deshalb werden die Videos **nicht** eingebettet oder kopiert (die NC-SA-Frage der Medienseiten aus Build 20 stellt sich beim reinen Link nicht). Verwendet wird nur der **Text** der Seiten: laut https://www.governo.it/it/note-legali CC BY 3.0 IT („Salvo ove diversamente indicato …“); auf den fünf Artikelseiten steht kein abweichender Hinweis (geprüft 24.12.2026, keine Angabe „NC“, „diversamente“ o. Ä. im Seitenquelltext). daje zitiert daraus nur unveränderte Belegsätze in den Lösungen, mit Quellenangabe und Lizenz in `sources`. Jede Seite enthält den Player (YouTube, Kanal Palazzo Chigi) und den Wortlaut der Botschaft.

| Paket | Seite (Datum) | Wörter Wortlaut | Länge (geschätzt) |
|---|---|---|---|
| it-b1-gov-colletta-alimentare | https://www.governo.it/it/articolo/giornata-nazionale-della-colletta-alimentare-videomessaggio-del-presidente-meloni/33112 (13.11.2026) | 196 | ≈ 1,5 min |
| it-b1-gov-corri-libera | https://www.governo.it/it/articolo/corri-libera-uniti-contro-la-violenza-sulle-donne-il-videomessaggio-del-presidente-meloni (14.11.2026) | 188 | ≈ 1,5 min |
| it-b1-gov-cucina-unesco | https://www.governo.it/it/articolo/unesco-la-cucina-italiana-patrimonio-dellumanit-videomessaggio-del-presidente-meloni/30541 (10.12.2025) | 299 | ≈ 2–2,5 min |
| it-b2-gov-italofonia | https://www.governo.it/it/articolo/comunit-dell-italofonia-videomessaggio-del-presidente-meloni/30333 (18.11.2025) | 419 | ≈ 3–3,5 min |
| it-b2-gov-norcia-basilica | https://www.governo.it/it/articolo/riapertura-della-basilica-di-san-benedetto-norcia-il-videomessaggio-del-presidente-meloni (31.10.2025) | 266 | ≈ 2–2,5 min |

Nicht geprüft (YouTube im Arbeitsnetz gesperrt): Videolänge und ob die gesprochene Fassung wörtlich dem veröffentlichten Text entspricht → `reviewStatus: 'unchecked'`, Hinweis in `reviewNotes`. Der Wortlaut liegt für den Belegtest in `portal/tests/fixtures/governo-wortlaut.json` (nicht ausgeliefert).

## Build 22 · Korrektur Oberstufe Kl. 11–13 nach der Nachprüfung von Build 21 (24.12.2026)

Abgerufen am 24.12.2026. storia.camera.it ist ab Build 22 freigegeben (User-Agent „daje-lizenzpruefung/1.0 (Bildungs-App)“).
it.wikipedia antwortete in dieser Runde mit HTTP 429; der Itanglese-Text (102) stammt aus dem in der Nachprüfung am selben Tag
abgerufenen Wikitext von oldid 152791016 (dieselbe Version wie 182), it.wikisource war erreichbar (Seite 132 von „Vita dei campi.djvu“ gegengeprüft).

| Paket(e) | Quelle | Lizenz | Art der Nutzung |
|---|---|---|---|
| g-daje-b1b2-102 | it.wikipedia „Itanglese“, oldid 152791016 (06.10.2026), **nur Abschnitt „Dibattito“** | CC BY-SA 4.0 | wörtliche Auszüge, gekürzt ([…]); Lückentext (Infinitiv statt Verbform); Aufzählung als Gedankenstriche, “…”/"…" → «…»; nach der letzten Kürzung „secondo“ → „Secondo“ und Satz nach „ambiti“ beendet. Ersetzt den eigenen Crusca-Text (Doppelung mit b1b2-161, Kl. 11). Keine Überschneidung mit 182 (Einleitung, „Manifestazioni del fenomeno“) |
| g-daje-b1b2-128 | it.wikisource „Vita dei campi (1881)/Cavalleria rusticana“, Version 3861426 | gemeinfrei (Giovanni Verga † 1922) | Fortsetzung der Novelle (S. 131–133) von „Di faccia a compare Alfio …“ bis „… non parlava d’altro.“, wörtlich, ungekürzt; Lückentext; beginnt kurz nach dem Auszug in 097 (097 endet mit „… quando passava.“; dazwischen nur „— Voglio fargliela … borbottava.“), keine Überschneidung |
| g-it13-scrittura-s4 | **Atti parlamentari, Camera dei deputati, Legislatura XXVII, 1ª sessione, Discussioni, tornata di venerdì 30 maggio 1924, S. 57–60 und 64**, Scan https://storia.camera.it/regno/lavori/leg27/sed004.pdf | gemeinfrei (amtliches Werk / Autor † 1924) | ausgewählte Stellen, wörtlich, gekürzt ([…]); **Wort für Wort am Scan abgeglichen**; Schreibweise und Zeichensetzung des Protokolls (perchè, poichè, sè, contradditorio, „ha dimostrato, di“); Zwischenrufe wie im Protokoll; neu der zusammenhängende Abschnitt „A rinforzare tale proposito …“ bis „… anche se ad esso il consenso mancasse.“ |
| g-it13-scrittura-s4 (Vergleich) | it.wikisource, Version 3710903 | gemeinfrei | nur noch zweitrangig genannt: weicht vom Protokoll ab (Kommas „o, per meglio dire,“ / „a priori che,“ / „possano esporre, in contraddittorio“ / „veramente, rovinate“, „dico:“ statt „dico;“, „governo“ statt „Governo“, „perché/poiché/sé“) und lässt „Molto danno avevano fatto le dominazioni straniere.“ ohne Kennzeichnung aus |
| g-it13-scrittura-s4 (Premessa) | it.wikipedia „Giacomo Matteotti“, oldid 153761914 (10.12.2026) | CC BY-SA 4.0 | **nach Wikipedia bearbeitet**: ein Satz teilweise wörtlich übernommen, gekürzt (statt „in eigenen Worten“); Kennzeichnung im Text „Premessa (da Wikipedia, adattata)“ |

Sonst nur Typografie: In den italienischen Lesetitel-Zusätzen der Kl. 11–13 „(nach Wikipedia, bearbeitet)“ → „(da Wikipedia, adattato)“,
„(Wikipedia, gekürzt)“ → „(da Wikipedia, ridotto)“, „(gekürzt)“ → „(testo ridotto)“ (Quellenzeilen unverändert deutsch). In Kl. 11 deutsche/gerade
Anführungszeichen in italienischen Feldern → «…» (auch in den Lesetexten „Commedia dell’arte“, „Valle dei Templi“, „Siti UNESCO“; Zitierzeilen
nennen jetzt „Apostrophe und Anführungszeichen («…») typografisch vereinheitlicht“).

## Build 23 · Rest Oberstufe und Kl. 8–10: Itanglese-Abgleich, Texte nur in einer Klasse, zwei neue Oberstufen-Aufgaben (24.12.2026)

Abgerufen am 24.12.2026 mit User-Agent „daje-lizenzpruefung/1.0 (Bildungs-App)“, Wikitext über `action=raw&oldid=…` (die API antwortete
mit HTTP 429 und wurde nicht weiter benutzt), Wikisource über `action=render&oldid=…`. Der Wortlaut der genutzten Abschnitte liegt zum Abgleich
in `portal/tests/fixtures/rest23-quellen.json` (Test `rest23.test.cjs` prüft jedes Stück der Lesetexte und jede Lücke dagegen).

| Paket(e) | Quelle | Lizenz | Art der Nutzung |
|---|---|---|---|
| g-daje-b1b2-102 | it.wikipedia „Itanglese“, oldid 152791016 (06.10.2026), Abschnitt „Dibattito“ | CC BY-SA 4.0 | **Wort für Wort neu abgeglichen:** eine Abweichung – der Text endete mit einem selbst gesetzten Satzende („Secondo la sua tesi … in sempre più ambiti.“), im Original geht der Satz weiter; jetzt „[…] secondo la sua tesi … in sempre più ambiti […].“; „...“ → „…“ in der Quellenzeile genannt |
| g-daje-b1b2-182 | dieselbe Version, Einleitung und „Manifestazioni del fenomeno“ | CC BY-SA 4.0 | Wort für Wort abgeglichen, Fließtext ohne Abweichung; Tabellenzeile bootare ist gekürzt („to boot“, „avviare (il sistema operativo)“) – jetzt in der Quellenzeile genannt |
| g-daje-b1b2-177 (Kl. 13) | it.wikipedia „Ora legale“, oldid 153686525 (05.12.2026): Einleitung, „Vantaggi e svantaggi“, „Adozione dell’ora legale › Europa“ | CC BY-SA 4.0 | ersetzt den eigenen Text (Irene/Samuele, stand auch in Kl. 12: 184/190); wörtliche Auszüge, gekürzt ([…]), Tabelle und Sätze mit Vorlagen-Zahlen ({{M|…}}) weggelassen; Auftrag (zwei Positionen vergleichen, Lösung, Risiko, Prüfung) und Muster eigen, nur Zahlen aus dem Text |
| g-daje-b1b2-170 (Kl. 11) | it.wikipedia „San Marco 1“, oldid 149819997 (16.03.2026): Einleitung, Anfang von „Storia“ | CC BY-SA 4.0 | ersetzt den eigenen Sputnik-Text (Sputnik steht echt in Kl. 12, 171); Präpositionen des Originals als Lücken, je zwei eigene Ablenker; Build 25: „L’Italia è così diventato“ (Angleichungsfehler des Originals) → „diventata“, in der Quellenzeile als „Concordanza corretta“ genannt |
| g-daje-b1b2-089 (Kl. 10) | it.wikisource „Le avventure di Pinocchio/Capitolo 1“, Version 3720659 (riletto e controllato) | gemeinfrei (Carlo Collodi † 1890) | ersetzt den eigenen Brief „Una settimana senza programma“; Anfang von Kap. I bis „… una gamba di tavolino. —“ wörtlich als Musterlösung, im Lesetext Satzzeichen entfernt und kleingeschrieben |
| g-it13-lessico-s5 (Kl. 13) | Costituzione della Repubblica Italiana, Art. 9 (Fassung L. cost. 1/2022), Wikisource Version 3969143 – **dieselbe Quelle wie it13-kolloquium** | amtliches Werk (Art. 5 L. 633/1941) | Wortlaut unverändert; Kommentar-Auftrag (B.3) und Muster eigen |
| g-it12-lessico-s2 (Kl. 12) | ISPRA, „Rifiuti urbani: nel 2024 + 2,3% di produzione rispetto al 2023. L’Italia differenzia di più, il sud accelera“, Dezember 2025 (laut Seitenadresse …/2025/12/…; ein Tagesdatum nennt die Seite nicht), https://www.isprambiente.gov.it/it/archivio/notizie-e-novita-normative/notizie-ispra/2025/12/rifiuti-urbani-nel-2024 | **CC BY 4.0** – auf https://www.isprambiente.gov.it/it/note-legali geprüft: „Salvo ove diversamente indicato, i dati pubblicati sul presente sito sono messi a disposizione con licenza CC-BY 4.0“, Inhalte frei weiterverwendbar mit Quellenangabe und Adresse | wörtliche Auszüge, gekürzt ([…]); Leerzeichen vor Satzzeichen (Linkreste) entfernt; **kein Bild/keine Grafik übernommen** (das Foto der Seite stammt nicht von ISPRA), die Zahlen stehen als Text und in der Tabelle der Aufgabe; Datenjahr 2024 genannt |

Sonst nur Typografie (Build 23, Kl. 8–10): italienische Lesetitel-Zusätze wie in Kl. 11–13 seit Build 22 – „(nach Wikipedia, bearbeitet)“ →
„(da Wikipedia, adattato)“, „(nach Wikivoyage, bearbeitet)“ → „(da Wikivoyage, adattato)“, „(Wikipedia, gekürzt)“ → „(da Wikipedia, ridotto)“,
„(gekürzt)“ → „(testo ridotto)“, „(gekürzt, leicht bearbeitet)“ → „(testo ridotto e leggermente adattato)“. Deutsche Texte (Sprachmittlung DE → IT)
behalten ihre deutschen Titel; die Quellenzeilen bleiben deutsch.

## Build 24 · Texte nur in einer Klasse: Pakete der OFFEN-Liste mit echtem Text (24.12.2026)

Abgerufen am 24.12.2026 über die normale Artikelansicht (`/wiki/…`, Versionsnummer aus `wgRevisionId`; die API antwortete mit HTTP 429).
Die Pakete behalten ID, Aufgabentyp und Grammatikschwerpunkt; statt des eigenen Übungstextes, der auch in einer anderen Klasse stand,
steht jetzt ein wörtlicher, gekürzter Auszug ([…]). Der Wortlaut der genutzten Abschnitte liegt in `portal/tests/fixtures/rest24-quellen.json`
(Test `rest23.test.cjs`, Abschnitt 6, prüft jedes Textstück, jede Lücke, jede Korrektur und die Zitate in den Erklärungen).

| Paket | Quelle | Lizenz | Art der Nutzung |
|---|---|---|---|
| b1b2-081 (Kl. 10) | it.wikipedia „Europeana“, oldid 148646036 (26.12.2025): Einleitung, „Storia“, „Progetti correlati“ | CC BY-SA 4.0 | ersetzt den eigenen Europeana-Text (stand auch in Kl. 11/12: 111, 159); Wortkasten mit Wörtern des Originals, zwei eigene Zusatzwörter |
| b1b2-163 (Kl. 12) | it.wikipedia „Sondaggio d’opinione“, oldid 146925412 (26.09.2025): Einleitung, „Teoria“, „Il campione“, „La presentazione delle domande“ | CC BY-SA 4.0 | ersetzt den eigenen Istat-Text (stand auch in Kl. 11: 158); Wortkasten, zwei eigene Zusatzwörter |
| b1b2-202 (Kl. 11) | it.wikipedia „Podcasting“, oldid 153676083 (04.12.2026): Abschnitt „Storia“ | CC BY-SA 4.0 | ersetzt die eigene Mail (stand auch in Kl. 10: 101); acht eigene Fehler beim Partizip eingesetzt, Lösungen = Formen des Originals |
| b1b2-111 (Kl. 11) | it.wikipedia „Licenze Creative Commons“, oldid 153609119 (30.11.2026): Einleitung, „Le licenze“, „Combinazioni“ | CC BY-SA 4.0 | ersetzt den eigenen Europeana-Text (stand auch in Kl. 10/12: 081, 159); Verbindungswörter des Originals im Wortkasten, zwei eigene Zusatzwörter; gleichwertige Verbindungswörter zählen |
| b1b2-185 (Kl. 11) | it.wikipedia „Modellismo ferroviario“, oldid 153480949 (21.11.2026): Einleitung, „Dal trenino elettrico al modellismo“, „Scale e scartamenti“ | CC BY-SA 4.0 | ersetzt den eigenen Text „Il plastico in viaggio“ (stand auch in Kl. 10: 011, 039); Wortkasten mit Wörtern des Originals (Wortarten), zwei eigene Zusatzwörter |
| b1b2-161 (Kl. 11) | it.wikipedia „Dizionario“, oldid 153317177 (11.11.2026): „Tipologie“ (dizionari etimologici, di neologismi), „Forestierismi, neologismi, regionalismi“ | CC BY-SA 4.0 | ersetzt den eigenen Text „Chi decide se una parola esiste?“ (stand auch in Kl. 10: 074, 082); Wortkasten, zwei eigene Zusatzwörter |
| b1b2-083 (Kl. 10) | it.wikisource „Cuore (1889)/Ottobre/Una disgrazia“, Version 3681340 | gemeinfrei (Edmondo De Amicis † 1908) | ersetzt den eigenen Text „Il sentiero interrotto“ (stand auch in Kl. 11: 103, 116); zehn wörtliche Abschnitte zum Ordnen, ohne sprachliche Änderungen (alte Formen in der Aufgabe erklärt) |
| b1b2-160 (Kl. 11) | it.wikipedia „Museo egizio (Torino)“, oldid 153514022 (24.11.2026): Einleitung, „Storia“ | CC BY-SA 4.0 | ersetzt den eigenen Text „La scatola senza etichetta“ (stand auch in Kl. 10: 001, 002, 064, 079); Verbformen des Originals als Lücken, Angaben in Klammern eigen |
| b1b2-136 (Kl. 11) | it.wikipedia „Raccolta differenziata“, oldid 152670092 (29.09.2026): Einleitung, „Necessità della raccolta differenziata“, „I colori dei cassonetti“ | CC BY-SA 4.0 | ersetzt den eigenen Text „Se potessimo scegliere: sei proposte“ (stand auch in Kl. 10: 056, 066, 069, 070); Verbindungswörter des Originals im Wortkasten, gleichwertige zählen, zwei eigene Zusatzwörter |
| b1b2-099 (Kl. 10) | it.wikipedia „Grembiule“, oldid 152670069 (29.09.2026): Einleitung, Anfang von „Storia“ | CC BY-SA 4.0 | ersetzt den eigenen Text „Il vestito che racconta un mestiere“ (stand auch in Kl. 11: 117, 181, 188); Präpositionen des Originals als Lücken |
| b1b2-120 (Kl. 11) | it.wikipedia „Orto botanico di Padova“, oldid 153441301 (19.11.2026): Einleitung, „Storia“ | CC BY-SA 4.0 | ersetzt den eigenen Text „Il giardino dietro la mensa“ (stand auch in Kl. 10: 052, 063); Artikel des Originals als Lücken |
| b1b2-146 (Kl. 11) | it.wikivoyage „Matera“, Version 922917 (19.04.2026): Einleitung, „Cenni storici“ | CC BY-SA 4.0 | ersetzt den eigenen Brief „Una settimana senza programma“ (stand auch in Kl. 10: 023, 026); Artikel und Präpositionen des Originals als Lücken, Angaben in Klammern eigen |
| b1b2-112 (Kl. 11) | it.wikipedia „Bebe Vio“, oldid 153955456 (23.12.2026): Einleitung, „Biografia“, Anfang „Scherma paralimpica“ | CC BY-SA 4.0 | ersetzt den eigenen Text „Un colloquio diverso“ (stand auch in Kl. 10: 055, 058, 059, 060, 071); Verbformen (passato prossimo) des Originals als Lücken, Infinitive in Klammern eigen |
| b1b2-195 (Kl. 12) | it.wikipedia „Ponte di Rialto“, oldid 152410314 (10.09.2026): Einleitung, „Storia“ | CC BY-SA 4.0 | ersetzt den eigenen Venedig-Text „Una visita che comincia con una domanda“ (stand auch in Kl. 10: 093, 096); Auswahl-Lückentext, Lösung = Wort des Originals, je zwei eigene Ablenker; Build 41: Numerusfehler des Originals berichtigt («i sestieri» → «il sestiere di San Marco», im Vermerk genannt), sachlich falsche Ufer-Angabe durch […] ausgelassen |
| b1b2-038 (Kl. 10) | it.wikisource „Cuore (1889)/Dicembre/Una palla di neve“, Version 3681250 (Seite beginnt mit „e proprio in quel punto“) | gemeinfrei (Edmondo De Amicis † 1908) | ersetzt die eigenen Dialoge „Due accordi da chiarire“ (standen auch in Kl. 11: 137, 140, 157); zehn wörtliche Abschnitte zum Ordnen, alte Formen in der Aufgabe erklärt |
| b1b2-143 (Kl. 11) | it.wikisource „Cuore (1889)/Novembre/Il mio compagno Coretti“, Version 3681323 (Anfang) | gemeinfrei (Edmondo De Amicis † 1908) | ersetzt die eigenen Briefe „Due lettere sulla biblioteca del sabato“ (standen auch in Kl. 10: 029, 046, 047); Artikel und Pronomen des Originals als Lücken, Angaben in Klammern eigen |
| b1b2-149 (Kl. 11) | dieselbe Version (Mitte: der Kaffee für die Mutter) | gemeinfrei | ersetzt den eigenen Text „Due modi di abitare“ (stand auch in Kl. 10: 075, 095); Pronomen des Originals als Lücken; Anwendungssätze (Aufgabe 2) eigene Umformungen nach dem Text |
| b1b2-106 (Kl. 11) | it.wikipedia „Pane di Altamura“, oldid 151100564 (12.06.2026): Einleitung, „Storia“ | CC BY-SA 4.0 | ersetzt den eigenen Text „Il forno nelle fotografie“ (stand auch in Kl. 10: 040); Passiv- und Partizipformen des Originals als Lücken, Angaben in Klammern und Anwendungssätze eigen |
| b1b2-192 (Kl. 11) | it.wikipedia „Imposta di soggiorno“, oldid 153947316 (23.12.2026): Einleitung, „Storia“, Anfang „Disciplina normativa“ | CC BY-SA 4.0 | ersetzt den eigenen Text „Una mostra fatta di voci“ (stand auch in Kl. 10: 042); sechs eigene Fehler beim Partizip eingesetzt, Lösungen = Formen des Originals |
| 202-148 (Kl. 9) | it.wikinews „Auguri dallo spazio“, oldid 908837 (Nachricht vom 31.12.2010) | CC BY 4.0 | ersetzt den eigenen Pantheon-Text (stand auch in Kl. 8: 076); Futurformen des Originals als Lücken; Umformungen (Aufgabe 2) eigene nach Sätzen der Nachricht |

## Build 25 · Korrekturen nach der Nachprüfung (24.12.2026)

Keine neuen Quellen. Änderungen an der Wiedergabe: 177 enthält wieder den Satz zu Terna (Original, oldid 153686525) vor der Zahl
„600 milioni di kilowattora“, damit sie als italienische Zahl erkennbar ist; fehlende Auslassungszeichen «[…]» ergänzt (081, 099, 083
Abschnitt J); 170 „diventata“ (siehe oben); 102/182 Link zur Versionsgeschichte nur einmal; 146 Datum der Version; ISPRA ohne Tagesdatum.
Wikisource (Cuore 3681340, 3681250, 3681323; Pinocchio 3720659) am 24.12.2026 über `index.php?oldid=…&action=render` live abgerufen
(API weiter HTTP 429) und mit `portal/tests/fixtures/rest2{3,4}-quellen.json` verglichen: alle Satzstücke gleich; Abweichungen nur durch
Seitenmarken („6 modifica]“) und bei Pinocchio eine Bildunterschrift mitten im Satz der Wikisource-Seite.

## Build 26 · Kl. 8 ↔ 9: die letzten 14 Doppeltextpaare aufgelöst (25.12.2026)

Abgerufen am 25.12.2026 mit User-Agent „daje-lizenzpruefung/1.0 (Bildungs-App)“: Versionsnummer aus der Artikelansicht (`wgRevisionId`),
Wikitext über `index.php?title=…&oldid=…&action=raw`, Datum der Version über `action=info`. Anders als in Build 24 (wörtliche Auszüge)
sind die Texte wie in Build 18 **für Kl. 8/9 vereinfacht** (Auswahl, kürzere Sätze, Kl. 8 nur presente/passato prossimo, Kl. 9 dazu
imperfetto); Fakten, Zahlen und Namen unverändert. Zitierzeile „Nach Wikipedia bearbeitet für die Übung (vereinfacht, daje)“; bearbeitete
Texte unter derselben Lizenz. Lücken, Zusatzwörter, Worthilfen, Aufgaben und Erklärungen: eigene (daje). Klartext der genutzten Abschnitte:
`portal/tests/fixtures/offen26-quellen.json` (Test `offen26.test.cjs` prüft jede Zahl und jeden Namen der Texte dagegen).

| Paket | Quelle | Lizenz | Art der Nutzung |
|---|---|---|---|
| 202-084, 202-121 (Kl. 8) | it.wikipedia „Capsula del tempo“, oldid 151101014 (12.06.2026): Einleitung, „Storia“, „Caratteristiche“, „Le prime capsule“ | CC BY-SA 4.0 | ersetzt den eigenen Text „La scatola ritrovata“ (stand auch in Kl. 9: 134, 177); passato prossimo; 084 Formen bestimmen (zwei Präsensformen zum Vergleich), 121 Formen einsetzen; „negli Stati Uniti“ nur zu Boston (aus der Voce: „la più antica capsula del tempo conosciuta negli Stati Uniti“); Normandie wie in der Voce „nel cimitero americano“ (Build 27: „in Francia“ und die Landesangabe zu Atlanta entfernt) |
| 202-018 (Kl. 8) | it.wikipedia „Biblioteca Salaborsa“, oldid 151904474 (04.08.2026), und „Sala Borsa“, oldid 153786691 (12.12.2026) | CC BY-SA 4.0 | ersetzt den eigenen Brief aus Bologna (stand auch in Kl. 9: 164); Adjektive als Lücken (Angleichung, Stellung), zwei eigene Zusatzwörter |
| 202-041 (Kl. 8) | it.wikipedia „Bottega“, oldid 147983311 (17.11.2025): Einleitung, „Evoluzione storica“, „Italia“ | CC BY-SA 4.0 | ersetzt den eigenen Text „Dal disegno alla bottega“ über eine erfundene Handwerkerin (stand auch in Kl. 9: 192); Nomen als Lücken (Einzahl/Mehrzahl), zwei eigene Zusatzwörter; „GDO“ als „i supermercati“ vereinfacht |
| 202-181 (Kl. 8), Aufgabe 1 | it.wikipedia „Cartapesta“, oldid 153933622 (22.12.2026): Einleitung, „Realizzazione“, „Storia“ | CC BY-SA 4.0 | ersetzt den eigenen Text über ein Papierlabor (stand auch in Kl. 9: 189); Adjektive als Lücken, zwei eigene Zusatzwörter; Aufgabe 2 (Einzelsätze) unverändert |
| 202-167 (Kl. 8) | it.wikipedia „Steve Wozniak“, oldid 150343069 (24.04.2026): „Biografia“, „Fondazione di Apple“, „Declino in Apple“ | CC BY-SA 4.0 | ersetzt den eigenen Text „Due compagni, un progetto“ (stand auch in Kl. 9: 137, 145, 168); Funktionswörter (Pronomen, Konnektoren) als Lücken, zwei eigene Zusatzwörter; die „blue box“ der Voce ist bewusst weggelassen |
| 202-109 (Kl. 9) | it.wikipedia „Piedibus“, oldid 151063880 (09.06.2026): Einleitung, „Storia“, „Caratteristiche“, „Finalità“, „Nome“ | CC BY-SA 4.0 | ersetzt die eigene Nachricht „Il messaggio della responsabile“ (steht weiter in Kl. 8: 110, 111, 116); zehn eigene Leseaufgaben, IDs wie bisher |
| 202-166 (Kl. 8) | – | eigen | kein Lesetext mehr: zehn kurze eigene Situationen im Kulturzentrum (Modalverben, venire, sapere) statt des Dialogs, der auch in Kl. 9 stand (081, 187); kein echter Dialog im Kl.-8-Profil gefunden |

## Build 45 · Zahl im Maxiprocesso, Datierung Fra Mauro, Sprachfehler Europeana (26.12.2026)

Keine neuen Textquellen; geändert ist die Wiedergabe, jeweils mit Vermerk in der Zitierzeile (Lizenz unverändert CC BY-SA 4.0).

| Paket | Änderung | Grund (abgerufen am 26.12.2026) |
|---|---|---|
| g-it11-societa-m1, -s1, g-daje-b1b2-196, it-glossario-legalita | „360 condanne“ → „più di 300 condanne“ | it.wikipedia zum Urteil vom 16.12.1987: „Giovanni Falcone“ (oldid 153850209) 360, „Maxiprocesso di Palermo“ 346 (dazu 114 assolti), „Paolo Borsellino“ 342; das Urteil selbst nicht ausgezählt |
| g-daje-b1b2-091 | „tra il 1445 e il 1446“ → „verso il 1450“ | Voce „Fra Mauro“ widerspricht sich (Bildunterschrift „1450 ca.“, Register von 1448); Voce „Mappamondo di Fra Mauro“: „databile attorno al 1450“ |
| g-daje-b1b2-081 | „alla metà dicembre“ → „a metà dicembre“ | Sprachfehler des Originals (Test `rest23`, `BERICHTIGT`) |
