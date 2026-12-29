/* Browsertest Build 43 · Vorbereitung (UEBERGABE-OPUS.md 7k-b43-vorbereitung; Befunde L41-02 … L41-21 aus runde41/lehrkraft.md)
 *  L41-02 frühere Lernjahre nie still dabei   L41-03 Teilen gibt die offene Seite weiter   L41-04/05 Suche (Lehrkraft und Lernende)
 *  L41-07 Test ohne Lösung   V1 Anzahl/Neu mischen/Lösungsblatt   L41-08 Auswahl aufheben, Lektion drucken
 *  L41-09 QR-Code ganz im Bild   L41-10 Aufgabenlink mit Kern und Stufen   L41-11/14/15 Beamer   L41-12 ausgeblendete Hörübung
 *  L41-13 Zahl live   L41-16 Karten springen nicht   L41-17 ein Name je Blatt   L41-18 Sitzung   L41-19 Arbeitsfassungen
 *  L41-20 keine Lernstand-Texte   L41-21 Akzent lesbar
 *
 * Start (im Ordner portal):  CHROMIUM_PATH=/opt/pw-browsers/chromium node tests/vorbereitung43.e2e.cjs   (SCHRITT=… nur passende)
 * Eigener Server auf dist, frische Browserprofile, kein Netz nach außen; Klassensitzungen nur mit fixtures/klasse-mock.js.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const DIST = path.resolve(path.join(__dirname, '..', 'dist'));
const MOCK = fs.readFileSync(path.join(__dirname, 'fixtures', 'klasse-mock.js'), 'utf8');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.md': 'text/markdown; charset=utf-8' };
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
const results = [];
async function step(name, fn) {
  if (process.env.SCHRITT && !name.includes(process.env.SCHRITT)) return;
  try {
    await fn();
    results.push(['ok', name]);
    console.log('ok   ' + name);
  } catch (e) {
    results.push(['FAIL', name]);
    console.log('FAIL ' + name + '\n     ' + String(e.message).split('\n').slice(0, 12).join(' / '));
  }
}
const M1 = 'g-ecco1-passato-prossimo-essere-l1';

/* Suchwörter der Prüfung (runde41, 123 Wörter) und neue: erwartetes erstes Grammatikthema (RegExp), Bereich ('B:…'),
   Wortschatz/Übung/Hören ('W', 'U', 'H' = Gruppe vorhanden) oder '-' = ehrlich nichts (gibt es in daje nicht). */
const SUCHE = [
  ['passato prossimo', /^Il passato prossimo con avere/], ['Passato prossimo Kl. 9', /^Passato prossimo e imperfetto/], ['passato prossimo Klasse 9', /^Passato prossimo e imperfetto/],
  ['passato prossimo 9', /^Passato prossimo e imperfetto/], ['Perfekt mit essere', /^Il passato prossimo con essere/], ['Perfekt mit sein', /^Il passato prossimo con essere/],
  ['Hilfsverb', /passato prossimo con avere/], ['ausiliare', /passato prossimo con avere/], ['Partizip Perfekt', /participi/], ['Angleichung', /accordo/], ['accordo', /accordo/],
  ['Vergangenheit', /passato prossimo/], ['imperfetto passato prossimo', /^Passato prossimo e imperfetto/], ['Imperfekt oder Perfekt', /^Passato prossimo e imperfetto/],
  ['passato prossimo oder imperfetto', /^Passato prossimo e imperfetto/], ['si-Satz', /ipotetico/], ['Wenn-Satz', /ipotetico/], ['se-Satz', /ipotetico/], ['Bedingungssatz', /ipotetico/],
  ['Relativpronomen', /^Il pronome relativo/], ['Konjunktionen', /quando e perché/], ['bestimmte Artikel', /^L’articolo determinativo/], ['bestimmter Artikel', /^L’articolo determinativo/],
  ['Artikel', /^L’articolo determinativo/], ['Possessivpronomen', /^I pronomi possessivi/], ['Possessivbegleiter', /^Gli aggettivi possessivi/], ['Verschmelzung', /^Le preposizioni articolate/],
  ['Präposition mit Artikel', /^Le preposizioni articolate/], ['preposizioni articolate', /^Le preposizioni articolate/], ['direktes Objektpronomen', /^I pronomi diretti/], ['direkte Objektpronomen', /^I pronomi diretti/],
  ['ci und ne', /^Ci e ne/], ['ne', / ne( |$)|Ci e ne/], ['piacere', /mi piace/], ['reflexive Verben', /^I verbi riflessivi/], ['Reflexivverben', /^I verbi riflessivi/],
  ['essen', 'U'], ['Essen und Trinken', 'U'], ['Familie', /famiglia/], ['famiglia', /famiglia/], ['Schule', 'U'], ['Urlaub', 'U'], ['vacanze', 'U'], ['Weihnachten', 'U'], ['natale', 'U'],
  ['Umwelt', /sostenibilità/], ['ambiente', 'W'], ['Mafia', 'W'], ['Migration', 'U'], ['Wetter', 'W'], ['Stadt', /città/], ['Kleidung', /^I colori/], ['Sport', 'W'], ['Musik', /musica/], ['Rom', 'H'],
  ['Lernjahr 2', 'G9'], ['2. Lernjahr', 'G9'], ['Kl. 9', 'G9'], ['Klasse 9', 'G9'], ['9', 'tipps'], ['Lektion 3', 'G'], ['Leseverstehen', /^Leseverstehen/], ['Lesetext', /^Leseverstehen/], ['Lesen', /^Leseverstehen/],
  ['Hörverstehen', 'B:Hörverstehen'], ['Vokabeltest', 'B:Wortschatz'], ['Wortschatztest', 'B:Wortschatz'], ['Test', 'B:Wortschatz'], ['Schulaufgabe', 'B:Unterrichtsmappe'], ['Stegreifaufgabe', 'B:Unterrichtsmappe'],
  ['Ex', 'B:Unterrichtsmappe'], ['Vertretung', 'B:Vertretungsstunde'], ['Vertretungsstunde', 'B:Vertretungsstunde'], ['Arbeitsblatt', 'B:Unterrichtsmappe'], ['Beamer', 'B:Unterrichtsmappe'],
  ['Lösung', 'B:Unterrichtsmappe'], ['Differenzierung', 'B:Unterrichtsmappe'], ['Wiederholung', /ipasso/], ['Schreiben', /scrivere/], ['E-Mail', 'U'], ['Bildbeschreibung', '-'], ['Diktat', '-'], ['Aussprache', /pronuncia/], ['Lückentext', '-'],
  ['Passiv', /^La forma passiva/], ['gerundio', /gerundio/], ['stare + gerundio', /^Stare \+ gerundio/], ['stare per', 'G'], ['Adverbien', /avverbi/], ['Vergleich', /^Il comparativo/], ['bello', /^Bello/], ['Imperativ', /^L’imperativo/],
  ['Zeiten', /tempi/], ['Verben auf -ire', /-ire/], ['are ere ire', /^I verbi in -are/], ['Präsens', /presente/], ['unregelmäßige Verben', /^I verbi irregolari/], ['Modalverben', /^Venire, sapere e i verbi modali/], ['Fragewörter', /^Le domande/],
  ['passato prosimo', /^Il passato prossimo/], ['Subjuntivo', /^Il congiuntivo presente/], ['Conditional', /condizionale/], ['Futur', /^Il futuro semplice/], ['Infinitiv mit Präposition', /^Cominciare a/], ['Satzstellung', /posizione/],
  ['Verneinung', /^La negazione/], ['doppelte Verneinung', /^Non … niente/], ['Sprachmittlung', /^Sprachmittlung/], ['Landeskunde', 'G'], ['Neapel', '-'], ['Dante', /^Dante/], ['Hörübung', 'B:Hörverstehen'], ['eA', 'G'],
  ['Alphabet', '-'], ['Begrüßung', '-'], ['sich vorstellen', /^Presentarsi/], ['Uhrzeit', /^L’ora/], ['trapassato', /^Il trapassato prossimo/], ['congiuntivo presente', /^Il congiuntivo presente/],
  ['indirekte Rede', /^Il discorso indiretto/], ['Zeitformen', /tempi/], ['dimostrativi', /^Questo, questa/], ['Mengenangaben', /^Le quantità/]
];
const NEU = [
  ['Präteritum', /^L’imperfetto/], ['praesens', /presente/], ['Konj', /congiuntivo/], ['Konjunktiv', /^Il congiuntivo presente/], ['Pronomen', /^I pronomi diretti/], ['Steigerung', /^Il comparativo/], ['Superlativ', /superlativo/],
  ['Zukunft', /^Il futuro semplice/], ['passato remoto', /^Passato remoto/], ['Dativ', /indiretti/], ['Akkusativ', /diretti/], ['Teilungsartikel', /partitivo/], ['Plusquamperfekt', /trapassato/], ['Höflichkeitsform', /cortesia/],
  ['es gibt', /^C’è e ci sono/], ['Demonstrativpronomen', /^Questo/], ['Ordnungszahlen', /ordinali/], ['Farben', /colori/], ['Datum', /^La data/], ['Doppelpronomen', /combinati/], ['Mehrzahl', /plurale/], ['Verneinungen', /negazione/],
  ['Possessivpronomen Kl. 9', /possessivi/], ['Grafik', /statistiche/], ['Oberstufe', 'G'], ['9. Klasse', 'G9'], ['Klasse 9b', 'G9'], ['Jgst. 9', 'G9'], ['Secondo anno', 'G9'], ['zweites Lernjahr', 'G9'], ['Vokabeltest Klasse 9', 'B:Wortschatz'],
  ['Projektor', 'B:Unterrichtsmappe'], ['Extemporale', 'B:Unterrichtsmappe'], ['Klasse 5', '-'],
  ['kixblork', '-'], ['blablub', '-'], ['Quarktasche', '-'], ['xyz', '-'], ['Fahrradkette', '-'], ['qwertz', '-'], ['asdf jkl', '-'], ['Zylinderkopf', '-']
];

(async () => {
  const server = await serve();
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const problems = [];
  async function fresh(opts = {}) {
    const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1180, height: 820 }, locale: 'de-DE', reducedMotion: 'reduce', hasTouch: !!opts.touch });
    await ctx.route(/supabase\.co|youtube|ytimg|openverse/, r => r.abort());
    await ctx.addInitScript(() => (window.DAJE_E2E = true));
    await ctx.addInitScript(MOCK);
    if (opts.speicher) await ctx.addInitScript(s => { for (const [k, v] of Object.entries(s)) if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); }, opts.speicher);
    const page = await ctx.newPage();
    page.on('dialog', d => d.accept());
    page.on('pageerror', e => problems.push('Seitenfehler: ' + e.message));
    await page.goto(opts.url || base + '?intro=0', { waitUntil: 'networkidle' });
    if (!opts.lernend)
      await page.evaluate(() => {
        save('daje-lehrkraft-ok', true);
        setPortalAudience('teach');
        refreshAudience();
      });
    return { ctx, page };
  }
  const beamerAn = async p => {
    await p.evaluate(() => !document.documentElement.classList.contains('is-beamer') && document.getElementById('beamer-open').click());
    await p.waitForTimeout(900);
  };
  const buch = async (p, vol = 2) => {
    await p.evaluate(() => nav('vokabeln'));
    await p.click(`.ws-cover[data-vol="${vol}"]`);
  };
  const lektion1 = async p => {
    await p.click('[data-ws="multi-on"]');
    const u = p.locator('.ws-unit').first();
    const n = await u.locator('[data-ws="pick"]').count();
    for (let i = 0; i < n; i++) await p.locator('.ws-unit').first().locator('[data-ws="pick"]').nth(i).check();
    return n;
  };
  const wahl = async (p, sel) => {
    await p.evaluate(s => document.querySelector('#teaching-print ' + s).click(), sel);
    await p.waitForTimeout(120);
  };
  const tabelle = p => p.$$eval('#teaching-print tbody tr:not(.doc-sec)', rs => rs.map(r => [...r.cells].map(c => c.textContent.trim())));

  /* ---------- Suche ---------- */
  async function suchen(p, liste, teacher) {
    const falsch = [];
    for (const [q, soll] of liste) {
      const r = await p.evaluate(q => {
        dajeSuche.open(q);
        const g = {};
        document.querySelectorAll('#su-res .su-group').forEach(s => (g[s.querySelector('h2').textContent] = [...s.querySelectorAll('.su-item')].map(i => [i.querySelector('b').textContent, i.textContent])));
        return { g, leer: !!document.querySelector('.su-empty') };
      }, q);
      const G = r.g.Grammatik || [];
      let ok;
      if (soll instanceof RegExp) ok = G.length && soll.test(G[0][0]);
      else if (soll === '-') ok = r.leer;
      else if (soll === 'tipps') ok = 'Zum Beispiel' in r.g;
      else if (soll === 'G') ok = G.length > 0;
      else if (soll === 'G9') ok = G.length >= 10 && G.every(x => /Kl\. 9|Klasse 9|2\. Lernjahr/.test(x[1]));
      else if (soll === 'W') ok = !!r.g.Wortschatz;
      else if (soll === 'U') ok = !!r.g['Übungen'];
      else if (soll === 'H') ok = !!r.g['Hörverstehen'];
      else {
        const b = soll.slice(2);
        const nurLehrkraft = ['Unterrichtsmappe', 'Vertretungsstunde'].includes(b);
        ok = teacher || !nurLehrkraft ? (r.g.Bereiche || []).some(x => x[0] === b) : !(r.g.Bereiche || []).some(x => x[0] === b);
      }
      if (!ok) falsch.push(`${q}: ${JSON.stringify(Object.fromEntries(Object.entries(r.g).map(([k, v]) => [k, v.slice(0, 2).map(x => x[0])])))}`);
    }
    assert.deepEqual(falsch, []);
  }
  await step(`L41-04/05 Suche der Lehrkraft: ${SUCHE.length} Wörter der Prüfung und ${NEU.length} neue, das Naheliegende steht oben, Unsinn findet nichts`, async () => {
    const { ctx, page: p } = await fresh();
    await suchen(p, SUCHE, true);
    await suchen(p, NEU, true);
    const ms = await p.evaluate(() => { const t = performance.now(); for (const q of ['Perfekt', 'Schule', 'Vergangenheit', 'kixblork', 'Klasse 9']) dajeSuche.open(q); return (performance.now() - t) / 5; });
    assert.ok(ms < 400, 'Suche zu langsam: ' + Math.round(ms) + ' ms');
    await ctx.close();
  });
  await step('L41-04/05 Suche der Lernenden: dieselben Themen, keine Lehrkraft-Bereiche', async () => {
    const { ctx, page: p } = await fresh({ lernend: true });
    // „Rom“: die Hörübungen dazu sind für Lernende ausgeblendet oder bleiben – hier zählt das Thema
    await suchen(p, SUCHE.filter(([, s]) => s !== 'H' && s !== 'W'), false);
    await suchen(p, NEU, false);
    await ctx.close();
  });
  await step('L41-04/05 Grammatik „Thema suchen“ und Mappe nutzen dieselbe Suche', async () => {
    const { ctx, page: p } = await fresh();
    const r = await p.evaluate(() => {
      const it = grTopics();
      const t = q => dajeSuche.themen(q, it).map(x => x.title);
      return { modal: t('Modalverben')[0], kl: dajeSuche.themen('Kl. 9', it).every(x => x.band === 2), quatsch: t('kixblork').length };
    });
    assert.match(r.modal, /verbi modali/);
    assert.ok(r.kl);
    assert.equal(r.quatsch, 0);
    const n = await p.evaluate(() => {
      Object.assign(wsQuick, { mode: 'thema', kind: 'grammar', band: 0, level: '' });
      const z = q => ((wsQuick.query = q), wsqPool().length);
      const kl9 = (z('Perfekt Kl. 9'), wsqPool().every(x => (x.grammar.band || grBand(x)) === 2));
      return { alle: z(''), modal: z('Modalverben'), zwei: z('Modalverben, Verneinung'), neg: z('Verneinung'), quatsch: z('kixblork'), kl9 };
    });
    assert.ok(n.modal > 0 && n.modal < n.alle / 5, JSON.stringify(n));
    assert.ok(n.zwei > n.modal && n.zwei > n.neg, JSON.stringify(n));
    assert.equal(n.quatsch, 0);
    assert.ok(n.kl9, 'Kl. 9 in der Mappe: andere Klasse dabei');
    const art = await p.evaluate(() => ((wsQuick.query = 'articolo'), wsqPool().filter(x => /articolat/i.test(x.grammar.topicTitle) && !/articol[oi]/i.test([x.title, x.description, ...(x.topics || [])].join(' '))).map(x => x.grammar.topicTitle)));
    assert.deepEqual(art, [], '„articolo“ findet auch articolate');
    await ctx.close();
  });
  await step('L41-13 Mappe: Zahl der passenden Übungen läuft beim Tippen mit, Fokus bleibt', async () => {
    const { ctx, page: p } = await fresh();
    await p.evaluate(() => { Object.assign(wsQuick, { mode: 'thema', kind: 'grammar', band: 0, level: '', query: '', touched: true }); wsComposer(); });
    await p.waitForSelector('#wsq-query', { state: 'attached' });
    await p.evaluate(() => (document.querySelector('.ws-quick').open = true));
    const vor = await p.textContent('#wsq-zahl');
    await p.locator('#wsq-query').pressSequentially('Modalverben');
    await p.waitForTimeout(400);
    const nach = await p.textContent('#wsq-zahl');
    assert.notEqual(nach, vor);
    assert.equal(await p.evaluate(() => document.activeElement.id), 'wsq-query');
    await p.fill('#wsq-query', 'kixblork');
    await p.waitForTimeout(400);
    assert.match(await p.textContent('#wsq-zahl'), /^0 /);
    await ctx.close();
  });

  /* ---------- Wortschatz drucken ---------- */
  await step('L41-02/20 Lektion 1 aus Secondo anno: 146 Wörter, nichts aus Primo anno; dazugewählt steht der Umfang da; Titel aus der Auswahl', async () => {
    const { ctx, page: p } = await fresh();
    await buch(p);
    const n = await lektion1(p);
    const bar = await p.textContent('.ws-action');
    assert.match(bar, new RegExp(`^146 Wörter · ${n} Abschnitte ausgewählt`));
    assert.ok(!/Primo anno/.test(bar));
    assert.equal(await p.locator('[data-ws="cum"]').isChecked(), false);
    await p.click('[data-ws="print"]');
    await p.waitForTimeout(300);
    assert.equal(await p.textContent('.dlg-head > b'), 'Secondo anno · 1 · Ricordi');
    assert.match(await p.textContent('.doc-zahl'), /^146 Wörter · [3-5] Seiten$/);
    assert.ok(!/Primo anno/.test(await p.textContent('#teaching-print .pages')));
    await p.click('[data-portal="close-print"]');
    await p.check('[data-ws="cum"]');
    assert.match(await p.textContent('.ws-action'), /dazu 1026 aus Primo anno.*zusammen 1172 Wörter, als Liste etwa \d+ Seiten/);
    // neu geöffnet ist die Vorwahl wieder aus
    await p.click('[data-ws="home"]');
    await buch(p);
    await p.click('[data-ws="multi-on"]');
    assert.equal(await p.locator('[data-ws="cum"]').isChecked(), false);
    await ctx.close();
  });
  await step('L41-08 „Auswahl aufheben“ heißt, was es tut; „Lektion üben“ druckt die ganze Lektion (Test in 5 Taps)', async () => {
    const { ctx, page: p } = await fresh();
    await buch(p);
    await lektion1(p);
    const t = await p.textContent('.ws-tools');
    assert.match(t, /Auswahl aufheben/);
    assert.ok(!/Fertig mit Auswählen/.test(t));
    await p.click('[data-ws="none"]');
    assert.equal(await p.locator('.ws-action').count(), 0);
    await p.click('[data-ws="multi-off"]');
    await p.locator('.ws-unit-go').first().click();
    await p.click('#ws-train-dialog [data-ws="print-dialog"]');
    await p.waitForTimeout(300);
    assert.equal(await p.textContent('.dlg-head > b'), 'Secondo anno · 1 · Ricordi');
    await ctx.close();
  });
  await step('V1 Wortschatztest: 20 Wörter auf einer Seite vorgewählt, Lösungsblatt gleiche Wörter und Folge, „Neu mischen“, nichts gespeichert', async () => {
    const { ctx, page: p } = await fresh();
    await buch(p);
    await p.locator('.ws-unit-go').first().click();
    await p.click('#ws-train-dialog [data-ws="print-dialog"]');
    assert.equal(await p.locator('#teaching-print [data-doc-n], #teaching-print [data-doc-mix]').count(), 0, 'Wortliste ohne Testwahl');
    await wahl(p, 'input[data-doc-layout][value="test-de"]');
    assert.match(await p.textContent('.doc-zahl'), /^20 von 14\d Wörtern · 1 Seite$/);
    assert.deepEqual(await p.$$eval('#teaching-print input[data-doc-n]', xs => xs.map(x => x.value)), ['0', '10', '20', '30']);
    const test = await tabelle(p);
    assert.equal(test.length, 20);
    assert.ok(test.every(r => r[0] === '' && r[1]));
    assert.equal(new Set(test.map(r => r[1])).size >= 19, true, 'Wörter doppelt');
    await wahl(p, 'input[data-doc-loes][value="1"]');
    const loes = await tabelle(p);
    assert.deepEqual(loes.map(r => r[1]), test.map(r => r[1]), 'andere Folge');
    assert.ok(loes.every(r => r[0]), 'Lösung fehlt');
    assert.match(await p.textContent('#teaching-print .hb-top'), /Lösungsblatt/);
    assert.equal(await p.locator('#teaching-print .hb-id').count(), 0);
    await wahl(p, 'input[data-doc-loes][value="0"]');
    await wahl(p, '[data-doc-mix]');
    const neu = await tabelle(p);
    assert.equal(neu.length, 20);
    assert.notDeepEqual(neu, test);
    await wahl(p, 'input[data-doc-n][value="10"]');
    assert.equal((await tabelle(p)).length, 10);
    await wahl(p, 'input[data-doc-n][value="0"]');
    const alle = await tabelle(p);
    assert.ok(alle.length > 130);
    assert.ok((await p.locator('#teaching-print .doc-sec').count()) >= 4, 'alle: Listenfolge mit Abschnitten');
    // gespeichert sind nur die bekannten Druckeinstellungen
    const st = await p.evaluate(() => JSON.parse(localStorage.getItem('ripassa-doc-v1')));
    assert.deepEqual(Object.keys(st).sort(), ['accent', 'cols', 'design', 'font', 'layout', 'points', 'testCols', 'zeilen']);
    // eine kurze Liste (≤ 30) steht ganz da
    await p.click('[data-portal="close-print"]');
    await p.evaluate(() => openVocabDoc('it-redemittel-referat'));
    await p.waitForTimeout(150);
    assert.match(await p.textContent('.doc-zahl'), /^\d+ Wörter · /);
    await ctx.close();
  });
  await step('L41-07 Test nie mit Lösung: alte Spaltenwahl (Beispiel, Hinweis …) gilt nur für die Liste, in beiden Richtungen', async () => {
    const alt = { design: 'schlicht', layout: 'test-de', cols: ['target', 'de', 'definition', 'example', 'usage', 'contrast', 'synonyms', 'family', 'related', 'ipa'], points: true, zeilen: true };
    const { ctx, page: p } = await fresh({ speicher: { 'ripassa-doc-v1': alt } });
    const koepfe = () => p.$$eval('#teaching-print .paper:first-child thead th', xs => xs.map(x => x.textContent));
    const pruefen = async layout => {
      const id = 'it-ecco1-m2-arte-cultura-scienze';
      await p.evaluate(([l, i]) => { docState.layout = l; docState.testCols = ['definition', 'example', 'usage', 'contrast', 'synonyms', 'family', 'related', 'ipa']; openVocabDoc(i); }, [layout, id]);
      await wahl(p, 'input[data-doc-n][value="0"]').catch(() => {});
    };
    await p.evaluate(() => openVocabDoc('it-ecco1-m2-arte-cultura-scienze'));
    await p.waitForTimeout(150);
    assert.deepEqual(await koepfe(), ['Italienisch', 'Deutsch']);
    assert.ok(!(await p.locator('#teaching-print [data-doc-col="example"]').count()), 'Beispiel im Test Italienisch wählbar');
    await pruefen('test-de');
    assert.deepEqual(await koepfe(), ['Italienisch', 'Deutsch', 'Erklärung']);
    await pruefen('test-it');
    const k = await koepfe();
    assert.ok(!k.includes('Hinweis') && !k.includes('Unterscheide') && !k.includes('Verwandte Wörter'), k.join());
    // die Liste behält die alte Wahl
    await wahl(p, 'input[data-doc-layout][value="list"]');
    assert.equal(await p.locator('#teaching-print [data-doc-col="example"]').isChecked(), true);
    assert.deepEqual(await p.evaluate(() => docState.cols), alt.cols);
    await ctx.close();
  });
  await step('V1 iPhone und iPad hoch: Seitenzahl steht über dem Blatt, „Anpassen“ bleibt beim Ändern offen', async () => {
    for (const viewport of [{ width: 393, height: 852 }, { width: 820, height: 1180 }]) {
      const { ctx, page: p } = await fresh({ viewport });
      await p.evaluate(() => { docState.layout = 'test-de'; openVocabDoc('it-ecco1-m2-arte-cultura-scienze'); });
      await p.waitForTimeout(200);
      const r = await p.evaluate(() => { const z = document.querySelector('.doc-zahl').getBoundingClientRect(), s = document.querySelector('.pages').getBoundingClientRect(); return { oben: z.bottom <= s.top + 1, links: z.left >= 0 && z.right <= innerWidth }; });
      assert.deepEqual(r, { oben: true, links: true });
      if (await p.locator('[data-dlg-side]').isVisible()) {
        await p.click('[data-dlg-side]');
        await p.click('[data-doc-mix]');
        assert.ok(await p.evaluate(() => $('teaching-print').classList.contains('side-open')));
      }
      await p.emulateMedia({ media: 'print' });
      assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('.doc-zahl')).display), 'none');
      await ctx.close();
    }
  });

  /* ---------- Teilen ---------- */
  await step('L41-03 Teilen gibt Thema, Buch und Werkzeug weiter (Lernende landen dort); ohne teilbaren Inhalt kein Knopf', async () => {
    const { ctx, page: p } = await fresh();
    const link = async () => {
      await p.click('#share');
      const u = await p.inputValue('#share-url');
      await p.click('#share-dialog [data-close]');
      await p.waitForTimeout(80);
      return u;
    };
    await p.evaluate(() => dajeSuche.open('Passato prossimo e imperfetto'));
    await p.locator('#su-res [data-gr-topic]').first().click();
    await p.waitForTimeout(100);
    const thema = await link();
    assert.match(thema, /seite=grammatik&buch=/);
    await buch(p);
    const buchLink = await link();
    assert.match(buchLink, /seite=vokabeln&buch=/);
    for (const [url, h1] of [[thema, 'Passato prossimo e imperfetto'], [buchLink, 'Secondo anno']]) {
      const l = await fresh({ lernend: true, url });
      assert.equal((await l.page.textContent('#main h1')).trim(), h1);
      await l.ctx.close();
    }
    for (const [v, da] of [['start', false], ['suche', false], ['fortschritt', false], ['klassen', false], ['sammlung', false], ['verben', true], ['zahlen', true], ['wuerfeln', true], ['hoeren', true], ['grammatik', true], ['vokabeln', true]])
      assert.equal(await p.evaluate(v => (nav(v), !!$('share').getClientRects().length), v), da, v);
    await p.goBack();
    assert.equal(await p.locator('#share').isVisible(), true);
    await p.evaluate(i => openListening(i), M1);
    assert.match(await link(), /hoeren=/);
    await ctx.close();
  });

  /* ---------- Aufgabenlink ---------- */
  await step('L41-10 Aufgabenlink aus „Differenzieren“: „Für alle“ und „Mehr Übung“ (freiwillig) mit Stufenwahl, neutral; gemerkt; alte flache Links wie bisher', async () => {
    const { ctx, page: p } = await fresh();
    const r = await p.evaluate(() => {
      const t = grTopics().find(t => t.title === 'Il passato prossimo con avere');
      grKern(t).forEach(x => wsToggle(x.id));
      wsComposer();
      document.querySelector('[data-ws-diff-kern]').click();
      const items = wsDraft.sheets.flat().map(i => 'g:' + i);
      return { hint: document.querySelector('.ws-diff-hint').textContent, kern: grKern(t).length, n: items.length, url: hwURL({ title: wsDraft.title + ' · alle Stufen', items }), flach: hwURL({ title: 'Hausaufgabe', items }) };
    });
    assert.ok(!/Übersicht/.test(r.hint), 'ohne Konto gibt es keine Übersicht: ' + r.hint);
    const l = await fresh({ lernend: true, url: r.url, viewport: { width: 820, height: 1180 } });
    const q = l.page;
    const h = (await q.$$eval('.hw-frei-h', x => x.map(y => y.textContent))).join('|');
    assert.match(h, /^Für alle\|Mehr Übung freiwillig/);
    assert.ok(!/alle Stufen/.test(await q.textContent('h1')));
    assert.match(await q.textContent('.page-head'), new RegExp(`0 von ${r.kern} erledigt`));
    assert.ok(!/schwach|leicht|einfach|schwer|Basis/i.test(await q.textContent('.hw-stufen')), 'neutral');
    const alle = await q.locator('.hw-frei > li').count();
    assert.equal(alle, r.n - r.kern);
    await q.click('[data-kl-stufe="2"]');
    assert.ok((await q.locator('.hw-frei > li').count()) < alle);
    assert.equal(await q.locator('.hw-tasks:not(.hw-frei) > li').count(), r.kern);
    assert.equal(await q.evaluate(() => document.activeElement.dataset.klStufe), '2');
    await q.reload({ waitUntil: 'networkidle' });
    assert.equal(await q.getAttribute('[data-kl-stufe="2"]', 'aria-pressed'), 'true', 'Stufe nicht gemerkt');
    await q.evaluate(() => nav('start'));
    assert.match(await q.textContent('.hw-home'), new RegExp(`0 von ${r.kern} erledigt`));
    await l.ctx.close();
    const f = await fresh({ lernend: true, url: r.flach });
    assert.equal(await f.page.locator('.hw-stufen, .hw-frei-h').count(), 0);
    assert.equal(await f.page.locator('.hw-tasks > li').count(), r.n);
    await f.ctx.close();
    await ctx.close();
  });
  await step('L41-12 Ausgeblendete Hörübung im Link: „zeigt dir deine Lehrkraft“, gelöschte Inhalte weiter eigener Satz; Karte sagt „nur für dich sichtbar“', async () => {
    const { ctx, page: p } = await fresh();
    const u = await p.evaluate(() => {
      const zu = contentList('listening').filter(listeningHiddenForLearners).map(x => 'l:' + x.id);
      return { eine: hwURL({ title: 'Hören', items: [zu[0], 'g:g-ecco1-passato-prossimo-essere-l1'] }), zwei: hwURL({ title: 'Hören', items: [zu[0], zu[1], 'g:gibt-es-nicht'] }) };
    });
    await p.evaluate(() => nav('hoeren'));
    const flags = await p.$$eval('#catalog-grid .lcard', c => c.map(x => x.querySelector('.lcard-meta').textContent));
    assert.ok(flags.some(f => /nur für dich sichtbar/.test(f)) && flags.every(f => !/Rechte offen/.test(f)), flags.join('|'));
    const l = await fresh({ lernend: true, url: u.eine });
    const t = await l.page.textContent('#main');
    assert.match(t, /Eine Übung zeigt dir deine Lehrkraft im Unterricht\./);
    assert.ok(!/gibt es in dieser Version nicht mehr/.test(t));
    await l.page.goto(u.zwei, { waitUntil: 'networkidle' });
    const t2 = await l.page.textContent('#main');
    assert.match(t2, /2 Übungen zeigt dir deine Lehrkraft im Unterricht\./);
    assert.match(t2, /gibt es in dieser Version nicht mehr/);
    assert.ok(!/0 von 0/.test(t2));
    await l.ctx.close();
    await ctx.close();
  });

  /* ---------- Beamer ---------- */
  await step('L41-09 Sitzung am Beamer, noch niemand da: QR-Code und Adresse ganz im ersten Bild (vier Fenster), keine Nullen', async () => {
    for (const [width, height] of [[1180, 820], [820, 1180], [1440, 900], [1920, 1080]]) {
      const { ctx, page: p } = await fresh({ viewport: { width, height } });
      await p.evaluate(() => { const c = __mockSb(0); ACC.teacher = 'approved'; klTeach = c; view = 'sitzung'; render(); });
      await p.waitForSelector('.kl-live');
      await beamerAn(p);
      await p.waitForSelector('.kl-beam-join');
      const r = await p.evaluate(() => {
        const b = s => document.querySelector(s).getBoundingClientRect();
        const q = b('.kl-beam-join svg'), u = b('.kl-beam-join .kl-url');
        return { q: [q.top, q.bottom, q.width], u: [u.bottom, u.right], breit: document.documentElement.scrollWidth, sum: document.querySelectorAll('.kl-summary, .kl-bar-wrap').length };
      });
      const wo = `${width}×${height}: ${JSON.stringify(r)}`;
      assert.ok(r.q[0] >= 72 && r.q[1] <= height, wo);
      assert.ok(r.q[2] >= 280, 'QR zu klein, ' + wo);
      assert.ok(r.u[0] <= height && r.u[1] <= width && r.breit <= width, wo);
      assert.equal(r.sum, 0);
      await ctx.close();
    }
  });
  await step('L41-11/14 Vergleichen am Beamer: Korbnamen bleiben im Kasten, Titel liegt nie unter der Leiste', async () => {
    for (const [width, height] of [[820, 1180], [1180, 820], [1440, 900]]) {
      const { ctx, page: p } = await fresh({ viewport: { width, height } });
      await p.evaluate(() => openListening(grTopics().flatMap(t => t.items).find(i => /Abitudine, descrizione o azione unica/.test(i.title)).id));
      await beamerAn(p);
      await p.click('[data-bm-vgl]');
      await p.waitForTimeout(500);
      const r = await p.evaluate(() => {
        const b = document.querySelector('.beamer-bar').getBoundingClientRect(), t = document.querySelector('.bm-titel').getBoundingClientRect();
        let raus = 0;
        document.querySelectorAll('.cat-row').forEach(z => {
          const o = z.querySelector('.cat-opts').getBoundingClientRect(), c = z.querySelector('.bm-cv')?.getBoundingClientRect();
          z.querySelectorAll('.cat-opt span').forEach(s => { const x = s.getBoundingClientRect(); if (x.right > o.right + 1 || (c && x.right > c.left + 1)) raus++; });
        });
        return { raus, zeilen: document.querySelectorAll('.cat-row').length, unter: t.right > b.left && t.bottom > b.top && t.top < b.bottom };
      });
      assert.ok(r.zeilen >= 8);
      assert.equal(r.raus, 0, width + ': Text läuft aus dem Kasten');
      assert.equal(r.unter, false, width + ': Titel unter der Leiste');
      await ctx.close();
    }
  });
  await step('L41-14 Langer Titel: eine Zeile mit „…“ neben der Leiste', async () => {
    const { ctx, page: p } = await fresh();
    await p.evaluate(i => openListening(i), M1);
    await beamerAn(p);
    await p.click('[data-bm-vgl]');
    await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelectorAll('.lesson-head h1, .bm-titel').forEach(e => (e.textContent = 'Un titolo molto lungo che non può stare accanto alla barra del proiettore perché supera di molto lo spazio che resta a sinistra dei pulsanti')));
    await p.waitForTimeout(200);
    const r = await p.evaluate(() => { const e = document.querySelector('.bm-titel'), t = e.getBoundingClientRect(), b = document.querySelector('.beamer-bar').getBoundingClientRect(); return { frei: t.right <= b.left || t.top >= b.bottom, kurz: e.scrollWidth > e.clientWidth, hoch: t.height }; });
    assert.ok(r.frei && r.kurz && r.hoch < 60, JSON.stringify(r));
    await ctx.close();
  });
  await step('L41-15 Meldung „In der Mappe“ schließt beim Start des Beamers', async () => {
    const { ctx, page: p } = await fresh();
    await p.evaluate(i => { openListening(i); wsToggle(i); }, M1);
    assert.equal(await p.evaluate(() => $('toast').hidden), false);
    await beamerAn(p);
    assert.equal(await p.evaluate(() => $('toast').hidden), true);
    await ctx.close();
  });
  await step('L41-21 Fehler-Runde: häufige Antwort mit Wellenlinie darunter, nicht durchgestrichen', async () => {
    const { ctx, page: p } = await fresh();
    const s = await p.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<p class="kl-runde-wrong"><q>è</q></p>'); const c = getComputedStyle(document.querySelector('.kl-runde-wrong q')); return [c.textDecorationLine, c.textDecorationStyle]; });
    assert.deepEqual(s, ['underline', 'wavy']);
    await ctx.close();
  });

  /* ---------- Mappe, Katalog, Sitzung, Texte ---------- */
  await step('L41-16 Themenseite: Karten bleiben beim Sammeln stehen', async () => {
    for (const width of [1180, 820, 393]) {
      const { ctx, page: p } = await fresh({ viewport: { width, height: 900 } });
      await p.evaluate(() => dajeSuche.open('Passato prossimo e imperfetto'));
      await p.locator('#su-res [data-gr-topic]').first().click();
      await p.waitForSelector('.gr-ex [data-ws-add]');
      const lage = () => p.$$eval('.gr-ex', xs => xs.map(x => { const r = x.getBoundingClientRect(), b = x.querySelector('[data-ws-add]').getBoundingClientRect(); return [r.height, b.left - r.left, b.top - r.top, b.width].map(Math.round); }));
      const vor = await lage();
      await p.evaluate(() => document.querySelectorAll('.gr-ex [data-ws-add]').forEach((b, i) => i < 3 && b.click()));
      assert.equal(await p.locator('.gr-ex [data-ws-add][aria-pressed="true"]').count(), 3);
      assert.deepEqual(await lage(), vor, width + ' px');
      await ctx.close();
    }
  });
  await step('L41-17 Ein Name je Blatt: „Arbeitsblatt“ und „Lösungsblatt“ in Mappe, Vorschau und Hörkarten', async () => {
    const { ctx, page: p } = await fresh();
    const r = await p.evaluate(i => {
      wsToggle(i);
      wsPrint(0);
      const seite = document.querySelector('#teaching-print .dlg-side').textContent;
      document.querySelector('[data-portal="close-print"]').click();
      nav('hoeren');
      const karte = document.querySelector('#catalog-grid').textContent;
      showTeaching('it-a2-ordine-al-bar');
      return { seite, karte, fenster: document.querySelector('.teaching-print-actions').textContent };
    }, M1);
    for (const [k, t] of Object.entries(r)) assert.ok(/Arbeitsblatt/.test(t) && !/Aufgabenblatt/.test(t), k + ': ' + t.slice(0, 200));
    assert.match(r.seite, /Lösungsblatt/);
    assert.match(r.fenster, /ArbeitsblattLösungsblattKurzer Schlüssel/);
    await ctx.close();
  });
  await step('L41-18 Sitzung: „seit 1 Min.“; nach dem Ende keine Meldungen, kein „gerade aktiv“', async () => {
    const { ctx, page: p } = await fresh();
    await p.evaluate(() => { const c = __mockSb(8); window.__mockApply = true; ACC.teacher = 'approved'; klTeach = c; view = 'sitzung'; render(); });
    await p.waitForSelector('.kl-hands');
    const t = await p.textContent('.kl-hands');
    assert.match(t, /seit \d+ Min\./);
    assert.ok(!/seit vor/.test(t));
    assert.match(await p.textContent('.kl-summary'), /gerade aktiv/);
    await p.click('[data-kl-close]');
    await p.click('dialog[open] [data-frage="ok"]');
    await p.waitForFunction(() => /beendet/.test(document.querySelector('.kl-head')?.textContent || ''));
    assert.ok(!/gerade aktiv|✋/.test(await p.textContent('.kl-summary')));
    assert.ok(!/Meldungen|✋/.test(await p.evaluate(() => document.querySelector('.kl-live').innerText)));
    assert.equal(await p.locator('.kl-tile.has-hand, .kl-dot.on').count(), 0);
    await ctx.close();
  });
  await step('L41-19 Hörmaterial: kein Schalter, der alles ausblendet; gesetzt nennt der Leertext den Grund und den Weg zurück', async () => {
    const { ctx, page: p } = await fresh();
    await p.evaluate(() => nav('hoeren'));
    const r = await p.evaluate(() => ({ alle: contentList('listening').length, arbeit: contentList('listening').filter(isWorkingLesson).length }));
    assert.equal(await p.locator('#hide-working').count(), r.arbeit && r.arbeit < r.alle ? 1 : 0);
    await p.evaluate(() => { portalFilters.hideWorking = true; listeningCatalog(); });
    if (r.arbeit === r.alle) {
      assert.match(await p.textContent('#catalog-grid'), /nur Arbeitsfassungen/);
      await p.click('[data-working-show]');
    }
    assert.ok((await p.locator('#catalog-grid .lcard').count()) > 0);
    await ctx.close();
  });
  await step('L41-20 Lehrkraft ohne Lernstand-Texte; Lernende sehen sie weiter', async () => {
    for (const lernend of [false, true]) {
      const { ctx, page: p } = await fresh({ lernend });
      await p.evaluate(() => nav('vokabeln'));
      const start = await p.textContent('#main');
      await p.click('.ws-cover[data-vol="2"]');
      const kopf = await p.textContent('.page-head');
      await p.locator('.ws-unit-go').first().click();
      const d = await p.textContent('#ws-train-dialog');
      const da = /Noch nicht begonnen/.test(start) && /0 von \d+ geübt/.test(kopf) && /Empfohlen/.test(d) && /Lernstand/.test(d);
      const weg = !/geübt|begonnen/.test(start) && !/geübt/.test(kopf) && !/Empfohlen|Lernstand/.test(d);
      assert.ok(lernend ? da : weg, (lernend ? 'Lernende' : 'Lehrkraft') + ': ' + kopf + ' | ' + d.slice(0, 160));
      assert.equal(await p.locator('#ws-train-dialog [data-ws="print-dialog"]').count(), lernend ? 0 : 1);
      await ctx.close();
    }
  });

  await browser.close();
  server.close();
  const bad = results.filter(r => r[0] !== 'ok');
  if (problems.length) console.log('Seitenfehler:\n  ' + [...new Set(problems)].join('\n  '));
  console.log(`\nvorbereitung43: ${results.length - bad.length}/${results.length} Schritte ok`);
  process.exit(bad.length || problems.length ? 1 : 0);
})();
