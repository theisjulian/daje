/* Browsertest Druck (Build 32 · Druck, Prüfregeln R1–R16 aus druck1/bericht.md).
 *
 * Start (im Ordner portal):  CHROMIUM_PATH=/opt/pw-browsers/chromium node tests/druck.e2e.cjs
 *   FALL=<RegExp>   nur passende Fälle
 *   ALLE=1          zusätzlich JEDES Grammatik- und Hörpaket als Einzelblatt (schnell, nur DOM-Regeln, kein PDF)
 *   NUR=id,id       mit ALLE=1: nur diese Pakete
 *   PDF=0           ohne page.pdf (nur DOM im Druckmodus)
 *   IOS=1           zusätzlich die iOS-Ersatzregeln mit 6/12/15/20 mm Geräterand drucken (gleiche Seitenzahl?)
 *   AUS=<Ordner>    PDFs der Fälle dorthin schreiben (sonst temporär)
 *
 * Ablauf je Fall: App als Lehrkraft (Supabase-Hosts gesperrt, kein Netz nach außen), Ausgabe öffnen, Schriften laden,
 * Seiten der Vorschau messen; dann Druckmodus (emulateMedia print + body.printing-teaching) und alles noch einmal messen;
 * page.pdf() (preferCSSPageSize) und – falls pdfinfo/pdftotext/pdffonts vorhanden – die PDF auswerten.
 * Harte Regeln (Fehler): R1 R2 R3 R4(≥ 8 pt) R5 R6 R9 R10 R11 R12 R13 R14 R15, Namensfeld ab Seite 2, Grenzen R8.
 * Weiche Regeln (nur Bericht): Füllgrad R7 (Seiten 1…N−1 ≥ 70 %), Zahl der Schriftgrade/Gewichte.
 */
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { nummernLesen, nummernPruefen, wordPruefen, bestandPruefen } = require('./fixtures/druck-nummern.js');
const inhalt = require('./fixtures/druck-inhalt.js');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

const DIST = path.resolve(path.join(__dirname, '..', 'dist'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };
function serve() {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = path.join(DIST, rel === '/' ? 'index.html' : rel);
    if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return res.writeHead(404).end('not found');
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}
const has = bin => {
  try {
    execFileSync('which', [bin], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
};

/* ---------- Fälle (kompakt aus druck1/tools/cases.cjs, ergänzt um Gestaltungen, Deutsch, CILS) ---------- */
const ws = (ids, sol, title = '', rule = false) => `wsDraft={title:${JSON.stringify(title)},sheets:${JSON.stringify(Array.isArray(ids[0]) ? ids : [ids])},rule:${rule},ruleSet:true};wsSave();wsPrint(${sol});`;
const one = (id, sol) => `showTeaching(${JSON.stringify(id)});printTeaching(${sol});`;
const PP = ['l1', 'l3', 'm1', 'm2', 's1', 's2', 's4'].map(k => 'g-ecco1-passato-prossimo-essere-' + k);
const F5 = ['g-daje-202-003', 'g-daje-202-012', 'g-daje-202-020', 'g-daje-202-001', 'g-ecco1-are-presente-s1'];
const F10 = [...F5, 'g-daje-202-032', 'g-daje-202-037', 'g-ecco1-are-presente-m2', 'g-ecco1-a-in-l1', 'g-ecco1-a-in-s1'];
const F12 = ['g-it12-grammatica-m2', 'g-it12-lessico-l1', 'g-it12-lessico-s2', 'g-it12-remoto-prod-m1', 'g-it12-grammatica-s1'];
const ABI = ['g-it13-leseverstehen-s1', 'g-it13-scrittura-s1', 'g-it13-sprachmittlung-s2'];
// [Name, Setup, Grenze der Seitenzahl (R8) oder 0, Art: blatt|loes|key|liste]
let CASES = [
  ['b47-alterati', one('g-ecco2-alterati-prefissi-l1', 0), 1, 'blatt'], // Build 47 (f): „-accio/-accia“ im Spaltenkopf
  ['t-luecke-liste', one('g-daje-202-003', 0), 1, 'blatt'],
  ['t-wortkasten', one('g-daje-202-012', 0), 1, 'blatt'],
  ['t-zuordnen', one('g-daje-202-020', 0), 1, 'blatt'],
  ['t-kategorien', one('g-daje-202-001', 0), 2, 'blatt'],
  ['t-tabelle', one('g-ecco1-are-presente-s1', 0), 1, 'blatt'],
  ['t-ordnen', one('g-daje-202-032', 0), 1, 'blatt'],
  ['t-rf-kurz', one('g-daje-202-037', 0), 2, 'blatt'],
  ['t-auswahl', one('g-daje-202-046', 0), 2, 'blatt'],
  ['t-satzergaenzung', one('g-ecco1-are-presente-m2', 0), 1, 'blatt'],
  ['t-satz-klammer-kl13', one('g-it13-lessico-s4', 0), 2, 'blatt'], // Build 39: Hinweis „(dopo che …)“ ungeteilt (R39)
  ['t-klammerwahl', one('g-ecco1-a-in-l1', 0), 1, 'blatt'],
  ['t-fehler', one('g-ecco1-a-in-s1', 0), 1, 'blatt'],
  ['t-offen-liste', one('g-daje-202-009', 0), 1, 'blatt'],
  ['t-offen-liste-loes', one('g-daje-202-009', 1), 1, 'loes'],
  ['t-luecke-kl12', one('g-daje-b1b2-102', 0), 2, 'blatt'],
  ['r-lesev-kl13', one('g-it13-leseverstehen-s1', 0), 3, 'blatt'],
  ['r-lesev-kl13-loes', one('g-it13-leseverstehen-s1', 1), 2, 'loes'],
  ['r-lesev-kl13-key', one('g-it13-leseverstehen-s1', 2), 1, 'key'],
  ['r-lesev-kl10', one('g-ecco3-leseverstehen-m1', 0), 3, 'blatt'],
  ['r-teilB-kl13', one('g-it13-scrittura-s4', 0), 5, 'blatt'],
  ['r-teilB-kl13-loes', one('g-it13-scrittura-s4', 1), 3, 'loes'],
  ['r-teilB-kl12', one('g-it12-scrittura-s1', 0), 4, 'blatt'],
  ['r-sm-de-it-kl12', one('g-it12-sprachmittlung-s2', 0), 2, 'blatt'],
  ['r-sm-de-it-kl12-loes', one('g-it12-sprachmittlung-s2', 1), 1, 'loes'],
  ['r-sm-it-de-kl11', one('g-it11-sprachmittlung-m1', 0), 2, 'blatt'],
  ['r-sm-de-it-kl8', one('g-ecco1-sprachmittlung-m1', 0), 2, 'blatt'],
  ['r-kolloquium', one('g-it13-kolloquium-m4', 0), 2, 'blatt'],
  ['r-kolloquium-loes', one('g-it13-kolloquium-m4', 1), 2, 'loes'],
  ['r-text-g8-182', one('g-daje-b1b2-182', 0), 3, 'blatt'],
  ['h-bar', one('it-a2-ordine-al-bar', 0), 3, 'blatt'],
  ['h-bar-loes', one('it-a2-ordine-al-bar', 1), 3, 'loes'],
  ['h-bar-key', one('it-a2-ordine-al-bar', 2), 1, 'key'],
  ['h-colletta', one('it-b1-gov-colletta-alimentare', 0), 2, 'blatt'],
  ['h-colletta-loes', one('it-b1-gov-colletta-alimentare', 1), 2, 'loes'],
  ['h-roma-eigen', one('eigen-roma-monumenti-e-luoghi-fa-4c9x', 0), 3, 'blatt'],
  ['m-pp7', ws(PP, 0, 'Passato prossimo'), 4, 'blatt'],
  ['m-pp7-loes', ws(PP, 1, 'Passato prossimo'), 4, 'loes'],
  ['m-pp7-key', ws(PP, 2, 'Passato prossimo'), 1, 'key'],
  ['m-5', ws(F5, 0, 'Kl. 8 · Wiederholung'), 4, 'blatt'],
  ['m-5-loes', ws(F5, 1, 'Kl. 8 · Wiederholung'), 4, 'loes'],
  ['m-10', ws(F10, 0, 'Kl. 8 · Mappe mit zehn Übungen'), 7, 'blatt'],
  ['m-10-loes', ws(F10, 1, 'Kl. 8 · Mappe mit zehn Übungen'), 6, 'loes'],
  ['m-10-key', ws(F10, 2, 'Kl. 8 · Mappe mit zehn Übungen'), 1, 'key'],
  ['m-10-2blatt', ws([F10.slice(0, 5), F10.slice(5)], 0, 'Zwei Blätter'), 8, 'blatt'],
  ['m-5-merk', ws(F5, 0, 'Mit Merkkästen', true), 5, 'blatt'],
  ['m-kl12', ws(F12, 0, 'Kl. 12 · Grammatik und Wortschatz'), 5, 'blatt'],
  ['m-kl12-loes', ws(F12, 1, 'Kl. 12 · Grammatik und Wortschatz'), 5, 'loes'],
  ['m-abi', ws(ABI, 0, 'Abitur-Training: Teil A und B'), 8, 'blatt'],
  ['m-abi-loes', ws(ABI, 1, 'Abitur-Training: Teil A und B'), 7, 'loes'],
  ['m-hoeren-gemischt', ws(['it-a2-ordine-al-bar', 'g-daje-202-012'], 0, 'Hören und Grammatik'), 3, 'blatt'],
  ['v-liste', `docState.cols=['target','de'];saveDocState();openVocabDoc('it-ecco1-m2-arte-cultura-scienze');`, 1, 'liste'],
  ['v-liste-voll', `docState.cols=['target','de','definition','example','usage','related'];saveDocState();openVocabDoc('it-ecco1-m2-arte-cultura-scienze');`, 4, 'liste'],
  ['v-liste-test', `docState.cols=['target','de'];docState.layout='test-de';saveDocState();openVocabDoc('it-ecco1-m2-arte-cultura-scienze');`, 2, 'liste'],
  // Build 43/44: Wortschatztest mit eigenen Spalten, alle Wörter, und sein Lösungsblatt
  ['v-test-spalten', `docState.layout='test-de';docState.testCols=['definition','example'];saveDocState();openVocabDoc('it-ecco1-m2-arte-cultura-scienze');docTest.n=0;renderVocabDoc();`, 3, 'liste'],
  ['v-test-it', `docState.layout='test-it';docState.testCols=['definition','example','ipa'];saveDocState();openVocabDoc('it-ecco1-m2-arte-cultura-scienze');`, 3, 'liste'],
  ['v-test-loesung', `docState.layout='test-de';docState.testCols=[];saveDocState();openVocabDoc('it-ecco1-m2-arte-cultura-scienze');docTest.loesung=true;renderVocabDoc();`, 2, 'liste'],
  ['d-ohne-punkte-zeilen', `docState.points=false;docState.zeilen=false;saveDocState();` + one('g-it13-leseverstehen-s1', 0), 3, 'blatt'],
  ['v-redemittel', `docState.cols=['target','de'];saveDocState();openVocabDoc('it-redemittel-referat');`, 1, 'liste'],
  // Gestaltungen, deutsche Anweisungen, CILS-Satz (R16)
  ['d-leicht-m5', `docState.design='leicht';saveDocState();` + ws(F5, 0, 'Leicht lesbar'), 5, 'blatt', 'leicht'],
  ['d-leicht-lesev', `docState.design='leicht';saveDocState();` + one('g-it13-leseverstehen-s1', 0), 4, 'blatt', 'leicht'],
  ['d-klassisch-abi', `docState.design='klassisch';saveDocState();` + ws(ABI, 0, 'Klassisch'), 8, 'blatt', 'klassisch'],
  ['d-klassisch-hbar', `docState.design='klassisch';saveDocState();` + one('it-a2-ordine-al-bar', 0), 3, 'blatt', 'klassisch'],
  ['d-deutsch-m10', `setInstrPref('de');` + ws(F10, 0, 'Deutsch'), 7, 'blatt', '', 'de'],
  ['d-deutsch-hbar-loes', `setInstrPref('de');` + one('it-a2-ordine-al-bar', 1), 3, 'loes', '', 'de'],
  ['c-cils', `docCurrent={kind:'cils',solutions:0};dlgShow({title:'CILS',side:'',paper:cilsSheetHTML(${JSON.stringify(['g-it13-leseverstehen-s1', 'it-a2-ordine-al-bar', 'g-daje-202-012'])},0,'CILS · Prova di prova')});`, 5, 'blatt'],
  // Build 33 (WP12): Schulleitungsblatt und Einzelansicht einer Person (Elterngespräch, mit __mockSb)
  ['s-schule', `klSchuleDruck();`, 2, 'info'],
  ['s-einzelansicht', `(async()=>{const c=__mockSb(24);ACC.teacher='approved';klTeach=c;view='sitzung';klSolo={code:c,id:'p0'};await klDashPage();await new Promise(r=>setTimeout(r,200));klSoloDruck();})()`, 2, 'info'],
  // Build 35 (Runde 5): Lückentext aus Zeilen (P5-01), CILS mit fremden Quellen einsprachig italienisch (P5-02/P5-03), Raster-Kopf (P5-04)
  ['t-luecke-zeilen', one('g-it12-grammatica-m3', 0), 2, 'blatt'],
  ['t-luecke-zeilen-loes', one('g-it12-grammatica-m3', 1), 2, 'loes'],
  ['t-raster-leicht', `docState.design='leicht';saveDocState();setInstrPref('de');` + one('g-daje-b1b2-175', 0), 2, 'blatt', 'leicht', 'de'],
  ['c-cils-quellen', `docCurrent={kind:'cils',solutions:0};dlgShow({title:'CILS',side:'',paper:cilsSheetHTML(${JSON.stringify(['g-it12-leseverstehen-s1', 'it-b1-gov-corri-libera', 'g-it12-grammatica-m2'])},0,'CILS B1 · Simulazione')});`, 5, 'blatt', 'leicht', 'de'],
  ['c-cils-key', `docCurrent={kind:'cils',solutions:2};dlgShow({title:'CILS',side:'',paper:cilsSheetHTML(${JSON.stringify(['g-it13-leseverstehen-s1', 'it-a2-ordine-al-bar'])},2,'CILS · Chiavi')});`, 1, 'key']
];
// Build 35 · Druck Runde 5: CASES=<datei.json> ersetzt die Fälle (Prüfmatrix, Format wie oben: [Name, Setup, Grenze, Art, Gestaltung, Anweisungssprache])
if (process.env.CASES) CASES = JSON.parse(fs.readFileSync(process.env.CASES, 'utf8'));
// Build 33: begründete Ausnahmen von R7 (vordere Seite < 70 % bzw. letzte Seite < 20 %)
const R7_AUSNAHMEN = {
  'm-kl12-loes': 'S.1 (65 %): danach folgt eine unteilbare Zuordnung mit 10 Paaren (Aufgabe 2), die nicht mehr passt',
  'm-5': 'S.2 (69 %): danach Aufgabe 4 – Lesetext mit Wortliste und erster Tabelle bleiben zusammen (Text nie ohne Aufgabe)',
  'm-5-merk': 'S.3 (67 %): danach Aufgabe 5 – Merkkasten und Verbtabelle bleiben zusammen (Kasten nie ohne seine Aufgabe)',
  'd-leicht-m5': 'S.2 (68 %): Lesetext mit Überschrift; geteilt bliebe er mit weniger als 3 Zeilen bzw. ohne bessere Füllung',
  // Build 38 (Prüfmatrix runde36): Zwischenüberschrift „Ferragosto“ steht nicht mehr allein am Seitenfuß (P1-4); danach folgt
  // Aufgabe 7 mit Regelkasten (zusammen ~170 mm, Kasten nie ohne seine Aufgabe)
  'mx-8-blatt': 'S.7 (52 %): danach Regelkasten mit Aufgabe 7, zusammen unteilbar'
};
// Punkte: Summe der „/ n“ im Aufgabenblatt = Punkte im kurzen Schlüssel
const KEYPAIRS = [['m-pp7', 'm-pp7-key'], ['m-10', 'm-10-key'], ['h-bar', 'h-bar-key'], ['r-lesev-kl13', 'r-lesev-kl13-key']];
// Inhalt aller @supports (-webkit-touch-callout: none)-Blöcke aus app.css, ohne die Bedingung (für IOS=1)
const IOS_CSS = (() => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'dist', 'app.css'), 'utf8');
  let out = '';
  let i = 0;
  while ((i = css.indexOf('@supports (-webkit-touch-callout: none) {', i)) >= 0) {
    let k = css.indexOf('{', i) + 1;
    const a = k;
    for (let d = 1; d > 0; k++) d += css[k] === '{' ? 1 : css[k] === '}' ? -1 : 0;
    out += css.slice(a, k - 1);
    i = k;
  }
  return out;
})();
const PAIRS = [['m-pp7', 'm-pp7-loes'], ['m-5', 'm-5-loes'], ['m-10', 'm-10-loes'], ['m-kl12', 'm-kl12-loes'], ['m-abi', 'm-abi-loes'], ['h-bar', 'h-bar-loes'], ['r-teilB-kl13', 'r-teilB-kl13-loes']];

/* ---------- Messung im Browser (läuft in der Seite) ---------- */
function messen() {
  const MM = 96 / 25.4;
  const P = [...document.querySelectorAll('#teaching-print .pages > .paper')];
  const out = { pages: P.length, paged: P.every(p => p.classList.contains('pg')), fail: {}, soft: {}, info: {} };
  const bad = (r, msg) => (out.fail[r] = out.fail[r] || []).push(msg);
  const soft = (r, msg) => (out.soft[r] = out.soft[r] || []).push(msg);
  if (!P.length) return bad('R1', 'keine Seiten'), out;
  if (!out.paged) bad('R1', 'Seiten nicht aufgeteilt');
  const lum = c => {
    const m = String(c).match(/[\d.]+/g);
    if (!m) return 1;
    const f = v => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(+m[0]) + 0.7152 * f(+m[1]) + 0.0722 * f(+m[2]);
  };
  const sizes = new Set(), weights = new Set();
  const texts = [];
  const lbl = /^(?:(?:Blatt|Foglio|Sheet|Fiche|Hoja) \d+ · )?(?:Seite (\d+) von (\d+)|Pagina (\d+) di (\d+)|Page (\d+) (?:of|sur) (\d+)|Página (\d+) de (\d+))$/;
  // Build 34 (P4-06): Mappe mit mehreren Blättern im Aufgabenblatt – Zählung je Blatt („Blatt 2 · Seite 1 von 2“)
  const blattNr = P.map(p => +(((p.querySelector('.doc-pn')?.textContent || '').match(/^(?:Blatt|Foglio|Sheet|Fiche|Hoja) (\d+) · /) || [])[1] || 0));
  const soll = P.map((p, i) => (blattNr[i] ? [blattNr.slice(0, i + 1).filter(b => b === blattNr[i]).length, blattNr.filter(b => b === blattNr[i]).length] : [i + 1, P.length]));
  const fills = [];
  P.forEach((p, i) => {
    const n = i + 1;
    const r = p.getBoundingClientRect();
    // R2: Seite 210 × 297 mm, nichts abgeschnitten, nichts unter dem Fuß oder rechts aus dem Satzspiegel
    if (Math.abs(r.width / MM - 210) > 0.6 || Math.abs(r.height / MM - 297) > 0.6) bad('R2', `S.${n}: Blatt ${(r.width / MM).toFixed(1)}×${(r.height / MM).toFixed(1)} mm`);
    if (p.scrollHeight > p.clientHeight + 1) bad('R2', `S.${n}: ${p.scrollHeight - p.clientHeight}px abgeschnitten`);
    const foot = p.querySelector(':scope > .doc-foot');
    // R3: Fuß mit Logo, © 2026, Seitenzahl
    if (!foot) bad('R3', `S.${n}: kein Fuß`);
    else {
      const ft = foot.getBoundingClientRect();
      if (ft.bottom > r.bottom - 10.5 * MM + 0.5) bad('R3', `S.${n}: Fuß im unteren Rand (${((r.bottom - ft.bottom) / MM).toFixed(1)} mm)`);
      const svg = foot.querySelector('.doc-logo svg');
      const sr = svg && svg.getBoundingClientRect();
      if (!svg || sr.width < 5 || sr.left < r.left || sr.right > r.right || sr.top < r.top || sr.bottom > r.bottom) bad('R3', `S.${n}: Logo fehlt oder beschnitten`);
      if (!/© 2026/.test(foot.textContent)) bad('R3', `S.${n}: ohne © 2026`);
      const pn = (foot.querySelector('.doc-pn')?.textContent || '').trim();
      const m = pn.match(lbl);
      const nums = m ? m.slice(1).filter(Boolean).map(Number) : [];
      if (!m || nums[0] !== soll[i][0] || nums[1] !== soll[i][1]) bad('R3', `S.${n}: Seitenzahl „${pn}“`);
      // P4-06: jede erste Seite eines Blatts (Aufgabenblatt) mit Kopf und Namensfeld
      if (blattNr[i] && soll[i][0] === 1 && !p.querySelector('.hb-id')) bad('P4-06', `S.${n}: Blatt ${blattNr[i]} ohne Kopf mit Namensfeld`);
      // R2: Inhalt endet über dem Fuß, rechts innerhalb des Satzspiegels (15 mm), links ab 20 mm
      let maxB = 0;
      p.querySelectorAll('*').forEach(e => {
        if (e.closest('.doc-foot') || e === p) return;
        const b = e.getBoundingClientRect();
        if (!b.width && !b.height) return;
        if (getComputedStyle(e).visibility === 'hidden') return;
        if (e.matches('.hb, .hb-list, li, table, tbody, thead, tr') && !e.matches('li') && !e.matches('tr')) return;
        maxB = Math.max(maxB, b.bottom);
        if (b.bottom > ft.top + 0.5) bad('R2', `S.${n}: ${e.tagName}.${e.className} ragt in den Fuß (${(b.bottom - ft.top).toFixed(0)}px)`);
        if (b.right > r.right - 15 * MM + 1) bad('R2', `S.${n}: ${e.tagName}.${e.className} rechts über den Satzspiegel (${((b.right - r.right + 15 * MM) / MM).toFixed(1)} mm)`);
        if (b.left < r.left + 20 * MM - 1) bad('R2', `S.${n}: ${e.tagName}.${e.className} im linken Rand`);
      });
      const top = r.top + 14 * MM, h = ft.top - top;
      fills.push(Math.round((100 * (maxB - top)) / h));
    }
    // R5: keine Überschrift/kein Verweis allein am Seitenende
    const units = [...p.querySelectorAll('.hb-list > li, .doc-table tbody > tr')];
    const last = units[units.length - 1];
    // Ein großer Merkkasten (> 40 % des Satzspiegels) darf eine Seite schließen, wenn er mit der folgenden Aufgabe nicht auf eine Seite passt.
    const grossRegel = last && last.matches('.hb-rule') && last.getBoundingClientRect().height > 0.4 * 272 * MM && units.length > 0 && p !== P[P.length - 1];
    if (last && !grossRegel && last.matches('.hb-phase, .hb-ex-title, .hb-auftrag, .hb-textref, .hb-note, .hb-rule, tr.doc-sec')) bad('R5', `S.${n}: endet mit ${last.className || 'Abschnitt'} „${last.textContent.trim().slice(0, 40)}“`);
    // Namensfeld ab Seite 2 (nur Aufgabenblatt)
    if (n > 1 && p.querySelector('.hb') && p.querySelector('.hb').dataset.name && !p.querySelector('.hb-run-name, .hb-id')) bad('Name', `S.${n}: kein Namensfeld`);
    if (n > 1 && p.querySelector('.hb') && !p.querySelector('.hb-run, .hb-id')) bad('R3', `S.${n}: kein laufender Kopf`);
    // Build 34 (P4-04): Eine Fortsetzung oben auf der Seite trägt Nummer und „Fortsetzung“; Schreiblinien nie unter 3 Linien je Teil
    const erste = p.querySelector('.hb-list > li');
    if (erste && erste.matches('.hb-q-cont') && !erste.querySelector(':scope > .hb-qh-cont .n')) bad('P4-04', `S.${n}: Fortsetzung ohne Marke „${erste.textContent.trim().slice(0, 30)}“`);
    if (erste && erste.matches('.hb-schreiblinien:not(.hb-q-cont)') && !erste.querySelector(':scope > .hb-qh-lines .n')) bad('P4-04', `S.${n}: Schreiblinien ohne Nummer`);
    p.querySelectorAll('.hb-q-cont').forEach(c => {
      const k = c.querySelectorAll(':scope > .hb-line').length;
      if (k && k < 3) bad('P4-04', `S.${n}: Fortsetzung mit ${k} Schreiblinien`);
    });
    const letzte = [...p.querySelectorAll('.hb-list > li')].pop();
    if (letzte && P[i + 1] && P[i + 1].querySelector('.hb-list > li.hb-q-cont:first-child > .hb-line')) {
      const k = letzte.querySelectorAll(':scope > .hb-line').length;
      if (k < 3) bad('P4-04', `S.${n}: nur ${k} Schreiblinien vor dem Seitenwechsel`);
    }
    // Texte: Größe, Gewicht, Farbe
    const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    for (let t = w.nextNode(); t; t = w.nextNode()) {
      if (!t.textContent.trim()) continue;
      const e = t.parentElement;
      if (e.closest('svg, .sr-only')) continue;
      const s = getComputedStyle(e);
      if (s.display === 'none' || s.visibility === 'hidden') continue;
      const pt = parseFloat(s.fontSize) * 0.75;
      sizes.add(pt.toFixed(1));
      weights.add(s.fontWeight);
      if (pt < 7.95) bad('R4', `S.${n}: ${pt.toFixed(1)} pt „${t.textContent.trim().slice(0, 24)}“ (${e.className})`);
      const cr = 1.05 / (lum(s.color) + 0.05);
      if (cr < 7) bad('R13', `S.${n}: Text zu hell ${s.color} „${t.textContent.trim().slice(0, 20)}“`);
      texts.push(t.textContent);
    }
    // R13: keine Flächen
    p.querySelectorAll('*').forEach(e => {
      if (e.closest('svg') || e.matches('.bx')) return;
      const bg = getComputedStyle(e).backgroundColor;
      const m = bg.match(/[\d.]+/g);
      if (!m || (m[3] !== undefined && +m[3] === 0)) return;
      if (lum(bg) > 0.87) return;
      const b = e.getBoundingClientRect();
      if (b.width * b.height > 0.002 * r.width * r.height) bad('R13', `S.${n}: Fläche ${bg} (${e.className})`);
    });
  });
  out.info.fill = fills;
  out.info.pn = P.map(p => (p.querySelector('.doc-pn')?.textContent || '').trim());
  // R7: Füllgrad. Seiten 1…N−1 ≥ 70 % (Build 33: hart, begründete Ausnahmen in R7_AUSNAHMEN), letzte Seite ≥ 20 %.
  // Eine Seite vor einem neuen Blatt der Mappe gilt als letzte Seite dieses Blatts.
  const blattEnde = i => P[i + 1] && P[i + 1].querySelector('.hb-list > li.hb-sheet:first-child');
  out.info.low = [];
  fills.forEach((f, i) => {
    const letzte = i === fills.length - 1 || blattEnde(i);
    if (!letzte && f < 70) out.info.low.push(i + 1), soft('R7', `S.${i + 1}: ${f} %`);
    if (!letzte && f < 40) bad('R7', `S.${i + 1}: nur ${f} % gefüllt`);
    if (letzte && fills.length > 1 && f < 20) out.info.lastLow = f;
  });
  if (fills.length > 1 && fills[fills.length - 1] < 25) soft('R7', `letzte Seite ${fills[fills.length - 1]} %`);
  // Build 33 · WP7: Quellen. Kurzzeile direkt am Text (gleiche Seite wie der Text davor), vollständige Liste am Ende,
  // jede Nummer [n] der Kurzzeilen steht in der Liste, keine Angabe doppelt, keine Arbeitsvermerke der Datenpflege.
  const srcPs = [...document.querySelectorAll('#teaching-print .pages footer.hb-src > p')];
  const srcTexts = srcPs.map(p => p.textContent.replace(/^(Fonti|Quellen|Sources|Fuentes)\s*/, '').trim());
  if (new Set(srcTexts).size !== srcTexts.length) bad('WP7', 'Quellenangabe doppelt');
  // Build 38 · Druck Runde 6 (P2-4): Mappe mit mehreren Blättern – Quellen je Blatt am Ende des Blatts (li.hb-srcl);
  // je Blatt: keine Angabe doppelt, jede Nummer [n] der Kurzzeilen des Blatts steht in seiner Liste, nach den Quellen
  // eines Blatts folgt nur das nächste Blatt.
  const allLi = [...document.querySelectorAll('#teaching-print .pages .hb-list > li')];
  const perSheet = allLi.some(li => li.matches('.hb-srcl'));
  if (perSheet) {
    const groups = [];
    allLi.forEach(li => {
      if (li.matches('.hb-sheet') || !groups.length) groups.push([]);
      groups[groups.length - 1].push(li);
    });
    groups.forEach((g, gi) => {
      const sl = g.filter(li => li.matches('.hb-srcl'));
      const tx = sl.map(li => li.textContent.replace(/^(Fonti|Quellen|Sources|Fuentes)\s*/, '').trim());
      if (!sl.length) return bad('WP7', `Blatt ${gi + 1}: ohne Quellen`);
      if (new Set(tx).size !== tx.length) bad('WP7', `Blatt ${gi + 1}: Quellenangabe doppelt`);
      const first = g.indexOf(sl[0]);
      if (g.slice(first).some(li => !li.matches('.hb-srcl'))) bad('WP7', `Blatt ${gi + 1}: nach den Quellen folgt noch Inhalt`);
      g.forEach(li => li.querySelectorAll('.hb-srck').forEach(k => (k.textContent.match(/\[(\d+)\]/g) || []).forEach(m => {
        if (!tx.some(t => t.startsWith(m))) bad('WP7', `Blatt ${gi + 1}: Verweis ${m} fehlt in den Quellen des Blatts`);
      })));
      if (tx.filter(t => /originali daje|eigene \(daje\)|original \(daje\)|originaux \(daje\)|originales \(daje\)/.test(t)).length > 1) bad('WP7', `Blatt ${gi + 1}: Zeile „eigene Übungen“ mehrfach`);
    });
    if (srcPs.length) bad('WP7', 'Quellen je Blatt und zusätzlich am Ende');
  }
  const ends = P.map((p, i) => (p.querySelector('footer.hb-src') ? i : -1)).filter(i => i >= 0);
  if (ends.length && ends[0] < P.length - 2) bad('WP7', `Quellen nicht am Ende (S.${ends[0] + 1})`);
  P.forEach((p, i) => {
    const f = p.querySelector('footer.hb-src');
    if (f && f.nextElementSibling && !f.nextElementSibling.matches('.doc-foot')) bad('WP7', `S.${i + 1}: nach den Quellen folgt noch Inhalt`);
    if (f && P[i + 1] && P[i + 1].querySelector('.hb-list > li')) bad('WP7', `S.${i + 1}: nach den Quellen folgen Aufgaben`);
    p.querySelectorAll('.hb-srck').forEach(k => {
      const li = k.closest('li');
      const prev = li && (li.matches('.hb-srck-li') ? li.previousElementSibling : li);
      if (!prev) bad('WP7', `S.${i + 1}: Kurz-Quelle ohne Text davor („${k.textContent.slice(0, 30)}“)`);
      if (!perSheet) (k.textContent.match(/\[(\d+)\]/g) || []).forEach(m => {
        if (!srcTexts.some(t => t.startsWith(m))) bad('WP7', `Verweis ${m} fehlt in den Quellen`);
      });
    });
  });
  if (srcTexts.filter(t => /originali daje|eigene \(daje\)|original \(daje\)|originaux \(daje\)|originales \(daje\)/.test(t)).length > 1) bad('WP7', 'Zeile „eigene Übungen“ mehrfach');
  const qtxt = srcPs.map(p => p.textContent).join(' ');
  const vermerk = qtxt.match(/siehe nächste Quelle|Esercizio originale daje|Eigene Übung \(daje\)|Apostrophe typografisch|nutzt andere|action=history/);
  if (vermerk) bad('WP7', `Vermerk in den Quellen: „${vermerk[0]}“`);
  // Build 33 · Punkte: „/ n“ rechts an jedem Auftrag; Summe für den Abgleich mit dem Schlüssel
  out.info.pts = 0;
  document.querySelectorAll('#teaching-print .pages .hb-qh .hb-pts:not(.hb-pct)').forEach(e => (out.info.pts += +(e.textContent.match(/\d+/) || [0])[0]));
  document.querySelectorAll('#teaching-print .pages .hb-qh').forEach(h => {
    if (docState.points !== false && !h.querySelector('.hb-pts') && h.closest('.hb-list') && !h.closest('.cs-q.one') && !h.matches('.hb-qh-cont, .hb-qh-lines, .no-pts')) bad('Pkt', `Auftrag ohne Punkte „${h.textContent.trim().slice(0, 30)}“`);
  });
  // Build 33 · WP8: Schlüssel – Punkte je Zeile, Summe = Angabe unter dem Titel; Überschrift nie ohne erste Zeile
  const keyRows = [...document.querySelectorAll('#teaching-print .pages .hb-keylist > li.hb-kq')];
  if (keyRows.length) {
    const sum = keyRows.reduce((a, li) => a + +((li.querySelector(':scope > .hb-pts:not(.hb-pct)')?.textContent || '').match(/\d+/) || [0])[0], 0);
    const mark = +((document.querySelector('#teaching-print .pages .hb-mark')?.textContent || '').match(/(\d+)\s*$/) || [0, 0])[1]; // ohne Punktzahl (nur Teil B in Prozent, Kolloquium): 0
    out.info.keyPts = sum;
    if (sum !== mark) bad('Pkt', `Schlüssel: Zeilen ${sum} Punkte, Kopf ${mark}`);
    keyRows.forEach(li => !li.querySelector(':scope > .hb-pts') && !li.matches('.no-pts') && !li.querySelector(':scope > .hb-qh-cont') && bad('Pkt', `Schlüsselzeile ohne Punkte „${li.textContent.slice(0, 30)}“`));
    P.forEach((p, i) => {
      const lis = [...p.querySelectorAll('.hb-keylist > li')];
      lis.forEach((li, k) => li.matches('.hb-kth, .hb-phase') && !(lis[k + 1] && lis[k + 1].matches('.hb-kq, .hb-kth')) && bad('WP8', `S.${i + 1}: Überschrift „${li.textContent.slice(0, 30)}“ ohne erste Schlüsselzeile`));
    });
  }
  // Build 33 · P3-01: Titelnummern in der Reihenfolge des Blatts, kein „(parte 1/2)“
  const tnum = {};
  document.querySelectorAll('#teaching-print .pages :is(.hb-ex-title, .hb-kt)').forEach(t => {
    const m = t.textContent.replace(/^\d+/, '').match(/^(.*?) \((\d+)\)/);
    if (!m) return;
    if (+m[2] !== (tnum[m[1]] || 0) + 1) bad('P3', `Titel „${m[1]} (${m[2]})“ außer der Reihe`);
    tnum[m[1]] = +m[2];
  });
  const h1 = document.querySelector('#teaching-print .pages h1')?.textContent || '';
  if (/\(\d+\)\s*$/.test(h1) && !document.querySelector('#teaching-print .pages .hb-ex-title')) bad('P3', `Titel mit Teilnummer „${h1}“`);
  out.info.sizes = [...sizes].sort((a, b) => a - b);
  out.info.weights = [...weights];
  if (sizes.size > 8) soft('R4', `${sizes.size} Schriftgrade: ${out.info.sizes.join('/')}`);
  if (weights.size > 2) soft('R4', `Gewichte ${out.info.weights.join('/')}`);
  const all = texts.join(' ');
  out.text = all;
  // R11, R14: keine Arbeitsnotizen, keine Marke als Text
  // Build 34 (P4-09/P4-10): auch Prüfvermerke, Repo-Pfade und Verlagsnamen
  const notiz = all.match(/\bBuild \d+|noch nicht ermittelt|\bTODO\b|\bFIXME\b|geprüft \d|daje verlinkt|Aufgaben von theis|KI-Unterstützung, redaktionell|uebergabe\/|\.md\b|Kanal und Originaltitel|Loescher|Editore|Zanichelli|Hueber|Klett|Cornelsen/);
  if (notiz) bad('R11', `interne Notiz „${notiz[0]}“: …${all.slice(Math.max(0, notiz.index - 40), notiz.index + 30)}…`);
  if (/theisapps(?!\.de)/i.test(all)) bad('R14', '„theisapps“ als Text (außer in Adressen …@theisapps.de)');
  const parte = all.match(/\((?:parte|Teil|part|partie) \d+\/\d+\)/);
  if (parte) bad('P3', `„${parte[0]}“ im Auftrag`);
  // R6: Unteilbares nie geteilt; geteilte Teile mit mindestens 2 Zeilen
  document.querySelectorAll('#teaching-print .hb-q-cont, #teaching-print .hb-reading-cont').forEach(c => {
    if (c.querySelector('.hb-match, .hb-opts, .hb-tf, .hb-words') || c.querySelector(':scope > .hb-o')) bad('R6', `Zuordnen/Auswahl/Ordnen geteilt (${c.textContent.trim().slice(0, 30)})`);
    const h = c.getBoundingClientRect().height;
    if (h < 2 * 14) bad('R6', `Fortsetzung mit weniger als 2 Zeilen (${Math.round(h)}px) „${c.textContent.trim().slice(0, 30)}“`);
  });
  // R6 (Build 33): angeschnittener Absatz eines Lesetexts mit mindestens 3 Zeilen auf beiden Seiten
  document.querySelectorAll('#teaching-print .pages .hb-reading-cont > p.hb-p-cont').forEach(p => {
    const lh = parseFloat(getComputedStyle(p).lineHeight) || 22;
    if (p.getBoundingClientRect().height < 3 * lh - 3) bad('R6', `Lesetext: nur ${Math.round(p.getBoundingClientRect().height / lh)} Zeilen nach dem Seitenwechsel „${p.textContent.slice(0, 30)}“`);
  });
  // R6: Schreiblinien-Block nicht unter 2 Linien zerteilt
  P.forEach((p, i) => {
    p.querySelectorAll('.hb-q').forEach(q => {
      const lines = q.querySelectorAll(':scope > .hb-line').length;
      const cont = q.classList.contains('hb-q-cont');
      const next = P[i + 1] && P[i + 1].querySelector('.hb-list > li.hb-q-cont');
      if (lines === 1 && (cont || (next && q === [...p.querySelectorAll('.hb-list > li')].pop() && next.querySelector(':scope > .hb-line')))) bad('R6', `S.${i + 1}: einzelne Schreiblinie abgetrennt`);
    });
  });
  // R9: Linien 8,5–9,5 mm, Lücken ≥ 7 mm hoch, je Aufgabe gleich breit, ≥ 24 mm
  document.querySelectorAll('#teaching-print .pages .hb-line').forEach(l => {
    const h = l.getBoundingClientRect().height / MM;
    if (h < 8.5 || h > 9.5) bad('R9', `Schreiblinie ${h.toFixed(1)} mm`);
  });
  document.querySelectorAll('#teaching-print .pages .hb-q').forEach(q => {
    const gs = [...q.querySelectorAll('.gp:not(.filled)')].filter(g => !g.closest('.hb-sc-row'));
    const ws = gs.map(g => g.getBoundingClientRect().width / MM);
    // Build 35 (Runde 5): Schreibhöhe kommt aus dem Zeilenabstand (≥ 7 mm), die Lücke selbst macht die Zeile nicht höher
    gs.forEach(g => {
      const box = g.closest('p.hb-gap, p.hb-gi, ul.hb-notes > li');
      const h = box ? parseFloat(getComputedStyle(box).lineHeight) / MM : g.getBoundingClientRect().height / MM;
      if (h < 7) bad('R9', `Schreibhöhe der Lücke nur ${h.toFixed(1)} mm`);
    });
    if (ws.length && (Math.max(...ws) - Math.min(...ws) > 0.5 || Math.min(...ws) < 24)) bad('R9', `Lückenbreiten ${Math.min(...ws).toFixed(1)}–${Math.max(...ws).toFixed(1)} mm`);
  });
  // P5-01 (Build 35): Lückentexte – jede Zeile gleich hoch (Lücke erhöht die Zeile nicht), mehrzeilige Texte als Blöcke
  // mit gleichem Abstand, kein Block über zwei Seiten (jede .hb-gi ganz auf einer Seite, kein Fließabsatz mit <br>)
  P.forEach((p, i) => {
    p.querySelectorAll('p.hb-gap, p.hb-gi, ul.hb-notes > li').forEach(el => {
      const lh = parseFloat(getComputedStyle(el).lineHeight);
      const h = el.getBoundingClientRect().height;
      const n = Math.max(1, Math.round(h / lh));
      if (Math.abs(h - n * lh) > 1.5) bad('P5-01', `S.${i + 1}: ungleiche Zeilenhöhe in „${el.textContent.trim().slice(0, 30)}“ (${(h / MM).toFixed(1)} mm bei ${n} × ${(lh / MM).toFixed(1)} mm)`);
      if (el.matches('p.hb-gap') && el.querySelector('br')) bad('P5-01', `S.${i + 1}: Lückentext mit Zeilenumbruch statt Zeilenblöcken`);
    });
    p.querySelectorAll('div.hb-gis').forEach(d => {
      const its = [...d.children];
      const gaps = its.slice(1).map((e, k) => e.getBoundingClientRect().top - its[k].getBoundingClientRect().bottom);
      if (gaps.length && Math.max(...gaps) - Math.min(...gaps) > 0.6) bad('P5-01', `S.${i + 1}: ungleiche Abstände zwischen den Zeilen eines Lückentexts`);
    });
    const pb = p.querySelector(':scope > .doc-foot')?.getBoundingClientRect().top;
    if (pb) p.querySelectorAll('p.hb-gi').forEach(e => e.getBoundingClientRect().bottom > pb + 1 && bad('P5-01', `S.${i + 1}: Zeile eines Lückentexts ragt in den Fuß`));
  });
  // P5-02 (Build 35): Italienisches Blatt (CILS, Anweisungen auf Italienisch) → Quellen einsprachig italienisch, «…» statt „…“
  if (document.querySelector('#teaching-print .hb')?.dataset.l === 'it') {
    const qt = [...document.querySelectorAll('#teaching-print .pages :is(footer.hb-src, .hb-srck)')].map(e => e.textContent).join(' ').replace(/https?:\/\/\S+/g, '');
    const de = qt.match(/\b(?:der|die|das|und|nach|von|vom|am|ist|mit|aus|siehe|Lizenz|Bearbeitung|Bearbeitet|Version|Text|Sachangaben|abgerufen|gekürzt|wörtlich|Wörtlich|Gemeinfrei|Abschnitte?|Einleitung|Kapitel|Anfang|Ausgabe|Autorinnen|Bearbeitungsstand|Versionsgeschichte|laut|Textgrundlage|Januar|Februar|März|Mai|Juni|Juli|Oktober|Dezember|Mitte|Teil)\b/);
    if (de) bad('P5-02', `deutsches Wort „${de[0]}“ in den Quellen: …${qt.slice(Math.max(0, de.index - 40), de.index + 30)}…`);
    if (/[„]/.test(qt)) bad('P5-02', 'deutsche Anführungszeichen „…“ in den Quellen eines italienischen Blatts');
  }
  // P5-02: Kurzzeilen unter Texten mit geschlossenen Anführungszeichen (auch wenn der Titel gekürzt ist)
  document.querySelectorAll('#teaching-print .pages .hb-srck').forEach(e => {
    const t = e.textContent;
    const c = re => (t.match(re) || []).length;
    if (c(/«/g) !== c(/»/g) || c(/„/g) > c(/“/g)) bad('P5-02', `Anführungszeichen nicht geschlossen: „${t.slice(0, 80)}“`);
  });
  // P5-04 (Build 35): Tabellenköpfe laufen nie über ihre Spalte hinaus (z. B. „A — sostenitoriB — critici“)
  document.querySelectorAll('#teaching-print .pages table th').forEach(th => {
    if (th.textContent.trim() && th.scrollWidth > th.clientWidth + 1) bad('P5-04', `Spaltenkopf „${th.textContent.trim().slice(0, 30)}“ zu breit (${th.scrollWidth} > ${th.clientWidth} px)`);
  });
  // R10: Zeilennummern: Vielfache von 5, fortlaufend, auf der Mitte einer Textzeile (± 1 mm)
  const zg = {};
  document.querySelectorAll('#teaching-print .pages .hb-reading[data-zn]').forEach(li => (zg[li.dataset.zn] = zg[li.dataset.zn] || []).push(li));
  if (docState.zeilen === false) {
    if (document.querySelector('#teaching-print .pages .zn')) bad('R10', 'Zeilennummern trotz „aus“');
  } else Object.values(zg).forEach(lis => {
    let want = 5;
    let lines = 0;
    lis.forEach(li => {
      const centers = [];
      li.querySelectorAll('p[data-abs], p.hb-p-cont').forEach(p => {
        const rg = document.createRange();
        const tw = document.createTreeWalker(p, NodeFilter.SHOW_TEXT, { acceptNode: t => (t.parentElement.closest('.abs-nr') || !t.textContent.trim() ? 2 : 1) });
        const tops = [];
        for (let t = tw.nextNode(); t; t = tw.nextNode()) {
          rg.selectNodeContents(t);
          [...rg.getClientRects()].forEach(x => x.width > 0.5 && tops.push([x.top, x.bottom]));
        }
        tops.sort((a, b) => a[0] - b[0]);
        let last = -1e9;
        tops.forEach(([t, b]) => {
          if (t - last > 8) centers.push((t + b) / 2), (last = t);
        });
      });
      lines += centers.length;
      li.querySelectorAll(':scope > .zn').forEach(z => {
        const v = +z.textContent;
        if (v !== want) bad('R10', `Zeilennummer ${v}, erwartet ${want}`);
        want = v + 5;
        const b = z.getBoundingClientRect();
        const c = (b.top + b.bottom) / 2;
        const d = Math.min(...centers.map(x => Math.abs(x - c))) / MM;
        if (!(d <= 1)) bad('R10', `Zeilennummer ${v} ${d.toFixed(2)} mm neben der Zeilenmitte`);
      });
    });
    if (Math.floor(lines / 5) !== (want - 5) / 5) bad('R10', `${lines} Zeilen, aber Nummern bis ${want - 5}`);
  });
  // Build 34 (P4-01): normale Wortabstände – kein „tnum“ im Fließtext; Leerzeichen in Titel und Lesetext ≤ 0,34 em
  if (getComputedStyle(P[0]).fontFeatureSettings !== 'normal') bad('P4-01', `Blatt mit font-feature-settings ${getComputedStyle(P[0]).fontFeatureSettings}`);
  [...document.querySelectorAll('#teaching-print .pages :is(h1, .hb-reading > p, .hb-p)')].slice(0, 6).forEach(el => {
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let t = tw.nextNode(); t; t = tw.nextNode()) {
      const i = t.textContent.indexOf(' ', 1);
      if (i < 1 || i >= t.textContent.length - 1) continue;
      const rg = document.createRange();
      rg.setStart(t, i);
      rg.setEnd(t, i + 1);
      const w = rg.getBoundingClientRect().width / parseFloat(getComputedStyle(t.parentElement).fontSize);
      if (w > 0.34) bad('P4-01', `Leerzeichen ${w.toFixed(2)} em in ${el.tagName}.${el.className} „${t.textContent.slice(0, 24)}“`);
      break;
    }
  });
  // Build 34 (P4-02): Sprache am Blatt und an jedem Lesetext (Silbentrennung nach den Regeln der Textsprache)
  const hb0 = document.querySelector('#teaching-print .pages .hb');
  if (hb0 && !hb0.getAttribute('lang')) bad('P4-02', 'Blatt ohne lang');
  document.querySelectorAll('#teaching-print .pages :is(.hb-reading, .hb-annot)').forEach(li => !li.getAttribute('lang') && bad('P4-02', `Lesetext ohne lang „${li.textContent.trim().slice(0, 30)}“`));
  document.querySelectorAll('#teaching-print .pages .hb-list > li.hb-q').forEach(li => !li.closest('[lang]') && bad('P4-02', 'Aufgabe ohne Sprache'));
  out.info.readLang = document.querySelector('#teaching-print .pages .hb-reading')?.getAttribute('lang') || '';
  // Build 34 (P4-23): Punkte überdecken nie Inhalt (z. B. den Kopf einer Tabelle, wenn der Auftrag nicht wiederholt wird)
  for (const pt of document.querySelectorAll('#teaching-print .pages .hb-pts')) {
    const r = pt.getBoundingClientRect(); const li = pt.closest('li'); if (!li || !r.width) continue;
    const hit = [...li.querySelectorAll('th, td, .hb-o, .hb-sc-row')].find(e => { if (e.contains(pt)) return false; const q = e.getBoundingClientRect(); return q.width && q.left < r.right - 0.5 && q.right > r.left + 0.5 && q.top < r.bottom - 2 && q.bottom > r.top + 2 && e.textContent.trim(); });
    if (hit) bad('Pkt', `Punkte „${pt.textContent.trim()}“ überdecken <${hit.tagName.toLowerCase()}> „${hit.textContent.trim().slice(0, 20)}“`);
  }
  // Build 34 (P4-02): italienischer Text ohne automatische Trennung (Chrome-Trennmuster für Italienisch fehlerhaft)
  const itAuto = [...document.querySelectorAll('#teaching-print .pages :lang(it):is(p, li, td, h1)')].find(e => getComputedStyle(e).hyphens === 'auto');
  if (itAuto) bad('P4-02', `italienischer Text mit hyphens:auto: <${itAuto.tagName.toLowerCase()}> „${itAuto.textContent.trim().slice(0, 30)}“`);
  // Build 34 (P4-07): Wortliste – Spalten auf allen Seiten an derselben Stelle; Schreibspalte der Testfassung ≥ 60 mm
  const tabs = [...document.querySelectorAll('#teaching-print .pages table.doc-table')];
  const colX = t => {
    const row = [...t.tBodies[0].rows].find(r => r.cells.length > 1 && !r.matches('.doc-sec'));
    const pl = t.closest('.paper').getBoundingClientRect().left;
    return row ? [...row.cells].map(c => (c.getBoundingClientRect().left - pl) / MM) : [];
  };
  const x0 = tabs.length ? colX(tabs[0]) : [];
  tabs.slice(1).forEach((t, i) => {
    const xs = colX(t);
    if (xs.length === x0.length && xs.some((x, k) => Math.abs(x - x0[k]) > 0.5)) bad('P4-07', `S.${i + 2}: Spalten bei ${xs.map(x => x.toFixed(1)).join('/')} mm statt ${x0.map(x => x.toFixed(1)).join('/')}`);
  });
  document.querySelectorAll('#teaching-print .pages table.doc-table td.blank').forEach(td => {
    const w = td.getBoundingClientRect().width / MM;
    if (w < 60) bad('P4-07', `Schreibspalte nur ${w.toFixed(1)} mm`);
  });
  // R12: QR mindestens 18 mm
  document.querySelectorAll('#teaching-print .pages :is(.hb-qr, .hb-session-qr) svg').forEach(s => {
    const w = s.getBoundingClientRect().width / MM;
    if (w < 18) bad('R12', `QR ${w.toFixed(1)} mm`);
  });
  /* Build 38 · Druck Runde 6 (Review runde36): je Befund eine Regel, damit er nicht wiederkommt. */
  const ALL = sel => [...document.querySelectorAll('#teaching-print .pages ' + sel)];
  const lineH = el => parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.4;
  // P1-1: Satzergänzung – Linie rechts nur bei einzeiligem Satzanfang; lange Satzanfänge als Absatz mit Linien darunter
  ALL('.hb-sc-row1 > .hb-sc-row > span:not(.gp)').forEach(sp => {
    if (sp.getBoundingClientRect().height > lineH(sp) * 1.5) bad('R38', `P1-1: Satzanfang umbrochen neben der Linie „${sp.textContent.trim().slice(0, 30)}“`);
  });
  ALL('.hb-sc-row.lng').forEach(r => {
    if (!r.querySelector('.hb-line, .hb-sc-ans')) bad('R38', `P1-1: langer Satzanfang ohne Linie darunter „${r.textContent.trim().slice(0, 30)}“`);
  });
  /* Build 39 · Nacharbeit (R39): Hinweis in Klammern am Satzende („(dopo che …)“) nie in der Klammer umbrochen –
     jede Klammer einer Satzergänzung liegt auf genau einer Zeile. */
  ALL('.hb-sc-row').forEach(row => {
    const tw = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let t, txt = '';
    while ((t = tw.nextNode())) nodes.push([t, txt.length]), (txt += t.data);
    const at = k => nodes.reduce((a, x) => (x[1] <= k ? x : a), nodes[0]);
    for (const m of txt.matchAll(/\([^()]{1,40}\)/g)) {
      const [a, ao] = at(m.index), [b, bo] = at(m.index + m[0].length - 1);
      const r = document.createRange();
      r.setStart(a, m.index - ao);
      r.setEnd(b, m.index + m[0].length - bo);
      const zeilen = new Set([...r.getClientRects()].filter(x => x.width > 0.5).map(x => Math.round(x.bottom)));
      if (zeilen.size > 1) bad('R39', `Klammer umbrochen „${m[0]}“`);
    }
  });
  ALL('.hb-sc-row.inl > .gp').forEach(g => {
    if (g.getBoundingClientRect().right > g.closest('.paper').getBoundingClientRect().right - 14 * MM) bad('R38', 'P1-1: Lücke ragt über den Satzspiegel');
  });
  // P1-2: Wortschatztest – Schreibzeilen mindestens 8 mm, nie verdichtet
  ALL('table.doc-test tbody tr:not(.doc-sec)').forEach(tr => {
    const h = tr.getBoundingClientRect().height / MM;
    if (h < 7.9) bad('R38', `P1-2: Zeile im Wortschatztest nur ${h.toFixed(1)} mm`);
  });
  if (ALL('table.doc-test.dense').length) bad('R38', 'P1-2: Wortschatztest verdichtet');
  // Build 44 (11): CILS-Prüfungsteil mit einer einzigen Aufgabe – ohne Nummer, auf dem Blatt wie in den Chiavi
  const eineCils = n => {
    if (!P[0].querySelector('.cs-h, .cs-cover') && !ALL('.cs-h').length) return false;
    let k = 1;
    const li = n.closest('li');
    for (const d of ['previousElementSibling', 'nextElementSibling']) for (let e = li[d]; e && !e.matches('.cs-h'); e = e[d]) k += e.matches('.hb-q:not(.hb-q-cont)') ? 1 : 0;
    return k === 1 || li.matches('.hb-q-cont');
  };
  // P1-3 / P3-5: Nummer bzw. Buchstabe vor jeder Aufgabe im Schlüssel und vor jeder Fortsetzung („continua“)
  // (Sammelzeile mehrerer Kurzantworten: die Buchstaben stehen je Antwort in .kn)
  ALL('li.hb-kq > b.n, .hb-qh-cont > b.n').forEach(n => !n.textContent.trim() && !n.parentElement.querySelector('.kn') && !eineCils(n) && bad('R38', `P1-3: ohne Nummer „${n.parentElement.textContent.trim().slice(0, 30)}“`));
  // P1-4: keine Seite nur mit Quellen; eine Zwischenüberschrift im Lesetext steht nie allein am Seitenende
  P.forEach((p, i) => {
    if (!i || !p.querySelector('.hb-list, .hb-key')) return;
    const content = [...p.querySelectorAll('.hb-list > li, .hb-key > *')].filter(li => !li.matches('.hb-srcl, .hb-srck-li, footer, .hb-src'));
    if (!content.length) bad('R38', `P1-4: S.${i + 1} nur Quellen`);
    const r = [...p.querySelectorAll('.hb-reading')].pop();
    const lastP = r && [...r.querySelectorAll(':scope > p')].pop();
    if (lastP && lastP.firstElementChild?.tagName === 'B' && lastP.textContent.trim() === lastP.firstElementChild.textContent.trim() && r.nextElementSibling === null && P[i + 1]?.querySelector('.hb-reading-cont'))
      bad('R38', `P1-4: S.${i + 1} Zwischenüberschrift „${lastP.textContent.trim()}“ allein am Seitenende`);
  });
  // P1-5: gleiche Arbeitsanweisung nicht dreimal hintereinander als Einzelaufgabe
  // (nur Kurzantworten: Auftrag + Linie; Aufgaben mit eigenen Optionen sind echte Einzelaufgaben)
  const heads = ALL('.hb-list > li.hb-q:not(.hb-drill)').map(li => (li.querySelectorAll(':scope > .hb-line').length === 1 && !li.querySelector('.hb-o, .hb-gap, table') ? (li.querySelector(':scope > .hb-qh .hb-p')?.textContent || '').trim().replace(/«[^»]*»|„[^“]*“/g, '«»') : ''));
  for (let k = 2; k < heads.length; k++) if (heads[k] && heads[k] === heads[k - 1] && heads[k] === heads[k - 2] && /«»/.test(heads[k])) { bad('R38', `P1-5: Anweisung dreimal einzeln „${heads[k].slice(0, 40)}“`); break; }
  // P2-1: Hinweiszeile nie zweimal gleich hintereinander; nie identisch mit dem Auftrag
  const ins = ALL('.hb-qh :is(.hb-ins, .hb-hint)');
  ins.forEach((e, k) => {
    const pr = e.closest('.hb-qh').querySelector('.hb-p');
    if (pr && pr.textContent.trim() === e.textContent.trim()) bad('R38', `P2-1: Hinweis wiederholt den Auftrag „${e.textContent.trim().slice(0, 30)}“`);
    if (k && ins[k - 1].textContent.trim() === e.textContent.trim() && ins[k - 1].closest('li')?.nextElementSibling === e.closest('li')) bad('R38', `P2-1: gleicher Hinweis zweimal „${e.textContent.trim().slice(0, 30)}“`);
  });
  // P2-3: kein „Belegsatz:“ auf einem nicht deutschen Blatt
  const L0 = hb0?.getAttribute('lang') || 'de';
  if (L0 !== 'de' && /Belegsatz/.test(P.map(p => p.textContent).join(' '))) bad('R38', 'P2-3: „Belegsatz“ auf einem fremdsprachigen Blatt');
  // P2-4: Schlüssel ohne vollständige Quellen (Verweis aufs Blatt)
  if (ALL('li.hb-kq').length && !ALL('li.hb-q:not(.hb-kq)').length && /https?:\/\//.test(ALL('footer.hb-src').map(f => f.textContent).join(' '))) bad('R38', 'P2-4: vollständige Quellen im Kurzschlüssel');
  // P2-5: Niveaus im Kopf sortiert
  ALL('.hb-top > b').forEach(b => {
    const lv = (b.textContent.match(/\b[ABC][12]\b/g) || []);
    if (lv.join() !== [...lv].sort().join()) bad('R38', `P2-5: Niveaus unsortiert „${b.textContent.trim()}“`);
  });
  // P2-8: Lückentext mit mehreren Lücken – Lücken nummeriert (oder Zeilen tragen eigene Nummern)
  ALL('.hb-list > li.hb-q:not(.hb-kq) :is(div.hb-gis, p.hb-gap:not(.hb-gi))').forEach(g => {
    if (g.closest('.hb-gis') && g.matches('p')) return;
    const n = g.querySelectorAll('.gp').length;
    if (n >= 2 && !g.querySelector('.gn') && !/^\s*\d+[.)]\s/.test(g.textContent) && !g.closest('.hb-q-cont')) bad('R38', `P2-8: ${n} Lücken ohne Nummern „${g.textContent.trim().slice(0, 30)}“`);
  });
  // P2-12 / P3-6: keine „index.html“-Adresse, keine Prozent-Kodierung, kein Verweis auf die App auf Papier
  const allT = P.map(p => p.textContent).join(' ');
  if (/index\.html\?/.test(allT)) bad('R38', 'P2-12: gedruckter Link mit „index.html“');
  if (/%C3|%E2/.test(allT)) bad('R38', 'P2-12: Adresse mit Prozent-Kodierung');
  const appRef = allT.match(/\((?:außerhalb der App|fuori dall[’']app)\)/);
  if (appRef) bad('R38', `P3-6: „${appRef[0]}“ auf Papier`);
  // P2-10: Formen-Drill als Tabelle mit Schreibhöhe
  ALL('table.hb-drt tbody tr').forEach(tr => tr.getBoundingClientRect().height / MM < 8.5 && bad('R38', 'P2-10: Drill-Zeile unter 8,5 mm'));
  // P2-11: Wortliste ab fünf Spalten – Zusatzangaben unter dem Eintrag; Legende, wenn Kürzel E/F/L gedruckt werden
  if (ALL('table.doc-table:not(.doc-test)').some(t => t.querySelectorAll('thead th').length > 5)) bad('R38', 'P2-11: Wortliste mit mehr als fünf Spalten');
  if (/(?:^|[\s·])[EFL] \p{L}/u.test(ALL('table.doc-table :is(td.rel, .doc-x)').map(e => e.textContent).join(' · ')) && !ALL('.doc-legend').length) bad('R38', 'P2-11: Kürzel E/F/L ohne Legende');
  // P3-3: Paare im Regelkasten ungeteilt
  ALL('.hb-rule td .nw').forEach(e => e.getBoundingClientRect().height > lineH(e.parentElement) * 1.4 && bad('R38', `P3-3: Paar umbrochen „${e.textContent.trim()}“`));
  // P3-5: Ausfülltabelle ohne Doppellinie; Titel des Lesetexts nicht gleich der Überschrift
  ALL('table.hb-tbl tbody tr').forEach(tr => tr.querySelector('td.blank') && parseFloat(getComputedStyle(tr).borderBottomWidth) > 0 && bad('R38', 'P3-5: Doppellinie in der Ausfülltabelle'));
  const h1t = ALL('h1')[0]?.textContent.trim().toLocaleLowerCase();
  ALL('.hb-reading > h3').forEach(h => h1t && h.textContent.trim().toLocaleLowerCase() === h1t && bad('R38', `P3-5: Titel des Lesetexts wiederholt die Überschrift „${h1t.slice(0, 30)}“`));
  /* Build 44 · Druck Runde 7 (R44): Befunde aus runde41/druck.md */
  const oben = e => [...e.getClientRects()].filter(c => c.width > 0.5)[0];
  // 4/10: Nummer, Lücke und Satzzeichen danach in einer Zeile
  ALL('sup.gn').forEach(s => {
    const g = s.nextElementSibling;
    const a = oben(s), b = g && oben(g);
    if (a && b && Math.abs((a.top + a.bottom) / 2 - (b.top + b.bottom) / 2) > lineH(s.parentElement) * 0.8) bad('R44', `4: Nummer ${s.textContent} am Zeilenende, Lücke in der nächsten Zeile`);
  });
  ALL('.gp, .hb-gc').forEach(g => {
    let t = g.nextSibling;
    if (!t && g.closest('.gz')) t = g.closest('.gz').nextSibling;
    if (!t || t.nodeType !== 3 || !/^[.,;:!?…»”’)\]]/.test(t.textContent)) return;
    const w = document.createRange();
    w.setStart(t, 0);
    w.setEnd(t, 1);
    const a = [...g.getClientRects()].pop(), b = w.getClientRects()[0];
    if (a && b && b.top > a.bottom - 1) bad('R44', `10: Satzzeichen „${t.textContent.slice(0, 1)}“ allein in der nächsten Zeile`);
  });
  // 13: Lösung in der Lücke mittig (kein geerbter Einzug)
  ALL('.gp.filled').forEach(g => parseFloat(getComputedStyle(g).textIndent) && bad('R44', '13: Lösung in der Lücke verschoben'));
  P.forEach((p, i) => {
    const lis = [...p.querySelectorAll('.hb-list > li')];
    // 5: „Fortsetzung“ nur oben auf einer neuen Seite
    lis.forEach((li, k) => {
      const vor = lis[k - 1];
      if (li.matches('.hb-q-cont') && vor && vor.matches('.hb-q')) bad('R44', `5: S.${i + 1} Fortsetzung mitten auf der Seite „${li.textContent.trim().slice(0, 30)}“`);
    });
    // 6: erste Teilaufgabe einer Seite immer mit vollem Auftrag
    const e = i && lis.find(li => li.matches('.hb-q'));
    if (e && e.querySelector(':scope > .hb-qh > template.hb-voll')) bad('R44', `6: S.${i + 1} beginnt ohne vollen Auftrag „${e.textContent.trim().slice(0, 40)}“`);
    // 22: keine Seite, auf der von einer Aufgabe nur die Erklärung steht
    const c = lis.find(li => li.matches('.hb-q-cont'));
    if (c && ![...c.children].some(x => !x.matches('.hb-qh-cont, p.hb-ex, .n, template'))) bad('R44', `22: S.${i + 1} nur die Erklärung einer Aufgabe`);
  });
  // 3: „von 1 bis n“ stimmt für jede Ordnen-Aufgabe (zuletzt gedruckter Hinweis)
  let bis = 0;
  ALL('.hb-list > li').forEach(li => {
    if (li.matches('.hb-ex-title, .hb-sheet, .cs-h')) bis = 0;
    const k = li.querySelectorAll('.hb-ord:not(.hb-folge) i.bx.num').length;
    if (!k || li.matches('.hb-q-cont')) return;
    const h = [...li.querySelectorAll('.hb-qh :is(.hb-ins, .hb-hint, .hb-p)')].map(x => /(?:(?:da|von|from|de|del)\s+1\s+(?:a|bis|to|à|al)\s+|\(1–)(\d+)/.exec(x.textContent)).filter(Boolean).pop();
    if (h) bis = +h[1];
    if (bis && bis !== k && !li.nextElementSibling?.matches('.hb-q-cont')) bad('R44', `3: Hinweis „1–${bis}“ bei ${k} Teilen`);
  });
  // 14: „1. ___ · 2. ___“ als Paare; 15: zweite Zeile einer Möglichkeit unter dem Text
  ALL('.hb-gap').forEach(g => /^\s*1[.)]\s*\S?\s*·\s*2[.)]/.test(g.textContent) && bad('R44', `14: Reihenfolge als Fließtext „${g.textContent.trim().slice(0, 30)}“`));
  // 18: Zeichen ohne Glyphe in den Druckschriften nur gezeichnet
  const roh = P.map(p => p.textContent).join(' ').match(/[≠↑↓☺☹ʃʒ₂⅓\u00AD]/);
  if (roh) bad('R44', `18: Zeichen „${roh[0]}“ (U+${roh[0].codePointAt(0).toString(16)}) ohne Druckschrift`);
  // 17: italienisches Blatt ohne deutsche Erklärung
  if (L0 === 'it') ALL('p.hb-ex').forEach(e => !/ = /.test(e.textContent) && /(?:^|\s)(?:der|die|das|und|ist|wird|nicht|heißt)\s/.test(e.textContent.replace(/[„«“][^“”»]*[“”»]/g, '')) && bad('R44', `17: deutsche Erklärung auf italienischem Blatt „${e.textContent.trim().slice(0, 40)}“`));
  // Fortsetzung in der Sprache des Blatts (auch der dritte Teil einer Aufgabe)
  if (L0 !== 'de') ALL('.hb-qh-cont, .hb-qh-lines').forEach(e => /Fortsetzung|Deine Antwort/i.test(e.textContent) && bad('R44', '5: „Fortsetzung“ auf einem fremdsprachigen Blatt'));
  // 19: Schreiblinie im Wortschatztest endet vor der nächsten Spalte
  //     Build 47 (c): echte Linie in Farbe und Stärke der Arbeitsblätter (.hb-line), kein Farbverlauf
  const probe = document.createElement('i');
  probe.className = 'hb-line';
  (document.querySelector('#teaching-print .pages .hb') || document.querySelector('#teaching-print .pages > .paper'))?.append(probe);
  const muster = getComputedStyle(probe);
  const sollLinie = [muster.borderBottomStyle, muster.borderBottomWidth, muster.borderBottomColor].join(' ');
  probe.remove();
  ALL('table.doc-table td.blank, table.hb-tbl td.blank').slice(0, 12).forEach(e => {
    const a = getComputedStyle(e, '::after');
    const ist = [a.borderBottomStyle, a.borderBottomWidth, a.borderBottomColor].join(' ');
    if (ist !== sollLinie) bad('R47', `c: Schreiblinie der Tabelle „${ist}“, Arbeitsblatt „${sollLinie}“`);
    if (/gradient/.test(getComputedStyle(e).backgroundImage)) bad('R47', 'c: Schreiblinie als Farbverlauf');
    if (!e.matches(':last-child') && !(parseFloat(a.right) > 8)) bad('R44', '19: Schreiblinie stößt an die nächste Spalte');
  });
  /* Build 47 · Druck Runde 8 (R47) */
  // a: alle Aufgabennummern (auch „Fortsetzung“ und „La tua risposta“) in einer Farbe und Stärke
  const nrArt = new Set(ALL('.hb-qh .n, .hb-qh-cont .n').filter(e => e.textContent.trim()).map(e => getComputedStyle(e).color + ' ' + getComputedStyle(e).fontWeight));
  if (nrArt.size > 1) bad('R47', `a: Nummern verschieden (${[...nrArt].join(' | ')})`);
  // f: kein „….“, Formen mit „/-“ bleiben zusammen
  if (/…\s?\.(?!\.)/.test(P.map(p => p.innerText).join(' '))) bad('R47', 'f: „….“');
  const gang = document.createTreeWalker(document.querySelector('#teaching-print .pages'), NodeFilter.SHOW_TEXT);
  for (let n; (n = gang.nextNode()); )
    for (const t of n.data.matchAll(/[^\s/]\/-[\p{L}]/gu)) {
      const g = document.createRange();
      g.setStart(n, t.index);
      g.setEnd(n, t.index + t[0].length);
      const rs = [...g.getClientRects()].filter(b => b.width > 0.5);
      if (rs.length > 1 && rs.some(b => b.top > rs[0].bottom - 1)) bad('R47', `f: Umbruch in „${n.data.slice(Math.max(0, t.index - 8), t.index + 6)}“`);
    }
  // b: Test: „/ n“ im Kopf, n = Zahl der Wörter; Wortliste und Lösungsblatt ohne
  const dt = document.querySelector('#teaching-print .pages table.doc-table');
  if (dt) {
    const kopf = document.querySelector('#teaching-print .pages .hb-top')?.textContent.trim() || '';
    const test = dt.matches('.doc-test') && !document.querySelector('#teaching-print .pages td.filled');
    const n = ALL('table.doc-table tbody tr:not(.doc-sec)').length;
    if (test && !kopf.replace(/\s+/g, ' ').endsWith(`Test · / ${n}`)) bad('R47', `b: Kopf „${kopf}“ statt „/ ${n}“`);
    const ln = document.querySelector('#teaching-print .pages .doc-ges i');
    if (test && !(ln && ln.getBoundingClientRect().width > 25 && parseFloat(getComputedStyle(ln).borderBottomWidth) > 0)) bad('R47', 'b: keine Linie für die erreichten Punkte');
    if (test && /\d+$/.test(dlgFileName().replace(/\.\w+$/, '').split(' - ').pop())) bad('R47', `b: Punkte im Dateinamen „${dlgFileName()}“`);
    if (!test && /\/ \d+$/.test(kopf)) bad('R47', `b: Gesamtpunkte auf einer Liste „${kopf}“`);
  }
  // D47-17: Datenvermerk „(parte 1/2)“ nie auf dem Blatt · D47-18: 3.1/3.2 mit hängender Nummer · D47-19: Titel nicht doppelt
  ALL('.hb-p, .q-wahl').forEach(e => /\((?:parte|Teil) \d+\/\d+\)/.test(e.textContent) && bad('R47', `D47-17: „${e.textContent.trim().slice(-20)}“`));
  ALL('.q-wahl > li').forEach(li => {
    const b = li.querySelector('.wahl-n')?.getBoundingClientRect(), s = li.querySelector(':scope > span');
    const rs = s ? [...s.getClientRects()] : [];
    if (!b || !rs.length || rs.some(z => z.left < b.right - 1)) bad('R47', 'D47-18: Text der Auswahl läuft unter die Nummer');
  });
  ALL('.hb-ex-title').forEach(e => {
    const k = e.querySelector('small')?.textContent.trim().toLowerCase();
    const o = e.cloneNode(true);
    o.querySelectorAll('small, .hb-exn').forEach(x => x.remove());
    if (k && o.textContent.trim().toLowerCase() === k) bad('R47', `D47-19: Titel doppelt „${k}“`);
  });
  // D47-08: nie nur der letzte kurze Satz der Musterlösung allein auf der Folgeseite
  ALL('.hb-list > li.hb-q-cont').forEach(li => {
    const m = li.querySelector('.hb-model');
    if (m && li.querySelectorAll('.hb-model').length === 1 && m.textContent.trim().length < 110 && !li.nextElementSibling?.matches('.hb-q-cont') && !li.querySelector('.hb-check, .oa-grp, .hb-oa')) bad('R47', `D47-08: letzter Satz der Lösung allein „${m.textContent.trim().slice(0, 40)}“`);
  });
  // D47-11: im Schlüssel mindestens 6 mm zwischen Antwort und Punkten
  ALL('.hb-keylist > li.hb-kq').forEach(li => {
    const p = [...li.querySelectorAll('*')].find(e => /^\s*(?:\/\s*)?\d+\s*(?:P\.|punt[io]|pt\.?|Punkte?|punt\.)\s*$/i.test(e.textContent) && !e.children.length);
    if (!p) return;
    const q = p.getBoundingClientRect();
    const g = document.createRange();
    let r0 = 0;
    li.querySelectorAll('.hb-k, .hb-model, .kk').forEach(k => (g.selectNodeContents(k), [...g.getClientRects()].forEach(b => b.bottom > q.top && b.top < q.bottom && b.right < q.left + 2 && (r0 = Math.max(r0, b.right)))));
    if (r0 && (q.left - r0) / MM < 5.9) bad('R47', `D47-11: ${((q.left - r0) / MM).toFixed(1)} mm zwischen Antwort und Punkten`);
  });
  // P2-2: Notizlinien zu einem langen Text füllen ihre Seite (kein leerer Raum unter sechs Linien)
  P.forEach((p, i) => {
    const fl = [...p.querySelectorAll('.hb-line.hb-fl')].pop();
    const ft = p.querySelector(':scope > .doc-foot');
    if (fl && ft && p.querySelectorAll('.hb-list > li').length && fl.closest('li') === [...p.querySelectorAll('.hb-list > li')].filter(li => !li.matches('.hb-srcl, .hb-srck-li')).pop()) {
      const rest = (ft.getBoundingClientRect().top - Math.max(...[...p.querySelector('.hb').children].map(c => c.getBoundingClientRect().bottom))) / MM;
      if (rest > 25) bad('R38', `P2-2: S.${i + 1} ${rest.toFixed(0)} mm leer unter den Notizlinien`);
    }
  });
  return out;
}

(async () => {
  const t0 = Date.now();
  const server = await serve();
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
    // Kein Netz nach außen (auch nicht über einen System-Proxy): nur der lokale Testserver ist erreichbar
    proxy: { server: 'http://127.0.0.1:9', bypass: '127.0.0.1,localhost' },
    args: ['--host-resolver-rules=MAP *.supabase.co ~NOTFOUND, MAP *.youtube.com ~NOTFOUND, MAP *.youtube-nocookie.com ~NOTFOUND, MAP *.ytimg.com ~NOTFOUND']
  });
  const withPdf = process.env.PDF !== '0' && has('pdfinfo');
  const pdfText = withPdf && has('pdftotext');
  const pdfFonts = withPdf && has('pdffonts');
  const outDir = process.env.AUS || fs.mkdtempSync(path.join(os.tmpdir(), 'druck-'));
  fs.mkdirSync(outDir, { recursive: true });
  const problems = [];
  async function open() {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'de-DE', reducedMotion: 'reduce', serviceWorkers: 'block' });
    await ctx.route(/supabase\.co|youtube|ytimg|openverse|googleapis|gstatic|theisapps\.de/, r => r.abort());
    // Nachgebauter Supabase-Client (nur Testdaten) für die Einzelansicht einer Person – kein Datenbankzugriff
    await ctx.addInitScript(fs.readFileSync(path.join(__dirname, 'fixtures', 'klasse-mock.js'), 'utf8'));
    await ctx.addInitScript(() => {
      window.DAJE_E2E = true;
      window.DAJE_E2E_ALLE_HOEREN = true;
    });
    const page = await ctx.newPage();
    page.on('pageerror', e => problems.push('Seitenfehler: ' + e.message));
    await page.goto(base + 'index.html?intro=0');
    await page.waitForFunction(() => typeof wsPrint === 'function' && typeof contentList === 'function' && typeof hbPaginate === 'function');
    await page.evaluate(() => {
      save('daje-lehrkraft-ok', true);
      setPortalAudience('teach');
      refreshAudience();
    });
    return { ctx, page };
  }
  let { ctx, page } = await open();
  const reset = (design = 'schlicht', instr = 'target') =>
    page.evaluate(
      ([d, i]) => {
        document.body.classList.remove('previewing-teaching', 'printing-teaching');
        document.querySelectorAll('dialog[open]').forEach(x => x.close());
        hbOpt.rule = undefined;
        hbOpt.link = true;
        hbOpt.transcript = false;
        docState.design = d;
        Object.assign(docState, { points: true, zeilen: true, layout: 'list' });
        saveDocState();
        setInstrPref(i);
      },
      [design, instr]
    );
  // Einen Fall öffnen und messen: Vorschau (Bildschirm) und Druck (print) – gleiche Seiten, gleiche Lage
  async function pruefe(name, js, { design = 'schlicht', instr = 'target', pdf = withPdf } = {}) {
    await reset(design, instr);
    await page.evaluate(js);
    await page.waitForFunction(() => document.querySelector('#teaching-print .pages > .paper'));
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(80);
    // Schrift nachgeladen (Leicht lesbar, Klassisch)? dann wurde neu aufgeteilt
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(40);
    const snap = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('#teaching-print .pages > .paper')].map(p => {
          const r = p.getBoundingClientRect();
          const z = parseFloat(getComputedStyle(p.parentElement).zoom) || 1;
          const kids = [...p.querySelectorAll('.hb-list > li, tbody > tr, .doc-foot')].map(e => Math.round(((e.getBoundingClientRect().top - r.top) / 1) * 10) / 10);
          return { z, kids, text: p.textContent.length };
        })
      );
    // Vorschau ohne Zoom vergleichen
    const zoom = await page.evaluate(() => document.querySelector('#teaching-print .pages').style.zoom);
    await page.evaluate(() => (document.querySelector('#teaching-print .pages').style.zoom = 1));
    const vorschau = await snap();
    await page.evaluate(z => (document.querySelector('#teaching-print .pages').style.zoom = z), zoom);
    await page.evaluate(() => {
      document.body.classList.add('printing-teaching');
      if (typeof dlgPageRule === 'function') dlgPageRule();
    });
    await page.emulateMedia({ media: 'print' });
    const druck = await snap();
    const m = await page.evaluate(messen);
    // Build 35: WORD=* bzw. WORD=name,name legt zusätzlich den Word-Export (HTML-Inhalt der .doc) neben die PDF
    if (process.env.WORD && (process.env.WORD === '*' || process.env.WORD.split(',').includes(name))) {
      const w = await page.evaluate(() => {
        let cap = null;
        let fn = '';
        const oc = URL.createObjectURL;
        const ck = HTMLAnchorElement.prototype.click;
        URL.createObjectURL = b => ((cap = b), 'blob:x');
        HTMLAnchorElement.prototype.click = function () {
          fn = this.download;
        };
        try {
          docWordFile();
        } finally {
          URL.createObjectURL = oc;
          HTMLAnchorElement.prototype.click = ck;
        }
        return cap ? cap.text().then(t => ({ t, fn })) : null;
      });
      if (w) fs.writeFileSync(path.join(outDir, name + '.doc.html'), w.t);
    }
    // Build 47 (R47): Word – Schreibzellen mit Linie direkt am Element, Kopf „/ n“, kein „….“
    if (await page.evaluate(() => !!document.querySelector('#teaching-print .pages :is(table.doc-table, table.hb-tbl)'))) {
      const w = await page.evaluate(() => {
        const F = [];
        const d = new DOMParser().parseFromString(docWordHTML(), 'text/html').body;
        d.querySelectorAll('td.blank').forEach(t => /border-bottom:\s*0\.5pt solid/.test(t.getAttribute('style') || '') || F.push('Word: Schreibzelle ohne Linie'));
        const kopf = [...document.querySelectorAll('#teaching-print .pages .doc-ges')].map(e => e.textContent.trim().replace(/\s+\/ /, ' ____ / '))[0];
        if (kopf && !d.querySelector('.top')?.textContent.includes(kopf)) F.push('Word: Gesamtpunkte fehlen im Kopf');
        if (/…\s?\.(?!\.)/.test(d.textContent)) F.push('Word: „….“');
        return F;
      });
      if (w.length) (m.fail.R47 = m.fail.R47 || []).push(...w);
    }
    // R1: Vorschau = Druck (Zahl der Seiten und Lage jeder Einheit)
    if (vorschau.length !== druck.length) (m.fail.R1 = m.fail.R1 || []).push(`Vorschau ${vorschau.length} Seiten, Druck ${druck.length}`);
    else
      vorschau.forEach((v, i) => {
        const d = druck[i];
        const diff = v.kids.length !== d.kids.length ? 99 : Math.max(0, ...v.kids.map((y, k) => Math.abs(y - d.kids[k])));
        if (diff > 1) (m.fail.R1 = m.fail.R1 || []).push(`S.${i + 1}: Lage weicht im Druck um ${diff}px ab`);
      });
    if (pdf) {
      const file = path.join(outDir, name + '.pdf');
      await page.pdf({ path: file, preferCSSPageSize: true, printBackground: true });
      const n = +String(execFileSync('pdfinfo', [file])).match(/Pages:\s+(\d+)/)[1];
      m.info.pdfPages = n;
      if (n !== m.pages) (m.fail.R1 = m.fail.R1 || []).push(`PDF ${n} Seiten, Vorschau ${m.pages}`);
      if (pdfText)
        for (let k = 1; k <= n; k++) {
          const t = String(execFileSync('pdftotext', ['-f', String(k), '-l', String(k), '-layout', file, '-']));
          if (!/© 2026/.test(t)) (m.fail.R3 = m.fail.R3 || []).push(`PDF S.${k}: ohne © 2026`);
          // Build 34 (P4-02): italienischer Text nicht nach deutschen Regeln getrennt („ent-rato“ statt „en-trato“):
          // Konsonant + r/l (muta cum liquida) bleibt im Italienischen zusammen
          if (m.info.readLang === 'it') {
            const tr = t.match(/[a-zàèéìòù]*[bcdfgptv]-\n\s*[rl][aeiouàèéìòù][a-zàèéìòù]*/);
            if (tr) (m.fail['P4-02'] = m.fail['P4-02'] || []).push(`PDF S.${k}: Trennung „${tr[0].replace(/\s+/g, ' ')}“`);
          }
          // P5-03 (Build 35): Adressen nie nach einem Bindestrich umbrochen („…/licenses/by-“ ⏎ „sa/4.0“ sieht wie eine Trennung aus)
          const ub = t.match(/(?:https?:\/\/|www\.)\S*[\w]-\n/);
          if (ub) (m.fail['P5-03'] = m.fail['P5-03'] || []).push(`PDF S.${k}: Adresse am Bindestrich umbrochen „${ub[0].trim().slice(-40)}“`);
          // Build 38 (P2-12): auch nicht vor einem Bindestrich („…del ⏎ -presidente“) und nie „)“ am Zeilenanfang bzw. „(“ am Zeilenende einer Adresse
          const ub2 = t.match(/(?:https?:\/\/|www\.)\S*\n\s*-\S/) || t.match(/(?:https?:\/\/|www\.)\S*\n\s*\)/) || t.match(/\(\s*\n\s*https?:/);
          if (ub2) (m.fail['P5-03'] = m.fail['P5-03'] || []).push(`PDF S.${k}: Adresse ungünstig umbrochen „${ub2[0].replace(/\s+/g, ' ').slice(-40)}“`);
          if (!t.replace(/\s+/g, ' ').includes((m.info.pn || [])[k - 1] || '§')) (m.fail.R3 = m.fail.R3 || []).push(`PDF S.${k}: Seitenzahl „${(m.info.pn || [])[k - 1]}“ fehlt`);
        }
      if (pdfFonts) {
        const f = String(execFileSync('pdffonts', [file])).split('\n').slice(2).map(l => l.split(/\s+/)[0]).filter(Boolean);
        const fremd = f.filter(x => !/Inter|Atkinson|Lora/i.test(x));
        // Build 34 (P4-03): keine Type-3-Schriften (statische Schnitte → TrueType/CID)
        const t3 = String(execFileSync('pdffonts', [file])).split('\n').slice(2).filter(l => /\bType 3\b/.test(l)).map(l => l.split(/\s+/)[0]);
        if (t3.length) (m.fail['P4-03'] = m.fail['P4-03'] || []).push('Type 3: ' + [...new Set(t3)].join(', '));
        m.info.fonts = [...new Set(f.map(x => x.replace(/^[A-Z]{6}\+/, '')))];
        if (fremd.length) (m.fail.R15 = m.fail.R15 || []).push('fremde Schriften: ' + [...new Set(fremd)].join(', '));
      }
    }
    // IOS=1 (Build 33): die iOS-Ersatzregeln aus app.css (sonst nur in WebKit aktiv) mit nachgestellten Geräterändern
    // 6/12/15/20 mm drucken – jedes Blatt muss auf genau eine Seite passen (gleiche Seitenzahl wie die Vorschau).
    if (pdf && process.env.IOS) {
      for (const rand of [6, 12, 15, 20]) {
        const h = await page.addStyleTag({ content: IOS_CSS + `@page{margin:${rand}mm !important}@page theisblatt{margin:${rand}mm !important}` });
        const file = path.join(outDir, name + '-ios' + rand + '.pdf');
        await page.pdf({ path: file, preferCSSPageSize: true, printBackground: true });
        const n = +String(execFileSync('pdfinfo', [file])).match(/Pages:\s+(\d+)/)[1];
        if (n !== m.pages) (m.fail.R1 = m.fail.R1 || []).push(`iOS-Ersatz (${rand} mm Rand): PDF ${n} Seiten, Vorschau ${m.pages}`);
        await h.evaluate(e => e.remove());
        if (rand !== 12) fs.unlinkSync(file);
      }
    }
    await page.emulateMedia({ media: 'screen' });
    await page.evaluate(() => document.body.classList.remove('printing-teaching', 'previewing-teaching'));
    return m;
  }

  const filt = process.env.FALL ? new RegExp(process.env.FALL) : null;
  const rows = [];
  const ruleStat = {};
  let failed = 0;
  const RULES = ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'R9', 'R10', 'R11', 'R12', 'R13', 'R14', 'R15', 'Name', 'WP7', 'WP8', 'Pkt', 'P3', 'P4-01', 'P4-02', 'P4-03', 'P4-04', 'P4-06', 'P4-07', 'P5-01', 'P5-02', 'P5-03', 'P5-04', 'R38', 'R39', 'R44', 'R47'];
  const ptsOf = {};
  RULES.forEach(r => (ruleStat[r] = { ok: 0, fail: 0 }));
  const pagesOf = {};
  for (const [name, js, max, art, design, instr] of CASES) {
    if (filt && !filt.test(name)) continue;
    let m;
    try {
      m = await pruefe(name, js, { design: design || 'schlicht', instr: instr || 'target' });
    } catch (e) {
      m = { pages: 0, fail: { R1: ['Fehler: ' + e.message.split('\n')[0]] }, soft: {}, info: {} };
      await ctx.close().catch(() => {});
      ({ ctx, page } = await open());
    }
    pagesOf[name] = m.pages;
    ptsOf[name] = art === 'key' ? m.info.keyPts : m.info.pts;
    // R7 hart (Build 33): vordere Seiten ≥ 70 %, letzte ≥ 20 % – außer bei begründeten Ausnahmen
    if (!R7_AUSNAHMEN[name] && art !== 'liste') {
      if ((m.info.low || []).length) (m.fail.R7 = m.fail.R7 || []).push(`vordere Seite unter 70 %: S.${m.info.low.join(', S.')}`);
      if (m.info.lastLow !== undefined) (m.fail.R7 = m.fail.R7 || []).push(`letzte Seite nur ${m.info.lastLow} %`);
    }
    if (max && m.pages > max) (m.fail.R8 = m.fail.R8 || []).push(`${m.pages} Seiten, erlaubt ${max}`);
    const ok = !Object.keys(m.fail).length;
    RULES.forEach(r => (m.fail[r] ? ruleStat[r].fail++ : ruleStat[r].ok++));
    if (!ok) failed++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(22)} ${String(m.pages).padStart(2)} S.  Füllung ${JSON.stringify(m.info.fill || [])}${Object.keys(m.soft).length ? '  (weich: ' + Object.entries(m.soft).map(([k, v]) => k + ' ' + v.join('; ')).join(' | ') + ')' : ''}`);
    if (!ok) Object.entries(m.fail).forEach(([k, v]) => console.log(`       ${k}: ${[...new Set(v)].slice(0, 4).join(' | ')}${v.length > 4 ? ` (+${v.length - 4})` : ''}`));
    rows.push({ name, pages: m.pages, fail: m.fail, soft: m.soft, info: { ...m.info } });
  }
  // R8: Lösungen höchstens so viele Seiten wie das Aufgabenblatt
  for (const [a, b] of PAIRS)
    if (pagesOf[a] && pagesOf[b] && pagesOf[b] > pagesOf[a]) {
      failed++;
      ruleStat.R8.fail++;
      console.log(`FAIL R8 ${b}: Lösungen ${pagesOf[b]} Seiten > Aufgabenblatt ${pagesOf[a]}`);
    }

  const pp = KEYPAIRS.filter(([a, b]) => ptsOf[a] !== undefined && ptsOf[b] !== undefined).map(([a, b]) => `${a} ${ptsOf[a]}/${ptsOf[b]}`);
  if (pp.length) console.log('Punkte Blatt/Schlüssel: ' + pp.join(' · '));
  for (const [a, b] of KEYPAIRS)
    if (ptsOf[a] !== undefined && ptsOf[b] !== undefined && ptsOf[a] !== ptsOf[b]) {
      failed++;
      ruleStat.Pkt.fail++;
      console.log(`FAIL Pkt ${a}: Blatt ${ptsOf[a]} Punkte, Schlüssel ${b} ${ptsOf[b]}`);
    }

  /* Build 44 · Druck Runde 7 (2): Nummernnachweis – jede sichtbare Nummer auf Blatt, Lösung und in Word gehört zur Antwort mit
     derselben Nummer im Schlüssel. Fester Satz in jedem Lauf, der ganze Bestand mit ALLE=1. */
  await reset();
  await page.evaluate(`void 0;${[nummernLesen, nummernPruefen, wordPruefen, bestandPruefen].join(';')};Object.assign(window,{nummernLesen,nummernPruefen,wordPruefen,bestandPruefen})`);
  const nachweis = (ids, art) =>
    page.evaluate(
      ([ids, art]) => {
        const w = [];
        const lies = (sol, wort) => {
          document.querySelectorAll('dialog[open]').forEach(x => x.close());
          if (art === 'mappe') (wsDraft = { title: 'Nummern', sheets: [[...ids]], rule: false, ruleSet: true }), wsPrint(sol);
          else if (art === 'cils') ((docCurrent = { kind: 'cils', solutions: sol }), dlgShow({ title: 'CILS', side: '', paper: cilsSheetHTML(ids, sol, 'CILS') }));
          else showTeaching(ids[0]), printTeaching(sol);
          const r = nummernLesen();
          if (wort) w.push(...wordPruefen(r, docWordHTML(), sol));
          return r;
        };
        const xs = ids.map(findTask);
        const a = lies(0, true), l = lies(1, true), k = lies(2, false);
        const e = nummernPruefen(xs, a, l, k);
        e.fehler.push(...w);
        return e;
      },
      [ids, art]
    ).catch(e => ({ aufgaben: 0, nummern: 0, fehler: ['Fehler: ' + e.message.split('\n')[0]] }));
  let nrA = 0, nrN = 0, nrF = 0;
  const NR_FEST = [
    // eigene Nummern 31–36, 7a/7b, Text ordnen, zwei Lücken je Zeile, Fehler in anderer Reihenfolge, Tabelle, Zuordnen, Kategorien, Hören, Ordnen
    ...['g-daje-202-043', 'g-daje-202-166', 'g-daje-202-126', 'g-daje-b1b2-134', 'g-daje-b1b2-198', 'g-daje-b1b2-047', 'g-daje-b1b2-001', 'g-it11-relativi-l3', 'g-it13-leseverstehen-s1', 'g-ecco1-ere-presente-m2', 'it-a2-ordine-al-bar'].map(id => [[id], '']),
    [F5, 'mappe'],
    [ABI, 'mappe'],
    [['g-daje-202-043'], 'mappe'],
    // CILS: Prüfungsteile mit einer und mit mehreren Aufgaben
    [['g-it13-leseverstehen-s1', 'it-a2-ordine-al-bar', 'g-daje-202-012'], 'cils'],
    [['g-it13-scrittura-s3'], 'cils'] // Teil B: B.1 auf Blatt und Schlüssel
  ];
  if (!filt && !process.env.CASES) {
    for (const [ids, art] of NR_FEST) {
      const e = await nachweis(ids, art);
      (nrA += e.aufgaben), (nrN += e.nummern), (nrF += e.fehler.length);
      if (e.fehler.length || !e.nummern) (failed++, console.log(`FAIL Nummern ${art} ${ids.join('+')}: ${e.fehler.slice(0, 4).join(' | ')}`));
    }
    console.log(`Nummern: ${NR_FEST.length} feste Fälle, ${nrA} Aufgaben, ${nrN} Nummern (Blatt und Lösung) gegen Schlüssel und Word, ${nrF} Fehler`);
    const b = await page.evaluate(() => bestandPruefen());
    if (b.fehler.length) (failed++, console.log('FAIL Bestand: ' + b.fehler.slice(0, 10).join(' | ')));
    console.log(`Bestand: ${b.text}`);
  }

  /* Build 47 · Druck Runde 8 (D47-01/02/04/14): ganzer Bestand, Deutsch und Italienisch, Blatt und Word – jeder Ausgangstext und jede
     Vorgabe aus den Daten steht auf dem Blatt. Schnell (ungeteiltes Blatt) in jedem Lauf, mit Seitenaufteilung bei ALLE=1. */
  if (!filt && !process.env.CASES) {
    await reset();
    await page.evaluate(`UEBERSETZT=${JSON.stringify(inhalt.UEBERSETZT)};inhaltN=${inhalt.inhaltN};inhaltSaetze=${inhalt.inhaltSaetze};${['inhaltKoerper', 'inhaltVorgaben', 'inhaltPruefen', 'inhaltDaten'].map(k => `window.${k}=${inhalt[k]}`).join(';')};void 0`);
    // D47-05: Word – die Schrift der Gestaltung, nicht Georgia („sans-serif“ ist keine Serifenschrift)
    for (const [design, soll] of [['schlicht', /^body\{font-family:'?Inter.*h4\{font-family:'?Inter/], ['leicht', /^body\{font-family:'?Atkinson/], ['klassisch', /^body\{font-family:'?Inter.*h4\{font-family:'?Lora'?, Georgia/]]) {
      await reset(design);
      await page.evaluate(one('g-daje-202-003', 0));
      const css = await page.evaluate(() => {
        const oc = URL.createObjectURL, ck = HTMLAnchorElement.prototype.click;
        let b = null;
        URL.createObjectURL = x => ((b = x), 'blob:x');
        HTMLAnchorElement.prototype.click = () => {};
        try { docWordFile(); } finally { (URL.createObjectURL = oc), (HTMLAnchorElement.prototype.click = ck); }
        return b.text().then(t => t.match(/body\{[^}]*\}/)[0] + t.match(/h1,h2,h3,h4\{[^}]*\}/)[0]);
      });
      if (!soll.test(css) || (design !== 'klassisch' && /Georgia/.test(css))) (failed++, console.log(`FAIL Word-Schrift ${design}: ${css}`));
    }
    await reset();
    const d = await page.evaluate(() => inhaltDaten());
    if (d.fehler.length) (failed++, d.fehler.slice(0, 20).forEach(f => console.log('FAIL Daten: ' + f)));
    console.log('Daten: ' + d.text);
    const ids = await page.evaluate(() => contentList('grammar').filter(x => x.questions?.length).map(x => x.id)).then(a => (process.env.NUR ? a.filter(id => process.env.NUR.split(',').includes(id)) : a));
    const e = { blaetter: 0, stuecke: 0, fehler: [] };
    for (let i = 0; i < ids.length; i += 60) {
      const r = await page.evaluate(([a, s]) => inhaltPruefen(a, s), [ids.slice(i, i + 60), !process.env.ALLE]);
      (e.blaetter += r.blaetter), (e.stuecke += r.stuecke), e.fehler.push(...r.fehler);
    }
    if (e.fehler.length || !e.stuecke) (failed++, e.fehler.slice(0, 40).forEach(f => console.log('FAIL Inhalt: ' + f)));
    console.log(`Inhalt: ${ids.length} Pakete, ${e.blaetter} Ausgaben (Deutsch/Italienisch, Blatt/Word${process.env.ALLE ? ', mit Seitenaufteilung' : ''}), ${e.stuecke} Textstücke, ${e.fehler.length} fehlen in ${new Set(e.fehler.map(f => f.split(' ')[0])).size} Paketen`);
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(x => x.close()));
  }

  // ALLE=1: jedes Grammatik- und Hörpaket als Einzelblatt (nur DOM, ohne PDF)
  if (process.env.ALLE) {
    const ids = await page.evaluate(() => [...contentList('grammar'), ...contentList('listening')].filter(x => x.questions?.length).map(x => x.id)).then(a => (process.env.NUR ? a.filter(id => process.env.NUR.split(',').includes(id)) : a));
    let n = 0, bad = 0;
    const perRule = {};
    for (const id of ids) {
      let m;
      try {
        m = await pruefe('alle-' + id, one(id, 0), { pdf: false });
      } catch (e) {
        m = { fail: { R1: ['Fehler: ' + e.message.split('\n')[0]] } };
        await ctx.close().catch(() => {});
        ({ ctx, page } = await open());
      }
      n++;
      delete m.fail.R7; // Füllgrad bei Einzelblättern nur weich
      if (Object.keys(m.fail).length) {
        bad++;
        Object.keys(m.fail).forEach(k => (perRule[k] = (perRule[k] || 0) + 1));
        console.log(`FAIL alle ${id}: ` + Object.entries(m.fail).map(([k, v]) => `${k} ${[...new Set(v)].slice(0, 2).join(' | ')}`).join(' ║ '));
      }
      if (n % 100 === 0) console.log(`… ${n}/${ids.length} Pakete, ${bad} mit Befund`);
    }
    console.log(`ALLE: ${n - bad}/${n} Pakete ohne Befund; je Regel: ${JSON.stringify(perRule)}`);
    if (bad) failed++;
    await reset();
    await page.evaluate(`void 0;${[nummernLesen, nummernPruefen, wordPruefen, bestandPruefen].join(';')};Object.assign(window,{nummernLesen,nummernPruefen,wordPruefen,bestandPruefen})`);
    // CILS-Heft: jedes Hörpaket und jedes zehnte Grammatikpaket einzeln (auch Prüfungsteile mit einer einzigen Aufgabe), Mappen zu fünft
    const cils = ids.filter((id, i) => i % 10 === 0 || !/^g-/.test(id));
    const mappen = Array.from({ length: Math.ceil(ids.length / 5) }, (_, i) => ids.slice(i * 5, i * 5 + 5)).filter((_, i) => i % 5 === 0);
    let a = 0, z = 0, f = 0;
    for (const [i, art] of [...ids.map(i => [[i], '']), ...cils.map(c => [[c], 'cils']), ...mappen.map(m => [m, 'mappe'])]) {
      const e = await nachweis(i, art);
      (a += e.aufgaben), (z += e.nummern);
      if (e.fehler.length) f++, console.log(`FAIL Nummern ${i}: ${e.fehler.slice(0, 3).join(' | ')}`);
    }
    console.log(`ALLE Nummern: ${ids.length} Pakete einzeln, ${cils.length} im CILS-Heft, ${mappen.length} Mappen zu fünft: ${a} Aufgaben, ${z} Nummern geprüft, ${f} mit Fehler`);
    if (f) failed++;
  }

  await browser.close();
  server.close();
  console.log('\nJe Regel (Fälle ok / mit Befund): ' + RULES.map(r => `${r} ${ruleStat[r].ok}/${ruleStat[r].fail}`).join(' · '));
  if (process.env.BERICHT) fs.writeFileSync(process.env.BERICHT, JSON.stringify({ rows, ruleStat }, null, 1));
  if (problems.length) console.log('Seitenfehler:\n  ' + [...new Set(problems)].slice(0, 8).join('\n  '));
  console.log(`\n${rows.length - rows.filter(r => Object.keys(r.fail).length).length}/${rows.length} Fälle ohne Befund · ${((Date.now() - t0) / 1000).toFixed(0)} s${withPdf ? '' : ' (ohne PDF-Auswertung)'}`);
  process.exit(failed || problems.length ? 1 : 0);
})();
