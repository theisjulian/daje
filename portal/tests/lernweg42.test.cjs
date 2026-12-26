'use strict';
/* Build 42 · Lernweg (UEBERGABE-OPUS.md 7k-b42-lernweg): Wertung im Wortschatz über ALLE Einträge des Grundstocks,
   Bedeutungen mit Komma, Geschlecht bei l’, Hinweise, Namenskollisionen zwischen den global geladenen Skripten. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const DIST = path.join(__dirname, '..', 'dist');
const G = require(path.join(DIST, 'grading.js'));
const lies = f => fs.readFileSync(path.join(DIST, f), 'utf8');
const zusammen = files => {
  const c = vm.createContext({});
  vm.runInContext(files.map(f => lies(f).replace(/^['"]use strict['"];?/m, '').replace(/^const /gm, 'var ')).join('\n'), c);
  return c;
};
let n = 0;
const ok = (x, m) => (n++, assert.ok(x, m));

/* ---------- Alle Einträge: Grundstock, Wörter der Hörübungen, eingebauter Wortschatz ---------- */
const STOCK = zusammen(['stock-data.js']).STOCK_PACKAGES;
const HOEREN = zusammen(['listening-data.js']).LISTENING_SEEDS;
const DATA = zusammen(['data.js']);
const alle = [
  ...STOCK.filter(p => p.kind === 'vocabulary').flatMap(p => p.entries.map(e => ({ ...e, language: p.language || 'it', wo: p.id + '-' + e.id }))),
  ...HOEREN.flatMap(p => (p.vocabulary || []).map(e => ({ ...e, language: p.language, wo: p.id + '-' + e.id }))),
  ...(DATA.WORDS || []).map(e => ({ ...e, language: 'it', wo: 'WORDS ' + e.id }))
];
ok(alle.length > 2700, 'Wortschatz geladen: ' + alle.length);

/* ---------- 1. Richtige Antworten: jede angezeigte Lösung und jede einzelne Bedeutung ---------- */
const richtig = (w, eingabe, rev, was) => {
  const r = G.compare(w, eingabe, rev);
  ok(r.status === 'correct', `${was}: ${w.wo} „${w.target}“ [${w.translations.join(' | ')}] ← „${eingabe}“ → ${JSON.stringify(r)}`);
};
for (const w of alle) {
  const T = w.translations,
    U = [...T].reverse();
  for (const t of T) richtig(w, t, true, 'einzelne Bedeutung');
  for (const s of [' / ', '/', ', ', ',', '; ', ' oder ']) {
    richtig(w, T.join(s), true, 'alle Bedeutungen');
    richtig(w, U.join(s), true, 'andere Reihenfolge');
  }
  richtig(w, w.target, false, 'italienische Anzeige');
  richtig(w, w.target.replace(/’/g, "'"), false, 'gerades Apostroph');
}

/* ---------- 2. Falsches bleibt falsch ---------- */
let gemischt = 0;
const hat = (w, t) => G.compare(w, t, true).status !== 'wrong';
for (let i = 0; i < alle.length; i++) {
  const w = alle[i],
    a = alle[(i + 503) % alle.length].translations[0],
    b = alle[(i + 997) % alle.length].translations[0];
  if (w.language !== 'it' || hat(w, a) || hat(w, b) || a === b || /[,;/]| oder /.test(a + b)) continue;
  gemischt++;
  const g = w.translations[0];
  ok(G.compare(w, `${a}, ${b}`, true).status === 'wrong', `zwei falsche: ${w.wo} ← ${a}, ${b}`);
  ok(G.compare(w, `${g}, ${a}, ${b}`, true).status !== 'correct', `eine richtig, zwei falsch: ${w.wo} ← ${g}, ${a}, ${b}`);
  const m = G.compare(w, `${g}, ${a}`, true);
  ok(m.status !== 'correct', `eine richtig, eine falsch darf nicht „Richtig“ sein: ${w.wo} ← ${g}, ${a}`);
  ok(G.compare(w, alle[(i + 503) % alle.length].target).status !== 'correct' || alle[(i + 503) % alle.length].target === w.target, `falsches Wort: ${w.wo}`);
}
ok(gemischt > 1500, 'genug Gegenproben: ' + gemischt);

/* ---------- 3. Mehrere Angaben: die Regel im Einzelnen ---------- */
const terra = { target: 'per terra', translations: ['auf dem Boden', 'auf der Erde'], language: 'it' };
const art = (w, x, rev = true) => {
  const r = G.compare(w, x, rev);
  return r.status + ':' + r.kind;
};
for (const [x, soll] of [
  ['auf dem Boden, auf der Erde', 'correct:exact'],
  ['auf der Erde oder auf dem Boden', 'correct:exact'],
  ['auf dem Boden,', 'correct:exact'],
  ['auf dem Boden, im Himmel', 'hint:mixed'],
  ['auf dem Boden, im Himmel, der Hund', 'wrong:unknown'],
  ['im Himmel, der Hund', 'wrong:unknown'],
  ['auf dem Boden, auf der Erd', 'hint:typo'],
  [',', 'wrong:unknown'],
  ['', 'wrong:unknown']
])
  assert.equal(art(terra, x), soll, x), n++;
ok(G.hint(terra, 'mixed', true, 1, G.compare(terra, 'auf dem Boden, im Himmel', true)).includes('„im Himmel“'), 'Hinweis nennt den falschen Teil');
assert.equal(art({ target: 'tra/fra', translations: ['zwischen'], language: 'it' }, 'tra, fra', false), 'correct:exact');
assert.equal(art({ target: 'tra/fra', translations: ['zwischen'], language: 'it' }, 'tra, con', false), 'hint:mixed');

/* ---------- 4. Bedeutungen mit Komma sind aufgeteilt; Kennungen (Lernstand) unverändert ---------- */
const TAGE = [['001', 'il lunedì', 'der Montag', 'montags'], ['007', 'la domenica', 'der Sonntag', 'sonntags']];
const GIORNI = STOCK.find(p => p.kind === 'vocabulary' && p.entries.some(e => e.target === 'il lunedì'));
for (const [, ziel, ...tr] of TAGE) {
  const e = GIORNI.entries.find(e => e.target === ziel);
  assert.deepEqual([...e.translations], tr), n++;
}
assert.deepEqual(GIORNI.entries.filter(e => /^aa-giorni-00[1-7]$/.test(e.id)).length, 7, 'Kennungen der Wochentage unverändert');
ok(STOCK.some(p => p.entries?.some(e => e.id === 'u1-1a-002' && e.target === 'a' && e.translations.join() === 'in,an,bei')), 'a = in, an, bei (Kennung unverändert)');
ok(STOCK.some(p => p.entries?.some(e => e.id === 'u3-3a-043' && e.target === 'distribuire' && e.translations.join() === 'austeilen,verteilen')), 'distribuire');

// Kein weiterer Eintrag versteckt mehrere Bedeutungen hinter einem Komma (Sätze und Nebensätze ausgenommen)
for (const w of alle.filter(w => w.language === 'it'))
  for (const t of w.translations) {
    const s = t.replace(/\([^)]*\)/g, '');
    if (!s.includes(', ') || /[.!?…]|\b(dass|wenn|weil|ob|damit|was|wie|der|die|das|um|zu)\b.*$/.test(s.slice(s.indexOf(', ') + 2)) || /[.!?…]$/.test(s)) continue;
    ok(false, `${w.wo} „${w.target}“: „${t}“ enthält mehrere Bedeutungen in einer Übersetzung`);
  }

/* ---------- 5. Wörter mit l’: Geschlecht bekannt, un/un’ geprüft ---------- */
const lWoerter = alle.filter(w => w.language === 'it' && /^l[’']/.test(w.target));
ok(lWoerter.length > 220, 'Wörter mit l’: ' + lWoerter.length);
const KEIN_NOMEN = /^l[’']altro ieri$/; // Zeitangabe
for (const w of lWoerter) {
  if (KEIN_NOMEN.test(w.target)) continue;
  ok(['masculine', 'feminine', 'common'].includes(w.grammar?.gender), `${w.wo} „${w.target}“: Geschlecht fehlt`);
  if (/[/(]/.test(w.target) || w.grammar.gender === 'common') continue;
  const kern = w.target.replace(/^l[’']\s*/, '');
  const [gut, schlecht, kind] = w.grammar.gender === 'masculine' ? ['un ' + kern, "un'" + kern, 'article_un_m'] : ["un'" + kern, 'un ' + kern, 'article_un_f'];
  ok(G.compare(w, gut).status === 'correct', `${w.wo}: ${gut}`);
  const r = G.compare(w, schlecht);
  ok(r.status === 'hint' && r.kind === kind, `${w.wo}: ${schlecht} → ${JSON.stringify(r)}`);
}
const amico = { target: 'l’amico/-a', translations: ['der Freund, die Freundin'], language: 'it', grammar: { partOfSpeech: 'noun', gender: 'common', article: 'l’' } };
for (const [x, k] of [['un amico', 'article_indef'], ["un'amica", 'article_indef'], ["un'amico", 'article_un_m'], ['un amica', 'article_un_f'], ["l'amica", 'exact']]) assert.equal(G.compare(amico, x).kind, k, x), n++;
const ohne = { target: 'l’armadio', translations: ['der Schrank'], language: 'it' };
for (const x of ['un armadio', "un'armadio"]) assert.equal(art(ohne, x, false), 'hint:article_unsure', 'Geschlecht unbekannt: nicht als richtig loben'), n++;

/* ---------- 6. Umlaut/ß, Artikel + Akzent, Apostroph, Tipp ---------- */
const strada = { target: 'la strada', translations: ['die Straße'], language: 'it' };
const cucina = { target: 'la cucina', translations: ['die Küche'], language: 'it' };
const citta = { target: 'la città', translations: ['die Stadt'], language: 'it', grammar: { partOfSpeech: 'noun', gender: 'feminine', article: 'la' } };
const armadio = { ...ohne, grammar: { partOfSpeech: 'noun', gender: 'masculine', article: 'l’' } };
for (const [w, x, rev, soll] of [
  [strada, 'Strasse', true, 'correct:exact'], [cucina, 'Kueche', true, 'correct:exact'], [cucina, 'die Kuche', true, 'hint:umlaut'], [cucina, 'der Kuchen', true, 'wrong:unknown'],
  [citta, 'citta', false, 'hint:article_accent'], [citta, 'il citta', false, 'hint:article_accent_wrong'], [citta, 'la citta', false, 'hint:accent'], [citta, "la citta'", false, 'correct:apostrophe'], [citta, 'città', false, 'hint:article'],
  [armadio, 'l armadio', false, 'hint:apostrophe_missing'], [armadio, 'larmadio', false, 'hint:apostrophe_missing'], [armadio, 'la armadio', false, 'hint:article_wrong'], [armadio, 'lo armadio', false, 'hint:article_form']
])
  assert.equal(art(w, x, rev), soll, x), n++;
const donna = { target: 'la donna', translations: ['die Frau'], language: 'it', grammar: { partOfSpeech: 'noun', gender: 'feminine', article: 'la' } };
const tipp = l => G.hint(donna, undefined, false, l);
ok(tipp(1).includes('„la d…“') && tipp(1).includes('5 Buchstaben') && tipp(2).includes('„la do…“') && tipp(3).includes('„la don…“'), 'Tipp: Artikel sofort, jeder Tipp ein Buchstabe mehr: ' + tipp(1));

/* ---------- 6b. Ergänzung aus runde42/wortschatz-erklaerungen (S1–S4) ---------- */
// S1: Stichwort mit Komma („il lago, i laghi“, „rompersi, rotto“): die Grundform allein genügt; ganze Sätze bleiben streng
const komma = alle.filter(w => w.language === 'it' && w.target.includes(', ') && !/[!?…]|\.$/.test(w.target));
ok(komma.length >= 74, 'Stichwörter mit Komma: ' + komma.length);
for (const w of komma) {
  const grund = w.target.split(', ')[0];
  richtig(w, grund, false, 'Grundform');
  for (const g of grund.includes('/') ? [] : [grund.replace(/\s*\([^)]*\)/g, '').trim()]) richtig(w, g, false, 'Grundform ohne Klammer');
}
const lago = alle.find(w => w.target === 'il lago, i laghi');
assert.equal(art(lago, 'il laghi', false).split(':')[0] === 'correct', false), n++;
ok(!G.hint(lago, undefined).includes('Wörter') && G.hint(lago, undefined).includes('4 Buchstaben'), 'Tipp nennt nur die Grundform: ' + G.hint(lago, undefined));
const satz = alle.find(w => w.target === 'Può ripetere, per favore?');
ok(G.compare(satz, 'Può ripetere').status !== 'correct', 'ganzer Satz bleibt ganzer Satz');
const zuppa = alle.find(w => w.target === 'la zuppa / la minestra');
for (const x of ['la zuppa', 'la minestra', 'la minestra, la zuppa']) richtig(zuppa, x, false, 'zwei Wörter');
// S4: ausgeschriebene Platzhalter und verkürzte Verben
const D = (tr, x) => G.compare({ target: 'x', translations: [tr], language: 'it' }, x, true).status;
for (const [tr, x] of [['jdm helfen', 'jemandem helfen'], ['jdn verhaften', 'jemanden verhaften'], ['etw. komponieren', 'etwas komponieren'], ['neben jdm/etw.', 'neben jemandem'], ['auf etw. verzichten', 'auf etwas verzichten'], ['weggehen/-fahren', 'wegfahren'], ['hinausgehen/-kommen', 'hinauskommen'], ['durch etw. durchfahren/-gehen', 'durch etwas durchgehen']]) assert.equal(D(tr, x), 'correct', x), n++;
assert.notEqual(D('jdm helfen', 'jemanden helfen'), 'correct', 'falscher Fall bleibt falsch'), n++;
assert.equal(G.compare({ target: 'avere bisogno di qs', translations: ['x'], language: 'it' }, 'avere bisogno di qualcosa').status, 'correct'), n++;
// Weitere richtige Bedeutungen (acceptedTranslations): richtig, aber mit der Lösung aus dem Buch; angezeigt wird nichts Neues
for (const [t, d] of [['la casa', 'die Wohnung'], ['difficile', 'schwer'], ['guardare', 'anschauen'], ['il cellulare', 'das Mobiltelefon'], ['circa', 'etwa'], ['ricevere', 'bekommen'], ['uscire (esco)', 'ausgehen'], ['la busta', 'der Umschlag'], ['il vincitore', 'der Gewinner'], ['la guida (turistica)', 'der Reiseführer']]) {
  const w = alle.find(w => w.target === t && w.acceptedTranslations);
  ok(w, t + ' hat acceptedTranslations');
  assert.equal(art(w, d), 'correct:synonym', `${t} ← ${d}`), n++;
  assert.equal(art(w, w.translations[0]), 'correct:exact'), n++;
}
for (const w of alle) for (const t of w.acceptedTranslations || []) richtig(w, t, true, 'weitere Bedeutung'), ok(!w.translations.includes(t), 'doppelt: ' + t);
// S3: gleiche Stichwörter in anderen Listen (Funktionen aus app.js, mit allen Einträgen)
const app = lies('app.js');
const teil = app.slice(app.indexOf('let stichCache'), app.indexOf('// Synonyme, Gegenteil, Wortfamilie (wie'));
const kontext = vm.createContext({ allTrainingWords: () => alle.map(w => ({ ...w, id: w.wo })) });
vm.runInContext(teil, kontext);
const gleiche = w => kontext.gleicheStichwoerter({ ...w, id: w.wo });
let paare = 0;
for (const w of alle)
  for (const x of gleiche(w))
    for (const t of x.translations) {
      paare++;
      ok(G.compare(w, t, true, gleiche(w)).status === 'correct', `${w.wo} „${w.target}“ kennt „${t}“ aus ${x.wo} nicht`);
    }
ok(paare > 300, 'Paare gleicher Stichwörter: ' + paare);
const mitArtikel = (t, x) => art2(alle.find(w => w.target === t), x);
const art2 = (w, x) => G.compare(w, x, true, gleiche(w)).status;
assert.equal(mitArtikel('la legalità', 'die Rechtsstaatlichkeit'), 'correct'), n++;
const sk = kontext.stichwort;
for (const [a, b, soll] of [['il finale', 'la finale', false], ['Natale', 'natale', false], ['Perché?', 'perché', false], ['il lago, i laghi', 'il lago', true], ['uscire (esco)', 'uscire', true], ['Infine, …', 'infine', true], ['l’origine', "l'origine", true]]) assert.equal(sk(a) === sk(b), soll, a + ' / ' + b), n++;
{
  const f = alle.find(w => w.target === 'la finale'), m = alle.find(w => w.target === 'il finale');
  if (f && m) ok(!gleiche(m).includes(f) && !gleiche(f).some(x => x.target === 'il finale'), 'il finale / la finale getrennt');
}

/* ---------- 7. Keine Funktion überschreibt unbemerkt eine andere ----------
   Alle Skripte teilen sich den globalen Raum. Jedes wird für sich betrachtet: welche Namen legt es an (function, auch in
   Blöcken ohne 'use strict') bzw. setzt es auf window? Derselbe Name in zwei Dateien ist nur mit Absicht erlaubt. */
const ABSICHT = {
  findTask: 'grammatik.js umhüllt portal.js',
  dajeUebung: 'beamer.js umhüllt portal.js',
  bmZurAufgabe: 'beamer.js umhüllt shell.js',
  renderSession: 'shell.js umhüllt app.js'
};
const skripte = [...lies('index.html').matchAll(/<script[^>]+src="([^"]+)"/g)].map(m => m[1].split('?')[0]).filter(f => !/^(https?:|vendor)/.test(f));
ok(skripte.length > 40, 'Skripte: ' + skripte.length);
const namen = {};
const merke = (name, f) => (namen[name] = namen[name] || new Set()).add(f);
for (const f of skripte) {
  const src = lies(f);
  const strict = /^\s*(?:\/\*[\s\S]*?\*\/\s*|\/\/[^\n]*\n\s*)*['"]use strict['"]/.test(src);
  const c = vm.createContext({});
  const lage = () => vm.runInContext('Object.getOwnPropertyNames(globalThis)', c);
  const vorher = new Set(lage());
  try {
    vm.runInContext((strict ? "'use strict';" : '') + 'throw "halt";\n' + src, c); // nur die Deklarationen, nichts ausführen
  } catch (e) {
    if (e !== 'halt') throw e;
  }
  lage().filter(k => !vorher.has(k)).forEach(k => merke(k, f));
  for (const m of src.matchAll(/(?:^|[^.\w])(?:window|globalThis)\.([\w$]+)\s*=(?!=)/g)) merke(m[1], f);
}
const doppelt = Object.keys(namen).filter(k => namen[k].size > 1 && !ABSICHT[k]);
assert.deepEqual(doppelt.map(k => k + ': ' + [...namen[k]].join(', ')), [], 'doppelte globale Namen (umbenennen oder mit Begründung in ABSICHT aufnehmen)');
for (const k of Object.keys(ABSICHT)) ok(namen[k]?.size > 1, 'ABSICHT veraltet: ' + k);
ok(/window\.wsLektionen =/.test(lies('wortschatz.js')) && /wsLektionen\(\)/.test(lies('suche.js')), 'Suche nutzt wsLektionen');

console.log(`lernweg42.test: ${n} Prüfungen bestanden (${alle.length} Einträge, ${gemischt} Gegenproben, ${lWoerter.length} Wörter mit l’, ${skripte.length} Skripte)`);
