'use strict';
/*
 * Arbeitsblatt-Mappe für Lehrkräfte: Übungen (Grammatik und Hören) sammeln, per Ziehen oder Pfeilen ordnen,
 * auf mehrere Blätter verteilen und als A4 drucken: Aufgabenblatt mit Kopf (Name, Klasse, Datum, Punkte),
 * durchgehender Nummerierung, auf Wunsch mit Merkkasten; dazu Lösungen oder kurzer Schlüssel.
 * Jedes Blatt beginnt auf einer neuen Seite (dialog.js: .hb-sheet). Gespeichert nur in diesem Browser.
 */
const WS_KEY = 'daje-arbeitsblatt-v1';
let wsDraft = (() => {
  try {
    const x = JSON.parse(localStorage.getItem(WS_KEY) || 'null');
    if (x && Array.isArray(x.sheets) && x.sheets.every(Array.isArray)) return { title: '', rule: true, ...x };
  } catch (e) {}
  return { title: '', sheets: [[]], rule: true };
})();
const WS_T = {
  it: ['Scheda di lavoro', 'Soluzioni', 'Foglio', 'Ascolta', 'Regola'],
  en: ['Worksheet', 'Answer key', 'Sheet', 'Listen', 'Rule'],
  fr: ['Fiche de travail', 'Corrigé', 'Feuille', 'Écoute', 'Règle'],
  es: ['Ficha de trabajo', 'Soluciones', 'Hoja', 'Escucha', 'Regla'],
  de: ['Arbeitsblatt', 'Lösungen', 'Blatt', 'Hören', 'Merkkasten']
};
function wsSave() {
  try {
    localStorage.setItem(WS_KEY, JSON.stringify(wsDraft));
  } catch (e) {}
  wsRefresh();
}
const wsAll = () => wsDraft.sheets.flat();
/* Nur Übungen, die es (noch) gibt: gelöschte Pakete bleiben gespeichert, zählen und drucken aber nicht mit. */
const wsKnown = () => wsAll().filter(id => findTask(id));

/* Build 9 (N13): Umfang einer Übung in Einheiten, wie sie bearbeitet werden („8 Lücken“, „10 Zuordnungen“), statt „1 Aufgabe“.
   Zählt nur, was die Bewertung als Teil zählt; offene Antworten und Auswahlfragen zählen je als eine Aufgabe. Keine Minuten. */
const WS_UNIT = { gap_fill: ['Lücke', 'Lücken'], gap_choice: ['Lücke', 'Lücken'], note_fill: ['Lücke', 'Lücken'], table_fill: ['Lücke', 'Lücken'], error_correction: ['Fehler', 'Fehler'], matching: ['Paar', 'Paare'], categorize: ['Zuordnung', 'Zuordnungen'], speaker_match: ['Zuordnung', 'Zuordnungen'], sentence_completion: ['Satz', 'Sätze'] };
function wsUnits(x) {
  const by = new Map();
  (x?.questions || []).forEach(q => {
    const u = WS_UNIT[q.type];
    const n = u ? Math.max(1, TheisContent.scoreAnswer(q, '').max) : 1;
    const k = u ? u.join('|') : 'Aufgabe|Aufgaben';
    by.set(k, (by.get(k) || 0) + n);
  });
  return [...by.entries()].map(([k, n]) => ({ n, sg: k.split('|')[0], pl: k.split('|')[1] }));
}
const wsUnitCount = x => wsUnits(x).reduce((s, u) => s + u.n, 0);
// „8 Lücken“, „10 Zuordnungen + 1 Aufgabe“; jede Angabe ein eigener Textknoten (Übersetzung mit {n})
function wsSize(x) {
  const list = wsUnits(x);
  if (!list.length) return '';
  if (list.length > 2) return `<span>${plural(wsUnitCount(x), 'Teil', 'Teile')}</span>`;
  return list.map(u => `<span>${plural(u.n, u.sg, u.pl)}</span>`).join(' + ');
}
function wsButton(id) {
  if (!isTeacher() || EMBED) return '';
  const on = wsAll().includes(id);
  return `<button class="button secondary ws-add" data-ws-add="${esc(id)}" aria-pressed="${on}">${on ? 'In der Mappe ✓' : 'In die Mappe'}</button>`;
}
function wsToggle(id) {
  const at = wsDraft.sheets.findIndex(s => s.includes(id));
  if (at >= 0) wsDraft.sheets[at] = wsDraft.sheets[at].filter(x => x !== id);
  else {
    if (wsAll().length >= 40) return toast('Höchstens 40 Übungen pro Mappe.');
    wsDraft.sheets[wsDraft.sheets.length - 1].push(id);
  }
  wsSave();
  toast(at >= 0 ? 'Aus der Unterrichtsmappe genommen.' : 'In die Unterrichtsmappe gelegt.');
}
function wsRefresh() {
  document.querySelectorAll('[data-ws-add]').forEach(b => {
    const on = wsAll().includes(b.dataset.wsAdd);
    b.setAttribute('aria-pressed', String(on));
    b.textContent = on ? 'In der Mappe ✓' : 'In die Mappe';
  });
  let pill = $('ws-pill');
  const n = wsKnown().length;
  if (!isTeacher() || !n || EMBED) return pill?.remove();
  if (!pill) {
    pill = document.createElement('button');
    pill.id = 'ws-pill';
    pill.className = 'hw-pill ws-pill';
    pill.dataset.wsOpen = '1';
    document.body.append(pill);
  }
  pill.innerHTML = `Mappe <b>${n}</b>`;
  pill.setAttribute('aria-label', 'Unterrichtsmappe öffnen: ' + plural(n, 'Übung', 'Übungen'));
}

/* ---------- Schnell zusammenstellen: fünf passende Übungen zufällig ---------- */
const WSQ_KEY = 'daje-mappe-schnell-v1';
// Build 9 (N11): Ohne eigene Wahl im Zusammensteller gilt das Lernjahr, das die Lehrkraft in Grammatik gewählt hat (nicht fest Kl. 8).
const wsqBand0 = () => (typeof GR_STATE !== 'undefined' && GR_STATE.band >= 1 && GR_STATE.band <= 5 ? GR_STATE.band : 1);
let wsQuick = Object.assign({ lang: 'it', kind: 'grammar', band: wsqBand0(), level: '', query: '', picks: [], mode: 'thema', until: '', count: 5 }, read(WSQ_KEY, {}));
/* L23: Klasse und Lernjahr überall gleich benannt: „Kl. 8 · 1. Lernjahr“ (Lernjahr 5/6 = Kl. 12/13). */
const wsYear = b => (b >= 5 ? 'Kl. 12/13 · 5./6. Lernjahr' : `Kl. ${b + 7} · ${b}. Lernjahr`);
const wsqSave = () => save(WSQ_KEY, wsQuick);
let wsQuickFlow = false; // nach „In die Mappe übernehmen“ gleich den Klassenlink öffnen (Klasse starten, Vertretung)
/* Vertretungsstunde (Build 9, N11): ein Weg ohne Themenwissen – Lernjahr wählen, fünf gemischte Übungen, Klassenlink. */
function wsVertretung() {
  Object.assign(wsQuick, { mode: 'jahr', kind: 'grammar', band: wsQuick.band >= 1 && wsQuick.band <= 5 ? wsQuick.band : wsqBand0(), picks: [], touched: true });
  wsqSave();
  wsQuickFlow = true;
  wsqShuffle();
  wsComposer();
}
document.addEventListener('click', e => e.target.closest?.('[data-ws-vertretung]') && wsVertretung());
// Mehrere Themen: durch Komma oder Semikolon getrennt
const wsqTerms = () => wsQuick.query.split(/[,;]+/).map(t => t.trim().toLocaleLowerCase()).filter(Boolean);
const wsqHay = x => [x.title, x.description, x.grammar?.topicTitle, x.catalog?.textbook?.unit, ...(x.topics || [])].join(' ').toLocaleLowerCase();
// Themen in Lehrwerksfolge bis einschließlich des gewählten Themas (alle Lernjahre davor eingeschlossen)
function wsqUntilTopics() {
  if (typeof grTopics !== 'function' || !wsQuick.until) return [];
  const all = grTopics().filter(t => t.lang === wsQuick.lang && t.band);
  const i = all.findIndex(t => t.id === wsQuick.until);
  return i < 0 ? [] : all.slice(0, i + 1);
}
function wsqBase() {
  const kinds = wsQuick.kind === 'both' ? ['grammar', 'listening'] : [wsQuick.kind];
  return kinds
    .flatMap(k => contentList(k))
    .filter(x => x.language === wsQuick.lang)
    .filter(x => x.kind !== 'grammar' || !wsQuick.level || x.grammar.difficulty === wsQuick.level)
    .filter(x => !wsAll().includes(x.id));
}
// Gruppen, aus denen gleichmäßig gezogen wird: je Thema (Komma-Liste) bzw. je Grammatikthema (Wiederholung)
function wsqGroups() {
  const base = wsqBase();
  // Vertretungsstunde (N11): alle Themen eines Lernjahrs gemischt, reihum je Thema eine Übung
  if (wsQuick.mode === 'jahr') {
    const band = wsQuick.band || 1;
    const ids = new Set((typeof grTopics === 'function' ? grTopics() : []).filter(t => t.lang === wsQuick.lang && t.band && grYear(t.band) === band).map(t => t.id));
    const by = {};
    base.filter(x => x.kind === 'grammar' && ids.has(x.grammar.topic)).forEach(x => (by[x.grammar.topic] ||= []).push(x));
    return Object.values(by);
  }
  if (wsQuick.mode === 'bis') {
    const ids = new Set(wsqUntilTopics().map(t => t.id));
    const by = {};
    base.filter(x => x.kind === 'grammar' && ids.has(x.grammar.topic)).forEach(x => (by[x.grammar.topic] ||= []).push(x));
    return Object.values(by);
  }
  const inBand = base.filter(x => x.kind !== 'grammar' || !wsQuick.band || grYear(grBand(x)) === wsQuick.band);
  const terms = wsqTerms();
  if (!terms.length) return [inBand];
  return terms.map(t => inBand.filter(x => (typeof dajeSuche !== 'undefined' ? dajeSuche.match(wsqHay(x), t) : wsqHay(x).includes(t)))).filter(g => g.length);
}
function wsqPool() {
  return [...new Set(wsqGroups().flat())];
}
function wsqShuffle(keep = []) {
  const rnd = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(z => z[1]);
  const groups = rnd(wsqGroups().map(g => rnd(g.filter(x => !keep.includes(x.id)))));
  const out = [...keep];
  const n = Number(wsQuick.count) || 5;
  // reihum aus jeder Gruppe eine Übung, bis die Anzahl erreicht ist
  for (let round = 0; out.length < n && groups.some(g => g.length > round); round++)
    for (const g of groups) {
      if (out.length >= n) break;
      const x = g[round];
      if (x && !out.includes(x.id)) out.push(x.id);
    }
  wsQuick.picks = out.slice(0, n);
  wsqSave();
}
function wsQuickHTML(open) {
  const topics = typeof grTopics === 'function' ? [...new Set(grTopics().filter(t => !wsQuick.band || grYear(t.band) === wsQuick.band).map(t => t.title))] : [];
  const seg = (k, list) => `<div class="chip-row" role="group">${list.map(([v, l]) => `<button type="button" class="chip" data-wsq="${k}" data-v="${v}" aria-pressed="${String(wsQuick[k]) === String(v)}">${l}</button>`).join('')}</div>`;
  const picks = wsQuick.picks.map(id => findTask(id)).filter(Boolean);
  const total = wsqPool().length;
  const langs = Object.keys(LERN_NAMES);
  const bis = wsQuick.mode === 'bis';
  const jahr = wsQuick.mode === 'jahr';
  const allTopics = typeof grTopics === 'function' ? grTopics().filter(t => t.lang === wsQuick.lang && t.band) : [];
  const untilSel = `<label class="field">Wiederholung bis einschließlich<select id="wsq-until"><option value="">Thema wählen …</option>${[...new Set(allTopics.map(t => t.band))]
    .map(bd => `<optgroup label="${esc((ANNO_NAMES[bd] || '') + ' · ' + (bd >= 5 ? 'Kl. ' + (bd + 7) + ' · ' + bd + '. Lernjahr' : wsYear(bd)))}">${allTopics.filter(t => t.band === bd).map(t => `<option value="${esc(t.id)}" ${wsQuick.until === t.id ? 'selected' : ''}>Kl. ${bd + 7} · ${esc(t.unit.replace(/ · .*/, ''))} · ${esc(t.title)}</option>`).join('')}</optgroup>`)
    .join('')}</select></label>`;
  const nUntil = bis ? wsqUntilTopics().length : 0;
  return `<details class="ws-quick" ${open || picks.length || wsQuick.touched ? 'open' : ''}><summary>Übungen schnell zusammenstellen</summary>
    <div class="ws-quick-grid">
      ${langs.length > 1 ? `<div><span class="vb-label">Lernsprache</span>${seg('lang', langs.map(l => [l, LERN_NAMES[l]]))}</div>` : ''}
      <div><span class="vb-label">Auswahl</span>${seg('mode', [['thema', 'nach Thema'], ['bis', 'Wiederholung bis …'], ['jahr', 'ganzes Lernjahr']])}</div>
      ${bis || jahr ? '' : `<div><span class="vb-label">Art</span>${seg('kind', [['grammar', 'Grammatik'], ['listening', 'Hören'], ['both', 'beides']])}</div>`}
      ${!bis && (jahr || wsQuick.kind !== 'listening') ? `<div><span class="vb-label">Lernjahr</span>${seg('band', [1, 2, 3, 4, 5].map(b => [b, wsYear(b)]).concat(jahr ? [] : [[0, 'alle']]))}<p class="small muted ws-band-note">Klasse bei Beginn in Klasse 8. Später begonnen? Nach dem Lernjahr wählen.</p></div>` : ''}
      ${wsQuick.kind !== 'listening' || bis || jahr ? `<div><span class="vb-label">Stufe</span>${seg('level', [['', 'alle'], ['leicht', 'Stufe 1 · einfach'], ['mittel', 'Stufe 2 · mittel'], ['schwer', 'Stufe 3 · schwer']])}</div>` : ''}
      <div><span class="vb-label">Anzahl</span>${seg('count', [[5, '5'], [8, '8'], [10, '10']])}</div>
      ${
        bis
          ? untilSel + (nUntil ? `<p class="small muted">Gemischt aus ${plural(nUntil, 'Thema', 'Themen')}, je Thema höchstens eine Übung, solange es reicht.</p>` : '')
          : jahr
          ? '<p class="small muted ws-jahr-note">Alle Themen des Lernjahrs gemischt, je Thema höchstens eine Übung. Gut für Vertretungsstunden: Kein Wissen über das aktuelle Thema nötig.</p>'
          : `<label class="field">Thema oder Stichwort <small class="muted">(mehrere mit Komma)</small><input id="wsq-query" list="wsq-topics" value="${esc(wsQuick.query)}" placeholder="z. B. Perfekt, articolo, possessivi"></label>
      <datalist id="wsq-topics">${topics.map(t => `<option value="${esc(t)}">`).join('')}</datalist>`
      }
    </div>
    <div class="ws-quick-act"><button type="button" class="button primary" data-wsq-go>${picks.length ? 'Neu mischen' : (Number(wsQuick.count) || 5) + ' Übungen zusammenstellen'}</button><span class="small muted">${plural(total, 'passende Übung', 'passende Übungen')}</span></div>
    ${
      picks.length
        ? `<ol class="ws-quick-list">${picks
            .map(x => `<li><span><b>${esc(x.title)}</b><small>${x.kind === 'grammar' ? `<span>Grammatik</span>${typeof grBand === 'function' && grBand(x) ? ' · <span>' + esc(wsYear(grYear(grBand(x)))) + '</span>' : ''} · ${esc(x.grammar.topicTitle)} · <span>${esc({ leicht: 'Stufe 1', mittel: 'Stufe 2', schwer: 'Stufe 3' }[x.grammar.difficulty] || '')}</span>` : 'Hörübung'} · ${esc(portalLang(x.language))} · ${esc(x.level)}</small></span><span class="ws-acts"><button type="button" class="quiet" data-wsq-swap="${esc(x.id)}" aria-label="Austauschen" title="Austauschen">↻</button><button type="button" class="quiet" data-wsq-drop="${esc(x.id)}" aria-label="Entfernen">✕</button></span></li>`)
            .join('')}</ol><div class="ws-quick-act"><button type="button" class="button primary" data-wsq-take>${wsQuickFlow ? 'In die Mappe und weiter zum Klassenlink' : 'In die Mappe übernehmen'}</button></div>`
        : ''
    }
  </details>`;
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-wsq],[data-wsq-go],[data-wsq-swap],[data-wsq-drop],[data-wsq-take]');
  if (!t) return;
  if (t.dataset.wsq) {
    const k = t.dataset.wsq;
    wsQuick[k] = k === 'band' || k === 'count' ? Number(t.dataset.v) : t.dataset.v;
    wsQuick.touched = true;
    wsQuick.picks = [];
    wsqSave();
    return wsComposer();
  }
  if (t.hasAttribute('data-wsq-go')) {
    if ($('wsq-query')) wsQuick.query = $('wsq-query').value || '';
    if (wsQuick.mode === 'jahr' && !wsQuick.band) wsQuick.band = wsqBand0();
    if (wsQuick.mode === 'bis' && !wsQuick.until) return toast('Bitte zuerst das Thema wählen, bis zu dem wiederholt wird.');
    wsqShuffle();
    if (!wsQuick.picks.length) toast('Keine passenden Übungen. Bitte Thema oder Filter ändern.');
    return wsComposer();
  }
  if (t.dataset.wsqSwap) {
    const pool = wsqPool().filter(x => !wsQuick.picks.includes(x.id));
    if (!pool.length) return toast('Keine weitere passende Übung.');
    wsQuick.picks = wsQuick.picks.map(id => (id === t.dataset.wsqSwap ? pool[Math.floor(Math.random() * pool.length)].id : id));
    wsqSave();
    return wsComposer();
  }
  if (t.dataset.wsqDrop) {
    wsQuick.picks = wsQuick.picks.filter(id => id !== t.dataset.wsqDrop);
    wsqSave();
    return wsComposer();
  }
  if (t.hasAttribute('data-wsq-take')) {
    const room = 40 - wsAll().length;
    const add = wsQuick.picks.filter(id => !wsAll().includes(id)).slice(0, room);
    wsDraft.sheets[wsDraft.sheets.length - 1].push(...add);
    if (!wsDraft.title && wsQuick.mode === 'bis' && wsQuick.until) wsDraft.title = 'Wiederholung bis ' + (grTopics().find(t => t.id === wsQuick.until)?.title || '');
    else if (!wsDraft.title && wsQuick.mode === 'jahr') wsDraft.title = 'Wiederholung ' + wsYear(wsQuick.band || 1);
    else if (!wsDraft.title && wsQuick.query) wsDraft.title = wsQuick.query;
    wsQuick.picks = [];
    wsQuick.touched = false;
    wsqSave();
    wsSave();
    toast(plural(add.length, 'Übung', 'Übungen') + ' in die Mappe gelegt.');
    // „Klasse starten“ bzw. „Vertretungsstunde“: nach dem Zusammenstellen direkt zum Klassenlink (nur die neuen Übungen)
    if (wsQuickFlow && add.length && typeof klLinkDialog === 'function') {
      wsQuickFlow = false;
      $('ws-dialog')?.close();
      return klLinkDialog(add, wsDraft.title || undefined);
    }
    return wsComposer();
  }
});
document.addEventListener('change', e => {
  if (e.target.id !== 'wsq-until') return;
  wsQuick.until = e.target.value;
  wsQuick.touched = true;
  wsQuick.picks = [];
  wsqSave();
  wsComposer();
});
document.addEventListener('input', e => {
  if (e.target.id === 'wsq-query') {
    wsQuick.query = e.target.value;
    wsqSave();
  }
});

/* ---------- Differenzierung nach Stufe (Build 9, N7) ---------- */
const WS_STUFE = { leicht: 1, mittel: 2, schwer: 3 };
const wsStufeOf = id => WS_STUFE[findTask(id)?.grammar?.difficulty] || 0;
// „Stufe 2 · mittel“, wenn alle Grammatikübungen eines Blatts dieselbe Stufe haben (Hörübungen zählen nicht mit)
function wsSheetStufe(ids) {
  const st = [...new Set(ids.filter(id => findTask(id)).map(wsStufeOf).filter(Boolean))];
  return st.length === 1 ? `Stufe ${st[0]} · ${['', 'einfach', 'mittel', 'schwer'][st[0]]}` : '';
}
// Mappe nach Stufe auf Blätter verteilen: Stufe 1, 2, 3; Übungen ohne Stufe (Hören) auf ein eigenes Blatt dahinter
function wsSplitByStufe() {
  const ids = wsAll().filter(id => findTask(id));
  const groups = [1, 2, 3, 0].map(st => ids.filter(id => wsStufeOf(id) === st)).filter(g => g.length);
  // Nicht mehr vorhandene Übungen bleiben gespeichert (kein Datenverlust), auf dem letzten Blatt
  const gone = wsAll().filter(id => !findTask(id));
  if (gone.length) (groups[groups.length - 1] || (groups[0] = [])).push(...gone);
  wsUndo = JSON.parse(JSON.stringify(wsDraft));
  wsDraft.sheets = groups.length ? groups : [[]];
  wsSave();
}
const wsStufen = () => new Set(wsAll().map(wsStufeOf).filter(Boolean)).size;

/* ---------- Zusammenstellen ---------- */
let wsUndo = null; // Stand vor „Alles leeren“ bzw. „Nach Stufe verteilen“ (nur solange das Fenster offen ist)
let wsUndoSplit = false;
function wsComposer() {
  let d = $('ws-dialog');
  if (!d) {
    d = document.createElement('dialog');
    d.id = 'ws-dialog';
    d.className = 'ws-dialog';
    d.setAttribute('aria-labelledby', 'ws-title');
    document.body.append(d);
  }
  const keepScroll = d.querySelector('.ws-sheets')?.scrollTop || 0;
  const item = (id, k, i, len) => {
    const x = findTask(id);
    if (!x) return '';
    const kind = x.kind === 'grammar' ? (wsStufeOf(id) ? `Grammatik · Stufe ${wsStufeOf(id)} · ${GRAMMAR_LEVELS[x.grammar.difficulty]}` : 'Grammatik') : 'Hörübung';
    const move = wsDraft.sheets.length > 1 ? `<select class="ws-to" data-ws-to="${esc(id)}" aria-label="Auf Blatt verschieben">${wsDraft.sheets.map((_, j) => `<option value="${j}" ${j === k ? 'selected' : ''}>Blatt ${j + 1}</option>`).join('')}</select>` : '';
    return `<li class="ws-item" data-id="${esc(id)}"><span class="ws-grip" aria-hidden="true" title="Ziehen zum Verschieben">⠿</span><span class="ws-text"><b>${esc(x.title)}</b><small><span>${esc(kind)}</span> · ${esc(portalLang(x.language))} · ${esc(x.level)} · <span class="ws-size">${wsSize(x)}</span>${x.grammar ? ' · ' + esc(x.grammar.topicTitle) : ''}</small></span><span class="ws-acts">${move}<button class="quiet" data-ws-move="${esc(id)}" data-dir="-1" aria-label="Nach oben" ${i === 0 ? 'disabled' : ''}>↑</button><button class="quiet" data-ws-move="${esc(id)}" data-dir="1" aria-label="Nach unten" ${i === len - 1 ? 'disabled' : ''}>↓</button><button class="quiet" data-ws-add="${esc(id)}" aria-label="Entfernen">✕</button></span></li>`;
  };
  // Build 9 (N7): mehrere Blätter = Differenzierung. Jedes Blatt hat einen eigenen Klassenlink; ein Blatt mit nur einer
  // Schwierigkeit heißt „Stufe 1 · einfach“ usw. (gleiche drei Stufen wie in den Themen).
  const sheets = wsDraft.sheets
    .map((s, k) => {
      const st = wsSheetStufe(s);
      const vis = s.filter(id => findTask(id)).length;
      return `<section class="ws-sheet"><div class="ws-sheet-h"><h3>Blatt ${k + 1}</h3>${st ? `<span class="ws-stufe">${st}</span>` : ''}<small>${plural(vis, 'Übung', 'Übungen')}</small>${wsDraft.sheets.length > 1 && vis ? `<button class="quiet ws-sheetlink" data-ws-sheetlink="${k}">Link für dieses Blatt</button>` : ''}${wsDraft.sheets.length > 1 && !s.length ? `<button class="quiet" data-ws-del="${k}">Blatt entfernen</button>` : ''}</div><ol class="ws-items" data-sheet="${k}">${s.filter(id => findTask(id)).map((id, i, vis) => item(id, k, i, vis.length)).join('') || '<li class="ws-empty">Leer. Ziehe Übungen hierher, lege sie mit „In die Mappe“ ab oder stelle oben fünf zusammen.</li>'}</ol></section>`;
    })
    .join('');
  const n = wsKnown().length;
  const langs = [...new Set(wsAll().map(id => findTask(id)?.language).filter(Boolean))];
  d.innerHTML = `<div class="dialog-head"><h2 id="ws-title">Unterrichtsmappe</h2><button class="button secondary" data-close="ws-dialog">Schließen</button></div>
    <p class="muted small">Sammle hier Material für die Stunde: mit „In die Mappe“ oder „Übungen zusammenstellen“. Ordne die Übungen am Griff ⠿ oder mit den Pfeilen. Daraus entstehen Arbeitsblatt, Lösungsblatt (PDF) oder ein Klassenlink.</p>
    ${n ? `<p class="ws-sum"><b>${plural(n, 'Übung', 'Übungen')}</b> · <span>${plural(wsKnown().reduce((t, id) => t + wsUnitCount(findTask(id)), 0), 'Teilaufgabe', 'Teilaufgaben')}</span> · ${langs.map(l => esc(portalLang(l))).join(', ')}${langs.length > 1 ? ' <span class="kl-warn">Achtung: mehrere Sprachen in der Mappe</span>' : ''}</p>` : ''}
    ${n && wsDraft.sheets.length === 1 && wsStufen() > 1 ? '<p class="ws-diff"><button class="button secondary" data-ws-stufen>Nach Stufe auf Blätter verteilen</button><span class="small muted">Je Stufe ein Blatt mit eigenem Klassenlink, z. B. für Basis und Plus.</span></p>' : ''}
    ${wsQuickHTML(!n)}
    <div class="ws-opts"><label class="field">Titel<input id="ws-name" maxlength="120" value="${esc(wsDraft.title)}" placeholder="z. B. Wiederholung Unità 2"></label><label class="dlg-check"><input type="checkbox" id="ws-rule" ${wsDraft.rule ? 'checked' : ''}><span>Merkkästen mitdrucken</span></label></div>
    ${wsUndo && (!n || wsUndoSplit) ? `<p class="ws-undo" role="status"><span>${wsUndoSplit ? 'Nach Stufe auf Blätter verteilt.' : 'Die Mappe ist geleert.'}</span><button class="button secondary" data-ws-undo>Rückgängig</button></p>` : ''}
    <div class="ws-sheets">${sheets}</div>
    <div class="ws-bar"><button class="button secondary" data-ws-new>+ Neues Blatt</button><span class="ws-sp"></span>${n ? '<button class="quiet danger" data-ws-clear>Alles leeren</button><button class="button secondary" data-ws-link>' + (wsDraft.sheets.filter(x => x.some(id => findTask(id))).length > 1 ? 'Klassenlink (alle Blätter)' : 'Klassenlink') + '</button><button class="button secondary" data-ws-print="1">Lösungsblatt</button><button class="button primary" data-ws-print="0">Arbeitsblatt (PDF)</button>' : ''}</div>`;
  if (!d.open) {
    d.showModal();
    d.addEventListener('close', () => ((wsUndo = null), (wsUndoSplit = false), (wsQuickFlow = false)), { once: true });
  }
  d.querySelector('.ws-sheets').scrollTop = keepScroll;
}

/* Ziehen mit Maus, Stift oder Finger (Pointer Events): Platzhalter folgt, beim Loslassen wird gespeichert. */
{
  let drag = null;
  document.addEventListener('pointerdown', e => {
    const grip = e.target.closest('.ws-grip');
    if (!grip) return;
    const li = grip.closest('.ws-item');
    e.preventDefault();
    // zoom-fest (Textgröße/Beamer, siehe dajeZoom in uebung-ui.js)
    const Z = window.dajeZoom;
    const r = Z ? Z.rect(li) : li.getBoundingClientRect();
    const z = Z ? Z.of(li) : 1;
    const ghost = li.cloneNode(true);
    ghost.classList.add('ws-ghost');
    Object.assign(ghost.style, { zoom: z === 1 ? '' : String(z), width: r.width / z + 'px', left: r.left / z + 'px', top: r.top / z + 'px' });
    document.body.append(ghost);
    li.classList.add('ws-dragging');
    drag = { li, ghost, z, dy: e.clientY - r.top, id: li.dataset.id };
    grip.setPointerCapture?.(e.pointerId);
  });
  document.addEventListener('pointermove', e => {
    if (!drag) return;
    drag.ghost.style.top = (e.clientY - drag.dy) / drag.z + 'px';
    drag.ghost.hidden = true;
    const under = document.elementFromPoint(e.clientX, e.clientY);
    drag.ghost.hidden = false;
    const list = under && under.closest('.ws-items');
    if (!list) return;
    const target = under.closest('.ws-item');
    list.querySelector('.ws-empty')?.remove();
    if (target && target !== drag.li) {
      const tr = window.dajeZoom ? dajeZoom.rect(target) : target.getBoundingClientRect();
      list.insertBefore(drag.li, e.clientY < tr.top + tr.height / 2 ? target : target.nextSibling);
    } else if (!target) list.append(drag.li);
    // Am Rand der Liste mitscrollen
    const box = document.querySelector('.ws-sheets');
    if (box) {
      const b = window.dajeZoom ? dajeZoom.rect(box) : box.getBoundingClientRect();
      if (e.clientY < b.top + 40) box.scrollTop -= 12;
      else if (e.clientY > b.bottom - 40) box.scrollTop += 12;
    }
  });
  const end = () => {
    if (!drag) return;
    drag.ghost.remove();
    drag.li.classList.remove('ws-dragging');
    wsDraft.sheets = [...document.querySelectorAll('#ws-dialog .ws-items')].map(l => [...l.querySelectorAll('.ws-item')].map(x => x.dataset.id));
    drag = null;
    wsSave();
    wsComposer();
  };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);
}

document.addEventListener('click', e => {
  const t = e.target.closest('[data-ws-add],[data-ws-open],[data-ws-move],[data-ws-new],[data-ws-del],[data-ws-clear],[data-ws-undo],[data-ws-print],[data-ws-stufen],[data-ws-sheetlink]');
  if (!t) return;
  if (t.dataset.wsAdd) {
    wsToggle(t.dataset.wsAdd);
    if ($('ws-dialog')?.open) wsComposer();
    return;
  }
  if (t.dataset.wsOpen) return wsComposer();
  if (t.dataset.wsMove) {
    const k = wsDraft.sheets.findIndex(s => s.includes(t.dataset.wsMove));
    // Nachbar unter den sichtbaren Übungen (gelöschte Pakete überspringen)
    const s = wsDraft.sheets[k], vis = s.filter(id => findTask(id));
    const other = vis[vis.indexOf(t.dataset.wsMove) + Number(t.dataset.dir)];
    if (!other) return;
    const i = s.indexOf(t.dataset.wsMove), j = s.indexOf(other);
    [s[i], s[j]] = [s[j], s[i]];
    wsSave();
    wsComposer();
    // Tastatur: Fokus bleibt beim verschobenen Eintrag (Pfeil in dieselbe Richtung, am Rand der andere)
    const q = d => document.querySelector(`[data-ws-move="${CSS.escape(t.dataset.wsMove)}"][data-dir="${d}"]:not(:disabled)`);
    return (q(t.dataset.dir) || q(-Number(t.dataset.dir)))?.focus();
  }
  if (t.hasAttribute('data-ws-new')) {
    wsDraft.sheets.push([]);
    wsSave();
    wsComposer();
    const box = document.querySelector('.ws-sheets');
    if (box) box.scrollTop = box.scrollHeight;
    return;
  }
  if (t.dataset.wsDel) {
    wsDraft.sheets.splice(Number(t.dataset.wsDel), 1);
    wsSave();
    return wsComposer();
  }
  if (t.hasAttribute('data-ws-stufen')) {
    wsSplitByStufe();
    wsUndoSplit = true;
    return wsComposer();
  }
  if (t.dataset.wsSheetlink && typeof klLinkDialog === 'function') {
    const k = Number(t.dataset.wsSheetlink);
    const ids = (wsDraft.sheets[k] || []).filter(id => findTask(id));
    const st = wsSheetStufe(ids);
    return klLinkDialog(ids, [wsDraft.title || 'Aufgaben für die Stunde', st ? st.replace(/ · .*/, '') : 'Blatt ' + (k + 1)].join(' · '));
  }
  if (t.hasAttribute('data-ws-clear')) {
    // Ohne Rückfrage, dafür mit „Rückgängig“ im Fenster (Fehler vermeiden statt nachfragen)
    wsUndoSplit = false;
    wsUndo = JSON.parse(JSON.stringify(wsDraft));
    wsDraft = { title: wsDraft.title, sheets: [[]], rule: wsDraft.rule };
    wsSave();
    return wsComposer();
  }
  if (t.hasAttribute('data-ws-undo')) {
    if (wsUndo) wsDraft = wsUndo;
    wsUndo = null;
    wsUndoSplit = false;
    wsSave();
    return wsComposer();
  }
  if (t.dataset.wsPrint) {
    $('ws-dialog')?.close();
    return wsPrint(Number(t.dataset.wsPrint));
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.matches?.('[data-ws-to]')) {
    const id = t.dataset.wsTo;
    wsDraft.sheets = wsDraft.sheets.map(s => s.filter(x => x !== id));
    wsDraft.sheets[Number(t.value)].push(id);
    wsSave();
    wsComposer();
  }
  if (t.id === 'ws-rule') {
    wsDraft.rule = t.checked;
    wsSave();
  }
  if (t.matches?.('input[data-ws-mode]')) wsPrint(Number(t.value));
  if (t.matches?.('input[data-ws-opt="rule"]')) {
    wsDraft.rule = t.checked;
    wsSave();
    wsPrint(docCurrent.solutions);
  }
});
document.addEventListener('input', e => {
  if (e.target.id === 'ws-name') {
    wsDraft.title = e.target.value;
    try {
      localStorage.setItem(WS_KEY, JSON.stringify(wsDraft));
    } catch (err) {}
  }
});

/* ---------- Druck ---------- */
/* sheets: [[id, …], …]; sol: 0 Aufgabenblatt, 1 Lösungen, 2 kurzer Schlüssel */
/* Quellenzeile im Druck: bei CILS nur die echte Textquelle (falls vorhanden); Standardsätze in der Sprache des Blatts */
const SRC_IT = [
  [/Übung im Format (CILS [^,]+), mit KI-Unterstützung für daje erstellt\. Keine Originalaufgabe der Università per Stranieri di Siena\./, 'Esercizio nel formato $1, realizzato per daje con il supporto dell’IA. Non è una prova originale dell’Università per Stranieri di Siena.'],
  [/Aufnahme und Transkript von der Lehrkraft; Aufgaben im Format (CILS \S+) mit KI-Unterstützung für daje erstellt\. Keine Originalaufgabe der Università per Stranieri di Siena\./, 'Registrazione e trascrizione dell’insegnante; esercizi nel formato $1 realizzati per daje con il supporto dell’IA. Non è una prova originale dell’Università per Stranieri di Siena.'],
  [/\. Kürzung und Bearbeitung für daje\./, '; ridotto e adattato per daje.'],
  // Grundstock: kein „Eigene Übung“ (wirkt wie die eigene Übung der Lehrkraft), sondern eine Übung von daje
  [/^Eigene Übung \(daje\)\.?/, 'Esercizio originale daje']
];
function printSources(x, L) {
  let list = x.sources || [];
  if (x.catalog?.tags?.includes('cils') && list.some(s => s.kind === 'external')) list = list.filter(s => s.kind === 'external');
  return list
    .map(s => visibleText(s.citation))
    .filter(Boolean)
    .map(c => (L === 'it' ? SRC_IT.reduce((t, [re, to]) => t.replace(re, to), c) : c.replace(/^Eigene Übung \(daje\)\.?/, 'Übung von daje')));
}
function wsSheetHTML(sheets, sol, { title = '', rule = true } = {}) {
  const lists = sheets.map(s => s.map(id => (typeof id === 'string' ? findTask(id) : id)).filter(Boolean)).filter(s => s.length);
  const all = lists.flat();
  if (!all.length) return '<div class="hb"><p>Keine Übungen.</p></div>';
  const lang = all[0].language;
  const L = instrFor(lang) === 'de' ? 'de' : lang;
  const t = HB_TXT[L] || HB_TXT.de;
  const w = WS_T[L] || WS_T.de;
  instrCtx = lang;
  let no = 0, total = 0;
  const keyRows = [];
  const ruleShown = new Set();
  const body = lists
    .map((items, k) => {
      const head = lists.length > 1 ? `<li class="hb-phase hb-sheet">${esc(w[2])} ${k + 1}</li>` : '';
      // Nummerierung: mehrere Übungen → jede Übung eine Nummer, ihre Teilaufgaben a, b, c (je Blatt neu);
      // eine einzige Übung → Aufgaben 1, 2, 3
      const multi = all.length > 1;
      let exN = 0;
      return (
        head +
        items
          .map(x => {
            exN++;
            // Nur eine Übung: deren Titel steht schon als Überschrift oben, kein zweiter Abschnittstitel
            const sec = all.length === 1 ? '' : `<li class="hb-phase hb-ex-title"><span class="hb-exn">${exN}</span>${esc(plainRich(x.title))}${x.grammar ? `<small>${esc(x.grammar.topicTitle)}</small>` : ''}</li>`;
            const r = rule && x.grammar?.rule && sol !== 2 && !ruleShown.has(x.grammar.topic) && ruleShown.add(x.grammar.topic) ? `<li class="hb-rule"><b>${esc(w[4])}</b>${ruleHTML(x.grammar.rule, x.language)}</li>` : '';
            const link = x.kind === 'listening' && x.media?.type !== 'speech' ? `<li class="hb-note"><b>${esc(w[3])}:</b> ${esc(dajeLinkBase().href + '?hoeren=' + encodeURIComponent(x.id))}</li>` : '';
            const reading = sol === 2 ? '' : hbReading(x);
            const qs = x.questions
              .map((q, qi) => {
                no++;
                total += hbPoints(q);
                // Teilaufgabe: a, b, c … (bei nur einer Aufgabe in der Übung keine eigene Marke)
                const sub = multi ? (x.questions.length > 1 ? 'abcdefghijklmnopqrstuvwxyz'[qi] || String(qi + 1) : '') : String(no);
                if (sol === 2) keyRows.push({ no: multi ? exN + sub : no, q });
                const m = q.prompt.match(QUESTION_PHASE);
                const prompt = m ? q.prompt.slice(m[0].length) : q.prompt;
                return `<li class="hb-q${multi && !sub ? ' hb-q-solo' : ''}"${multi && x.questions.length > 1 ? ` data-exg="${k}-${exN}"` : ''}>${hbHead(x, q, sub, t, prompt)}${hbBody(q, t, !!sol)}${sol && q.explanation ? `<p class="hb-ex">${esc(visibleText(q.explanation))}</p>` : ''}</li>`;
              })
              .join('');
            return sol === 2 ? '' : sec + r + link + reading + qs;
          })
          .join('')
      );
    })
    .join('');
  const key =
    sol === 2
      ? `<table class="hb-key"><thead><tr><th>${esc(t.kNo)}</th><th>${esc(t.kAns)}</th></tr></thead><tbody>${keyRows.map(({ no: n, q }) => `<tr><td>${n}</td><td>${hbAnswer(q, t)}</td></tr>`).join('')}</tbody></table>`
      : '';
  const levels = [...new Set(all.map(x => x.level))].join(', ');
  const sources = [...new Set(all.flatMap(x => printSources(x, L)))];
  // Mehrere Übungen: kompakter Fließsatz (Kopierkosten), kurze Übungen bleiben beim Seitenumbruch zusammen (dialog.js)
  return `<div class="hb${sol === 2 ? ' hb-compact' : ''}${all.length > 1 ? ' hb-flow' : ''}"><header class="hb-top"><b>theisapps · ${DOC_BRAND}</b><span>${esc(sol ? w[1] : w[0])}</span></header>
  <h1>${esc(plainRich(title || (all.length === 1 ? all[0].title : w[0])))}</h1>
  <div class="hb-meta"><span>${esc(L === 'de' ? portalLang(lang) : { it: 'Italiano', en: 'English', fr: 'Français', es: 'Español' }[lang] || portalLang(lang))}</span><span>${esc(levels)}</span></div>
  ${sol ? '' : `<table class="hb-id"><tr><td>${esc(t.name)}</td><td>${esc(t.cls)}</td><td>${esc(t.date)}</td></tr></table>`}
  ${sol === 2 ? key : `<ol class="hb-list">${body}</ol>`}
  <footer class="hb-src"><b>${esc(t.src)}</b> ${sources.map(esc).join(' · ')}</footer>
  ${docFooter()}</div>`;
}
function wsPrint(sol) {
  if (!wsKnown().length) return toast('Die Unterrichtsmappe ist noch leer.');
  docCurrent = { kind: 'worksheet', solutions: sol };
  const side =
    dlgBlock('Ausgabe', dlgSeg('data-ws-mode', 'ws-mode', [[0, 'Aufgabenblatt'], [1, 'Lösungen'], [2, 'Kurzer Schlüssel']], sol)) +
    dlgBlock('Sprache der Anweisungen', dlgSeg('data-instr="pref"', 'instr', [['target', 'Zielsprache'], ['de', 'Deutsch']], instrPref)) +
    dlgBlock('Zusätze', `<label class="dlg-check"><input type="checkbox" data-ws-opt="rule" ${wsDraft.rule ? 'checked' : ''}><span>Merkkästen mitdrucken</span></label><button class="button secondary" data-ws-open="1">Zusammenstellung ändern</button>`) +
    dlgBlock('Design', dlgDesigns()) + dlgBlock('Schrift', dlgFonts()) + dlgBlock('Farbe', dlgAccents());
  dlgShow({ title: wsDraft.title || 'Arbeitsblatt', side, paper: wsSheetHTML(wsDraft.sheets, sol, { title: wsDraft.title, rule: wsDraft.rule }) });
}
/* Einzelne Grammatikübung (Material und Druck): gleiches Layout wie die Mappe. */
{
  const base = hbHTML;
  hbHTML = function (x, sol) {
    return x.kind === 'grammar' ? wsSheetHTML([[x]], hbOpt.compact ? 2 : sol ? 1 : 0, { title: x.title, rule: hbOpt.rule !== false }) : base(x, sol);
  };
  const relayout = dlgRelayout;
  dlgRelayout = function () {
    if (docCurrent && docCurrent.kind === 'worksheet') return wsPrint(docCurrent.solutions);
    return relayout();
  };
}
document.addEventListener('change', e => {
  // Anweisungssprache in der Mappe: neu aufbauen (die Listening-Variante übernimmt dialog.js)
  if (e.target.matches?.('input[data-instr="pref"]') && docCurrent && docCurrent.kind === 'worksheet') setTimeout(() => wsPrint(docCurrent.solutions), 0);
});
/* Knöpfe auch auf den Karten der Hörübungen; Mappen-Knopf beim Wechsel Lernende/Lehrkräfte aktualisieren. */
{
  const baseCard = lessonCard;
  lessonCard = function (x) {
    const html = baseCard.apply(this, arguments);
    return isTeacher() ? html.replace('<div class="lcard-foot">', '<div class="lcard-foot">' + wsButton(x.id)) : html;
  };
  const baseAudience = applyAudienceLabels;
  applyAudienceLabels = function () {
    const r = baseAudience.apply(this, arguments);
    wsRefresh();
    return r;
  };
}
wsRefresh();
