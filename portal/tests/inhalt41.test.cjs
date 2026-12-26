// Build 41 · Inhalt (UEBERGABE-OPUS.md 7k-b41-inhalt): Durchsicht Italienisch, Lösungen, Varianten.
// Geprüft mit der echten Bewertung (scoreAnswer) am gebündelten Grundstock: neue Varianten zählen, typische Fehler weiter nicht.
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const dist = fs.existsSync('dist/content-contract.js') ? 'dist' : 'docs';
const { validatePackage, scoreAnswer, completionCheck } = require('../' + dist + '/content-contract.js');
const c = {};
vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(dist, 'stock-data.js'), 'utf8').replace(/^'use strict';/, '').replace(/^const /gm, 'var ') + ';this.v=STOCK_PACKAGES;', c);
const stock = c.v;
let n = 0;
const ok = (cond, msg) => (assert.ok(cond, msg), n++);
const geprueft = new Set();
const frage = (id, qid) => {
  const p = stock.find(x => x.id === id);
  assert.ok(p, 'Paket fehlt: ' + id);
  if (!geprueft.has(id)) {
    geprueft.add(id);
    ok(validatePackage(JSON.parse(JSON.stringify(p))).ok, id + ': validatePackage');
  }
  const q = p.questions.find(x => x.id === qid);
  assert.ok(q, id + ' ' + qid + ' fehlt');
  return q;
};
// Eine Teilantwort (Lücke, Fehler, Satz) bzw. eine Kurzantwort mit der echten Bewertung prüfen
const zaehlt = (q, teil, antwort) => (teil ? scoreAnswer(q, JSON.stringify({ [teil]: antwort })).units[teil] === true : scoreAnswer(q, antwort).got === 1);
const pruefe = (id, qid, teil, richtig, falsch) => {
  const q = frage(id, qid);
  for (const a of richtig) ok(zaehlt(q, teil, a), `${id} ${qid} ${teil || ''}: „${a}“ muss zählen`);
  for (const a of falsch) ok(!zaehlt(q, teil, a), `${id} ${qid} ${teil || ''}: „${a}“ darf nicht zählen`);
};

// 1 · Verbformen in der Erklärung
ok(/va bene anche l’altro tempo/.test(frage('g-ecco2-scienziate-m2', 'q1').explanation), 'Nr. 1: va bene anche l’altro tempo');

// 2 und 23 · Ponte di Rialto (Wikipedia): Numerus berichtigt, falsche Ufer-Angabe gekürzt, Änderung vermerkt
{
  const q = frage('g-daje-b1b2-195', 'q1');
  ok(/\[\[g1\]\] il sestiere di San Marco con quello di San Polo/.test(q.text), 'Nr. 2: il sestiere');
  ok(!/sponda orientale/.test(q.text) && /mercato di Rialto \[…\] fece aumentare/.test(q.text), 'Nr. 23: Ufer-Angabe durch […] ersetzt');
  const z = stock.find(p => p.id === 'g-daje-b1b2-195').sources.find(s => s.kind === 'external').citation;
  ok(/Numerusfehler berichtigt/.test(z) && /gekürzt \(\[…\]\)/.test(z) && /CC BY-SA 4\.0/.test(z), 'Nr. 2: Änderungsvermerk in der Quelle');
}

// 3 · Ordnen zählt genau eine Reihenfolge: kein Auftrag verspricht Varianten
for (const p of stock)
  for (const q of p.questions || [])
    if (q.type === 'ordering' && /variant|alternativ|Möglichkeiten/i.test(q.prompt + ' ' + (q.promptHelp || ''))) assert.fail(`${p.id} ${q.id}: Auftrag verspricht Varianten`);
n++;

// 4, 19 · Ordnen: nur EINE richtige Reihenfolge möglich; Karten verraten già/ancora nicht mehr
const karten = (id, qid, soll) => {
  const q = frage(id, qid);
  ok(q.items.map(i => i.text).join(' | ') === soll, `${id} ${qid}: ${q.items.map(i => i.text).join(' | ')}`);
  const lsg = Object.fromEntries(q.items.map((i, k) => [i.id, k + 1]));
  const r = scoreAnswer(q, JSON.stringify(lsg));
  ok(r.got === r.max && r.max === q.items.length, `${id} ${qid}: Lösung zählt voll`);
  const t = { ...lsg, [q.items[0].id]: 2, [q.items[1].id]: 1 };
  ok(scoreAnswer(q, JSON.stringify(t)).got < r.max, `${id} ${qid}: vertauscht zählt nicht voll`);
};
karten('g-daje-202-173', 'q4s1', 'Sabato tutti i | servizi | riprendono | normalmente.');
karten('g-daje-202-051', 'q3s1', 'Mio | fratello | dorme | ancora.');
karten('g-daje-202-079', 'q1s1', 'Ti | va | di | mangiare | qualcosa | dopo?');
karten('g-ecco1-non-s1', 'q3', 'Oggi | i ragazzi | non | sono | a scuola.');
karten('g-ecco1-quando-perche-s1', 'q3', 'Studio | l’italiano | perché | mi piace | la lingua.');
karten('g-ecco1-gia-ancora-s1', 'q1', 'Non | ho | ancora | fatto i compiti | per domani.');
karten('g-ecco1-gia-ancora-s1', 'q2', 'Abbiamo | già | visto il film.');
karten('g-ecco1-gia-ancora-m4', 'q1', 'Non | ho | ancora | letto il libro.');
karten('g-ecco1-gia-ancora-m4', 'q3', 'Luca | è | già | tornato a casa.');
for (const p of stock.filter(x => /^g-ecco1-gia-ancora-/.test(x.id)))
  for (const q of p.questions.filter(x => x.type === 'ordering'))
    ok(!q.items.some(i => /\S\s+(già|ancora)\b|\b(già|ancora)\s+\S/.test(i.text)), `${p.id} ${q.id}: già/ancora ist eine eigene Karte`);

// 5 · nur eine Zeit möglich
ok(/Adesso invece \(studiare, voi\) \[\[g8\]\]/.test(frage('g-ecco1-passato-prossimo-avere-s2', 'q1').text), 'Nr. 5: Adesso invece');
ok(!/quest’anno/i.test(JSON.stringify(frage('g-ecco1-passato-prossimo-avere-s2', 'q1'))), 'Nr. 5: ohne quest’anno');
pruefe('g-ecco1-passato-prossimo-avere-s2', 'q1', 'g8', ['studiate'], ['avete studiato', 'studiamo']);

// 6 · nulla = niente, wo das Wort nicht vorgegeben ist
pruefe('g-ecco1-negazione-doppia-m3', 'q1', 's3', ['Non vedo nulla', 'Non vedo niente.'], ['Vedo nulla', 'Vedo niente', 'Non vedo nessuno', 'Non vedo qualcosa']);
pruefe('g-ecco1-negazione-doppia-m3', 'q1', 's7', ['Non compro nulla', 'Non compro niente'], ['Compro nulla', 'Non compro nessuno', 'Non compro mai']);
pruefe('g-ecco1-negazione-doppia-s1', 'q1', 'g8', ['nulla', 'niente', 'mai', 'più'], ['nessuno', 'qualcosa']);
pruefe('g-ecco1-qualcuno-qualcosa-s1', 'q1', 'g7', ['non ho mangiato nulla', 'non ho mangiato niente'], ['ho mangiato nulla', 'non ho mangiato qualcosa', 'non ho mangiato nessuno']);
pruefe('g-ecco1-qualcuno-qualcosa-s2', 'q1', 'g3', ['niente', 'nulla'], ['qualcosa', 'nessuno']);
pruefe('g-ecco1-qualcuno-qualcosa-s2', 'q1', 'g6', ['nessuno', 'niente', 'nulla'], ['qualcuno', 'qualcosa']);
pruefe('g-ecco2-negazione-ripasso-s1', 'q1', 'g8', ['Niente è', 'Nulla è'], ['Niente non è', 'Nulla non è', 'Nessuno è']);

// 7 · Kurzantworten: ganzer Satz zählt wie das Bruchstück
pruefe('g-daje-202-092', 'q1r4', '', ['Un laboratorio di fotografia', 'Visiterà un laboratorio di fotografia.', 'Il gruppo visiterà un laboratorio di fotografia', 'Visiteranno un laboratorio di fotografia'], ['Visiterà una mostra di fotografia', 'Il gruppo visita un museo', 'Visiterà la biblioteca']);
pruefe('g-daje-202-007', 'q1r3', '', ['Resta aperta fino alle venti', 'La sala studio resta aperta fino alle 20'], ['Resta aperta fino alle diciotto', 'Alle otto']);
pruefe('g-daje-202-037', 'q1r1', '', ['Officina Foto costa sessanta euro'], ['Sguardi di sabato costa sessanta euro', 'B']);
pruefe('g-daje-202-037', 'q1r4', '', ['Sguardi di sabato comprende tre incontri'], ['Officina Foto comprende tre incontri', 'A']);
pruefe('g-daje-202-052', 'q1r2', '', ['L’accompagna un collega', 'Un collega accompagna Ines'], ['Una collega', 'Sua figlia']);
pruefe('g-daje-202-062', 'q1r1', '', ['Si svolgono nella sala verde'], ['Si svolgono nella sala principale', 'In giardino']);
pruefe('g-daje-202-149', 'q1r3', '', ['Il gruppo partiva verso le nove'], ['Partiva a mezzogiorno', 'Partiva alle dieci']);
pruefe('g-daje-202-194', 'q1r4', '', ['Il gruppo comprende sei persone'], ['Il gruppo comprende due persone', 'Cinque']);
pruefe('g-daje-b1b2-029', 'q1r8', '', ['Lo accompagna sua sorella'], ['Lo accompagna Bianca', 'Suo fratello']);
pruefe('g-daje-202-002', 'q1r5', '', ['Viola vuole leggere uno dei suoi racconti'], ['Vuole leggere una lettera', 'Vuole leggere un fumetto']);
pruefe('g-daje-202-109', 'q1r3', '', ['I primi piedibus in Italia sono nati nel 2001'], ['Sono nati nel 1998', '1992']);

// 8 · Verneinung: beide richtigen Stellungen
pruefe('g-ecco1-negazione-doppia-s1', 'q1', 'g4', ['Nessuno parla', 'Non parla nessuno'], ['Nessuno non parla', 'Parla nessuno', 'Non nessuno parla']);
pruefe('g-ecco2-negazione-ripasso-s1', 'q1', 'g6', ['Neanche io ho', 'Neanch’io ho', 'Non ho neanche io', 'Non ho neanch’io'], ['Neanche io non ho', 'Ho neanche io', 'Anch’io non ho']);

// 9 · Superlativ: Kurzform zählt, der doppelte Artikel (der geübte Fehler) nicht
const SUP = [
  ['s1', ['Il Po è il più lungo d’Italia', 'il fiume più lungo d’Italia', 'il fiume italiano più lungo'], ['il fiume il più lungo d’Italia', 'il fiume italiano il più lungo d’Italia', 'più lungo d’Italia', 'il più lungo']],
  ['s2', ['la più grande d’Italia', 'la più grande città d’Italia'], ['la città la più grande d’Italia', 'la grande d’Italia', 'il più grande d’Italia']],
  ['s3', ['il più alto della classe', 'il ragazzo più alto della classe', 'lo studente più alto della classe', 'l’alunno più alto della classe'], ['il ragazzo il più alto della classe', 'lo studente il più alto della classe', 'più alto della classe', 'il più alto che la classe']],
  ['s4', ['il mese più corto dell’anno', 'il più corto dell’anno', 'il più corto mese dell’anno'], ['il mese il più corto dell’anno', 'più corto mese dell’anno', 'il corto mese']],
  ['s5', ['la migliore della squadra', 'la giocatrice migliore della squadra'], ['la giocatrice la migliore della squadra', 'la più migliore della squadra', 'la meglio della squadra']],
  ['s6', ['l’albergo meno caro della città', 'il meno caro della città'], ['l’albergo il meno caro della città', 'meno caro della città']],
  ['s7', ['la più alta del mondo', 'la montagna più alta del mondo'], ['la montagna la più alta del mondo', 'altissima del mondo']]
];
for (const [s, r, f] of SUP) pruefe('g-ecco2-superlativo-relativo-s2', 'q1', s, r, f);
{
  const q = frage('g-ecco2-superlativo-relativo-s2', 'q1');
  for (const it of q.items) {
    ok(completionCheck(it, it.modelAnswer.replace(/\s*\(Anche:.*$/, ''), q).ok, `superlativo-s2 ${it.id}: Mustersatz zählt`);
    // Build 46 (N45-02): das gesperrte Wort nennt die Meldung selbst; der Tipp sagt die Regel zu genau dieser Sperre
    for (const w of it.reject || []) ok(/articolo/.test(it.rejectHints?.[w] || it.hint), `superlativo-s2 ${it.id}: Tipp zu „${w}“ erklärt den Artikel`);
  }
}
pruefe('g-ecco2-superlativo-relativo-s1', 'q1', 'g4', ['il mese più corto', 'il più corto mese'], ['più corto mese', 'il mese il più corto']);
pruefe('g-ecco2-superlativo-relativo-m1', 'q1', 's3', ['il mese più corto dell’anno', 'il più corto mese dell’anno'], ['il mese il più corto dell’anno', 'il mese più corto nell’anno']);

// 10 · Komparativ
pruefe('g-ecco2-comparativo-s3', 'q1', 's2', ['meno costoso del treno', 'più economico del treno'], ['meno costoso che il treno', 'più costoso del treno']);
pruefe('g-ecco2-comparativo-s3', 'q1', 's3', ['peggio di Sara', 'meno bene di Sara'], ['più peggio di Sara', 'meno buono di Sara', 'peggiore di Sara', 'meno bene che Sara']);
pruefe('g-ecco2-comparativo-s3', 'q1', 's4', ['meno bello del primo', 'peggiore del primo'], ['peggio del primo', 'più peggiore del primo', 'meno bene del primo']);

pruefe('g-ecco2-avverbi-confronto-m2', 'q1', 's2', ['meglio di Anna'], ['più meglio di Anna', 'più bene di Anna']);
pruefe('g-ecco2-avverbi-confronto-m2', 'q1', 's3', ['peggio di me'], ['più peggio di me', 'peggio di io']);
pruefe('g-ecco2-comparativo-s3', 'q1', 's8', ['maggiore di Tommaso', 'più grande di Tommaso'], ['più maggiore di Tommaso', 'minore di Tommaso']);
// -issimo ohne molto: „molto buonissimo“ zählt in keinem Satz
for (const id of ['g-ecco1-superlativo-issimo-l3', 'g-ecco2-superlativo-assoluto-m2'])
  for (const it of frage(id, 'q1').items) pruefe(id, 'q1', it.id, [it.acceptedAnswers[0], it.modelAnswer], ['molto ' + it.acceptedAnswers[0]]);

// 11, 12 · È … ad aver(e) + Partizip; a/ad
pruefe('g-ecco2-messa-rilievo-m2', 'q1', 's1', ['È Marco ad aver rotto la finestra', 'È Marco ad avere rotto la finestra'], ['È Marco aver rotto la finestra', 'È Marco a rotto la finestra', 'Marco ha rotto la finestra']);
pruefe('g-ecco2-messa-rilievo-m2', 'q1', 's7', ['Siamo noi ad aver dipinto il muro'], ['È noi ad aver dipinto il muro', 'Siamo noi che hanno dipinto il muro']);
pruefe('g-ecco2-messa-rilievo-m2', 'q1', 's10', ['Sei tu ad aver avuto l’idea'], ['È tu ad aver avuto l’idea', 'Sei tu che ha avuto l’idea']);
pruefe('g-it11-focalizzazione-s2', 'q1', 's2', ['È stata mia madre ad insegnarmi a nuotare', 'È stata mia madre a insegnarmi a nuotare'], ['È stato mia madre ad insegnarmi a nuotare', 'È stata mia madre insegnarmi a nuotare']);

// 13–16 · Artikel, Wortstellung, Kurzform
pruefe('g-ecco1-avere-s4', 'q1', 's8', ['Marco ha dei fratelli?', 'Marco ha fratelli?'], ['Marco hai dei fratelli?', 'Marco è fratelli?', 'Marco ha dei fratello?']);
pruefe('g-ecco1-avere-s4', 'q1', 's5', ['Hai il cellulare?', 'Hai un cellulare nuovo?'], ['Ha il cellulare?', 'Hai una cellulare?', 'Sei un cellulare?']);
pruefe('g-daje-202-132', 'q5s2', '', ['Le porto io.', 'Le fotografie? Le porto io.'], ['Li porto io.', 'Le fotografie? Li porto io.', 'Lo porto io.']);
pruefe('g-ecco1-che-relativo-s1', 'q2', 's4', ['che mia nonna fa', 'che fa mia nonna'], ['che mia nonna fanno', 'chi fa mia nonna', 'mia nonna fa']);
pruefe('g-ecco2-relativi-ripasso-m2', 'q1', 's9', ['dove molti artisti vivono', 'in cui molti artisti vivono', 'dove vivono molti artisti'], ['che molti artisti vivono', 'cui molti artisti vivono', 'dove molti artisti vive']);
pruefe('g-ecco1-non-s3', 'q1', 's5', ['No, non parlo il francese. Parlo l’inglese.', 'No, non parlo francese. Parlo inglese.'], ['No, non parlo il francese. Parlo il inglese.', 'No, parlo francese.', 'No, non parla francese. Parla inglese.']);
pruefe('g-ecco1-non-s3', 'q1', 's8', ['No, non studio il tedesco. Studio l’italiano.'], ['No, non studio il tedesco. Studio lo italiano.', 'No, studio il tedesco.']);
pruefe('g-ecco1-non-m2', 'q1', 's2', ['No, non parlo spagnolo', 'No, non parlo lo spagnolo'], ['No, non parlo il spagnolo', 'No, parlo non spagnolo']);

// 17, 18 · offene Schlüssel
pruefe('g-daje-b1b2-078', 'q1', 'e5', ['cubetti', 'dadini', 'tocchetti', 'pezzi'], ['pagine', 'spicchio', 'semi']);
pruefe('g-daje-b1b2-047', 'q1', 'e6', ['posto silenzioso', 'posto libero', 'posto tranquillo'], ['posto rumoroso', 'posto rumorosamente', 'posto silenziosamente']);
pruefe('g-daje-b1b2-047', 'q1', 'e3', ['fuori casa', 'lontano da casa'], ['dentro casa', 'a casa', 'vicino a casa']);
pruefe('g-daje-b1b2-066', 'q1', 'g10', ['restassero', 'restino'], ['restano', 'resterebbero', 'resti']);

// 20, 21, 24 · eindeutige Zuordnungen
{
  const l2 = frage('g-ecco1-quando-perche-l2', 'q1');
  ok(l2.pairs.find(p => p.left === 'Quando sono triste,').right === 'piango.', 'Nr. 20: triste → piango');
  ok(frage('g-ecco1-quantita-l2', 'q1').distractors.join() === 'keine Zeit', 'Nr. 21: Ablenker keine Zeit');
  const qa = frage('g-ecco1-qualche-alcuni-l2', 'q1');
  ok(qa.items.some(i => i.text === 'foto (plurale)') && !qa.items.some(i => i.text === 'due foto'), 'Nr. 24: foto (plurale)');
  ok(stock.every(p => !/(\([^()]{3,60}\))\s*\1/.test(JSON.stringify(p))), 'Nr. 24: keine doppelte Klammer im Grundstock');
}

// 22 · Auftrag passt zur Musterlösung
{
  const q = stock.find(p => p.id === 'g-ecco2-quello-s3').questions.find(x => x.type === 'open_answer');
  ok(/5–6 frasi/.test(q.prompt) && /5–6 Sätzen/.test(q.promptHelp), 'Nr. 22: 5–6 Sätze');
  const s = q.modelAnswer.split(/[.!?](?:\s|$)/).filter(x => x.trim()).length;
  ok(s >= 5 && s <= 6, `Nr. 22: Muster hat ${s} Sätze`);
  ok(/participio o dell’ausiliare/.test(frage('g-daje-b1b2-202', 'q1').prompt), 'Nr. 22: Partizip oder Hilfsverb');
}

console.log(`inhalt41.test: ${n} Prüfungen bestanden`);
