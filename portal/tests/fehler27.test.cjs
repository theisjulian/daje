// Build 27 · Fehler aus der QA-Runde 26 (F26-02 Satzergänzung „mehrere Lösungen“, F26-11 Lückensätze als Lücken).
// Reine Datenprüfung am gebündelten Grundstock (stock-data.js) und am Importvertrag; kein Browser.
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const dist = fs.existsSync('dist/content-contract.js') ? 'dist' : 'docs';
const { completionCheck, scoreAnswer } = require('../' + dist + '/content-contract.js');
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
const sc = [];
for (const p of stock) for (const q of p.questions || []) if (q.type === 'sentence_completion') sc.push([p, q]);
const check = (p, q, it, g) => completionCheck(it, g, q);
const before = r => r.key && !r.reject && !r.missing; // Bewertung bis Build 26

// F26-02 · Fall aus dem Befund: g-ecco1-a-in-m3 s1 „Dove abita Luca? (Torino)“
{
  const p = byId('g-ecco1-a-in-m3'), q = p.questions[0], it = q.items.find(i => i.id === 's1');
  for (const g of ['in Torino / a Torino', 'a Torino / in Torino', 'a Torino o in Torino', 'in Torino, a Torino', 'a Torino oder in Torino', 'a Torino bzw. in Torino', 'a Torino | in Torino'])
    ok(!check(p, q, it, g).ok && check(p, q, it, g).stuffed, 'F26-02: „' + g + '“ zählt nicht');
  for (const g of ['a Torino', 'Abita a Torino.', 'Luca abita a Torino', 'Luca abita a Torino, in Piemonte', 'A Torino!'])
    ok(check(p, q, it, g).ok, 'F26-02: „' + g + '“ bleibt richtig');
  // Teilpunkte: die Aufzählung bringt für den Satz keinen Punkt
  ok(scoreAnswer(q, JSON.stringify({ s1: 'in Torino / a Torino' })).units.s1 === false, 'F26-02: scoreAnswer gibt keinen Punkt');
  ok(scoreAnswer(q, JSON.stringify({ s1: 'a Torino' })).units.s1 === true, 'F26-02: scoreAnswer: richtige Antwort zählt');
  // Längendeckel mit Hinweis – seit Build 28 (R28-02) nur zusammen mit einem Trenner; Länge allein lehnt nie ab
  const lang = 'a Torino ' + 'e poi tante altre parole senza senso '.repeat(3);
  ok(check(p, q, it, lang).ok, 'R28-02: lang, aber ohne Trenner → bleibt richtig');
  const langT = lang + '; in Piemonte';
  ok(!check(p, q, it, langT).ok && check(p, q, it, langT).tooLong, 'F26-02: viel zu lang mit Trenner → nicht automatisch richtig');
}
// Kontrast mit „non“ bleibt richtig (g-ecco1-non-m3), Mustersatz mit Varianten „A. / B.“ ebenso
{
  const p = byId('g-ecco1-non-m3'), q = p.questions[0];
  for (const it of q.items) ok(check(p, q, it, it.acceptedAnswers[0]).ok && check(p, q, it, it.modelAnswer).ok, 'F26-02: non-m3 ' + it.id + ' Kontrast bleibt richtig');
  const r = byId('g-it11-riflessivi-m2').questions.find(x => x.type === 'sentence_completion');
  for (const it of r.items) ok(completionCheck(it, it.modelAnswer, r).ok, 'F26-02: Mustersatz mit „/“ bleibt richtig (' + it.id + ')');
}
// Alle Satzergänzungen: Lösungen, Mustersätze und Satzanfang + Lösung bleiben richtig (wenn sie es vorher waren)
{
  let legit = 0;
  const broken = [];
  for (const [p, q] of sc)
    for (const it of q.items) {
      const stem = String(it.start).split(/[→–=?]/).pop().replace(/\([^)]*\)/g, ' ').replace(/[()]/g, ' ').replace(/…|\.\.\./g, ' ').replace(/\s+/g, ' ').trim();
      // ohne Hinweis-Klammern „(alta / Giulia)“: die schreibt niemand ab
      const L = [...it.acceptedAnswers, it.modelAnswer, /\//.test(stem) ? null : (stem + ' ' + it.acceptedAnswers[0]).trim()].filter(Boolean);
      for (const g of L) {
        const r = check(p, q, it, g);
        if (!before(r)) continue;
        legit++;
        if (!r.ok) broken.push(p.id + ' ' + it.id + ' „' + g + '“');
      }
    }
  ok(legit > 4000, 'F26-02: genug richtige Antworten geprüft (' + legit + ')');
  assert.deepEqual(broken, [], 'F26-02: richtige Antworten werden nicht mehr gezählt');
  n++;
}
// Aufzählungen über alle Pakete aus dem Befund (174, Liste qa/ids-sc-stuffing.txt)
{
  const ids = fs.readFileSync(path.join(__dirname, 'fixtures', 'sc-stuffing-ids.txt'), 'utf8').split(/\s+/).filter(Boolean);
  ok(ids.length >= 170, 'Liste der Befund-Pakete vollständig');
  const leaks = [];
  let tried = 0;
  for (const id of ids) {
    const p = byId(id);
    for (const q of p.questions.filter(x => x.type === 'sentence_completion')) {
      const all = q.items.map(i => i.acceptedAnswers[0]);
      for (const it of q.items) {
        const k = it.acceptedAnswers[0];
        // Nachbar-Lösung, die für diesen Satz nicht auch richtig ist (sonst stünden zwei richtige Lösungen da)
        const sib = q.items.filter(o => o !== it).map(o => o.acceptedAnswers[0]).find(s => !it.acceptedAnswers.some(a => a.toLowerCase() === s.toLowerCase()));
        const cases = [all.join(' / '), all.join(', '), all.join(' oder ')];
        if (sib) cases.push(k + ' / ' + sib, sib + ' / ' + k, k + ' oder ' + sib);
        for (const g of cases) {
          if (!before(check(p, q, it, g))) continue;
          tried++;
          if (check(p, q, it, g).ok) leaks.push(id + ' ' + it.id + ' „' + g + '“');
        }
      }
    }
  }
  ok(tried > 3000, 'F26-02: Aufzählungen geprüft (' + tried + ')');
  assert.deepEqual(leaks.slice(0, 10), [], 'F26-02: Aufzählung mit / oder „oder“ bringt keinen Punkt (' + leaks.length + ')');
  n++;
  // Gegenkandidat mit „o“ bzw. Komma (gleiche Lösung, ein Wort anders): Stichprobe aller Pakete, höchstens vereinzelt offen
  let mp = 0, mpLeak = 0;
  for (const [p, q] of sc)
    for (const it of q.items) {
      const k = it.acceptedAnswers[0], w = k.split(' ');
      const sw = q.items.filter(o => o !== it).map(o => o.acceptedAnswers[0].split(' ')[0]).find(x => x.toLowerCase() !== w[0].toLowerCase() && x.toLowerCase() !== 'non');
      if (w.length < 2 || !sw) continue;
      const g = k + ' o ' + [sw, ...w.slice(1)].join(' ');
      if (!before(check(p, q, it, g))) continue;
      mp++;
      if (check(p, q, it, g).ok) mpLeak++;
    }
  ok(mp > 500 && mpLeak / mp < 0.02, `F26-02: „Lösung o Gegenkandidat“ zählt nicht (${mp - mpLeak}/${mp} abgelehnt)`);
}

// F26-11 · Geschlossene Lückensätze sind jetzt Lücken (IDs gleich, Schlüssel aus der früheren Musterlösung)
{
  const q = byId('g-daje-202-112').questions.find(x => x.id === 'q2');
  ok(q.type === 'gap_fill' && q.gaps.length === 6, 'F26-11: 202-112 q2 als Lückentext');
  const full = scoreAnswer(q, JSON.stringify({ g1: 'in', g2: 'nello', g3: 'dal', g4: "all'", g5: 'nel', g6: 'della' }));
  ok(full.got === full.max && full.max === 6, 'F26-11: 202-112 Musterlösung volle Punkte');
  ok(scoreAnswer(q, JSON.stringify({ g5: 'sul' })).units.g5, 'F26-11: „Scrivo le domande sul quaderno“ zählt auch');
  const q21 = byId('g-daje-b1b2-021').questions.find(x => x.id === 'q2');
  ok(q21.type === 'gap_fill' && q21.gaps.length === 9, 'F26-11: b1b2-021 q2 als Lückentext');
  const r21 = scoreAnswer(q21, JSON.stringify({ g1: 'lunghissimo', g2: 'intensissima', g3: 'tranquillissime', g4: 'utilissime', g5: 'relativo', g6: 'assoluto', g7: 'relativo', g8: 'della', g9: 'dei' }));
  ok(r21.got === 9, 'F26-11: b1b2-021 Musterlösung volle Punkte');
  for (const id of ['g-daje-202-200', 'g-daje-b1b2-031']) {
    const q2 = byId(id).questions.find(x => x.id === 'q2');
    ok(q2.type === 'gap_fill' && !/__/.test(q2.text) && !/→ \[\[g/.test(q2.text), 'F26-11: ' + id + ' Lücke steht im Satz (kein „__ … → ___“)');
  }
  for (const id of ['g-daje-202-112', 'g-daje-202-200', 'g-daje-b1b2-021', 'g-daje-b1b2-031']) ok(byId(id).reviewStatus === 'unchecked', 'F26-11: ' + id + ' als ungeprüft markiert');
}
console.log(`ok   fehler27: ${n} Prüfungen bestanden`);
