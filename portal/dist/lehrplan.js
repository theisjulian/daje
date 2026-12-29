'use strict';
/*
 * daje · Kapitel und Lehrplan (Build 56): Übersicht der Grammatik als Weg durch ein Lernjahr.
 *   Kapitel    die Lektionen des Kurses in ihrer Reihenfolge, dazu der passende Wortschatz
 *   Lehrplan   dieselben Übungen, geordnet nach dem LehrplanPLUS (lehrplan-data.js)
 * Beide Ansichten haben dieselbe Form: eine Etappe ist eine Karte zum Aufklappen, ein Thema eine Zeile mit Lernstand.
 * Eigene Adresse der Lehrplan-Ansicht: ?seite=grammatik&buch=lehrplan (GR_STATE.topic === 'lehrplan').
 */
const LP_ID = 'lehrplan';
/* Ab Klasse 11 gibt es keine Kapitel mehr: dort gilt immer die Ordnung des Lehrplans. */
const lpPlan = () => !!LEHRPLAN[GR_STATE.band] && (GR_STATE.topic === LP_ID || GR_STATE.band >= 4);
const LP_LISTEN = { discussione: 'it-redemittel-discussione', analisi: 'it-redemittel-analisi', grafico: 'it-redemittel-grafico', mediazione: 'it-redemittel-mediazione', operatori: 'it-redemittel-operatori', referat: 'it-redemittel-referat', riassunto: 'it-redemittel-riassunto', citta: 'it-glossario-citta', lavoro: 'it-glossario-lavoro', legalita: 'it-glossario-legalita' };
const LP_TRAINER = { verben: ['Verben', 'Alle Zeiten üben'], zahlen: ['Zahlen, Uhrzeit, Datum', 'Hören, lesen, schreiben'], hoeren: ['Hörverstehen', 'Echte Aufnahmen'] };

/* Etappen einer Übersicht: [{ key, nr, titel, lang, info, themen: [Thema], punkte?: [{ text, links }], wort?: Lektion }] */
function lpThema(id, all) {
  const t = all.find(z => z.id === id);
  if (!t) return null;
  return grMerged([t], all)[0];
}
/* Verweis eines Lehrplanpunkts auflösen; null, wenn es das Ziel (noch) nicht gibt */
function lpZiel(ref, all) {
  if (LP_TRAINER[ref]) return { art: 'nav', id: ref, titel: LP_TRAINER[ref][0], sub: LP_TRAINER[ref][1] };
  if (ref.startsWith('w:')) {
    const [, y, anf] = ref.split(':');
    const u = lpLektionen(Number(y)).find(z => (/^\d+$/.test(anf) ? z.unit.startsWith(anf + ' ·') : z.unit.startsWith(anf)));
    return u ? { art: 'wort', id: u.coll, unit: u.unit, titel: u.unit.replace(/^(Extra( \d+)?|\d+) · /, ''), n: u.n } : null;
  }
  if (ref.startsWith('k:')) {
    const x = contentList('vocabulary').find(z => z.id === LP_LISTEN[ref.slice(2)]);
    return x ? { art: 'liste', id: 'c:' + (x.collection || 'Weitere Listen'), titel: x.title.replace(/^[^·]*· /, ''), n: x.entries.length } : null;
  }
  const t = lpThema(ref, all);
  return t ? { art: 'thema', t } : null;
}
/* gleichnamige Themen aus Klasse 12 und 13 (twins) zählen einmal */
const lpKey = l => (l.art !== 'thema' ? l.art + l.id + (l.unit || '') : l.t.twins ? [...l.t.twins].map(z => z.id || z).sort().join() : l.t.id);
const lpEinmal = links => [...new Map([...links].reverse().map(l => [lpKey(l), l])).values()].reverse();
let lpLektMemo = null;
function lpLektionen(year) {
  if (!lpLektMemo) {
    lpLektMemo = typeof wsLektionen === 'function' ? wsLektionen() : [];
    setTimeout(() => (lpLektMemo = null), 0);
  }
  return lpLektMemo.filter(u => u.book === ANNO_NAMES[year]);
}
function lpEtappen(year, all = grTopics()) {
  const plan = typeof LEHRPLAN !== 'undefined' && LEHRPLAN[year];
  if (!plan) return [];
  const drin = new Set();
  const out = plan.etappen.map((e, i) => {
    const punkte = e.p.map(([text, refs]) => ({ text, links: lpEinmal(refs.map(r => lpZiel(r, all)).filter(Boolean)) }));
    const themen = lpEinmal(punkte.flatMap(p => p.links).filter(l => l.art === 'thema')).map(l => l.t);
    themen.forEach(t => (t.twins || [t]).forEach(z => drin.add(z.id)));
    return { key: 'lp' + i, nr: i + 1, titel: e.t, info: e.z, lb: plan.code + ' ' + e.lb, g: !!e.g, punkte, themen };
  });
  // Was in keinem Punkt dieser Jahrgangsstufe steht, ist Wiederholung früherer Jahre oder Vertiefung – und heißt auch so.
  const rest = grMerged(all.filter(t => grYear(t.band) === year && !drin.has(t.id)), all).filter(t => !drin.has(t.id));
  if (rest.length) out.push({ key: 'lprest', nr: 0, titel: 'Wiederholen und vertiefen', info: 'Stoff früherer Klassen und Übungen, die über einzelne Lehrplanpunkte hinausgehen', themen: rest });
  return out;
}
/* Kapitel: Lektionen des Kurses; die übrigen Themen in wenigen, verständlich benannten Gruppen dahinter */
const LP_GRUPPEN = [
  [/^Extra 1 · In giro/, 'In giro per l’Italia', 'it'],
  [/^Extra 2 · Musica/, 'Musica italiana', 'it'],
  [/^Lehrplan · Sprachliche Mittel$|^Extra · Approfondire$/, 'Noch mehr Grammatik', 'de'],
  [/^Extra · Lehrplanthemen$/, 'Land und Leute', 'de'],
  [/Leseverstehen$|Sprachmittlung$/, 'Lesen und Sprachmittlung', 'de'],
  [/^Wiederholung/, 'Wiederholen', 'de']
];
function grKapitel(year, all = grTopics()) {
  const list = grMerged(all.filter(t => grYear(t.band) === year), all);
  const map = new Map();
  for (const t of list) {
    const m = /^(\d+) · (.+)$/.exec(t.unit || '');
    const i = m ? -1 : LP_GRUPPEN.findIndex(([re]) => re.test(t.unit || ''));
    const key = m ? 'k' + m[1] : i >= 0 ? 'g' + i : 'x' + t.unit;
    if (!map.has(key)) map.set(key, { key, nr: m ? Number(m[1]) : 0, rang: m ? Number(m[1]) : 100 + (i >= 0 ? i : 50), titel: m ? m[2] : i >= 0 ? LP_GRUPPEN[i][1] : t.unit, lang: m || (i >= 0 && LP_GRUPPEN[i][2] === 'it') ? 'it' : '', themen: [], wort: m ? lpLektionen(year).find(u => u.unit === t.unit) : null });
    map.get(key).themen.push(t);
  }
  return [...map.values()].sort((a, b) => a.rang - b.rang);
}

/* ---- Bausteine ---- */
const lpStand = t => {
  const kern = t.twins ? t.items : grKern(t);
  return { n: kern.length, d: grDone(kern) };
};
const lpRing = (d, n) => `<span class="et-ring${n && d >= n ? ' is-voll' : d ? ' is-an' : ''}" style="--p:${n ? Math.round((100 * d) / n) : 0}" aria-hidden="true"></span>`;
function lpZeile(l, { abschnitt = false, jahr = 0 } = {}) {
  if (l.art === 'thema') {
    const t = l.t, s = lpStand(t), lehr = isTeacher();
    const stufe = GR_STATE.level !== 'alle' && lehr ? t.items.filter(x => x.grammar.difficulty === GR_STATE.level).length : t.items.length;
    if (lehr && !stufe) return '';
    const wo = abschnitt && /^(Per cominciare|Parte [A-C])$/.test(t.section || '') ? `<span lang="it">${esc(t.section)}</span>` : jahr && grYear(t.band) !== jahr ? `<span>${grYearGrade(t.band)}</span>` : t.twins ? '<span>Klasse 12 und 13</span>' : '';
    const stand = lehr ? `<span>${plural(stufe, 'Übung', 'Übungen')}</span>` : s.d >= s.n && s.n ? '' : s.d ? `<span>${s.d} von ${s.n} geübt</span>` : '';
    return `<button class="et-zeile" data-gr-topic="${esc(t.id)}">${lehr ? '' : lpRing(s.d, s.n)}<span class="et-t"><b lang="${esc(t.lang || 'it')}">${esc(t.title).replace(/(^|\s)-(?=\p{L})/gu, '$1\u2011')}</b>${!lehr && s.n && s.d >= s.n ? '<span class="sr-only">Geschafft</span>' : ''}${wo || stand || grTopicEA(t) ? `<small>${[wo, stand].filter(Boolean).join(' · ')}${grTopicEA(t) ? ' ' + grEAchip() : ''}</small>` : ''}</span></button>`;
  }
  const attr = l.art === 'nav' ? `data-nav="${l.id}"` : l.art === 'wort' ? `data-lp-wort="${esc(l.id)}" data-unit="${esc(l.unit)}"` : `data-lp-liste="${esc(l.id)}"`;
  const sub = l.art === 'nav' ? `<span>${l.sub}</span>` : `<span>Wortschatz</span> · <span>${plural(l.n, 'Wort', 'Wörter')}</span>`;
  return `<button class="et-zeile is-neben" ${attr}><span class="et-ico" aria-hidden="true">${icon(l.art === 'nav' ? l.id : 'vokabeln')}</span><span class="et-t"><b${l.art === 'wort' ? ' lang="it"' : ''}>${esc(l.titel)}</b><small>${sub}</small></span></button>`;
}
function lpEtappeHTML(e, year, offen, plan) {
  const lehr = isTeacher();
  const zeilen = plan && e.punkte
    ? `<ul class="et-punkte">${e.punkte.map(p => `<li><p class="et-punkt">${esc(p.text)}</p><div class="et-links">${p.links.length ? p.links.map(l => lpZeile(l, { jahr: year })).join('') : '<p class="et-ohne">Das übt ihr im Unterricht.</p>'}</div></li>`).join('')}</ul>`
    : `<div class="et-themen">${e.themen.map(t => lpZeile({ art: 'thema', t }, { abschnitt: true, jahr: year })).join('')}${e.wort ? lpZeile({ art: 'wort', id: e.wort.coll, unit: e.wort.unit, titel: e.titel, n: e.wort.n }) : ''}</div>`;
  if (!/<button|<li/.test(zeilen)) return '';
  const st = e.themen.map(lpStand);
  const fertig = st.filter(s => s.n && s.d >= s.n).length, an = st.some(s => s.d);
  const n = plan && e.punkte ? e.punkte.length : e.themen.length;
  const meta = [`<span>${plan && e.punkte ? plural(n, 'Punkt', 'Punkte') : plural(n, 'Thema', 'Themen')}</span>`, !lehr && fertig ? `<span>${fertig === e.themen.length ? 'alle Themen geschafft' : plural(fertig, 'Thema geschafft', 'Themen geschafft')}</span>` : !lehr && an ? '<span>angefangen</span>' : ''].filter(Boolean).join(' · ');
  return `<details class="et${!lehr && fertig && fertig === e.themen.length ? ' is-fertig' : ''}" data-et="${e.key}"${offen ? ' open' : ''}><summary><span class="lj-nr${e.nr ? '' : ' is-plus'}" aria-hidden="true">${e.nr || '+'}</span><span class="et-kopf"><b${e.lang ? ` lang="${e.lang}"` : ''}>${esc(e.titel)}</b><small>${meta}</small></span></summary><div class="et-inhalt">${e.info ? `<p class="et-info">${esc(e.info)}</p>` : ''}${zeilen}</div></details>`;
}
/* Kopf eines Lernjahrs: dasselbe Bild wie im Wortschatz */
function lpKopf(year, themen, plan) {
  const st = themen.map(lpStand);
  const fertig = st.filter(s => s.n && s.d >= s.n).length;
  const p = themen.length ? Math.round((100 * fertig) / themen.length) : 0;
  const name = year === 5 ? 'Quinto e sesto anno' : ANNO_NAMES[year];
  return `<header class="ws-cover lj lj-hero gr-hero" data-vol="${Math.min(4, year)}">${window.dajeLernjahrBild ? dajeLernjahrBild(year) : ''}<div class="lj-text"><h2 class="lj-name" lang="it">${name}</h2><p class="lj-meta">${plan ? `<span>LehrplanPLUS</span> · <span>Italienisch ${LEHRPLAN[year].klasse}</span>` : `<span>${plural(themen.length, 'Thema', 'Themen')}</span>`}</p>${isTeacher() ? '' : `<div class="lj-stand${p ? '' : ' is-null'}">${p ? `<span class="lj-bar" aria-hidden="true"><i style="width:${p}%"></i></span>` : ''}<span class="lj-pz">${fertig ? `${fertig} von ${themen.length} geschafft` : 'Noch nicht begonnen'}</span></div>`}</div></header>`;
}
/* Grammatikpunkte des Lehrplans und wie viele davon eigene Übungen haben (nur gezählt, nichts behauptet) */
function lpDeckung(year) {
  const p = lpEtappen(year).filter(e => e.g).flatMap(e => e.punkte);
  return { n: p.length, d: p.filter(x => x.links.some(l => l.art === 'thema')).length };
}
function lpFuss(year) {
  const L = LEHRPLAN[year], d = lpDeckung(year);
  return `<section class="lp-fuss"><h2>So passt daje zum Lehrplan</h2><p>${d.d === d.n ? `Alle ${d.n} Punkte zu Grammatik und sprachlichen Mitteln haben Übungen.` : `${d.d} von ${d.n} Punkten zu Grammatik und sprachlichen Mitteln haben Übungen.`} <span>Was ihr besser im Unterricht übt, zum Beispiel das freie Sprechen, steht auch so da.</span></p><p class="small"><span>Grundlage: LehrplanPLUS Gymnasium Bayern, Italienisch als 3. Fremdsprache, Stand 29.12.2026.</span>${L.ea ? ' <span>Klasse 12/13: erhöhtes Anforderungsniveau.</span>' : ''} <span>Die Zuordnung stammt von daje, sie ist keine amtliche Veröffentlichung.</span></p><a class="button secondary" href="${L.url}" target="_blank" rel="noopener">Lehrplan im Original</a></section>`;
}

/* ---- Welche Etappen sind offen? Je Lernjahr und Ansicht gemerkt, solange die App offen ist ---- */
const lpOffen = new Map();
function lpOffenSet(year, plan, ets) {
  const k = (plan ? 'p' : 'k') + year;
  if (!lpOffen.has(k)) {
    // Vorschlag: die Etappe, in der zuletzt etwas geübt wurde und noch etwas offen ist, sonst die erste
    const an = ets.filter(e => e.themen.some(t => lpStand(t).d));
    const start = [...an].reverse().find(e => e.themen.some(t => lpStand(t).d < lpStand(t).n)) || (an.length ? ets[ets.indexOf(an[an.length - 1]) + 1] : null) || ets[0];
    lpOffen.set(k, new Set(start ? [start.key] : []));
  }
  return lpOffen.get(k);
}
document.addEventListener(
  'toggle',
  e => {
    const d = e.target;
    if (!d.matches?.('details.et')) return;
    const s = lpOffen.get((lpPlan() ? 'p' : 'k') + GR_STATE.band);
    if (s) d.open ? s.add(d.dataset.et) : s.delete(d.dataset.et);
  },
  true
);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-lp-wort],[data-lp-liste],[data-lp-sicht],[data-lp-punkt]');
  if (!b) return;
  if (b.dataset.lpWort) return wsOpenUnit(b.dataset.lpWort, b.dataset.unit);
  if (b.dataset.lpListe) return wsOpenUnit(b.dataset.lpListe);
  if (b.dataset.lpSicht) {
    const y = scrollY;
    grGo(b.dataset.lpSicht === 'plan' ? LP_ID : null);
    if (b.closest('.gr-sicht')) {
      scrollTo({ top: y, behavior: 'instant' });
      document.querySelector('.gr-sicht [aria-selected="true"]')?.focus({ preventScroll: true });
    }
    return;
  }
  // von der Themenseite: Lehrplan dieses Jahres, die passende Etappe offen und im Bild
  const [year, key] = b.dataset.lpPunkt.split(':');
  GR_STATE.band = Number(year);
  grSave();
  lpOffen.set('p' + year, new Set([key]));
  grGo(LP_ID);
  requestAnimationFrame(() => document.querySelector(`details.et[data-et="${key}"]`)?.scrollIntoView({ block: 'start', behavior: 'instant' }));
});
/* Themenseite: Wo steht das im Lehrplan? */
function lpBezug(t) {
  for (const year of [grYear(t.band), ...Object.keys(LEHRPLAN).map(Number)]) {
    const i = (LEHRPLAN[year]?.etappen || []).findIndex(e => e.p.some(([, r]) => r.includes(t.id)));
    if (i < 0) continue;
    const e = LEHRPLAN[year].etappen[i];
    return { year, key: 'lp' + i, etappe: e.t, code: LEHRPLAN[year].code + ' ' + e.lb, text: e.p.find(([, r]) => r.includes(t.id))[0] };
  }
  return null;
}
const lpBezugHTML = t => {
  const b = lpBezug(t);
  return b ? `<p class="gr-lp"><button class="lp-marke" data-lp-punkt="${b.year}:${b.key}"><small>Lehrplan <span>${esc(b.code.split(' ')[0])}</span></small><span class="lp-marke-t">${esc(b.text)}</span></button></p>` : '';
};
