// Build 23 · Rest-Inhalte Oberstufe/Kl. 8–10 (rest23): Itanglese-Abgleich (102/182), Texte in zwei Schuljahren (177, 170),
// italienische Lesetitel in allen Klassen, Art. 9 als Kommentar (it13-lessico-s5), ISPRA → Radionachricht (it12-lessico-s2),
// Kl.-10-Eigentext 089 → Collodi. Reine Datenprüfung am gebündelten Grundstock (stock-data.js), kein Browser.
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const dist = fs.existsSync('dist/content-contract.js') ? 'dist' : 'docs';
const { validatePackage, scoreAnswer } = require('../' + dist + '/content-contract.js');
const c = {};
vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(dist, 'stock-data.js'), 'utf8').replace(/^'use strict';/, '').replace(/^const /gm, 'var ') + ';this.v=STOCK_PACKAGES;', c);
const stock = c.v;
const gram = stock.filter(x => x.kind === 'grammar');
const byId = id => {
  const x = stock.find(p => p.id === id);
  assert.ok(x, 'Paket fehlt: ' + id);
  return x;
};
let n = 0;
const ok = (cond, msg) => (assert.ok(cond, msg), n++);
const sc = (q, answers) => scoreAnswer(q, JSON.stringify(answers));
const Q = (id, qid) => byId(id).questions.find(q => q.id === qid);
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'rest23-quellen.json'), 'utf8'));
const QUELLEN = fs.readFileSync(path.join(__dirname, '..', '..', 'uebergabe', 'QUELLEN-LIZENZEN.md'), 'utf8');

// Normalisierung für den Wortlaut-Abgleich: typografische Apostrophe/Anführungszeichen/Striche, Auslassungspunkte, Leerraum
const norm = s =>
  String(s || '')
    .replace(/[’‘]/g, "'")
    .replace(/[«»“”"]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/\.\.\.\.?/g, '…')
    .replace(/\*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
const words = s => s.split(' ').filter(Boolean);
// Jedes Stück zwischen Lücken, […] und Zeilenumbrüchen steht wörtlich in der Quelle; an jeder Lücke ergibt mindestens eine
// akzeptierte Lösung mit je drei Wörtern davor und danach eine Stelle der Quelle.
function wortlaut(text, gaps, src, label, skip = () => false) {
  const S = norm(src);
  const ans = id => {
    const g = (gaps || []).find(x => x.id === id);
    return g ? g.acceptedAnswers || [g.answer] : [];
  };
  for (const zeile of String(text).split(/\n|\[…\]/)) {
    if (skip(zeile)) continue;
    const z = norm(zeile.replace(/^\*\*[^*]+\*\*$/, '')).replace(/^[-\s]+|[-\s]+$/g, '');
    if (!z) continue;
    const teile = z.split(/\[\[(g\d+)\]\](?: \([^)]*\))?/);
    for (let i = 0; i < teile.length; i += 2) {
      const t = teile[i].trim();
      if (words(t).length >= 2) ok(S.includes(t), label + ': nicht wörtlich in der Quelle: „' + t.slice(0, 80) + '“');
      if (i + 1 < teile.length) {
        const vor = words(t).slice(-3).join(' '), nach = words(teile[i + 2] || '').slice(0, 3).join(' ');
        ok(ans(teile[i + 1]).some(a => S.includes(norm([vor, a, nach].join(' ')).replace(/ ([.,;:!?)»])/g, '$1').replace(/([(«']) /g, '$1'))), label + ': Lücke ' + teile[i + 1] + ' passt nicht zum Original');
      }
    }
  }
}
const typografisch = id => ok(!/'/.test(JSON.stringify({ r: byId(id).reading || {}, q: byId(id).questions.map(q => [q.text, q.prompt, q.modelAnswer]) })), id + ': typografische Apostrophe');

// 1 · Itanglese (oldid 152791016): 102 und 182 Wort für Wort
{
  const q102 = Q('g-daje-b1b2-102', 'q1');
  wortlaut(q102.text, q102.gaps, FX.itanglese.text, '102');
  ok(/\[…\] secondo la sua tesi/.test(q102.text) && /in sempre più ambiti \[…\]\.$/.test(q102.text), '102: Schluss als Auszug markiert (kein erfundenes Satzende)');
  // gleichwertige Lösungen zählen, falsche nicht
  ok(sc(q102, { g1: 'è', g2: 'sta', g3: 'può', g4: 'ritiene', g5: 'affidino', g6: 'sia', g7: 'adotta', g8: 'è', g9: 'sta', g10: 'costituisce' }).got === 10, '102: Indikativ-Varianten zählen');
  ok(sc(q102, { g5: 'affidano', g6: 'è', g4: 'ritenga' }).got === 0, '102: Indikativ nach sebbene/benché und Konjunktiv im Relativsatz zählen nicht');
  const r182 = byId('g-daje-b1b2-182').reading.text;
  // Tabellenzeilen („bannare (to ban): bandire“) sind als Liste wiedergegeben und werden einzeln geprüft
  const tab = z => /^[^.]+: [^.]+$/.test(z.trim()) && !/[.»]$/.test(z.trim());
  wortlaut(r182, [], FX.itanglese.text, '182', tab);
  const zeilen = r182.split('\n').filter(tab);
  ok(zeilen.length === 16, '182: 16 Tabellenzeilen');
  const T = norm(FX.itanglese.text);
  for (const z of zeilen) {
    const [links, rechts] = z.split(/: (.+)/);
    const wort = links.replace(/ \(.*\)$/, '');
    ok(T.includes('|' + wort) || T.includes(wort), '182: ' + wort + ' steht in der Tabelle');
    for (const teil of rechts.replace(/\(inglese corretto: (.*)\)/, '; $1').split(/; /)) ok(T.includes(norm(teil.replace(/ \(il sistema operativo\)$/, ''))), '182: „' + teil + '“ steht in der Tabelle');
  }
  ok(/bei bootare nur „to boot“/.test(byId('g-daje-b1b2-182').sources[1].citation), '182: Kürzung bei bootare in der Quellenangabe');
}

// 2 · Texte in zwei Schuljahren: 177 (Kl. 13) und 170 (Kl. 11) mit eigenem echtem Text
{
  const p177 = byId('g-daje-b1b2-177');
  ok(p177.catalog.grade === 13 && !p177.reading.origin, '177: Kl. 13, kein eigener Text mehr');
  ok(p177.sources.some(s => /title=Ora_legale&oldid=153686525/.test(s.url || '') && /CC BY-SA 4\.0/.test(s.citation) && /steht unter derselben Lizenz/.test(s.citation) && /Versionsgeschichte/.test(s.citation)), '177: Quelle Ora legale mit oldid');
  // Fachprüfung 12/2026: zwei Absätze (Einsparung, Herzinfarkte) nach den Quellen berichtigt und in der Quellenzeile genannt
  ok(/Berichtigt am/.test(JSON.stringify(p177.sources)), '177: Berichtigung in der Quellenangabe');
  wortlaut(p177.reading.text, [], FX.oralegale.text, '177', z => /ha permesso in media|Secondo una ricerca di cardiologi/.test(z));
  const m = p177.questions[0].modelAnswer;
  const wz = m.split(/\s+/).length;
  ok(wz >= 200 && wz <= 260, '177: Muster 200–260 Wörter (' + wz + ')');
  for (const zahl of m.match(/\d[\d.,]*%?/g) || []) ok(p177.reading.text.includes(zahl.replace(/%$/, '')), '177: Zahl im Muster steht im Text: ' + zahl);
  ok(!/Irene|Samuele/.test(JSON.stringify(p177)), '177: nichts mehr vom Kl.-12-Text');
  const p170 = byId('g-daje-b1b2-170');
  ok(p170.catalog.grade === 11 && p170.sources.some(s => /title=San_Marco_1&oldid=149819997/.test(s.url || '')), '170: San Marco 1 (oldid)');
  ok(!/Sputnik/.test(p170.questions[0].text), '170: kein Sputnik-Text mehr (steht in Kl. 12, 171)');
  const q170 = p170.questions[0];
  // Build 25 (N25-10): Angleichungsfehler des Originals („L’Italia è così diventato“) korrigiert und in der Quellenzeile genannt
  ok(/è così diventato/.test(FX.sanmarco1.text) && /Concordanza corretta/.test(p170.sources[1].citation), '170: Korrektur diventato → diventata benannt');
  wortlaut(q170.text, q170.gaps, FX.sanmarco1.text.replace('è così diventato', 'è così diventata'), '170');
  ok(sc(q170, Object.fromEntries(q170.gaps.map(g => [g.id, g.answer]))).got === q170.gaps.length, '170: richtige Lösungen zählen');
  for (const g of q170.gaps) {
    ok(g.options.length === 3 && new Set(g.options).size === 3 && g.options.includes(g.answer), '170/' + g.id + ': drei verschiedene Optionen');
    ok(!g.options.some(o => o !== g.answer && /^(fra|tra)$/.test(o) && /^(fra|tra)$/.test(g.answer)), '170/' + g.id + ': kein gleichwertiger Ablenker (tra/fra)');
  }
}

// 2b · Kein Lesetext (≥ 2 gleiche Sätze ab 8 Wörtern) in zwei verschiedenen Klassen. Geprüft: reading.text und lange Aufgabentexte (≥ 300 Zeichen).
// Begründete Ausnahmen: keine nötig – Rosso Malpelo steht in Kl. 12 (Anfang, Teil B; Unglück in der Cava) und Kl. 13 (Ende, Ordnen,
// g-it13-remoto-prod-m2) mit verschiedenen Stellen, also ohne gleiche Sätze; Itanglese (102/182) bleibt in Kl. 12.
// OFFEN (Altbestand aus dem b1b2/202-Import, eigene gekennzeichnete Übungstexte, die in benachbarten Klassen für eine andere
// Grammatik wiederverwendet werden). Die Liste darf nur kürzer werden; jedes neue Paar lässt den Test scheitern.
// Build 24: 58 → 14 Paare (Kl. 10–12 und 202-148 mit echtem Text, siehe Abschnitt 6). Rest: nur Kl. 8 ↔ 9; echte Texte, die
// Grammatikstand (inhalt89) und Wortschatzprofil Kl. 8 einhalten, fehlen noch – je Paar Begründung am Zeilenende.
// Build 26: 14 → 0 Paare. Kl. 8 bekam echte, nach Wikipedia bearbeitete Texte (018 Salaborsa, 041 Bottega, 084/121 Capsula del tempo,
// 167 Steve Wozniak, 181 Cartapesta), Kl. 9 109 den Piedibus-Text; 166 übt Modalverben in Einzelsituationen statt im Dialog (Test: offen26.test.cjs).
const OFFEN = [];
{
  const satz = new Map();
  const grade = {};
  for (const x of gram) {
    grade[x.id] = x.catalog.grade;
    const texte = [x.reading?.text, ...(x.questions || []).filter(q => typeof q.text === 'string' && q.text.length >= 300).map(q => q.text)].filter(Boolean);
    for (const t of texte)
      for (let s of t.replace(/\[\[g\d+\]\](?: \([^)]*\))?/g, '_').split(/(?<=[.!?»])\s+|\n/)) {
        s = s.replace(/\s+/g, ' ').trim();
        if (s.split(' ').length < 8 || s.includes('_')) continue;
        if (!satz.has(s)) satz.set(s, new Set());
        satz.get(s).add(x.id);
      }
  }
  const paare = new Map();
  for (const ids of satz.values()) {
    const l = [...ids].sort();
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (grade[l[i]] !== grade[l[j]]) paare.set(l[i] + '|' + l[j], (paare.get(l[i] + '|' + l[j]) || 0) + 1);
  }
  const offen = new Set(OFFEN.map(p => p.join('|')));
  const neu = [...paare].filter(([k, v]) => v >= 2 && !offen.has(k)).map(([k, v]) => k + ' (' + v + ')');
  ok(!neu.length, 'Text in zwei Klassen: ' + neu.join(', '));
  const erledigt = OFFEN.map(p => p.join('|')).filter(k => (paare.get(k) || 0) < 2);
  ok(!erledigt.length, 'OFFEN-Liste kürzen, erledigt: ' + erledigt.join(', '));
  for (const k of ['g-daje-b1b2-177|g-daje-b1b2-184', 'g-daje-b1b2-177|g-daje-b1b2-190']) ok(!paare.has(k), k + ': kein gemeinsamer Satz mehr');
  // Sputnik-Thema nur noch in Kl. 12 (169 Vostok, 171 Sputnik)
  ok(!gram.some(x => x.catalog.grade !== 12 && /Sputnik 1/.test(JSON.stringify(x.questions) + (x.reading?.text || ''))), 'Sputnik 1 nur in Kl. 12');
}

// 3 · Lesetitel italienisch in allen Klassen (Kl. 8–13); deutsche Texte (Sprachmittlung DE → IT) behalten deutsche Titel
{
  const DE = /\(nach Wiki|bearbeitet\)|\(gekürzt|gekürzt\)|leicht bearbeitet/;
  const treffer = gram.filter(x => x.reading && x.reading.language !== 'de' && DE.test(x.reading.title || '')).map(x => x.id);
  ok(!treffer.length, 'Deutsch im italienischen Lesetitel: ' + treffer.join(', '));
  ok(byId('g-ecco1-feste-m1').reading.title.endsWith('(da Wikipedia, adattato)'), 'Kl. 8: (da Wikipedia, adattato)');
  ok(byId('g-ecco3-medici-m2').reading.title.endsWith('(da Wikivoyage, adattato)'), 'Kl. 10: (da Wikivoyage, adattato)');
  ok(byId('g-ecco3-leseverstehen-m1').reading.title.endsWith('(da Wikipedia, ridotto)'), 'Kl. 10: (da Wikipedia, ridotto)');
  ok(byId('g-ecco3-sprachmittlung-m1').reading.title.endsWith('(testo ridotto)'), 'Kl. 10: (testo ridotto)');
  ok(byId('g-ecco3-romanzo-m1').reading.title.endsWith('(testo ridotto e leggermente adattato)'), 'Kl. 10: Cuore');
  ok(byId('g-daje-b1b2-014').reading.title === 'La tuta di Thayaht (da Wikipedia, adattato)', 'Kl. 10 (b1b2-JSON): italienisch');
  ok(byId('g-ecco3-sprachmittlung-m3').reading.title === 'Freiwilliges Soziales Jahr (Wikipedia, gekürzt)', 'DE-Text behält deutschen Titel');
}

// 4a · Art. 9 der Verfassung: Kommentar (B.3) in Kl. 13, Text wie im Kolloquium
{
  const p = byId('g-it13-lessico-s5');
  const kol = gram.find(x => /^g-it13-kolloquium-/.test(x.id) && /art\. 9$/.test(x.reading?.title || ''));
  ok(kol, 'Kolloquium Art. 9 vorhanden');
  ok(p.catalog.grade === 13 && p.reading.text === kol.reading.text, 'Art. 9: derselbe amtliche Wortlaut wie im Kolloquium');
  ok(p.sources[1].url === kol.sources[1].url && /Art\. 5 der Legge 22 aprile 1941, n\. 633/.test(p.sources[1].citation), 'Art. 9: Quelle wiederverwendet (amtliches Werk)');
  const q = p.questions[0];
  ok(q.type === 'open_answer' && /^\*\*B\.3\*\*/.test(q.prompt) && /obiezione/.test(q.prompt), 'Art. 9: Kommentarauftrag mit Einwand');
  for (const z of q.modelAnswer.match(/«[^»]+»/g) || []) ok(p.reading.text.includes(z.slice(1, -1).replace(/\.$/, '')), 'Art. 9: Zitat im Muster steht im Artikel: ' + z);
  ok(!/\d{3,}/.test(q.modelAnswer.replace(/2022/g, '')), 'Art. 9: keine erfundenen Zahlen im Muster');
}

// 4b · ISPRA (CC BY 4.0) → Radionachricht, Zahlen nur als Text/Tabelle
{
  const p = byId('g-it12-lessico-s2');
  ok(p.catalog.grade === 12, 'ISPRA: Kl. 12');
  const s = p.sources.find(x => x.kind === 'external');
  ok(s.url === FX.ispra.url && /CC BY 4\.0/.test(s.citation) && /Note legali/.test(s.citation) && /Dezember 2025/.test(s.citation) && !/11\. Dezember/.test(s.citation) && /Foto der Seite wird nicht übernommen/.test(s.citation), 'ISPRA: Quelle, Lizenz, Datum, kein Bild');
  ok(!p.media && !/<img|\.jpe?g|\.png/i.test(JSON.stringify(p)), 'ISPRA: keine Bildwiedergabe');
  wortlaut(p.reading.text, [], FX.ispra.text, 'ISPRA', z => /^Presentata l’edizione 2025/.test(z));
  const tq = p.questions.find(q => q.type === 'table_fill');
  const richtig = Object.fromEntries(tq.rows.flat().filter(c => typeof c === 'object').map(g => [g.id, g.acceptedAnswers[0]]));
  ok(sc(tq, richtig).got === sc(tq, richtig).max && sc(tq, richtig).max === 7, 'ISPRA: Tabelle 7/7');
  const zelle = i => tq.rows[i][1].id;
  ok(sc(tq, { [zelle(0)]: '+2,3%', [zelle(1)]: '67.7%', [zelle(2)]: '74,2 per cento', [zelle(6)]: '214,4 €' }).got === 4, 'ISPRA: Schreibvarianten zählen');
  ok(sc(tq, { [zelle(1)]: '74,2%', [zelle(4)]: '50,8%', [zelle(4) + 'x']: '' }).got === 0, 'ISPRA: Zahl aus der falschen Zeile zählt nicht');
  for (const g of tq.rows.flat().filter(c => typeof c === 'object')) ok(g.acceptedAnswers.some(a => p.reading.text.includes(a)), 'ISPRA: Tabellenwert steht im Text: ' + g.acceptedAnswers[0]);
  for (const q of p.questions.filter(q => q.evidence)) ok(p.reading.text.includes(q.evidence), 'ISPRA: Beleg im Text ' + q.id);
  const mc = p.questions.filter(q => q.type === 'single_choice');
  ok(mc.length === 2 && mc.every(q => q.options.filter(o => o.id === q.correctOptionId).length === 1), 'ISPRA: zwei Auswahlfragen mit einer Lösung');
  const radio = p.questions.find(q => q.type === 'open_answer');
  const wz = radio.modelAnswer.split(/\s+/).length;
  ok(/giornale radio/.test(radio.prompt) && wz >= 110 && wz <= 140, 'ISPRA: Radionachricht 110–140 Wörter (' + wz + ')');
  for (const zahl of radio.modelAnswer.match(/\d+(,\d+)?/g)) ok(p.reading.text.includes(zahl) || ['30', '74', '60', '78', '214', '17'].includes(zahl), 'ISPRA: Zahl im Muster belegt oder gerundet: ' + zahl);
  ok(/ISPRA/.test(radio.modelAnswer) && /2024/.test(radio.modelAnswer), 'ISPRA: Muster nennt Quelle und Jahr');
}

// 5 · Kl. 10: 089 statt eigenem Text der Anfang von «Pinocchio» (gemeinfrei)
{
  const p = byId('g-daje-b1b2-089');
  const q = p.questions[0];
  ok(p.catalog.grade === 10 && !p.reading.origin && p.sources.some(s => /Pinocchio\/Capitolo_1&oldid=3720659/.test(s.url || '') && /Gemeinfrei/.test(s.citation)), '089: Collodi, Wikisource-Version, gemeinfrei');
  ok(norm(q.modelAnswer) === norm(FX.pinocchio.text), '089: Musterlösung = Originalwortlaut');
  const ohne = s => s.toLowerCase().replace(/[—.,;:!?]/g, ' ').replace(/\s+/g, ' ').trim();
  ok(ohne(p.reading.text) === ohne(q.modelAnswer) && !/[A-Z.,;:!?—]/.test(p.reading.text), '089: Lesetext = Original ohne Satzzeichen und Großbuchstaben');
  ok(/lineetta/.test(q.prompt) && /Parole utili:/.test(q.prompt), '089: Hinweis auf Redestriche, Worthilfen');
}

// 6 · Build 24: Texte nur in einer Klasse – Pakete aus der OFFEN-Liste mit echtem Text (Wortlaut in fixtures/rest24-quellen.json)
{
  const FX24 = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'rest24-quellen.json'), 'utf8'));
  const BERICHTIGT = { 'g-daje-b1b2-195': [['il sestiere di San Marco', 'i sestieri di San Marco']], 'g-daje-b1b2-081': [['a metà dicembre', 'alla metà dicembre']] };
  // Fachprüfung 12/2026: berichtigte Sätze, nur mit Vermerk „Berichtigt am …“ in der Quellenangabe
  const GEAENDERT = { 'g-daje-b1b2-120': /Nel 2014/, 'g-daje-b1b2-136': /norma UNI|questo schema/, 'g-daje-b1b2-163': /relativa ad un dato|Aumentare la base/, 'g-daje-b1b2-192': /vent’anni dopo|Fra le motivazioni/, 'g-daje-b1b2-202': /una nuova fase|dalla scoperta/ };
  const ids24 = Object.keys(FX24).filter(k => k.startsWith('g-'));
  ok(ids24.length >= 20, 'Build 24: Pakete mit Fixture (' + ids24.length + ')');
  for (const id of ids24) {
    const p = byId(id), F = FX24[id];
    const s = p.sources.find(x => x.kind === 'external');
    ok(s && s.url === F.url && s.citation.includes(F.lizenz) && !/Build \d+/.test(s.citation), id + ': Quelle mit Version und Lizenz, ohne interne Build-Notiz (Build 32)');
    ok(/oldid=\d+/.test(s.url), id + ': Quelle mit oldid');
    ok(!/Rahmenhandlung frei erfunden|Eigener Text/.test(JSON.stringify(p.sources)), id + ': kein eigener Text mehr');
    // Lesetext (bei Ordnungsaufgaben ohne die Buchstaben „A — “)
    if (p.reading) wortlaut(p.reading.text.replace(/^[A-Z] — /gm, ''), [], F.text, id + '/reading');
    for (const q of p.questions) {
      if (typeof q.text !== 'string') continue;
      // Ordnungsaufgabe: jeder Buchstabe genau einmal, Reihenfolge = Original (Test über die Erklärung)
      if (/^1\. \[\[g1\]\]/.test(q.text)) {
        const folge = q.gaps.map(g => g.acceptedAnswers[0]);
        ok(new Set(folge).size === folge.length && q.explanation.startsWith('Ordine: ' + folge.join(' – ')), id + ': Ordnung eindeutig und in der Erklärung');
        const bl = Object.fromEntries(p.reading.text.split(/\n\n/).map(b => [b[0], norm(b.slice(4).replace(/\[…\]/g, ''))]));
        const pos = folge.map(c => norm(F.text).indexOf(bl[c].split(' ').slice(0, 6).join(' ')));
        ok(pos.every((x, i) => x >= 0 && (i === 0 || x > pos[i - 1])), id + ': Blöcke in der Reihenfolge des Originals');
        ok(sc(q, Object.fromEntries(q.gaps.map(g => [g.id, g.acceptedAnswers[0]]))).got === q.gaps.length, id + ': Ordnung zählt');
        continue;
      }
      // Fehlertexte: erst die Korrekturen einsetzen, dann gegen das Original prüfen
      const err = id => q.errors.find(e => e.id === id);
      let t = q.type === 'error_correction' ? q.text.replace(/\[\[(e\d+)\]\]/g, (m, e) => err(e).acceptedAnswers[0]) : q.text;
      // Build 41: im Zitat berichtigter Sprachfehler des Originals – nur erlaubt, wenn der Quellenvermerk ihn nennt
      for (const [neu, alt] of BERICHTIGT[id] || []) {
        ok(t.includes(neu) && s.citation.includes('«' + alt + '» → «' + neu + '»'), id + ': Berichtigung im Quellenvermerk');
        t = t.replace(neu, alt);
      }
      wortlaut(t, q.gaps, F.text, id + '/' + q.id, z => (F.skip || []).some(r => new RegExp(r).test(z)) || (GEAENDERT[id] && /Berichtigt am/.test(s.citation) && GEAENDERT[id].test(z)));
      if (q.gaps && q.gaps.length) {
        const alle = Object.fromEntries(q.gaps.map(g => [g.id, g.answer || g.acceptedAnswers[0]]));
        ok(sc(q, alle).got === q.gaps.length, id + '/' + q.id + ': richtige Lösungen zählen');
        // Zusatzwörter im Wortkasten passen in keine Lücke
        for (const w of q.extraWords || []) ok(sc(q, Object.fromEntries(q.gaps.map(g => [g.id, w]))).got === 0, id + ': Zusatzwort „' + w + '“ passt nirgends');
        for (const g of q.gaps.filter(g => g.options)) {
          ok(g.options.length >= 2 && new Set(g.options).size === g.options.length && g.options.includes(g.answer), id + '/' + g.id + ': Optionen');
          for (const o of g.options.filter(o => o !== g.answer)) ok(sc(q, { [g.id]: o }).got === 0, id + '/' + g.id + ': Ablenker „' + o + '“ zählt nicht');
        }
      }
      if (q.type === 'error_correction') {
        ok(sc(q, Object.fromEntries(q.errors.map(e => [e.id, e.acceptedAnswers[0]]))).got === q.errors.length, id + ': Korrekturen zählen');
        const S = norm(F.text);
        for (const e of q.errors) {
          const [vor, nach] = t.replace(/\s+/g, ' ').split(e.acceptedAnswers[0]);
          ok(vor !== undefined && nach !== undefined && !S.includes(norm(words(vor).slice(-2).join(' ') + ' ' + e.wrong + ' ' + words(nach).slice(0, 2).join(' '))), id + '/' + e.id + ': Fehler „' + e.wrong + '“ steht nicht im Original');
        }
      }
    }
    // Zitate («…») in Erklärungen und Mustern stammen aus dem Text (oder sind Zusatzwörter des Wortkastens)
    const basis = norm(F.text + ' ' + p.questions.map(x => (x.text || '') + ' ' + (x.extraWords || []).join(' ')).join(' ')).toLowerCase();
    for (const q of p.questions)
      for (const z of ((q.explanation || '') + ' ' + (q.modelAnswer || '')).match(/«[^»]+»/g) || [])
        ok((id === 'g-daje-b1b2-112' && z === '«a lei»') /* Bedeutungsangabe */ || (id === 'g-daje-b1b2-106' && z === '«varietà di grano duro coltivate»') /* zweite zulässige Form */ || z.slice(1, -1).split(/ … | /).every(w => basis.includes(norm(w.replace(/[«»,.;:]/g, '')).toLowerCase())), id + ': Zitat aus dem Text: ' + z);
    ok(validatePackage(JSON.parse(JSON.stringify(p))).ok, id + ': validatePackage');
    ok(['unchecked', 'checked'].includes(p.reviewStatus), id + ': reviewStatus gesetzt');
    typografisch(id);
    ok(QUELLEN.includes(id.replace(/^g-daje-/, '')), id + ': in QUELLEN-LIZENZEN.md');
  }
}

// Allgemein: alle geänderten/neuen Pakete gültig, Arbeitsfassung, typografische Apostrophe, in QUELLEN-LIZENZEN.md
for (const id of ['g-daje-b1b2-102', 'g-daje-b1b2-182', 'g-daje-b1b2-177', 'g-daje-b1b2-170', 'g-daje-b1b2-089', 'g-it13-lessico-s5', 'g-it12-lessico-s2']) {
  const p = byId(id);
  ok(validatePackage(JSON.parse(JSON.stringify(p))).ok, id + ': validatePackage');
  ok(['unchecked', 'checked'].includes(p.reviewStatus), id + ': reviewStatus gesetzt');
  typografisch(id);
  ok(QUELLEN.includes(id.replace(/^g-daje-/, '').replace(/^g-/, '')), id + ': in QUELLEN-LIZENZEN.md');
}
console.log('rest23.test: ' + n + ' Prüfungen bestanden');
