const LISTENING_SEEDS = [
  {
    format: 'theis-learning-package',
    schemaVersion: '1.0',
    kind: 'listening',
    id: 'en-voa-welcome',
    title: 'Nice to meet you, Anna',
    language: 'en',
    level: 'A1',
    description:
      'Ein kurzer Lerndialog mit echten Stimmen: Anna trifft Pete vor ihrer neuen Wohnung.',
    estimatedMinutes: 4,
    topics: ['introductions', 'spelling'],
    cover: 'wave',
    media: {
      type: 'audio',
      url: 'https://voa-audio.voanews.eu/vle/2016/02/08/49485bf8-4277-47f6-9abe-617ee2473f8c.mp3'
    },
    localMedia: 'assets/voa-welcome.mp3',
    transcript:
      'Pete: Hi! Are you Anna?\nAnna: Yes! Hi there! Are you Pete?\nPete: I am Pete.\nAnna: Nice to meet you.\nAnna: Let’s try that again. I’m Anna. Nice to meet you.\nPete: I’m Pete. “Anna” Is that A-N-A?\nAnna: No. A-N-N-A.\nPete: Well, Anna with two “n’s” ... Welcome to ... 1400 Irving Street!\nAnna: My new apartment! Yes!',
    transcriptPublic: true,
    vocabularyIds: [],
    sources: [
      {
        kind: 'external',
        citation:
          'VOA Learning English, Let’s Learn English Level 1, Lesson 1 Welcome, Conversation, 8. Februar 2016. Unveränderte Original-MP3, ca. 29 Sekunden. VOA nennt ausschließlich selbst produzierte Text-, Audio- und Videoinhalte Public Domain. Quellencredit: Voice of America / learningenglish.voanews.com. Aufgaben von theis.',
        url: 'https://learningenglish.voanews.com/a/lets-learn-english-lesson-one/3111026.html',
        rights: 'cleared'
      }
    ],
    reviewNotes: [
      'Didaktisierter Lerndialog, kein spontanes Alltagsgespräch. A1 ist eine redaktionelle Einschätzung. Die Quelle nennt den Kurs Level 1.',
      'Nutzungsbedingungen: https://learningenglish.voanews.com/p/6021.html'
    ],
    questions: [
      {
        id: 'q1',
        type: 'single_choice',
        prompt: 'Who does Anna meet?',
        options: [
          {
            id: 'a',
            text: 'Pete'
          },
          {
            id: 'b',
            text: 'Paul'
          },
          {
            id: 'c',
            text: 'Alex'
          }
        ],
        correctOptionId: 'a',
        explanation: 'The man introduces himself as Pete.'
      },
      {
        id: 'q2',
        type: 'true_false',
        prompt: 'Anna spells her name with two n’s.',
        answer: true,
        explanation: 'Anna spells her name A-N-N-A.'
      },
      {
        id: 'q3',
        type: 'short_answer',
        prompt: 'What is the house number?',
        acceptedAnswers: ['1400', 'fourteen hundred', 'one thousand four hundred'],
        modelAnswer: '1400',
        explanation: 'Pete welcomes Anna to 1400 Irving Street.'
      }
    ]
  },
  // Build 21 (hoeren): Hören mit Link auf echte Videobotschaften (governo.it), Aufgaben aus dem amtlichen Wortlaut.
  {
    "format": "theis-learning-package",
    "schemaVersion": "1.2",
    "kind": "listening",
    "id": "it-b1-gov-colletta-alimentare",
    "title": "La Colletta Alimentare",
    "language": "it",
    "level": "B1",
    "reviewStatus": "unchecked",
    "description": "Kl. 10/11 · Audio/Video auf der offiziellen Seite (externer Link). Videobotschaft der Regierung zur Lebensmittelsammlung am 14. November 2026 (ca. 1,5 Minuten).",
    "topics": [
      "volontariato",
      "solidarietà",
      "società"
    ],
    "cover": "wave",
    "estimatedMinutes": 12,
    "media": {
      "type": "link",
      "url": "https://www.governo.it/it/articolo/giornata-nazionale-della-colletta-alimentare-videomessaggio-del-presidente-meloni/33112",
      "provider": "Presidenza del Consiglio dei Ministri"
    },
    "transcriptPublic": false,
    "levelLabel": "Kl. 10/11",
    "sources": [
      {
        "kind": "external",
        "citation": "Presidenza del Consiglio dei Ministri: „Giornata nazionale della Colletta Alimentare, il videomessaggio del Presidente Meloni“, www.governo.it, 13.11.2026. Video (Player der Seite) und amtlicher Wortlaut auf der verlinkten Seite. Texte von governo.it laut Note legali unter CC BY 3.0 IT (https://www.governo.it/it/note-legali); auf der Seite kein abweichender Hinweis (geprüft 24.12.2026). daje verlinkt nur und bettet nichts ein; zitiert werden nur einzelne Belegsätze in den Lösungen. Aufgaben von theis.",
        "url": "https://www.governo.it/it/articolo/giornata-nazionale-della-colletta-alimentare-videomessaggio-del-presidente-meloni/33112",
        "rights": "cleared"
      }
    ],
    "reviewNotes": [
      "Aufgaben nur aus dem amtlichen Wortlaut auf governo.it (abgerufen 24.12.2026); jede Lösung nennt den Belegsatz. Nicht am Video geprüft: Der Player der Seite ist ein YouTube-Video (Kanal Palazzo Chigi), YouTube ist im Arbeitsnetz gesperrt. Ob die gesprochene Fassung wörtlich dem Text entspricht, bitte einmal beim Anschauen prüfen.",
      "Ausschnitt: das ganze Video (Anfang bis Ende), keine Zeitmarken. Länge nicht gemessen; Schätzung aus der Wortzahl des Wortlauts (196 Wörter ≈ 1,5 min bei 120–140 Wörtern pro Minute).",
      "Auf der verlinkten Seite steht der Wortlaut unter dem Video. Für das Hören nur das Video zeigen bzw. erst nach dem Lösen mitlesen.",
      "Textsorte: Videobotschaft der Regierungschefin (politische Rede mit wertenden Aussagen). Die Aufgaben fragen nur Inhalte ab, keine Bewertung der Regierungspolitik."
    ],
    "teacherNotes": {
      "warmup": [
        "Lies zuerst alle Aufgaben und die Wörter zu dieser Übung.",
        "Öffne dann das Video auf governo.it. Unter dem Video steht der Text: Lies ihn erst, wenn du die Aufgaben gelöst hast."
      ],
      "steps": [
        "Wörter zur Übung vorentlasten (Liste „Wörter zu dieser Übung“).",
        "Aufgaben vor dem ersten Hören lesen lassen.",
        "Video auf governo.it zweimal abspielen (Beamer: nur den Player zeigen, den Wortlaut darunter nicht).",
        "Lösungen prüfen; die Belegsätze stehen in den Lösungen, der ganze Wortlaut auf der verlinkten Seite."
      ],
      "tips": [
        "Die Seite von governo.it lädt den Player von YouTube erst dort; in daje wird nichts eingebettet."
      ]
    },
    "vocabularyIds": [],
    "vocabulary": [
      {
        "id": "w1",
        "target": "la colletta",
        "translations": [
          "die Sammlung (Spendensammlung)"
        ],
        "acceptedAnswers": [],
        "example": "La Colletta Alimentare si svolge in tutta Italia."
      },
      {
        "id": "w2",
        "target": "il volontario / la volontaria",
        "translations": [
          "der/die Freiwillige",
          "der/die Ehrenamtliche"
        ],
        "acceptedAnswers": [],
        "example": "Ci saranno oltre 160 mila volontari."
      },
      {
        "id": "w3",
        "target": "la pettorina",
        "translations": [
          "das Leibchen",
          "die Überziehweste"
        ],
        "acceptedAnswers": [],
        "example": "Tutti hanno la pettorina arancione."
      },
      {
        "id": "w4",
        "target": "i generi alimentari",
        "translations": [
          "die Lebensmittel"
        ],
        "acceptedAnswers": [],
        "example": "I volontari raccolgono generi alimentari."
      },
      {
        "id": "w5",
        "target": "donare",
        "translations": [
          "spenden",
          "schenken"
        ],
        "acceptedAnswers": [],
        "example": "Donate un pacco di riso."
      },
      {
        "id": "w6",
        "target": "fare la spesa",
        "translations": [
          "einkaufen (Lebensmittel)"
        ],
        "acceptedAnswers": [],
        "example": "Se domani andate a fare la spesa…"
      },
      {
        "id": "w7",
        "target": "il latte a lunga conservazione",
        "translations": [
          "die H-Milch"
        ],
        "acceptedAnswers": [],
        "example": "Un litro di latte a lunga conservazione."
      },
      {
        "id": "w8",
        "target": "i legumi",
        "translations": [
          "die Hülsenfrüchte"
        ],
        "acceptedAnswers": [],
        "example": "Una scatola di legumi."
      }
    ],
    "questions": [
      {
        "id": "q1",
        "type": "single_choice",
        "prompt": "Quando si svolge la Giornata nazionale della Colletta Alimentare?",
        "options": [
          {
            "id": "a",
            "text": "sabato 14 novembre"
          },
          {
            "id": "b",
            "text": "domenica 15 novembre"
          },
          {
            "id": "c",
            "text": "venerdì 13 novembre"
          }
        ],
        "correctOptionId": "a",
        "evidence": "Domani è sabato 14 novembre e si svolge in tutta Italia la Giornata nazionale della Colletta Alimentare, l’iniziativa che il Banco Alimentare promuove ormai da 30 anni per aiutare chi è più in difficoltà.",
        "explanation": "Belegsatz: «Domani è sabato 14 novembre e si svolge in tutta Italia la Giornata nazionale della Colletta Alimentare, l’iniziativa che il Banco Alimentare promuove ormai da 30 anni per aiutare chi è più in difficoltà.»"
      },
      {
        "id": "q2",
        "type": "true_false",
        "prompt": "Il Banco Alimentare promuove la Colletta da 30 anni.",
        "answer": true,
        "evidence": "Domani è sabato 14 novembre e si svolge in tutta Italia la Giornata nazionale della Colletta Alimentare, l’iniziativa che il Banco Alimentare promuove ormai da 30 anni per aiutare chi è più in difficoltà.",
        "explanation": "Belegsatz: «Domani è sabato 14 novembre e si svolge in tutta Italia la Giornata nazionale della Colletta Alimentare, l’iniziativa che il Banco Alimentare promuove ormai da 30 anni per aiutare chi è più in difficoltà.»"
      },
      {
        "id": "q3",
        "type": "note_fill",
        "prompt": "Completa gli appunti con i numeri e il colore.",
        "text": "Supermercati: oltre [[g1]] mila\nVolontari: oltre [[g2]] mila\nColore della pettorina: [[g3]]",
        "gaps": [
          {
            "id": "g1",
            "acceptedAnswers": [
              "12",
              "dodici"
            ]
          },
          {
            "id": "g2",
            "acceptedAnswers": [
              "160",
              "centosessanta"
            ]
          },
          {
            "id": "g3",
            "acceptedAnswers": [
              "arancione",
              "arancio"
            ]
          }
        ],
        "evidence": "Domani, davanti ad oltre 12 mila supermercati grandi e piccoli, da Nord a Sud, ci saranno oltre 160 mila volontari, tutti con la loro pettorina arancione, per raccogliere generi alimentari e donarli a chi ne ha più bisogno.",
        "explanation": "Belegsatz: «Domani, davanti ad oltre 12 mila supermercati grandi e piccoli, da Nord a Sud, ci saranno oltre 160 mila volontari, tutti con la loro pettorina arancione, per raccogliere generi alimentari e donarli a chi ne ha più bisogno.»"
      },
      {
        "id": "q4",
        "type": "short_answer",
        "prompt": "Dove si trovano i volontari? Rispondi in italiano.",
        "acceptedAnswers": [
          "davanti ai supermercati",
          "ai supermercati",
          "davanti ai supermercati grandi e piccoli",
          "davanti a supermercati",
          "davanti al supermercato",
          "supermercati",
          "ai supermercati grandi e piccoli"
        ],
        "modelAnswer": "davanti ai supermercati",
        "promptHelp": "Wo stehen die Freiwilligen? Antworte auf Italienisch.",
        "evidence": "Domani, davanti ad oltre 12 mila supermercati grandi e piccoli, da Nord a Sud, ci saranno oltre 160 mila volontari, tutti con la loro pettorina arancione, per raccogliere generi alimentari e donarli a chi ne ha più bisogno.",
        "explanation": "Belegsatz: «Domani, davanti ad oltre 12 mila supermercati grandi e piccoli, da Nord a Sud, ci saranno oltre 160 mila volontari, tutti con la loro pettorina arancione, per raccogliere generi alimentari e donarli a chi ne ha più bisogno.»"
      },
      {
        "id": "q5",
        "type": "multiple_choice",
        "prompt": "Quali prodotti nomina il messaggio? Scegli tutte le risposte giuste.",
        "options": [
          {
            "id": "a",
            "text": "un pacco di riso"
          },
          {
            "id": "b",
            "text": "un chilo di pasta"
          },
          {
            "id": "c",
            "text": "pane fresco"
          },
          {
            "id": "d",
            "text": "una bottiglia d’olio"
          },
          {
            "id": "e",
            "text": "frutta"
          },
          {
            "id": "f",
            "text": "una scatola di legumi"
          }
        ],
        "correctOptionIds": [
          "a",
          "b",
          "d",
          "f"
        ],
        "evidence": "Se domani andate a fare la spesa, fermatevi un istante, cercate uno di quei volontari con la pettorina arancione del Banco Alimentare e donate un pacco di riso, un chilo di pasta, una bottiglia d’olio, un litro di latte a lunga conservazione o una scatola di legumi, quello che volete, quello che potete.",
        "explanation": "Belegsatz: «Se domani andate a fare la spesa, fermatevi un istante, cercate uno di quei volontari con la pettorina arancione del Banco Alimentare e donate un pacco di riso, un chilo di pasta, una bottiglia d’olio, un litro di latte a lunga conservazione o una scatola di legumi, quello che volete, quello che potete.»"
      },
      {
        "id": "q6",
        "type": "single_choice",
        "prompt": "Che cosa chiede la Presidente a chi va a fare la spesa?",
        "options": [
          {
            "id": "a",
            "text": "di donare un prodotto a un volontario"
          },
          {
            "id": "b",
            "text": "di diventare volontario per un anno"
          },
          {
            "id": "c",
            "text": "di fare la spesa solo nei piccoli supermercati"
          }
        ],
        "correctOptionId": "a",
        "evidence": "Se domani andate a fare la spesa, fermatevi un istante, cercate uno di quei volontari con la pettorina arancione del Banco Alimentare e donate un pacco di riso, un chilo di pasta, una bottiglia d’olio, un litro di latte a lunga conservazione o una scatola di legumi, quello che volete, quello che potete.",
        "explanation": "Belegsatz: «Se domani andate a fare la spesa, fermatevi un istante, cercate uno di quei volontari con la pettorina arancione del Banco Alimentare e donate un pacco di riso, un chilo di pasta, una bottiglia d’olio, un litro di latte a lunga conservazione o una scatola di legumi, quello che volete, quello che potete.»"
      },
      {
        "id": "q7",
        "type": "true_false",
        "prompt": "Secondo il messaggio, solo i grandi gesti fanno la differenza.",
        "answer": false,
        "evidence": "E fatelo con una consapevolezza: ogni gesto, anche il più piccolo, anche quello all’apparenza insignificante, può fare la differenza per chi ha poco o addirittura nulla.",
        "explanation": "Belegsatz: «E fatelo con una consapevolezza: ogni gesto, anche il più piccolo, anche quello all’apparenza insignificante, può fare la differenza per chi ha poco o addirittura nulla.»"
      }
    ]
  },
  {
    "format": "theis-learning-package",
    "schemaVersion": "1.2",
    "kind": "listening",
    "id": "it-b1-gov-corri-libera",
    "title": "Corri Libera: una corsa a Roma",
    "language": "it",
    "level": "B1",
    "reviewStatus": "unchecked",
    "description": "Kl. 10/11 · Audio/Video auf der offiziellen Seite (externer Link). Videobotschaft der Regierung zu einem Lauf in Rom zum Tag gegen Gewalt an Frauen (ca. 1,5 Minuten).",
    "topics": [
      "sport",
      "società",
      "Roma"
    ],
    "cover": "wave",
    "estimatedMinutes": 12,
    "media": {
      "type": "link",
      "url": "https://www.governo.it/it/articolo/corri-libera-uniti-contro-la-violenza-sulle-donne-il-videomessaggio-del-presidente-meloni",
      "provider": "Presidenza del Consiglio dei Ministri"
    },
    "transcriptPublic": false,
    "levelLabel": "Kl. 10/11",
    "sources": [
      {
        "kind": "external",
        "citation": "Presidenza del Consiglio dei Ministri: „Corri Libera, uniti contro la violenza sulle donne. Il videomessaggio del Presidente Meloni“, www.governo.it, 14.11.2026. Video (Player der Seite) und amtlicher Wortlaut auf der verlinkten Seite. Texte von governo.it laut Note legali unter CC BY 3.0 IT (https://www.governo.it/it/note-legali); auf der Seite kein abweichender Hinweis (geprüft 24.12.2026). daje verlinkt nur und bettet nichts ein; zitiert werden nur einzelne Belegsätze in den Lösungen. Aufgaben von theis.",
        "url": "https://www.governo.it/it/articolo/corri-libera-uniti-contro-la-violenza-sulle-donne-il-videomessaggio-del-presidente-meloni",
        "rights": "cleared"
      }
    ],
    "reviewNotes": [
      "Aufgaben nur aus dem amtlichen Wortlaut auf governo.it (abgerufen 24.12.2026); jede Lösung nennt den Belegsatz. Nicht am Video geprüft: Der Player der Seite ist ein YouTube-Video (Kanal Palazzo Chigi), YouTube ist im Arbeitsnetz gesperrt. Ob die gesprochene Fassung wörtlich dem Text entspricht, bitte einmal beim Anschauen prüfen.",
      "Ausschnitt: das ganze Video (Anfang bis Ende), keine Zeitmarken. Länge nicht gemessen; Schätzung aus der Wortzahl des Wortlauts (188 Wörter ≈ 1,5 min bei 120–140 Wörtern pro Minute).",
      "Auf der verlinkten Seite steht der Wortlaut unter dem Video. Für das Hören nur das Video zeigen bzw. erst nach dem Lösen mitlesen.",
      "Textsorte: Videobotschaft der Regierungschefin (politische Rede mit wertenden Aussagen). Die Aufgaben fragen nur Inhalte ab, keine Bewertung der Regierungspolitik."
    ],
    "teacherNotes": {
      "warmup": [
        "Lies zuerst alle Aufgaben und die Wörter zu dieser Übung.",
        "Öffne dann das Video auf governo.it. Unter dem Video steht der Text: Lies ihn erst, wenn du die Aufgaben gelöst hast."
      ],
      "steps": [
        "Wörter zur Übung vorentlasten (Liste „Wörter zu dieser Übung“).",
        "Aufgaben vor dem ersten Hören lesen lassen.",
        "Video auf governo.it zweimal abspielen (Beamer: nur den Player zeigen, den Wortlaut darunter nicht).",
        "Lösungen prüfen; die Belegsätze stehen in den Lösungen, der ganze Wortlaut auf der verlinkten Seite."
      ],
      "tips": [
        "Die Seite von governo.it lädt den Player von YouTube erst dort; in daje wird nichts eingebettet."
      ]
    },
    "vocabularyIds": [],
    "vocabulary": [
      {
        "id": "w1",
        "target": "la corsa",
        "translations": [
          "der Lauf",
          "das Rennen"
        ],
        "acceptedAnswers": [],
        "example": "È una corsa aperta a tutti."
      },
      {
        "id": "w2",
        "target": "la partenza",
        "translations": [
          "der Start"
        ],
        "acceptedAnswers": [],
        "example": "La partenza è dal Colosseo."
      },
      {
        "id": "w3",
        "target": "il traguardo",
        "translations": [
          "das Ziel (beim Rennen)"
        ],
        "acceptedAnswers": [],
        "example": "Il traguardo è ai Fori Imperiali."
      },
      {
        "id": "w4",
        "target": "l’iscrizione",
        "translations": [
          "die Anmeldung"
        ],
        "acceptedAnswers": [],
        "example": "L’iscrizione è obbligatoria.",
        "grammar": {
          "partOfSpeech": "noun",
          "gender": "feminine",
          "article": "l’"
        }
      },
      {
        "id": "w5",
        "target": "registrarsi",
        "translations": [
          "sich anmelden",
          "sich registrieren"
        ],
        "acceptedAnswers": [],
        "example": "Andate sul sito e registratevi."
      },
      {
        "id": "w6",
        "target": "la sensibilizzazione",
        "translations": [
          "die Sensibilisierung",
          "die Aufklärung"
        ],
        "acceptedAnswers": [],
        "example": "Serve fare di più sul fronte della sensibilizzazione."
      },
      {
        "id": "w7",
        "target": "le scarpe da ginnastica",
        "translations": [
          "die Turnschuhe",
          "die Sportschuhe"
        ],
        "acceptedAnswers": [],
        "example": "Bastano un paio di scarpe da ginnastica."
      },
      {
        "id": "w8",
        "target": "la violenza",
        "translations": [
          "die Gewalt"
        ],
        "acceptedAnswers": [],
        "example": "La Giornata internazionale contro la violenza sulle donne."
      }
    ],
    "questions": [
      {
        "id": "q1",
        "type": "single_choice",
        "prompt": "Quale giornata ricorre il 25 novembre?",
        "options": [
          {
            "id": "a",
            "text": "la Giornata internazionale contro la violenza sulle donne"
          },
          {
            "id": "b",
            "text": "la Giornata nazionale dello sport"
          },
          {
            "id": "c",
            "text": "la festa della città di Roma"
          }
        ],
        "correctOptionId": "a",
        "evidence": "Il 25 novembre ricorre la Giornata internazionale contro la violenza sulle donne, un fenomeno odioso che stiamo combattendo con ogni mezzo: con pene più severe, il femminicidio punito con l’ergastolo, misure di prevenzione e protezione più efficaci, risorse per aiutare chi è sul campo, fa formazione e aiuta le vittime.",
        "explanation": "Belegsatz: «Il 25 novembre ricorre la Giornata internazionale contro la violenza sulle donne, un fenomeno odioso che stiamo combattendo con ogni mezzo: con pene più severe, il femminicidio punito con l’ergastolo, misure di prevenzione e protezione più efficaci, risorse per aiutare chi è sul campo, fa formazione e aiuta le vittime.»"
      },
      {
        "id": "q2",
        "type": "note_fill",
        "prompt": "Completa la scheda della corsa.",
        "text": "Lunghezza: [[g1]] chilometri\nPartenza: dal [[g2]]\nTraguardo: ai Fori [[g3]]\nGiorno: domenica [[g4]] novembre\nOra: alle [[g5]]",
        "gaps": [
          {
            "id": "g1",
            "acceptedAnswers": [
              "5",
              "cinque"
            ]
          },
          {
            "id": "g2",
            "acceptedAnswers": [
              "Colosseo"
            ]
          },
          {
            "id": "g3",
            "acceptedAnswers": [
              "Imperiali"
            ]
          },
          {
            "id": "g4",
            "acceptedAnswers": [
              "15",
              "quindici"
            ]
          },
          {
            "id": "g5",
            "acceptedAnswers": [
              "10",
              "dieci",
              "ore 10",
              "10:00",
              "10.00"
            ]
          }
        ],
        "evidence": "Si tratta di Corri Libera, 5 chilometri di corsa con partenza dal Colosseo e il traguardo ai Fori Imperiali, dopo aver attraversato il cuore di Roma. L’appuntamento è per domenica 15 novembre alle ore 10.",
        "explanation": "Belegsatz: «Si tratta di Corri Libera, 5 chilometri di corsa con partenza dal Colosseo e il traguardo ai Fori Imperiali, dopo aver attraversato il cuore di Roma. L’appuntamento è per domenica 15 novembre alle ore 10.»"
      },
      {
        "id": "q3",
        "type": "true_false",
        "prompt": "Corri Libera si organizza quest’anno per la prima volta.",
        "answer": false,
        "evidence": "Ecco perché abbiamo deciso di rinnovare un’iniziativa che l’anno scorso ha avuto un enorme successo.",
        "explanation": "Belegsatz: «Ecco perché abbiamo deciso di rinnovare un’iniziativa che l’anno scorso ha avuto un enorme successo.»"
      },
      {
        "id": "q4",
        "type": "true_false",
        "prompt": "Per partecipare serve una preparazione sportiva particolare.",
        "answer": false,
        "evidence": "È una corsa aperta a tutti e non serve una preparazione particolare per partecipare, bastano un paio di scarpe da ginnastica e il desiderio di stare insieme per una buona causa.",
        "explanation": "Belegsatz: «È una corsa aperta a tutti e non serve una preparazione particolare per partecipare, bastano un paio di scarpe da ginnastica e il desiderio di stare insieme per una buona causa.»"
      },
      {
        "id": "q5",
        "type": "short_answer",
        "prompt": "Quali scarpe bastano per partecipare? Rispondi in italiano.",
        "acceptedAnswers": [
          "scarpe da ginnastica",
          "un paio di scarpe da ginnastica",
          "le scarpe da ginnastica",
          "da ginnastica"
        ],
        "modelAnswer": "scarpe da ginnastica",
        "promptHelp": "Welche Schuhe reichen? Antworte auf Italienisch.",
        "evidence": "È una corsa aperta a tutti e non serve una preparazione particolare per partecipare, bastano un paio di scarpe da ginnastica e il desiderio di stare insieme per una buona causa.",
        "explanation": "Belegsatz: «È una corsa aperta a tutti e non serve una preparazione particolare per partecipare, bastano un paio di scarpe da ginnastica e il desiderio di stare insieme per una buona causa.»"
      },
      {
        "id": "q6",
        "type": "single_choice",
        "prompt": "Che cosa è obbligatorio?",
        "options": [
          {
            "id": "a",
            "text": "l’iscrizione"
          },
          {
            "id": "b",
            "text": "una maglietta della corsa"
          },
          {
            "id": "c",
            "text": "un certificato medico"
          }
        ],
        "correctOptionId": "a",
        "evidence": "Ma c’è solo una cosa che è obbligatoria, l’iscrizione.",
        "explanation": "Belegsatz: «Ma c’è solo una cosa che è obbligatoria, l’iscrizione.»"
      },
      {
        "id": "q7",
        "type": "single_choice",
        "prompt": "Su quale fronte, secondo il messaggio, serve fare molto di più?",
        "options": [
          {
            "id": "a",
            "text": "sensibilizzazione, coinvolgimento dell’opinione pubblica, educazione"
          },
          {
            "id": "b",
            "text": "nuovi impianti sportivi nelle città"
          },
          {
            "id": "c",
            "text": "più turisti nel centro di Roma"
          }
        ],
        "correctOptionId": "a",
        "evidence": "Ma sappiamo bene che la sfida non è vinta e che serve fare molto di più sul fronte della sensibilizzazione, del coinvolgimento dell’opinione pubblica, dell’educazione.",
        "explanation": "Belegsatz: «Ma sappiamo bene che la sfida non è vinta e che serve fare molto di più sul fronte della sensibilizzazione, del coinvolgimento dell’opinione pubblica, dell’educazione.»"
      }
    ]
  },
  {
    "format": "theis-learning-package",
    "schemaVersion": "1.2",
    "kind": "listening",
    "id": "it-b1-gov-cucina-unesco",
    "title": "La cucina italiana, patrimonio dell’umanità",
    "language": "it",
    "level": "B1",
    "reviewStatus": "unchecked",
    "description": "Kl. 10/11 · Audio/Video auf der offiziellen Seite (externer Link). Videobotschaft der Regierung zur Aufnahme der italienischen Küche in die UNESCO-Liste (ca. 2–2,5 Minuten).",
    "topics": [
      "cucina",
      "cultura",
      "UNESCO"
    ],
    "cover": "wave",
    "estimatedMinutes": 12,
    "media": {
      "type": "link",
      "url": "https://www.governo.it/it/articolo/unesco-la-cucina-italiana-patrimonio-dellumanit-videomessaggio-del-presidente-meloni/30541",
      "provider": "Presidenza del Consiglio dei Ministri"
    },
    "transcriptPublic": false,
    "levelLabel": "Kl. 10/11",
    "sources": [
      {
        "kind": "external",
        "citation": "Presidenza del Consiglio dei Ministri: „UNESCO, la Cucina Italiana patrimonio dell'umanità: videomessaggio del Presidente Meloni“, www.governo.it, 10.12.2025. Video (Player der Seite) und amtlicher Wortlaut auf der verlinkten Seite. Texte von governo.it laut Note legali unter CC BY 3.0 IT (https://www.governo.it/it/note-legali); auf der Seite kein abweichender Hinweis (geprüft 24.12.2026). daje verlinkt nur und bettet nichts ein; zitiert werden nur einzelne Belegsätze in den Lösungen. Aufgaben von theis.",
        "url": "https://www.governo.it/it/articolo/unesco-la-cucina-italiana-patrimonio-dellumanit-videomessaggio-del-presidente-meloni/30541",
        "rights": "cleared"
      }
    ],
    "reviewNotes": [
      "Aufgaben nur aus dem amtlichen Wortlaut auf governo.it (abgerufen 24.12.2026); jede Lösung nennt den Belegsatz. Nicht am Video geprüft: Der Player der Seite ist ein YouTube-Video (Kanal Palazzo Chigi), YouTube ist im Arbeitsnetz gesperrt. Ob die gesprochene Fassung wörtlich dem Text entspricht, bitte einmal beim Anschauen prüfen.",
      "Ausschnitt: das ganze Video (Anfang bis Ende), keine Zeitmarken. Länge nicht gemessen; Schätzung aus der Wortzahl des Wortlauts (299 Wörter ≈ 2–2,5 min bei 120–140 Wörtern pro Minute).",
      "Auf der verlinkten Seite steht der Wortlaut unter dem Video. Für das Hören nur das Video zeigen bzw. erst nach dem Lösen mitlesen.",
      "Textsorte: Videobotschaft der Regierungschefin (politische Rede mit wertenden Aussagen). Die Aufgaben fragen nur Inhalte ab, keine Bewertung der Regierungspolitik."
    ],
    "teacherNotes": {
      "warmup": [
        "Lies zuerst alle Aufgaben und die Wörter zu dieser Übung.",
        "Öffne dann das Video auf governo.it. Unter dem Video steht der Text: Lies ihn erst, wenn du die Aufgaben gelöst hast."
      ],
      "steps": [
        "Wörter zur Übung vorentlasten (Liste „Wörter zu dieser Übung“).",
        "Aufgaben vor dem ersten Hören lesen lassen.",
        "Video auf governo.it zweimal abspielen (Beamer: nur den Player zeigen, den Wortlaut darunter nicht).",
        "Lösungen prüfen; die Belegsätze stehen in den Lösungen, der ganze Wortlaut auf der verlinkten Seite."
      ],
      "tips": [
        "Die Seite von governo.it lädt den Player von YouTube erst dort; in daje wird nichts eingebettet."
      ]
    },
    "vocabularyIds": [],
    "vocabulary": [
      {
        "id": "w1",
        "target": "il riconoscimento",
        "translations": [
          "die Anerkennung",
          "die Auszeichnung"
        ],
        "acceptedAnswers": [],
        "example": "Siamo i primi al mondo ad ottenere questo riconoscimento."
      },
      {
        "id": "w2",
        "target": "il patrimonio",
        "translations": [
          "das Erbe",
          "das (Kultur-)Gut"
        ],
        "acceptedAnswers": [],
        "example": "La cucina italiana è Patrimonio dell’Umanità."
      },
      {
        "id": "w3",
        "target": "tramandare",
        "translations": [
          "überliefern",
          "weitergeben"
        ],
        "acceptedAnswers": [],
        "example": "Un patrimonio che si tramanda di generazione in generazione."
      },
      {
        "id": "w4",
        "target": "la filiera agricola",
        "translations": [
          "die landwirtschaftliche Erzeugerkette"
        ],
        "acceptedAnswers": [],
        "example": "La nostra cucina nasce da filiere agricole."
      },
      {
        "id": "w5",
        "target": "il cuoco / la cuoca",
        "translations": [
          "der Koch / die Köchin"
        ],
        "acceptedAnswers": [],
        "example": "La maestria dei nostri cuochi."
      },
      {
        "id": "w6",
        "target": "il ristoratore",
        "translations": [
          "der Gastwirt",
          "der Restaurantbetreiber"
        ],
        "acceptedAnswers": [],
        "example": "I ristoratori e le loro squadre."
      },
      {
        "id": "w7",
        "target": "l’imitazione",
        "translations": [
          "die Nachahmung",
          "die Fälschung"
        ],
        "acceptedAnswers": [],
        "example": "Proteggere i prodotti da imitazioni.",
        "grammar": {
          "partOfSpeech": "noun",
          "gender": "feminine",
          "article": "l’"
        }
      },
      {
        "id": "w8",
        "target": "la concorrenza sleale",
        "translations": [
          "der unlautere Wettbewerb"
        ],
        "acceptedAnswers": [],
        "example": "Proteggerli da imitazioni e concorrenza sleale."
      }
    ],
    "questions": [
      {
        "id": "q1",
        "type": "single_choice",
        "prompt": "Qual è la notizia del messaggio?",
        "options": [
          {
            "id": "a",
            "text": "L’UNESCO ha riconosciuto la Cucina italiana Patrimonio dell’Umanità."
          },
          {
            "id": "b",
            "text": "In Italia apre un nuovo museo della cucina."
          },
          {
            "id": "c",
            "text": "Un cuoco italiano ha vinto un premio internazionale."
          }
        ],
        "correctOptionId": "a",
        "evidence": "Oggi l’UNESCO ha riconosciuto la Cucina italiana Patrimonio dell’Umanità.",
        "explanation": "Belegsatz: «Oggi l’UNESCO ha riconosciuto la Cucina italiana Patrimonio dell’Umanità.»"
      },
      {
        "id": "q2",
        "type": "true_false",
        "prompt": "Secondo il messaggio, l’Italia è il primo Paese al mondo a ottenere questo riconoscimento.",
        "answer": true,
        "evidence": "Siamo i primi al mondo ad ottenere questo riconoscimento, che onora quello che siamo, che onora la nostra identità.",
        "explanation": "Belegsatz: «Siamo i primi al mondo ad ottenere questo riconoscimento, che onora quello che siamo, che onora la nostra identità.»"
      },
      {
        "id": "q3",
        "type": "multiple_choice",
        "prompt": "Per gli italiani la cucina non è solo cibo. Che cos’è anche? Scegli le parole del messaggio.",
        "options": [
          {
            "id": "a",
            "text": "cultura"
          },
          {
            "id": "b",
            "text": "tradizione"
          },
          {
            "id": "c",
            "text": "moda"
          },
          {
            "id": "d",
            "text": "lavoro"
          },
          {
            "id": "e",
            "text": "ricchezza"
          },
          {
            "id": "f",
            "text": "sport"
          }
        ],
        "correctOptionIds": [
          "a",
          "b",
          "d",
          "e"
        ],
        "evidence": "È molto di più: è cultura, tradizione, lavoro, ricchezza.",
        "explanation": "Belegsatz: «È molto di più: è cultura, tradizione, lavoro, ricchezza.»"
      },
      {
        "id": "q4",
        "type": "true_false",
        "prompt": "Secondo il messaggio, la cucina italiana si tramanda di generazione in generazione.",
        "answer": true,
        "evidence": "Custodisce un patrimonio millenario che si tramanda di generazione in generazione.",
        "explanation": "Belegsatz: «Custodisce un patrimonio millenario che si tramanda di generazione in generazione.»"
      },
      {
        "id": "q5",
        "type": "note_fill",
        "prompt": "Completa gli appunti con i dati del messaggio.",
        "text": "Export agroalimentare: [[g1]] miliardi di euro\nAgricoltura: l’Italia è la [[g2]] economia in Europa per valore aggiunto",
        "gaps": [
          {
            "id": "g1",
            "acceptedAnswers": [
              "70",
              "settanta"
            ]
          },
          {
            "id": "g2",
            "acceptedAnswers": [
              "prima",
              "1a",
              "1ª"
            ]
          }
        ],
        "evidence": "Già oggi esportiamo 70 miliardi di euro di agroalimentare, e siamo la prima economia in Europa per valore aggiunto nell’agricoltura.",
        "explanation": "Belegsatz: «Già oggi esportiamo 70 miliardi di euro di agroalimentare, e siamo la prima economia in Europa per valore aggiunto nell’agricoltura.»"
      },
      {
        "id": "q6",
        "type": "short_answer",
        "prompt": "Da che cosa il riconoscimento aiuta a proteggere i prodotti italiani? Nomina una cosa.",
        "acceptedAnswers": [
          "imitazioni",
          "dalle imitazioni",
          "le imitazioni",
          "concorrenza sleale",
          "dalla concorrenza sleale",
          "la concorrenza sleale",
          "imitazioni e concorrenza sleale",
          "da imitazioni e concorrenza sleale",
          "dalle imitazioni e dalla concorrenza sleale"
        ],
        "modelAnswer": "imitazioni",
        "promptHelp": "Wovor schützt die Anerkennung die italienischen Produkte? Nenne eine Sache auf Italienisch.",
        "evidence": "È un primato che non può che inorgoglirci, che ci consegna uno strumento formidabile per valorizzare ancor di più i nostri prodotti, proteggerli con maggiore efficacia da imitazioni e concorrenza sleale.",
        "explanation": "Belegsatz: «È un primato che non può che inorgoglirci, che ci consegna uno strumento formidabile per valorizzare ancor di più i nostri prodotti, proteggerli con maggiore efficacia da imitazioni e concorrenza sleale.»"
      },
      {
        "id": "q7",
        "type": "multiple_choice",
        "prompt": "Con chi, secondo il messaggio, è stata vinta questa sfida? Scegli tutte le risposte giuste.",
        "options": [
          {
            "id": "a",
            "text": "con il popolo italiano"
          },
          {
            "id": "b",
            "text": "con gli italiani all’estero"
          },
          {
            "id": "c",
            "text": "con le grandi aziende straniere"
          },
          {
            "id": "d",
            "text": "con chi nel mondo ama la cultura italiana"
          }
        ],
        "correctOptionIds": [
          "a",
          "b",
          "d"
        ],
        "evidence": "Abbiamo vinto questa sfida insieme al popolo italiano, insieme ai nostri connazionali all’estero, insieme a tutti coloro che nel mondo amano la nostra cultura, la nostra identità e il nostro stile di vita.",
        "explanation": "Belegsatz: «Abbiamo vinto questa sfida insieme al popolo italiano, insieme ai nostri connazionali all’estero, insieme a tutti coloro che nel mondo amano la nostra cultura, la nostra identità e il nostro stile di vita.»"
      }
    ]
  },
  {
    "format": "theis-learning-package",
    "schemaVersion": "1.2",
    "kind": "listening",
    "id": "it-b2-gov-italofonia",
    "title": "La Comunità dell’Italofonia",
    "language": "it",
    "level": "B2",
    "reviewStatus": "unchecked",
    "description": "Kl. 12/13 · Abitur Teil A · Audio/Video auf der offiziellen Seite (externer Link). Videobotschaft der Regierung zur Gründung der Comunità dell’Italofonia, Hörverstehen im Stil von Abitur Teil A (ca. 3–3,5 Minuten).",
    "topics": [
      "lingua italiana",
      "cultura",
      "mondo"
    ],
    "cover": "wave",
    "estimatedMinutes": 18,
    "media": {
      "type": "link",
      "url": "https://www.governo.it/it/articolo/comunit-dell-italofonia-videomessaggio-del-presidente-meloni/30333",
      "provider": "Presidenza del Consiglio dei Ministri"
    },
    "transcriptPublic": false,
    "levelLabel": "Kl. 12/13 · Abitur Teil A",
    "sources": [
      {
        "kind": "external",
        "citation": "Presidenza del Consiglio dei Ministri: „Comunità dell’Italofonia, videomessaggio del Presidente Meloni“, www.governo.it, 18.11.2025. Video (Player der Seite) und amtlicher Wortlaut auf der verlinkten Seite. Texte von governo.it laut Note legali unter CC BY 3.0 IT (https://www.governo.it/it/note-legali); auf der Seite kein abweichender Hinweis (geprüft 24.12.2026). daje verlinkt nur und bettet nichts ein; zitiert werden nur einzelne Belegsätze in den Lösungen. Aufgaben von theis.",
        "url": "https://www.governo.it/it/articolo/comunit-dell-italofonia-videomessaggio-del-presidente-meloni/30333",
        "rights": "cleared"
      }
    ],
    "reviewNotes": [
      "Aufgaben nur aus dem amtlichen Wortlaut auf governo.it (abgerufen 24.12.2026); jede Lösung nennt den Belegsatz. Nicht am Video geprüft: Der Player der Seite ist ein YouTube-Video (Kanal Palazzo Chigi), YouTube ist im Arbeitsnetz gesperrt. Ob die gesprochene Fassung wörtlich dem Text entspricht, bitte einmal beim Anschauen prüfen.",
      "Ausschnitt: das ganze Video (Anfang bis Ende), keine Zeitmarken. Länge nicht gemessen; Schätzung aus der Wortzahl des Wortlauts (419 Wörter ≈ 3–3,5 min bei 120–140 Wörtern pro Minute).",
      "Auf der verlinkten Seite steht der Wortlaut unter dem Video. Für das Hören nur das Video zeigen bzw. erst nach dem Lösen mitlesen.",
      "Textsorte: Videobotschaft der Regierungschefin (politische Rede mit wertenden Aussagen). Die Aufgaben fragen nur Inhalte ab, keine Bewertung der Regierungspolitik."
    ],
    "teacherNotes": {
      "warmup": [
        "Lies zuerst alle Aufgaben und die Wörter zu dieser Übung.",
        "Öffne dann das Video auf governo.it. Unter dem Video steht der Text: Lies ihn erst, wenn du die Aufgaben gelöst hast."
      ],
      "steps": [
        "Wörter zur Übung vorentlasten (Liste „Wörter zu dieser Übung“).",
        "Aufgaben vor dem ersten Hören lesen lassen.",
        "Video auf governo.it zweimal abspielen (Beamer: nur den Player zeigen, den Wortlaut darunter nicht).",
        "Lösungen prüfen; die Belegsätze stehen in den Lösungen, der ganze Wortlaut auf der verlinkten Seite."
      ],
      "tips": [
        "Die Seite von governo.it lädt den Player von YouTube erst dort; in daje wird nichts eingebettet."
      ],
      "followUp": [
        "Quali immagini e quali ripetizioni rendono il messaggio più forte? Annota due esempi e spiega il loro effetto (orale o per iscritto)."
      ]
    },
    "vocabularyIds": [],
    "vocabulary": [
      {
        "id": "w1",
        "target": "l’italofonia",
        "translations": [
          "die Gemeinschaft der italienischsprachigen Länder und Menschen"
        ],
        "acceptedAnswers": [],
        "example": "La Comunità dell’Italofonia.",
        "grammar": {
          "partOfSpeech": "noun",
          "gender": "feminine",
          "article": "l’"
        }
      },
      {
        "id": "w2",
        "target": "la domanda (di)",
        "translations": [
          "die Nachfrage (nach)"
        ],
        "acceptedAnswers": [],
        "example": "La sempre crescente domanda d’Italia."
      },
      {
        "id": "w3",
        "target": "declinarsi",
        "translations": [
          "sich ausprägen",
          "sich zeigen (in verschiedenen Formen)"
        ],
        "acceptedAnswers": [],
        "example": "Una domanda che si declina in tante lingue."
      },
      {
        "id": "w4",
        "target": "sprigionare",
        "translations": [
          "freisetzen",
          "entfalten"
        ],
        "acceptedAnswers": [],
        "example": "Una lingua che sprigiona la sua missione culturale."
      },
      {
        "id": "w5",
        "target": "germogliare",
        "translations": [
          "keimen",
          "entstehen"
        ],
        "acceptedAnswers": [],
        "example": "Una lingua germogliata dalla sintesi di classicità e cristianesimo."
      },
      {
        "id": "w6",
        "target": "il pellegrino",
        "translations": [
          "der Pilger"
        ],
        "acceptedAnswers": [],
        "example": "Sulle vie dei pellegrini."
      },
      {
        "id": "w7",
        "target": "la dichiarazione comune",
        "translations": [
          "die gemeinsame Erklärung"
        ],
        "acceptedAnswers": [],
        "example": "Oggi firmiamo una Dichiarazione comune."
      },
      {
        "id": "w8",
        "target": "gettare le fondamenta",
        "translations": [
          "den Grundstein legen"
        ],
        "acceptedAnswers": [],
        "example": "Gettiamo le fondamenta di una nuova Comunità."
      },
      {
        "id": "w9",
        "target": "il senso di appartenenza",
        "translations": [
          "das Zugehörigkeitsgefühl"
        ],
        "acceptedAnswers": [],
        "example": "Il senso di appartenenza degli italiani all’estero."
      }
    ],
    "questions": [
      {
        "id": "q1",
        "type": "single_choice",
        "prompt": "Perché la Presidente dà il benvenuto a Roma ai Ministri e ai Capi delegazione?",
        "options": [
          {
            "id": "a",
            "text": "Hanno scelto di dare vita alla Comunità dell’Italofonia."
          },
          {
            "id": "b",
            "text": "Partecipano a un vertice sull’energia."
          },
          {
            "id": "c",
            "text": "Inaugurano una scuola italiana all’estero."
          }
        ],
        "correctOptionId": "a",
        "evidence": "Sono davvero molto contenta di dare il mio benvenuto a Roma a tutti voi, ai Ministri e ai Capi delegazione, che hanno accettato il nostro invito e scelto di dare vita insieme a noi alla Comunità dell’Italofonia.",
        "explanation": "Belegsatz: «Sono davvero molto contenta di dare il mio benvenuto a Roma a tutti voi, ai Ministri e ai Capi delegazione, che hanno accettato il nostro invito e scelto di dare vita insieme a noi alla Comunità dell’Italofonia.»"
      },
      {
        "id": "q2",
        "type": "single_choice",
        "prompt": "Qual è l’obiettivo di fondo dell’iniziativa?",
        "options": [
          {
            "id": "a",
            "text": "rispondere alla sempre crescente domanda d’Italia nel mondo"
          },
          {
            "id": "b",
            "text": "ridurre il numero delle lingue studiate in Europa"
          },
          {
            "id": "c",
            "text": "aprire nuove università italiane all’estero"
          }
        ],
        "correctOptionId": "a",
        "evidence": "È un’iniziativa nella quale crediamo molto, perché si pone un obiettivo di fondo: rispondere alla sempre crescente domanda d’Italia che c’è nel mondo.",
        "explanation": "Belegsatz: «È un’iniziativa nella quale crediamo molto, perché si pone un obiettivo di fondo: rispondere alla sempre crescente domanda d’Italia che c’è nel mondo.»"
      },
      {
        "id": "q3",
        "type": "multiple_choice",
        "prompt": "In quali campi c’è, secondo il messaggio, una «domanda d’Italia»? Scegli i campi nominati.",
        "options": [
          {
            "id": "a",
            "text": "la musica"
          },
          {
            "id": "b",
            "text": "il design"
          },
          {
            "id": "c",
            "text": "lo sport"
          },
          {
            "id": "d",
            "text": "la letteratura"
          },
          {
            "id": "e",
            "text": "l’agricoltura"
          },
          {
            "id": "f",
            "text": "il turismo"
          },
          {
            "id": "g",
            "text": "la moda"
          },
          {
            "id": "h",
            "text": "l’informatica"
          }
        ],
        "correctOptionIds": [
          "a",
          "b",
          "d",
          "f",
          "g"
        ],
        "evidence": "Dalla musica al design, dall’arte alla letteratura, dalla scienza all’industria, dal turismo alla moda.",
        "explanation": "Belegsatz: «Dalla musica al design, dall’arte alla letteratura, dalla scienza all’industria, dal turismo alla moda.»"
      },
      {
        "id": "q4",
        "type": "note_fill",
        "prompt": "Completa gli appunti.",
        "text": "Fuori dall’Italia l’italiano è parlato da oltre [[g1]] milioni di persone.\nPromuovono l’italiano all’estero gli Istituti di [[g2]] e le [[g3]] all’estero.\nIl bel canto e l’opera lirica: Patrimonio [[g4]] dell’umanità.",
        "gaps": [
          {
            "id": "g1",
            "acceptedAnswers": [
              "80",
              "ottanta"
            ]
          },
          {
            "id": "g2",
            "acceptedAnswers": [
              "Cultura"
            ]
          },
          {
            "id": "g3",
            "acceptedAnswers": [
              "scuole"
            ]
          },
          {
            "id": "g4",
            "acceptedAnswers": [
              "immateriale"
            ]
          }
        ],
        "evidence": "Perché fuori dai confini nazionali l’italiano è parlato da oltre 80 milioni di persone e si conferma una delle lingue più studiate al mondo, anche grazie al prezioso lavoro di promozione che portano avanti gli Istituti di Cultura e le scuole all’estero.",
        "explanation": "Belegsatz: «Perché fuori dai confini nazionali l’italiano è parlato da oltre 80 milioni di persone e si conferma una delle lingue più studiate al mondo, anche grazie al prezioso lavoro di promozione che portano avanti gli Istituti di Cultura e le scuole all’estero.»"
      },
      {
        "id": "q5",
        "type": "true_false",
        "prompt": "L’italiano, secondo il messaggio, è nato dalla sintesi di classicità e cristianesimo.",
        "answer": true,
        "evidence": "Se ci hanno ascoltato, è anche grazie alla nostra lingua, germogliata dalla sintesi di classicità e cristianesimo, resa viva nelle università, nei castelli, nei monasteri e sulle vie dei pellegrini.",
        "explanation": "Belegsatz: «Se ci hanno ascoltato, è anche grazie alla nostra lingua, germogliata dalla sintesi di classicità e cristianesimo, resa viva nelle università, nei castelli, nei monasteri e sulle vie dei pellegrini.»"
      },
      {
        "id": "q6",
        "type": "true_false",
        "prompt": "Secondo il messaggio, promuovere la lingua all’estero è meno importante che promuovere l’economia.",
        "answer": false,
        "evidence": "Perché la promozione della lingua e della cultura italiana all’estero è un investimento strategico, non meno importante della promozione della nostra offerta economica o industriale.",
        "explanation": "Belegsatz: «Perché la promozione della lingua e della cultura italiana all’estero è un investimento strategico, non meno importante della promozione della nostra offerta economica o industriale.»"
      },
      {
        "id": "q7",
        "type": "short_answer",
        "prompt": "Che cosa firmano oggi i partecipanti? Rispondi con due parole.",
        "acceptedAnswers": [
          "una Dichiarazione comune",
          "Dichiarazione comune",
          "la Dichiarazione comune",
          "una dichiarazione comune"
        ],
        "modelAnswer": "una Dichiarazione comune",
        "promptHelp": "Was unterschreiben die Teilnehmenden heute? Zwei Wörter auf Italienisch.",
        "evidence": "Oggi firmiamo una Dichiarazione comune fatta di impegni concreti e iniziative operative e gettiamo le fondamenta di una nuova Comunità, da costruire e alimentare insieme.",
        "explanation": "Belegsatz: «Oggi firmiamo una Dichiarazione comune fatta di impegni concreti e iniziative operative e gettiamo le fondamenta di una nuova Comunità, da costruire e alimentare insieme.»"
      },
      {
        "id": "q8",
        "type": "single_choice",
        "prompt": "Chi sono, secondo il messaggio, gli «Ambasciatori nel mondo» dell’amore per l’Italia?",
        "options": [
          {
            "id": "a",
            "text": "gli italiani all’estero"
          },
          {
            "id": "b",
            "text": "i diplomatici del Ministero degli Esteri"
          },
          {
            "id": "c",
            "text": "i turisti stranieri in Italia"
          }
        ],
        "correctOptionId": "a",
        "evidence": "Lo faremo potendo contare prima di tutto sull’energia, la passione e il senso di appartenenza degli italiani all’estero, che da sempre rappresentano gli Ambasciatori nel mondo dell’amore per la nostra Patria, la nostra lingua, la nostra cultura.",
        "explanation": "Belegsatz: «Lo faremo potendo contare prima di tutto sull’energia, la passione e il senso di appartenenza degli italiani all’estero, che da sempre rappresentano gli Ambasciatori nel mondo dell’amore per la nostra Patria, la nostra lingua, la nostra cultura.»"
      },
      {
        "id": "q9",
        "type": "single_choice",
        "prompt": "Con quale immagine finale la Presidente descrive la lingua italiana?",
        "options": [
          {
            "id": "a",
            "text": "un film in cui ogni parola è una scena"
          },
          {
            "id": "b",
            "text": "un ponte tra i popoli"
          },
          {
            "id": "c",
            "text": "una casa con molte finestre"
          }
        ],
        "correctOptionId": "a",
        "evidence": "Perché la lingua italiana è un film in cui ogni parola è una scena e ogni frase un capolavoro.",
        "explanation": "Belegsatz: «Perché la lingua italiana è un film in cui ogni parola è una scena e ogni frase un capolavoro.»"
      }
    ]
  },
  {
    "format": "theis-learning-package",
    "schemaVersion": "1.2",
    "kind": "listening",
    "id": "it-b2-gov-norcia-basilica",
    "title": "Norcia: la Basilica riapre",
    "language": "it",
    "level": "B2",
    "reviewStatus": "unchecked",
    "description": "Kl. 12/13 · Abitur Teil A · Audio/Video auf der offiziellen Seite (externer Link). Videobotschaft der Regierung zur Wiedereröffnung der Basilika San Benedetto in Norcia, Hörverstehen im Stil von Abitur Teil A (ca. 2 Minuten).",
    "topics": [
      "ricostruzione",
      "cultura",
      "Umbria"
    ],
    "cover": "wave",
    "estimatedMinutes": 18,
    "media": {
      "type": "link",
      "url": "https://www.governo.it/it/articolo/riapertura-della-basilica-di-san-benedetto-norcia-il-videomessaggio-del-presidente-meloni",
      "provider": "Presidenza del Consiglio dei Ministri"
    },
    "transcriptPublic": false,
    "levelLabel": "Kl. 12/13 · Abitur Teil A",
    "sources": [
      {
        "kind": "external",
        "citation": "Presidenza del Consiglio dei Ministri: „Riapertura della Basilica di San Benedetto a Norcia, il videomessaggio del Presidente Meloni“, www.governo.it, 31.10.2025. Video (Player der Seite) und amtlicher Wortlaut auf der verlinkten Seite. Texte von governo.it laut Note legali unter CC BY 3.0 IT (https://www.governo.it/it/note-legali); auf der Seite kein abweichender Hinweis (geprüft 24.12.2026). daje verlinkt nur und bettet nichts ein; zitiert werden nur einzelne Belegsätze in den Lösungen. Aufgaben von theis.",
        "url": "https://www.governo.it/it/articolo/riapertura-della-basilica-di-san-benedetto-norcia-il-videomessaggio-del-presidente-meloni",
        "rights": "cleared"
      }
    ],
    "reviewNotes": [
      "Aufgaben nur aus dem amtlichen Wortlaut auf governo.it (abgerufen 24.12.2026); jede Lösung nennt den Belegsatz. Nicht am Video geprüft: Der Player der Seite ist ein YouTube-Video (Kanal Palazzo Chigi), YouTube ist im Arbeitsnetz gesperrt. Ob die gesprochene Fassung wörtlich dem Text entspricht, bitte einmal beim Anschauen prüfen.",
      "Ausschnitt: das ganze Video (Anfang bis Ende), keine Zeitmarken. Länge nicht gemessen; Schätzung aus der Wortzahl des Wortlauts (266 Wörter ≈ 2–2,5 min bei 120–140 Wörtern pro Minute).",
      "Auf der verlinkten Seite steht der Wortlaut unter dem Video. Für das Hören nur das Video zeigen bzw. erst nach dem Lösen mitlesen.",
      "Textsorte: Videobotschaft der Regierungschefin (politische Rede mit wertenden Aussagen). Die Aufgaben fragen nur Inhalte ab, keine Bewertung der Regierungspolitik."
    ],
    "teacherNotes": {
      "warmup": [
        "Lies zuerst alle Aufgaben und die Wörter zu dieser Übung.",
        "Öffne dann das Video auf governo.it. Unter dem Video steht der Text: Lies ihn erst, wenn du die Aufgaben gelöst hast."
      ],
      "steps": [
        "Wörter zur Übung vorentlasten (Liste „Wörter zu dieser Übung“).",
        "Aufgaben vor dem ersten Hören lesen lassen.",
        "Video auf governo.it zweimal abspielen (Beamer: nur den Player zeigen, den Wortlaut darunter nicht).",
        "Lösungen prüfen; die Belegsätze stehen in den Lösungen, der ganze Wortlaut auf der verlinkten Seite."
      ],
      "tips": [
        "Die Seite von governo.it lädt den Player von YouTube erst dort; in daje wird nichts eingebettet."
      ],
      "followUp": [
        "Il messaggio usa molte ripetizioni («Oggi…», «una festa di…», «tutto è tornato…»). Trova due esempi e spiega quale effetto hanno (orale o per iscritto)."
      ]
    },
    "vocabularyIds": [],
    "vocabulary": [
      {
        "id": "w1",
        "target": "riaprire al culto",
        "translations": [
          "wieder für Gottesdienste öffnen"
        ],
        "acceptedAnswers": [],
        "example": "Oggi riapre al culto la Basilica di San Benedetto."
      },
      {
        "id": "w2",
        "target": "ferire",
        "translations": [
          "verletzen",
          "verwunden"
        ],
        "acceptedAnswers": [],
        "example": "Questa terra è stata ferita nel profondo."
      },
      {
        "id": "w3",
        "target": "le macerie",
        "translations": [
          "die Trümmer"
        ],
        "acceptedAnswers": [],
        "example": "Le macerie hanno coperto ogni cosa."
      },
      {
        "id": "w4",
        "target": "la ricostruzione",
        "translations": [
          "der Wiederaufbau"
        ],
        "acceptedAnswers": [],
        "example": "Grazie al rinnovato dinamismo della ricostruzione."
      },
      {
        "id": "w5",
        "target": "la rinascita",
        "translations": [
          "der Neubeginn",
          "die Wiedergeburt"
        ],
        "acceptedAnswers": [],
        "example": "Una festa di rinascita."
      },
      {
        "id": "w6",
        "target": "arrendersi",
        "translations": [
          "aufgeben",
          "sich ergeben"
        ],
        "acceptedAnswers": [],
        "example": "Un popolo che non si è mai arreso."
      },
      {
        "id": "w7",
        "target": "rialzarsi",
        "translations": [
          "wieder aufstehen"
        ],
        "acceptedAnswers": [],
        "example": "Ha trovato la forza per rialzarsi."
      },
      {
        "id": "w8",
        "target": "il patrono",
        "translations": [
          "der Schutzpatron"
        ],
        "acceptedAnswers": [],
        "example": "La Basilica del suo Patrono."
      },
      {
        "id": "w9",
        "target": "lo scrigno",
        "translations": [
          "das Schatzkästchen"
        ],
        "acceptedAnswers": [],
        "example": "Uno scrigno di identità."
      },
      {
        "id": "w10",
        "target": "custodire",
        "translations": [
          "bewahren",
          "behüten"
        ],
        "acceptedAnswers": [],
        "example": "Promettiamo di custodirlo e proteggerlo nei secoli."
      }
    ],
    "questions": [
      {
        "id": "q1",
        "type": "single_choice",
        "prompt": "Che cosa si celebra?",
        "options": [
          {
            "id": "a",
            "text": "la riapertura al culto della Basilica di San Benedetto"
          },
          {
            "id": "b",
            "text": "la posa della prima pietra di una nuova chiesa"
          },
          {
            "id": "c",
            "text": "l’inizio dei lavori di ricostruzione"
          }
        ],
        "correctOptionId": "a",
        "evidence": "Oggi riapre al culto la Basilica di San Benedetto, il cuore di questa città, uno dei simboli più maestosi, potenti dell’identità nazionale ed europea.",
        "explanation": "Belegsatz: «Oggi riapre al culto la Basilica di San Benedetto, il cuore di questa città, uno dei simboli più maestosi, potenti dell’identità nazionale ed europea.»"
      },
      {
        "id": "q2",
        "type": "note_fill",
        "prompt": "Completa gli appunti.",
        "text": "La festa è per Norcia, per l'[[g1]] e per l’Italia intera.\nLa terra è stata ferita [[g2]] anni fa.\nLa Basilica riapre nell’anno del [[g3]].",
        "gaps": [
          {
            "id": "g1",
            "acceptedAnswers": [
              "Umbria"
            ]
          },
          {
            "id": "g2",
            "acceptedAnswers": [
              "nove",
              "9"
            ]
          },
          {
            "id": "g3",
            "acceptedAnswers": [
              "Giubileo"
            ]
          }
        ],
        "evidence": "Una festa per Norcia, per l’Umbria, per l’Italia intera. Nove anni fa, questa terra è stata ferita, nel profondo, forse mai come lo era stato prima. Oggi celebriamo una festa di fede, una festa di rinascita, una festa di speranza, nell’anno del Giubileo.",
        "explanation": "Belegsatz: «Una festa per Norcia, per l’Umbria, per l’Italia intera. Nove anni fa, questa terra è stata ferita, nel profondo, forse mai come lo era stato prima. Oggi celebriamo una festa di fede, una festa di rinascita, una festa di speranza, nell’anno del Giubileo.»"
      },
      {
        "id": "q3",
        "type": "true_false",
        "prompt": "Secondo il messaggio, la distruzione è avvenuta lentamente, in molti giorni.",
        "answer": false,
        "evidence": "In pochi secondi, tutto è venuto giù, le macerie hanno coperto ogni cosa e tutto sembrava perduto, ma la morte, la distruzione, il dolore non hanno avuto l’ultima parola.",
        "explanation": "Belegsatz: «In pochi secondi, tutto è venuto giù, le macerie hanno coperto ogni cosa e tutto sembrava perduto, ma la morte, la distruzione, il dolore non hanno avuto l’ultima parola.»"
      },
      {
        "id": "q4",
        "type": "single_choice",
        "prompt": "Come descrive la Presidente il risultato della ricostruzione?",
        "options": [
          {
            "id": "a",
            "text": "Tutto è tornato com’era e dov’era."
          },
          {
            "id": "b",
            "text": "La Basilica è stata ricostruita in un altro luogo."
          },
          {
            "id": "c",
            "text": "È stato ricostruito solo il campanile."
          }
        ],
        "correctOptionId": "a",
        "evidence": "Nove anni dopo, grazie al rinnovato dinamismo della ricostruzione, tutto è tornato com’era, tutto è tornato dov’era.",
        "explanation": "Belegsatz: «Nove anni dopo, grazie al rinnovato dinamismo della ricostruzione, tutto è tornato com’era, tutto è tornato dov’era.»"
      },
      {
        "id": "q5",
        "type": "multiple_choice",
        "prompt": "Che tipo di festa è, secondo il messaggio? Scegli le tre definizioni.",
        "options": [
          {
            "id": "a",
            "text": "di fede"
          },
          {
            "id": "b",
            "text": "di rinascita"
          },
          {
            "id": "c",
            "text": "dello sport"
          },
          {
            "id": "d",
            "text": "di speranza"
          },
          {
            "id": "e",
            "text": "della musica"
          }
        ],
        "correctOptionIds": [
          "a",
          "b",
          "d"
        ],
        "evidence": "Oggi celebriamo una festa di fede, una festa di rinascita, una festa di speranza, nell’anno del Giubileo.",
        "explanation": "Belegsatz: «Oggi celebriamo una festa di fede, una festa di rinascita, una festa di speranza, nell’anno del Giubileo.»"
      },
      {
        "id": "q6",
        "type": "short_answer",
        "prompt": "Che cosa ha trovato il popolo nel dolore? Rispondi in italiano.",
        "acceptedAnswers": [
          "la forza",
          "forza",
          "la forza per rialzarsi",
          "forza per rialzarsi",
          "la forza di rialzarsi"
        ],
        "modelAnswer": "la forza",
        "promptHelp": "Was hat das Volk im Schmerz gefunden? Antworte auf Italienisch.",
        "evidence": "Un popolo orgoglioso che, nel dolore, ha trovato la forza per rialzarsi.",
        "explanation": "Belegsatz: «Un popolo orgoglioso che, nel dolore, ha trovato la forza per rialzarsi.»"
      },
      {
        "id": "q7",
        "type": "true_false",
        "prompt": "Secondo il messaggio, il popolo ferito nove anni fa non si è mai arreso.",
        "answer": true,
        "evidence": "Celebriamo la straordinaria forza di un popolo che nove anni fa è stato ferito, ma non si è mai arreso.",
        "explanation": "Belegsatz: «Celebriamo la straordinaria forza di un popolo che nove anni fa è stato ferito, ma non si è mai arreso.»"
      },
      {
        "id": "q8",
        "type": "single_choice",
        "prompt": "A chi «restituiamo» la Basilica del suo Patrono, secondo il messaggio?",
        "options": [
          {
            "id": "a",
            "text": "all’Europa"
          },
          {
            "id": "b",
            "text": "al mondo dello sport"
          },
          {
            "id": "c",
            "text": "ai turisti stranieri"
          }
        ],
        "correctOptionId": "a",
        "evidence": "Restituiamo all’Europa la Basilica del suo Patrono, promettiamo di custodirlo e proteggerlo nei secoli.",
        "explanation": "Belegsatz: «Restituiamo all’Europa la Basilica del suo Patrono, promettiamo di custodirlo e proteggerlo nei secoli.»"
      }
    ]
  }
];
