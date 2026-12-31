// Build 19 · Korrektur nach der Nachprüfung von Build 18 (runde19/nachpruefung-b18.md, N19-01 … N19-19).
// Reine Datenprüfung am gebündelten Grundstock (stock-data.js), kein Browser.
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const dist = fs.existsSync('dist/content-contract.js') ? 'dist' : 'docs';
const { scoreAnswer, completionCheck } = require('../' + dist + '/content-contract.js');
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
const J = x => JSON.stringify(x);
let n = 0;
const ok = (cond, msg) => (assert.ok(cond, msg), n++);
const Q = (id, qid) => byId(id).questions.find(q => q.id === qid);
const gap = (q, g, v) => scoreAnswer(q, JSON.stringify({ [g]: v })).units[g] === true;
const item = (q, s, v) => completionCheck(q.items.find(i => i.id === s), v).ok === true;

// ---- P1 ----
// N19-01: Im Auftrag sind passato prossimo UND imperfetto erlaubt – beide Zeiten zählen, wo beides richtiges Italienisch ist.
{
  const q = Q('g-ecco2-scienziate-m2', 'q1');
  for (const [g, list] of [['g2', ['ha studiato', 'studiava']], ['g3', ['ha lavorato', 'lavorava']], ['g7', ['credeva', 'ha creduto', 'ha mai creduto']]])
    for (const v of list) ok(gap(q, g, v), 'N19-01: ' + g + ' „' + v + '“ zählt');
  const alle = { g1: 'è nata', g2: 'studiava', g3: 'lavorava', g4: 'ha scoperto', g5: 'faceva', g6: 'si è laureata', g7: 'ha mai creduto' };
  const r = scoreAnswer(q, JSON.stringify(alle));
  ok(r.got === r.max && r.max === 7, 'N19-01: Varianten der Nachprüfung → volle Punktzahl, war ' + r.got + '/' + r.max);
  ok(!gap(q, 'g7', 'crede') && !gap(q, 'g2', 'studia'), 'N19-01: Präsens bleibt falsch');
  ok(/Anche «studiava», «ha fatto» e «ha mai creduto» sono possibili/.test(q.explanation), 'N19-01: Erklärung nennt die andere Zeit');
}

// N19-02: Satz ohne Beleg in der Quelle („controllato con rigore“) ist aus Text, Fragen und Erklärungen verschwunden.
for (const id of ['g-ecco3-terremoto-m1', 'g-ecco3-terremoto-m2', 'g-ecco3-terremoto-s1']) {
  const p = byId(id);
  ok(!/con rigore|controllat/.test(J(p)), 'N19-02: kein „controllato con rigore“ in ' + id);
  ok(p.reading.text.includes('I fondi per la ricostruzione sono stati gestiti da Zamberletti insieme alla Regione, in collaborazione con i comuni. Poi la Regione ha gestito le risorse con attenzione ed efficienza.'), 'N19-02: quellennaher Satz in ' + id);
  ok(['unchecked', 'checked'].includes(p.reviewStatus), 'reviewStatus unchecked: ' + id);
}
{
  ok(/La Regione ha gestito le risorse con attenzione ed efficienza; in circa dieci anni/.test(Q('g-ecco3-terremoto-m1', 'q4').explanation), 'N19-02: m1 q4 Erklärung');
  const q = Q('g-ecco3-terremoto-m2', 'q2');
  const s3 = q.items.find(i => i.id === 's3');
  ok(/^La Regione gestiva le risorse con attenzione\. → Le risorse$/.test(s3.start), 'N19-02: m2 q2 s3 neuer Satz');
  for (const v of ['erano gestite dalla Regione con attenzione', 'venivano gestite dalla Regione con attenzione', 'Venivano gestite dalla Regione con attenzione.', 'erano gestite con attenzione dalla Regione'])
    ok(item(q, 's3', v), 'N19-02: s3 „' + v + '“');
  for (const v of ['gestiva le risorse', 'erano gestito dalla Regione con attenzione', 'erano gestite con attenzione']) ok(!item(q, 's3', v), 'N19-02: s3 falsch bleibt falsch „' + v + '“');
  ok(/risorse → gestite/.test(q.explanation) && /erano gestite \/ venivano gestite/.test(q.explanation), 'N19-02: Erklärung q2');
}

// N19-03: «Cuore» – Auszug quellentreu; jede Auslassung mit […], Zitierzeile nennt Kürzung und Auslassungen.
// Wikisource (gemeinfrei), Cuore (1889), „Il primo giorno di scuola“, oldid 3681334 – Wortlaut wie im Original (Dialogstriche);
// der im Auszug nicht übernommene Mittelteil ist hier durch „[Absatz gekürzt]“ ersetzt.
const CUORE =
  'Oggi primo giorno di scuola. Passarono come un sogno quei tre mesi di vacanza in campagna! Mia madre mi condusse questa mattina alla Sezione Baretti a farmi inscrivere per la terza elementare: io pensavo alla campagna e andavo di mala voglia. Tutte le strade brulicavano di ragazzi; le due botteghe di libraio erano affollate di padri e di madri che compravano zaini, cartelle e quaderni, e davanti alla scuola s’accalcava tanta gente che il bidello e la guardia civica duravan fatica a tenere sgombra la porta. Vicino alla porta, mi sentii toccare una spalla: era il mio maestro della seconda, sempre allegro, coi suoi capelli rossi arruffati, che mi disse: — Dunque, Enrico, siamo separati per sempre? — Io lo sapevo bene; eppure mi fecero pena quelle parole. Entrammo a stento. Signore, signori, donne del popolo, operai, ufficiali, nonne, serve, tutti coi ragazzi per una mano e i libretti di promozione nell’altra, empivan la stanza d’entrata e le scale, facendo un ronzio che pareva d’entrare in un teatro. ' +
  'Lo rividi con piacere quel grande camerone a terreno, con le porte delle sette classi, dove passai per tre anni quasi tutti i giorni. [Absatz gekürzt] Il mio piccolo fratello fu messo nella classe della maestra Delcati; io dal maestro Perboni, su al primo piano. ' +
  'Alle dieci eravamo tutti in classe: cinquantaquattro: appena quindici o sedici dei miei compagni della seconda, fra i quali Derossi, quello che ha sempre il primo premio. Mi parve così piccola e triste la scuola pensando ai boschi, alle montagne dove passai l’estate! Anche ripensavo al mio maestro di seconda, così buono, che rideva sempre con noi, e piccolo, che pareva un nostro compagno, e mi rincresceva di non vederlo più là, coi suoi capelli rossi arruffati. Il nostro maestro è alto, senza barba, coi capelli grigi e lunghi, e ha una ruga diritta sulla fronte; ha la voce grossa, e ci guarda tutti fisso, l’un dopo l’altro, come per leggerci dentro; e non ride mai. Io dicevo tra me: — Ecco il primo giorno. Ancora nove mesi. Quanti lavori, quanti esami mensili, quante fatiche! — Avevo proprio bisogno di trovar mia madre all’uscita, e corsi a baciarle la mano. Essa mi disse: — Coraggio Enrico! Studieremo insieme. — E tornai a casa contento. Ma non ho più il mio maestro, con quel sorriso buono e allegro, e non mi par più bella come prima la scuola.';
{
  // offengelegte Modernisierungen (Zitierzeile) rückgängig machen, dann muss jeder Satzteil zwischen zwei […] wörtlich in der Vorlage stehen
  const MOD = [['iscrivere', 'inscrivere'], ['riempivano', 'empivan'], ['facevano fatica', 'duravan fatica'], ['si accalcava', 's’accalcava']];
  const flat = s => s.replace(/[«»—]/g, ' ').replace(/\s+/g, ' ').replace(/ ([.,;:!?])/g, '$1').trim();
  const SRC = flat(CUORE);
  for (const id of ['g-ecco3-romanzo-m1', 'g-ecco3-romanzo-m2']) {
    const p = byId(id);
    let t = p.reading.text.split('**Parole utili**')[0].replace(/^17, lunedì\.\s*/, '');
    for (const [a, b] of MOD) t = t.split(a).join(b);
    t = t.replace(/insieme»\./, 'insieme.»').replace(/([.!?])»\./g, '$1»');
    const teile = t.split('[…]').map(flat).filter(Boolean);
    ok(teile.length >= 2, 'N19-03: Auslassung mit […] markiert (' + id + ')');
    for (const teil of teile) for (const satz of teil.split(/(?<=[.!?])\s+(?=[A-ZÈ])/)) ok(SRC.includes(satz), 'N19-03: Satz steht so in der Vorlage (' + id + '): ' + satz.slice(0, 70));
    ok(p.reading.text.includes('così buono, che rideva sempre con noi, e piccolo, che pareva un nostro compagno, e mi rincresceva di non vederlo più là, coi suoi capelli rossi arruffati.'), 'N19-03: Halbsatz mit «piccolo» wieder da');
    ok(p.reading.text.includes('ufficiali, nonne, serve, tutti'), 'N19-03: «serve» wieder da');
    const cit = p.sources.map(s => s.citation).join(' ');
    ok(/gekürzt/.test(cit) && /Auslassungen mit \[…\] markiert/.test(cit) && /oldid=3681334/.test(J(p.sources)), 'N19-03: Zitierzeile nennt Kürzung und Auslassungen');
  }
  const q3 = Q('g-ecco3-romanzo-m1', 'q3');
  ok(q3.options.some(o => o.text === 'Piccolo e allegro, come un compagno.') && q3.correctOptionId !== q3.options.find(o => o.text.startsWith('Piccolo')).id, 'N19-03: o1 ist textgestützter Ablenker');
}

// N17-03 erweitert (N19-03): Zitate in «…» in Erklärungen von Verstehensfragen (Fragen mit Beleg „evidence“) müssen wörtlich
// im Lesetext stehen – in ALLEN Paketen mit Lesetext. Ausnahme: Titel einer anderen Quelle („voce «…»“).
{
  const norm = s => String(s).toLowerCase().replace(/['’]/g, '’').replace(/[*_“”"]/g, '').replace(/\s+/g, ' ');
  let geprueft = 0;
  const fehlt = [];
  for (const x of gram) {
    if (!x.reading) continue;
    const T = norm(x.reading.text);
    for (const q of x.questions || []) {
      if (!q.evidence) continue;
      const e = String(q.explanation || '');
      for (const m of e.matchAll(/«([^»]+)»/g)) {
        if (/\b(?:voce|significa)\s*$/i.test(e.slice(0, m.index))) continue;
        for (const teil of norm(m[1]).split(/…|\.\.\.|\[…\]/)) {
          const t = teil.trim().replace(/^[,.;:!?]+|[,.;:!?]+$/g, '').trim();
          if (!t) continue;
          geprueft++;
          if (!T.includes(t)) fehlt.push(x.id + '/' + q.id + ': «' + t + '»');
        }
      }
    }
  }
  ok(geprueft > 80, 'N19-03: Zitate in Erklärungen geprüft: ' + geprueft);
  ok(!fehlt.length, 'Zitat in einer Erklärung steht nicht im Lesetext: ' + fehlt.join(' · '));
}

// ---- P2 ----
// N19-04: kein „è scritto più di … fa“, kein „in 10ª/11ª classe basta riconoscerlo“
ok(!gram.some(p => /è scritto più di \d+ anni fa/.test(J(p))), 'N19-04: „è stato scritto“');
ok(/Il libro è stato scritto più di 130 anni fa/.test(byId('g-ecco3-romanzo-m1').grammar.rule), 'N19-04: Passiv im rule');
ok(!gram.some(p => /\d+ª classe basta riconoscer/.test(J(p))), 'N19-04: kein „in 11ª classe basta riconoscerlo“');
for (const id of ['g-it11-societa-m1', 'g-it11-societa-m2', 'g-it11-societa-s1']) ok(/per ora basta \*\*riconoscerlo\*\*/.test(byId(id).grammar.rule), 'N19-04: ' + id);

// N19-05: Der Vergleich mit Enrico steht im Auftrag, nicht nur in der Checkliste
ok(/confronta in una frase la tua giornata con quella di Enrico/.test(Q('g-ecco3-romanzo-m1', 'q5').prompt), 'N19-05');

// N19-06: Zeitlinie (Rückkehr bis 31.3.1980), Muster ohne Trapassato ohne Bezugspunkt
{
  const q = byId('g-ecco3-terremoto-s1').questions[0];
  ok(/Nel marzo 1980, dopo anni difficili, torni nel tuo paese, in un villaggio di case prefabbricate/.test(q.prompt) && !/primavera del 1980/.test(q.prompt), 'N19-06: Auftrag');
  ok(/^Gemona, marzo 1980/.test(q.modelAnswer) && !/aprile 1980|aveva tremato|era stata danneggiata/.test(q.modelAnswer), 'N19-06: Muster');
  ok(/La terra ha tremato di nuovo e la nostra casa è stata danneggiata\./.test(q.modelAnswer), 'N19-06: passato prossimo');
}

// N19-07: klare Situation (Austausch in Bologna, Mail an den Comune di Bologna)
{
  const q = byId('g-ecco2-sagre-s1').questions[0];
  ok(/Durante lo scambio a Bologna/.test(q.prompt) && /Comune di Bologna/.test(q.prompt), 'N19-07: Auftrag');
  ok(/un Gymnasium di Monaco/.test(q.modelAnswer) && !/liceo Galilei/.test(q.modelAnswer), 'N19-07: Muster');
}

// N19-08: Tabelle – übliche Schreibweisen zählen (Zeichen „ca.“, Dezimalpunkt, Prozentzeichen)
{
  const q = Q('g-ecco3-nordsud-m1', 'q1');
  const c = (id, v) => scoreAnswer(q, JSON.stringify({ [id]: v })).units[id] === true;
  for (const v of ['423', 'circa 423', 'ca. 423', '422,6', '422.6']) ok(c('c3', v), 'N19-08: c3 „' + v + '“');
  for (const v of ['120', 'circa 120', 'ca. 120', '119,7', '119.7']) ok(c('c4', v), 'N19-08: c4 „' + v + '“');
  for (const v of ['4,9 %', '4,9%', '4.9', '4.9 %', '4.9%', '4,9 per cento']) ok(c('c5', v), 'N19-08: c5 „' + v + '“');
  for (const v of ['14,6 %', '14.6', '14.6 %', '14,6 per cento']) ok(c('c6', v), 'N19-08: c6 „' + v + '“');
  for (const [id, v] of [['c3', '120'], ['c5', '14,6'], ['c6', '23,4 %']]) ok(!c(id, v), 'N19-08: falsch bleibt falsch ' + id + ' ' + v);
}

// N19-09: 14,6 % (Kalabrien) belegt Wikipedia mit Eurostat, nicht mit ISTAT
for (const id of ['g-ecco3-nordsud-m1', 'g-ecco3-nordsud-s1']) {
  const p = byId(id);
  ok(!/Secondo l’ISTAT/.test(J(p)) && /Secondo Eurostat, nel 2022 il tasso di disoccupazione in Calabria/.test(p.grammar.rule), 'N19-09: rule ' + id);
}
ok(/in Calabria \(Eurostat\)/.test(Q('g-ecco3-nordsud-m1', 'q1').explanation), 'N19-09: m1 q1 Erklärung');
ok(/Fonte: Wikipedia \(dati ISTAT ed Eurostat\)\./.test(byId('g-ecco3-nordsud-s1').questions[1].modelAnswer), 'N19-09: Muster s1');

// N19-10: (non) sono d’accordo nur bei Meinungen, nicht bei falschen Tatsachen
{
  const q = Q('g-ecco1-feste-m1', 'q6');
  ok(!/ragazza giovane e bella|viene dal tedesco/.test(q.text), 'N19-10: Tatsachen-Sätze entfernt');
  ok(/Secondo me a Ferragosto è meglio restare in città\.»\nTu: «\[\[g1\]\]: in città fa troppo caldo!»/.test(q.text), 'N19-10: g1 Meinung');
  ok(/Per me la Befana fa un po’ paura\.»\nTu: «\[\[g4\]\]: è una vecchietta simpatica!»/.test(q.text), 'N19-10: g4 Meinung');
  ok(q.gaps.find(g => g.id === 'g1').answer === 'Non sono d’accordo' && q.gaps.find(g => g.id === 'g4').answer === 'Non sono d’accordo', 'N19-10: Lösung bleibt');
  ok(/Ma no, non è vero!/.test(q.explanation), 'N19-10: Hinweis auf „Ma no, non è vero“');
}

// ---- P3 ----
ok(/^Secondo molti, «feriae Augusti» è l’origine del nome «Ferragosto»\./.test(Q('g-ecco1-feste-m1', 'q3').explanation), 'N19-11');
{
  // N19-12: einheitlich – beim Indikativ genügt die Zeit, beim congiuntivo muss der Modus stehen
  const q = Q('g-daje-b1b2-152', 'q1');
  for (const [g, v] of [['g3', 'passato prossimo'], ['g5', 'presente'], ['g11', 'presente'], ['g5', 'presente indicativo'], ['g3', 'passato prossimo (indicativo)'], ['g1', 'articolo indeterminato'], ['g1', 'articolo indeterminativo'], ['g10', 'articolo determinato']])
    ok(gap(q, g, v), 'N19-12: ' + g + ' „' + v + '“');
  for (const [g, v] of [['g8', 'presente'], ['g12', 'presente'], ['g4', 'imperfetto']]) ok(!gap(q, g, v), 'N19-12: congiuntivo ohne Modus falsch ' + g);
  ok(/per l’indicativo basta il tempo/.test(q.prompt), 'N19-12: Auftrag sagt es');
}
{
  const q = Q('g-ecco2-sanremo-m1', 'q6');
  for (const v of ['undicesimo', 'all’undicesimo', "all'undicesimo"]) ok(gap(q, 'g6', v), 'N19-13: „' + v + '“');
}
ok(Q('g-ecco2-scienziate-m1', 'q3').prompt === 'Abbina ogni anno all’evento corrispondente.', 'N19-14');
{
  const q = Q('g-ecco2-sagre-m2', 'q1');
  ok(!/Comincia si|pulisce si|tutti insieme/.test(J(q)), 'N19-15: unmögliche Formen entfernt');
  ok(J(q.gaps.find(g => g.id === 'g7').options) === J(['si pulisce', 'si puliscono', 'pulisce']), 'N19-15: g7 Optionen');
  ok(/dopo la festa \[\[g7\]\] il cortile, va bene\?/.test(q.text), 'N19-15: g7 Satz');
}
{
  const m = byId('g-ecco1-personaggi-s1').questions[0].modelAnswer;
  ok(!/studiato musica/.test(m) && /Ho scritto anche «La traviata»\./.test(m), 'N19-16');
  ok(byId('g-ecco1-personaggi-s1').reading.text.includes('«La traviata»'), 'N19-16: steht im Text');
}
ok(/La densità di popolazione della Lombardia è \[\[g2\]\] di quella della Calabria\./.test(Q('g-ecco3-nordsud-s1', 'q1').text), 'N19-17');

// N19-18: passato remoto erst Jgst. 11 (LehrplanPLUS It10 nennt es nicht) – Zuordnung nur als Vorgriff unter „Mehr Übung“,
// im Kern eine Aufgabe zur indirekten Rede II (Jgst. 10) an Sätzen aus dem Text.
{
  const m1 = byId('g-ecco3-romanzo-m1'),
    m2 = byId('g-ecco3-romanzo-m2');
  ok(!m1.questions.some(q => q.type === 'matching'), 'N19-18: keine Remoto-Zuordnung im Kern');
  ok(m1.grammar.kern !== false && m2.grammar.kern === false, 'N19-18: m2 nur „Mehr Übung“');
  ok(/^Anticipo: il passato remoto lo studierai più avanti/.test(m2.questions[0].prompt) && /Vorgriff auf Klasse 11/.test(m2.questions[0].promptHelp), 'N19-18: Vorgriff gekennzeichnet');
  ok(m2.questions[0].type === 'matching' && m2.questions[0].pairs.length === 8, 'N19-18: Zuordnung erhalten');
  ok(['unchecked', 'checked'].includes(m2.reviewStatus) && m2.reading && m2.reading.text === m1.reading.text, 'N19-18: m2 mit demselben Text, unchecked');
  const q = Q('g-ecco3-romanzo-m1', 'q4');
  ok(q.type === 'sentence_completion', 'N19-18: q4 indirekte Rede');
  for (const [s, v] of [['s1', 'se erano separati per sempre'], ['s1', 'se fossero separati per sempre'], ['s2', 'avrebbero studiato insieme'], ['s3', 'non aveva più il suo maestro']]) ok(item(q, s, v), 'N19-18: ' + s + ' „' + v + '“');
  for (const [s, v] of [['s1', 'se siamo separati per sempre'], ['s2', 'studieranno insieme'], ['s3', 'non ho più il mio maestro']]) ok(!item(q, s, v), 'N19-18: falsch bleibt falsch ' + s);
  ok(/Lo studierai più avanti; per ora basta \*\*riconoscerlo\*\*/.test(m1.grammar.rule) && /Discorso indiretto/.test(m1.grammar.rule), 'N19-18: Merkkasten');
  ok(/indirekte Rede II/.test(m1.catalog.curriculum), 'N19-18: Lehrplanbezug');
}
ok(/la mia famiglia ospitante \(la famiglia di Giulia\)/.test(byId('g-ecco3-narrazione-s4').questions.map(q => q.modelAnswer || '').join(' ')), 'N19-19');

// Owner-Regeln: geänderte Pakete unchecked, typografische Apostrophe in sichtbaren Texten
const GEAENDERT = ['g-ecco1-feste-m1', 'g-ecco1-personaggi-s1', 'g-ecco2-sagre-m2', 'g-ecco2-sagre-s1', 'g-ecco2-sanremo-m1', 'g-ecco2-scienziate-m1', 'g-ecco2-scienziate-m2', 'g-ecco3-terremoto-m1', 'g-ecco3-terremoto-m2', 'g-ecco3-terremoto-s1', 'g-ecco3-nordsud-m1', 'g-ecco3-nordsud-s1', 'g-ecco3-romanzo-m1', 'g-ecco3-romanzo-m2', 'g-it11-societa-m1', 'g-it11-societa-m2', 'g-it11-societa-s1', 'g-ecco3-narrazione-s4', 'g-daje-b1b2-152'];
for (const id of GEAENDERT) {
  const p = byId(id);
  ok(['unchecked', 'checked'].includes(p.reviewStatus), 'reviewStatus unchecked: ' + id);
  const sichtbar = J([p.reading && p.reading.text, p.grammar.rule, p.questions.map(q => [q.prompt, q.text, q.explanation, q.modelAnswer, q.options, q.pairs, q.items && q.items.map(i => [i.start, i.modelAnswer])])]);
  ok(!/[A-Za-zÀ-ú]'[A-Za-zÀ-ú]/.test(sichtbar), 'typografische Apostrophe: ' + id);
}

console.log('korrektur19.test: ' + n + ' Prüfungen bestanden');
