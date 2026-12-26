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
    // Build 10 (L9): Merkkästen in der Mappe standardmäßig aus; eine eigene Wahl der Lehrkraft (ruleSet) bleibt.
    if (x && Array.isArray(x.sheets) && x.sheets.every(Array.isArray)) return { title: '', ...x, rule: x.ruleSet ? !!x.rule : false };
  } catch (e) {}
  return { title: '', sheets: [[]], rule: false };
})();
const WS_T = {
  it: ['Scheda di lavoro', 'Soluzioni', 'Foglio', 'Ascolta', 'Regola'],
  en: ['Worksheet', 'Answer key', 'Sheet', 'Listen', 'Rule'],
  fr: ['Fiche de travail', 'Corrigé', 'Feuille', 'Écoute', 'Règle'],
  es: ['Ficha de trabajo', 'Soluciones', 'Hoja', 'Escucha', 'Regla'],
  de: ['Arbeitsblatt', 'Lösungsblatt', 'Blatt', 'Hören', 'Merkkasten']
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

/* ---------- Build 10 (L1): frühere Mappen ----------
   Beim Start einer Sitzung, beim Drucken, beim Leeren und bei „Neue Mappe beginnen“ wird die Mappe als Stand gesichert
   (neuer Schlüssel, höchstens 10, gleiche Stände nur einmal). Aus „Frühere Mappen“ lässt sie sich wiederherstellen;
   die gerade offene Mappe wird dabei ebenfalls gesichert. So geht keine Zusammenstellung verloren. */
const WS_OLD_KEY = 'daje-mappen-frueher-v1';
const wsOld = () => (read(WS_OLD_KEY, []) || []).filter(m => m && Array.isArray(m.sheets) && m.sheets.every(Array.isArray));
const wsSig = m => JSON.stringify([m.title || '', m.sheets.flat()]);
function wsArchive(why) {
  if (!wsAll().length) return;
  const list = wsOld().filter(m => wsSig(m) !== wsSig(wsDraft));
  list.unshift({ title: wsDraft.title || '', used: wsDraft.used?.title || '', sheets: JSON.parse(JSON.stringify(wsDraft.sheets)), at: new Date().toISOString(), why });
  save(WS_OLD_KEY, list.slice(0, 10));
}
// Klasse(n) der Grammatikübungen: „Kl. 8“, „Kl. 8 + Kl. 10“ (Hörübungen ohne Lernjahr zählen nicht)
function wsKl(ids) {
  const ys = [...new Set(ids.map(id => findTask(id)).filter(x => x && x.kind === 'grammar' && typeof grBand === 'function' && grBand(x)).map(x => grYear(grBand(x))))].sort((a, b) => a - b);
  return ys.map(b => (b >= 5 ? 'Kl. 12/13' : 'Kl. ' + (b + 7))).join(' + ');
}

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
  wsAutoTitle();
  wsSave();
  if (at >= 0) return toast('Aus der Unterrichtsmappe genommen.');
  wsGesammelt();
}
/* Build 31 (R30-02): Beim Sammeln auf Telefon/iPad hoch war die Mappe nicht in Sicht (Tab-Leiste eingeklappt, Meldung
   ohne Zahl). Jetzt: Meldung mit Zahl und „Öffnen“ (1 Tap zur Mappe), die Tab-Leiste kommt zurück und zeigt den Zähler. */
function wsGesammelt() {
  document.body.classList.remove('tb-min');
  const n = wsAll().length;
  const offen = $('ws-dialog')?.open;
  toast(n === 1 ? 'In der Mappe · 1 Übung' : `In der Mappe · ${n} Übungen`, offen ? null : { label: 'Öffnen', attr: 'data-ws-open' });
}
/* Build 12 (L12): Titel aus dem Thema vorbelegen („passato prossimo con essere“, bei mehreren „Wiederholung: A, B“),
   solange die Lehrkraft keinen eigenen eingegeben hat (autoTitle). PDF-Name und Sitzung sind so später unterscheidbar. */
function wsAutoTitle() {
  if (wsDraft.title && !wsDraft.autoTitle) return;
  const names = [...new Set(wsKnown().map(findTask).map(x => (x.kind === 'grammar' ? x.grammar.topicTitle : x.title)).filter(Boolean))];
  // Build 24 (L23-17): Abitur-Formate (Teil B, Sprachmittlung, Leseverstehen, Kolloquium, ab Kl. 11) sind keine Wiederholung
  const xs = wsKnown().map(findTask).filter(Boolean);
  const abi = x => +x.catalog?.grade >= 11 && (x.catalog?.tags || []).some(t => ['scrittura', 'sprachmittlung', 'leseverstehen', 'kolloquium'].includes(t));
  const pre = xs.some(abi) && xs.every(x => abi(x) || (x.kind === 'listening' && /^[BC]/.test(x.level || ''))) ? 'Abitur-Training: ' : 'Wiederholung: ';
  wsDraft.title = !names.length ? '' : names.length === 1 ? names[0] : pre + names.slice(0, 2).join(', ') + (names.length > 2 ? ' …' : ''); // Build 29 (D28-09): höchstens zwei Themen
  wsDraft.autoTitle = !!wsDraft.title;
}
/* Build 29 (D28-02, Stopp): Auf dem Handy zeigt die Fußleiste der Mappe nur die Hauptaktion „Arbeitsblatt (PDF)“ (ganze Breite)
   und „Mit Klasse teilen“; Lösungsblatt, „+ Neues Blatt“ und „Alles leeren“ liegen im „…“-Menü. Am Computer unverändert. */
const wsHandy = () => matchMedia('(max-width: 699px)').matches;
function wsBar(n) {
  const neu = '<button class="button secondary" data-ws-new>+ Neues Blatt</button>';
  if (!n) return `<div class="ws-bar">${neu}</div>`;
  const leeren = '<button class="quiet danger" data-ws-clear>Alles leeren</button>';
  const teilen = wsDraft.sheets.filter(x => x.some(id => findTask(id))).length > 1 && wsStufen() > 1 ? '<button class="button secondary" data-ws-alle-stufen>Mit Klasse teilen</button>' : '<button class="button secondary" data-ws-link>Mit Klasse teilen</button>';
  const loesung = '<button class="button secondary" data-ws-print="1">Lösungsblatt</button>';
  const blatt = '<button class="button primary" data-ws-print="0">Arbeitsblatt (PDF)</button>';
  // Build 39 · Nacharbeit (D36-14): links Aufräumen, rechts die Aktionen als Gruppe mit der Hauptaktion ganz rechts.
  // Reicht die Breite nicht, rückt die Gruppe als Ganzes (rechtsbündig) in die zweite Zeile – nie die Hauptaktion allein.
  if (!wsHandy()) return `<div class="ws-bar">${leeren}${neu}<span class="ws-bar-akt">${teilen}${loesung}${blatt}</span></div>`;
  return `<div class="ws-bar is-kompakt">${blatt}${teilen}<details class="ws-mehr"><summary class="button secondary" aria-label="Weitere Aktionen">…</summary><div class="ws-mehr-menu">${loesung}${neu}${leeren}</div></details></div>`;
}
function wsRefresh() {
  document.querySelectorAll('[data-ws-add]').forEach(b => {
    const on = wsAll().includes(b.dataset.wsAdd);
    b.setAttribute('aria-pressed', String(on));
    b.textContent = on ? 'In der Mappe ✓' : 'In die Mappe';
  });
  let pill = $('ws-pill');
  const n = wsKnown().length;
  // Build 29 (D28-03): kein schwebender Knopf mehr über dem Inhalt. Computer (Kopfzeile mit Aktionen): „Mappe n“ oben rechts;
  // Handy und iPad hochkant (Tab-Leiste): Zähler am Reiter „Mehr“ und „Mappe“ als erster Eintrag im Mehr-Blatt.
  const more = document.querySelector('.tabbar [data-sheet="more"]');
  const grid = document.querySelector('#more-sheet .sheet-grid');
  let inSheet = grid?.querySelector('[data-ws-open]');
  if (!isTeacher() || !n || EMBED) {
    more?.querySelector('.tab-zahl')?.remove();
    more?.removeAttribute('aria-label');
    inSheet?.remove();
    return pill?.remove();
  }
  const label = 'Unterrichtsmappe öffnen: ' + plural(n, 'Übung', 'Übungen');
  const top = document.querySelector('.topbar .top-actions');
  if (!pill) {
    pill = document.createElement('button');
    pill.id = 'ws-pill';
    pill.type = 'button';
    pill.dataset.wsOpen = '1';
  }
  pill.className = top ? 'top-btn ws-pill ws-top' : 'hw-pill ws-pill';
  if (top && pill.parentNode !== top) top.prepend(pill);
  else if (!top && !pill.isConnected) document.body.append(pill);
  pill.innerHTML = top ? `${icon('mappe')}<span class="btn-text">Mappe</span><b class="ws-zahl">${n}</b>` : `Mappe <b>${n}</b>`;
  pill.setAttribute('aria-label', label);
  if (more) {
    let z = more.querySelector('.tab-zahl');
    if (!z) {
      z = document.createElement('b');
      z.className = 'tab-zahl';
      z.setAttribute('aria-hidden', 'true');
      more.append(z);
    }
    z.textContent = n;
    more.setAttribute('aria-label', 'Mehr · Mappe: ' + plural(n, 'Übung', 'Übungen'));
  }
  if (grid) {
    if (!inSheet) {
      inSheet = document.createElement('button');
      inSheet.type = 'button';
      inSheet.dataset.wsOpen = '1';
      inSheet.className = 'ws-sheet-btn';
      grid.prepend(inSheet);
    }
    inSheet.innerHTML = `${icon('mappe')}<span class="nav-label">Mappe</span><b class="tab-zahl" aria-hidden="true">${n}</b>`;
    inSheet.setAttribute('aria-label', label);
  }
}

/* ---------- Schnell zusammenstellen: fünf passende Übungen zufällig ---------- */
const WSQ_KEY = 'daje-mappe-schnell-v1';
// Build 9 (N11): Ohne eigene Wahl im Zusammensteller gilt das Lernjahr, das die Lehrkraft in Grammatik gewählt hat (nicht fest Kl. 8).
const wsqBand0 = () => (typeof GR_STATE !== 'undefined' && GR_STATE.band >= 1 && GR_STATE.band <= 5 ? GR_STATE.band : 1);
let wsQuick = Object.assign({ lang: 'it', kind: 'grammar', band: wsqBand0(), level: '', query: '', picks: [], mode: 'thema', until: '', from: '', upto: 0, count: 5 }, read(WSQ_KEY, {}));
/* L23: Klasse und Lernjahr überall gleich benannt: „Kl. 8 · 1. Lernjahr“ (Lernjahr 5/6 = Kl. 12/13). */
const wsYear = b => (b >= 5 ? 'Kl. 12/13 · 5./6. Lernjahr' : `Kl. ${b + 7} · ${b}. Lernjahr`);
const wsqSave = () => save(WSQ_KEY, wsQuick);
let wsQuickFlow = false; // nach „In die Mappe übernehmen“ gleich den Klassenlink öffnen (Klasse starten, Vertretung)
/* Vertretungsstunde (Build 9, N11): ein Weg ohne Themenwissen – Lernjahr wählen, fünf gemischte Übungen, Klassenlink. */
function wsVertretung() {
  Object.assign(wsQuick, { mode: 'jahr', kind: 'grammar', band: wsQuick.band >= 1 && wsQuick.band <= 5 ? wsQuick.band : wsqBand0(), picks: [], touched: true });
  wsQuick.upto = wsqUptoDefault(wsQuick.band);
  wsqSave();
  wsQuickFlow = true;
  wsqShuffle();
  wsComposer();
}
// Build 12 (L7): Der Schnellweg auf der Startseite öffnet „Vertretung in 1 Minute“ (vtDialog, unten); die volle Mappe bleibt über „Selbst anpassen“.
document.addEventListener('click', e => e.target.closest?.('[data-ws-vertretung]') && vtDialog());
// Build 10 (L2): Themen in Lehrwerksfolge „von … bis …“ (einschließlich). Ohne eigene Wahl beginnt „von“ beim ersten
// Thema des Lernjahrs von „bis“: Eine Schulaufgabe in Kl. 10 bekommt so Stoff aus Kl. 10, keine Zahlen aus Kl. 8.
const wsqAllTopics = () => (typeof grTopics === 'function' ? grTopics().filter(t => t.lang === wsQuick.lang && t.band) : []);
function wsqFromIndex(all = wsqAllTopics()) {
  const i = all.findIndex(t => t.id === wsQuick.until);
  if (i < 0) return -1;
  const f = all.findIndex(t => t.id === wsQuick.from);
  if (f >= 0 && f <= i) return f;
  return all.findIndex(t => grYear(t.band) === grYear(all[i].band));
}
function wsqUntilTopics() {
  if (!wsQuick.until) return [];
  const all = wsqAllTopics();
  const i = all.findIndex(t => t.id === wsQuick.until);
  return i < 0 ? [] : all.slice(wsqFromIndex(all), i + 1);
}
// Build 10 (L7): Vertretung „bis Lektion …“. Vorgewählt nach dem zuletzt geöffneten Thema dieses Lernjahrs (sonst ganzes Jahr).
const wsqUnitNo = t => (typeof grUnitNo === 'function' ? grUnitNo(t.unit) : 99);
function wsqUnits(band) {
  return [...new Set(wsqAllTopics().filter(t => grYear(t.band) === band).map(wsqUnitNo).filter(n => n >= 1 && n < 99))].sort((a, b) => a - b);
}
// Build 12 (L7): Lektion mit Namen („4 · Tempo libero“), wie im Lehrwerk – wer die Klasse nicht kennt, erkennt sie im Klassenbuch.
function wsqUnitLabel(band, u) {
  const t = wsqAllTopics().find(z => grYear(z.band) === band && wsqUnitNo(z) === u);
  const name = t ? String(t.unit).replace(/^\s*\d+\s*·\s*/, '').trim() : '';
  return name ? u + ' · ' + name : String(u);
}
function wsqUptoDefault(band) {
  let ids = [];
  try {
    ids = JSON.parse(localStorage.getItem('daje-lehrkraft-zuletzt-v1') || '[]') || [];
  } catch (e) {}
  const all = wsqAllTopics();
  const t = ids.map(id => all.find(z => z.id === id)).find(z => z && grYear(z.band) === band && wsqUnitNo(z) >= 1 && wsqUnitNo(z) < 99);
  return t ? wsqUnitNo(t) : 0;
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
    const upto = Number(wsQuick.upto) || 0;
    const ids = new Set(wsqAllTopics().filter(t => grYear(t.band) === band && (!upto || (wsqUnitNo(t) >= 0 && wsqUnitNo(t) <= upto))).map(t => t.id));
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
  // Build 43 (L41-04/05): Suchwörter, Klasse und Rang wie in der Suche (suche.js). Nennt das Feld selbst eine Klasse
  // („Perfekt Kl. 9“), gilt sie statt des gewählten Lernjahrs – für alle mit Komma getrennten Themen.
  const same = wsqThemaGleich();
  if (same) return [base.filter(x => x.grammar?.topic === same.id)];
  const z = dajeSuche.zerlegen(wsQuick.query);
  const inBand = base.filter(x => x.kind !== 'grammar' || !wsQuick.band || z.jahre || grYear(grBand(x)) === wsQuick.band);
  const terms = z.rest.split(/[,;]+/).map(t => t.trim()).filter(t => /[\p{L}\p{N}]/u.test(t));
  const zusatz = (z.jahre ? z.jahre.map(j => ` ${j}. Lernjahr`).join('') : '') + (z.lektion !== null ? ' Lektion ' + z.lektion : '');
  if (!terms.length) return [zusatz ? dajeSuche.uebungen(zusatz, inBand) : inBand];
  return terms.map(t => dajeSuche.uebungen(t + zusatz, inBand)).filter(g => g.length);
}
function wsqPool() {
  return [...new Set(wsqGroups().flat())];
}
/* Build 15 (L15-07): „nach Thema“ mit genau einem Grammatikthema = dessen Kern in Stundenfolge (wie „Alle in die Mappe“),
   aufgefüllt mit „Mehr Übung“ desselben Themas. Mehrere Themen oder ein Stufen-Filter: gemischt wie bisher. */
// Titel aus der Vorschlagsliste: ganzer Text gleich dem Thema (Titel enthalten oft Kommas, z. B. „(il, lo, la, l’)“)
function wsqThemaGleich() {
  const q = wsQuick.query.trim().toLocaleLowerCase();
  return (q && typeof grTopics === 'function' && grTopics().find(t => t.lang === wsQuick.lang && String(t.title).toLocaleLowerCase() === q && (!wsQuick.band || grYear(t.band) === wsQuick.band))) || null;
}
function wsqKernThema() {
  if (wsQuick.mode !== 'thema' || wsQuick.kind === 'listening' || wsQuick.level || typeof grKern !== 'function') return null;
  const same = wsqThemaGleich();
  if (same) return same;
  const terms = wsQuick.query.split(/[,;]+/).map(t => t.trim().toLocaleLowerCase()).filter(Boolean);
  if (terms.length !== 1) return null;
  const tids = [...new Set(wsqPool().filter(x => x.kind === 'grammar').map(x => x.grammar.topic))];
  const all = grTopics();
  const cand = tids.map(id => all.find(t => t.id === id)).filter(Boolean);
  const exact = cand.filter(t => String(t.title).toLocaleLowerCase() === terms[0]);
  const byTitle = cand.filter(t => String(t.title).toLocaleLowerCase().includes(terms[0]));
  // Titel aus der Vorschlagsliste (genau gleich) gewinnt; sonst nur, wenn genau ein Thema passt
  return exact[0] || (byTitle.length === 1 ? byTitle[0] : cand.length === 1 ? cand[0] : null);
}
function wsqShuffle(keep = []) {
  const kt = !keep.length && wsqKernThema();
  if (kt) {
    const n = Number(wsQuick.count) || 5;
    const kern = grKern(kt);
    const rest = kt.items.filter(x => !kern.includes(x));
    wsQuick.picks = [...kern, ...rest].map(x => x.id).filter(id => !wsAll().includes(id)).slice(0, n);
    wsQuick.kernOf = kt.title;
    return wsqSave();
  }
  wsQuick.kernOf = '';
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
  const topicOpts = (sel, list) =>
    [...new Set(list.map(t => t.band))]
      .map(bd => `<optgroup label="${esc((ANNO_NAMES[bd] || '') + ' · ' + (bd >= 5 ? 'Kl. ' + (bd + 7) + ' · ' + bd + '. Lernjahr' : wsYear(bd)))}">${list.filter(t => t.band === bd).map(t => `<option value="${esc(t.id)}" ${sel === t.id ? 'selected' : ''}>Kl. ${bd + 7} · ${esc(t.unit.replace(/ · .*/, ''))} · ${esc(t.title)}</option>`).join('')}</optgroup>`)
      .join('');
  const iUntil = allTopics.findIndex(t => t.id === wsQuick.until);
  const iFrom = bis ? wsqFromIndex(allTopics) : -1;
  const untilSel = `<div class="ws-range"><label class="field">Wiederholung bis einschließlich<select id="wsq-until"><option value="">Thema wählen …</option>${topicOpts(wsQuick.until, allTopics)}</select></label>${
    iUntil >= 0 ? `<label class="field">ab Thema<select id="wsq-from">${topicOpts(allTopics[iFrom]?.id, allTopics.slice(0, iUntil + 1))}</select></label>` : ''
  }</div>`;
  const nUntil = bis ? wsqUntilTopics().length : 0;
  const units = jahr ? wsqUnits(wsQuick.band || 1) : [];
  return `<details class="ws-quick" ${open || picks.length || wsQuick.touched ? 'open' : ''}><summary>Übungen schnell zusammenstellen</summary>
    <div class="ws-quick-grid">
      ${langs.length > 1 ? `<div><span class="vb-label">Lernsprache</span>${seg('lang', langs.map(l => [l, LERN_NAMES[l]]))}</div>` : ''}
      <div><span class="vb-label">Auswahl</span>${seg('mode', [['thema', 'nach Thema'], ['bis', 'Wiederholung von … bis …'], ['jahr', 'ganzes Lernjahr']])}</div>
      ${bis || jahr ? '' : `<div><span class="vb-label">Art</span>${seg('kind', [['grammar', 'Grammatik'], ['listening', 'Hören'], ['both', 'beides']])}</div>`}
      ${!bis && (jahr || wsQuick.kind !== 'listening') ? `<div><span class="vb-label">Lernjahr</span>${seg('band', [1, 2, 3, 4, 5].map(b => [b, wsYear(b)]).concat(jahr ? [] : [[0, 'alle']]))}<p class="small muted ws-band-note">Klasse bei Beginn in Klasse 8. Später begonnen? Nach dem Lernjahr wählen.</p></div>` : ''}
      ${jahr && units.length > 1 ? `<div class="ws-upto"><span class="vb-label">Stoff bis Lektion</span>${seg('upto', units.map(u => [u, esc(wsqUnitLabel(wsQuick.band || 1, u))]).concat([[0, 'ganzes Jahr']]))}</div>` : ''}
      ${wsQuick.kind !== 'listening' || bis || jahr ? `<div><span class="vb-label">Stufe</span>${seg('level', [['', 'alle'], ['leicht', 'Stufe 1 · einfach'], ['mittel', 'Stufe 2 · mittel'], ['schwer', 'Stufe 3 · schwer']])}</div>` : ''}
      <div><span class="vb-label">Anzahl</span>${seg('count', [[5, '5'], [8, '8'], [10, '10']])}</div>
      ${
        bis
          ? untilSel + (nUntil ? `<p class="small muted">Gemischt aus ${plural(nUntil, 'Thema', 'Themen')}, je Thema höchstens eine Übung, solange es reicht.</p>` : '')
          : jahr
          ? (Number(wsQuick.upto)
              ? '<p class="small muted ws-jahr-note">Nur Themen bis zu dieser Lektion, gemischt, je Thema höchstens eine Übung. Vorgewählt nach dem Thema, das du zuletzt geöffnet hast.</p>'
              : '<p class="small muted ws-jahr-note">Alle Themen des Lernjahrs, auch spätere. Für eine laufende Klasse besser „Stoff bis Lektion“ wählen.</p>')
          : `<label class="field">Thema oder Stichwort <small class="muted">(mehrere mit Komma)</small><input id="wsq-query" list="wsq-topics" value="${esc(wsQuick.query)}" placeholder="z. B. Perfekt, articolo, possessivi"></label>
      <datalist id="wsq-topics">${topics.map(t => `<option value="${esc(t)}">`).join('')}</datalist>`
      }
    </div>
    <div class="ws-quick-act"><button type="button" class="button primary" data-wsq-go${bis && !wsQuick.until ? ' disabled' : ''}>${picks.length && !wsQuick.kernOf ? 'Neu mischen' : picks.length ? 'Neu zusammenstellen' : (Number(wsQuick.count) || 5) + ' Übungen zusammenstellen'}</button><span class="small muted" id="wsq-zahl" role="status">${plural(total, 'passende Übung', 'passende Übungen')}</span></div>
    ${picks.length && wsQuick.kernOf ? `<p class="small muted ws-kern-note">Kern des Themas „${esc(wsQuick.kernOf)}“ in Stundenfolge, wie auf der Themenseite.</p>` : ''}
    ${
      picks.length
        ? `<ol class="ws-quick-list">${picks
            .map(x => `<li><span><b>${esc(x.title)}</b><small>${x.kind === 'grammar' ? `<span>Grammatik</span>${typeof grBand === 'function' && grBand(x) ? ' · <span>' + esc(wsYear(grYear(grBand(x)))) + '</span>' : ''} · ${esc(x.grammar.topicTitle)} · <span>${esc({ leicht: 'Stufe 1', mittel: 'Stufe 2', schwer: 'Stufe 3' }[x.grammar.difficulty] || '')}</span>` : 'Hörübung'} · ${esc(portalLang(x.language))} · ${esc(x.level)}</small></span><span class="ws-acts"><button type="button" class="quiet" data-wsq-swap="${esc(x.id)}" aria-label="Austauschen" title="Austauschen">↻</button><button type="button" class="quiet" data-wsq-drop="${esc(x.id)}" aria-label="Entfernen">✕</button></span></li>`)
            .join('')}</ol><div class="ws-quick-act"><button type="button" class="button primary" data-wsq-take>${wsQuickFlow ? 'In die Mappe und mit Klasse teilen' : 'In die Mappe übernehmen'}</button></div>`
        : ''
    }
  </details>`;
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-wsq],[data-wsq-go],[data-wsq-swap],[data-wsq-drop],[data-wsq-take]');
  if (!t) return;
  if (t.dataset.wsq) {
    const k = t.dataset.wsq;
    wsQuick[k] = k === 'band' || k === 'count' || k === 'upto' ? Number(t.dataset.v) : t.dataset.v;
    if ((k === 'band' || k === 'mode') && wsQuick.mode === 'jahr') wsQuick.upto = wsqUptoDefault(wsQuick.band || 1);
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
    const auto0 = !wsDraft.title || wsDraft.autoTitle;
    if (auto0) wsDraft.title = '';
    if (!wsDraft.title && wsQuick.mode === 'bis' && wsQuick.until) {
      const r = wsqUntilTopics();
      wsDraft.title = 'Wiederholung ' + (r.length > 1 ? r[0].title + ' bis ' : 'bis ') + (r[r.length - 1]?.title || '');
    }
    else if (!wsDraft.title && wsQuick.mode === 'jahr') wsDraft.title = 'Wiederholung ' + wsYear(wsQuick.band || 1);
    else if (!wsDraft.title && wsQuick.query) wsDraft.title = wsQuick.query;
    if (auto0 && !wsDraft.title) wsAutoTitle();
    else if (auto0) wsDraft.autoTitle = false;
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
  if (e.target.id !== 'wsq-until' && e.target.id !== 'wsq-from') return;
  if (e.target.id === 'wsq-from') wsQuick.from = e.target.value;
  else (wsQuick.until = e.target.value), (wsQuick.from = '');
  wsQuick.touched = true;
  wsQuick.picks = [];
  wsqSave();
  wsComposer();
});
document.addEventListener('input', e => {
  if (e.target.id === 'wsq-query') {
    wsQuick.query = e.target.value;
    wsqSave();
    // Build 43 (L41-13): Zahl nach einer Tipp-Pause mitführen – nur der Text, das Feld behält den Fokus
    clearTimeout(wsqZahlTimer);
    wsqZahlTimer = setTimeout(() => {
      const el = $('wsq-zahl');
      const t = plural(wsqPool().length, 'passende Übung', 'passende Übungen');
      if (el && el.textContent !== t) el.textContent = t;
    }, 200);
  }
});
let wsqZahlTimer = 0;

/* Build 14 (U14-20): Einzelne Blätter mit eigener Sitzung: „Blatt 1 verwendet · Blatt 2, 3 noch nicht“ statt „Neue Mappe beginnen“. */
function wsUsedSheetsHTML() {
  const list = (wsDraft.usedSheets || []).filter(u => Date.now() - new Date(u.at).getTime() < 30 * 864e5);
  if (!list.length || wsDraft.used) return '';
  const used = new Set(list.flatMap(u => u.ids));
  const idx = wsDraft.sheets.map((s, k) => [s.filter(id => findTask(id)), k + 1]).filter(([s]) => s.length);
  const yes = idx.filter(([s]) => s.every(id => used.has(id))).map(([, k]) => k);
  const no = idx.filter(([s]) => !s.every(id => used.has(id))).map(([, k]) => k);
  if (!yes.length) return '';
  return `<p class="ws-used ws-used-sheets" role="status"><span>${yes.length === 1 ? 'Blatt ' + yes[0] + ' verwendet' : 'Blätter ' + yes.join(', ') + ' verwendet'}</span>${no.length ? ` · <span class="muted">${no.length === 1 ? 'Blatt ' + no[0] + ' noch nicht' : 'Blätter ' + no.join(', ') + ' noch nicht'}</span>` : ''}</p>`;
}
/* ---------- Differenzierung nach Stufe (Build 9, N7) ---------- */
// Build 14 (U14-11): eine Sitzung mit allen Blättern; der Titelzusatz „· alle Stufen“ schaltet bei Lernenden die Stufenwahl ein.
document.addEventListener('click', e => {
  if (!e.target.closest?.('[data-ws-alle-stufen]') || typeof klLinkDialog !== 'function') return;
  const t = (wsDraft.title || 'Aufgaben für die Stunde').replace(/\s*·\s*alle Stufen\s*$/i, '');
  klLinkDialog(wsAll().filter(id => findTask(id)), t + ' · alle Stufen');
});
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
/* Build 15 (Kern und Stufen): Liegt der ganze Kern eines Themas (grKern, grammatik.js) in der Mappe, wird er nicht auf Stufen
   zerlegt (Stufe 1 nur „Erkennen“ wäre didaktisch falsch). „Differenzieren“: Blatt 1 = Kern für alle, dahinter je Stufe ein
   Blatt „Mehr Übung“ desselben Themas (bis zu zwei je Stufe, freiwillig). In der Sitzung „alle Stufen“ ist der Kern Pflicht
   für alle, „Mehr Übung“ freiwillig je Stufe (klKernTeile in aufgabe.js rechnet das gleich). */
function wsKernThema(ids = wsAll()) {
  if (typeof grKern !== 'function' || typeof grTopics !== 'function') return null;
  const tids = [...new Set(ids.map(id => findTask(id)).filter(x => x?.kind === 'grammar').map(x => x.grammar.topic))];
  if (!tids.length) return null;
  const all = grTopics();
  for (const tid of tids) {
    const t = all.find(z => z.id === tid);
    if (!t) continue;
    const kern = grKern(t).map(x => x.id);
    if (kern.length >= 2 && t.items.length > kern.length && kern.every(id => ids.includes(id))) return { t, kern };
  }
  return null;
}
function wsDiffKern(info) {
  const { t, kern } = info;
  const ids = wsAll();
  const mehrIds = new Set(t.items.filter(x => !kern.includes(x.id)).map(x => x.id));
  const sheets = [ids.filter(id => !mehrIds.has(id))];
  let room = 40 - ids.length;
  for (const st of [1, 2, 3]) {
    const have = ids.filter(id => mehrIds.has(id) && wsStufeOf(id) === st);
    const add = t.items.filter(x => mehrIds.has(x.id) && !ids.includes(x.id) && wsStufeOf(x.id) === st).slice(0, Math.max(0, Math.min(room, 2 - have.length))).map(x => x.id);
    room -= add.length;
    if (have.length + add.length) sheets.push([...have, ...add]);
  }
  wsUndo = JSON.parse(JSON.stringify(wsDraft));
  wsDraft.sheets = sheets;
  wsSave();
}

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
  const keepD = d.scrollTop;
  const item = (id, k, i, len) => {
    const x = findTask(id);
    if (!x) return '';
    const kind = x.kind === 'grammar' ? (wsStufeOf(id) ? `Grammatik · Stufe ${wsStufeOf(id)} · ${GRAMMAR_LEVELS[x.grammar.difficulty]}` : 'Grammatik') : 'Hörübung';
    // Build 10 (L1/L15): Klasse und Lernjahr in jeder Zeile („Kl. 8 · 1. Lernjahr“), damit Kl.-8-Material in Kl. 10 auffällt
    const yr = x.kind === 'grammar' && typeof grBand === 'function' && grBand(x) ? `<span class="ws-yr">${esc(wsYear(grYear(grBand(x))))}</span> · ` : '';
    const move = wsDraft.sheets.length > 1 ? `<select class="ws-to" data-ws-to="${esc(id)}" aria-label="Auf Blatt verschieben">${wsDraft.sheets.map((_, j) => `<option value="${j}" ${j === k ? 'selected' : ''}>Blatt ${j + 1}</option>`).join('')}</select>` : '';
    return `<li class="ws-item" data-id="${esc(id)}"><span class="ws-grip" aria-hidden="true" title="Ziehen zum Verschieben">⠿</span><span class="ws-text"><b>${esc(x.title)}</b><small>${yr}<span>${esc(kind)}</span> · ${esc(portalLang(x.language))} · ${esc(x.level)} · <span class="ws-size">${wsSize(x)}</span>${x.grammar ? ' · ' + esc(x.grammar.topicTitle) : ''}</small></span><span class="ws-acts">${move}<button class="quiet" data-ws-move="${esc(id)}" data-dir="-1" aria-label="Nach oben" ${i === 0 ? 'disabled' : ''}>↑</button><button class="quiet" data-ws-move="${esc(id)}" data-dir="1" aria-label="Nach unten" ${i === len - 1 ? 'disabled' : ''}>↓</button><button class="quiet" data-ws-add="${esc(id)}" aria-label="Entfernen">✕</button></span></li>`;
  };
  // Build 9 (N7): mehrere Blätter = Differenzierung. Jedes Blatt hat einen eigenen Klassenlink; ein Blatt mit nur einer
  // Schwierigkeit heißt „Stufe 1 · einfach“ usw. (gleiche drei Stufen wie in den Themen).
  const ki = wsKernThema();
  const sheets = wsDraft.sheets
    .map((s, k) => {
      const ok = s.filter(id => findTask(id));
      const isKern = ki && wsDraft.sheets.length > 1 && ki.kern.every(id => s.includes(id));
      const isMehr = ki && ok.length && ok.every(id => !ki.kern.includes(id) && findTask(id).grammar?.topic === ki.t.id);
      const st = isKern ? 'Kern · für alle' : isMehr && wsSheetStufe(s) ? 'Mehr Übung · ' + wsSheetStufe(s) : wsSheetStufe(s);
      const vis = s.filter(id => findTask(id)).length;
      return `<section class="ws-sheet"><div class="ws-sheet-h"><h3>Blatt ${k + 1}</h3>${st ? `<span class="ws-stufe">${st}</span>` : ''}<small>${plural(vis, 'Übung', 'Übungen')}</small>${wsDraft.sheets.length > 1 && !s.length ? `<button class="quiet" data-ws-del="${k}">Blatt entfernen</button>` : ''}</div><ol class="ws-items" data-sheet="${k}">${s.filter(id => findTask(id)).map((id, i, vis) => item(id, k, i, vis.length)).join('') || '<li class="ws-empty">Leer. Ziehe Übungen hierher, lege sie mit „In die Mappe“ ab oder stelle oben fünf zusammen.</li>'}</ol></section>`;
    })
    .join('');
  const n = wsKnown().length;
  const langs = [...new Set(wsAll().map(id => findTask(id)?.language).filter(Boolean))];
  const kl = wsKl(wsAll());
  const old = wsOld();
  const fmt = at => new Date(at).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const WHY = { sitzung: 'Sitzung', pdf: 'Druck', leer: 'geleert', neu: 'neue Mappe', ersetzt: 'ersetzt' };
  const used = n && wsDraft.used ? `<p class="ws-used" role="status"><span>Für eine Sitzung verwendet:</span> <b>${esc(wsDraft.used.title || 'Aufgaben für die Stunde')}</b> <span class="muted">(${esc(fmt(wsDraft.used.at))})</span><button class="button secondary" data-ws-fresh>Neue Mappe beginnen</button></p>` : '';
  const oldHTML = old.length
    ? `<details class="ws-old"><summary>Frühere Mappen <small class="muted">(${old.length})</small></summary><ol>${old
        .map((m, i) => {
          const ids = m.sheets.flat();
          const k = wsKl(ids);
          return `<li><span><b>${esc(m.used || m.title || 'Ohne Titel')}</b><small><span>${esc(fmt(m.at))}</span>${k ? ` · <span>${esc(k)}</span>` : ''} · <span>${plural(ids.filter(id => findTask(id)).length, 'Übung', 'Übungen')}</span>${WHY[m.why] ? ` · <span>${WHY[m.why]}</span>` : ''}</small></span><button class="button secondary" data-ws-restore="${i}">Wiederherstellen</button></li>`;
        })
        .join('')}</ol><p class="small muted">Gesichert beim Start einer Sitzung, beim Drucken und beim Leeren; die letzten 10, auf diesem Gerät und in deinem Konto.</p></details>`
    : '';
  const head = `<div class="dialog-head"><h2 id="ws-title">Unterrichtsmappe</h2><button class="button secondary" data-close="ws-dialog">Schließen</button></div>`;
  const intro = `<details class="ws-intro"${wsHandy() ? '' : ' open'}><summary>So funktioniert die Mappe</summary><p class="muted small">Sammle hier Material für die Stunde: mit „In die Mappe“ oder „Übungen zusammenstellen“. Ordne die Übungen am Griff ⠿ oder mit den Pfeilen. Daraus entstehen Arbeitsblatt, Lösungsblatt (PDF) oder eine Sitzung mit „Mit Klasse teilen“.</p></details>`;
  const sum = n ? `<p class="ws-sum"><b>${plural(n, 'Übung', 'Übungen')}</b> · <span>${plural(wsKnown().reduce((t, id) => t + wsUnitCount(findTask(id)), 0), 'Teilaufgabe', 'Teilaufgaben')}</span> · ${langs.map(l => esc(portalLang(l))).join(', ')}${kl ? ` · <span>${esc(kl)}</span>` : ''}${langs.length > 1 ? ' <span class="kl-warn">Achtung: mehrere Sprachen in der Mappe</span>' : kl.includes('+') ? ' <span class="kl-warn">Achtung: Übungen für mehrere Klassen</span>' : ''}</p>` : '';
  const diffHint = n && wsDraft.sheets.length > 1 && wsStufen() > 1 ? `<p class="small muted ws-diff-hint">${typeof ACC !== 'undefined' && ACC.teacher !== 'approved' ? (ki ? 'Im Link steht der Kern unter „Für alle“, „Mehr Übung“ ist freiwillig. Lernende wählen dort ihre Stufe.' : 'Lernende wählen im Link ihre Stufe.') : ki ? 'Eine Sitzung für alle Stufen: Der Kern ist Pflicht für alle, „Mehr Übung“ ist freiwillig. Lernende wählen ihre Stufe, die Übersicht zeigt die Stufe je Person.' : 'Eine Sitzung für alle Stufen: Lernende wählen dort ihre Stufe, die Übersicht zeigt die Stufe je Person.'}</p>` : '';
  const diff = n && wsDraft.sheets.length === 1 && ki ? `<p class="ws-diff"><button class="button secondary" data-ws-diff-kern>Differenzieren</button><span class="small muted">Kern „${esc(ki.t.title)}“ für alle, dazu je Stufe bis zu zwei Übungen „Mehr Übung“ desselben Themas (freiwillig).</span></p>` : n && wsDraft.sheets.length === 1 && wsStufen() > 1 ? '<p class="ws-diff"><button class="button secondary" data-ws-stufen>Nach Stufe auf Blätter verteilen</button><span class="small muted">Je Stufe ein Blatt, z. B. für Basis und Plus.</span></p>' : '';
  const opts = `<div class="ws-opts"><label class="field">Titel<input id="ws-name" maxlength="120" value="${esc(wsDraft.title)}" placeholder="z. B. Wiederholung Unità 2"></label><label class="dlg-check"><input type="checkbox" id="ws-rule" ${wsDraft.rule ? 'checked' : ''}><span>Merkkästen mitdrucken <small class="muted">(nur im Arbeitsblatt)</small></span></label>${wsRuleWarnHTML()}</div>`;
  const undo = wsUndo && (!n || wsUndoSplit) ? `<p class="ws-undo" role="status"><span>${wsUndoSplit === 'kern' ? 'Differenziert: Kern für alle, Mehr Übung je Stufe.' : wsUndoSplit ? 'Nach Stufe auf Blätter verteilt.' : 'Die Mappe ist geleert.'}</span><button class="button secondary" data-ws-undo>Rückgängig</button></p>` : '';
  const liste = `<div class="ws-sheets">${sheets}</div>`;
  /* Build 31 (R30-03): Telefon – die gesammelten Übungen zuerst; Verteilen, Zusammenstellen, Titel und Merkkästen
     hinter „Blatt einrichten“ (zugeklappt, Zustand bleibt beim Neuzeichnen). Leere Mappe: Zusammenstellen sofort sichtbar. */
  const setupOpen = d.querySelector('details.ws-setup')?.open;
  d.innerHTML =
    wsHandy() && n
      ? `${head}${sum}${used}${undo}${liste}<details class="ws-setup"${setupOpen ? ' open' : ''}><summary>Blatt einrichten</summary>${diffHint}${wsUsedSheetsHTML()}${diff}${opts}${wsQuickHTML(false)}${oldHTML}${intro}</details>${wsBar(n)}`
      : `${head}${intro}${sum}${used}${diffHint}${wsUsedSheetsHTML()}${diff}${wsQuickHTML(!n)}${oldHTML}${opts}${undo}${liste}${wsBar(n)}`;
  if (!d.open) {
    d.showModal();
    d.addEventListener('close', () => ((wsUndo = null), (wsUndoSplit = false), (wsQuickFlow = false)), { once: true });
  }
  d.querySelector('.ws-sheets').scrollTop = keepScroll;
  if (keepD) d.scrollTop = keepD;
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
  const t = e.target.closest('[data-ws-add],[data-ws-open],[data-ws-move],[data-ws-new],[data-ws-del],[data-ws-clear],[data-ws-fresh],[data-ws-restore],[data-ws-undo],[data-ws-print],[data-ws-stufen],[data-ws-diff-kern]');
  if (!t) return;
  if (t.dataset.wsAdd) {
    wsToggle(t.dataset.wsAdd);
    if ($('ws-dialog')?.open) wsComposer();
    return;
  }
  if (t.dataset.wsOpen) {
    const ms = $('more-sheet');
    if (ms?.open) ms.close();
    return wsComposer();
  }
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
  if (t.hasAttribute('data-ws-diff-kern')) {
    const ki = wsKernThema();
    if (!ki) return;
    wsDiffKern(ki);
    wsUndoSplit = 'kern';
    return wsComposer();
  }
  if (t.hasAttribute('data-ws-clear')) {
    // Ohne Rückfrage, dafür mit „Rückgängig“ im Fenster (Fehler vermeiden statt nachfragen)
    wsUndoSplit = false;
    wsUndo = JSON.parse(JSON.stringify(wsDraft));
    wsArchive('leer');
    wsDraft = { title: '', sheets: [[]], rule: wsDraft.rule, ruleSet: wsDraft.ruleSet, sessionQr: wsDraft.sessionQr };
    wsSave();
    return wsComposer();
  }
  if (t.hasAttribute('data-ws-fresh')) {
    wsUndoSplit = false;
    wsUndo = JSON.parse(JSON.stringify(wsDraft));
    wsArchive('neu');
    wsDraft = { title: '', sheets: [[]], rule: wsDraft.rule, ruleSet: wsDraft.ruleSet, sessionQr: wsDraft.sessionQr };
    wsSave();
    toast('Neue Mappe begonnen. Die bisherige liegt unter „Frühere Mappen“.');
    return wsComposer();
  }
  if (t.dataset.wsRestore) {
    const m = wsOld()[Number(t.dataset.wsRestore)];
    if (!m) return;
    wsArchive('ersetzt');
    wsDraft = { title: m.title || '', sheets: m.sheets.length ? JSON.parse(JSON.stringify(m.sheets)) : [[]], rule: wsDraft.rule, ruleSet: wsDraft.ruleSet };
    wsUndo = null;
    wsUndoSplit = false;
    wsSave();
    toast('Frühere Mappe wiederhergestellt. Die bisherige liegt unter „Frühere Mappen“.');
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
    wsDraft.ruleSet = true;
    wsSave();
    const w = document.getElementById('ws-rule-warn');
    if (w) w.hidden = !t.checked;
  }
  if (t.matches?.('input[data-ws-mode]')) wsPrint(Number(t.value));
  if (t.matches?.('input[data-ws-opt="sqr"]')) {
    wsDraft.sessionQr = t.checked;
    wsSave();
    wsPrint(docCurrent.solutions);
  }
  if (t.matches?.('input[data-ws-opt="rule"]')) {
    wsDraft.rule = t.checked;
    wsDraft.ruleSet = true;
    wsSave();
    wsPrint(docCurrent.solutions);
  }
});
document.addEventListener('input', e => {
  if (e.target.id === 'ws-name') {
    wsDraft.title = e.target.value;
    wsDraft.autoTitle = false;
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
/* Build 33 · Druck (WP7): Quellen auf Papier. Unter einem fremden Text steht eine Kurzzeile (Titel, Seite, Lizenz) mit
   Verweis [n]; am Ende des Dokuments die vollständigen Angaben, nummeriert und ohne Dubletten. Eigene Übungen und Texte
   von daje bekommen keine eigenen Zeilen, sondern einmal „Übungen: eigene (daje)“. Hinweise zu KI und CILS bleiben. */
const DQ_T = {
  it: { ref: 'vedi la scheda di lavoro.', h: 'Fonti', text: 'Testo', facts: 'Dati da', full: 'fonte completa', own: 'Esercizi: originali daje.', ownT: 'Esercizi e testi: originali daje.', q: ['«', '»'] },
  de: { ref: 'siehe Arbeitsblatt.', h: 'Quellen', text: 'Text', facts: 'Sachangaben nach', full: 'vollständige Angabe', own: 'Übungen: eigene (daje).', ownT: 'Übungen und Übungstexte: eigene (daje).', q: ['„', '“'] },
  en: { ref: 'see the worksheet.', h: 'Sources', text: 'Text', facts: 'Facts from', full: 'full reference', own: 'Exercises: original (daje).', ownT: 'Exercises and texts: original (daje).', q: ['“', '”'] },
  fr: { ref: 'voir la fiche de travail.', h: 'Sources', text: 'Texte', facts: 'Faits d’après', full: 'référence complète', own: 'Exercices : originaux (daje).', ownT: 'Exercices et textes : originaux (daje).', q: ['« ', ' »'] },
  es: { ref: 'ver la ficha de trabajo.', h: 'Fuentes', text: 'Texto', facts: 'Datos de', full: 'referencia completa', own: 'Ejercicios: originales (daje).', ownT: 'Ejercicios y textos: originales (daje).', q: ['«', '»'] }
};
/* Build 33 · Druck (WP7): vollständige Angabe für Papier ohne Arbeitsvermerke – die Bearbeitungsnotizen der Datenpflege
   (welche Zeichen vereinheitlicht wurden …) werden zu „Gekürzt und vereinfacht.“ bzw. „Wörtlich, gekürzt.“; Titel, Seite,
   Version mit Adresse, Abrufdatum, Autorschaft und Lizenz mit Adresse bleiben vollständig. */
function druckZitat(c) {
  let v = String(c)
    .replace(/\s*\(https?:\/\/\S*?action=history\)/g, '') // auch bei Klammern im Titel („Sagra_(festa)“)
    .replace(/\s*\(nur [^)]*nutzt [^)]*\)/g, '')
    .replace(/[.;]\s*[Dd]er (?:bearbeitete )?(?:Lese)?[tT]ext(?: in diesem Paket)? steht unter derselben Lizenz(?: \(Weitergabe unter gleichen Bedingungen\))?\./g, '. Bearbeitung unter derselben Lizenz.');
  v = v.replace(/(^|[.;)]\s)((?:Wörtliche?r?|Bearbeitet|Nach Wikipedia bearbeitet|Apostrophe|Ausgelassen|Aufzählungspunkte|Beispielsätze|Text bearbeitet|Zusammengeführt)\b[\s\S]*?)(?=\s(?:Lizenz:|Gemeinfrei|Bearbeitung unter derselben)|$)/, (m, pre, note) => {
    const kurz = /vereinfacht/.test(note) ? 'Gekürzt und vereinfacht.' : /[Ww]örtlich/.test(note) ? 'Wörtlich, gekürzt.' : 'Bearbeitet.';
    return pre + kurz;
  });
  // Build 34 · Druck (P4-09): Prüf- und Arbeitsvermerke der Datenpflege nie drucken („geprüft …“, „daje verlinkt nur …“,
  // „Aufgaben von theis.“, „Aufgaben erstellt mit KI-Unterstützung, redaktionell geprüft.“, „Kanal und Originaltitel unbekannt“)
  v = v
    .replace(/;?\s*auf der Seite kein abweichender Hinweis \(geprüft [^)]*\)\.?/g, '.')
    .replace(/\s*daje verlinkt nur[^.]*\./g, '')
    .replace(/\s*Aufgaben (?:von theis|erstellt mit KI-Unterstützung[^.]*)\./g, '')
    .replace(/\s*\((?:Kanal und Originaltitel|Kanal|Originaltitel)[^)]*(?:unbekannt|nicht ermittelt)[^)]*\)/g, '')
    .replace(/\.\./g, '.');
  // Satzzeichen-Vermerk der Datenpflege („Apostrophe typografisch vereinheitlicht“) auch mitten im Satz streichen
  v = v.replace(/[,;]?\s*Apostrophe typografisch vereinheitlicht(?=[).;,])/g, '').replace(/\(\s*\)/g, '').replace(/\s+([.,;)])/g, '$1');
  return v.replace(/\s{2,}/g, ' ').trim();
}
/* Build 35 · Druck (Runde 5): Auf italienischen Blättern (CILS, Anweisungen auf Italienisch) steht auch die vollständige
   Quellenangabe auf Italienisch – einsprachig (P4-08), mit «…» und italienischem Datum. Die Angaben der Datenpflege sind
   deutsch; die Bausteine (Voce, Version, Abrufdatum, Autorschaft, Lizenz, Bearbeitung) werden übersetzt, freie Vermerke
   zur Bearbeitung knapp zusammengefasst (Titel, Adressen, Lizenzen und Daten bleiben unverändert). */
const DZ_MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const DZ_MONATE = { Januar: 1, Februar: 2, März: 3, April: 4, Mai: 5, Juni: 6, Juli: 7, August: 8, September: 9, Oktober: 10, November: 11, Dezember: 12 };
const dzData = (d, m, y) => `${+d === 1 ? '1º' : +d} ${DZ_MESI[m - 1]} ${y}`;
const DZ_IT = [
  // Daten: „4. August 2026“ / „04.11.2026“ → „4 agosto 2026“; „Dezember 2025“ → „dicembre 2025“
  [/\b(\d{1,2})\. (Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember) (\d{4})/g, (m, d, mo, y) => dzData(d, DZ_MONATE[mo], y)],
  [/\b(\d{1,2})\.(\d{1,2})\.(\d{4})\b/g, (m, d, mo, y) => dzData(d, +mo, y)],
  [/\b(Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember) (\d{4})/g, (m, mo, y) => `${DZ_MESI[DZ_MONATE[mo] - 1]} ${y}`],
  // Bausteine der Wikimedia-Angaben
  [/^Text \((Fonte [A-Z])\): /, 'Testo ($1): '],
  [/^(?:Text nach|Text|Textgrundlage): /, 'Testo: '],
  [/^Sachangaben nach: /, 'Dati da: '],
  [/^Sätze nach /, 'Frasi tratte da '],
  [/\bWikipedia – Die freie Enzyklopädie \(de\.wikipedia\.org\)/g, 'Wikipedia in tedesco (de.wikipedia.org)'],
  [/, Bearbeitungsstand ([^,]+), Version (\d+)/g, ', versione $2 del $1'],
  [/\bVersion (\d+) vom /g, 'versione $1 del '],
  [/\bVersion (\d+) \(Qualität: ([^)]*)\)/g, 'versione $1 (qualità: $2)'],
  [/\bVersion (\d+)/g, 'versione $1'],
  [/\bAusgabe (\d{4}), versione/g, 'edizione $1, versione'],
  [/, nach dem Digitalisat /g, ', dalla copia digitale '],
  [/ nach dem Digitalisat /g, ' dalla copia digitale '],
  [/,? abgerufen am ([^.,;(]+)/g, ', consultato il $1'],
  [/Autorinnen und Autoren: siehe Versionsgeschichte der Voce\./g, 'Autori: vedi la cronologia della voce.'],
  [/Autorinnen und Autoren: siehe Versionsgeschichte\./g, 'Autori: vedi la cronologia della voce.'],
  [/\bGekürzt und vereinfacht\./g, 'Testo ridotto e semplificato.'],
  [/\bWörtlich, gekürzt\./g, 'Testo originale, ridotto.'],
  [/\bFür die Übung gekürzt und sprachlich (?:leicht )?(?:vereinfacht|bearbeitet)[^.]*?(?:\(bearbeitet\))?\.(?:[^.]*?Bearbeitet\.)?/g, 'Ridotto e adattato per l’esercizio.'],
  [/\bBearbeitet\./g, 'Testo adattato.'],
  [/\bLizenz: /g, 'Licenza: '],
  [/\bBearbeitung unter derselben Lizenz\./g, 'Adattamento con la stessa licenza.'],
  [/\bDie Premessa in diesem Paket steht unter derselben Lizenz \(Weitergabe unter gleichen Bedingungen\)\./g, 'La premessa è distribuita con la stessa licenza.'],
  [/\(Einleitung\)/g, '(introduzione)'],
  [/\(Einleitung und Abschnitt /g, '(introduzione e sezione '],
  [/\(Einleitung und Anfang des Abschnitts /g, '(introduzione e inizio della sezione '],
  [/\(Einleitung und Anfang von /g, '(introduzione e inizio di '],
  [/\(Einleitung und /g, '(introduzione e '],
  [/\(Einleitung, /g, '(introduzione, '],
  [/\bAbschnitte /g, 'sezioni '],
  [/\bAbschnitt /g, 'sezione '],
  [/\(Abschnitt /g, '(sezione '],
  [/ und Anfang von /g, ' e inizio di '],
  [/\(Weiterleitung von /g, '(reindirizzamento da '],
  [/\(Nachricht vom /g, '(notizia del '],
  [/\bArtikel („|«)/g, 'Voce $1'],
  [/\bEigener Text mit frei erfundener Rahmenhandlung; die Sachangaben am Anfang sind in eigenen Worten wiedergegeben\./g, 'Testo originale con cornice narrativa inventata; i dati iniziali sono riformulati.'],
  [/\bEigener Text, Rahmenhandlung frei erfunden\./g, 'Testo originale, cornice narrativa inventata.'],
  [/\bBesuchsbedingungen können sich ändern\./g, 'Le condizioni di visita possono cambiare.'],
  [/\beigene Zusammenstellung \(daje\)/g, 'raccolta originale (daje)'],
  [/\bPremessa und Worterklärungen \(Annotazioni\)/g, 'Premessa e annotazioni'],
  [/\bWorterklärungen \(Annotazioni\)/g, 'Annotazioni'],
  [/\bWorthilfen am Textende \([^)]*\)/g, 'Glossario a fine testo'],
  [/\(Sammlung Galileo\)/g, '(collezione Galileo)'],
  [/\(Welterbe seit (\d{4})\)/g, '(patrimonio mondiale dal $1)'],
  [/\(Einführung zur Rubrik, /g, '(introduzione alla rubrica, '],
  [/\(Pressemitteilung, /g, '(comunicato stampa, '],
  [/, aktualisiert /g, ', aggiornato il '],
  [/\(zuletzt aktualisiert /g, '(ultimo aggiornamento '],
  [/\(Seite zuletzt aktualisiert ([^,]+), Listen mit Einträgen bis (\d{4})\)/g, '(pagina aggiornata il $1, elenchi fino al $2)'],
  [/,? laut Note legali von ([\w.]+)(?: \([^)]*\))?/g, ', secondo le Note legali di $1'],
  [/\bVideo \(Player der Seite\) und amtlicher Wortlaut auf der verlinkten Seite\./g, 'Video (lettore della pagina) e testo ufficiale nella pagina indicata.'],
  [/\bTexte von ([\w.]+) laut Note legali unter /g, 'Testi di $1 con licenza '],
  [/\(Mitteilung zur Vorstellung des ([^,;]+), ([^;]+); ([^)]*?) laut Seitenadresse, ohne Tagesdatum\)/g, '(comunicato di presentazione del $1, $2; $3 secondo l’indirizzo della pagina)'],
  // Literatur und Gesetzestexte
  [/Gemeinfrei: amtliches Werk, und ([^.;]+?) ist (\d{4}) gestorben \(mehr als 70 Jahre\) – gemeinfrei \(amtliches Werk \/ Autor † \d{4}\)/g, 'Pubblico dominio: atto ufficiale; $1 † $2 (oltre 70 anni)'],
  [/Gemeinfrei: ([^.;]+?) ist (\d{4}) gestorben \(mehr als 70 Jahre\)/g, 'Pubblico dominio: $1 † $2 (oltre 70 anni)'],
  [/Gemeinfrei \(([^)]+)\)/g, 'Pubblico dominio ($1)'],
  [/Gemeinfrei/g, 'Pubblico dominio'],
  [/; Transkription auf Wikisource unter /g, '; trascrizione su Wikisource con licenza '],
  [/, aus: ([^,(]+) \(Novellensammlung\), Ausgabe von (\d{4})/g, ', da: $1 (raccolta di novelle), edizione del $2'],
  [/, aus: ([^,(]+) \(Ausgabe (\d{4})\)/g, ', da: $1 (edizione del $2)'],
  [/, aus: /g, ', da: '],
  [/, Band ([IVXL]+)/g, ', vol. $1'],
  [/, Kapitel ([IVXL]+), Anfang \(bis („[^“]*“)\)/g, ', capitolo $1, inizio (fino a $2)'],
  [/, Kapitel („[^“]*“)/g, ', capitolo $1'],
  [/\(Teil ab („[^“]*“), wie die Wikisource-Seite ihn wiedergibt\)/g, '(parte da $1, come nella pagina di Wikisource)'],
  [/ \(Anfang\)/g, ' (inizio)'],
  [/ \(Mitte\)/g, ' (parte centrale)'],
  [/\. In: /g, '. In: '],
  [/[,;] Textgrundlage /g, '; testo di base: '],
  [/\bTextgrundlage: /g, 'Testo di base: '],
  [/\(Gazzetta Ufficiale ([^,]+), in Kraft seit ([^,)]+)(?:, Stand: ([^)]+))?\)/g, (m, g, k, st) => `(Gazzetta Ufficiale ${g}, in vigore dal ${k}${st ? `, aggiornata a: ${st}` : ''})`],
  [/, Absätze (\d+)–(\d+), wörtlich\./g, ', commi $1–$2, testo originale.'],
  [/ in der Fassung der /g, ' nel testo modificato dalla '],
  [/, wörtlich\./g, ', testo originale.'],
  [/Amtliches Werk: Gesetzestexte sind nach Art\. (\d+) der ([^(]+?) \(italienisches Urheberrechtsgesetz\) vom Urheberrechtsschutz ausgenommen\./g, 'Atto ufficiale: i testi di legge sono esclusi dal diritto d’autore (art. $1 della $2).'],
  [/Das Wort („[^“]*“) steht so im Verfassungstext von (\d{4})\./g, 'La parola $1 è quella del testo costituzionale del $2.'],
  [/, Rede vom ([^,]+?) mit Zwischenrufen, nach dem amtlichen Protokoll: /g, ', discorso del $1 con interruzioni, dal resoconto ufficiale: '],
  [/, S\. (\d+)–(\d+) und (\d+); Scan: /g, ', pp. $1–$2 e $3; scansione: '],
  [/, Wort für Wort abgeglichen\./g, ', confrontato parola per parola.'],
  [/^Sachangaben und Wortlaut der Premessa \([^)]*\) nach: /, 'Dati e testo della premessa da: '],
  // Freie Bearbeitungsvermerke (Auszug, Schreibweise, Lücken) → knapp
  [/(?:^|\s)(?:Anfang|Fortsetzung|Schluss|Auszug|Auszüge|Ausgewählte Stellen)\b[^]*?(?=\s(?:Annotazioni|Premessa e annotazioni|Licenza:|Adattamento|Glossario)|$)/, m => (/Lückentext/.test(m) ? ' Testo originale, integro; nelle lacune i verbi sono all’infinito.' : /ungekürzt/.test(m) ? ' Testo originale, integro.' : /bearbeitet|ersetzt/.test(m) ? ' Testo originale, ridotto e adattato.' : ' Testo originale, ridotto.')],
  [/“( \([^)]*\))? und „/g, '“$1 e „'],
  [/\bdel (8|11) /g, 'dell’$1 '],
  [/\bil (8|11) /g, 'l’$1 '],
  // Anführungszeichen: „…“ → «…», innen “…”
  [/„([^„“]*)„([^“]*)“([^„“]*)“/g, '«$1“$2”$3»'],
  [/„([^“]*)“/g, '«$1»'],
  [/\s{2,}/g, ' ']
];
/* Build 35: Titel in Anführungszeichen, der selbst zitiert – innen die zweite Form (de ‚…‘, it “…”), nie „„…“ … “ */
function dzInnen(t, L) {
  const v = String(t);
  if (L === 'it') return v.replace(/[«„]([^«»„“]*)[»“]/g, '“$1”');
  if (L === 'de') return v.replace(/„([^„“]*)“/g, '‚$1‘');
  return v;
}
/* Build 35: Kurzzeile höchstens ~110 Zeichen; ein angeschnittener Titel bekommt sein schließendes Anführungszeichen („Il …»“) */
function dzKurz(k) {
  if (k.length <= 110) return k;
  let v = k.slice(0, k.lastIndexOf(' ', 108)) + ' …';
  const n = (re) => (v.match(re) || []).length;
  if (n(/«/g) > n(/»/g)) v += '»';
  if (n(/„/g) > n(/“/g)) v += '“';
  return v;
}
/* Build 35 · Druck: Adressen in Quellen nur nach „/“ oder vor „?“, „&“, „-“, „_“ umbrechen – nie nach einem Bindestrich
   (sonst sieht „…/licenses/by-“ am Zeilenende wie eine Worttrennung aus; der Bindestrich beginnt dann die nächste Zeile). Jedes Stück ist ein unteilbarer Block (passt es nicht in eine
   Zeile, darf es innen umbrechen). Erwartet bereits maskiertes HTML. */
/* Build 38 · Druck Runde 6 (P2-12): nie am Bindestrich (weder davor noch danach – sieht wie eine Worttrennung aus), Klammer
   und Satzzeichen bleiben am ersten bzw. letzten Stück (nie „)“ allein am Zeilenanfang oder „(“ allein am Zeilenende),
   Prozent-Kodierung zur Anzeige aufgelöst („gioventù“ statt „giovent%C3%B9“; Leerzeichen bleiben %20). */
function dzUrl(html) {
  return html.replace(/(\(?)(https?:\/\/[^\s<]+)/g, (m0, open, m) => {
    const tail = (m.match(/[.,;:)»]+$/) || [''])[0];
    let u = tail ? m.slice(0, -tail.length) : m;
    // Klammer im Adressinneren („Sagra_(festa)“) gehört zur Adresse
    if (tail.startsWith(')') && /\([^)]*$/.test(u)) return dzUrl(open + u + ')') + tail.slice(1);
    try {
      u = decodeURI(u).replace(/ /g, '%20').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    } catch {
      /* ungültige Kodierung: so lassen */
    }
    const parts = u.split(/(?<=[^/:]\/)(?=[^/])|(?<==)(?=[^=])|(?=[?_]|&amp;)/);
    parts[0] = open + parts[0];
    parts[parts.length - 1] += tail;
    return `<span class="url">${parts.map(x => `<span>${x}</span>`).join('<wbr>')}</span>`;
  });
}
function druckZitatIt(c) {
  return DZ_IT.reduce((v, [re, to]) => v.replace(re, to), String(c)).replace(/\.\./g, '.').trim();
}
/* Build 34 · Druck (P4-10): Videos auf YouTube neutral angeben – „Video «Titel» · YouTube · youtu.be/ID“. Keine Verlags- oder
   Lehrwerksnamen auf Papier (Regel des Eigentümers); andere Kanäle (Sender, Behörden, Personen) bleiben genannt. */
const DQ_VERLAG = /Editore|Edizioni|Verlag|Loescher|Zanichelli|Hueber|Klett|Cornelsen|Mondadori|Pearson|\bAlma\b|Colibr[iì]|Corsi di lingua|Casa editrice|Publishing/i;
function druckVideo(s, c, T) {
  const m = /(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/.exec(s.url || '');
  if (!m) return '';
  const t = /^(.*?)(?:\s+video)?:\s+(.+?)\s*\(YouTube\)\.?$/.exec(c.trim());
  const kanal = t && !/^Video\b/.test(t[1]) && !DQ_VERLAG.test(t[1]) ? t[1].trim() : '';
  const titel = t ? t[2].trim() : (s.meta && s.meta.title) || '';
  return `${kanal ? kanal + ': ' : ''}Video${titel ? ` ${T.q[0]}${titel}${T.q[1]}` : ''} · YouTube · https://youtu.be/${m[1]}`;
}
const DQ_OWN = /^(Eigene Übung|Eigene Übungssätze|[^.]{0,60}: eigene \(daje\))/;
/* Build 38 · Druck Runde 6 (P2-4): Autorschaft und Lizenz, die bei mehreren Angaben gleich lauten (Wikipedia: „Autori: vedi
   la cronologia della voce. Licenza: CC BY-SA 4.0 (…). Adattamento con la stessa licenza.“), stehen einmal als eigene
   Zeile „[1]–[4] …“ – nicht vier Mal. Titel, Version mit Adresse und Abrufdatum bleiben je Angabe vollständig. */
const DQ_LIC = /\s*((?:Licenza|Lizenz): [^()]*?(?:\([^)]*\))?\.(?:\s*(?:Adattamento con la stessa licenza|Bearbeitung unter derselben Lizenz)\.)?)\s*$/;
const DQ_AUT = /\s*(Autori: vedi la cronologia della voce\.|Autorinnen und Autoren: siehe Versionsgeschichte(?: der Voce)?\.)/;
const dqNums = ns => {
  const out = [];
  ns.forEach(n => (out.length && out[out.length - 1][1] === n - 1 ? (out[out.length - 1][1] = n) : out.push([n, n])));
  return out.map(([a, b]) => (a === b ? `[${a}]` : b === a + 1 ? `[${a}], [${b}]` : `[${a}]–[${b}]`)).join(', ');
};
function dqBundle(full) {
  const parts = full.map(f => {
    const m = DQ_LIC.exec(f);
    if (!m) return null;
    const au = DQ_AUT.exec(f);
    const head = f.slice(0, m.index).replace(DQ_AUT, '').replace(/\s{2,}/g, ' ').trim();
    return { key: (au ? au[1] + ' ' : '') + m[1], head };
  });
  const groups = {};
  parts.forEach((p, i) => p && (groups[p.key] = groups[p.key] || []).push(i));
  const shared = Object.entries(groups).filter(([, ix]) => ix.length > 1);
  if (!shared.length) return { full, common: [] };
  const out = full.slice();
  const common = shared.map(([k, ix]) => {
    ix.forEach(i => (out[i] = parts[i].head.replace(/[,;:]$/, '') + (/[.)»”]$/.test(parts[i].head) ? '' : '.')));
    return { nums: dqNums(ix.map(i => i + 1)), text: k.replace('della voce.', 'di ogni voce.') };
  });
  return { full: out, common };
}
function druckQuellen(xs, L, extra = '', mode = '') {
  // Build 38 (P2-4): Kurzschlüssel ohne Texte → nur der Verweis aufs Arbeitsblatt
  const T0 = DQ_T[L] || DQ_T.de;
  const refOnly = () => ({ short: new Map(), lines: [], end: `<footer class="hb-src"><p><b class="hb-src-h">${esc(T0.h)}</b> ${esc(T0.ref)}</p></footer>` });
  if (mode === 'key') return refOnly();
  // Lösungen: Texte stehen nur auf dem Arbeitsblatt („Testo: vedi la scheda di lavoro“) – ihre Quellen ebenso
  const ext = x => (x.sources || []).some(s => s.kind === 'external');
  let textRef = '';
  if (mode === 'sol' && xs.some(x => x.reading && ext(x))) {
    xs = xs.filter(x => !x.reading);
    if (!xs.some(ext)) return refOnly();
    textRef = WS_TEXTREF[L] || WS_TEXTREF.de;
  }
  const T = DQ_T[L] || DQ_T.de;
  const full = [];
  const short = new Map();
  let own = false, ownText = false;
  const lizenz = c => (c.match(/Lizenz: (CC [A-Z-]+(?: \d\.\d)?|[^.(;]{3,40}?)(?: \(|[.;])/) || [])[1] || '';
  xs.forEach(x => {
    let list = x.sources || [];
    if (x.catalog?.tags?.includes('cils') && list.some(s => s.kind === 'external')) list = list.filter(s => s.kind === 'external');
    const refs = [];
    list.forEach(s => {
      const c = visibleText(s.citation || '').trim();
      if (!c) return;
      if (s.kind === 'own' && DQ_OWN.test(c) && !/KI-|CILS/.test(c)) {
        own = true;
        if (x.reading && (x.reading.origin === 'own' || !list.some(z => z.kind === 'external'))) ownText = true;
        return;
      }
      const yt = druckVideo(s, c, T);
      let f = yt || druckZitat(L === 'it' ? SRC_IT.reduce((v, [re, to]) => v.replace(re, to), c) : c);
      // Build 35: italienisches Blatt → vollständige Angabe auf Italienisch
      if (!yt && L === 'it') f = druckZitatIt(f);
      if (!yt && s.url && !f.includes(s.url) && /youtube|https?:/.test(s.url)) f += ' ' + s.url;
      let n = full.indexOf(f);
      if (n < 0) n = full.push(f) - 1;
      if (s.kind === 'external') refs.push({ n: n + 1, s, c, yt, f });
    });
    if (!refs.length) return;
    // Kurzzeile: Titel und Seite aus meta, sonst der Anfang der Angabe (bis „abgerufen“, Adresse oder Bearbeitungsvermerk)
    short.set(
      x.id,
      refs
        .map(({ n, s, c, yt, f }) => {
          // Build 34 (P4-10): Video neutral – „Video «Titel» · YouTube“
          if (yt) return `${esc(yt.replace(/ · https:\/\/\S+$/, ''))} · ${esc(T.full)} [${n}]`;
          const facts = /^Sachangaben nach:/.test(c);
          let k;
          if (s.meta && s.meta.title) k = `${T.q[0]}${dzInnen(L === 'it' ? druckZitatIt(s.meta.title) : s.meta.title, L)}${T.q[1]}${s.meta.site ? ', ' + s.meta.site : ''}`;
          else if (L === 'it') {
            k = f.replace(/^(?:Dati da|Testo(?: \(Fonte [A-Z]\))?|Frasi tratte da):?\s*/, '').split(/,? consultato|\. Testo originale|\. Le condizioni|: https?:|\. Licenza|\. Video \(|, versione/)[0].trim();
            if (k.length > 110) k = dzKurz(k);
          } else {
            k = c.replace(/^(Sachangaben nach|Text nach|Text):\s*/, '').split(/,? abgerufen|\. Eigener Text|\. Besuchsb|: https?:|\. Lizenz|\. Video \(/)[0].trim();
            if (k.length > 110) k = dzKurz(k);
          }
          const lz = lizenz(c);
          return `${esc(facts ? T.facts : T.text)}: ${esc(k)}${lz ? ' · ' + esc(lz) : ''} · ${esc(T.full)} [${n}]`;
        })
        .join('<br>')
    );
  });
  const B = dqBundle(full);
  const lines = B.full.map((f, i) => `<p><span class="qn">[${i + 1}]</span> ${dzUrl(esc(f))}</p>`);
  B.common.forEach(c => lines.push(`<p><span class="qn">${c.nums}</span> ${dzUrl(esc(c.text))}</p>`));
  const tail = [own ? (ownText ? T.ownT : T.own) : '', extra, textRef ? textRef + '.' : ''].filter(Boolean).join(' ');
  if (tail) lines.push(`<p>${esc(tail)}</p>`);
  // Überschrift in der ersten Zeile (nie allein am Seitenende)
  if (lines.length) lines[0] = lines[0].replace('<p>', `<p><b class="hb-src-h">${esc(T.h)}</b> `);
  return { short, lines, end: lines.length ? `<footer class="hb-src">${lines.join('')}</footer>` : '' };
}
/* Build 38 · Druck Runde 6 (P3-3): Tabellen aus Paaren „scrivere → scrissi“ im Regelkasten – ein Paar bricht nie zwischen
   Grundform und Form um (höchstens nach einem Komma der Formenreihe: „essere → fui, fosti, …“). */
function wsRegelPaare(html) {
  return String(html).replace(/(<td[^>]*>)([^<]*?\S)\s+→\s+([^\s<,]+,?)/g, (m, td, a, b) => `${td}<span class="nw">${a} → ${b}</span>`);
}
/* Build 34 · Druck (P4-17): Bei Lese-, Schreib- und Sprachmittlungsaufgaben ist der Kasten ein Tipp (Redemittel, Vorgehen), keine Regel */
const WS_TIPP = { de: 'Tipp', it: 'Consigli', en: 'Tips', fr: 'Conseils', es: 'Consejos' };
const WS_TEXTREF = { it: 'Testo: vedi la scheda di lavoro', en: 'Text: see the worksheet', fr: 'Texte : voir la fiche de travail', es: 'Texto: ver la ficha de trabajo', de: 'Text: siehe Arbeitsblatt' };
/* Build 13 (R13-03): Erklärung im Lösungsblatt gesetzt wie in der App (**fett** → fett), Prüfpunkte als Liste. */
function hbExHTML(x, q, L) {
  const sc = typeof selbstcheckHTML === 'function' ? selbstcheckHTML(x, q, { lesen: true, blatt: L === 'de' ? 'de' : L === 'it' ? 'it' : '' }) : '';
  // Build 14 (D14-11): freie Schreibaufgabe Kl. 8–11 ohne eigene Liste → Prüfliste der Textsorte (deutsch, daher nicht auf dem italienischen Blatt)
  const ts = !sc && L !== 'it' && typeof tsCheckHTML === 'function' ? tsCheckHTML(x, q, { lesen: true, blatt: 'de' }) : '';
  if (!sc && typeof hbExDup === 'function' && hbExDup(q)) return '';
  const ex = sc ? '' : hbErkl(q, L); // Build 44 (17): in der Sprache des Blatts
  return sc ? `<div class="hb-ex hb-sc-list">${sc}</div>` : `${ex ? `<p class="hb-ex">${ex}</p>` : ''}${ts ? `<div class="hb-ex hb-sc-list">${ts}</div>` : ''}`;
}
/* Build 14 (Ausbau 3): Läuft für diese Mappe eine Klassensitzung (Code aus klCreate, höchstens 30 Tage alt), trägt das
   Aufgabenblatt oben den QR-Code der Sitzung – Papier und iPad in einer Stunde, Abwesende haben Blatt und Link. */
const wsSession = () => {
  const u = wsDraft.used;
  return u && u.code && Date.now() - new Date(u.at).getTime() < 30 * 864e5 && typeof klLink === 'function' ? u : null;
};
const WS_SESSION_TXT = {
  de: ['Klassensitzung', 'QR-Code scannen: dieselben Aufgaben auf dem Tablet, Ergebnisse gehen an deine Lehrkraft.'],
  it: ['Lezione in classe', 'Scansiona il codice QR: gli stessi esercizi sul tablet, i risultati arrivano all’insegnante.']
};
/* Build 38 · Druck Runde 6 (P1-5): Folgen von mindestens drei Kurzantworten mit demselben Auftrag und wechselndem Wort
   („Sostituisci con il contrario richiesto: «chiaro».“ × 13) werden auf Papier EIN Auftrag mit einer Liste der Wörter
   (je mit Nummer und Lücke, zweispaltig, wenn es passt) – keine 13 Aufgaben mit je einer vollen Linie. Ein Satz davor in der
   ersten Teilaufgabe („Scrivi il contrario della parola indicata.“) wird der Auftrag. Nummern und Schlüssel bleiben gleich. */
function wsDrill(x) {
  const de = instrFor(x.language) === 'de';
  const qs = x.questions || [];
  const parse = q => {
    if (!['short_answer'].includes(q.type) || q.items || q.options) return null;
    const pr = String((de && q.promptHelp) || q.prompt || '').replace(QUESTION_PHASE, '').replace(/^\s*(?:\*\*)?(?:Satz|Frase|Sentence|Phrase)\s+\d+(?:\*\*)?\s*:\s*/i, '');
    const lines = pr.split('\n').map(l => l.trim()).filter(Boolean);
    const m = /^(.*?)\s*:?\s*[«„“"]([^«»„“”"]{1,40})[»“”"]\s*[.?!]?\s*$/.exec(lines[lines.length - 1] || '');
    if (!m || !m[1] || m[1].length > 90) return null;
    return { pre: m[1].replace(/\s*:$/, '').trim(), word: m[2].trim(), before: lines.slice(0, -1).join(' ') };
  };
  const P = qs.map(parse);
  const out = [];
  for (let i = 0; i < qs.length; ) {
    let j = i + 1;
    while (P[i] && P[j] && P[j].pre === P[i].pre && !P[j].before) j++;
    if (P[i] && j - i >= 3) {
      const head = P[i].before || P[i].pre.replace(/[.,;]$/, '') + ':';
      out.push({ a: i, b: j, head, words: P.slice(i, j).map(p => p.word), lang: de && qs[i].promptHelp ? 'de' : x.language || 'it' });
      i = j;
    } else i++;
  }
  return out;
}
/* Build 38 (P2-5): Buchstaben der Teilaufgaben ohne „l“ (in der Druckschrift kaum von „1“ zu unterscheiden): a … k, m … */
const WS_ABC = 'abcdefghijkmnopqrstuvwxyz';
const WS_NIV = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
function wsNiveaus(xs) {
  const v = [...new Set(xs.map(x => x.level).filter(Boolean))];
  const k = v.map(l => WS_NIV.indexOf(String(l).slice(0, 2))).filter(i => i >= 0).sort((a, b) => a - b);
  if (k.length !== v.length) return v.join(', ');
  return k.length > 1 ? `${WS_NIV[k[0]]}–${WS_NIV[k[k.length - 1]]}` : WS_NIV[k[0]] || '';
}
function wsSheetHTML(sheets, sol, { title = '', rule = true, session = null } = {}) {
  const lists = sheets.map(s => s.map(id => (typeof id === 'string' ? findTask(id) : id)).filter(Boolean)).filter(s => s.length);
  const all = lists.flat();
  if (!all.length) return '<div class="hb"><p>Keine Übungen.</p></div>';
  const lang = all[0].language;
  const L = instrFor(lang) === 'de' ? 'de' : lang;
  const t = HB_TXT[L] || HB_TXT.de;
  const w = WS_T[L] || WS_T.de;
  instrCtx = lang;
  let no = 0, total = 0;
  const ruleShown = new Set();
  // Build 33 · Druck (P3-01): Titel ohne „(2)“; stehen mehrere Teile mit gleichem Titel auf dem Blatt, zählen sie in der
  // Reihenfolge des Blatts (1), (2) … – nie „(2)“ vor „(1)“.
  const base = x => druckTitel(plainRich(x.title));
  const seen = {}, count = {};
  all.forEach(x => (count[base(x)] = (count[base(x)] || 0) + 1));
  const exTitle = new Map(all.map(x => [x, count[base(x)] > 1 ? `${base(x)} (${(seen[base(x)] = (seen[base(x)] || 0) + 1)})` : base(x)]));
  const key = sol === 2;
  const langName = L === 'de' ? portalLang(lang) : { it: 'Italiano', en: 'English', fr: 'Français', es: 'Español' }[lang] || portalLang(lang);
  // Build 38 · Druck Runde 6 (P2-4): Mappe mit mehreren Blättern – Quellen je Blatt am Blattende (die Kopie wird blattweise
  // verteilt), Zählung [1] … je Blatt. Schlüssel und Lösungen verweisen aufs Arbeitsblatt.
  const perSheet = lists.length > 1 && !sol;
  const QS = perSheet ? lists.map(s => druckQuellen(s, L)) : null;
  const Q = perSheet ? { short: new Map(QS.flatMap(q => [...q.short])), end: '' } : druckQuellen(all, L, '', key ? 'key' : sol ? 'sol' : '');
  const multi = all.length > 1;
  const body = lists
    .map((items, k) => {
      const head = lists.length > 1 ? `<li class="hb-phase hb-sheet" data-top="${esc([langName, wsNiveaus(items)].filter(Boolean).join(' · '))}">${esc(w[2])} ${k + 1}</li>` : '';
      // Nummerierung: mehrere Übungen → jede Übung eine Nummer, ihre Teilaufgaben a, b, c (je Blatt neu);
      // eine einzige Übung → Aufgaben 1, 2, 3
      let exN = 0;
      return (
        head +
        items
          .map(x => {
            exN++;
            hbBelegCtx = x;
            const xt = esc(exTitle.get(x));
            const pts = x.questions.reduce((s, q) => s + hbPoints(q, x), 0);
            hbKeyCtx = { down: false };
            hbHeadCtx = { x: null, p: '', hints: new Set() };
            if (key) {
              // Schlüssel: Übungstitel mit Punkten, darunter je Teilaufgabe eine Zeile; eine Aufgabe → eine Zeile mit Titel
              // Build 34 (P4-11): aufeinanderfolgende kurze offene Antworten (a–j) als eine Fließzeile
              const kurz = [];
              // Build 38 (P1-3): ein einzelner Eintrag ist eine normale Schlüsselzeile (Buchstabe in der Nummernspalte)
              const flush = () => (kurz.length > 1 ? hbKeyLiKurz(kurz.splice(0), t, x) : kurz.length ? hbKeyLi(...(([q, n]) => [q, t, n])(kurz.pop())) : '');
              const rows = x.questions
                .map((q, qi) => {
                  no++;
                  total += hbPoints(q, x);
                  const sub = hbAufgNr(x, qi, { multi, no });
                  if (!multi) return hbKeyLi(q, t, sub);
                  if (x.questions.length === 1) return hbKeyLi(q, t, exN, xt);
                  const kth = qi ? '' : `<li class="hb-phase hb-ex-title hb-kth"><span class="hb-exn">${exN}</span>${xt}${pts ? `<small>${esc(t.pt(pts))}</small>` : ''}</li>`;
                  if (hbKurz(q) && !hbTeilB(q)) {
                    kurz.push([q, sub]);
                    return kth;
                  }
                  return kth + flush() + hbKeyLi(q, t, sub);
                })
                .join('');
              return rows + flush();
            }
            // Nur eine Übung: deren Titel steht schon als Überschrift oben, kein zweiter Abschnittstitel
            const sec = !multi ? '' : `<li class="hb-phase hb-ex-title"><span class="hb-exn">${exN}</span>${xt}${x.grammar && x.grammar.topicTitle.length <= 40 && hbNormT(x.grammar.topicTitle) !== hbNormT(druckTitel(x.title)) /* Build 47 (D47-19) */ ? `<small>${esc(x.grammar.topicTitle)}</small>` : ''}</li>`; // Build 29 (D28-09): langes Etikett weglassen statt auf Papier abschneiden
            const r = rule && x.grammar?.rule && !sol && !ruleShown.has(x.grammar.topic) && ruleShown.add(x.grammar.topic) ? `<li class="hb-rule" lang="${esc(x.language || 'it')}"><b lang="${esc(L)}">${esc(x.reading || /sprachmittlung|kolloquium|scrittura|leseverstehen/.test(x.id) ? WS_TIPP[L] || WS_TIPP.de : w[4])}</b>${wsRegelPaare(ruleHTML(x.grammar.rule, x.language))}</li>` : '';
            const link = x.kind === 'listening' && x.media?.type !== 'speech' ? `<li class="hb-note${!sol && typeof qrSVG === 'function' ? ' hb-note-qr' : ''}">${!sol && typeof qrSVG === 'function' ? `<i class="hb-qr">${qrSVG(dajeLinkBase().href + '?hoeren=' + encodeURIComponent(x.id), 'QR')}</i>` : ''}<span><b>${esc(w[3])}:</b> ${dzUrl(esc(dajeLinkBase().href + '?hoeren=' + encodeURIComponent(x.id)))}${hbWeb(x) ? `<br><b>${esc(hbWebLabel(L))}:</b> ${dzUrl(esc(hbWeb(x)))}` : ''}</span></li>` : '';
            // Build 13 (R13-14): Das Lösungsblatt wiederholt den Ausgangstext nicht (Papier), es verweist aufs Arbeitsblatt.
            const srck = Q.short.get(x.id) || '';
            const reading = sol && x.reading ? `<li class="hb-note hb-textref">${esc(WS_TEXTREF[L] || WS_TEXTREF.de)}${multi ? ` (${exN})` : ''}</li>` : hbReading(x, srck);
            // Kurz-Quelle eines Lückentexts ohne eigenen Lesetext: direkt unter der Übung (bleibt bei ihr)
            const srcLi = srck && !x.reading && !sol ? `<li class="hb-srck-li"><div class="hb-srck">${srck}</div></li>` : '';
            // Build 13 (R13-06): Sprachmittlung (ein Schreibauftrag zu einem Lesetext): erst der Auftrag, dann der Text,
            // dann die Schreiblinien – „Leggi prima il compito“.
            const auftragZuerst = !sol && x.reading && x.questions.length === 1 && x.questions[0].type === 'open_answer';
            // Build 38 (P1-5): gleicher Auftrag mit wechselndem Wort → ein Auftrag, darunter die Wörter mit eigener Lücke
            const groups = auftragZuerst ? [] : wsDrill(x);
            const gEnd = {};
            const qs = x.questions
              .map((q, qi) => {
                if (gEnd[qi]) return '';
                const g = groups.find(z => z.a === qi);
                if (g) {
                  const rows = [];
                  let gp = 0;
                  const first = `${multi ? exN : ''}${hbAufgNr(x, qi, { multi, no: no + 1 })}`;
                  for (let j = g.a; j < g.b; j++) {
                    no++;
                    const qq = x.questions[j];
                    total += hbPoints(qq, x);
                    gp += hbPoints(qq, x);
                    rows.push({ n: hbAufgNr(x, j, { multi, no }), stem: rich(g.words[j - g.a]), ans: qq.modelAnswer || qq.acceptedAnswers?.[0] || '' });
                    if (j > g.a) gEnd[j] = true;
                  }
                  const ex = sol && [...new Set(x.questions.slice(g.a, g.b).map(z => z.explanation || ''))];
                  const exHTML = ex && ex.length === 1 && ex[0] ? hbExHTML(x, x.questions[g.a], L) : '';
                  return `<li class="hb-q hb-drill"${` lang="${esc(x.language || 'it')}" data-no="${esc(first)}"`}><div class="hb-qh g${hbPtsOn() && gp ? ' has-pts' : ''}"><b class="n"></b><div class="hb-p" lang="${esc(g.lang)}">${rich(g.head)}</div>${hbPtsHTML(gp)}</div>${hbScRows(rows, !!sol)}${exHTML}</li>`;
                }
                no++;
                total += hbPoints(q, x);
                // Teilaufgabe: a, b, c … (bei nur einer Aufgabe in der Übung keine eigene Marke)
                const sub = hbAufgNr(x, qi, { multi, no });
                const m = q.prompt.match(QUESTION_PHASE);
                const prompt = m ? q.prompt.slice(m[0].length) : q.prompt;
                // Build 34 · Druck (P4-04): Nummer für die Marke „Fortsetzung“ auf der Folgeseite
                const dno = esc(hbTeilB(q)?.nr || (multi ? `${exN}${sub}` : sub));
                const ql = ` lang="${esc(x.language || 'it')}" data-no="${dno}"`;
                // Schreiblinien nach dem Text: mit Nummer und „Deine Antwort“, damit sie auch allein auf einer Seite zuordenbar sind
                // Build 38 (P2-2): langer Text auf Linienpapier → die Linien hier sind „Appunti“, nicht „La tua risposta“
                if (auftragZuerst) {
                  let lb = hbBody(q, t, false);
                  const notes = /class="hb-paper"/.test(lb);
                  if (notes) lb = lb.replace(/<div class="hb-notes-h"[^>]*>[^<]*<\/div>/, '');
                  return `<li class="hb-auftrag${multi && !sub ? ' hb-q-solo' : ''}"${ql}>${hbHead(x, q, sub, t, prompt, sol)}</li>${reading}<li class="hb-q hb-schreiblinien"${ql}><div class="hb-qh hb-qh-lines"><b class="n">${hbTeilB(q)?.nr || sub || exN}</b><span class="hb-fts">${esc(notes ? hbLbl(L).notes : hbLbl(L).ans)}</span></div>${lb}</li>`;
                }
                return `<li class="hb-q${multi && !sub ? ' hb-q-solo' : ''}"${ql}${multi && x.questions.length > 1 ? ` data-exg="${k}-${exN}"` : ''}>${hbHead(x, q, sub, t, prompt, sol)}${hbBody(q, t, !!sol)}${sol && q.explanation ? hbExHTML(x, q, L) : ''}</li>`;
              })
              .join('');
            return sec + r + link + (auftragZuerst ? '' : reading) + qs + srcLi;
          })
          .join('') +
        (QS ? QS[k].lines.map((l, i) => `<li class="hb-srcl${i ? '' : ' hb-srcl-1'}">${l}</li>`).join('') : '')
      );
    })
    .join('');
  // Build 38 (P2-5): Niveaus sortiert und als Spanne („A1–B2“); im Kopf eines Blatts der Mappe nur dessen eigene Niveaus
  const levels = wsNiveaus(all);
  // Mehrere Übungen: kompakter Fließsatz (Kopierkosten), kurze Übungen bleiben beim Seitenumbruch zusammen (dialog.js)
  // Build 32 · Druck (WP4): Metazeile statt „theisapps · daje“ (die Marke steht im Fuß), keine grauen Etiketten.
  const h1 = title && !(all.length === 1 && title === all[0].title) ? title : all.length === 1 ? exTitle.get(all[0]) : w[0];
  return `<div class="hb${key ? ' hb-compact' : ''}${multi ? ' hb-flow' : ''}" lang="${esc(L)}" data-l="${esc(L)}" data-name="${sol ? '' : esc(t.name)}"><header class="hb-top"><b>${esc([langName, levels].filter(Boolean).join(' · '))}</b><span>${esc(sol ? (key ? t.kKey : w[1]) : w[0])}</span></header>
  <h1${(() => { const hl = all.length === 1 && (h1 === exTitle.get(all[0]) || h1 === all[0].title) ? lang : h1 === w[0] ? L : ''; return hl ? ` lang="${esc(hl)}"` : ''; })()}>${esc(plainRich(h1))}</h1>
  ${key ? hbKeyMark(L, t, total) : ''}
  ${sol ? '' : `<div class="hb-id"><span>${esc(t.name)}</span><span>${esc(t.cls)}</span><span>${esc(t.date)}</span></div>`}
  ${!sol && session && typeof qrSVG === 'function' ? `<div class="hb-session"><div class="hb-session-qr">${qrSVG(klLink(session.code), 'QR-Code zur Klassensitzung')}</div><p><b>${esc((WS_SESSION_TXT[L] || WS_SESSION_TXT.de)[0])}</b><span>${esc((WS_SESSION_TXT[L] || WS_SESSION_TXT.de)[1])}</span><span class="hb-session-url">${esc(klLink(session.code).replace(/^https?:\/\//, ''))}</span></p></div>` : ''}
  <ol class="hb-list${key ? ' hb-keylist' : ''}">${body}</ol>
  ${Q.end}
  ${docFooter()}</div>`;
}
function wsPrint(sol) {
  if (!wsKnown().length) return toast('Die Unterrichtsmappe ist noch leer.');
  docCurrent = { kind: 'worksheet', solutions: sol };
  wsArchive('pdf');
  const side =
    dlgBlock('Ausgabe', dlgAusgabe('data-ws-mode', 'ws-mode', sol)) +
    dlgBlock('Sprache der Anweisungen', dlgSeg('data-instr="pref"', 'instr', [['target', 'Zielsprache'], ['de', 'Deutsch']], instrPref)) +
    dlgBlock('Gestaltung', dlgDesigns()) +
    dlgBlock(
      'Zusätze',
      dlgZusaetze(
        wsKnown().map(findTask),
        `${wsKnown().some(id => findTask(id)?.grammar?.rule) ? `<label class="dlg-check"><input type="checkbox" data-ws-opt="rule" ${wsDraft.rule ? 'checked' : ''}><span>Merkkästen mitdrucken <small class="muted">(nur im Arbeitsblatt)</small></span></label>` : ''}${wsSession() ? `<label class="dlg-check"><input type="checkbox" data-ws-opt="sqr" ${wsDraft.sessionQr !== false ? 'checked' : ''}><span>QR-Code der Klassensitzung <small class="muted">(${esc(wsSession().title || '')})</small></span></label>` : ''}`
      ) + '<button class="button secondary dlg-wide" data-ws-open="1">Zusammenstellung ändern</button>'
    );
  dlgShow({ title: wsDraft.title || 'Arbeitsblatt', side, paper: wsSheetHTML(wsDraft.sheets, sol, { title: wsDraft.title, rule: wsDraft.rule, session: wsDraft.sessionQr !== false ? wsSession() : null }) });
}
/* Einzelne Grammatikübung (Material und Druck): gleiches Layout wie die Mappe. */
{
  const base = hbHTML;
  hbHTML = function (x, sol) {
    // Build 12 (L6): Verrät der Merkkasten die Lösungen, wird er nur auf eigenen Wunsch mitgedruckt.
    return x.kind === 'grammar' ? wsSheetHTML([[x]], hbOpt.compact ? 2 : sol ? 1 : 0, { title: x.title, rule: hbRuleOn(x) }) : base(x, sol);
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

/* Build 12 (L6): Merkkasten, der Lösungen verrät – Hinweis in der Mappe (nur wenn „Merkkästen mitdrucken“ an ist) und
   Vorgabe „nicht mitdrucken“ beim Einzeldruck. Eine eigene Wahl im Druckfenster gilt (hbOpt.rule true/false). */
function hbRuleOn(x) {
  if (hbOpt.rule === true || hbOpt.rule === false) return hbOpt.rule;
  return !(typeof ruleReveals === 'function' && ruleReveals(x));
}
function wsRuleWarnHTML() {
  if (typeof ruleReveals !== 'function') return '';
  const t = wsKnown()
    .map(findTask)
    .filter(ruleReveals);
  if (!t.length) return '';
  return `<p class="ws-rule-warn small" id="ws-rule-warn"${wsDraft.rule ? '' : ' hidden'}><span>Der Merkkasten verrät hier die Lösungen:</span> ${t.map(x => `<span lang="${esc(x.language)}">„${esc(x.title)}“</span>`).join(', ')}</p>`;
}

/* ---------- Build 12 (L7): Vertretung in 1 Minute ----------
   Für fachfremde Vertretungen: nur zwei Fragen, die man aus dem Vertretungsplan bzw. Klassenbuch beantworten kann
   (Klasse, Stoff bis Lektion – vorgeschlagen nach dem zuletzt geöffneten Thema oder nach dem Datum im Schuljahr).
   Gezogen werden nur Übungen, die sich selbst korrigieren (keine offenen Antworten) und nicht „schwer“ sind.
   Danach: Arbeitsblatt, Lösungsblatt, QR-Code, drei Sätze für die Klasse und ein ehrlicher Satz zur Rückmeldung.
   Bestehende Wege (Mappe, Druck, Klassenlink); keine Datenbankänderung. */
let vt = null; // { band, upto, src, picks }
function vtDateUnit(units) {
  const real = units.filter(u => u >= 1);
  if (!real.length) return 0;
  const d = new Date();
  const y = d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1;
  const start = new Date(y, 8, 12), end = new Date(y + 1, 6, 20);
  const f = Math.min(1, Math.max(0, (d - start) / (end - start)));
  return real[Math.max(1, Math.min(real.length, Math.round(f * real.length))) - 1];
}
function vtDefaults(band) {
  const units = wsqUnits(band);
  const last = wsqUptoDefault(band);
  if (last) return { upto: last, src: 'zuletzt' };
  const u = vtDateUnit(units);
  return u ? { upto: u, src: 'datum' } : { upto: 0, src: '' };
}
const vtSelfCheck = x => x && x.kind === 'grammar' && x.grammar?.difficulty !== 'schwer' && !(x.questions || []).some(q => q.type === 'open_answer');
function vtPool() {
  const ids = new Set(wsqAllTopics().filter(t => grYear(t.band) === vt.band && (!vt.upto || (wsqUnitNo(t) >= 0 && wsqUnitNo(t) <= vt.upto))).map(t => t.id));
  const by = {};
  contentList('grammar')
    .filter(x => x.language === wsQuick.lang && ids.has(x.grammar.topic) && vtSelfCheck(x))
    .forEach(x => (by[x.grammar.topic] ||= []).push(x));
  return Object.values(by);
}
function vtShuffle() {
  const rnd = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(z => z[1]);
  const groups = rnd(vtPool().map(rnd));
  const out = [];
  for (let round = 0; out.length < 5 && groups.some(g => g.length > round); round++)
    for (const g of groups) {
      if (out.length >= 5) break;
      if (g[round]) out.push(g[round].id);
    }
  vt.picks = out;
}
function vtTitle() {
  return 'Vertretung · ' + wsYear(vt.band).replace(/ · .*/, '') + (vt.upto ? ' · bis Lektion ' + vt.upto : '');
}
function vtDialog(fresh) {
  if (!vt || fresh) {
    const band = wsQuick.band >= 1 && wsQuick.band <= 5 ? wsQuick.band : wsqBand0();
    vt = { band, ...vtDefaults(band), picks: [] };
  }
  let d = $('vt-dialog');
  if (!d) {
    d = document.createElement('dialog');
    d.id = 'vt-dialog';
    d.className = 'vt-dialog';
    d.setAttribute('aria-labelledby', 'vt-title');
    document.body.append(d);
  }
  const units = wsqUnits(vt.band);
  const chip = (k, v, label, on) => `<button type="button" class="chip" data-vt="${k}" data-v="${v}" aria-pressed="${on}">${label}</button>`;
  const src = !vt.upto ? '' : vt.src === 'zuletzt' ? 'Vorgeschlagen nach dem Thema, das auf diesem Gerät zuletzt geöffnet wurde.' : 'Vorgeschlagen nach dem Datum im Schuljahr. Steht im Klassenbuch etwas anderes, tippe die Lektion an.';
  const picks = vt.picks.map(findTask).filter(Boolean);
  const acc = typeof ACC !== 'undefined' && ACC.user && typeof accIsTeacher === 'function' && accIsTeacher();
  const result = picks.length
    ? `<section class="vt-result" aria-labelledby="vt-res-h"><h3 id="vt-res-h">${plural(picks.length, 'Übung', 'Übungen')} für die Stunde</h3>
      <ol class="vt-list">${picks.map(x => `<li><b lang="${esc(x.language)}">${esc(x.title)}</b><small><span lang="${esc(x.language)}">${esc(x.grammar.topicTitle)}</span> · <span>${esc({ leicht: 'Stufe 1', mittel: 'Stufe 2' }[x.grammar.difficulty] || '')}</span> · <span class="ws-size">${wsSize(x)}</span></small></li>`).join('')}</ol>
      <div class="vt-out"><button type="button" class="button primary" data-vt-print="0">Arbeitsblatt (PDF)</button><button type="button" class="button secondary" data-vt-print="1">Lösungsblatt (PDF)</button><button type="button" class="button secondary" data-vt-link>Mit Klasse teilen</button><button type="button" class="quiet" data-vt-go>Andere Übungen</button></div>
      <div class="vt-say"><h3>Das sagst du der Klasse</h3><ol><li>„Scannt den QR-Code mit dem iPad oder nehmt das Arbeitsblatt.“</li><li>„Bearbeitet die Übungen der Reihe nach. Nach ‚Antworten korrigieren‘ seht ihr, was richtig ist.“</li><li>„Wer fertig ist, vergleicht mit dem Lösungsblatt und schreibt auf, was noch unklar ist.“</li></ol></div>
      <div class="vt-back"><h3>Rückmeldung an die Fachlehrkraft</h3><p class="small">${
        acc
          ? '„Mit Klasse teilen“ startet eine Sitzung in deinem Konto. Nach der Stunde siehst du unter „Klassensitzungen“ → „Übersicht“, wer wie weit ist und wo es die meisten Fehler gab. Die Ergebnisse sieht nur das Konto, das die Sitzung gestartet hat: Soll die Fachlehrkraft sie direkt sehen, startet sie die Sitzung vorher selbst und gibt dir die Adresse der Sitzung.'
          : 'Ohne Anmeldung kommen die Ergebnisse nicht zurück, sie bleiben auf den Geräten der Lernenden. Lass am Ende alle auf dem Arbeitsblatt notieren, was die Korrektur angezeigt hat, und sammle die Blätter für die Fachlehrkraft ein.'
      }</p></div></section>`
    : '';
  d.innerHTML = `<div class="dialog-head"><h2 id="vt-title">Vertretungsstunde</h2><button class="button secondary" data-close="vt-dialog">Schließen</button></div>
    <p class="muted small vt-lead">Du musst kein Italienisch können: Die Klasse arbeitet selbstständig, die Übungen korrigieren sich selbst.</p>
    <div class="vt-step"><span class="vb-label">1 · Klasse</span><div class="chip-row" role="group" aria-label="Klasse">${[1, 2, 3, 4, 5].map(b => chip('band', b, esc(wsYear(b)), vt.band === b)).join('')}</div></div>
    ${units.length > 1 ? `<div class="vt-step"><span class="vb-label">2 · Stoff bis Lektion</span><div class="chip-row" role="group" aria-label="Stoff bis Lektion">${units.map(u => chip('upto', u, esc(wsqUnitLabel(vt.band, u)), vt.upto === u)).concat([chip('upto', 0, 'ganzes Jahr', !vt.upto)]).join('')}</div>${src ? `<p class="small muted vt-src">${src}</p>` : ''}</div>` : ''}
    ${picks.length ? '' : `<div class="vt-act"><button type="button" class="button primary large" data-vt-go>Stunde zusammenstellen</button></div>`}
    ${result}
    <p class="vt-custom"><button type="button" class="quiet" data-vt-custom>Selbst anpassen (Unterrichtsmappe)</button></p>`;
  if (!d.open) d.showModal();
}
// Übungen der Vertretung in die Mappe (die bisherige Mappe wird unter „Frühere Mappen“ gesichert)
function vtToMappe() {
  const same = wsAll().length === vt.picks.length && vt.picks.every(id => wsAll().includes(id));
  if (!same) {
    wsArchive('ersetzt');
    wsDraft = { title: vtTitle(), sheets: [vt.picks.slice()], rule: false, ruleSet: wsDraft.ruleSet };
    wsSave();
  }
}
document.addEventListener('click', e => {
  const t = e.target.closest?.('#vt-dialog [data-vt], #vt-dialog [data-vt-go], #vt-dialog [data-vt-print], #vt-dialog [data-vt-link], #vt-dialog [data-vt-custom]');
  if (!t || !vt) return;
  if (t.dataset.vt === 'band') {
    vt = { band: Number(t.dataset.v), ...vtDefaults(Number(t.dataset.v)), picks: [] };
    return vtDialog();
  }
  if (t.dataset.vt === 'upto') {
    vt.upto = Number(t.dataset.v);
    vt.src = '';
    vt.picks = [];
    return vtDialog();
  }
  if (t.hasAttribute('data-vt-go')) {
    vtShuffle();
    if (!vt.picks.length) toast('Keine passenden Übungen. Bitte „ganzes Jahr“ wählen.');
    vtDialog();
    $('vt-res-h')?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    return;
  }
  if (t.hasAttribute('data-vt-print')) {
    vtToMappe();
    $('vt-dialog').close();
    return wsPrint(Number(t.dataset.vtPrint));
  }
  if (t.hasAttribute('data-vt-link')) {
    vtToMappe();
    $('vt-dialog').close();
    return typeof klLinkDialog === 'function' && klLinkDialog(vt.picks.slice(), wsDraft.title || vtTitle());
  }
  if (t.hasAttribute('data-vt-custom')) {
    $('vt-dialog').close();
    Object.assign(wsQuick, { mode: 'jahr', kind: 'grammar', band: vt.band, upto: vt.upto, picks: [], touched: true });
    wsQuickFlow = true;
    wsqShuffle();
    return wsComposer();
  }
});

/* Build 24 (L23-02): Zeilennummern auf dem Druckblatt. Nach dem Seitenumbruch je Lesetext (auch über Seiten geteilt,
   gleiche data-zn) die gesetzten Zeilen messen und jede 5. Zeile am Rand zählen; neu bei Design, Schrift, Druck. */
{
  const base = hbPaginate;
  hbPaginate = function () {
    const r = base.apply(this, arguments);
    hbZeilen();
    return r;
  };
}
function hbZeilen() {
  const sheet = $('teaching-print');
  if (!sheet) return;
  if (typeof docState !== 'undefined' && docState.zeilen === false) return; // Build 33 · Druck (WP10): abgeschaltet
  const groups = {};
  sheet.querySelectorAll('.hb-reading[data-zn]').forEach(li => (groups[li.dataset.zn] = groups[li.dataset.zn] || []).push(li));
  Object.values(groups).forEach(lis => zeilenNummern(lis));
}
/* Build 24 (L23-08): Umfang langer Aufgaben belegbar statt in Minuten: Länge des Lesetexts und, wenn der Auftrag sie
   nennt, die Zielwörter („Text ≈ 620 Wörter → 100–130 Wörter“). Keine Bearbeitungszeiten ohne Quelle. */
{
  const base = wsSize;
  wsSize = function (x) {
    const h = base(x);
    if (!x?.reading) return h;
    const w = lesetextTeile(x).worte;
    if (w < 150) return h;
    const z = (x.questions || []).map(wortZiel).find(Boolean);
    const ziel = z ? ` → <span>${z.min === 0 ? `höchstens ${z.max} Wörter` : z.min === z.max ? `ca. ${z.min} Wörter` : `${z.min}–${z.max} Wörter`}</span>` : '';
    return `<span class="ws-umfang"><span>Text ≈ ${Math.round(w / 10) * 10} Wörter</span>${ziel}</span> · ${h}`;
  };
}
/* Build 24 (L23-11): Überblick für Lehrkräfte „Noch nicht fachlich geprüft“ – eingeklappt auf der Grammatikseite:
   Zahl je Klasse, Liste nach Klasse → Thema → Übung mit Grund (fachlich, am Audio, Rechte offen) und Prüfhinweisen
   (reviewNotes), jede Übung direkt zu öffnen. Hörübungen stehen unter „Hören“. */
function pruefOffenListe() {
  const out = [];
  contentList('grammar').filter(isWorkingLesson).forEach(x => out.push({ x, g: +x.catalog?.grade || (x.grammar?.topic && grTopics().find(t => t.id === x.grammar.topic)?.band + 7) || 0, thema: x.grammar?.topicTitle || '' }));
  contentList('listening').filter(isWorkingLesson).forEach(x => out.push({ x, g: 'hoeren', thema: x.level || '' }));
  return out;
}
function pruefOffenGrund(x) {
  const r = [];
  if (isUncheckedLesson(x)) r.push(x.kind === 'grammar' || !x.media ? 'fachlich' : 'am Audio');
  if (lessonRightsOpen(x)) r.push('Rechte offen');
  if (x.kind === 'listening' && typeof listeningHiddenForLearners === 'function' && listeningHiddenForLearners(x)) r.push('für Lernende ausgeblendet');
  return r;
}
function pruefOffenHTML() {
  const list = pruefOffenListe();
  if (!list.length) return '';
  const byG = new Map();
  list.forEach(e => (byG.has(e.g) || byG.set(e.g, []), byG.get(e.g).push(e)));
  const keys = [...byG.keys()].sort((a, b) => (a === 'hoeren') - (b === 'hoeren') || a - b);
  const name = g => (g === 'hoeren' ? 'Hören' : g ? 'Kl. ' + g : 'ohne Klasse');
  const counts = keys.map(g => `<span><b>${name(g)}</b> ${byG.get(g).length}</span>`).join(' · ');
  const groups = keys
    .map(g => {
      const byT = new Map();
      byG.get(g).forEach(e => (byT.has(e.thema) || byT.set(e.thema, []), byT.get(e.thema).push(e)));
      return `<details class="po-g"><summary><b>${name(g)}</b> <small>${plural(byG.get(g).length, 'Übung', 'Übungen')}</small></summary>${[...byT.entries()]
        .map(([th, es]) => `<div class="po-t"><b>${esc(th)}</b><ul>${es.map(({ x }) => `<li><button class="quiet po-open" data-lesson="${esc(x.id)}">${esc(plainRich(x.title))}</button> <small class="po-why">${pruefOffenGrund(x).map(t => `<span>${esc(t)}</span>`).join(' · ')}</small>${(x.reviewNotes || []).length ? `<small class="po-notes">${x.reviewNotes.map(n => esc(n)).join(' ')}</small>` : ''}</li>`).join('')}</ul></div>`)
        .join('')}</details>`;
    })
    .join('');
  return `<details class="pruef-offen"><summary>Noch nicht fachlich geprüft: ${plural(list.length, 'Übung', 'Übungen')}</summary><p class="po-counts">${counts}</p><p class="small muted">Lernende sehen bei diesen Übungen einen kurzen Hinweis. Hörübungen mit offenen Rechten oder ohne Freigabe sind für Lernende ausgeblendet.</p>${groups}</details>`;
}
