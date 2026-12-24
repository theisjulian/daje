/* Browsertest Build 12 · Inhalte (UEBERGABE-OPUS.md 7k-b12-inhalte).
 *
 * Start (im Ordner portal):  CHROMIUM_PATH=/opt/pw-browsers/chromium node tests/inhalte12.e2e.cjs
 * Eigener Server auf dist, frische Browserprofile, kein Netz nach außen.
 * Je Prüfung ein Befund der Runde 12 (IDs in Klammern).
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

const DIST = path.resolve(path.join(__dirname, '..', 'dist'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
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
  try {
    await fn();
    results.push(['ok', name]);
    console.log('ok   ' + name);
  } catch (e) {
    results.push(['FAIL', name]);
    console.log('FAIL ' + name + '\n     ' + String(e.message).split('\n').slice(0, 6).join(' / '));
  }
}
const G = 'g-ecco1-artikel-sg-l1'; // eine Aufgabe, 10 Auswahl-Lücken
const RIGHT = ['il', 'la', 'lo', 'l’', 'il', 'la', 'l’', 'lo', 'il', 'la'];

(async () => {
  const server = await serve();
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const problems = [];
  async function fresh(opts = {}) {
    const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1280, height: 860 }, locale: 'de-DE', reducedMotion: 'reduce', hasTouch: !!opts.touch, isMobile: !!opts.touch });
    await ctx.route(/supabase\.co|youtube|ytimg|openverse|theisapps/, r => r.abort());
    await ctx.addInitScript(st => {
      window.DAJE_E2E = true;
      if (st && !sessionStorage.getItem('__st')) {
        for (const k in st) localStorage.setItem(k, st[k]);
        sessionStorage.setItem('__st', '1');
      }
    }, opts.storage || null);
    const page = await ctx.newPage();
    await page.addInitScript(FRAGE_JA);
    page.on('dialog', d => d.accept());
    page.on('pageerror', e => problems.push('Seitenfehler: ' + e.message));
    page.on('console', m => {
      if (m.type() === 'error' && !/net::ERR|Failed to load resource/.test(m.text())) problems.push('Konsole: ' + m.text());
    });
    await page.goto(base + '?intro=0', { waitUntil: 'networkidle' });
    return { ctx, page };
  }
  const pick = async (p, list) => {
    for (let g = 1; g <= list.length; g++) await p.click(`[data-part="g${g}"] [data-ix-opt="${list[g - 1]}"]`);
  };
  const reset = (p, id) =>
    p.evaluate(id => {
      openListening(id);
      const s = lessonProgress();
      s.answers = {};
      s.checked = false;
      s.tries = 0;
      delete s.lastResult;
      delete s.openResult;
      renderListening();
    }, id);

  const { ctx: c1, page: p } = await fresh();

  await step('Leer prüfen speichert kein Ergebnis, nur ein Hinweis (S12-02)', async () => {
    await reset(p, G);
    await p.evaluate(() => checkListening());
    const s = await p.evaluate(() => ({ last: !!lessonProgress().lastResult, open: !!lessonProgress().openResult, checked: !!lessonProgress().checked }));
    assert.deepEqual(s, { last: false, open: false, checked: false });
    assert.equal(await p.locator('.result-banner').count(), 0, 'kein Ergebnisbanner bei leerer Abgabe');
  });

  await step('Weniger als die Hälfte ausgefüllt: „Noch nicht fertig“, kein gespeichertes Ergebnis; Weiter ausfüllen (S12-02)', async () => {
    await reset(p, G);
    await pick(p, RIGHT.slice(0, 3));
    await p.evaluate(() => checkListening());
    const s = await p.evaluate(() => ({ last: !!lessonProgress().lastResult, open: lessonProgress().openResult }));
    assert.equal(s.last, false, 'halbe Abgabe als Ergebnis gespeichert');
    assert.equal(s.open.correct, 3);
    assert.equal(s.open.answered, 3);
    assert.match(await p.textContent('.result-banner.is-unfinished'), /Noch nicht fertig.*7 Stellen sind noch leer/s);
    await p.click('.result-banner [data-portal="continue-fill"]');
    assert.equal(await p.evaluate(() => !!lessonProgress().checked || !!lessonProgress().openResult), false);
    // Rest ausfüllen → normales Ergebnis
    for (let g = 4; g <= 10; g++) await p.click(`[data-part="g${g}"] [data-ix-opt="${RIGHT[g - 1]}"]`);
    await p.evaluate(() => checkListening());
    const r = await p.evaluate(() => lessonProgress().lastResult);
    assert.equal(r.correct, 10);
    assert.equal(r.total, 10);
  });

  await step('Mindestens die Hälfte: Ergebnis wird gespeichert (S12-02)', async () => {
    await reset(p, G);
    await pick(p, RIGHT.slice(0, 5));
    await p.evaluate(() => checkListening());
    const r = await p.evaluate(() => lessonProgress().lastResult);
    assert.ok(r, 'kein Ergebnis bei halb ausgefüllt');
    assert.equal(r.correct, 5);
  });

  await step('Fehler ohne eigene Erklärung: Zeile „Regel: Merkkasten · Thema“ öffnet den Merkkasten (FD-03 a)', async () => {
    const hit = await p.evaluate(() => {
      for (const x of contentList('grammar')) {
        if (!grammarRuleOf(x)) continue;
        const q = x.questions.find(q => q.type === 'single_choice' && !q.explanation && !q.explanationHelp);
        if (q) return { id: x.id, qid: q.id };
      }
    });
    assert.ok(hit, 'kein passendes Paket');
    await reset(p, hit.id);
    await p.evaluate(() => setFocusMode(false));
    const q = await p.evaluate(qid => currentLesson().questions.find(q => q.id === qid), hit.qid);
    const wrongOpt = q.options.find(o => o.id !== q.correctOptionId).id;
    await p.click(`#q-${q.id} input[value="${wrongOpt}"]`, { force: true });
    await p.evaluate(() => checkListening());
    const btn = p.locator(`#q-${q.id} .listen-feedback .fb-rule-btn`);
    assert.equal(await btn.count(), 1);
    assert.match(await btn.textContent(), /^Regel: Merkkasten · /);
    await p.evaluate(() => { const f = document.querySelector('.lesson-page .rule-fold'); if (f) f.open = false; });
    await btn.click();
    assert.equal(await p.evaluate(() => document.querySelector('.lesson-page .rule-fold')?.open), true, 'Merkkasten nicht geöffnet');
  });

  await step('Mit eigener Erklärung keine zusätzliche Regel-Zeile (FD-03 a)', async () => {
    await reset(p, G);
    const wrong = [...RIGHT];
    wrong[0] = 'lo';
    await pick(p, wrong);
    await p.evaluate(() => checkListening());
    const hasExpl = await p.evaluate(() => !!currentLesson().questions[0].explanation);
    if (hasExpl) assert.equal(await p.locator('.fb-rule-btn').count(), 0);
  });
  await c1.close();

  await step('Arbeitsanweisungen: Deutsch → deutsche Anweisung oben, italienische klein darunter (S12-07)', async () => {
    const { ctx, page } = await fresh();
    const key = await page.evaluate(() => INSTR_KEY);
    await page.evaluate(k => { localStorage.setItem(k, 'de'); setInstrPref('de'); }, key);
    await reset(page, G);
    const r = await page.evaluate(() => {
      const fs = document.querySelector('#listening-form fieldset.q');
      return { de: fs.querySelector('.q-prompt')?.getAttribute('lang'), text: fs.querySelector('.q-prompt')?.textContent, ziel: fs.querySelector('.q-prompt-ziel')?.getAttribute('lang'), toggle: !!fs.querySelector('.help-toggle, [data-help-toggle]'), help: currentLesson().questions[0].promptHelp };
    });
    assert.equal(r.de, 'de');
    assert.equal(r.text, r.help);
    assert.equal(r.ziel, 'it');
    await page.evaluate(() => { setInstrPref('target'); renderListening(); });
    assert.equal(await page.locator('#listening-form fieldset.q .q-prompt-ziel').count(), 0, 'Zielsprache: keine Doppelzeile');
    await ctx.close();
  });

  await step('Wortschatz: Abstände bis 120 Tage (FD-02)', async () => {
    const { ctx, page } = await fresh();
    const r = await page.evaluate(() => ({ iv: WORD_INTERVALS, len: WORD_INTERVALS.length }));
    assert.deepEqual(r.iv, [1, 1, 3, 7, 14, 30, 60, 120]);
    await ctx.close();
  });

  await step('Sprachmittlung: Paket mit echtem Text, Quelle und Prüfstand-Hinweis öffnet ohne Fehler', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true });
    await reset(page, 'g-ecco3-sprachmittlung-m1');
    assert.equal(await page.locator('.reading-card').count(), 1);
    assert.match(await page.textContent('.reading-card'), /Grotte di Catullo/);
    assert.match(await page.textContent('#listening-form'), /nicht Wort für Wort/);
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(w <= 393, 'waagrechter Überlauf: ' + w);
    await ctx.close();
  });

  await step('Sprachmittlung IT→DE: Eingabefeld und Musterlösung tragen lang="de", Text lang="it" (echtetexte)', async () => {
    const { ctx, page } = await fresh();
    await reset(page, 'g-it11-sprachmittlung-m1');
    assert.equal(await page.getAttribute('.reading-card', 'lang'), 'it');
    assert.equal(await page.getAttribute('#listening-form textarea', 'lang'), 'de');
    await page.fill('#listening-form textarea', 'Die Burg liegt in Apulien bei Andria und ist achteckig gebaut.');
    await page.click('#listening-form button[type="submit"]');
    await page.waitForTimeout(200);
    const langs = await page.$$eval('#listening-form [lang]', els => els.map(e => e.getAttribute('lang')));
    assert.ok(langs.filter(l => l === 'de').length >= 2, 'Musterlösung mit lang="de": ' + langs.join(','));
    await ctx.close();
  });

  await step('Sprachmittlung DE→IT: deutscher Text mit lang="de" und Kopf „Text“, Antwort auf Italienisch (echtetexte)', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true });
    await reset(page, 'g-it13-sprachmittlung-s2');
    assert.equal(await page.getAttribute('.reading-card', 'lang'), 'de');
    assert.match(await page.textContent('.reading-card .eyebrow'), /^Text$/);
    assert.match(await page.textContent('.reading-card'), /Gastarbeiter/);
    assert.equal(await page.getAttribute('#listening-form textarea', 'lang'), 'it');
    assert.match(await page.textContent('#listening-form'), /non tradurre parola per parola/);
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(w <= 393, 'waagrechter Überlauf: ' + w);
    await ctx.close();
  });

  await step('Leseverstehen mit echtem Text: Richtig/Falsch mit Beleg aus dem Text (echtetexte)', async () => {
    const { ctx, page } = await fresh();
    await reset(page, 'g-ecco3-leseverstehen-m1');
    assert.match(await page.textContent('.reading-card'), /Palio di Siena/);
    assert.ok((await page.locator('#listening-form fieldset.q').count()) >= 5);
    // alles beantworten (Auswahl: jeweils die erste Option), sonst wertet „Prüfen“ nicht
    await page.$$eval('#listening-form fieldset.q', fs => fs.forEach(f => { const r = f.querySelector('input[type=radio]'); if (r) r.click(); }));
    for (const t of await page.locator('#listening-form textarea').all()) await t.fill('Risposta di prova con parole mie.');
    await page.click('#listening-form button[type="submit"]');
    await page.waitForTimeout(200);
    assert.match(await page.textContent('#listening-form'), /Nel testo: «/);
    await ctx.close();
  });

  await step('Lehrkraft-Ansicht: jedes Paket mit Quellen-Meta öffnet ohne Fehler, Sammelurheber bleibt ganz (R13-01)', async () => {
    const { ctx, page } = await fresh();
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    const ids = await page.evaluate(() => { portalAudience = 'teach'; return contentList('grammar').filter(x => (x.sources || []).some(s => s.meta)).map(x => x.id); });
    assert.ok(ids.length >= 14, 'Pakete mit Quellen-Meta: ' + ids.length);
    for (const id of ids) {
      await page.evaluate(i => openListening(i, false), id);
      await page.waitForTimeout(60);
    }
    assert.deepEqual(errs, []);
    await page.evaluate(() => openListening('g-it13-sprachmittlung-s2', false));
    await page.waitForTimeout(150);
    assert.match(await page.evaluate(() => document.body.textContent), /Autorinnen und Autoren: siehe Versionsgeschichte/);
    assert.match(await page.evaluate(() => DajeKI.apaCite({ author: 'Wikipedia-Autorinnen und -Autoren (Versionsgeschichte)', title: 'T', date: '2026-12-13', site: 'Wikipedia', url: 'https://x' }).text), /^Wikipedia-Autorinnen und -Autoren \(Versionsgeschichte\)/);
    await ctx.close();
  });

  await step('Eigener Übungstext sichtbar gekennzeichnet, ersetzter Text mit Quelle ohne Kennzeichen (Build 13 echtetexte)', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true });
    await reset(page, 'g-daje-b1b2-001');
    const h = page.locator('.reading-card .text-herkunft');
    assert.equal(await h.count(), 1);
    assert.ok(await h.isVisible(), 'Hinweis sichtbar');
    assert.match(await h.textContent(), /Übungstext \(eigener Text\)/);
    await reset(page, 'g-daje-b1b2-139');
    assert.equal(await page.locator('.reading-card .text-herkunft').count(), 0, 'echter Text ohne „eigener Text“');
    assert.match(await page.textContent('.reading-card'), /legge n\. 13 del 1989/);
    assert.match(await page.textContent('body'), /CC BY-SA 4\.0/);
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(w <= 393, 'waagrechter Überlauf: ' + w);
    await ctx.close();
  });

  await browser.close();
  server.close();
  if (problems.length) {
    console.log('Konsole/Seitenfehler:\n  ' + [...new Set(problems)].slice(0, 8).join('\n  '));
    results.push(['FAIL', 'keine Seitenfehler']);
  }
  const bad = results.filter(r => r[0] === 'FAIL').length;
  console.log(`\n${results.length - bad}/${results.length} bestanden`);
  process.exit(bad ? 1 : 0);
})();
