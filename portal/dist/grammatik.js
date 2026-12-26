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
    // Build 14: ohne gespeichertes Lernjahr das Lernjahr der gewählten Klasse (sonst schlug „Als Nächstes“ in Kl. 12 Stoff der Kl. 8 vor)
    const kl = typeof klassenLernjahr === 'function' ? klassenLernjahr() : 0;
    return { band: [0, 1, 2, 3, 4, 5, 6].includes(x.band) ? grYear(x.band) : kl ? grYear(Math.min(6, kl)) : 1, level: ['alle', 'leicht', 'mittel', 'schwer'].includes(x.level) ? x.level : 'alle' };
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
    const old = JSON.parse(localStorage.getItem(GR_RECENT_KEY) || '[]');
    const list = (Array.isArray(old) ? old : []).filter(t => typeof t === 'string' && t && t !== id);
    localStorage.setItem(GR_RECENT_KEY, JSON.stringify([id, ...list].slice(0, 6)));
  } catch (e) {}
}
function grRecent(n = 3) {
  let ids = [];
  try {
    ids = JSON.parse(localStorage.getItem(GR_RECENT_KEY) || '[]') || [];
  } catch (e) {}
  if (!Array.isArray(ids)) ids = []; // Build 27 (F26-01): kaputter Eintrag → wie leer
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
/* Build 15 (L15-12): Ein Seitenaufbau fragt die Themen 5–10-mal ab (Startseite: Kern, Gemischt, Wiederholung …), jedes Mal
   über alle ≈ 1.600 Pakete – und grKern() merkt sich seine Auswahl am Thema, was ohne gleiche Themen-Objekte nie griff.
   Ergebnis deshalb für den laufenden Programmschritt merken (wie lernWoerter): gilt bis zum nächsten Task (setTimeout 0)
   und nur bei gleicher Paketliste. */
let grMemo = null;
function grTopics() {
  const list = contentList('grammar');
  const sig = list.length + '|' + (list[0]?.id || '') + '|' + (list[list.length - 1]?.id || '');
  if (grMemo && grMemo.sig === sig) return grMemo.v.slice();
  const v = grTopicsBauen(list);
  if (!grMemo) setTimeout(() => (grMemo = null), 0);
  grMemo = { sig, v };
  return v.slice();
}
function grTopicsBauen(list) {
  const map = new Map();
  for (const x of list) {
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
/* Build 14 (D14-08): Phase einer Übung, automatisch aus den Aufgabentypen (die anspruchsvollste Aufgabe zählt):
   E = erkennen (auswählen, zuordnen, richtig/falsch), B = bilden (Lücken, Tabelle, Ordnen),
   A = anwenden (Umformen, Fehler korrigieren, Lücken im zusammenhängenden Text), F = frei schreiben (offene Aufgabe mit längerer Musterlösung). */
const GR_PHASEN = { E: 'Erkennen', B: 'Bilden', A: 'Anwenden', F: 'Frei' };
const GR_PH_RANG = { E: 0, B: 1, A: 2, F: 3 };
/* Build 15 (Lehrkraft L15-05): „Frei“ nur für echtes freies Schreiben – Auftrag mit Umfang („80–110 parole“) oder ein
   Schreibanlass („Scrivi …“, „Racconta …“, „Immagina …“, Sprachmittlungsauftrag). Formanalyse, Umformen, Lücken als offene
   Antwort und Fragen zum Text sind „Anwenden“ (keine automatische Rückmeldung, aber kein freies Schreiben). */
const GR_FREI_UMFANG = /\b\d{2,3}\s*[–-]\s*\d{2,3}\s*(parole|Wörter)|(circa|etwa)\s*\d{2,3}\s*(parole|Wörter)|non più di \d{2,3} parole/i;
const GR_NICHT_FREI = /^(riscrivi|trasforma|analizza|completa|indica|individua|trova|ricostruisci|inserisci|ripristina|classifica|forma|unisci|rivolgi|cambia|adegua|rileggi|distingui|applicazione|elenca|spiega perché|spiega con parole|riassumi in tre|per ogni|che funzione|che tipo|a chi o a che)/i;
const GR_FREI_START = /^(scrivi|racconta|descrivi|presenta|presentati|immagina|inventa|organizzi|prepari|sei |un ragazzo|un amico|un[’']amica|pensa|guarda|che cosa (ti|fai|pensi|hai fatto|avrai|credevi|si fa)|quando esci|com[’']era|il tuo|e tu|fai un|confronta (te|la tua|due|le voci)|rispondi|dopo|continua|usa il testo|ieri|du |dein|eure|für |la tua amica|la scuola partner|una classe|il giornalino|il tuo amico)/i;
function grFrei(q) {
  const p = String(q.prompt || '').replace(/\s+/g, ' ').trim().replace(/^(Leggi[^.?!]*[.?!]\s*)+/i, '');
  if (GR_FREI_UMFANG.test(p)) return true;
  return !GR_NICHT_FREI.test(p) && GR_FREI_START.test(p);
}
function grQPhase(q) {
  if (q.type === 'open_answer') return (String(q.modelAnswer || '').split(/\s+/).filter(Boolean).length > 12 || (q.lines || 0) >= 5) && grFrei(q) ? 'F' : 'A';
  if (q.type === 'sentence_completion' || q.type === 'error_correction') return 'A';
  if (q.type === 'gap_fill' || q.type === 'note_fill') {
    const t = String(q.text || '');
    // zusammenhängender Text (kein Listenformat „… → [[g1]]“) mit einiger Länge = Anwenden im Kontext
    return t.length > 350 && !/→\s*\[\[/.test(t) && t.split('\n').filter(l => l.trim()).length < 6 ? 'A' : 'B';
  }
  if (q.type === 'table_fill' || q.type === 'ordering') return 'B';
  return 'E';
}
const GR_PH_CACHE = new WeakMap(); // nicht am Paket speichern (Pakete werden auch als JSON weitergegeben)
function grPhase(x) {
  if (!GR_PH_CACHE.has(x)) GR_PH_CACHE.set(x, (x.questions || []).map(grQPhase).reduce((a, b) => (GR_PH_RANG[b] > GR_PH_RANG[a] ? b : a), 'E'));
  return GR_PH_CACHE.get(x);
}
/* Build 14 (D14-16): Kern je Thema – etwa fünf Übungen in der Folge Erkennen → Bilden → Bilden → Anwenden → Frei,
   leichte zuerst. Themen mit höchstens sechs Übungen sind ganz Kern. Der Rest steht eingeklappt unter „Mehr Übung“. */
const GR_KERN_PLAN = ['E', 'B', 'B', 'A', 'F'];
const GR_NAH = { E: ['B', 'A', 'F'], B: ['E', 'A', 'F'], A: ['B', 'F', 'E'], F: ['A', 'B', 'E'] };
function grKern(t) {
  if (t._kern && t._kern.n === t.items.length) return t._kern.list;
  /* Build 16 (inhalt89): Übungen mit grammar.kern === false (mechanische Formanalyse, Stoff aus späteren Jahrgängen)
     stehen nie im Kern, nur unter „Mehr Übung“ – außer das Thema hätte sonst gar keine Übung. */
  const ohne = t.items.filter(x => x.grammar?.kern !== false);
  const items = ohne.length ? ohne : t.items;
  const lv = { leicht: 0, mittel: 1, schwer: 2 };
  let list;
  if (items.length <= 6) list = items.slice();
  else {
    const pick = [];
    for (const ph of GR_KERN_PLAN) {
      const pool = items.filter(x => !pick.includes(x));
      const best = [ph, ...GR_NAH[ph]].map(p => pool.filter(x => grPhase(x) === p)).find(l => l.length);
      if (best) pick.push(best.sort((a, b) => (ph === 'F' || ph === 'A' ? lv[b.grammar.difficulty] - lv[a.grammar.difficulty] : lv[a.grammar.difficulty] - lv[b.grammar.difficulty]) || (a.grammar.order ?? 0) - (b.grammar.order ?? 0))[0]);
    }
    list = pick;
  }
  list = list.sort((a, b) => GR_PH_RANG[grPhase(a)] - GR_PH_RANG[grPhase(b)] || lv[a.grammar.difficulty] - lv[b.grammar.difficulty] || (a.grammar.order ?? 0) - (b.grammar.order ?? 0));
  t._kern = { n: t.items.length, list };
  return list;
}
/* Build 14 (D14-06): grundlegendes (gA) und erhöhtes Niveau (eA) in Klasse 12/13. eA-Stoff erkennt man am Lehrplanbezug „(eA)“
   bzw. „eA 1.2“ (Thema oder Übung). Bei gA überspringen „Als Nächstes“ und „Wiederholen“ eA-Stoff; erreichbar bleibt er. */
const grEA = x => /\beA\b/.test((x && (x.curriculum || x.catalog?.curriculum)) || '');
const grTopicEA = t => grEA(t) || (t.items.length > 0 && t.items.every(x => grEA(x)));
const grEAchip = () => '<span class="gr-ea" title="Nur für das erhöhte Niveau (eA) prüfungsrelevant">nur eA</span>';
/* Build 24 (L23-12): Niveau aus catalog.niveau (gA, eA, beide) für Lehrkräfte sichtbar: „gA“, „eA“, „gA + eA“. */
const GR_NIVEAU = { gA: ['gA', 'Grundlegendes Anforderungsniveau'], eA: ['eA', 'Erhöhtes Anforderungsniveau'], beide: ['gA + eA', 'Für beide Anforderungsniveaus'] };
const grNiveauChip = x => (GR_NIVEAU[x?.catalog?.niveau] ? `<span class="gr-niveau" title="${GR_NIVEAU[x.catalog.niveau][1]}">${GR_NIVEAU[x.catalog.niveau][0]}</span> ` : '');
const grSkipEA = () => typeof abiNiveau === 'function' && abiNiveau() === 'gA';
const grPhChip = x => `<span class="gr-phase ph-${grPhase(x)}">${GR_PHASEN[grPhase(x)]}</span>`;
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
  // Build 16: dazu Schreiben (Teil B) und Kolloquium; der Titel nennt nur, was es in diesem Lernjahr gibt
  const abi = q || GR_STATE.band < 3 ? [] : shown.filter(t => ABI_THEMA.test(t.id)).sort((a, b) => abiRang(a.id) - abiRang(b.id));
  if (abi.length) units.push({ key: 'Abitur-Training: ' + [...new Set(abi.map(t => (typeof abiName === 'function' ? abiName(t.id) : ABI_TEILE[abiTeil(t.id)])))].join(' · ').replace(/ (·|B\))/g, '\u00a0$1'), topics: abi, abi: true }); // Build 42 (L41-20): kein Punkt und kein „B)“ am Zeilenanfang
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
    // Build 14 (D14-16): Lernende sehen den Kern („2 von 5 im Kern“) statt „0 von 21“; ist er geschafft, das ganze Thema
    const kern = lvl === 'alle' && !t.twins ? grKern(t) : null;
    const kd = kern ? grDone(kern) : 0;
    const stand = !kern || kern.length === items.length ? `${grBar(items.length, done)}<span class="gr-state">${done} von ${items.length} geübt</span>` : kd < kern.length ? `${grBar(kern.length, kd)}<span class="gr-state">${kd} von ${kern.length} im Kern</span>` : `${grBar(items.length, done)}<span class="gr-state">Kern geschafft · ${done} von ${items.length}</span>`;
    // Build 24 (S23-15): Oberzeile weglassen, wenn sie nur die Abschnittsüberschrift wiederholt
    const secT = !q && sec === t.unit ? '' : sec;
    return `<button class="gr-topic" data-gr-topic="${esc(t.id)}">${secT || grTopicEA(t) ? `<span class="gr-sec">${esc(secT)}${grTopicEA(t) ? (secT ? ' ' : '') + grEAchip() : ''}</span>` : ''}<b>${esc(t.title)}</b>${isTeacher() || lvl !== 'alle' || !kern /* Build 15 (L15-24): Lernende sehen nur den Kern-Stand */ ? `<span class="gr-counts">${counts.map(([l, n, k]) => `<span class="gr-level gr-${k}">${n} ${l}</span>`).join('')}</span>` : ''}${isTeacher() ? `<span class="gr-state">${plural(items.length, 'Übung', 'Übungen')}</span>` : stand}</button>`;
  };
  const bandSeg = `<div class="ws-seg gr-band" role="tablist" aria-label="Lernjahr">${[1, 2, 3, 4, 5, 0].filter(b => bands.includes(b) || b === 1).map(b => `<button role="tab" aria-selected="${GR_STATE.band === b}" data-gr-band="${b}">${b ? grYearName(b) : 'Weitere'}${b ? `<small class="band-grade">${grYearGrade(b)}</small>` : ''}</button>`).join('')}</div>`;
  const lvlChips = `<div class="chip-row gr-filter" role="group" aria-label="Stufe">${[['alle', 'Alle Stufen'], ...GR_LEVELS].map(([k, l]) => `<button class="chip" data-gr-level="${k}" aria-pressed="${lvl === k}">${l}</button>`).join('')}</div>`;
  // Build 24 (S23-04): Die Lehrplanthemen stehen am Ende der langen Liste (iPhone: rund 12 Bildschirme). Eine kleine Sprungmarke
  // oben führt hin; ihr Platz in der Liste bleibt, bis die Inhaberin entscheidet.
  let extraN = 0;
  const body = units.length
    ? units
        .map(u => {
          const cards = u.topics.map(card).join('');
          if (!cards) return '';
          const extra = !q && typeof EXTRA_LP !== 'undefined' && EXTRA_LP.test(u.key);
          if (extra) extraN = u.topics.filter(card).length;
          return `<section class="gr-unit${u.abi ? ' gr-abi' : ''}"${extra ? ' id="gr-extra-lp" tabindex="-1"' : ''}>${sectionHead('', u.key)}<div class="gr-topics">${cards}</div></section>`;
        })
        .join('') || '<p class="muted">In dieser Stufe gibt es hier noch keine Übungen.</p>'
    : `<p class="muted">${GR_STATE.band === 2 || GR_STATE.band === 3 ? 'Für dieses Lernjahr kommen die Grammatikübungen als Nächstes. Verben und Zahlen kannst du schon üben.' : 'Noch keine Übungen.'}</p>`;
  $('main').innerHTML = `<div class="page gr-page">
    <header class="page-head place-head"><h1>Grammatik</h1><p>${isTeacher() ? 'Wähle Lernjahr und Thema.' : 'Wähle dein Lernjahr und ein Thema. Fang mit „einfach“ an.'}</p></header>
    ${grTrainers()}
    ${q || !isTeacher() || typeof pruefOffenHTML !== 'function' ? '' : pruefOffenHTML()}
    ${q || isTeacher() ? '' : ggKarteHTML(ggAngebot(), 'gr-gg')}
    <label class="searchbox gr-search"><span class="sr-only">Grammatik durchsuchen</span><input id="gr-search" type="search" placeholder="Thema suchen" value="${esc(GR_STATE.query || '')}" autocomplete="off"></label>
    ${q ? `<p class="small muted"><span>${plural(shown.length, 'Thema gefunden', 'Themen gefunden')}, in allen Lernjahren.</span> <button class="quiet" data-gr-clear>Suche löschen</button></p>` : bandSeg}${lvlChips}
    ${extraN ? `<p class="gr-sprung"><a href="#gr-extra-lp" data-gr-sprung>Weitere Lehrplanthemen (${extraN})</a></p>` : ''}
    ${body}
  </div>`;
  grBandMitte();
}
/* Build 42 (L41-11): Am Handy ist die Reihe der Lernjahre breiter als der Bildschirm – das gewählte steht in der Mitte
   (nur waagrecht, ohne Bewegung). .hat-links blendet auch den linken Rand aus. */
function grBandMitte() {
  const band = document.querySelector('.gr-band');
  const on = band?.querySelector('[aria-selected="true"]');
  if (!on || band.scrollWidth <= band.clientWidth) return;
  const rand = () => band.classList.toggle('hat-links', band.scrollLeft > 4);
  band.addEventListener('scroll', rand, { passive: true });
  band.scrollLeft += on.getBoundingClientRect().left + on.offsetWidth / 2 - (band.getBoundingClientRect().left + band.clientWidth / 2);
  rand();
}

/* Was erwartet mich? Die Aufgabenarten einer Übung (höchstens zwei genannt) statt der bloßen Zahl „1 Aufgabe“. */
function grFormats(x) {
  const kinds = [...new Set(x.questions.map(q => LISTENING_FORMAT_LABELS[q.type] || q.type))];
  return kinds.slice(0, 2).join(' + ') + (kinds.length > 2 ? ' …' : '');
}
/* Build 27 (D26-15): Überzeile höchstens zwei Teile – Klasse und Lektion („Kl. 8 · La città“); die Stufe
   („Per cominciare“) steht als Chip unter dem Titel. */
function grEyebrow(t, tw) {
  const unit = String(t.unit || '').split(' · ').pop();
  if (!t.band) return [t.series, unit].filter(Boolean).join(' · ');
  const kl = grYear(t.band) === 5 ? (tw ? grYearName(t.band) : 'Kl. 12/13') : 'Kl. ' + (t.band + 7);
  return [kl, unit].filter(Boolean).join(' · ');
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
    // Build 42 (L41-05): nur offene Aufgaben (Teil B, Kolloquium) haben keine Punkte – „Geschrieben“ statt „0 von 0 richtig“
    const state = st.done && !st.progress.lastResult.total ? 'Geschrieben' : st.done ? `${st.progress.lastResult.correct} von ${st.progress.lastResult.total} richtig` : st.answered ? 'Angefangen' : 'Noch nicht geübt';
    return `<li class="gr-ex ${st.done ? 'is-done' : ''}"><button class="gr-ex-text" data-lesson="${esc(x.id)}"><b>${typeof titelAmbito === 'function' ? titelAmbito(x.title) : esc(x.title)}</b><small>${teacher ? grPhChip(x) + ' ' + grNiveauChip(x) : ''}${grEA(x) && !grTopicEA(t) && !(teacher && grNiveauChip(x)) ? grEAchip() + ' ' : ''}${esc(grFormats(x))} · ${esc(teacher ? GRAMMAR_LEVELS[x.grammar.difficulty] || '' : state)}${teacher && typeof wsSize === 'function' ? ` · <span class="ws-size">${wsSize(x)}</span>` : ''}${teacher && x.reading?.origin === 'own' ? ' · <span class="text-herkunft">Übungstext (eigener Text)</span>' : ''}</small></button><span class="gr-ex-actions">${teacher && typeof wsButton === 'function' ? wsButton(x.id) : ''}${teacher && typeof liveEditButton === 'function' ? liveEditButton(x.id, 'quiet') : ''}${teacher && editorState.items.some(i => edId(i) === x.id) ? `<button class="quiet" data-ed-edit="${esc(x.id)}">Bearbeiten</button>` : ''}${teacher ? '' : `<button class="button ${st.done ? 'secondary' : 'primary'}" data-lesson="${esc(x.id)}">${st.done ? 'Noch einmal' : 'Üben'}</button>`}</span></li>`;
  };
  // Build 14 (D14-16/-08): Kern (Erkennen → Bilden → Anwenden → Frei) oben, der Rest eingeklappt nach Stufen.
  // Lehrkräfte sehen „Mehr Übung“ offen (Planung) und an jeder Übung die Phase.
  const kern = grKern(t);
  const rest = t.items.filter(x => !kern.includes(x));
  const levels = GR_LEVELS.map(([k, l]) => {
    const items = rest.filter(x => x.grammar.difficulty === k);
    return items.length ? `<section class="gr-lvl"><h2><span class="gr-level gr-${k}">${l}</span></h2><ol class="gr-list">${items.map(row).join('')}</ol></section>` : '';
  }).join('');
  const kd = grDone(kern);
  // Build 15 (Lehrkraft L15-05/L15-21): die Unterzeile nennt nur Phasen, die der Kern wirklich hat
  const phs = new Set(kern.map(grPhase));
  const echt = phs.has('E') && phs.has('B') && phs.has('A');
  const kernInfo = !echt ? '' : `<p class="small muted gr-kern-info">${phs.has('F') ? (rest.length ? (teacher ? 'Eine Stundenfolge: erkennen, bilden, anwenden, frei schreiben.' : 'Diese Übungen zeigen dir das ganze Thema: erkennen, bilden, anwenden, frei schreiben.') : 'Erkennen, bilden, anwenden, frei schreiben.') : rest.length ? (teacher ? 'Eine Stundenfolge: erkennen, bilden, anwenden.' : 'Diese Übungen zeigen dir das ganze Thema: erkennen, bilden, anwenden.') : 'Erkennen, bilden, anwenden.'}</p>`;
  const kernHTML = `<section class="gr-kern" aria-labelledby="gr-kern-h"><div class="gr-kern-kopf"><h2 id="gr-kern-h">${rest.length ? 'Kern' : 'Übungen'}</h2><span class="gr-kern-stand">${teacher ? plural(kern.length, 'Übung', 'Übungen') : kd >= kern.length ? 'Geschafft' : `${kd} von ${kern.length}`}</span>${teacher && typeof wsToggle === 'function' && !EMBED ? `<button class="quiet gr-kern-mappe" data-gr-kern-mappe="${esc(t.id)}">Alle in die Mappe</button>` : ''}</div>${kernInfo}<ol class="gr-list">${kern.map(row).join('')}</ol></section>`;
  const mehrHTML = rest.length ? `<details class="gr-mehr"${teacher ? ' open' : ''}><summary><span class="gr-mehr-pfeil" aria-hidden="true">›</span><b>Mehr Übung</b> <span class="gr-mehr-n">${plural(rest.length, 'weitere Übung', 'weitere Übungen')}</span></summary>${levels}</details>` : '';
  // Build 14 (D14-02): Formen-Training – Konjugationslisten ohne Text; der Verbtrainer übt dasselbe gezielter
  const formen = /-formen$/.test(t.id) ? '<p class="gr-formen" role="note"><b>Formen-Training.</b> <span>Hier übst du Formen ohne Text. Gezielter geht das im Verbtrainer.</span> <button class="quiet" data-nav="verben">Zum Verbtrainer</button></p>' : '';
  $('main').innerHTML = `<div class="page gr-page">
    <button class="quiet back-link" data-gr-home>Grammatik</button>
    <header class="page-head"><div class="eyebrow">${esc(grEyebrow(t, tw))}</div><h1 lang="${esc(t.lang || 'it')}">${esc(t.title)}</h1>${t.section ? `<p class="gr-stufe-zeile"><span class="chip-plain">${esc(t.section)}</span></p>` : ''}${grTopicEA(t) ? `<p class="gr-ea-zeile">${grEAchip()} <span>Prüfungsstoff nur auf erhöhtem Niveau.</span></p>` : ''}${teacher && t.curriculum ? `<p class="small muted gr-lp"><b>Lehrplan:</b> ${esc(t.curriculum)}</p>` : ''}</header>
    ${twinSeg}
    ${t.rule ? `<section class="rule-card is-page"><div class="eyebrow">Merkkasten</div>${ruleBodyHTML(t.rule, t.ruleHelp, t.lang)}</section>` : '<p class="gr-norule" role="note"><b>Ohne Merkkasten.</b> <span>Hier wendest du an, was du schon kennst. Die Regeln stehen bei den einzelnen Grammatikthemen.</span></p>'}
    ${teacher ? '<p class="small muted gr-teach-hint">Übung antippen zum Ansehen. „Mit Klasse teilen“ und „Beamer-Ansicht“ stehen in der geöffneten Übung.</p>' : ''}
    ${formen}
    ${kernHTML}
    ${mehrHTML}
    ${grPassendWoerter(t)}
  </div>`;
}

function grammarPage() {
  if (GR_STATE.topic) grTopicPage();
  else grOverview();
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-gr-topic],[data-gr-home],[data-gr-band],[data-gr-level]');
  if (!b) return;
  if (b.dataset.grTopic) return grGo(b.dataset.grTopic === GG_ID ? null : b.dataset.grTopic); // Build 14: Gemischt hat keine Themenseite
  if (b.hasAttribute('data-gr-home')) return grGo(null);
  if (b.dataset.grBand) GR_STATE.band = Number(b.dataset.grBand);
  if (b.dataset.grLevel) GR_STATE.level = b.dataset.grLevel;
  grSave();
  grammarPage();
});
/* Die Startseite nennt Grammatikthemen; beim ersten Aufbau war dieses Skript noch nicht geladen. */
addEventListener('DOMContentLoaded', () => {
  if (view === 'start' && !session) render();
  // Build 42 (L41-06): dasselbe gilt für eine neu geladene, schon korrigierte Übung – „Nächste Übung“ kennt erst dieses Skript
  else if (view === 'hoeruebung' && !session && currentLesson()?.kind === 'grammar' && document.querySelector('.result-banner')) renderListening();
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

/* ---------- Build 14 (D14-07): „Gemischt wiederholen“ – Grammatik verteilt und verschachtelt ----------
   Eine kurze Runde (8–10 Aufgaben) aus Übungen, die du in deinem Lernjahr schon gemacht hast (nicht heute), aus
   mindestens zwei Themen im Wechsel. Genommen werden nur Einheiten, die ohne Lesetext funktionieren: ein Satz mit einer
   Lücke, eine Umformung, eine Auswahlfrage. Das Thema steht erst nach dem Prüfen in der Erklärung (man muss die Regel
   selbst erkennen; Verschachteln hilft bei ähnlichen Regeln, EMPIRIE 1.3). Höchstens eine Runde am Tag.
   Gespeichert: daje-gr-gemischt-v1 = { d: Tag, band, refs: [[Paket, Frage, Teil]] } – die Runde wird daraus neu gebaut,
   der Lernstand liegt wie bei jeder Übung unter der ID „gr-gemischt“. */
const GG_ID = 'gr-gemischt';
const GG_KEY = 'daje-gr-gemischt-v1';
const GG_MAX = 9;
function ggLesen() {
  try {
    return JSON.parse(localStorage.getItem(GG_KEY) || 'null');
  } catch {
    return null;
  }
}
/* Einheiten einer Übung: [Frage-ID, Teil-ID oder ''] */
function ggEinheiten(x) {
  const out = [];
  if (x.reading?.text) return out; // Fragen zum Lesetext brauchen den Text
  for (const q of x.questions) {
    if ((q.type === 'single_choice' || q.type === 'true_false') && !q.evidence) out.push([q.id, '']);
    else if (q.type === 'sentence_completion') q.items.forEach(it => out.push([q.id, it.id]));
    else if (['gap_fill', 'gap_choice', 'error_correction'].includes(q.type) && !q.wordBank)
      String(q.text || '')
        .split('\n')
        .forEach(l => {
          const m = l.match(/\[\[([^\]]+)\]\]/g) || [];
          if (m.length === 1 && l.replace(/\[\[[^\]]+\]\]/, '').trim().length >= 12 && l.length <= 180) out.push([q.id, m[0].slice(2, -2)]);
        });
  }
  return out;
}
/* Einheit → eigene kleine Frage */
function ggFrage(x, ref, n) {
  const q = x.questions.find(z => z.id === ref[1]);
  if (!q) return null;
  const thema = x.grammar?.topicTitle || '';
  const erkl = [q.explanation, thema ? 'Tema: ' + thema : ''].filter(Boolean).join(' · ');
  const base = { id: 'q' + n, prompt: q.prompt, ...(q.promptHelp ? { promptHelp: q.promptHelp } : {}), ...(erkl ? { explanation: erkl } : {}), ...(q.explanationHelp ? { explanationHelp: q.explanationHelp } : {}) };
  if (!ref[2]) return { ...JSON.parse(JSON.stringify(q)), ...base };
  if (q.type === 'sentence_completion') {
    const it = q.items.find(z => z.id === ref[2]);
    return it ? { ...base, type: q.type, items: [{ ...JSON.parse(JSON.stringify(it)), id: 's1' }] } : null;
  }
  const line = String(q.text || '').split('\n').find(l => l.includes('[[' + ref[2] + ']]'));
  const list = q.type === 'error_correction' ? q.errors : q.gaps;
  const g = list?.find(z => z.id === ref[2]);
  if (!line || !g) return null;
  const neu = { ...JSON.parse(JSON.stringify(g)), id: 'g1' };
  return { ...base, type: q.type, text: line.replace('[[' + ref[2] + ']]', '[[g1]]').replace(/^\s*\d+[.)]\s*/, ''), [q.type === 'error_correction' ? 'errors' : 'gaps']: [neu] };
}
function ggPaket(st) {
  if (!st || !Array.isArray(st.refs)) return null;
  const qs = [];
  for (const r of st.refs) {
    const x = findTaskOrig(r[0]);
    const f = x && ggFrage(x, r, qs.length + 1);
    if (f) qs.push(f);
  }
  if (!qs.length) return null;
  const p = {
    format: 'theis-learning-package', schemaVersion: '1.2', kind: 'grammar', id: GG_ID, title: 'Gemischt wiederholen', language: 'it', level: 'A2',
    description: 'Aufgaben aus Themen, die du schon geübt hast. Welches Thema es war, steht nach dem Prüfen in der Erklärung.', topics: ['Gemischt wiederholen', 'Grammatik'],
    sources: [{ kind: 'own', citation: 'Zusammengestellt aus den Grammatikübungen von daje, die du schon gemacht hast.', rights: 'own' }],
    estimatedMinutes: Math.max(3, Math.round(qs.length * 0.7)),
    catalog: { origin: 'own', grade: (st.band || 1) + 7, foreignLanguageNo: 3, cefr: 'A2', tags: ['grammatik'], textbook: { series: 'Corso daje', volume: String(st.band || 1), unit: 'Gemischt' } },
    grammar: { topic: GG_ID, topicTitle: 'Gemischt wiederholen', difficulty: 'mittel', origin: 'own', order: 0 },
    questions: qs
  };
  const v = TheisContent.validatePackage(p);
  return v.ok ? v.value : null;
}
let ggCache = { k: '', x: null };
function ggAktuell() {
  const st = ggLesen();
  const k = JSON.stringify(st);
  if (ggCache.k !== k) ggCache = { k, x: ggPaket(st) };
  return ggCache.x;
}
const findTaskOrig = window.findTask;
window.findTask = id => (id === GG_ID ? ggAktuell() : findTaskOrig(id));
/* Neue Runde zusammenstellen: schon geübte Übungen des Lernjahrs (nicht von heute), je Thema höchstens drei Einheiten,
   Themen im Wechsel. Ergebnis: Zahl der Aufgaben und Themen, oder null, wenn es zu wenig gibt. */
function ggPlan(band) {
  const L = portalProfile().listening || {};
  const heute = nowDate();
  const ohneEA = grSkipEA();
  const themen = [];
  const vorHeute = x => L[x.id]?.lastResult?.total && dateKey(new Date(L[x.id].lastResult.at)) < heute;
  for (const t of grTopics().filter(t => grYear(t.band) === grYear(band) && !/(?:^|-)(sprachmittlung|scrittura|leseverstehen|kolloquium|formen)$/.test(t.id) && !(ohneEA && grTopicEA(t)))) {
    const geuebt = t.items.filter(x => vorHeute(x) && !(ohneEA && grEA(x)));
    const ein = geuebt.flatMap(x => ggEinheiten(x).map(e => [x.id, ...e]));
    // Build 15 (L15-04): verschachteln erst nach der Grundsicherung – je Thema mindestens zwei Kern-Übungen geübt
    if (ein.length && grKern(t).filter(vorHeute).length >= 2) themen.push({ t, ein });
  }
  if (themen.length < 2) return null;
  // Zufall, aber am selben Tag gleich (gleiche Runde nach Neuladen)
  let s = [...heute].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const rnd = () => ((s = (s * 1103515245 + 12345) >>> 0) / 2 ** 32);
  const mischen = a => a.map(v => [rnd(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  const auswahl = mischen(themen).slice(0, 4).map(z => ({ ...z, ein: mischen(z.ein).slice(0, 3) }));
  const refs = [];
  for (let i = 0; refs.length < GG_MAX && auswahl.some(z => z.ein[i]); i++) auswahl.forEach(z => z.ein[i] && refs.length < GG_MAX && refs.push(z.ein[i]));
  if (refs.length < 6) return null;
  return { refs, themen: auswahl.length };
}
/* Für Startseite und Grammatik: Karte zeigen? Heute schon fertig → nein; heute angefangen → weitermachen. */
function ggAngebot() {
  if (typeof isTeacher === 'function' && isTeacher()) return null;
  if (lernSprache() !== 'it') return null;
  const band = GR_STATE.band || 1;
  const st = ggLesen();
  const L = portalProfile().listening || {};
  if (st && st.d === nowDate()) {
    const x = ggAktuell();
    if (!x) return null;
    // Build 15 (L15-03): angefangen → dieselbe eine Karte mit Stand („Angefangen · 3 von 6“), keine zweite Karte
    const beantwortet = x.questions.filter(q => String(L[GG_ID]?.answers?.[q.id] || '').replace(/[{}"\s]/g, '')).length;
    return L[GG_ID]?.lastResult ? null : { n: x.questions.length, themen: st.themen || 2, weiter: beantwortet > 0, beantwortet };
  }
  const plan = ggPlan(band);
  return plan ? { n: plan.refs.length, themen: plan.themen, weiter: false } : null;
}
function ggStart() {
  const band = GR_STATE.band || 1;
  let st = ggLesen();
  if (!st || st.d !== nowDate()) {
    const plan = ggPlan(band);
    if (!plan) return toast('Für eine gemischte Runde brauchst du geübte Übungen aus mindestens zwei Themen.');
    st = { d: nowDate(), band, refs: plan.refs, themen: plan.themen };
    try {
      localStorage.setItem(GG_KEY, JSON.stringify(st));
    } catch {}
    // alte Runde vergessen: Antworten und Ergebnis gehören zur neuen Zusammenstellung
    const p = portalProfile();
    if (p.listening?.[GG_ID]) {
      delete p.listening[GG_ID];
      if (typeof persistPortal === 'function') persistPortal();
    }
  }
  openListening(GG_ID);
}
const ggKarteHTML = (a, cls = 'next-card') =>
  a ? `<button class="${cls} gg-karte is-review" data-gg-start><span class="eyebrow">${a.weiter ? `Angefangen · ${a.beantwortet} von ${a.n}` : 'Wiederholen'}</span><b>Gemischt wiederholen</b><small>${a.n} Aufgaben aus ${a.themen} Themen, die du schon geübt hast</small></button>` : '';
document.addEventListener('click', e => {
  if (e.target.closest('[data-gg-start]')) ggStart();
});
/* Build 14 (D14-08): Kern als Stundenfolge in die Unterrichtsmappe (nur fehlende Übungen, Reihenfolge des Kerns) */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-gr-kern-mappe]');
  if (!b || typeof wsDraft === 'undefined') return;
  const t = grTopics().find(z => z.id === b.dataset.grKernMappe);
  if (!t) return;
  const neu = grKern(t).map(x => x.id).filter(id => !wsAll().includes(id));
  if (!neu.length) return toast('Der Kern liegt schon in der Mappe.');
  if (wsAll().length + neu.length > 40) return toast('Höchstens 40 Übungen pro Mappe.');
  wsDraft.sheets[wsDraft.sheets.length - 1].push(...neu);
  wsAutoTitle();
  wsSave();
  wsRefresh();
  document.body.classList.remove('tb-min'); // Build 31 (R30-02): Zähler am Reiter „Mehr“ sichtbar, „Öffnen“ in der Meldung
  toast(neu.length === 1 ? '1 Übung in die Unterrichtsmappe gelegt.' : neu.length + ' Übungen in die Unterrichtsmappe gelegt.', { label: 'Öffnen', attr: 'data-ws-open' });
});

/* Build 24 (S23-04): Sprungmarke zu „Extra · Lehrplanthemen“ (ohne die Adresse zu ändern) */
document.addEventListener('click', e => {
  const a = e.target.closest?.('[data-gr-sprung]');
  if (!a) return;
  e.preventDefault();
  const z = document.getElementById('gr-extra-lp');
  if (!z) return;
  z.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  z.focus({ preventScroll: true });
});

/* Build 24 (S23-16): Themenwortschatz und Redemittel der Oberstufe auf der Themenseite verlinken (vorher nur über
   Wortschatz → Themenlisten erreichbar). Zuordnung nach den Lesetexten bzw. dem Zweck der Liste (Beschreibung der Liste). */
const GR_WORTLISTEN = {
  'it11-societa': ['it-glossario-legalita'],
  'it11-citta': ['it-glossario-citta'],
  'it11-made-italy': ['it-glossario-lavoro'],
  'it11-sprachmittlung': ['it-redemittel-mediazione'],
  'it12-sprachmittlung': ['it-redemittel-mediazione'],
  'it13-sprachmittlung': ['it-redemittel-mediazione'],
  'it11-lettura': ['it-redemittel-riassunto'],
  'it12-scrittura': ['it-redemittel-analisi', 'it-redemittel-operatori'],
  'it13-scrittura': ['it-redemittel-analisi', 'it-redemittel-operatori'],
  'it12-argomentare': ['it-redemittel-discussione'],
  'it13-argomentare': ['it-redemittel-discussione'],
  'it13-kolloquium': ['it-redemittel-referat', 'it-redemittel-grafico']
};
function grPassendWoerter(t) {
  const alle = GR_WORTLISTEN[t.id] ? contentList('vocabulary') : [];
  const ls = (GR_WORTLISTEN[t.id] || []).map(id => alle.find(x => x.id === id)).filter(Boolean);
  if (!ls.length) return '';
  return `<section class="tool-card gr-woerter"><div class="eyebrow">Passend dazu</div><h3>${ls.every(x => /^Redemittel/.test(x.title)) ? 'Redemittel zu diesem Thema' : 'Wörter zu diesem Thema'}</h3><div class="gr-woerter-knoepfe">${ls
    .map(x => `<button class="button secondary" data-vocab-set="${esc(x.id)}">${esc(x.title.replace(/^(Themenwortschatz|Redemittel) · /, ''))} · ${x.entries.length}</button>`)
    .join('')}</div></section>`;
}
