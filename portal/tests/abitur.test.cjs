// Build 16 · Abitur Kl. 12/13 (UEBERGABE-OPUS.md 7k-b16-abitur): Inhalte im Prüfungsformat, echte Texte mit Quelle,
// Sprachmittlung nur Deutsch → Italienisch, Teil B und Kolloquium, Redemittel. Reine Datenprüfung, kein Browser.
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const dist = fs.existsSync('dist/content-contract.js') ? 'dist' : 'docs';
const { validatePackage } = require('../' + dist + '/content-contract.js');
const load = (f, name) => {
  const c = {};
  vm.createContext(c);
  vm.runInContext(fs.readFileSync(path.join(dist, f), 'utf8').replace(/^'use strict';/, '').replace(/^const /gm, 'var ') + `;this.v=${name};`, c);
  return c.v;
};
const stock = load('stock-data.js', 'STOCK_PACKAGES');
const byId = id => stock.find(x => x.id === id);
let n = 0;
const ok = (cond, msg) => (assert.ok(cond, msg), n++);
const gram = stock.filter(x => x.kind === 'grammar');
const opens = x => (x.questions || []).filter(q => q.type === 'open_answer');

// F16-03: Eine Schreibaufgabe, die sich auf einen Text bezieht („Leggi …“, „il testo“, „le due opinioni“, «Titel»), braucht
// den Text im Paket (Lesetext oder Aufgabentext). Gilt für ALLE Pakete; die folgenden liegen außerhalb von Kl. 12/13 und
// sind als offener Punkt gemeldet (Build 16) – neue Fälle lässt der Test nicht durch.
const OFFEN_AUSSERHALB = new Set(['g-daje-b1b2-037', 'g-daje-b1b2-050', 'g-daje-b1b2-060', 'g-daje-b1b2-070', 'g-daje-b1b2-077', 'g-daje-b1b2-105', 'g-daje-b1b2-135']);
const BEZUG = /(?:^|[.!?:]\s+)Leggi|\b(?:nel|il|del|dal) (?:testo|racconto|brano)\b|\b(?:la|della|nella) lettera\b|\ble due opinioni\b|«[A-ZÀ-Ý][^»]{8,80}»/;
const ohneText = [];
for (const x of gram) {
  const hatText = !!x.reading || (x.questions || []).some(q => q.text || q.items);
  for (const q of opens(x)) {
    const kopf = String(q.prompt || '').split('\n')[0];
    // „Scrivi un piccolo testo … Leggi il testo a una compagna“: gemeint ist der eigene Text der Schülerin (Build 16, Kl. 8/9)
    const eigen = /\b(?:Scrivi|Fai)\b[^.]*\b(?:testo|frasi)\b/.test(kopf) && !/«|lettera|opinioni|racconto|brano/.test(kopf);
    if (BEZUG.test(kopf) && !eigen && !hatText && !OFFEN_AUSSERHALB.has(x.id)) ohneText.push(x.id + '/' + q.id);
  }
}
ok(!ohneText.length, 'Schreibaufgabe verweist auf einen Text, der im Paket fehlt: ' + ohneText.join(', '));
for (const id of ['g-daje-b1b2-097', 'g-daje-b1b2-144', 'g-daje-b1b2-177']) {
  const x = byId(id);
  ok(x && x.reading && x.reading.text.length > 300, id + ': Lesetext fehlt (F16-03)');
}
ok(byId('g-daje-b1b2-144').sources.some(s => /Barriera_architettonica&oldid=\d+/.test(s.url || s.citation)), 'b1b2-144: Quelle mit oldid');

// F16-02: In Kl. 12/13 (und im Abitur) nur Sprachmittlung Deutsch → Italienisch. Die beiden IT→DE-Pakete stehen jetzt in
// Kl. 11 – mit unveränderter ID.
const sm1213 = gram.filter(x => /-sprachmittlung$/.test(x.grammar.topic) && Number(x.catalog.grade) >= 12);
ok(sm1213.length >= 5, 'Sprachmittlung Kl. 12/13: ' + sm1213.length);
for (const x of sm1213) {
  ok(x.reading && x.reading.language === 'de', x.id + ': Ausgangstext muss deutsch sein');
  ok(opens(x).every(q => (q.answerLanguage || x.language) === 'it'), x.id + ': Antwort auf Italienisch');
}
for (const id of ['g-it12-sprachmittlung-s1', 'g-it13-sprachmittlung-s1']) {
  const x = byId(id);
  ok(x && x.grammar.topic === 'it11-sprachmittlung' && x.catalog.grade === 11 && x.catalog.textbook.volume === '4', id + ': nach Kl. 11 verschoben');
  ok(/, Jgst\. 11 · Sprachmittlung Italienisch → Deutsch/.test(x.catalog.curriculum), id + ': Lehrplanbezug Kl. 11');
  ok(!x.grammar.rule, id + ': Merkkasten des Zielthemas gilt');
}
// Neue DE→IT-Aufgaben aus der deutschen Wikipedia, mit Version (oldid) und Lizenz
const dt = byId('g-it12-sprachmittlung-s4'),
  mt = byId('g-it13-sprachmittlung-s3');
ok(dt && /Deutschlandticket&oldid=272278953/.test(dt.sources.map(s => s.url).join(' ')), 'Deutschlandticket mit oldid');
ok(mt && /oldid=272396628/.test(mt.sources.map(s => s.url).join(' ')), 'Mülltrennung mit oldid');
for (const x of [dt, mt]) ok(x.sources.some(s => /CC BY-SA 4\.0/.test(s.citation) && /gekürzt/.test(s.citation)), x.id + ': Lizenz und „gekürzt“');
const wMt = mt.reading.text.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu).length;
ok(wMt >= 400 && wMt <= 650, 'Kl. 13 Ausgangstext 400–650 Wörter: ' + wMt);
ok(!/\d{2,3}\s*[–-]\s*\d{2,3}\s*parole/.test(opens(mt)[0].prompt), 'Kl. 13: keine Zielwortzahl im Auftrag (wie im Abitur)');
ok(/\(Testo tedesco: circa \d+ parole\.\)/.test(opens(mt)[0].prompt), 'Kl. 13: Länge des Ausgangstextes genannt');

// F16-16: Richtwert „ein Drittel“ statt der Länge des Ausgangstextes als Ziel; F16-07: 40/60-Gruppen erkennen B.2 richtig
const views = fs.readFileSync(path.join(dist, 'views.js'), 'utf8');
const fn = (name, end) => views.slice(views.indexOf('function ' + name + '('), views.indexOf(end, views.indexOf('function ' + name + '(')));
const ctx = { visibleText: s => s };
vm.createContext(ctx);
vm.runInContext(fn('wortZiel', '\nconst zielText') + '\n' + fn('selbstcheckParse', '\nconst SC_KEY') + ';this.wortZiel=wortZiel;this.selbstcheckParse=selbstcheckParse;', ctx);
const zMt = ctx.wortZiel(opens(mt)[0]);
ok(zMt && zMt.drittel && zMt.min >= 110 && zMt.max <= 190, 'Kl. 13 Mülltrennung: Richtwert ⅓ statt 450 – ' + JSON.stringify(zMt));
const zDt = ctx.wortZiel(opens(dt)[0]);
ok(zDt && !zDt.drittel && zDt.min === 130 && zDt.max === 150, 'Kl. 12 Deutschlandticket: eigenes Ziel 130–150 – ' + JSON.stringify(zDt));
ok(ctx.wortZiel({ type: 'open_answer', prompt: 'Scrivi un’e-mail (circa 100 parole). (Testo tedesco: circa 281 parole.)' }).max === 100, 'Ziel vor Textlänge');
const b2 = ctx.selbstcheckParse('Controlla: (1) **Contenuto:** a. (2) **Lingua e stile del testo:** b. (3) **Lingua:** c. Il modello mostra il tema 3.1. All’esame scegliete un solo tema.');
ok(b2.items.map(i => i.grp).join() === 'inhalt,inhalt,sprache', 'B.2: Stil des Textes = Inhalt, eigene Sprache = Sprache');
ok(/^Il modello mostra/.test(b2.note), 'Hinweis „Il modello mostra …“ steht unter der Liste');

// F16-07/F16-04/F16-05/F16-12: Teil B (B.1 Riassumete, B.2 Analizzate … lingua e stile, B.3 Scegliete 3.1/3.2), echte Texte
const teilB = gram.filter(x => /^it1[23]-scrittura$/.test(x.grammar.topic));
ok(teilB.filter(x => x.catalog.grade === 12).length >= 2 && teilB.filter(x => x.catalog.grade === 13).length >= 3, 'Teil B: Kl. 12 ≥ 2, Kl. 13 ≥ 3 – ' + teilB.length);
for (const x of teilB) {
  ok(validatePackage(JSON.parse(JSON.stringify(x))).ok, x.id + ': Vertrag');
  const qs = opens(x);
  ok(qs.length === 3, x.id + ': drei Aufgaben');
  ok(/^\*\*B\.1\*\* Riassumete/.test(qs[0].prompt) && /^\*\*B\.2\*\* Analizzate .*tenendo conto anche della lingua e dello stile/.test(qs[1].prompt) && /^\*\*B\.3\*\* Scegliete .*\*\*3\.1\*\*.*\*\*3\.2\*\*/.test(qs[2].prompt), x.id + ': Format B.1/B.2/B.3 (voi)');
  ok(qs.every(q => !/\d{2,3}\s*(?:[–-]\s*\d{2,3}\s*)?parole/.test(q.prompt)), x.id + ': keine Wortzahl in Teil B');
  ok(qs.every(q => q.modelAnswer && ctx.selbstcheckParse(q.explanation) && ctx.selbstcheckParse(q.explanationHelp)), x.id + ': Muster und Checkliste IT/DE');
  ok(['gA', 'eA', 'beide'].includes(x.catalog.niveau), x.id + ': Niveau gA/eA (F16-19)');
  // Build 21: eine zweite Quelle nur für Sachangaben der Premessa (Matteotti: Daten nach Wikipedia), auch mit Version
  const ext = x.sources.filter(s => s.kind === 'external' && !/^Sachangaben/.test(s.citation));
  ok(ext.length === 1 && (/oldid=\d+/.test(ext[0].url) || /^https:\/\/storia\.camera\.it\/regno\/lavori\/leg\d+\/sed\d+\.pdf$/.test(ext[0].url)), x.id + ': Quelle mit Version (oder amtliches Protokoll als PDF)');
  ok(x.sources.filter(s => /^Sachangaben/.test(s.citation)).every(s => /oldid=\d+/.test(s.url) && /CC BY-SA 4\.0/.test(s.citation)), x.id + ': Sachquelle mit Version');
  if (/storia\.camera\.it/.test(ext[0].url)) ok(/Gemeinfrei: amtliches Werk/.test(ext[0].citation) && /ist \d{4} gestorben \(mehr als 70 Jahre\)/.test(ext[0].citation) && /Atti parlamentari/.test(ext[0].citation), x.id + ': amtliches Protokoll, gemeinfrei begründet');
  else if (/wikisource/.test(ext[0].url)) ok(/Gemeinfrei: .* ist \d{4} gestorben \(mehr als 70 Jahre\)/.test(ext[0].citation), x.id + ': gemeinfrei begründet');
  else ok(/CC BY-SA 4\.0/.test(ext[0].citation) && /gekürzt/.test(ext[0].citation), x.id + ': Lizenz und „gekürzt“');
  const w = x.reading.text.split(/\*\*Annotazioni\*\*/)[0].match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu).length;
  ok(w >= 380 && w <= 720, x.id + ': Textlänge wie im Abitur (gA 400–500, eA 600–700): ' + w);
}
ok(teilB.some(x => /Rosso_Malpelo/.test(x.sources.map(s => s.url).join())) && teilB.some(x => /Ci%C3%A0ula/.test(x.sources.map(s => s.url).join())) && teilB.some(x => /Sull%27Oceano/.test(x.sources.map(s => s.url).join())), 'Verga, Pirandello, De Amicis');
ok(teilB.some(x => /Turismo_responsabile/.test(x.sources[1].url)) && teilB.some(x => /Televisione_in_Italia/.test(x.sources[1].url)), 'Sachtexte Tourismus und Medien');
ok(teilB.find(x => /Ci%C3%A0ula/.test(x.sources[1].url)).catalog.curriculum.endsWith('nur eA'), 'Pirandello: eA-Chip');

// F16-15: Kolloquium – je Themenfeld (1, 3, 4, 5) eine Karte „Kurzreferat vorbereiten“, ohne Aufnahme
// (Build 17, N17-25: im italienischen Titel „ambito tematico“ statt „Themenfeld“)
const koll = gram.filter(x => x.grammar.topic === 'it13-kolloquium' && x.id !== 'g-it13-kolloquium-l1') /* l1 (Build 57): Einstieg in Schritten */;
ok(koll.length === 4, 'Kolloquium: 4 Karten – ' + koll.length);
for (const t of ['i media', 'l’individuo e la società', 'l’Italia nazione d’arte e cultura', 'il turismo']) ok(koll.some(x => x.title.includes('(ambito tematico: ' + t + ')')), 'Kolloquium Themenfeld ' + t);
for (const x of koll) {
  ok(opens(x).length === 2 && /scaletta/.test(opens(x)[0].prompt) && /commissione/.test(opens(x)[1].prompt), x.id + ': Gliederung und Nachfrage');
  ok(!(x.questions || []).some(q => /record|audio|aufnahme/i.test(q.type)), x.id + ': keine Aufnahme');
}
ok(koll.filter(x => /Art\. 5 der Legge 22 aprile 1941, n\. 633/.test(x.sources[1].citation)).length === 3, 'Verfassung: amtliches Werk begründet');

// Passato remoto an echter Literatur statt Märchen (IDs bleiben)
for (const id of ['g-it12-remoto-prod-l3', 'g-it13-remoto-prod-l3', 'g-it13-remoto-prod-m2', 'g-it13-remoto-prod-s2']) {
  const x = byId(id);
  ok(x && x.sources.some(s => /it\.wikisource\.org.*oldid=\d+/.test(s.url || '') && /Gemeinfrei/.test(s.citation) && /bearbeitet/.test(s.citation)), id + ': Literaturquelle');
  ok(!/C’era una volta|fiaba/i.test(JSON.stringify(x.questions)), id + ': kein Märchen mehr');
}

// F16-18: falsche Freunde für Schule und Sprachmittlung statt A1-Paaren; F16-13: Verbalstil
ok(!byId('g-it12-lessico-l2').questions[0].pairs.some(p => p.left === 'caldo') && byId("g-it12-lessico-l2").questions[0].pairs.some(p => p.left === "la promozione" && /Versetzung/.test(p.right)), 'it12-lessico-l2: Schul-Falsche-Freunde');
ok(/Verbalstil/.test(byId('g-it13-lessico-l1').grammar.ruleHelp || '') || /Verbalstil/.test(byId('g-it13-lessico-s4')?.questions[0].promptHelp || ''), 'it13-lessico: Verbalstil');
ok(byId('g-it13-lessico-s4')?.title === 'Rendi più scorrevole', 'it13-lessico-s4: neue Übung hinten angehängt');

// F16-09: keine Sachangaben mehr nach einer nicht mehr abrufbaren Quelle
for (const x of gram) ok(!/L’ESA ricorda|spiegazione divulgativa dell’ESA/.test(JSON.stringify(x.questions)), x.id + ': ESA-Satz ersetzt');
for (const id of ['g-daje-b1b2-142', 'g-daje-b1b2-169', 'g-daje-b1b2-170', 'g-daje-b1b2-171']) ok(byId(id).sources.some(s => /oldid=\d+/.test(s.url || '')), id + ': Quelle mit Version');

// F16-14: Redemittel Oberstufe für Kl. 12/13 (nur wiedererkennen: ID-Präfix it-redemittel-)
for (const id of ['it-redemittel-analisi', 'it-redemittel-grafico', 'it-redemittel-referat', 'it-redemittel-operatori']) {
  const x = byId(id);
  ok(x && x.kind === 'vocabulary' && x.catalog.grade === 12 && x.collection === 'Redemittel Oberstufe' && x.entries.length >= 10, id);
  ok(x.sources[0].kind === 'own' && /Eigene Zusammenstellung/.test(x.sources[0].citation), id + ': eigene Zusammenstellung');
  ok(validatePackage(JSON.parse(JSON.stringify(x))).ok, id + ': Vertrag');
}
const ops = byId('it-redemittel-operatori').entries.map(e => e.target);
ok(ops.some(t => /^Riassumete/.test(t)) && ops.some(t => /^Analizzate/.test(t)) && ops.some(t => /^Scegliete/.test(t)), 'Operatoren in der voi-Form');

// Neu oder geändert: Prüfstand „unchecked“
for (const x of [...teilB, ...koll, dt, mt, byId('g-it13-lessico-s4')]) ok(['unchecked', 'checked'].includes(x.reviewStatus), x.id + ': reviewStatus gesetzt');

console.log(`Abitur Kl. 12/13 (Build 16): ${n} Prüfungen bestanden.`);
