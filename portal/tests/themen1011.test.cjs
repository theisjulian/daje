// Build 18 · Pflichtthemen Kl. 10/11 und Textersatz (themen1011): Erdbeben Friaul 1976, Nord–Süd, «Cuore» (Kl. 10),
// Falcone/Borsellino und Libera, Blog-Rezension, Themenwortschatz (Kl. 11), K16-06/-11/-13/-14/-18/-22.
// Reine Datenprüfung am gebündelten Grundstock (stock-data.js), kein Browser.
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const dist = fs.existsSync('dist/content-contract.js') ? 'dist' : 'docs';
const { validatePackage, scoreAnswer } = require('../' + dist + '/content-contract.js');
const c = {};
vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(dist, 'stock-data.js'), 'utf8').replace(/^'use strict';/, '').replace(/^const /gm, 'var ') + ';this.v=STOCK_PACKAGES;', c);
const stock = c.v;
const byId = id => {
  const x = stock.find(p => p.id === id);
  assert.ok(x, 'Paket fehlt: ' + id);
  return x;
};
let n = 0;
const ok = (cond, msg) => (assert.ok(cond, msg), n++);
const flat = s => String(s || '').replace(/\s+/g, ' ').trim();
const sc = (q, answers) => scoreAnswer(q, JSON.stringify(answers));

const NEU10 = ['g-ecco3-terremoto-m1', 'g-ecco3-terremoto-m2', 'g-ecco3-terremoto-s1', 'g-ecco3-nordsud-m1', 'g-ecco3-nordsud-s1', 'g-ecco3-romanzo-m1', 'g-ecco3-narrazione-s4'];
const NEU11 = ['g-it11-societa-m1', 'g-it11-societa-m2', 'g-it11-societa-s1', 'g-it11-arte-s2'];
const ERSETZT = { 'g-daje-202-156': 10, 'g-daje-b1b2-135': 11, 'g-daje-b1b2-138': 11, 'g-daje-b1b2-152': 11, 'g-daje-b1b2-196': 11 };

// Alle neuen und ersetzten Pakete: gültig, Arbeitsfassung, richtige Klasse, typografische Apostrophe
for (const id of [...NEU10, ...NEU11, ...Object.keys(ERSETZT)]) {
  const p = byId(id);
  const grade = NEU10.includes(id) ? 10 : NEU11.includes(id) ? 11 : ERSETZT[id];
  ok(validatePackage(p).ok, id + ': validatePackage');
  ok(['unchecked', 'checked'].includes(p.reviewStatus), id + ': reviewStatus gesetzt');
  ok(p.catalog.grade === grade, id + ': Klasse ' + grade);
  ok(!/'/.test(JSON.stringify(p.reading || {})), id + ': keine geraden Apostrophe im Lesetext');
}

// Echte Texte: jede Lektüre mit externer Quelle (CC BY-SA mit fester Version oder gemeinfrei), keine eigene Lektüre
for (const id of [...NEU10, ...NEU11, ...Object.keys(ERSETZT)]) {
  const p = byId(id);
  if (!p.reading) continue;
  ok(p.reading.origin !== 'own', id + ': Lesetext ist kein eigener Text mehr');
  const ext = p.sources.filter(s => s.kind === 'external');
  ok(ext.length >= 1 && ext.every(s => s.rights === 'cleared'), id + ': externe Quelle, Rechte geklärt');
  for (const s of ext) {
    ok(/^(Text|Ausgangstext)/.test(s.citation), id + ': Zitat beginnt mit „Text“');
    ok(/bearbeitet|gekürzt|wörtlich/i.test(s.citation), id + ': Bearbeitung genannt');
    if (/wikipedia\.org/.test(s.url)) ok(/oldid=\d+/.test(s.url) && /CC BY-SA 4\.0/.test(s.citation), id + ': Wikipedia mit oldid und CC BY-SA');
    if (/wikisource\.org/.test(s.url)) ok(/Gemeinfrei/.test(s.citation) && /gestorben/.test(s.citation), id + ': Wikisource gemeinfrei begründet');
  }
  // Belege stehen wörtlich im Text
  for (const q of p.questions) if (q.evidence) ok(flat(p.reading.text).includes(flat(q.evidence)), id + ': Beleg im Text: ' + q.evidence.slice(0, 40));
}

// Erdbeben: Zitat im Text, Dank-Brief-Aufgabe, Passiv-Umformung wertet die Musterlösung richtig
{
  ok(/«Il Friuli ringrazia e non dimentica»/.test(byId('g-ecco3-terremoto-m1').reading.text), 'Friuli: Zitat steht im Lesetext');
  const s1 = byId('g-ecco3-terremoto-s1');
  ok(s1.questions.some(q => q.type === 'open_answer' && /lettera/i.test(q.prompt)), 'Friuli: kreativer Dankesbrief');
  const q = byId('g-ecco3-terremoto-m2').questions.find(x => x.type === 'sentence_completion');
  const alle = Object.fromEntries(q.items.map(i => [i.id, i.acceptedAnswers[0]]));
  const r = sc(q, alle);
  ok(r.got === r.max, 'Friuli: Passiv-Musterlösungen voll richtig');
  ok(sc(q, { [q.items[0].id]: 'ha distrutto molti paesi' }).units[q.items[0].id] === false, 'Friuli: Aktiv bleibt falsch');
  // 202-156 (trapassato): Musterlösung mit trapassato für Vorzeitiges
  const t = byId('g-daje-202-156').questions[0];
  ok(/non avevano riportato danni/.test(t.modelAnswer) && /li aveva distrutti/.test(t.modelAnswer), '202-156: trapassato in der Musterlösung');
}

// Nord–Süd: Tabelle mit den Zahlen aus dem Text
{
  const p = byId('g-ecco3-nordsud-m1');
  const q = p.questions.find(x => x.type === 'table_fill');
  const cells = q.rows.flat().filter(x => x && x.id);
  const r = sc(q, Object.fromEntries(cells.map(x => [x.id, x.acceptedAnswers[0]])));
  ok(r.got === r.max, 'Nord–Süd: Tabelle mit Musterwerten voll richtig');
  for (const v of ['4,9', '14,6', '23,4']) ok(p.reading.text.includes(v), 'Nord–Süd: Zahl ' + v + ' im Text');
  ok(/ISTAT/.test(p.reading.text + p.questions.map(x => x.explanation).join(' ')), 'Nord–Süd: Datenquelle genannt');
}

// Cuore: gemeinfrei, passato remoto ↔ passato prossimo
{
  const p = byId('g-ecco3-romanzo-m1');
  ok(/De Amicis/.test(JSON.stringify(p.sources)) && /1908/.test(JSON.stringify(p.sources)), 'Cuore: Autor und Todesjahr genannt');
  // Build 19 (N19-18): passato remoto erst Jgst. 11 – die Zuordnung steht als Vorgriff in -m2 („Mehr Übung“)
  ok(byId('g-ecco3-romanzo-m2').questions.some(q => q.type === 'matching'), 'Cuore: Zuordnung passato remoto → passato prossimo');
}

// Kl. 11 Legalität: Falcone/Borsellino und Libera; andare-Passiv
{
  ok(/Capaci/.test(byId('g-it11-societa-m1').reading.text) && /via D’Amelio/.test(byId('g-it11-societa-m1').reading.text), 'Falcone/Borsellino: Capaci und via D’Amelio');
  const p = byId('g-it11-societa-m2');
  ok(/legge 7 marzo 1996/.test(p.reading.text) || /7 marzo 1996/.test(p.reading.text), 'Libera: Gesetz von 1996');
  const cat = p.questions.find(x => x.type === 'categorize');
  for (const it of cat.items) ok((it.category === cat.categories[0].id) === /\b(va|vanno)\b/.test(it.text), 'Libera: va/vanno = Pflicht: ' + it.text.slice(0, 40));
  const se = p.questions.find(x => x.type === 'sentence_completion');
  const r = sc(se, Object.fromEntries(se.items.map(i => [i.id, i.acceptedAnswers[0]])));
  ok(r.got === r.max, 'Libera: andare-Passiv Musterlösungen voll richtig');
  ok(sc(se, { s1: 'devono essere riutilizzati per scopi sociali' }).units.s1 === false, 'Libera: ohne andare falsch');
}

// K16-13: Blog-Rezension Kl. 11
{
  const p = byId('g-it11-arte-s2');
  ok(p.questions.some(q => q.type === 'open_answer' && /recensione/i.test(q.prompt) && /blog/i.test(q.prompt)), 'K16-13: Blog-Rezension');
  ok(/Oscar/.test(p.reading.text) && /1988/.test(p.reading.text), 'K16-13: Filmangaben im Text');
}

// K16-22: kein Lesetext in zwei Schuljahren (Kl. 10 ↔ Kl. 11)
{
  const key = p => flat(p.reading.text).slice(0, 150);
  const g10 = new Set(stock.filter(p => p.kind === 'grammar' && p.reading && p.catalog?.grade === 10).map(key));
  const doppelt = stock.filter(p => p.kind === 'grammar' && p.reading && p.catalog?.grade === 11 && g10.has(key(p))).map(p => p.id);
  ok(doppelt.length === 0, 'K16-22: Texte doppelt in Kl. 10 und 11: ' + doppelt.join(', '));
  // 196: Puzzle-Lösung ergibt die Reihenfolge F C G A E B D
  const q = byId('g-daje-b1b2-196').questions[0];
  ok(q.gaps.map(g => g.acceptedAnswers[0]).join('') === 'FCGAEBD', '196: Reihenfolge');
  // 152: congiuntivo-Formen stehen im Text
  const t152 = byId('g-daje-b1b2-152').reading.text;
  for (const f of ['prevedesse', 'possa', 'si superino']) ok(t152.includes(f), '152: ' + f + ' im Text');
  // 138: Relativpronomen-Kategorien
  const q138 = byId('g-daje-b1b2-138').questions[0];
  ok(q138.items.filter(i => i.category === 'c1').length >= 6, '138: mindestens sechs Relativpronomen');
}

// K16-06: Kern von ecco3-narrazione ohne die nicht-interkulturellen Puzzles; neue freie Erzählung
ok(byId('g-daje-b1b2-001').grammar.kern === false && byId('g-daje-b1b2-017').grammar.kern === false, 'K16-06: 001 und 017 nicht im Kern');
ok(/Questa volta/.test(byId('g-daje-b1b2-001').questions[0].explanation), 'K16-06: 001 Lösung mit Signalwörtern');
ok(/cultura/.test(byId('g-ecco3-narrazione-s4').questions[0].prompt), 'K16-06: interkulturelle Erzählung');

// K16-14: Worthilfen in den Kl.-10-Sprachmittlungen
for (const id of ['g-ecco3-sprachmittlung-m1', 'g-ecco3-sprachmittlung-m2']) {
  const p = byId(id);
  ok(/\*\*Worthilfen\*\*/.test(p.reading.text), id + ': Worthilfen');
  ok(/Worthilfen am Textende/.test(JSON.stringify(p.sources)), id + ': Worthilfen in der Quellenangabe gekennzeichnet');
}

// K16-18: 068 als Grammatikübung gerahmt
ok(/non cronaca/.test(byId('g-daje-b1b2-068').questions[0].prompt) && /kein Tatsachenbericht/.test(byId('g-daje-b1b2-068').questions[0].promptHelp), 'K16-18: 068 gerahmt');

// K16-11: Themenwortschatz Kl. 11 – Beispielsätze wörtlich aus den Lesetexten
const GLOSS = { 'it-glossario-legalita': ['g-it11-societa-m1', 'g-it11-societa-m2'], 'it-glossario-citta': ['g-it11-citta-m1'], 'it-glossario-lavoro': ['g-it11-made-italy-m1'] };
for (const [id, src] of Object.entries(GLOSS)) {
  const v = byId(id);
  ok(validatePackage(v).ok && v.kind === 'vocabulary' && v.catalog.grade === 11, id + ': gültig, Kl. 11');
  ok(v.collection === 'Themenwortschatz Oberstufe', id + ': Themenliste');
  ok(v.entries.length >= 10, id + ': mindestens zehn Einträge');
  const txt = src.map(s => flat(byId(s).reading.text)).join(' ');
  for (const e of v.entries) ok(txt.includes(flat(e.example)), id + ': Beispiel aus dem Text: ' + e.target);
  ok(v.sources.some(s => s.kind === 'external' && /oldid=/.test(s.url)), id + ': Textquelle mit Version');
}

console.log('themen1011: ' + n + ' Prüfungen bestanden');
