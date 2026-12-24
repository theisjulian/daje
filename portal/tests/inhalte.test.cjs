// Runde 10 · Inhalte und Quellen (UEBERGABE-OPUS.md 7k-b10-inhalte): Herkunft der Wortlisten, Prüfstand getrennt von
// den Rechten, Hörquellen, fachliche Korrekturen. Reine Datenprüfung, kein Browser.
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const dist = fs.existsSync('dist/content-contract.js') ? 'dist' : 'docs';
const root = path.resolve(dist, '../..');
const { validatePackage } = require('../' + dist + '/content-contract.js');
const { compare } = require('../' + dist + '/grading.js');
const load = (f, name) => {
  const c = {};
  vm.createContext(c);
  vm.runInContext(fs.readFileSync(path.join(dist, f), 'utf8').replace(/^'use strict';/, '').replace(/^const /gm, 'var ') + `;this.v=${name};`, c);
  return c.v;
};
const stock = load('stock-data.js', 'STOCK_PACKAGES');
const seeds = load('review-data.js', 'LISTENING_REVIEW_SEEDS');
const byId = id => stock.find(x => x.id === id);
let n = 0;
const ok = (cond, msg) => (assert.ok(cond, msg), n++);

// IN-2: Wortlisten nennen das Lehrwerk statt „eigene Wortliste“.
const vocab = stock.filter(x => x.kind === 'vocabulary' && /^it-ecco\d/.test(x.id));
ok(vocab.length === 76, '76 Wortlisten erwartet, gefunden ' + vocab.length);
for (const x of vocab) {
  const vol = x.id[7];
  const s = x.sources[0];
  ok(s.kind === 'external', x.id + ': Quelle muss external sein');
  ok(s.rights === 'needs_review', x.id + ': Rechte offen');
  ok(s.citation.includes('eingeführten Lehrwerk') && !/Ecco|Cornelsen/.test(s.citation) && /Wortauswahl, Reihenfolge, deutsche Entsprechungen/.test(s.citation), x.id + ': Lehrwerk neutral nennen (ohne Namen, Entscheidung der Inhaberin)');
  ok(/Erklärungen und Beispielsätze: eigene Formulierungen/.test(s.citation) && /Anfrage beim Verlag läuft/.test(s.citation), x.id + ': eigener Anteil und Anfrage');
}
ok(!stock.some(x => x.sources.some(s => s.kind === 'own' && /^Wortschatz .* · daje$/.test(s.citation))), 'keine „Wortschatz … · daje“-Angabe mehr');
// Quellenseite: kein „eigene Formulierungen“ für Wortauswahl, KI-Hinweis, Hörquellen
const app = fs.readFileSync(path.join(dist, 'app.js'), 'utf8');
ok(!app.includes('Erklärungen, Beispielsätze und Übungen sind eigene Formulierungen für daje.'), 'alter Satz der Quellenseite entfernt');
ok(app.includes('Wortauswahl, Reihenfolge und deutsche Entsprechungen folgen dem Vokabelverzeichnis des eingeführten Lehrwerks') && !/Cornelsen/.test(app), 'Quellenseite: Lehrwerk neutral, ohne Namen');
ok(app.includes('mit KI-Unterstützung entworfen'), 'Quellenseite: KI-Hinweis');
ok(app.includes('Mitschriften zeigen wir nur bei freien Rechten.'), 'Quellenseite: Hörquellen');

// IN-5/IN-3: Prüfstand getrennt von den Rechten.
const good = JSON.parse(JSON.stringify(seeds[0]));
ok(validatePackage(good).value.reviewStatus === 'unchecked', 'Vertrag übernimmt reviewStatus');
good.reviewStatus = 'vielleicht';
ok(!validatePackage(good).ok, 'Vertrag weist unbekannten reviewStatus ab');
ok(seeds.length === 9 && seeds.every(x => x.reviewStatus === 'unchecked'), 'alle 9 A2-Hörübungen als „unchecked“ markiert');
ok(seeds.every(x => x.sources.every(s => s.citation !== 'Video auf YouTube')), 'keine nackte Angabe „Video auf YouTube“');
// IN-6: eigene Hörpakete ohne Kanal/Titel nicht „cleared“
for (const id of ['eigen-roma-monumenti-e-luoghi-fa-4c9x', 'eigen-interview-with-a-101-year--k5lj']) {
  const x = byId(id);
  ok(x && x.sources[0].rights === 'needs_review', id + ': Rechte offen, solange Kanal/Titel fehlen');
  ok(/Kanal und Originaltitel noch nicht ermittelt/.test(x.sources[0].citation), id + ': ehrliche Angabe');
}
ok(!stock.some(x => x.sources.some(s => s.kind === 'external' && s.rights === 'cleared' && !s.url && !/\b[a-z0-9-]+\.(?:[a-z0-9-]+\.)*[a-z]{2,}\b/i.test(s.citation))), 'keine fremde Quelle „cleared“ ohne Fundstelle');

// IN-7: eindeutige Bedeutungs-Items
const q = (id, qid) => byId(id).questions.find(z => z.id === qid);
ok(!/Chi vede Marco\?/.test(q('g-ecco1-posizione-pronomi-l1', 'q8').prompt), 'posizione-pronomi-l1 q8 eindeutig');
ok(/Chi è «la»/.test(q('g-ecco1-posizione-pronomi-l1', 'q8').prompt), 'posizione-pronomi-l1 q8 fragt nach „la“');
for (const id of ['g-ecco2-chi-relativo-l3', 'g-it11-si-m3'])
  ok(!JSON.stringify(byId(id)).includes('persona precisa'), id + ': Distraktor „persona precisa“ ersetzt');
ok(!JSON.stringify(byId('g-ecco1-negazione-doppia-l3')).includes('Il cortile era vuoto'), 'negazione-doppia-l3: Folgerung ersetzt');

// IN-9: l’ vor Vokal in getippten Lücken
const gap = (id, gid) => byId(id).questions.flatMap(z => z.gaps || []).find(g => g.id === gid);
for (const [id, gid] of [['g-ecco1-posizione-pronomi-s2', 'g8'], ['g-ecco2-pronomi-testo-m1', 'g1'], ['g-daje-202-142', 'g2'], ['g-daje-b1b2-012', 'g5']])
  ok(gap(id, gid).acceptedAnswers.some(a => /^l’$/i.test(a)), id + ' ' + gid + ': l’ angenommen');

// IN-10: Dislokation mit gli/le als gesprochen markiert
ok(/soprattutto nel parlato/.test(byId('g-ecco2-messa-rilievo-l1').grammar.rule), 'messa-rilievo: „parlato“ im Merkkasten');
ok(/tipico del parlato/.test(byId('g-it11-focalizzazione-s1').grammar.rule), 'focalizzazione: „parlato“ im Merkkasten');

// IN-11/IN-13: Themen passend, Musterlösung einheitlich, Handlung stimmig
ok(byId('g-daje-b1b2-198').grammar.topic === 'it12-grammatica', 'b1b2-198 umgehängt');
ok(byId('g-daje-b1b2-181').grammar.topic === 'it11-ripasso-pronomi' && byId('g-daje-b1b2-140').grammar.topic === 'it11-ripasso-pronomi', 'b1b2-181/140 umgehängt (Build 14: Thema nach Phänomen)');
// Build 16 (F16-11): q2a/q2b fragten nach Konditionalformen, die im Lesetext nicht vorkommen – entfernt
ok(!q('g-daje-b1b2-198', 'q2b') && byId('g-daje-b1b2-198').questions.every(z => !/condizionale passato/.test(z.prompt || '')), 'b1b2-198 nur Formen aus dem Text');
ok(/tolse i fogli dalla parete/.test(JSON.stringify(byId('g-daje-b1b2-153'))), 'b1b2-153 Handlung stimmig');

// IN-12, FD-10: Bedeutungen
const entry = (id, t) => byId(id).entries.find(e => e.target === t);
const tr = (id, t) => entry(id, t).translations;
ok(!tr('it-ecco2-u2-2a', 'la sospensione').includes('der Schulverweis'), 'sospensione ohne Schulverweis');
ok(compare(entry('it-ecco2-u2-2a', 'la sospensione'), 'der Ausschluss vom Unterricht', true).status === 'correct', 'sospensione: Ausschluss vom Unterricht richtig');
ok(tr('it-ecco3-u4-approccio', 'la patria').includes('das Vaterland') && !tr('it-ecco3-u4-approccio', 'la patria').some(t => /Sitz/.test(t)), 'patria');
ok(compare(entry('it-ecco3-u1-1b', 'la fama'), 'Ruhm', true).status === 'correct', 'fama: Ruhm richtig');
ok(['der Betrag', 'die Summe'].every(t => tr('it-ecco3-u1-approccio', 'la cifra').includes(t)), 'cifra: Betrag, Summe');
ok(!tr('it-ecco1-u5-5a', 'lavare').some(t => /spritzen/.test(t)), 'lavare ohne „nass spritzen“');
ok(entry('it-ecco2-u2-2a', 'confrontare').example === 'Il giudice confronta i due testimoni.', 'confrontare: Beispiel');

// Entwurf der Verlagsanfrage ohne persönliche Daten
const brief = fs.readFileSync(path.join(root, 'uebergabe/VERLAG-ANFRAGE.md'), 'utf8');
ok(brief.includes('[Name]') && brief.includes('[E-Mail]'), 'Platzhalter in der Anfrage');
ok(!/@[a-z0-9-]+\.[a-z]/i.test(brief) && !/julian|theisapps/i.test(brief), 'keine persönlichen Daten in der Anfrage');

console.log('inhalte.test: ' + n + ' Prüfungen bestanden');
