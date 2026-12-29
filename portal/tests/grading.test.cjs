const assert = require('node:assert/strict'),
  fs = require('node:fs');
const dir = fs.existsSync('dist/grading.js') ? 'dist' : 'docs';
const { compare } = require('../' + dir + '/grading.js');
const w = {
  target: 'il gelato',
  language: 'it',
  translations: ['das Eis'],
  grammar: { partOfSpeech: 'noun', gender: 'masculine' },
  answerPolicy: { article: 'required', typo: 'hint' }
};
assert.equal(compare(w, ' IL GELATO! ').status, 'correct');
assert.equal(compare(w, 'gelato').kind, 'article');
assert.equal(compare(w, 'la gelato').kind, 'article_wrong');
assert.equal(compare(w, 'gelata').kind, 'gender');
assert.notEqual(compare(w, 'gelata').status, 'correct');
assert.equal(
  compare({ ...w, answerPolicy: { article: 'optional', typo: 'hint' } }, 'gelato').status,
  'correct'
);
assert.equal(compare(w, 'gelatto').kind, 'typo');
assert.equal(
  compare({ ...w, answerPolicy: { article: 'required', typo: 'strict' } }, 'gelatto').status,
  'wrong'
);
assert.equal(
  compare({ target: 'il papà', language: 'it', translations: ['der Vater'] }, 'il papa').kind,
  'accent'
);
assert.equal(
  compare({ target: 'cosa', language: 'it', translations: ['was'] }, 'casa').status,
  'wrong'
);
assert.equal(compare({ ...w, acceptedAnswers: ['un gelato'] }, 'un gelato').status, 'correct');
assert.equal(compare(w, 'das Eis', true).status, 'correct');
console.log(
  'Article policies, gender hints, accent differences and conservative typo hints passed.'
);

{
  const { hint } = require('../' + dir + '/grading.js');
  const cb = { target: 'Ciao, bella!', language: 'it', translations: ['Hallo Schöne!'] };
  assert.equal(compare(cb, 'ciao bella').status, 'correct');
  assert.equal(compare(cb, 'Ciao, bella').status, 'correct');
  assert.equal(compare(cb, 'ciao bela').kind, 'typo');
  const sg = { target: 'la signora / il signore', language: 'it', translations: ['die Frau;die Dame'] };
  assert.equal(compare(sg, 'la signora').status, 'correct');
  assert.equal(compare(sg, 'il signore').status, 'correct');
  const vw = { target: 'la vasca (da bagno)', language: 'it', translations: ['die (Bade-)Wanne'] };
  assert.equal(compare(vw, 'la vasca').status, 'correct');
  assert.equal(compare(vw, 'die Wanne', true).status, 'correct');
  assert.equal(compare(vw, 'Wanne', true).status, 'correct');
  assert.match(hint(cb, undefined, false, 1), /2 Wörter.*„Ci…“/);
  assert.match(hint(cb, undefined, true, 1), /Beginnt mit „Ha…“/);
}
console.log('Toleranz und Hinweise passed.');

{
  const G = require('../dist/grading.js');
  const negozio = { target: 'il negozio', language: 'it', grammar: { partOfSpeech: 'noun', article: 'il', gender: 'masculine' }, answerPolicy: { article: 'required' } };
  const ok = (r, k) => r.status === 'correct' && (!k || r.kind === k);
  const assert = require('assert');
  assert(ok(G.compare(negozio, 'il negozio'), 'exact'));
  assert(ok(G.compare(negozio, 'un negozio'), 'article_indef'), 'un negozio akzeptiert');
  assert(ok(G.compare(negozio, 'Un Negozio.'), 'article_indef'));
  assert.strictEqual(G.compare(negozio, 'una negozio').kind, 'article_wrong');
  assert.strictEqual(G.compare(negozio, 'i negozio').kind, 'article_wrong');
  assert.strictEqual(G.compare(negozio, 'negozio').kind, 'article');
  const amico = { target: "l'amico", language: 'it', grammar: { partOfSpeech: 'noun', article: "l'", gender: 'masculine' }, answerPolicy: { article: 'required' } };
  assert(ok(G.compare(amico, 'un amico'), 'article_indef'));
  assert.strictEqual(G.compare(amico, "un'amico").kind, 'article_un_m'); // Build 42: eigene Erklärung statt article_wrong
  const adesso = { target: 'adesso', language: 'it' };
  assert(ok(G.compare(adesso, 'ora', false, ['ora']), 'synonym'));
  assert.strictEqual(G.compare(adesso, 'ora').status, 'wrong');
  assert.match(G.hint(negozio, 'article_wrong'), /Artikel passt nicht/);
  console.log('Artikel-Toleranz und Synonyme passed.');
}
// Akzent als Apostroph (Werkzeug-Prüfung 12/2026): caffe' = caffè, E' = È; umgekehrt bleibt „pò“ falsch für „po'“.
{
  const caffe = { target: 'il caffè', language: 'it', translations: ['der Kaffee'], grammar: { partOfSpeech: 'noun', gender: 'masculine' } };
  assert.equal(compare(caffe, "il caffe'").kind, 'apostrophe');
  assert.equal(compare(caffe, 'il caffe’').status, 'correct');
  assert.equal(compare(caffe, 'il caffe').kind, 'accent');
  assert.equal(compare({ target: 'perché', language: 'it', translations: ['warum'] }, "Perche'").status, 'correct');
  assert.notEqual(compare({ target: "un po'", language: 'it', translations: ['ein bisschen'] }, 'un pò').status, 'correct');
  console.log('Akzent als Apostroph passed.');
}
// Build 8 (Wortschatz): Artikelform (lo/l’/gli/uno/un’) und Einträge mit „/“ (biondo/-a, tra/fra, il/la ragazzo/-a).
{
  const G = require('../dist/grading.js');
  const n = (t, g) => ({ target: t, language: 'it', translations: ['x'], grammar: { partOfSpeech: 'noun', gender: g }, answerPolicy: { article: 'required', typo: 'hint' } });
  const kind = (w, a) => G.compare(w, a).kind;
  const st = (w, a) => G.compare(w, a).status;
  // falsche Artikelform bei richtigem Geschlecht: Hinweis, nicht richtig
  for (const [t, g, a] of [['lo zaino', 'masculine', 'il zaino'], ['lo studente', 'masculine', 'il studente'], ['lo sport', 'masculine', 'il sport'], ['lo zio', 'masculine', 'il zio'], ['l’amica', 'feminine', 'la amica'], ['l’amico', 'masculine', 'lo amico'], ['l’amico', 'masculine', 'il amico'], ['gli studenti', 'masculine', 'i studenti'], ['il negozio', 'masculine', 'lo negozio'], ['lo zaino', 'masculine', 'un zaino'], ['l’amica', 'feminine', 'una amica'], ['il negozio', 'masculine', 'uno negozio']]) {
    assert.equal(st(n(t, g), a), 'hint', t + ' ← ' + a);
    assert.equal(kind(n(t, g), a), 'article_form', t + ' ← ' + a);
  }
  // richtige Formen bleiben richtig
  for (const [t, g, a] of [['lo zaino', 'masculine', 'lo zaino'], ['lo zaino', 'masculine', 'uno zaino'], ['l’amica', 'feminine', "un'amica"], ['l’amico', 'masculine', 'un amico'], ['lo yogurt', 'masculine', 'uno yogurt'], ['l’hotel', 'masculine', 'un hotel'], ['gli studenti', 'masculine', 'gli studenti']]) assert.equal(st(n(t, g), a), 'correct', t + ' ← ' + a);
  assert.equal(kind(n('le amiche', 'feminine'), 'la amiche'), 'article_wrong'); // Zahl falsch: wie bisher
  assert.match(G.hint(n('lo zaino', 'masculine'), 'article_form'), /lo.*z.*l’/);
  assert.match(G.hint(n('l’amica', 'feminine'), 'article_form'), /Vokal.*l’/);
  // Schrägstrich: jede Form richtig
  const adj = t => ({ target: t, language: 'it', translations: ['x'] });
  for (const [t, ok] of [['biondo/-a', ['biondo', 'bionda', 'biondo/-a']], ['carino/-a', ['carino', 'carina']], ['fra/tra', ['fra', 'tra']], ['tra/fra', ['tra', 'fra']], ['siciliano/-a', ['siciliano', 'siciliana']], ['il/la letterato/-a', ['il letterato', 'la letterata']], ['il/la secchione/-a', ['il secchione', 'la secchiona']], ['l’avvocato/-essa', ["l'avvocato", "l'avvocatessa"]], ['antico/-a, antichi/-e', ['antico', 'antica']], ['il/la campione/campionessa', ['il campione', 'la campionessa']], ['lui/lei', ['lui', 'lei']], ['avere bisogno di qn/qs', ['avere bisogno di']], ['È molto/troppo salato/-a.', ['è molto salato', 'è troppo salata']], ['il/la cantante lirico/-a', ['la cantante lirica']]])
    for (const a of ok) assert.equal(st(adj(t), a), 'correct', t + ' ← ' + a);
  // keine falschen Paare: Artikel und Endung gehören zusammen; nichts Beliebiges
  assert.notEqual(st(adj('il/la ragazzo/-a'), 'la ragazzo'), 'correct');
  assert.notEqual(st(adj('il/la ragazzo/-a'), 'il ragazza'), 'correct');
  assert.notEqual(st(adj('biondo/-a'), 'biondi'), 'correct');
  assert.notEqual(st(adj('biondo/-a'), 'a'), 'correct');
  assert.notEqual(st(adj('fra/tra'), 'fratra'), 'correct');
  assert.notEqual(st(adj('lui/lei'), 'lui lei'), 'correct');
  assert.notEqual(st(adj('avere bisogno di qn/qs'), 'avere'), 'correct');
  // Deutsch (Richtung Italienisch → Deutsch)
  const de = t => ({ target: 'x', language: 'it', translations: [t] });
  for (const [t, ok] of [['der/die Lehrer/in', ['der Lehrer', 'die Lehrerin', 'Lehrerin']], ['der/die Nachbar/-in', ['die Nachbarin']], ['jede/r/s', ['jeder', 'jedes', 'jede']], ['er/sie/es möchte', ['sie möchte', 'es möchte']], ['jdn/etw. schätzen', ['schätzen']]])
    for (const a of ok) assert.equal(G.compare(de(t), a, true).status, 'correct', t + ' ← ' + a);
  assert.notEqual(G.compare(de('er/sie/es möchte'), 'eres möchte', true).status, 'correct');
  console.log('Artikelform und Schrägstrich-Varianten passed.');
}
{
  // Build 9 · FD-1: gedruckte Bedeutungen mit „hier:“, „+ Pers.“, Wortteil „Schul-“, angehängter Klammer
  const G = require('../' + dir + '/grading.js');
  const de = t => ({ target: 'x', language: 'it', translations: [t] });
  const ok = (t, a) => assert.equal(G.compare(de(t), a, true).status, 'correct', t + ' ← ' + a);
  const no = (t, a) => assert.notEqual(G.compare(de(t), a, true).status, 'correct', t + ' ← ' + a);
  ok('hier: ein Tor schießen', 'ein Tor schießen');
  ok('hier: der Pater (Kirche)', 'der Pater');
  ok('hier: meine Eltern', 'meine Eltern');
  ok('bei + Pers.', 'bei');
  ok('spielen + Instrument', 'spielen');
  ok('Welche/r + Subst.?', 'welcher');
  ok('jdn/etw. + Adj. machen', 'machen');
  ok('da/dort ist + Sg.', 'dort ist');
  ok('Lust haben (auf etw./jmd) / (etw. zu tun)', 'Lust haben');
  ok('Auto(mobil)-', 'Auto-');
  ok('Auto(mobil)-', 'Automobil');
  ok('Schul-', 'Schul');
  ok('nie(mals)', 'niemals');
  ok('das Kilo(-gramm)', 'das Kilogramm');
  ok('elfte(r)', 'elfter');
  ok('Mathe(matik) (Schulfach)', 'Mathematik');
  no('hier: ein Tor schießen', 'hier');
  no('bei + Pers.', 'Pers.');
  no('spielen + Instrument', 'Instrument');
  no('Auto(mobil)-', 'mobil');
  no('nie(mals)', 'mals');
  // Gesamtlauf über alle gedruckten Bedeutungen: jede wörtliche Eingabe ohne „hier:“, Klammer, „+ …“ gilt
  const vdir = require('node:path').join(__dirname, '..', '..', 'grundstock', 'vocabulary');
  if (fs.existsSync(vdir)) {
    let n = 0;
    const bad = [];
    for (const f of fs.readdirSync(vdir).filter(f => f.endsWith('.json')))
      for (const w of JSON.parse(fs.readFileSync(require('node:path').join(vdir, f), 'utf8')).entries || [])
        for (const t of w.translations || []) {
          const i = t.replace(/^hier:\s*/i, '').replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s*\+\s*\S+/g, ' ').replace(/\s+/g, ' ').trim();
          if (!/\p{L}{2}/u.test(i) || /[\/…]/.test(i)) continue;
          n++;
          if (G.compare(w, i, true).status !== 'correct') bad.push(w.target + ': ' + t + ' ← ' + i);
        }
    assert.deepEqual(bad, [], 'abgelehnte gedruckte Bedeutungen');
    assert.ok(n > 2500, 'zu wenige Bedeutungen geprüft: ' + n);
  }
  // FD P3 (Build 9): Schulaufgabe, „il per cento“, un’app, Mi lavo le mani
  if (fs.existsSync(vdir)) {
    const get = (f, t) => JSON.parse(fs.readFileSync(require('node:path').join(vdir, f), 'utf8')).entries.find(e => e.target === t);
    assert.equal(G.compare(get('it-ecco1-u2-approccio.json', 'il compito in classe'), 'die Schulaufgabe', true).status, 'correct');
    assert.equal(G.compare(get('it-ecco2-u4-approccio.json', 'il percento'), 'il per cento').status, 'correct');
    assert.equal(get('it-ecco1-u5-5a.json', 'lavare').example, 'Mi lavo le mani prima di mangiare.');
    assert.match(get('it-ecco3-u1-1b.json', 'l’account').definition, /un’app/);
  }
  console.log('Bedeutungen mit „hier:“, „+“ und Wortteilen passed.');
  // Build 72: Eingeklammertes darf mitgeschrieben oder weggelassen werden
  for (const [soll, ist] of [['(be)zahlen', 'bezahlen'], ['(be)zahlen', 'zahlen'], ['die (Sonnen-)Brille', 'die Sonnenbrille'], ['die (Sonnen-)Brille', 'die Brille']])
    assert.equal(G.compare({ target: 'x', translations: [soll] }, ist, true).status, 'correct', soll + ' ← ' + ist);
}
