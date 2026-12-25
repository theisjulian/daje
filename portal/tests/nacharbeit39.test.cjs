// Build 39 · Nacharbeit (UEBERGABE-OPUS.md 7k-b39-nacharbeit): keine Ordnen-Aufgabe mit deutschem Satz (Regel des
// Inhabers: keine Übersetzungsaufgaben DE → IT). Reine Datenprüfung am gebündelten Grundstock (stock-data.js).
//  1. Die 35 umgestellten Aufgaben (19 aus ecco3, 16 aus it11): italienischer Auftrag, Teile unverändert, Lösung gültig.
//  2. Im ganzen Grundstock: kein Ordnen-Auftrag mit einem deutschen Satz in Anführungszeichen.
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
let n = 0;
const ok = (cond, msg) => (assert.ok(cond, msg), n++);
const byId = id => {
  const x = stock.find(p => p.id === id);
  assert.ok(x, 'Paket fehlt: ' + id);
  return x;
};

// Deutsch erkennen: mindestens zwei häufige Funktionswörter oder Umlaute im zitierten Satz
const DE = /\b(der|die|das|den|dem|und|ich|nicht|ist|wenn|mit|ein|eine|einen|auf|für|dass|sich|wir|ihr|du|er|habe|hat|haben|sind|wird|zu|mich|mir|uns|als|ob|doch|noch|schon|man|nur|von|ins|im|bin|bist|lass|lassen|werden|müssen)\b|[äöüß]/gi;
const deutsch = s => (String(s).match(DE) || []).length >= 2;
const zitate = p => [...String(p).matchAll(/[„«"]([^“»"]+)[“»"]/g)].map(m => m[1]);

// 1 · die umgestellten Pakete
const GEAENDERT = {
  'g-ecco3-statistiche-m3': 4,
  'g-ecco3-congiuntivo-imperfetto-m4': 4,
  'g-ecco3-ipotetico-realta-m3': 4,
  'g-ecco3-ipotetico-passato-m3': 4,
  'g-ecco3-indiretto-passato-m3': 3,
  'g-it11-passivo-andare-m3': 4,
  'g-it11-causativi-m3': 4,
  'g-it11-implicite-m4': 4,
  'g-it11-focalizzazione-m3': 4
};
let summe = 0;
for (const [id, k] of Object.entries(GEAENDERT)) {
  const p = byId(id);
  ok(validatePackage(JSON.parse(JSON.stringify(p))).ok, id + ': validatePackage');
  const ord = p.questions.filter(q => q.type === 'ordering');
  ok(ord.length === k, `${id}: ${k} Ordnen-Aufgaben (gefunden ${ord.length})`);
  for (const q of ord) {
    summe++;
    ok(!zitate(q.prompt).some(deutsch) && !deutsch(q.prompt.replace(/«[^»]*»/g, '')), `${id} ${q.id}: Auftrag ohne deutschen Satz – ${q.prompt}`);
    ok(/^Metti|in ordine/.test(q.prompt), `${id} ${q.id}: italienischer Auftrag „Metti … in ordine“`);
    ok(/Reihenfolge/.test(q.promptHelp || ''), `${id} ${q.id}: deutsche Hilfe vorhanden`);
    // Teile in der richtigen Reihenfolge ergeben volle Punktzahl
    const r = scoreAnswer(q, JSON.stringify(Object.fromEntries(q.items.map((i, k) => [i.id, k + 1]))));
    ok(r && r.got === r.max && r.max > 0, `${id} ${q.id}: richtige Reihenfolge zählt`);
  }
}
ok(summe === 35, `35 umgestellte Ordnen-Aufgaben (gefunden ${summe})`);

// Stichproben: die Lösungssätze sind unverändert (nur der Auftrag ist neu)
const satz = (id, qid) => byId(id).questions.find(q => q.id === qid).items.map(i => i.text).join(' ');
ok(satz('g-ecco3-ipotetico-passato-m3', 'q1') === 'Se avessi saputo della festa, avrei portato una torta.', 'ipotetico-passato q1 Lösung unverändert');
// Build 40 (P2-7): Figur mit Namen statt „mi … sarei tornato“ (kein festes Geschlecht der Lernenden)
ok(satz('g-ecco3-indiretto-passato-m3', 'q3') === 'I cugini gli hanno chiesto quando sarebbe tornato in Sicilia.', 'indiretto-passato q3: Luca statt ich');
ok(satz('g-it11-passivo-andare-m3', 'q3') === 'La domanda andava presentata entro ieri.', 'passivo-andare q3 Lösung unverändert');
ok(/«Quando tornerai in Sicilia\?»/.test(byId('g-ecco3-indiretto-passato-m3').questions.find(q => q.id === 'q3').prompt), 'indiretto-passato q3: direkte Frage als Vorlage');
ok(/Realtà: non sapevo della festa/.test(byId('g-ecco3-ipotetico-passato-m3').questions[0].prompt), 'ipotetico-passato q1: Wirklichkeit als Vorlage');

// 2 · ganzer Grundstock: Ordnen nie mit deutschem Satz
const treffer = [];
for (const p of stock)
  for (const q of p.questions || [])
    if (q.type === 'ordering' && zitate(q.prompt).some(deutsch)) treffer.push(`${p.id} ${q.id}: ${q.prompt.slice(0, 80)}`);
ok(!treffer.length, 'Ordnen-Aufgaben mit deutschem Satz:\n  ' + treffer.join('\n  '));

console.log(`nacharbeit39: ${n} Prüfungen bestanden`);
