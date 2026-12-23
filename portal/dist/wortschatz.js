/* Wortschatz: Übersicht nach Büchern und Themenlisten, darin „Nach Lektion“ oder „Nach Seiten“.
   Neue Bücher oder einzelne Listen (z. B. „Politik Oberstufe“) erscheinen automatisch als eigene Karte. */
let wsSynth = null;
let wsBook = { get: () => null, set() {} };
{
  const ws = { coll: null, mode: 'lesson', sel: new Set(), from: '', to: '', cum: true, opt: true };
  const baseContentList = contentList;
  contentList = function (kind) {
    const list = baseContentList(kind);
    return kind === 'vocabulary' && wsSynth ? [...list, wsSynth] : list;
  };

  const pageSpan = s => {
    const m = String(s || '').match(/(\d+)\D+(\d+)|(\d+)/);
    if (!m) return null;
    return m[3] ? [Number(m[3]), Number(m[3])] : [Number(m[1]), Number(m[2])];
  };
  const pagesText = p => (p ? (p[0] === p[1] ? 'S. ' + p[0] : 'S. ' + p[0] + '–' + p[1]) : '');
  const BASE_PAGES = { ciao: [167, 167], approccio: [168, 168], '1a': [169, 170], '1b': [170, 171] };

  function collectionOf(x) {
    const t = x.catalog && x.catalog.textbook;
    if (t && t.series) {
      // Eigene Listen mit Band im Reihennamen („Reihe 3 …“) und ältere Lehrwerksnamen gehören zum passenden Lernjahr.
      const inName = !t.volume && String(t.series).match(/^(.*?)\s+(\d+)\s+(.*)$/);
      if (inName) return collectionOf({ ...x, catalog: { ...x.catalog, textbook: { ...t, series: inName[1] + ' ' + inName[3], volume: inName[2] } } });
      const vol = Number(t.volume) || 0;
      const own = isCourseSeries(t.series) && ANNO_NAMES[vol];
      if (own) return { id: 'tb:' + COURSE_SERIES + ':' + vol, title: ANNO_NAMES[vol], label: ANNO_NAMES[vol], kind: 'Lehrwerk', sub: vol + '. Lernjahr', series: COURSE_SERIES, volume: vol, grade: x.catalog.grade || 0 };
      return { id: 'tb:' + t.series + ':' + vol, title: t.series + (vol ? ' ' + vol : ''), kind: 'Lehrwerk', sub: t.publisher || '', series: t.series, volume: vol, grade: x.catalog.grade || 0 };
    }
    const name = x.collection || 'Weitere Listen';
    return name === 'Hörverstehen'
      ? { id: 'c:hoeren', title: 'Aus Hörübungen', kind: 'Automatisch', sub: 'Wörter aus den Hörübungen', volume: 0 }
      : { id: 'c:' + name, title: name, kind: 'Themenliste', sub: '', volume: 0 };
  }

  const unitRank = u => (/^extra/i.test(u || '') ? 100 + (Number((u.match(/\d+/) || [0])[0]) || 0) : /^\d/.test(u || '') ? Number(u.match(/^\d+/)[0]) : 50);
  const secRank = t => (/^per cominciare/i.test(t) ? 0 : /^parte ([a-c])/i.test(t) ? ' abc'.indexOf(t.match(/^parte ([a-c])/i)[1].toLowerCase()) : /^frasi utili/i.test(t) ? 9 : 5);
  function sections() {
    const map = new Map();
    const add = (c, s) => {
      if (!map.has(c.id)) map.set(c.id, { ...c, secs: [] });
      map.get(c.id).secs.push({ ...s, coll: c.title, order: map.get(c.id).secs.length });
    };
    const bookId = 'tb:' + COURSE_SERIES + ':1';
    const eccoIn = contentList('vocabulary').some(x => collectionOf(x).id === bookId);
    const baseColl = { id: bookId, title: ANNO_NAMES[1], label: ANNO_NAMES[1], kind: 'Lehrwerk', sub: '1. Lernjahr', series: COURSE_SERIES, volume: 1, grade: 8 };
    const packaged = contentList('vocabulary').some(x => /^it-ecco1-(ciao|u1-)/.test(x.id));
    (packaged ? [] : GROUPS).forEach(([g, , label]) => {
      const ws0 = WORDS.filter(w => w.group === g);
      add(baseColl, { key: 'base:' + g, base: g, title: label, unit: 'Ciao! und Unità 1', pages: BASE_PAGES[g] || null, n: ws0.length, seen: ws0.filter(w => records[w.id]).length });
    });
    void eccoIn;
    contentList('vocabulary').forEach(x => {
      if (x.id === 'ws-auswahl') return;
      const t = (x.catalog && x.catalog.textbook) || {};
      add(collectionOf(x), {
        key: x.id, id: x.id,
        title: t.unit && t.section ? t.section : String(x.section || x.title).replace(/^Wortschatz · /, ''),
        unit: t.unit || '',
        pages: pageSpan(t.pages),
        n: x.entries.length,
        seen: x.entries.filter(w => records[x.id + '-' + w.id]).length
      });
      // Titelbild einer Liste: erstes Foto der Sammlung wird zum Bild auf dem Buch bzw. der Karte.
      const c = map.get(collectionOf(x).id);
      if (x.coverImage && !c.img) c.img = x.coverImage;
    });
    map.forEach(c => {
      // Reihenfolge: Lektion (0, 1, 2 …, dann Extra), darin Per cominciare, Parte A, B, C, Frasi utili; sonst Seiten.
      c.secs.sort((a, b) => unitRank(a.unit) - unitRank(b.unit) || secRank(a.title) - secRank(b.title) || (a.pages ? a.pages[0] : 1e6) - (b.pages ? b.pages[0] : 1e6) || a.order - b.order);
      c.n = c.secs.reduce((s, z) => s + z.n, 0);
      c.seen = c.secs.reduce((s, z) => s + z.seen, 0);
    });
    return [...map.values()].sort((a, b) => (a.kind === 'Lehrwerk' ? 0 : a.kind === 'Themenliste' ? 1 : 2) - (b.kind === 'Lehrwerk' ? 0 : b.kind === 'Themenliste' ? 1 : 2) || (a.series || '').localeCompare(b.series || '') || a.volume - b.volume || a.title.localeCompare(b.title));
  }

  const bar = (n, seen) => `<div class="lcard-progress" aria-hidden="true"><i style="width:${n ? Math.round((100 * seen) / n) : 0}%"></i></div>`;

  function home() {
    const all = sections();
    const teacher = isTeacher();
    const due = dueWordCount();
    const day = activeProfile().history[nowDate()];
    const goal = activeProfile().goal || 10;
    const done = day?.ids.length || 0;
    const lead = teacher
      ? ''
      : `<section class="feature-card"><div><div class="eyebrow">Heute</div><h2>${due ? plural(due, 'Wort wartet', 'Wörter warten') + ' auf ein Wiedersehen.' : 'Eine kleine Runde passt immer.'}</h2><p>${done} von ${goal} Wörtern heute geübt.</p>${bar(goal, Math.min(goal, done))}</div><button class="button primary large" data-extra="recommend">${due ? 'Jetzt wiederholen' : 'Runde starten'}</button></section>`;
    const books = cs => `<div class="ws-books">${cs.map(c => `<button class="ws-cover ${c.img ? 'has-img' : ''}" data-ws="open" data-coll="${esc(c.id)}" data-vol="${c.volume}">${c.img ? `<img class="wc-img" src="${esc(c.img)}" alt="" loading="lazy">` : ''}<span class="wc-pub">${esc(c.sub || 'Lehrwerk')}</span><span class="wc-series">${esc(c.label || c.series)}</span><span class="wc-num">${c.volume || ''}</span><span class="wc-foot"><span>${c.grade ? 'Klasse ' + c.grade : 'Lehrwerk'}</span><span>${plural(c.n, 'Wort', 'Wörter')}</span></span><span class="wc-bar" aria-hidden="true"><i style="width:${c.n ? Math.round((100 * c.seen) / c.n) : 0}%"></i></span></button>`).join('')}</div>`;
    const group = (title, kinds) => {
      const cs = all.filter(c => kinds.includes(c.kind));
      if (kinds[0] === 'Lehrwerk' && cs.length) return `${sectionHead('', title)}${books(cs)}`;
      return cs.length
        ? `${sectionHead('', title)}<div class="cards-grid ws-colls">${cs.map(c => `<button class="ws-coll ${c.img ? 'has-img' : ''}" data-ws="open" data-coll="${esc(c.id)}">${c.img ? `<span class="ws-img"><img src="${esc(c.img)}" alt="" loading="lazy"></span>` : ''}<span class="ws-kind">${esc([c.kind === 'Automatisch' ? '' : c.kind, c.sub].filter(Boolean).join(' · '))}</span><b>${esc(c.title)}</b><span class="ws-meta">${plural(c.secs.length, 'Abschnitt', 'Abschnitte')} · ${plural(c.n, 'Wort', 'Wörter')}</span>${bar(c.n, c.seen)}<span class="ws-state">${c.seen} von ${c.n} schon geübt</span></button>`).join('')}</div>`
        : '';
    };
    $('main').innerHTML = `<div class="page">
      <header class="page-head"><div class="eyebrow">Wortschatz</div><h1>Wörter, die bleiben.</h1><p>Wähle ein Lernjahr oder eine Liste. Dort suchst du dir Lektionen aus und übst.</p></header>
      ${lead}
      ${group('Lernjahre', ['Lehrwerk'])}${group('Themenlisten', ['Themenliste'])}${group('Aus den Hörübungen', ['Automatisch'])}
      <section class="lookup-grid">
        <article class="lookup-card"><div><h3>Wörter nachschlagen</h3><p class="muted">In allen Listen suchen, auf Italienisch, Englisch oder Deutsch.</p></div><button class="button secondary" data-nav="wortschatz">Öffnen</button></article>
        <article class="lookup-card"><div><h3>Verben</h3><p class="muted">Formen aller Zeiten üben und überprüfen.</p></div><button class="button secondary" data-nav="verben">Öffnen</button></article>
      </section>
    </div>`;
  }

  const current = () => sections().find(c => c.id === ws.coll);

  function chosen(c) {
    const out = [];
    if (ws.mode === 'page') {
      const a = Number(ws.from) || 0, b = Number(ws.to) || 1e6;
      c.secs.forEach(s => s.pages && s.pages[1] >= a && s.pages[0] <= b && out.push(s));
      return out;
    }
    c.secs.forEach(s => ws.sel.has(s.key) && out.push(s));
    return out;
  }
  function priorVolumes(c) {
    if (!c.series || c.volume < 2) return [];
    return sections().filter(z => z.series === c.series && z.volume && z.volume < c.volume);
  }
  function earlierVolumes(c) {
    return ws.cum ? priorVolumes(c) : [];
  }

  function collection() {
    const c = current();
    if (!c) { ws.coll = null; return home(); }
    const pages = c.secs.filter(s => s.pages).flatMap(s => s.pages);
    const pMin = pages.length ? Math.min(...pages) : 0, pMax = pages.length ? Math.max(...pages) : 0;
    if (!ws.from) ws.from = pMin || '';
    if (!ws.to) ws.to = pMax || '';
    const hasPages = pages.length > 0;
    if (!hasPages) ws.mode = 'lesson';
    const units = [];
    c.secs.forEach(s => {
      let u = units.find(z => z.name === s.unit);
      if (!u) units.push((u = { name: s.unit, items: [] }));
      u.items.push(s);
    });
    const row = s => `<div class="ws-row"><label class="ws-pick"><input type="checkbox" data-ws="pick" data-key="${esc(s.key)}" ${ws.sel.has(s.key) ? 'checked' : ''}><span><b>${esc(s.title)}</b><small>${[pagesText(s.pages), plural(s.n, 'Wort', 'Wörter')].filter(Boolean).join(' · ')}</small></span></label>${bar(s.n, s.seen)}${s.id && typeof hwButton === 'function' ? hwButton('v:' + s.id) : ''}${s.id && isTeacher() ? (editorState.items.some(i => edId(i) === s.id) ? `<button class="quiet" data-ed-edit="${esc(s.id)}" title="Eigene Liste auf diesem Gerät">Eigene Liste · bearbeiten</button>` : typeof liveEditButton === 'function' ? liveEditButton(s.id, 'quiet') : '') : ''}<button class="button secondary" data-ws="one" data-key="${esc(s.key)}">Üben</button></div>`;
    const lessonView = `<div class="ws-tools"><label>Alles bis einschließlich auswählen <select data-ws="upto"><option value="">–</option>${c.secs.map(s => `<option value="${esc(s.key)}">${esc((s.unit ? s.unit + ' · ' : '') + s.title)}</option>`).join('')}</select></label><button class="quiet" data-ws="all">Alle</button><button class="quiet" data-ws="none">Keine</button></div>${units.map(u => `<section class="ws-unit" data-unit="${esc(u.name || '')}">${u.name ? `<div class="ws-unit-head"><h3>${esc(u.name)}</h3>${u.items.length > 1 ? `<button class="quiet ws-unit-go" data-ws="unit" data-unit="${esc(u.name)}">${/^\d/.test(u.name) ? 'Ganze Lektion üben' : 'Alle üben'}</button>` : ''}</div>` : ''}${u.items.map(row).join('')}</section>`).join('')}`;
    const inRange = chosen(c);
    const pageView = `<div class="ws-tools"><label>von Seite <input type="number" inputmode="numeric" data-ws="from" min="${pMin}" max="${pMax}" value="${esc(String(ws.from))}"></label><label>bis einschließlich Seite <input type="number" inputmode="numeric" data-ws="to" min="${pMin}" max="${pMax}" value="${esc(String(ws.to))}"></label><button class="quiet" data-ws="allpages">Ganzes Buch</button></div><p class="muted small">Abschnitte, die den Seitenbereich berühren, sind enthalten.</p>${inRange.map(s => `<div class="ws-row"><span class="ws-pick"><span><b>${esc(s.title)}</b><small>${[s.unit, pagesText(s.pages), plural(s.n, 'Wort', 'Wörter')].filter(Boolean).join(' · ')}</small></span></span></div>`).join('') || '<p class="muted">In diesem Bereich liegt noch kein Abschnitt.</p>'}`;
    // Frühere Lernjahre zählen nur mit, wenn in diesem Buch etwas gewählt ist (sonst stünde „1026 Wörter ausgewählt“ ohne Auswahl).
    const prior = chosen(c).length ? earlierVolumes(c) : [];
    const cumBox = c.volume > 1 && priorVolumes(c).length ? `<label class="ws-cum"><input type="checkbox" data-ws="cum" ${ws.cum ? 'checked' : ''}> <b>${esc(priorVolumes(c).map(z => z.title).join(', '))}</b> <span>als bekannt voraussetzen und mitrechnen</span></label>` : '';
    const sel = chosen(c);
    const words = [...prior.flatMap(z => z.secs), ...sel].reduce((s, z) => s + secWords(z).length, 0);
    const optBox = c.secs.some(z => z.id && (contentList('vocabulary').find(x => x.id === z.id) || { entries: [] }).entries.some(w => (w.tags || []).includes('fakultativ'))) ? `<label class="ws-cum"><input type="checkbox" data-ws="opt" ${ws.opt ? 'checked' : ''}> Zusatzwörter (freiwillig) mitüben</label>` : '';
    $('main').innerHTML = `<div class="page ws-page">
      <button class="quiet back-link" data-ws="home">Wortschatz</button>
      <header class="page-head"><div class="eyebrow">${esc(c.label ? 'Italienisch' : c.kind)}${c.sub ? ' · ' + esc(c.sub) : ''}</div><h1${c.label ? ' lang="it"' : ''}>${esc(c.title)}</h1><p>${plural(c.secs.length, 'Abschnitt', 'Abschnitte')} · ${plural(c.n, 'Wort', 'Wörter')} · ${c.seen} geübt</p></header>
      ${hasPages ? `<div class="ws-seg" role="tablist"><button role="tab" aria-selected="${ws.mode === 'lesson'}" data-ws="mode" data-wsmode="lesson">Nach Lektion</button><button role="tab" aria-selected="${ws.mode === 'page'}" data-ws="mode" data-wsmode="page">Nach Seiten</button></div>` : ''}
      ${cumBox}
      ${optBox}
      ${ws.mode === 'page' ? pageView : lessonView}
      <div class="ws-action ${words ? 'on' : ''}"><span><b>${plural(words, 'Wort', 'Wörter')}</b> · ${plural(sel.length + prior.reduce((n, z) => n + z.secs.length, 0), 'Abschnitt', 'Abschnitte')} ausgewählt</span><span class="ws-btns"><button class="button primary" data-ws="train" ${words ? '' : 'disabled'}>Auswahl üben</button>${isTeacher() ? `<button class="button secondary" data-ws="print" ${words ? '' : 'disabled'}>Drucken / Word</button>` : ''}</span></div>
    </div>`;
  }

  function render() {
    if (ws.coll) collection(); else home();
  }

  const secWords = s => {
    if (s.base) return WORDS.filter(w => w.group === s.base);
    const x = contentList('vocabulary').find(z => z.id === s.id);
    return x
      ? x.entries.filter(w => ws.opt || !(w.tags || []).includes('fakultativ')).map(w => ({ id: x.id + '-' + w.id, target: w.target, translations: w.translations, acceptedAnswers: w.acceptedAnswers, grammar: w.grammar, answerPolicy: w.answerPolicy, language: x.language, label: x.title, def: w.definition, example: w.example, related: w.related, synonyms: w.synonyms, antonyms: w.antonyms, family: w.family, usage: w.usage, contrast: w.contrast, say: w.say, ipa: w.ipa, audio: w.audio, image: w.image }))
      : [];
  };
  const allSecs = c => (chosen(c).length ? [...earlierVolumes(c).flatMap(z => z.secs), ...chosen(c)] : []);

  // „3 · Roma“ → „Lektion 3 · Roma“ (wie auf der Startseite bei „Weitermachen“)
  const unitName = u => (/^\d/.test(u || '') ? 'Lektion ' + u : u || '');
  function trainDialog(secs, label, meta) {
    const n = secs.reduce((s, z) => s + z.n, 0);
    let d = $('ws-train-dialog');
    if (!d) { d = document.createElement('dialog'); d.id = 'ws-train-dialog'; document.body.append(d); }
    d._secs = secs;
    d._meta = meta || { label, sub: '' };
    d.innerHTML = `<div class="dialog-head"><h2>${esc(label).replace(/ · /g, '&nbsp;· ')}</h2><button class="button secondary" data-close="ws-train-dialog">Schließen</button></div><p>${plural(n, 'Wort', 'Wörter')} · ${plural(secs.length, 'Abschnitt', 'Abschnitte')}</p><label class="field">Abfragerichtung<select id="ws-direction"><option value="de-it">Deutsch → Italienisch</option><option value="it-de">Italienisch → Deutsch</option></select></label><div class="mode-list">${[['cards', 'Karten', 'Erinnern und selbst einschätzen'], ['write', 'Schreiben', 'Antworten selbst eingeben'], ['match', 'Zuordnen', 'Wörter wiedererkennen'], ['definition', 'Erklärungen', 'Begriffe aus Beschreibungen finden'], ['mix', 'Gemischt', 'Erkennen, erinnern, schreiben im Wechsel']].map(([m, t, s]) => `<button class="mode" data-ws="go" data-training-mode="${m}"><b>${t}</b><small>${s}</small></button>`).join('')}</div><p class="small muted">Runden enthalten bis zu ${config.count} Einträge.</p>`;
    d.showModal();
  }

  function go(mode) {
    const d = $('ws-train-dialog');
    const words = d._secs.flatMap(secWords);
    config.language = 'it';
    config.direction = $('ws-direction')?.value || 'de-it';
    config.mode = mode;
    d.close();
    const meta = { ...d._meta, src: { secs: d._secs.map(z => z.key), opt: ws.opt } };
    start(mode === 'definition' ? words.filter(w => w.def) : words, mode, meta);
    view = 'lernen';
    markPortalNav('vokabeln');
  }

  function printSel(c) {
    const secs = allSecs(c);
    const multi = new Set(secs.map(s => s.coll)).size > 1;
    const entries = secs.flatMap(s =>
      secWords(s).map((w, i) => ({
        id: s.key + '-' + i,
        target: w.target || w.it,
        translations: w.translations || w.de,
        ...(w.definition || w.def ? { definition: w.definition || w.def } : {}),
        ...(w.example ? { example: w.example } : {}),
        ...(w.related ? { related: w.related } : {}),
        ...(w.synonyms ? { synonyms: w.synonyms } : {}),
        ...(w.antonyms ? { antonyms: w.antonyms } : {}),
        ...(w.family ? { family: w.family } : {}),
        ...(w.usage ? { usage: w.usage } : {}),
        ...(w.contrast ? { contrast: w.contrast } : {}),
        group: (multi ? s.coll + ' · ' : '') + s.title + (s.pages ? ' · ' + pagesText(s.pages) : '')
      }))
    );
    wsSynth = { format: 'theis-learning-package', schemaVersion: '1.2', kind: 'vocabulary', id: 'ws-auswahl', title: c.title + ' · Auswahl', language: (contentList('vocabulary').find(x => x.id === secs.find(z => z.id)?.id) || {}).language || 'it', translationLanguage: 'de', level: 'A1', description: '', topics: [], collection: c.title, section: 'Auswahl', sources: [], entries };
    openVocabDoc('ws-auswahl');
  }

  vocabularyLibrary = render;
  // Für verlauf.js: geöffnetes Buch lesen und (beim Zurückgehen) wiederherstellen.
  wsBook = {
    get: () => ws.coll,
    set(coll) {
      if (coll === ws.coll) return;
      Object.assign(ws, { coll, mode: 'lesson', sel: new Set(), from: '', to: '' });
    }
  };

  /* Aus der Suche: Buch öffnen (über den Bücherknopf, damit Verlauf und Zurück stimmen) und zur Lektion scrollen. */
  window.wsOpenUnit = (coll, unit) => {
    nav('vokabeln');
    const btn = [...document.querySelectorAll('[data-ws="open"]')].find(b => b.dataset.coll === coll);
    if (!btn) return;
    btn.click();
    const sec = unit && [...document.querySelectorAll('.ws-unit')].find(s => s.dataset.unit === unit);
    if (sec) setTimeout(() => sec.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), 30);
  };
  /* Für „Weitermachen“ (views.js): Wörter gespeicherter Abschnitte, wie beim Üben aus dem Buch. */
  window.wsWordsFor = (keys, opt) => {
    const all = sections().flatMap(c => c.secs);
    const keep = ws.opt;
    ws.opt = opt !== false;
    try {
      return (keys || []).map(k => all.find(z => z.key === k)).filter(Boolean).flatMap(secWords);
    } finally {
      ws.opt = keep;
    }
  };
  window.wsUnits = () =>
    sections()
      .filter(c => c.kind === 'Lehrwerk')
      .flatMap(c => [...new Set(c.secs.map(s => s.unit).filter(Boolean))].map(u => ({ coll: c.id, book: c.title, sub: c.sub || '', grade: c.grade || 0, unit: u, n: c.secs.filter(s => s.unit === u).reduce((n, s) => n + s.n, 0) })));

  document.addEventListener('click', e => {
    const closer = e.target.closest('[data-portal="close-print"]');
    if (closer && wsSynth) setTimeout(() => (wsSynth = null), 0);
    const b = e.target.closest('[data-ws]');
    if (!b || b.tagName === 'INPUT' || b.tagName === 'SELECT') return;
    const a = b.dataset.ws;
    if (a === 'open') { ws.coll = b.dataset.coll; ws.mode = 'lesson'; ws.sel = new Set(); ws.from = ws.to = ''; return render(); }
    if (a === 'home') { ws.coll = null; return render(); }
    if (a === 'mode') { ws.mode = b.dataset.wsmode; return render(); }
    if (a === 'all') { current().secs.forEach(s => ws.sel.add(s.key)); return render(); }
    if (a === 'none') { ws.sel = new Set(); return render(); }
    if (a === 'allpages') { ws.from = ws.to = ''; return render(); }
    const c = current();
    if (!c) return;
    if (a === 'one') {
      const s = c.secs.find(z => z.key === b.dataset.key);
      if (s.base) { return nav('lernen'); }
      return showVocabularySet(s.id);
    }
    if (a === 'train') {
      const secs = allSecs(c), own = chosen(c), units = [...new Set(own.map(z => z.unit))];
      const label = own.length === 1 ? [unitName(own[0].unit), own[0].title].filter(Boolean).join(' · ') : units.length === 1 && units[0] ? unitName(units[0]) + ' · ' + plural(own.length, 'Abschnitt', 'Abschnitte') : 'Auswahl · ' + plural(own.length, 'Abschnitt', 'Abschnitte');
      return trainDialog(secs, c.title, { label, sub: [c.title, c.grade ? 'Klasse ' + c.grade : '', secs.length > own.length ? 'mit früheren Lernjahren' : ''].filter(Boolean).join(' · ') });
    }
    // Eine ganze Lektion üben: nur ihre Abschnitte, ohne frühere Lernjahre und ohne die Auswahl darüber
    if (a === 'unit') return trainDialog(c.secs.filter(s => s.unit === b.dataset.unit), c.title + ' · ' + b.dataset.unit, { label: unitName(b.dataset.unit), sub: [c.title, c.grade ? 'Klasse ' + c.grade : ''].filter(Boolean).join(' · ') });
    if (a === 'print') return printSel(c);
    if (a === 'go') return go(b.dataset.trainingMode);
  });
  document.addEventListener('change', e => {
    const t = e.target.closest && e.target.closest('[data-ws]');
    if (!t) return;
    const a = t.dataset.ws;
    if (a === 'pick') { t.checked ? ws.sel.add(t.dataset.key) : ws.sel.delete(t.dataset.key); return render(); }
    if (a === 'cum') { ws.cum = t.checked; return render(); }
    if (a === 'opt') { ws.opt = t.checked; return render(); }
    if (a === 'from' || a === 'to') { ws[a] = t.value; return render(); }
    if (a === 'upto' && t.value) {
      const c = current(), i = c.secs.findIndex(s => s.key === t.value);
      ws.sel = new Set(c.secs.slice(0, i + 1).map(s => s.key));
      return render();
    }
  });
}
