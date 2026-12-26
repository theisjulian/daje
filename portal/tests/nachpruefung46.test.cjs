// Build 46 · Nachprüfung (UEBERGABE-OPUS.md 7k-b46-nachpruefung): Befunde N45-01 … N45-14 aus der unabhängigen Nachprüfung.
// Geprüft mit der echten Bewertung (completionCheck, scoreAnswer, TheisGrading.compare) und der echten Suche am gebündelten Grundstock.
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const dist = fs.existsSync('dist/content-contract.js') ? 'dist' : 'docs';
const lies = f => fs.readFileSync(path.join(dist, f), 'utf8');
const { validatePackage, scoreAnswer, completionCheck } = require('../' + dist + '/content-contract.js');
const G = require('../' + dist + '/grading.js');
let n = 0;
const ok = (cond, msg) => (assert.ok(cond, msg), n++);

const c = { document: { addEventListener() {}, documentElement: { dataset: {} } }, window: {}, setTimeout, render() {}, nav() {} };
vm.createContext(c);
vm.runInContext(lies('stock-data.js').replace(/^'use strict';/, '').replace(/^const /gm, 'var ') + ';this.stock=STOCK_PACKAGES;', c);
vm.runInContext(lies('suche.js').replace('const dajeSuche', 'var dajeSuche') + ';this.S=dajeSuche;', c);
const stock = c.stock;
const paket = id => stock.find(x => x.id === id) || assert.fail('Paket fehlt: ' + id);
const saetze = [];
for (const p of stock) for (const q of p.questions || []) if (q.type === 'sentence_completion') for (const it of q.items) saetze.push({ p, q, it, wo: `${p.id} ${q.id} ${it.id}` });
const satz = (id, s) => saetze.find(x => x.p.id === id && x.it.id === s) || assert.fail(id + ' ' + s);
const gilt = (x, a) => completionCheck(x.it, a, x.q).ok;
const haupt = m => m.split(/\s*\(Anche/)[0].trim();

/* N45-01 · Eine Sperre allein macht keinen Satz zur Umformung: lo/la vor Vokal zählt nur, wo der Satz es selbst sagt (elision) */
const gesperrt = saetze.filter(x => x.it.reject?.length);
ok(gesperrt.length >= 130, 'Sätze mit Sperre: ' + gesperrt.length);
for (const x of gesperrt) {
  if (!x.it.require) for (const a of x.it.acceptedAnswers) ok(gilt(x, a), `${x.wo}: Lösung „${a}“ zählt`);
  if (x.it.modelAnswer) for (const a of haupt(x.it.modelAnswer).split(' / ')) ok(gilt(x, a), `${x.wo}: Mustersatz „${a}“ zählt`);
}
const EL = /(^|[\s«"(])l['’](?=[aeiouhàèéìíòóù])/gi;
let vertauscht = 0;
for (const x of saetze) {
  if (x.it.require && !x.it.elision && !x.it.reject) continue;
  for (const a of [...x.it.acceptedAnswers, haupt(x.it.modelAnswer || '')])
    for (const art of ['lo', 'la']) {
      const v = a.replace(EL, '$1' + art + ' ');
      if (v === a || x.it.acceptedAnswers.some(z => v.toLowerCase().includes(z.toLowerCase()))) continue;
      vertauscht++;
      assert.equal(gilt(x, v), x.it.elision === art, `${x.wo}: „${v}“ (elision ${x.it.elision || 'keine'})`), n++;
    }
}
ok(vertauscht > 150, 'vertauschte Formen: ' + vertauscht);
// die Fälle aus dem Befund
for (const [id, s, a] of [
  ['g-ecco2-participio-pronomi-s3', 's1', 'Lo ho cercata dappertutto'], ['g-ecco1-orario-m4', 's7', 'È la una e mezza'], ['g-ecco1-orario-m4', 's7', 'È lo una e mezza'],
  ['g-ecco2-superlativo-relativo-s2', 's6', 'lo albergo meno caro della città'], ['g-ecco2-participio-pronomi-m2', 's9', 'Sì, lo abbiamo chiamata'], ['g-ecco1-condizionale-vorrei-m2', 's6', 'Potrebbe dirmi la ora?']
]) ok(!gilt(satz(id, s), a), `${id} ${s}: „${a}“ zählt nicht`);
for (const [id, s, a] of [['g-ecco2-participio-pronomi-m2', 's7', 'Sì, lo hanno preso'], ['g-ecco2-participio-pronomi-m2', 's9', 'Sì, la abbiamo chiamata'], ['g-ecco2-participio-pronomi-m2', 's9', 'Sì, l’ abbiamo chiamata']]) ok(gilt(satz(id, s), a), `${id} ${s}: „${a}“ zählt`);
{
  // Vertrag: elision nur lo/la, rejectHints nur zu vorhandenen Sperren
  const roh = () => JSON.parse(JSON.stringify(paket('g-ecco2-participio-pronomi-m2')));
  const a = roh(), b = roh();
  a.questions[0].items[0].elision = 'le';
  b.questions[0].items[0].rejectHints = { gibtesnicht: 'x' };
  ok(validatePackage(roh()).ok && !validatePackage(a).ok && !validatePackage(b).ok, 'Vertrag prüft elision und rejectHints');
}

/* N45-02 · Jede Sperre zeigt ihren eigenen Tipp */
let sperren = 0;
const vs = lies('views.js'), ab = vs.indexOf('function scHintHTML');
const ui = vm.createContext({ esc: x => String(x), rich: x => String(x) });
vm.runInContext(vs.slice(ab, vs.indexOf('\n}', ab) + 2), ui);
for (const x of gesperrt)
  for (const w of x.it.reject) {
    sperren++;
    const tipp = x.it.rejectHints?.[w] || x.it.hint;
    ok(tipp && tipp.length <= 160, `${x.wo}: Sperre „${w}“ hat einen Tipp`);
    const r = completionCheck(x.it, w, x.q);
    ok(!r.ok && r.reject, `${x.wo}: „${w}“ wird erkannt`);
    ok(ui.scHintHTML(x.it, { reject: w }, 'it').includes(tipp), `${x.wo}: Oberfläche zeigt zu „${w}“ den eigenen Tipp`);
  }
ok(sperren >= 359, 'Sperren: ' + sperren);
const tippZu = (id, s, a) => { const x = satz(id, s), r = completionCheck(x.it, a, x.q); return r.reject ? x.it.rejectHints?.[r.reject] || x.it.hint : null; };
{
  // Nomen stehen geblieben ≠ falsches Partizip: verschiedene Tipps in derselben Zeile
  const mehr = gesperrt.filter(x => x.it.rejectHints);
  ok(mehr.length >= 10, 'Sätze mit mehreren Tipps: ' + mehr.length);
  for (const x of mehr) for (const w of Object.keys(x.it.rejectHints)) ok(x.it.rejectHints[w] !== x.it.hint, `${x.wo}: rejectHints „${w}“ ist wirklich eigen`);
}

/* N45-09 · Sperren treffen keine richtigen Sätze; der Tipp zur Verdopplung sagt, dass man es so spricht */
ok(gilt(satz('g-ecco3-tempo-m2', 's3'), 'Sono arrivato in Italia tre giorni fa'), 'tempo-m2 s3: „in Italia“');
for (const f of ['da tre giorni', 'in tre giorni', 'per tre giorni']) ok(!gilt(satz('g-ecco3-tempo-m2', 's3'), `Sono arrivato ${f} fa`), 'tempo-m2 s3: ' + f);
ok(completionCheck(satz('g-ecco1-dare-dire-indiretto-s3', 's3').it, 'Le dico «buongiorno, prof!»').reject === null, 'dare-dire s3: Anrede „prof“ ist keine Sperre');
ok(!gilt(satz('g-ecco1-dare-dire-indiretto-s3', 's3'), 'Le dico buongiorno alla prof'), 'dare-dire s3: „alla prof“ bleibt gesperrt');
ok(paket('g-ecco2-ci-ne-m2').questions[0].items.filter(i => /parlando si dice anche/.test(JSON.stringify([i.hint, i.rejectHints]))).length >= 5, 'ci-ne-m2: Tipp nennt den gesprochenen Gebrauch');
ok(!gilt(satz('g-ecco2-ci-ne-m2', 's1'), satz('g-ecco2-ci-ne-m2', 's1').it.reject[0] + ' ci vado'), 'ci-ne-m2: Sperre bleibt');

/* N45-10 · Verdoppeltes Pronomen im ganzen Satz */
for (const [id, s, a] of [['g-ecco1-posizione-pronomi-m1', 's1', 'Lo voglio comprarlo']]) ok(!gilt(satz(id, s), a) && tippZu(id, s, a), `${id} ${s}: „${a}“`);
for (const x of saetze.filter(x => /^g-ecco1-posizione-pronomi-(m1|s3)$/.test(x.p.id)))
  for (const a of x.it.acceptedAnswers) {
    const m = a.match(/^(.*?\p{L}+(?:r|ndo))(mi|ti|lo|la|li|le|ci|vi|ne|gli|si)$/u);
    if (!m || /\s(mi|ti|lo|la|li|le|ci|vi|ne)\s/.test(' ' + m[1] + ' ')) continue;
    const neg = /^non /i.test(a), rest = neg ? a.slice(4) : a;
    ok(!gilt(x, (neg ? 'Non ' : '') + m[2] + ' ' + rest), `${x.wo}: doppeltes Pronomen vor „${rest}“`);
  }

/* N45-11 · ballare steht nicht unter „anders als im Deutschen“ */
{
  const t = paket('g-ecco1-passato-prossimo-essere-l1').grammar.ruleHelp;
  const s = t.match(/anders als im Deutschen:\*\*[^.]*\*\*avere\*\*/)?.[0] || '';
  ok(/camminare, viaggiare, nuotare/.test(s) && !/ballare/.test(s) && /ballare_ steht mit \*\*avere\*\*, wie „tanzen“/.test(t), 'Merkkasten: ' + s);
}

/* N45-06 · gängige deutsche Bedeutungen */
const alle = stock.filter(p => p.kind === 'vocabulary').flatMap(p => p.entries.map(e => ({ ...e, language: p.language, id: p.id + '-' + e.id, wo: p.id + ' ' + e.id })));
const app = lies('app.js');
const kontext = vm.createContext({ allTrainingWords: () => alle, TheisGrading: G });
vm.runInContext(app.slice(app.indexOf('let synCache'), app.indexOf('// Synonyme, Gegenteil, Wortfamilie (wie')).replace(/^const /gm, 'var '), kontext);
const deutsch = (t, a) => { const w = alle.find(w => w.target === t) || assert.fail('Wort fehlt: ' + t); return G.compare(w, a, true, kontext.gleicheStichwoerter(w)).status; };
for (const [t, l] of [
  ['quando', ['wann', 'wenn']], ['presto', ['schnell', 'früh']], ['prego', ['bitteschön', 'gern geschehen']], ['ascoltare', ['hören', 'zuhören']], ['ricevere', ['kriegen', 'bekommen']], ['dopo', ['später']],
  ['il lunedì', ['am Montag', 'jeden Montag', 'montags']], ['la domenica', ['am Sonntag']], ['il fon', ['der Haartrockner', 'Föhn']], ['fortunato/-a', ['Glück haben', 'glücklich']],
  ['basare su qs', ['auf etwas basieren', 'auf etw. basieren', 'basieren auf etwas']], ['molto', ['viel', 'sehr']], ['ringraziare', ['sich bedanken']], ['la gente', ['die Menschen']]
]) for (const a of l) assert.equal(deutsch(t, a), 'correct', `${t} ← ${a}`), n++;
for (const [t, a] of [['quando', 'wo'], ['presto', 'langsam'], ['il lunedì', 'am Dienstag'], ['ascoltare', 'sehen'], ['ricevere', 'geben'], ['la settimana', 'der Monat']]) assert.notEqual(deutsch(t, a), 'correct', `${t} ← ${a}`), n++;
let bed = 0;
for (const w of alle) {
  const l = w.acceptedTranslations || [];
  bed += l.length;
  ok(new Set(l).size === l.length && l.length <= 20 && !l.some(t => w.translations.includes(t)), w.wo + ': weitere Bedeutungen einmalig');
  for (const t of l) assert.equal(G.compare(w, t, true).status, 'correct', `${w.wo} ${w.target} ← ${t}`), n++;
}
ok(bed > 700, 'weitere Bedeutungen: ' + bed);

/* N45-07 · „und“ trennt Bedeutungen; ganze Lösungen mit „und“ bleiben ganz */
const guardare = alle.find(w => w.target === 'guardare');
for (const a of ['ansehen und schauen', 'schauen und ansehen', 'ansehen, schauen und anschauen']) assert.equal(G.compare(guardare, a, true).status, 'correct', a), n++;
assert.notEqual(G.compare(guardare, 'ansehen und kochen', true).status, 'correct'), n++;
for (const w of alle) for (const t of w.translations) if (/ und /.test(t)) assert.equal(G.compare(w, t, true).status, 'correct', w.wo + ' ' + t), n++;
for (const w of alle) if (/ e /.test(w.target)) assert.equal(G.compare(w, w.target).status, 'correct', w.wo + ' ' + w.target), n++;

/* N45-08 · lo sportivo = l’atleta, auch ohne Angabe zur Wortart */
{
  const w = t => alle.find(x => x.target === t);
  const atleta = w('l’atleta'), sportivo = w('lo sportivo / la sportiva');
  assert.equal(G.compare(atleta, 'lo sportivo', false, kontext.siblingsOf(atleta)).status, 'correct'), n++;
  assert.equal(G.compare(sportivo, 'l’atleta', false, kontext.siblingsOf(sportivo)).status, 'correct'), n++;
  const adj = w('sportivo/-a');
  assert.notEqual(G.compare(adj, 'l’atleta', false, kontext.siblingsOf(adj)).status, 'correct', 'Adjektiv ist kein Nomen'), n++;
}

/* N45-03 · Jeder Thementitel findet sich selbst als ersten oder zweiten Treffer, in jeder üblichen Schreibung */
const m = new Map();
for (const x of stock.filter(x => x.kind === 'grammar' && x.grammar && !x.catalog?.tags?.includes('cils'))) {
  const g = x.grammar, b = x.catalog?.textbook || {};
  if (!m.has(g.topic)) m.set(g.topic, { id: g.topic, title: g.topicTitle, band: (b.grade || 0) - 7 || 1, unit: b.unit || '', section: b.section || '', items: [], curriculum: '' });
  m.get(g.topic).items.push(x);
}
const T = [...m.values()];
ok(T.length > 150, 'Themen: ' + T.length);
const SCHREIB = {
  original: x => x,
  'gerader Apostroph': x => x.replace(/’/g, "'"),
  'ohne Akzente': x => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'"),
  'Leerzeichen statt Apostroph': x => x.replace(/’/g, ' '),
  'Akzent als Apostroph': x => x.replace(/[àèéìòù](?!\p{L})/gu, z => z.normalize('NFD')[0] + "'").replace(/’/g, "'"),
  'Akut als Apostroph': x => x.replace(/’/g, '´')
};
for (const t of T) for (const [k, f] of Object.entries(SCHREIB)) {
  const r = c.S.themen(f(t.title), T);
  const i = r.findIndex(z => z.title === t.title);
  ok(i === 0 || i === 1, `Suche (${k}) „${f(t.title)}“ findet das eigene Thema an Stelle ${i + 1}: ${r.slice(0, 3).map(z => z.title).join(' | ')}`);
}
const erste = q => c.S.themen(q, T)[0]?.title || '';
for (const q of ['c’è', "c'è", 'ce', 'c e', "c'e", 'C’È', 'c´è', 'ci sono', 'es gibt']) assert.equal(erste(q), 'C’è e ci sono', 'Suche „' + q + '“'), n++;
for (const q of ['dov’è', "dov'e", 'cos’è', "cos'e"]) ok(c.S.themen(q, T).slice(0, 2).some(t => /^Le domande/.test(t.title)), 'Suche „' + q + '“');
/* N45-14 · naheliegende Wörter */
for (const [q, re] of [['noch nicht', /ancora/], ['schon', /^Già/], ['Artikel vor Vokal', /^L’articolo/], ['Zahlen bis 100', /^Numeri/], ['Emigration', /./]]) ok(re.test(erste(q)), 'Suche „' + q + '“: ' + erste(q));

/* Neue Texte sind übersetzt */
for (const t of ['passt hier nicht.', 'Diese Hörübung zeigt dir deine Lehrkraft im Unterricht.']) ok(lies('i18n-rows-2.js').includes(JSON.stringify(t)), 'Übersetzung: ' + t);

console.log(`nachpruefung46.test: ${n} Prüfungen bestanden (${gesperrt.length} Sätze mit Sperre, ${sperren} Sperren, ${vertauscht} vertauschte lo/la-Formen, ${T.length} Themen, ${bed} weitere Bedeutungen)`);
