'use strict';
// Owner-private working catalogue.
const LISTENING_REVIEW_SEEDS = [
  {
    format: 'theis-learning-package',
    schemaVersion: '1.0',
    kind: 'listening',
    id: 'it-a2-hobby-interviste',
    title: 'Le attività dei ragazzi',
    language: 'it',
    level: 'A2',
    description: 'Brevi risposte sulle attività del tempo libero e sui loro vantaggi.',
    topics: ['vita quotidiana', 'tempo libero'],
    cover: 'wave',
    estimatedMinutes: 5,
    media: {
      type: 'youtube',
      videoId: 'DRzHA4LuFC0'
    },
    transcriptPublic: false,
    reviewStatus: 'unchecked',
    sources: [
      {
        kind: 'external',
        citation:
          'Video auf YouTube (Kanal und Originaltitel noch nicht ermittelt).',
        url: 'https://www.youtube.com/watch?v=DRzHA4LuFC0',
        rights: 'needs_review'
      }
    ],
    reviewNotes: [
      'Redaktioneller Entwurf. Nicht am Audio geprüft. Transkript, Aufgabenlösungen, Zeitmarken, Medienlänge und Sprecherwechsel vor Freigabe überprüfen.',
      'GER A2 ist eine redaktionell noch zu prüfende Einschätzung. estimatedMinutes ist geschätzte Übungsdauer, keine gemessene Videolänge.',
      'Nutzungsrechte von Video und Transkript sowie Originalanbieter und Einbettbarkeit offen. needs_review verhindert die lokale Freigabe.',
      'Ausschnitt 00:58–01:20 laut Transkript.'
    ],
    questions: [
      {
        id: 'q1',
        type: 'single_choice',
        prompt: 'Quale argomento viene affrontato nelle risposte?',
        options: [
          {
            id: 'a',
            text: 'I programmi per le vacanze.'
          },
          {
            id: 'b',
            text: 'Gli hobby e i loro vantaggi.'
          },
          {
            id: 'c',
            text: 'Le regole della scuola.'
          }
        ],
        correctOptionId: 'b',
        explanation:
          'Es geht um Freizeitaktivitäten, wie viel Zeit sie kosten und was sie bringen.'
      },
      {
        id: 'q2',
        type: 'short_answer',
        prompt: 'Quante ore alla settimana vengono dedicate al judo?',
        acceptedAnswers: [
          'tre',
          '3',
          'tre ore',
          '3 ore',
          'tre ore alla settimana',
          '3 ore alla settimana',
          'tre ore a settimana',
          '3 ore a settimana',
          'più o meno 3 ore',
          'più o meno tre ore',
          'circa 3 ore',
          'circa tre ore',
          'più o meno 3',
          'circa 3'
        ],
        modelAnswer: 'tre',
        explanation:
          'Etwa drei Stunden pro Woche. Die Zahl reicht als Antwort.'
      },
      {
        id: 'q3',
        type: 'true_false',
        prompt: 'Secondo una delle persone intervistate, il teatro aiuta a superare una paura.',
        answer: true,
        explanation:
          'Theater hilft gegen die Angst, sich vor anderen zu zeigen.'
      },
      {
        type: 'short_answer',
        prompt: 'Quante ore alla settimana vengono dedicate al teatro?',
        acceptedAnswers: [
          'due',
          '2',
          'due ore',
          '2 ore',
          'due ore alla settimana',
          '2 ore alla settimana',
          'due ore a settimana',
          '2 ore a settimana'
        ],
        modelAnswer: 'due',
        explanation:
          'Genannt werden zwei Stunden Theater pro Woche.',
        id: 'q4'
      },
      {
        type: 'true_false',
        prompt:
          'Secondo una delle persone, computer e televisione sono sempre utili, qualunque sia il loro uso.',
        answer: false,
        explanation:
          'Die Person schränkt ein, dass der Nutzen vom Zweck der Nutzung abhängt.',
        id: 'q5'
      }
    ]
  },
  {
    format: 'theis-learning-package',
    schemaVersion: '1.0',
    kind: 'listening',
    id: 'it-a2-ordine-al-bar',
    title: 'Una richiesta in più',
    language: 'it',
    level: 'A2',
    description:
      'Un cliente ordina e precisa quello che desidera.',
    topics: ['al bar'],
    cover: 'wave',
    estimatedMinutes: 5,
    media: {
      type: 'youtube',
      videoId: 'wPkbySTrndI'
    },
    transcriptPublic: false,
    reviewStatus: 'unchecked',
    sources: [
      {
        kind: 'external',
        citation:
          'Video auf YouTube (Kanal und Originaltitel noch nicht ermittelt).',
        url: 'https://www.youtube.com/watch?v=wPkbySTrndI',
        rights: 'needs_review'
      }
    ],
    reviewNotes: [
      'Redaktioneller Entwurf. Nicht am Audio geprüft. Transkript, Aufgabenlösungen, Zeitmarken, Medienlänge und Sprecherwechsel vor Freigabe überprüfen.',
      'GER A2 ist eine redaktionell noch zu prüfende Einschätzung. estimatedMinutes ist geschätzte Übungsdauer, keine gemessene Videolänge.',
      'Nutzungsrechte von Video und Transkript sowie Originalanbieter und Einbettbarkeit offen. needs_review verhindert die lokale Freigabe.',
      'Ausschnitt 00:58–01:20 laut Transkript.'
    ],
    questions: [
      {
        id: 'q1',
        type: 'single_choice',
        prompt: 'Che cosa vuole fare il cliente?',
        options: [
          {
            id: 'a',
            text: 'Bere il caffè al banco.'
          },
          {
            id: 'b',
            text: 'Portare via il caffè.'
          },
          {
            id: 'c',
            text: 'Cambiare il caffè con un tè.'
          }
        ],
        correctOptionId: 'b',
        explanation:
          'Die Person sagt „un caffè da portare via“.'
      },
      {
        id: 'q2',
        type: 'true_false',
        prompt: 'Il cliente vuole bere il caffè nel locale.',
        answer: false,
        explanation:
          'Im Dialog heißt es: „Non bevo il caffè qui“.'
      },
      {
        id: 'q3',
        type: 'short_answer',
        prompt: 'Che cosa viene nominato alla fine del dialogo?',
        acceptedAnswers: [
          'una bustina di zucchero',
          'bustina di zucchero',
          'una bustina',
          'zucchero',
          'lo zucchero',
          'la bustina di zucchero',
          'dello zucchero'
        ],
        modelAnswer: 'una bustina di zucchero',
        explanation:
          'Am Ende wird ein Zuckerpäckchen genannt.'
      },
      {
        type: 'short_answer',
        prompt: 'Quale bevanda ordina il cliente?',
        acceptedAnswers: [
          'un caffè',
          'caffè',
          'un caffe',
          'caffe',
          'il caffè',
          'il caffe',
          'un caffè da portare via',
          'un caffe da portare via'
        ],
        modelAnswer: 'un caffè',
        explanation:
          'Bestellt wird ein Kaffee. Auch „caffe“ ohne Akzent zählt hier.',
        id: 'q4'
      }
    ]
  },
  {
    format: 'theis-learning-package',
    schemaVersion: '1.0',
    kind: 'listening',
    id: 'it-a2-tempo-libero-cinema',
    title: 'Una proposta per il pomeriggio',
    language: 'it',
    level: 'A2',
    description:
      'Un invito tra amici e un impegno da rispettare.',
    topics: ['vita quotidiana', 'tempo libero'],
    cover: 'wave',
    estimatedMinutes: 5,
    media: {
      type: 'youtube',
      videoId: 'DFo5qBbF_TU'
    },
    transcriptPublic: false,
    reviewStatus: 'unchecked',
    sources: [
      {
        kind: 'external',
        citation:
          'Video auf YouTube (Kanal und Originaltitel noch nicht ermittelt).',
        url: 'https://www.youtube.com/watch?v=DFo5qBbF_TU',
        rights: 'needs_review'
      }
    ],
    reviewNotes: [
      'Redaktioneller Entwurf. Nicht am Audio geprüft. Transkript, Aufgabenlösungen, Zeitmarken, Medienlänge und Sprecherwechsel vor Freigabe überprüfen.',
      'GER A2 ist eine redaktionell noch zu prüfende Einschätzung. estimatedMinutes ist geschätzte Übungsdauer, keine gemessene Videolänge.',
      'Nutzungsrechte von Video und Transkript sowie Originalanbieter und Einbettbarkeit offen. needs_review verhindert die lokale Freigabe.',
      'Ausschnitt 00:58–01:20 laut Transkript.'
    ],
    questions: [
      {
        id: 'q1',
        type: 'single_choice',
        prompt: 'Che cosa propone Giulia a Paolo?',
        options: [
          {
            id: 'a',
            text: 'Andare al cinema con gli amici.'
          },
          {
            id: 'b',
            text: 'Preparare insieme un esame.'
          },
          {
            id: 'c',
            text: 'Guardare una partita alla televisione.'
          }
        ],
        correctOptionId: 'a',
        explanation:
          'Die Einladung lautet: „vieni al cinema con noi oggi?“'
      },
      {
        id: 'q2',
        type: 'true_false',
        prompt: 'Paolo ha un allenamento quel giorno.',
        answer: true,
        explanation:
          'Paolo bestätigt das Training.'
      },
      {
        id: 'q3',
        type: 'short_answer',
        prompt: 'Quale attore viene nominato?',
        acceptedAnswers: ['Orlando Bloom'],
        modelAnswer: 'Orlando Bloom',
        explanation:
          'Genannt wird Orlando Bloom.'
      },
      {
        type: 'short_answer',
        prompt: 'A che ora comincia il primo spettacolo proposto?',
        acceptedAnswers: [
          'alle sei',
          'alle 18',
          'alle 18:00',
          'alle 6',
          '18',
          '18:00',
          '6',
          'sei',
          'alle 6:00',
          '6:00',
          'alle 6.00',
          '6.00',
          'alle 18.00',
          '18.00',
          'alle sei di sera'
        ],
        modelAnswer: 'alle sei',
        explanation:
          'Der erste Filmtermin ist um sechs Uhr am Abend.',
        id: 'q4'
      },
      {
        type: 'single_choice',
        prompt: 'Perché Paolo non vuole saltare l’ultimo allenamento?',
        options: [
          {
            id: 'a',
            text: 'Perché deve allenare gli amici.'
          },
          {
            id: 'b',
            text: 'Perché altrimenti di solito non gioca la partita.'
          },
          {
            id: 'c',
            text: 'Perché Giulia gli ha chiesto di allenarsi.'
          }
        ],
        correctOptionId: 'b',
        explanation:
          'Wer das letzte Training auslässt, spielt normalerweise nicht.',
        id: 'q5'
      }
    ]
  },
  {
    format: 'theis-learning-package',
    schemaVersion: '1.2',
    kind: 'listening',
    id: 'it-a2-weekend-scena-tre',
    title: 'Un fine settimana in compagnia',
    language: 'it',
    level: 'A2',
    description:
      'Una persona racconta il proprio fine settimana. Solo scena 3, da 00:58 a 01:18 secondo i dati forniti; il lettore mostra il video intero.',
    topics: ['vita quotidiana', 'tempo libero'],
    cover: 'wave',
    estimatedMinutes: 4,
    media: {
      type: 'youtube',
      videoId: 'oLfYx4cgTMg',
      start: 58,
      end: 80
    },
    transcriptPublic: false,
    reviewStatus: 'unchecked',
    sources: [
      {
        kind: 'external',
        citation:
          'Video auf YouTube (Kanal und Originaltitel noch nicht ermittelt).',
        url: 'https://www.youtube.com/watch?v=oLfYx4cgTMg',
        rights: 'needs_review'
      }
    ],
    reviewNotes: [
      'Redaktioneller Entwurf. Nicht am Audio geprüft. Transkript, Aufgabenlösungen, Zeitmarken, Medienlänge und Sprecherwechsel vor Freigabe überprüfen.',
      'GER A2 ist eine redaktionell noch zu prüfende Einschätzung. estimatedMinutes ist geschätzte Übungsdauer, keine gemessene Videolänge.',
      'Nutzungsrechte von Video und Transkript sowie Originalanbieter und Einbettbarkeit offen. needs_review verhindert die lokale Freigabe.',
      'Ausschnitt 00:58–01:20 laut Transkript.'
    ],
    questions: [
      {
        id: 'q1',
        type: 'single_choice',
        prompt: 'Come passa il fine settimana la persona che risponde?',
        options: [
          {
            id: 'a',
            text: 'Studia sempre da sola.'
          },
          {
            id: 'b',
            text: 'Lavora in un ristorante.'
          },
          {
            id: 'c',
            text: 'Esce con le amiche e fa anche un po’ di sport.'
          }
        ],
        correctOptionId: 'c',
        explanation:
          'Genannt werden Treffen mit Freundinnen und etwas Sport.'
      },
      {
        id: 'q2',
        type: 'true_false',
        prompt: 'Con le amiche esce a cena.',
        answer: true,
        explanation:
          'Im Text heißt es: „usciamo insieme a cena“.'
      },
      {
        id: 'q3',
        type: 'single_choice',
        prompt: 'Quali attività sportive vengono nominate?',
        options: [
          {
            id: 'a',
            text: 'Nuoto e tennis.'
          },
          {
            id: 'b',
            text: 'Corsa e bicicletta.'
          },
          {
            id: 'c',
            text: 'Calcio e pallavolo.'
          }
        ],
        correctOptionId: 'b',
        explanation:
          'Im Text heißt es: „corro e vado in bicicletta“.'
      }
    ]
  },
  {
    format: 'theis-learning-package',
    schemaVersion: '1.0',
    kind: 'listening',
    id: 'it-a2-cucina-tiramisu',
    title: 'La spesa per il tiramisù',
    language: 'it',
    level: 'A2',
    description:
      'Zwei Personen planen ein Abendessen und kaufen die passenden Zutaten im Geschäft ein.',
    topics: ['cucina', 'alimentazione', 'acquisti'],
    cover: 'wave',
    estimatedMinutes: 7,
    media: {
      type: 'youtube',
      videoId: 'pW8Fuo1Oh-g'
    },
    transcriptPublic: false,
    reviewStatus: 'unchecked',
    sources: [
      {
        kind: 'external',
        citation:
          'Loescher Editore video: Italiano per stranieri – Ti piace la cucina italiana? (YouTube)',
        url: 'https://www.youtube.com/watch?v=pW8Fuo1Oh-g',
        rights: 'needs_review'
      }
    ],
    reviewNotes: [
      'Entwurf für die private Redaktionsvorschau. Transkript, Zeitmarken, Sprecherbezug und jede Lösung sind noch am Originalmedium zu prüfen.',
      'Nutzungsrechte von Medium und Transkript sowie Originalanbieter und Einbettbarkeit offen. Keine Freigabe.',
      'Niveau redaktionell vorläufig eingeschätzt; Übungsdauer geschätzt, keine gemessene Videodauer.',
      'Transkriptstelle „Quante sono?“ prüfen; keine stille Korrektur. Laut Gemini wechselnde manuelle und automatische Untertitel, genaue Herkunft offen.'
    ],
    questions: [
      {
        id: 'q1',
        type: 'single_choice',
        prompt: 'Che cosa vogliono preparare i protagonisti per cena?',
        options: [
          {
            id: 'a',
            text: 'Una pizza e una bibita.'
          },
          {
            id: 'b',
            text: 'Un piatto principale e un dolce.'
          },
          {
            id: 'c',
            text: 'Solo un antipasto veloce.'
          }
        ],
        correctOptionId: 'b',
        explanation:
          'Im Gespräch wird vereinbart: „un piatto principale e un dolce“.'
      },
      {
        id: 'q2',
        type: 'true_false',
        prompt: 'Le persone a cena sono in sei in totale.',
        answer: true,
        explanation:
          'Es wird aufgezählt: Du, ich, Roberto, Marta und zwei Freunde, also insgesamt sechs Personen.'
      },
      {
        id: 'q3',
        type: 'short_answer',
        prompt: 'Quanto mascarpone comprano i ragazzi?',
        acceptedAnswers: [
          'mezzo chilo',
          'mezzo chilo per favore',
          'un mezzo chilo',
          '500 grammi',
          'cinquecento grammi',
          'mezzo chilo di mascarpone',
          '500 g',
          '0,5 kg',
          '0.5 kg'
        ],
        modelAnswer: 'mezzo chilo',
        explanation:
          'Auf die Frage der Verkäuferin antworten sie: „Mezzo chilo per favore“.'
      },
      {
        type: 'short_answer',
        prompt: 'Quante uova comprano?',
        acceptedAnswers: ['sei', '6', 'sei uova', '6 uova'],
        modelAnswer: 'sei',
        explanation:
          'Bestellt werden sechs Eier.',
        id: 'q4'
      },
      {
        type: 'true_false',
        prompt: 'Alla fine scelgono biscotti più spugnosi.',
        answer: true,
        explanation:
          '„Meglio questi, sono più spugnosi.“ – Empfohlen wird eine saugfähigere Sorte.',
        id: 'q5'
      },
      {
        type: 'single_choice',
        prompt: 'Con quale banconota pagano?',
        options: [
          {
            id: 'a',
            text: 'Con una banconota da 20 euro.'
          },
          {
            id: 'b',
            text: 'Con una banconota da 100 euro.'
          },
          {
            id: 'c',
            text: 'Con una banconota da 50 euro.'
          }
        ],
        correctOptionId: 'c',
        explanation: 'Es heißt: „Ecco 50 euro“.',
        id: 'q6'
      },
      {
        type: 'short_answer',
        prompt: 'Quanto costa la spesa in tutto?',
        acceptedAnswers: [
          '23 euro e 15 centesimi',
          '23,15',
          '23.15',
          '23,15 euro',
          '23.15 euro',
          'ventitré euro e quindici centesimi',
          '23 euro e 15',
          '23,15 €',
          '23.15 €'
        ],
        modelAnswer: '23 euro e 15 centesimi',
        explanation:
          'Der Gesamtbetrag ist 23 Euro und 15 Cent.',
        id: 'q7'
      }
    ]
  },
  {
    format: 'theis-learning-package',
    schemaVersion: '1.0',
    kind: 'listening',
    id: 'it-a2-conoscere-italia',
    title: 'Città e luoghi da conoscere',
    language: 'it',
    level: 'B1',
    description:
      'Interviste su città e luoghi italiani.',
    topics: ['italia', 'viaggi', 'biografia'],
    cover: 'wave',
    estimatedMinutes: 5,
    media: {
      type: 'youtube',
      videoId: 'dK9KAT5BDBM', start: 0, end: 90
    },
    transcriptPublic: false,
    reviewStatus: 'unchecked',
    sources: [
      {
        kind: 'external',
        citation:
          "Loescher Editore video: Cosa conosci dell'Italia? (YouTube)",
        url: 'https://www.youtube.com/watch?v=dK9KAT5BDBM',
        rights: 'needs_review'
      }
    ],
    reviewNotes: [
      'Entwurf für die private Redaktionsvorschau. Transkript, Zeitmarken, Sprecherbezug und jede Lösung sind noch am Originalmedium zu prüfen.',
      'Nutzungsrechte von Medium und Transkript sowie Originalanbieter und Einbettbarkeit offen. Keine Freigabe.',
      'Niveau redaktionell vorläufig eingeschätzt; Übungsdauer geschätzt, keine gemessene Videodauer.',
      'Ausschnitt (Beginn/Ende im Player gesetzt) stammt aus automatischen Zeitmarken: am Original prüfen.'
    ],
    questions: [
      {
        id: 'q1',
        type: 'single_choice',
        prompt: 'Di che cosa parlano soprattutto le persone?',
        options: [
          {
            id: 'a',
            text: 'Di città e luoghi italiani conosciuti o consigliati.'
          },
          {
            id: 'b',
            text: 'Di come trovare un lavoro.'
          },
          {
            id: 'c',
            text: 'Di come preparare una cena.'
          }
        ],
        correctOptionId: 'a',
        explanation:
          'Genannt werden bekannte Städte und Reiseziele.'
      },
      {
        id: 'q2',
        type: 'single_choice',
        prompt: 'Quali due città vengono indicate come principali all’estero?',
        options: [
          {
            id: 'a',
            text: 'Torino e Genova.'
          },
          {
            id: 'b',
            text: 'Venezia e Roma.'
          },
          {
            id: 'c',
            text: 'Bologna e Palermo.'
          }
        ],
        correctOptionId: 'b',
        explanation:
          'Bei 00:12: „le due città principali sono Venezia e Roma“.'
      },
      {
        id: 'q3',
        type: 'short_answer',
        prompt: 'Quale evento viene collegato alla notorietà di Torino?',
        acceptedAnswers: [
          'le Olimpiadi invernali',
          'Olimpiadi invernali',
          'i Giochi olimpici invernali',
          'le Olimpiadi',
          'Olimpiadi',
          'alle Olimpiadi invernali',
          'Giochi olimpici invernali'
        ],
        modelAnswer: 'le Olimpiadi invernali',
        explanation:
          'Bei 00:18 werden die Olympischen Winterspiele genannt.'
      },
      {
        type: 'single_choice',
        prompt: 'Quale zona dice di amare una delle persone intervistate?',
        options: [
          {
            id: 'a',
            text: 'La costa amalfitana.'
          },
          {
            id: 'b',
            text: 'Le Dolomiti.'
          },
          {
            id: 'c',
            text: 'La pianura padana.'
          }
        ],
        correctOptionId: 'a',
        explanation:
          'Genannt wird die Gegend um Amalfi und Positano.',
        id: 'q4'
      },
      {
        type: 'true_false',
        prompt: 'Le persone parlano soltanto di grandi città, senza citare piccoli centri.',
        answer: false,
        explanation:
          'Genannt werden auch kleinere Orte wie Gubbio und Orte der Toskana.',
        id: 'q5'
      }
    ]
  },
  {
    format: 'theis-learning-package',
    schemaVersion: '1.0',
    kind: 'listening',
    id: 'it-a2-vita-italia',
    title: 'Che cosa fai in Italia?',
    language: 'it',
    level: 'A2',
    description:
      'Persone diverse si presentano.',
    topics: ['vita quotidiana', 'lavoro', 'integrazione'],
    cover: 'wave',
    estimatedMinutes: 5,
    media: {
      type: 'youtube',
      videoId: '91fi6egFsyA', start: 30, end: 88
    },
    transcriptPublic: false,
    reviewStatus: 'unchecked',
    sources: [
      {
        kind: 'external',
        citation:
          'Loescher Editore video: Che cosa fai in Italia? (YouTube)',
        url: 'https://www.youtube.com/watch?v=91fi6egFsyA',
        rights: 'needs_review'
      }
    ],
    reviewNotes: [
      'Entwurf für die private Redaktionsvorschau. Transkript, Zeitmarken, Sprecherbezug und jede Lösung sind noch am Originalmedium zu prüfen.',
      'Nutzungsrechte von Medium und Transkript sowie Originalanbieter und Einbettbarkeit offen. Keine Freigabe.',
      'Niveau redaktionell vorläufig eingeschätzt; Übungsdauer geschätzt, keine gemessene Videodauer.',
      'Ausschnitt (Beginn/Ende im Player gesetzt) stammt aus automatischen Zeitmarken: am Original prüfen.',
      'Unklare Eigennamen und Sprecherwechsel. Altersfrage entfernt, da Person nicht zuverlässig identifiziert. Gesprochene Formen im Transkript nicht stillschweigend standardisieren.'
    ],
    questions: [
      {
        id: 'q1',
        type: 'single_choice',
        prompt: 'Qual è il tema principale di questo estratto video?',
        options: [
          {
            id: 'a',
            text: 'La presentazione personale e la vita in Italia.'
          },
          {
            id: 'b',
            text: 'Come comprare un biglietto del treno.'
          },
          {
            id: 'c',
            text: "La storia dell’arte antica a Roma."
          }
        ],
        correctOptionId: 'a',
        explanation:
          'Die Personen stellen sich vor und berichten über ihr Leben und ihre Ankunft in Italien.'
      },
      {
        id: 'q2',
        type: 'true_false',
        prompt: 'Mina è arrivata in Italia nel 2000.',
        answer: true,
        explanation:
          'Mina sagt im Video: „sono arrivata in Italia nel 2000“.'
      },
      {
        id: 'q3',
        type: 'short_answer',
        prompt: 'Da quale città proviene Mina?',
        acceptedAnswers: ['Casablanca', 'da Casablanca', 'è di Casablanca', 'viene da Casablanca'],
        modelAnswer: 'Casablanca',
        explanation:
          'Mina stellt sich als Marokkanerin aus Casablanca vor.'
      },
      {
        type: 'short_answer',
        prompt: 'Quale anno viene citato nella risposta a «Da quanto tempo sei in Italia?»',
        acceptedAnswers: ['2009', 'dal 2009', 'duemilanove', 'dal duemilanove'],
        modelAnswer: 'dal 2009',
        explanation:
          'Nach dieser Frage heißt es: „Sono qua dal 2009“.',
        id: 'q4'
      },
      {
        type: 'single_choice',
        prompt: 'Quale qualifica professionale viene nominata nell’estratto?',
        options: [
          {
            id: 'a',
            text: 'Insegnante di scuola primaria.'
          },
          {
            id: 'b',
            text: 'Operatore socio-sanitario.'
          },
          {
            id: 'c',
            text: 'Guida turistica.'
          }
        ],
        correctOptionId: 'b',
        explanation:
          'OSS steht für operatore socio-sanitario.',
        id: 'q5'
      }
    ]
  },
  {
    format: 'theis-learning-package',
    schemaVersion: '1.0',
    kind: 'listening',
    id: 'it-a2-roma-citta',
    title: 'Una passeggiata tra i monumenti',
    language: 'it',
    level: 'B1',
    description:
      'Un percorso tra alcuni monumenti di Roma.',
    topics: ['roma', 'viaggi', 'città'],
    cover: 'wave',
    estimatedMinutes: 7,
    media: {
      type: 'youtube',
      videoId: 'FaS5AIuXw_E', start: 0, end: 105
    },
    transcriptPublic: false,
    reviewStatus: 'unchecked',
    sources: [
      {
        kind: 'external',
        citation:
          'Loescher Editore video: Roma (YouTube)',
        url: 'https://www.youtube.com/watch?v=FaS5AIuXw_E',
        rights: 'needs_review'
      }
    ],
    reviewNotes: [
      'Entwurf für die private Redaktionsvorschau. Transkript, Zeitmarken, Sprecherbezug und jede Lösung sind noch am Originalmedium zu prüfen.',
      'Nutzungsrechte von Medium und Transkript sowie Originalanbieter und Einbettbarkeit offen. Keine Freigabe.',
      'Niveau redaktionell vorläufig eingeschätzt; Übungsdauer geschätzt, keine gemessene Videodauer.',
      'Ausschnitt (Beginn/Ende im Player gesetzt) stammt aus automatischen Zeitmarken: am Original prüfen.'
    ],
    questions: [
      {
        id: 'q1',
        type: 'single_choice',
        prompt: 'Che tipo di percorso presenta il testo?',
        options: [
          {
            id: 'a',
            text: 'Un giro tra monumenti e piazze.'
          },
          {
            id: 'b',
            text: 'Una visita a negozi di abbigliamento.'
          },
          {
            id: 'c',
            text: 'Un viaggio in treno fuori città.'
          }
        ],
        correctOptionId: 'a',
        explanation:
          'Beschrieben werden mehrere Denkmäler und Plätze.'
      },
      {
        id: 'q2',
        type: 'short_answer',
        prompt: 'Quanti gradini ha la scalinata descritta?',
        acceptedAnswers: ['135', 'centotrentacinque', '135 gradini', 'centotrentacinque gradini'],
        modelAnswer: '135',
        explanation: 'Bei 00:02 werden 135 Stufen genannt.'
      },
      {
        id: 'q3',
        type: 'true_false',
        prompt: 'Secondo la leggenda, chi lancia una moneta nella fontana tornerà a Roma.',
        answer: true,
        explanation: 'Bei 01:10 wird die Legende von der Rückkehr nach Rom erklärt.'
      },
      {
        id: 'q4',
        type: 'short_answer',
        prompt: 'Quale monumento antico viene nominato dopo la Fontana di Trevi?',
        acceptedAnswers: ['il Pantheon', 'Pantheon'],
        modelAnswer: 'il Pantheon',
        explanation: 'Bei 01:22 folgt das Pantheon.'
      },
      {
        type: 'short_answer',
        prompt: 'La scalinata collega la chiesa di Trinità dei Monti con quale piazza?',
        acceptedAnswers: ['Piazza di Spagna', 'la Piazza di Spagna', 'piazza Spagna'],
        modelAnswer: 'Piazza di Spagna',
        explanation: 'Genannt wird die Piazza di Spagna.',
        id: 'q5'
      },
      {
        type: 'true_false',
        prompt:
          'Secondo la leggenda, il turista lancia la moneta guardando direttamente la fontana.',
        answer: false,
        explanation:
          'Die Münze wirft man mit dem Rücken zur Fontana di Trevi.',
        id: 'q6'
      }
    ]
  },
  {
    format: 'theis-learning-package',
    schemaVersion: '1.0',
    kind: 'listening',
    id: 'it-a2-informazioni-strada',
    title: 'Chiedere informazioni per strada',
    language: 'it',
    level: 'A2',
    description:
      'Kurzer, authentischer Dialog zum Thema Orientierung und Wegbeschreibung im städtischen Raum.',
    topics: ['orientamento', 'città', 'interazione'],
    cover: 'wave',
    estimatedMinutes: 2,
    media: {
      type: 'youtube',
      videoId: '-DpfIOInJfY'
    },
    transcriptPublic: false,
    reviewStatus: 'unchecked',
    sources: [
      {
        kind: 'external',
        citation:
          'Colibrì Corsi di lingua italiana: Chiedere informazioni per strada (YouTube)',
        url: 'https://www.youtube.com/watch?v=-DpfIOInJfY',
        rights: 'needs_review'
      }
    ],
    reviewNotes: [
      'Entwurf für die private Redaktionsvorschau. Transkript, Zeitmarken, Sprecherbezug und jede Lösung sind noch am Originalmedium zu prüfen.',
      'Nutzungsrechte von Medium und Transkript sowie Originalanbieter und Einbettbarkeit offen. Keine Freigabe.',
      'Niveau redaktionell vorläufig eingeschätzt; Übungsdauer geschätzt, keine gemessene Videodauer.'
    ],
    questions: [
      {
        id: 'q1',
        type: 'single_choice',
        prompt: "Che cosa chiede la persona all’inizio del video?",
        options: [
          {
            id: 'a',
            text: "Dov’è la stazione."
          },
          {
            id: 'b',
            text: 'Che ore sono.'
          },
          {
            id: 'c',
            text: 'Quanto costa un caffè.'
          }
        ],
        correctOptionId: 'a',
        explanation:
          "Die Person fragt nach dem Weg zum Bahnhof („dov’è la stazione“)."
      },
      {
        id: 'q2',
        type: 'true_false',
        prompt: 'La risposta indica di andare prima dritto e poi a sinistra.',
        answer: true,
        explanation:
          'Die Wegbeschreibung nennt zuerst „dritto“, danach „a sinistra“.'
      }
    ]
  }
];
