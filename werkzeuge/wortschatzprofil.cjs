#!/usr/bin/env node
/* Build 16 (inhalt89, K-03): Wortschatzprofil der italienischen Lesetexte in Klasse 8/9.
   Vergleicht jedes Wort eines Lesetextes mit dem Lernwortschatz des Jahrgangs (grundstock/vocabulary/it-ecco1-* für
   Klasse 8, dazu it-ecco2-* für Klasse 9), den Verbformen aus verbs.js und einer kleinen Liste von Funktionswörtern.
   Wörter aus der Zeile „Parole utili: …“ unter dem Text (Glossen) zählen als erklärt.
   Grob, aber stabil: Flexion wird mit einfachen Regeln zurückgeführt (Plural/Genus, regelmäßige Verbendungen,
   angehängte Pronomen). Das Ergebnis ist deshalb eher zu streng; deshalb liegt die Schwelle (siehe inhalt89.test.cjs)
   über den 2–5 % aus der Leseforschung (Hu & Nation 2000; Laufer & Ravenhorst-Kalovski 2010).
   Aufruf: node werkzeuge/wortschatzprofil.cjs [klasse]   → Liste der Texte mit Anteil unbekannter Wörter. */
'use strict';
const fs = require('node:fs'),
  path = require('node:path');
const ROOT = path.resolve(__dirname, '..');

const FUNKTION = `il lo la i gli le l un uno una un' di a da in con su per tra fra del dello della dei degli delle dell al allo alla ai agli alle all dal dallo dalla dai dagli dalle dall nel nello nella nei negli nelle nell sul sullo sulla sui sugli sulle sull col
e ed o od ma anche se che chi cui non né ne ci vi si mi ti ci vi lo la li le gli me te se ce ve sé io tu lui lei noi voi loro esso essa
mio mia miei mie tuo tua tuoi tue suo sua suoi sue nostro nostra nostri nostre vostro vostra vostri vostre
questo questa questi queste quello quella quelli quelle quel quei quegli
come dove quando perché quanto quanta quanti quante quale quali cosa cos
più meno molto molta molti molte poco poca pochi poche tanto tanta tanti tante troppo troppa troppi troppe tutto tutta tutti tutte ogni ogni
sì no già ancora sempre mai poi dopo prima ora adesso oggi ieri domani qui qua lì là così bene male
uno due tre quattro cinque sei sette otto nove dieci undici dodici venti trenta cento mille primo prima secondo seconda terzo terza
c è e' po' d`.split(/\s+/);

/* Leicht erschließbare Internationalismen (LehrplanPLUS Jgst. 8: Texte „mit überwiegend bekanntem oder sehr leicht
   erschließbarem Sprachmaterial“). Italienisch ist 3. Fremdsprache: Englisch und Latein sind bekannt. Nur Wörter, die
   eine Achtklässlerin ohne Hilfe über Deutsch/Englisch/Latein versteht. */
const TRANSPARENT = `laboratorio biblioteca bibliotecario bibliotecaria progetto programma fotografia fotografico fotografare fotografa foto reception app password digitale catalogo elettrico
individuale interessato interessare informatica microfono volume cinema pizza mappa titolo autore oggetto attività servizio partecipare partecipante partecipazione
necessario esperienza curiosità pazienza collaborare collaboratore collaboratrice periodo elegante frigorifero divano balcone lampada comunicare conversazione
principale condizione automatico distributore prodotto registrazione colore immagine pantheon couscous limone olio porzione istruzione indicare indicazione
pianta pubblicitario informazione problema persona classe scuola musica teatro radio video computer internet sport banana tè museo parco telefono
famiglia ottimo moderno originale concreto alternativa obiettivo visitatore visitare preciso spiegare spiegazione proposta proporre cooperativa elettrica
ufficio professoressa professore responsabile insegnante materiale semplice simile scheda lista`.split(/\s+/);

function lexicon(klasse) {
  const dir = path.join(ROOT, 'grundstock/vocabulary');
  // Klasse 8: Band 1 plus die Grundlisten Wochentage, Monate, Zahlen bis 102 (stehen technisch unter Band 2, sind aber Stoff von Lernjahr 1)
  const pref = klasse >= 9 ? /^it-ecco[12]-/ : /^it-ecco1-|^it-ecco2-aa-(giorni|mesi|numeri-0-20|numeri-21-102)\.json$/;
  const K = new Set([...FUNKTION, ...TRANSPARENT]);
  for (const f of fs.readdirSync(dir)) {
    if (!pref.test(f) || !f.endsWith('.json')) continue;
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    for (const e of d.entries || []) for (const w of tokens(e.target)) K.add(w);
  }
  // Verbformen (alle Zeiten): Lernende kennen die Verben, die Formen prüft der Progressionstest gesondert.
  global.document = global.document || { addEventListener() {} };
  global.localStorage = global.localStorage || { getItem: () => null, setItem() {} };
  const { VB_VERBS: VB } = require(path.join(ROOT, 'portal/dist/verbs.js'));
  for (const v of VB || []) {
    if (!K.has(v.inf) && !K.has(String(v.inf).replace(/si$/, 're'))) continue; // nur Verben aus dem Lernwortschatz
    for (const t of Object.values(v.tenses || {})) for (const f of [t].flat(3)) for (const w of tokens(String(f))) K.add(w);
  }
  return K;
}
function tokens(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .split(/[^a-zàèéìíòóùú']+/)
    .flatMap(w => w.split("'"))
    .filter(w => w.length > 1 || w === 'a' || w === 'e' || w === 'o');
}
const ENDUNG = ['o', 'i', 'a', 'e', 'iamo', 'ate', 'ete', 'ite', 'ano', 'ono', 'ato', 'ata', 'ati', 'ute', 'uto', 'uta', 'uti', 'ito', 'ita', 'iti', 'ando', 'endo', 'are', 'ere', 'ire', 'isco', 'isci', 'isce', 'iscono', 'iamo', 'iate', 'ino', 'a'];
const KLITIK = /(lo|la|li|le|ne|mi|ti|ci|si|vi|gli|melo|telo|glielo)$/;
function bekannt(w, K) {
  if (K.has(w)) return true;
  if (/^\d/.test(w)) return true;
  // Plural/Genus: -o/-a/-i/-e, -co/-chi, -ca/-che, -io/-i
  const st = w.replace(/(chi|ghi|che|ghe)$/, m => m[0] + 'o').replace(/[oaie]$/, '');
  for (const e of ['o', 'a', 'e', 'i', 'io', 'co', 'go', 'ca', 'ga', 'tà']) if (K.has(st + e)) return true;
  if (/i$/.test(w) && K.has(w.slice(0, -1) + 'io')) return true;
  // -mente-Adverb, -issimo
  if (/mente$/.test(w) && (K.has(w.replace(/mente$/, 'o')) || K.has(w.replace(/mente$/, 'e')) || K.has(w.replace(/lmente$/, 'le')) || K.has(w.replace(/rmente$/, 're')))) return true;
  if (/issim[oaie]$/.test(w) && [...['o', 'e']].some(e => K.has(w.replace(/issim[oaie]$/, e)))) return true;
  // regelmäßige Verbformen
  for (const end of ENDUNG) {
    if (!w.endsWith(end) || w.length - end.length < 2) continue;
    const s = w.slice(0, w.length - end.length);
    if (['are', 'ere', 'ire'].some(i => K.has(s + i)) || K.has(s.replace(/h$/, '') + 'are')) return true;
  }
  // angehängte Pronomen (comprarlo, dimmi, fammi)
  const k = w.replace(KLITIK, '');
  if (k !== w && k.length > 2 && (bekannt(k, K) || bekannt(k + 'e', K) || bekannt(k.replace(/(.)\1$/, '$1'), K))) return true;
  return false;
}
/* Ergebnis für einen Text: Anteil unbekannter Wörter (Eigennamen, Zahlen und erklärte Wörter ausgenommen). */
function profil(text, K) {
  const t = String(text || '');
  const gl = /(?:^|\n)\s*\**Parole utili:?\**:?\s*([^\n]+)/i.exec(t);
  const erklaert = new Set(gl ? tokens(gl[1].replace(/=\s*[^,;·]+/g, '')) : []);
  const body = gl ? t.slice(0, gl.index) : t;
  // Eigennamen: großgeschrieben und nicht am Satzanfang
  const namen = new Set();
  body.replace(/(^|[^.!?:\n—–-]\s+)([A-ZÀÈÉÌÒÙ][a-zàèéìòù]+)/g, (_, __, n) => namen.add(n.toLowerCase()));
  // … auch in Aufzählungen wie „(Torino)“, „capoluogo: Aosta ·“ (Landeskunde)
  body.replace(/[(:·]\s*([A-ZÀÈÉÌÒÙ][a-zàèéìòù]+)(?=\s*[)·,])/g, (_, n) => namen.add(n.toLowerCase()));
  body.replace(/([A-ZÀÈÉÌÒÙ][a-zàèéìòù]+)-([A-ZÀÈÉÌÒÙ][a-zàèéìòù]+)/g, (_, a, b) => namen.add(a.toLowerCase()).add(b.toLowerCase()));
  const ws = tokens(body.replace(/\*\*|__|[_*#]/g, ' '));
  const unbekannt = ws.filter(w => !namen.has(w) && !erklaert.has(w) && !bekannt(w, K));
  return { woerter: ws.length, unbekannt, anteil: ws.length ? unbekannt.length / ws.length : 0 };
}
function lesetexte(klasse) {
  const dir = path.join(ROOT, 'grundstock/grammar');
  const out = [];
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.json')) continue;
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    if (d.catalog?.grade !== klasse || d.language !== 'it' || !d.reading?.text || (d.reading.language && d.reading.language !== 'it')) continue;
    if (!/\s\S+\s\S+\s/.test(d.reading.text)) continue; // Text ohne Leerzeichen (Aufgabe „Wörter trennen“)
    out.push({ id: d.id, text: d.reading.text, kern: d.grammar?.kern !== false });
  }
  return out;
}
module.exports = { lexicon, profil, lesetexte, bekannt, tokens };
if (require.main === module) {
  const kl = Number(process.argv[2] || 8);
  const K = lexicon(kl);
  const rows = lesetexte(kl)
    .map(x => ({ ...x, ...profil(x.text, K) }))
    .sort((a, b) => b.anteil - a.anteil);
  for (const r of rows) console.log(`${(r.anteil * 100).toFixed(1).padStart(5)} %  ${String(r.woerter).padStart(4)} W  ${r.id}${r.kern ? '' : ' (nicht im Kern)'}  ${[...new Set(r.unbekannt)].slice(0, 14).join(', ')}`);
}
