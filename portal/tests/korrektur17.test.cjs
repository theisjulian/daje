// Build 17 · Korrektur nach der Nachprüfung von Build 16 (runde17/nachpruefung-b16.md, N17-01 … N17-25).
// Reine Datenprüfung am gebündelten Grundstock (stock-data.js), kein Browser.
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const dist = fs.existsSync('dist/content-contract.js') ? 'dist' : 'docs';
const { validatePackage, assessAnswer, scoreAnswer } = require('../' + dist + '/content-contract.js');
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
const J = x => JSON.stringify(x);
let n = 0;
const ok = (cond, msg) => (assert.ok(cond, msg), n++);
const q1 = id => byId(id).questions[0];
const sc = (q, answers) => scoreAnswer(q, JSON.stringify(answers));

// ---- P1 ----
// N17-01: Die acht richtigen Lösungen aus der Nachprüfung (Browser: 3 von 8) zählen jetzt alle (8 von 8).
{
  const q = q1('g-it13-lessico-s4');
  const acht = {
    s1: 'dopo che fu approvata la legge',
    s2: 'poiché sono aumentati gli affitti',
    s3: 'per ridurre il traffico',
    s4: 'quando partirono',
    s5: 'anche se il numero dei turisti è aumentato',
    s6: 'dopo che è stata chiusa la miniera',
    s7: 'da quando esiste il biglietto unico',
    s8: 'siccome mancano insegnanti'
  };
  const r = sc(q, acht);
  ok(r.got === 8 && r.max === 8, 'N17-01: 8 richtige Varianten → 8/8, war ' + r.got + '/' + r.max);
  ok(assessAnswer(q, JSON.stringify(acht)), 'N17-01: ganze Aufgabe richtig');
  // weitere korrekte Varianten aus dem Bericht
  const mehr = {
    s1: ['dopo che la legge fu approvata', 'dopo che hanno approvato la legge'],
    s2: ['poiché gli affitti crescono', 'poiché gli affitti sono cresciuti'],
    s5: ['anche se è cresciuto il numero dei turisti', 'anche se è aumentato il numero dei turisti', 'anche se i turisti aumentano', 'anche se il numero dei turisti aumenta'],
    s6: ['dopo che la miniera fu chiusa', 'dopo che chiusero la miniera'],
    s7: ['da quando si è introdotto il biglietto unico', 'da quando il biglietto unico è stato introdotto'],
    s8: ['siccome mancano insegnanti', 'siccome mancano gli insegnanti', 'siccome non ci sono abbastanza insegnanti']
  };
  for (const [id, list] of Object.entries(mehr)) for (const a of list) ok(sc(q, { [id]: a }).units[id] === true, 'N17-01: ' + id + ' „' + a + '“');
  // falsche Lösungen bleiben falsch
  for (const [id, a] of [['s1', 'dopo la legge'], ['s5', 'nonostante la crescita'], ['s7', 'con il biglietto unico']]) ok(sc(q, { [id]: a }).units[id] === false, 'N17-01: falsch bleibt falsch ' + a);
  // N17-12: Ursache am Satzanfang mit siccome
  const s8 = q.items.find(i => i.id === 's8');
  ok(/\(siccome …\)/.test(s8.start) && /^Siccome /.test(s8.modelAnswer), 'N17-12: s8 mit siccome');
  ok(/siccome/.test(q.explanation) && /siccome/.test(q.explanationHelp), 'N17-12: Erklärung zu siccome/poiché');
}

// N17-02: gap_choice „Prima o nello stesso momento?“ – keine Sätze, in denen der Distraktor (gerundio semplice) richtiges Italienisch ist
{
  const q = q1('g-it11-implicite-m2');
  const t = J(q);
  for (const alt of ['in ritardo, Chiara non ha trovato posto', 'presto, Luca e Matteo sono arrivati prima di tutti', 'solo in casa, Luca ha invitato gli amici', 'molti errori, Giulia ha superato']) ok(!t.includes(alt), 'N17-02: mehrdeutiger Satz entfernt: ' + alt);
  for (const neu of ['tutti i compiti, Chiara è uscita con le amiche', 'di casa alle sei, alle sette Luca e Matteo erano già a Milano', 'sveglio tutta la notte, Luca ha dormito fino a mezzogiorno']) ok(t.includes(neu), 'N17-02: eindeutig vorzeitig: ' + neu);
  const right = Object.fromEntries(q.gaps.map(g => [g.id, g.answer]));
  ok(assessAnswer(q, JSON.stringify(right)), 'N17-02: Lösung vollständig');
  ok(q.gaps.every(g => /^(?:Avendo|Essendo|avendo|essendo) /.test(g.answer)), 'N17-02: Lösung immer gerundio composto');
}

// N17-03/N17-04 (allgemein): Zitate in «…» in Musterlösungen von Analyseaufgaben (B.2, „Analizzate/Analizza“)
// müssen wörtlich im Lesetext des Pakets stehen. „…“ trennt Teilzitate. Ausnahmen: keine (Fachbegriffe stehen ohne «»).
{
  const norm = s => String(s).toLowerCase().replace(/['’]/g, '’').replace(/[*_]/g, '').replace(/\s+/g, ' ');
  let geprueft = 0;
  const fehlt = [];
  for (const x of gram) {
    if (!x.reading) continue;
    const T = norm(x.reading.text);
    for (const q of x.questions || []) {
      if (q.type !== 'open_answer' || !/\*\*B\.2\*\*|Analizz/.test(q.prompt || '')) continue;
      for (const m of String(q.modelAnswer || '').matchAll(/«([^»]+)»/g)) {
        for (const teil of norm(m[1]).split(/…|\.\.\.|\[…\]/)) {
          const t = teil.trim().replace(/^[,.;:!?]+|[,.;:!?]+$/g, '').trim();
          if (!t) continue;
          geprueft++;
          if (!T.includes(t)) fehlt.push(x.id + '/' + q.id + ': «' + t + '»');
        }
      }
    }
  }
  ok(geprueft > 40, 'N17-03/04: Zitate geprüft: ' + geprueft);
  ok(!fehlt.length, 'Zitat steht nicht im Lesetext: ' + fehlt.join(' · '));
  ok(!/«vidi»/.test(J(byId('g-it13-scrittura-s3').questions)), 'N17-03: «vidi» entfernt');
  ok(!/palinsesto/.test(J(byId('g-it12-scrittura-s1').questions)) && /«telespettatori»/.test(byId('g-it12-scrittura-s1').questions[1].modelAnswer), 'N17-04: Belege aus dem Text');
}

// ---- P2 ----
// N17-05: Ablenker in Zuordnungen sind einzelne Karten, keine Kommalisten
{
  const q = byId('g-it11-risorgimento-m1').questions.find(z => z.type === 'matching' && (z.distractors || []).length);
  ok(J(q.distractors) === J(['hanno visto', 'sono nati']), 'N17-05: zwei Ablenker');
  const liste = gram.flatMap(x => (x.questions || []).filter(z => z.type === 'matching').flatMap(z => (z.distractors || []).filter(d => /,\s/.test(d) && !/[.!?]$/.test(d) /* ganze Sätze sind keine Listen */).map(d => x.id + ': ' + d)));
  ok(!liste.length, 'N17-05: Ablenker mit Komma: ' + liste.join(' · '));
}
// N17-06: Interview-Muster – Fragen mit „Lei“, nicht „voi“
{
  const m = byId('g-it11-risorgimento-s1').questions[0].modelAnswer;
  const fragen = m.split('\n').filter(l => /\?$/.test(l.trim()));
  ok(fragen.length === 5, 'N17-06: fünf Fragen');
  ok(fragen.every(f => !/\b(?:avete|eravate|siete|vi)\b/i.test(f)), 'N17-06: keine voi-Formen in den Fragen');
  ok(/Come ha ottenuto le navi\?/.test(m) && /con Lei sono partiti mille volontari/.test(m), 'N17-06: Lei-Fragen');
}
// N17-07: „Sono io a + Infinitiv“ wird gewertet, Merkkasten nennt es auch für das Präsens
{
  const q = q1('g-ecco2-messa-rilievo-m2');
  const a = { s3: 'Sono io a cucinare stasera', s4: 'Siete voi a portare le bibite', s9: 'Sono i miei cugini a suonare stasera', s10: 'Sei stato tu ad avere l’idea' };
  const r = sc(q, a);
  for (const id of Object.keys(a)) ok(r.units[id] === true, 'N17-07: ' + id + ' ' + a[id]);
  ok(sc(q, { s10: 'Sei stata tu ad avere l’idea' }).units.s10 && sc(q, { s3: 'Sono io che cucino stasera' }).units.s3, 'N17-07: Varianten');
  ok(/Si dice spesso anche \(presente e passato\)/.test(byId('g-ecco2-messa-rilievo-m2').grammar.rule), 'N17-07: Merkkasten');
}
// N17-08: B.1-Muster im Präsens wie Merkkasten und Operator „Riassumete“
{
  const q = byId('g-it12-scrittura-s1').questions[0];
  ok(!/\b(?:cominciò|mostrò|entrò|diventarono|aiutò|ebbe|contribuì)\b/.test(q.modelAnswer), 'N17-08: kein passato remoto im Muster');
  ok(/La Rai comincia/.test(q.modelAnswer) && /presente \(anche per i fatti storici\)/.test(q.explanation), 'N17-08: Präsens');
}
// N17-09: Formfehler der Quelle berichtigt und vermerkt
{
  const x = byId('g-it12-scrittura-s1');
  ok(/permisero per la prima volta/.test(x.reading.text) && !/permetterono/.test(x.reading.text), 'N17-09: permisero');
  ok(/Formfehler der Quelle berichtigt \(„permetterono“ → „permisero“\)/.test(x.sources.find(s => s.kind === 'external').citation), 'N17-09: Vermerk in der Zitierzeile');
}
// N17-10: Iperturismo nur noch in Kl. 11; Kl. 13 (Teil B, Kolloquium) mit „Turismo responsabile“, verschiedene Auszüge
{
  const mitIper = stock.filter(x => (x.sources || []).some(s => /title=Iperturismo/.test(s.url || '')));
  ok(mitIper.length >= 2 && mitIper.every(x => [10, 11].includes(x.catalog.grade)), 'N17-10: Iperturismo nur Kl. 10/11: ' + mitIper.map(x => x.id + '/' + x.catalog.grade).join(', '));
  const tb = byId('g-it13-scrittura-s1'),
    ko = byId('g-it13-kolloquium-m4');
  for (const x of [tb, ko]) {
    const s = x.sources.find(z => z.kind === 'external');
    ok(/title=Turismo_responsabile&oldid=152742592/.test(s.url) && /CC BY-SA 4\.0/.test(s.citation) && /Versionsgeschichte/.test(s.citation), x.id + ': neue Quelle mit Version und Lizenz');
    ok(!/Iperturismo|iperturismo|175 000|49 129/.test(J(x)), x.id + ': kein Iperturismo-Text mehr');
    ok(validatePackage(JSON.parse(J(x))).ok, x.id + ': Vertrag');
  }
  const saetze = t => new Set(t.split(/(?<=[.;:])\s+/).map(s => s.trim()).filter(s => s.length > 30));
  const a = saetze(tb.reading.text),
    b = [...saetze(ko.reading.text)].filter(s => a.has(s));
  ok(!b.length, 'N17-10: Teil B und Kolloquium mit verschiedenen Auszügen: ' + b.join(' | '));
  ok(/QUELLEN|Turismo responsabile/.test(fs.readFileSync(path.join('..', 'uebergabe', 'QUELLEN-LIZENZEN.md'), 'utf8')) && /Turismo responsabile.*152742592/.test(fs.readFileSync(path.join('..', 'uebergabe', 'QUELLEN-LIZENZEN.md'), 'utf8')), 'N17-10: in QUELLEN-LIZENZEN.md');
}
// N17-11: keine neutrale Information als „Argument“
ok(!/dieci contrade/.test(J(q1('g-ecco3-subordinate-congiuntivo-s4'))), 'N17-11: i2 gestrichen');
// N17-13: Ablenker nicht mehr nah an der Lösung
ok(!/residenza del sindaco/.test(J(q1('g-ecco3-medici-m2'))), 'N17-13: Ablenker ersetzt');
// N17-14: Muster idiomatisch mit Mitteln der Kl. 8
{
  const m = q1('g-ecco1-quantita-s4').modelAnswer;
  ok(!/c’è stata troppa gente|ho avuto tanta sete/.test(m) && /abbiamo trovato troppa gente/.test(m), 'N17-14: idiomatisch');
}

// ---- P3 ----
ok(/^Crea il tuo profilo/.test(q1('g-ecco1-are-presente-s5').prompt), 'N17-15: Crea');
ok(/chi indovina la frase falsa\?/.test(q1('g-ecco1-non-s4').prompt), 'N17-16');
ok(/ci sono due parchi/.test(q1('g-ecco1-plurale-s4').modelAnswer), 'N17-17');
ok(/Zwetschkenröster = prugne cotte/.test(q1('g-ecco1-sprachmittlung-m1').prompt) && !/Zwetschgen = prugne/.test(J(q1('g-ecco1-sprachmittlung-m1'))), 'N17-18');
ok(/Usa almeno una volta «molti pensano che \/ si crede che» \+ congiuntivo/.test(byId('g-ecco3-credenze-m1').questions[5].prompt), 'N17-19: Auftrag verlangt den congiuntivo');
{
  const E = Object.fromEntries(byId('it-redemittel-grafico').entries.map(e => [e.id, e.example]));
  ok(/\bX\b/.test(E['graf-005']) && !/\d/.test(E['graf-005']) && /\bX\b/.test(E['graf-008']) && !/\d/.test(E['graf-008']), 'N17-19/25: keine erfundenen Zahlen in Grafik-Redemitteln');
  ok(/molto meno numerosi/.test(E['graf-011']), 'N17-25: graf-011');
}
ok(/siete in ascolto di «Mondo 10B»/.test(J(byId('g-ecco3-credenze-s1').questions)), 'N17-20');
ok(/a forza di braccia, con funi e pali/.test(q1('g-ecco3-sprachmittlung-m4').explanation) && !/macchine/.test(q1('g-ecco3-sprachmittlung-m4').explanation), 'N17-21');
ok(/Il Comune ha preso alcune misure; eppure/.test(byId('g-ecco3-subordinate-congiuntivo-s4').questions[1].modelAnswer), 'N17-22');
for (const id of ['g-it12-sprachmittlung-s4', 'g-it13-sprachmittlung-s3']) ok(/la mediazione conta/.test(q1(id).explanation) && !/la sprachmittlung/i.test(q1(id).explanation), 'N17-23: ' + id);
{
  const x = byId('g-it12-sprachmittlung-s4');
  ok(!/traghetti/.test(q1(x.id).explanation) && /ÖPNV/.test(x.reading.text) && !/ÖVPN|Strecken führen/.test(x.reading.text), 'N17-23: Deutschlandticket');
  ok(/„ÖVPN“ → „ÖPNV“/.test(x.sources.find(s => s.kind === 'external').citation), 'N17-23: Vermerk');
}
ok(/la carta, invece, spesso è gratuita perché il riciclo copre i costi/.test(q1('g-it13-sprachmittlung-s3').modelAnswer), 'N17-24');
ok(/lo sciancato \(un operaio zoppo della cava\)/.test(J(q1('g-it12-remoto-prod-l3'))), 'N17-25: sciancato erklärt');
ok(!gram.some(x => /\(Themenfeld /.test(x.title)), 'N17-25: kein deutsches „Themenfeld“ im italienischen Titel');
for (const id of ['g-daje-b1b2-041', 'g-daje-b1b2-058', 'g-daje-b1b2-059', 'g-daje-b1b2-060']) ok(/Volevo imparare, ma preferivo/.test(J(byId(id))) && !/Vorrei imparare, ma preferirei/.test(J(byId(id))), 'N17-25: Tempus ' + id);

// Geänderte Pakete: Prüfstand „unchecked“
const geaendert = ['g-it13-lessico-s4', 'g-it11-implicite-m2', 'g-it13-scrittura-s3', 'g-it12-scrittura-s1', 'g-it12-scrittura-s2', 'g-it13-scrittura-s1', 'g-it13-scrittura-s2', 'g-it11-risorgimento-m1', 'g-it11-risorgimento-s1', 'g-ecco3-subordinate-congiuntivo-s4', 'g-ecco3-medici-m2', 'g-ecco1-quantita-s4', 'g-ecco1-are-presente-s5', 'g-ecco1-non-s4', 'g-ecco1-plurale-s4', 'g-ecco1-sprachmittlung-m1', 'g-ecco3-credenze-m1', 'g-ecco3-credenze-s1', 'g-ecco3-sprachmittlung-m4', 'g-it12-sprachmittlung-s4', 'g-it13-sprachmittlung-s3', 'g-it12-remoto-prod-l3', 'it-redemittel-grafico', 'g-daje-b1b2-041', 'g-daje-b1b2-058', 'g-daje-b1b2-059', 'g-daje-b1b2-060', ...gram.filter(x => x.grammar.topic === 'ecco2-messa-rilievo' || x.grammar.topic === 'it13-kolloquium').map(x => x.id)];
for (const id of geaendert) ok(['unchecked', 'checked'].includes(byId(id).reviewStatus), id + ': reviewStatus gesetzt');
// typografische Apostrophe in den geänderten Paketen (ohne Quellen-URLs)
for (const id of geaendert) {
  const x = byId(id);
  const t = J({ q: x.questions, r: x.reading, e: x.entries, g: x.grammar, t: x.title });
  ok(!/[A-Za-zÀ-ÿ]'[A-Za-zÀ-ÿ]/.test(t), id + ': gerader Apostroph');
}

console.log(`korrektur17.test: ${n} Prüfungen bestanden`);
