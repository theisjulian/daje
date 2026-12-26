'use strict';
/*
 * Suche über die ganze App (Ansicht „suche“): Grammatikthemen, Lektionen der Lernjahre, Wörter,
 * Hörübungen und Bereiche (Verben, Fortschritt, Einstellungen, Rechtliches …).
 * Deutsche Fachbegriffe finden die italienischen Themen („Konjunktiv“ → congiuntivo, „Zukunft“ → futuro).
 * Die Liste unten ordnet nur gängige deutsche Grammatikbegriffe den Wörtern zu, die in den Thementiteln
 * stehen; sie erfindet keine Inhalte. Genutzt auch von der Grammatiksuche (grammatik.js) und der
 * Schnellauswahl der Unterrichtsmappe (worksheet.js).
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

  // [deutsche (und gängige) Suchbegriffe] → [Wortteile in italienischen Thementiteln]
  const GRAMMATIK = [
    [['perfekt', 'vergangenheit', 'zusammengesetzte vergangenheit'], ['passato prossimo']],
    [['imperfekt', 'praeteritum', 'prateritum', 'vergangenheit'], ['imperfetto']],
    [['plusquamperfekt', 'vorvergangenheit'], ['trapassato']],
    [['historisches perfekt', 'passato remoto'], ['passato remoto']],
    [['zukunft', 'futur'], ['futuro']],
    [['futur 2', 'futur ii', 'vorzukunft'], ['futuro anteriore']],
    [['gegenwart', 'prasens', 'praesens'], ['presente']],
    [['konjunktiv', 'moglichkeitsform', 'moeglichkeitsform'], ['congiuntivo']],
    [['konditional', 'bedingungsform', 'wurde-form', 'wuerde'], ['condizionale', 'vorrei']],
    [['bedingungssatz', 'konditionalsatz', 'wenn-satz', 'if-satz', 'irrealis'], ['periodo ipotetico']],
    [['imperativ', 'befehlsform', 'aufforderung'], ['imperativo', 'dimmi']],
    [['hoflichkeitsform', 'hoeflichkeitsform', 'siezen', 'anrede'], ['cortesia']],
    [['artikel', 'bestimmter artikel'], ['articol']],
    [['unbestimmter artikel'], ['indeterminativo']],
    [['teilungsartikel'], ['partitivo']],
    [['plural', 'mehrzahl'], ['plurale']],
    [['adjektiv', 'eigenschaftswort'], ['aggettiv', 'bello', 'buono']],
    [['adverb', 'umstandswort'], ['avverb', 'bene']],
    [['steigerung', 'vergleich', 'komparativ'], ['comparativ', 'confront']],
    [['superlativ'], ['superlativ', 'issimo']],
    [['pronomen', 'furwort', 'fuerwort'], ['pronom']],
    [['personalpronomen', 'subjektpronomen'], ['pronomi soggetto', 'pronomi tonici']],
    [['objektpronomen', 'akkusativ', 'dativ'], ['pronomi diretti', 'pronomi indiretti']],
    [['doppelpronomen', 'kombinierte pronomen'], ['combinati']],
    [['possessiv', 'besitzanzeigend'], ['possessiv']],
    [['relativpronomen', 'relativsatz', 'relativsatze'], ['relativ', ' cui', 'ciò che', 'quello che']],
    [['demonstrativ', 'hinweisend'], ['questo', 'quello']],
    [['praposition', 'praeposition', 'verhaltniswort'], ['preposizion', 'dopo, senza, per']],
    [['verneinung', 'negation'], ['negazione', 'non ', 'niente', 'nessuno']],
    [['reflexiv', 'ruckbezuglich', 'rueckbezueglich'], ['riflessiv', 'pronominali']],
    [['passiv', 'leideform'], ['passiv']],
    [['gerundium', 'verlaufsform'], ['gerundio']],
    [['partizip', 'mittelwort'], ['particip']],
    [['indirekte rede'], ['discorso indiretto']],
    [['zeitenfolge'], ['sequenza dei tempi']],
    [['modalverb', 'konnen', 'mussen', 'wollen', 'durfen'], ['modali']],
    [['unregelmassig', 'unregelmaessig'], ['irregolar']],
    [['unpersonlich', 'unpersoenlich'], ['impersonale']],
    [['infinitiv', 'grundform'], ['infinito']],
    [['fragewort', 'fragesatz', 'fragen stellen'], ['domande']],
    [['uhrzeit'], ["l'ora"]],
    [['datum'], ['la data', 'date e anni']],
    [['zahlen', 'zahlwort'], ['numeri']],
    [['ordnungszahl', 'ordinalzahl'], ['ordinali']],
    [['mengenangabe', 'menge'], ['quantit']],
    [['indefinitpronomen', 'unbestimmte pronomen'], ['qualcuno', 'qualche', 'tutto']],
    [['hervorhebung'], ['rilievo']],
    [['konjunktion', 'bindewort', 'konnektor'], ['connettiv', 'quando e perche', 'collegare']],
    [['nebensatz'], ['subordinat']],
    [['pronominaladverb'], ['ci e ne']],
    [['gefallen'], ['piace']],
    [['es gibt'], ["c'e e ci sono"]],
    [['farben'], ['colori']],
    [['wortbildung'], ['formazione delle parole']],
    // Build 24 (S23-06): Prüfungsteile, wie sie auf der Startseite heißen
    [['kolloquium', 'mundliche prufung', 'muendliche pruefung'], ['colloquio']],
    [['mediazione', 'mediation', 'sprachmittlung'], ['sprachmittlung']],
    [['abitur'], ['sprachmittlung', 'teil b', 'colloquio', 'leseverstehen']],
    [['teil a'], []],
    [['teil b'], ['teil b']]
  ].map(([de, it]) => [de.map(norm), it.map(norm)]);

  /* Suchbegriff in Gruppen zerlegen: jede Gruppe muss treffen (Wort selbst oder ein zugeordneter Begriff). */
  function groups(query) {
    let rest = ' ' + norm(query) + ' ';
    const out = [];
    // Mehrwortbegriffe zuerst („indirekte rede“, „es gibt“)
    GRAMMATIK.flatMap(([de, it]) => de.filter(k => k.includes(' ')).map(k => [k, it]))
      .sort((a, b) => b[0].length - a[0].length)
      .forEach(([k, it]) => {
        if (rest.includes(' ' + k + ' ')) {
          out.push([k, ...it]);
          rest = rest.replace(' ' + k + ' ', ' ');
        }
      });
    rest
      .split(' ')
      .filter(t => t.length >= 2)
      .forEach(t => {
        const extra = GRAMMATIK.filter(([de]) => de.some(k => k === t || (t.length >= 4 && k.startsWith(t)))).flatMap(([, it]) => it);
        out.push([t, ...extra]);
      });
    return out;
  }
  /* hay: ganzer Suchtext; core: wo die zugeordneten Fachbegriffe gelten (bei Grammatik nur der Thementitel,
     sonst fände „Zukunft“ jedes Thema der Lektion „Lavoro e futuro“); core === '' schaltet sie ab. */
  const match = (hay, query, core) => {
    const gs = groups(query);
    if (!gs.length) return true;
    const h = ' ' + norm(hay) + ' ';
    const c = core === undefined ? h : ' ' + norm(core) + ' ';
    // Fachbegriff nur am Wortanfang („passato prossimo“ nicht in „trapassato prossimo“)
    const atWord = x => c.split(x).slice(0, -1).some(before => !before || /[\s'(,.:;/–-]$/.test(before));
    return gs.every(([t, ...extra]) => h.includes(t) || extra.some(atWord));
  };

  // Bereiche und Seiten: Stichwörter → Ziel (vorhandene Knöpfe/Handler)
  const AREAS = [
    { t: 'Verben', s: 'Alle Zeiten üben, gestaffelt nach Lernjahr', i: 'verben', a: 'data-nav="verben"', k: 'verben verb konjugation konjugieren verbtabelle zeiten coniugazione' },
    { t: 'Zahlen, Uhrzeit, Datum', s: 'Hören, lesen, schreiben', i: 'zahlen', a: 'data-nav="zahlen"', k: 'zahlen uhrzeit datum numeri ora wie spät' },
    { t: 'Neu würfeln', s: 'Artikel, Plural, Endungen mit immer neuen Wörtern', i: 'wuerfeln', a: 'data-nav="wuerfeln"', k: 'wurfeln würfeln artikel plural endungen' },
    { t: 'Wortschatz', s: 'Vokabeln nach Lernjahr und Lektion', i: 'vokabeln', a: 'data-nav="vokabeln"', k: 'wortschatz vokabeln worter wörter lehrbuch buch lektion unita vocaboli lessico' },
    { t: 'Wörter nachschlagen', s: 'In allen Listen suchen', i: 'vokabeln', a: 'data-nav="wortschatz"', k: 'nachschlagen worterbuch wörterbuch ubersetzen übersetzen bedeutung' },
    { t: 'Hörverstehen', s: 'Übungen mit Video oder Audio', i: 'hoeren', a: 'data-nav="hoeren"', k: 'horen hören horverstehen hörverstehen video audio ascolto listening' },
    { t: 'Prüfungstraining', s: 'Übungen im Format der CILS', i: 'pruefung', a: 'data-nav="pruefung"', k: 'prufung prüfung prufungstraining cils zertifikat test esame' },
    { t: 'Mein Fortschritt', s: 'Was du kannst, was als Nächstes dran ist', i: 'fortschritt', a: 'data-nav="fortschritt"', k: 'fortschritt lernstand statistik starken stärken schwachen schwächen kann ich ergebnisse' },
    { t: 'Merkliste', s: 'Gemerkte Übungen', i: 'sammlung', a: 'data-nav="sammlung"', k: 'merkliste gemerkt merken favoriten lesezeichen sammlung' },
    { t: 'Verlauf', s: 'Zuletzt geöffnet', i: 'verlauf', a: 'data-nav="verlauf"', k: 'verlauf zuletzt weitermachen gestern' },
    { t: 'Lerntipps', s: 'So lernst du sinnvoll', i: 'hilfe', a: 'data-nav="hilfe"', k: 'lerntipps tipps hilfe lernen lernmethode' },
    { t: 'Einstellungen', s: 'Schrift, Textgröße, Farbe, Sprache, Tagesziel', i: 'einstellungen', a: 'data-settings-open', k: 'einstellungen schrift schriftart schriftgrosse schriftgröße textgrosse textgröße grosser größer farbe farbwelt dunkel hell dark modus sprache oberflache oberfläche tagesziel darstellung anweisungen' },
    { t: 'Konto', s: 'Anmelden, Lernstand auf allen Geräten', i: 'account', a: 'data-acc-open', k: 'konto anmelden registrieren passwort abmelden login profil' },
    { t: 'Rechtliches und Quellen', s: 'Impressum, Datenschutz, Lizenzen, Bildnachweise', i: 'quellen', a: 'data-legal=""', k: 'quellen lizenzen lizenz impressum datenschutz bildnachweise urheber copyright rechtliches open source' },
    { t: 'Unterrichtsmappe', s: 'Übungen sammeln, Arbeitsblatt und Lösung drucken', i: 'mappe', a: 'data-ws-open="1"', k: 'mappe unterrichtsmappe arbeitsblatt drucken druck pdf word losung lösung stunde planen', teach: true },
    { t: 'Mit Klasse teilen', s: 'Link und QR-Code für die Mappe', i: 'qr', a: 'data-ws-link', k: 'klasse starten klassenlink link qr qr-code teilen sitzung klassensitzung', teach: true },
    { t: 'Klassensitzungen', s: 'Wer arbeitet woran?', i: 'klassen', a: 'data-nav="klassen"', k: 'klassensitzungen sitzungen ergebnisse live klasse', teach: true },
    { t: 'Eigene Übungen', s: 'Mit KI oder selbst erstellen', i: 'ki', a: 'data-nav="redaktion"', k: 'eigene ubungen übungen erstellen ki redaktion import', teach: true },
    { t: 'CILS-Aufgaben erstellen', s: 'Mit KI, für das Prüfungstraining', i: 'cils', a: 'data-nav="cils"', k: 'cils generator training cils-training prufungsaufgaben prüfungsaufgaben erstellen', teach: true }
  ];

  const item = (attrs, ico, title, sub, lang) =>
    `<li><button class="su-item" ${attrs}><span class="su-ico">${icon(ico)}</span><span class="su-txt"><b${lang ? ` lang="${lang}"` : ''}>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="su-go" aria-hidden="true">›</span></button></li>`;
  const group = (title, rows, more = '') => (rows.length ? `<section class="su-group"><h2>${title}</h2><ul class="su-list">${rows.join('')}</ul>${more}</section>` : '');
  const gradeOf = b => (b ? 'Kl. ' + (b + 7) + ' · ' + b + '. Lernjahr' : ''); // L23: überall „Kl. 8 · 1. Lernjahr“

  let query = '';
  function results(q) {
    const nq = norm(q);
    if (nq.length < 2)
      return `<section class="su-group"><h2>Zum Beispiel</h2><div class="chip-row su-tips">${['Perfekt', 'Konjunktiv', 'Artikel', 'Zukunft', 'Lektion 3', 'Uhrzeit', 'Fortschritt']
        .map(t => `<button class="chip" data-su-q="${t}">${t}</button>`)
        .join('')}</div></section>`;
    const teacher = isTeacher();
    const it = lernSprache() === 'it';
    // Bereiche: Stichwort beginnt mit dem Suchwort (oder umgekehrt)
    const tokens = nq.split(' ');
    // Prüfungstraining ohne freigegebene Übungen: für Lernende nicht anbieten (wie im Menü, pruefung.js dajeMarkPruefung)
    const ptLeer = document.documentElement.dataset.pruefung === 'leer';
    const areas = AREAS.filter(a => (teacher || !a.teach) && (teacher || !ptLeer || a.i !== 'pruefung') && tokens.every(t => norm(a.t + ' ' + a.k).split(/[\s,]+/).some(k => k.startsWith(t) || (t.length >= 5 && t.startsWith(k)))))
      .slice(0, 4)
      .map(a => item(a.a, a.i, a.t, a.s));
    // Grammatik
    // Build 24 (S23-06): Reihenfolge – genauer Titel, Titel enthält das Gesuchte, eigener Jahrgang, Rest (sonst Listenfolge)
    const lj = typeof klassenLernjahr === 'function' ? klassenLernjahr() : 0;
    const titelRang = t => (norm(t) === nq ? 0 : norm(t).includes(nq) ? 1 : 2);
    const topics = it && typeof grTopics === 'function'
      ? grTopics()
          .map((t, i) => [t, i])
          .filter(([t]) => match([t.title, t.unit, t.section, ...t.items.map(x => x.title)].join(' '), q, t.title))
          .sort(([a, i], [b, j]) => titelRang(a.title) - titelRang(b.title) || (b.band === lj) - (a.band === lj) || i - j)
          .map(([t]) => t)
      : [];
    const gram = topics.slice(0, 10).map(t => item(`data-gr-topic="${esc(t.id)}"`, 'grammatik', t.title, [gradeOf(t.band), t.unit].filter(Boolean).join(' · '), t.lang));
    const gramMore = topics.length > 10 ? `<button class="quiet su-more" data-su-gr="${esc(q)}">Alle ${topics.length} Themen in der Grammatik</button>` : '';
    // Wortschatz: Lektionen („Lektion 3“, „Unità 3“ oder Titelwort) und einzelne Wörter
    const num = nq.match(/^(?:lektion|unita|unit|kapitel|lezione)\s*(\d+)$/);
    const units = it && typeof wsLektionen === 'function' ? wsLektionen().filter(u => (num ? new RegExp('^' + num[1] + '\\b').test(u.unit) : match(u.unit + ' ' + u.book, q, ''))).sort((a, b) => (b.grade === lj + 7) - (a.grade === lj + 7)) : []; // eigenes Lernjahr zuerst
    const vocab = units.slice(0, 6).map(u => item(`data-su-unit="${esc(u.coll)}" data-su-u="${esc(u.unit)}"`, 'vokabeln', u.book + ' · ' + u.unit, [u.grade ? 'Klasse ' + u.grade : u.sub, plural(u.n, 'Wort', 'Wörter')].filter(Boolean).join(' · '), 'it'));
    let words = 0;
    if (!num && nq.length >= 3)
      for (const x of contentList('vocabulary')) {
        for (const w of x.entries) if (norm(w.target + ' ' + w.translations.join(' ')).includes(nq)) words++;
        if (words >= 99) break;
      }
    if (words) vocab.push(item(`data-su-word="${esc(q)}"`, 'vokabeln', 'Wörter nachschlagen', `„${q}“ · ` + (words >= 99 ? 'Viele Treffer in den Wortlisten' : `${words} Treffer in den Wortlisten`)));
    // Hörverstehen
    const lang = lernSprache();
    const listen = contentList('listening')
      .filter(x => x.language === lang && match([x.title, x.description, x.level, ...(x.topics || [])].join(' '), q, ''))
      .slice(0, 5)
      .map(x => item(`data-lesson="${esc(x.id)}"`, 'hoeren', x.title, [x.level, plural(x.questions.length, 'Aufgabe', 'Aufgaben')].join(' · '), x.language));
    // Build 24 (S23-06): einzelne Übungen, deren eigener Titel passt (z. B. „Malpelo“), wenn das Thema selbst nicht schon Treffer ist
    const shown = new Set(topics.slice(0, 10).map(t => t.id));
    const uebungen = it && typeof grTopics === 'function' && nq.length >= 3
      ? grTopics()
          .filter(t => !shown.has(t.id) || titelRang(t.title) === 2)
          .flatMap(t => t.items.filter(x => match(x.title, q, '')).map(x => [x, t]))
          .sort(([a, t], [b, u]) => titelRang(a.title) - titelRang(b.title) || (u.band === lj) - (t.band === lj))
          .slice(0, 5)
          .map(([x, t]) => item(`data-lesson="${esc(x.id)}"`, 'grammatik', x.title, [gradeOf(t.band), t.title].filter(Boolean).join(' · '), x.language))
      : [];
    // Build 24 (S23-06): Themenwortschatz und Redemittel (Wortlisten mit eigenem Namen)
    const listen2 = it
      ? contentList('vocabulary')
          .filter(x => x.language === 'it' && /^(Themenwortschatz|Redemittel) · /.test(x.title) && match(x.title, q, ''))
          .slice(0, 6)
          .map(x => item(`data-vocab-set="${esc(x.id)}"`, 'vokabeln', x.title, [x.level, plural(x.entries.length, 'Eintrag', 'Einträge')].join(' · ')))
      : [];
    vocab.unshift(...listen2);
    const html = group('Bereiche', areas) + group('Grammatik', gram, gramMore) + group('Übungen', uebungen) + group('Wortschatz', vocab) + group('Hörverstehen', listen);
    return (
      html ||
      `<section class="empty su-empty has-ico"><span class="empty-ico" aria-hidden="true">${typeof icon === 'function' ? icon('suche') : ''}</span><h2>Nichts gefunden.</h2><p>Versuch ein anderes Wort, auf Deutsch oder Italienisch. Zum Beispiel:</p><div class="chip-row su-tips">${['Perfekt', 'congiuntivo', 'Artikel', 'Lektion 3']
        .map(t => `<button class="chip" data-su-q="${t}">${t}</button>`)
        .join('')}</div></section>`
    );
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
  return { norm, match, groups, open };
})();
