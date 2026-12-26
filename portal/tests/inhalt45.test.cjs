// Build 45 · Inhalt (UEBERGABE-OPUS.md 7k-b45-inhalt): Wortschatz, Regelkästen, Lesetexte, Sperren in Satzergänzungen.
// Geprüft mit der echten Bewertung (scoreAnswer, TheisGrading.compare) am gebündelten Grundstock.
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const dist = fs.existsSync('dist/content-contract.js') ? 'dist' : 'docs';
const { validatePackage, scoreAnswer } = require('../' + dist + '/content-contract.js');
const { compare } = require('../' + dist + '/grading.js');
const c = {};
vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(dist, 'stock-data.js'), 'utf8').replace(/^'use strict';/, '').replace(/^const /gm, 'var ') + ';this.v=STOCK_PACKAGES;', c);
const stock = c.v;
let n = 0;
const ok = (cond, msg) => (assert.ok(cond, msg), n++);
const paket = id => {
  const p = stock.find(x => x.id === id);
  assert.ok(p, 'Paket fehlt: ' + id);
  return p;
};
const frage = (id, qid) => {
  const q = paket(id).questions.find(x => x.id === qid);
  assert.ok(q, id + ' ' + qid + ' fehlt');
  return q;
};
const zaehlt = (q, teil, a) => scoreAnswer(q, JSON.stringify({ [teil]: a })).units[teil] === true;

/* 1 · Wortschatz: id unverändert (Lernstand hängt an Paket-id + Eintrags-id), Übersetzungen einzeln wählbar */
const wort = (pid, id) => {
  const w = paket(pid).entries.find(e => e.id === id);
  assert.ok(w, `${pid} ${id} fehlt`);
  return { ...w, language: 'it' };
};
const DE = [
  ['it-ecco1-u1-1a', 'u1-1a-002', ['in', 'an', 'bei']],
  ['it-ecco1-u1-1a', 'u1-1a-003', ['da', 'dort']],
  ['it-ecco3-u3-3a', 'u3-3a-043', ['austeilen', 'verteilen']],
  ['it-ecco3-u4-4b', 'u4-4b-032', ['etw. auf etw. stützen', 'auf etw. gründen', 'basieren auf']],
  ['it-ecco2-u3-3b', 'u3-3b-041', ['der Gleichaltrige', 'die Gleichaltrige', 'die Altersgenossin']],
  ['it-ecco2-u6-6b', 'u6-6b-024', ['fördern', 'promoten', 'befördern']],
  ['it-ecco2-u4-4b', 'u4-4b-010', ['der Reiseführer', 'der Fremdenführer']],
  ['it-ecco1-u7-7a', 'u7-7a-041', ['Los!', 'Herein!']],
  ['it-ecco2-u5-approccio', 'u5-approccio-046', ['im Voraus', 'zu früh']],
  ['it-ecco2-u6-6a', 'u6-6a-036', ['glücklich', 'vom Glück begünstigt']],
  ['it-ecco3-u2-2a', 'u2-2a-013', ['beruflich', 'professionell']],
  ['it-ecco1-u5-5a', 'u5-5a-016', ['für ihr Alter', 'in seinem Alter']],
  ['it-ecco1-u2-2a', 'u2-2a-024', ['der Föhn', 'der Fön']],
  ['it-ecco2-u6-6a', 'u6-6a-030', ['die technische Hochschule', 'die Technische Universität', 'die Ingenieurakademie']]
];
for (const [p, i, l] of DE) for (const a of l) ok(compare(wort(p, i), a, true).status === 'correct', `${p} ${i}: „${a}“ muss zählen`);
ok(compare(wort('it-ecco2-u3-3b', 'u3-3b-041'), 'der Zeitgenosse', true).status !== 'correct', 'coetaneo ist nicht Zeitgenosse');
for (const a of ['ci vuole', 'ci vogliono', 'ci vuole/vogliono']) ok(compare(wort('it-ecco2-u5-approccio', 'u5-approccio-027'), a).status === 'correct', `ci vuole: „${a}“`);
ok(/nicht|avere/.test(wort('it-ecco1-u5-5b', 'u5-5b-033').contrast) && !/unregelmäßig/.test(wort('it-ecco1-u5-5b', 'u5-5b-033').contrast), 'camminare: avere, nicht „unregelmäßig“');
ok(wort('it-ecco1-u4-4b', 'u4-4b-016').target === 'schifo!' && wort('it-ecco3-u4-4b', 'u4-4b-007').translations.join() === 'das Finale', 'schifo! und das Finale: unverändert, Prüfung am Buch');
ok(stock.filter(p => p.kind === 'vocabulary').every(p => p.entries.every(e => (e.usage || '').trim() !== 'hier')), 'kein Hinweis, der nur „hier“ heißt');
// blu steht im Buch zweimal: beide Einträge bleiben (Lernstand)
for (const i of ['u6-approccio-015', 'u6-approccio-028']) ok(wort('it-ecco1-u6-approccio', i).target === 'blu', i);

/* 2 · Regelkästen */
const alleTexte = stock.filter(p => p.kind === 'grammar').map(p => [p.id, JSON.stringify([p.grammar, p.questions])]);
for (const [id, t] of alleTexte) {
  ok(!/-co\s*\/\s*-go\s*→/.test(t), id + ': „-co/-go → -chissimo“ stimmt nicht allgemein');
  if (/verbi di movimento, rimanere|Bewegungsverben, rimanere|\(a, in, da \+ luogo\)/.test(t)) assert.fail(id + ': zu allgemeine Regel');
}
const regel = id => paket(id).grammar.rule + '\n' + (paket(id).grammar.ruleHelp || '');
ok(/simpati\*\*c\*\*issimo/.test(regel('g-ecco1-superlativo-issimo-l1')) && /bianchissimo/.test(regel('g-ecco1-superlativo-issimo-l1')), 'Regel -co');
ok(/camminare, viaggiare, ballare, nuotare_ vogliono \*\*avere\*\*/.test(regel('g-ecco1-passato-prossimo-essere-l1')), 'Regel essere/avere');
ok(/da \+ persona/.test(regel('g-ecco2-ci-ne-l1')) && /nicht „von dort“/.test(regel('g-ecco2-ci-ne-l1')), 'Regel ci');
ok(/digli, dagli/.test(regel('g-ecco1-imperativo-pronomi-l1')), 'Regel Verdopplung: gli nicht');
ok(/z, ps, gn, y \| uno stadio/.test(regel('g-ecco1-articolo-indeterminativo-l1')), 'Regel uno');

/* 3 · Lesetexte */
ok(stock.every(p => !/\b3(60|46|42) condanne/.test(JSON.stringify([p.questions, p.reading, p.entries]))), 'Maxiprocesso: keine umstrittene Zahl');
for (const id of ['g-daje-b1b2-196', 'g-it11-societa-m1', 'g-it11-societa-s1', 'it-glossario-legalita']) {
  ok(/più di 300 condanne/.test(JSON.stringify(paket(id))), id + ': più di 300 condanne');
  ok(paket(id).sources.some(s => /342, 346, 360/.test(s.citation)), id + ': Abweichung der Voci im Quellenvermerk');
}
for (const [id, g] of [['g-daje-b1b2-055', 'g10'], ['g-daje-b1b2-071', 'g8']]) {
  const q = frage(id, 'q1');
  ok(q.text.includes(`«[[${g}]] (volere, io, condizionale) imparare», ho detto, «ma preferirei`), id + ': direkte Rede');
  ok(zaehlt(q, g, 'Vorrei') && !zaehlt(q, g, 'Volevo'), id + ': Vorrei');
}
ok(/giornale che uscisse poche volte all’anno, ma che avesse/.test(frage('g-daje-b1b2-184', 'q1').text), '184: congiuntivo imperfetto');
{
  const q = frage('g-daje-202-045', 'q1');
  ok(/Il progetto però non \[\[g4\]\]/.test(q.text) && zaehlt(q, 'g4', 'deve') && !zaehlt(q, 'g4', 'debba'), '202-045: Kl. 8 ohne congiuntivo');
}
ok(!zaehlt(frage('g-daje-202-167', 'q1'), 'g6', 'Cosi') && zaehlt(frage('g-daje-202-167', 'q1'), 'g6', 'Così'), '202-167: Così mit Akzent');
ok(/verso il 1450/.test(JSON.stringify(paket('g-daje-b1b2-091'))) && /«tra il 1445 e il 1446» → «verso il 1450»/.test(JSON.stringify(paket('g-daje-b1b2-091').sources)), '091: Datierung mit Vermerk');

/* 4 · Sperren: geübte Fehler, die bis Build 41 als richtig zählten (Schlüssel steht IN der Antwort) */
const F = [
  // doppeltes Pronomen
  ['g-ecco1-posizione-pronomi-m3', 's1', 'la voglio comprarla'], ['g-ecco1-posizione-pronomi-m3', 's7', 'non la voglio invitarla'], ['g-ecco1-posizione-pronomi-m1', 's5', 'Ti voglio invitarti'],
  ['g-ecco1-posizione-pronomi-s3', 's2', 'lo comprarlo'], ['g-ecco2-gerundio-ripasso-m3', 's1', 'Lo sto leggendolo'], ['g-ecco2-gerundio-ripasso-m3', 's6', 'Gli stai scrivendogli?'],
  ['g-ecco2-ci-ne-s3', 's9', 'Ci voglio andarci'], ['g-ecco2-pronomi-testo-m2', 's9', 'Lo voglio vederlo'], ['g-ecco1-condizionale-vorrei-m2', 's3', 'Mi potresti aiutarmi?'],
  ['g-it11-riflessivi-m2', 's1', 'mi ho dovuto alzarmi'], ['g-it11-riflessivi-m2', 's4', 'ci abbiamo dovuto prepararci'], ['g-ecco3-ipotetico-realta-m2', 's3', 'ti iscriviti a un corso'],
  ['g-ecco1-oggetto-diretto-indiretto-m2', 's5', 'Gli telefonate loro'],
  // Pronomen und ersetztes Wort
  ['g-ecco1-dare-dire-indiretto-s3', 's1', 'Le regalo un libro a mia madre'], ['g-ecco2-ci-ne-m2', 's8', 'ne parlo tre lingue'], ['g-ecco2-participio-pronomi-s3', 's1', 'L’ho cercata la chiave'],
  ['g-ecco2-partitivo-m2', 's1', 'non ne ho soldi'], ['g-ecco2-cui-m2', 's1', 'con cui esco spesso con lei'], ['g-ecco2-relativi-ripasso-m2', 's5', 'di cui ti ho parlato della canzone'], ['g-it11-relativi-m3', 's5', 'con la quale lavoro con lei'],
  // Artikel, si, mi piace
  ['g-ecco1-possessivi-2-m3', 's1', 'La mia madre si chiama Laura'], ['g-ecco1-possessivi-2-m3', 's5', 'Il nostro padre è medico'], ['g-ecco3-indiretto-passato-m2', 's5', 'la sua zia abitava a Napoli'],
  ['g-ecco2-bello-s2', 's1', 'un bel panorama'], ['g-ecco2-si-ripasso-m2', 's1', 'la gente si beve molto caffè'], ['g-it11-si-m2', 's6', 'uno si è stanchi'],
  ['g-ecco1-mi-piace-m4', 's1', 'A me mi piace la musica'], ['g-ecco1-mi-piace-m4', 's1', 'Io mi piace la musica'], ['g-ecco1-mi-piace-m3', 's2', 'a me non mi piacciono'],
  // Vergleich, Zeit, Zahl
  ['g-ecco2-comparativo-m2', 's4', 'Luca è più simpatico come Matteo'], ['g-ecco2-comparativo-s3', 's5', 'più alta come Chiara'], ['g-ecco2-avverbi-confronto-m2', 's7', 'di più di Paolo'],
  ['g-ecco3-tempo-m2', 's1', 'da due anni fa'], ['g-ecco3-tempo-m2', 's3', 'da tre giorni fa'], ['g-ecco1-orario-m4', 's7', 'Sono l’una e mezza'], ['g-ecco1-orario-m4', 's5', 'È le quattro meno venti'],
  ['g-ecco2-numeri-grandi-s3', 's2', 'un mille'], ['g-ecco1-avere-m2', 's1', 'Ho tredici anni vecchio'],
  // Verkürzung, chi
  ['g-it11-implicite-s2', 's1', 'Siccome non avendo la patente'], ['g-it11-implicite-m3', 's2', 'Dopo arrivati a casa'], ['g-ecco2-infinito-s3', 's1', 'di aver fatto i compiti'], ['g-ecco2-chi-relativo-m1', 's1', 'Le persone chi studia impara'],
  // Hilfsverb und Angleichung (waren schon dicht)
  ['g-ecco1-verbi-con-essere-s2', 's1', 'ha cominciato'], ['g-ecco1-passato-riflessivo-m2', 's2', 'Ti hai divertita alla festa'], ['g-ecco1-passato-riflessivo-m2', 's2', 'Ti sei divertito alla festa'], ['g-ecco1-negazione-doppia-m3', 's3', 'Vedo niente']
];
for (const [id, s, a] of F) {
  const q = paket(id).questions.find(x => x.type === 'sentence_completion' && x.items.some(i => i.id === s && (i.reject || !/posizione-pronomi-s3/.test(id))));
  ok(!zaehlt(q, s, a), `${id} ${s}: „${a}“ darf nicht zählen`);
  const it = q.items.find(i => i.id === s);
  ok(!it.reject || it.hint, `${id} ${s}: Sperre mit Tipp`);
}
// Jede Satzergänzung im ganzen Bestand: mit Sperre zählen alle Lösungen und der Mustersatz weiter
let sperren = 0;
for (const p of stock)
  for (const q of p.questions || [])
    if (q.type === 'sentence_completion')
      for (const it of q.items) {
        if (!it.reject) continue;
        sperren += it.reject.length;
        if (!it.require) for (const a of it.acceptedAnswers) ok(zaehlt(q, it.id, a), `${p.id} ${it.id}: Lösung „${a}“ zählt`);
        const m = (it.modelAnswer || '').split(/ \/ | \| |\s*\(Anche/)[0];
        if (m) ok(zaehlt(q, it.id, m), `${p.id} ${it.id}: Mustersatz „${m}“ zählt`);
      }
ok(sperren >= 326, 'Sperren: ' + sperren);
for (const id of new Set([...F.map(f => f[0]), ...DE.map(d => d[0])])) ok(validatePackage(JSON.parse(JSON.stringify(paket(id)))).ok, id + ': validatePackage');

console.log(`inhalt45.test: ${n} Prüfungen bestanden`);
