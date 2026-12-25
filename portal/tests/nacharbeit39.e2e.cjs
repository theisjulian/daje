/* Browsertest Build 39 · Nacharbeit (UEBERGABE-OPUS.md 7k-b39-nacharbeit)
 *  F5b    Lehrkraft-Modus: Verbmaschine und Zahlen-Trainer zählen nicht in den eigenen Lernstand (Gegenprobe als Lernende)
 *  HC     Hoher Kontrast (forced-colors) am Beamer: Lückenfelder mit dünner Linie, keine Überlappung der Nachbarzeilen
 *  D36-15 Beamer: kurze Auswahl-Listen zweispaltig (passt ins Bild), lange bleiben einspaltig ohne Umbruch, Vergleichen geht
 *  D36-13 Lehrkraft-Start: drei Schnellstart-Kacheln in einer Reihe (iPad hoch), Kartentitel und Knöpfe einzeilig (iPad quer, mit Konto)
 *  D36-14 Mappe: Fußleiste am Computer in einer Zeile, Hauptaktion rechts außen; iPad hoch zwei Zeilen, Hauptaktion nie allein
 *  Druck  Word-Export: Hinweis „(dopo che …)“ mit geschützten Leerzeichen (die PDF-Regel ist R39 in druck.e2e.cjs)
 *
 * Start (im Ordner portal):  CHROMIUM_PATH=/opt/pw-browsers/chromium node tests/nacharbeit39.e2e.cjs
 * Eigener Server auf dist, frische Browserprofile, kein Netz nach außen.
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
    console.log('FAIL ' + name + '\n     ' + String(e.message).split('\n').slice(0, 6).join(' / '));
  }
}
const M1 = 'g-ecco1-passato-prossimo-essere-m1'; // „Domenica sulla neve“, 8 Lücken
const KURZ = 'g-ecco1-artikel-sg-l1'; // „il / la / lo parco“: 10 kurze Zeilen
const LANG = 'g-ecco1-a-in-l1'; // „Abito a / in Torino.“: Zeilen zu lang für eine halbe Breite

(async () => {
  const server = await serve();
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const problems = [];
  async function fresh(opts = {}) {
    const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1180, height: 820 }, locale: 'de-DE', reducedMotion: 'reduce', hasTouch: !!opts.touch, colorScheme: opts.dark ? 'dark' : 'light', forcedColors: opts.hc ? 'active' : 'none' });
    await ctx.route(/supabase\.co|youtube|ytimg|openverse/, r => r.abort());
    await ctx.addInitScript(() => (window.DAJE_E2E = true));
    await ctx.addInitScript(MOCK);
    const page = await ctx.newPage();
    page.on('dialog', d => d.accept());
    page.on('pageerror', e => problems.push('Seitenfehler: ' + e.message));
    await page.goto(base + '?intro=0', { waitUntil: 'networkidle' });
    if (!opts.lernend)
      await page.evaluate(() => {
        save('daje-lehrkraft-ok', true);
        setPortalAudience('teach');
        refreshAudience();
      });
    return { ctx, page };
  }
  const beamerAn = p => p.evaluate(() => !document.documentElement.classList.contains('is-beamer') && document.getElementById('beamer-open').click());
  const beamerAus = p => p.evaluate(() => document.documentElement.classList.contains('is-beamer') && document.querySelector('.beamer-bar [data-beamer="end"]').click());
  // Lernstand der Trainer: Übungstage (Wochenbalken, Serie) und Fehlergewichtung der Verben
  const lernstand = p => p.evaluate(() => JSON.stringify([localStorage.getItem('daje-uebtage-v1'), localStorage.getItem('daje-verben-fehler-v1')]));
  async function trainerSpielen(p) {
    // Verbmaschine: „Auswählen“, eine Runde starten, drei Antworten antippen (richtig oder falsch)
    await p.evaluate(() => nav('verben'));
    await p.click('[data-vb="mode"][data-v="choice"]');
    await p.click('[data-vb="quiz-start"]');
    for (let i = 0; i < 3; i++) {
      await p.click('[data-vb="pick"] >> nth=' + (i % 2));
      if (await p.$('[data-vb="quiz-next"]')) await p.click('[data-vb="quiz-next"]');
    }
    // Zahlen-Trainer: Stufe „einfach“ (Antippen), drei Aufgaben
    await p.evaluate(() => nav('zahlen'));
    await p.click('[data-nu="level"][data-v="leicht"]');
    await p.click('[data-nu="start"]');
    for (let i = 0; i < 3; i++) {
      await p.click('[data-nu="pick"] >> nth=' + (i % 2));
      await p.click('[data-nu="next"]');
    }
  }

  /* ---------- F5b: Trainer im Lehrkraft-Modus ---------- */
  await step('F5b Lehrkraft-Modus: Verbmaschine und Zahlen-Trainer schreiben keinen Lernstand (Übungstage, Verb-Fehler)', async () => {
    const { ctx, page: p } = await fresh();
    const vor = await lernstand(p);
    await trainerSpielen(p);
    assert.equal(await lernstand(p), vor, 'Lernstand verändert');
    // auch der direkte Weg (andere Stellen, die dajeUebung/vbMark rufen)
    await p.evaluate(() => (window.dajeUebung('verben'), vbMark('essere', false)));
    assert.equal(await lernstand(p), vor, 'dajeUebung/vbMark schreiben im Lehrkraft-Modus');
    // Einstellungen bleiben erlaubt: gewählte Übungsart/Stufe werden gemerkt
    assert.match(await p.evaluate(() => localStorage.getItem('daje-verben-v1') || ''), /"mode":"choice"/);
    await ctx.close();
  });
  await step('F5b Gegenprobe als Lernende: dieselben Schritte zählen (Übungstage und Verb-Fehler gespeichert)', async () => {
    const { ctx, page: p } = await fresh({ lernend: true });
    const vor = await lernstand(p);
    await trainerSpielen(p);
    const [tage] = JSON.parse(await lernstand(p));
    assert.notEqual(await lernstand(p), vor, 'Lernende: nichts gespeichert');
    assert.match(tage || '', /verben/);
    assert.match(tage || '', /zahlen/);
    await ctx.close();
  });

  /* ---------- HC: Lücken im hohen Kontrast am Beamer ---------- */
  for (const vp of [{ width: 1920, height: 1080 }, { width: 1180, height: 820 }])
    await step(`HC Beamer ${vp.width} × ${vp.height}: Lückenrand durchsichtig, Linie 2 px, Felder überlappen nicht, Fokus sichtbar`, async () => {
      const { ctx, page: p } = await fresh({ viewport: vp, hc: true });
      await p.evaluate(id => openListening(id), M1);
      await beamerAn(p);
      await p.waitForTimeout(150);
      const r = await p.$$eval('#listening-form input.gap', g =>
        g.map(i => {
          const cs = getComputedStyle(i);
          const b = i.getBoundingClientRect();
          const z = b.height / i.offsetHeight;
          const bw = parseFloat(cs.borderTopWidth) * z;
          return { col: cs.borderTopColor, shadow: cs.boxShadow, top: b.top + bw, bottom: b.bottom - bw, adj: cs.forcedColorAdjust };
        })
      );
      assert.equal(r.length, 8);
      r.forEach((x, k) => {
        assert.match(x.col, /rgba\(0, 0, 0, 0\)|transparent/, `Lücke ${k + 1}: Rand nicht durchsichtig (${x.col})`);
        assert.match(x.shadow, /0px 0px 0px 2px inset/, `Lücke ${k + 1}: Linie ${x.shadow}`);
        assert.equal(x.adj, 'none');
        if (k) assert.ok(r[k - 1].bottom <= x.top + 0.5, `Lücke ${k} und ${k + 1} überlappen (${r[k - 1].bottom.toFixed(1)} > ${x.top.toFixed(1)})`);
      });
      await p.focus('#listening-form input.gap[data-part="g2"]');
      const fokus = await p.$eval('#listening-form input.gap[data-part="g2"]', i => getComputedStyle(i).boxShadow);
      assert.match(fokus, /3px inset/, 'Fokus nicht hervorgehoben: ' + fokus);
      // Vergleichen bleibt im Kontrastmodus bedienbar
      await p.evaluate(() => document.activeElement.blur());
      await p.click('.beamer-bar [data-bm-vgl]');
      assert.equal(await p.locator('#listening-form .bm-cv').count(), 8);
      await ctx.close();
    });

  await step('HC iPhone (Lernende): nach „Korrigieren“ Linien in Systemfarbe statt Rot/Grün', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 393, height: 852 }, hc: true, lernend: true, touch: true });
    await p.evaluate(id => openListening(id), M1);
    await p.fill('#listening-form input.gap[data-part="g1"]', 'è andato');
    await p.fill('#listening-form input.gap[data-part="g2"]', 'xx');
    await p.click('#listening-form .checkbar [type=submit]');
    await p.waitForTimeout(200);
    const r = await p.$$eval('#listening-form input.gap', g => g.map(i => ({ cls: i.className, farbe: getComputedStyle(i).color, schatten: getComputedStyle(i).boxShadow })));
    assert.ok(r.some(x => /is-wrong/.test(x.cls)) && r.some(x => /is-correct/.test(x.cls)), 'keine Korrektur-Klassen');
    r.forEach(x => {
      const farben = [...x.schatten.matchAll(/rgba?\([^)]*\)/g)].map(m => m[0]);
      assert.ok(farben.length && farben.every(f => f === x.farbe), `Linie nicht in Textfarbe: ${x.schatten} / ${x.farbe}`);
    });
    await ctx.close();
  });

  /* ---------- D36-15: Auswahl-Listen am Beamer ---------- */
  for (const vp of [{ width: 1920, height: 1080 }, { width: 1180, height: 820 }])
    await step(`D36-15 Beamer ${vp.width} × ${vp.height}: kurze Liste zweispaltig und ganz im Bild, lange Liste einspaltig ohne Zeilenumbruch`, async () => {
      const { ctx, page: p } = await fresh({ viewport: vp });
      await p.evaluate(id => openListening(id), KURZ);
      await beamerAn(p);
      await p.waitForTimeout(250);
      const kurz = await p.$eval('.gap-text.gc-liste', t => ({ zwei: t.classList.contains('bm-2sp'), cols: getComputedStyle(t).columnCount, bottom: t.getBoundingClientRect().bottom, vh: innerHeight, ueber: t.scrollWidth > t.clientWidth + 1 }));
      assert.ok(kurz.zwei && kurz.cols === '2', 'kurze Liste nicht zweispaltig');
      assert.ok(kurz.bottom <= kurz.vh, `Liste ragt aus dem Bild (${Math.round(kurz.bottom)} > ${kurz.vh})`);
      assert.equal(kurz.ueber, false);
      // jede Zeile (Auswahl + Wort) bleibt in ihrer Spalte auf einer Zeile: Wort und Auswahl auf gleicher Höhe
      const zeilen = await p.$$eval('.gap-text.gc-liste .gc', gs => gs.map(g => { const a = g.getBoundingClientRect(); const n = g.nextSibling; const r = document.createRange(); r.selectNodeContents(n && n.nodeType === 3 ? n : g); const b = r.getBoundingClientRect(); return Math.abs((a.top + a.bottom) / 2 - (b.top + b.bottom) / 2) < a.height / 2; }));
      assert.ok(zeilen.every(Boolean), 'ein Wort steht nicht neben seiner Auswahl');
      // Vergleichen: zehn Stellen, alle aufdecken
      await p.click('.beamer-bar [data-bm-vgl]');
      assert.equal(await p.locator('#listening-form .bm-cv').count(), 10);
      await p.click('.beamer-bar [data-bm-alle]');
      assert.equal(await p.locator('#listening-form .bm-cv').count(), 0);
      await p.keyboard.press('Escape');
      // lange Zeilen: einspaltig
      await p.evaluate(id => openListening(id), LANG);
      await p.waitForTimeout(250);
      assert.equal(await p.$eval('.gap-text.gc-liste', t => t.classList.contains('bm-2sp')), false, 'lange Liste zweispaltig');
      // Beamer aus: Bildschirmregel aus Build 37 (ab 700 px zweispaltig), keine Beamer-Klasse mehr
      await p.evaluate(id => openListening(id), KURZ);
      await beamerAus(p);
      await p.waitForTimeout(150);
      assert.equal(await p.$eval('.gap-text.gc-liste', t => t.classList.contains('bm-2sp')), false, 'Klasse bleibt nach dem Beamer');
      await ctx.close();
    });

  /* ---------- D36-13: Lehrkraft-Start ---------- */
  await step('D36-13 iPad hoch (820): drei Schnellstart-Kacheln in einer Reihe, gleich breit', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 820, height: 1180 }, touch: true });
    await p.evaluate(() => nav('start'));
    const t = await p.$$eval('.tdash-quick > .tq', q => q.map(e => e.getBoundingClientRect()).map(r => [Math.round(r.top), Math.round(r.width)]));
    assert.equal(t.length, 3);
    assert.ok(t.every(x => x[0] === t[0][0]), 'nicht in einer Reihe: ' + JSON.stringify(t));
    assert.ok(Math.max(...t.map(x => x[1])) - Math.min(...t.map(x => x[1])) <= 2, 'ungleich breit');
    await ctx.close();
  });
  for (const vp of [{ width: 1180, height: 820 }, { width: 1440, height: 900 }, { width: 820, height: 1180 }])
    await step(`D36-13 ${vp.width} × ${vp.height} mit Konto: Kartentitel ohne Trennstrich, Knöpfe einzeilig, keine Karte unter 300 px`, async () => {
      const { ctx, page: p } = await fresh({ viewport: vp });
      await p.evaluate(() => {
        ACC.user = { id: 'u1', email: 'lehrkraft@example.org', user_metadata: { first_name: '' } };
        ACC.teacher = 'approved';
        window.tdashLoad = () => {};
        nav('start');
      });
      const m = await p.$$eval('.tdash-grid > .tdc', cs =>
        cs.map(c => {
          const h = c.querySelector('h2');
          const lh = parseFloat(getComputedStyle(h).lineHeight) || parseFloat(getComputedStyle(h).fontSize) * 1.2;
          const btn = [...c.querySelectorAll('.tdc-act > .button')].map(b => b.getBoundingClientRect().height / (parseFloat(getComputedStyle(b).lineHeight) || 20));
          return { t: h.textContent, w: c.getBoundingClientRect().width, zeilen: Math.round(h.getBoundingClientRect().height / lh), hy: getComputedStyle(h).hyphens, btn };
        })
      );
      for (const c of m) {
        assert.notEqual(c.hy, 'auto', c.t + ': automatische Trennung');
        assert.ok(c.w >= 300, `${c.t}: Karte nur ${Math.round(c.w)} px`);
        if (/Unterrichtsmappe|Klassensitzungen|Material/.test(c.t)) assert.equal(c.zeilen, 1, c.t + ': Titel mehrzeilig');
      }
      const knopf = await p.$$eval('.tdc .tdc-act > .button', bs => bs.map(b => [b.textContent.trim(), getComputedStyle(b).whiteSpace, b.scrollWidth <= b.clientWidth + 1]));
      knopf.forEach(([t, ws, passt]) => (assert.equal(ws, 'nowrap', t + ': kann umbrechen'), assert.ok(passt, t + ': abgeschnitten')));
      await ctx.close();
    });

  /* ---------- D36-14: Mappe-Fenster ---------- */
  const MAPPE = [M1, 'g-ecco3-statistiche-m3', 'g-ecco3-ipotetico-passato-m3', 'g-it11-causativi-m3', 'g-ecco3-indiretto-passato-m3'];
  for (const vp of [{ width: 1440, height: 900 }, { width: 1180, height: 820 }, { width: 1920, height: 1080 }, { width: 820, height: 1180 }])
    await step(`D36-14 Mappe ${vp.width} × ${vp.height}: Fußleiste geordnet, „Arbeitsblatt (PDF)“ rechts außen und nie allein in einer Zeile`, async () => {
      const { ctx, page: p } = await fresh({ viewport: vp });
      await p.evaluate(ids => ((wsDraft.sheets = [ids]), wsSave(), wsComposer()), MAPPE);
      await p.waitForTimeout(200);
      const r = await p.evaluate(() => {
        const bar = document.querySelector('#ws-dialog .ws-bar');
        const B = [...bar.querySelectorAll('button')].map(b => ({ t: b.textContent.trim(), r: b.getBoundingClientRect(), prim: b.matches('[data-ws-print="0"]') }));
        const fs = parseFloat(getComputedStyle(document.querySelector('#ws-dialog .ws-intro > p')).fontSize);
        return { B: B.map(b => ({ t: b.t, top: Math.round((b.r.top + b.r.bottom) / 2), right: Math.round(b.r.right), h: Math.round(b.r.height), prim: b.prim })), barRight: Math.round(bar.getBoundingClientRect().right - parseFloat(getComputedStyle(bar).paddingRight)), fs, dlg: document.getElementById('ws-dialog').getBoundingClientRect().width };
      });
      const prim = r.B.find(b => b.prim);
      assert.ok(prim, 'kein Hauptknopf');
      assert.ok(r.B.some(b => b.t === 'Am Beamer zeigen'), '„Am Beamer zeigen“ fehlt');
      assert.ok(Math.abs(prim.right - r.barRight) <= 2, `Hauptknopf nicht rechts außen (${prim.right} / ${r.barRight})`);
      assert.ok(r.B.every(b => b.right <= prim.right), 'ein Knopf steht rechts vom Hauptknopf');
      const reihe = r.B.filter(b => Math.abs(b.top - prim.top) < 8);
      assert.ok(reihe.length >= 3, 'Hauptknopf (fast) allein in seiner Zeile: ' + JSON.stringify(r.B.map(b => b.t + '@' + b.top)));
      if (vp.width >= 1000) assert.equal(new Set(r.B.map(b => Math.round(b.top / 8))).size, 1, 'Computer: nicht in einer Zeile ' + JSON.stringify(r.B.map(b => b.t + '@' + b.top)));
      r.B.forEach(b => assert.ok(b.h < 60, b.t + ': zweizeilig'));
      assert.ok(r.fs >= 14, 'Einleitung kleiner als 14 px');
      await ctx.close();
    });

  /* ---------- Word-Export: Hinweis in Klammern ---------- */
  await step('Druck Word-Export it13-lessico-s4: „(dopo che …)“ mit geschützten Leerzeichen (kein Umbruch in der Klammer)', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 1280, height: 900 } });
    const html = await p.evaluate(() => (showTeaching('g-it13-lessico-s4'), printTeaching(0), docWordHTML()));
    assert.match(html, /\(dopo(?:&nbsp;|\u00a0)che(?:&nbsp;|\u00a0)…\)/);
    assert.match(html, /\(anche(?:&nbsp;|\u00a0)se(?:&nbsp;|\u00a0)…\)/);
    const nw = await p.evaluate(h => { const d = document.createElement('div'); d.innerHTML = h; return [...d.querySelectorAll('.nw')].filter(n => / /.test(n.textContent)).map(n => n.textContent); }, html);
    assert.deepEqual(nw, [], 'normale Leerzeichen in .nw');
    await ctx.close();
  });

  await browser.close();
  server.close();
  const bad = results.filter(r => r[0] !== 'ok');
  if (problems.length) console.log('Seitenfehler:\n  ' + [...new Set(problems)].join('\n  '));
  console.log(`\nnacharbeit39: ${results.length - bad.length}/${results.length} Schritte ok`);
  process.exit(bad.length || problems.length ? 1 : 0);
})();
