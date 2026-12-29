/*
 * daje · Abgleich mit dem LehrplanPLUS (Build 55)
 *
 * Quelle: LehrplanPLUS Gymnasium, Fachlehrpläne Italienisch (3. Fremdsprache), Jahrgangsstufen 8, 9, 10, 11 und 12/13 (erhöhtes
 * Anforderungsniveau); Staatsinstitut für Schulqualität und Bildungsforschung München (ISB), abgerufen am 29.12.2026.
 * Jeder Punkt gibt einen Punkt des Lehrplans wieder (Wortlaut, wo nötig gekürzt). Dahinter stehen die Übungen in daje:
 *   'thema-id'    Grammatik- oder Lehrplanthema        'w:1:3'  Wortschatz, 1. Lernjahr, Lektion 3 (Anfang des Lektionsnamens)
 *   'verben'      Verbtrainer    'zahlen'  Zahlentrainer    'hoeren'  Hörverstehen    'k:id'  Wortschatzliste
 * Ein Punkt ohne Verweis hat in daje keine eigene Übung und wird auch so angezeigt. Nichts ergänzen, was dort nicht steht.
 * Die Etappen der sprachlichen Mittel folgen den Überschriften des Lehrplans (It8 1.2 Grammatik usw.), `g: 1` heißt Grammatikpunkt.
 * portal/tests/lehrplan55.e2e.cjs prüft, dass jeder Verweis existiert und jeder Grammatikpunkt Übungen hat.
 */
const LEHRPLAN = {
  1: {
    code: 'It8',
    klasse: '8',
    url: 'https://www.lehrplanplus.bayern.de/fachlehrplan/gymnasium/8/italienisch/3-fremdsprache',
    etappen: [
      {
        t: 'Benennen und beschreiben',
        z: 'Personen, Gegenstände, Orte und Sachverhalte benennen und in Grundzügen beschreiben',
        lb: '1.2 Grammatik',
        g: 1,
        p: [
          ['Artikel, bestimmt und unbestimmt', ['ecco1-artikel-sg', 'ecco1-articolo-indeterminativo']],
          ['Substantive im Singular und Plural, auch wichtige unregelmäßige Formen', ['ecco1-plurale', 'daje1-plurali-irregolari']],
          ['tutto + Artikel', ['ecco1-tutto']],
          ['Subjektpronomen', ['ecco1-soggetto']],
          ['Direkte Objektpronomen', ['ecco1-pronomi-diretti']],
          ['Indirekte und betonte Objektpronomen', ['ecco1-dare-dire-indiretto', 'ecco1-pronomi-indiretti-2']],
          ['Stellung der Pronomen bei Imperativ, Verneinung und Infinitiv', ['ecco1-posizione-pronomi', 'ecco1-imperativo-pronomi']],
          ['Adjektive', ['ecco1-aggettivi', 'ecco1-colori']],
          ['Adjektive verstärken: molto, poco, Verdopplung', ['ecco1-quantita', 'daje1-piano-piano']],
          ['molto, poco, troppo als Adverbien', ['ecco1-quantita']],
          ['Preposizioni articolate', ['ecco1-preposizioni-articolate']],
          ['Possessivbegleiter', ['ecco1-possessivi-1', 'ecco1-possessivi-2']],
          ['c’è / ci sono, auch im Kontrast zu è / sono', ['ecco1-ce-ci-sono']],
          ['questo und quello', ['ecco1-questo', 'ecco1-quello']],
          ['Relativsätze mit che', ['ecco1-che-relativo']]
        ]
      },
      {
        t: 'Miteinander reden',
        z: 'Mit anderen in Beziehung treten, Wünsche äußern, einfache Fragen stellen und beantworten',
        lb: '1.2 Grammatik',
        g: 1,
        p: [
          ['Imperativ: tu, voi und noi', ['ecco1-imperativo', 'ecco1-imperativo-noi']],
          ['Fragesätze: Fragewörter, Satzstellung', ['ecco1-domande']],
          ['Verneinung, auch doppelt mit niente, nessuno, mai', ['ecco1-non', 'ecco1-negazione-doppia']],
          ['Höfliche Anrede im Singular und Plural', ['ecco1-cortesia']]
        ]
      },
      {
        t: 'Erzählen und hervorheben',
        z: 'Handlungen, Abläufe und Gewohnheiten beschreiben, Erlebnisse der Reihe nach erzählen, Wünsche ausdrücken',
        lb: '1.2 Grammatik',
        g: 1,
        p: [
          ['Präsens: essere, stare, avere', ['ecco1-essere-stare', 'ecco1-avere']],
          ['Präsens: regelmäßige Verben', ['ecco1-are-presente', 'ecco1-ere-presente', 'ecco1-ire-andare', 'ecco1-isc-fare', 'verben']],
          ['Präsens: unregelmäßige Verben und Modalverben', ['ecco1-modali', 'ecco1-uscire-bere', 'ecco1-dare-dire-indiretto']],
          ['Reflexive Verben', ['ecco1-riflessivi']],
          ['stare + Gerund', ['ecco1-stare-gerundio']],
          ['Verallgemeinernde Aussagen mit si', ['ecco1-si-impersonale']],
          ['Direktes und indirektes Objekt, auch bei aiutare und telefonare', ['ecco1-oggetto-diretto-indiretto']],
          ['Passato prossimo mit avere und essere', ['ecco1-passato-prossimo-avere', 'ecco1-passato-prossimo-essere', 'ecco1-verbi-con-essere', 'ecco1-pp-modali', 'ecco1-gia-ancora']],
          ['Passato prossimo der reflexiven Verben', ['ecco1-passato-riflessivo']],
          ['Condizionale semplice: Formen und Gebrauch', ['ecco1-condizionale-regolare', 'ecco1-condizionale-vorrei']],
          ['Satzstellung: gewöhnlich und zur Betonung', ['daje1-in-primo-piano']]
        ]
      },
      {
        t: 'Wortschatz und Wendungen',
        z: 'Konkrete Alltagssituationen mit einem begrenzten Wortschatz bewältigen',
        lb: '1.2 Wortschatz',
        p: [
          ['Zahlen, Ordnungszahlen bis 10, Bruchzahlen', ['zahlen', 'daje-numeri']],
          ['Datum, Jahreszahlen, Uhrzeit', ['ecco1-data', 'ecco1-orario', 'zahlen']],
          ['Mengenangaben', ['ecco1-quantita-di', 'ecco1-qualche-alcuni']],
          ['Wichtige Präpositionen', ['ecco1-a-in']],
          ['tutto, molto, tanto, poco, troppo, ogni, qualcuno, qualcosa, alcuni', ['ecco1-quantita', 'ecco1-qualcuno-qualcosa', 'ecco1-qualche-alcuni']],
          ['ci und ne in häufigen Wendungen', ['ecco1-ci-ne-espressioni']],
          ['Vorlieben, Wünsche und Begründungen', ['ecco1-mi-piace', 'ecco1-quando-perche']],
          ['Wortbildung: -ino, -issimo', ['ecco1-alterati-ino', 'ecco1-superlativo-issimo']],
          ['Italienisch im Unterricht', ['w:1:Extra · In classe']]
        ]
      },
      {
        t: 'Aussprache',
        z: 'Verständlich sprechen und die Unterschiede zwischen Schreibung und Lautung kennen',
        lb: '1.2 Aussprache und Intonation',
        p: [
          ['Palatale, Doppelkonsonanten, Wortakzent', ['daje1-pronuncia']],
          ['Intonation, zum Beispiel in der Frage ohne Fragewort', []],
          ['Laut vorlesen', []]
        ]
      },
      {
        t: 'Alltag und Italien',
        z: 'Sich in den Themengebieten der Jahrgangsstufe verständigen',
        lb: '5 Themengebiete',
        p: [
          ['Feste und Bräuche', ['ecco1-feste']],
          ['Zuhause und Familie', ['w:1:2', 'w:1:5']],
          ['Einkaufen, Bar, Kleidung, Verkehrsmittel', ['w:1:6', 'w:1:1']],
          ['Freizeit, Sport, Musik, Ausflug und Strand', ['w:1:4', 'w:1:7']],
          ['Schulalltag', ['w:1:3']],
          ['Geographie Italiens', ['ecco1-geografia', 'w:1:Extra 1']],
          ['Eine Region, zum Beispiel die Toskana', ['w:1:Extra 3']],
          ['Rom: Sehenswürdigkeiten und Bauwerke', []],
          ['Dante, Leonardo, Galileo, Verdi', ['ecco1-personaggi', 'w:1:Extra 2']],
          ['Musik der Jugendlichen, erste cantautori', ['w:1:Extra 4']]
        ]
      },
      {
        t: 'Verstehen und mitteilen',
        z: 'Hören, lesen, sprechen, schreiben und zwischen den Sprachen vermitteln',
        lb: '1.1 Kommunikative Fertigkeiten',
        p: [
          ['Hör- und Hörsehverstehen', []],
          ['Leseverstehen', ['daje-lettura-a1', 'daje-testi-a2']],
          ['Schreiben', ['daje-scrivere-a1']],
          ['Sprachmittlung', ['ecco1-sprachmittlung']],
          ['Sprechen', []]
        ]
      }
    ]
  },
  2: {
    code: 'It9',
    klasse: '9',
    url: 'https://www.lehrplanplus.bayern.de/fachlehrplan/gymnasium/9/italienisch/3-fremdsprache',
    etappen: [
      {
        t: 'Beschreiben und vergleichen',
        z: 'Personen, Orte und Situationen auch in Einzelheiten beschreiben, vergleichen und bewerten',
        lb: '1.2 Grammatik',
        g: 1,
        p: [
          ['Adjektive: Steigerung und Vergleich', ['ecco2-comparativo', 'ecco2-superlativo-relativo', 'ecco2-superlativo-assoluto']],
          ['Stellung der Adjektive, bello und buono', ['ecco2-bello', 'ecco2-buono']],
          ['Adverbien: Bildung, Steigerung, Wendungen', ['ecco2-avverbi-formazione', 'ecco2-avverbi-confronto']],
          ['Mengenangaben: Teilungsartikel', ['ecco2-partitivo']],
          ['Demonstrativbegleiter quello', ['ecco2-quello']],
          ['Relativsätze: cui nach Präpositionen, quello che, chi', ['ecco2-cui', 'ecco2-quello-che', 'ecco2-chi-relativo', 'ecco2-relativi-ripasso']],
          ['Satzteile hervorheben', ['ecco2-messa-rilievo']]
        ]
      },
      {
        t: 'Bezüge herstellen',
        z: 'Über bereits Genanntes sprechen und Wiederholungen vermeiden',
        lb: '1.2 Grammatik',
        g: 1,
        p: [
          ['Adverbialpronomen ci und ne', ['ecco2-ci-ne']],
          ['Possessivpronomen', ['ecco2-possessivi-pronomi', 'ecco2-possessivi-tempo']]
        ]
      },
      {
        t: 'Meinungen, Wünsche, Pläne',
        z: 'Gedanken austauschen, Vorschläge, Vermutungen und Wünsche äußern, über Zukunftspläne sprechen',
        lb: '1.2 Grammatik',
        g: 1,
        p: [
          ['Imperativ der Höflichkeit', ['ecco2-cortesia']],
          ['Congiuntivo presente', ['ecco2-congiuntivo-presente', 'verben']],
          ['Congiuntivo passato', ['ecco2-congiuntivo-passato']],
          ['Futuro semplice, auch für Vermutungen', ['ecco2-futuro']],
          ['Weitere Möglichkeiten der Negation', ['ecco2-negazione-ripasso']],
          ['Infinitiv nach Verben und unpersönlichen Ausdrücken', ['ecco2-infinito-verbi']],
          ['Infinitivkonstruktionen nach per, senza, dopo', ['ecco2-infinito']]
        ]
      },
      {
        t: 'Erlebnisse erzählen',
        z: 'Handlungen und Erlebnisse anschaulich erzählen und einfache logische Bezüge herstellen',
        lb: '1.2 Grammatik',
        g: 1,
        p: [
          ['Passato prossimo: Angleichung des Partizips bei Objektpronomen', ['ecco2-participio-pronomi', 'ecco2-riflessivi-passato']],
          ['Imperfetto: Formen und Verwendung', ['ecco2-imperfetto']],
          ['Passato prossimo oder imperfetto', ['ecco2-passati-contrasto', 'ecco2-raccontare']],
          ['Indirekte Rede I: Hauptsatz in der Gegenwart', ['ecco2-discorso-indiretto-presente']],
          ['Zeitenfolge I, auch mit congiuntivo', ['ecco2-subordinate-indicativo', 'ecco2-sequenza-congiuntivo']]
        ]
      },
      {
        t: 'Wortschatz und Wendungen',
        z: 'Sich mit einem umfangreicheren Wortschatz im Alltag verständigen',
        lb: '1.2 Wortschatz',
        p: [
          ['Ordnungszahlen ab 11 und Kollektivzahlen', ['ecco2-ordinali', 'ecco2-numeri-collettivi', 'zahlen']],
          ['Die eigene Meinung vertreten, sich ins Gespräch einbringen', ['w:2:2', 'k:discussione']],
          ['Äußerungen logisch verknüpfen', ['ecco2-made-in-italy', 'daje-lettura-a2']],
          ['Wortbildung: -one, -etto, -accio, s-', ['ecco2-alterati-prefissi']],
          ['Wortbildung: -tore, -trice, -ione, -mento, -bile', ['ecco2-suffissi-mento-bile', 'ecco2-avverbi-formazione']]
        ]
      },
      {
        t: 'Italien entdecken',
        z: 'Sich in den Themengebieten der Jahrgangsstufe verständigen',
        lb: '5 Themengebiete',
        p: [
          ['Sagre und regionale Feste', ['ecco2-sagre']],
          ['Leben in der Stadt und auf dem Land', ['w:2:6']],
          ['Mahlzeiten, Restaurant, Reisen, Verkehrsmittel', ['w:2:5']],
          ['Freizeit mit Gleichaltrigen, auch im Internet', ['w:2:2']],
          ['Schulsystem', []],
          ['Gliederung Italiens: Regionen, Provinzen, Gemeinden', ['daje2-regioni']],
          ['Italien als Urlaubsland', ['daje2-vacanze']],
          ['Made in Italy', ['ecco2-made-in-italy']],
          ['Bedeutende Naturwissenschaftlerinnen und Naturwissenschaftler', ['ecco2-scienziate']],
          ['Unterhaltungsmusik, Festival di Sanremo', ['ecco2-sanremo', 'w:2:Extra 2']],
          ['Vom Lateinischen zum Italienischen', ['ecco2-latino-italiano']]
        ]
      },
      {
        t: 'Verstehen und mitteilen',
        z: 'Hören, lesen, sprechen, schreiben und zwischen den Sprachen vermitteln',
        lb: '1.1 Kommunikative Fertigkeiten',
        p: [
          ['Hör- und Hörsehverstehen', []],
          ['Leseverstehen', ['daje-lettura-a2']],
          ['Schreiben', ['daje-scrivere-a2', 'ecco2-raccontare']],
          ['Sprachmittlung', ['ecco2-sprachmittlung']],
          ['Sprechen', []]
        ]
      }
    ]
  },
  3: {
    code: 'It10',
    klasse: '10',
    url: 'https://www.lehrplanplus.bayern.de/fachlehrplan/gymnasium/10/italienisch/3-fremdsprache',
    etappen: [
      {
        t: 'Beschreiben und Bezüge herstellen',
        z: 'Personen, Orte und Sachverhalte beschreiben, zueinander in Beziehung setzen, Wiederholungen vermeiden',
        lb: '1.2 Grammatik',
        g: 1,
        p: [
          ['Passiv mit essere und venire', ['ecco3-passivo']],
          ['Pronomi doppi', ['ecco3-pronomi-combinati']],
          ['farcela, cavarsela, prendersela, andarsene …', ['ecco3-verbi-pronominali']]
        ]
      },
      {
        t: 'Meinung, Vermutung, Hypothese',
        z: 'Meinungen, Vermutungen und Hypothesen ausdrücken',
        lb: '1.2 Grammatik',
        g: 1,
        p: [
          ['Condizionale composto', ['ecco3-condizionale-composto']],
          ['Congiuntivo imperfetto', ['ecco3-congiuntivo-imperfetto', 'verben']],
          ['Periodo ipotetico', ['ecco3-ipotetico-realta', 'ecco3-ipotetico-presente', 'ecco3-ipotetico-passato']],
          ['Konjunktiv bei Meinung und Zweifel, nach Konjunktionen', ['ecco3-subordinate-congiuntivo', 'ecco3-congiuntivo-passato-ripasso']]
        ]
      },
      {
        t: 'Über Vergangenes berichten',
        z: 'Über Vergangenes berichten und erzählen',
        lb: '1.2 Grammatik',
        g: 1,
        p: [
          ['Trapassato prossimo, Indikativ und Konjunktiv', ['ecco3-trapassato', 'ecco3-congiuntivo-trapassato']],
          ['Indirekte Rede II: Hauptsatz in der Vergangenheit', ['ecco3-indiretto-passato']],
          ['Zeitenfolge II, auch mit congiuntivo', ['ecco3-sequenza-tempi', 'ecco3-tempo']]
        ]
      },
      {
        t: 'Wortschatz und Aussprache',
        z: 'Sich mit einem weitgehend differenzierten Wortschatz situationsgerecht verständigen',
        lb: '1.2 Wortschatz, Aussprache und Intonation',
        p: [
          ['Wortbildungsmuster wie stra- und -oso', ['daje3-stra-oso', 'ecco3-formazione-parole']],
          ['Sprachmaterial aus dem Zusammenhang erschließen', ['daje3-lessico-contesto']],
          ['Meinung differenziert vertreten, Äußerungen strukturieren', ['k:discussione', 'daje3-coesione-dialoghi']],
          ['Texte analysieren: grundlegende Ausdrücke', ['k:analisi']],
          ['Raddoppiamento fonosintattico', ['daje3-raddoppiamento']],
          ['Intonation, zum Beispiel Freude oder Ärger', []]
        ]
      },
      {
        t: 'Italien verstehen',
        z: 'Sich in den Themengebieten der Jahrgangsstufe verständigen',
        lb: '5 Themengebiete',
        p: [
          ['Feste: Carnevale di Venezia und Palio di Siena', ['daje3-carnevale', 'ecco3-leseverstehen', 'w:3:1']],
          ['Ehrenamt, Mediennutzung, Rolle des Sports', ['w:3:3', 'ecco3-sprachmittlung']],
          ['Volksglaube und superstizione', ['ecco3-credenze']],
          ['Nord und Süd', ['ecco3-nordsud', 'w:3:4']],
          ['Natur: Leben mit dem Meer, Erdbeben', ['ecco3-terremoto']],
          ['Die Medici und Florenz', ['ecco3-medici']],
          ['Ein Jugendroman in Auszügen', ['ecco3-romanzo']],
          ['Regionale Varietäten und ihre Bedeutung im Alltag', ['daje3-dialetti']]
        ]
      },
      {
        t: 'Verstehen und mitteilen',
        z: 'Hören, lesen, sprechen, schreiben und zwischen den Sprachen vermitteln',
        lb: '1.1 und 3 Text- und Medienkompetenzen',
        p: [
          ['Hör- und Hörsehverstehen', ['hoeren']],
          ['Leseverstehen', ['ecco3-leseverstehen', 'daje3-lettura-argomentazione']],
          ['Diagramme und Statistiken', ['ecco3-statistiche', 'k:grafico']],
          ['Schreiben', ['ecco3-narrazione']],
          ['Sprachmittlung', ['ecco3-sprachmittlung', 'k:mediazione']],
          ['Sprechen', []]
        ]
      }
    ]
  },
  4: {
    code: 'It11',
    klasse: '11',
    url: 'https://www.lehrplanplus.bayern.de/fachlehrplan/gymnasium/11/italienisch/3-fremdsprache',
    etappen: [
      {
        t: 'Abläufe und Bezüge darstellen',
        z: 'Anspruchsvolle Texte verstehen, zeitliche Abläufe und logische Bezüge darstellen',
        lb: '1.2 Grammatik',
        g: 1,
        p: [
          ['Passato remoto (verstehen)', ['it11-remoto']],
          ['Futuro anteriore', ['it11-futuro-anteriore']],
          ['Passiv mit andare', ['it11-passivo-andare']],
          ['si impersonale mit Adjektiv, si in zusammengesetzten Zeiten (verstehen)', ['it11-si']],
          ['lasciare und fare + Infinitiv', ['it11-causativi']],
          ['Reflexive Verben im Vergleich mit dem Deutschen', ['it11-riflessivi']]
        ]
      },
      {
        t: 'Fokus und Stil',
        z: 'Den Fokus lenken, stilistisch unterscheiden und Wiederholungen vermeiden',
        lb: '1.2 Grammatik',
        g: 1,
        p: [
          ['Relativsatz mit il / la cui, il che', ['it11-relativi']],
          ['Satzfokussierung, zum Beispiel messa in rilievo', ['it11-focalizzazione']],
          ['Gerund und Partizipien zur Verkürzung von Nebensätzen', ['it11-implicite']]
        ]
      },
      {
        t: 'Wortschatz und Aussprache',
        z: 'Sich mit einem überwiegend differenzierten Wortschatz verständigen',
        lb: '1.2 Wortschatz, Aussprache und Intonation',
        p: [
          ['Wortbildungsmuster und Umschreibungen', ['it11-lessico']],
          ['Meinung vertreten und Äußerungen strukturieren', ['it11-coesione', 'k:discussione']],
          ['Ausdrücke zur Analyse von Texten', ['k:analisi']],
          ['Intonation, zum Beispiel Überraschung oder Entrüstung', []]
        ]
      },
      {
        t: 'Gesellschaft und Kultur',
        z: 'Sich in den Themengebieten der Jahrgangsstufe verständigen',
        lb: '5 Themengebiete',
        p: [
          ['Gesellschaft: organisierte Kriminalität, Nachhaltigkeit, Digitalisierung', ['it11-societa', 'k:legalita']],
          ['Made in Italy, Arbeitswelt und Studium', ['it11-made-italy', 'k:lavoro']],
          ['Leben in einer größeren italienischen Stadt', ['it11-citta', 'k:citta']],
          ['Risorgimento: erster Einblick', ['it11-risorgimento']],
          ['Commedia dell’Arte', ['it11-arte', 'it11-leseverstehen']],
          ['Ein Roman in Auszügen und ausgewählte Filmszenen', []],
          ['Gesprochene und geschriebene Sprache', []],
          ['Kulturelle Identität: Film, Musik und Bildende Kunst', ['it11-arte']]
        ]
      },
      {
        t: 'Verstehen und mitteilen',
        z: 'Hören, lesen, sprechen, schreiben und zwischen den Sprachen vermitteln',
        lb: '1.1 und 3 Text- und Medienkompetenzen',
        p: [
          ['Hör- und Hörsehverstehen', ['hoeren']],
          ['Leseverstehen', ['it11-leseverstehen', 'it11-lettura', 'it11-riferimenti']],
          ['Schreiben', ['it11-scrittura', 'k:riassunto']],
          ['Sprachmittlung', ['it11-sprachmittlung', 'k:mediazione']],
          ['Sprechen', ['k:referat']]
        ]
      }
    ]
  },
  5: {
    code: 'It12/13',
    klasse: '12/13',
    ea: 1,
    url: 'https://www.lehrplanplus.bayern.de/fachlehrplan/gymnasium/12/italienisch/erhoeht',
    etappen: [
      {
        t: 'Grammatik und Wortschatz',
        z: 'Ein gefestigtes Repertoire an Strukturen und einen erweiterten Wortschatz flexibel nutzen',
        lb: '1.2 Verfügen über sprachliche Mittel',
        g: 1,
        p: [
          ['Gefestigtes Repertoire grammatikalischer Strukturen', ['it12-grammatica', 'it13-grammatica']],
          ['Proposizioni implicite', ['it11-implicite']],
          ['Passato remoto', ['it12-remoto-prod', 'it13-remoto-prod']],
          ['Indicativo oder congiuntivo in Relativ-, Vergleichs- und Hauptsätzen', ['it12-modi-frase']],
          ['Congiuntivo nach chiunque, qualunque, dovunque', ['it13-indefiniti-congiuntivo']],
          ['Thematischer Wortschatz und Register', ['it12-lessico', 'it13-lessico']]
        ]
      },
      {
        t: 'Schreiben und argumentieren',
        z: 'Auch komplexere Texte planen, verfassen und sich mit Positionen auseinandersetzen',
        lb: '1.1 Schreiben',
        p: [
          ['Zu literarischen und nicht-literarischen Texten schreiben', ['it12-scrittura', 'it13-scrittura', 'k:operatori']],
          ['Sich mit Positionen auseinandersetzen', ['it12-argomentare', 'it13-argomentare']],
          ['Zusammenfassen und analysieren', ['k:riassunto', 'k:analisi']]
        ]
      },
      {
        t: 'Verstehen, sprechen, vermitteln',
        z: 'Anspruchsvolle Texte erschließen, überzeugend vortragen und Inhalte adressatengerecht übertragen',
        lb: '1.1 Kommunikative Fertigkeiten',
        p: [
          ['Hör- und Hörsehverstehen', ['hoeren']],
          ['Leseverstehen', ['it12-leseverstehen', 'it13-leseverstehen']],
          ['Sprechen: Kurzreferat und Diskussion', ['it13-kolloquium', 'k:referat', 'k:discussione']],
          ['Sprachmittlung: Deutsch → Italienisch', ['it12-sprachmittlung', 'it13-sprachmittlung', 'k:mediazione']]
        ]
      },
      {
        t: 'Italien in Geschichte und Gegenwart',
        z: 'Sich in den Themengebieten der Jahrgangsstufen 12 und 13 verständigen',
        lb: '5 Themengebiete',
        p: [
          ['Migration von, nach und in Italien', ['it13-leseverstehen']],
          ['Autonome Regionen, zum Beispiel Südtirol', ['it12-leseverstehen']],
          ['Nachhaltigkeit, Tourismus', ['it13-scrittura', 'it13-kolloquium']],
          ['Politische Institutionen und Verwaltung', ['daje12-istituzioni']],
          ['Kirche und Staat', ['daje12-istituzioni']],
          ['Risorgimento und Nationalstaat', ['it11-risorgimento']],
          ['Das 20. und 21. Jahrhundert', ['it13-scrittura']],
          ['Wissenschaft und Technik', ['it12-scienza']],
          ['Bau- und Kunstgeschichte, kulturelles Erbe', ['it13-kolloquium']],
          ['Medienlandschaft in Italien', ['it12-media', 'it13-kolloquium']],
          ['Italien und Deutschland', ['it13-sprachmittlung']]
        ]
      },
      {
        t: 'Literatur, Film und Musik',
        z: 'Sich bewusst mit italienischer Literatur, Sprache und Kultur auseinandersetzen',
        lb: '5 Themengebiete',
        p: [
          ['Kurzgeschichten des 19. bis 21. Jahrhunderts', ['it12-scrittura', 'it13-scrittura']],
          ['Tre Corone und Lyrik', []],
          ['Roman und Drama', []],
          ['Film, Musik und Kino als Spiegel ihrer Zeit', []]
        ]
      }
    ]
  }
};
