// Build 43 · Vorbereitung (UEBERGABE-OPUS.md 7k-b43-vorbereitung): Daten und Regeln ohne Browser.
//  1. Suchliste (suche.js): jeder Anfang trifft ein Thema bzw. einen Titel, kein Begriff steht doppelt.
//  2. Klasse, Lernjahr und Lektion werden aus der Eingabe herausgelesen.
//  3. Wortschatztest (docs.js): keine Spalte verrät die Lösung – über alle Wörter des Grundstocks.
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const dist = path.join(__dirname, '..', fs.existsSync(path.join(__dirname, '..', 'dist')) ? 'dist' : 'docs');
const lies = f => fs.readFileSync(path.join(dist, f), 'utf8');
let n = 0;
const ok = (cond, msg) => (assert.ok(cond, msg), n++);
const eq = (a, b, msg) => (assert.deepEqual(JSON.parse(JSON.stringify(a)), b, msg), n++);

const c = { document: { addEventListener() {}, documentElement: { dataset: {} } }, window: {}, setTimeout, render() {}, nav() {} };
vm.createContext(c);
vm.runInContext(lies('stock-data.js').replace(/^'use strict';/, '').replace(/^const /gm, 'var ') + ';this.stock=STOCK_PACKAGES;', c);
vm.runInContext([lies('listening-data.js'), lies('review-data.js')].join('\n').replace(/^'use strict';/gm, '').replace(/^const /gm, 'var ') + ';this.hoer=[...LISTENING_SEEDS, ...LISTENING_REVIEW_SEEDS];', c);
vm.runInContext(lies('suche.js').replace('const dajeSuche', 'var dajeSuche') + ';this.S=dajeSuche;', c);
const { S, stock, hoer } = c;

/* ---------- 1 · Suchliste ---------- */
const worte = s => ' ' + S.norm(s).split(/[^\p{L}\p{N}]+/u).filter(w => w && w !== 'e').join(' ') + ' ';
const gram = stock.filter(x => x.kind === 'grammar' && x.grammar?.origin !== 'original');
const themen = [...new Set(gram.map(x => worte(x.grammar.topicTitle)))];
const alles = [...stock, ...hoer].map(x => worte([x.title, x.grammar?.topicTitle, x.catalog?.textbook?.unit, x.catalog?.textbook?.section].join(' ')));
for (const [de, it] of S.GRAMMATIK)
  for (const f of it) ok(themen.some(t => t.includes(' ' + worte(f).trim())), `Suchliste „${de[0]}“: „${f}“ trifft kein Thema`);
for (const [de, it] of S.THEMEN)
  for (const f of it) ok(alles.some(t => t.includes(' ' + f + ' ')), `Sachthema „${de[0]}“: „${f}“ kommt nirgends vor`);
for (const liste of [S.GRAMMATIK, S.THEMEN]) {
  const keys = liste.flatMap(e => e[0].map(k => S.norm(k)));
  eq(keys.filter((k, i) => keys.indexOf(k) !== i), [], 'Begriff doppelt');
}

/* ---------- 2 · Klasse, Lernjahr, Lektion ---------- */
for (const [q, jahre, rest] of [
  ['Kl. 9', [2], ''], ['Klasse 9', [2], ''], ['9. Klasse', [2], ''], ['Klasse 9b', [2], ''], ['Jgst. 10', [3], ''], ['Jahrgangsstufe 11', [4], ''],
  ['2. Lernjahr', [2], ''], ['Lernjahr 2', [2], ''], ['zweites Lernjahr', [2], ''], ['Secondo anno', [2], ''], ['Kl. 12/13', [5, 6], ''], ['Oberstufe', [4, 5, 6], ''],
  ['Perfekt Kl. 9', [2], 'perfekt'], ['9. Klasse Pronomen', [2], 'pronomen'], ['Klasse 5', [-1], ''], ['passato prossimo', null, 'passato prossimo']
]) {
  const z = S.zerlegen(q);
  eq([z.jahre, z.rest], [jahre, rest], q);
}
eq(S.zerlegen('passato prossimo 9').wunsch, 2, 'Zahl am Ende bevorzugt die Klasse');
eq(S.zerlegen('Lektion 3').lektion, 3);
eq(S.zerlegen('3. Lektion').lektion, 3);

/* ---------- 3 · Test verrät nie die Lösung ---------- */
{
  const src = lies('docs.js');
  const teil = src.slice(src.indexOf('const DOC_TEST_COLS'), src.indexOf('/* Build 33 · Druck (WP9): Wortliste'));
  ok(teil.length > 500, 'docCell nicht gefunden');
  const d = { esc: s => String(s) };
  vm.createContext(d);
  vm.runInContext(teil.replace('const DOC_TEST_COLS', 'var DOC_TEST_COLS') + ';this.zelle=docCell;', d);
  eq([...d.DOC_TEST_COLS['test-de']].filter(k => ['example', 'ipa', 'synonyms', 'family', 'usage', 'contrast', 'related'].includes(k)), [], 'Test Italienisch: verratende Spalte erlaubt');
  eq([...d.DOC_TEST_COLS['test-it']].filter(k => ['usage', 'contrast', 'related', 'de'].includes(k)), [], 'Test Deutsch: verratende Spalte erlaubt');
  const text = h => h.replace(/<[^>]+>/g, '');
  const tok = s => S.norm(s).match(/\p{L}+/gu) || [];
  const klein = new Set('il lo la gli le un una uno di da in con su per che non si mi ti ci vi ne ed al del der die das den dem des ein eine sich und oder etwas jemand'.split(' '));
  let k = 0;
  for (const x of stock.filter(x => x.kind === 'vocabulary'))
    for (const w of x.entries) {
      k++;
      assert.equal(d.zelle(w, 'target', 'test-de'), '<td class="blank"></td>');
      assert.equal(d.zelle(w, 'de', 'test-it'), '<td class="blank"></td>');
      const ziel = tok(w.target).filter(t => t.length > 1 && !klein.has(t));
      const erkl = tok(text(d.zelle(w, 'definition', 'test-de')));
      const v = ziel.find(t => erkl.includes(t));
      assert.ok(!v, `${x.id}/${w.target}: Erklärung enthält „${v}“`);
      const de = tok(w.translations.join(' ')).filter(t => t.length > 3 && !klein.has(t) && !tok(w.target).includes(t));
      for (const s of ['definition', 'example', 'synonyms', 'antonyms', 'family']) {
        const da = tok(text(d.zelle(w, s, 'test-it')));
        const u = de.find(t => da.includes(t));
        assert.ok(!u, `${x.id}/${w.target}: ${s} enthält „${u}“`);
      }
      // Lösungsblatt: dieselbe Zelle, ausgefüllt
      assert.ok(text(d.zelle(w, 'target', 'test-de', true)) === w.target && text(d.zelle(w, 'de', 'test-it', true)) === w.translations.join(' / '));
    }
  ok(k > 2000, 'zu wenige Wörter geprüft: ' + k);
}
console.log(`Vorbereitung (Build 43): ${n} Prüfungen bestanden.`);
