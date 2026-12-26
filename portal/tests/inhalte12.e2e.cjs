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
    await page.fill('#listening-form textarea', 'Hallo Jonas, die Burg liegt in Apulien bei Andria und ist achteckig gebaut. Sie hat acht Türme und sechzehn Säle auf zwei Stockwerken. Wozu sie diente, ist bis heute umstritten. Seit 1996 ist sie Welterbe. Viele Grüße!'); // B13: ab 30 % des Umfangs zählt der Text als abgegeben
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


  // ===== Build 13 · Schreiben (UEBERGABE-OPUS.md 7k-b13-schreiben) =====
  const SM = 'g-it11-sprachmittlung-m1';
  const { ctx: c13, page: p13 } = await fresh();
  const LANG = 'Hallo Jonas, die Burg liegt in Apulien bei Andria und ist achteckig gebaut. Sie hat acht Türme und sechzehn Säle auf zwei Stockwerken. Wozu sie diente, ist bis heute umstritten. Seit 1996 ist sie Welterbe. Viele Grüße!';

  await step('B13 Auftrag vor dem Text (iPhone): Auftragskarte steht über dem Lesetext, mit Umfang und Sprung zum Feld (R13-06)', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true });
    await reset(page, SM);
    const y = await page.evaluate(() => ({ a: document.querySelector('.auftrag-card')?.getBoundingClientRect().top, r: document.querySelector('.reading-card')?.getBoundingClientRect().top }));
    assert.ok(y.a != null && y.a < y.r, 'Auftrag vor Text: ' + JSON.stringify(y));
    assert.match(await page.textContent('.auftrag-card'), /100–150 Wörter/); // B29: Umfang nur noch einmal (im Auftrag bzw. am Zähler)
    assert.equal(await page.locator('.auftrag-card a[data-auftrag-q], .auftrag-card .auftrag-go').count() >= 1, true);
    await ctx.close();
  });

  await step('B13 Wortzähler und zu kurzer Text: zählt mit, 2 Wörter werden nicht gespeichert, Hinweis „Noch nicht fertig“ (R13-07/08)', async () => {
    await reset(p13, SM);
    await p13.fill('#listening-form textarea', 'Hallo Jonas');
    assert.match(await p13.textContent('[data-oa-zaehler]'), /^2 \/ 100–150 Wörter$/);
    await p13.click('#listening-form button[type="submit"]');
    await p13.waitForTimeout(150);
    assert.equal(await p13.locator('.oa-kurz').count(), 1);
    assert.match(await p13.textContent('.oa-kurz'), /Noch nicht fertig\. Dein Text hat erst 2 Wörter/);
    assert.equal(await p13.evaluate(() => !!lessonProgress().lastResult), false, 'zu kurzer Text ist nicht abgegeben');
    await p13.click('[data-oa-trotzdem]');
    await p13.waitForTimeout(150);
    assert.equal(await p13.evaluate(() => !!lessonProgress().lastResult), false);
    assert.match(await p13.textContent('.result-banner'), /Noch nicht fertig/);
    assert.equal(await p13.locator('.oa-fb .oa-loes').count(), 1, 'Lösung zum Vergleichen sichtbar');
  });

  await step('B13 Vollständiger Text: gespeichert, Abhakliste Inhalt 40 % / Sprache 60 % bleibt nach Neuladen (R13-07, UI13-09)', async () => {
    await reset(p13, SM);
    await p13.fill('#listening-form textarea', LANG);
    await p13.click('#listening-form button[type="submit"]');
    await p13.waitForTimeout(150);
    assert.equal(await p13.evaluate(() => !!lessonProgress().lastResult), true);
    const t = await p13.textContent('.oa-check');
    assert.match(t, /Inhalt und Textstruktur\s*im Abitur 40 %/);
    assert.match(t, /Sprache\s*im Abitur 60 %/);
    assert.doesNotMatch(await p13.textContent('.oa-fb'), /\*\*/);
    await p13.click('[data-oa-check] >> nth=0');
    const st = await p13.evaluate(() => JSON.parse(localStorage.getItem('daje-selbstcheck-v1') || '{}'));
    assert.equal(Object.values(st['g-it11-sprachmittlung-m1'] || {})[0]?.[0], true, JSON.stringify(st));
    await p13.evaluate(() => renderListening());
    assert.equal(await p13.locator('[data-oa-check] >> nth=0').isChecked(), true);
  });

  await step('B13 Vergleich: iPhone mit Umschalter, Laptop zwei Spalten nebeneinander (UI13-09)', async () => {
    for (const [vp, seg] of [[{ width: 393, height: 852 }, true], [{ width: 1280, height: 860 }, false]]) {
      const { ctx, page } = await fresh({ viewport: vp, touch: vp.width < 500 });
      await reset(page, SM);
      await page.fill('#listening-form textarea', LANG);
      await page.click('#listening-form button[type="submit"]');
      await page.waitForTimeout(150);
      assert.equal(await page.locator('.oa-seg').isVisible(), seg, 'Umschalter bei ' + vp.width);
      const r = await page.evaluate(() => ({ m: document.querySelector('.oa-mein').getBoundingClientRect(), l: document.querySelector('.oa-loes').getBoundingClientRect() }));
      if (seg) {
        assert.equal(r.m.height, 0, 'iPhone: zuerst nur die Lösung');
        await page.click('[data-oa-zeige="mein"]');
        assert.ok(await page.locator('.oa-mein').isVisible());
      } else assert.ok(Math.abs(r.m.top - r.l.top) < 4 && r.l.left > r.m.left, 'nebeneinander');
      await ctx.close();
    }
  });

  await step('B13 Leseverstehen: „Im Text zeigen“ markiert die Belegstelle (R13-10)', async () => {
    const id = await p13.evaluate(() => contentList('grammar').find(x => /leseverstehen/.test(x.id) && x.questions.some(q => q.evidence))?.id);
    assert.ok(id, 'Leseverstehen mit Beleg');
    await reset(p13, id);
    await p13.evaluate(() => checkListening(true));
    await p13.waitForTimeout(150);
    if (!(await p13.locator('[data-im-text]').count())) {
      await p13.evaluate(() => { const s = lessonProgress(); s.checked = true; renderListening(); });
    }
    assert.ok((await p13.locator('[data-im-text]').count()) >= 1, 'Knopf Im Text zeigen');
    await p13.click('[data-im-text] >> nth=0');
    await p13.waitForTimeout(250);
    assert.ok((await p13.locator('.reading-card mark.evid-mark').count()) >= 1, 'Markierung im Text');
  });

  await step('B13 Schreibleiste über der Tastatur (iPhone): Wortzähler, Text-Knopf, Fokus bleibt im Feld (R13-09, UI13-04)', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true });
    await reset(page, SM);
    await page.focus('#listening-form textarea');
    await page.keyboard.type('Ciao a tutti');
    await page.setViewportSize({ width: 393, height: 516 });
    await page.waitForTimeout(400);
    const bar = await page.evaluate(() => { const b = document.querySelector('.ll-bar'); return b && { cls: b.className, vis: getComputedStyle(b).display !== 'none' && !b.hidden, wc: b.querySelector('.ll-wc')?.textContent }; });
    assert.ok(bar && bar.vis && /is-schreib/.test(bar.cls), JSON.stringify(bar));
    assert.match(bar.wc, /^3 \/ 100–150 Wörter$/);
    const txt = page.locator('.ll-bar [data-ex-blatt]');
    if (await txt.count() && await txt.isVisible()) {
      await txt.click();
      await page.waitForTimeout(300);
      assert.equal(await page.evaluate(() => document.activeElement?.tagName), 'TEXTAREA', 'Fokus bleibt im Feld');
    }
    await ctx.close();
  });

  await step('B13 Lösungsblatt: Markdown gerendert, Lesetext nicht wiederholt; Aufgabenblatt: Auftrag vor dem Text (R13-03, R13-14, R13-06)', async () => {
    const r = await p13.evaluate(() => {
      portalAudience = 'teach';
      const sheets = [['g-it11-sprachmittlung-m1', 'g-it11-sprachmittlung-m2']];
      const l = wsSheetHTML(sheets, 1, { title: 'T' }), a = wsSheetHTML(sheets, 0, { title: 'T' });
      portalAudience = 'learn';
      return { stars: (l.match(/\*\*/g) || []).length, lr: (l.match(/hb-reading/g) || []).length, ref: (l.match(/hb-textref/g) || []).length, ar: (a.match(/hb-reading/g) || []).length, order: a.indexOf('hb-auftrag') > -1 && a.indexOf('hb-auftrag') < a.indexOf('hb-reading') };
    });
    assert.deepEqual(r, { stars: 0, lr: 0, ref: 2, ar: 2, order: true });
  });

  await step('B13 Klasse 12: Startseite mit Karte Abitur-Training, Grammatik zeigt Sprachmittlung/Leseverstehen zuerst (R13-11)', async () => {
    const { ctx, page } = await fresh({ storage: { 'daje-jahrgang-v1': JSON.stringify({ klasse: 12 }) } });
    await page.evaluate(() => nav('start'));
    await page.waitForTimeout(200);
    assert.equal(await page.locator('.abi-karte').count(), 1);
    assert.match(await page.textContent('.abi-karte'), /Klasse 12.*Abitur-Training.*Sprachmittlung.*Leseverstehen/s);
    await page.evaluate(() => { GR_STATE.topic = null; GR_STATE.band = 5; GR_STATE.query = ''; nav('grammatik'); });
    await page.waitForTimeout(200);
    // Build 16: dazu Schreiben (Teil B) und Kolloquium (Kl. 12/13 zusammen)
    assert.equal(await page.evaluate(() => document.querySelector('.gr-unit .sec-head h2')?.textContent.replace(/\u00a0/g, ' ')), 'Abitur-Training: Sprachmittlung · Schreiben (Teil B) · Leseverstehen · Kolloquium');
    await ctx.close();
    const { ctx: c2, page: p2 } = await fresh({ storage: { 'daje-jahrgang-v1': JSON.stringify({ klasse: 8 }) } });
    await p2.evaluate(() => nav('start'));
    await p2.waitForTimeout(200);
    assert.equal(await p2.locator('.abi-karte').count(), 0, 'Klasse 8: keine Abitur-Karte');
    await c2.close();
  });

  await step('B16 Klasse 13: Karte nennt Teil B und Kolloquium ehrlich, kein „Hörverstehen für dich“ (F16-01/F16-06)', async () => {
    const { ctx, page } = await fresh({ storage: { 'daje-jahrgang-v1': JSON.stringify({ klasse: 13 }) } });
    await page.evaluate(() => nav('start'));
    await page.waitForTimeout(200);
    const t = await page.textContent('.abi-karte');
    // Build 24 (S23-07): statt „noch im Aufbau“ ehrlich die zwei B2-Weblink-Pakete (noch nicht am Audio geprüft) mit Kachel
    assert.match(t, /Klasse 13.*Abitur-Training.*Hörverstehen: 2 Hörtexte als Weblink \(noch nicht am Audio geprüft\)\./s);
    assert.deepEqual(await page.$$eval('.abi-weg b', b => b.map(x => x.textContent.replace(/\u00a0/g, ' '))), ['Sprachmittlung', 'Schreiben (Teil B)', 'Leseverstehen', 'Kolloquium', 'Hörverstehen']);
    assert.doesNotMatch(await page.textContent('main'), /Hörverstehen für dich/);
    await page.click('.abi-weg:nth-child(2)');
    await page.waitForTimeout(200);
    assert.match(await page.textContent('main'), /Teil B: comprensione, analisi, produzione/);
    await ctx.close();
  });

  await step('B16 Teil B: B.2-Checkliste trennt Inhalt (auch Stil des Textes) und Sprache mit 40/60; Kl. 13 Sprachmittlung mit Richtwert ⅓ (F16-07/F16-16)', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true });
    await reset(page, 'g-it12-scrittura-s2');
    assert.match(await page.textContent('.reading-card'), /Malpelo si chiamava così/);
    // iPhone zeigt eine Aufgabe nach der anderen: Antworten direkt eintragen (wie in den Lösungsblatt-Tests)
    await page.$$eval('#listening-form textarea', ts => ts.forEach(t => { t.value = 'Il narratore presenta Malpelo con gli occhi della gente della cava, piena di pregiudizi.'; t.dispatchEvent(new Event('input', { bubbles: true })); }));
    await page.evaluate(() => document.querySelector('#listening-form').requestSubmit());
    await page.waitForTimeout(250);
    const g = await page.$$eval('#q-q2 .oa-grp-h', h => h.map(x => x.textContent));
    assert.ok(g.length === 2 && /40 %/.test(g[0]) && /60 %/.test(g[1]), JSON.stringify(g));
    assert.match(await page.locator('#q-q2 .oa-grp').first().textContent(), /Lingua e stile del testo|Sprache und Stil des Textes/);
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(w <= 393, 'waagrechter Überlauf: ' + w);
    await reset(page, 'g-it13-sprachmittlung-s3');
    assert.match(await page.textContent('.auftrag-card'), /Richtwert \(etwa ein Drittel des Textes\): 120–180 Wörter/);
    await ctx.close();
  });

  await step('B13 Lehrkraft/Beamer: Musterlösung direkt unter dem Auftrag, Hinweis „noch nicht fachlich geprüft“ (R13-12/13)', async () => {
    const { ctx, page } = await fresh();
    await page.evaluate(id => { portalAudience = 'teach'; document.documentElement.dataset.audience = 'teach'; openListening(id, false); }, SM);
    await page.waitForTimeout(200);
    await page.evaluate(() => document.querySelector('[data-portal="toggle-key"]')?.click());
    await page.waitForTimeout(200);
    const r = await page.evaluate(() => { const k = document.querySelector('.q-key.oa-key'); const o = document.querySelector('#listening-form .oa-schreib'); return { k: !!k, before: !!(k && o && (k.compareDocumentPosition(o) & Node.DOCUMENT_POSITION_FOLLOWING)), d: document.querySelector('.draftbar')?.textContent || '' }; });
    assert.ok(r.k && r.before, JSON.stringify(r));
    assert.match(r.d, /noch nicht fachlich geprüft/);
    await ctx.close();
  });

  await step('B13 Quellenseite: echte Texte mit Lizenz, eigene Übungstexte offen benannt (R13-18)', async () => {
    await p13.evaluate(() => nav('quellen'));
    await p13.waitForTimeout(200);
    const t = await p13.evaluate(() => document.body.textContent);
    assert.match(t, /Wikipedia \(Lizenz CC BY-SA 4\.0\)/);
    assert.match(t, /cultura\.gov\.it.*CC BY 3\.0/s);
    assert.match(t, /als eigener Text gekennzeichnet/);
  });
  await c13.close();

  /* ---------- Build 24 · Schüler-UI (Runde 23, UEBERGABE-OPUS.md 7k-b24-schueler) ---------- */
  const kl = k => ({ storage: { 'daje-jahrgang-v1': JSON.stringify({ klasse: k }) } });
  await step('B24 S23-02: Hörliste nach Klasse – Kl. 8 A1/A2 zuerst, Kl. 10 B1 zuerst, Kl. 13 B2 zuerst; Weblink-Karten mit ↗ statt ▶', async () => {
    for (const [k, erst] of [[8, /^A[12]$/], [10, /^B1$/], [13, /^B2$/]]) {
      const { ctx, page } = await fresh(kl(k));
      await page.evaluate(() => nav('hoeren'));
      await page.waitForTimeout(200);
      const r = await page.$$eval('#catalog-grid .lcard', cs => cs.map(c => ({ lv: c.querySelector('.lcard-chips .lvl')?.textContent.trim(), ext: !!c.querySelector('.lcard-play.is-extern'), id: c.querySelector('[data-lesson]').dataset.lesson })));
      // Seit „Build 24 · Lehrkraft“ sehen Lernende nur die freigegebenen Hörpakete; die Reihenfolge gilt auf dieser Liste.
      const sichtbar = await page.evaluate(() => contentList('listening').length);
      assert.ok(r.length === sichtbar && r.length >= 2, 'Karten ' + r.length + ' / ' + sichtbar);
      const rang = await page.evaluate(ids => ids.map(id => hoerZielRang(findTask(id))), r.map(c => c.id));
      assert.ok(rang.every((v, i) => !i || v >= rang[i - 1]), 'Kl. ' + k + ': nach Ziel-Niveau sortiert ' + JSON.stringify(rang));
      const da = await page.evaluate(() => contentList('listening').map(x => x.level));
      if (da.some(l => erst.test(l))) assert.match(r[0].lv, erst, 'Kl. ' + k + ': erste Karte ' + JSON.stringify(r[0]));
      const link = await page.evaluate(() => contentList('listening').filter(x => x.media?.type === 'link').map(x => x.id));
      assert.deepEqual(r.filter(c => c.ext).map(c => c.id).sort(), link.slice().sort(), 'genau die Weblink-Pakete tragen ↗');
      assert.equal(await page.$eval('.lcard-play.is-extern', e => e.textContent), '↗');
      await ctx.close();
    }
  });

  await step('B24 S23-07: Abitur-Karte Kl. 13 → Kachel „Hörverstehen“ öffnet die B2-Hörliste; Kl. 10 schlägt B1-Weblinks statt A2-Videos vor', async () => {
    const { ctx, page } = await fresh(kl(13));
    await page.evaluate(() => nav('start'));
    await page.waitForTimeout(200);
    await page.evaluate(() => document.querySelector('[data-abi-hoeren]').click());
    await page.waitForTimeout(200);
    const lv = await page.evaluate(() => [...document.querySelectorAll('#catalog-grid .lcard h3 [data-lesson]')].map(b => findTask(b.dataset.lesson).level));
    assert.ok(lv.length === 2 && lv.every(l => l === 'B2'), JSON.stringify(lv));
    await ctx.close();
    const k10 = await fresh(kl(10));
    await k10.page.evaluate(() => nav('start'));
    await k10.page.waitForTimeout(200);
    const rail = await k10.page.evaluate(() => [...document.querySelectorAll('.rail .lcard h3 [data-lesson]')].map(b => findTask(b.dataset.lesson).level));
    assert.ok(rail.length && rail.every(l => l === 'B1'), JSON.stringify(rail));
    await k10.ctx.close();
  });

  await step('B24 S23-04/S23-15: Kl. 8 Grammatik – Sprungmarke „Weitere Lehrplanthemen (3)“ führt zum Abschnitt; keine Oberzeile, die nur die Überschrift wiederholt', async () => {
    const { ctx, page } = await fresh({ ...kl(8), viewport: { width: 393, height: 852 }, touch: true });
    await page.evaluate(() => nav('grammatik'));
    await page.waitForTimeout(200);
    assert.equal(await page.textContent('.gr-sprung a'), 'Weitere Lehrplanthemen (3)');
    await page.tap('.gr-sprung a');
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => ({ top: document.getElementById('gr-extra-lp').getBoundingClientRect().top, fokus: document.activeElement.id, url: location.hash }));
    assert.ok(r.top >= 0 && r.top < 200, JSON.stringify(r));
    assert.equal(r.fokus, 'gr-extra-lp');
    const doppelt = await page.evaluate(() => [...document.querySelectorAll('.gr-unit')].flatMap(u => [...u.querySelectorAll('.gr-sec')].filter(s => s.textContent.trim().toLowerCase() === u.querySelector('h2').textContent.trim().toLowerCase()).map(s => s.textContent)));
    assert.deepEqual(doppelt, []);
    await ctx.close();
  });

  await step('B24 S23-04: „Als Nächstes“ – nach einem geschafften Kern jeden dritten Tag ein Lehrplanthema vorne, sonst nicht', async () => {
    const { ctx, page } = await fresh(kl(8));
    const tage = ['2026-03-01', '2026-03-02', '2026-03-03'].map(d => [d, Math.floor(Date.parse(d) / 864e5) % 3]);
    const ja = tage.find(t => t[1] === 0)[0], nein = tage.find(t => t[1] !== 0)[0];
    const erst = async d => {
      await page.clock.setFixedTime(new Date(d + 'T10:00:00'));
      return page.evaluate(() => { const x = nextGrammar(3)[0]; return grTopics().find(t => t.items.includes(x))?.unit || ''; });
    };
    assert.doesNotMatch(await erst(ja), /^Extra · Lehrplanthemen/, 'ohne geschafften Kern kein Lehrplanthema vorne');
    await page.evaluate(() => {
      const t = grTopics().find(t => t.band === 1 && !/^Extra/.test(t.unit));
      for (const x of grKern(t)) portalProfile().listening[x.id] = { answers: {}, checked: true, lastResult: { correct: 1, total: 1, at: new Date().toISOString() } };
    });
    assert.match(await erst(ja), /^Extra · Lehrplanthemen/);
    assert.doesNotMatch(await erst(nein), /^Extra · Lehrplanthemen/);
    await ctx.close();
  });

  await step('B24 S23-06: Suche findet Kolloquium, Colloquio (Titel zuerst), Redemittel, Mediazione, Themenwortschatz, Abitur Teil A/B und einzelne Übungen', async () => {
    const { ctx, page } = await fresh(kl(13));
    const such = q => page.evaluate(q => { dajeSuche.open(q); return [...document.querySelectorAll('.su-group')].map(g => [g.querySelector('h2').textContent, [...g.querySelectorAll('.su-item b')].map(b => b.textContent)]); }, q);
    const erste = (r, g) => (r.find(x => x[0] === g) || [, []])[1];
    assert.equal(erste(await such('Kolloquium'), 'Grammatik')[0], 'Colloquio: preparare la relazione breve');
    assert.equal(erste(await such('Colloquio'), 'Grammatik')[0], 'Colloquio: preparare la relazione breve');
    assert.ok(erste(await such('Redemittel'), 'Wortschatz').filter(t => /^Redemittel · /.test(t)).length >= 4);
    assert.ok(erste(await such('Themenwortschatz'), 'Wortschatz').filter(t => /^Themenwortschatz · /.test(t)).length === 3);
    assert.match(erste(await such('Mediazione'), 'Grammatik')[0] || '', /Sprachmittlung/);
    assert.deepEqual(erste(await such('Abitur Teil A'), 'Hörverstehen').length, 2);
    assert.match(erste(await such('Abitur Teil B'), 'Grammatik')[0] || '', /^Teil B/);
    assert.ok(erste(await such('Malpelo'), 'Übungen').some(t => /Malpelo/.test(t)));
    await page.click('.su-group:has(h2:text("Übungen")) .su-item');
    await page.waitForTimeout(200);
    assert.match(await page.textContent('.lesson-head h1'), /Malpelo/);
    await ctx.close();
  });

  await step('B24 S23-16/S23-14/S23-24: Themenseite verlinkt Themenwortschatz/Redemittel; Fortschritt „abgegeben“ statt „0 / 0“, alte Wortlisten ab Kl. 11 eingeklappt', async () => {
    const { ctx, page } = await fresh(kl(13));
    await page.evaluate(() => grGo('it13-kolloquium'));
    await page.waitForTimeout(200);
    assert.deepEqual(await page.$$eval('.gr-woerter [data-vocab-set]', b => b.map(x => x.dataset.vocabSet)), ['it-redemittel-referat', 'it-redemittel-grafico']);
    await page.evaluate(() => { portalProfile().listening['g-it13-kolloquium-m1'] = { answers: { q1: 'x' }, checked: true, lastResult: { correct: 0, total: 0, at: new Date().toISOString() } }; persistPortal(); nav('fortschritt'); });
    await page.waitForTimeout(200);
    const zeile = await page.evaluate(() => [...document.querySelectorAll('.listening-results > div')].find(d => d.querySelector('[data-lesson="g-it13-kolloquium-m1"]'))?.querySelector('span').textContent);
    assert.equal(zeile, 'abgegeben');
    assert.equal(await page.locator('.chapter-progress details.cp-fold:not([open]) .chapter-progress-grid').count(), 1);
    await ctx.close();
    const k8 = await fresh(kl(8));
    await k8.page.evaluate(() => nav('fortschritt'));
    await k8.page.waitForTimeout(200);
    assert.equal(await k8.page.locator('.cp-fold').count(), 0, 'Kl. 8: Wortlisten offen');
    await k8.ctx.close();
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
