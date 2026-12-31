// Build 21 · Oberstufe (Kl. 12/13): echte Texte statt eigener Kl.-11-Texte, keine verratenen Lösungen,
// keine Doppelungen, «…» im Italienischen, gA/eA. Reine Datenprüfung am gebündelten Grundstock, kein Browser.
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const dist = fs.existsSync('dist/content-contract.js') ? 'dist' : 'docs';
const { scoreAnswer, validatePackage } = require('../' + dist + '/content-contract.js');
const c = {};
vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(dist, 'stock-data.js'), 'utf8').replace(/^'use strict';/, '').replace(/^const /gm, 'var ') + ';this.v=STOCK_PACKAGES;', c);
const stock = c.v;
const byId = id => {
  const x = stock.find(p => p.id === id);
  assert.ok(x, 'Paket fehlt: ' + id);
  return x;
};
const gram = stock.filter(x => x.kind === 'grammar');
let n = 0;
const ok = (cond, msg) => (assert.ok(cond, msg), n++);
const Q = (id, qid) => byId(id).questions.find(q => q.id === qid);
const flat = s => String(s || '').replace(/\s+/g, ' ');
const units = (q, ans) => scoreAnswer(q, JSON.stringify(ans)).units;
const alleRichtig = q => Object.fromEntries(q.gaps.map(g => [g.id, g.acceptedAnswers ? g.acceptedAnswers[0] : g.answer]));
const GEAENDERT = ['097', '102', '128', '156', '169', '171', '182', '184', '190', '198'].map(i => 'g-daje-b1b2-' + i);
const NEU = ['g-it12-leseverstehen-s2', 'g-it13-scrittura-s4'];

for (const id of [...GEAENDERT, ...NEU]) {
  const x = byId(id);
  ok(validatePackage(JSON.parse(JSON.stringify(x))).ok, id + ': Vertrag');
  ok(['unchecked', 'checked'].includes(x.reviewStatus), id + ': Prüfstand gesetzt');
  ok(!/'/.test(JSON.stringify(x.questions) + (x.reading ? x.reading.text : '')), id + ': typografische Apostrophe');
  // Richtige Antworten zählen voll
  for (const q of x.questions.filter(q => q.gaps)) {
    const r = scoreAnswer(q, JSON.stringify(alleRichtig(q)));
    ok(r.got === r.max, id + '/' + q.id + ': Musterlösung volle Punktzahl');
  }
}

// 097: echter Text (Verga, gemeinfrei) statt des eigenen Kl.-11-Textes „Il cartografo e il sentiero“
{
  const x = byId('g-daje-b1b2-097');
  ok(x.catalog.grade === 12 && x.reading && /^Turiddu Macca, il figlio della gnà Nunzia/.test(x.reading.text), '097: Verga-Text');
  ok(x.sources.some(s => /it\.wikisource\.org.*Cavalleria_rusticana&oldid=\d+/.test(s.url || '') && /Gemeinfrei: Giovanni Verga ist 1922 gestorben/.test(s.citation)), '097: Quelle gemeinfrei, mit Version');
  ok(!gram.some(y => y.id !== x.id && y.catalog.grade !== 12 && y.reading && /cartografo/.test(y.reading.text) && /cartografo/.test(x.reading.text)), '097: kein Text aus Kl. 11');
  const q = x.questions[0];
  ok(/Lola/.test(q.prompt) && /passato remoto/.test(q.prompt) && /imperfetto/.test(q.prompt), '097: Perspektivwechsel mit Zeitenwahl');
  for (const fakt of ['fazzoletto', 'mula', 'vigna', 'quattro muli', 'ballatoio']) ok(q.modelAnswer.includes(fakt), '097: Muster bleibt bei den Textfakten: ' + fakt);
  for (const fakt of ['fazzoletto', 'mula', 'vigna', 'quattro muli', 'ballatoio']) ok(x.reading.text.includes(fakt), '097: Fakt steht im Text: ' + fakt);
}
// Kein Lesetext steht in zwei Klassenstufen (Crusca-Doppelung 182 ↔ 086/087, 097 ↔ Kl. 11)
{
  const kopf = x => flat(x.reading.text).slice(0, 160);
  const seen = new Map();
  for (const x of gram.filter(x => x.reading && x.reading.text.length > 300)) {
    const k = kopf(x);
    if (!seen.has(k)) seen.set(k, new Set());
    seen.get(k).add(x.catalog.grade);
  }
  for (const id of ['g-daje-b1b2-097', 'g-daje-b1b2-182', 'g-it12-leseverstehen-s2', 'g-it13-scrittura-s4']) ok(seen.get(kopf(byId(id))).size === 1, id + ': Text nur in einer Klassenstufe');
  ok(!/Neologismo/.test(JSON.stringify(byId('g-daje-b1b2-182').sources)), '182: nicht mehr der Neologismo-Text aus Kl. 10');
  ok(byId('g-daje-b1b2-182').sources.some(s => /title=Itanglese&oldid=\d+/.test(s.url || '')), '182: Itanglese mit Version');
}
// 182: Belege und Zitate stehen wörtlich im Text; Kategorien sind Phänomene aus dem Text, nicht Wortarten (Kl. 8)
{
  const x = byId('g-daje-b1b2-182');
  const t = flat(x.reading.text);
  for (const q of x.questions) if (q.evidence) ok(t.includes(flat(q.evidence)), '182/' + q.id + ': Beleg wörtlich');
  for (const q of x.questions) for (const m of (q.explanation || '').matchAll(/«([^»]+)»/g)) ok(t.includes(m[1]), '182/' + q.id + ': Zitat «' + m[1] + '» im Text');
  ok(!x.questions[0].categories.some(k => /preposizione|articolo/.test(k.label)), '182: keine Wortarten');
  for (const p of Q('g-daje-b1b2-182', 'q2').pairs) ok(t.includes(p.left.split(' ')[0]) && t.includes(p.right.split(' ')[0]), '182: Paar aus der Tabelle – ' + p.left);
}

// F16-11: Keine Modus-/Zeitangabe in den Klammern einer Lücke – dort steht nur der Infinitiv
for (const id of ['g-daje-b1b2-102', 'g-daje-b1b2-128', 'g-daje-b1b2-169', 'g-daje-b1b2-171', 'g-daje-b1b2-184', 'g-daje-b1b2-190', 'g-daje-b1b2-198']) {
  for (const q of byId(id).questions.filter(q => q.gaps)) {
    const hinweise = [...q.text.matchAll(/\[\[g\d+\]\] \(([^)]*)\)/g)].map(m => m[1]);
    ok(hinweise.length === q.gaps.length, id + '/' + q.id + ': jede Lücke mit Infinitiv');
    ok(hinweise.every(h => !/indicativo|congiuntivo|condizionale|presente|imperfetto|remoto|prossimo|trapassato|futuro|,/.test(h)), id + '/' + q.id + ': Klammer verrät nichts – ' + hinweise.join(' | '));
  }
}
// Gleichwertige richtige Antworten zählen
{
  const q102 = Q('g-daje-b1b2-102', 'q1');
  // Build 22 (N22-01): 102 hat einen neuen echten Text (Itanglese, „Dibattito“) – Lücken neu
  for (const [g, v] of [['g1', 'è'], ['g1', 'sia'], ['g2', 'stia'], ['g2', 'sta'], ['g5', 'affidino']]) ok(units(q102, { [g]: v })[g] === true, '102: ' + g + ' = ' + v);
  const q128 = Q('g-daje-b1b2-128', 'q1');
  // Build 22 (N22-06): 128 = Fortsetzung der Novelle; Verga-Imperfetto und gleichwertiges passato remoto zählen
  const g = q128.gaps.find(x => x.acceptedAnswers.includes('rispondeva'));
  for (const v of ['rispondeva', 'rispose']) ok(units(q128, { [g.id]: v })[g.id] === true, '128: ' + v);
  const q169 = Q('g-daje-b1b2-169', 'q1');
  for (const [a, b] of [['aveva raggiunto', 'raggiunse'], ['svolse', 'svolgeva'], ['stava avvicinando', 'avvicinava']]) {
    const gg = q169.gaps.find(x => x.acceptedAnswers.includes(a));
    ok(gg && gg.acceptedAnswers.includes(b), '169: ' + a + ' / ' + b);
  }
  const q171 = Q('g-daje-b1b2-171', 'q1');
  ok(q171.gaps.some(x => x.acceptedAnswers.includes('dette') && x.acceptedAnswers.includes('diede')), '171: dette / diede');
}
// 184/190: Ablenker sind wirklich falsch (kein „vorrei che … possa“, kein zweites richtiges Tempus)
for (const id of ['g-daje-b1b2-184', 'g-daje-b1b2-190']) {
  const q = Q(id, 'q1');
  for (const g of q.gaps) {
    ok(new Set(g.options).size === 3 && g.options.includes(g.answer), id + '/' + g.id + ': drei verschiedene Optionen');
    const vor = q.text.split('[[' + g.id + ']]')[0].slice(-40);
    if (/(?:[Vv]orrei|piacerebbe) che \S+(?: \S+)?\s*$/.test(vor)) ok(!g.options.includes('possa'), id + '/' + g.id + ': nach „vorrei che“ kein „possa“');
  }
}
// F16-20: 184 und 190 sind keine Doppelung mehr – jedes Paket nimmt eine der beiden Stimmen
{
  const a = Q('g-daje-b1b2-184', 'q1').text, b = Q('g-daje-b1b2-190', 'q1').text;
  ok(/di Irene/.test(a) && !/di Samuele/.test(a) && /di Samuele/.test(b) && !/di Irene\./.test(b), '184 = Irene, 190 = Samuele');
  ok(byId('g-daje-b1b2-171').grammar.kern === false && byId('g-daje-b1b2-169').grammar.kern !== false, '169 Kern, 171 „Mehr Übung“');
  ok(!/Sputnik/.test(Q('g-daje-b1b2-169', 'q1').text) && /Vostok/.test(Q('g-daje-b1b2-169', 'q1').text) && /Sputnik/.test(Q('g-daje-b1b2-171', 'q1').text), '169 Vostok, 171 Sputnik');
  for (const [id, re] of [['g-daje-b1b2-169', /title=Vostok_1&oldid=\d+/], ['g-daje-b1b2-171', /title=Sputnik_1&oldid=\d+/]]) ok(byId(id).sources.some(s => re.test(s.url || '') && /CC BY-SA 4\.0/.test(s.citation)), id + ': Quelle mit Version');
}
// F16-10: keine kontextfreien Formenlisten, kein Pronomen-Drill (Stoff Kl. 8/9) im Kern von Kl. 12
{
  ok(Q('g-daje-b1b2-128', 'q1').type === 'gap_fill' && Q('g-daje-b1b2-128', 'q1').text.length > 1500, '128: Formen im Verga-Text statt Liste');
  const q1b = Q('g-daje-b1b2-198', 'q1b');
  ok(q1b.type === 'gap_fill' && /passato prossimo/.test(q1b.prompt) && /Alinari/.test(q1b.text), '198/q1b: Sätze aus dem Text');
  for (const [v, ok_] of [['l’hanno fondata', true], ['l’hanno fondato', false]]) ok((units(q1b, { g1: v }).g1 === true) === ok_, '198: Partizip angeglichen – ' + v);
  const x156 = byId('g-daje-b1b2-156');
  ok(x156.grammar.kern === false && x156.catalog.grade === 11 && /^Ripasso/.test(x156.title), '156: Wiederholung in Kl. 11, nie im Kern');
  ok(!x156.questions.some(q => /ispirate al testo/.test(q.prompt)), '156: kein Verweis auf einen fehlenden Text');
}

// Neu: „Due fonti, due numeri“ – zwei echte Quellen mit verschiedenen Zahlen zur selben Sache
{
  const x = byId('g-it12-leseverstehen-s2');
  const t = flat(x.reading.text);
  const ext = x.sources.filter(s => s.kind === 'external');
  ok(ext.length === 2 && ext.every(s => /oldid=\d+/.test(s.url) && /CC BY-SA 4\.0/.test(s.citation)), 'Due fonti: zwei Quellen mit Version');
  ok(t.includes('è il Monte Bianco (4.810 m)') && t.includes('4.807,3 m') && t.includes('4.792 m'), 'Due fonti: beide Zahlen im Text');
  for (const q of x.questions) if (q.evidence) ok(t.includes(flat(q.evidence)), 'Due fonti/' + q.id + ': Beleg wörtlich');
  ok(x.catalog.niveau === 'beide', 'Due fonti: gA und eA');
}
// Neu: Matteotti, Teil B (eA), gemeinfrei; alle Zitate der Muster stehen wörtlich im Auszug
{
  const x = byId('g-it13-scrittura-s4');
  const t = flat(x.reading.text.split('**Annotazioni**')[0]).replace(/\*/g, '');
  // Build 22 (N22-08): maßgeblich ist das amtliche Protokoll (Atti parlamentari), Wikisource nur zum Vergleich
  ok(x.sources.some(s => /storia\.camera\.it\/regno\/lavori\/leg27\/sed004\.pdf/.test(s.url || '') && /Giacomo Matteotti ist 1924 gestorben/.test(s.citation) && /oldid=3710903/.test(s.citation) && /50 %/.test(s.citation)), 'Matteotti: Protokoll, gemeinfrei, Wikisource zweitrangig');
  ok(x.catalog.niveau === 'eA', 'Matteotti: eA');
  for (const q of x.questions) for (const m of (q.modelAnswer || '').matchAll(/«([^»]+)»/g)) {
    const z = m[1].replace(/[!.]$/, '');
    ok(t.includes(z) || t.includes(z.charAt(0).toUpperCase() + z.slice(1)), 'Matteotti/' + q.id + ': Zitat «' + m[1] + '» im Auszug');
  }
  ok(/31 maggio/.test(x.questions[2].prompt) && /3\.1/.test(x.questions[2].explanation), 'Matteotti: B.3 Zeitungsartikel vom Folgetag');
}

// F16-17: Im Italienischen «…» – keine deutschen „…“ und keine geraden "…" in italienischen Feldern der Kl. 11–13 (Kl. 11 seit Build 22)
{
  const DEUTSCH = /(Help|^citation|^curriculum|^teacherNotes|^meta|^url|^description|^sources)$/;
  const treffer = [];
  const walk = (o, pfad, de, id) => {
    if (Array.isArray(o)) o.forEach((v, i) => walk(v, pfad + '.' + i, de, id));
    else if (o && typeof o === 'object') {
      const d = de || o.language === 'de' || o.answerLanguage === 'de'; // Build 22: Sprachmittlung IT → DE (Aufgabe/Muster deutsch)
      for (const [k, v] of Object.entries(o)) walk(v, pfad + '.' + k, d || DEUTSCH.test(k), id);
    } else if (typeof o === 'string' && !de && /[„"]/.test(o)) treffer.push(id + pfad);
  };
  for (const x of gram.filter(x => [11, 12, 13].includes(x.catalog.grade))) walk(x, '', false, x.id); // Build 22: auch Kl. 11
  ok(!treffer.length, '„…“ oder "…" im italienischen Text: ' + treffer.join(', '));
  ok(/ted\. \*beliebig\*/.test(byId('g-it13-indefiniti-congiuntivo-l1').grammar.rule || JSON.stringify(byId('g-it13-indefiniti-congiuntivo-l1'))), 'indefiniti: Glosse ohne „…“');
}
// F16-19: Jedes Kl.-12/13-Paket aus den Oberstufen-Themen (Abitur-Formate) hat gA/eA/beide
{
  const ABI = /^it1[23]-(scrittura|leseverstehen|sprachmittlung|kolloquium)$/;
  const ohne = gram.filter(x => ABI.test(x.grammar.topic) && [12, 13].includes(x.catalog.grade) && !['gA', 'eA', 'beide'].includes(x.catalog.niveau))
    .filter(x => !['g-it12-sprachmittlung-s1', 'g-it13-sprachmittlung-s1'].includes(x.id)); // IT→DE, nach Kl. 11 verschoben (F16-02)
  ok(!ohne.length, 'ohne Niveau: ' + ohne.map(x => x.id).join(', '));
}

console.log('oberstufe21.test: ' + n + ' Prüfungen bestanden');
