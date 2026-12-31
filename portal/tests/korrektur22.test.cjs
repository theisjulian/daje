// Build 22 · Korrektur Oberstufe Kl. 11–13 nach der Nachprüfung von Build 21 (runde22/nachpruefung-b21-oberstufe.md, N22-01 … N22-20).
// Reine Datenprüfung am gebündelten Grundstock, kein Browser.
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const dist = fs.existsSync('dist/content-contract.js') ? 'dist' : 'docs';
const { scoreAnswer, validatePackage } = require('../' + dist + '/content-contract.js');
const c = {};
vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(dist, 'stock-data.js'), 'utf8').replace(/^'use strict';/, '').replace(/^const /gm, 'var ') + ';this.v=STOCK_PACKAGES;', c);
const stock = c.v;
const byId = id => {
  const x = stock.find(p => p.id === id);
  assert.ok(x, 'Paket fehlt: ' + id);
  return x;
};
const gram = stock.filter(x => x.kind === 'grammar');
let n = 0;
const ok = (cond, msg) => (assert.ok(cond, msg), n++);
const Q = (id, qid) => byId(id).questions.find(q => q.id === qid);
const flat = s => String(s || '').replace(/\s+/g, ' ');
const units = (q, ans) => scoreAnswer(q, JSON.stringify(ans)).units;
const gap = (q, gid) => q.gaps.find(g => g.id === gid);
// Sichtbarer Text eines Pakets (Lesetext + Aufgabentexte), ohne Lücken
const sichtbar = x => flat([x.reading?.text, ...(x.questions || []).map(q => q.text)].filter(Boolean).join(' '));
// Sätze eines Lückentexts: Lücken und Kürzungen trennen, nur längere Stücke
const saetze = t => t.split(/\[\[g\d+\]\] \([^)]*\)|\[…\]|[.!?;:]\s|\n/).map(s => flat(s).trim()).filter(s => s.length >= 40);

const GEAENDERT = ['097', '102', '128', '169', '171', '182', '184', '190'].map(i => 'g-daje-b1b2-' + i).concat(['g-it12-leseverstehen-s2', 'g-it13-scrittura-s4']);
for (const id of GEAENDERT) {
  const x = byId(id);
  ok(validatePackage(JSON.parse(JSON.stringify(x))).ok, id + ': Vertrag');
  ok(['unchecked', 'checked'].includes(x.reviewStatus), id + ': reviewStatus gesetzt');
  ok(!/[A-Za-zÀ-ÿ]'[A-Za-zÀ-ÿ]/.test(JSON.stringify(x.questions) + (x.reading ? x.reading.text : '') + x.title), id + ': typografische Apostrophe');
  for (const q of x.questions.filter(q => q.gaps)) {
    const r = scoreAnswer(q, JSON.stringify(Object.fromEntries(q.gaps.map(g => [g.id, g.acceptedAnswers ? g.acceptedAnswers[0] : g.answer]))));
    ok(r.got === r.max, id + '/' + q.id + ': Musterlösung volle Punktzahl');
  }
}

// N22-01 (P1): 102 hat einen eigenen echten Text (Itanglese, Abschnitt „Dibattito“), keinen Satz mit einem anderen Jahrgang gemeinsam
{
  const x = byId('g-daje-b1b2-102'), q = Q('g-daje-b1b2-102', 'q1');
  ok(x.catalog.grade === 12 && !/Crusca: Parole nuove|Rahmenhandlung frei erfunden/.test(JSON.stringify(x.sources)), '102: nicht mehr der eigene Crusca-Text');
  ok(x.sources.some(s => /title=Itanglese&oldid=152791016/.test(s.url || '') && /„Dibattito“/.test(s.citation) && /CC BY-SA 4\.0/.test(s.citation) && /steht unter derselben Lizenz/.test(s.citation)), '102: Quelle mit Version, Abschnitt und Lizenz');
  ok(!/In una classe|lavagna|Parole nuove/.test(q.text), '102: keine Rahmenhandlung aus 161');
  const s102 = saetze(q.text);
  ok(s102.length >= 10, '102: genug Sätze zum Vergleich (' + s102.length + ')');
  for (const y of gram.filter(y => y.id !== x.id && y.catalog.grade !== x.catalog.grade)) {
    const t = sichtbar(y);
    for (const s of s102) assert.ok(!t.includes(s), '102: Satz steht auch in ' + y.id + ' (Kl. ' + y.catalog.grade + '): ' + s.slice(0, 60));
  }
  n++;
  // auch nicht in 161 (Kl. 11) und 182 (dieselbe Voce in Kl. 12)
  for (const id of ['g-daje-b1b2-161', 'g-daje-b1b2-182']) {
    const t = sichtbar(byId(id));
    ok(s102.every(s => !t.includes(s)), '102: kein gemeinsamer Satz mit ' + id);
  }
  // echte Kontexte: Lösungen = Verbformen der Quelle, gleichwertige Formen zählen
  for (const [g, a, b] of [['g1', 'sia', 'è'], ['g2', 'stia', 'sta'], ['g3', 'potrebbe', 'può'], ['g9', 'stia', 'sta'], ['g10', 'costituirebbe', 'costituisce']]) {
    ok(units(q, { [g]: a })[g] === true && units(q, { [g]: b })[g] === true, '102: ' + g + ' = ' + a + ' / ' + b);
  }
  for (const [g, falsch] of [['g5', 'affidano'], ['g6', 'è'], ['g4', 'ritenga'], ['g7', 'adotti']]) ok(units(q, { [g]: falsch })[g] !== true, '102: ' + g + ' ≠ ' + falsch);
  ok(/sebbene \[\[g5\]\] \(affidare\)/.test(q.text) && /benché l’adozione di parole straniere \[\[g6\]\] \(essere\)/.test(q.text), '102: sebbene/benché aus dem Original');
  // N22-14: die Lücke „(cambiare)“ mit verkannter Lösung „cambierà“ gibt es mit dem neuen Text nicht mehr
  ok(!/\(cambiare\)/.test(q.text), '102: N22-14 entfällt (kein „cambiare“ mehr)');
  // Erklärung zitiert nur Formen aus dem eigenen Text
  for (const f of ['affidino', 'ritiene', 'adotta', 'potrebbe', 'sarebbe meglio', 'costituirebbe']) ok(q.explanation.includes(f), '102: Erklärung nennt ' + f);
  for (const f of ['pensano che', 'teme che', 'chiede che', 'è possibile che']) ok(!q.explanation.includes(f), '102: Erklärung ohne altes Beispiel „' + f + '“');
}

// N22-02 (P1) / N22-03 (P2): Ablenker sind kein richtiges Italienisch (kein congiuntivo esortativo als „falsche“ Option)
{
  const q184 = Q('g-daje-b1b2-184', 'q1'), q190 = Q('g-daje-b1b2-190', 'q1');
  ok(JSON.stringify(gap(q184, 'g5').options) === JSON.stringify(['sarebbe', 'fosse', 'era']), '184/g5: sarebbe | fosse | era');
  ok(JSON.stringify(gap(q184, 'g7').options) === JSON.stringify(['conserverebbe', 'conservasse', 'conservava']), '184/g7: conserverebbe | conservasse | conservava');
  ok(JSON.stringify(gap(q190, 'g3').options) === JSON.stringify(['significherebbe', 'significasse', 'significava']), '190/g3: significherebbe | significasse | significava');
  ok(!gap(q184, 'g5').options.includes('sia') && !gap(q184, 'g7').options.includes('conservi') && !gap(q190, 'g3').options.includes('significhi'), '184/190: keine Aufforderungsform als Ablenker');
}

// N22-04 (P2): Jede Erklärung zitiert nur Sätze und Formen aus der eigenen Hälfte
{
  const q184 = Q('g-daje-b1b2-184', 'q1'), q190 = Q('g-daje-b1b2-190', 'q1');
  ok(q184.explanation !== q190.explanation, '184/190: eigene Erklärungen');
  ok(!/aiutassero|cambierei|piacerebbe/.test(q184.explanation + q184.explanationHelp), '184: nichts aus 190');
  ok(!/se tutto fosse|perderemmo|purché/.test(q190.explanation + q190.explanationHelp), '190: nichts aus 184');
  for (const q of [q184, q190]) {
    const t = flat(q.text), antworten = q.gaps.map(g => g.answer);
    for (const m of q.explanation.matchAll(/\(([^)]+)\)/g)) {
      for (const teil of m[1].split(/;\s*/)) {
        for (const w of teil.replace(/…/g, '').split(/,\s*|\s+/).filter(w => w.length > 3)) ok(t.includes(w) || antworten.includes(w), (q === q184 ? '184' : '190') + ': Beispiel „' + w + '“ steht im eigenen Text');
      }
    }
  }
  // N22-20: kein Moduswechsel im Vorschlagssatz
  // Build 45: nach dem Konditional „preferirei“ congiuntivo imperfetto, wie es die Aufgabe selbst lehrt (vorrei che … potesse)
  ok(/un giornale che uscisse poche volte all’anno, ma che avesse/.test(q184.text), '184: „che uscisse … che avesse“');
}

// N22-05 (P2): Reflexivpronomen – steht „si“ vor der Lücke, zählt die Form mit und ohne „si“
for (const id of ['g-daje-b1b2-128', 'g-daje-b1b2-169', 'g-daje-b1b2-171']) {
  for (const q of byId(id).questions.filter(q => q.gaps)) {
    for (const g of q.gaps) {
      if (!q.text.includes('si [[' + g.id + ']]')) continue;
      for (const a of g.acceptedAnswers.filter(a => !a.startsWith('si '))) {
        ok(g.acceptedAnswers.includes('si ' + a), id + '/' + g.id + ': „si ' + a + '“ zählt');
        ok(units(q, { [g.id]: 'si ' + a })[g.id] === true && units(q, { [g.id]: a })[g.id] === true, id + '/' + g.id + ': Wertung mit und ohne „si“');
      }
    }
  }
}
{
  const q169 = Q('g-daje-b1b2-169', 'q1'), q171 = Q('g-daje-b1b2-171', 'q1');
  for (const [q, v] of [[q169, 'si levò'], [q169, 'si stava avvicinando'], [q169, 'si stabilizzò'], [q171, 'si esaurirono']]) {
    const g = q.gaps.find(g => g.acceptedAnswers.includes(v));
    ok(g && units(q, { [g.id]: v })[g.id] === true, 'N22-05: „' + v + '“ zählt');
  }
  ok(/«si»/.test(q169.prompt) && /«si»/.test(q171.prompt), '169/171: Aufgabe sagt, dass „si“ mitgeschrieben werden darf');
}

// N22-06 (P2): 128 nimmt die Fortsetzung der Novelle – kein Satz und keine Lösung aus 097
{
  const x = byId('g-daje-b1b2-128'), q = x.questions[0], t097 = flat(byId('g-daje-b1b2-097').reading.text);
  ok(/^Di faccia a compare Alfio ci \[\[g1\]\] \(stare\) massaro Cola/.test(q.text) && /che tutto il vicinato non parlava d’altro\.$/.test(q.text), '128: Fortsetzung „Di faccia a compare Alfio …“ bis „… non parlava d’altro.“');
  ok(q.text.length > 1500, '128: langer Lückentext');
  const s128 = saetze(q.text);
  ok(s128.length >= 15 && s128.every(s => !t097.includes(s)), '128: kein Satz aus 097');
  const sol = { g1: 'stava', g2: 'era', g3: 'disse', g4: 'fece', g5: 'entrò', g6: 'cominciò', g7: 'rispondeva', g8: 'tirò', g9: 'aveva', g10: 'colse', g11: 'cominciava', g12: 'fingeva', g13: 'mise', g14: 'aprì', g15: 'stava' };
  for (const [g, v] of Object.entries(sol)) ok(gap(q, g).acceptedAnswers[0] === v, '128/' + g + ': Lösung = Form bei Verga (' + v + ')');
  for (const [g, v] of [['g7', 'rispose'], ['g11', 'cominciò'], ['g12', 'finse'], ['g15', 'stette']]) ok(units(q, { [g]: v })[g] === true, '128/' + g + ': auch „' + v + '“');
  for (const [g, v] of [['g3', 'diceva'], ['g8', 'tirava'], ['g13', 'metteva'], ['g2', 'fu']]) ok(units(q, { [g]: v })[g] !== true, '128/' + g + ': nicht „' + v + '“');
  ok(x.sources.some(s => /oldid=3861426/.test(s.url || '') && /Di faccia a compare Alfio/.test(s.citation) && /ungekürzt/.test(s.citation)), '128: Quelle nennt den Abschnitt');
  ok(!/pavoneggiare|imbattersi|maritare/.test(q.text), '128: nicht mehr der Anfang (097)');
}

// N22-07 (P2): 182 q2 – rechts nur das Verb, das Nomen der linken Karte verrät nichts
{
  const q = Q('g-daje-b1b2-182', 'q2');
  ok(q.pairs.every(p => !/\s/.test(p.right)), '182/q2: rechts nur ein Verb');
  ok(q.pairs.every(p => !q.pairs.some(r => r.right.includes(p.left.split(' ').slice(1).join(' ')))), '182/q2: kein Nomen rechts wiederholt');
  ok(JSON.stringify(q.pairs.map(p => p.right)) === JSON.stringify(['pianificare', 'suddividere', 'attuare', 'abbinare', 'aggirare', 'iniziare']), '182/q2: Verben wie vorgeschlagen');
}

// N22-08 (P2) + N22-09 … -13 (P3): Matteotti am amtlichen Protokoll (Atti parlamentari, storia.camera.it) abgeglichen
{
  const x = byId('g-it13-scrittura-s4');
  const [vor, ann] = x.reading.text.split('**Annotazioni**');
  const t = flat(vor).replace(/\*/g, '');
  const src = x.sources.find(s => /storia\.camera\.it/.test(s.url || ''));
  ok(src && src.url === 'https://storia.camera.it/regno/lavori/leg27/sed004.pdf', 'Matteotti: Protokoll-PDF als Quelle');
  ok(/Atti parlamentari, Camera dei deputati, Legislatura XXVII, 1ª sessione, Discussioni, tornata \(seduta\) di venerdì 30 maggio 1924, S\. 57–60 und 64/.test(src.citation), 'Matteotti: Zitierung mit Seiten');
  ok(/gemeinfrei \(amtliches Werk \/ Autor † 1924\)/.test(src.citation) && /Wort für Wort abgeglichen/.test(src.citation), 'Matteotti: gemeinfrei, abgeglichen');
  ok(/oldid=3710903/.test(src.citation) && /[Zz]weitrangig/.test(src.citation), 'Matteotti: Wikisource nur noch zum Vergleich');
  ok(x.sources.filter(s => s.kind === 'external').length === 2, 'Matteotti: Protokoll + Wikipedia (Premessa)');
  // Wortlaut des Protokolls (Stellen, an denen die Wikisource-Fassung abwich)
  for (const stelle of [
    'la dichiarazione fatta esplicitamente dal Governo, ripetuta',
    'la politica o per meglio dire il regime del Governo fascista',
    'perchè ciascun cittadino sapeva a priori che se anche avesse osato',
    'Non c’è offesa, non c’è ingiuria per nessuno in ciò che dico; c’è una descrizione di fatti.',
    'possano esporre in contradditorio con il programma del Governo',
    'altrimenti voi sì, veramente rovinate quella che è l’intima essenza',
    'poichè questo sistema certamente provoca la licenza e la rivolta',
    'ha dimostrato, di saperseli correggere da sè medesimo.',
    'non sa reggersi da sè e deve essere governato con la forza. Molto danno avevano fatto le dominazioni straniere. Ma il nostro popolo',
    // neuer zusammenhängender Abschnitt mit den Zwischenrufen wie im Protokoll
    'A rinforzare tale proposito del Governo, esiste una milizia armata… (Applausi vivissimi e prolungati a destra e grida di «Viva la milizia»)',
    'Voci a destra: Vi scotta la milizia!',
    'Presidente: Onorevole Matteotti si attenga all’argomento.',
    'Onorevole Presidente, forse ella non m’intende; ma io parlo di elezioni.',
    'Voci a destra: E le guardie rosse?',
  ]) ok(t.includes(stelle), 'Matteotti: Wortlaut des Protokolls – ' + stelle.slice(0, 50));
  for (const alt of ['o, per meglio dire,', 'a priori che,', 'in ciò che dico:', 'esporre, in contraddittorio', 'veramente, rovinate', 'dal governo,', 'da sé medesimo']) ok(!t.includes(alt), 'Matteotti: nicht mehr die Wikisource-Lesart „' + alt + '“');
  // Länge wie im Abitur (eA etwa 600–700 Wörter), Regel „circa“
  const w = vor.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu).length;
  ok(w >= 600 && w <= 720, 'Matteotti: Länge eA (circa 600–700): ' + w);
  ok(/al massimo 800 parole nel gA e 1000 nell’eA/.test(x.grammar.rule), 'Matteotti: Regel nennt die Höchstlängen des ISB (Stand Juni 2025)');
  // N22-09: Muster nur mit Fakten aus dem Auszug
  const [b1, b2, b3] = x.questions;
  ok(!/maggioranza/.test(t.replace(/maggioranza il contrario/, '')), 'Auszug: „maggioranza“ nur in „a maggioranza il contrario“');
  ok(!/elezione della maggioranza|elezioni della maggioranza/.test(b1.modelAnswer + b3.modelAnswer), 'N22-09: keine „elezione della maggioranza“ im Muster');
  ok(/ha contestato la validità delle elezioni «in tutte le circoscrizioni»/.test(b3.modelAnswer), 'N22-09: 3.1 wie vorgeschlagen');
  for (const q of x.questions) for (const m of (q.modelAnswer || '').matchAll(/«([^»]+)»/g)) {
    const z = m[1].replace(/[!.]$/, '');
    ok(t.includes(z) || t.includes(z.charAt(0).toUpperCase() + z.slice(1)), 'Matteotti/' + q.id + ': Zitat «' + m[1] + '» im Auszug');
  }
  ok(/«esiste una milizia armata»/.test(b2.modelAnswer) && /«io parlo di elezioni»/.test(b2.modelAnswer), 'B.2: neue Stelle analysiert');
  // N22-10: keine Annotazione für ein Wort, das nicht im Auszug steht; N22-13: „estrema sinistra“ ohne Parteizuordnung
  for (const m of ann.matchAll(/(?:^|· )([^:·\n]+):/g)) {
    const wort = m[1].replace(/\s*\(.*\)$/, '').split(/, | e /)[0].trim();
    if (wort) ok(t.toLowerCase().includes(wort.toLowerCase()), 'Annotazione „' + wort + '“ steht im Auszug');
  }
  ok(!/convalida/.test(ann) && !/i socialisti e i comunisti/.test(ann), 'N22-10/-13: „convalida“ und Parteizuordnung entfernt');
  ok(/l’estrema sinistra: i deputati seduti nei banchi più a sinistra dell’aula/.test(ann), 'N22-13: estrema sinistra = Sitzordnung');
  // N22-11: Premessa ehrlich als bearbeitete Wikipedia-Stelle gekennzeichnet
  ok(/^\*Premessa \(da Wikipedia, adattata\):/.test(x.reading.text), 'N22-11: Premessa (da Wikipedia, adattata)');
  const wp = x.sources.find(s => /Giacomo_Matteotti&oldid=153761914/.test(s.url || ''));
  ok(wp && /^Sachangaben/.test(wp.citation) && /Nach Wikipedia bearbeitet/.test(wp.citation) && /teilweise wörtlich/.test(wp.citation) && !/In eigenen Worten/.test(wp.citation), 'N22-11: Quellenzeile „nach Wikipedia bearbeitet, teilweise wörtlich“');
  ok(!x.draft && ['unchecked', 'checked'].includes(x.reviewStatus), 'Matteotti: sichtbar (Protokoll abgeglichen), aber unchecked');
}

// N22-15 / N22-16: „Due fonti“ – eigener Lehrplanbezug, Frage 5 genauer
{
  const x = byId('g-it12-leseverstehen-s2');
  ok(/Leseverstehen: Sachtexte vergleichen, Quellenkritik \(zwei Wikipedia-Artikel\)$/.test(x.catalog.curriculum) && !/Südtirol/.test(x.catalog.curriculum), 'N22-15: Lehrplanbezug');
  ok(/Südtirol/.test(byId('g-it12-leseverstehen-s1').catalog.curriculum), 'N22-15: s1 behält den Themen-Lehrplanbezug');
  ok(x.questions.some(q => /per quasi ogni misura della vetta/.test(q.prompt)), 'N22-16: „per quasi ogni misura“');
  ok(/l’ultimo dato indicato \(dicembre 2025\) è 4\.807,3 metri/.test(x.questions.find(q => q.modelAnswer).modelAnswer), 'N22-16: Muster neutral');
}

// N22-17: 097 – Aufgabe passt zum Muster (Gedanken und Gesten erlaubt)
{
  const q = Q('g-daje-b1b2-097', 'q1');
  ok(/Non contraddire i fatti del brano; pensieri e piccoli gesti li puoi immaginare\./.test(q.prompt) && !/Resta fedele/.test(q.prompt), 'N22-17: 097-Aufgabe');
}

// N22-18: kein Deutsch im sichtbaren italienischen Text der Kl. 11–13 (Lesetitel, Titel, Aufgaben italienischer Übungen)
{
  const DE = /Mehr Übung|\bgekürzt\b|\bbearbeitet\b|nach Wikipedia|\bAuszug\b/;
  const treffer = [];
  for (const x of gram) { // Build 23: auf alle Klassen ausgedehnt
    if (DE.test(x.title)) treffer.push(x.id + ': title');
    if (x.reading && x.reading.language !== 'de' && DE.test(x.reading.title || '')) treffer.push(x.id + ': reading.title');
    for (const q of x.questions || []) if (q.answerLanguage !== 'de' && DE.test(q.prompt || '')) treffer.push(x.id + '/' + q.id + ': prompt');
  }
  ok(!treffer.length, 'Deutsch im italienischen Text: ' + treffer.join(', '));
  ok(byId('g-daje-b1b2-182').reading.title === 'Itanglese (da Wikipedia, adattato)', '182: Titel italienisch');
  ok(byId('g-it12-leseverstehen-s2').reading.title === 'Due fonti sul Monte Bianco (da Wikipedia, ridotto)', 'Due fonti: Titel italienisch');
  ok(!/Mehr Übung/.test(Q('g-daje-b1b2-171', 'q1').prompt + Q('g-daje-b1b2-171', 'q1').promptHelp) && byId('g-daje-b1b2-171').grammar.kern === false, '171: „Mehr Übung“ nur als Badge (kern:false)');
  // Build 23: Kl. 8–10 ebenfalls italienisch
  ok(!gram.some(x => /\(nach Wikipedia, bearbeitet\)$/.test(x.reading?.title || '')), 'Kl. 8–10: keine deutschen Lesetitel mehr');
}

// Kl. 11: «…» statt „…“ (Prüfwerkzeug werkzeuge/anfuehrungszeichen.py prüft jetzt standardmäßig Kl. 11–13)
{
  ok(/«Lassen»: fare o lasciare\?/.test(byId('g-it11-causativi-l2').title), 'Kl. 11: «Lassen»');
  // Build 39 · Nacharbeit: kein deutscher Ordnungssatz mehr (Regel: keine Übersetzung DE → IT); Vorlage italienisch in «…»
  ok(/Riscrivi con andare \+ participio e metti le parole in ordine\. «Bisogna compilare il modulo in stampatello\.»/.test(byId('g-it11-passivo-andare-m3').questions[0].prompt), 'Kl. 11: italienische Vorlage in «…»');
  ok(/„lassen“/.test(byId('g-it11-causativi-l2').questions[0].promptHelp || ''), 'Kl. 11: deutsche Hilfe behält „…“');
  ok(/„Kannst du/.test(byId('g-it11-sprachmittlung-m1').questions[0].prompt), 'IT → DE: deutsche Aufgabe behält „…“');
  ok(/come «Commedia italiana»/.test(byId('g-it11-arte-s1').reading.text) && /Anführungszeichen \(«…»\) typografisch/.test(JSON.stringify(byId('g-it11-arte-s1').sources)), 'Kl. 11: Lesetext «…», in der Quelle genannt');
  const py = fs.readFileSync(path.join(__dirname, '..', '..', 'werkzeuge', 'anfuehrungszeichen.py'), 'utf8');
  ok(/or \{11, 12, 13\}/.test(py) && /answerLanguage/.test(py), 'Prüfwerkzeug: Kl. 11–13, IT → DE ausgenommen');
}

console.log('korrektur22.test: ' + n + ' Prüfungen bestanden');
