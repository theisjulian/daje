/* Browser-Test (Playwright) für den Service Worker (dist/sw.js): schneller Wiederaufruf und Offline-Betrieb.
 *
 * Start (im Ordner portal):  node tests/offline.e2e.cjs     (CHROMIUM_PATH wie bei e2e.test.cjs)
 * Der Testserver bildet GitHub Pages nach: Er liefert dist/ und das Verzeichnis versionen.json, das bei der
 * Veröffentlichung entsteht (werkzeuge/versionen.cjs). Er kann „das Netz abschalten“ und eine neue
 * Veröffentlichung nachbilden (geänderte Datei + neues Verzeichnis).
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { verzeichnis } = require('../../werkzeuge/versionen.cjs');
// Eigene Rückfragen (dajeFrage, Build 10) wie früher confirm() automatisch bestätigen;
// abschalten mit window.DAJE_FRAGE_MANUELL = true (für Tests der Rückfrage selbst).
const FRAGE_JA = () =>
  new MutationObserver(() => {
    if (window.DAJE_FRAGE_MANUELL) return;
    document.querySelectorAll('dialog.daje-frage[open]:not([data-auto])').forEach(d => {
      d.dataset.auto = '1';
      d.querySelector('[data-frage="ok"]').click();
    });
  }).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });

const DIST = path.resolve(__dirname, '..', 'dist');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json'
};

const state = { offline: false, manifest: true, ersatz: {}, hits: [] };
let manifest = verzeichnis(DIST);
function serve() {
  const server = http.createServer((req, res) => {
    if (state.offline) return req.socket.destroy(); // wie ohne Netz: Verbindung bricht ab
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).slice(1) || 'index.html';
    state.hits.push(rel);
    if (rel === 'versionen.json') {
      if (!state.manifest) return res.writeHead(404).end('not found');
      return res
        .writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-cache' })
        .end(JSON.stringify(manifest));
    }
    const file = path.join(DIST, rel);
    if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory())
      return res.writeHead(404).end('not found');
    res.writeHead(200, {
      'content-type': TYPES[path.extname(file)] || 'application/octet-stream',
      'cache-control': 'no-cache'
    });
    res.end(state.ersatz[rel] ?? fs.readFileSync(file));
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}
/* Neue Veröffentlichung nachbilden: Datei ändern und Verzeichnis neu berechnen. */
function veroeffentlichen(ersatz) {
  state.ersatz = ersatz;
  manifest = verzeichnis(DIST, ersatz);
}

const results = [];
async function step(name, fn) {
  try {
    await fn();
    results.push(['ok', name]);
    console.log('ok   ' + name);
  } catch (e) {
    results.push(['FAIL', name, e]);
    console.log('FAIL ' + name + '\n     ' + String(e.message).split('\n').slice(0, 6).join(' / '));
  }
}

(async () => {
  const server = await serve();
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch(
    process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}
  );
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    locale: 'de-DE',
    reducedMotion: 'reduce'
  });
  await ctx.addInitScript(() => (window.DAJE_E2E = true));
  const problems = [];
  let page;
  /* Jeder Besuch in einem neuen Tab, wie beim erneuten Öffnen der App (kein Speicher der vorigen Seite). */
  const newTab = async () => {
    if (page) await page.close();
    page = await ctx.newPage();
    page.on('pageerror', e => problems.push('Seitenfehler: ' + e.message));
    await page.addInitScript(FRAGE_JA);
    page.on('dialog', d => d.accept());
  };
  await newTab();

  const startShown = async () => {
    await page.waitForFunction(() => document.querySelector('#main')?.children.length > 0, null, {
      timeout: 30000
    });
    assert.ok(
      await page.locator('aside >> text=Wortschatz').first().isVisible(),
      'Navigation fehlt'
    );
  };
  /* Wartet, bis eine vollständige Fassung abgelegt ist; liefert die Namen der Fassungs-Ablagen. */
  const snapshotDone = async (fassung, only) => {
    for (let i = 0; i < 240; i++) {
      const ok = await page.evaluate(
        async ([f, only]) => {
          const names = (await caches.keys()).filter(k => k.startsWith('daje-app-'));
          if (!names.includes('daje-app-' + f)) return false;
          const done = await (await caches.open('daje-app-' + f)).match('__daje-fassung');
          return !!done && (!only || names.length === 1);
        },
        [fassung, only]
      );
      if (ok) return;
      await page.waitForTimeout(250);
    }
    throw new Error('Fassung ' + fassung + ' nicht vollständig abgelegt');
  };

  await step('Erster Besuch: Service Worker legt die Fassung vollständig ab', async () => {
    await page.goto(base, { waitUntil: 'load' });
    await startShown();
    await page.evaluate(() => localStorage.setItem('daje-offline-test', 'bleibt'));
    // Die App meldet den Service Worker nur über https an (GitHub Pages); im Test von Hand.
    await page.evaluate(async () => {
      await navigator.serviceWorker.register('sw.js');
      await navigator.serviceWorker.ready;
    });
    await snapshotDone(manifest.fassung, true);
  });

  await step(
    'Wiederaufruf: Skripte und Daten kommen aus dem Speicher, übers Netz nur index.html und versionen.json',
    async () => {
      await page.reload({ waitUntil: 'load' });
      state.hits = [];
      await page.reload({ waitUntil: 'load' });
      await startShown();
      const net = state.hits.filter(h => /\.(js|css)$/.test(h) && h !== 'sw.js');
      assert.deepEqual(net, [], 'übers Netz geladen: ' + net.join(', '));
      assert.ok(
        state.hits.includes('index.html') && state.hits.includes('versionen.json'),
        'Startseite muss frisch vom Netz kommen: ' + state.hits.join(', ')
      );
    }
  );

  await step('Ohne Netz: Start, Grammatik-Übung lösen, Wortschatz', async () => {
    state.offline = true;
    await newTab();
    await page.goto(base, { waitUntil: 'load' });
    await startShown();
    await page.goto(base + '?seite=grammatik', { waitUntil: 'load' });
    await page.waitForSelector('[data-gr-topic]');
    assert.ok(
      (await page.$$eval('[data-gr-topic]', b => b.length)) >= 30,
      'Grammatikthemen fehlen'
    );
    await page.evaluate(() => openListening('g-ecco1-artikel-sg-l1'));
    await page.waitForSelector('#listening-form .q');
    const answers = await page.evaluate(() =>
      findTask('g-ecco1-artikel-sg-l1').questions[0].gaps.map(g => g.answer)
    );
    for (let i = 0; i < answers.length; i++) {
      const gc = page.locator('.gc').nth(i);
      if (await gc.locator('.gc-pick').count()) await gc.locator('.gc-pick').click();
      await gc.getByRole('button', { name: answers[i], exact: true }).click();
    }
    await page.click('#listening-form [type=submit]');
    assert.match(await page.textContent('.result-banner'), /1 von 1|alle|Super|richtig/i);
    await page.evaluate(() => nav('wortschatz'));
    await page.waitForFunction(() =>
      /\d+ Einträge aus \d+ Listen/.test(document.querySelector('#main').innerText)
    );
    assert.ok(
      (await page.evaluate(() => contentList('vocabulary').length)) > 50,
      'Wortlisten fehlen'
    );
  });

  await step('Build 13: Konto-Bibliothek und hover.js in der Offline-Fassung; ohne Netz bei Bedarf ladbar', async () => {
    state.offline = true;
    await newTab();
    await page.goto(base, { waitUntil: 'load' });
    await startShown();
    const r = await page.evaluate(async f => {
      const c = await caches.open('daje-app-' + f);
      const has = async p => !!(await c.match(new URL(p, location.href).href));
      const vorher = typeof window.supabase;
      const s = await dajeSb();
      return { lib: await has('vendor/supabase-2.117.2.js'), hover: await has('hover.js'), vorher, nachher: typeof window.supabase, sb: !!s };
    }, manifest.fassung);
    assert.deepEqual(r, { lib: true, hover: true, vorher: 'undefined', nachher: 'object', sb: true });
    state.offline = false;
  });

  await step(
    'Neue Veröffentlichung: wird vollständig übernommen, ohne Netz nie mit der alten gemischt',
    async () => {
      state.offline = false;
      const alt = manifest.fassung;
      const tips = fs.readFileSync(path.join(DIST, 'learning-tips.js'), 'utf8');
      veroeffentlichen({ 'learning-tips.js': tips + '\n;window.__fassung = "neu";\n' });
      assert.notEqual(manifest.fassung, alt);
      state.hits = [];
      await newTab();
      await page.goto(base, { waitUntil: 'load' });
      await startShown();
      assert.equal(
        await page.evaluate(() => window.__fassung),
        'neu',
        'geänderte Datei nicht geladen'
      );
      const net = state.hits.filter(h => /\.(js|css)$/.test(h) && h !== 'sw.js');
      assert.deepEqual(
        net,
        ['learning-tips.js'],
        'nur die geänderte Datei darf übers Netz kommen: ' + net.join(', ')
      );
      await snapshotDone(manifest.fassung, true); // alte Fassung erst danach entfernt
      state.offline = true;
      await page.reload({ waitUntil: 'load' });
      await startShown();
      assert.equal(await page.evaluate(() => window.__fassung), 'neu');
    }
  );

  await step(
    'Ohne Netz bleibt die vollständige alte Fassung, solange die neue nicht komplett ist',
    async () => {
      state.offline = false;
      const alt = manifest.fassung;
      const tips = fs.readFileSync(path.join(DIST, 'learning-tips.js'), 'utf8');
      const views = fs.readFileSync(path.join(DIST, 'views.js'), 'utf8');
      // Neue Fassung mit zwei geänderten Dateien; views.js liefert der Server aber noch in alter Form (Prüfsumme passt nicht).
      veroeffentlichen({
        'learning-tips.js': tips + '\n;window.__fassung = "dritte";\n',
        'views.js': views + '\n;window.__views = "neu";\n'
      });
      state.ersatz = { 'learning-tips.js': state.ersatz['learning-tips.js'] };
      await newTab();
      await page.goto(base, { waitUntil: 'load' });
      await page.waitForTimeout(3000);
      const names = await page.evaluate(async () =>
        (await caches.keys()).filter(k => k.startsWith('daje-app-'))
      );
      assert.ok(names.includes('daje-app-' + alt), 'alte vollständige Fassung fehlt: ' + names);
      state.offline = true;
      await page.reload({ waitUntil: 'load' });
      await startShown();
      assert.equal(
        await page.evaluate(() => window.__fassung),
        'neu',
        'ohne Netz muss die alte vollständige Fassung laufen'
      );
    }
  );

  await step('Ohne versionen.json (lokal, Tests): wie bisher Netz zuerst', async () => {
    state.offline = false;
    state.manifest = false;
    const tips = fs.readFileSync(path.join(DIST, 'learning-tips.js'), 'utf8');
    state.ersatz = { 'learning-tips.js': tips + '\n;window.__fassung = "ohne-verzeichnis";\n' };
    state.hits = [];
    await newTab();
    await page.goto(base, { waitUntil: 'load' });
    await startShown();
    assert.equal(await page.evaluate(() => window.__fassung), 'ohne-verzeichnis');
    assert.ok(state.hits.includes('stock-data.js'), 'Netz zuerst erwartet');
  });

  await step('Lernstand (localStorage) bleibt unberührt, keine Seitenfehler', async () => {
    assert.equal(await page.evaluate(() => localStorage.getItem('daje-offline-test')), 'bleibt');
    assert.deepEqual(problems, []);
  });

  await browser.close();
  server.close();
  const failed = results.filter(r => r[0] === 'FAIL');
  console.log(`\n${results.length - failed.length}/${results.length} bestanden`);
  process.exit(failed.length ? 1 : 0);
})().catch(e => {
  console.error(e);
  process.exit(1);
});
