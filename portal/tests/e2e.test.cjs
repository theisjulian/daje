/* Browser-Test (Playwright) für das ripassà.-Portal.
 *
 * Start (im Ordner portal):  node tests/e2e.test.cjs
 * Voraussetzung: Playwright mit Chromium ist installiert (npm i -D playwright).
 * Das Skript startet selbst einen kleinen lokalen Server auf dem Ordner dist.
 * Es verwendet ein frisches Browserprofil und verändert keine echten Lernstände.
 *
 * Mit SNAPSHOT_DIR=<Ordner> werden zusätzlich Screenshots geschrieben
 * (für Vorher/Nachher-Vergleiche).
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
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

const DIST = path.resolve(process.env.DIST_DIR || path.join(__dirname, '..', 'dist'));
const SNAP = process.env.SNAPSHOT_DIR;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.md': 'text/markdown; charset=utf-8'
};

function serve() {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = path.join(DIST, rel === '/' ? 'index.html' : rel);
    if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404).end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

const results = [];
/* Ziehen mit der Maus von einem Element zu einem anderen (dx: Anteil der Zielbreite ab der Mitte). */
async function dragTo(page, from, to, dx = 0) {
  await page.locator(to).scrollIntoViewIfNeeded();
  await page.locator(from).evaluate(el => el.closest('fieldset').scrollIntoView({ block: 'center' }));
  const a = await page.locator(from).boundingBox();
  const b = await page.locator(to).boundingBox();
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2 + 10, a.y + a.height / 2 + 4, { steps: 3 });
  await page.mouse.move(b.x + b.width / 2 + dx * b.width, b.y + b.height / 2, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(120);
}
/* Ordnen: Satzbaukasten antippen; Liste per Tausch-Antippen in Reihenfolge bringen. */
async function orderItems(page, qid, ids) {
  if (await page.$(`#q-${qid} .sb`)) {
    for (const id of ids) await page.click(`#q-${qid} .sb-pool [data-ix-item="${id}"]`);
    return;
  }
  for (let i = 0; i < ids.length; i++) {
    const cur = await page.$$eval(`#q-${qid} [data-ix-item]`, l => l.map(e => e.dataset.ixItem));
    if (cur[i] === ids[i]) continue;
    await page.click(`#q-${qid} [data-ix-item="${cur[i]}"] .ord-text`);
    await page.click(`#q-${qid} [data-ix-item="${ids[i]}"] .ord-text`);
  }
}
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
  // CHROMIUM_PATH: vorinstallierten Browser nutzen, wenn die Playwright-Version nicht passt.
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const problems = [];

  async function fresh(viewport, opts = {}) {
    const ctx = await browser.newContext({ viewport, locale: 'de-DE', reducedMotion: 'reduce' });
    // Die ausgelieferte App enthält keine synthetischen Demo-Hörübungen; für die Tests werden sie ergänzt.
    await ctx.route('**/listening-data.js', async route => {
      const res = await route.fetch();
      const extra = require('fs').readFileSync(require('path').join(__dirname, 'fixtures', 'demo-seeds.js'), 'utf8');
      await route.fulfill({ response: res, body: (await res.text()) + '\n' + extra });
    });
    // Die Inhalte sind nur für Angemeldete; die Tests laufen ohne Server-Konto, außer im eigenen Gast-Test.
    if (!opts.guest) await ctx.addInitScript(() => (window.DAJE_E2E = true));
    const page = await ctx.newPage();
    await page.addInitScript(FRAGE_JA);
    // Umschalter in der Kopfzeile gibt es nur auf Geräten einer Lehrkraft; der Weg dorthin steht in gestaltung.e2e.cjs
    await page.addInitScript(() => localStorage.setItem('daje-lehrkraft-ok', 'true'));
    page.on('dialog', d => d.accept());
    page.on('pageerror', e => problems.push('Seitenfehler: ' + e.message));
    page.on('console', m => {
      if (m.type() === 'error' && !/youtube|ytimg|net::ERR/.test(m.text()))
        problems.push('Konsole: ' + m.text());
    });
    return { ctx, page };
  }
  const overflow = page =>
    page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
  const shot = (page, name) =>
    SNAP ? page.screenshot({ path: path.join(SNAP, name + '.png') }) : null;

  const desk = await fresh({ width: 1440, height: 900 });
  const dp = desk.page;

  await step('Start lädt ohne Fehler und zeigt Hauptnavigation', async () => {
    await dp.goto(base, { waitUntil: 'networkidle' });
    for (const label of ['Hörverstehen', 'Wortschatz', 'Merkliste', 'Mein Fortschritt']) {
      assert.ok(
        await dp
          .locator('aside >> text=' + label)
          .first()
          .isVisible(),
        label + ' fehlt'
      );
    }
    await shot(dp, 'desk-start');
  });

  // Anzahl aus dem Katalog: neue Übungen aus der Redaktion dürfen den Test nicht brechen.
  const listenCount = await dp.evaluate(() => contentList('listening').length);
  await step('Hörkatalog zeigt alle Übungen', async () => {
    // Build 24 (L23-03): Lernende sehen nur Hörpakete, die wir verwenden dürfen (Rechte geklärt, ohne KI-Aufgaben)
    assert.ok(listenCount >= 5, 'zu wenige Hörübungen: ' + listenCount);
    await dp.click('[data-nav="hoeren"]');
    await dp.waitForSelector('main article, main .listen-card, main [data-open-listening]');
    // Standard: nur die Lernsprache (Italiano); „Alle Sprachen“ zeigt alles
    const itCount = await dp.evaluate(() => contentList('listening').filter(x => x.language === 'it').length);
    assert.match(await dp.textContent('#catalog-count'), new RegExp(itCount + ' Hörübung'));
    // daje ist vorerst nur Italienisch: keine Sprachauswahl, alle Übungen sind italienisch
    assert.equal(itCount, listenCount);
    assert.equal(await dp.locator('.lern-switch').count(), 0);
    await shot(dp, 'desk-katalog');
  });

  await step('Übung per Direktlink: Antworten, Korrektur, neue Runde', async () => {
    await dp.goto(base + '?hoeren=it-torino-demo', { waitUntil: 'networkidle' });
    assert.equal(await dp.locator('input[type=radio]').count(), 8);
    await shot(dp, 'desk-uebung');
    await dp.getByRole('button', { name: 'Antworten korrigieren' }).click();
    await dp.waitForTimeout(200);
    const after = await dp.textContent('main');
    assert.ok(after.length > 0);
    await dp.click('[data-portal="reset-listening"]');
  });

  await step('Falsche Hörantwort wird erkannt, richtige akzeptiert (Single Choice)', async () => {
    const seeds = await dp.evaluate(() => LISTENING_SEEDS.find(x => x.id === 'it-torino-demo'));
    const q = seeds.questions.find(x => x.type === 'single_choice');
    const wrong = q.options.find(o => o.id !== q.correctOptionId).id;
    assert.equal(
      await dp.evaluate(([qq, v]) => TheisContent.assessAnswer(qq, v), [q, wrong]),
      false
    );
    assert.equal(
      await dp.evaluate(([qq, v]) => TheisContent.assessAnswer(qq, v), [q, q.correctOptionId]),
      true
    );
  });

  await step('Wörter dieser Übung öffnet 6 verknüpfte Wörter', async () => {
    await dp.goto(base + '?hoeren=it-torino-demo', { waitUntil: 'networkidle' });
    await dp.click('[data-portal="related-words"]');
    await dp.waitForTimeout(300);
    const txt = await dp.textContent('main');
    assert.match(txt, /6/);
    await shot(dp, 'desk-woerter');
  });

  await step('Wortschatzantwort: gelata gibt Hinweis, il gelato ist richtig', async () => {
    const r = await dp.evaluate(() => {
      const w = {
        target: 'il gelato',
        translations: ['das Eis'],
        language: 'it',
        grammar: { partOfSpeech: 'noun', gender: 'masculine', article: 'il' },
        answerPolicy: { article: 'required', typo: 'hint' }
      };
      return [
        TheisGrading.compare(w, 'gelata').status,
        TheisGrading.compare(w, 'gelato').status,
        TheisGrading.compare(w, 'il gelato').status
      ];
    });
    assert.deepEqual(r, ['hint', 'hint', 'correct']);
  });

  await step('Alle 4 Farbwelten, Hell/Dunkel, entfernte Farbwelten → daje', async () => {
    await dp.goto(base, { waitUntil: 'networkidle' });
    await dp.click('#look-open');
    const skins = await dp.$$eval('.set-skins button', b => b.map(x => x.dataset.skin));
    assert.deepEqual(skins, ['daje', 'pop', 'glas', 'heft']);
    for (const mode of ['light', 'dark']) {
      await dp.click('.set-skins button[data-skin="daje"]');
      await dp.click('[data-set-appearance="' + mode + '"]');
      for (const skin of skins) {
        await dp.click('.set-skins button[data-skin="' + skin + '"]');
        assert.equal(await dp.getAttribute('html', 'data-skin'), skin);
        assert.equal(await dp.getAttribute('html', 'data-theme'), mode);
        if (SNAP) {
          await dp.evaluate(() => document.getElementById('look-dialog').close());
          await shot(dp, 'theme-' + skin + '-' + mode);
          await dp.click('#look-open');
        }
      }
    }
    await dp.evaluate(() => document.getElementById('look-dialog').close());
    // Graphit, Wald, Tageslicht (12/2026 entfernt): gespeicherte Wahl wird daje, Schlüssel bleibt, Rest bleibt
    for (const old of ['graphit', 'wald', 'tag']) {
      await dp.evaluate(o => localStorage.setItem('ecco-look-v1', JSON.stringify({ skin: o, appearance: 'dark', phase: 'abend', font: 'lora' })), old);
      await dp.reload({ waitUntil: 'networkidle' });
      assert.equal(await dp.getAttribute('html', 'data-skin'), 'daje');
      const st = await dp.evaluate(() => JSON.parse(localStorage.getItem('ecco-look-v1')));
      assert.equal(st.skin, 'daje');
      assert.equal(st.appearance, 'dark');
      assert.equal(st.font, 'lora');
    }
    await dp.evaluate(() => localStorage.setItem('ecco-look-v1', JSON.stringify({ skin: 'daje', appearance: 'light', phase: 'auto' })));
    await dp.reload({ waitUntil: 'networkidle' });
  });

  await step('Profil: Backup exportieren und separat importieren', async () => {
    const out = await dp.evaluate(() => {
      initProfiles();
      const before = Object.keys(
        JSON.parse(localStorage.getItem('sprachtrainer-profiles-v2')).profiles
      ).length;
      const backup = {
        app: 'sprachtrainer',
        schemaVersion: 2,
        profile: {
          name: 'Testprofil',
          createdAt: '2026-10-24T10:00:00.000Z',
          goal: 10,
          records: {},
          history: {}
        }
      };
      const p = validateProgressBackup(backup);
      return { before, imported: !!p && p.id !== activeProfile().id };
    });
    assert.ok(out.before >= 1 && out.imported);
  });

  await step('Ungültiges Importpaket wird abgewiesen und verändert nichts', async () => {
    const r = await dp.evaluate(() => {
      const bad = TheisContent.validatePackage({
        format: 'theis-learning-package',
        schemaVersion: '9.9'
      });
      return { ok: bad.ok, n: bad.errors.length };
    });
    assert.equal(r.ok, false);
    assert.ok(r.n > 0);
  });

  await step('Alle Hörübungen öffnen per Direktlink ohne Fehler', async () => {
    const ids = await dp.evaluate(() => contentList('listening').map(x => x.id));
    assert.equal(ids.length, listenCount);
    for (const id of ids) {
      await dp.goto(base + '?hoeren=' + id, { waitUntil: 'load' });
      await dp.waitForSelector('main h1');
      assert.ok((await dp.locator('main input, main textarea').count()) > 0, id + ' ohne Aufgaben');
    }
  });

  await step('Lehrkraftansicht: Druckvorschau für Aufgaben und Lösungen', async () => {
    await dp.goto(base + '?hoeren=it-torino-demo', { waitUntil: 'networkidle' });
    const btn = dp.locator('.topbar [data-audience]').first();
    if (await btn.count()) await btn.click();
    const hasTeach = await dp.evaluate(
      () => typeof showTeaching === 'function' && typeof printTeaching === 'function'
    );
    assert.ok(hasTeach);
    // Aufgabenblatt mit Abschnitten, Lösungen mit Kurzantwort-Lösung, kurzer Schlüssel als Tabelle.
    await dp.goto(base + '?hoeren=it-a2-cucina-tiramisu', { waitUntil: 'networkidle' });
    // Build 24 (L23-03): Pakete mit offenen Rechten gibt es nur in der Lehrkräfte-Ansicht
    await dp.evaluate(() => { setPortalAudience('teach'); showTeaching('it-a2-cucina-tiramisu'); printTeaching(0); });
    assert.ok((await dp.locator('#teaching-print .hb-phase').count()) >= 2);
    const sheet = (await dp.textContent('#teaching-print .hb')).length;
    await dp.evaluate(() => printTeaching(1));
    assert.ok((await dp.textContent('#teaching-print .hb')).length > sheet, 'Lösungsfassung enthält mehr als das Aufgabenblatt');
    await dp.evaluate(() => printTeaching(2));
    assert.equal(await dp.locator('#teaching-print .hb-keylist > li.hb-kq').count(), await dp.evaluate(() => findTask('it-a2-cucina-tiramisu').questions.length));
    // Echte A4-Seiten: Inhalt nie über die Fußzeile, Seitenzahl auf jeder Seite.
    for (const id of ['it-a2-cucina-tiramisu', 'it-a2-tempo-libero-cinema'])
      for (const m of [0, 1, 2]) {
        const r = await dp.evaluate(([id, m]) => {
          showTeaching(id);
          printTeaching(m);
          return [...document.querySelectorAll('#teaching-print .hbp')].map(pg => {
            const body = pg.querySelector('.hb').getBoundingClientRect().bottom, foot = pg.querySelector('.doc-foot');
            return { over: body > foot.getBoundingClientRect().top + 1, pn: !!foot.querySelector('.doc-pn') };
          });
        }, [id, m]);
        assert.ok(r.length >= 1 && r.every(x => !x.over && x.pn), id + ' ' + m + ': ' + JSON.stringify(r));
      }
    await dp.evaluate(() => { document.body.classList.remove('previewing-teaching'); setPortalAudience('learn'); });
  });

  await step('Umschalter Lernende/Lehrkräfte ändert Ansicht und bleibt gespeichert', async () => {
    await dp.goto(base, { waitUntil: 'networkidle' });
    assert.equal(await dp.getAttribute('.topbar button[data-audience="learn"]', 'aria-pressed'), 'true');
    await dp.click('.topbar button[data-audience="teach"]');
    assert.match(await dp.textContent('main'), /Stunde vorbereiten, Klasse starten/);
    await dp.reload({ waitUntil: 'networkidle' });
    assert.equal(await dp.getAttribute('.topbar button[data-audience="teach"]', 'aria-pressed'), 'true');
    await dp.goto(base + '?hoeren=it-torino-demo', { waitUntil: 'networkidle' });
    assert.ok(await dp.locator('[data-portal="toggle-key"]').isVisible());
    await dp.click('[data-portal="toggle-key"]');
    assert.ok((await dp.locator('.q-key').count()) >= 4);
    await dp.click('.topbar button[data-audience="learn"]');
    assert.equal(await dp.locator('.q-key').count(), 0);
  });

  await step('Katalog: Filter und Suche aktualisieren die Karten', async () => {
    await dp.goto(base, { waitUntil: 'networkidle' });
    await dp.click('.nav-list [data-nav="hoeren"]');
    // Build 27 (D26-06): Lernende sehen Suche und Filter erst ab 9 Hörübungen; die Lehrkraft-Ansicht (Hörmaterial) hat sie immer
    if (listenCount < 9) {
      assert.equal(await dp.locator('#listen-search').count(), 0, 'Suche bei wenigen Hörübungen');
      await dp.click('.topbar button[data-audience="teach"]');
      await dp.click('.nav-list [data-nav="hoeren"]');
    }
    const n = await dp.locator('#catalog-grid .lcard').count();
    assert.ok(n > 0);
    await dp.fill('#listen-search', 'gelato');
    assert.ok((await dp.locator('#catalog-grid .lcard').count()) < n);
    if (listenCount < 9) await dp.click('.topbar button[data-audience="learn"]');
  });

  await step('Schriftauswahl wirkt und wird gespeichert', async () => {
    await dp.click('#look-open');
    await dp.click('.set-top [data-font="lora"]');
    assert.equal(await dp.getAttribute('html', 'data-font'), 'lora');
    await dp.evaluate(() => document.getElementById('look-dialog').close());
    await dp.waitForTimeout(400); // Schließen springt im Verlauf zurück; erst danach neu laden
    await dp.goto(base, { waitUntil: 'networkidle' });
    assert.equal(await dp.getAttribute('html', 'data-font'), 'lora');
  });

  await step('Transkript zeigt Herkunftshinweis, keine internen Prüfnotizen', async () => {
    await dp.goto(base + '?hoeren=it-a2-ordine-al-bar', { waitUntil: 'networkidle' });
    const txt = await dp.textContent('main');
    assert.doesNotMatch(txt, /Gemini|Audioabgleich/);
  });

  await step('Alle sieben Aufgabentypen: bearbeiten, korrigieren, 7 von 7', async () => {
    await dp.goto(base, { waitUntil: 'networkidle' });
    await dp.evaluate(async () => {
      const j = await (await fetch('examples/listening-all-task-types.json')).json();
      const v = TheisContent.validatePackage(j);
      if (!v.ok) throw new Error(v.errors.join('; '));
      editorState.items.push({
        payload: v.value,
        status: 'draft',
        updatedAt: new Date().toISOString()
      });
      openListening(v.value.id, true);
    });
    await dp.click('#q-q1 .opt:has-text("In Piazza Castello")');
    await dp.click('#q-q2 .opt:has-text("Prendono un gelato")');
    await dp.click('#q-q2 .opt:has-text("Vanno al parco")');
    await dp.click('#q-q3 .opt:has-text("Falso")');
    // Zuordnen: Karte antippen, dann Feld; zweite Karte ziehen
    await dp.click('#q-q4 .mt-pool [data-ix-right]:has(> .ix-chip-t:text-is("gelato al limone"))');
    await dp.click('#q-q4 [data-ix-slot="p1"]');
    await dragTo(dp, '#q-q4 .mt-pool [data-ix-right]:has(> .ix-chip-t:text-is("gelato al cioccolato"))', '#q-q4 [data-ix-slot="p2"]');
    assert.equal(await dp.$$eval('#q-q4 [data-ix-slot] [data-ix-right]', l => l.length), 2);
    // Ordnen: antippen bzw. tauschen
    await orderItems(dp, 'q5', ['i1', 'i2', 'i3']);
    await dp.fill('#q-q6 input[data-part="g1"]', 'quattro');
    await dp.fill('#q-q6 input[data-part="g2"]', 'castello');
    await dp.fill('#q-q7 input', 'alle sei');
    // Build 12 (S12-03): Ordnen zählt je Teil an seinem Platz (3 Teile) → 11 statt 9
    assert.match(await dp.textContent('#listen-answer-count'), /^11 \/ 11 beantwortet$/);
    await dp.getByRole('button', { name: 'Antworten korrigieren' }).click();
    // Teilpunkte: jede Lücke, jedes Paar und jeder Ordnen-Teil zählt einzeln
    assert.match(await dp.textContent('.result-score'), /^\s*11\s*von 11\s*$/);
    await shot(dp, 'desk-alle-typen');
    await dp.reload({ waitUntil: 'networkidle' });
  });

  await step('Weitere Aufgabentypen und Hördurchgänge: bearbeiten, korrigieren, drucken', async () => {
    await dp.goto(base, { waitUntil: 'networkidle' });
    await dp.evaluate(async () => {
      localStorage.setItem('daje-fokus-v1', '0');
      const j = await (await fetch('examples/listening-weitere-aufgabentypen.json')).json();
      const v = TheisContent.validatePackage(j);
      if (!v.ok) throw new Error(v.errors.join('; '));
      editorState.items.push({ payload: v.value, status: 'draft', updatedAt: new Date().toISOString() });
      openListening(v.value.id, true);
    });
    await dp.click('#q-n1 .opt:has-text("Vero")');
    await dp.click('#q-n2 .opt:has-text("Non detto")');
    for (const w of ['gelateria', 'parco', 'limone', 'piazza', 'cioccolato']) await dp.click(`#q-n3 .chip-opt:has-text("${w}")`);
    await dp.click('#q-n4 [data-ix-gc][data-part="g1"] [data-ix-opt="quattro"]');
    await dp.click('#q-n4 [data-ix-gc][data-part="g2"] [data-ix-opt="limone"]');
    assert.equal(await dp.textContent('#q-n4 [data-part="g1"] .gc-pick'), 'quattro');
    for (const [k, v] of [['g1', 'Castello'], ['g2', '4'], ['g3', 'parco']]) await dp.fill(`#q-n5 input[data-part="${k}"]`, v);
    for (const [k, v] of [['t1', 'limone'], ['t2', 'alle sei'], ['t3', 'cioccolato']]) await dp.fill(`#q-n6 input[data-part="${k}"]`, v);
    for (const [k, v] of [['e1', 'Torino'], ['e2', 'a piedi'], ['e3', 'sei']]) await dp.fill(`#q-n7 input[data-part="${k}"]`, v);
    for (const [k, c] of [['s1', 'Luca'], ['s2', 'Sofia'], ['s3', 'Luca'], ['s4', 'Sofia']])
      await dp.click(`#q-n8 .cat-row:has(input[data-part="${k}"]) .cat-opt:has-text("${c}")`);
    for (const [k, c] of [['c1', 'Cibo'], ['c2', 'Luogo'], ['c3', 'Cibo'], ['c4', 'Luogo'], ['c5', 'Luogo']])
      await dp.click(`#q-n9 .cat-row:has(input[data-part="${k}"]) .cat-opt:has-text("${c}")`);
    await dp.fill('#q-n10 textarea', 'Vado al parco con gli amici.');
    for (const [k, v] of [['g1', 'Torino'], ['g2', 'Castello'], ['g3', 'fame'], ['g4', 'gelateria']]) await dp.fill(`#q-n11 input[data-part="${k}"]`, v);
    for (const [k, v] of [['z1', 'in Piazza Castello'], ['z2', 'al parco'], ['z3', 'alle sei']]) await dp.fill(`#q-n12 [data-part="${k}"]`, v);
    assert.equal(await dp.locator('#q-n11 .word-bank .wb-chip').count(), 6);
    assert.deepEqual(await dp.locator('.q-section').allTextContents(), ['Primo ascolto', 'Secondo ascolto', 'Terzo ascolto', 'Lessico e lingua', 'Dopo l’ascolto']);
    assert.match(await dp.textContent('#listen-answer-count'), /^31 \/ 31 beantwortet$/);
    await dp.getByRole('button', { name: 'Antworten korrigieren' }).click();
    assert.match(await dp.textContent('.result-score'), /^\s*30\s*von 30\s*$/);
    assert.match(await dp.textContent('#q-n10 .listen-feedback'), /Possibile soluzione|Mögliche Lösung/);
    // Druck: alle drei Ausgaben ohne Überlauf
    const id = await dp.evaluate(() => {
      const it = editorState.items[editorState.items.length - 1];
      it.status = 'published';
      return it.payload.id;
    });
    await dp.evaluate(() => { setPortalAudience('teach'); });
    for (const m of [0, 1, 2]) {
      const r = await dp.evaluate(([id, m]) => {
        showTeaching(id);
        printTeaching(m);
        return [...document.querySelectorAll('#teaching-print .hbp')].map(pg => pg.querySelector('.hb').getBoundingClientRect().bottom <= pg.querySelector('.doc-foot').getBoundingClientRect().top + 1);
      }, [id, m]);
      assert.ok(r.length >= 1 && r.every(Boolean), 'Druck ' + m + ': ' + JSON.stringify(r));
      if (m === 0) assert.equal(await dp.locator('#teaching-print .hb-grid').count(), 2);
    }
    await dp.evaluate(() => { document.body.classList.remove('previewing-teaching'); setPortalAudience('learn'); });
    await dp.reload({ waitUntil: 'networkidle' });
  });

  await step('Einbett-Modus ?embed=1: nur die Übung, ohne Navigation', async () => {
    await dp.goto(base + '?hoeren=it-torino-demo&embed=1', { waitUntil: 'networkidle' });
    assert.equal(await dp.locator('.sidebar').isVisible(), false);
    assert.equal(await dp.locator('.topbar').isVisible(), false);
    assert.ok(await dp.locator('.q').first().isVisible());
    await shot(dp, 'desk-embed');
  });

  await desk.ctx.close();

  // Schmale Bildschirme: kein horizontales Scrollen
  const phone = await fresh({ width: 390, height: 844 });
  const pp = phone.page;
  await step('Handy 390 px: Start, Katalog, Übung ohne Querscrollen', async () => {
    for (const url of ['', '?hoeren=it-torino-demo', '?hoeren=it-a2-ordine-al-bar']) {
      await pp.goto(base + url, { waitUntil: 'networkidle' });
      assert.ok((await overflow(pp)) <= 1, 'Querscrollen bei ' + (url || 'Start'));
    }
    await pp.goto(base, { waitUntil: 'networkidle' });
    await pp.click('.tabbar [data-nav="hoeren"]');
    await pp.waitForTimeout(300);
    assert.ok((await overflow(pp)) <= 1, 'Querscrollen im Katalog');
    await shot(pp, 'phone-katalog');
    await pp.goto(base + '?hoeren=it-torino-demo', { waitUntil: 'networkidle' });
    await shot(pp, 'phone-uebung');
    // Übungsseite ohne Tab-Leiste (Build 8): zurück über den Rückweg oben, dort ist „Mehr“ wieder da
    assert.equal(await pp.locator('.tabbar [data-sheet="more"]').isVisible(), false, 'Tab-Leiste in der Übung');
    await pp.click('.lesson-page > .back-link');
    await pp.waitForTimeout(300);
    await pp.click('.tabbar [data-sheet="more"]');
    assert.ok(await pp.locator('#more-sheet').isVisible());
    await pp.click('#more-sheet [data-close]');
    await pp.waitForTimeout(150); // Schließen nimmt den Verlaufseintrag des Blatts zurück
  });

  await step('Handy: Lehrkräfte-Start ohne abgeschnittene Inhalte', async () => {
    await pp.goto(base, { waitUntil: 'networkidle' });
    await pp.click('.topbar button[data-audience="teach"]');
    await pp.waitForTimeout(200);
    const cut = await pp.evaluate(() => {
      const box = document.querySelector('.tdash-hero').getBoundingClientRect();
      return [...document.querySelectorAll('.tdash-hero *')].filter(
        el => !el.closest('.lern-switch') && el.getBoundingClientRect().right > box.right + 1
      ).length;
    });
    assert.equal(cut, 0, 'Elemente ragen aus der Startkarte');
    await pp.click('.topbar button[data-audience="learn"]');
  });

  await step('Lernende sehen keine Redaktionsvermerke und keinen Redaktionszugang', async () => {
    // Build 24 (L23-03): Redaktionsentwürfe (Rechte offen) öffnen sich für Lernende gar nicht mehr
    await pp.goto(base + '?hoeren=it-a2-ordine-al-bar', { waitUntil: 'networkidle' });
    assert.notEqual(await pp.evaluate(() => typeof openedListening !== 'undefined' && view === 'hoeruebung' && !!currentLesson()), true, 'Entwurf für Lernende geöffnet');
    await pp.goto(base + '?hoeren=it-b2-gov-italofonia', { waitUntil: 'networkidle' });
    // Fokus-Modus: bis zur letzten Aufgabe blättern, dort erscheint „Antworten korrigieren“.
    while (await pp.locator('[data-focus="next"]:visible').count()) await pp.click('[data-focus="next"]');
    await pp.click('#listening-form [type=submit]');
    await pp.waitForTimeout(200);
    const text = await pp.textContent('main');
    assert.doesNotMatch(text, /Audioabgleich|übermittelt|Gemini|Arbeitsfassung/i);
    assert.equal(await pp.locator('[data-nav="redaktion"]:visible').count(), 0);
  });

  await step('Zurück-Taste bleibt in der App (Verlauf)', async () => {
    await pp.goto(base, { waitUntil: 'networkidle' });
    await pp.click('.tabbar [data-nav="hoeren"]');
    await pp.goto(base + '?seite=vokabeln', { waitUntil: 'networkidle' });
    await pp.locator('.ws-cover').first().click();
    assert.match(pp.url(), /buch=/);
    await pp.goBack();
    assert.equal(await pp.evaluate(() => view + ':' + wsBook.get()), 'vokabeln:null');
    await pp.goto(base + '?hoeren=it-torino-demo', { waitUntil: 'networkidle' });
    await pp.click('.back-link');
    assert.equal(await pp.evaluate(() => view), 'hoeren');
    await pp.goBack();
    assert.equal(await pp.evaluate(() => view + ':' + openedListening), 'hoeruebung:it-torino-demo');
  });
  await step('Fokus-Modus: eine Aufgabe pro Bildschirm, Weiter/Zurück, Korrektur am Ende', async () => {
    await pp.goto(base + '?hoeren=it-b1-gov-cucina-unesco', { waitUntil: 'networkidle' });
    assert.equal(await pp.locator('#listening-form fieldset.q:visible').count(), 1);
    await pp.click('[data-focus="next"]');
    assert.equal(await pp.textContent('.focus-count b'), '2');
    await pp.click('[data-focus="prev"]');
    assert.equal(await pp.textContent('.focus-count b'), '1');
    assert.equal(await pp.locator('#listening-form [type=submit]:visible').count(), 0);
    await pp.click('[data-focus="off"]');
    assert.ok((await pp.locator('#listening-form fieldset.q:visible').count()) > 5);
    await pp.click('[data-focus="on"]');
  });

  await step('Unterrichtsmappe: 5 Übungen schnell zusammenstellen, austauschen, übernehmen', async () => {
    await pp.goto(base, { waitUntil: 'networkidle' });
    await pp.evaluate(() => { localStorage.removeItem('daje-arbeitsblatt-v1'); localStorage.removeItem('daje-mappe-schnell-v1'); });
    await pp.reload({ waitUntil: 'networkidle' });
    await pp.click('.topbar button[data-audience="teach"]');
    await pp.click('[data-ws-open]');
    await pp.fill('#wsq-query', 'articolo');
    await pp.click('[data-wsq-go]');
    assert.equal(await pp.locator('.ws-quick-list li').count(), 5);
    // nach ID vergleichen: verschiedene Übungen können gleich heißen
    const first = await pp.evaluate(() => wsQuick.picks[0]);
    await pp.click('.ws-quick-list li >> nth=0 >> [data-wsq-swap]');
    assert.notEqual(await pp.evaluate(() => wsQuick.picks[0]), first);
    await pp.click('.ws-quick-list li >> nth=4 >> [data-wsq-drop]');
    await pp.click('[data-wsq-take]');
    assert.equal(await pp.evaluate(() => wsAll().length), 4);
    const langs = await pp.evaluate(() => [...new Set(wsAll().map(id => findTask(id).language))]);
    assert.deepEqual(langs, ['it']);
    // Mehrere Themen mit Komma: aus jedem Thema mindestens eine Übung
    // Build 31 (R30-03): auf dem Handy liegt „Schnell zusammenstellen“ hinter „Blatt einrichten“
    await pp.evaluate(() => { document.querySelector('.ws-setup')?.setAttribute('open', ''); document.querySelector('.ws-quick').setAttribute('open', ''); });
    await pp.fill('#wsq-query', 'articolo, passato prossimo');
    await pp.click('[data-wsq-go]');
    // Suche trifft Titel, Beschreibung oder Thema (Build 43: suche.js)
    const picked = await pp.evaluate(() => wsQuick.picks.map(id => { const x = findTask(id); return (x.title + ' ' + x.description + ' ' + x.grammar.topicTitle).toLocaleLowerCase('it'); }));
    assert.ok(picked.some(t => t.includes('articolo')) && picked.some(t => t.includes('passato prossimo')), picked.join(' | '));
    // Wiederholung bis zu einem Thema: nur Themen bis dorthin, gemischt
    await pp.click('[data-wsq="mode"][data-v="bis"]');
    await pp.selectOption('#wsq-until', 'ecco1-ere-presente');
    await pp.click('[data-wsq="count"][data-v="8"]');
    await pp.click('[data-wsq-go]');
    const until = await pp.evaluate(() => {
      const ok = new Set(wsqUntilTopics().map(t => t.id));
      return { n: wsQuick.picks.length, inside: wsQuick.picks.every(id => ok.has(findTask(id).grammar.topic)), topics: new Set(wsQuick.picks.map(id => findTask(id).grammar.topic)).size };
    });
    assert.equal(until.n, 8);
    assert.ok(until.inside && until.topics >= 6, JSON.stringify(until));
    await pp.click('[data-wsq="mode"][data-v="thema"]');
    // Ohne Anmeldung: Link ohne Namen; Lernende sehen die Liste
    await pp.click('#ws-dialog [data-ws-link]');
    await pp.waitForSelector('#kl-dialog[open]');
    assert.ok(await pp.$('#kl-dialog [data-acc-open]'), 'Hinweis auf Anmeldung');
    const url = await pp.getAttribute('#kl-dialog [data-qr-copy]', 'data-qr-copy');
    await pp.click('#kl-dialog [data-close]');
    await pp.click('#ws-dialog [data-close]');
    await pp.click('.topbar button[data-audience="learn"]');
    await pp.goto(url, { waitUntil: 'networkidle' });
    assert.equal(await pp.locator('.hw-tasks li').count(), 4);
    await pp.click('.hw-tasks li >> nth=0 >> [data-lesson]');
    assert.match(await pp.textContent('.back-link'), /Zur Aufgabenliste/);
    await pp.evaluate(() => localStorage.removeItem('daje-arbeitsblatt-v1'));
  });

  await step('Klassensitzung (Server nachgebildet): Name eintragen, Aufgabe lösen, Ergebnis geht an die Lehrkraft', async () => {
    const reports = [];
    let joined = null;
    const lesson = { title: 'Stunde Artikel', language: 'it', items: ['g:g-ecco1-artikel-sg-l1', 'g:g-ecco1-artikel-sg-l2'], packages: [], expires_at: '2099-01-01T00:00:00Z' };
    await pp.route('**/rest/v1/rpc/daje_lesson_get', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(lesson) }));
    await pp.route('**/rest/v1/rpc/daje_lesson_join', async r => {
      joined = JSON.parse(r.request().postData());
      await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ participant: '11111111-1111-1111-1111-111111111111', secret: '22222222-2222-2222-2222-222222222222', name: joined.p_name }) });
    });
    // Live-Stand der Sitzung (alle 5 s): offen, nicht angehalten, gleiche Aufgaben
    await pp.route('**/rest/v1/rpc/daje_lesson_state', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ open: true, items: lesson.items, packages: [], title: lesson.title, locked: false, message: null, timer_end: null, blocked: false, block_reason: null, name: 'Lena König', hand: false }) }));
    await pp.route('**/rest/v1/rpc/daje_lesson_hand', r => r.fulfill({ status: 204, body: '' }));
    await pp.route('**/rest/v1/rpc/daje_lesson_report', async r => {
      reports.push(JSON.parse(r.request().postData()));
      await r.fulfill({ status: 204, body: '' });
    });
    await pp.evaluate(() => { localStorage.removeItem('daje-klasse-v1'); localStorage.removeItem('sprachtrainer-profiles-v2'); });
    await pp.goto(base + '?k=abc123def0', { waitUntil: 'networkidle' });
    await pp.waitForSelector('#kl-join');
    await pp.fill('#kl-first', 'Lena König');
    await pp.click('#kl-join [type=submit]');
    await pp.waitForSelector('.hw-tasks li');
    assert.equal(joined.p_name, 'Lena König');
    assert.equal(await pp.locator('.hw-tasks li').count(), 2);
    await pp.click('.hw-tasks li >> nth=0 >> [data-lesson]');
    await pp.waitForTimeout(200);
    const answers = await pp.evaluate(() => currentLesson().questions[0].gaps.map(g => g.answer));
    for (let i = 0; i < answers.length; i++) await pp.locator('.gc').nth(i).getByRole('button', { name: answers[i], exact: true }).click();
    await pp.click('#listening-form [type=submit]');
    await pp.waitForSelector('.hw-next');
    await pp.waitForTimeout(300);
    const done = reports.find(r => r.p_done);
    assert.ok(reports.some(r => !r.p_done), 'begonnen gemeldet');
    assert.ok(done && done.p_task === 'g-ecco1-artikel-sg-l1' && done.p_correct === done.p_total, 'Ergebnis gemeldet: ' + JSON.stringify(done));
    assert.ok(Object.values(done.p_answers).every(v => v.ok === true));
    await pp.click('.hw-next [data-lesson]');
    assert.equal(await pp.evaluate(() => currentLesson().id), 'g-ecco1-artikel-sg-l2');
    await pp.reload({ waitUntil: 'networkidle' });
    await pp.goto(base + '?k=abc123def0', { waitUntil: 'networkidle' });
    await pp.waitForSelector('.hw-tasks li');
    assert.match(await pp.textContent('main'), /Lena König/);
    await pp.unrouteAll({ behavior: 'ignoreErrors' });
    await pp.evaluate(() => localStorage.removeItem('daje-klasse-v1'));
  });

  await step('Lehrer-Übersicht einer Klassensitzung (Daten nachgebildet): Tabelle, Klasse, häufige Fehler', async () => {
    await pp.goto(base, { waitUntil: 'networkidle' });
    await pp.evaluate(() => {
      save('daje-lehrkraft-ok', true);
      setPortalAudience('teach');
      refreshAudience();
      ACC.user = { id: 'u1', email: 'lehrer@example.org' };
      const rows = {
        daje_lessons: { id: 'L1', code: 'abc123def0', title: 'Stunde Artikel', items: ['g:g-ecco1-artikel-sg-l1', 'g:g-ecco1-artikel-sg-l2'], packages: [], expires_at: '2099-01-01T00:00:00Z', closed: false },
        daje_participants: [
          { id: 'p1', name: 'Lena K.', joined_at: new Date().toISOString(), last_seen: new Date().toISOString(), daje_results: [{ task_id: 'g-ecco1-artikel-sg-l1', correct: 6, total: 12, done: true, attempts: 1, answers: { q1: { ok: false, a: '{"g1":"lo"}' } }, updated_at: new Date().toISOString() }] },
          { id: 'p2', name: 'Tom B.', joined_at: new Date().toISOString(), last_seen: new Date().toISOString(), daje_results: [{ task_id: 'g-ecco1-artikel-sg-l1', correct: 4, total: 12, done: true, attempts: 2, answers: { q1: { ok: false, a: '{"g1":"lo"}' } }, updated_at: new Date().toISOString() }, { task_id: 'g-ecco1-artikel-sg-l2', correct: 0, total: 1, done: false, attempts: 0, answers: {}, updated_at: new Date().toISOString() }] }
        ]
      };
      const q = table => {
        const b = { select: () => b, eq: () => b, gt: () => b, order: () => b, limit: () => b, maybeSingle: async () => ({ data: rows[table], error: null }), then: (res, rej) => Promise.resolve({ data: rows[table], error: null }).then(res, rej) };
        return b;
      };
      sb = { from: q, rpc: async () => ({ data: null, error: null }), auth: { signOut: async () => {} } };
      klTeach = 'abc123def0';
      localStorage.setItem('daje-klasse-ansicht-v1', JSON.stringify({ mode: 'tabelle', sort: 'name' }));
      nav('sitzung');
    });
    await pp.waitForSelector('.kl-table');
    assert.equal(await pp.locator('.kl-table tbody tr').count(), 2);
    assert.match(await pp.textContent('.kl-table'), /Lena K\./);
    assert.match(await pp.textContent('.kl-table tbody tr >> nth=0'), /6\/12/);
    // Build 8: Fehler je Lücke, lesbar statt Roh-JSON („Lücke 1 … 2 von 2 falsch · häufig: lo“)
    assert.match(await pp.textContent('.kl-hard'), /Lücke \d[\s\S]*\d+ von \d+ falsch · häufig:/);
    assert.ok(!/[{}]/.test(await pp.textContent('.kl-hard')));
    await pp.evaluate(() => { clearTimeout(klTimer); ACC.user = null; sb = null; setPortalAudience('learn'); refreshAudience(); });
  });

  await step('Grammatik: Katalog, Thema, alle Übungen öffnen, eine lösen', async () => {
    await pp.goto(base + '?seite=grammatik', { waitUntil: 'networkidle' });
    const topics = await pp.$$eval('[data-gr-topic]', b => b.length);
    assert.ok(topics >= 30, 'Themen: ' + topics);
    await pp.evaluate(() => document.querySelectorAll('details.et').forEach(d => (d.open = true)));
    await pp.click('[data-gr-topic="ecco1-artikel-sg"]');
    await pp.waitForSelector('.rule-card');
    const ids = await pp.evaluate(() => contentList('grammar').map(x => x.id));
    assert.ok(ids.length >= 120, 'Übungen: ' + ids.length);
    for (const id of ids) {
      await pp.evaluate(i => openListening(i), id);
      assert.ok(await pp.$('#listening-form .q'), 'ohne Aufgaben: ' + id);
    }
    // Eine Auswahl-Übung vollständig richtig lösen
    await pp.evaluate(() => openListening('g-ecco1-artikel-sg-l1'));
    const answers = await pp.evaluate(() => findTask('g-ecco1-artikel-sg-l1').questions[0].gaps.map(g => g.answer));
    for (let i = 0; i < answers.length; i++) {
      const gc = pp.locator('.gc').nth(i);
      if (await gc.locator('.gc-pick').count()) await gc.locator('.gc-pick').click();
      await gc.getByRole('button', { name: answers[i], exact: true }).click();
    }
    // Satzbaukasten: Wörter antippen, eines per Ziehen umstellen
    const sb = await pp.evaluate(() => contentList('grammar').find(x => x.questions.some(q => q.type === 'ordering' && q.items.length >= 4 && new Set(q.items.map(i => i.text)).size === q.items.length && q.items.every(i => i.text.length <= 20))).id);
    await pp.evaluate(i => openListening(i), sb);
    const oq = await pp.evaluate(i => findTask(i).questions.find(q => q.type === 'ordering' && q.items.every(i => i.text.length <= 20)), sb);
    const seq = [oq.items[1], oq.items[0], ...oq.items.slice(2)];
    for (const it of seq) await pp.click(`#q-${oq.id} .sb-pool [data-ix-item="${it.id}"]`);
    await dragTo(pp, `#q-${oq.id} .sb-line [data-ix-item="${oq.items[0].id}"]`, `#q-${oq.id} .sb-line [data-ix-item="${oq.items[1].id}"]`, -0.4);
    const got = await pp.$$eval(`#q-${oq.id} .sb-line [data-ix-item]`, l => l.map(e => e.dataset.ixItem));
    assert.deepEqual(got, oq.items.map(i => i.id), 'Satzbaukasten nach Ziehen: ' + got);
    // Eingabetaste springt zur nächsten Lücke und gibt nicht ab
    const gf = await pp.evaluate(() => contentList('grammar').find(x => x.questions[0].type === 'gap_fill' && x.questions[0].gaps.length > 2).id);
    await pp.evaluate(i => openListening(i), gf);
    await pp.fill('#listening-form input.gap >> nth=0', 'xyz');
    await pp.press('#listening-form input.gap >> nth=0', 'Enter');
    assert.equal(await pp.evaluate(() => [...document.querySelectorAll('#listening-form input.gap')].indexOf(document.activeElement)), 1);
    assert.ok(!(await pp.$('.result-banner')), 'Enter darf nicht abgeben');
    await pp.evaluate(i => openListening(i), 'g-ecco1-artikel-sg-l1');
    await pp.click('#listening-form [type=submit]');
    assert.match(await pp.textContent('.result-banner'), /1 von 1|alle|Super|richtig/i);
    await pp.goBack();
    await pp.waitForTimeout(200);
    await pp.evaluate(() => nav('zahlen'));
    await pp.click('[data-nu="start"]');
    const ans = await pp.evaluate(() => NU_STATE.quiz.items[0].answers[0]);
    await pp.click(`.vb-opt[data-v="${ans}"]`);
    assert.match(await pp.textContent('.vb-fb'), /Richtig/);
  });

  await step('Neu würfeln: Runde lösen, neu würfeln ergibt neue Wörter', async () => {
    await pp.goto(base + '?seite=grammatik', { waitUntil: 'networkidle' });
    await pp.click('.gr-trainer[data-nav="wuerfeln"]');
    await pp.click('[data-wf-band="1"]');
    for (const [d, l] of [['artikel', 'schwer'], ['indet', 'mittel'], ['plurale', 'leicht'], ['aggettivi', 'mittel'], ['verbi', 'schwer']]) {
      const ok = await pp.evaluate(([d, l]) => { try { wfBuild(d, l); return true; } catch (e) { return e.message; } }, [d, l]);
      assert.equal(ok, true, d + ' ' + l + ': ' + ok);
    }
    await pp.click('[data-wf-go="artikel"][data-level="leicht"]');
    const first = await pp.evaluate(() => currentLesson().questions[0].text);
    const answers = await pp.evaluate(() => currentLesson().questions[0].gaps.map(g => g.answer));
    for (let i = 0; i < answers.length; i++) await pp.locator('.gc').nth(i).getByRole('button', { name: answers[i], exact: true }).click();
    await pp.click('#listening-form [type=submit]');
    assert.match(await pp.textContent('.result-score'), /^\s*(\d+)\s*von \1\s*$/);
    await pp.click('.result-banner [data-wf-roll]');
    const second = await pp.evaluate(() => currentLesson().questions[0].text);
    assert.notEqual(first, second);
    assert.equal(await pp.$$eval('.gc.is-set', l => l.length), 0, 'neue Runde ohne alte Antworten');
    await pp.reload({ waitUntil: 'networkidle' });
    assert.ok(await pp.$('#listening-form .gc'), 'Runde nach Neuladen noch da');
  });

  await step('Arbeitsblatt-Mappe: sammeln, ordnen, zwei Blätter, PDF-Vorschau und Lösungen', async () => {
    await pp.goto(base + '?seite=grammatik', { waitUntil: 'networkidle' });
    await pp.click('.topbar button[data-audience="teach"]');
    await pp.waitForTimeout(200);
    await pp.evaluate(() => document.querySelectorAll('details.et').forEach(d => (d.open = true)));
    await pp.click('[data-gr-topic="ecco1-are-presente"]');
    const adds = await pp.$$('[data-ws-add]');
    for (const b of adds.slice(0, 3)) await b.click();
    // Build 29 (D28-03): auf dem Handy keine schwebende Kapsel mehr – Zähler am Reiter „Mehr“, „Mappe“ im Mehr-Blatt
    assert.match(await pp.textContent('#ws-pill'), /3/);
    assert.equal(await pp.textContent('.tabbar [data-sheet="more"] .tab-zahl'), '3');
    await pp.evaluate(() => window.scrollTo(0, 0)); // Tab-Leiste kommt beim Hochscrollen zurück
    await pp.waitForFunction(() => !document.body.classList.contains('tb-min'));
    await pp.click('.tabbar [data-sheet="more"]');
    await pp.click('#more-sheet [data-ws-open]');
    await pp.click('#ws-dialog .ws-mehr > summary'); // Build 29 (D28-02): „+ Neues Blatt“ im „…“-Menü
    await pp.click('[data-ws-new]');
    const last = await pp.evaluate(() => wsDraft.sheets[0][2]);
    await pp.selectOption(`[data-ws-to="${last}"]`, '1');
    assert.deepEqual(await pp.evaluate(() => wsDraft.sheets.map(s => s.length)), [2, 1]);
    // Ziehen: zweite Übung von Blatt 1 nach oben
    await pp.evaluate(() => document.querySelector('.ws-items[data-sheet="0"]').scrollIntoView({ block: 'center' }));
    const grip = await pp.$$('.ws-items[data-sheet="0"] .ws-grip');
    const first = await (await pp.$('.ws-items[data-sheet="0"] .ws-item')).boundingBox();
    const g = await grip[1].boundingBox();
    const before = await pp.evaluate(() => wsDraft.sheets[0].slice());
    await pp.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
    await pp.mouse.down();
    await pp.mouse.move(g.x + g.width / 2, first.y + 4, { steps: 8 });
    await pp.mouse.up();
    assert.deepEqual(await pp.evaluate(() => wsDraft.sheets[0]), [before[1], before[0]]);
    if (await pp.locator('.ws-setup > summary').count()) await pp.click('.ws-setup > summary'); // Build 31 (R30-03): Titel unter „Blatt einrichten“
    await pp.fill('#ws-name', 'Test Mappe');
    await pp.click('[data-ws-print="0"]');
    await pp.waitForSelector('#teaching-print .paper.pg');
    const pages = await pp.$$eval('#teaching-print .paper.pg', p => p.map(x => x.textContent));
    assert.ok(pages.length >= 2, 'Seiten: ' + pages.length);
    assert.ok(pages[pages.length - 1].includes('Foglio 2') || pages.some((t, i) => i > 0 && t.includes('Foglio 2')), 'Blatt 2 auf eigener Seite');
    assert.ok(!pages[0].includes('Foglio 2'));
    await pp.click('[data-dlg-side]');
    await pp.click('label:has(input[data-ws-mode][value="1"])');
    await pp.waitForSelector('#teaching-print .gp.filled, #teaching-print .ok');
    await pp.click('[data-portal="close-print"]');
    // Einzelne Grammatikübung drucken
    await pp.evaluate(() => openListening('g-ecco1-artikel-sg-m1'));
    // Build 9 (N14): auf schmalen Ansichten ist der Kasten „Für den Unterricht“ zuerst eingeklappt
    if (await pp.locator('.teacher-bar.is-collapsed [data-tb-toggle]').isVisible()) await pp.click('[data-tb-toggle]');
    await pp.click('[data-teaching]');
    await pp.click('[data-portal="print-questions"]');
    await pp.waitForSelector('#teaching-print .hb-rule');
    await pp.click('[data-portal="close-print"]');
    await pp.evaluate(() => { localStorage.removeItem('daje-arbeitsblatt-v1'); wsDraft = { title: '', sheets: [[]], rule: true }; wsRefresh(); });
  });

  await step('Lückentext aus eigenem Text: Auftrag mit Text, C-Test anlegen und lösen', async () => {
    await pp.goto(base, { waitUntil: 'networkidle' });
    await pp.evaluate(() => { save('daje-lehrkraft-ok', true); setPortalAudience('teach'); refreshAudience(); nav('redaktion'); });
    await pp.click('[data-gk-open]');
    await pp.click('label:has(input[data-gk="mode"][value="text"])');
    await pp.click('label:has(input[data-gk="cloze"][value="ctest"])');
    const text = 'Il treno per Roma parte alle otto. La stazione è piena di turisti e studenti che tornano a casa per il fine settimana. '.repeat(3);
    await pp.fill('[data-gk="sourceText"]', text);
    assert.match(await pp.textContent('#gk-text-count'), /\d+ Wörter/);
    await pp.fill('[data-gk="sourceSite"]', 'Il Fatto Quotidiano');
    await pp.fill('[data-gk="sourceUrl"]', 'https://www.ilfattoquotidiano.it/articolo');
    await pp.fill('[data-gk="sourceTitle"]', 'Il treno per Roma');
    assert.match(await pp.textContent('#gk-cite'), /Il treno per Roma\. \(o\. J\.\)\. Il Fatto Quotidiano\. https/);
    assert.match(await pp.textContent('#gk-cite'), /Fehlt: Autor:in, Datum/);
    const prompt = await pp.evaluate(() => DajeKI.promptForGrammar('CMD', gkInputs()));
    assert.match(prompt, /C-TEST/);
    assert.match(prompt, /## Text\n\nIl treno per Roma/);
    const answer = '```json\n' + JSON.stringify({
      topic: { title: 'Comprensione del testo', rule: 'Leggi prima tutto il testo.', ruleHelp: 'Lies zuerst den ganzen Text.' },
      exercises: [{ title: 'In stazione', difficulty: 'mittel', questions: [{ id: 'q1', type: 'gap_fill', prompt: 'Completa le parole.', promptHelp: 'Ergänze die Wörter.', text: 'Il treno per Roma parte alle otto.\nLa staz[[g1]] è pie[[g2]] di turi[[g3]] e stud[[g4]] che tor[[g5]] a ca[[g6]] per il fi[[g7]] settimana. Il tr[[g8]] parte.', gaps: ['ione', 'na', 'sti', 'enti', 'nano', 'sa', 'ne', 'eno'].map((a, i) => ({ id: 'g' + (i + 1), acceptedAnswers: [a] })) }] }]
    }) + '\n```';
    await pp.fill('[data-gk="answer"]', answer);
    await pp.click('[data-gk-build]');
    const it = await pp.evaluate(() => editorState.items.find(i => i.payload?.title === 'In stazione'));
    assert.equal(it.payload.grammar.origin, 'original');
    assert.match(it.payload.sources[0].citation, /Lückentext nach: Il treno per Roma\. \(o\. J\.\)\. Il Fatto Quotidiano/);
    assert.equal(it.payload.sources[0].url, 'https://www.ilfattoquotidiano.it/articolo');
    await pp.evaluate(id => openListening(id), it.payload.id);
    for (const [i, a] of ['ione', 'na', 'sti', 'enti', 'nano', 'sa', 'ne', 'eno'].entries()) await pp.fill(`#listening-form input[data-part="g${i + 1}"]`, a);
    await pp.click('#listening-form [type=submit]');
    assert.match(await pp.textContent('.result-banner'), /Alles richtig/);
    await pp.evaluate(() => { editorState.items = editorState.items.filter(i => i.payload?.title !== 'In stazione'); saveEditorState(); });
  });

  await step('Grammatik mit KI einlesen: Antwort → Übungen im Grammatikbereich, Original bleibt privat', async () => {
    await pp.goto(base, { waitUntil: 'networkidle' });
    await pp.evaluate(() => { save('daje-lehrkraft-ok', true); setPortalAudience('teach'); refreshAudience(); nav('redaktion'); });
    await pp.click('[data-gk-open]');
    await pp.click('label:has(input[data-gk="mode"][value="genau"])');
    await pp.fill('[data-gk="topicTitle"]', 'Test Thema Artikel');
    await pp.fill('[data-gk="unit"]', 'Unità 9');
    const answer = 'Ecco:\n```json\n' + JSON.stringify({
      topic: { title: 'Test Thema Artikel', rule: '- **il** ragazzo\n- **la** ragazza' },
      exercises: [
        { title: 'Esercizio 1', difficulty: 'leicht', questions: [{ id: 'q1', type: 'gap_choice', prompt: 'Scegli.', text: '[[g1]] ragazzo\n[[g2]] ragazza', gaps: [{ id: 'g1', options: ['il', 'la'], answer: 'il' }, { id: 'g2', options: ['il', 'la'], answer: 'la' }] }] },
        { title: 'Esercizio 2', difficulty: 'schwer', questions: [{ id: 'q1', type: 'gap_fill', prompt: 'Completa.', text: '[[g1]] amico', gaps: [{ id: 'g1', acceptedAnswers: ["l'"] }] }] }
      ]
    }) + '\n```';
    await pp.fill('[data-gk="answer"]', answer);
    await pp.click('[data-gk-build]');
    const made = await pp.evaluate(() => editorState.items.filter(i => i.payload?.kind === 'grammar').map(i => [i.status, i.payload.grammar.origin, i.payload.grammar.difficulty]));
    assert.deepEqual(made, [['published', 'original', 'leicht'], ['published', 'original', 'schwer']]);
    assert.ok(await pp.$('.ed-grammar input[data-ed="gOrigin"][value="original"]:checked'), 'Editor zeigt Herkunft');
    await pp.click('[data-ed-act="submit"]');
    assert.ok(!(await pp.$('#ed-submit-dialog[open]')), 'Original nicht einreichbar');
    await pp.evaluate(() => nav('grammatik'));
    await pp.click('[data-gr-band="1"]');
    const topic = await pp.evaluate(() => grTopics().find(t => t.title === 'Test Thema Artikel').id);
    await pp.evaluate(() => document.querySelectorAll('details.et').forEach(d => (d.open = true)));
    await pp.click(`[data-gr-topic="${topic}"]`);
    assert.match(await pp.textContent('.rule-card'), /ragazza/);
    await pp.click('.gr-ex [data-lesson]');
    await pp.waitForSelector('#listening-form .gc', { timeout: 5000 });
    // Leere Grammatikübung im Editor: Stufe und Thema setzen
    await pp.evaluate(() => nav('redaktion'));
    await pp.click('[data-ed-new="grammar"]');
    await pp.fill('[data-ed="gTopic"]', 'Le preposizioni a e in');
    await pp.selectOption('[data-ed="gDifficulty"]', 'mittel');
    await pp.waitForTimeout(700);
    const g = await pp.evaluate(() => edWork.grammar);
    assert.equal(g.topic, 'ecco1-a-in', 'vorhandenes Thema übernommen');
    assert.equal(g.difficulty, 'mittel');
    await pp.evaluate(() => { editorState.items = editorState.items.filter(i => (i.draft || i.payload).kind !== 'grammar'); saveEditorState(); studioSelection = null; edWork = null; });
  });

  await step('Verben: Band 3, „Welche Form?“ und „Im Satz“ lösen', async () => {
    await pp.goto(base, { waitUntil: 'networkidle' });
    await pp.evaluate(() => nav('verben'));
    await pp.click('[data-vb="band"][data-v="3"]');
    assert.ok(await pp.$('[data-vb="tense"][data-v="cong"]'), 'Congiuntivo ab Band 3');
    await pp.click('[data-vb="mode"][data-v="choice"]');
    await pp.click('[data-vb="tense"][data-v="cong"]');
    await pp.click('[data-vb="quiz-start"]');
    const right = await pp.evaluate(() => VB_STATE.quiz.items[0].forms[0]);
    await pp.click(`.vb-opt[data-v="${right}"]`);
    assert.match(await pp.textContent('.vb-fb'), /Richtig/);
    await pp.click('[data-vb="auswahl"]'); // Build 67: laufende Runde zeigt nur die Aufgabe
    await pp.click('[data-vb="mode"][data-v="sent"]');
    await pp.click('[data-vb="quiz-start"]');
    const form = await pp.evaluate(() => VB_STATE.quiz.items[0].forms[0]);
    await pp.fill('#vb-q', form);
    await pp.click('#vb-qform button[type="submit"]');
    assert.match(await pp.textContent('.vb-fb'), /Richtig/);
    if (await pp.$('[data-vb="auswahl"]')) await pp.click('[data-vb="auswahl"]');
    await pp.click('[data-vb="band"][data-v="1"]');
    assert.equal(await pp.$('[data-vb="tense"][data-v="cong"]'), null);
    assert.equal(await pp.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  });

  await step('Redaktion: Wortliste mit KI aus einem Text, an daje schicken, Einreichung übernehmen', async () => {
    const text = 'Negli ultimi anni le librerie hanno preso piede in città, in ogni quartiere del centro.';
    await pp.goto(base, { waitUntil: 'networkidle' });
    const link = await pp.evaluate(async ([text, answer]) => {
      const r = DajeKI.buildVocabulary(DajeKI.extractJSON(answer), { language: 'it', level: 'B2', mode: 'text', text, id: edNewId() }, TheisContent.validatePackage);
      if (!r.result.ok) throw new Error(r.result.errors.join(', '));
      const u = new URL(location.href);
      u.search = '';
      u.searchParams.set('einreichung', await edPack(edSubmissionPackage(r.result.value, 'Test')));
      return u.href;
    }, [text, require('node:fs').readFileSync(__dirname + '/fixtures/ki-wortschatz.txt', 'utf8')]);
    await pp.goto(link, { waitUntil: 'networkidle' });
    await pp.waitForSelector('#ed-received-dialog[open]');
    assert.match(await pp.textContent('#ed-received-dialog'), /Eingereicht von Test/);
    await pp.click('[data-received="take"]');
    await pp.waitForSelector('[data-ed="lines"]');
    assert.match(await pp.inputValue('[data-ed="lines"]'), /prendere piede = sich durchsetzen/);
  });

  await step('Redaktion: alle sieben Aufgabentypen per Formular anlegen', async () => {
    await pp.goto(base, { waitUntil: 'networkidle' });
    await pp.click('.topbar button[data-audience="teach"]');
    await pp.evaluate(() => nav('redaktion'));
    await pp.click('[data-ed-new="listening"]');
    await pp.fill('[data-ed="title"]', 'Alle Typen');
    await pp.fill('[data-ed="youtube"]', 'https://youtu.be/dK9KAT5BDBM');
    const q = n => pp.locator('.ed-q').nth(n);
    await q(0).locator('[data-k="prompt"]').fill('Che cosa ordina?');
    await q(0).locator('[data-k="option"]').nth(0).fill('un caffè');
    await q(0).locator('[data-k="option"]').nth(1).fill('un tè');
    for (const t of ['multiple_choice', 'gap_fill', 'matching', 'ordering']) await pp.click(`[data-ed-add="${t}"]`);
    await q(1).locator('[data-k="prompt"]').fill('Che cosa compra?');
    for (const [k, v] of [[0, 'pane'], [1, 'latte'], [2, 'pesce']]) await q(1).locator('[data-k="option"]').nth(k).fill(v);
    await q(1).locator('[data-k="correctMulti"]').nth(0).check();
    await q(2).locator('[data-k="prompt"]').fill('Completa.');
    await q(2).locator('[data-k="gaptext"]').fill('Vorrei un [cappuccino] e un [cornetto / brioche].');
    await q(3).locator('[data-k="prompt"]').fill('Abbina.');
    await q(3).locator('[data-k="pairs"]').fill('cliente = ordina\nbarista = serve');
    await q(4).locator('[data-k="prompt"]').fill('Metti in ordine.');
    await q(4).locator('[data-k="items"]').fill('Buongiorno\nVorrei un caffè\nArrivederci');
    await pp.waitForTimeout(700);
    assert.match(await pp.textContent('#ed-status'), /bereit zum Teilen/);
    const types = await pp.evaluate(() => edItem().payload.questions.map(q => q.type).join(','));
    assert.equal(types, 'single_choice,multiple_choice,gap_fill,matching,ordering');
    assert.equal(await pp.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  });

  await step('Redaktion: YouTube-Kopie ohne Rechte-Rückfrage live stellen (GitHub simuliert)', async () => {
    const puts = [];
    await pp.route('https://api.github.com/**', r => {
      const m = r.request().method(), u = r.request().url();
      if (m === 'PUT') { puts.push(u); return r.fulfill({ status: 201, body: '{}' }); }
      if (/contents\//.test(u)) return r.fulfill({ status: 200, body: '{"sha":"abc123"}' });
      return r.fulfill({ status: 200, body: '{}' });
    });
    await pp.goto(base, { waitUntil: 'networkidle' });
    // Betreiber-Kasten nur mit GitHub-Zugang in diesem Browser (oder als Administrator)
    await pp.evaluate(() => localStorage.setItem('daje-github-v1', JSON.stringify({ token: 'github_pat_ALT' })));
    await pp.reload({ waitUntil: 'networkidle' });
    await pp.click('.topbar button[data-audience="teach"]');
    await pp.evaluate(() => edCopyFrom('it-a2-roma-citta'));
    await pp.waitForSelector('details#ed-rights');
    assert.equal(await pp.$('#ed-rights.warn'), null);
    await pp.waitForTimeout(500);
    assert.equal(await pp.evaluate(() => edItem().payload.sources[0].rights), 'cleared');
    assert.match(await pp.textContent('#ed-status'), /bereit zum Teilen/);
    await pp.evaluate(() => (document.getElementById('live-box').open = true));
    await pp.evaluate(() => (document.querySelector('#live-box .live-access').open = true));
    await pp.fill('#live-token', 'github_pat_TEST');
    await pp.click('[data-live="push"]');
    await pp.waitForFunction(() => /Übertragen/.test(document.getElementById('live-msg').textContent));
    assert.equal(puts.length, 1);
    assert.match(puts[0], /grundstock\/listening\/eigen-/);
    // Betreiber: veröffentlichte Grammatikübung bearbeiten → Korrektur, dann entfernen → Entfernt-Vermerk
    await pp.evaluate(() => nav('grammatik'));
    await pp.click('[data-gr-band="1"]');
    await pp.evaluate(() => document.querySelectorAll('details.et').forEach(d => (d.open = true)));
    await pp.click('[data-gr-topic="ecco1-a-in"]');
    await pp.click('[data-live-edit="g-ecco1-a-in-l1"]');
    await pp.waitForSelector('.ed-grammar');
    await pp.fill('[data-ed="title"]', 'a oder in? (korrigiert)');
    await pp.waitForTimeout(500);
    await pp.evaluate(() => (document.getElementById('live-box').open = true));
    await pp.click('[data-live="push"]');
    await pp.waitForFunction(() => /Übertragen/.test(document.getElementById('live-msg').textContent));
    assert.match(puts[1], /grundstock\/korrekturen\/g-ecco1-a-in-l1\.json/);
    await pp.click('[data-live="remove"]');
    await pp.waitForFunction(() => /Entfernt/.test(document.getElementById('live-msg').textContent));
    assert.match(puts[2], /korrekturen\/g-ecco1-a-in-l1\.json/);
    await pp.evaluate(() => { editorState.items = editorState.items.filter(i => edId(i) !== 'g-ecco1-a-in-l1'); saveEditorState(); });
    await pp.unroute('https://api.github.com/**');
    await pp.evaluate(() => localStorage.removeItem('daje-github-v1'));
  });

  await step('Redaktion: eigene Hörübung anlegen, teilen und als Lernende öffnen', async () => {
    await pp.goto(base, { waitUntil: 'networkidle' });
    await pp.click('.topbar button[data-audience="teach"]');
    await pp.evaluate(() => nav('redaktion'));
    await pp.click('[data-ed-new="listening"]');
    await pp.fill('[data-ed="title"]', 'Test eigene Übung');
    await pp.fill('[data-ed="youtube"]', 'https://youtu.be/dK9KAT5BDBM');
    await pp.fill('.ed-q [data-k="prompt"]', 'Domanda?');
    const o = pp.locator('.ed-q [data-k="option"]');
    await o.nth(0).fill('sì');
    await o.nth(1).fill('no');
    await pp.waitForTimeout(600);
    assert.match(await pp.textContent('#ed-status'), /bereit zum Teilen/);
    await pp.click('[data-ed-act="share"]');
    const url = await pp.getAttribute('#ed-share-dialog [data-qr-copy]', 'data-qr-copy');
    await pp.click('#ed-share-dialog [data-close]');
    await pp.click('.topbar button[data-audience="learn"]');
    await pp.goto(url, { waitUntil: 'networkidle' });
    await pp.waitForTimeout(300);
    assert.match(await pp.textContent('main h1'), /Test eigene Übung/);
  });
  await phone.ctx.close();

  await step('Prüfungstraining: Niveaus, eigene CILS-Übung erscheint unter ihrem Prüfungsteil', async () => {
    const pt = await fresh({ width: 1280, height: 900 });
    const pp = pt.page;
    await pp.goto(base, { waitUntil: 'networkidle' });
    await pp.evaluate(() => {
      const r = DajeCILS.build({ esercizi: [{ titolo: 'Un festival', testo: 'Testo del festival.', affermazioni: Array.from({ length: 14 }, (_, i) => ({ testo: 'Affermazione ' + (i + 1), presente: i % 2 === 0 })) }] }, { level: 'B1', type: 'let-info', id: edNewId, set: 'e2e' });
      const v = TheisContent.validatePackage(r.items[0].pkg);
      editorState.items.unshift({ payload: v.value, draft: r.items[0].pkg, status: 'published', updatedAt: new Date().toISOString() });
      nav('pruefung');
      document.querySelector('[data-pt-level="B1"]').click();
    });
    await pp.locator('.pt-card').first().waitFor();
    assert.equal(await pp.locator('.pt-levels button').count(), 6);
    // Freigegebene CILS-Übungen aus der Datenbank können dazukommen: die eigene muss unter Leseverstehen stehen
    assert.equal(await pp.locator('.pt-part', { hasText: 'Leseverstehen' }).locator('.pt-card', { hasText: 'Un festival' }).count(), 1);
    await pp.evaluate(() => nav('grammatik'));
    assert.equal(await pp.locator('text=Un festival').count(), 0, 'CILS nicht in den Grammatikthemen');
    await pt.ctx.close();
  });

  await step('Ohne Konto (Gastmodus, App-Store 5.1.1): Start statt Willkommensseite, alle Inhalte nutzbar, Lernstand lokal', async () => {
    const g = await fresh({ width: 390, height: 844 }, { guest: true });
    const gp = g.page;
    await gp.goto(base, { waitUntil: 'networkidle' });
    await gp.waitForFunction(() => typeof view !== 'undefined' && view === 'start');
    assert.equal(await gp.locator('.gate-hero').count(), 0, 'keine Anmeldewand');
    assert.ok(await gp.locator('.tabbar').isVisible(), 'Leiste sichtbar');
    await gp.evaluate(() => nav('grammatik'));
    assert.equal(await gp.evaluate(() => view), 'grammatik');
    await gp.evaluate(() => openListening('g-daje-202-001'));
    await gp.locator('#listening-form .q').first().waitFor();
    assert.equal(await gp.evaluate(() => document.documentElement.classList.contains('is-gated')), false);
    assert.ok((await overflow(gp)) <= 1, 'kein seitlicher Überlauf');
    await g.ctx.close();
  });

  await step('Nur die falschen noch einmal: falsche Lücke geleert, richtige bleibt gesperrt', async () => {
    const r = await fresh({ width: 390, height: 844 });
    const rp = r.page;
    await rp.goto(base, { waitUntil: 'networkidle' });
    // Build 12 (S12-02): Weniger als die Hälfte ausgefüllt ist „noch nicht fertig“ → hier alle Lücken der einzigen Aufgabe füllen.
    const id = await rp.evaluate(() => contentList('grammar').find(x => x.questions.length === 1 && x.questions[0].type === 'gap_fill' && x.questions[0].gaps.length >= 2 && !x.questions[0].wordBank).id);
    await rp.evaluate(i => (setFocusMode(false), openListening(i)), id);
    const q = await rp.evaluate(i => findTask(i).questions[0], id);
    await rp.fill(`#q-${q.id} input.gap[data-part="${q.gaps[0].id}"]`, 'xyzxyz');
    for (const g of q.gaps.slice(1)) await rp.fill(`#q-${q.id} input.gap[data-part="${g.id}"]`, g.acceptedAnswers[0]);
    await rp.click('#listening-form [type=submit]');
    const before = await rp.evaluate(() => lessonProgress().lastResult);
    await rp.click('.result-banner [data-portal="retry-wrong"]');
    const wrong = rp.locator(`#q-${q.id} input.gap[data-part="${q.gaps[0].id}"]`);
    const right = rp.locator(`#q-${q.id} input.gap[data-part="${q.gaps[1].id}"]`);
    assert.equal(await wrong.inputValue(), '', 'falsche Lücke geleert');
    assert.ok(await wrong.isEnabled(), 'falsche Lücke bearbeitbar');
    assert.equal(await right.inputValue(), q.gaps[1].acceptedAnswers[0], 'richtige Lücke bleibt');
    assert.ok(await right.isDisabled(), 'richtige Lücke gesperrt');
    assert.ok(!(await rp.$('.result-banner')), 'Ergebnis ausgeblendet bis zur nächsten Korrektur');
    assert.deepEqual(await rp.evaluate(() => lessonProgress().lastResult), before, 'gespeichertes Ergebnis unverändert');
    await wrong.fill(q.gaps[0].acceptedAnswers[0]);
    assert.ok(await right.isDisabled(), 'bleibt nach Eingabe gesperrt');
    await rp.click('#listening-form [type=submit]');
    const after = await rp.evaluate(() => lessonProgress().lastResult);
    assert.ok(after.correct > before.correct, JSON.stringify([before, after]));
    await r.ctx.close();
  });

  await step('Keine Seiten- oder Konsolenfehler während aller Tests', async () => {
    assert.deepEqual(problems, [], JSON.stringify(problems));
  });

  await browser.close();
  server.close();
  const failed = results.filter(r => r[0] === 'FAIL');
  console.log(
    '\n' + (results.length - failed.length) + ' von ' + results.length + ' Prüfungen bestanden'
  );
  process.exit(failed.length ? 1 : 0);
})();
