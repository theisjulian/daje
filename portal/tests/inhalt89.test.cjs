// Build 16 · Inhalte Klasse 8/9 (UEBERGABE-OPUS.md 7k-b16-inhalt89): Progression nach LehrplanPLUS, Kern-Auswahl,
// Ordnen ohne deutschen Zielsatz, abhakbare Prüflisten, Sprachmittlung mit echter Quelle, Wortschatzprofil der Lesetexte.
// Reine Datenprüfung, kein Browser.
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const dist = fs.existsSync('dist/content-contract.js') ? 'dist' : 'docs';
const root = path.resolve(dist, '../..');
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
const it89 = stock.filter(x => x.kind === 'grammar' && x.language === 'it' && [8, 9].includes(x.catalog?.grade) && !x.catalog?.tags?.includes('cils'));
ok(it89.length > 400, 'Kl.-8/9-Grammatik geladen: ' + it89.length);

// ---------- Kern-Logik aus grammatik.js (echter Code, nicht nachgebaut) ----------
const gsrc = fs.readFileSync(path.join(dist, 'grammatik.js'), 'utf8');
const a = gsrc.indexOf('const GR_PH_RANG');
const b = gsrc.indexOf('\n}\n', gsrc.indexOf('function grKern(')) + 3;
const kctx = {};
vm.createContext(kctx);
vm.runInContext(gsrc.slice(a, b).replace(/^const /gm, 'var ') + ';this.grKern=grKern;this.grPhase=grPhase;', kctx);
const topics = new Map();
for (const x of it89) {
  if (!topics.has(x.grammar.topic)) topics.set(x.grammar.topic, { id: x.grammar.topic, items: [] });
  topics.get(x.grammar.topic).items.push(x);
}
const kern = t => kctx.grKern(t);

// ---------- K-01/K-02: Formen aus späteren Jahrgängen ----------
// Jgst. 8: kein imperfetto, futuro, congiuntivo; Jgst. 9: noch kein congiuntivo imperfetto; Jgst. 8/9: keine pronomi doppi (erst Jgst. 10).
global.document = global.document || { addEventListener() {} };
global.localStorage = global.localStorage || { getItem: () => null, setItem() {} };
const { VB_VERBS } = require(path.resolve(dist, 'verbs.js'));
const INF = new Set(VB_VERBS.map(v => v.inf));
for (const f of fs.readdirSync(path.join(root, 'grundstock/vocabulary')).filter(f => f.endsWith('.json'))) {
  const d = JSON.parse(fs.readFileSync(path.join(root, 'grundstock/vocabulary', f), 'utf8'));
  for (const e of d.entries || [])
    for (const w of String(e.target).split(/[/,;()]+/)) {
      const t = w.trim().toLowerCase();
      if (/^[a-zàèéìòù]+(are|ere|ire|rre)(si)?$/.test(t)) INF.add(t.replace(/si$/, '').replace(/rsi$/, 're'));
    }
}
const FRUEH = new Set();
for (const v of VB_VERBS) for (const k of ['pres', 'imp', 'pp', 'cond']) for (const p of v.tenses[k] || []) for (const f of p) FRUEH.add(f.toLowerCase().split(' ').pop());
const SPAET = new Map();
const add = (f, t) => !SPAET.has(f.toLowerCase()) && SPAET.set(f.toLowerCase(), t);
for (const v of VB_VERBS) {
  for (const k of ['impf', 'fut']) for (const p of v.tenses[k] || []) for (const f of p) add(f, k);
  for (const p of (v.tenses.cong || []).slice(5)) for (const f of p) if (!FRUEH.has(f)) add(f, 'cong'); // 3. Person Plural, die nicht wie eine frühere Form aussieht
  for (const p of v.tenses.congi || []) for (const f of p) add(f, 'congi');
}
for (const f of ['stessi', 'stesse']) SPAET.delete(f); // Adjektiv „stesso“
function zeit(w) {
  w = w.toLowerCase();
  if (SPAET.has(w)) return SPAET.get(w);
  const m = /^(.{2,}?)(av|ev|iv)(o|i|a|amo|ate|ano)$/.exec(w);
  if (m && INF.has(m[1] + { av: 'are', ev: 'ere', iv: 'ire' }[m[2]])) return 'impf';
  const f = /^(.{2,}?)(er|ir)(ò|ai|à|emo|ete|anno)$/.exec(w);
  if (f && ['are', 'ere', 'ire', 'iare'].some(e => INF.has(f[1] + e) || INF.has(f[1].replace(/h$/, '') + e))) return 'fut';
  return null;
}
const DOPPI = /\b(glie(lo|la|li|le|ne)|(?<!\b(a|secondo|per|con|da|di|tra|fra|come) )(me|te|ce|ve) (lo|la|li|le)\b|\w+gliel[oaie]|\w+gliene)\b/i;
function texte(d) {
  const o = [];
  const push = s => typeof s === 'string' && o.push(s);
  if (d.reading && (d.reading.language || d.language) === 'it') push(d.reading.text);
  for (const q of d.questions) {
    push(q.prompt);
    push(q.text);
    push(q.modelAnswer);
    for (const it of [...(q.items || []), ...(q.pairs || [])]) {
      push(it.text);
      push(it.start);
      push(it.left);
      push(it.right);
      push(it.modelAnswer);
      if (it.acceptedAnswers) push(it.acceptedAnswers[0]);
    }
    for (const op of q.options || []) push(op.text);
    for (const g of [...(q.gaps || []), ...(q.errors || [])]) {
      if (g.acceptedAnswers) push(g.acceptedAnswers[0]);
      push(g.answer);
    }
    if (q.acceptedAnswers) push(q.acceptedAnswers[0]);
  }
  return o;
}
// Lehrwerk-Chunks „c’era“, „ero“ in g-ecco1-* (pp-modali, qualcuno-qualcosa) folgen dem eingeführten Lehrwerk und bleiben.
const CHUNK8 = (id, w) => /^g-ecco1-/.test(id) && /^(era|ero)$/i.test(w);
const fund = [];
for (const x of it89) {
  for (const t of texte(x)) {
    if (x.catalog.grade === 8)
      for (const w of t.match(/[A-Za-zÀ-ÿ]+/g) || []) {
        const z = zeit(w);
        if (z && !CHUNK8(x.id, w)) fund.push(`${x.id}: ${z} „${w}“`);
      }
    if (x.catalog.grade === 9) for (const w of t.match(/[A-Za-zÀ-ÿ]+/g) || []) if (zeit(w) === 'congi') fund.push(`${x.id}: congiuntivo imperfetto „${w}“`);
    const m = DOPPI.exec(t);
    if (m) fund.push(`${x.id}: pronome doppio „${m[0]}“`);
  }
}
ok(!fund.length, 'Formen aus späteren Jahrgängen in Kl. 8/9:\n' + [...new Set(fund)].join('\n'));
// Selbsttest der Erkennung (damit der Test nicht still nichts prüft)
ok(zeit('parlavo') === 'impf' && zeit('mangerò') === 'fut' && zeit('parlassi') === 'congi' && zeit('parlo') === null, 'Formerkennung funktioniert');
ok(DOPPI.test('Glielo restituisco domani.') && DOPPI.test('Te lo mando.') && !DOPPI.test('A me la pizza piace.') && !DOPPI.test('Prendeteli!'), 'Erkennung pronomi doppi');

// Verschobene Pakete (K-01): jetzt Kl. 9 mit passendem Thema
for (const [id, topic] of [
  ['g-daje-202-102', 'ecco2-raccontare'],
  ['g-daje-202-113', 'ecco2-raccontare'],
  ['g-daje-202-099', 'ecco2-bello'],
  ['g-daje-202-129', 'ecco2-bello'],
  ['g-daje-202-192', 'ecco2-passati-contrasto'],
  ['g-daje-202-134', 'ecco2-passati-contrasto'],
]) {
  const x = byId(id);
  ok(x && x.catalog.grade === 9 && x.grammar.topic === topic && ['unchecked', 'checked'].includes(x.reviewStatus), id + ' → Kl. 9, ' + topic);
}
// K-12: 075 nur lo/la/li/le, ohne Wortkasten
const p075 = byId('g-daje-202-075');
ok(p075.questions.every(q => !q.wordBank) && /lo, la, li, le/.test(p075.title), '075: lo/la/li/le ohne Wortkasten');

// ---------- K-05/K-07: grammar.kern === false nie im Kern ----------
const aus = it89.filter(x => x.grammar.kern === false);
for (const id of ['g-daje-202-009', 'g-daje-202-096', 'g-daje-202-129', 'g-daje-202-130', 'g-daje-202-091', 'g-daje-202-126']) ok(byId(id).grammar.kern === false, id + ': kern false');
const seqAus = aus.filter(x => x.grammar.topic === 'ecco2-sequenza-congiuntivo').map(x => x.id);
ok(seqAus.length === 4, 'sequenza-congiuntivo: 4 Übungen mit Konjunktionen nur unter „Mehr Übung“ (' + seqAus.join(', ') + ')');
for (const x of aus) ok(!kern(topics.get(x.grammar.topic)).includes(x), x.id + ' steht nicht im Kern');
ok(byId('g-daje-202-135').questions.some(q => q.type === 'open_answer' && /60–80 parole/.test(q.prompt) && /^Controlla: \(1\)/.test(q.explanation)), '135: freie Erinnerungsaufgabe statt Umschreiben');
// grKern fällt nicht leer, wenn ein Thema nur aus kern:false bestünde
ok(kern({ id: 'x', items: [{ grammar: { kern: false, difficulty: 'leicht', order: 1 }, questions: [] }] }).length === 1, 'grKern: Thema nie leer');

// ---------- K-04: freier Schritt im Kern ----------
const MIT_F = 'are-presente ere-presente non articolo-indeterminativo plurale questo preposizioni-articolate possessivi-1 isc-fare quando-perche modali gia-ancora quantita pronomi-diretti pronomi-indiretti-2 verbi-con-essere sprachmittlung'
  .split(' ')
  .map(t => 'ecco1-' + t)
  .concat('futuro passati-contrasto comparativo superlativo-relativo participio-pronomi date-storiche cortesia imperativo-raddoppiamento pronomi-testo imperfetto sprachmittlung'.split(' ').map(t => 'ecco2-' + t));
for (const t of MIT_F) {
  const T = topics.get(t);
  ok(T, t + ' vorhanden');
  ok(kern(T).some(x => kctx.grPhase(x) === 'F'), t + ': Kern hat einen freien Schritt');
}

// ---------- K-17: abhakbare Prüflisten ----------
// Muss zu selbstcheckParse (views.js) passen: „Controlla:“ / „Prüfe selbst:“ + (1) … (2) …
const parse = s => {
  const t = String(s || '').trim();
  const h = /^(Controlla|Prüfe selbst)\s*:\s*/i.exec(t);
  if (!h) return null;
  const parts = t.slice(h[0].length).split(/\s*\((\d)\)\s+/).filter(Boolean);
  return parts.length >= 4 && parts.length % 2 === 0 ? parts.length / 2 : null;
};
for (const x of it89)
  for (const q of x.questions) {
    if (q.type !== 'open_answer') continue;
    ok(!/^(Controlla|Prüfe)[^(]*·/.test(q.explanation || '') && !/^(Controlla|Prüfe)[^(]*·/.test(q.explanationHelp || ''), x.id + ': keine „·“-Liste mehr');
    if (/^Controlla/.test(q.explanation || '')) ok(parse(q.explanation) >= 2, x.id + ': Controlla-Liste ist abhakbar');
  }
for (const id of ['026', '047', '059', '083', '170']) {
  const q = byId('g-daje-202-' + id).questions.find(z => z.type === 'open_answer');
  ok(parse(q.explanation) >= 3 && parse(q.explanationHelp) >= 3 && /\*\*[^*]+:\*\*/.test(q.explanation), id + ': konkrete Prüfliste mit Labels');
}
ok(/80–100 parole/.test(byId('g-daje-202-083').questions.find(z => z.type === 'open_answer').prompt), '083: Umfang für Kl. 8 gekürzt');

// ---------- K-06/K-14: italienische Impulse statt deutscher Zielsätze ----------
for (const x of it89)
  for (const q of x.questions) {
    if (q.type === 'ordering') ok(!/„[^“]*\b(ich|du|wir|ihr|nicht|ist|sind|der|die|das|und|mit|wer)\b[^“]*“/.test(q.prompt), x.id + ': Ordnen ohne deutschen Zielsatz im Auftrag');
    if (q.type === 'ordering') ok(!(q.items || []).some(i => /^(Benché sia|facevo i|Luca abbia già comprato|il concerto è cominciato)/.test(i.text)), x.id + ': Zielform nicht in einer Kachel');
    if (q.type === 'gap_fill') ok(!/\((ich|du|er|wir|ihr)\)/.test(q.text || ''), x.id + ': keine deutschen Personen-Hinweise in Lücken');
  }

// ---------- K-15: Einzelkorrekturen ----------
for (const id of ['002', '015', '065', '067']) {
  const s = JSON.stringify(byId('g-daje-202-' + id));
  ok(!/compagno di Daria|desidero leggere/.test(s), id + ': „amico di Daria“, „voglio leggere“');
}
const all89 = JSON.stringify(it89);
ok(!/parco Valentino/.test(all89) && /parco del Valentino/.test(all89), 'parco del Valentino');
ok(/È stato Marco a rompere la finestra/.test(all89), 'messa in rilievo: „È stato Marco a …“ wird akzeptiert');
const voc = id => stock.find(x => x.id === id);
ok(voc('it-ecco1-u6-6b').entries.find(e => e.target === 'meglio').definition === 'Comparativo di «bene»: in modo migliore.', 'meglio: Definition');
ok(voc('it-ecco2-m-uno-stage').entries.some(e => e.example === 'Sono in grado di parlare tre lingue.'), 'essere in grado di: Beispiel');
ok(byId('g-daje-202-130').title === 'Il cortile della mia infanzia: le forme' && byId('g-daje-202-157').title === 'Il cortile della mia infanzia: completa il racconto', 'K-15: eindeutige Titel 130/157');

// ---------- K-09: Sprachmittlung Kl. 8/9 mit echtem Text ----------
for (const [id, grade] of [
  ['g-ecco1-sprachmittlung-m1', 8],
  ['g-ecco2-sprachmittlung-m1', 9],
]) {
  const x = byId(id);
  ok(x && x.catalog.grade === grade && x.reading?.language === 'de' && !x.reading.origin, id + ': deutscher Originaltext, Kl. ' + grade);
  const src = x.sources.find(s => s.kind === 'external');
  ok(src && /^https:\/\/de\.wikipedia\.org\/w\/index\.php\?title=[^&]+&oldid=\d+$/.test(src.url) && src.rights === 'cleared', id + ': Quelle mit fester Version');
  ok(/CC BY-SA 4\.0/.test(src.citation) && /derselben Lizenz/.test(src.citation) && /Versionsgeschichte/.test(src.citation) && /abgerufen am/.test(src.citation), id + ': Lizenz und Weitergabe unter gleichen Bedingungen');
  ok(/\[…\]/.test(x.reading.text), id + ': Kürzungen markiert');
  const q = x.questions.find(z => z.type === 'open_answer');
  ok(/Spiega|scrivi|scrivile/i.test(q.prompt) && /\d{2}–\d{2,3} parole/.test(q.prompt) && /non tradurre parola per parola/.test(q.prompt), id + ': Auftrag auf Italienisch mit Umfang und Hinweis');
  ok(parse(q.explanation) === 4 && parse(q.explanationHelp) === 4, id + ': Prüfliste mit vier Punkten');
  ok(['unchecked', 'checked'].includes(x.reviewStatus), id + ': Prüfstand gesetzt');
}
// Abitur-Gewichtung erst ab Klasse 10
const views = fs.readFileSync(path.join(dist, 'views.js'), 'utf8');
ok(/abiGewichtet\(x\) && !\(Number\(x\.catalog\?\.grade\) > 0 && Number\(x\.catalog\?\.grade\) < 10\)/.test(views), 'Abitur-Prozente nur ab Kl. 10');

// ---------- K-03: Wortschatzprofil der Lesetexte ----------
// Schwelle 12 % „unbekannte“ Wörter im Kern (nach Glossen „Parole utili“, ohne Eigennamen und Internationalismen).
// Begründung: Leseforschung 2–5 % für ungestütztes Lesen; das Skript zählt grob (Lernwortschatzlisten sind unvollständig,
// keine Einheitengenauigkeit, Flexion nur per Regel) und meldet bei unproblematischen Texten bereits 4–6 %.
// 12 % ≈ höchstens 5–6 % echte Lücken. Texte darüber: glossieren oder aus dem Kern nehmen.
const wp = require(path.join(root, 'werkzeuge/wortschatzprofil.cjs'));
for (const kl of [8, 9]) {
  const K = wp.lexicon(kl);
  const ueber = wp
    .lesetexte(kl)
    .filter(x => x.kern)
    .map(x => ({ id: x.id, p: wp.profil(x.text, K) }))
    .filter(r => r.p.anteil > 0.12);
  ok(!ueber.length, `Kl. ${kl}: Lesetexte im Kern über 12 % unbekannter Wörter: ` + ueber.map(r => `${r.id} ${(r.p.anteil * 100).toFixed(1)} % (${[...new Set(r.p.unbekannt)].slice(0, 8).join(', ')})`).join('; '));
}
ok(/\*\*Parole utili:\*\* il locale = der Raum/.test(byId('g-daje-202-001').reading.text), '001: Glossen unter dem Text');

console.log('inhalt89.test: ' + n + ' Prüfungen bestanden');
