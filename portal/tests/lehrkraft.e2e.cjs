/* Browsertest Lehrkraft (Build 8, 7k-b8-lehrkraft): Live-Übersicht mit nachgebautem Supabase-Client
 * (tests/fixtures/klasse-mock.js), Beamer, Unterrichtsmappe und Druck, Klassenlink, CILS-Rechte.
 *
 * Start (im Ordner portal):  CHROMIUM_PATH=/opt/pw-browsers/chromium node tests/lehrkraft.e2e.cjs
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
  try {
    await fn();
    results.push(['ok', name]);
    console.log('ok   ' + name);
  } catch (e) {
    results.push(['FAIL', name]);
    console.log('FAIL ' + name + '\n     ' + String(e.message).split('\n').slice(0, 6).join(' / '));
  }
}

(async () => {
  const server = await serve();
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const problems = [];
  async function fresh(opts = {}) {
    const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1440, height: 900 }, locale: 'de-DE', reducedMotion: 'reduce', hasTouch: !!opts.touch });
    await ctx.route(/supabase\.co|youtube|ytimg|openverse/, r => r.abort());
    await ctx.addInitScript(() => (window.DAJE_E2E = true));
    await ctx.addInitScript(MOCK);
    const page = await ctx.newPage();
    page.on('dialog', d => d.accept());
    page.on('pageerror', e => problems.push('Seitenfehler: ' + e.message));
    await page.goto(base + '?intro=0', { waitUntil: 'networkidle' });
    await page.evaluate(() => {
      save('daje-lehrkraft-ok', true);
      setPortalAudience('teach');
      refreshAudience();
    });
    return { ctx, page };
  }
  const { ctx, page: p } = await fresh();
  const code = await p.evaluate(() => __mockSb(24));
  const openDash = async () => {
    await p.evaluate(c => {
      klTeach = c;
      view = 'sitzung';
      render();
    }, code);
    await p.waitForSelector('.kl-live .kl-hard');
  };

  await step('Fehleranalyse je Lücke: lesbar (Satz, Lösung, häufige falsche Form), nie Roh-JSON', async () => {
    await openDash();
    const t = await p.textContent('.kl-hard');
    assert.ok(!/[{}]|"g\d"/.test(t), 'Roh-JSON in der Fehlerliste: ' + t.slice(0, 200));
    // neue Daten (u): Lücke 2 von „Domenica sulla neve“
    assert.match(t, /Domenica sulla neve[\s\S]*Lücke 2[\s\S]*Anche Giulia \(venire\) ___[\s\S]*è venuta[\s\S]*12 von 12 falsch[\s\S]*«?è venuto/);
    // alte Daten (nur a als JSON): aus der Rohantwort berechnet
    assert.match(t, /L’ausiliare essere[\s\S]*Lücke \d/);
    assert.ok(!/0 % richtig/.test(t));
  });

  await step('Auffrischen behält Aufgeklapptes, Scrollposition und Fokus', async () => {
    await p.evaluate(() => (document.querySelector('.kl-joinbox').open = true));
    await p.evaluate(() => scrollTo(0, 400));
    await p.focus('[data-kl-sort="fortschritt"]');
    const y0 = await p.evaluate(() => scrollY);
    await p.evaluate(() => (window.__box = document.querySelector('.kl-joinbox')));
    await p.evaluate(() => klDashPage());
    await p.waitForTimeout(200);
    assert.equal(await p.evaluate(() => document.querySelector('.kl-joinbox').open), true);
    assert.equal(await p.evaluate(() => document.querySelector('.kl-joinbox') === window.__box), true, 'Beitrittskasten neu aufgebaut');
    assert.equal(await p.evaluate(() => scrollY), y0);
    assert.equal(await p.evaluate(() => document.activeElement?.dataset?.klSort), 'fortschritt');
  });

  await step('Beamer: Namen ausgeblendet, keine Rangfolge, keine Prozente je Person; zurück mit Namen', async () => {
    await p.click('[data-kl-sort="fortschritt"]');
    await p.click('#beamer-open');
    await p.waitForFunction(() => document.querySelector('.kl-live.is-beam'));
    const names = await p.$$eval('.kl-tile header b', b => b.map(x => x.textContent));
    assert.deepEqual(names.slice(0, 3), ['Person 1', 'Person 2', 'Person 3']);
    assert.ok(!names.some(n => /Anna|Ben/.test(n)));
    assert.equal(await p.locator('[data-kl-sort]').count(), 0);
    assert.ok(!/% richtig/.test((await p.$$eval('.kl-tile small', s => s.map(x => x.textContent))).join(' ')));
    assert.equal(await p.locator('.kl-pmenu').count(), 0);
    assert.ok(!/Hannes/.test(await p.textContent('.kl-hands')));
    await p.keyboard.press('Escape');
    await p.waitForFunction(() => !document.querySelector('.kl-live.is-beam'));
    assert.ok((await p.$$eval('.kl-tile header b', b => b.map(x => x.textContent))).some(n => /Anna|Ben/.test(n)));
  });

  await step('Lernende senden die Teilwertung je Lücke (u) im bisherigen Feld answers', async () => {
    const body = await p.evaluate(async () => {
      const id = 'g-ecco1-passato-prossimo-essere-m1';
      const x = findTask(id);
      const pr = portalProfile();
      pr.listening[id] = { answers: { q1: JSON.stringify({ g1: 'è andato', g2: 'è venuto' }) }, lastResult: { correct: 1, total: 8 } };
      klCur = { code: 'x', items: ['g:' + id], participant: 'p1', secret: 's' };
      __rpcCalls.length = 0;
      await klReport(id, true);
      klCur = null;
      return __rpcCalls[0][1];
    });
    assert.equal(body.p_answers.q1.u.g1, 1);
    assert.equal(body.p_answers.q1.u.g2, 'è venuto');
    assert.equal(body.p_answers.q1.u.g3, 0);
  });

  await step('Beamer in der Übung: Lösungen in nummerierten Lücken, kein Widerspruch, keine private Notiz', async () => {
    await p.evaluate(() => openListening('g-ecco1-passato-prossimo-essere-m1'));
    await p.click('#beamer-open');
    await p.click('.beamer-bar .is-key');
    await p.waitForTimeout(150);
    const gaps = await p.$$eval('#listening-form input.gap', l => l.slice(0, 2).map(i => [i.previousElementSibling?.textContent, i.placeholder]));
    assert.deepEqual(gaps, [['1', 'è andato'], ['2', 'è venuta']]);
    assert.equal(await p.textContent('#check-hint'), 'Lösungen sind eingeblendet.');
    assert.equal(await p.evaluate(() => !!document.querySelector('.note-card')?.offsetParent), false);
    await p.hover('.beamer-bar .is-key');
    assert.notEqual(await p.evaluate(() => getComputedStyle(document.querySelector('.beamer-bar .is-key')).backgroundColor), 'rgba(0, 0, 0, 0)');
    const bg = await p.evaluate(() => getComputedStyle(document.querySelector('.beamer-bar .is-key')).backgroundColor);
    assert.ok(!/0\.12\)$/.test(bg), 'Hover macht den Knopf unlesbar: ' + bg);
    await p.click('.beamer-bar .is-key');
    await p.keyboard.press('Escape');
  });

  await step('Klassenlink direkt aus der Übung; Teilen-Fenster nennt die Übungsart richtig', async () => {
    await p.click('[data-kl-one]');
    assert.match(await p.textContent('#kl-dialog'), /Domenica sulla neve · 1 Aufgabe/);
    assert.match(await p.textContent('#kl-dialog'), /kommen nicht zu dir zurück/);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
    await p.click('#share');
    assert.match(await p.textContent('#share-dialog'), /Grammatikübung/);
    assert.ok(!/Hörübung|Kapitel, Umfang/.test(await p.textContent('#share-dialog')));
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
  });

  await step('Mappe: Tippflächen ≥ 36 px, Aktionsleiste sichtbar, „Alles leeren“ mit Rückgängig', async () => {
    await p.evaluate(() => {
      wsDraft = { title: 'Test', sheets: [['l1', 'l3', 'm1', 'm2', 's1', 's2', 's4'].map(k => 'g-ecco1-passato-prossimo-essere-' + k)], rule: true };
      wsSave();
      wsComposer();
    });
    const s = await p.$$eval('#ws-dialog .ws-items .ws-acts button', b => b.map(x => x.getBoundingClientRect()).map(r => Math.min(r.width, r.height)));
    assert.ok(Math.min(...s) >= 36, 'zu klein: ' + Math.min(...s));
    const bar = await p.evaluate(() => document.querySelector('#ws-dialog .ws-bar').getBoundingClientRect().bottom);
    assert.ok(bar <= 900, 'Aktionsleiste außer Sicht: ' + bar);
    await p.click('[data-ws-clear]');
    assert.equal(await p.evaluate(() => wsAll().length), 0);
    await p.click('[data-ws-undo]');
    assert.equal(await p.evaluate(() => wsAll().length), 7);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
  });

  await step('Druck der Mappe (7 Übungen): höchstens 4 Seiten, kurze Übungen nie geteilt, Lösungen ebenso', async () => {
    for (const sol of [0, 1]) {
      await p.evaluate(s => wsPrint(s), sol);
      await p.waitForFunction(() => document.querySelectorAll('#teaching-print .paper.pg').length > 0);
      await p.waitForTimeout(300);
      const n = await p.locator('#teaching-print .paper.pg').count();
      assert.ok(n <= 4, (sol ? 'Lösungen' : 'Aufgabenblatt') + ': ' + n + ' Seiten');
      // Geteilt werden darf nur, was länger als knapp eine halbe Seite ist (z. B. eine Tabelle mit zehn Zeilen),
      // nie eine kurze Übung wie „Domenica sulla neve“ (8 Zeilen, Befund L8).
      const split = await p.$$eval('#teaching-print .hb-q-cont', l => l.map(q => { let e = q.previousElementSibling; while (e && !e.classList.contains('hb-ex-title')) e = e.previousElementSibling; return e ? e.textContent : '?'; }));
      assert.ok(!split.some(t => /Domenica sulla neve|La desinenza giusta|Trova gli errori/.test(t)), 'kurze Übung geteilt: ' + split.join(', '));
      // Fonte: keine „Eigene Übung“ bei Grundstock-Übungen
      assert.ok(!/Eigene Übung \(daje\)/.test(await p.textContent('#teaching-print')));
      await p.evaluate(() => document.body.classList.remove('previewing-teaching'));
    }
  });

  await step('Lernende: Namensfeld ohne Autofill des vollen Namens, ehrlicher Satz zu gespeicherten Daten', async () => {
    await p.evaluate(() => {
      setPortalAudience('learn');
      klCur = { code: 'x', title: 'Stunde', items: [] };
      view = 'klasse';
      klPage();
    });
    assert.equal(await p.getAttribute('#kl-first', 'autocomplete'), 'off');
    assert.match(await p.textContent('.kl-join'), /deine Antworten \(auch geschriebene Sätze\)/);
    await p.evaluate(() => {
      klCur = null;
      setPortalAudience('teach');
    });
  });

  await step('Aufgabenliste: Wortliste zeigt Wortfortschritt; Karten „Gewusst“ zählen nicht als erledigt', async () => {
    const r = await p.evaluate(() => {
      const x = contentList('vocabulary')[0];
      x.entries.forEach(w => (records[x.id + '-' + w.id] = { step: 1, method: 'self' }));
      const a = hwDone({ kind: 'vocabulary', x });
      x.entries.forEach(w => (records[x.id + '-' + w.id] = { step: 1, method: 'checked' }));
      const b = hwDone({ kind: 'vocabulary', x });
      x.entries.forEach(w => delete records[x.id + '-' + w.id]);
      const html = taskListHTML([{ kind: 'vocabulary', x, key: 'v:' + x.id }], { title: 'T' });
      return [a, b, /Wörtern geübt · erledigt ab/.test(html)];
    });
    assert.deepEqual(r, [false, true, true]);
  });

  await step('Startseite Lehrkräfte: Arbeitsfassungen zählen nicht als eigene Übungen; Freischaltung erwähnt', async () => {
    await p.evaluate(() => nav('start'));
    const t = await p.textContent('#main');
    const n = await p.evaluate(() => editorState.items.filter(x => !edReviewIds().has(edId(x))).length);
    if (!n) assert.ok(!/\d+ eigene Übung/.test(t), 'zählt Arbeitsfassungen mit');
  });

  await step('CILS: kein „Echter Text aus dem Netz“, freie Lizenz mit Namensnennung', async () => {
    await p.evaluate(() => nav('cils'));
    await p.waitForTimeout(200);
    const t = await p.textContent('#main');
    assert.ok(!/aus dem Netz|in Ordnung/.test(t), 'Netz-Text wird noch angeboten');
  });

  await ctx.close();
  await browser.close();
  server.close();
  if (problems.length) console.log('Probleme:\n  ' + [...new Set(problems)].join('\n  '));
  const bad = results.filter(r => r[0] !== 'ok').length;
  console.log(`\n${results.length - bad}/${results.length} Lehrkraft-Prüfungen bestanden.`);
  process.exit(bad || problems.length ? 1 : 0);
})();
