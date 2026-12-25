// Build 27 · Korrektur nach der Nachprüfung von Build 26 (N27-01 … N27-16, 8 neu geschriebene Pakete).
// Reine Datenprüfung am gebündelten Grundstock (stock-data.js) mit scoreAnswer/assessAnswer; kein Browser.
// Die Ortsangaben (N27-01/02) prüft zusätzlich offen26.test.cjs gegen die Quelle (fixtures/offen26-quellen.json).
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const dist = fs.existsSync('dist/content-contract.js') ? 'dist' : 'docs';
const { validatePackage, scoreAnswer, assessAnswer } = require('../' + dist + '/content-contract.js');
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
const Q = (id, qid = 'q1') => byId(id).questions.find(q => q.id === qid);
const zaehlt = (id, u, v, qid = 'q1') => !!scoreAnswer(Q(id, qid), JSON.stringify({ [u]: v })).units[u];
const P = n => 'g-daje-202-' + n;
const IDS = ['018', '041', '084', '109', '121', '166', '181'].map(P);

// alle geänderten Pakete: gültig, unchecked, typografische Apostrophe in den geänderten Texten
for (const id of IDS) {
  const p = byId(id);
  ok(validatePackage(JSON.parse(JSON.stringify(p))).ok, id + ': validatePackage');
  ok(p.reviewStatus === 'unchecked', id + ': reviewStatus unchecked');
  ok(!/'/.test(JSON.stringify([p.reading, p.questions.map(q => [q.text, q.prompt, q.modelAnswer, q.explanation])])), id + ': typografische Apostrophe');
}

// N27-01/02 · 084 + 121: keine ergänzten Ortsangaben
for (const id of [P('084'), P('121')]) {
  const p = byId(id), t = p.reading ? p.reading.text : p.questions[0].text;
  ok(!/Atlanta, negli Stati Uniti/.test(t) && !/Francia/.test(t), id + ': N27-01/02 ohne „negli Stati Uniti“ bei Atlanta und ohne „in Francia“');
  ok(/In Normandia, nel cimitero americano, una capsula resta chiusa fino al 6 giugno 2044/.test(t), id + ': N27-02 Normandie wie in der Voce');
  ok(/il cimitero = der Friedhof/.test(p.reading ? p.reading.text : p.questions[0].prompt), id + ': Worthilfe „il cimitero“');
}

// N27-03 · 018 g9: „dell’interno giardino“ zählt nicht mehr, „dell’antico giardino“ schon; g8 behält beide
ok(!zaehlt(P('018'), 'g9', 'interno'), 'N27-03: 018 g9 „interno“ abgelehnt');
ok(zaehlt(P('018'), 'g9', 'antico'), 'N27-03: 018 g9 „antico“ zählt');
ok(zaehlt(P('018'), 'g8', 'interno') && zaehlt(P('018'), 'g8', 'antico'), 'N27-03: 018 g8 „interno“/„antico“');
// N27-09 · 018: Virtus wie in der Quelle
ok(/qui ha giocato la squadra di pallacanestro Virtus\./.test(Q(P('018')).text) && !/Virtus Bologna/.test(Q(P('018')).text), 'N27-09: 018 „Virtus“ ohne erfundenen Zusatz');

// N27-04/05/06 · 109: richtige Antworten zählen
const sa = (qid, a) => assessAnswer(Q(P('109'), qid), a);
for (const a of ['Portano delle giacche fluorescenti.', 'Delle giacche fluorescenti dello stesso colore', 'Portano giacche fluorescenti dello stesso colore', 'Giacche fluorescenti gialle o arancioni', 'Delle giacche gialle o arancioni', 'Giacchette fluorescenti'])
  ok(sa('q1r4', a), 'N27-04: 109 q1r4 „' + a + '“ zählt');
for (const a of ['L’ha inventata David Engwicht', "l'ha inventata David Engwicht", 'È stato David Engwicht', 'L’ambientalista australiano David Engwicht', 'L’ha inventato David Engwicht'])
  ok(sa('q1r6', a), 'N27-05: 109 q1r6 „' + a + '“ zählt');
for (const a of ['Significa a piedi o con i piedi', 'Significa «con i piedi»', '«con i piedi»', 'Vuol dire a piedi', 'Vuol dire «a piedi»', 'A piedi o con i piedi', 'a piedi.'])
  ok(sa('q1r10', a), 'N27-06: 109 q1r10 „' + a + '“ zählt');
ok(!sa('q1r4', 'Delle scarpe') && !sa('q1r6', 'Un sindaco') && !sa('q1r10', 'In bicicletta'), 'N27-04–06: falsche Antworten weiter falsch');

// N27-07 · 084: Klammer, Halbgeviert- und Geviertstrich, „presente indicativo“
{
  const inf = { g1: 'preparare', g2: 'scoprire', g3: 'scrivere', g4: 'lavorare', g5: 'trovare', g6: 'vedere', g7: 'arrivare', g8: 'aggiungere', g9: 'aspettare', g10: 'restare' };
  for (const [g, v] of Object.entries(inf)) {
    const t = g === 'g9' || g === 'g10' ? 'presente' : 'passato prossimo';
    for (const a of [v + ' (' + t + ')', v + ' – ' + t, v + ' — ' + t, v + '; ' + t]) ok(zaehlt(P('084'), g, a), 'N27-07: 084 ' + g + ' „' + a + '“ zählt');
    if (t === 'presente') for (const a of [v + '; presente indicativo', v + '; indicativo presente']) ok(zaehlt(P('084'), g, a), 'N27-07: 084 ' + g + ' „' + a + '“ zählt');
  }
  ok(!zaehlt(P('084'), 'g9', 'aspettare (passato prossimo)') && !zaehlt(P('084'), 'g1', 'preparare (presente)') && !zaehlt(P('084'), 'g1', 'passato prossimo'), 'N27-07: falsches Tempus/nur Tempus weiter falsch');
}

// N27-08/10/11/16 · 166: natürlichere Situationen, Lösungen unverändert
{
  const q = Q(P('166')), t = q.text;
  ok(/9\. Una studentessa dice: «Non \[\[g10\]\] \(sapere, io\) ancora usare bene la macchina fotografica, ma \[\[g11\]\] \(volere, io\) imparare\.»/.test(t), 'N27-08: Satz 9 sapere + Infinitiv');
  ok(/6\. Una signora chiede: «\[\[g6\]\] \(sapere, Lei\) dov’è la sala del corso di fotografia\?»/.test(t), 'N27-10: Satz 6 ohne „al primo piano“');
  ok(/usare anche il cellulare\./.test(t) && !/il telefono/.test(t), 'N27-11: „il cellulare“');
  ok(/«Se \[\[g9\]\] \(volere, voi\) fare il corso, compilate questo modulo\.»/.test(t) && !/iscrivervi/.test(t), 'N27-16: Satz 8 ohne Reflexiv-Enklise');
  ok(q.gaps.map(g => g.acceptedAnswers[0]).join() === 'posso,vuole,dobbiamo,potete,viene,Sa,vengono,possono,volete,so,voglio,veniamo,sappiamo', '166: Lösungen unverändert');
  ok(t.split('\n').length === 10, '166: zehn Situationen');
}

// N27-12 · 181: grandi ↔ famosi in g4/g6 beide richtig; Wortkasten (normal) zählt jede Lösung
for (const [g, v] of [['g4', 'grandi'], ['g4', 'famosi'], ['g6', 'famosi'], ['g6', 'grandi']]) ok(zaehlt(P('181'), g, v), 'N27-12: 181 ' + g + ' „' + v + '“ zählt');
ok(scoreAnswer(Q(P('181')), JSON.stringify({ g4: 'famosi', g6: 'grandi' })).got === 2, 'N27-12: 181 Tausch ergibt 2/2');
ok(!zaehlt(P('181'), 'g4', 'piccole') && !zaehlt(P('181'), 'g6', 'famose'), 'N27-12: falsche Formen weiter falsch');
// N27-14 · 181: Worthilfen Cinquecento/Settecento/metà, ohne die Lösung „seconda“ zu verraten
{
  const pr = Q(P('181')).prompt;
  ok(/il Cinquecento = das 16\. Jahrhundert/.test(pr) && /il Settecento = das 18\. Jahrhundert/.test(pr) && /la metà = die Hälfte/.test(pr), 'N27-14: Worthilfen');
  ok(!/seconda/.test(pr), 'N27-14: Worthilfe verrät g13 („seconda“) nicht');
}

// N27-13 · 041: Erklärung stimmt mit dem Text überein
{
  const q = Q(P('041'));
  ok(/prima di «bottega» c’è «Una» e prima di «artista» c’è «un»: ci vuole il singolare\./.test(q.explanation) && !/nel testo c’è sempre/.test(q.explanation), 'N27-13: 041 Erklärung');
  ok(/Una \[\[g1\]\]/.test(q.text) && /di un \[\[g4\]\]/.test(q.text), 'N27-13: „Una“/„un“ stehen wirklich vor den Lücken');
  ok(/Vor „bottega“ steht „Una“, vor „artista“ steht „un“/.test(q.explanationHelp), 'N27-13: deutsche Hilfe');
}
// Nachprüfung-Hinweis „Quellenzeile sichtbar?“: Pakete ohne Lesetext nennen die Bearbeitung direkt im Auftrag (wie reading.title bei 084/109);
// die volle Quellenangabe steht unter „Quelle und Hinweise“ (Browser: uebung.e2e.cjs, Schritt „B27 Quelle“)
for (const n of ['018', '041', '121', '167', '181']) {
  const q = Q(P(n));
  ok(!byId(P(n)).reading && /^Completa il testo \(da Wikipedia, adattato\) con /.test(q.prompt) && /^Ergänze den Text \(nach Wikipedia, bearbeitet\) mit /.test(q.promptHelp), P(n) + ': „da Wikipedia, adattato“ im Auftrag');
}
for (const n of ['084', '109']) ok(/\(da Wikipedia, adattato\)$/.test(byId(P(n)).reading.title), P(n) + ': Lesetitel nennt die Bearbeitung');
console.log('korrektur27.test: ' + n + ' Prüfungen bestanden');
