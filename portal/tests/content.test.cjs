const fs = require('node:fs'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const dir = fs.existsSync('dist/content-contract.js') ? 'dist' : 'docs';
const { validatePackage, assessAnswer } = require('../' + dir + '/content-contract.js');
const sample = JSON.parse(fs.readFileSync(dir + '/examples/listening-example.json', 'utf8'));
const vocab = JSON.parse(fs.readFileSync(dir + '/examples/vocabulary-example.json', 'utf8'));
assert.equal(validatePackage(sample).ok, true);
assert.equal(validatePackage(vocab).ok, true);
const c = {};
vm.createContext(c);
vm.runInContext(
  fs.readFileSync(dir + '/listening-data.js', 'utf8') + ';this.seeds=LISTENING_SEEDS;',
  c
);
for (const x of c.seeds) assert.equal(validatePackage(JSON.parse(JSON.stringify(x))).ok, true);
// Erweiterte Aufgaben: zusammengeführte Pakete müssen gültig sein.
const ex = {};
vm.createContext(ex);
vm.runInContext(fs.readFileSync(dir + '/listening-extra.js', 'utf8') + ';this.e=LISTENING_EXTRA;', ex);
for (const [id, e] of Object.entries(ex.e)) {
  const f = '../inhalte/' + id + '.json';
  if (!fs.existsSync(f)) continue;
  const base = JSON.parse(fs.readFileSync(f, 'utf8'));
  base.questions = [...e.pre, ...base.questions, ...e.post];
  base.teacherNotes = e.teacherNotes;
  const r = validatePackage(JSON.parse(JSON.stringify(base)));
  assert.equal(r.ok, true, id + ': ' + JSON.stringify(r.errors || r));
  assert.ok(base.questions.length >= 10 && base.questions.length <= 26, id + ' Aufgabenzahl');
  assert.equal(new Set(base.questions.map(q => q.id)).size, base.questions.length, id + ' doppelte IDs');
}
for (const change of [
  x => (x.schemaVersion = '2'),
  x => (x.id = 'constructor'),
  x => (x.id = 'too_long'.repeat(15)),
  x => (x.questions[0].correctOptionId = 'missing'),
  x => (x.questions[0].options[1].id = 'a'),
  x => (x.questions[1].id = x.questions[0].id),
  x => (x.media = { type: 'audio', url: 'javascript:alert(1)' }),
  x => (x.media = { type: 'audio', url: 'https://user:secret@example.com/a.mp3' }),
  x => (x.media = { type: 'youtube', videoId: '../../script' }),
  x => (x.questions[0].type = 'essay'),
  x => (x.language = 'de'),
  x => (x.sources = [])
]) {
  const x = structuredClone(sample);
  change(x);
  const old = JSON.stringify(x);
  assert.equal(validatePackage(x).ok, false);
  assert.equal(JSON.stringify(x), old, 'Validation must not mutate the input');
}
const x = structuredClone(vocab);
x.entries[1].id = x.entries[0].id;
assert.equal(validatePackage(x).ok, false);
assert.equal(assessAnswer(sample.questions[0], 'b'), true);
assert.equal(assessAnswer(sample.questions[1], 'false'), true);
assert.equal(assessAnswer(sample.questions[2], '  Alle sei! '), true);
assert.equal(assessAnswer(sample.questions[2], 'alle sette'), false);
const clean = validatePackage({ ...sample, published: true, role: 'admin' }).value;
assert.equal(clean.published, undefined);
assert.equal(clean.role, undefined);
console.log(
  'Import contracts, invalid references, duplicate IDs, unsafe media, field stripping and correction passed.'
);
const withWords = JSON.parse(
  fs.readFileSync(dir + '/examples/listening-with-vocabulary.json', 'utf8')
);
const linked = validatePackage(withWords);
assert.equal(linked.ok, true);
assert.equal(linked.value.vocabulary.length, 6);
assert.equal(linked.value.vocabulary[0].target, 'incontrare');
const oldSchema = structuredClone(withWords);
oldSchema.schemaVersion = '1.0';
assert.equal(validatePackage(oldSchema).ok, false);
const duplicateWord = structuredClone(withWords);
duplicateWord.vocabulary[1].id = duplicateWord.vocabulary[0].id;
assert.equal(validatePackage(duplicateWord).ok, false);
const invalidTranslation = structuredClone(withWords);
invalidTranslation.vocabulary[0].translations = [];
assert.equal(validatePackage(invalidTranslation).ok, false);
const excessiveWords = structuredClone(withWords);
excessiveWords.vocabulary = Array.from({ length: 61 }, (_, i) => ({
  ...withWords.vocabulary[0],
  id: 'word-' + i
}));
assert.equal(validatePackage(excessiveWords).ok, false);
console.log(
  'Schema 1.1 imports linked vocabulary atomically and rejects duplicates, empty translations, legacy mixed payloads and excess entries.'
);
const origin = structuredClone(withWords);
origin.transcriptOrigin = 'auto';
assert.equal(validatePackage(origin).value.transcriptOrigin, 'auto');
origin.transcriptOrigin = 'gemini';
assert.equal(validatePackage(origin).ok, false);
console.log('Optional transcriptOrigin is validated and kept.');
{
  // Mitschriften fremder Videos: Feld transcriptPublic, Standard aus bei youtube/film/link.
  const { transcriptVisible } = require('../' + dir + '/content-contract.js');
  const p = structuredClone(withWords);
  p.transcript = 'Ciao, come stai?';
  p.transcriptPublic = 'ja';
  assert.equal(validatePackage(p).ok, false);
  p.transcriptPublic = false;
  assert.equal(validatePackage(p).value.transcriptPublic, false);
  const yt = { transcript: 'Testo', media: { type: 'youtube', videoId: 'abcdefghijk' } };
  assert.equal(transcriptVisible(yt), false);
  assert.equal(transcriptVisible({ ...yt, transcriptPublic: true }), true);
  assert.equal(transcriptVisible({ ...yt, media: { type: 'film' } }), false);
  assert.equal(transcriptVisible({ transcript: 'Testo', media: { type: 'audio' } }), true);
  assert.equal(transcriptVisible({ transcript: 'Testo', media: { type: 'audio' }, transcriptPublic: false }), false);
  assert.equal(transcriptVisible({ transcript: '', media: { type: 'speech' } }), false);
  // Ausgelieferte Pakete: kein fremdes Video mit Mitschrift (Rechte beim Kanal/Verlag).
  const all = {};
  vm.createContext(all);
  for (const f of ['listening-data.js', 'review-data.js', 'stock-data.js'])
    vm.runInContext(fs.readFileSync(dir + '/' + f, 'utf8').replace(/^'use strict';/, '').replace(/^const /gm, 'var '), all);
  const shipped = [...all.LISTENING_SEEDS, ...all.LISTENING_REVIEW_SEEDS, ...all.STOCK_PACKAGES.filter(x => x.kind === 'listening')];
  const files = fs.readdirSync('../inhalte').filter(n => n.endsWith('.json')).map(n => JSON.parse(fs.readFileSync('../inhalte/' + n, 'utf8')));
  for (const x of [...shipped, ...files])
    if (['youtube', 'film', 'link'].includes(x.media?.type)) {
      assert.ok(!String(x.transcript || '').trim(), x.id + ': Mitschrift eines fremden Videos ausgeliefert');
      assert.notEqual(x.transcriptPublic, true, x.id + ': fremdes Video mit freigegebener Mitschrift');
    }
  assert.ok(!shipped.some(x => /^en-b[12]-(carbon-footprint|secrets-learning-language)$/.test(x.id)), 'TED/BBC-Pakete entfernt');
}
console.log('transcriptPublic: validated; no transcripts of third-party videos shipped.');
{
  const base = structuredClone(withWords);
  base.questions = [
    {
      id: 'm1',
      type: 'multiple_choice',
      prompt: 'Was kauft Luca?',
      explanation: 'x',
      options: [
        { id: 'a', text: 'Eis' },
        { id: 'b', text: 'Brot' },
        { id: 'c', text: 'Wasser' }
      ],
      correctOptionIds: ['a', 'c']
    },
    {
      id: 'z1',
      type: 'matching',
      prompt: 'Wer sagt was?',
      explanation: 'x',
      pairs: [
        { id: 'p1', left: 'Sofia', right: 'Ich bin müde.' },
        { id: 'p2', left: 'Luca', right: 'Ich habe Hunger.' }
      ],
      distractors: ['Ich gehe.']
    },
    {
      id: 'o1',
      type: 'ordering',
      prompt: 'Bringe in die richtige Reihenfolge.',
      explanation: 'x',
      items: [
        { id: 'i1', text: 'erst' },
        { id: 'i2', text: 'dann' },
        { id: 'i3', text: 'zuletzt' }
      ]
    },
    {
      id: 'g1',
      type: 'gap_fill',
      prompt: 'Ergänze.',
      explanation: 'x',
      text: 'Ci vediamo alle [[g1]] in [[g2]].',
      gaps: [
        { id: 'g1', acceptedAnswers: ['quattro'] },
        { id: 'g2', acceptedAnswers: ['Piazza Castello'] }
      ]
    }
  ];
  const r = validatePackage(base);
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  const [m, z, o, g] = r.value.questions;
  assert.equal(assessAnswer(m, 'c,a'), true);
  assert.equal(assessAnswer(m, 'a'), false);
  assert.equal(assessAnswer(z, JSON.stringify({ p1: 'p1', p2: 'p2' })), true);
  assert.equal(assessAnswer(z, JSON.stringify({ p1: 'p2', p2: 'p1' })), false);
  assert.equal(assessAnswer(o, JSON.stringify({ i1: '1', i2: '2', i3: '3' })), true);
  assert.equal(assessAnswer(o, JSON.stringify({ i1: '2', i2: '1', i3: '3' })), false);
  assert.equal(assessAnswer(g, JSON.stringify({ g1: 'Quattro', g2: 'piazza castello' })), true);
  assert.equal(assessAnswer(g, 'kaputt'), false);
  for (const change of [
    x => (x.questions[0].correctOptionIds = ['a', 'b', 'c']),
    x => (x.questions[0].correctOptionIds = ['zz']),
    x => (x.questions[1].pairs[1].id = 'p1'),
    x => x.questions[2].items.pop(),
    x => (x.questions[3].text = 'Ci vediamo [[g1]].'),
    x => (x.coverImage = 'https://evil.example/x.jpg')
  ]) {
    const bad = structuredClone(base);
    change(bad);
    assert.equal(validatePackage(bad).ok, false);
  }
  const withCover = structuredClone(base);
  withCover.coverImage = 'assets/covers/it-demo.jpg';
  assert.equal(validatePackage(withCover).value.coverImage, 'assets/covers/it-demo.jpg');
  const vw = structuredClone(vocab);
  vw.entries[0].ipa = 'ˈtʃaːo';
  vw.entries[0].audio = 'assets/audio/ciao.mp3';
  vw.entries[0].image = 'assets/words/ciao.jpg';
  assert.equal(validatePackage(vw).ok, true);
  vw.entries[0].audio = 'https://evil.example/a.mp3';
  assert.equal(validatePackage(vw).ok, false);
  const embedded = structuredClone(base);
  embedded.coverImage = 'data:image/jpeg;base64,/9j/4AAQ';
  embedded.coverQuery = 'italian market';
  assert.equal(validatePackage(embedded).ok, true);
  embedded.coverImage = 'data:text/html;base64,AAAA';
  assert.equal(validatePackage(embedded).ok, false);
  // Zuordnen: gleich lautende Karten dürfen die Plätze tauschen (Bewertung nach Text)
  {
    const mq = { id: 'mq', type: 'matching', prompt: 'x', pairs: [{ id: 'p1', left: 'noi', right: 'facciamo' }, { id: 'p2', left: 'Giulia e io', right: 'facciamo' }, { id: 'p3', left: 'voi', right: 'fate' }], distractors: ['fo'] };
    assert.equal(assessAnswer(mq, JSON.stringify({ p1: 'p2', p2: 'p1', p3: 'p3' })), true);
    assert.equal(assessAnswer(mq, JSON.stringify({ p1: 'p3', p2: 'p2', p3: 'p1' })), false);
    assert.equal(assessAnswer(mq, JSON.stringify({ p1: 'x0', p2: 'p2', p3: 'p3' })), false);
  }
  console.log(
    'New task types (multiple choice, matching, ordering, gap fill) and coverImage are validated and graded.'
  );
}

// Weitere Aufgabentypen: Beispielpaket gültig, jede Lösung wird als richtig erkannt, Fehlerfälle abgewiesen
{
  const C = require('../dist/content-contract.js');
  const j = require('../dist/examples/listening-weitere-aufgabentypen.json');
  const v = C.validatePackage(j);
  if (!v.ok) throw new Error(v.errors.join('; '));
  const ans = { n1: 'true', n2: 'not_given', n3: 'a,c,d,f,h', n4: JSON.stringify({ g1: 'quattro', g2: 'limone' }), n5: JSON.stringify({ g1: 'castello', g2: '4', g3: 'parco' }), n6: JSON.stringify({ t1: 'Limone', t2: 'alle sei', t3: 'cioccolato' }), n7: JSON.stringify({ e1: 'Torino', e2: 'a piedi', e3: '6' }), n8: JSON.stringify({ s1: 'luca', s2: 'sofia', s3: 'luca', s4: 'sofia' }), n9: JSON.stringify({ c1: 'cibo', c2: 'luogo', c3: 'cibo', c4: 'luogo', c5: 'luogo' }), n10: 'Vado al cinema.', n11: JSON.stringify({ g1: 'Torino', g2: 'Castello', g3: 'fame', g4: 'gelateria' }), n12: JSON.stringify({ z1: 'in Piazza Castello', z2: 'al parco', z3: 'alle 6' }) };
  for (const q of v.value.questions) {
    if (!C.assessAnswer(q, ans[q.id])) throw new Error(q.id + ' richtig nicht erkannt');
    if (C.assessAnswer(q, '')) throw new Error(q.id + ' leer als richtig gewertet');
  }
  const bad = JSON.parse(JSON.stringify(j));
  bad.questions[3].gaps[0].answer = 'sette';
  bad.questions[5].rows[0].pop();
  bad.questions[6].items[0].category = 'nessuno';
  const r = C.validatePackage(bad);
  if (r.ok || r.errors.length < 3) throw new Error('Fehlerhafte neue Typen nicht abgewiesen: ' + r.errors.join('; '));
  console.log('Weitere Aufgabentypen: Prüfung und Bewertung passed.');
}

// Prüfer für Satzergänzung, Zuordnung und Fehlerkorrektur: Mehrfachlösungen und falsche Treffer
{
  const { assessAnswer, sameFix } = require('../' + dir + '/content-contract.js');
  const sc = (key, given) => assessAnswer({ type: 'sentence_completion', items: [{ id: 'a', acceptedAnswers: Array.isArray(key) ? key : [key] }] }, JSON.stringify({ a: given }));
  assert.ok(sc('Le', 'Le telefono'));
  assert.ok(!sc('Le', 'Gli telefono'), 'le steckt nicht in telefono');
  assert.ok(!sc('sta', 'Stai'), 'sta ≠ stai');
  assert.ok(!sc('mi piace', 'Non mi piace'), 'Verneinung ist keine Lösung für „mi piace“');
  assert.ok(sc('non mi piace', 'No, non mi piace.'));
  assert.ok(sc('alle nove', 'Ho inglese alle nove.'));
  assert.ok(!sc('alle nove', 'Alle nove e mezza'), 'andere Uhrzeit');
  assert.ok(sc('l’aspetto', "L'aspetto."));
  const mt = (right, a, b) => ({ type: 'matching', pairs: [{ id: 'p1', left: 'noi', right }, { id: 'p2', left: 'Marco e io', right }], distractors: [] });
  assert.ok(assessAnswer(mt('abbiamo'), JSON.stringify({ p1: 'p2', p2: 'p1' })), 'gleich lautende Karten sind austauschbar');
  const ec = { id: 'g1', wrong: 'Dicembre', acceptedAnswers: ['dicembre'] };
  assert.ok(!sameFix(ec, 'Dicembre'), 'nur Großschreibung falsch: unverändert ist falsch');
  assert.ok(sameFix(ec, 'dicembre'));
  console.log('Satzergänzung, Zuordnung und Fehlerkorrektur: Mehrfachlösungen passed.');
}
{
  // Build 10 (L4/L17): Zuordnungen im Grundstock. Gleich lautende rechte Werte zweier Paare sind erlaubt (Druck fasst sie zu
  // einem Buchstaben zusammen, digital zählt der Text). Ein Ablenker darf aber nie einer richtigen Antwort gleichen,
  // und er ist eine einzelne Form, keine Sammelliste („che tu abbia uscita, che lei …“).
  const all = {};
  vm.createContext(all);
  vm.runInContext(fs.readFileSync(dir + '/stock-data.js', 'utf8').replace(/^'use strict';/, '').replace(/^const /gm, 'var '), all);
  const norm = s => String(s).toLocaleLowerCase().replace(/\s+/g, ' ').trim();
  let n = 0;
  for (const x of all.STOCK_PACKAGES)
    for (const q of x.questions || [])
      if (q.type === 'matching') {
        n++;
        const right = new Set(q.pairs.map(p => norm(p.right)));
        for (const d of q.distractors || []) {
          assert.ok(!right.has(norm(d)), `${x.id}/${q.id}: Ablenker „${d}“ ist zugleich richtige Antwort`);
          assert.ok((d.match(/,/g) || []).length < 2, `${x.id}/${q.id}: Sammel-Ablenker „${d}“`);
        }
        // gleich lautende Paare werden digital beide als richtig gewertet
        const a = q.pairs.find(p => q.pairs.some(o => o !== p && norm(o.right) === norm(p.right)));
        const b = a && q.pairs.find(o => o !== a && norm(o.right) === norm(a.right));
        if (a) assert.ok(assessAnswer(q, JSON.stringify(Object.fromEntries(q.pairs.map(p => [p.id, p === a ? b.id : p === b ? a.id : p.id])))), `${x.id}: getauschte gleiche Karten`);
      }
  assert.ok(n > 100, 'Zuordnungen gefunden: ' + n);
  console.log('Zuordnungen im Grundstock (' + n + '): keine mehrdeutigen Ablenker passed.');
}
// Build 12 (FD-05/FD-06): Wortkästen ohne Zusatzwörter lassen sich per Ausschluss lösen.
// Jeder Wortkasten (außer Buchstaben-Kästen beim Ordnen) braucht ≥ 2 Zusatzwörter,
// und kein Zusatzwort darf eine richtige Antwort sein. Kein Wort doppelt im Kasten.
{
  const gdir = '../grundstock/grammar';
  let n = 0;
  for (const f of fs.readdirSync(gdir).filter(f => f.endsWith('.json'))) {
    const p = JSON.parse(fs.readFileSync(gdir + '/' + f, 'utf8'));
    for (const q of p.questions || []) {
      if (q.type !== 'gap_fill' || !q.wordBank) continue;
      const answers = q.gaps.flatMap(g => g.acceptedAnswers.map(a => a.toLowerCase()));
      if (answers.every(a => /^[a-z]$/i.test(a))) continue; // Buchstaben-Kasten (Blöcke ordnen)
      const extra = q.extraWords || [];
      assert.ok(extra.length >= 2, f + ' ' + q.id + ': Wortkasten braucht ≥ 2 Zusatzwörter');
      for (const w of extra)
        assert.ok(!answers.includes(w.toLowerCase()), f + ' ' + q.id + ': Zusatzwort „' + w + '“ ist eine Antwort');
      assert.equal(new Set(extra.map(w => w.toLowerCase())).size, extra.length, f + ' ' + q.id + ': doppeltes Zusatzwort');
      n++;
    }
  }
  assert.ok(n >= 80, "Wortkästen gefunden: " + n);
  console.log("Wortkästen im Grundstock (" + n + "): je ≥ 2 Zusatzwörter passed.");
}
// Build 12 (Sprachmittlung): nur echte Texte mit eindeutig offener Lizenz, korrekt zitiert und als gekürzt markiert.
{
  const gdir = '../grundstock/grammar';
  const sm = fs.readdirSync(gdir).filter(f => /-sprachmittlung-/.test(f)).map(f => JSON.parse(fs.readFileSync(gdir + '/' + f, 'utf8')));
  assert.ok(sm.length >= 5, 'Sprachmittlungspakete: ' + sm.length);
  for (const x of sm) {
    assert.equal(validatePackage(JSON.parse(JSON.stringify(x))).ok, true, x.id);
    assert.ok(x.reading && x.reading.text.length > 400, x.id + ': echter Lesetext fehlt');
    const ext = x.sources.filter(s => s.kind === 'external');
    assert.ok(ext.length >= 1, x.id + ': externe Quelle fehlt');
    for (const s of ext) {
      assert.equal(s.rights, 'cleared', x.id);
      assert.match(s.url, /^https:\/\//, x.id + ': URL');
      assert.match(s.citation, /gekürzt/, x.id + ': Kürzung nicht markiert');
      assert.match(s.citation, /CC BY(-SA)? \d/, x.id + ': Lizenz nicht genannt');
      assert.match(s.citation, /abgerufen am \d/, x.id + ': Abrufdatum fehlt');
      assert.ok(s.meta && s.meta.author && s.meta.title && s.meta.site, x.id + ': Quellenangaben unvollständig');
    }
    assert.ok(['unchecked', 'checked'].includes(x.reviewStatus), x.id + ': Prüfstand gesetzt');
    const deIt = x.reading.language === 'de';
    assert.equal(x.questions.at(-1).type, 'open_answer', x.id);
    if (x.grammar.difficulty !== 'leicht') assert.ok(x.questions.every(q => q.type === 'open_answer'), x.id); // leichte Stufe: Vorarbeit in Schritten erlaubt (Build 57)
    for (const q of x.questions.filter(q => q.type === 'open_answer')) {
      assert.match(q.prompt, deIt ? /non trad(?:urre|ucete) parola per parola/ /* Kl. 13: voi-Form wie im Abitur */ : /nicht Wort für Wort/, x.id + ': Hinweis „sinngemäß“ fehlt');
      assert.ok(q.modelAnswer.length > 200, x.id + ': Musterlösung fehlt');
      if (deIt) {
        // DE→IT wie im Abitur: Aufgabe und Musterlösung auf Italienisch, Checkliste auch auf Deutsch
        assert.equal(q.answerLanguage, undefined, x.id + ': Antwort auf Italienisch');
        assert.ok(q.explanation.startsWith('Controlla') && /Prüf[et] selbst/.test(q.explanationHelp) && (x.catalog.grade < 10 || /40 %.*60 %/.test(q.explanationHelp)), x.id + ': Checkliste fehlt'); // Build 16: Abitur-Gewichtung erst ab Kl. 10
        assert.ok(q.promptHelp, x.id + ': deutsche Hilfe zur Aufgabe fehlt');
      } else {
        // IT→DE: Antwort und Musterlösung auf Deutsch – Eingabefeld und Lösung tragen lang="de"
        assert.equal(q.answerLanguage, 'de', x.id + ': answerLanguage „de“ fehlt');
        assert.ok(q.explanation.includes('Prüfe selbst'), x.id + ': Checkliste fehlt');
      }
    }
    assert.ok(x.reading.text.includes('[…]'), x.id + ': Auslassungen nicht markiert');
  }
  const deIt = sm.filter(x => x.reading.language === 'de');
  assert.ok(deIt.length >= 4, 'Sprachmittlung DE→IT: ' + deIt.length);
  for (const x of deIt) {
    // Build 16: DE→IT ab Jgst. 10; dazu kurze Alltags-Sprachmittlung in Jgst. 8/9 (LehrplanPLUS: sinngemäß in die jeweils andere Sprache)
    assert.ok(x.catalog.grade >= 10 || (x.catalog.grade <= 9 && /^g-ecco[12]-sprachmittlung-/.test(x.id)), x.id + ': DE→IT ab Jgst. 10 (Kl. 8/9 nur Alltags-Sprachmittlung)');
    assert.match(x.sources[1].citation, /CC BY-SA 4\.0/, x.id);
    assert.match(x.sources[1].url, /^https:\/\/de\.wikipedia\.org\/w\/index\.php\?title=.+&oldid=\d+$/, x.id + ': feste Version verlinken');
  }
  console.log('Sprachmittlung (' + sm.length + ', davon ' + deIt.length + ' DE→IT): echte Quellen, Lizenz, Kürzung, Sprache, Prüfstand passed.');
}

// Build 12-echtetexte: Leseverstehen mit echten italienischen Texten, Belegstellen wörtlich im Text
{
  const gdir = '../grundstock/grammar';
  const lv = fs.readdirSync(gdir).filter(f => /-leseverstehen-/.test(f)).map(f => JSON.parse(fs.readFileSync(gdir + '/' + f, 'utf8')));
  assert.ok(lv.length >= 4, 'Leseverstehen-Pakete: ' + lv.length);
  const flat = s => s.replace(/\s+/g, ' ');
  for (const x of lv) {
    assert.equal(validatePackage(JSON.parse(JSON.stringify(x))).ok, true, x.id);
    assert.ok(x.catalog.grade >= 10 && x.catalog.grade <= 13, x.id);
    assert.equal(x.reading.language, undefined, x.id + ': Text auf Italienisch');
    assert.ok(x.reading.text.split(/\s+/).length >= 250 && x.reading.text.includes('[…]'), x.id + ': echter, gekürzter Text');
    const ext = x.sources.filter(s => s.kind === 'external');
    // Build 21: „Due fonti, due numeri“ (it12-leseverstehen-s2) vergleicht zwei Wikipedia-Artikel – jede Quelle einzeln geprüft
    assert.ok(ext.length === 1 || (x.id === 'g-it12-leseverstehen-s2' && ext.length === 2), x.id);
    for (const e of ext) {
      assert.match(e.url, /^https:\/\/it\.wikipedia\.org\/w\/index\.php\?title=.+&oldid=\d+$/, x.id);
      assert.match(e.citation, /gekürzt.*CC BY-SA 4\.0.*abgerufen am|abgerufen am.*gekürzt.*CC BY-SA 4\.0|abgerufen am.*Einzelnachweis.*CC BY-SA 4\.0/, x.id);
      assert.equal(e.rights, 'cleared', x.id);
    }
    assert.ok(['unchecked', 'checked'].includes(x.reviewStatus), x.id);
    const types = new Set(x.questions.map(q => q.type));
    for (const t of types) assert.ok(['single_choice', 'true_false', 'open_answer'].includes(t), x.id + ': ' + t);
    assert.ok(types.has('true_false') && types.has('open_answer'), x.id + ': ISB-Formate');
    for (const q of x.questions) {
      if (q.type === 'true_false') {
        assert.ok(q.evidence, x.id + '/' + q.id + ': Begründung (Belegstelle) fehlt');
        assert.ok(q.explanation.includes('Nel testo: «'), x.id + '/' + q.id + ': Beleg in der Erklärung fehlt');
      }
      if (q.evidence) assert.ok(flat(x.reading.text).includes(flat(q.evidence)), x.id + '/' + q.id + ': Belegstelle nicht wörtlich im Text');
      if (q.type === 'open_answer') assert.ok(q.modelAnswer && q.modelAnswer.length > 40, x.id + '/' + q.id);
    }
  }
  console.log('Leseverstehen mit echten Texten (' + lv.length + '): Quelle, Lizenz, Belegstellen passed.');
}

// Sprache einzelner Texte: reading.language und answerLanguage (nur Sprachen der App oder Deutsch)
{
  const base = () => JSON.parse(JSON.stringify(fs.readdirSync('../grundstock/grammar').filter(f => /-sprachmittlung-/.test(f)).map(f => JSON.parse(fs.readFileSync('../grundstock/grammar/' + f, 'utf8')))[0]));
  const a = base(); a.reading.language = 'de'; a.questions[0].answerLanguage = 'de';
  const ra = validatePackage(a);
  assert.equal(ra.ok, true);
  assert.equal(ra.value.reading.language, 'de');
  assert.equal(ra.value.questions[0].answerLanguage, 'de');
  const b = base(); b.reading.language = 'xx';
  assert.equal(validatePackage(b).ok, false, 'unbekannte Textsprache abgelehnt');
  const c = base(); c.questions[0].answerLanguage = 'klingon';
  assert.equal(validatePackage(c).ok, false, 'unbekannte Antwortsprache abgelehnt');
  const d = base(); d.reading.language = d.language; d.questions[0].answerLanguage = d.language;
  const rd = validatePackage(d);
  assert.equal(rd.ok, true);
  assert.equal(rd.value.reading.language, undefined, 'Paketsprache wird nicht doppelt gespeichert');
  assert.equal(rd.value.questions[0].answerLanguage, undefined);
  console.log('Textsprache und Antwortsprache im Vertrag passed.');
}

// Build 13 (echte Texte): Jeder Lesetext ist entweder ein echter, offen lizenzierter Text mit Quelle oder ehrlich als
// „Übungstext (eigener Text)“ gekennzeichnet (reading.origin „own“). Ersetzte Pakete behalten ihre ID.
{
  const ERSETZT13 = ['g-daje-b1b2-014', 'g-daje-b1b2-067', 'g-daje-b1b2-068', 'g-daje-b1b2-086', 'g-daje-b1b2-087', 'g-daje-b1b2-091',
    'g-daje-b1b2-107', 'g-daje-b1b2-109', 'g-daje-b1b2-122', 'g-daje-b1b2-127', 'g-daje-b1b2-133', 'g-daje-b1b2-138', 'g-daje-b1b2-139',
    'g-daje-b1b2-175', 'g-daje-b1b2-176', 'g-daje-b1b2-182', 'g-daje-b1b2-187', 'g-daje-b1b2-189', 'g-daje-b1b2-196', 'g-daje-b1b2-198',
    'g-daje-b1b2-113', 'g-daje-b1b2-119', 'g-daje-b1b2-131', 'g-daje-b1b2-150', 'g-daje-b1b2-162', 'g-daje-b1b2-173'];
  let eigen = 0, echt = 0;
  const textQuelle = x => (x.sources || []).find(s => s.kind === 'external' && s.rights === 'cleared' && /^(Text|Ausgangstext)\b/.test(s.citation));
  for (const kind of ['grammar', 'listening', 'vocabulary']) {
    const dir = '../grundstock/' + kind;
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
      const x = JSON.parse(fs.readFileSync(dir + '/' + f, 'utf8'));
      if (!x.reading) continue;
      const q = textQuelle(x);
      if (x.reading.origin === 'own') {
        eigen++;
        assert.ok(!q, x.id + ': eigener Übungstext darf keine fremde Textquelle behaupten');
      } else {
        echt++;
        assert.ok(q, x.id + ': Lesetext ohne Textquelle muss als eigener Übungstext gekennzeichnet sein');
        // Build 16: gemeinfreie Literatur (Wikisource) und amtliche Werke (Verfassung) haben keine Lizenz, aber die Begründung
        assert.match(q.citation, /creativecommons\.org\/licenses\/|Gemeinfrei: .* gestorben|Amtliches Werk: .*Legge 22 aprile 1941, n\. 633/, x.id + ': Lizenz-Link oder Begründung der Gemeinfreiheit');
        assert.match(q.citation, /gekürzt|bearbeitet|wörtlich/i, x.id + ': Änderungen gekennzeichnet');
        if (/wikipedia\.org/.test(q.url || '')) assert.match(q.url, /oldid=\d+/, x.id + ': feste Version');
      }
    }
  }
  for (const id of ERSETZT13) {
    const x = JSON.parse(fs.readFileSync('../grundstock/grammar/' + id + '.json', 'utf8'));
    assert.equal(x.reading.origin, undefined, id + ': kein „eigener Text“ mehr');
    const q = textQuelle(x);
    assert.match(q.citation, /^Text nach: /, id + ': „nach:“');
    assert.match(q.citation, /[Bb]earbeitet .*für die Übung \(daje\)/, id + ': Bearbeitung benannt');
    assert.match(q.citation, /CC BY-SA 4\.0/, id + ': Lizenz');
    assert.match(q.citation, /steht unter derselben Lizenz/, id + ': Weitergabe unter gleichen Bedingungen');
    assert.match(q.citation, /Versionsgeschichte \(https:/, id + ': Autorinnen und Autoren über die Versionsgeschichte');
    // Build 22: in Kl. 11–13 steht der Zusatz italienisch im italienischen Titel
    assert.match(x.reading.title, /\(da Wikipedia, adattato\)$/, id + ': Titel nennt Bearbeitung');
    assert.ok(['unchecked', 'checked'].includes(x.reviewStatus), id + ': Prüfstand gesetzt');
    assert.ok(!/'/.test(x.reading.text), id + ': typografische Apostrophe');
    const flat = x.reading.text.replace(/\s+/g, ' ');
    for (const qq of x.questions) if (qq.evidence) assert.ok(flat.includes(qq.evidence.replace(/\s+/g, ' ')), id + '/' + qq.id + ': Beleg steht wörtlich im Text');
    assert.equal(validatePackage(x).ok, true, id + ': Vertrag');
  }
  const base = JSON.parse(fs.readFileSync('../grundstock/grammar/g-daje-b1b2-001.json', 'utf8'));
  assert.equal(base.reading.origin, 'own');
  assert.equal(validatePackage(base).value.reading.origin, 'own', 'origin „own“ bleibt erhalten');
  const falsch = JSON.parse(JSON.stringify(base)); falsch.reading.origin = 'echt';
  assert.equal(validatePackage(falsch).ok, false, 'unbekannte Herkunft abgelehnt');
  // Build 26: weitere eigene Texte durch echte ersetzt (202-084, -109) – Untergrenze für „eigen“ gesenkt, echte Texte nehmen zu
  assert.ok(eigen >= 60 && echt >= 100, 'Zählung eigen ' + eigen + ' / echt ' + echt);
  console.log('Lesetexte: ' + echt + ' echte (Quelle + Lizenz), ' + eigen + ' als „Übungstext (eigener Text)“ gekennzeichnet; ' + ERSETZT13.length + ' in Build 13 ersetzt passed.');
}
// Build 14 (D14-01): Umformungen werten das Geübte – „domani“ bleibt stehen bzw. Passiv ohne „da“ ist nicht mehr „richtig“.
{
  const { completionCheck, scoreAnswer } = require('../' + dir + '/content-contract.js');
  const g = id => JSON.parse(fs.readFileSync('../grundstock/grammar/' + id + '.json', 'utf8'));
  const s2 = validatePackage(g('g-it13-grammatica-s2')).value.questions[0];
  const it = n => s2.items[n - 1];
  assert.equal(completionCheck(it(2), 'Paolo ha detto che domani sarebbe partito per Napoli').ok, false, 'domani bleibt → falsch');
  assert.equal(completionCheck(it(2), 'Paolo ha detto che domani sarebbe partito per Napoli').reject, 'domani');
  assert.equal(completionCheck(it(2), 'che sarebbe partito per Napoli il giorno dopo').ok, true, 'il giorno dopo → richtig');
  assert.equal(completionCheck(it(2), 'che l’indomani sarebbe partito').ok, true, 'Variante l’indomani');
  assert.equal(completionCheck(it(2), 'che sarebbe partito per Napoli').missing, true, 'Zeitangabe fehlt');
  assert.equal(completionCheck(it(6), 'che questo libro gli piaceva').ok, false, 'questo bleibt → falsch');
  assert.equal(completionCheck(it(6), 'che quel libro gli piaceva').ok, true);
  assert.equal(completionCheck(it(7), 'La festa è stata organizzata gli studenti').ok, false, 'Passiv ohne da → falsch');
  assert.equal(completionCheck(it(7), 'La festa è stata organizzata dagli studenti.').ok, true);
  const alle = JSON.stringify(Object.fromEntries(s2.items.map(x => [x.id, x.modelAnswer.split(' (Anche')[0]])));
  assert.equal(scoreAnswer(s2, alle).got, 10, 'Musterlösungen ergeben 10/10');
  const alt = JSON.parse(alle); alt.s2 = 'Paolo ha detto che domani sarebbe partito per Napoli.';
  assert.equal(scoreAnswer(s2, JSON.stringify(alt)).got, 9, 'domani kostet den Punkt');
  const ven = validatePackage(g('g-it12-grammatica-m2')).value.questions[0].items[0];
  assert.equal(completionCheck(ven, 'Ogni anno Venezia è visitata milioni di turisti').ok, false, 'Venezia … ohne da');
  assert.equal(completionCheck(ven, 'Venezia viene visitata ogni anno da milioni di turisti').ok, true);
  const pane = validatePackage(g('g-ecco1-pronomi-diretti-s2')).value.questions[0].items[0];
  assert.equal(completionCheck(pane, 'Lo compro il pane').ok, false, 'Nomen bleibt neben dem Pronomen');
  assert.equal(completionCheck(pane, 'Lo compro.').ok, true);
  // Vertrag: Felder bleiben erhalten, reject/require müssen Textlisten sein
  assert.deepEqual(it(2).reject, ['domani']);
  const kaputt = g('g-it13-grammatica-s2'); kaputt.questions[0].items[1].reject = 'domani';
  assert.equal(validatePackage(kaputt).ok, false, 'reject muss eine Liste sein');
  // Inhalt: (a) Zitat mit Zeit-/Ortsangabe oder Demonstrativ in indirekter Rede → reject/require oder Schlüssel enthält die Verschiebung;
  // (b) Passiv-Umformung mit Agens in der Musterlösung → Agens im Schlüssel oder require; (c) kein reject-Wort in Schlüssel/Musterlösung.
  const DEIX = /\b(domani|ieri|oggi|questo|questa|questi|queste|qui|qua|adesso|stasera)\b/i;
  let n = 0, fehler = [];
  for (const f of fs.readdirSync('../grundstock/grammar').filter(f => f.endsWith('.json'))) {
    const x = validatePackage(JSON.parse(fs.readFileSync('../grundstock/grammar/' + f, 'utf8'))).value;
    for (const q of x.questions.filter(q => q.type === 'sentence_completion'))
      for (const s of q.items) {
        const zitat = (s.start.match(/«([^»]*)»/) || [])[1];
        if (zitat && DEIX.test(zitat) && /detto|chiesto/.test(s.start + q.prompt)) {
          n++;
          if (!s.reject && !s.require) fehler.push(x.id + ' ' + s.id + ': Deixis ohne reject/require');
        }
        if (/passiv/i.test(q.prompt) && s.modelAnswer && /\b(da|dal|dallo|dalla|dall’|dai|dagli|dalle)\b/.test(s.modelAnswer.split(' (Anche')[0]) && !s.acceptedAnswers.some(a => /\b(da|dal|dallo|dalla|dall’|dai|dagli|dalle)\b/.test(a)) && !s.require && !/andare/.test(q.prompt)) fehler.push(x.id + ' ' + s.id + ': Agens ungeprüft');
        for (const a of [...s.acceptedAnswers, s.modelAnswer || ''])
          if (completionCheck(s, a.split(' (Anche')[0]).reject) fehler.push(x.id + ' ' + s.id + ': reject-Wort steht in der Lösung ' + a);
        if (s.require && s.modelAnswer && completionCheck(s, s.modelAnswer.split(' (Anche')[0]).missing) fehler.push(x.id + ' ' + s.id + ': Musterlösung erfüllt require nicht');
      }
  }
  assert.deepEqual(fehler, [], fehler.join('\n'));
  assert.ok(n >= 5, 'Deixis-Sätze gefunden: ' + n);
  console.log('D14-01 Umformungen: reject/require geprüft (' + n + ' Deixis-Sätze, Passiv mit Agens, Pronomen) passed.');
}
// Build 15 (L15-01): Umformungen werten richtige Varianten nicht als falsch. Für ALLE Sätze mit reject/require/hint werden
// aus der Musterlösung Varianten erzeugt (Elision ja/nein, vorgezogene Zeitangabe, l’indomani/il giorno precedente) –
// alle müssen bestehen; ohne Pflichtteil bzw. mit dem ersetzten Nomen müssen sie scheitern.
{
  const { completionCheck } = require('../' + dir + '/content-contract.js');
  const TIME = ['stasera', 'la domenica', 'ogni lunedì', 'ogni anno', 'a dicembre', 'in passato', 'oggi', 'il giorno dopo', 'il giorno prima'];
  const cap = t => t.charAt(0).toLocaleUpperCase() + t.slice(1);
  // Build 46 (N45-01): „lo“/„la“ neben l’ nur, wo der Satz es sagt (elision), und nur in diesem Geschlecht – „lo ho cercata“ (la chiave) bleibt falsch
  const varianten = (m, elision) => {
    const v = new Set([m]);
    for (const x of [...v]) {
      if (elision) v.add(x.replace(/\b([Ll])[’'](?=[aeiouhAEIOUH])/g, (_, l) => (l === 'L' ? cap(elision) : elision) + ' '));
      v.add(x.replace(/\b([Ll])([oa]) (?=[aeiouh])/g, '$1’'));
    }
    for (const x of [...v]) {
      v.add(x.replace(/il giorno dopo/g, 'l’indomani').replace(/il giorno prima/g, 'il giorno precedente'));
      if (/^(sì|no)\b/i.test(x)) continue;
      for (const t of TIME) {
        const mm = x.match(new RegExp('^(.*\\S)\\s+' + t + '([.!?]?)$', 'i'));
        if (mm && !/\bche\b/.test(mm[1])) v.add(cap(t) + ' ' + mm[1].charAt(0).toLocaleLowerCase() + mm[1].slice(1) + mm[2]);
      }
    }
    return [...v];
  };
  let n = 0, nv = 0;
  const fehler = [];
  for (const f of fs.readdirSync('../grundstock/grammar').filter(f => f.endsWith('.json'))) {
    const x = validatePackage(JSON.parse(fs.readFileSync('../grundstock/grammar/' + f, 'utf8'))).value;
    for (const q of x.questions.filter(q => q.type === 'sentence_completion'))
      for (const s of q.items) {
        if (!s.reject && !s.require && !s.hint) continue;
        n++;
        const muster = [s.modelAnswer || s.acceptedAnswers[0]].flatMap(m => {
          const [haupt, anche] = m.split(/\s*\(Anche:?\s*/);
          return [...haupt.split(' / '), ...(anche && /\s/.test(anche.replace(/\)\s*$/, '').trim()) && /^[A-ZÀ-Ü]/.test(anche) ? [anche.replace(/\)\s*$/, '')] : [])];
        });
        for (const m of muster)
          for (const v of varianten(m.trim(), s.elision)) {
            nv++;
            const r = completionCheck(s, v);
            if (!r.ok) fehler.push(x.id + ' ' + s.id + ': richtige Variante abgelehnt «' + v + '» ' + JSON.stringify(r));
          }
        const m0 = muster[0].trim();
        for (const w of s.reject || []) if (completionCheck(s, m0.replace(/[.!?]$/, '') + ' ' + w).ok) fehler.push(x.id + ' ' + s.id + ': ersetztes Wort «' + w + '» nicht erkannt');
        for (const r of s.require || []) {
          const alt = r.split('|').find(a => m0.includes(a));
          if (alt && completionCheck(s, m0.replace(alt, ' ').replace(/\s+/g, ' ')).ok) fehler.push(x.id + ' ' + s.id + ': fehlender Pflichtteil «' + alt + '» nicht erkannt');
        }
      }
  }
  assert.deepEqual(fehler, [], fehler.join('\n'));
  assert.ok(n >= 130 && nv >= 170, n + ' Sätze, ' + nv + ' Varianten');
  // Die konkreten Fälle aus Runde 15 (lernende-ui, umf/ergebnis.tsv)
  const g = id => validatePackage(JSON.parse(fs.readFileSync('../grundstock/grammar/' + id + '.json', 'utf8'))).value.questions.flatMap(q => q.items || []);
  const satz = (id, start) => g(id).find(s => s.start.includes(start));
  const ok = (id, start, a) => completionCheck(satz(id, start), a).ok;
  assert.ok(ok('g-ecco3-indiretto-passato-m2', 'Domani partiremo', 'l’indomani sarebbero partiti presto'));
  assert.ok(ok('g-ecco3-indiretto-passato-m2', 'Domani partiremo', "sarebbero partiti presto l'indomani"));
  assert.ok(!ok('g-ecco3-indiretto-passato-m2', 'Domani partiremo', 'domani sarebbero partiti presto'));
  assert.ok(ok('g-it12-grammatica-m2', 'giovane ingegnere', 'Questa app è stata inventata da un ingegnere giovane'));
  assert.ok(!ok('g-it12-grammatica-m2', 'giovane ingegnere', 'Questa app è stata inventata un ingegnere giovane'), 'ohne da bleibt falsch');
  assert.ok(ok('g-ecco2-participio-pronomi-m2', 'hanno preso il tram', 'Sì, lo hanno preso'));
  assert.ok(ok('g-ecco2-participio-pronomi-m2', 'chiamato la prof', 'Sì, la abbiamo chiamata'));
  assert.ok(ok('g-ecco2-pronomi-testo-m2', 'ai nonni', 'Telefono loro la domenica'));
  assert.ok(ok('g-ecco2-pronomi-testo-m2', 'ai nonni', 'La domenica gli telefono'));
  assert.ok(!ok('g-ecco2-pronomi-testo-m2', 'ai nonni', 'Gli telefono'), 'la domenica fehlt');
  assert.ok(ok('g-ecco2-pronomi-testo-m2', 'le foto', 'Stasera le carico'));
  assert.ok(ok('g-ecco2-pronomi-testo-m2', 'in biblioteca', 'Ogni lunedì ci vado'));
  assert.ok(ok('g-ecco2-ci-ne-s3', 'tre giorni', 'Ci siamo rimasti per tre giorni'));
  assert.ok(!ok('g-it11-causativi-m2', 'guidare tuo fratello', 'No, non gli lascio guidare'), 'gli statt lo bleibt falsch');
  assert.ok(!ok('g-it11-causativi-m2', 'le foto a Giulia', 'Sì, gliele faccio vedere a Giulia'), 'Nomen bleibt stehen');
  // Grenzfälle (grammatisch richtig → angenommen): kombinierte Pronomen, Tempuswechsel im Passiv, „a lui“
  assert.ok(ok('g-ecco1-pronomi-indiretti-2-s3', 'Do il libro a Sara', 'Glielo do'));
  assert.ok(ok('g-ecco1-pronomi-indiretti-2-s3', 'Preparo la cena', 'Gliela preparo'));
  assert.ok(ok('g-it12-grammatica-m2', 'Dante', 'La Divina Commedia è stata scritta da Dante'));
  assert.ok(ok('g-it13-grammatica-s2', 'Questo libro', 'Luca ha detto che a lui piaceva quel libro'));
  // Elision nur bei Umformungen: anderswo (Artikel üben) bleibt „lo amico“ ≠ „l’amico“
  assert.equal(completionCheck({ start: '', acceptedAnswers: ['l’amico'] }, 'lo amico').ok, false);
  console.log('L15-01 Umformungen: ' + n + ' Sätze, ' + nv + ' erzeugte richtige Varianten passed.');
}
// Build 14 (D14-09): Leseverstehen mit Ein-Wort-Antwort wird ausgewertet (short_answer / true_false), nicht mehr offen.
{
  const { scoreAnswer } = require('../' + dir + '/content-contract.js');
  const files = fs.readdirSync('../grundstock/grammar').filter(f => /^g-daje-(202|b1b2)-\d+\.json$/.test(f));
  const fehler = [];
  let sa = 0, tf = 0, offen = 0;
  for (const f of files) {
    const p = JSON.parse(fs.readFileSync('../grundstock/grammar/' + f, 'utf8'));
    const v = validatePackage(p);
    if (!v.ok) continue;
    const text = p.reading?.text || '';
    for (const q of v.value.questions) {
      if (q.type === 'short_answer') {
        sa++;
        if (scoreAnswer(q, q.modelAnswer).got !== 1) fehler.push(f + ' ' + q.id + ': Musterlösung nicht angenommen');
        if (scoreAnswer(q, 'xyz').got !== 0) fehler.push(f + ' ' + q.id + ': Unsinn angenommen');
      } else if (q.type === 'true_false' && text) {
        tf++;
        if (q.evidence && !text.includes(q.evidence)) fehler.push(f + ' ' + q.id + ': Beleg nicht im Text');
      } else if (q.type === 'open_answer' && /^g-daje-202-/.test(f) && q.modelAnswer && /^(sì|no|tu|lei|\S+)\.?$/i.test(q.modelAnswer.trim())) {
        offen++;
        fehler.push(f + ' ' + q.id + ': Ein-Wort-Antwort noch offen: ' + q.modelAnswer);
      }
    }
  }
  assert.deepEqual(fehler, [], fehler.join('\n'));
  // Stichproben: Varianten
  const g = id => validatePackage(JSON.parse(fs.readFileSync('../grundstock/grammar/' + id + '.json', 'utf8'))).value;
  const q4 = g('g-daje-202-002').questions.find(q => q.id === 'q1r4');
  assert.equal(q4.type, 'short_answer');
  for (const a of ['Modena', 'a modena.', 'Karim vive a Modena']) assert.equal(scoreAnswer(q4, a).got, 1, a);
  assert.equal(scoreAnswer(q4, 'A Ferrara').got, 0);
  const t6 = g('g-daje-202-037').questions.find(q => q.id === 'q1r6');
  assert.equal(t6.type, 'true_false');
  assert.equal(t6.answer, false);
  assert.ok(sa >= 45 && tf >= 10, 'umgewandelt: ' + sa + ' Kurzantworten, ' + tf + ' richtig/falsch');
  console.log('D14-09 Leseverstehen: ' + sa + ' Kurzantworten mit Varianten, ' + tf + ' Richtig/Falsch mit Beleg geprüft passed.');
}
// Build 14 (D14-10): Umschreibe-Aufgaben als Lücken nur über die Formen, die sich ändern (kein Abschreiben ganzer Texte).
{
  const { scoreAnswer } = require('../' + dir + '/content-contract.js');
  const g = id => JSON.parse(fs.readFileSync('../grundstock/grammar/' + id + '.json', 'utf8'));
  const soll = { 'g-daje-b1b2-113': 8, 'g-daje-b1b2-061': 18, 'g-daje-b1b2-068': 16 };
  for (const [id, n] of Object.entries(soll)) {
    const raw = g(id);
    const v = validatePackage(raw);
    assert.ok(v.ok, id + ': ' + v.errors);
    const q = v.value.questions[0];
    assert.equal(q.type, 'gap_fill', id);
    assert.equal(q.gaps.length, n, id + ' Lücken');
    // Lösung eingesetzt ergibt wieder einen vollständigen Text, der sich vom Original unterscheidet; der Lesetext bleibt mit Quelle
    const voll = q.text.replace(/\[\[(g\d+)\]\] \([^)]*\)/g, (m, k) => q.gaps.find(x => x.id === k).acceptedAnswers[0]);
    assert.ok(!/\[\[/.test(voll) && voll !== raw.reading.text && voll.length > 600, id + ' Volltext');
    assert.ok(raw.reading?.text && raw.sources.length, id + ' Lesetext mit Quelle');
    const alle = Object.fromEntries(q.gaps.map(x => [x.id, x.acceptedAnswers[0]]));
    assert.equal(scoreAnswer(q, JSON.stringify(alle)).got, n, id + ' volle Punktzahl');
    // die Form des Originals ist falsch
    const orig = Object.fromEntries(q.gaps.map(x => [x.id, q.text.match(new RegExp('\\[\\[' + x.id + '\\]\\] \\(([^)]*)\\)'))[1]]));
    assert.equal(scoreAnswer(q, JSON.stringify(orig)).got, 0, id + ' Originalform zählt nicht');
  }
  console.log('D14-10 Umschreiben: 3 Texte als Lücken über die geänderten Formen (42 Formen statt 3 × ~200 Wörter) passed.');
}

// Build 16 (K16-02): Eine Aufgabe, die auf „den Text“ verweist, braucht einen Text im Paket – sonst sucht die Klasse ins Leere.
{
  const gdir = '../grundstock/grammar';
  // Build 21: b1b2-097 hat jetzt einen eigenen echten Text (Verga) – keine Ausnahme mehr
  const bekannt = new Set([]);
  // Titel in «…» beginnen groß („Continua «Il cartografo…»“); «dopo»/«invece di» sind Wörter zum Einbauen, kein Text
  const verweis = /(?:\b(?:[Uu]sa|[Rr]iassumi|[Cc]ontinua|[Dd]opo|[Ll]eggi)\b[^.?!]{0,60}«[A-ZÀ-Ù][^»]{2,}»)|\btesto su [A-ZÀ-Ù]|\b(?:[Nn]el|[Dd]al|[Dd]el) testo\b|Mantieni i fatti del testo/;
  const typen = new Set(['open_answer', 'single_choice', 'true_false', 'ordering']);
  const treffer = [];
  for (const f of fs.readdirSync(gdir)) {
    const x = JSON.parse(fs.readFileSync(gdir + '/' + f, 'utf8'));
    if (x.kind !== 'grammar' || bekannt.has(x.id)) continue;
    if (x.reading?.text) continue;
    if (x.questions.some(q => (q.text || '').length > 250)) continue; // der Text steht als Lückentext im Paket
    for (const q of x.questions) {
      if (!typen.has(q.type)) continue;
      const kopf = (q.prompt || '').split('\n')[0]; // nur die Arbeitsanweisung, nicht die Sätze darunter
      if (verweis.test(kopf)) treffer.push(x.id + '/' + q.id + ': ' + kopf.slice(0, 80));
    }
  }
  assert.deepEqual(treffer, [], 'Aufgabe verweist auf Text, Paket hat keinen:\n' + treffer.join('\n'));
  console.log('K16-02 Aufgabe verweist auf einen Text, der im Paket steht passed.');
}
