/* Build 55/56: Lehrplanzuordnung (alle Verweise führen zu Übungen) und Grammatik-Übersicht in Etappen.
   CHROMIUM_PATH=… node tests/lehrplan55.e2e.cjs */
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const DIST = path.resolve(__dirname, '../dist');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  const f = path.join(DIST, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(DIST) || !fs.existsSync(f)) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
});
let fehler = 0;
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const URL_ = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const fresh = async ({ w = 390, h = 844, lehr = false } = {}) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, locale: 'de-DE' });
    await ctx.route(u => !u.href.startsWith(URL_), r => r.abort());
    await ctx.addInitScript(() => (window.DAJE_E2E = true));
    const page = await ctx.newPage();
    page.fehler = [];
    page.on('pageerror', e => page.fehler.push(e.message));
    await page.goto(URL_);
    await page.waitForFunction(() => typeof lpEtappen === 'function' && contentList('grammar').length > 100);
    if (lehr) await page.evaluate(() => { setPortalAudience('teach'); refreshAudience(); });
    return { ctx, page };
  };
  const step = async (name, fn) => {
    try {
      await fn();
      console.log('ok  ', name);
    } catch (e) {
      fehler++;
      console.log('FEHLER', name, '\n', e.message);
    }
  };
  const alle = [
    ['Jeder Verweis des Lehrplans hat ein Ziel, jeder Grammatikpunkt eigene Übungen, kein Thema fehlt', async () => {
      const { ctx, page } = await fresh();
      const r = await page.evaluate(() => {
        const all = grTopics(), tot = [], leer = [], weg = [];
        for (const y in LEHRPLAN)
          for (const e of LEHRPLAN[y].etappen)
            for (const [text, refs] of e.p) {
              refs.forEach(z => !lpZiel(z, all) && tot.push(y + ' ' + z));
              if (e.g && !refs.some(z => lpZiel(z, all)?.art === 'thema')) leer.push(y + ' ' + text);
            }
        for (const y of [1, 2, 3, 4, 5]) {
          const da = new Set(lpEtappen(y).flatMap(e => e.themen.map(t => t.id)));
          grMerged(all.filter(t => grYear(t.band) === y), all).forEach(t => da.has(t.id) || weg.push(y + ' ' + t.id));
          if (y < 4) { const k = new Set(grKapitel(y).flatMap(e => e.themen.map(t => t.id))); grMerged(all.filter(t => grYear(t.band) === y), all).forEach(t => k.has(t.id) || weg.push('Kapitel ' + y + ' ' + t.id)); }
        }
        return { tot, leer, weg };
      });
      assert.deepEqual(r, { tot: [], leer: [], weg: [] });
      await ctx.close();
    }],
    ['Übersicht: jedes Lernjahr, beide Ordnungen, fünf Breiten ohne seitliches Rollen; Tippflächen ab 44 px', async () => {
      for (const [w, h, lehr] of [[320, 640], [390, 844], [820, 1180, true], [1180, 820], [1366, 1024]]) {
        const { ctx, page } = await fresh({ w, h, lehr });
        const r = await page.evaluate(() => {
          const aus = [];
          for (const y of [1, 2, 3, 4, 5]) for (const plan of y < 4 ? [false, true] : [true]) {
            GR_STATE.band = y;
            grGo(plan ? LP_ID : null);
            document.querySelectorAll('details.et').forEach(d => (d.open = true));
            const was = `${y}${plan ? 'p' : 'k'}`;
            if (document.documentElement.scrollWidth > innerWidth) aus.push(was + ' rollt');
            if (document.querySelectorAll('details.et').length < 3) aus.push(was + ' zu wenig Etappen');
            for (const e of document.querySelectorAll('.et-zeile, .et > summary')) {
              const b = e.getBoundingClientRect();
              if (b.height < 44 || b.right > innerWidth || e.scrollWidth > e.clientWidth + 1) aus.push(was + ' ' + e.textContent.trim().slice(0, 30) + ' ' + Math.round(b.height));
            }
          }
          return aus.slice(0, 10);
        });
        assert.deepEqual(r, [], w + ' px');
        assert.deepEqual(page.fehler, []);
        await ctx.close();
      }
    }],
    ['Umschalten, Thema öffnen, zurück: Ordnung und offene Etappen bleiben; Marke führt zur Etappe', async () => {
      const { ctx, page } = await fresh();
      await page.evaluate(() => { GR_STATE.band = 1; nav('grammatik'); });
      await page.locator('.gr-sicht').getByText('Lehrplan').tap();
      assert.equal(await page.evaluate(() => GR_STATE.topic), 'lehrplan');
      await page.locator('details.et').nth(2).locator('summary').tap();
      await page.locator('details.et').nth(2).locator('[data-gr-topic]').first().tap();
      await page.waitForSelector('.rule-card');
      const marke = await page.textContent('.lp-marke');
      assert.match(marke, /Lehrplan It8/);
      await page.goBack();
      await page.waitForSelector('.gr-sicht');
      assert.equal(await page.evaluate(() => document.querySelector('.gr-sicht [aria-selected="true"]').textContent.trim()), 'Lehrplan');
      assert.ok(await page.evaluate(() => document.querySelectorAll('details.et')[2].open), 'Etappe wieder zu');
      await page.evaluate(() => grGo('ecco1-ce-ci-sono'));
      await page.locator('.lp-marke').tap();
      await page.waitForTimeout(200);
      const r = await page.evaluate(() => { const d = document.querySelector('details.et[open]'); return { n: document.querySelectorAll('details.et[open]').length, drin: !!d.querySelector('[data-gr-topic="ecco1-ce-ci-sono"]'), top: d.getBoundingClientRect().top }; });
      assert.ok(r.n === 1 && r.drin && r.top > -5 && r.top < 500, JSON.stringify(r));
      assert.deepEqual(page.fehler, []);
      await ctx.close();
    }],
    ['Suche „Lehrplan“ und Hilfe führen zur Lehrplanansicht; Übersicht ganz übersetzt', async () => {
      const { ctx, page } = await fresh();
      await page.evaluate(() => dajeSuche.open('Lehrplan'));
      await page.locator('#su-res [data-lp-sicht]').first().click();
      await page.waitForSelector('.lp-fuss');
      await page.evaluate(() => { tipView = 'quellen'; nav('hilfe'); });
      await page.locator('.qv-plan [data-lp-sicht]').click();
      await page.waitForSelector('.lp-fuss');
      await page.evaluate(() => { const s = document.getElementById('ui-language'); s.value = 'it'; s.dispatchEvent(new Event('change', { bubbles: true })); });
      const de = [];
      for (const y of [1, 2, 3, 4, 5]) {
        await page.evaluate(y => { GR_STATE.band = y; grGo(LP_ID); document.querySelectorAll('details.et').forEach(d => (d.open = true)); }, y);
        await page.waitForTimeout(250);
        de.push(...(await page.evaluate(() => {
          const w = document.createTreeWalker(document.getElementById('main'), NodeFilter.SHOW_TEXT), aus = [];
          while (w.nextNode()) if (/[äöüß]|\b(und|der|die|das|mit|von|Punkte|Themen|Wörter|oder|für)\b/i.test(w.currentNode.data) && !w.currentNode.parentElement.closest('[lang="de"],script,.footer,footer')) aus.push(w.currentNode.data.trim());
          return aus;
        })));
      }
      assert.deepEqual([...new Set(de)], []);
      await ctx.close();
    }]
  ];
  await Promise.all([0, 1, 2].map(async k => { for (let i = k; i < alle.length; i += 3) await step(...alle[i]); }));
  await browser.close();
  srv.close();
  console.log(fehler ? `\n${fehler} Schritte fehlgeschlagen` : '\nAlle Schritte bestanden');
  process.exit(fehler ? 1 : 0);
})();
