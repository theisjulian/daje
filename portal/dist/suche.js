'use strict';
/*
 * Suche über die ganze App (Ansicht „suche“): Grammatikthemen, Lektionen der Lernjahre, Wörter,
 * Hörübungen und Bereiche (Verben, Fortschritt, Einstellungen, Rechtliches …).
 * Deutsche Fachbegriffe finden die italienischen Themen („Konjunktiv“ → congiuntivo, „Zukunft“ → futuro).
 * Die Listen unten ordnen nur gängige Begriffe den Wörtern zu, die in den Thementiteln stehen; sie erfinden
 * keine Inhalte. Genutzt auch von der Grammatiksuche (grammatik.js) und der Schnellauswahl der Mappe (worksheet.js).
 *
 * Build 43 (L41-04/L41-05) – so wird die Liste gepflegt:
 *  - Links Suchbegriffe in der Grundform (Einzahl). Mehrzahl, Beugung („direktes“, „Modalverben“), Umlaut als ae/oe/ue
 *    und Zusammensetzungen („Reflexivformen“ → reflexiv) erkennt stamm() bzw. begriff() selbst.
 *  - Rechts Anfänge aus Thementiteln. Die REIHENFOLGE ist die Rangfolge: Das Thema zum ersten Anfang steht oben.
 *  - tests/vorbereitung43.test.cjs prüft: jeder Anfang rechts trifft mindestens ein Thema, kein Begriff steht doppelt.
 */
const dajeSuche = (() => {
  const norm = s =>
    String(s || '')
      .toLocaleLowerCase('de')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[’‘`´]/g, "'")
      .replace(/\s+/g, ' ')
      .trim();

  // [Suchbegriffe] → [Anfänge in Thementiteln, das Naheliegendste zuerst]
  const GRAMMATIK = [
    // Zeiten und Modi
    [['Perfekt', 'zusammengesetzte Vergangenheit', 'passé composé', 'present perfect'], ['il passato prossimo', 'mi sono alzato', 'è costato', 'passato prossimo', 'verbi riflessivi al passato']],
    [['Vergangenheit', 'Vergangenheitsform'], ['il passato prossimo', 'l’imperfetto', 'passato prossimo e', 'i tempi del passato', 'il trapassato', 'passato remoto']],
    [['Imperfekt', 'Präteritum', 'imparfait'], ['l’imperfetto', 'passato prossimo e imperfetto', 'imperfetto']],
    [['Plusquamperfekt', 'Vorvergangenheit'], ['il trapassato', 'trapassato']],
    [['historisches Perfekt', 'passé simple'], ['passato remoto']],
    [['Zukunft', 'Futur', 'future'], ['il futuro semplice', 'futuro']],
    [['Futur 2', 'Futur II', 'Vorzukunft'], ['futuro anteriore']],
    [['Gegenwart', 'Präsens', 'present tense'], ['i verbi in -are al presente', 'i verbi in', 'i verbi essere e stare', 'il verbo avere', 'venire, sapere', 'i verbi irregolari']],
    [['Konjunktiv', 'Möglichkeitsform', 'Subjunktiv', 'subjuntivo', 'subjonctif', 'subjunctive'], ['il congiuntivo presente', 'il congiuntivo', 'forme del congiuntivo', 'congiuntivo']],
    [['Konditional', 'Bedingungsform', 'würde', 'Würde-Form', 'conditional', 'conditionnel'], ['parlerei', 'vorrei', 'il condizionale', 'condizionale']],
    [['Bedingungssatz', 'Konditionalsatz', 'Wenn-Satz', 'If-Satz', 'If-Clause', 'Si-Satz', 'Se-Satz', 'Irrealis', 'frase ipotetica', 'ipotetica'], ['il periodo ipotetico']],
    [['Imperativ', 'Befehlsform', 'Aufforderung', 'Befehl'], ['l’imperativo (tu', 'l’imperativo', 'forme dell’imperativo', 'dimmi', 'imperativo']],
    [['Höflichkeitsform', 'Siezen', 'Anrede', 'Sie-Form'], ['la forma di cortesia', 'la cortesia', 'vorrei']],
    [['höflich bitten', 'höfliche Bitte'], ['vorrei', 'la cortesia']],
    [['Passiv', 'Leideform', 'Vorgangspassiv'], ['la forma passiva', 'il passivo', 'si impersonale e si passivante', 'passivo']],
    [['Gerundium', 'Verlaufsform', 'gérondif'], ['stare + gerundio', 'gerundio']],
    [['Partizip', 'Mittelwort'], ['il passato prossimo con essere e i participi', 'l’accordo del participio', 'gerundio e participi']],
    [['Partizip Perfekt', 'Partizip II', 'Partizip 2', 'participio passato'], ['il passato prossimo con essere e i participi', 'l’accordo del participio', 'gerundio e participi', 'il passato prossimo con avere']],
    [['Partizipialsatz', 'Partizipialkonstruktion', 'Gerundialkonstruktion'], ['gerundio e participi']],
    [['Infinitiv', 'Grundform'], ['dopo, senza, per', 'cominciare a', 'fare e lasciare', 'infinito']],
    [['Infinitiv mit Präposition', 'Infinitivkonstruktion', 'Infinitivsatz'], ['cominciare a', 'dopo, senza, per', 'fare e lasciare']],
    [['Zeitenfolge'], ['subordinate e sequenza dei tempi', 'la sequenza dei tempi']],
    [['Zeitform', 'Zeiten', 'Tempora', 'Tempus', 'tempi verbali'], ['i tempi del passato', 'la sequenza dei tempi', 'subordinate e sequenza dei tempi']],
    [['Indikativ'], ['indicativo o congiuntivo', 'subordinate e sequenza dei tempi']],
    [['indirekte Rede', 'Redewiedergabe', 'reported speech'], ['il discorso indiretto']],
    // Verben
    [['are ere ire', 'Verben auf are', 'Konjugationsklasse'], ['i verbi in']],
    [['Verb', 'Zeitwort'], ['i verbi in', 'i verbi', 'il verbo', 'verbi']],
    [['Hilfsverb', 'Hilfszeitwort', 'ausiliare', 'ausiliari', 'verbo ausiliare'], ['il passato prossimo con', 'è costato', 'i verbi essere e stare', 'il verbo avere', 'il passato prossimo dei verbi modali']],
    [['sein'], ['essere', 'i verbi essere']],
    [['haben'], ['il verbo avere', 'avere']],
    [['Modalverb', 'können', 'müssen', 'wollen', 'dürfen', 'sollen'], ['venire, sapere e i verbi modali', 'il passato prossimo dei verbi modali', 'vorrei, potrei']],
    [['unregelmäßig'], ['irregolari', 'venire, sapere', 'dare, dire', 'i verbi essere e stare', 'il verbo avere', 'il passato prossimo con essere e i participi irregolari']],
    [['unregelmäßiges Verb'], ['i verbi irregolari', 'venire, sapere', 'dare, dire', 'i verbi essere e stare', 'il verbo avere']],
    [['regelmäßiges Verb', 'regelmäßig'], ['i verbi in', 'il condizionale dei verbi regolari', 'verbi regolari']],
    [['reflexiv', 'rückbezüglich', 'pronominal', 'reflexives Verb', 'Reflexivverb', 'Reflexivpronomen'], ['i verbi riflessivi', 'mi sono alzato', 'verbi riflessivi', 'farcela']],
    [['unpersönlich', 'man', 'Man-Form'], ['qui si mangia', 'si impersonale']],
    [['gefallen', 'mögen', 'piacere'], ['(non) mi piace']],
    [['es gibt', 'da ist', 'da sind', 'c’è', 'ci sono'], ['c’è e ci sono']],
    [['Kausativ', 'veranlassen'], ['fare e lasciare']],
    [['Verb mit Infinitiv', 'Verb mit Präposition'], ['cominciare a']],
    // Artikel, Nomen, Adjektiv, Adverb
    [['Artikel', 'Begleiter'], ['l’articolo determinativo', 'l’articolo indeterminativo', 'il plurale: articolo', 'l’articolo partitivo', 'tutto + articolo', 'le preposizioni articolate', 'articoli']],
    [['Artikel vor Vokal', 'Vokal'], ['l’articolo determinativo singolare', 'l’articolo determinativo', 'l’articolo indeterminativo']],
    [['bestimmter Artikel', 'definiter Artikel', 'articolo determinativo'], ['l’articolo determinativo', 'il plurale: articolo', 'ripasso: articoli']],
    [['unbestimmter Artikel', 'indefiniter Artikel', 'articolo indeterminativo'], ['l’articolo indeterminativo', 'ripasso: articoli']],
    [['Teilungsartikel', 'Partitiv', 'partitive'], ['l’articolo partitivo', 'qualche e alcuni', 'le quantità']],
    [['Mehrzahl', 'Plural', 'Einzahl', 'Singular'], ['il plurale', 'l’articolo determinativo singolare', 'ripasso: articoli e accordo']],
    [['Nomen', 'Substantiv', 'Hauptwort', 'Genus', 'Geschlecht'], ['il plurale: articolo e nome', 'l’articolo determinativo', 'l’articolo indeterminativo']],
    [['Adjektiv', 'Eigenschaftswort'], ['gli aggettivi e la loro posizione', 'bello e la posizione', 'gli aggettivi', 'aggettivi, avverbi', 'bellissimo', 'articoli e accordo degli aggettivi']],
    [['Angleichung', 'Übereinstimmung', 'Kongruenz', 'accordo', 'concordanza'], ['l’accordo del participio', 'gli aggettivi e la loro posizione', 'ripasso: articoli e accordo', 'il passato prossimo con essere', 'accordo']],
    [['noch nicht', 'schon', 'bereits', 'schon einmal'], ['già e']],
    [['Adverb', 'Umstandswort'], ['aggettivi, avverbi', 'confrontare con gli avverbi', 'già e', 'molto, poco', 'buono e bene']],
    [['Steigerung', 'Komparativ', 'Vergleich', 'comparativo'], ['il comparativo', 'confrontare con gli avverbi', 'il superlativo relativo', 'il superlativo assoluto', 'descrivere e confrontare']],
    [['Superlativ'], ['il superlativo relativo', 'il superlativo assoluto', 'bellissimo']],
    [['Mengenangabe', 'Menge', 'Mengenwort', 'quantità'], ['le quantità', 'molto, poco', 'numeri e quantità', 'l’articolo partitivo', 'qualche e alcuni', 'una decina']],
    // Pronomen
    [['Pronomen', 'Fürwort'], ['i pronomi diretti', 'i pronomi', 'pronomi', 'la posizione dei pronomi', 'il pronome']],
    [['Personalpronomen', 'Subjektpronomen', 'persönliches Fürwort'], ['i pronomi soggetto', 'pronomi indiretti e pronomi tonici', 'i pronomi diretti', 'ci, ne e pronomi personali']],
    [['betontes Pronomen', 'pronomi tonici'], ['pronomi indiretti e pronomi tonici']],
    [['Objektpronomen'], ['i pronomi diretti', 'pronomi indiretti', 'lo aiuto', 'la posizione dei pronomi', 'i pronomi combinati', 'ripasso: pronomi diretti']],
    [['direktes Objektpronomen', 'direktes Objekt', 'direktes Pronomen', 'Akkusativ', 'Akkusativpronomen'], ['i pronomi diretti', 'lo aiuto', 'l’accordo del participio con i pronomi diretti', 'ripasso: pronomi diretti']],
    [['indirektes Objektpronomen', 'indirektes Objekt', 'indirektes Pronomen', 'Dativ', 'Dativpronomen'], ['pronomi indiretti e', 'dare, dire e i pronomi indiretti', 'lo aiuto', 'ripasso: pronomi diretti, indiretti']],
    [['Doppelpronomen', 'kombiniertes Pronomen', 'zwei Pronomen'], ['i pronomi combinati', 'combinati']],
    [['Stellung der Pronomen', 'Pronomenstellung'], ['la posizione dei pronomi', 'l’imperativo con i pronomi']],
    [['Possessivpronomen', 'Possessivum', 'besitzanzeigend'], ['i pronomi possessivi', 'gli aggettivi possessivi', 'i possessivi con', 'possessivi, tempo']],
    [['possessiv', 'Possessivbegleiter', 'Possessivadjektiv', 'Possessivartikel'], ['gli aggettivi possessivi', 'i possessivi con', 'i pronomi possessivi', 'possessivi, tempo']],
    [['Demonstrativpronomen', 'Demonstrativbegleiter', 'demonstrativ', 'hinweisend', 'dimostrativo', 'aggettivo dimostrativo', 'pronome dimostrativo'], ['questo, questa', 'quello: aggettivo', 'quello come']],
    [['Relativpronomen', 'Relativsatz', 'bezügliches Fürwort'], ['il pronome relativo che', 'il pronome relativo', 'le frasi relative', 'relativi', 'quello che e ciò che']],
    [['Indefinitpronomen', 'unbestimmtes Pronomen', 'indefinit', 'unbestimmtes Fürwort'], ['qualcuno', 'qualche e alcuni', 'tutto + articolo', 'chiunque']],
    [['Pronominaladverb', 'ci ne'], ['ci e ne', 'non ci credo', 'ci, ne']],
    // Präpositionen, Verknüpfung, Satz
    [['Präposition', 'Verhältniswort'], ['le preposizioni a e in', 'le preposizioni articolate', 'preposizioni nel racconto', 'ripasso: preposizioni', 'dopo, senza, per', 'articoli e preposizioni']],
    [['Präposition mit Artikel', 'Verschmelzung', 'verschmolzene Präposition', 'Artikelpräposition', 'zusammengezogene Präposition'], ['le preposizioni articolate', 'ripasso: preposizioni semplici e articolate']],
    [['Verneinung', 'Negation'], ['la negazione con non', 'non … niente', 'la doppia negazione', 'l’imperativo (tu, voi) e la negazione']],
    [['doppelte Verneinung', 'mehrteilige Verneinung'], ['non … niente', 'la doppia negazione']],
    [['Konjunktion', 'Bindewort', 'Konnektor', 'Verknüpfung', 'Bindewörter', 'congiunzione'], ['le frasi con quando e perché', 'coesione, connettivi', 'subordinate', 'verbi, connettivi', 'il congiuntivo nelle subordinate', 'collegare testi']],
    [['Nebensatz', 'Gliedsatz'], ['subordinate', 'il congiuntivo nelle subordinate', 'le frasi con quando e perché', 'le frasi relative']],
    [['Fragewort', 'Fragesatz', 'Fragen stellen', 'Frage', 'Interrogativpronomen', 'interrogativi'], ['le domande']],
    [['Satzstellung', 'Wortstellung', 'Satzbau'], ['la posizione dei pronomi', 'gli aggettivi e la loro posizione', 'mettere in rilievo', 'messa in rilievo']],
    [['Hervorhebung', 'Spaltsatz'], ['mettere in rilievo', 'messa in rilievo']],
    // Zahlen, Zeit, Wortbildung
    [['Uhrzeit', 'Uhr', 'Wochentag'], ['l’ora e i giorni']],
    [['Datum', 'Jahreszahl', 'Monat'], ['la data', 'date e anni']],
    [['Zahl', 'Grundzahl', 'Zahlwort', 'Kardinalzahl'], ['numeri e quantità', 'i numeri oltre cento', 'una decina', 'gli ordinali']],
    [['Zahlen bis 100', 'Zahlen bis 20'], ['numeri e quantità']],
    [['Ordnungszahl', 'Ordinalzahl'], ['gli ordinali']],
    [['Farbe', 'Farbadjektiv'], ['i colori']],
    [['Wortbildung', 'Vorsilbe', 'Nachsilbe', 'Suffix', 'Präfix'], ['aggettivi, avverbi e formazione', 'riconoscere la formazione', 'cameretta', 'cambiamento', 'un gattino', 'lessico, sinonimi']],
    [['Verkleinerungsform', 'Diminutiv'], ['un gattino', 'cameretta']],
    // Texte, Fertigkeiten, Prüfung
    [['Lesetext', 'Lesen', 'Textverständnis', 'Leseverstehen', 'Leseverständnis'], ['leseverstehen', 'leggere', 'informazioni e dialoghi', 'testi e forme']],
    [['Schreiben', 'Textproduktion', 'E-Mail schreiben', 'Aufsatz'], ['presentarsi e scrivere', 'scrivere', 'teil b', 'raccontare', 'grammatica per comprendere e scrivere']],
    [['sich vorstellen', 'vorstellen', 'Vorstellung'], ['presentarsi']],
    [['Personenbeschreibung', 'Beschreibung', 'beschreiben'], ['descrivere e confrontare persone']],
    [['Erzählung', 'erzählen', 'Nacherzählung'], ['raccontare', 'espressioni temporali e racconto', 'i tempi del passato nel racconto']],
    [['Statistik', 'Grafik', 'Diagramm'], ['leggere e presentare statistiche']],
    [['Argumentation', 'Erörterung', 'argumentieren', 'Stellungnahme'], ['leggere, argomentare', 'confrontare posizioni e argomentare']],
    [['Zusammenfassung', 'zusammenfassen'], ['leggere, analizzare e riassumere']],
    [['Wiederholung', 'wiederholen'], ['ripasso']],
    // Build 24 (S23-06): Prüfungsteile, wie sie auf der Startseite heißen
    [['Kolloquium', 'mündliche Prüfung', 'Referat'], ['colloquio']],
    [['Mediazione', 'Mediation', 'Sprachmittlung'], ['sprachmittlung', 'spiega a']],
    [['Abitur'], ['sprachmittlung', 'teil b', 'colloquio', 'leseverstehen']],
    [['Teil A'], []], // leer = nur als ganzes Wort suchen, keine Themen zuordnen
    [['Test'], []],
    [['Teil B'], ['teil b']]
  ];

  /* Sachthemen → ganze italienische Wörter in Lektions-, Übungs- und Hörtiteln (nicht nur im Thementitel). */
  const THEMEN = [
    [['Essen', 'Trinken', 'Lebensmittel', 'Küche', 'Kochen'], ['cibo', 'cucina', 'tiramisu']],
    [['Einkaufen', 'Einkauf'], ['spesa', 'acquisti']],
    [['Familie'], ['famiglia']],
    [['Schule'], ['scuola']],
    [['Urlaub', 'Ferien', 'Sommer'], ['vacanze', 'estate']],
    [['Reise', 'Reisen'], ['viaggio']],
    [['Stadt'], ['citta']],
    [['Kleidung', 'Mode'], ['vestiti']],
    [['Musik'], ['musica']],
    [['Freizeit', 'Hobby'], ['tempo libero']],
    [['Arbeit', 'Beruf', 'Berufswelt'], ['lavoro']],
    [['Umwelt', 'Nachhaltigkeit', 'Klima'], ['sostenibilita']],
    [['Migration', 'Emigration', 'Auswanderung', 'Einwanderung'], ['emigrazione', 'estero']],
    [['Internet', 'soziale Medien', 'Medien'], ['online', 'media', 'digitale']],
    [['Weihnachten'], ['natale']],
    [['Fest', 'Feste', 'Feiertag'], ['feste', 'tradizioni']],
    [['Rom'], ['roma']],
    [['Florenz'], ['firenze']],
    [['Mailand'], ['milano']],
    [['Turin'], ['torino']],
    [['Venedig'], ['venezia']],
    [['Toskana'], ['toscana']],
    [['Mafia'], ['mafie', 'legalita', 'falcone']],
    [['Kunst'], ['arte']],
    [['Landeskunde', 'Kultur', 'Italien'], ['lehrplanthemen']]
  ];

  /* Wörter, die nichts eingrenzen („Perfekt mit essere“, „Imperfekt oder Perfekt“) */
  const FUELL = new Set('oder und mit auf der die das den dem des ein eine einen einem einer eines fur bei zum zur vom von nach im am zu ohne als uber bis'.split(' '));
  const ohneUmlaut = w => w.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');
  /* Wörter eines Textes; Satzzeichen trennen („si-Satz“, „l’ora“, „stare + gerundio“), „e“ zählt nicht („Ci e ne“).
     Build 46 (N45-03): Mit „è“ verkürzte Wörter sind EIN Wort: „c’è“, „c'e“, „c e“ → ce, „dov’è“ → dove. Vorher blieb von „c’è“ nur „c“. */
  const woerter = s =>
    norm(s)
      .replace(/(^|[^\p{L}])c ?'? ?e(?!\p{L})/gu, '$1ce')
      .replace(/(^|[^\p{L}])cos'e(?!\p{L})/gu, '$1cosa')
      .replace(/(^|[^\p{L}])(\p{L}{1,4})'e(?!\p{L})/gu, '$1$2e')
      .split(/[^\p{L}\p{N}]+/u)
      .filter(w => w && w !== 'e');
  /* Grobe Grundform: Mehrzahl und Beugung ab, mindestens vier Buchstaben bleiben („Modalverben“ → modalverb) */
  const stamm = w => {
    const e = w.length > 4 && /^(.{4,}?)(?:ien|ie|ern|em|en|er|es|e|n|s)$/.exec(w);
    return e ? e[1] : w;
  };
  const eintrag = ([de, it]) => {
    const it2 = it.map(f => woerter(f).join(' '));
    return de.map(k => {
      const w = woerter(k).filter(x => !FUELL.has(x));
      return { k: norm(k), w: (w.length ? w : woerter(k)).map(stamm), it: it2 };
    });
  };
  const GR = GRAMMATIK.flatMap(eintrag), TH = THEMEN.flatMap(eintrag);
  const GR_MEHR = GR.filter(e => e.w.length > 1).sort((a, b) => b.w.length - a.w.length);

  /* Einzelnes Wort in einer Liste: genau (Grundform) → Anfang einer Zusammensetzung (längster Eintrag ab 6 Buchstaben,
     „Reflexivformen“) → angefangenes Wort beim Tippen (ab 4 Buchstaben, „Konj“). */
  function begriff(liste, wort, teile = true) {
    const formen = [...new Set([wort, ohneUmlaut(wort)])];
    for (const w of formen) {
      const s = stamm(w);
      const genau = liste.filter(e => e.w.length === 1 && (e.w[0] === s || e.k === w));
      if (genau.length) return { it: genau.flatMap(e => e.it), malus: 0, leer: genau.every(e => !e.it.length) };
    }
    if (teile) for (const w of formen) {
      const teil = liste.filter(e => e.w.length === 1 && e.w[0].length >= 6 && w.startsWith(e.w[0])).sort((a, b) => b.w[0].length - a.w[0].length)[0];
      if (teil) return { it: teil.it, malus: 0 };
    }
    if (wort.length >= 4) {
      const anfang = liste.filter(e => e.k.startsWith(wort));
      if (anfang.length) return { it: [...new Set(anfang.flatMap(e => e.it))], malus: 2 };
    }
    return { it: [], malus: 0 };
  }

  /* L41-05: Klasse, Lernjahr und Lektion sind keine Suchwörter, sondern grenzen ein („passato prossimo Kl. 9“, „2. Lernjahr“). */
  const ZAHLWORT = { erst: 1, zweit: 2, dritt: 3, viert: 4, funft: 5, sechst: 6, primo: 1, secondo: 2, terzo: 3, quarto: 4, quinto: 5, sesto: 6 };
  const KLASSE = '(?:klassenstufe|jahrgangsstufe|klassen|klasse|classe|jgst|kl)\\.?';
  function zerlegen(query) {
    let rest = ' ' + norm(query) + ' ';
    let jahre = null, lektion = null, wunsch = 0;
    const nimm = (re, fn) => (rest = rest.replace(re, (...m) => (fn(m), ' ')));
    const klasse = (...n) => (jahre = [...(jahre || []), ...n.filter(Boolean).map(x => (+x >= 8 && +x <= 13 ? +x - 7 : -1))]);
    const lernjahr = (...n) => (jahre = [...(jahre || []), ...n.filter(Boolean).map(Number)]);
    nimm(new RegExp(`\\s${KLASSE}\\s*(\\d{1,2})[a-e]?(?:\\s*[/+–-]\\s*(\\d{1,2}))?(?=[\\s,;.])`, 'g'), m => klasse(m[1], m[2]));
    nimm(new RegExp(`\\s(\\d{1,2})[a-e]?\\.?(?:\\s*[/+–-]\\s*(\\d{1,2})\\.?)?\\s*${KLASSE}(?=[\\s,;])`, 'g'), m => klasse(m[1], m[2]));
    nimm(/\slernjahr\s*(\d)(?:\s*\/\s*(\d))?(?=[\s,;.])/g, m => lernjahr(m[1], m[2]));
    nimm(/\s(\d)\.?(?:\s*\/\s*(\d)\.?)?\s*lernjahr(?=[\s,;])/g, m => lernjahr(m[1], m[2]));
    nimm(/\s(erst|zweit|dritt|viert|funft|sechst)e[ns]?\s+lernjahr(?=[\s,;])/g, m => lernjahr(ZAHLWORT[m[1]]));
    nimm(/\s(primo|secondo|terzo|quarto|quinto|sesto)\s+anno(?=[\s,;])/g, m => lernjahr(ZAHLWORT[m[1]]));
    nimm(/\soberstufe(?=[\s,;])/g, () => lernjahr(4, 5, 6));
    nimm(/\s(?:lektion|unita|unit|kapitel|lezione)\.?\s*(\d{1,2})(?=[\s,;.])/g, m => (lektion = +m[1]));
    nimm(/\s(\d{1,2})\.\s*(?:lektion|unita|kapitel|lezione)(?=[\s,;])/g, m => (lektion = +m[1]));
    // „passato prossimo 9“: nur bevorzugen, nicht ausschließen
    if (!jahre && /\p{L}/u.test(rest)) nimm(/\s(8|9|1[0-3])\s*$/, m => (wunsch = +m[1] - 7));
    return { jahre, lektion, wunsch, rest: rest.replace(/\s+/g, ' ').trim() };
  }

  /* Suchbegriff in Gruppen: jede Gruppe muss treffen – das Wort selbst oder ein zugeordneter Begriff.
     kurz: Wörter bis drei Buchstaben auch am Wortanfang („Rom“ → „romanzo“); sonst nur als ganzes Wort (L41-04). */
  function lesen(query, kurz = false) {
    const z = zerlegen(query);
    let ws = woerter(z.rest).filter(w => w.length >= 2);
    const ohne = ws.filter(w => !FUELL.has(w));
    if (ohne.length) ws = ohne;
    const st = ws.map(w => stamm(ohneUmlaut(w))), st2 = ws.map(stamm);
    const frei = ws.map(() => true);
    const gruppen = [];
    // Mehrwortbegriffe zuerst („indirekte Rede“, „direktes Objektpronomen“, „es gibt“)
    for (const e of GR_MEHR)
      for (let i = 0; i + e.w.length <= ws.length; i++)
        if (e.w.every((w, j) => frei[i + j] && (w === st[i + j] || w === st2[i + j]))) {
          gruppen.push({ wort: ws.slice(i, i + e.w.length).join(' '), gr: { it: e.it, malus: 0, leer: !e.it.length }, th: { it: [] } });
          e.w.forEach((_, j) => (frei[i + j] = false));
        }
    ws.forEach((w, i) => frei[i] && gruppen.push({ wort: w, gr: begriff(GR, w), th: begriff(TH, w, false) }));
    return { ...z, kurz, gruppen, text: woerter(z.rest).filter(w => !FUELL.has(w)).join(' ') };
  }

  // Text zum Vergleichen: „ wort wort “; Anfang eines Worts = Leerzeichen davor
  const flach = s => ' ' + woerter(s).join(' ') + ' ';
  /* Rang des Worts in einem Text: 0 ganzes Wort, 3 Wortanfang (auch ohne italienische Endung), 6 mitten im Wort, -1 nichts */
  function wortRang(h, w, kurz) {
    if (h.includes(' ' + w + ' ')) return 0;
    if (w.length <= 3 && !kurz) return -1;
    if (h.includes(' ' + w)) return 3;
    // gebeugt: articolo/articoli – aber nicht „articolate“
    if (w.length >= 6 && /[aeio]$/.test(w) && new RegExp(' ' + w.replace(/[aeio]+$/, '') + '[aeio]{1,2} ').test(h)) return 3;
    return w.length >= 5 && h.includes(w) ? 6 : -1;
  }
  /* Punkte (kleiner = besser, -1 = kein Treffer). Der Titel zählt vor Lektion und Übungstiteln (rest), diese vor dem Lehrplanbezug.
     Fachbegriffe gelten nur im Titel (sonst fände „Zukunft“ jedes Thema der Lektion „Lavoro e futuro“); fach = false schaltet sie ab. */
  function punkte(a, titel, rest = '', fach = true, plan = '') {
    let sum = 0;
    for (const g of a.gruppen) {
      let best = Infinity;
      const kurz = a.kurz && !g.gr.leer;
      const nimm = n => (best = Math.min(best, n));
      const wort = h => (g.gr.leer ? (h.includes(' ' + g.wort + ' ') ? 0 : -1) : wortRang(h, g.wort, kurz));
      const r = wort(titel);
      if (r >= 0) nimm(r);
      if (fach) g.gr.it.forEach((f, i) => titel.includes(' ' + f) && nimm(1 + Math.min(i, 12) + g.gr.malus));
      g.th.it.forEach(f => titel.includes(' ' + f + ' ') && nimm(2));
      if (best === Infinity && rest) {
        const r2 = wort(rest);
        if (r2 >= 0) nimm(20 + r2);
        g.th.it.forEach(f => rest.includes(' ' + f + ' ') && nimm(20));
        if (best === Infinity && plan && !g.gr.leer && wort(plan) >= 0) nimm(40);
      }
      if (best === Infinity) return -1;
      sum += best;
    }
    // genauer Titel, dann Titel mit der ganzen Eingabe
    if (a.text) sum += titel === ' ' + a.text + ' ' ? -40 : titel.includes(' ' + a.text + ' ') ? -10 : 0;
    return sum + 50;
  }
  const index = new Map(); // Thementexte (≈ 200 Themen, 1.600 Übungstitel) nicht bei jeder Taste neu zerlegen
  function themaText(t) {
    const k = t.id + '|' + t.items.length + '|' + t.title;
    if (!index.has(k)) {
      const ea = typeof grTopicEA === 'function' && grTopicEA(t) ? ' eA erhöhtes Anforderungsniveau' : '';
      index.set(k, { titel: flach(t.title), rest: flach([t.unit, t.section, ...t.items.map(x => x.title)].join(' ') + ea), plan: flach(t.curriculum) });
    }
    return index.get(k);
  }
  const lektionVon = u => (/^\d+/.test(u || '') ? parseInt(u, 10) : -1);
  function themaPunkte(a, t) {
    if (a.jahre && !a.jahre.includes(t.band)) return -1;
    if (a.lektion !== null && lektionVon(t.unit) !== a.lektion) return -1;
    if (!a.gruppen.length) return a.jahre || a.lektion !== null ? 50 : -1;
    const x = themaText(t);
    return punkte(a, x.titel, x.rest, true, x.plan);
  }
  /* Themen zu einer Eingabe, das Naheliegendste zuerst; bei Gleichstand die eigene Klasse, dann Lehrwerksfolge. */
  function themenA(a, liste) {
    const lj = a.wunsch || (typeof klassenLernjahr === 'function' ? klassenLernjahr() : 0);
    return liste
      .map((t, i) => [t, themaPunkte(a, t), i])
      .filter(x => x[1] >= 0)
      .sort((x, y) => (a.wunsch ? (y[0].band === lj) - (x[0].band === lj) : 0) || x[1] - y[1] || (y[0].band === lj) - (x[0].band === lj) || x[2] - y[2])
      .map(x => x[0]);
  }
  /* Ein Buchstabe daneben („passato prosimo“): nur wenn sonst nichts gefunden wird und das Wort lang genug ist. */
  function fastGleich(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    const x = a.slice(i), y = b.slice(i);
    return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
  }
  function verbessert(query, liste) {
    const bekannt = [...new Set([...GR.map(e => e.k).filter(k => !k.includes(' ')), ...liste.flatMap(t => woerter(t.title))])].filter(w => w.length >= 6);
    let neu = false;
    const q = woerter(query).map(w => {
      if (w.length < 6 || bekannt.includes(w)) return w;
      const v = bekannt.find(b => fastGleich(w, b));
      if (v) neu = true;
      return v || w;
    });
    return neu ? q.join(' ') : '';
  }
  function themen(query, liste) {
    if (!norm(query)) return liste;
    for (const kurz of [false, true]) {
      const out = themenA(lesen(query, kurz), liste);
      if (out.length) return out;
    }
    const v = verbessert(query, liste);
    return v ? themenA(lesen(v), liste) : [];
  }
  /* Freier Text (Hörübung, Lektion, Übungstitel, Wortliste) */
  const passt = (a, text) => !!a.gruppen.length && punkte(a, flach(text), '', false) >= 0;
  /* Mappe „Thema oder Stichwort“: eine Übung passt, wenn ihr Thema im Titel passt oder sie selbst das Wort nennt. */
  function uebungen(query, liste) {
    const alle = typeof grTopics === 'function' ? new Map(grTopics().map(t => [t.id, t])) : new Map();
    const lauf = q => {
      for (const kurz of [false, true]) {
        const a = lesen(q, kurz);
        const tp = new Map([...alle.values()].map(t => {
          const jahr = !a.jahre || a.jahre.includes(t.band);
          const lek = a.lektion === null || lektionVon(t.unit) === a.lektion;
          return [t.id, !jahr || !lek ? -1 : a.gruppen.length ? (punkte(a, themaText(t).titel) >= 0 ? 1 : 0) : 1];
        }));
        const out = liste.filter(x => {
          const p = x.grammar ? tp.get(x.grammar.topic) ?? 0 : a.jahre || a.lektion !== null ? -1 : 0;
          return p > 0 || (p === 0 && passt(a, [x.title, x.description, ...(x.topics || [])].join(' ')));
        });
        if (out.length) return out;
      }
      return [];
    };
    const out = lauf(query);
    if (out.length) return out;
    const v = verbessert(query, [...alle.values()]);
    return v ? lauf(v) : [];
  }

  // Bereiche und Seiten: Stichwörter → Ziel (vorhandene Knöpfe/Handler)
  const AREAS = [
    { t: 'Lehrplan', s: 'Alle Übungen nach dem LehrplanPLUS geordnet', i: 'grammatik', a: 'data-lp-sicht="plan"', k: 'lehrplan lehrplanplus isb jahrgangsstufe kompetenzen themengebiete progression curriculum programma etappen kapitel' },
    { t: 'Verben', s: 'Alle Zeiten üben, gestaffelt nach Lernjahr', i: 'verben', a: 'data-nav="verben"', k: 'verben verb konjugation konjugieren verbtabelle zeiten zeitformen verbformen coniugazione verbi' },
    { t: 'Zahlen, Uhrzeit, Datum', s: 'Hören, lesen, schreiben', i: 'zahlen', a: 'data-nav="zahlen"', k: 'zahlen uhrzeit datum numeri ora wie spät 20 100 1000' },
    { t: 'Neu würfeln', s: 'Artikel, Plural, Endungen mit immer neuen Wörtern', i: 'wuerfeln', a: 'data-nav="wuerfeln"', k: 'wurfeln würfeln artikel plural endungen' },
    { t: 'Wortschatz', s: 'Vokabeln nach Lernjahr und Lektion', i: 'vokabeln', a: 'data-nav="vokabeln"', k: 'wortschatz vokabeln wörter wortliste lehrbuch buch lektion unita vocaboli lessico vokabeltest wortschatztest wörtertest vokabelabfrage test abfragen' },
    { t: 'Wörter nachschlagen', s: 'In allen Listen suchen', i: 'vokabeln', a: 'data-nav="wortschatz"', k: 'nachschlagen worterbuch wörterbuch ubersetzen übersetzen bedeutung' },
    { t: 'Hörverstehen', s: 'Übungen mit Video oder Audio', i: 'hoeren', a: 'data-nav="hoeren"', k: 'hören hörverstehen hörübung hörtext hörmaterial video audio ascolto listening' },
    { t: 'Prüfungstraining', s: 'Übungen im Format der CILS', i: 'pruefung', a: 'data-nav="pruefung"', k: 'prufung prüfung prufungstraining cils zertifikat test esame' },
    { t: 'Mein Fortschritt', s: 'Was du kannst, was als Nächstes dran ist', i: 'fortschritt', a: 'data-nav="fortschritt"', k: 'fortschritt lernstand statistik starken stärken schwachen schwächen kann ich ergebnisse' },
    { t: 'Merkliste', s: 'Gemerkte Übungen', i: 'sammlung', a: 'data-nav="sammlung"', k: 'merkliste gemerkt merken favoriten lesezeichen sammlung' },
    { t: 'Verlauf', s: 'Zuletzt geöffnet', i: 'verlauf', a: 'data-nav="verlauf"', k: 'verlauf zuletzt weitermachen gestern' },
    { t: 'Quellenverzeichnis', s: 'Lehrplan und Forschung hinter daje', i: 'hilfe', a: 'data-tip-view="quellen"', k: 'quellen quellenverzeichnis studien forschung lehrplan literatur belege' },
    { t: 'Lerntipps', s: 'So lernst du sinnvoll', i: 'hilfe', a: 'data-nav="hilfe"', k: 'lerntipps tipps hilfe lernen lernmethode' },
    { t: 'Einstellungen', s: 'Schrift, Textgröße, Farbe, Sprache, Tagesziel', i: 'einstellungen', a: 'data-settings-open', k: 'einstellungen schrift schriftart schriftgrosse schriftgröße textgrosse textgröße grosser größer farbe farbwelt dunkel hell dark modus sprache oberflache oberfläche tagesziel darstellung anweisungen' },
    { t: 'Konto', s: 'Anmelden, Lernstand auf allen Geräten', i: 'account', a: 'data-acc-open', k: 'konto anmelden registrieren passwort abmelden login profil' },
    { t: 'Rechtliches und Quellen', s: 'Impressum, Datenschutz, Lizenzen, Bildnachweise', i: 'quellen', a: 'data-legal=""', k: 'quellen lizenzen lizenz impressum datenschutz bildnachweise urheber copyright rechtliches open source' },
    { t: 'Unterrichtsmappe', s: 'Übungen sammeln, Arbeitsblatt und Lösung drucken', i: 'mappe', a: 'data-ws-open="1"', k: 'mappe unterrichtsmappe arbeitsblatt lösungsblatt drucken druck pdf word lösung lösungen stunde stundenplanung planen differenzierung differenzieren niveaus stufen beamer projektor schulaufgabe stegreifaufgabe extemporale ex klausur kurzarbeit klassenarbeit wiederholung', teach: true },
    { t: 'Vertretungsstunde', s: 'Blatt, Lösung und QR-Code', i: 'verlauf', a: 'data-ws-vertretung', k: 'vertretung vertretungsstunde vertreten', teach: true },
    { t: 'Mit Klasse teilen', s: 'Link und QR-Code für die Mappe', i: 'qr', a: 'data-ws-link', k: 'klasse starten klassenlink link qr qr-code teilen sitzung klassensitzung', teach: true },
    { t: 'Klassensitzungen', s: 'Wer arbeitet woran?', i: 'klassen', a: 'data-nav="klassen"', k: 'klassensitzungen sitzungen ergebnisse live klasse', teach: true },
    { t: 'Eigene Übungen', s: 'Mit KI oder selbst erstellen', i: 'ki', a: 'data-nav="redaktion"', k: 'eigene ubungen übungen erstellen ki redaktion import', teach: true },
    { t: 'CILS-Aufgaben erstellen', s: 'Mit KI, für das Prüfungstraining', i: 'cils', a: 'data-nav="cils"', k: 'cils generator training cils-training prufungsaufgaben prüfungsaufgaben erstellen', teach: true }
  ];

  const item = (attrs, ico, title, sub, lang) =>
    `<li><button class="su-item" ${attrs}><span class="su-ico">${icon(ico)}</span><span class="su-txt"><b${lang ? ` lang="${lang}"` : ''}>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="su-go" aria-hidden="true">›</span></button></li>`;
  const group = (title, rows, more = '') => (rows.length ? `<section class="su-group"><h2>${title}</h2><ul class="su-list">${rows.join('')}</ul>${more}</section>` : '');
  const gradeOf = b => (b ? 'Kl. ' + (b + 7) + ' · ' + b + '. Lernjahr' : ''); // L23: überall „Kl. 8 · 1. Lernjahr“

  /* Bereiche: jedes Wort ist Anfang eines Stichworts oder – ab fünf Buchstaben – eine Zusammensetzung damit („Vokabelliste“).
     Kurze Wörter (zwei Buchstaben) nur ganz („Ex“, „KI“). */
  const bereichWorte = AREAS.map(a => [...new Set(woerter(a.t + ' ' + a.k))]);
  const bereichPasst = (i, tokens) => tokens.every(t => bereichWorte[i].some(k => k === t || (t.length >= 3 && k.startsWith(t)) || (k.length >= 5 && t.startsWith(k))));

  let query = '';
  function results(q) {
    const nq = norm(q);
    if (nq.length < 2)
      return `<section class="su-group"><h2>Zum Beispiel</h2><div class="chip-row su-tips">${['Perfekt', 'Konjunktiv', 'Artikel', 'Zukunft', 'Lektion 3', 'Uhrzeit', 'Fortschritt']
        .map(t => `<button class="chip" data-su-q="${t}">${t}</button>`)
        .join('')}</div></section>`;
    // Erst streng, dann mit angefangenen kurzen Wörtern, zuletzt mit einem Tippfehler („passato prosimo“)
    const liste = lernSprache() === 'it' && typeof grTopics === 'function' ? grTopics() : [];
    let html = treffer(q, lesen(q), liste) || treffer(q, lesen(q, true), liste);
    if (!html) {
      const v = verbessert(q, liste);
      html = v ? treffer(v, lesen(v), liste) : '';
      if (html) html = `<p class="small muted su-statt"><span>Gezeigt werden Treffer für</span> <b>${esc(v)}</b></p>` + html;
    }
    return (
      html ||
      `<section class="empty su-empty has-ico"><span class="empty-ico" aria-hidden="true">${typeof icon === 'function' ? icon('suche') : ''}</span><h2>Nichts gefunden.</h2><p>Versuch ein anderes Wort, auf Deutsch oder Italienisch. Zum Beispiel:</p><div class="chip-row su-tips">${['Perfekt', 'congiuntivo', 'Artikel', 'Lektion 3']
        .map(t => `<button class="chip" data-su-q="${t}">${t}</button>`)
        .join('')}</div></section>`
    );
  }
  function treffer(q, a, liste) {
    const teacher = isTeacher();
    const it = lernSprache() === 'it';
    const nq = norm(a.rest);
    const tokens = a.gruppen.flatMap(g => g.wort.split(' '));
    // Prüfungstraining ohne freigegebene Übungen: für Lernende nicht anbieten (wie im Menü, pruefung.js dajeMarkPruefung)
    const ptLeer = document.documentElement.dataset.pruefung === 'leer';
    const areas = AREAS.filter((x, i) => tokens.length && (teacher || !x.teach) && (teacher || !ptLeer || x.i !== 'pruefung') && bereichPasst(i, tokens))
      .slice(0, 4)
      .map(x => item(x.a, x.i, x.t, x.s));
    // Grammatik: Reihenfolge nach Rang (punkte), dann eigener Jahrgang, dann Lehrwerksfolge
    const lj = a.wunsch || (typeof klassenLernjahr === 'function' ? klassenLernjahr() : 0);
    const topics = themenA(a, liste);
    const gram = topics.slice(0, 10).map(t => item(`data-gr-topic="${esc(t.id)}"`, 'grammatik', t.title, [gradeOf(t.band), t.unit].filter(Boolean).join(' · '), t.lang));
    const gramMore = topics.length > 10 ? `<button class="quiet su-more" data-su-gr="${esc(q)}">Alle ${topics.length} Themen in der Grammatik</button>` : '';
    // Wortschatz: Lektionen („Lektion 3“, „Unità 3“, „Klasse 9“ oder Titelwort) und einzelne Wörter
    const jahrVon = u => (u.grade ? u.grade - 7 : 0);
    // Build 46 (N45-14): „Wörter Lektion 2 Klasse 9“ – das Wort „Wörter“ grenzt eine Lektion nicht ein
    const u0 = a.jahre || a.lektion !== null ? { ...a, gruppen: a.gruppen.filter(g => !/^(wort|worter|wortschatz|vokabeln?|vocaboli|lessico)$/.test(g.wort)) } : a;
    const units = (it && typeof wsLektionen === 'function' ? wsLektionen() : [])
      .filter(u => u && u.unit && (!a.jahre || a.jahre.includes(jahrVon(u))) && (a.lektion === null || lektionVon(u.unit) === a.lektion) && (u0.gruppen.length ? passt(u0, u.unit + ' ' + u.book) : a.jahre || a.lektion !== null))
      .map((u, i) => [u, i])
      .sort(([x, i], [y, j]) => (jahrVon(y) === lj) - (jahrVon(x) === lj) || i - j)
      .map(([u]) => u);
    const vocab = units.slice(0, 6).map(u => item(`data-su-unit="${esc(u.coll)}" data-su-u="${esc(u.unit)}"`, 'vokabeln', u.book + ' · ' + u.unit, [u.grade ? 'Klasse ' + u.grade : u.sub, plural(u.n, 'Wort', 'Wörter')].filter(Boolean).join(' · '), 'it'));
    let words = 0;
    if (nq.length >= 3)
      for (const x of contentList('vocabulary')) {
        for (const w of x.entries) if (norm(w.target + ' ' + w.translations.join(' ')).includes(nq)) words++;
        if (words >= 99) break;
      }
    if (words) vocab.push(item(`data-su-word="${esc(a.rest)}"`, 'vokabeln', 'Wörter nachschlagen', `„${a.rest}“ · ` + (words >= 99 ? 'Viele Treffer in den Wortlisten' : `${words} Treffer in den Wortlisten`)));
    // Hörverstehen
    const lang = lernSprache();
    const listen = contentList('listening')
      .filter(x => x.language === lang && passt(a, [x.title, x.description, x.level, ...(x.topics || [])].join(' ')))
      .slice(0, 5)
      .map(x => item(`data-lesson="${esc(x.id)}"`, 'hoeren', x.title, [x.level, plural(x.questions.length, 'Aufgabe', 'Aufgaben')].join(' · '), x.language));
    // Build 24 (S23-06): einzelne Übungen, deren eigener Titel passt (z. B. „Malpelo“), wenn das Thema selbst nicht schon Treffer ist
    const imTitel = t => punkte(a, themaText(t).titel, '', false) >= 0;
    const shown = new Set(topics.slice(0, 10).filter(imTitel).map(t => t.id));
    const uebungen = nq.length >= 3
      ? liste
          .filter(t => !shown.has(t.id) && (!a.jahre || a.jahre.includes(t.band)) && (a.lektion === null || lektionVon(t.unit) === a.lektion))
          .flatMap(t => t.items.map(x => [x, t, a.gruppen.length ? punkte(a, flach(x.title), '', false) : -1]))
          .filter(x => x[2] >= 0)
          .sort((x, y) => x[2] - y[2] || (y[1].band === lj) - (x[1].band === lj))
          .slice(0, 5)
          .map(([x, t]) => item(`data-lesson="${esc(x.id)}"`, 'grammatik', x.title, [gradeOf(t.band), t.title].filter(Boolean).join(' · '), x.language))
      : [];
    // Build 24 (S23-06): Themenwortschatz und Redemittel (Wortlisten mit eigenem Namen)
    const listen2 = it
      ? contentList('vocabulary')
          .filter(x => x.language === 'it' && /^(Themenwortschatz|Redemittel) · /.test(x.title) && passt(a, x.title))
          .slice(0, 6)
          .map(x => item(`data-vocab-set="${esc(x.id)}"`, 'vokabeln', x.title, [x.level, plural(x.entries.length, 'Eintrag', 'Einträge')].join(' · ')))
      : [];
    vocab.unshift(...listen2);
    return group('Bereiche', areas) + group('Grammatik', gram, gramMore) + group('Übungen', uebungen) + group('Wortschatz', vocab) + group('Hörverstehen', listen);
  }
  function page() {
    $('breadcrumb').textContent = 'Suche';
    $('main').innerHTML = `<div class="page su-page">
      <header class="page-head"><div class="eyebrow">Suche</div><h1>Was suchst du?</h1><p>Grammatik, Wortschatz, Hörübungen und Bereiche, auf Deutsch oder Italienisch.</p></header>
      <form class="su-form" role="search" data-su-form><label class="searchbox su-box">${typeof icon === 'function' ? icon('suche') : ''}<span class="sr-only">Suchbegriff</span><input id="su-q" type="search" enterkeyhint="search" placeholder="z. B. Perfekt, congiuntivo, Lektion 3" value="${esc(query)}" autocomplete="off" autocapitalize="none" spellcheck="false"></label></form>
      <div id="su-res" class="su-res">${results(query)}</div>
    </div>`;
  }
  function open(q) {
    if (typeof q === 'string') query = q;
    if (view === 'suche') page();
    else nav('suche');
    const f = $('su-q');
    // Tastatur sofort zeigen (gleiche Nutzergeste wie der Tipp auf „Suchen“)
    if (f && typeof q !== 'string') f.focus({ preventScroll: true });
  }

  const baseRender = render;
  render = function () {
    if (!session && view === 'suche') return page();
    return baseRender.apply(this, arguments);
  };
  /* Build 27 (F26-07): Treffer erst nach einer kurzen Tipp-Pause (150 ms) neu zeichnen – jede Taste zeichnete alle Treffer
     neu (4× gedrosselt 300–350 ms je Taste, Ruckeln auf älteren iPhones). Leeren und „Suchen“ (Enter) zeichnen sofort.
     Die Treffer selbst sind dieselben: es zählt immer der letzte Stand des Felds. */
  let suTimer = 0;
  const suFlush = () => {
    clearTimeout(suTimer);
    suTimer = 0;
    const r = $('su-res');
    if (r) r.innerHTML = results(query);
  };
  document.addEventListener('input', e => {
    if (e.target.id !== 'su-q') return;
    query = e.target.value;
    clearTimeout(suTimer);
    if (!query.trim()) return suFlush();
    suTimer = setTimeout(suFlush, 150);
  });
  document.addEventListener('submit', e => {
    if (!e.target.matches('[data-su-form]')) return;
    e.preventDefault();
    if (suTimer) suFlush();
    e.target.querySelector('input')?.blur(); // Tastatur weg, Treffer sichtbar
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-su-open],[data-su-q],[data-su-unit],[data-su-word],[data-su-gr]');
    if (!b) return;
    if (b.hasAttribute('data-su-open')) return open();
    if (b.dataset.suQ) {
      clearTimeout(suTimer);
      suTimer = 0;
      query = b.dataset.suQ;
      $('su-q').value = query;
      $('su-res').innerHTML = results(query);
      return;
    }
    if (b.dataset.suUnit) return wsOpenUnit(b.dataset.suUnit, b.dataset.suU);
    if (b.dataset.suWord) {
      nav('wortschatz');
      const f = $('word-search');
      if (f) f.value = b.dataset.suWord;
      return collection(b.dataset.suWord);
    }
    if (b.dataset.suGr !== undefined) {
      GR_STATE.query = b.dataset.suGr;
      return grGo(null);
    }
  });
  return { norm, open, themen, uebungen, zerlegen, GRAMMATIK, THEMEN };
})();
