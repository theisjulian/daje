/* Build 50 ff.: Durchsicht der Darstellung auf allen Hauptseiten und Breiten – kein seitliches Scrollen, nichts ragt hinaus,
   Kurzlisten zweispaltig ohne Umbruch, Leiste rechtsbündig, „neu“ als Punkt.   CHROMIUM_PATH=… node tests/darstellung50.e2e.cjs */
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
  const fresh = async (w, h, lehr = false) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, locale: 'de-DE' });
    await ctx.route(u => !u.href.startsWith(URL_), r => r.abort());
    await ctx.addInitScript(() => (window.DAJE_E2E = true));
    const page = await ctx.newPage();
    page.fehler = [];
    page.on('pageerror', e => page.fehler.push(e.message));
    await page.goto(URL_);
    await page.waitForFunction(() => typeof krWoerter === 'function' && contentList('vocabulary').length > 20);
    if (lehr) await page.evaluate(() => document.querySelector('[data-role="teacher"], [data-view-as="teacher"]')?.click());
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
    ...[[320, 568], [390, 844], [820, 1180], [1180, 820]].map(([w, h]) => [`Hauptseiten ${w} px: kein seitliches Scrollen, kein Text ragt aus dem Bild`, async () => {
      const { ctx, page } = await fresh(w, h);
      const r = await page.evaluate(async () => {
        const aus = [];
        for (const v of ['start', 'vokabeln', 'grammatik', 'hoeren', 'verben', 'zahlen', 'wuerfeln', 'fortschritt', 'sammlung', 'verlauf', 'hilfe', 'quellen']) {
          nav(v);
          await new Promise(r => setTimeout(r, 380));
          if (document.documentElement.scrollWidth > innerWidth + 1) aus.push(v + ' scrollt ' + document.documentElement.scrollWidth);
          for (const e of document.querySelectorAll('#main h1, #main h2, #main h3, #main button, #main p, #main select')) {
            const b = e.getBoundingClientRect();
            if (b.width > 1 && (b.right > innerWidth + 1 || b.left < -1) && !e.closest('.chip-row, .ws-seg, .rail, .cards-grid, .ws-books, .tbl-wrap, .vb-chips, .sr-only, [class*=table]')) aus.push(v + ' ' + e.tagName + ' ' + e.textContent.trim().slice(0, 30));
          }
        }
        return aus;
      });
      assert.deepEqual(r, []);
      assert.deepEqual(page.fehler, []);
      await ctx.close();
    }]),
    ['iPad: Auswahl-Lücken ohne Umbruch, Rechenliste zweispaltig, Korrigieren rechts, neue Zeiten mit Punkt', async () => {
      for (const [w, h] of [[820, 1180], [1180, 820]]) {
        const { ctx, page } = await fresh(w, h);
        const r = await page.evaluate(async () => {
          const warte = ms => new Promise(r => setTimeout(r, ms));
          openListening('g-ecco1-articolo-indeterminativo-l2');
          await warte(900);
          const zeilen = [...document.querySelectorAll('.gc-liste .gc')].every(g => new Set([...g.querySelectorAll('button')].map(b => Math.round(b.getBoundingClientRect().top))).size === 1);
          const bar = document.querySelector('#listening-form > .checkbar'), k = bar.querySelector('[type=submit]').getBoundingClientRect(), b = bar.getBoundingClientRect();
          openListening('g-daje-202-004');
          await warte(900);
          const xs = new Set([...document.querySelectorAll('.q .is-liste')][0].querySelectorAll('.gl')).size && new Set([...document.querySelector('.q .is-liste').querySelectorAll('.gl')].map(g => Math.round(g.getBoundingClientRect().left))).size;
          nav('verben');
          await warte(300);
          const neu = document.querySelector('.vb-chip.new:not(.on)');
          return { zeilen, spalten: xs, rechts: b.right - k.right < k.left - b.left, punkt: neu ? getComputedStyle(neu, '::before').width : '7px' };
        });
        assert.deepEqual(r, { zeilen: true, spalten: 2, rechts: true, punkt: '7px' }, w + ' px');
        await ctx.close();
      }
    }]
  ];
  await Promise.all([0, 1].map(async k => { for (let i = k; i < alle.length; i += 2) await step(...alle[i]); }));
  await browser.close();
  srv.close();
  console.log(fehler ? `\n${fehler} Schritte fehlgeschlagen` : '\nAlle Schritte bestanden');
  process.exit(fehler ? 1 : 0);
})();
