// Build 18 · Lehrplanthemen Klasse 8/9 (UEBERGABE-OPUS.md 7k-b18-themen89): Feste, Geografie, Persönlichkeiten (Kl. 8),
// sagre, Made in Italy, Naturwissenschaftlerinnen, Sanremo, Latein → Italienisch (Kl. 9). Je Thema: echter Text
// (it.wikipedia, feste Version, CC BY-SA 4.0, „bearbeitet für die Übung (vereinfacht)“) → geschlossene Fragen mit Beleg →
// Sprachaufgabe zur Grammatik des Jahrgangs → freie Schreibaufgabe mit Muster und abhakbarer Prüfliste.
// Reine Datenprüfung, kein Browser.
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const dist = fs.existsSync('dist/content-contract.js') ? 'dist' : 'docs';
const root = path.resolve(dist, '../..');
const c = {};
vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(dist, 'stock-data.js'), 'utf8').replace(/^'use strict';/, '').replace(/^const /gm, 'var ') + ';this.v=STOCK_PACKAGES;', c);
const stock = c.v;
const byId = id => stock.find(x => x.id === id);
let n = 0;
const ok = (cond, msg) => (assert.ok(cond, msg), n++);

const THEMEN = {
  'ecco1-feste': { grade: 8, ids: ['m1', 's1'], quellen: ['Befana&oldid=153873742', 'Ferragosto&oldid=153600305'] },
  'ecco1-geografia': { grade: 8, ids: ['m1', 's1'], quellen: ['Geografia_dell%27Italia&oldid=153304491', 'Appennini&oldid=153602173'] },
  'ecco1-personaggi': { grade: 8, ids: ['m1', 'm2', 's1'], quellen: ['Dante_Alighieri&oldid=153961096', 'Leonardo_da_Vinci&oldid=153861852', 'Galileo_Galilei&oldid=153723213', 'Giuseppe_Verdi&oldid=153926241'] },
  'ecco2-sagre': { grade: 9, ids: ['m1', 'm2', 's1'], quellen: ['Sagra_(festa)&oldid=151822423'] },
  'ecco2-made-in-italy': { grade: 9, ids: ['m1', 's1'], quellen: ['Made_in_Italy&oldid=153912327'] },
  'ecco2-scienziate': { grade: 9, ids: ['m1', 'm2', 's1'], quellen: ['Rita_Levi-Montalcini&oldid=153727981', 'Margherita_Hack&oldid=153923879'] },
  'ecco2-sanremo': { grade: 9, ids: ['m1', 's1'], quellen: ['Festival_di_Sanremo&oldid=153927233'] },
  'ecco2-latino-italiano': { grade: 9, ids: ['m1', 's1'], quellen: ['Lingua_italiana&oldid=153320436'] },
};
const NEU = Object.entries(THEMEN).flatMap(([t, d]) => d.ids.map(s => 'g-' + t + '-' + s));
ok(NEU.length === 19, '19 neue Pakete');

const parse = s => {
  const t = String(s || '').trim();
  const h = /^(Controlla|Prüfe selbst)\s*:\s*/i.exec(t);
  if (!h) return null;
  const parts = t.slice(h[0].length).split(/\s*\((\d)\)\s+/).filter(Boolean);
  return parts.length >= 4 && parts.length % 2 === 0 ? parts.length / 2 : null;
};
const wp = require(path.join(root, 'werkzeuge/wortschatzprofil.cjs'));
const LEX = { 8: wp.lexicon(8), 9: wp.lexicon(9) };
const quellenDoc = fs.readFileSync(path.join(root, 'uebergabe/QUELLEN-LIZENZEN.md'), 'utf8');

for (const [topic, d] of Object.entries(THEMEN)) {
  const pk = d.ids.map(s => byId('g-' + topic + '-' + s));
  ok(pk.every(Boolean), topic + ': alle Pakete im Katalog');
  for (const x of pk) {
    ok(x.catalog.grade === d.grade && x.grammar.topic === topic, x.id + ': Klasse ' + d.grade + ', Thema ' + topic);
    ok(['unchecked', 'checked'].includes(x.reviewStatus), x.id + ': reviewStatus gesetzt');
    ok(/^LehrplanPLUS .*Jgst\. [89] · (Themengebiete|Sprachreflexion)/.test(x.catalog.curriculum || ''), x.id + ': Lehrplanbezug markiert');
    ok(x.catalog.textbook.unit === 'Extra · Lehrplanthemen', x.id + ': unter „Extra · Lehrplanthemen“ (kein Lehrwerkthema)');
    const it = JSON.stringify(x.questions) + (x.reading?.text || '') + x.title;
    ok(!/[A-Za-zÀ-ÿ]'[A-Za-zÀ-ÿ]/.test(it), x.id + ': typografische Apostrophe');
    // Lesetext: echte Quelle mit fester Version
    if (x.reading) {
      ok(/\(da Wikipedia, adattato\)$/.test(x.reading.title) && !x.reading.origin, x.id + ': Lesetext als bearbeitete Fremdquelle gekennzeichnet');
      const ext = x.sources.filter(s => s.kind === 'external');
      ok(ext.length === d.quellen.length, x.id + ': ' + d.quellen.length + ' Quelle(n)');
      for (const q of d.quellen) {
        const s = ext.find(e => e.url === 'https://it.wikipedia.org/w/index.php?title=' + q);
        ok(s && s.rights === 'cleared', x.id + ': Quelle ' + q);
        ok(/CC BY-SA 4\.0/.test(s.citation) && /bearbeitet für die Übung \(vereinfacht/.test(s.citation) && /derselben Lizenz/.test(s.citation) && /Versionsgeschichte/.test(s.citation), x.id + ': Zitierzeile ' + q);
        ok(quellenDoc.includes('oldid ' + q.split('oldid=')[1]), q + ': in QUELLEN-LIZENZEN.md');
      }
      ok(/\n\*\*Parole utili:\*\* /.test(x.reading.text), x.id + ': Glossen unter dem Text');
      const p = wp.profil(x.reading.text, LEX[d.grade]);
      ok(p.anteil <= 0.1, `${x.id}: Wortschatzprofil ${(p.anteil * 100).toFixed(1)} % ≤ 10 % (${[...new Set(p.unbekannt)].join(', ')})`);
    }
  }
  // Progression je Thema: Text → geschlossene Fragen mit Beleg → Sprachaufgabe → freie Aufgabe
  const qs = pk.flatMap(x => x.questions);
  const belegt = qs.filter(q => ['single_choice', 'true_false', 'matching', 'categorize'].includes(q.type) && q.evidence);
  ok(belegt.length >= 3 || (topic === 'ecco2-latino-italiano' && belegt.length >= 2), topic + ': geschlossene Verstehensfragen mit Beleg (' + belegt.length + ')');
  ok(qs.some(q => ['gap_choice', 'gap_fill', 'categorize', 'matching'].includes(q.type) && !q.evidence) || topic === 'ecco2-latino-italiano', topic + ': Sprachaufgabe');
  const frei = qs.filter(q => q.type === 'open_answer');
  ok(frei.length === 1, topic + ': genau eine freie Schreibaufgabe');
  for (const q of frei) {
    ok(q.modelAnswer.split(/\s+/).length >= 40, topic + ': Mustertext vorhanden');
    ok(parse(q.explanation) === 4 && parse(q.explanationHelp) === 4 && /\*\*[^*]+:\*\*/.test(q.explanation), topic + ': Prüfliste „Controlla: (1) … (4)“ mit Labels');
    ok(/\d{2}–\d{2,3} parole/.test(q.prompt), topic + ': Umfang angegeben');
    const w = q.modelAnswer.replace(/^Intervista immaginata\n/, '').split(/\s+/).filter(Boolean).length;
    const [a, b] = q.prompt.match(/(\d{2})–(\d{2,3}) parole/).slice(1).map(Number);
    ok(w >= a - 5 && w <= b + 5, `${topic}: Muster hält den Umfang ein (${w} Wörter, ${a}–${b})`);
  }
  // Auswahl-Lücken: genau eine Lösung, Optionen verschieden
  for (const q of qs.filter(q => q.type === 'gap_choice'))
    for (const g of q.gaps) ok(new Set(g.options).size === g.options.length && g.options.includes(g.answer), topic + ': Optionen eindeutig ' + g.id);
  // Zuordnen: Ablenker passt zu keinem Paar
  for (const q of qs.filter(q => q.type === 'matching')) ok(!(q.distractors || []).some(dd => q.pairs.some(p => p.right === dd)), topic + ': Ablenker ist kein Paar');
}

// ---------- Einzelprüfungen ----------
const txt = id => byId(id).reading.text;
// Fakten aus den Quellen (Stichprobe, wörtlich so in den bearbeiteten Texten)
ok(/Il fiume più lungo d’Italia è il Po \(652 chilometri\)/.test(txt('g-ecco1-geografia-m1')), 'Po 652 km');
ok(/Nella notte tra il 5 e il 6 gennaio/.test(txt('g-ecco1-feste-m1')) && /Il 15 agosto è Ferragosto/.test(txt('g-ecco1-feste-m1')), 'Befana/Ferragosto-Daten');
ok(/Dante Alighieri\*\* è nato a Firenze nel 1265/.test(txt('g-ecco1-personaggi-m1')) && /nel 1642/.test(txt('g-ecco1-personaggi-m1')), 'Lebensdaten Personen');
ok(/nel 1986 ha ricevuto il premio Nobel/.test(txt('g-ecco2-scienziate-m1')) && /Dal 1964 al 1987 ha diretto/.test(txt('g-ecco2-scienziate-m1')), 'Nobel 1986, Triest 1964–1987');
ok(/Una legge del 2003/.test(txt('g-ecco2-made-in-italy-m1')) && /Il 15 aprile 2024 c’è stata la prima giornata nazionale/.test(txt('g-ecco2-made-in-italy-m1')), 'Made in Italy: Gesetz 2003, erste Giornata 2024');
ok(/La prima edizione è cominciata il 29 gennaio 1951/.test(txt('g-ecco2-sanremo-m1')), 'Sanremo 1951');
ok(/Sao ko kelle terre per kelle fini que ki contene trenta anni le possette parte Sancti Benedicti\./.test(txt('g-ecco2-latino-italiano-m1')), 'Placito capuano wörtlich wie in der Quelle');
// „Ferragosto“ < feriae Augusti nur als verbreitete Annahme (Quelle: umstritten)
ok(/Secondo molti, il nome «Ferragosto» viene dal latino/.test(txt('g-ecco1-feste-m1')), 'feriae Augusti als Annahme gekennzeichnet');
// Sanremo: keine Liedtexte – Anführungszeichen enthalten nur Liedtitel, Abschnittsnamen oder Begriffe
const SANREMO_OK = new Set(['Grazie dei fiori', 'Azzurro', 'Volare', 'Big', 'Campioni', 'Nuove proposte', 'Festival della 9B', 'televoto']);
for (const id of ['g-ecco2-sanremo-m1', 'g-ecco2-sanremo-s1']) {
  const all = txt(id) + JSON.stringify(byId(id).questions);
  const zit = [...all.matchAll(/«([^»]+)»/g)].map(m => m[1]);
  ok(
    zit.every(z => SANREMO_OK.has(z) || /^(Festival|Chi vota|la più|la meno|televoto)/.test(z)),
    id + ': keine Liedtexte (Anführungen: ' + zit.join(' | ') + ')',
  );
  ok(/niente testo|nessuna parte del testo/.test(JSON.stringify(byId(id).questions)) || id.endsWith('m1'), id + ': Auftrag schließt Liedtexte aus');
}
// K-11: Konnektoren Kl. 9 und Reaktionen Kl. 8
const made = JSON.stringify(byId('g-ecco2-made-in-italy-m1'));
for (const k of ['non solo', 'ma anche', 'perciò', 'comunque', 'Da una parte', 'dall’altra', 'Tutto sommato']) ok(made.includes(k), 'Konnektor ' + k);
const feste = JSON.stringify(byId('g-ecco1-feste-m1'));
for (const k of ['Hai ragione*', 'Non sono d’accordo*', 'Anch’io*', 'Io no*'].map(s => s.replace('*', ''))) ok(feste.includes(k), 'Reaktion ' + k);
// Distraktoren wirklich falsch (Lehre aus der Nachprüfung von Build 16): keine Kombination zweier Lücken ergibt einen
// richtigen Satz – „Non solo … ma anche“ steht nicht in derselben Zeile wie „Da una parte … dall’altra“
const g = byId('g-ecco2-made-in-italy-m1').questions.find(q => q.type === 'gap_choice');
const zeile = g.text.split('\n').find(l => l.includes('sono di buona qualità'));
const ids = [...zeile.matchAll(/\[\[(g\d+)\]\]/g)].map(m => m[1]);
ok(ids.every(id => !g.gaps.find(x => x.id === id).options.some(o => /^(non solo|ma anche)$/i.test(o))), 'Made in Italy: kein zweites richtiges Konnektorpaar');
// Interview: „Lei“ und Kennzeichnung als erfunden
const sc = byId('g-ecco2-scienziate-s1').questions[0];
ok(/^Intervista immaginata/.test(sc.modelAnswer) && /Le piaceva|Suo/.test(sc.modelAnswer), 'Interview: als erfunden gekennzeichnet, Lei');
ok(!/penso che nell’universo esistono/.test(sc.modelAnswer), 'Interview: „penso che“ + congiuntivo');
// Kl. 8: Lückentext im passato prossimo, Ich-Form (kein Abschreiben des Textes)
const pm2 = byId('g-ecco1-personaggi-m2').questions[0];
ok(pm2.type === 'gap_fill' && pm2.gaps.some(x => x.acceptedAnswers[0] === 'sono nato') && pm2.gaps.some(x => x.acceptedAnswers[0] === 'ho dipinto'), 'personaggi-m2: passato prossimo in der Ich-Form');
// Latein: nur belegte Etymologien (causa, vitium, Placito, Commodilla), keine ungeprüften Wortpaare
const lat = JSON.stringify(byId('g-ecco2-latino-italiano-m1'));
ok(!/aqua|noctem|oculus|lactem/.test(lat), 'Latein: keine unbelegten Etymologien');

console.log('themen89.test: ' + n + ' Prüfungen bestanden');
