// Build 25 · Korrektur nach der Nachprüfung der Builds 23/24 (N25-01 … N25-16). Reine Datenprüfung am gebündelten
// Grundstock (stock-data.js) plus Quelltext von views.js/app.css für den Buchstaben-Wortkasten; kein Browser.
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
const Q = (id, qid = 'q1') => byId(id).questions.find(q => q.id === qid);
// eine Einheit bewerten: zählt die Antwort v in der Lücke/Zelle u?
const zaehlt = (id, u, v, qid = 'q1') => !!scoreAnswer(Q(id, qid), JSON.stringify({ [u]: v })).units[u];
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'rest24-quellen.json'), 'utf8'));
const FX23 = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'rest23-quellen.json'), 'utf8'));
const norm = s => String(s || '').replace(/[’‘]/g, "'").replace(/[«»“”"]/g, '"').replace(/\s+/g, ' ').trim();

// N25-01 · 202-148: Satz 3 sagt, was in der Quelle steht (Fachleute antworten auf Fragen von Publikum und Journalisten)
{
  const q2 = Q('g-daje-202-148', 'q2');
  ok(!/I giornalisti hanno risposto/.test(q2.prompt) && /3\. Alcuni esperti hanno risposto alle domande del pubblico e dei giornalisti\./.test(q2.prompt), 'N25-01: Satz 3 sachlich richtig');
  ok(/^Applicazione: trasforma le frasi della notizia al futuro semplice\./.test(q2.prompt) && !/Nespoli parla/.test(q2.prompt), 'N25-01: neutraler Auftrag');
  ok(/Alcuni esperti risponderanno alle domande del pubblico e dei giornalisti\./.test(q2.modelAnswer), 'N25-01: Musterlösung');
  ok(norm(FX['g-daje-202-148'].text).includes('hanno risposto alle domande del pubblico e dei giornalisti'), 'N25-01: Quelle belegt den Satz');
  // N25-15: Passiv als Passiv benannt, Schwierigkeit passend zu drei Lücken
  const p = byId('g-daje-202-148');
  ok(/passato prossimo in forma passiva/.test(Q('g-daje-202-148').explanation) && p.grammar.difficulty === 'schwer' && /livello difficile/.test(p.description), 'N25-15: Erklärung Passiv, Stufe passt zum Wissenschaftstext');
}

// N25-02 · 120: gleichwertige Artikel zählen
for (const [g, v] of [['g11', 'una'], ['g11', 'la'], ['g7', 'il'], ['g7', 'un'], ['g10', 'il'], ['g10', 'un']]) ok(zaehlt('g-daje-b1b2-120', g, v), 'N25-02: 120 ' + g + ' „' + v + '“ zählt');
for (const [g, v] of [['g11', 'un'], ['g7', 'una'], ['g10', 'lo'], ['g9', 'Un']]) ok(!zaehlt('g-daje-b1b2-120', g, v), 'N25-02: 120 ' + g + ' „' + v + '“ zählt nicht');
ok(/«una nuova ala»/.test(Q('g-daje-b1b2-120').explanation) && /tutti e due/.test(Q('g-daje-b1b2-120').explanation), 'N25-02: Erklärung nennt beide Artikel');

// N25-03 · 099: grembiuli di/in gomma
ok(zaehlt('g-daje-b1b2-099', 'g6', 'in') && zaehlt('g-daje-b1b2-099', 'g6', 'di') && !zaehlt('g-daje-b1b2-099', 'g6', 'da'), 'N25-03: 099 g6 di/in');
ok(/«usati … dalle persone»/.test(Q('g-daje-b1b2-099').explanation) && !/«usati dalle persone»/.test(Q('g-daje-b1b2-099').explanation), 'N25-16: 099 Zitat mit Auslassung');

// N25-04 · ISPRA: wörtlich übernommene Werte zählen, falsche Zeile nicht
{
  const tq = Q('g-it12-lessico-s2');
  const zelle = i => tq.rows[i][1].id;
  for (const v of ['214,4 euro/abitante', '214.4 euro/abitante', '214,4€', '214,4 euro per abitante', '214,4 euro all’anno', "214,4 euro all'anno", '214,4 €/abitante'])
    ok(zaehlt('g-it12-lessico-s2', zelle(6), v), 'N25-04: c7 „' + v + '“ zählt');
  for (const v of ['+ 2,3 %', '+2,3 per cento', '+ 2,3 per cento', '+2.3 %']) ok(zaehlt('g-it12-lessico-s2', zelle(0), v), 'N25-04: c1 „' + v + '“ zählt');
  for (const v of ['214', '197', '2,3 euro/abitante']) ok(!zaehlt('g-it12-lessico-s2', zelle(6), v), 'N25-04: c7 „' + v + '“ zählt nicht');
  ok(tq.rows[6][1].acceptedAnswers.includes('214,4 euro/abitante'), 'N25-04: Schrägstrich in der Lösung (grammatik.py: „\\/“)');
  // N25-13: kein Tagesdatum, das auf der Seite nicht steht
  const s = byId('g-it12-lessico-s2').sources.find(x => x.kind === 'external');
  ok(!/11\. Dezember/.test(s.citation) && /Dezember 2025/.test(s.citation) && s.meta.date === '2025-12', 'N25-13: ISPRA-Datum wie auf der Seite');
}

// N25-05 · 160 (Kl. 11): passato remoto nur erkennen, keine Lücke verlangt es
{
  const q = Q('g-daje-b1b2-160');
  ok(!/passato remoto\)/.test(q.text) && !q.gaps.some(g => g.acceptedAnswers.some(a => /^(fu|venne|furono|vennero) /.test(a))), 'N25-05: keine Lücke im passato remoto');
  ok(/tutto il materiale fu inviato al Museo/.test(q.text) && /venne posta nelle sale/.test(q.text) && /catalogo che fu pubblicato nel 1888/.test(q.text) && /«fu inviato», «venne posta» e «fu pubblicato»/.test(q.prompt), 'N25-05: Formen des Originals stehen im Text und werden im Auftrag genannt');
  ok(/devi solo riconoscerle/.test(q.prompt) && !/zählen fu und venne/.test(q.explanationHelp), 'N25-05: Auftrag „nur erkennen“, alter Hinweis weg');
  ok(q.gaps.length >= 8, 'N25-05: weiter mindestens 8 Lücken (' + q.gaps.length + ')');
  const nr = [...q.text.matchAll(/\[\[(g\d+)\]\]/g)].map(m => m[1]);
  ok(nr.join() === q.gaps.map(g => g.id).join(), 'N25-05: Lücken in Textreihenfolge (Nummern 1 … n)');
  ok(zaehlt('g-daje-b1b2-160', 'g11', 'era stato') && zaehlt('g-daje-b1b2-160', 'g12', 'regolato') && !zaehlt('g-daje-b1b2-160', 'g11', 'fu'), 'N25-05: neue Lücken (trapassato, participio)');
  const src = norm(FX['g-daje-b1b2-160'].text);
  ok(src.includes('che era stato allievo di Gaston Maspero') && src.includes('in base a quanto regolato dalla legge'), 'N25-05: neue Lösungen = Original');
}

// N25-06 · 111: austauschbare Konnektoren
for (const [g, v] of [['g4', 'Dunque'], ['g4', 'in sostanza'], ['g7', 'in sostanza'], ['g7', 'dunque'], ['g8', 'tuttavia'], ['g8', 'invece']]) ok(zaehlt('g-daje-b1b2-111', g, v), 'N25-06: 111 ' + g + ' „' + v + '“ zählt');
for (const [g, v] of [['g4', 'altrimenti'], ['g8', 'nemmeno'], ['g2', 'finché']]) ok(!zaehlt('g-daje-b1b2-111', g, v), 'N25-06: 111 ' + g + ' „' + v + '“ zählt nicht');

// N25-07 · 038: zweite schlüssige Reihenfolge A–C–H–E
{
  const q = Q('g-daje-b1b2-038');
  const r = (o) => scoreAnswer(q, JSON.stringify(Object.fromEntries(o.map((b, i) => ['g' + (i + 1), b]))));
  ok(r('GDJAHCEBIF'.split('')).got === 10 && r('GDJACHEBIF'.split('')).got === 10, 'N25-07: beide Reihenfolgen 10/10');
  ok(r('GDJHACEBIF'.split('')).got < 10, 'N25-07: andere Vertauschung bleibt falsch');
  ok(/va bene anche A – C – H – E/.test(q.explanation) && /Usa ogni blocco una volta/.test(q.prompt), 'N25-07: Erklärung und Auftrag');
}

// N25-08 · Glossen in Kl. 10 mit passato prossimo (passato remoto ist erst Kl. 11 und nur rezeptiv)
{
  const p38 = Q('g-daje-b1b2-038').prompt, p83 = Q('g-daje-b1b2-083').prompt;
  ok(/«intesi» = ho sentito/.test(p38) && /«ristettero» = si sono fermati/.test(p38) && /«pigliò» = ha preso/.test(p38) && !/= (sentii|si fermarono|prese)\b/.test(p38), 'N25-08: 038 Glossen');
  ok(/«aperse» = ha aperto/.test(p83) && /si è sentito/.test(p83) && !/= aprì|si sentì/.test(p83), 'N25-08: 083 Glossen');
  // N25-16: 089 „ebbe visto“ erklärt
  ok(/ebbe visto \(trapassato remoto\) = hatte gesehen/.test(Q('g-daje-b1b2-089').prompt), 'N25-16: 089 ebbe visto');
}

// N25-09 · 177: Terna-Satz wieder da, Zahl als italienische Zahl erkennbar
{
  const p = byId('g-daje-b1b2-177');
  const t = p.reading.text;
  ok(/Terna, la società responsabile in Italia della gestione dei flussi di energia elettrica sulla rete ad alta tensione, stima annualmente il risparmio consentito dall’adozione dell’ora legale\./.test(t), 'N25-09: Terna-Satz im Lesetext');
  ok(t.indexOf('Terna') < t.indexOf('Per il periodo compreso tra il 2004 e il 2012'), 'N25-09: vor der Zahl');
  ok(norm(FX23.oralegale.text).includes(norm('Terna, la società responsabile in Italia della gestione dei flussi di energia elettrica sulla rete ad alta tensione, stima annualmente il risparmio consentito dall’adozione dell’ora legale.')), 'N25-09: Satz steht in der Quelle');
  const m = p.questions[0].modelAnswer;
  ok(/In Italia, secondo Terna, tra il 2004 e il 2012/.test(m) && !/energia risparmiata in meno/.test(m), 'N25-09/N25-16: Muster');
  const wz = m.split(/\s+/).length;
  ok(wz >= 200 && wz <= 260, 'N25-09: Muster 200–260 Wörter (' + wz + ')');
}

// N25-10 · 170: Angleichung im Lesetext korrigiert, in der Quellenzeile genannt
{
  const p = byId('g-daje-b1b2-170');
  ok(/L’Italia è così diventata il quinto Paese/.test(p.questions[0].text) && !/così diventato/.test(p.questions[0].text), 'N25-10: diventata');
  ok(/Concordanza corretta/.test(p.sources[1].citation) && /diventato/.test(p.sources[1].citation), 'N25-10: Korrektur in der Quellenzeile');
}

// N25-11 · it13-lessico-s5: du-Form, Umfang
{
  const q = Q('g-it13-lessico-s5');
  const de = q.promptHelp + ' ' + q.explanationHelp;
  ok(!/\b(Schreibt|Bringt|berücksichtigt|Prüft|eurem|euch)\b/.test(de) && /Schreib einen Kommentar/.test(q.promptHelp) && /Prüfe selbst/.test(q.explanationHelp), 'N25-11: Deutsch in der du-Form');
  ok(!/\b(Scrivete|Portate|considerate|vostra|conoscete)\b/.test(q.prompt + q.explanation) && /Scrivi un commento/.test(q.prompt), 'N25-11: Italienisch in der tu-Form');
  ok(/\(circa 250 parole\)/.test(q.prompt) && /etwa 250 Wörter/.test(q.promptHelp), 'N25-11: Umfang');
}

// N25-12 · Auslassungen markiert
ok(/e di una indicizzazione più evoluta\. \[…\]\n/.test(Q('g-daje-b1b2-081').text), 'N25-12: 081 […]');
ok(/ad alte temperature;\n\[…\]\n- i grembiuli, come quelli/.test(Q('g-daje-b1b2-099').text), 'N25-12: 099 […]');
ok(/gli era passata su\. \[…\]$/m.test(byId('g-daje-b1b2-083').reading.text), 'N25-12: 083 Block J […]');

// N25-13 · Quellenzeilen
for (const id of ['g-daje-b1b2-102', 'g-daje-b1b2-182']) ok((byId(id).sources[1].citation.match(/action=history/g) || []).length === 1, 'N25-13: ' + id + ' Versionsgeschichte einmal');
{
  const s = byId('g-daje-b1b2-146').sources[1];
  ok(/Version 922917 vom 19\.4\.2026/.test(s.citation) && s.meta.date === '2026-04-19', 'N25-13: 146 Wikivoyage-Datum');
}

// N25-14 · 083/038: Thema „Cuore“, Wortkasten mit Großbuchstaben, Umbruch auf dem Handy
for (const id of ['g-daje-b1b2-083', 'g-daje-b1b2-038']) {
  const p = byId(id);
  ok(p.grammar.topic === 'ecco3-romanzo' && p.catalog.textbook.unit === 'Extra · Lehrplanthemen' && p.catalog.grade === 10, 'N25-14: ' + id + ' im Thema «Cuore»');
  ok(Q(id).gaps.every(g => /^[A-J]$/.test(g.acceptedAnswers[0])), 'N25-14: ' + id + ' Buchstaben groß in den Lösungen');
}
{
  const views = fs.readFileSync(path.join(dist, 'views.js'), 'utf8');
  const css = fs.readFileSync(path.join(dist, 'app.css'), 'utf8');
  ok(/const buchstaben = bankAll\.length > 1 && bankAll\.every\(w => \/\^\\p\{Lu\}\$\/u\.test\(w\)\)/.test(views) && /buchstaben \? w0 : ixKlein\(w0, x\)/.test(views), 'N25-14: Buchstaben-Chips nicht kleingeschrieben');
  ok(/\.word-bank\.is-buchstaben\.is-streifen \{ flex-wrap: wrap; overflow-x: visible; \}/.test(css), 'N25-14: Buchstabenzeile bricht um');
}

// Allgemein: alle geänderten Pakete gültig, Arbeitsfassung, typografische Apostrophe
const IDS = ['g-daje-202-148', 'g-daje-b1b2-120', 'g-daje-b1b2-099', 'g-it12-lessico-s2', 'g-daje-b1b2-160', 'g-daje-b1b2-111', 'g-daje-b1b2-038', 'g-daje-b1b2-083', 'g-daje-b1b2-089', 'g-daje-b1b2-177', 'g-daje-b1b2-170', 'g-it13-lessico-s5', 'g-daje-b1b2-081', 'g-daje-b1b2-102', 'g-daje-b1b2-182', 'g-daje-b1b2-146'];
for (const id of IDS) {
  const p = byId(id);
  ok(validatePackage(JSON.parse(JSON.stringify(p))).ok, id + ': validatePackage');
  ok(['unchecked', 'checked'].includes(p.reviewStatus), id + ': reviewStatus gesetzt');
  ok(!/'/.test(JSON.stringify({ r: p.reading || {}, q: p.questions.map(q => [q.text, q.prompt, q.modelAnswer, q.explanation]) })), id + ': typografische Apostrophe');
}
console.log('korrektur25.test: ' + n + ' Prüfungen bestanden');
