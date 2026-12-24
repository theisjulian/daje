'use strict';
/*
 * Grammatik: Übersicht nach Lernjahr (Primo, Secondo, Terzo anno) → Lektion → Thema; Themenseite mit Merkkasten und
 * Übungen in den Stufen einfach, mittel, schwer. Die Übungen selbst sind Pakete (kind „grammar“) und
 * laufen über dieselbe Aufgabenansicht wie die Hörübungen (renderListening), nur ohne Player.
 * Dazu die Trainer: Verben (verbs.js) und Zahlen, Uhrzeit, Datum (zahlen.js).
 */
const GR_KEY = 'daje-grammatik-v1';
/* Lernjahr 5 und 6 (Jgst. 12/13) sind im LehrplanPLUS eine gemeinsame Qualifikationsphase (It12/13): ein Reiter
   „5./6. Lernjahr · Klasse 12/13“. Die Themen behalten ihre IDs (it12-…, it13-…); gleichnamige Themen beider
   Jahrgänge erscheinen als eine Karte, die Themenseite schaltet zwischen Klasse 12 und Klasse 13 um.
   Ein gespeichertes Lernjahr 6 wird als 5 gelesen (gemeinsamer Reiter), nichts geht verloren. */
const grYear = b => (b === 6 ? 5 : b);
const GR_YEAR_NAMES = { 5: '5./6. Lernjahr' };
const grYearName = b => GR_YEAR_NAMES[grYear(b)] || b + '. Lernjahr';
const grYearGrade = b => (grYear(b) === 5 ? 'Klasse 12/13' : 'Klasse ' + (b + 7));
const GR_STATE = Object.assign({ band: 1, level: 'alle', topic: null }, (() => {
  try {
    const x = JSON.parse(localStorage.getItem(GR_KEY) || '{}');
    return { band: [0, 1, 2, 3, 4, 5, 6].includes(x.band) ? grYear(x.band) : 1, level: ['alle', 'leicht', 'mittel', 'schwer'].includes(x.level) ? x.level : 'alle' };
  } catch (e) {
    return {};
  }
})());
const grSave = () => {
  try {
    localStorage.setItem(GR_KEY, JSON.stringify({ band: GR_STATE.band, level: GR_STATE.level }));
  } catch (e) {}
};
/* Build 10 (L12): zuletzt geöffnete Themen der Lehrkraft (neuer Schlüssel, höchstens 6 gemerkt, 3 gezeigt).
   Fehlt der Eintrag noch, helfen die zuletzt geöffneten Grammatikübungen aus dem Verlauf. */
const GR_RECENT_KEY = 'daje-lehrkraft-zuletzt-v1';
function grRemember(id) {
  if (!id || typeof isTeacher !== 'function' || !isTeacher()) return;
  try {
    const list = (JSON.parse(localStorage.getItem(GR_RECENT_KEY) || '[]') || []).filter(t => t && t !== id);
    localStorage.setItem(GR_RECENT_KEY, JSON.stringify([id, ...list].slice(0, 6)));
  } catch (e) {}
}
function grRecent(n = 3) {
  let ids = [];
  try {
    ids = JSON.parse(localStorage.getItem(GR_RECENT_KEY) || '[]') || [];
  } catch (e) {}
  const hist = (typeof portalProfile === 'function' ? portalProfile().history || [] : []).map(h => findTask(h.id)?.grammar?.topic).filter(Boolean);
  const all = grTopics();
  return [...new Set([...ids, ...hist])].map(id => all.find(t => t.id === id)).filter(t => t && t.band).slice(0, n);
}
/* Für verlauf.js: geöffnetes Thema lesen und beim Zurückgehen wiederherstellen. */
const grRoute = { keep: false, get: () => GR_STATE.topic, set: t => (GR_STATE.topic = t || null) };
/* Thema öffnen bzw. zur Übersicht: über nav, damit Verlauf (Zurück-Taste) und Markierung stimmen. */
function grGo(topic) {
  GR_STATE.topic = topic || null;
  grRoute.keep = true;
  try {
    nav('grammatik');
  } finally {
    grRoute.keep = false;
  }
}

const GR_LEVELS = [['leicht', 'einfach'], ['mittel', 'mittel'], ['schwer', 'schwer']];
const grBand = x => {
  const t = x.catalog?.textbook || {};
  return isCourseSeries(t.series) ? Number(t.volume) || 0 : 0;
};
const grUnitKey = x => x.catalog?.textbook?.unit || 'Weitere Themen';
const grUnitNo = u => (/^extra/i.test(u) ? 100 + (Number((u.match(/\d+/) || [0])[0]) || 0) : /^ciao/i.test(u) ? 0 : Number((u.match(/\d+/) || [99])[0]));

/* Themen aus allen Grammatikpaketen: { id, title, band, unit, section, order, rule, items: [Pakete] } */
function grTopics() {
  const map = new Map();
  for (const x of contentList('grammar')) {
    // CILS-Übungen stehen im Prüfungstraining, nicht in den Grammatikthemen
    if (x.catalog?.tags?.includes('cils')) continue;
    const g = x.grammar;
    // Das Themenregister legt Lernjahr, Lektion, Abschnitt und Reihenfolge fest, nicht das zuerst geladene Paket.
    const r = typeof GR_REGISTER !== 'undefined' && x.language === 'it' ? GR_REGISTER[g.topic] : null;
    if (!map.has(g.topic))
      map.set(
        g.topic,
        r
          ? { id: g.topic, title: r.title, band: r.year, unit: r.unit, unitNo: r.unitNo, section: r.section, series: COURSE_SERIES, order: r.order, fixed: true, regCurriculum: r.curriculum, rule: '', lang: x.language, items: [] }
          : { id: g.topic, title: g.topicTitle, band: grBand(x), unit: grUnitKey(x), section: x.catalog?.textbook?.section || '', series: x.catalog?.textbook?.series || '', order: g.order ?? 9999, rule: '', lang: x.language, items: [] }
      );
    const t = map.get(g.topic);
    t.items.push(x);
    // Merkkasten des Themas: von der Übung mit der kleinsten Reihenfolge (Kernübungen vor später ergänzten)
    if (g.rule && (!t.rule || (g.order ?? 9999) < t.ruleOrder)) (t.rule = g.rule), (t.ruleHelp = g.ruleHelp || ''), (t.ruleOrder = g.order ?? 9999);
    if (!t.curriculum && x.catalog?.curriculum) t.curriculum = x.catalog.curriculum.replace(/^LehrplanPLUS Gymnasium Bayern, Italienisch \(3\. Fremdsprache\), /, '');
    if (!t.fixed) t.order = Math.min(t.order, g.order ?? 9999);
  }
  const lv = { leicht: 0, mittel: 1, schwer: 2 };
  map.forEach(t => !t.curriculum && t.regCurriculum && (t.curriculum = t.regCurriculum));
  map.forEach(t => t.items.sort((a, b) => lv[a.grammar.difficulty] - lv[b.grammar.difficulty] || (a.grammar.order ?? 0) - (b.grammar.order ?? 0) || a.title.localeCompare(b.title)));
  return [...map.values()].sort((a, b) => a.band - b.band || (a.unitNo ?? grUnitNo(a.unit)) - (b.unitNo ?? grUnitNo(b.unit)) || a.order - b.order || a.title.localeCompare(b.title));
}
const grDone = items => items.filter(x => lessonStatus(x).done).length;
/* Gleichnamiges Thema des anderen Jahrgangs in Lernjahr 5/6 (Klasse 12 ↔ 13), sonst null. */
const grTwin = (t, all = grTopics()) => (grYear(t.band) === 5 ? all.find(z => z !== t && grYear(z.band) === 5 && z.band !== t.band && z.lang === t.lang && z.title === t.title) || null : null);
/* Themen für Übersicht und Zählung: Zwillinge aus Klasse 12/13 zusammengefasst (erstes Thema trägt die Übungen beider). */
function grMerged(list, all = grTopics()) {
  const out = [];
  const seen = new Set();
  for (const t of list) {
    if (seen.has(t)) continue;
    const tw = grTwin(t, all);
    seen.add(t);
    if (!tw) {
      out.push(t);
      continue;
    }
    seen.add(tw);
    const [a, b] = t.band <= tw.band ? [t, tw] : [tw, t];
    out.push({ ...a, items: [...a.items, ...b.items], twins: [a, b] });
  }
  return out;
}
const grBar = (n, d) => `<div class="lcard-progress" aria-hidden="true"><i style="width:${n ? Math.round((100 * d) / n) : 0}%"></i></div>`;

function grTrainers() {
  return `<section class="gr-trainers">
    <button class="gr-trainer" data-nav="verben">${icon('verben')}<span><b>Verben</b><small>Alle Zeiten, nach Lernjahr</small></span></button>
    <button class="gr-trainer" data-nav="wuerfeln">${icon('wuerfeln')}<span><b>Neu würfeln</b><small>Artikel, Plural, Endungen</small></span></button>
    <button class="gr-trainer" data-nav="zahlen">${icon('zahlen')}<span><b>Zahlen, Uhrzeit, Datum</b><small>Hören, lesen, schreiben</small></span></button>
  </section>`;
}

function grOverview() {
  const all = grTopics();
  const bands = [...new Set(all.map(t => grYear(t.band)))];
  if (!bands.includes(GR_STATE.band) && bands.length) GR_STATE.band = bands.includes(1) ? 1 : bands[0];
  // Suche: Thema, Lektion, Abschnitt, Lehrplan und Übungstitel, über alle Lernjahre
  const q = (GR_STATE.query || '').trim().toLocaleLowerCase();
  const hay = t => [t.title, t.unit, t.section, t.curriculum || '', ...t.items.map(x => x.title)].join(' ');
  // Deutsche Fachbegriffe finden die italienischen Themen („Perfekt“ → passato prossimo), siehe suche.js
  const hit = t => !q || (typeof dajeSuche !== 'undefined' ? dajeSuche.match(hay(t), q, t.title) : hay(t).toLocaleLowerCase().includes(q));
  const shown = grMerged(all.filter(t => (q ? true : grYear(t.band) === GR_STATE.band) && hit(t)), all);
  const units = [];
  // Build 13 (R13-11): Sprachmittlung und Leseverstehen (ab Klasse 10) oben als eigener Abschnitt statt ganz unten
  const abi = q || GR_STATE.band < 3 ? [] : shown.filter(t => /(?:^|-)(sprachmittlung|leseverstehen)$/.test(t.id));
  if (abi.length) units.push({ key: 'Abitur-Training: Sprachmittlung · Leseverstehen', topics: abi, abi: true });
  shown.forEach(t => {
    if (abi.includes(t)) return;
    const key = q && t.band ? (t.twins || grYear(t.band) === 5 ? grYearGrade(t.band) : ANNO_NAMES[t.band]) + ' · ' + t.unit : t.unit;
    let u = units.find(z => z.key === key);
    if (!u) units.push((u = { key, series: t.series, topics: [] }));
    u.topics.push(t);
  });
  const lvl = GR_STATE.level;
  const card = t => {
    const items = lvl === 'alle' ? t.items : t.items.filter(x => x.grammar.difficulty === lvl);
    if (!items.length) return '';
    const counts = GR_LEVELS.map(([k, l]) => [l, t.items.filter(x => x.grammar.difficulty === k).length, k]).filter(c => c[1]);
    const done = grDone(items);
    const sec = t.twins ? 'Klasse 12 und 13' : grYear(t.band) === 5 ? 'Klasse ' + (t.band + 7) : t.section || t.unit;
    return `<button class="gr-topic" data-gr-topic="${esc(t.id)}"><span class="gr-sec">${esc(sec)}</span><b>${esc(t.title)}</b><span class="gr-counts">${counts.map(([l, n, k]) => `<span class="gr-level gr-${k}">${n} ${l}</span>`).join('')}</span>${isTeacher() ? `<span class="gr-state">${plural(items.length, 'Übung', 'Übungen')}</span>` : `${grBar(items.length, done)}<span class="gr-state">${done} von ${items.length} geübt</span>`}</button>`;
  };
  const bandSeg = `<div class="ws-seg gr-band" role="tablist" aria-label="Lernjahr">${[1, 2, 3, 4, 5, 0].filter(b => bands.includes(b) || b === 1).map(b => `<button role="tab" aria-selected="${GR_STATE.band === b}" data-gr-band="${b}">${b ? grYearName(b) : 'Weitere'}${b ? `<small class="band-grade">${grYearGrade(b)}</small>` : ''}</button>`).join('')}</div>`;
  const lvlChips = `<div class="chip-row gr-filter" role="group" aria-label="Stufe">${[['alle', 'Alle Stufen'], ...GR_LEVELS].map(([k, l]) => `<button class="chip" data-gr-level="${k}" aria-pressed="${lvl === k}">${l}</button>`).join('')}</div>`;
  const body = units.length
    ? units
        .map(u => {
          const cards = u.topics.map(card).join('');
          if (!cards) return '';
          return `<section class="gr-unit${u.abi ? ' gr-abi' : ''}">${sectionHead('', u.key)}<div class="gr-topics">${cards}</div></section>`;
        })
        .join('') || '<p class="muted">In dieser Stufe gibt es hier noch keine Übungen.</p>'
    : `<p class="muted">${GR_STATE.band === 2 || GR_STATE.band === 3 ? 'Für dieses Lernjahr kommen die Grammatikübungen als Nächstes. Verben und Zahlen kannst du schon üben.' : 'Noch keine Übungen.'}</p>`;
  $('main').innerHTML = `<div class="page gr-page">
    <header class="page-head place-head"><h1>Grammatik</h1><p>${isTeacher() ? 'Wähle Lernjahr und Thema.' : 'Wähle dein Lernjahr und ein Thema. Fang mit „einfach“ an.'}</p></header>
    ${grTrainers()}
    <label class="searchbox gr-search"><span class="sr-only">Grammatik durchsuchen</span><input id="gr-search" type="search" placeholder="Thema suchen, z. B. Perfekt, congiuntivo, Artikel" value="${esc(GR_STATE.query || '')}" autocomplete="off"></label>
    ${q ? `<p class="small muted"><span>${plural(shown.length, 'Thema gefunden', 'Themen gefunden')}, in allen Lernjahren.</span> <button class="quiet" data-gr-clear>Suche löschen</button></p>` : bandSeg}${lvlChips}
    ${body}
  </div>`;
}

/* Was erwartet mich? Die Aufgabenarten einer Übung (höchstens zwei genannt) statt der bloßen Zahl „1 Aufgabe“. */
function grFormats(x) {
  const kinds = [...new Set(x.questions.map(q => LISTENING_FORMAT_LABELS[q.type] || q.type))];
  return kinds.slice(0, 2).join(' + ') + (kinds.length > 2 ? ' …' : '');
}
function grTopicPage() {
  const t = grTopics().find(z => z.id === GR_STATE.topic);
  if (!t) {
    GR_STATE.topic = null;
    return grOverview();
  }
  const teacher = isTeacher();
  grRemember(t.id);
  // Lernjahr 5/6: dasselbe Thema in Klasse 12 und Klasse 13 (eigene Übungen und Merkkasten), umschaltbar
  const tw = grTwin(t);
  const twinSeg = tw ? `<div class="ws-seg gr-twin" role="tablist" aria-label="Jahrgangsstufe">${[t, tw].sort((a, b) => a.band - b.band).map(z => `<button role="tab" aria-selected="${z === t}" data-gr-topic="${esc(z.id)}">Klasse ${z.band + 7}<small class="band-grade">${esc(ANNO_NAMES[z.band])} · ${plural(z.items.length, 'Übung', 'Übungen')}</small></button>`).join('')}</div>` : '';
  const row = x => {
    const st = lessonStatus(x);
    const state = st.done ? `${st.progress.lastResult.correct} von ${st.progress.lastResult.total} richtig` : st.answered ? 'Angefangen' : 'Noch nicht geübt';
    return `<li class="gr-ex ${st.done ? 'is-done' : ''}"><button class="gr-ex-text" data-lesson="${esc(x.id)}"><b>${esc(x.title)}</b><small>${esc(grFormats(x))} · ${esc(teacher ? GRAMMAR_LEVELS[x.grammar.difficulty] || '' : state)}${teacher && typeof wsSize === 'function' ? ` · <span class="ws-size">${wsSize(x)}</span>` : ''}${teacher && x.reading?.origin === 'own' ? ' · <span class="text-herkunft">Übungstext (eigener Text)</span>' : ''}</small></button><span class="gr-ex-actions">${teacher && typeof wsButton === 'function' ? wsButton(x.id) : ''}${teacher && typeof liveEditButton === 'function' ? liveEditButton(x.id, 'quiet') : ''}${teacher && editorState.items.some(i => edId(i) === x.id) ? `<button class="quiet" data-ed-edit="${esc(x.id)}">Bearbeiten</button>` : ''}${teacher ? '' : `<button class="button ${st.done ? 'secondary' : 'primary'}" data-lesson="${esc(x.id)}">${st.done ? 'Noch einmal' : 'Üben'}</button>`}</span></li>`;
  };
  const levels = GR_LEVELS.map(([k, l]) => {
    const items = t.items.filter(x => x.grammar.difficulty === k);
    return items.length ? `<section class="gr-lvl"><h2><span class="gr-level gr-${k}">${l}</span></h2><ol class="gr-list">${items.map(row).join('')}</ol></section>` : '';
  }).join('');
  $('main').innerHTML = `<div class="page gr-page">
    <button class="quiet back-link" data-gr-home>Grammatik</button>
    <header class="page-head"><div class="eyebrow">${esc([t.band ? (grYear(t.band) === 5 ? grYearName(t.band) + (tw ? '' : ' · Klasse ' + (t.band + 7)) : ANNO_NAMES[t.band] + ' · Kl. ' + (t.band + 7)) : t.series, t.unit, t.section].filter(Boolean).join(' · '))}</div><h1 lang="${esc(t.lang || 'it')}">${esc(t.title)}</h1>${teacher && t.curriculum ? `<p class="small muted gr-lp"><b>Lehrplan:</b> ${esc(t.curriculum)}</p>` : ''}</header>
    ${twinSeg}
    ${t.rule ? `<section class="rule-card is-page"><div class="eyebrow">Merkkasten</div>${ruleBodyHTML(t.rule, t.ruleHelp, t.lang)}</section>` : '<p class="gr-norule" role="note"><b>Ohne Merkkasten.</b> <span>Hier wendest du an, was du schon kennst. Die Regeln stehen bei den einzelnen Grammatikthemen.</span></p>'}
    ${teacher ? '<p class="small muted gr-teach-hint">Übung antippen zum Ansehen. „Mit Klasse teilen“ und „Beamer-Ansicht“ stehen in der geöffneten Übung.</p>' : ''}
    ${levels}
  </div>`;
}

function grammarPage() {
  if (GR_STATE.topic) grTopicPage();
  else grOverview();
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-gr-topic],[data-gr-home],[data-gr-band],[data-gr-level]');
  if (!b) return;
  if (b.dataset.grTopic) return grGo(b.dataset.grTopic);
  if (b.hasAttribute('data-gr-home')) return grGo(null);
  if (b.dataset.grBand) GR_STATE.band = Number(b.dataset.grBand);
  if (b.dataset.grLevel) GR_STATE.level = b.dataset.grLevel;
  grSave();
  grammarPage();
});
/* Die Startseite nennt Grammatikthemen; beim ersten Aufbau war dieses Skript noch nicht geladen. */
addEventListener('DOMContentLoaded', () => {
  if (view === 'start' && !session) render();
});

/* Grammatiksuche: Liste verkürzt sich beim Tippen, Eingabefeld bleibt aktiv. */
document.addEventListener('input', e => {
  if (e.target.id !== 'gr-search') return;
  GR_STATE.query = e.target.value;
  const pos = e.target.selectionStart;
  grOverview();
  const f = $('gr-search');
  if (f) {
    f.focus();
    f.setSelectionRange(pos, pos);
  }
});
document.addEventListener('click', e => {
  if (!e.target.closest('[data-gr-clear]')) return;
  GR_STATE.query = '';
  grOverview();
});
