'use strict';
function recommendationHTML() {
  const due = lernWoerter().filter(w => records[w.id]?.due <= nowDate()).length,
    p = activeProfile(),
    done = p.history[nowDate()]?.ids.length || 0;
  return `<section class="recommendation glass"><div class="recommend-symbol" aria-hidden="true">↻</div><div><div class="eyebrow">Heute</div><h2>${due ? (due > HEUTE_MAX ? `Für heute: ${Math.min(20, config.count || 10)} Wörter. Der Rest kommt in den nächsten Tagen.` : `${due} Wörter warten auf ein Wiedersehen.`) : 'Eine kleine Runde passt immer.'}</h2><p>${done} von ${p.goal || 10} Wörtern heute geübt</p></div><button class="button primary" data-extra="recommend">${due ? 'Wiederholen' : 'Für heute üben'}</button></section>`;
}
/* Alte Grundliste (data.js WORDS, Primo anno Ciao! und Unità 1) und Lernjahrliste führen 113 Wörter doppelt (andere IDs).
   Zuordnung über die gleiche Schreibweise; der alte Lernstand wird übernommen, wenn er neuer ist – nie gelöscht (Build 8, LP-1). */
let legacyCache = { sig: '', map: new Map() };
function legacyTwins() {
  const lists = typeof contentList === 'function' ? contentList('vocabulary').filter(x => /^it-ecco1-/.test(x.id)) : [];
  const sig = lists.length + ':' + lists.reduce((n, x) => n + x.entries.length, 0);
  if (legacyCache.sig === sig) return legacyCache.map;
  const byTarget = new Map();
  lists.forEach(x => x.entries.forEach(w => {
    const k = normalize(String(w.target || ''));
    if (k && !byTarget.has(k)) byTarget.set(k, x.id + '-' + w.id);
  }));
  const map = new Map();
  if (typeof WORDS !== 'undefined') WORDS.forEach(w => {
    const id = byTarget.get(normalize(String(w.target || '')));
    if (id) map.set(w.id, id);
  });
  legacyCache = { sig, map };
  return map;
}
function legacySync() {
  let changed = false;
  legacyTwins().forEach((neu, alt) => {
    const ro = records[alt],
      rn = records[neu];
    if (ro && (!rn || String(ro.lastDay) > String(rn.lastDay))) {
      records[neu] = { ...ro };
      changed = true;
    }
  });
  if (changed) persistProfiles();
}
/* Wörter zum Üben und Zählen ohne die alten Doppel (fällige, schwierige, Fortschritt) */
/* Build 13 (UI13-08): Beim Aufbau der Startseite wurde die Liste bis zu viermal hintereinander berechnet (je ≈ 15 ms auf
   dem iPhone, mit contentList und allen Wortlisten). Ergebnis deshalb für den laufenden Programmschritt merken: Es gilt
   nur bis zum nächsten Task (setTimeout 0) und nur, solange Wortlisten, eigene Übungen und Lernsprachen gleich sind. */
let lernMemo = null;
function lernWoerter() {
  const sig = [typeof wsSynth !== 'undefined' && wsSynth ? wsSynth.entries.length : 0, typeof editorState !== 'undefined' ? editorState.items.length : 0, typeof STOCK_PACKAGES !== 'undefined' ? STOCK_PACKAGES.length : 0, typeof LERN_ACTIVE !== 'undefined' ? LERN_ACTIVE.join() : '', config.language].join('|');
  if (lernMemo && lernMemo.sig === sig) return lernMemo.list.slice();
  legacySync();
  const tw = legacyTwins();
  const list = allTrainingWords().filter(w => !tw.has(w.id));
  if (!lernMemo) setTimeout(() => (lernMemo = null), 0);
  lernMemo = { sig, list };
  return list.slice();
}
/* Fällige zuerst nach Termin (älteste zuerst), bei gleichem Termin schwierige vor anderen (LP-14) */
function dueByDate(words) {
  const r = w => records[w.id] || {};
  return shuffle(words).sort((a, b) => String(r(a).due || '').localeCompare(String(r(b).due || '')) || (r(b).difficult ? 1 : 0) - (r(a).difficult ? 1 : 0));
}
/* Lernjahr aus der gewählten Klasse (daje-jahrgang-v1): Klasse 8 → 1, 9 → 2, ab 10 → 3 (höhere Lernjahre haben noch keine Wortlisten) */
function klassenLernjahr() {
  let k = 0;
  try {
    k = Number(JSON.parse(localStorage.getItem('daje-jahrgang-v1') || 'null')?.klasse) || 0;
  } catch {}
  return k ? Math.max(1, k - 7) : 0;
}
/* Build 14 (D14-06): Niveau in Klasse 12/13 – „gA“ (grundlegend), „eA“ (erhöht) oder „?“ (noch offen); nur auf diesem Gerät
   (neuer Schlüssel daje-niveau-v1). Ohne Wahl gilt nichts als übersprungen. */
const NIVEAU_KEY = 'daje-niveau-v1';
function abiNiveau() {
  try {
    const v = localStorage.getItem(NIVEAU_KEY);
    return v === 'gA' || v === 'eA' || v === '?' ? v : '';
  } catch {
    return '';
  }
}
function setAbiNiveau(v) {
  try {
    localStorage.setItem(NIVEAU_KEY, v);
  } catch {}
}
const lessonRank = u => (/^extra/i.test(u || '') ? 100 + (Number((String(u).match(/\d+/) || [0])[0]) || 0) : /^\d/.test(u || '') ? Number(String(u).match(/^\d+/)[0]) : 50);
/* Lektionen eines Lernjahrs in Buchreihenfolge: [{ unit, words }] */
function courseLessons(vol) {
  const units = new Map();
  (typeof contentList === 'function' ? contentList('vocabulary') : []).forEach(x => {
    const t = x.catalog?.textbook || {};
    if (!isCourseSeries(t.series) || Number(t.volume) !== vol || x.language !== config.language) return;
    const u = t.unit || x.title;
    if (!units.has(u)) units.set(u, []);
    units.get(u).push(x);
  });
  const all = new Map(allTrainingWords().map(w => [w.id, w]));
  return [...units]
    .sort((a, b) => lessonRank(a[0]) - lessonRank(b[0]))
    .map(([unit, lists]) => ({
      unit,
      words: lists.flatMap(x => x.entries.map(e => all.get(x.id + '-' + e.id)).filter(Boolean)),
      opt: new Set(lists.flatMap(x => x.entries.filter(e => (e.tags || []).includes('fakultativ')).map(e => x.id + '-' + e.id)))
    }));
}
/* Empfehlung ohne fällige Wörter: Lektion des Lernjahrs der Klasse – die zuletzt geübte, solange sie neue Wörter hat, sonst die nächste. */
function recommendedLesson() {
  const vols = [...new Set((typeof contentList === 'function' ? contentList('vocabulary') : []).filter(x => isCourseSeries(x.catalog?.textbook?.series)).map(x => Number(x.catalog.textbook.volume)).filter(Boolean))].sort((a, b) => a - b);
  if (!vols.length) return null;
  let vol = klassenLernjahr();
  // ohne gewählte Klasse: Lernjahr, in dem zuletzt geübt wurde, sonst das erste
  if (!vol) {
    let best = '';
    vols.forEach(v => courseLessons(v).forEach(l => l.words.forEach(w => {
      const d = records[w.id]?.lastDay || '';
      if (d > best) (best = d), (vol = v);
    })));
  }
  // Build 15 (L15-07): ab Klasse 11 gibt es keinen Lehrwerk-Wortschatz des eigenen Lernjahrs. Neues kommt dann aus den
  // Redemitteln der Oberstufe (Wendungen, nur wiedererkennen); alter Wortschatz kommt nur noch als fällige Wiederholung.
  if (vol >= 4 && !vols.includes(vol)) {
    const rm = redemittelLesson();
    if (rm) return rm;
  }
  vol = vols.includes(vol) ? vol : vol > vols[vols.length - 1] ? vols[vols.length - 1] : vols[0];
  const lessons = courseLessons(vol).filter(l => l.words.length);
  if (!lessons.length) return null;
  const last = l => l.words.reduce((m, w) => (records[w.id]?.lastDay > m ? records[w.id].lastDay : m), '');
  const open = l => l.words.some(w => !records[w.id]);
  let cur = -1,
    best = '';
  lessons.forEach((l, i) => {
    const d = last(l);
    if (d && d >= best) (best = d), (cur = i);
  });
  const pick = (cur >= 0 && open(lessons[cur]) && lessons[cur]) || lessons.slice(cur + 1).find(open) || lessons.find(open) || lessons[Math.max(0, cur)];
  return { vol, ...pick };
}
/* Redemittel Oberstufe als „Lektion“ für „Für heute“ (Kl. 11–13): alle Wendungen der Themenliste in ihrer Reihenfolge. */
const REDEMITTEL_NAME = 'Redemittel Oberstufe';
function redemittelLesson() {
  // Build 16 (F16-14): Listen der eigenen Klasse und darunter (Kl. 11: Zusammenfassen, Diskutieren, Sprachmittlung;
  // ab Kl. 12 dazu Analyse, Grafik, Kurzreferat, Operatoren), die der unteren Klasse zuerst
  const kl = klassenLernjahr() ? klassenLernjahr() + 7 : 99;
  const lists = (typeof contentList === 'function' ? contentList('vocabulary') : [])
    .filter(x => /^it-redemittel-/.test(x.id) && x.language === config.language && (Number(x.catalog?.grade) || 0) <= kl)
    .sort((a, b) => (Number(a.catalog?.grade) || 0) - (Number(b.catalog?.grade) || 0));
  if (!lists.length) return null;
  const all = new Map(allTrainingWords().map(w => [w.id, w]));
  const words = lists.flatMap(x => x.entries.map(e => all.get(x.id + '-' + e.id)).filter(Boolean));
  return words.length ? { vol: 0, unit: REDEMITTEL_NAME, words, opt: new Set(), wendungen: true } : null;
}
/* Plan für „Für heute“ (Build 10, R10-02/R10-09): fällige Wörter (zuletzt falsch zuerst, dann die von früher) und – solange
   die empfohlene Lektion neue Wörter hat – mindestens 3 neue. Bei 31–60 fälligen nur 2 neue in der ersten Runde des Tages
   (Build 13, R13-16; vorher keine), bei mehr als 60 keine. Am Tag höchstens
   HEUTE_MAX fällige über „Für heute“ (gezählt: heute geübte Wörter); der Rest wartet bis morgen. extra: „Noch eine Runde“
   über die Grenze hinaus (freiwillig). */
const HEUTE_MAX = 20,
  HEUTE_KEINE_NEUEN = 30,
  HEUTE_RUECKSTAND_NEUE = 60; // bis hierhin trotz Rückstand 2 neue am Tag (Build 13, R13-16)
function heutePlan(extra) {
  const count = Math.min(20, config.count || 10);
  const due = dueByDate(lernWoerter().filter(w => w.language === config.language && records[w.id]?.due <= nowDate()));
  const dueSorted = [...due.filter(w => records[w.id]?.difficult), ...due.filter(w => !records[w.id]?.difficult)];
  const done = activeProfile().history[nowDate()]?.ids.length || 0;
  const budget = extra ? due.length : Math.max(0, HEUTE_MAX - done);
  const les = recommendedLesson();
  const opt = w => !!les?.opt.has(w.id);
  const freshAll = les ? les.words.filter(w => !records[w.id]) : [];
  const fresh = [...freshAll.filter(w => !opt(w)), ...freshAll.filter(opt)];
  const dueCap = Math.min(due.length, budget);
  // mindestens 3 neue (bei sehr kleinen Runden weniger: höchstens ein Drittel der Runde), sonst mit neuen auffüllen
  const minNew = Math.min(3, Math.floor(count / 3));
  // Build 13 (R13-16): Wer selten übt, hat bei jedem Besuch etwas mehr als 30 fällige Wörter – bisher kamen dann nie neue
  // dazu (Simulation: von Tag 15 bis 140 kein einziges, Wortschatz stand bei 41). Bei 31–60 fälligen deshalb in der ersten
  // Runde des Tages 2 neue (bei Runden unter 10 Wörtern 1); die fälligen behalten den Vorrang (8 von 10). Über 60 fällig
  // bleibt es wie bisher bei reinen Wiederholungen (erst den Berg abbauen).
  const rueckstand = due.length > HEUTE_KEINE_NEUEN;
  const neuTrotzRueckstand = !extra && done < count && due.length <= HEUTE_RUECKSTAND_NEUE ? Math.min(2, Math.max(1, Math.floor(count / 5))) : 0;
  let nNew = rueckstand ? Math.min(fresh.length, neuTrotzRueckstand) : Math.min(fresh.length, Math.max(due.length ? minNew : count, count - dueCap));
  // „Für heute“ geschafft (Grenze erreicht): ohne „Noch eine Runde“ keine neuen Wörter dazu
  if (!extra && due.length && !dueCap) nNew = 0;
  const nDue = Math.min(dueCap, count - nNew);
  const known = les && !due.length ? les.words.filter(w => records[w.id] && !(records[w.id].due <= nowDate())).sort((a, b) => (records[a.id].step || 0) - (records[b.id].step || 0)) : [];
  const fill = nDue + nNew < count && !due.length ? known.slice(0, count - nDue - nNew) : [];
  return { due: dueSorted, take: dueSorted.slice(0, nDue), neu: fresh.slice(0, nNew), fill, les, rest: due.length - nDue, done: due.length > 0 && !dueCap, budget };
}
/* Empfehlung für heute (Startseite, Wortschatz, Weitermachen): immer „Gemischt“ (gemischt.js), Übungsart je Wort nach Lernstand. */
function startRecommended(extra) {
  const plan = heutePlan(extra),
    les = plan.les;
  const sel = [...plan.take, ...plan.neu, ...plan.fill];
  if (!les && !sel.length) {
    // keine Lernjahrlisten: alte Grundliste wie bisher
    const base = pool(),
      fresh = shuffle(base.filter(w => !records[w.id])),
      known = shuffle(base.filter(w => records[w.id]));
    return start([...fresh, ...known].slice(0, config.count), 'mix', { label: 'Für heute üben', sub: 'Neue und bekannte Wörter', src: { rec: 1 } });
  }
  if (!sel.length) return start(plan.due.slice(0, config.count), 'mix', { label: 'Wörter wiederholen', sub: 'Die von früher zuerst', src: { rec: 1 } });
  const unit = les ? String(les.unit).replace(/^(\d+) · /, 'Lektion $1 · ') : '';
  const label = plan.take.length ? (plan.neu.length ? 'Wiederholen und neue Wörter' : 'Wörter wiederholen') : 'Für heute üben';
  const sub = plan.take.length ? (plan.neu.length ? 'Neue aus ' + unit : 'Die von früher zuerst') : (les ? (les.wendungen ? unit : (ANNO_NAMES[les.vol] || '') + ' · ' + unit) : '');
  start(sel, 'mix', { label, sub, src: { rec: 1 } });
  // falsche Bedeutungen fürs Auswählen: aus den fälligen und der Lektion
  if (session) session.pool = [...new Map([...plan.due, ...(les ? les.words : [])].map(w => [w.id, w])).values()];
}
/* Wortschatz je Lernjahr, wie im Bereich Wortschatz (die alte Grundliste nur, solange die Lernjahrlisten fehlen). */
function vocabProgressRows() {
  const lists = typeof contentList === 'function' ? contentList('vocabulary') : [];
  const years = new Map();
  lists.forEach(x => {
    const t = x.catalog?.textbook || {};
    const vol = Number(t.volume) || 0;
    if (!isCourseSeries(t.series) || !ANNO_NAMES[vol]) return;
    if (!years.has(vol)) years.set(vol, []);
    years.get(vol).push(...x.entries.map(w => x.id + '-' + w.id));
  });
  if (!years.size) return GROUPS.map(g => [g[2], WORDS.filter(w => w.group === g[0]).map(w => w.id)]);
  return [...years].sort((a, b) => a[0] - b[0]).map(([vol, ids]) => [vol + '. Lernjahr · ' + ANNO_NAMES[vol], ids]);
}
function chapterProgressHTML() {
  return `<section class="chapter-progress glass"><div class="section-head"><div><div class="eyebrow">DEIN WORTSCHATZ WÄCHST</div><h2>Lektion für Lektion.</h2></div></div>${lektionFortschrittHTML()}${cpFoldAuf()}<p class="small muted">Heller Teil: schon geübt. Dunkler Teil: sicher, also an mehreren Tagen hintereinander richtig geschrieben.</p><div class="chapter-progress-grid">${vocabProgressRows().map(
    ([label, ids]) => {
      const g = [, , label];
      const all = ids,
        seen = all.filter(id => records[id]).length,
        sure = all.filter(id => records[id]?.step >= 3).length,
        due = all.filter(id => records[id]?.due <= nowDate()).length;
      return `<article class="cp-year"><div class="chapter-progress-label"><b>${esc(g[2])}</b><span>${sure ? `${sure} sicher · ` : ''}${seen} / ${all.length}</span></div><div class="progress-track cp-track" role="progressbar" aria-label="${esc(g[2])}: geübte Einträge" aria-valuemin="0" aria-valuemax="${all.length}" aria-valuenow="${seen}" ${sure ? `aria-valuetext="${seen} von ${all.length} geübt, ${sure} sicher"` : ''}><div class="progress-fill" style="width:${all.length ? (seen / all.length) * 100 : 0}%"></div>${sure ? `<div class="progress-sure" style="width:${(sure / all.length) * 100}%"></div>` : ''}</div><small>${due ? `${due} heute wiederholen` : 'Keine Wiederholung fällig'}</small></article>`;
    }
  ).join('')}</div>${cpFoldAuf() ? '</details>' : ''}</section>`;
}
/* Build 24 (S23-24): Ab Klasse 11 stehen die Wortlisten der ersten drei Lernjahre eingeklappt (sie bleiben erreichbar). */
function cpFoldAuf() {
  const lj = typeof klassenLernjahr === 'function' ? klassenLernjahr() : 0;
  return lj >= 4 ? '<details class="cp-fold"><summary>Wortlisten der Lernjahre 1 bis 3</summary>' : '';
}
/* Build 10 (R10-08): oben die Lektion, an der du gerade bist – ein erreichbares Ziel statt „20 / 1026“. */
function lektionFortschrittHTML() {
  const les = typeof recommendedLesson === 'function' ? recommendedLesson() : null;
  if (!les || !les.words.length) return '';
  const ws = les.words.filter(w => !les.opt.has(w.id)),
    all = ws.length ? ws : les.words,
    n = all.length,
    seen = all.filter(w => records[w.id]).length,
    sure = all.filter(w => records[w.id]?.step >= 3).length,
    unit = String(les.unit).replace(/^(\d+) · /, 'Lektion $1 · ');
  return `<article class="cp-lektion"><div class="chapter-progress-label"><b>${esc(unit)}</b><span>${sure} von ${n} sicher</span></div><div class="progress-track cp-track" role="progressbar" aria-label="${esc(unit)}: sichere Wörter" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${sure}" aria-valuetext="${seen} von ${n} geübt, ${sure} sicher"><div class="progress-fill" style="width:${n ? (seen / n) * 100 : 0}%"></div>${sure ? `<div class="progress-sure" style="width:${(sure / n) * 100}%"></div>` : ''}</div><small>${seen} von ${n} geübt${seen < n ? ' · neue kommen mit „Für heute“' : ''}</small></article>`;
}
function roundReviewHTML(s) {
  if (!s.missed.length) return '';
  return `<details class="round-review"><summary>${s.missed.length === 1 ? 'Dieses Wort' : `Diese ${s.missed.length} Wörter`} noch einmal ansehen</summary><div>${s.missed.map(w => `<div><b lang="${w.language}">${esc(w.target)}</b><span>${esc(w.translations.join(' / '))}</span></div>`).join('')}</div></details>`;
}
function matchingPool(words) {
  const targets = new Set(),
    meanings = new Set();
  return words.filter(w => {
    const t = normalize(w.target),
      m = normalize(w.translations[0]);
    if (targets.has(t) || meanings.has(m)) return false;
    targets.add(t);
    meanings.add(m);
    return true;
  });
}
function startMatching(words) {
  const selected = shuffle(matchingPool(words)).slice(0, config.count);
  if (!selected.length) {
    toast('Für diese Auswahl gibt es keine passenden Paare.');
    return;
  }
  session = { words: selected, index: 0, mode: 'match', good: 0, missed: [], match: null };
  nextMatchBatch();
  window.scrollTo({ top: 0, behavior: 'instant' });
}
function nextMatchBatch() {
  const s = session;
  if (s?.mode === 'mix') return mixMatchDone(); // Zuordnen-Block einer gemischten Runde (gemischt.js)
  if (!s || s.mode !== 'match') return;
  if (s.match) s.index += s.match.words.length;
  if (s.index >= s.words.length) return finish();
  const words = s.words.slice(s.index, s.index + 5);
  s.match = {
    words,
    left: shuffle(words),
    right: shuffle(words),
    selectedLeft: null,
    selectedRight: null,
    solved: [],
    failed: [],
    feedback: ''
  };
  renderMatching();
}
function chooseMatch(side, id) {
  const s = session,
    m = s?.match;
  if (!m || m.solved.includes(id) || !m.words.some(w => w.id === id)) return;
  m[side === 'left' ? 'selectedLeft' : 'selectedRight'] = id;
  m.last = [side, id];
  m.wrong = null; // falsches Paar bleibt bis zum nächsten Tipp an den Feldern markiert
  if (m.selectedLeft && m.selectedRight) {
    const l = m.selectedLeft,
      r = m.selectedRight,
      w = m.words.find(w => w.id === l);
    if (l === r) {
      m.solved.push(l);
      if (!m.failed.includes(l)) {
        s.good++;
        if (s.mode === 'mix') mixRecognized(w); // gemischte Runde: zählt fürs Tagesziel (gemischt.js)
      }
      m.feedback = 'Passt zusammen. Gut verbunden!';
      window.dajeHaptik?.('richtig'); // nur in der iOS-App belegt
    } else {
      if (!m.failed.includes(l)) {
        m.failed.push(l);
        s.missed.push(w);
        // Gemischt: falsches Paar = nicht gewusst (Lernstand, Tagesziel) und kommt nach dem Block noch einmal (Build 8)
        if (s.mode === 'mix') {
          rateWord(w, false, 'checked');
          requeueWord(s, w, mixDistractors(w, s.pool, 3).length === 3 ? 'choice' : 'kennen', m.start + m.words.length);
        }
      }
      m.feedback = 'Diese beiden passen noch nicht. Wähle ein neues Paar.';
      m.wrong = [l, r];
      window.dajeHaptik?.('falsch');
    }
    m.selectedLeft = null;
    m.selectedRight = null;
  }
  if (s.mode === 'mix') return renderSession();
  renderMatching();
}
/* Ein Feld beim Zuordnen (auch im Zuordnen-Block einer gemischten Runde, gemischt.js) */
function matchTileHTML(m, w, side) {
  const solved = m.solved.includes(w.id),
    selected = m[side === 'left' ? 'selectedLeft' : 'selectedRight'] === w.id,
    wrong = !solved && m.wrong?.[side === 'left' ? 0 : 1] === w.id;
  // Build 9 (S9-14): lange Wörter kleiner statt mitten im Wort umbrochen; Endungen bleiben am Wort; Silbentrennung nach Sprache
  const text = side === 'left' ? w.target : w.translations[0],
    longest = typeof wordChunk === 'function' ? wordChunk(text) : 0,
    size = longest >= 14 ? ' tile-xlong' : longest >= 11 ? ' tile-long' : '';
  return `<button class="match-tile${size} ${solved ? 'solved' : ''}${wrong ? ' is-wrong' : ''}" data-match-side="${side}" data-match-id="${w.id}" aria-pressed="${selected}" ${solved ? 'disabled' : ''} lang="${side === 'left' ? w.language : 'de'}"><span class="mt-text">${typeof wordHTML === 'function' ? wordHTML(text) : esc(text)}</span>${solved ? '<span aria-hidden="true">✓</span>' : ''}</button>`;
}
function renderMatching() {
  const s = session,
    m = s.match;
  if (!m) return;
  const complete = m.solved.length === m.words.length;
  const cell = (w, side) => matchTileHTML(m, w, side);
  $('breadcrumb').textContent = 'Zuordnen · Wörter verbinden';
  document.body.classList.add('in-session'); // wie Karten/Schreiben: ohne Kopf und Tab-Leiste
  $('main').innerHTML =
    `${sessionTopHTML(s, s.index + m.solved.length, Math.min(s.index + m.solved.length + (complete ? 0 : 1), s.words.length))}<section class="session mix-match match-round"><p class="mix-kind" data-kind="match"><b>Zuordnen</b><span>Verbinde jedes Wort mit seiner Bedeutung</span></p><section class="matching-panel glass"><div class="matching-head"><span>${portalLang(config.language)}</span><span>Deutsch</span></div><div class="matching-grid"><div>${m.left.map(w => cell(w, 'left')).join('')}</div><div>${m.right.map(w => cell(w, 'right')).join('')}</div></div><p class="match-feedback" role="status">${complete ? 'Alle Paare gefunden. Pronto!' : esc(m.feedback)}</p></section>${complete ? '<div class="session-actions"><button class="button primary large" data-extra="match-next">Weiter</button></div>' : ''}${s.mode === 'mix' ? '' : '<p class="small muted match-note">Zum Wiedererkennen: zählt nicht für Tagesziel und Wiederholung.</p>'}</section>`;
  // Tastatur: Fokus bleibt nach dem Neuzeichnen beim angetippten Feld (oder dem nächsten offenen), am Ende auf „Weiter“.
  if (complete) return document.querySelector('[data-extra="match-next"]')?.focus({ preventScroll: true });
  if (!m.last) return;
  const tiles = side => [...document.querySelectorAll(`.match-tile[data-match-side="${side}"]:not(:disabled)`)];
  const same = tiles(m.last[0]).find(b => b.dataset.matchId === m.last[1]);
  (same || tiles(m.last[0])[0] || tiles(m.last[0] === 'left' ? 'right' : 'left')[0])?.focus({ preventScroll: true });
}
let profileState = null,
  tipFilter = 'Alle';
function newProfileId() {
  return typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : 'p-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
}
function activeProfile() {
  return (
    profileState.profiles.find(p => p.id === profileState.activeId) || profileState.profiles[0]
  );
}
function persistProfiles() {
  activeProfile().records = records;
  return save('sprachtrainer-profiles-v2', profileState);
}
function initProfiles() {
  const previous = read('sprachtrainer-profiles-v2', null);
  if (
    previous &&
    previous.version === 2 &&
    Array.isArray(previous.profiles) &&
    previous.profiles.length &&
    previous.profiles.every(
      p => p && typeof p.id === 'string' && typeof p.name === 'string' && p.records && p.history
    )
  ) {
    profileState = previous;
  } else {
    const id = newProfileId();
    profileState = {
      version: 2,
      activeId: id,
      profiles: [
        {
          id,
          name: 'Mein Lernprofil',
          createdAt: new Date().toISOString(),
          records: records && typeof records === 'object' && !Array.isArray(records) ? records : {},
          history: {},
          goal: 10
        }
      ]
    };
  }
  records = activeProfile().records;
  persistProfiles();
}
function profileName() {
  return activeProfile().name;
}
function addActivity(w, good, method) {
  const p = activeProfile(),
    date = nowDate();
  const h = p.history[date] || { attempts: 0, correct: 0, self: 0, checked: 0, ids: [] };
  h.attempts++;
  if (good) h.correct++;
  h[method === 'self' ? 'self' : 'checked']++;
  const before = h.ids.length;
  if (!h.ids.includes(w.id)) h.ids.push(w.id);
  p.history[date] = h;
  persistProfiles();
  const goal = p.goal || 10;
  if (before < goal && h.ids.length >= goal) {
    // iOS-App (native.js): heutige Erinnerung entfällt, wenn das Ziel erreicht ist
    try {
      dispatchEvent(new CustomEvent('daje:tagesziel'));
    } catch {}
    // In einer Runde: keine Meldung über den Knöpfen, die Ergebnis-Karte sagt es (Build 9, S9-06).
    // Ohne „Tage in Folge“: eine Serie soll beim Abreißen nicht als Verlust erscheinen (EMPIRIE W8, S9-13).
    if (typeof session !== 'undefined' && session) session.goalHit = true;
    else setTimeout(() => toast('Tagesziel erreicht. Bravo!'), 400);
  }
}

/* Lernserie: Tage in Folge mit Wortschatzübung oder geprüfter Hörübung. Solange heute noch nicht
   geübt wurde, zählt die Serie bis gestern (sie reißt erst, wenn ein ganzer Tag fehlt). */
function activeDays() {
  const days = new Set(
    Object.entries(activeProfile().history)
      .filter(([, h]) => h.attempts > 0)
      .map(([d]) => d)
  );
  Object.values(portalProfile().listening || {}).forEach(s => {
    if (s.lastResult?.at) days.add(dateKey(new Date(s.lastResult.at)));
  });
  return days;
}
function learningStreak() {
  const days = activeDays();
  const d = new Date();
  const today = days.has(dateKey(d));
  if (!today) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(dateKey(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return { n, today };
}
function exportProgress() {
  const p = activeProfile(),
    payload = {
      app: 'sprachtrainer',
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      profile: {
        name: p.name,
        createdAt: p.createdAt,
        goal: p.goal,
        records: p.records,
        history: p.history,
        portal: p.portal || null
      }
    };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    url = URL.createObjectURL(blob),
    a = document.createElement('a');
  a.href = url;
  a.download = 'ripassa-lernstand-' + nowDate() + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('Sicherungsdatei erstellt. Bewahre sie an einem sicheren Ort auf.');
}
function validateLegacyProgressBackup(data) {
  if (!data || data.app !== 'sprachtrainer' || data.schemaVersion !== 2 || !data.profile)
    throw new Error('Diese Datei ist keine daje-Sicherung.');
  const p = data.profile;
  if (
    typeof p.name !== 'string' ||
    !p.name.trim() ||
    p.name.length > 40 ||
    !p.records ||
    Array.isArray(p.records) ||
    typeof p.records !== 'object' ||
    !p.history ||
    Array.isArray(p.history) ||
    typeof p.history !== 'object'
  )
    throw new Error('Das Lernprofil ist unvollständig.');
  const dateOk = d =>
    typeof d === 'string' &&
    /^20\d{2}-\d{2}-\d{2}$/.test(d) &&
    !isNaN(Date.parse(d)) &&
    new Date(d).toISOString().slice(0, 10) === d;
  const safeRecords = Object.create(null),
    entries = Object.entries(p.records);
  if (entries.length > 10000) throw new Error('Die Sicherung enthält zu viele Einträge.');
  for (const [id, r] of entries) {
    if (
      !/^[a-z0-9][a-z0-9-]{0,100}$/.test(id) ||
      !r ||
      !Number.isInteger(r.step) ||
      r.step < 0 ||
      r.step > 7 || // Build 12 (FD-02): Stufen 0–7
      typeof r.difficult !== 'boolean' ||
      !dateOk(r.due) ||
      !dateOk(r.lastDay) ||
      !['self', 'checked', 'assisted'].includes(r.method) ||
      !Number.isInteger(r.attempts) ||
      r.attempts < 1 ||
      r.attempts > 1000000
    )
      throw new Error('Ein gespeicherter Lernstand ist ungültig.');
    safeRecords[id] = {
      step: r.step,
      difficult: r.difficult,
      due: r.due,
      lastDay: r.lastDay,
      method: r.method,
      attempts: r.attempts
    };
  }
  const safeHistory = Object.create(null),
    days = Object.entries(p.history);
  if (days.length > 10000) throw new Error('Die Sicherung enthält zu viele Lerntage.');
  for (const [date, h] of days) {
    if (
      !dateOk(date) ||
      !h ||
      !['attempts', 'correct', 'self', 'checked'].every(
        k => Number.isInteger(h[k]) && h[k] >= 0 && h[k] <= 1000000
      ) ||
      h.correct > h.attempts ||
      h.self + h.checked !== h.attempts ||
      !Array.isArray(h.ids) ||
      h.ids.length > 10000 ||
      h.ids.some(id => typeof id !== 'string' || !Object.hasOwn(safeRecords, id))
    )
      throw new Error('Die Lerngeschichte ist ungültig.');
    safeHistory[date] = {
      attempts: h.attempts,
      correct: h.correct,
      self: h.self,
      checked: h.checked,
      ids: [...new Set(h.ids)]
    };
  }
  return {
    id: newProfileId(),
    name: p.name.trim(),
    createdAt:
      typeof p.createdAt === 'string' && !isNaN(Date.parse(p.createdAt))
        ? p.createdAt
        : new Date().toISOString(),
    goal: [5, 10, 20].includes(p.goal) ? p.goal : 10,
    records: safeRecords,
    history: safeHistory
  };
}
async function importProgress(file) {
  if (!file) return;
  if (file.size > 2 * 1024 * 1024) {
    toast('Die Datei ist zu groß. Maximal 2 MB.');
    return;
  }
  try {
    const p = validateProgressBackup(JSON.parse(await file.text()));
    if (profileState.profiles.length >= 30)
      throw new Error('Auf diesem Gerät sind bereits 30 Profile vorhanden.');
    // Zusatz nur einmal und höchstens 40 Zeichen: sonst lässt sich die Sicherung eines zweimal importierten Profils nicht mehr öffnen.
    const SUFFIX = ' · importiert';
    p.name = p.name.replace(/( · importiert)+$/, '').slice(0, 40 - SUFFIX.length).trim() + SUFFIX;
    profileState.profiles.push(p);
    profileState.activeId = p.id;
    records = p.records;
    persistProfiles();
    $('profiles-dialog').close();
    nav('fortschritt');
    toast('Sicherung als eigenes Profil importiert. Bestehende Profile bleiben erhalten.');
  } catch (e) {
    toast(e instanceof SyntaxError ? 'Die Datei enthält kein gültiges JSON.' : e.message);
  }
}
function showProfiles() {
  const p = activeProfile();
  $('profiles-body').innerHTML =
    `<p class="muted small">Ein Lernprofil ist lokal auf diesem Gerät. Es ist kein Online-Konto und hat kein Passwort. Auf gemeinsam genutzten Geräten können andere die Profile öffnen.</p><div class="local-profiles">${profileState.profiles.map(x => `<button class="profile-row ${x.id === p.id ? 'chosen' : ''}" data-profile="${x.id}" aria-pressed="${x.id === p.id}"><span><b>${esc(x.name)}</b><small>${Object.keys(x.records).length} Einträge geübt</small></span><span>${x.id === p.id ? 'Aktiv' : 'Öffnen'}</span></button>`).join('')}</div><form id="profile-create" class="profile-create"><label class="field">Neues Profil · ein Kürzel genügt<input id="new-profile-name" maxlength="30" required placeholder="Zum Beispiel: Lernen zu Hause"></label><button class="button primary" type="submit">Anlegen</button></form><div class="backup-actions"><button class="button secondary" data-extra="export">Aktuelles Profil sichern</button><button class="button secondary" data-extra="import">Sicherungsdatei öffnen</button></div><p class="small muted">Auf einem anderen Gerät: gleiche App öffnen, Sicherungsdatei importieren. Keine automatische Synchronisierung.</p>`;
  $('profiles-dialog').showModal();
}
function progressV2() {
  const p = activeProfile(),
    lw = lernWoerter(),
    tw = legacyTwins(),
    items = Object.keys(records).filter(id => !(tw.has(id) && records[tw.get(id)])), // alte Doppel nicht zweimal zählen
    today = p.history[nowDate()] || { attempts: 0, correct: 0, ids: [] },
    goal = p.goal || 10,
    percent = Math.min(100, (today.ids.length / goal) * 100),
    due = lw.filter(w => records[w.id]?.due <= nowDate()),
    hard = lw.filter(w => records[w.id]?.difficult),
    act = activeDays(),
    days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - 6 + i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      return {
        label: d.toLocaleDateString('de-DE', { weekday: 'short' }),
        date: key,
        count: p.history[key]?.attempts || 0
      };
    }),
    max = Math.max(1, ...days.map(d => d.count)),
    week = days.filter(d => act.has(d.date)).length;
  $('main').innerHTML =
    `<div class="page-title place-head"><h1>Mein Fortschritt</h1><p>${esc(p.name)} · Du siehst, was du geübt hast und was als Nächstes dran ist.</p></div><div class="progress-layout"><section class="today-panel glass"><div class="eyebrow">HEUTE</div><div class="today-count">${today.ids.length}<span> / ${goal}</span></div><h2>verschiedene Wörter geübt</h2><div class="progress-track" role="progressbar" aria-label="Heutiges Wortziel" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${Math.min(today.ids.length, goal)}"><div class="progress-fill" style="width:${percent}%"></div></div><p class="small muted">${today.ids.length >= goal ? 'Dein selbst gewähltes Tagesziel ist erreicht.' : 'Ein kleines Ziel, das zu deinem Tag passt.'}</p><label class="goal-picker">Mein Tagesziel<select id="daily-goal">${[5, 10, 20].map(n => `<option value="${n}" ${goal === n ? 'selected' : ''}>${n} Wörter</option>`).join('')}</select></label><button class="button primary" data-nav="lernen">Eine Runde üben</button></section><section class="week-panel glass"><h2>Deine letzten sieben Tage</h2><p class="small muted">Bearbeitete Karten und Eingaben, auch Wiederholungen.</p><div class="week-bars" aria-label="Übungsaktivität der letzten sieben Tage">${days.map(day => `<div class="day-bar"><b>${day.count}</b><div class="bar-space"><span style="height:${(day.count / max) * 100}%"></span></div><small>${day.label}</small></div>`).join('')}</div></section></div><div class="stat-grid"><div class="stat-box glass"><b>${week}<small> / 7</small></b><span>${week === 1 ? 'Tag in dieser Woche geübt' : 'Tage in dieser Woche geübt'}</span></div><div class="stat-box glass"><b>${items.length}</b><span>verschiedene Wörter geübt</span></div><div class="stat-box glass"><b>${due.length}</b><span>heute wiederholen</span></div></div><section class="panel glass"><h2>Was ist als Nächstes dran?</h2><div class="session-actions" style="justify-content:flex-start"><button class="button primary" data-action="due" ${due.length ? '' : 'disabled'}>${due.length === 1 ? '1 Wort zum Wiederholen' : due.length > HEUTE_MAX ? `${Math.min(20, config.count || 10)} von ${due.length} wiederholen` : due.length + ' Wörter zum Wiederholen'}</button><button class="button secondary" data-action="difficult" ${hard.length ? '' : 'disabled'}>${hard.length === 1 ? '1 Wort zum Festigen' : hard.length + ' Wörter zum Festigen'}</button>${typeof schnellBereit === 'function' && schnellBereit() ? '<button class="button secondary" data-ws="schnell-alle">Schnell erkennen · 1 Minute</button>' : ''}</div>${Object.keys(p.history).length === 0 && items.length ? '<p class="small muted">Deine bisherigen Einträge wurden übernommen. Der Tagesverlauf wird ab jetzt aufgezeichnet.</p>' : ''}<p class="small muted">Karten schätzt du selbst ein, Schreibantworten werden automatisch verglichen. Das ist keine Note.</p></section>${chapterProgressHTML()}${portalProgressSummary()}<section class="backup-panel glass"><div><div class="eyebrow">DEIN FORTSCHRITT GEHÖRT DIR</div><h2>Mitnehmen statt neu anfangen.</h2><p>${typeof ACC !== 'undefined' && ACC.user ? 'Dein Lernstand ist in deinem Konto gespeichert. Zusätzlich kannst du ihn als Datei sichern.' : 'Dein Lernstand liegt nur in diesem Browser. Sichere ihn als Datei und importiere ihn auf einem anderen Gerät.'}</p></div><div class="backup-actions"><button class="button primary" data-extra="export">Lernstand sichern</button><button class="button secondary" data-extra="import">Datei importieren</button><button class="quiet small" data-extra="profiles">Profile verwalten</button><button class="quiet small" data-action="reset-progress">Dieses Profil zurücksetzen</button></div></section>`;
}
function tipVisual(t) {
  switch (t.visual) {
    case 'recall':
      return '<div class="mini-recall"><span>der Park</span><button data-extra="tip-reveal">Erst erinnern, dann öffnen</button><b id="tip-answer" lang="it" hidden>il parco</b></div>';
    case 'spacing':
      return (
        '<div class="tip-timeline">' +
        ['Heute', 'Morgen', '3 Tage', '7 Tage']
          .map((x, i) => `<span><b>${i + 1}</b>${x}</span>`)
          .join('') +
        '</div><small class="viz-note">Beispielabstände, keine feste optimale Regel</small>'
      );
    case 'paper':
      return '<div class="paper-example"><span>La soluzione è coperta.</span><b>il gelato</b><small>aus dem Gedächtnis auf Papier</small></div>';
    case 'error':
      return '<div class="compare-word"><span>Deine Eingabe<b>il papa</b></span><span>Vergleichen<b>il pap<em>à</em></b></span></div>';
    case 'again':
      return '<div class="repeat-steps"><span>Heute gekonnt</span><span>Mit Abstand prüfen</span><span>Wieder erinnern</span></div>';
    case 'picture':
      return '<div class="tip-photo"><img src="assets/gatto.jpg" alt="Rot getigerte Hauskatze"><span>Weißt du das Wort<br><b>ohne die Lösung?</b></span></div>';
    case 'sketch':
      return '<div class="sketch-task"><span>la bicicletta</span><b>Deine Skizze auf Papier</b><small>Es muss kein Kunstwerk sein.</small></div>';
    case 'aloud':
      return '<div class="say-word"><span>einmal bewusst aussprechen</span><b lang="it">buongiorno</b><small>dann später selbst abrufen</small></div>';
    case 'directions':
      return '<div class="direction-example"><span>Verstehen<b>il ponte → die Brücke</b></span><span>Selbst finden<b>die Brücke → il ponte</b></span></div>';
    default:
      return '';
  }
}
function helpV2() {
  const tips = LEARNING_TIPS.filter(t => tipFilter === 'Alle' || t.category === tipFilter);
  $('main').innerHTML =
    `<div class="page-title"><div class="eyebrow">HILFE · FORSCHUNG PRAKTISCH UMGESETZT</div><h1>Kleine Schritte. Besser lernen.</h1><p>Neun kurze Ideen für deine nächste Runde. Die Studien und ihre Grenzen stehen jeweils zum Aufklappen dabei.</p></div><section class="routine-strip glass"><div><div class="eyebrow">SO KÖNNTE EINE KURZE RUNDE AUSSEHEN</div><h2>Erinnern. Prüfen. Wiederkommen.</h2></div><ol><li><b>1</b><span>Wenige Wörter<br>selbst abrufen</span></li><li><b>2</b><span>Antworten prüfen<br>und Fehler ansehen</span></li><li><b>3</b><span>An einem anderen<br>Tag wiederholen</span></li></ol></section><div class="tip-filters" aria-label="Lerntipps filtern">${['Alle', 'Erinnern', 'Wiederholen', 'Schreiben', 'Bilder'].map(f => `<button class="button secondary" data-tip-filter="${f}" aria-pressed="${tipFilter === f}">${f}</button>`).join('')}</div><div class="tips-grid">${tips
      .map(
        t =>
          `<article class="tip-card glass"><div class="eyebrow">${t.category}${t.practical ? ' · praktische Auswahl' : ''}</div><h2>${t.title}</h2><div class="tip-visual">${tipVisual(t)}</div><p>${t.text}</p><button class="quiet tip-action" data-tip-action="${t.id}">${t.action}</button><details class="tip-evidence"><summary>Warum das helfen kann</summary>${t.sources
            .map(id => {
              const s = TIP_SOURCES[id];
              return `<div><b>${s.label}</b><p>${s.note}</p><p class="citation">${s.citation}</p><a href="${s.url}" target="_blank" rel="noopener">Studie lesen</a></div>`;
            })
            .join('')}</details></article>`
      )
      .join(
        ''
      )}</div><p class="small muted" style="margin-top:22px">Studien untersuchen bestimmte Gruppen und Aufgaben. Die Tipps sind begründete Anregungen, keine Garantie im Einzelfall. Dein Tagesziel wählst du selbst.</p>`;
}
function setupExtras() {
  initProfiles();
  document.title = 'daje · Sprachen lernen · theis';
  document.querySelector('.appname').innerHTML =
    '<img class="app-icon" src="assets/daje-icon.png" alt=""><span>daje<small>Wortschatz und Verben</small></span>';
  const b = document.createElement('button');
  b.className = 'button secondary';
  b.id = 'profile-open';
  b.hidden = true; // Lernprofile (für geteilte Geräte) sind über den Konto-Knopf erreichbar (konto.js)
  b.textContent = 'Lernprofil';
  document.querySelector('.top-actions').prepend(b);
  const dialog = document.createElement('dialog');
  dialog.id = 'profiles-dialog';
  dialog.setAttribute('aria-labelledby', 'profiles-title');
  dialog.innerHTML =
    '<div class="dialog-head"><h2 id="profiles-title">Dein Lernprofil</h2><button class="button secondary" data-close="profiles-dialog">Schließen</button></div><div id="profiles-body"></div>';
  document.body.append(dialog);
  const input = document.createElement('input');
  input.id = 'progress-import';
  input.type = 'file';
  input.accept = '.json,application/json';
  input.hidden = true;
  document.body.append(input);
  document.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const extra = b.dataset.extra;
    if (extra === 'recommend') startRecommended();
    if (extra === 'match-write') {
      config.mode = 'write';
      start(session.words, 'write');
    }
    if (b.dataset.matchSide) chooseMatch(b.dataset.matchSide, b.dataset.matchId);
    if (extra === 'match-next') nextMatchBatch();
    if (extra === 'profiles' || b.id === 'profile-open') showProfiles();
    if (extra === 'export') exportProgress();
    if (extra === 'import') {
      $('progress-import').value = '';
      $('progress-import').click();
    }
    if (extra === 'tip-reveal') {
      $('tip-answer').hidden = false;
      b.hidden = true;
    }
    if (b.dataset.profile) {
      profileState.activeId = b.dataset.profile;
      records = activeProfile().records;
      forgetRound(); // offene Wortschatz-Runde gehört zum vorigen Lernprofil
      session = null;
      persistProfiles();
      portalAudience = portalProfile().audience === 'teach' ? 'teach' : 'learn';
      applyAudienceLabels();
      $('profiles-dialog').close();
      nav('start');
    }
    if (b.dataset.tipFilter) {
      tipFilter = b.dataset.tipFilter;
      helpV2();
    }
    if (b.dataset.tipAction) {
      const t = LEARNING_TIPS.find(t => t.id === b.dataset.tipAction);
      // Hör- und Wortschatz-Tipps (LISTEN_TIPS, WORD_TIPS) übernimmt extras2.js; hier warf das einen Fehler.
      if (!t) return;
      if (t.nav) nav(t.nav);
      else if (t.special === 'pictures') {
        config.chapter = '1';
        config.mode = 'photo';
        start(
          WORDS.filter(w => w.photo),
          'photo'
        );
      } else {
        config.mode = t.mode;
        start(available(), t.mode);
      }
    }
  });
  document.addEventListener('submit', e => {
    if (e.target.id !== 'profile-create') return;
    e.preventDefault();
    const name = $('new-profile-name').value.trim();
    if (!name) return;
    if (profileState.profiles.length >= 30) {
      toast('Maximal 30 lokale Profile.');
      return;
    }
    const p = {
      id: newProfileId(),
      name: name.slice(0, 30),
      createdAt: new Date().toISOString(),
      records: {},
      history: {},
      goal: 10
    };
    profileState.profiles.push(p);
    profileState.activeId = p.id;
    records = p.records;
    persistProfiles();
    $('profiles-dialog').close();
    nav('fortschritt');
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'progress-import') importProgress(e.target.files[0]);
    if (e.target.id === 'daily-goal') {
      activeProfile().goal = Number(e.target.value);
      persistProfiles();
      progressV2();
    }
  });
}

function validateProgressBackup(data) {
  const p = validateLegacyProgressBackup(data);
  if (data.profile.portal) p.portal = validatePortalBackup(data.profile.portal);
  return p;
}
function validatePortalBackup(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw))
    throw new Error('Die Sicherung enthält ungültige Daten.');
  const out = {
    favorites: [],
    history: [],
    listening: {},
    notes: {},
    recordHistory: raw.recordHistory !== false,
    audience: raw.audience === 'teach' ? 'teach' : 'learn'
  };
  const idOk = x => typeof x === 'string' && /^[a-z0-9][a-z0-9-]{0,80}$/.test(x),
    dateOk = x => typeof x === 'string' && x.length < 40 && !isNaN(Date.parse(x));
  if (
    !Array.isArray(raw.favorites) ||
    raw.favorites.length > 300 ||
    raw.favorites.some(
      x => typeof x !== 'string' || !/^(listening|vocabulary):[a-z0-9][a-z0-9-]{0,80}$/.test(x)
    )
  )
    throw new Error('Ungültige Merkliste.');
  out.favorites = [...new Set(raw.favorites)];
  if (
    !Array.isArray(raw.history) ||
    raw.history.length > 60 ||
    raw.history.some(x => !x || !idOk(x.id) || !dateOk(x.at))
  )
    throw new Error('Ungültiger Verlauf.');
  out.history = raw.history.map(x => ({ id: x.id, at: x.at }));
  for (const key of ['listening', 'notes']) {
    if (
      !raw[key] ||
      typeof raw[key] !== 'object' ||
      Array.isArray(raw[key]) ||
      Object.keys(raw[key]).length > 1000
    )
      throw new Error('Die Sicherung enthält ungültige Daten.');
    for (const [id, val] of Object.entries(raw[key])) {
      if (!idOk(id) || ['constructor', 'prototype'].includes(id))
        throw new Error('Ungültige Inhalts-ID.');
      if (key === 'notes') {
        if (typeof val !== 'string' || val.length > 2000) throw new Error('Ungültige Notiz.');
        out.notes[id] = val;
        continue;
      }
      if (
        !val ||
        typeof val !== 'object' ||
        !val.answers ||
        typeof val.answers !== 'object' ||
        Array.isArray(val.answers) ||
        Object.keys(val.answers).length > 40
      )
        throw new Error('Ungültige Antworten.');
      const answers = {};
      for (const [qid, a] of Object.entries(val.answers)) {
        if (!idOk(qid) || typeof a !== 'string' || a.length > 1000)
          throw new Error('Ungültige Antwort.');
        Object.defineProperty(answers, qid, {
          value: a,
          enumerable: true,
          writable: true,
          configurable: true
        });
      }
      const z = {
        answers,
        checked: val.checked === true,
        transcriptOpened: val.transcriptOpened === true,
        usedTranscript: val.usedTranscript === true || val.transcriptOpened === true,
        attempts:
          Number.isInteger(val.attempts) && val.attempts >= 0 && val.attempts <= 1000000
            ? val.attempts
            : 0
      };
      if (val.lastResult) {
        const r = val.lastResult;
        if (
          !Number.isInteger(r.correct) ||
          !Number.isInteger(r.total) ||
          r.correct < 0 ||
          r.correct > r.total ||
          r.total < 1 ||
          r.total > 40 ||
          !dateOk(r.at)
        )
          throw new Error('Ungültiges Hörergebnis.');
        z.lastResult = {
          correct: r.correct,
          total: r.total,
          at: r.at,
          assisted: r.assisted === true
        };
      }
      out.listening[id] = z;
    }
  }
  return out;
}

/* ---------- Build 9 · Startseite (S9-03, S9-13, S9-21) ---------- */
/* Hauptkarte ohne „Weitermachen“: fällige Wörter → fällige Grammatik-Wiederholung → erste/nächste Runde der empfohlenen Lektion. */
/* Hauptkarte „Für heute“ (Build 9 S9-03, Build 10 R10-02/R10-06/R10-09): Titel und Text je nach Lage – fällig und neu,
   nur fällig, nur neu, für heute geschafft. Nie die ganze Rückstandszahl, sondern was diese Runde bringt. */
function heuteKarte(due, review) {
  const plan = heutePlan();
  const nDue = plan.take.length,
    nNew = plan.neu.length;
  const unit = plan.les ? String(plan.les.unit).replace(/^(\d+) · /, 'Lektion $1 · ') : '';
  const rm = !!plan.les?.wendungen; // Kl. 11–13: Neues aus den Redemitteln (L15-07)
  const card = (title, sub, button, extra) => ({ eyebrow: 'Für heute · Wortschatz', kind: 'Wortschatz', title, sub, attr: extra ? 'data-weiter="heute-extra"' : 'data-weiter="heute"', button });
  const restText = plan.rest > 0 && nDue >= plan.budget ? (plan.rest === 1 ? ' · 1 weiteres wartet bis morgen' : ` · weitere ${plan.rest} warten bis morgen`) : '';
  if (due && plan.done) return card('Für heute geschafft', plan.rest === 1 ? '1 weiteres Wort wartet – morgen geht’s weiter.' : `Weitere ${plan.rest} warten – morgen geht’s weiter.`, 'Noch eine Runde', true);
  if (nDue && nNew) return card(`${nDue} wiederholen, ${nNew} ${rm ? (nNew === 1 ? 'neue Wendung' : 'neue Wendungen') : 'neue'}`, `Die von früher zuerst · neue aus ${unit}${restText}`, 'Für heute üben');
  if (nDue) return card(nDue === 1 ? '1 Wort wiederholen' : nDue + ' Wörter wiederholen', 'Die von früher zuerst, gemischt geübt' + restText, 'Für heute üben');
  if (review)
    return { eyebrow: 'Wiederholen · Grammatik', kind: 'Grammatik', title: review.grammar.topicTitle, sub: reviewGrund(review), task: review, subDe: true, review: true, attr: `data-lesson="${esc(review.id)}"`, button: 'Wiederholen' };
  const les = plan.les;
  if (!les) return null;
  const first = !Object.keys(records).length,
    n = nNew + plan.fill.length || Math.min(config.count || 10, les.words.length);
  if (rm) return card(nNew ? (nNew === 1 ? '1 neue Wendung' : nNew + ' neue Wendungen') : 'Wendungen wiederholen', `${n} Wendungen · ${unit} · für Sprachmittlung und Diskussion`, first ? 'Erste Runde starten' : 'Für heute üben');
  // Build 27 (D26-14): Trennpunkt am vorigen Wort festhalten (geschütztes Leerzeichen), sonst beginnt die zweite Zeile mit „· …“
  return card(first ? 'Deine erste Runde' : nNew ? (nNew === 1 ? '1 neues Wort' : nNew + ' neue Wörter') : 'Wörter wiederholen', `${n} Wörter · ${ANNO_NAMES[les.vol] || ''} · ${unit}`.replace(/ · /g, '\u00a0· '), first ? 'Erste Runde starten' : 'Für heute üben');
}
/* Grund für eine Grammatik-Wiederholung: wann zuletzt geübt (alle Übungen des Themas). */
function reviewGrund(x) {
  const L = portalProfile().listening || {};
  const items = typeof grTopics === 'function' ? (grTopics().find(t => t.items.includes(x))?.items || [x]) : [x];
  const done = items.filter(y => L[y.id]?.lastResult?.total);
  if (!done.length) return '';
  const last = Math.max(...done.map(y => Date.parse(L[y.id].lastResult.at) || 0)),
    d = Math.max(1, Math.floor((Date.now() - last) / 864e5));
  // Build 15 (L15-04): ohne Trefferquote („0 von 10 richtig“ entmutigt und ist keine Empfehlung)
  return `vor ${d} ${d === 1 ? 'Tag' : 'Tagen'} geübt · nochmal sichern`;
}
/* Woche statt Serie: an wie vielen der letzten 7 Tage geübt wurde, mit 7 Punkten (wie „Mein Fortschritt“, EMPIRIE W8). */
function wocheHTML(heute = '') {
  const act = activeDays(),
    days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - 6 + i);
      return act.has(dateKey(d));
    }),
    n = days.filter(Boolean).length;
  if (!n) return '';
  return `<button class="streak woche" data-nav="fortschritt" aria-label="An ${n} von 7 Tagen geübt"><span class="w7" aria-hidden="true">${days.map(x => `<i${x ? ' class="on"' : ''}></i>`).join('')}</span><span class="w-text"><span aria-hidden="true">an ${n} von 7 Tagen</span>${heute}</span></button>`;
}
