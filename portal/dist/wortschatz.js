'use strict';
/* Wortschatz: Übersicht nach Büchern und Themenlisten, darin „Nach Lektion“ oder „Nach Seiten“.
   Neue Bücher oder einzelne Listen (z. B. „Politik Oberstufe“) erscheinen automatisch als eigene Karte. */
let wsSynth = null;
let wsBook = { get: () => null, set() {} };
{
  const ws = { coll: null, mode: 'lesson', sel: new Set(), from: '', to: '', cum: false, opt: true, multi: false };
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
      ? { id: 'c:hoeren', title: 'Wörter aus den Hörübungen', kind: 'Automatisch', sub: '', volume: 0 }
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
      add(baseColl, { key: 'base:' + g, base: g, title: label, unit: 'Primi passi und La città', pages: BASE_PAGES[g] || null, n: ws0.length, seen: ws0.filter(w => records[w.id]).length });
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

  const prozent = c => (c.n && c.seen ? Math.max(1, Math.round((100 * c.seen) / c.n)) : 0);
  // Lektionen mit Nummer ab 1 („0 · Primi passi“ ist der Einstieg, „Extra …“ und Wiederholung zählen nicht mit)
  const lektionen = c => new Set(c.secs.map(z => (z.unit || '').match(/^([1-9]\d*) ·/)?.[1]).filter(Boolean)).size;
  const ljBild = c => (c.img ? `<img class="lj-bild wc-img" src="${esc(c.img)}" alt="" loading="lazy">` : window.dajeLernjahrBild ? window.dajeLernjahrBild(c.volume) : '');
  const dein = c => !isTeacher() && c.volume > 0 && Number(c.volume) === klassenLernjahr();
  // Build 71: Ort des Lernjahrs (Torino, Roma, Siena e Venezia) passend zur Zeichnung
  const ort = c => { const o = c.img || !window.dajeLernjahrOrt ? '' : window.dajeLernjahrOrt(c.volume); return o ? `<span class="lj-ort" lang="it">${o}</span>` : ''; };
  const stand = (p, text) => `<span class="lj-stand${p ? '' : ' is-null'}">${p ? `<span class="lj-bar" aria-hidden="true"><i style="width:${p}%"></i></span>` : ''}<span class="lj-pz">${text}</span></span>`;
  function ljKachel(c) {
    const l = lektionen(c), p = prozent(c);
    return `<button class="ws-cover lj ${c.img ? 'has-img' : ''}" data-ws="open" data-coll="${esc(c.id)}" data-vol="${c.volume}">${ljBild(c)}<span class="lj-kopf"><span class="lj-stufe${dein(c) ? ' lj-dein' : ''}">${dein(c) ? `Dein ${c.volume}. Lernjahr` : esc(c.sub || 'Lehrwerk')}</span>${c.grade ? `<span class="lj-klasse">${'Klasse ' + c.grade}</span>` : ''}</span><span class="lj-text"><span class="lj-name"${c.label ? ' lang="it"' : ''}>${esc(c.label || c.series)}</span><span class="lj-meta">${l ? `<span>${plural(l, 'Lektion', 'Lektionen')}</span> · ` : ''}<span>${plural(c.n, 'Wort', 'Wörter')}</span></span>${isTeacher() ? '' : stand(p, p ? `${p} % geübt` : 'Noch nicht begonnen')}</span></button>`;
  }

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
    // Build 48: Lernjahre als große Kacheln mit eigenem Bild (lernjahr.js); auf dem iPhone untereinander, ab 700 px nebeneinander
    const books = cs => `<div class="ws-books lj-kacheln">${cs.map(ljKachel).join('')}</div>`;
    const group = (title, kinds) => {
      const cs = all.filter(c => kinds.includes(c.kind));
      if (kinds[0] === 'Lehrwerk' && cs.length) return `${sectionHead('', title)}${books(cs)}`;
      return cs.length
        ? `${sectionHead('', title)}<div class="cards-grid ws-colls">${cs.map(c => `<button class="ws-coll ${c.img ? 'has-img' : ''}" data-ws="open" data-coll="${esc(c.id)}">${c.img ? `<span class="ws-img"><img src="${esc(c.img)}" alt="" loading="lazy"></span>` : ''}${c.sub ? `<span class="ws-kind">${esc(c.sub)}</span>` : ''}<b>${esc(c.title)}</b><span class="ws-meta">${plural(c.secs.length, 'Abschnitt', 'Abschnitte')} · ${plural(c.n, 'Wort', 'Wörter')}</span>${teacher ? '' : !c.seen ? '' : `${bar(c.n, c.seen)}<span class="ws-state">${c.seen} von ${c.n} schon geübt</span>`}</button>`).join('')}</div>`
        : '';
    };
    $('main').innerHTML = `<div class="page">
      <header class="page-head place-head"><h1>Wortschatz</h1><p>Wähle ein Lernjahr oder eine Liste. Dort suchst du dir Lektionen aus und übst.</p></header>
      ${lead}
      ${group('Lernjahre', ['Lehrwerk'])}${group('Themenlisten', ['Themenliste', 'Automatisch'])}
      ${sectionHead('', 'Nachschlagen')}<div class="cards-grid ws-colls">
        <button class="ws-coll" data-nav="wortschatz"><b>Wörter nachschlagen</b><span class="ws-meta">In allen Listen suchen, auf Italienisch, Englisch oder Deutsch.</span></button>
        <button class="ws-coll" data-nav="verben"><b>Verben</b><span class="ws-meta">Formen aller Zeiten üben und überprüfen.</span></button>
      </div>
    </div>`;
  }

  // „1 · La città“ → Nummer als Marke, der Text bleibt für Vorlesen und Suche derselbe
  const ljTitel = n => {
    const m = /^(\d+) · (.+)$/.exec(n);
    return m ? `<span class="lj-nr">${m[1]}</span><span class="sr-only"> · </span><span class="lj-t">${esc(m[2])}</span>` : `<span class="lj-t">${esc(n)}</span>`;
  };
  // Build 71: im Wortschatz steht statt der Nummer ein Zeichen zum Thema; die Lektion steht klein darüber
  const ljKopf = n => {
    const m = /^(?:(\d+)|(Extra(?: \d+)?)) · (.+)$/.exec(n);
    if (!m || !window.dajeLektionBild) return ljTitel(n);
    return `<span class="lj-sym" aria-hidden="true">${window.dajeLektionBild(m[3])}</span><span class="lj-tt"><small class="lj-lk">${m[1] ? 'Lektion ' + m[1] : esc(m[2])}</small><span class="sr-only"> · </span><span class="lj-t" lang="it">${esc(m[3])}</span></span>`;
  };
  window.dajeLektionTitel = ljTitel; // auch Grammatik (grammatik.js)
  function ljHero(c) {
    const l = lektionen(c), p = prozent(c);
    return `<header class="page-head ws-cover lj lj-hero ${c.img ? 'has-img' : ''}" data-vol="${c.volume}">${ljBild(c)}<div class="lj-kopf"><span class="lj-stufe">${esc(c.sub || 'Italienisch')}</span>${c.grade ? `<span class="lj-klasse">${'Klasse ' + c.grade}</span>` : ''}${ort(c)}</div><div class="lj-text"><h1 class="lj-name" lang="it">${esc(c.title)}</h1><p class="lj-meta">${l ? `<span>${plural(l, 'Lektion', 'Lektionen')}</span> · ` : ''}<span>${plural(c.n, 'Wort', 'Wörter')}</span></p>${isTeacher() ? '' : stand(p, `${c.seen} von ${c.n} geübt`)}</div></header>`;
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
    // Build 9 (S9-07): Mehrfachauswahl (Häkchen, „Bis Lektion …“, frühere Lernjahre) erst nach „Mehrere Abschnitte wählen“
    const multi = ws.multi || ws.sel.size > 0 || ws.mode === 'page';
    const row = s => `<div class="ws-row">${multi ? `<label class="ws-pick"><input type="checkbox" data-ws="pick" data-key="${esc(s.key)}" ${ws.sel.has(s.key) ? 'checked' : ''}>` : '<span class="ws-pick">'}<span><b>${esc(s.title)}</b><small>${[pagesText(s.pages), !isTeacher() && s.seen ? `<span class="ws-geuebt">${s.seen} von ${s.n} geübt</span>` : plural(s.n, 'Wort', 'Wörter')].filter(Boolean).join(' · ')}</small></span>${multi ? '</label>' : '</span>'}${isTeacher() || !s.seen ? '' : bar(s.n, s.seen)}${s.id && typeof hwButton === 'function' ? hwButton('v:' + s.id) : ''}${s.id && isTeacher() ? (editorState.items.some(i => edId(i) === s.id) ? `<button class="quiet" data-ed-edit="${esc(s.id)}" title="Eigene Liste auf diesem Gerät">Eigene Liste · bearbeiten</button>` : typeof liveEditButton === 'function' ? liveEditButton(s.id, 'quiet') : '') : ''}<button class="button secondary" data-ws="one" data-key="${esc(s.key)}">Üben</button></div>`;
    // Sprung zu einer Lektion (lange Lernjahre: Lektion 5 lag ~2500 px tiefer)
    const jump = units.filter(u => u.name).length > 2 ? `<nav class="ws-jump chip-row" aria-label="Zu einer Lektion springen">${units.filter(u => u.name).map(u => `<button type="button" class="chip" data-ws="jump" data-unit="${esc(u.name)}">${esc(/^\d/.test(u.name) ? 'Lektion ' + u.name.match(/^\d+/)[0] : u.name.replace(/ · .*$/, ''))}</button>`).join('')}</nav>` : '';
    const tools = multi
      ? `<div class="ws-tools"><label>Bis Abschnitt … alles <select data-ws="upto"><option value="">–</option>${c.secs.map(s => `<option value="${esc(s.key)}">${esc((s.unit ? s.unit + ' · ' : '') + s.title)}</option>`).join('')}</select></label><button class="quiet" data-ws="all">Alle</button>${ws.sel.size ? '<button class="quiet" data-ws="none">Auswahl aufheben</button>' : '<button class="quiet" data-ws="multi-off">Fertig mit Auswählen</button>'}</div>`
      : `<div class="ws-tools"><button class="quiet ws-multi-on" data-ws="multi-on">Mehrere Abschnitte wählen …</button></div>`;
    const lessonView = `${jump}${tools}<div class="ws-units">${units.map(u => `<section class="ws-unit" data-unit="${esc(u.name || '')}">${u.name ? `<div class="ws-unit-head"><h3>${c.label ? ljKopf(u.name) : ljTitel(u.name)}</h3>${u.items.length > 1 ? `<button class="quiet ws-unit-go" data-ws="unit" data-unit="${esc(u.name)}">${/^\d/.test(u.name) ? 'Lektion üben' : 'Alle üben'}</button>` : ''}</div>` : ''}${u.items.map(row).join('')}</section>`).join('')}</div>`;
    const inRange = chosen(c);
    const pageView = `<div class="ws-tools"><label>von Seite <input type="number" inputmode="numeric" data-ws="from" min="${pMin}" max="${pMax}" value="${esc(String(ws.from))}"></label><label>bis einschließlich Seite <input type="number" inputmode="numeric" data-ws="to" min="${pMin}" max="${pMax}" value="${esc(String(ws.to))}"></label><button class="quiet" data-ws="allpages">Ganzes Buch</button></div><p class="muted small">Abschnitte, die den Seitenbereich berühren, sind enthalten.</p>${inRange.map(s => `<div class="ws-row"><span class="ws-pick"><span><b>${esc(s.title)}</b><small>${[s.unit, pagesText(s.pages), plural(s.n, 'Wort', 'Wörter')].filter(Boolean).join(' · ')}</small></span></span></div>`).join('') || '<p class="muted">In diesem Bereich liegt noch kein Abschnitt.</p>'}`;
    // Frühere Lernjahre zählen nur mit, wenn in diesem Buch etwas gewählt ist (sonst stünde „1026 Wörter ausgewählt“ ohne Auswahl).
    const prior = chosen(c).length ? earlierVolumes(c) : [];
    const cumBox = c.volume > 1 && priorVolumes(c).length ? `<label class="ws-cum"><input type="checkbox" data-ws="cum" ${ws.cum ? 'checked' : ''}> <span>Wörter aus<b> ${esc(priorVolumes(c).map(z => z.title).join(', '))}</b> mit abfragen</span></label>` : '';
    const sel = chosen(c);
    // Build 43 (L41-02): eigene Auswahl und frühere Lernjahre getrennt nennen; Lehrkräfte sehen dazu den Umfang als Liste
    const zahl = zs => zs.reduce((s, z) => s + secWords(z).length, 0);
    const words = zahl(sel), mehr = zahl(prior.flatMap(z => z.secs));
    const mehrInfo = mehr ? `<small class="ws-mehr"><span>dazu ${mehr} aus</span> <span lang="it">${esc(prior.map(z => z.title).join(', '))}</span>${isTeacher() ? ` · <span>zusammen ${words + mehr} Wörter, als Liste etwa ${Math.ceil((words + mehr) / 38)} Seiten</span>` : ''}</small>` : '';
    // Runde 10 (IN-5, IN-2): Herkunft und offene Rechte der Liste – nur für Lehrkräfte, kein Knopf.
    const vocabAll = isTeacher() ? contentList('vocabulary') : [];
    const rightsNotes = [...new Set(c.secs.flatMap(z => (z.id ? (vocabAll.find(x => x.id === z.id) || {}).sources || [] : []).filter(q => q.rights === 'needs_review').map(q => q.citation)))];
    const rightsBox = rightsNotes.length ? `<p class="ws-rights-note"><span class="flag">Rechte offen</span> ${rightsNotes.map(t => `<span>${esc(t)}</span>`).join(' ')}</p>` : '';
    const optBox = c.secs.some(z => z.id && (contentList('vocabulary').find(x => x.id === z.id) || { entries: [] }).entries.some(w => (w.tags || []).includes('fakultativ'))) ? `<label class="ws-cum"><input type="checkbox" data-ws="opt" ${ws.opt ? 'checked' : ''}> Extra-Wörter mitüben</label>` : '';
    // Build 10 (R10-17): ohne Auswahl keine Leiste (sie schaute sonst leer unter der Tab-Leiste hervor)
    const actionBar = words ? `<div class="ws-action on"><span><b>${plural(words, 'Wort', 'Wörter')}</b> · ${plural(sel.length, 'Abschnitt', 'Abschnitte')} ausgewählt${mehrInfo}</span><span class="ws-btns"><button class="button primary" data-ws="train">Auswahl üben</button>${isTeacher() ? `<button class="button secondary" data-ws="print">Drucken / Word</button>` : ''}</span></div>` : '';
    $('main').innerHTML = `<div class="page ws-page${c.label ? ' lj-seite' : ''}">
      <button class="quiet back-link" data-ws="home">Wortschatz</button>
${c.label ? ljHero(c) : `<header class="page-head"><div class="eyebrow">${esc(c.label ? 'Italienisch' : c.kind)}${c.sub ? ' · ' + esc(c.sub) : ''}</div><h1${c.label ? ' lang="it"' : ''}>${esc(c.title)}</h1><p>${plural(c.secs.length, 'Abschnitt', 'Abschnitte')} · ${plural(c.n, 'Wort', 'Wörter')}${isTeacher() ? '' : ` · ${c.seen} geübt`}</p></header>`}
      ${rightsBox}
      ${hasPages ? `<div class="ws-seg" role="tablist"><button role="tab" aria-selected="${ws.mode === 'lesson'}" data-ws="mode" data-wsmode="lesson">Nach Lektion</button><button role="tab" aria-selected="${ws.mode === 'page'}" data-ws="mode" data-wsmode="page">Nach Seiten</button></div>` : ''}
      ${multi ? cumBox : ''}
      ${multi ? optBox : ''}
      ${ws.mode === 'page' ? pageView : lessonView}
      ${actionBar}
    </div>`;
  }

  function render() {
    if (ws.coll) collection(); else home();
  }

  const secWords = s => {
    if (s.base) return WORDS.filter(w => w.group === s.base);
    const x = contentList('vocabulary').find(z => z.id === s.id);
    return x
      ? x.entries.filter(w => ws.opt || !(w.tags || []).includes('fakultativ')).map(w => ({ id: x.id + '-' + w.id, target: w.target, translations: w.translations, acceptedAnswers: w.acceptedAnswers, acceptedTranslations: w.acceptedTranslations, grammar: w.grammar, answerPolicy: w.answerPolicy, language: x.language, label: x.title, def: w.definition, example: w.example, related: w.related, synonyms: w.synonyms, antonyms: w.antonyms, family: w.family, usage: w.usage, contrast: w.contrast, say: w.say, ipa: w.ipa, audio: w.audio, image: w.image }))
      : [];
  };
  const allSecs = c => (chosen(c).length ? [...earlierVolumes(c).flatMap(z => z.secs), ...chosen(c)] : []);

  // „3 · Roma“ → „Lektion 3 · Roma“ (wie auf der Startseite bei „Weitermachen“)
  const unitName = u => (/^\d/.test(u || '') ? 'Lektion ' + u : u || '');
  /* Übungsart-Blatt (Build 9, S9-08/S9-12/FD-5): „Gemischt“ zuerst als Empfehlung (abgestuft nach Lernstand, EMPIRIE 1.7),
     „Ganze Lektion abfragen“ vor einem Test, „Schnell erkennen“ nur mit sicheren Wörtern; die einzelnen Arten darunter. */
  /* Build 48: „Primo anno · 1 · La città“ → kleine Zeile „Primo anno · Lektion 1“, darunter groß „La città“ */
  function blattTitel(label) {
    const m = /^(?:(.*) · )?(?:Lektion )?(\d+) · (.+)$/.exec(label);
    if (!m) return `<h2>${esc(label).replace(/ · /g, '&nbsp;· ')}</h2>`;
    const oben = [m[1], 'Lektion ' + m[2]].filter(Boolean);
    return `<div class="blatt-titel"><p class="eyebrow">${oben.map(x => `<span>${esc(x)}</span>`).join(' · ')}</p><h2>${esc(m[3]).replace(/ · /g, '&nbsp;· ')}</h2></div>`;
  }
  function trainDialog(secs, label, meta) {
    const n = secs.reduce((s, z) => s + z.n, 0);
    let d = $('ws-train-dialog');
    if (!d) { d = document.createElement('dialog'); d.id = 'ws-train-dialog'; d.setAttribute('aria-label', 'Übungsart wählen'); document.body.append(d); }
    d._secs = secs;
    d._meta = meta || { label, sub: '' };
    const lesson = !d._meta.liste && /^Lektion /.test(d._meta.label || '');
    const lang = portalLang(d._meta.lang || 'it');
    const fast = schnellWords(secs).length;
    const runden = Math.max(1, Math.ceil(n / (config.count || 10)));
    // offene „Ganze Lektion abfragen“ derselben Auswahl (auch nach Neustart der App, R10-12)
    const g = ganzGleich(secs);
    const mode = ([m, t, s]) => `<button class="mode" data-ws="go" data-training-mode="${m}"><b>${t}</b><small>${s}</small></button>`;
    // Build 15 (L15-06): nur Redemittel ausgewählt → Wendungen wiedererkennen; kein Schreiben Deutsch → Italienisch,
    // kein „Alles abfragen“ (das schreibt jedes Wort), keine Erklärungen zum Eintippen.
    const wendung = secs.length && secs.every(z => /^it-redemittel-/.test(String(z.id || '')));
    if (wendung) {
      d.innerHTML = `<div class="dialog-head">${blattTitel(label)}<button class="button secondary" data-close="ws-train-dialog">Schließen</button></div><p>${plural(n, 'Wendung', 'Wendungen')} · ${runden === 1 ? 'eine Runde' : 'etwa ' + runden + ' Runden'}</p>
      <button class="mode mode-main" data-ws="go" data-training-mode="mix">${isTeacher() ? '' : '<span class="mode-tag">Empfohlen</span>'}<b>Gemischt</b><small>Ansehen, erkennen, erinnern – Italienisch → Bedeutung, mit Beispielsatz</small></button>
      ${fast >= SCHNELL_MIN ? `<div class="mode-list mode-extra"><button class="mode" data-ws="schnell" data-training-mode="schnell"><b>Schnell erkennen</b><small>1 Minute · zwei Bedeutungen zur Wahl · nur zum Spaß</small></button></div>` : ''}
      <h3 class="mode-sub">Einzelne Übungsarten</h3>
      <div class="mode-list">${[['cards', 'Karten', 'Bedeutung erinnern und selbst einschätzen'], ['match', 'Zuordnen', 'Wendungen und Bedeutungen verbinden']].map(mode).join('')}</div>${beamerKnopf(label, d._meta.liste)}${listeHTML(d._meta.liste)}`;
      d.showModal();
      return;
    }
    // Build 10 (R10-14/R10-15): keine weitere Übungsart (Stopp); kurze Zeile; „Richtung“ gilt fürs Schreiben, auch in „Ganze Lektion abfragen“
    d.innerHTML = `<div class="dialog-head">${blattTitel(label)}<button class="button secondary" data-close="ws-train-dialog">Schließen</button></div><p>${plural(n, 'Wort', 'Wörter')} · ${runden === 1 ? 'eine Runde' : 'etwa ' + runden + ' Runden'}</p>
      <button class="mode mode-main" data-ws="go" data-training-mode="mix">${isTeacher() ? '' : '<span class="mode-tag">Empfohlen</span>'}<b>Gemischt</b><small>${isTeacher() ? 'Erkennen, erinnern, schreiben im Wechsel' : 'Passt sich deinem Lernstand an'}</small><span class="mode-los" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M8 5.200v13.600a.8.8 0 0 0 1.200.7l10.600-6.800a.8.8 0 0 0 0-1.400L9.200 4.500a.8.8 0 0 0-1.200.7z"/></svg></span></button>
      <div class="mode-list mode-extra"><button class="mode" data-ws="ganz" data-training-mode="ganz"><b>${lesson ? 'Ganze Lektion abfragen' : 'Alles abfragen'}</b><small>${g ? `${g.right.length} / ${g.total} schon richtig – weiter, wo du aufgehört hast` : 'Vor einem Test: jedes Wort schreiben, bis alles sitzt'}</small>${runden >= 3 ? '<small class="ganz-verteilen">1–2 Wochen vorher beginnen, 2–3 Runden pro Tag.</small>' : ''}</button>${fast >= SCHNELL_MIN ? `<button class="mode" data-ws="schnell" data-training-mode="schnell"><b>Schnell erkennen</b><small>1 Minute · ${plural(fast, 'bekanntes Wort', 'bekannte Wörter')}, zwei Bedeutungen zur Wahl · nur zum Spaß</small></button>` : ''}</div>
      <label class="field">Richtung beim Schreiben<select id="ws-direction"><option value="de-it">Deutsch → ${lang}</option><option value="it-de">${lang} → Deutsch</option></select></label>
      <h3 class="mode-sub">Einzelne Übungsarten</h3>
      <div class="mode-list mode-kacheln">${[['cards', 'Karten', 'Umdrehen, einschätzen'], ['write', 'Schreiben', 'Selbst eingeben'], ['match', 'Zuordnen', 'Paare verbinden'], ['definition', 'Erklärungen', 'Welches Wort ist gemeint?']].filter(([m]) => m !== 'definition' || secs.flatMap(secWords).some(w => w.def)).map(mode).join('')}</div>${kreativTeil(secs)}${beamerKnopf(label, d._meta.liste)}${listeHTML(d._meta.liste)}`;
    d.showModal();
  }
  /* Build 49: kreative Formen; „Experimentell“ = Beleg nur indirekt (kreativ.js) */
  function kreativTeil(secs) {
    const arten = krArten(secs.flatMap(secWords));
    if (!arten.length) return '';
    return `<h3 class="mode-sub">Kreativ</h3><div class="mode-list mode-kacheln">${arten.map(([m, t, s, exp]) => `<button class="mode" data-ws="go" data-training-mode="${m}"><b>${t}</b><small>${s}</small>${exp ? '<span class="mode-exp">Experimentell</span>' : ''}</button>`).join('')}</div>`;
  }
  /* Build 42 (L41-09): ein einzelner Abschnitt bzw. eine einzelne Liste – dasselbe Blatt, unten leise „Wörter ansehen“ und Drucken */
  function listeHTML(id) {
    const x = id && contentList('vocabulary').find(z => z.id === id);
    if (!x) return '';
    return `<div class="ws-train-liste"><details class="activity-word-preview"><summary>${/^it-redemittel-/.test(id) ? 'Wendungen ansehen' : 'Wörter ansehen'}</summary>${x.entries.map(w => `<p><b lang="${esc(x.language)}">${esc(w.target)}</b><span>${esc(w.translations.join(' / '))}</span></p>`).join('')}</details><button class="quiet" data-doc-open="vocab" data-id="${esc(id)}">Als Liste drucken oder Word</button></div>`;
  }
  function trainListe(s, c) {
    const x = contentList('vocabulary').find(z => z.id === s.id);
    const label = s.unit ? [unitName(s.unit), s.title].filter(Boolean).join(' · ') : (x && x.title) || s.title;
    trainDialog([s], label, { label, sub: s.unit || (x && !x.title.includes(c.title)) ? [c.title, c.grade ? 'Klasse ' + c.grade : ''].filter(Boolean).join(' · ') : '', liste: s.id, lang: x?.language });
  }
  window.wsListeUeben = id => {
    for (const c of sections()) {
      const s = c.secs.find(z => z.id === id);
      if (s) return trainListe(s, c);
    }
  };
  // Build 36 (V3): Lehrkräfte – „Am Beamer abfragen“ (beamer.js), mit den Wörtern dieses Blatts
  // Build 43 (L41-08): daneben dieselben Wörter als Liste oder Test drucken, ohne Umweg über „Mehrere Abschnitte wählen“
  const beamerKnopf = (label, liste) => (typeof window.bmKartenKnopf === 'function' ? window.bmKartenKnopf('data-bm-karten="ws"', label) : '') + (isTeacher() && !liste && current() ? '<button class="button secondary ws-druck" data-ws="print-dialog">Als Liste drucken oder Word</button>' : '');
  window.wsDialogWoerter = () => {
    const d = $('ws-train-dialog');
    return d && d._secs ? d._secs.flatMap(secWords) : [];
  };

  /* ---------- Ganze Lektion abfragen (S9-12): alle Wörter in Runden zu config.count, ohne Wiederholung, falsche kommen ans Ende,
     bis jedes Wort einmal richtig war. Geübt wird „Gemischt“ mit Schreiben (gemischt.js mixPlan ganz, R10-04): ein Wort ist
     „einmal richtig“ erst nach einem selbst geschriebenen richtigen Abruf ohne Tipp; neue Wörter vorher einmal als „Neues Wort“.
     Stand je Lernprofil auch in localStorage (daje-ganz-lokal-v1, R10-12): übersteht das Schließen der App, verfällt nach 2 Tagen.
     Der alte Schlüssel daje-ganz-v1 (sessionStorage) bleibt und wird weiter geschrieben. ---------- */
  // Build 12 (P12/S12-14): Stand 14 Tage statt 2 behalten, damit man die Lektion vor einem Test über Tage verteilen kann
  const GANZ_KEY = 'daje-ganz-v1', GANZ_LOKAL = 'daje-ganz-lokal-v1', GANZ_TAGE = 14;
  const tageSeit = d => Math.round((Date.parse(nowDate()) - Date.parse(d || '1970-01-01')) / 864e5);
  function ganzLesen() {
    let x = null;
    try { x = JSON.parse(localStorage.getItem(GANZ_LOKAL) || '{}')[activeProfile().id] || null; } catch {}
    if (!x) try { x = JSON.parse(sessionStorage.getItem(GANZ_KEY) || 'null'); } catch {}
    if (!x || !Array.isArray(x.queue) || !Array.isArray(x.right)) return null;
    if (!x.day) x.day = nowDate();
    return tageSeit(x.day) > GANZ_TAGE ? null : x;
  }
  let ganz = null;
  try { ganz = ganzLesen(); } catch {}
  const ganzSave = () => {
    try { sessionStorage.setItem(GANZ_KEY, JSON.stringify(ganz)); } catch {}
    try {
      const all = JSON.parse(localStorage.getItem(GANZ_LOKAL) || '{}');
      if (ganz) all[activeProfile().id] = ganz; else delete all[activeProfile().id];
      localStorage.setItem(GANZ_LOKAL, JSON.stringify(all));
    } catch {}
  };
  const ganzAktuell = () => {
    if (ganz && (!ganz.pid || ganz.pid === activeProfile().id) && tageSeit(ganz.day) <= GANZ_TAGE) return ganz;
    ganz = ganzLesen();
    return ganz;
  };
  const ganzOffenStand = g => !!(g && (g.queue.length || (g.cur || []).length));
  // gleiche Auswahl, noch offen → dort weitermachen statt neu anfangen
  function ganzGleich(secs) {
    const g = ganzAktuell();
    const keys = secs.map(z => z.key).join('|');
    return g && ganzOffenStand(g) && (g.secs || []).join('|') === keys && g.opt === ws.opt ? g : null;
  }
  function ganzStart(secs, meta) {
    if (ganzGleich(secs)) {
      ganz.dir = config.direction;
      return ganzNext();
    }
    const words = [...new Map(secs.flatMap(secWords).map(w => [w.id, w])).values()];
    if (!words.length) return;
    ganz = { pid: activeProfile().id, day: nowDate(), dir: config.direction, secs: secs.map(z => z.key), opt: ws.opt, label: meta.label || '', sub: meta.sub || '', art: meta.liste ? 'Alles abfragen' : 'Ganze Lektion abfragen', total: words.length, right: [], queue: shuffle(words.map(w => w.id)), cur: [] };
    ganzNext();
  }
  function ganzNext() {
    if (!ganzAktuell()) return;
    // Runde, die nicht zu Ende gespielt wurde (App geschlossen): ihre Wörter kommen zuerst wieder
    if ((ganz.cur || []).length) ganz.queue = [...ganz.cur.filter(id => !ganz.queue.includes(id) && !ganz.right.includes(id)), ...ganz.queue];
    if (!ganz.queue.length) return;
    const all = new Map(wsWordsFor(ganz.secs, ganz.opt).map(w => [w.id, w]));
    ganz.queue = ganz.queue.filter(id => all.has(id));
    const ids = ganz.queue.slice(0, config.count);
    ganz.queue = ganz.queue.slice(ids.length);
    ganz.cur = ids;
    ganz.day = nowDate();
    ganzSave();
    config.language = 'it';
    config.mode = 'mix';
    if (ganz.dir === 'de-it' || ganz.dir === 'it-de') config.direction = ganz.dir;
    start(ids.map(id => all.get(id)), 'mix', { label: ganz.label, sub: ganz.art || 'Ganze Lektion abfragen', src: { secs: ganz.secs, opt: ganz.opt, ganz: 1 } });
    if (session) session.pool = [...all.values()];
    view = 'lernen';
    markPortalNav('vokabeln');
  }
  // Rundenende (app.js finish): Stand nachtragen und anzeigen. Gilt nur für Runden aus „Ganze Lektion abfragen“.
  window.ganzStandHTML = s => {
    if (!s?.meta?.src?.ganz || !ganzAktuell()) return '';
    if (!s.ganzCounted) {
      s.ganzCounted = true;
      const missed = new Set([...s.missed, ...(s.seenOnly || []), ...(s.hinted || [])].map(w => w.id || w)),
        right = new Set(ganz.right),
        fresh = new Set(s.fresh || []);
      let k = 0;
      s.words.forEach((w, i) => {
        if (s.rep && s.rep[i]) return;
        if (missed.has(w.id)) {
          if (!ganz.queue.includes(w.id)) ganz.queue.push(w.id);
        } else if (!right.has(w.id)) {
          right.add(w.id);
          ganz.right.push(w.id);
          ganz.queue = ganz.queue.filter(id => id !== w.id);
          // R10-09: neue Wörter nicht alle am selben Tag wieder fällig, sondern über 1–3 Tage verteilt
          const r = records[w.id];
          if (fresh.has(w.id) && r && r.due === afterDays(1)) r.due = afterDays(1 + (k++ % 3));
        }
      });
      if (k) persistProfiles();
      ganz.cur = [];
      // Runden heute zählen (S12-14): ab der dritten Runde am selben Tag ein Hinweis aufs Verteilen
      ganz.heute = ganz.heute?.day === nowDate() ? { day: nowDate(), n: (ganz.heute.n || 0) + 1 } : { day: nowDate(), n: 1 };
      ganzSave();
    }
    const r = ganz.right.length,
      t = ganz.total;
    const genug = ganz.queue.length && (ganz.heute?.n || 0) >= 3;
    return `<div class="ganz-stand"><p><b>${r} / ${t}</b> Wörter einmal richtig geschrieben</p><div class="progress-track" role="progressbar" aria-label="Ganze Lektion abfragen" aria-valuemin="0" aria-valuemax="${t}" aria-valuenow="${r}"><div class="progress-fill" style="width:${t ? (100 * r) / t : 0}%"></div></div>${ganz.queue.length ? (genug ? '<p class="small muted ganz-verteilen">Für heute reicht es. Verteilt auf mehrere Tage behältst du mehr als an einem Abend. Morgen geht es hier weiter.</p>' : '') : `<p class="small muted">Alles einmal richtig. Morgen kurz wiederholen hilft beim Behalten am meisten.</p>`}</div>`;
  };
  window.ganzOffen = s => !!(s?.meta?.src?.ganz && ganzAktuell() && ganz.queue.length);
  /* Startseite (views.js): offene „Ganze Lektion abfragen“ von heute als Weitermachen-Karte (R10-03: nur am selben Tag) */
  window.ganzHeute = () => {
    const g = ganzAktuell();
    return g && ganzOffenStand(g) && g.day === nowDate() ? { label: g.label, sub: g.sub, right: g.right.length, total: g.total } : null;
  };
  window.ganzWeiter = () => (ganzAktuell() && ganzOffenStand(ganz) ? (ganzNext(), true) : false);

  /* ---------- Schnell erkennen (FD-5, Flüssigkeit nach Nation 2007/2013): 1 Minute, nur sichere Wörter (Stufe ≥ 3),
     italienisches Wort und zwei Bedeutungen. Kein Einfluss auf Stufen oder Tagesziel; Vergleich nur mit dem eigenen letzten Mal. ---------- */
  const SCHNELL_MIN = 6, SCHNELL_MS = 60000, SCHNELL_KEY = 'daje-schnell-v1';
  // Build 10 (R10-13): ab Stufe 2 (an zwei Tagen gewusst); reicht die Auswahl nicht, alle so gut bekannten Wörter
  const schnellBekannt = w => (records[w.id]?.step || 0) >= 2 && !records[w.id]?.difficult;
  const schnellAlle = () => (typeof lernWoerter === 'function' ? lernWoerter() : allTrainingWords()).filter(w => w.language === 'it' && schnellBekannt(w));
  const schnellWords = secs => {
    const own = [...new Map(secs.flatMap(secWords).filter(schnellBekannt).map(w => [w.id, w])).values()];
    return own.length >= SCHNELL_MIN ? own : [...new Map([...own, ...schnellAlle()].map(w => [w.id, w])).values()];
  };
  window.schnellBereit = () => schnellAlle().length >= SCHNELL_MIN;
  let fastRun = null;
  function schnellLast() {
    try { return JSON.parse(localStorage.getItem(SCHNELL_KEY) || '{}')[activeProfile().id] || null; } catch { return null; }
  }
  function schnellStart(secs) {
    const words = secs ? schnellWords(secs) : schnellAlle();
    if (words.length < SCHNELL_MIN) return;
    const pool = secs ? [...new Map(secs.flatMap(secWords).map(w => [w.id, w])).values()] : words;
    fastRun = { secs: secs ? secs.map(z => z.key) : null, words, pool: pool.length >= 2 ? pool : words, queue: [], n: 0, tries: 0, t0: 0, item: null, last: schnellLast() };
    document.body.classList.add('in-session');
    schnellItem();
    view = 'lernen';
    markPortalNav('vokabeln');
  }
  function schnellItem() {
    const f = fastRun;
    if (!f.queue.length) f.queue = shuffle(f.words);
    const w = f.queue.shift(),
      other = mixDistractors(w, f.pool, 1)[0];
    f.item = { w, opts: shuffle(other ? [w, other] : [w]) };
    schnellRender();
  }
  function schnellRender() {
    const f = fastRun,
      left = f.t0 ? Math.max(0, SCHNELL_MS - (Date.now() - f.t0)) : SCHNELL_MS;
    $('main').innerHTML = `<h1 class="sr-only">Schnell erkennen</h1><section class="session schnell"><div class="session-top"><button class="close-btn" data-ws="schnell-end" aria-label="Beenden"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button><div class="progress-track" aria-hidden="true"><div class="progress-fill schnell-time" style="width:${(100 * left) / SCHNELL_MS}%"></div></div><span class="session-count" aria-label="Richtig erkannt">${f.n}</span></div><p class="mix-kind"><b>Schnell erkennen</b><span>${f.t0 ? 'Tippe die Bedeutung an' : 'Die Minute läuft ab dem ersten Antippen'}</span></p><div class="flashcard"><div class="eyebrow">Italienisch</div><div class="word-display" lang="it">${wordHTML(f.item.w.target)}</div><div class="vb-opts schnell-opts">${f.item.opts.map((o, i) => `<button type="button" class="vb-opt" data-ws="schnell-pick" data-id="${esc(o.id)}" aria-keyshortcuts="${i + 1}">${esc(o.translations[0])}</button>`).join('')}</div></div></section>`;
  }
  // Build 10 (R10-13): kurz zeigen, was richtig war – falsch 600 ms rot (richtige Bedeutung grün), richtig kurz grün
  function schnellPick(id) {
    const f = fastRun;
    if (!f || f.done || f.wait) return;
    if (!f.t0) {
      f.t0 = Date.now();
      f.timer = setInterval(schnellTick, 250);
    }
    f.tries++;
    const ok = id === f.item.w.id;
    if (ok) f.n++;
    document.querySelectorAll('.schnell-opts [data-id]').forEach(b => {
      if (b.dataset.id === f.item.w.id) b.classList.add('ok');
      else if (b.dataset.id === id) b.classList.add('wrong');
      b.setAttribute('aria-disabled', 'true');
    });
    f.wait = true;
    setTimeout(() => {
      f.wait = false;
      if (fastRun === f && !f.done) schnellItem();
    }, ok ? 180 : 600);
  }
  function schnellTick() {
    const f = fastRun;
    if (!f || !document.querySelector('.schnell')) return schnellStop();
    const left = SCHNELL_MS - (Date.now() - f.t0);
    const bar = document.querySelector('.schnell-time');
    if (bar) bar.style.width = Math.max(0, (100 * left) / SCHNELL_MS) + '%';
    if (left <= 0) schnellFinish();
  }
  function schnellStop() {
    if (fastRun?.timer) clearInterval(fastRun.timer);
    if (fastRun) fastRun.done = true;
    document.body.classList.remove('in-session');
  }
  function schnellFinish() {
    const f = fastRun;
    schnellStop();
    try {
      const all = JSON.parse(localStorage.getItem(SCHNELL_KEY) || '{}');
      all[activeProfile().id] = { n: f.n, at: nowDate() };
      localStorage.setItem(SCHNELL_KEY, JSON.stringify(all));
    } catch {}
    const last = f.last;
    $('main').innerHTML = `<section class="round-result erg glass" style="border-radius:26px"><div class="eyebrow">Wortschatz · Schnell erkennen</div><div class="erg-new" aria-hidden="true">${f.n}</div><h1>${f.n === 1 ? '1 Wort in einer Minute erkannt' : f.n + ' Wörter in einer Minute erkannt'}</h1><p class="muted">${last ? `Letztes Mal: ${last.n}.` : 'Beim nächsten Mal siehst du hier dein letztes Ergebnis.'} Nur zum Spaß, zählt nicht fürs Wiederholen.</p><div class="session-actions"><button class="button primary" data-ws="schnell-again">Noch eine Minute</button><button class="button secondary" data-ws="schnell-end">Fertig</button></div></section>`;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  window.schnellZustand = () => fastRun; // für Tests
  document.addEventListener('keydown', e => {
    if (!fastRun || fastRun.done || !document.querySelector('.schnell') || !/^[12]$/.test(e.key) || e.metaKey || e.ctrlKey || e.altKey) return;
    const b = document.querySelectorAll('.schnell-opts [data-id]')[Number(e.key) - 1];
    if (!b) return;
    e.preventDefault();
    schnellPick(b.dataset.id);
  });

  function go(mode) {
    const d = $('ws-train-dialog');
    const words = d._secs.flatMap(secWords);
    config.language = d._meta.lang || 'it';
    config.direction = $('ws-direction')?.value || (words.length && words.every(w => /^it-redemittel-/.test(w.id)) ? 'it-de' : 'de-it');
    config.mode = mode;
    d.close();
    const meta = { ...d._meta, src: { secs: d._secs.map(z => z.key), opt: ws.opt } };
    start(mode === 'definition' ? words.filter(w => w.def) : words, mode, meta);
    view = 'lernen';
    markPortalNav('vokabeln');
  }

  // Titel aus der Auswahl: „Secondo anno · 1 · Ricordi“, „Secondo anno · Lektion 1–3“, sonst „… · Auswahl“
  function printTitel(c, own) {
    const units = [...new Set(own.map(z => z.unit || ''))];
    if (units.length === 1 && units[0]) return [c.title, units[0], own.length === 1 && own[0].title !== units[0] ? own[0].title : ''].filter(Boolean).join(' · ');
    if (own.length === 1) return c.title + ' · ' + own[0].title;
    const nr = units.map(u => (/^\d+/.test(u) ? parseInt(u, 10) : NaN));
    if (units.length > 1 && nr.every((n, i) => n === nr[0] + i)) return `${c.title} · Lektion ${nr[0]}–${nr[nr.length - 1]}`;
    return c.title + (own.length === c.secs.length ? '' : ' · Auswahl');
  }
  function printSel(c, secs = allSecs(c), own = chosen(c)) {
    if (!secs.length) return;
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
    wsSynth = { format: 'theis-learning-package', schemaVersion: '1.2', kind: 'vocabulary', id: 'ws-auswahl', title: printTitel(c, own), language: (contentList('vocabulary').find(x => x.id === secs.find(z => z.id)?.id) || {}).language || 'it', translationLanguage: 'de', level: 'A1', description: '', topics: [], collection: c.title, section: 'Auswahl', sources: [], entries };
    openVocabDoc('ws-auswahl');
  }

  vocabularyLibrary = render;
  // Für verlauf.js: geöffnetes Buch lesen und (beim Zurückgehen) wiederherstellen.
  wsBook = {
    get: () => ws.coll,
    set(coll) {
      if (coll === ws.coll) return;
      Object.assign(ws, { coll, mode: 'lesson', sel: new Set(), from: '', to: '', multi: false, cum: false });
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
  // Lektionen für die Suche (Build 42, L41-04: hieß wsUnits und wurde von worksheet.js überschrieben – „Lektion 3“ fand nichts)
  window.wsLektionen = () =>
    sections()
      .filter(c => c.kind === 'Lehrwerk')
      .flatMap(c => [...new Set(c.secs.map(s => s.unit).filter(Boolean))].map(u => ({ coll: c.id, book: c.title, sub: c.sub || '', grade: c.grade || 0, unit: u, n: c.secs.filter(s => s.unit === u).reduce((n, s) => n + s.n, 0) })));

  document.addEventListener('click', e => {
    const closer = e.target.closest('[data-portal="close-print"]');
    if (closer && wsSynth) setTimeout(() => (wsSynth = null), 0);
    const b = e.target.closest('[data-ws]');
    if (!b || b.tagName === 'INPUT' || b.tagName === 'SELECT') return;
    const a = b.dataset.ws;
    // Build 10 (R10-16): Buch öffnen gleitet wie eine Unterseite von rechts herein, zurück von links
    if (a === 'open') { ws.coll = b.dataset.coll; ws.mode = 'lesson'; ws.sel = new Set(); ws.multi = ws.cum = false; ws.from = ws.to = ''; render(); return typeof pageIn === 'function' && pageIn('vokabeln:buch'); }
    if (a === 'home') { ws.coll = null; render(); return typeof pageIn === 'function' && pageIn('vokabeln'); }
    if (a === 'mode') { ws.mode = b.dataset.wsmode; return render(); }
    if (a === 'all') { current().secs.forEach(s => ws.sel.add(s.key)); return render(); }
    if (a === 'none') { ws.sel = new Set(); return render(); }
    if (a === 'multi-on') { ws.multi = true; return render(); }
    if (a === 'multi-off') { ws.multi = false; ws.sel = new Set(); return render(); }
    if (a === 'jump') {
      const sec = [...document.querySelectorAll('.ws-unit')].find(z => z.dataset.unit === b.dataset.unit);
      return sec?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    if (a === 'allpages') { ws.from = ws.to = ''; return render(); }
    if (a === 'schnell-pick') return schnellPick(b.dataset.id);
    if (a === 'schnell-again') return fastRun && schnellStart(fastRun.secs ? sections().flatMap(z => z.secs).filter(z => fastRun.secs.includes(z.key)) : null);
    if (a === 'schnell-alle') return schnellStart(null);
    if (a === 'schnell-end') {
      schnellStop();
      fastRun = null;
      return nav('vokabeln');
    }
    if (a === 'ganz-weiter') return ganzNext();
    // Übungsart-Blatt: geht auch außerhalb des Buchs auf (Suche, Klassensitzung, Hörübung)
    if (a === 'go') return go(b.dataset.trainingMode);
    if (a === 'ganz') {
      const d = $('ws-train-dialog');
      config.direction = $('ws-direction')?.value || 'de-it';
      d.close();
      return ganzStart(d._secs, d._meta);
    }
    if (a === 'schnell') {
      const d = $('ws-train-dialog');
      d.close();
      return schnellStart(d._secs);
    }
    const c = current();
    if (!c) return;
    if (a === 'one') {
      const s = c.secs.find(z => z.key === b.dataset.key);
      if (s.base) { return nav('lernen'); }
      return trainListe(s, c);
    }
    if (a === 'train') {
      const secs = allSecs(c), own = chosen(c), units = [...new Set(own.map(z => z.unit))];
      const label = own.length === 1 ? [unitName(own[0].unit), own[0].title].filter(Boolean).join(' · ') : units.length === 1 && units[0] ? unitName(units[0]) + ' · ' + plural(own.length, 'Abschnitt', 'Abschnitte') : 'Auswahl · ' + plural(own.length, 'Abschnitt', 'Abschnitte');
      return trainDialog(secs, c.title, { label, sub: [c.title, c.grade ? 'Klasse ' + c.grade : '', secs.length > own.length ? 'mit früheren Lernjahren' : ''].filter(Boolean).join(' · ') });
    }
    // Eine ganze Lektion üben: nur ihre Abschnitte, ohne frühere Lernjahre und ohne die Auswahl darüber
    if (a === 'unit') return trainDialog(c.secs.filter(s => s.unit === b.dataset.unit), c.title + ' · ' + b.dataset.unit, { label: unitName(b.dataset.unit), sub: [c.title, c.grade ? 'Klasse ' + c.grade : ''].filter(Boolean).join(' · ') });
    if (a === 'print') return printSel(c);
    if (a === 'print-dialog') {
      const d = $('ws-train-dialog');
      const eigene = d._secs.filter(z => c.secs.some(x => x.key === z.key));
      d.close();
      return printSel(c, d._secs, eigene);
    }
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
