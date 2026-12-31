// Build 26 · offene Punkte aus 7k-b24-doppelt und 7k-b25-korrektur (UEBERGABE-OPUS.md, Abschnitt 7k-b26-offen):
// 1. Ordnen mit Buchstaben (A–J): jeder Buchstabe zählt nur an einer Stelle (scoreAnswer/assessAnswer), Wortkasten sperrt benutzte Wörter.
// 2. **fett**/*kursiv* im Lückentext, in der deutschen Anweisung und in Unterrichtsnotizen ausgezeichnet statt wörtlich.
// 3. Die 14 Kl.-8↔9-Doppeltextpaare (OFFEN in rest23.test.cjs) aufgelöst: echte, bearbeitete Wikipedia-Texte bzw. Einzelsituationen.
// Reine Daten- und Codeprüfung (stock-data.js, grundstock, dist), kein Browser; Bedienung im Browser: tests/uebung.e2e.cjs (Schritte „B26“).
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const dist = fs.existsSync('dist/content-contract.js') ? 'dist' : 'docs';
const { validatePackage, scoreAnswer, assessAnswer, singleUseGaps } = require('../' + dist + '/content-contract.js');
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
const sc = (q, a) => scoreAnswer(q, JSON.stringify(a));
const first = q => Object.fromEntries(q.gaps.map(g => [g.id, g.acceptedAnswers[0]]));
const read = f => fs.readFileSync(path.join(dist, f), 'utf8');

// ---------------------------------------------------------------- 1 · Ordnen mit Buchstaben: jeder Buchstabe nur einmal
{
  const ORDNEN = ['g-daje-202-126', 'g-daje-202-175', 'g-daje-b1b2-001', 'g-daje-b1b2-038', 'g-daje-b1b2-051', 'g-daje-b1b2-067', 'g-daje-b1b2-083', 'g-daje-b1b2-162', 'g-daje-b1b2-187', 'g-daje-b1b2-196'];
  const erkannt = [];
  for (const p of stock) for (const q of p.questions || []) if (singleUseGaps(q)) erkannt.push(p.id);
  ok(JSON.stringify([...new Set(erkannt)].sort()) === JSON.stringify(ORDNEN), 'Ordnen-Erkennung genau für die Buchstaben-Pakete: ' + erkannt.join(', '));
  for (const id of ORDNEN) {
    const q = byId(id).questions.find(singleUseGaps);
    ok(sc(q, first(q)).got === q.gaps.length && assessAnswer(q, JSON.stringify(first(q))), id + ': richtige Reihenfolge voll');
    // denselben Buchstaben in zwei Lücken: nur eine Stelle zählt, die Aufgabe ist nicht ganz richtig
    const a = first(q);
    a[q.gaps[1].id] = a[q.gaps[0].id];
    const r = sc(q, a);
    ok(r.got === q.gaps.length - 1 && r.units[q.gaps[0].id] && !r.units[q.gaps[1].id] && !assessAnswer(q, JSON.stringify(a)), id + ': doppelter Buchstabe zählt einmal');
    // derselbe Buchstabe überall: höchstens ein Punkt
    const alle = Object.fromEntries(q.gaps.map(g => [g.id, q.gaps[2].acceptedAnswers[0]]));
    ok(sc(q, alle).got === 1, id + ': ein Buchstabe überall → 1 Punkt');
  }
  // 038: beide schlüssigen Reihenfolgen (H–C oder C–H) zählen; C in Platz 5 und 6 zugleich nicht (offener Punkt aus Build 25)
  const q38 = byId('g-daje-b1b2-038').questions[0];
  ok(sc(q38, { ...first(q38), g5: 'C', g6: 'H' }).got === 10, '038: A–C–H–E zählt');
  const d = sc(q38, { ...first(q38), g5: 'C', g6: 'C' });
  ok(d.got === 9 && d.units.g5 === true && d.units.g6 === false, '038: C in Platz 5 und 6 → nur Platz 5');
  ok(sc(q38, { ...first(q38), g5: 'c', g6: ' C ' }).got === 9, '038: Klein-/Großschreibung und Leerzeichen umgehen die Sperre nicht');
  // 175: A/C und C/A
  const q175 = byId('g-daje-202-175').questions[0];
  const g6 = q175.gaps[5].id, g7 = q175.gaps[6].id;
  ok(sc(q175, { ...first(q175), [g6]: 'C', [g7]: 'A' }).got === q175.gaps.length, '175: vertauschte Alternativen zählen');
  ok(sc(q175, { ...first(q175), [g6]: 'A', [g7]: 'A' }).got === q175.gaps.length - 1, '175: A doppelt zählt einmal');
  // ausdrücklich singleUse: ein Wort darf so oft zählen, wie es unter den ersten Lösungen steht
  const su = { type: 'gap_fill', singleUse: true, text: '[[g1]] [[g2]] [[g3]]', gaps: [{ id: 'g1', acceptedAnswers: ['di', 'a'] }, { id: 'g2', acceptedAnswers: ['di'] }, { id: 'g3', acceptedAnswers: ['a', 'di'] }] };
  ok(singleUseGaps(su) && sc(su, { g1: 'di', g2: 'di', g3: 'di' }).got === 2, 'singleUse: „di“ zählt zweimal (zweimal unter den Lösungen), nicht dreimal');
  ok(sc(su, { g1: 'di', g2: 'di', g3: 'a' }).got === 3, 'singleUse: richtige Verteilung voll');
  ok(!singleUseGaps({ ...su, singleUse: false }) && !singleUseGaps({ ...su, singleUse: undefined }), 'ohne Markierung kein singleUse bei Wörtern');
  // normale Wortkästen bleiben: dasselbe Wort in zwei Lücken zählt zweimal
  const normal = stock.flatMap(p => p.questions || []).find(q => q.type === 'gap_fill' && q.wordBank && !singleUseGaps(q) && new Set(q.gaps.map(g => g.acceptedAnswers[0].toLowerCase())).size < q.gaps.length);
  ok(normal && sc(normal, first(normal)).got === normal.gaps.length, 'normaler Wortkasten mit wiederholtem Wort bleibt voll: ' + (normal && normal.id));
  // Vertrag: singleUse bleibt erhalten, falscher Typ wird abgelehnt
  const pk = JSON.parse(JSON.stringify(byId('g-daje-b1b2-038')));
  pk.questions[0].singleUse = true;
  ok(validatePackage(pk).ok && validatePackage(pk).value.questions[0].singleUse === true, 'Vertrag: singleUse bleibt');
  pk.questions[0].singleUse = 'ja';
  ok(!validatePackage(pk).ok, 'Vertrag: singleUse nur true/false');
  // Oberfläche: Chips mit Anzahl, Sperre per aria-disabled in Antippen, Ziehen und Blatt; Markierung nach dem Prüfen wie scoreAnswer
  const V = read('views.js'), U = read('uebung-ui.js'), B = read('blatt.js');
  ok(/data-ix-n="\$\{nW\}"/.test(V) && /aria-disabled="true"/.test(V), 'views: Chips mit data-ix-n und Sperre beim Aufbau');
  ok(/gapUnits \? !!gapUnits\[id\]/.test(V), 'views: Markierung je Lücke aus scoreAnswer bei Ordnen');
  ok(/ixWordLocked\(word\)\) return/.test(U) && /\[data-ix-word\]'\) && ixWordLocked\(el\)\) return/.test(U) && /!ixWordLocked\(was\.el\)/.test(U), 'uebung-ui: Antippen und Ziehen gesperrt');
  ok(/Number\(c\.dataset\.ixN\) \|\| 1/.test(U) && /removeAttribute\('aria-disabled'\)/.test(U), 'uebung-ui: frei nach dem Entfernen, Mehrfachwörter nach Anzahl');
  ok(/getAttribute\('aria-disabled'\) === 'true'\) return/.test(B), 'blatt: gesperrtes Wort im Blatt ohne Wirkung');
}

// ---------------------------------------------------------------- 2 · **fett** und *kursiv* statt Sternchen
{
  const ctx = {};
  vm.createContext(ctx);
  const app = read('app.js'), V = read('views.js');
  const escSrc = /const esc = s =>[\s\S]*?;\n/.exec(app)[0];
  const richSrc = /const RICH = \[[\s\S]*?\n\];\nfunction rich\(t\) \{[\s\S]*?\n\}\n/.exec(V)[0];
  const gapSrc = /function gapHTML\(text, fn[^)]*\) \{[\s\S]*?\n\}\n/.exec(V)[0];
  vm.runInContext(escSrc.replace(/^const /, 'var ') + richSrc.replace(/^const /, 'var ') + 'var GAP_MARK = /\\[\\[([a-z0-9-]+)\\]\\]/g;\n' + gapSrc + ';this.gapHTML = gapHTML; this.rich = rich;', ctx);
  const h = ctx.gapHTML('Dante **nacque** (= [[g1]]) a *Firenze* <img src=x onerror=alert(1)>', id => `<input data-part="${id}">`);
  ok(h === 'Dante <b>nacque</b> (= <input data-part="g1">) a <i>Firenze</i> &lt;img src=x onerror=alert(1)&gt;', 'gapHTML: erst escapen, dann auszeichnen: ' + h);
  ok(ctx.gapHTML('**[[g1]]** e [[g2]]', id => '[' + id + ']') === '<b>[g1]</b> e [g2]', 'gapHTML: Fettdruck über eine Lücke');
  ok(ctx.rich('2 * 3 = 6 e 4*5') === '2 * 3 = 6 e 4*5', 'rich: einzelne Sternchen (Rechnung) bleiben');
  ok(/const html = gapHTML\(q\.text, \(id, n\) => gap\(id, n, satzAnf\[id\]\), !gfListe\)/.test(V) && !/esc\(q\.text\.slice\(last/.test(V), 'views: Lückentext über gapHTML');
  // Build 33 (Druck): das alte Druckblatt printBody war toter Code und ist entfernt; gedruckt wird über hoerblatt.js (gapHTML, s. u.)
  ok(!/function printBody\(/.test(V), 'views: kein totes Druckblatt printBody mehr');
  ok(/const html = gapHTML\(q\.text, id =>/.test(read('hoerblatt.js')) && !/esc\(q\.text\.slice/.test(read('hoerblatt.js')), 'hoerblatt: Lückentext über gapHTML');
  ok(/<div class="q-prompt" lang="de">\$\{rich\(hilfeDaneben\(q\)\)\}/.test(V), 'views: deutsche Anweisung zuerst mit rich');
  ok(/<li>\$\{rich\(i\)\}<\/li>/.test(V), 'views: Unterrichtsnotizen mit rich');
  // Build 33: toter Druckweg in portal.js entfernt; Aufträge im Druck über hbHead mit rich (hoerblatt.js)
  ok(!/function printTeaching\(/.test(read('portal.js')) && /rich\(/.test(read('hoerblatt.js')), 'portal: kein toter Druckweg, Druck mit rich');
  // Daten: Felder, die die App ohne Auszeichnung zeigt (Titel, Beschreibung, Optionen von Zuordnungen …), enthalten keine **
  const ohneRich = [];
  for (const p of stock) {
    for (const f of ['title', 'description']) if (/\*\*/.test(p[f] || '')) ohneRich.push(p.id + '.' + f);
    if (p.reading && /\*\*/.test(p.reading.title || '')) ohneRich.push(p.id + '.reading.title');
    for (const q of p.questions || []) for (const g of [...(q.gaps || []), ...(q.errors || [])]) for (const a of g.acceptedAnswers || [g.answer]) if (/\*/.test(a || '')) ohneRich.push(p.id + '/' + q.id + '/' + g.id);
  }
  ok(!ohneRich.length, 'wörtliche ** in Feldern ohne Auszeichnung: ' + ohneRich.join(', '));
  // die beiden gemeldeten Pakete haben Fettdruck im Lückentext (jetzt ausgezeichnet)
  for (const id of ['g-it11-remoto-m1', 'g-it11-remoto-l2']) ok(/\*\*\w+\*\* \(= \[\[g1\]\]\)/.test(byId(id).questions[0].text), id + ': **Form** (= Lücke)');
}

// ---------------------------------------------------------------- 3 · Kl. 8 ↔ 9: Doppeltexte aufgelöst
{
  const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'offen26-quellen.json'), 'utf8'));
  const QUELLEN = fs.readFileSync(path.join(__dirname, '..', '..', 'uebergabe', 'QUELLEN-LIZENZEN.md'), 'utf8');
  const rest23 = fs.readFileSync(path.join(__dirname, 'rest23.test.cjs'), 'utf8');
  ok(/const OFFEN = \[\];/.test(rest23), 'rest23: OFFEN-Liste leer (14 → 0)');
  const norm = s => String(s).replace(/[’‘]/g, "'").replace(/\s+/g, ' ');
  const textOf = p => (p.reading ? p.reading.text.split(/\n\n\*\*Parole utili/)[0] : p.questions[0].text.replace(/\[\[(g\d+)\]\](?: \([^)]*\))?/g, (m, g) => p.questions[0].gaps.find(x => x.id === g).acceptedAnswers[0]));
  // Namen und Länder, die nicht wörtlich in der Voce stehen, aber Allgemeinwissen sind (Ortsangabe zu einem Ort der Voce).
  // Build 27 (N27-01/02): „Francia“ (Normandie) ist nicht mehr dabei; „Stati Uniti“ steht in der Voce (Boston), Atlanta hat keine Landesangabe mehr.
  // Fachprüfung 12/2026: belegte Ergänzungen, in der Quellenangabe genannt („Berichtigt am …“)
  const ERGAENZT = { 'g-daje-202-084': ['1940'], 'g-daje-202-121': ['1940'], 'g-daje-202-167': ['1973', '50', '500', 'Ronald', 'Wayne'] };
  const ALLGEMEIN = new Set(['Stati', 'Uniti', 'Inghilterra', 'Italia', 'Europa', 'Carnevale', 'Etruschi', 'Romani', 'Bologna', 'Rinascimento', 'Ottocento', 'Cinquecento', 'Settecento', 'Regione', 'Scuola', 'Bottega', 'Apple', 'Volkswagen', 'Danimarca', 'Australia', 'Gran', 'Bretagna',
    'Lecco' /* „Provincia di Lecco|LC“ */, 'Trenta' /* anni '30 */, 'Novanta' /* anni 1990 */, 'Napoli', 'Lecce' /* „arte napoletana e leccese“ */,
    'Verrocchio' /* Voce: „[[Andrea del Verrocchio|Verocchio]]“ – Schreibweise des Linkziels, in der Quellenzeile genannt */]);
  for (const id of Object.keys(FX).filter(k => k.startsWith('g-'))) {
    const p = byId(id), F = FX[id], S = norm(F.text);
    const s = p.sources.find(x => x.kind === 'external' && x.url === F.url);
    ok(s && /oldid=\d+/.test(s.url) && /CC BY-SA 4\.0/.test(s.citation) && /steht unter derselben Lizenz/.test(s.citation) && /bearbeitet für die Übung/.test(s.citation) && /Versionsgeschichte \(https:/.test(s.citation), id + ': Quelle mit oldid, Lizenz, Bearbeitung');
    ok(!/Build \d+/.test(JSON.stringify(p.sources)) && !/Eigene Übung \(daje\)\.$/.test(p.sources[0].citation), id + ': kein „eigener Text“ mehr, keine interne Build-Notiz (Build 32)');
    ok(!p.reading || (!p.reading.origin && /\(da Wikipedia, adattato\)$/.test(p.reading.title)), id + ': Lesetext ohne origin „own“, Titel nennt Bearbeitung');
    ok(['unchecked', 'checked'].includes(p.reviewStatus), id + ': reviewStatus gesetzt');
    ok(validatePackage(JSON.parse(JSON.stringify(p))).ok, id + ': validatePackage');
    ok(QUELLEN.includes(id.replace(/^g-daje-/, '')), id + ': in QUELLEN-LIZENZEN.md');
    const t = textOf(p);
    ok(!/'/.test(JSON.stringify([p.reading, p.questions.map(q => [q.text, q.prompt, q.modelAnswer, q.explanation])])), id + ': typografische Apostrophe');
    // Fakten nicht erfunden: jede Zahl und jeder Name im Text steht in der Voce
    for (const z of t.match(/\d[\d.,]*\d|\d/g) || []) ok(S.includes(z) || S.includes(z.replace(/\./g, '')) || S.includes(z.replace('.', ' ')) || (ERGAENZT[id] || []).includes(z), id + ': Zahl aus der Quelle: ' + z);
    for (const m of t.matchAll(/(?<=[^.!?:«\n]\s)([A-ZÀ-Ý][\p{L}’-]+)/gu)) {
      const w = m[1].replace(/^(?:L|D|Dell|All|Nell)’/, '');
      ok(ALLGEMEIN.has(w) || (ERGAENZT[id] || []).includes(w) || S.includes(w) || S.includes(w.replace(/’/g, "'")), id + ': Name aus der Quelle: ' + w);
    }
    // jede Lücke: Lösungen zählen, Zusatzwörter nirgends
    for (const q of p.questions.filter(q => q.gaps)) {
      ok(sc(q, first(q)).got === q.gaps.length, id + '/' + q.id + ': Lösungen zählen');
      for (const w of q.extraWords || []) ok(sc(q, Object.fromEntries(q.gaps.map(g => [g.id, w]))).got === 0, id + ': Zusatzwort „' + w + '“ passt nirgends');
      ok(!singleUseGaps(q), id + ': normaler Wortkasten (keine Ordnen-Sperre in der Wertung)');
      if (/una volta/.test(q.prompt)) ok(!/più volte/.test(q.prompt) && new Set(q.gaps.map(g => g.acceptedAnswers[0].toLowerCase())).size === q.gaps.length, id + ': „una volta“ – jedes Wort genau einmal');
    }
  }
  // Build 27 (N27-01/02/09): Ortsangaben und Namen, die nicht in der Voce stehen, kommen im Text nicht vor
  for (const [id, liste] of Object.entries(FX._nicht_in_der_quelle).filter(([k]) => k.startsWith('g-'))) {
    const t = norm(textOf(byId(id)));
    for (const w of liste) ok(!t.includes(norm(w)), id + ': nicht in der Quelle, nicht im Text: ' + w);
  }
  for (const id of ['g-daje-202-084', 'g-daje-202-121']) {
    const t = textOf(byId(id));
    ok(t.includes('Tra il 1936 e il 1940 l’Oglethorpe University di Atlanta ha preparato una «cripta della civiltà»'), id + ': „Oglethorpe University di Atlanta“ ohne Landesangabe');
    ok(t.includes('In Normandia, nel cimitero americano, una capsula resta chiusa fino al 6 giugno 2044') && FX['g-daje-202-084'].text.includes('Cimitero e monumento alla memoria americano in Normandia'), id + ': Normandie wie in der Voce (Cimitero … americano in Normandia)');
    ok(t.includes('A Boston, negli Stati Uniti,') && FX['g-daje-202-084'].text.includes('conosciuta negli Stati Uniti'), id + ': „negli Stati Uniti“ nur noch zu Boston (aus der Voce)');
  }
  ok(QUELLEN.includes('„negli Stati Uniti“ nur zu Boston') && !/„in Francia“ zur Normandie/.test(QUELLEN), 'QUELLEN-LIZENZEN: 084/121 ohne ergänzte Ortsangaben');
  // 084 und 121: dieselben Formen; 084 nennt sie aus dem Lesetext, 121 lässt sie einsetzen
  const p84 = byId('g-daje-202-084'), p121 = byId('g-daje-202-121');
  for (const zeile of p84.questions[0].text.split('\n')) ok(p84.reading.text.includes(zeile.split(' → ')[0]), '084: Form steht im Text: ' + zeile);
  ok(textOf(p121) === p84.reading.text.split('\n\n**Parole utili')[0], '121: Lücken ergeben den Text von 084');
  ok(p84.questions[0].gaps.filter(g => /presente$/.test(g.acceptedAnswers[0])).length === 2, '084: zwei Präsensformen zum Vergleich');
  // 109 (Kl. 9): Belege wörtlich, Antworten zählen
  const p109 = byId('g-daje-202-109');
  for (const q of p109.questions) {
    if (q.evidence) ok(p109.reading.text.includes(q.evidence), '109/' + q.id + ': Beleg im Text');
    if (q.type === 'short_answer') ok(assessAnswer(q, q.modelAnswer.replace(/\.$/, '')) || q.acceptedAnswers.some(a => assessAnswer(q, a)), '109/' + q.id + ': Antwort zählt');
  }
  ok(p109.questions.length === 10 && p109.questions.map(q => q.id).join() === Array.from({ length: 10 }, (_, i) => 'q1r' + (i + 1)).join(), '109: zehn Aufgaben, IDs wie bisher');
  // 166: kein Lesetext, zehn eigene Situationen; nichts mehr aus dem Dialog von 081/187
  const p166 = byId('g-daje-202-166');
  ok(!p166.reading && p166.sources.length === 1 && p166.sources[0].kind === 'own' && /kein Lesetext/.test(p166.sources[0].citation), '166: eigene Übungssätze, kein Lesetext');
  ok(p166.questions[0].text.split('\n').length === 10 && p166.questions[0].text.split('\n').every((z, i) => z.startsWith(i + 1 + '. ')), '166: zehn nummerierte Situationen');
  ok(sc(p166.questions[0], first(p166.questions[0])).got === 13, '166: 13 Lücken zählen');
  const dialog = [byId('g-daje-202-081'), byId('g-daje-202-187')].map(x => x.reading.text).join(' ');
  for (const z of p166.questions[0].text.replace(/\[\[g\d+\]\] \([^)]*\)/g, '_').split('\n')) ok(!dialog.includes(z.replace(/^\d+\. /, '').slice(0, 40)), '166: Satz nicht aus dem Kl.-9-Dialog: ' + z.slice(0, 40));
  // die Kl.-9-Pakete der früheren Paare bleiben unverändert, die Kl.-8-Partner (110/111/116, 137/145/168) auch
  for (const id of ['g-daje-202-164', 'g-daje-202-192', 'g-daje-202-134', 'g-daje-202-177', 'g-daje-202-110', 'g-daje-202-111', 'g-daje-202-116', 'g-daje-202-137', 'g-daje-202-145', 'g-daje-202-168', 'g-daje-202-189', 'g-daje-202-081', 'g-daje-202-187'])
    ok(!/Build 26/.test(JSON.stringify(byId(id).sources)), id + ': unverändert');
}
console.log('offen26.test: ' + n + ' Prüfungen bestanden');
