// Build 28 · Hotfix nach der Nachprüfung (R28-02/03 Satzergänzung, R28-06 Varianten, R28-01 Listenform-Regel).
// Reine Datenprüfung am gebündelten Grundstock (stock-data.js) und am Importvertrag; kein Browser.
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const dist = fs.existsSync('dist/content-contract.js') ? 'dist' : 'docs';
const { completionCheck, scoreAnswer, normAnswer } = require('../' + dist + '/content-contract.js');
const c = {};
vm.createContext(c);
vm.runInContext(
  fs
    .readFileSync(path.join(dist, 'stock-data.js'), 'utf8')
    .replace(/^'use strict';/, '')
    .replace(/^const /gm, 'var ') + ';this.v=STOCK_PACKAGES;',
  c
);
const stock = c.v;
const byId = id => {
  const x = stock.find(p => p.id === id);
  assert.ok(x, 'Paket fehlt: ' + id);
  return x;
};
let n = 0;
const ok = (cond, msg) => (assert.ok(cond, msg), n++);
const strip = s =>
  String(s || '')
    .trim()
    .replace(/[.!?]+$/, '');

// R28-02 · lange richtige Sätze: Mustersatz + „ insieme ai suoi amici di scuola.“ (Skript der Nachprüfung, np/sc3.cjs)
{
  // Deckel bis Build 27 (nur zum Zählen der früher abgelehnten Fälle)
  const capAlt = it => {
    const keyLen = Math.max(0, ...it.acceptedAnswers.map(a => normAnswer(a).length));
    const stem = normAnswer(
      String(it.start || '')
        .split(/[→–=?]/)
        .pop()
        .replace(/\([^)]*\)/g, ' ')
        .replace(/…|\.\.\./g, ' ')
    ).length;
    return Math.max(
      2 * keyLen + 25,
      normAnswer(it.modelAnswer || '').length + 25,
      stem + keyLen + 25
    );
  };
  let frueher = 0;
  const falsch = [];
  for (const p of stock)
    for (const q of p.questions || [])
      if (q.type === 'sentence_completion' && p.language === 'it')
        for (const it of q.items) {
          if (
            !it.modelAnswer ||
            /\s\/\s/.test(it.modelAnswer) ||
            !completionCheck(it, it.modelAnswer, q).ok
          )
            continue;
          const g = strip(it.modelAnswer) + ' insieme ai suoi amici di scuola.';
          const r = completionCheck(it, g, q);
          if (r.reject) continue; // verbotenes Wort („i suoi“ in Pronomen-Aufgaben) – eigene, gewollte Regel
          if (normAnswer(g).length > capAlt(it)) frueher++;
          if (!r.ok) falsch.push(p.id + ' ' + it.id + ' „' + g + '“');
        }
  ok(frueher >= 540, 'R28-02: früher abgelehnte lange Sätze gefunden (' + frueher + ')');
  assert.deepEqual(
    falsch.slice(0, 8),
    [],
    'R28-02: lange richtige Sätze zählen (' + falsch.length + ' falsch)'
  );
  n++;
  // Beispiele aus dem Befund
  const bsp = [
    ['g-ecco1-a-in-m3', 's1', 'Luca abita a Torino, una città nel nord Italia.'],
    ['g-ecco1-a-in-m3', 's1', 'Luca abita a Torino con la sua famiglia e il suo cane.'],
    ['g-ecco1-a-in-m3', 's6', 'Oggi studio in biblioteca perché a casa c’è troppo rumore.'],
    ['g-ecco1-are-presente-m2', 's1', 'Sì, abito a Torino con i miei genitori e mia sorella.'],
    ['g-ecco1-are-presente-m2', 's2', 'Sì, parlo un po’ francese perché mia madre è di Parigi.'],
    ['g-ecco3-ci-ne-ripasso-s3', 's1', 'Sì, glieli ho dati, almeno secondo quanto ho capito io.']
  ];
  for (const [id, sid, g] of bsp) {
    const q = byId(id).questions.find(
      x => x.type === 'sentence_completion' && x.items.some(i => i.id === sid)
    );
    const it = q.items.find(i => i.id === sid);
    ok(completionCheck(it, g, q).ok, `R28-02: ${id} ${sid} „${g}“ zählt`);
  }
  // Aufzählung bleibt falsch – auch wenn lang
  const q = byId('g-ecco1-a-in-m3').questions[0],
    it = q.items.find(i => i.id === 's1');
  for (const g of [
    'Luca abita a Torino con la sua famiglia e il suo cane / in Torino',
    'in Torino / a Torino',
    'a Torino; in Torino, con la sua famiglia e con il suo cane'
  ])
    ok(!completionCheck(it, g, q).ok, 'R28-02: Aufzählung „' + g + '“ zählt weiterhin nicht');
}

// R28-03 · englisch „or“ in Wendungen ist kein Trenner
{
  const p = byId('eigen-interview-with-a-101-year--k5lj');
  const q = p.questions.find(x => x.type === 'sentence_completion');
  let tried = 0;
  for (const it of q.items) {
    const base = strip(it.modelAnswer || it.acceptedAnswers[0]);
    for (const g of [base + ', more or less.', base + ' or so.']) {
      tried++;
      ok(completionCheck(it, g, q).ok, 'R28-03: „' + g + '“ zählt');
    }
    // mit Gegenkandidat (Lösung eines anderen Satzes) bleibt „or“ eine Aufzählung
    const sib = q.items.find(o => o !== it);
    if (sib)
      ok(
        !completionCheck(it, it.acceptedAnswers[0] + ' or ' + sib.acceptedAnswers[0], q).ok,
        'R28-03: „Lösung or Gegenkandidat“ zählt nicht (' + it.id + ')'
      );
  }
  ok(tried >= 2, 'R28-03: Sätze geprüft');
}

// R28-06 · Varianten in den F26-11-Lückensätzen
{
  const q21 = byId('g-daje-b1b2-021').questions.find(x => x.id === 'q2');
  for (const v of ['dei', 'tra i', 'fra i'])
    ok(scoreAnswer(q21, JSON.stringify({ g9: v })).units.g9 === true, 'R28-06: 021 g9 „' + v + '“');
  const q112 = byId('g-daje-202-112').questions.find(x => x.id === 'q2');
  for (const v of ['all’', "all'", 'all’ingresso', "all'ingresso"])
    ok(
      scoreAnswer(q112, JSON.stringify({ g4: v })).units.g4 === true,
      'R28-06: 112 g4 „' + v + '“'
    );
}

// R28-01 · Regel für die Listenform (views.js gapListe): jede Zeile genau eine Lücke, danach nur Satzzeichen
{
  const src = fs.readFileSync(path.join(dist, 'views.js'), 'utf8');
  const m = /function gapListe\(text\) \{[\s\S]*?\n\}/.exec(src);
  ok(!!m, 'gapListe in views.js gefunden');
  const gapListe = new Function(m[0] + '; return gapListe;')();
  const liste = [],
    frei = [];
  for (const p of stock)
    for (const q of p.questions || [])
      if (q.type === 'gap_fill') (gapListe(q.text) ? liste : frei).push(p.id);
  ok(
    liste.length >= 70 && liste.length <= 85,
    'R28-01: Listen-Aufgaben ' + liste.length + ' (vorher 94)'
  );
  for (const id of [
    'g-ecco1-aggettivi-m1',
    'g-ecco1-aggettivi-s3',
    'g-ecco1-colori-m1',
    'g-ecco1-colori-s2',
    'g-ecco1-data-s3',
    'g-ecco1-posizione-pronomi-m2',
    'g-ecco1-pronomi-indiretti-2-m2',
    'g-ecco1-superlativo-issimo-m1',
    'g-ecco1-superlativo-issimo-s2',
    'g-ecco2-avverbi-formazione-s2',
    'g-ecco2-date-storiche-m1',
    'g-ecco2-possessivi-pronomi-m1',
    'g-ecco2-superlativo-assoluto-m1',
    'g-ecco2-superlativo-assoluto-s2',
    'g-it12-modi-frase-m1'
  ])
    ok(!liste.includes(id), 'R28-01: ' + id + ' ist Fließtext');
  ok(
    !gapListe('a [[g1]] b [[g2]].\nc [[g3]].\nd [[g4]].') &&
      !gapListe('a [[g1]] b.\nc [[g2]].\nd [[g3]].') &&
      gapListe('a → [[g1]]\nb → [[g2]].\nc → [[g3]]'),
    'R28-01: Regel an Beispielen'
  );
}
console.log(`ok   hotfix28: ${n} Prüfungen bestanden`);
