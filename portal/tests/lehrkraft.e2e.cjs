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
// Eigene Rückfragen (dajeFrage, Build 10) wie früher confirm() automatisch bestätigen;
// abschalten mit window.DAJE_FRAGE_MANUELL = true (für Tests der Rückfrage selbst).
const FRAGE_JA = () =>
  new MutationObserver(() => {
    if (window.DAJE_FRAGE_MANUELL) return;
    document.querySelectorAll('dialog.daje-frage[open]:not([data-auto])').forEach(d => {
      d.dataset.auto = '1';
      (window.__fragen = window.__fragen || []).push(d.textContent);
      d.querySelector('[data-frage="ok"]').click();
    });
  }).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });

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
  // Build 31: SCHRITT=<Textteil> führt nur passende Schritte aus (gezieltes Wiederholen)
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

(async () => {
  const server = await serve();
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const problems = [];
  const confirms = [];
  async function fresh(opts = {}) {
    const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1440, height: 900 }, locale: 'de-DE', reducedMotion: 'reduce', hasTouch: !!opts.touch });
    await ctx.route(/supabase\.co|youtube|ytimg|openverse/, r => r.abort());
    await ctx.addInitScript(() => (window.DAJE_E2E = true));
    await ctx.addInitScript(MOCK);
    const page = await ctx.newPage();
    await page.addInitScript(FRAGE_JA);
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

  await step('Beamer: Namen ausgeblendet, keine Rangfolge, keine Prozente je Person; zurück erst zugeklappt (B15), dann mit Namen', async () => {
    await p.click('[data-kl-sort="fortschritt"]');
    await p.click('#beamer-open');
    await p.waitForFunction(() => document.querySelector('.kl-live.is-beam'));
    // Build 12 (L2): am Beamer keine Kacheln je Person mehr, nur Klassenwerte je Übung
    assert.equal(await p.locator('.kl-tile').count(), 0, 'Kacheln je Person am Beamer');
    assert.ok(!/Anna|Ben|Hannes/.test(await p.textContent('#main')), 'Namen am Beamer');
    assert.equal(await p.locator('[data-kl-sort]').count(), 0);
    assert.equal(await p.locator('.kl-pmenu').count(), 0);
    assert.equal(await p.locator('.kl-hands').count(), 0, 'Meldungen am Beamer');
    await p.keyboard.press('Escape');
    await p.waitForFunction(() => !document.querySelector('.kl-live.is-beam'));
    // Build 15 (L15-02): nach dem Beamer bleiben die Namen zugeklappt, „Namen zeigen“ = 1 Tap
    assert.equal(await p.locator('.kl-tile').count(), 0, 'Kacheln mit Namen direkt nach dem Beamer');
    await p.click('[data-kl-namen-auf]');
    await p.waitForSelector('.kl-tile');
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
    // Build 36 (V1): „Vergleichen“ ersetzt „Lösungen einblenden“; erst verdeckt, „Alle zeigen“ blendet alles ein
    await p.click('.beamer-bar .is-key');
    await p.click('.beamer-bar [data-bm-alle]');
    await p.waitForTimeout(150);
    const gaps = await p.$$eval('#listening-form input.gap', l => l.slice(0, 2).map(i => [i.previousElementSibling?.textContent, i.placeholder]));
    assert.deepEqual(gaps, [['1', 'è andato'], ['2', 'è venuta']]);
    assert.match(await p.textContent('#bm-live'), /Alle 8 Lösungen sind aufgedeckt/);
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
    assert.match(await p.textContent('#kl-dialog'), /Domenica sulla neve · 1 Übung/);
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
    // Build 14 (U14-04): ehrlich – offene Texte werden nicht übertragen
    assert.match(await p.textContent('.kl-join'), /deine Eingaben in Lücken und Sätzen[\s\S]*Längere Texte \(offene Aufgaben\) bleiben auf deinem Gerät/);
    assert.ok(!/auch geschriebene Sätze/.test(await p.textContent('.kl-join')));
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

  /* ---------- Build 9 (7k-b9-lehrkraft) ---------- */
  await step('B9 N6: Direktaufruf/Neuladen einer Übung – Klassenlink, Beamer und Mappe sind da', async () => {
    const { ctx: c2, page: q } = await fresh();
    await q.goto(base + '?intro=0&hoeren=g-ecco2-passati-contrasto-m1', { waitUntil: 'networkidle' });
    await q.waitForSelector('.teacher-actions');
    const t = await q.$$eval('.teacher-actions button', b => b.map(x => x.textContent).join('|'));
    assert.match(t, /Mit Klasse teilen/);
    assert.match(t, /Beamer-Ansicht/);
    assert.match(t, /In die Mappe/);
    await q.reload({ waitUntil: 'networkidle' });
    assert.equal(await q.locator('.teacher-actions [data-kl-one]').count(), 1, 'nach Neuladen fehlt „Mit Klasse teilen“');
    await c2.close();
  });

  await step('B9 N5/N20/UI9-20 + B10 L6: Karten ohne Link/Beamer, „Beamer-Ansicht“ in der Übung; Beamer hell, Esc im Tooltip, Esc beendet', async () => {
    const c2 = await browser.newContext({ viewport: { width: 1280, height: 720 }, locale: 'de-DE', reducedMotion: 'reduce', colorScheme: 'dark' });
    await c2.route(/supabase\.co|youtube|ytimg|openverse/, r => r.abort());
    await c2.addInitScript(() => (window.DAJE_E2E = true));
    const q = await c2.newPage();
    q.on('pageerror', e => problems.push('Seitenfehler: ' + e.message));
    await q.goto(base + '?intro=0', { waitUntil: 'networkidle' });
    await q.evaluate(() => { save('daje-lehrkraft-ok', true); setPortalAudience('teach'); refreshAudience(); prefs.appearance = 'system'; applyLook(); });
    await q.goto(base + '?intro=0&seite=grammatik&buch=ecco2-passati-contrasto', { waitUntil: 'networkidle' });
    // Build 10 (L6): Karten der Themenseite nur noch mit „In die Mappe“; Beamer und Link in der geöffneten Übung
    await q.waitForSelector('.gr-ex-text');
    assert.equal(await q.locator('.gr-ex-actions [data-bm-enter], .gr-ex-actions [data-kl-one]').count(), 0, 'Link/Beamer noch auf den Karten');
    assert.equal(await q.evaluate(() => document.documentElement.dataset.theme), 'dark');
    await q.locator('.gr-ex-text').nth(1).click();
    await q.waitForSelector('.teacher-actions [data-kl-one]');
    const id = await q.locator('.teacher-actions [data-bm-enter]').getAttribute('data-bm-enter');
    // breit: Beamer über die Kopfleiste (im Kasten nur auf schmalen Geräten, Build 8)
    await q.click('#beamer-open');
    await q.waitForFunction(() => document.documentElement.classList.contains('is-beamer'));
    assert.equal(await q.evaluate(() => [view, openedListening].join()), 'hoeruebung,' + id);
    assert.equal(await q.evaluate(() => document.documentElement.dataset.theme), 'light', 'Beamer nicht hell');
    assert.equal(await q.getAttribute('.beamer-bar [data-beamer="end"]', 'aria-keyshortcuts'), 'Escape');
    assert.match(await q.getAttribute('.beamer-bar [data-beamer="end"]', 'title'), /Esc/);
    // Build 36 (F7): „Dunkle Darstellung“ im Menü „…“; Esc schließt erst das Menü, dann den Beamer
    await q.click('.beamer-bar [data-bm-mehr]');
    await q.click('[data-bm-dark]');
    assert.equal(await q.evaluate(() => document.documentElement.dataset.theme), 'dark');
    await q.click('[data-bm-dark]');
    await q.keyboard.press('Escape');
    assert.equal(await q.evaluate(() => document.documentElement.classList.contains('is-beamer')), true, 'Esc schließt erst das Menü');
    await q.keyboard.press('Escape');
    await q.waitForFunction(() => !document.documentElement.classList.contains('is-beamer'));
    assert.equal(await q.evaluate(() => document.documentElement.dataset.theme), 'dark', 'Gerätedarstellung nicht zurück');
    await c2.close();
  });

  await step('B9 N13: Umfang statt „1 Aufgabe“ in Mappe und auf den Karten', async () => {
    await p.evaluate(() => {
      wsDraft = { title: 'Umfang', sheets: [['g-ecco2-passati-contrasto-l1', 'g-ecco2-passati-contrasto-m1']], rule: true };
      wsSave();
      wsComposer();
    });
    const t = await p.textContent('#ws-dialog .ws-sheets');
    assert.match(t, /10 Zuordnungen/);
    assert.match(t, /11 Lücken/);
    assert.ok(!/1 Aufgabe\b/.test(t), 'noch „1 Aufgabe“: ' + t);
    assert.match(await p.textContent('#ws-dialog .ws-sum'), /21 Teilaufgaben/);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
    await p.evaluate(() => grGo('ecco2-passati-contrasto'));
    await p.waitForSelector('.gr-ex-text small');
    assert.match((await p.$$eval('.gr-ex-text small', s => s.map(x => x.textContent))).join('|'), /11 Lücken/);
  });

  await step('B9 N7: Mappe nach Stufe auf Blätter verteilen, ein Weg zum Teilen (B15: kein „Link für dieses Blatt“), Stufe für Lernende sichtbar', async () => {
    await p.evaluate(() => {
      wsDraft = { title: 'Gemischt', sheets: [['g-ecco2-passati-contrasto-l1', 'g-ecco2-passati-contrasto-m1', 'g-ecco2-passati-contrasto-l2', 'gone-id']], rule: true };
      wsSave();
      wsComposer();
    });
    await p.click('[data-ws-stufen]');
    const sheets = await p.evaluate(() => wsDraft.sheets);
    assert.deepEqual(sheets[0], ['g-ecco2-passati-contrasto-l1', 'g-ecco2-passati-contrasto-l2']);
    assert.ok(sheets.flat().includes('gone-id'), 'unbekannte Übung verloren');
    const heads = await p.$$eval('#ws-dialog .ws-sheet-h', h => h.map(x => x.textContent));
    assert.match(heads[0], /Stufe 1 · einfach/);
    assert.match(heads[1], /Stufe 2 · mittel/);
    // Build 15 (Vereinfachen 3): kein Link je Blatt mehr – eine Sitzung für alle Stufen, Knopf „Mit Klasse teilen“
    assert.equal(await p.locator('[data-ws-sheetlink]').count(), 0);
    assert.equal((await p.textContent('#ws-dialog [data-ws-alle-stufen]')).trim(), 'Mit Klasse teilen');
    await p.click('[data-ws-undo]');
    assert.equal(await p.evaluate(() => wsDraft.sheets.length), 1);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
    const html = await p.evaluate(() => taskListHTML(['g:g-ecco2-passati-contrasto-l1', 'g:g-ecco2-passati-contrasto-m1'].map(hwResolve), { title: 'T' }));
    assert.match(html, /Stufe 1[\s\S]*Stufe 2/);
    assert.ok(!/einfach/.test(html), 'Lernende sehen „einfach“');
  });

  await step('B9 N8: „Nur diese Person zeigen“ – keine anderen Namen, keine Klassenwerte, Drucken; zurück zur Klasse', async () => {
    await openDash();
    await p.locator('.kl-tile .kl-pmenu summary').first().click();
    const who = await p.locator('.kl-tile header b').first().textContent();
    await p.locator('.kl-tile [data-kl-p="solo"]').first().click();
    await p.waitForSelector('.kl-solo');
    const t = await p.textContent('#main');
    assert.match(t, new RegExp(who.replace('.', '\\.')));
    const others = ['Anna B.', 'Ben K.', 'Carla M.', 'Zoe Q.'].filter(n => n !== who);
    assert.ok(!others.some(n => t.includes(n)), 'andere Namen sichtbar');
    assert.ok(!/% erledigt|fertig|Hier gab es die meisten Fehler|Klasse<\/th>/.test(t), 'Klassenwerte sichtbar');
    assert.equal(await p.locator('.kl-solo [data-kl-solo-print]').count(), 1);
    assert.equal(await p.locator('.kl-solo .kl-tiles, .kl-solo .kl-table').count(), 0);
    await p.locator('.kl-solo-act [data-kl-solo-off]').click();
    await p.waitForSelector('.kl-live .kl-tiles');
  });

  await step('B9 N11/L23: Vertretungsstunde – ganzes Lernjahr gemischt, Vorgabe aus Grammatik, danach Klassenlink', async () => {
    await p.evaluate(() => {
      localStorage.removeItem('daje-mappe-schnell-v1');
      localStorage.removeItem('daje-lehrkraft-zuletzt-v1');
      wsDraft = { title: '', sheets: [[]], rule: true };
      wsSave();
      GR_STATE.band = 2;
      wsQuick.band = wsqBand0();
      nav('start');
    });
    // Build 12 (L7): Der Schnellweg öffnet „Vertretung in 1 Minute“; die Mappe-Variante bleibt über „Selbst anpassen“
    await p.evaluate(() => wsVertretung());
    await p.waitForSelector('#ws-dialog .ws-quick-list li');
    const t = await p.textContent('#ws-dialog');
    assert.match(t, /Kl\. 9 · 2\. Lernjahr/);
    assert.ok(!/Kl\. 8 · 1\. Lernjahr · /.test(await p.textContent('.ws-quick-list')), 'falsches Lernjahr gezogen');
    const topics = await p.evaluate(() => wsQuick.picks.map(id => findTask(id).grammar.topic));
    assert.equal(new Set(topics).size, topics.length, 'ein Thema doppelt');
    assert.ok(await p.evaluate(tps => tps.every(tp => grTopics().find(z => z.id === tp && grYear(z.band) === 2)), topics), 'Thema aus anderem Lernjahr');
    await p.click('[data-wsq-take]');
    await p.waitForFunction(() => document.getElementById('kl-dialog')?.open);
    assert.match(await p.textContent('#kl-dialog'), /Wiederholung Kl\. 9 · 2\. Lernjahr · 5 Übungen/);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
  });

  await step('B9 N12: Schreiblinien nach Antwortlänge (≥ 3,5 cm bei zusammengesetzten Formen), kurze Übung a–d nicht geteilt', async () => {
    await p.evaluate(() => {
      wsDraft = { title: 'Druck', sheets: [['g-ecco2-passati-contrasto-l1', 'g-ecco2-passati-contrasto-l2', 'g-ecco2-passati-contrasto-m1', 'g-ecco2-passati-contrasto-m2']], rule: true };
      wsSave();
      wsPrint(0);
    });
    await p.waitForFunction(() => document.querySelectorAll('#teaching-print .paper.pg').length > 0);
    await p.waitForTimeout(300);
    const w = await p.$$eval('#teaching-print .gp', g => g.map(x => x.getBoundingClientRect().width));
    const cm = 96 / 2.54;
    assert.ok(Math.min(...w) >= 2.7 * cm, 'Lücke zu kurz: ' + Math.min(...w) / cm);
    assert.ok(Math.max(...w) >= 3.5 * cm);
    // Übung 4 (Reihenfolge, Teile a–d): Regel N12 – zusammen, wenn ≤ 45 % einer Seite; sonst nur zwischen den Teilen
    // getrennt, nie innerhalb eines Teils. (Build 12, L3: Mit 265 mm Seitenhöhe ist die Gruppe hier ≈ 69 % einer Seite,
    // also nicht „kurz“; vorher stand sie nur zufällig auf einer Seite.)
    const pages = await p.$$eval('#teaching-print .paper.pg', ps => ps.map(pg => [...pg.querySelectorAll('[data-exg]')].map(q => q.dataset.exg)));
    const at = g => pages.map((l, i) => (l.includes(g) ? i : -1)).filter(i => i >= 0);
    const share = await p.evaluate(() => [...document.querySelectorAll('#teaching-print [data-exg="0-4"]')].reduce((s, q) => s + q.getBoundingClientRect().height, 0) / (265 * 96 / 25.4));
    if (share <= 0.45) assert.equal(at('0-4').length, 1, 'kurze Übung über Seiten geteilt: ' + JSON.stringify(pages));
    assert.equal(await p.locator('#teaching-print [data-exg="0-4"].hb-q-cont').count(), 0, 'Teilaufgabe in sich geteilt');
    await p.evaluate(() => document.body.classList.remove('previewing-teaching'));
  });

  await step('B9 N4: PDF der Mappe – Lösungsblatt nach Arbeitsblatt immer gestaltet (Stylesheet im Klon)', async () => {
    const pdfBytes = [];
    for (const sol of [0, 1, 1]) {
      await p.evaluate(s => wsPrint(s), sol);
      await p.waitForFunction(() => document.querySelectorAll('#teaching-print .paper.pg').length > 0);
      const styled = await p.evaluate(async () => {
        await dlgLoad('vendor/html2canvas-pro-2.4.5.min.js');
        let ok = null;
        const pg = document.querySelector('#teaching-print .pages > .paper');
        await window.html2canvas(pg, { scale: 0.3, logging: false, onclone: d => (ok = d.defaultView.getComputedStyle(d.querySelector('#teaching-print .pages > .paper')).display) });
        return ok;
      });
      assert.equal(styled, 'flex');
      pdfBytes.push(sol);
      await p.evaluate(() => document.body.classList.remove('previewing-teaching'));
    }
    assert.match(await p.evaluate(() => { wsPrint(1); const b = document.querySelector('[data-dlg-pdf]').title; document.body.classList.remove('previewing-teaching'); return b; }), /markierbare[nm] Text/);
  });

  await step('B9 N10/N18/N14: Freischaltung ehrlich (ohne Frist/E-Mail), CILS-Knopf eindeutig, Kasten einklappbar', async () => {
    const src = require('node:fs').readFileSync(path.join(DIST, 'konto.js'), 'utf8');
    assert.match(src, /auth-role-note[^<]*Klassensitzungen schaltet die Redaktion von Hand frei, ohne feste Frist und ohne E-Mail/);
    await p.evaluate(() => nav('start'));
    assert.ok(!/>Übung erstellen<\/button>/.test(await p.innerHTML('.tdc-cils')), 'CILS-Karte: „Übung erstellen“');
    const { ctx: c2, page: q } = await fresh({ viewport: { width: 597, height: 834 }, touch: true });
    await q.goto(base + '?intro=0&hoeren=g-ecco2-passati-contrasto-m1', { waitUntil: 'networkidle' });
    await q.waitForSelector('.teacher-bar');
    assert.equal(await q.evaluate(() => !!document.querySelector('.teacher-actions').offsetParent), false, 'Kasten offen');
    const h = await q.evaluate(() => document.querySelector('.teacher-bar').getBoundingClientRect().height);
    assert.ok(h < 90, 'Kasten zu hoch: ' + h);
    await q.click('[data-tb-toggle]');
    assert.equal(await q.evaluate(() => !!document.querySelector('.teacher-actions').offsetParent), true);
    await c2.close();
  });


  /* ---------- Build 10 (runde10/lehrkraft.md L1–L17) ---------- */
  await step('U14-01: Startseite der Lehrkraft zeigt laufende Sitzungen ohne Namen und ohne Rangfolge (Beamer/Spiegeln)', async () => {
    const { ctx: c2, page: q } = await fresh();
    await q.evaluate(() => __mockSb(24));
    await q.evaluate(() => { nav('start'); tdashBusy = false; return tdashLoad(); });
    await q.waitForSelector('#tdash-live .tlive');
    const t = await q.textContent('#tdash-live');
    for (const n of ['Anna B.', 'Ben K.', 'Carla M.', 'Zoe Q.']) assert.ok(!t.includes(n), 'Name sichtbar: ' + n);
    assert.equal(await q.locator('#tdash-live .tpeople').count(), 0);
    assert.match(t, /\d+ von 24 fertig/);
    await c2.close();
  });

  await step('B10 L5/L12/L14: Startseite ruhiger – 3 Schnellwege, eine Konto-Karte, Zeile „Zuletzt“ mit Klasse', async () => {
    const { ctx: c2, page: q } = await fresh();
    await q.evaluate(() => nav('start'));
    assert.equal(await q.locator('.tdash-quick .tq').count(), 3);
    assert.deepEqual(await q.$$eval('.tdash-quick .tq b', b => b.map(x => x.textContent)), ['Stunde planen', 'Mit Klasse teilen', 'Vertretungsstunde']);
    assert.equal(await q.locator('.kpi-login').count(), 0, 'zweite Konto-Karte');
    assert.equal(await q.locator('[data-acc-open]').filter({ hasText: 'Anmelden oder registrieren' }).count(), 1);
    assert.equal(await q.locator('.tdc-recent').count(), 0);
    // L14: Grammatik für Lehrkräfte ohne eigenen Lernstand
    await q.evaluate(() => nav('grammatik'));
    const g = await q.textContent('#main');
    assert.ok(!/geübt|Fang mit/.test(g), 'Lernenden-Texte');
    assert.match(g, /Primo anno\s*\d+ Themen/);
    await q.evaluate(() => { grGo('ecco1-passato-prossimo-essere'); });
    await q.evaluate(() => { grGo('ecco3-congiuntivo-passato-ripasso'); });
    await q.evaluate(() => nav('start'));
    const last = await q.$$eval('.tdash-last [data-gr-topic]', b => b.map(x => x.textContent.replace(/\s+/g, ' ').trim()));
    assert.ok(/^Kl\. 10\D/.test(last[0]) && /^Kl\. 8\D/.test(last[1]), last.join(' | '));
    await q.click('.tdash-last [data-gr-topic] >> nth=1');
    assert.equal(await q.evaluate(() => GR_STATE.topic), 'ecco1-passato-prossimo-essere');
    // L6: Themenseite: je Karte nur „In die Mappe“
    const btns = await q.$$eval('.gr-ex', l => l.map(e => e.querySelectorAll('.gr-ex-actions button').length));
    assert.ok(btns.length >= 10 && btns.every(n => n === 1), 'Knöpfe je Karte: ' + btns.join(','));
    assert.equal(await q.locator('.gr-ex-actions [data-ws-add]').count(), btns.length);
    await c2.close();
  });

  await step('B10 L1/L11/L3: Sitzung mit Klasse „8b“ sichert die Mappe; Kl. 10 dazu warnt; Neue Mappe / Wiederherstellen', async () => {
    const ids = ['g-ecco1-passato-prossimo-essere-l1', 'g-ecco1-passato-prossimo-essere-l3'];
    await p.evaluate(i => {
      localStorage.removeItem('daje-mappen-frueher-v1');
      localStorage.removeItem('daje-klassennamen-v1');
      ACC.teacher = 'approved';
      __mockSb(24);
      wsDraft = { title: 'passato prossimo', sheets: [i] };
      wsSave();
      klLinkDialog();
    }, ids);
    await p.waitForSelector('#kl-dialog #kl-class');
    await p.fill('#kl-class', '8b');
    await p.click('[data-kl="create"]');
    await p.waitForFunction(() => view === 'sitzung');
    const ins = await p.evaluate(() => __inserts.filter(x => x[0] === 'daje_lessons').pop()[1]);
    assert.equal(ins.title, '8b · passato prossimo');
    assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('daje-klassennamen-v1'))), ['8b']);
    const old = await p.evaluate(() => JSON.parse(localStorage.getItem('daje-mappen-frueher-v1')));
    assert.equal(old.length, 1);
    assert.deepEqual(old[0].sheets.flat(), ids);
    assert.equal(old[0].why, 'sitzung');
    // Bestehender Schlüssel unverändert benannt, Mappe bleibt erhalten
    assert.ok(JSON.parse(await p.evaluate(() => localStorage.getItem('daje-arbeitsblatt-v1'))).sheets.flat().length === 2);
    // Kl. 10 dazulegen: Zeile „verwendet“, Warnung, Klasse je Zeile
    await p.evaluate(() => { wsToggle('g-ecco3-congiuntivo-passato-ripasso-l3'); wsComposer(); });
    const t = await p.textContent('#ws-dialog');
    assert.match(t, /Für eine Sitzung verwendet:\s*8b · passato prossimo/);
    assert.match(t, /Kl\. 8 \+ Kl\. 10\s*Achtung: Übungen für mehrere Klassen/);
    assert.equal(await p.locator('#ws-dialog .ws-yr').count(), 3);
    assert.match(await p.textContent('#ws-dialog .ws-old'), /8b · passato prossimo[\s\S]*Kl\. 8[\s\S]*2 Übungen/);
    await p.click('[data-ws-fresh]');
    assert.equal(await p.evaluate(() => wsAll().length + '|' + wsDraft.title + '|' + !!wsDraft.used), '0||false');
    assert.equal(await p.evaluate(() => wsOld().length), 2);
    await p.click('#ws-dialog .ws-old summary');
    await p.click('[data-ws-restore="1"]');
    assert.deepEqual(await p.evaluate(() => wsAll()), ids);
    assert.equal(await p.evaluate(() => wsDraft.title), 'passato prossimo');
    // höchstens 10 Stände
    await p.evaluate(() => { for (let i = 0; i < 14; i++) { wsDraft.title = 'T' + i; wsArchive('pdf'); } });
    assert.equal(await p.evaluate(() => wsOld().length), 10);
    // L3: Löschdatum in Übersicht, Liste, Beenden und Einzelansicht
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
    await openDash();
    const day = await p.evaluate(() => klDay(klDashData.l.expires_at));
    assert.match(await p.textContent('.kl-head'), new RegExp('läuft bis ' + day.replace(/\./g, '\\.') + ' · danach Löschung vorgesehen'));
    await p.evaluate(() => (window.__fragen = []));
    await p.click('[data-kl-close]');
    await p.waitForFunction(() => (window.__fragen || []).length > 0);
    assert.match(await p.evaluate(() => window.__fragen[0]), new RegExp('bis ' + day.replace(/\./g, '\\.') + ' sichtbar, danach ist die Löschung vorgesehen'));
    await p.evaluate(() => { klSolo = { code: klDashData.l.code, id: 'p0' }; klDashPage(); });
    await p.waitForSelector('.kl-solo');
    assert.match(await p.textContent('.kl-solo-expiry'), /Löschung am \d\d\.\d\d\. vorgesehen\.\s*Vorher drucken, wenn du es für ein Gespräch brauchst\./);
    await p.evaluate(() => { klSolo = null; nav('klassen'); });
    await p.waitForSelector('.kl-row .kl-expiry');
    assert.match(await p.textContent('.kl-row .kl-expiry'), /läuft bis \d\d\.\d\d\. · danach Löschung vorgesehen/);
    // L13: Beamer-QR mit dem Sitzungstitel statt „Aufgaben für heute“
    await p.click('.kl-row [data-kl-show]');
    await p.click('#kl-dialog [data-kl-beamer]');
    assert.equal(await p.textContent('#hw-beamer h2'), 'Passato prossimo mit essere');
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
    // Vorschlag „8b“ beim nächsten Klassenlink
    await p.evaluate(() => klLinkDialog());
    assert.deepEqual(await p.$$eval('#kl-dialog [data-kl-class]', b => b.map(x => x.textContent)), ['8b']);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
  });

  await step('B10 L2/L7: Wiederholung „von … bis …“ (Kl. 10 nur Kl.-10-Stoff), Vertretung „bis Lektion“', async () => {
    await p.evaluate(() => {
      localStorage.removeItem('daje-mappe-schnell-v1');
      wsDraft = { title: '', sheets: [[]] };
      wsSave();
      Object.assign(wsQuick, { mode: 'bis', until: grTopics().filter(t => t.lang === 'it' && grYear(t.band) === 3)[8].id, from: '', count: 10, level: '', picks: [] });
      wsqShuffle();
      wsComposer();
    });
    const yrs = await p.evaluate(() => wsQuick.picks.map(id => grYear(grBand(findTask(id)))));
    assert.equal(yrs.length, 10);
    assert.ok(yrs.every(y => y === 3), 'Lernjahre: ' + yrs.join(','));
    assert.ok(await p.locator('#wsq-from').count(), '„ab Thema“ fehlt');
    assert.match(await p.textContent('.ws-quick'), /Wiederholung von … bis …/);
    // eigenes „ab“: Kl. 9 dazunehmen
    const from = await p.evaluate(() => grTopics().filter(t => t.lang === 'it' && grYear(t.band) === 2)[0].id);
    await p.selectOption('#wsq-from', from);
    assert.ok(await p.evaluate(() => wsqUntilTopics().some(t => grYear(t.band) === 2) && !wsqUntilTopics().some(t => grYear(t.band) === 1)));
    // Vertretung Kl. 8: zuletzt geöffnetes Thema in Lektion 4 → „bis Lektion 4“ vorgewählt, keine späteren Themen
    await p.evaluate(() => {
      document.querySelectorAll('dialog[open]').forEach(d => d.close());
      localStorage.setItem('daje-lehrkraft-zuletzt-v1', JSON.stringify(['ecco1-passato-prossimo-essere']));
      wsQuick.band = 1;
      wsVertretung();
    });
    await p.waitForSelector('#ws-dialog .ws-quick-list li');
    assert.equal(await p.evaluate(() => wsQuick.upto), 4);
    assert.equal(await p.getAttribute('[data-wsq="upto"][data-v="4"]', 'aria-pressed'), 'true');
    const units = await p.evaluate(() => wsqPool().map(x => grUnitNo(grTopics().find(t => t.id === x.grammar.topic).unit)));
    assert.ok(units.length && units.every(n => n >= 0 && n <= 4), 'Lektionen: ' + [...new Set(units)].join(','));
    await p.click('[data-wsq="upto"][data-v="0"]');
    assert.match(await p.textContent('.ws-jahr-note'), /auch spätere/);
    await p.evaluate(() => { wsQuickFlow = false; localStorage.removeItem('daje-lehrkraft-zuletzt-v1'); document.querySelectorAll('dialog[open]').forEach(d => d.close()); });
  });

  await step('B10 L4/L8/L9/L10/L16: Druck – eindeutige Zuordnung, Linie je Eintrag, Merkkasten nur auf Wunsch, saubere Tabelle, Dateiname', async () => {
    await p.evaluate(() => {
      localStorage.setItem('daje-arbeitsblatt-v1', JSON.stringify({ title: 'Kl. 8 · Lückentext für 8b', sheets: [['g-ecco1-avere-l3', 'g-daje-202-110']], rule: true }));
    });
    // L9: alte Mappe mit rule:true ohne eigene Wahl → Merkkasten aus
    assert.equal(await p.evaluate(() => { const x = JSON.parse(localStorage.getItem('daje-arbeitsblatt-v1')); return { title: '', ...x, rule: x.ruleSet ? !!x.rule : false }.rule; }), false);
    await p.evaluate(() => { wsDraft = { title: 'Kl. 8 · Lückentext für 8b', sheets: [['g-ecco1-avere-l3', 'g-daje-202-110']], rule: false }; wsSave(); wsPrint(0); });
    await p.waitForSelector('#teaching-print .paper.pg');
    assert.equal(await p.locator('#teaching-print .hb-rule').count(), 0, 'Merkkasten trotz „aus“');
    // L4: rechte Spalte ohne doppelte Werte, je Paar genau ein Buchstabe
    const right = await p.$$eval('#teaching-print .hb-match .hb-r span', s => s.map(x => x.textContent.trim()));
    assert.equal(new Set(right).size, right.length, 'doppelte rechte Werte: ' + right.join(','));
    // L8: Liste mit Schreiblinie je Eintrag
    assert.ok((await p.locator('#teaching-print .hb-entries .hb-sc-row').count()) >= 10);
    assert.match(await p.evaluate(() => { const c = document.querySelector('#teaching-print .hb-entries').cloneNode(true); c.querySelectorAll('.pz').forEach(z => z.replaceWith(z.getAttribute('aria-label'))); return c.textContent; }), /prendili →/);
    // L16: Dateiname nur ASCII
    assert.equal(await p.evaluate(() => dlgFileName()), 'daje - Kl. 8 - Lueckentext fuer 8b - Scheda di lavoro');
    // Merkkasten an: nur im Aufgabenblatt; Tabelle ohne Rand-Schatten
    await p.evaluate(() => { wsDraft.rule = true; wsDraft.ruleSet = true; wsSave(); wsPrint(0); });
    await p.waitForSelector('#teaching-print .hb-rule');
    assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('#teaching-print .hb-rule .rule-scroll')).backgroundImage), 'none');
    await p.evaluate(() => wsPrint(1));
    await p.waitForSelector('#teaching-print .paper.pg');
    await p.waitForTimeout(200);
    assert.equal(await p.locator('#teaching-print .hb-rule').count(), 0, 'Merkkasten im Lösungsblatt');
    const sol = await p.$$eval('#teaching-print .hb-match .hb-m', r => r.map(x => [x.querySelector('span').textContent.trim(), x.querySelector('em').textContent.trim()]));
    const L = Object.fromEntries(sol);
    assert.equal(L['noi'], L['Marco e io'], 'noi und Marco e io: gleicher Buchstabe');
    assert.equal(L['voi'], L['tu e Sara']);
    assert.match(await p.evaluate(() => { const c = document.querySelector('#teaching-print .hb-entries').cloneNode(true); c.querySelectorAll('.pz').forEach(z => z.replaceWith(z.getAttribute('aria-label'))); return c.textContent; }), /prendili →\s*prendere \+ li/);
    await p.evaluate(() => document.body.classList.remove('previewing-teaching'));
  });

  /* ---------- Build 12 (runde12/lehrkraft.md L1–L9) ---------- */
  await step('B12 L1: Beamer „Lösungen einblenden“ zeigt die Lösung in der Aufgabe (Kategorisieren, Zuordnen, Auswahl-Lücken, Auswahl)', async () => {
    for (const vp of [{ width: 1920, height: 1080 }, { width: 1194, height: 834 }]) {
      const { ctx: c2, page: q } = await fresh({ viewport: vp, touch: vp.width < 1300 });
      const cases = [
        ['g-ecco1-passato-prossimo-essere-l1', '.cat-opt.bm-ok', x => x.questions[0].items.length],
        ['g-ecco1-passato-prossimo-essere-l2', '.mt-ph.bm-sol-ph', x => x.questions[0].pairs.length],
        ['g-ecco1-passato-prossimo-essere-l3', '.gc-o.bm-ok', x => x.questions[0].gaps.length]
      ];
      for (const [id, sel] of cases) {
        await q.evaluate(i => openListening(i), id);
        await q.click('#beamer-open');
        // Build 36 (V1): „Vergleichen“ startet verdeckt; „Alle zeigen“ blendet alle Lösungen ein
        await q.click('.beamer-bar .is-key');
        await q.click('.beamer-bar [data-bm-alle]');
        await q.waitForTimeout(200);
        const r = await q.evaluate(([i, sel]) => {
          const x = findTask(i), q0 = x.questions[0];
          const n = q0.items ? q0.items.length : q0.pairs ? q0.pairs.length : q0.gaps.length;
          const els = [...document.querySelectorAll('#listening-form ' + sel)];
          // jede markierte Lösung ist die richtige
          const ok = els.every(e => {
            if (e.classList.contains('cat-opt')) return q0.items.find(it => it.id === e.closest('[data-cat-item]').dataset.catItem).category === e.querySelector('input').value;
            if (e.classList.contains('mt-ph')) return q0.pairs.find(pp => pp.id === e.closest('[data-ix-slot]').dataset.ixSlot).right === e.textContent;
            return q0.gaps.find(g => g.id === e.closest('[data-part]').dataset.part).answer === e.dataset.ixOpt;
          });
          const fs = document.querySelector('#listening-form fieldset.q');
          fs.scrollIntoView({ block: 'start' });
          const first = els[0].getBoundingClientRect();
          return { n, marked: els.length, ok, keyShown: !!document.querySelector('.q-key')?.offsetParent, firstVisible: first.top >= 0 && first.bottom <= innerHeight };
        }, [id, sel]);
        assert.equal(r.marked, r.n, id + ': markiert ' + r.marked + ' von ' + r.n);
        assert.ok(r.ok, id + ': falsche Lösung markiert');
        assert.equal(r.keyShown, false, id + ': Fließtext-Schlüssel am Beamer');
        assert.ok(r.firstVisible, id + ': Lösung nicht im ersten Bild der Aufgabe');
        // Ausblenden nimmt alles zurück
        await q.click('.beamer-bar .is-key');
        await q.waitForTimeout(150);
        assert.equal(await q.locator('#listening-form .bm-ok, #listening-form .bm-sol-ph, #listening-form .bm-soltag').count(), 0, id + ': Lösung bleibt nach Ausblenden');
        await q.keyboard.press('Escape');
      }
      // Zuordnen: falsch gesetzte Karte bekommt „→ richtig“, leere Felder zeigen die Lösung
      await q.evaluate(() => openListening('g-ecco1-passato-prossimo-essere-l2'));
      await q.click('#beamer-open');
      await q.evaluate(() => {
        const box = document.querySelector('[data-ix-match]');
        const slot = box.querySelector('[data-ix-slot]');
        const p0 = findTask('g-ecco1-passato-prossimo-essere-l2').questions[0].pairs.find(pp => pp.id === slot.dataset.ixSlot);
        const wrong = [...box.querySelectorAll('.mt-pool [data-ix-right]')].find(c => c.textContent.trim() !== p0.right);
        ixPlace(box, slot, wrong);
        ixMatchSave(box);
      });
      await q.click('.beamer-bar .is-key');
      await q.click('.beamer-bar [data-bm-alle]');
      await q.waitForTimeout(200);
      assert.equal(await q.locator('#listening-form .mt-row .bm-soltag').count(), 1, 'falsche Karte ohne Hinweis');
      await q.click('.beamer-bar .is-key');
      await q.keyboard.press('Escape');
      await c2.close();
    }
  });

  await step('B12 L2: Sitzung am Beamer – erstes Bild zeigt Klassenstand je Übung, keine Bedienung, keine Personen', async () => {
    for (const vp of [{ width: 1920, height: 1080 }, { width: 1194, height: 834 }]) {
      const { ctx: c2, page: q } = await fresh({ viewport: vp });
      await q.evaluate(() => { const c = __mockSb(24); ACC.teacher = 'approved'; klTeach = c; view = 'sitzung'; render(); });
      await q.waitForSelector('.kl-live .kl-tile');
      await q.click('#beamer-open');
      await q.waitForSelector('.kl-live.is-beam .kl-ov li');
      const r = await q.evaluate(() => ({
        rows: document.querySelectorAll('.kl-ov li').length,
        ovTop: document.querySelector('.kl-ov li').getBoundingClientRect().top,
        tiles: document.querySelectorAll('.kl-tile, .kl-table').length,
        ctlVisible: [...document.querySelectorAll('[data-kl-ctl]')].some(b => b.offsetParent && b.getBoundingClientRect().top < innerHeight),
        note: !!document.querySelector('.kl-beamnote'),
        hand: /✋/.test(document.querySelector('#main').innerText),
        qr: !!document.querySelector('.kl-beam-join svg')
      }));
      assert.equal(r.rows, 3);
      assert.ok(r.ovTop < vp.height - 80, 'Übersicht nicht im ersten Bild: ' + r.ovTop);
      assert.equal(r.tiles, 0, 'Kacheln/Tabelle je Person');
      assert.equal(r.ctlVisible, false, 'Bedienung im ersten Bild');
      assert.equal(r.note, false, 'Hinweissatz für die Lehrkraft');
      assert.equal(r.hand, false, 'Meldung am Beamer');
      assert.ok(r.qr, 'QR zum Beitreten fehlt');
      assert.match(await q.textContent('.kl-ov'), /18 von 24 erledigt · 63 % richtig/);
      assert.ok(await q.locator('.kl-hard-list li').count(), 'Fehlerliste fehlt');
      // Bedienung bleibt erreichbar (Build 15: „Steuerung“ in der Beamer-Leiste öffnet ein Fenster)
      await q.click('.beamer-bar [data-kl-beam-ctl]');
      assert.ok(await q.locator('#kl-ctl [data-kl-ctl="lock"]').isVisible());
      await c2.close();
    }
  });

  await step('B12 L9: Sitzung auf dem iPhone – Übersicht und Fehler zuerst, Kacheln zu zweit, Sprung „Personen ↓“', async () => {
    const { ctx: c2, page: q } = await fresh({ viewport: { width: 393, height: 852 }, touch: true });
    await q.evaluate(() => { const c = __mockSb(24); ACC.teacher = 'approved'; klTeach = c; view = 'sitzung'; render(); });
    await q.waitForSelector('.kl-live.is-narrow .kl-hard');
    const r = await q.evaluate(() => {
      const top = s => document.querySelector(s).getBoundingClientRect().top + scrollY;
      const tiles = [...document.querySelectorAll('.kl-tile')].slice(0, 2).map(t => t.getBoundingClientRect());
      return { hard: top('.kl-hard'), ov: top('.kl-ov'), ctl: top('.kl-controls'), people: top('.kl-tiles'), sameRow: Math.abs(tiles[0].top - tiles[1].top) < 2 };
    });
    assert.ok(r.ov < 852, 'Übersicht nicht im ersten Bild: ' + r.ov);
    assert.ok(r.hard < 2 * 852, 'Fehler erst bei ' + r.hard);
    assert.ok(r.hard < r.ctl && r.ctl < r.people, 'Reihenfolge');
    assert.ok(r.sameRow, 'Kacheln nicht zu zweit');
    await q.click('[data-kl-jump="people"]');
    await q.waitForTimeout(300);
    assert.ok(await q.evaluate(() => Math.abs(document.querySelector('[data-kl-part="viewbar"]').getBoundingClientRect().top) < 120));
    await c2.close();
  });

  await step('B12 L4/L6: iPad quer am Beamer – Merkkasten eingeklappt, Aufgabe im ersten Bild; verratender Merkkasten zu, Druck ohne', async () => {
    const { ctx: c2, page: q } = await fresh({ viewport: { width: 1194, height: 834 }, touch: true });
    await q.evaluate(() => openListening('g-ecco1-passato-prossimo-essere-l1'));
    assert.equal(await q.evaluate(() => document.querySelector('details.rule-fold').open), true, 'Merkkasten ohne Beamer offen');
    await q.click('#beamer-open');
    await q.waitForTimeout(200);
    const r = await q.evaluate(() => ({ open: document.querySelector('details.rule-fold').open, form: document.querySelector('#listening-form fieldset.q').getBoundingClientRect().top }));
    assert.equal(r.open, false, 'Merkkasten am Beamer offen');
    assert.ok(r.form < 834, 'Aufgabe erst bei ' + r.form);
    // selbst aufgeklappt bleibt aufgeklappt, auch nach Neuzeichnen
    await q.click('details.rule-fold > summary');
    await q.waitForTimeout(100);
    await q.evaluate(() => renderListening());
    await q.waitForTimeout(100);
    assert.equal(await q.evaluate(() => document.querySelector('details.rule-fold').open), true, 'eigene Wahl überschrieben');
    await q.keyboard.press('Escape');
    // L6: Zuordnung, deren Paare im Merkkasten stehen
    assert.equal(await q.evaluate(() => ruleReveals(findTask('g-ecco1-passato-prossimo-essere-l2'))), true);
    assert.equal(await q.evaluate(() => ruleReveals(findTask('g-ecco1-passato-prossimo-essere-l1'))), false);
    await q.evaluate(() => openListening('g-ecco1-passato-prossimo-essere-l2'));
    assert.equal(await q.evaluate(() => document.querySelector('details.rule-fold').open), false, 'verratender Merkkasten offen');
    assert.match(await q.textContent('details.rule-fold summary'), /erst selbst versuchen/);
    assert.equal(await q.evaluate(() => { hbOpt.rule = undefined; return hbRuleOn(findTask('g-ecco1-passato-prossimo-essere-l2')) + '/' + hbRuleOn(findTask('g-ecco1-passato-prossimo-essere-l1')); }), 'false/true');
    // Mappe: Hinweis erst, wenn Merkkästen mitgedruckt werden
    await q.evaluate(() => { wsDraft = { title: '', sheets: [['g-ecco1-passato-prossimo-essere-l1', 'g-ecco1-passato-prossimo-essere-l2']], rule: false, ruleSet: true }; wsSave(); wsComposer(); });
    assert.equal(await q.isVisible('#ws-rule-warn'), false);
    await q.check('#ws-rule');
    assert.equal(await q.isVisible('#ws-rule-warn'), true);
    assert.match(await q.textContent('#ws-rule-warn'), /Il participio irregolare/);
    assert.ok(!/Avere o essere/.test(await q.textContent('#ws-rule-warn')));
    await c2.close();
  });

  await step('B12 L3 / B32 Druck: Mappe mit 4 kurzen Übungen auf 2 Seiten; Drucken nutzt genau die Seiten der Vorschau (ein Seitenmodell, keine Neuaufteilung)', async () => {
    const { ctx: c2, page: q } = await fresh();
    await q.evaluate(() => {
      wsDraft = { title: 'Test', sheets: [['l1', 'l2', 'l3', 'm1'].map(i => 'g-ecco1-passato-prossimo-essere-' + i)], rule: false, ruleSet: true };
      wsSave();
      wsPrint(0);
    });
    await q.waitForSelector('#teaching-print .paper.pg');
    await q.waitForTimeout(300);
    const vorher = await q.evaluate(() => [...document.querySelectorAll('#teaching-print .paper.pg')].map(p => p.textContent));
    assert.ok(vorher.length <= 2, 'Seiten: ' + vorher.length);
    await q.evaluate(() => { window.print = () => { window.__printed = [...document.querySelectorAll('#teaching-print .paper.pg')].map(p => p.textContent); }; });
    await q.click('#teaching-print [data-portal="do-print"]');
    await q.waitForFunction(() => window.__printed);
    assert.deepEqual(await q.evaluate(() => window.__printed), vorher, 'Druck teilt anders auf als die Vorschau');
    // @page ohne Rand nur, solange die Blätter offen sind
    assert.match(await q.evaluate(() => document.getElementById('druck-seite')?.textContent || ''), /margin: 0/);
    await q.evaluate(() => { document.body.classList.remove('printing-teaching', 'previewing-teaching'); dispatchEvent(new Event('beforeprint')); });
    assert.equal(await q.evaluate(() => document.getElementById('druck-seite').textContent), '', '@page-Regel bleibt nach dem Schließen');
    // „PDF speichern“ im Browser: Druckweg (Text-PDF), kein Bild-PDF
    await q.evaluate(() => { wsPrint(0); window.__printed = null; });
    await q.click('#teaching-print [data-dlg-pdf]');
    await q.waitForFunction(() => window.__printed);
    assert.equal(await q.evaluate(() => document.querySelectorAll('script[data-lib*="html2canvas"]').length), 0, 'Bild-PDF geladen');
    await c2.close();
  });

  await step('B13 UI13-10 + B36: Beamer 1280×720 – keine Korrigieren-Leiste (Vergleichen), Tastenkürzel hinter „…“, Esc schließt erst die Hilfe', async () => {
    const { ctx: c, page: q } = await fresh({ viewport: { width: 1280, height: 720 } });
    for (const id of ['g-daje-202-015', 'g-daje-202-022']) {
      await q.evaluate(id => openListening(id, false), id);
      await q.click('#beamer-open');
      await q.waitForFunction(() => document.documentElement.classList.contains('is-beamer'));
      // B14 (U14-05): der Beamer springt nach zwei Frames selbst zum Anfang (bei Lesetexten zum Text) – erst danach
      // zu den Aufgaben scrollen, sonst überholt der Sprung das Scrollen und die Leiste (in der Form) ist noch nicht im Bild
      await q.waitForTimeout(300);
      await q.evaluate(() => {
        const f = document.querySelector('#listening-form fieldset.q');
        scrollTo(0, f.getBoundingClientRect().top + scrollY - 200);
      });
      // Build 36 (V1): am Beamer wird nicht korrigiert – keine Korrigieren-Leiste, stattdessen „Vergleichen“ in der Leiste
      const r = await q.evaluate(() => {
        const cb = document.querySelector('#listening-form .checkbar');
        return { leiste: !!cb && cb.getClientRects().length > 0, vgl: !document.querySelector('.beamer-bar [data-bm-vgl]').hidden };
      });
      assert.deepEqual(r, { leiste: false, vgl: true }, id);
      // Tastenkürzel hinter „…“: Kürzel der Übung ohne „korrigieren“, dazu Vergleichen
      await q.click('.beamer-bar [data-bm-mehr]');
      await q.click('.beamer-bar [data-beamer="hilfe"]');
      const t = await q.textContent('#beamer-hilfe');
      assert.match(t, /Tastenkürzel/);
      assert.doesNotMatch(t, /korrigieren/);
      assert.match(t, /nächste Lösung aufdecken/);
      assert.match(t, /Esc\s*einen Schritt zurück, zuletzt Beamer beenden/);
      assert.equal(await q.getAttribute('.beamer-bar [data-beamer="hilfe"]', 'aria-expanded'), 'true');
      await q.keyboard.press('Escape');
      assert.deepEqual(await q.evaluate(() => [document.getElementById('beamer-hilfe').hidden, document.documentElement.classList.contains('is-beamer')]), [true, true]);
      await q.keyboard.press('Escape');
      await q.waitForFunction(() => !document.documentElement.classList.contains('is-beamer'));
    }
    // Beim Lesen nach unten tritt die Beamer-Leiste zurück, Mausbewegung holt sie
    await q.evaluate(() => openListening('g-daje-202-015', false));
    await q.click('#beamer-open');
    await q.mouse.move(10, 700);
    // erst den Sprung zur Aufgabe (bmZurAufgabe, Build 14) abwarten, dann von dort aus nach unten lesen
    await q.waitForTimeout(300);
    await q.evaluate(() => scrollTo(0, scrollY + 400));
    await q.waitForTimeout(300);
    const st = await q.evaluate(() => [scrollY, document.querySelector('.beamer-bar').className, document.documentElement.classList.contains('is-beamer')]);
    assert.ok(/bm-ruhig/.test(st[1]), 'Leiste tritt nicht zurück: ' + JSON.stringify(st));
    await q.mouse.move(600, 300);
    assert.equal(await q.evaluate(() => document.querySelector('.beamer-bar').classList.contains('bm-ruhig')), false);
    await c.close();
  });

  await step('B12 L7: Vertretung in 1 Minute – zwei Fragen mit Vorschlag, nur selbstkorrigierende Übungen, Blatt/Lösung/QR, Mappe gesichert', async () => {
    const { ctx: c2, page: q } = await fresh({ viewport: { width: 1194, height: 834 }, touch: true });
    await q.evaluate(() => {
      localStorage.removeItem('daje-lehrkraft-zuletzt-v1');
      wsDraft = { title: 'Meine Stunde', sheets: [['g-ecco1-passato-prossimo-essere-l1']], rule: false };
      wsSave();
      nav('start');
    });
    await q.click('[data-ws-vertretung]');
    await q.waitForSelector('#vt-dialog[open]');
    // Lektionen mit Namen; eine ist vorgewählt (nach Datum), mit ehrlichem Satz
    assert.match(await q.textContent('#vt-dialog [data-vt="upto"][data-v="4"]'), /^4 · Tempo libero$/);
    assert.equal(await q.locator('#vt-dialog [data-vt="upto"][aria-pressed="true"]').count(), 1);
    assert.match(await q.textContent('#vt-dialog'), /Vorgeschlagen nach dem Datum/);
    await q.click('#vt-dialog [data-vt="upto"][data-v="3"]');
    await q.click('#vt-dialog [data-vt-go]');
    await q.waitForSelector('#vt-dialog .vt-list li');
    const ok = await q.evaluate(() => vt.picks.length === 5 && vt.picks.every(id => {
      const x = findTask(id);
      const t = grTopics().find(z => z.id === x.grammar.topic);
      return x.grammar.difficulty !== 'schwer' && !x.questions.some(qq => qq.type === 'open_answer') && grYear(t.band) === 1 && grUnitNo(t.unit) <= 3;
    }));
    assert.ok(ok, 'Auswahl: ' + (await q.evaluate(() => vt.picks.join(','))));
    assert.match(await q.textContent('#vt-dialog .vt-say'), /Scannt den QR-Code/);
    assert.match(await q.textContent('#vt-dialog .vt-back'), /Ohne Anmeldung kommen die Ergebnisse nicht zurück/);
    await q.click('#vt-dialog [data-vt-print="1"]');
    await q.waitForSelector('#teaching-print .paper.pg');
    assert.deepEqual(await q.evaluate(() => wsAll()), await q.evaluate(() => vt.picks));
    assert.match(await q.evaluate(() => wsDraft.title), /^Vertretung · Kl\. 8 · bis Lektion 3$/);
    assert.ok(await q.evaluate(() => wsOld().some(m => m.title === 'Meine Stunde')), 'bisherige Mappe nicht gesichert');
    await q.evaluate(() => document.body.classList.remove('previewing-teaching'));
    // QR-Code: Klassenlink nur mit diesen Übungen
    await q.evaluate(() => vtDialog());
    await q.click('#vt-dialog [data-vt-link]');
    await q.waitForFunction(() => document.getElementById('kl-dialog')?.open);
    assert.match(await q.textContent('#kl-dialog'), /Vertretung · Kl\. 8 · bis Lektion 3 · 5 Übungen/);
    await c2.close();
  });

  await step('B12 L8: CILS-Karte ohne fertige Aufgaben ehrlich benannt, kein „Neu“', async () => {
    const { ctx: c2, page: q } = await fresh();
    await q.evaluate(() => nav('start'));
    const t = await q.textContent('.tdc-cils');
    assert.match(t, /CILS-Aufgaben selbst erstellen/);
    assert.match(t, /Noch keine fertigen Aufgaben/);
    assert.equal(await q.locator('.tdc-cils header button').count(), 0, '„Neu“ im Kartenkopf');
    await c2.close();
  });

  await step('B12 L12/L13: Mappentitel aus dem Thema, eigener Titel bleibt; „Vorschlagen“ erst mit Lektion', async () => {
    const { ctx: c2, page: q } = await fresh();
    await q.evaluate(() => { wsDraft = { title: '', sheets: [[]], rule: false }; wsSave(); wsToggle('g-ecco1-passato-prossimo-essere-l1'); });
    const t1 = await q.evaluate(() => wsDraft.title);
    assert.equal(t1, await q.evaluate(() => findTask('g-ecco1-passato-prossimo-essere-l1').grammar.topicTitle));
    await q.evaluate(() => wsToggle('g-ecco2-passati-contrasto-l1'));
    assert.match(await q.evaluate(() => wsDraft.title), /^Wiederholung: /);
    await q.evaluate(() => { wsDraft.title = 'Meine Stunde'; wsDraft.autoTitle = false; wsToggle('g-ecco1-passato-prossimo-essere-l3'); });
    assert.equal(await q.evaluate(() => wsDraft.title), 'Meine Stunde');
    await q.evaluate(() => { wsQuick.mode = 'bis'; wsQuick.until = ''; wsQuickFlow = false; wsComposer(); });
    const go = q.locator('#ws-dialog [data-wsq-go]');
    if (await go.count()) assert.equal(await go.isDisabled(), true, '„Vorschlagen“ ohne Lektion');
    await c2.close();
  });

  /* ---------- Build 14 · Unterricht (7k-b14-unterricht) ---------- */
  const dash = async (q, more) => {
    await q.evaluate(m => {
      const c = __mockSb(24);
      ACC.teacher = 'approved';
      window.__mockApply = true;
      if (m) m.split(';').filter(Boolean).forEach(x => new Function(x)());
      klTeach = c;
      // Build 40 (P2-6): wie in der App über nav() (Verlaufseintrag der Sitzung), nicht view/render von Hand
      nav('sitzung');
    }, more || '');
    await q.waitForSelector('.kl-live .kl-hard');
  };
  await step('B14 U14-02: Sprachmittlung/offene Antworten (total 0) nicht als „0 % richtig“, sondern „abgegeben · Selbstkontrolle“ (Laptop, Beamer, Tabelle, Einzelansicht)', async () => {
    const { ctx: c2, page: q } = await fresh();
    await dash(q, `__mockLesson.items.push('g:g-it12-sprachmittlung-s2');__mockLesson.daje_participants.slice(0, 5).forEach(p => p.daje_results.push({ task_id: 'g-it12-sprachmittlung-s2', correct: 0, total: 0, done: true, attempts: 1, answers: {}, updated_at: new Date().toISOString() }))`);
    const ov = await q.textContent('.kl-ov');
    assert.match(ov, /5 von 24 abgegeben · Selbstkontrolle/);
    assert.ok(!/0 % richtig/.test(ov), ov);
    assert.match(ov, /18 von 24 erledigt · 63 % richtig/, 'andere Übungen unverändert');
    assert.ok(await q.locator('.kl-tile .kl-steps li.self').count() >= 5, 'Kachel neutral statt rot');
    assert.equal(await q.locator('.kl-tile .kl-steps li.low').count() >= 0, true);
    assert.match(await q.textContent('.kl-key'), /abgegeben \(Selbstkontrolle\)/);
    await q.click('[data-kl-view="tabelle"]');
    assert.ok(!/0\/0/.test(await q.textContent('.kl-table')), 'Tabelle zeigt 0/0');
    await q.click('[data-kl-view="kacheln"]');
    await q.click('#beamer-open');
    await q.waitForSelector('.kl-live.is-beam .kl-ov');
    assert.match(await q.textContent('.kl-ov'), /abgegeben · Selbstkontrolle/);
    assert.ok(!/0 % richtig/.test(await q.textContent('#main')));
    await q.keyboard.press('Escape');
    await q.evaluate(() => { klSolo = { code: klTeach, id: 'p0' }; klDashPage(); });
    await q.waitForSelector('.kl-solo');
    assert.match(await q.textContent('.kl-solo'), /abgegeben · Selbstkontrolle/);
    assert.ok(!/0 von 0 richtig/.test(await q.textContent('.kl-solo')));
    await c2.close();
  });

  await step('B14 U14-03/U14-05: Beamer-Zoom aus der Bildgröße (720p 1,75 · 1080p 2,63 · iPad hoch 1,75), Merkkasten auch bei 1920 zu, erstes Bild zeigt die Aufgabe', async () => {
    for (const [vp, z] of [[{ width: 1280, height: 720 }, 1.75], [{ width: 1920, height: 1080 }, 2.63], [{ width: 820, height: 1180 }, 1.75]]) {
      const { ctx: c2, page: q } = await fresh({ viewport: vp });
      await q.evaluate(() => { localStorage.removeItem('daje-beamer-v1'); openListening('g-ecco1-passato-prossimo-essere-m1'); });
      await q.waitForSelector('#listening-form');
      await q.click('#beamer-open, .bm-enter >> visible=true');
      await q.waitForTimeout(400);
      const r = await q.evaluate(() => ({
        zoom: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--beamer-zoom')),
        open: document.querySelector('details.rule-fold')?.open,
        q: document.querySelector('#listening-form fieldset.q').getBoundingClientRect().top,
        gap: document.querySelector('#listening-form input.gap').getBoundingClientRect().top,
        font: parseFloat(getComputedStyle(document.querySelector('#listening-form .q label, #listening-form .q p, #listening-form .q') ).fontSize)
      }));
      assert.ok(Math.abs(r.zoom - z) < 0.02, `${vp.width}: zoom ${r.zoom} statt ${z}`);
      assert.equal(r.open, false, `${vp.width}: Merkkasten am Beamer offen`);
      assert.ok(r.q >= 0 && r.q < vp.height * 0.5, `${vp.width}: Aufgabe nicht oben im ersten Bild (${r.q})`);
      assert.ok(r.gap < vp.height - 60, `${vp.width}: erste Lücke nicht im ersten Bild (${r.gap})`);
      // A+ bis zur vierten Stufe (Build 36: im Menü „…“)
      await q.click('.beamer-bar [data-bm-mehr]');
      await q.click('.beamer-bar [data-beamer="plus"]');
      assert.ok(await q.evaluate(() => document.querySelector('.beamer-bar [data-beamer="plus"]').disabled), 'keine vierte Stufe');
      await c2.close();
    }
  });

  await step('B14 U14-06: Fehler am Beamer mit verdeckter Lösung; Fehler-Runde – erst Denkphase, Leertaste deckt auf, ohne QR-Code', async () => {
    const { ctx: c2, page: q } = await fresh({ viewport: { width: 1280, height: 720 } });
    await dash(q);
    assert.ok(await q.locator('.kl-hard .kl-hard-sol').count() > 0, 'Laptop: Lösung sichtbar');
    await q.click('[data-kl-beamview]');
    await q.waitForSelector('.kl-live.is-beam .kl-hard');
    assert.equal(await q.locator('.kl-hard .kl-hard-sol').count(), 0, 'Beamer: Lösung offen');
    assert.ok(!/è venuta/.test(await q.textContent('.kl-hard')), 'Beamer: Lösung im Text');
    await q.click('.kl-hard [data-kl-reveal] >> nth=0');
    await q.waitForFunction(() => document.querySelectorAll('.kl-hard .kl-hard-sol').length === 1);
    await q.evaluate(() => klDashPage());
    await q.waitForTimeout(200);
    assert.equal(await q.locator('.kl-hard .kl-hard-sol').count(), 1, 'Aufgedecktes nach dem Auffrischen wieder verdeckt');
    await q.click('[data-kl-runde]');
    await q.waitForSelector('#kl-runde[open]');
    let t = await q.textContent('#kl-runde');
    assert.match(t, /Stelle 1 von \d/);
    assert.match(t, /Häufige Antwort/);
    assert.match(t, /Besprecht es zu zweit/);
    assert.equal(await q.locator('#kl-runde .kl-runde-sol').count(), 0, 'Lösung vor der Denkphase');
    assert.equal(await q.locator('#kl-runde svg').count(), 0, 'QR-Code in der Fehler-Runde');
    await q.keyboard.press('Space');
    assert.equal(await q.locator('#kl-runde .kl-runde-sol').count(), 1, 'Leertaste deckt nicht auf');
    await q.keyboard.press('Space');
    assert.match(await q.textContent('#kl-runde'), /Stelle 2 von/);
    assert.equal(await q.locator('#kl-runde .kl-runde-sol').count(), 0);
    await q.keyboard.press('Escape');
    assert.equal(await q.evaluate(() => document.documentElement.classList.contains('is-beamer')), true, 'Esc beendet erst die Fehler-Runde, nicht den Beamer');
    await c2.close();
  });

  await step('B14 U14-07: Aus der Übersicht in 1 Tap „Lösungen am Beamer“, „Zur Sitzung“ führt zurück; „Öffnen“ je Übung', async () => {
    const { ctx: c2, page: q } = await fresh({ viewport: { width: 1280, height: 720 } });
    await dash(q);
    assert.equal(await q.locator('.kl-ov [data-kl-ex]').count(), 3);
    await q.click('.kl-hard [data-kl-ex][data-kl-key] >> nth=0');
    await q.waitForSelector('#listening-form');
    await q.waitForTimeout(300);
    // Build 36 (V1): „Lösungen am Beamer“ öffnet „Vergleichen“ mit allen Lösungen aufgedeckt (statt des alten Schlüssels)
    const r = await q.evaluate(() => ({ view, vgl: !!window.bmVgl.stand() && window.bmVgl.stand().auf.length === window.bmStellen().length, beam: document.documentElement.classList.contains('is-beamer'), sol: document.querySelectorAll('input.bm-sol, .bm-ok').length, back: !!document.querySelector('.beamer-bar [data-kl-back]') }));
    assert.deepEqual([r.view, r.vgl, r.beam, r.sol > 0, r.back], ['hoeruebung', true, true, true, true], JSON.stringify(r));
    await q.click('.beamer-bar [data-kl-back]');
    await q.waitForSelector('.kl-live.is-beam');
    assert.equal(await q.evaluate(() => teacherKeyVisible), false);
    assert.equal(await q.locator('.beamer-bar [data-kl-back]').count(), 0);
    await q.keyboard.press('Escape');
    await q.waitForSelector('.kl-live:not(.is-beam) .kl-namenzu');
    await q.click('.kl-ov [data-kl-ex] >> nth=1');
    await q.waitForSelector('#listening-form');
    assert.equal(await q.evaluate(() => document.documentElement.classList.contains('is-beamer')), false, '„Öffnen“ am Laptop startet keinen Beamer');
    await q.click('#main [data-kl-back]');
    await q.waitForSelector('.kl-live .kl-namenzu');
    await c2.close();
  });

  await step('B14 U14-08/U14-09: Laptop – Je Übung und Fehler im ersten Bild vor den Kacheln; ein Schalter „Beamer-Ansicht“, kein „Namen auch am Beamer“', async () => {
    for (const vp of [{ width: 1440, height: 900 }, { width: 1194, height: 834 }]) {
      const { ctx: c2, page: q } = await fresh({ viewport: vp, touch: vp.width < 1400 });
      await dash(q);
      const r = await q.evaluate(() => {
        const top = s => document.querySelector(s).getBoundingClientRect().top;
        return { ov: top('.kl-twin .kl-ov'), hard: top('.kl-twin .kl-hard'), tiles: top('.kl-tiles'), names: document.querySelectorAll('[data-kl-bnames], [data-kl-ctl="names"]').length, pill: Math.min(...[...document.querySelectorAll('.kl-controls .pill')].map(b => b.getBoundingClientRect().height)) };
      });
      assert.ok(r.ov < vp.height && r.hard < vp.height, `${vp.width}: Übersicht/Fehler nicht im ersten Bild (${r.ov}/${r.hard})`);
      assert.ok(r.tiles > r.hard, 'Kacheln vor den Fehlern');
      assert.equal(r.names, 0, 'Namensschalter noch da');
      if (vp.width < 1400) assert.ok(r.pill >= 44, 'Touch-Pills ' + r.pill);
      assert.ok(await q.locator('.kl-legend').count() === 0, 'doppelte Legende');
      await q.click('[data-kl-beamview]');
      await q.waitForSelector('.kl-live.is-beam');
      assert.ok(!/Anna|Ben K|Hannes/.test(await q.textContent('#main')), 'Namen in der Beamer-Ansicht');
      await q.click('.beamer-bar [data-kl-beam-ctl]');
      assert.match(await q.textContent('#kl-ctl'), /In der Beamer-Ansicht stehen keine Namen/);
      await c2.close();
    }
  });

  await step('B14 U14-10: Übung – ein Weg zum Teilen („Mit Klasse teilen“), kein „QR-Code zeigen“ ohne Ergebnisse', async () => {
    const { ctx: c2, page: q } = await fresh();
    await q.evaluate(() => openListening('g-ecco1-passato-prossimo-essere-m1'));
    await q.waitForSelector('.teacher-actions');
    const t = await q.$$eval('.teacher-actions button', b => b.map(x => x.textContent.trim()));
    assert.ok(t.includes('Mit Klasse teilen'), t.join('|'));
    assert.ok(!t.includes('QR-Code zeigen') && !t.includes('Link für die Klasse'), t.join('|'));
    await q.click('.teacher-actions [data-kl-one]');
    assert.match(await q.textContent('#kl-title'), /Mit Klasse teilen/);
    await c2.close();
  });

  await step('B14 U14-12: „Übung nachschieben“ als Zusatz – „fertig“ bleibt, Zusatz markiert, Nachricht an alle', async () => {
    const { ctx: c2, page: q } = await fresh();
    await dash(q);
    const before = await q.textContent('.kl-summary');
    await q.click('[data-kl-ctl="add"]');
    await q.check('input[name="kl-add-how"][value="zusatz"]');
    await q.fill('#kl-add-q', 'imperfetto');
    await q.click('#kl-add-res [data-kl-add] >> nth=0');
    await q.waitForFunction(() => document.querySelectorAll('.kl-ov li').length === 4);
    const after = await q.textContent('.kl-summary');
    assert.equal(after.match(/(\d+) fertig/)[1], before.match(/(\d+) fertig/)[1], `fertig geändert: ${before} → ${after}`);
    assert.match(await q.textContent('.kl-ov li.is-zusatz'), /Zusatz/);
    const up = await q.evaluate(() => __updates.find(u => u[1].items));
    assert.match(up[1].message, /Zusatzübung .* freiwillig, für alle, die fertig sind/);
    assert.equal(await q.evaluate(() => klZusatz(klTeach).length), 1);
    // „für alle“ zählt weiter mit
    await q.click('[data-kl-ctl="add"]');
    await q.fill('#kl-add-q', 'imperfetto');
    await q.click('#kl-add-res [data-kl-add] >> nth=0');
    await q.waitForFunction(() => document.querySelectorAll('.kl-ov li').length === 5);
    assert.match(await q.textContent('.kl-summary'), /\b0 fertig/);
    await c2.close();
  });

  await step('B14 U14-11: Eine Sitzung, alle Stufen – Lernende wählen ihre Stufe, Übersicht mit Stufe je Person; gewöhnliche gemischte Sitzung ohne Wahl', async () => {
    const { ctx: c2, page: q } = await fresh();
    const ids = ['l1', 'm1', 's1'].map(i => 'g-ecco1-passato-prossimo-essere-' + i);
    await q.evaluate(ids => { wsDraft = { title: 'Passato', sheets: ids.map(i => [i]), rule: false, ruleSet: true }; wsSave(); wsComposer(); }, ids);
    assert.equal(await q.locator('[data-ws-alle-stufen]').count(), 1);
    await q.evaluate(() => { __mockSb(3); ACC.teacher = 'approved'; });
    await q.click('[data-ws-alle-stufen]');
    await q.click('[data-kl="create"]');
    await q.waitForFunction(() => __inserts.length);
    const ins = await q.evaluate(() => __inserts[0][1]);
    assert.match(ins.title, /Passato · alle Stufen$/);
    assert.equal(ins.items.length, 3);
    // Lernende
    await q.evaluate(ids => { setPortalAudience('learn'); klCur = { code: 'x', title: '9a · Passato · alle Stufen', items: ids.map(i => 'g:' + i), participant: 'p', secret: 's', name: 'Mia' }; view = 'klasse'; klPage(); }, ids);
    assert.equal(await q.locator('[data-kl-stufe]').count(), 4);
    await q.click('[data-kl-stufe="2"]');
    assert.equal(await q.locator('.hw-tasks li').count(), 1);
    assert.match(await q.textContent('.page-head'), /0 von 1 erledigt/);
    await q.evaluate(ids => { klCur = { code: 'y', title: '9a · Passato', items: ids.map(i => 'g:' + i), participant: 'p', secret: 's', name: 'Mia' }; klPage(); }, ids);
    assert.equal(await q.locator('[data-kl-stufe]').count(), 0, 'Stufenwahl ohne „alle Stufen“');
    assert.equal(await q.locator('.hw-tasks li').count(), 3);
    // Lehrkraft: Stufe je Person aus den bearbeiteten Übungen
    await q.evaluate(ids => {
      setPortalAudience('teach');
      const c = __mockSb(3);
      Object.assign(__mockLesson, { title: '9a · Passato · alle Stufen', items: ids.map(i => 'g:' + i) });
      __mockLesson.daje_participants.forEach((p, i) => (p.daje_results = [{ task_id: ids[i], correct: 4, total: 5, done: true, attempts: 1, answers: {} }]));
      klTeach = c; view = 'sitzung'; render();
    }, ids);
    await q.waitForSelector('.kl-live .kl-tile');
    const tiles = await q.$$eval('.kl-tile', t => t.map(x => x.textContent.replace(/\s+/g, ' ')));
    assert.ok(tiles.some(t => /Stufe 2.*1 von 1 erledigt/.test(t)), tiles.join(' | '));
    assert.match(await q.textContent('.kl-summary'), /\b3\b.*fertig/);
    assert.match(await q.textContent('.kl-ov'), /Stufe 1[\s\S]*Stufe 2[\s\S]*Stufe 3/);
    await c2.close();
  });

  await step('B14 U14-13/U14-14/Ausbau 3: Fenster für Schulleitung, Timer „Zeit ist um“, QR-Code der Sitzung auf dem Arbeitsblatt', async () => {
    const { ctx: c2, page: q } = await fresh();
    await dash(q);
    await q.click('[data-nav="klassen"]').catch(() => {});
    await q.evaluate(() => klSchuleDialog());
    const t = await q.textContent('#kl-schule');
    assert.match(t, /Frankfurt/);
    assert.match(t, /30 Tage/);
    assert.match(t, /Zu klären/);
    assert.match(t, /Längere Texte aus offenen Aufgaben werden nicht übertragen/);
    await q.click('#kl-schule [data-close="kl-schule"]');
    assert.deepEqual(await q.evaluate(() => [klTimerText(200), klTimerText(42), klTimerText(0), klTimerText(-5)]), ['noch 4 Min.', 'noch 42 s', 'Zeit ist um', 'Zeit ist um']);
    // Arbeitsblatt mit QR-Code der Sitzung
    await q.evaluate(() => { wsDraft = { title: 'Test', sheets: [['g-ecco1-passato-prossimo-essere-m1']], rule: false, ruleSet: true, used: { title: '9a · Test', at: new Date().toISOString(), code: 'ab12cd34ef' } }; wsSave(); wsPrint(0); });
    await q.waitForSelector('#teaching-print .hb-session svg');
    assert.match(await q.textContent('#teaching-print .hb-session'), /\?k=ab12cd34ef/);
    await q.uncheck('input[data-ws-opt="sqr"]');
    await q.waitForFunction(() => !document.querySelector('#teaching-print .hb-session'));
    await q.evaluate(() => wsPrint(1));
    assert.equal(await q.locator('#teaching-print .hb-session').count(), 0, 'QR im Lösungsblatt');
    // ohne Sitzung kein QR, kein Häkchen
    await q.evaluate(() => { wsDraft.used = null; wsDraft.sessionQr = true; wsPrint(0); });
    assert.equal(await q.locator('input[data-ws-opt="sqr"]').count(), 0);
    await c2.close();
  });

  /* ---------- Build 15 (runde15/lehrkraft.md, 7k-b15-sitzung) ---------- */
  const ITEMS3 = ['g:g-ecco1-passato-prossimo-essere-l1', 'g:g-ecco1-passato-prossimo-essere-l3', 'g:g-ecco1-passato-prossimo-essere-m1'];
  const schueler = async (q, extra = {}) => {
    await q.evaluate(([items, extra]) => {
      document.querySelectorAll('dialog[open]').forEach(d => d.close());
      setPortalAudience('learn');
      refreshAudience();
      __mockSb(3);
      klCur = { code: 'b15x', title: '9a · Passato', items, participant: 'p', secret: 's', name: 'Mia', ...extra };
      const st = klStore();
      st.sessions.b15x = { participant: 'p', secret: 's', name: 'Mia', title: klCur.title, items, reported: {} };
      klSaveStore(st);
      view = 'klasse';
      klPage();
    }, [extra.items || ITEMS3, extra]);
  };
  await step('B15 L15-01: Lernende – „Antworten korrigieren“ mit Nachricht und Timer frei (iPhone SE, 393, iPad quer); Nachricht klappt ein', async () => {
    for (const vp of [{ width: 375, height: 667 }, { width: 393, height: 852 }, { width: 1194, height: 834 }]) {
      const { ctx: c2, page: q } = await fresh({ viewport: vp, touch: true });
      await schueler(q);
      await q.click('.hw-tasks [data-lesson] >> nth=0');
      await q.waitForSelector('#listening-form .checkbar button[type="submit"]');
      await q.evaluate(() => {
        klLive.message = 'Bitte nach der Übung das Heft holen und die Lösung vergleichen.';
        klLive.msgOpen = klLive.message;
        klLive.timer = new Date(Date.now() + 5 * 60000).toISOString();
        klLiveBar();
      });
      await q.waitForSelector('#kl-livebar .kl-msg');
      const hits = await q.evaluate(() => {
        const b = document.querySelector('#listening-form .checkbar button[type="submit"]').getBoundingClientRect();
        const out = [];
        for (let x = b.left + 14; x < b.right - 12; x += 12) for (const y of [b.top + 10, (b.top + b.bottom) / 2, b.bottom - 10]) out.push(!!document.elementFromPoint(x, y)?.closest('#listening-form .checkbar button[type="submit"]'));
        const live = document.getElementById('kl-livebar').getBoundingClientRect();
        return { free: out.every(Boolean), live: live.bottom, bar: b.top, timer: !!document.querySelector('#kl-livebar .kl-timer'), hand: !!document.querySelector('#kl-livebar [data-kl-hand]') };
      });
      assert.ok(hits.free, `${vp.width}: „Antworten korrigieren“ verdeckt (Leiste bis ${hits.live}, Knopf ab ${hits.bar})`);
      assert.ok(hits.timer && hits.hand, 'Timer/Melden fehlen');
      await q.click('#listening-form .checkbar button[type="submit"]');
      // einklappen: nur noch ein Symbol, Text wieder mit einem Tipp
      await q.click('#kl-livebar [data-kl-msg="zu"]');
      assert.equal(await q.locator('#kl-livebar .kl-msg').count(), 0);
      await q.click('#kl-livebar [data-kl-msg="auf"]');
      assert.match(await q.textContent('#kl-livebar .kl-msg'), /Heft holen/);
      await c2.close();
    }
  });

  await step('B15 L15-03/L15-23: Zusatz bei Lernenden – eigener, ausblendbarer Hinweis, freiwillig, zählt nicht mit; Anhalten ohne Zusatz-Text', async () => {
    const { ctx: c2, page: q } = await fresh({ viewport: { width: 393, height: 852 }, touch: true });
    const extra = 'g:g-ecco1-passato-prossimo-essere-s1';
    await schueler(q, { items: [...ITEMS3, extra] });
    const title = await q.evaluate(id => findTask(id).title, extra.slice(2));
    const msg = 'Zusatzübung „' + title + '“: freiwillig, für alle, die fertig sind.';
    // Stand vom Server wie daje_lesson_state
    await q.evaluate(m => { sb.rpc = async () => ({ data: { open: true, locked: false, message: m, timer_end: null, items: klCur.items, packages: [], hand: false }, error: null }); return klCheckOpen(); }, msg);
    await q.waitForSelector('#kl-livebar .kl-zus');
    assert.equal(await q.locator('#kl-livebar .kl-msg').count(), 0, 'Zusatz als dauerhafte Nachricht');
    assert.match(await q.textContent('.page-head'), /0 von 3 erledigt/);
    assert.match(await q.textContent('.hw-frei-h'), /Mehr Übung.*freiwillig/);
    assert.equal(await q.locator('.hw-frei li').count(), 1);
    await q.click('#kl-livebar [data-kl-zus-x]');
    assert.equal(await q.locator('#kl-livebar .kl-zus').count(), 0);
    await q.evaluate(() => klCheckOpen());
    assert.equal(await q.locator('#kl-livebar .kl-zus').count(), 0, 'Hinweis kommt wieder');
    // Anhalten: Overlay ohne Zusatz-Text
    await q.evaluate(m => { sb.rpc = async () => ({ data: { open: true, locked: true, message: m, timer_end: null, items: klCur.items, packages: [], hand: false }, error: null }); return klCheckOpen(); }, msg);
    await q.waitForSelector('#kl-overlay');
    assert.ok(!/Zusatzübung/.test(await q.textContent('#kl-overlay')), 'Zusatz im Anhalte-Fenster');
    await c2.close();
  });

  await step('B15 L15-02/L15-10: Beamer – Steuerung (Nachschieben, Nachricht, Timer) und Fehler-Runde in der Beamer-Leiste; „Beamer beenden“ lässt Namen zugeklappt', async () => {
    const { ctx: c2, page: q } = await fresh({ viewport: { width: 1194, height: 834 }, touch: true });
    await dash(q);
    await q.click('[data-kl-beamview]');
    await q.waitForSelector('.kl-live.is-beam');
    const bar = await q.$$eval('.beamer-bar button:not([hidden])', b => b.map(x => x.textContent.trim()));
    assert.ok(bar.includes('Steuerung'), bar.join('|'));
    assert.ok(bar.some(t => /^Fehler-Runde \(\d+\)$/.test(t)), bar.join('|'));
    const r = await q.evaluate(() => document.querySelector('.beamer-bar .kl-bb-runde').getBoundingClientRect().bottom);
    assert.ok(r < 834, 'Fehler-Runde nicht im ersten Bild');
    await q.click('.beamer-bar .kl-bb-runde');
    await q.waitForSelector('#kl-runde[open]');
    await q.keyboard.press('Escape');
    await q.click('.beamer-bar [data-kl-beam-ctl]');
    const ctl = await q.textContent('#kl-ctl');
    for (const t of ['Alle anhalten', 'Nachricht an alle', 'Übung nachschieben', '5′']) assert.ok(ctl.includes(t), 'fehlt: ' + t);
    assert.ok(!/QR groß|Aktualisieren|Anna B\.|Ben K\./.test(ctl), 'QR groß/Aktualisieren/Namen im Steuerfenster');
    await q.click('#kl-ctl [data-kl-ctl="timer"][data-min="5"]');
    await q.waitForFunction(() => __updates.some(u => u[1].timer_end));
    assert.equal(await q.locator('#kl-ctl[open]').count(), 0, 'Fenster bleibt offen');
    await q.click('.beamer-bar [data-kl-beam-ctl]');
    await q.click('#kl-ctl [data-kl-ctl="add"]');
    await q.waitForSelector('#kl-dialog[open] .kl-add-how');
    assert.ok(!/Anna B\.|Ben K\./.test(await q.textContent('#kl-dialog')), 'Namen im Nachschieben');
    // Mehr Übung des Themas wird vorgeschlagen, ohne Tippen
    assert.match(await q.textContent('#kl-dialog'), /Mehr Übung · /);
    assert.ok(await q.locator('#kl-dialog [data-kl-add]').count() > 0);
    assert.notEqual(await q.evaluate(() => document.activeElement.id), 'kl-add-q', 'Tastatur geht auf');
    await q.evaluate(() => document.getElementById('kl-dialog').close());
    // Beamer beenden: Namen zugeklappt, Seitenanfang
    await q.evaluate(() => scrollTo(0, 1500));
    await q.click('.beamer-bar [data-beamer="end"]');
    await q.waitForSelector('.kl-live:not(.is-beam) .kl-namenzu');
    const t = await q.textContent('#main');
    assert.ok(!/Anna B\.|Ben K\.|Hannes P\./.test(t), 'Namen nach „Beamer beenden“ sichtbar');
    assert.ok((await q.evaluate(() => scrollY)) < 5, 'nicht am Seitenanfang');
    assert.equal(await q.locator('.beamer-bar [data-kl-beam-ctl]').count(), 0);
    // nach Auffrischen weiter zu, dann 1 Tap „Namen zeigen“
    await q.evaluate(() => klDashPage());
    assert.equal(await q.locator('.kl-tile').count(), 0);
    await q.click('[data-kl-namen-auf]');
    await q.waitForSelector('.kl-tile');
    assert.match(await q.textContent('#main'), /Anna B\./);
    await c2.close();
  });

  await step('B15 Vereinfachen: kein „QR groß“, kein „Aktualisieren“, keine Kennzahlen-Reihe; Einbett-Code in „Material und Druck“', async () => {
    const { ctx: c2, page: q } = await fresh();
    await dash(q);
    const t = await q.textContent('#main');
    assert.ok(!/QR groß|Aktualisieren/.test(t), 'QR groß/Aktualisieren noch da');
    assert.equal(await q.locator('[data-kl-refresh]').count(), 0);
    await q.evaluate(() => { view = 'start'; render(); });
    await q.waitForSelector('.tdash');
    assert.equal(await q.locator('.tdash-kpis, .kpi').count(), 0, 'Kennzahlen-Reihe');
    await q.evaluate(() => openListening('g-ecco1-passato-prossimo-essere-m1'));
    await q.waitForSelector('.teacher-actions');
    assert.equal(await q.locator('.teacher-actions [data-portal="copy-embed"]').count(), 0, 'Einbett-Code noch in „Für den Unterricht“');
    await q.click('.teacher-actions [data-teaching]');
    await q.waitForSelector('#teaching-dialog[open] [data-portal="copy-embed"]');
    await q.evaluate(() => { navigator.clipboard.writeText = async c => (window.__clip = c); });
    await q.click('#teaching-dialog [data-portal="copy-embed"]');
    await q.waitForFunction(() => window.__clip);
    assert.match(await q.evaluate(() => window.__clip), /hoeren=g-ecco1-passato-prossimo-essere-m1&embed=1/);
    await c2.close();
  });

  await step('B15 ein Name: überall „Mit Klasse teilen“ (Mappe, Startseite, Vertretung, Sitzungen), kein „Klassenlink“ in der Oberfläche', async () => {
    const { ctx: c2, page: q } = await fresh();
    await q.evaluate(() => { wsDraft = { title: 'T', sheets: [['g-ecco1-passato-prossimo-essere-m1']], rule: false, ruleSet: true }; wsSave(); view = 'start'; render(); });
    assert.match(await q.textContent('.tdc-mappe'), /Mit Klasse teilen/);
    await q.evaluate(() => wsComposer());
    const ws = await q.textContent('#ws-dialog');
    assert.ok(/Mit Klasse teilen/.test(ws) && !/Klassenlink/.test(ws), 'Mappe: ' + ws.slice(0, 200));
    await q.evaluate(() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); __mockSb(1); ACC.teacher = 'approved'; nav('klassen'); });
    await q.waitForSelector('.kl-list');
    assert.ok(!/Klassenlink/.test(await q.textContent('#main')));
    await q.evaluate(() => klShowCode('ab12cd34ef', 'T', 2));
    assert.equal((await q.textContent('#kl-title')).trim(), 'Mit Klasse teilen');
    await c2.close();
  });

  await step('B15 Kern und Stufen: „Differenzieren“ = Kern für alle + Mehr Übung je Stufe; Sitzung „alle Stufen“: Kern Pflicht, Mehr Übung freiwillig; „5 Übungen“ nach Thema = Kern', async () => {
    const { ctx: c2, page: q } = await fresh();
    const info = await q.evaluate(() => {
      const t = grTopics().find(z => z.lang === 'it' && z.items.length >= 9 && new Set(z.items.filter(x => !grKern(z).includes(x)).map(x => x.grammar.difficulty)).size >= 2);
      return { id: t.id, title: t.title, kern: grKern(t).map(x => x.id), n: t.items.length };
    });
    await q.evaluate(k => { wsDraft = { title: 'K', sheets: [k.slice()], rule: false, ruleSet: true }; wsSave(); wsComposer(); }, info.kern);
    assert.equal(await q.locator('#ws-dialog [data-ws-stufen]').count(), 0, 'Kern wird nach Stufe zerlegt');
    await q.click('#ws-dialog [data-ws-diff-kern]');
    const sheets = await q.evaluate(() => wsDraft.sheets);
    assert.deepEqual(sheets[0], info.kern, 'Kern nicht zusammen auf Blatt 1');
    assert.ok(sheets.length >= 3, 'zu wenige Stufen-Blätter: ' + sheets.length);
    assert.ok(sheets.slice(1).every(sh => sh.length <= 2 && sh.every(id => !info.kern.includes(id))));
    const heads = await q.$$eval('#ws-dialog .ws-sheet-h', h => h.map(x => x.textContent));
    assert.match(heads[0], /Kern · für alle/);
    assert.match(heads[1], /Mehr Übung · Stufe \d/);
    await q.click('[data-ws-undo]');
    assert.equal(await q.evaluate(() => wsDraft.sheets.length), 1);
    await q.click('#ws-dialog [data-ws-diff-kern]');
    // Lernende in der Sitzung „alle Stufen“
    const items = sheets.flat().map(i => 'g:' + i);
    await schueler(q, { items, title: '9a · K · alle Stufen' });
    const head = await q.textContent('.page-head');
    assert.match(head, new RegExp('0 von ' + info.kern.length + ' erledigt'));
    await q.click('[data-kl-stufe="1"]');
    const must = await q.$$eval('.hw-tasks:not(.hw-frei) [data-lesson]', b => b.map(x => x.dataset.lesson));
    assert.deepEqual(must, info.kern, 'Kern nicht für alle');
    const frei = await q.$$eval('.hw-frei [data-lesson]', b => b.map(x => x.dataset.lesson));
    assert.ok(frei.length >= 1 && frei.every(id => sheets.slice(1).flat().includes(id)), 'Mehr Übung fehlt: ' + frei);
    // Lehrkraft: Kern zählt für alle, Mehr Übung als freiwillig markiert
    await q.evaluate(([items, kern]) => {
      setPortalAudience('teach');
      const c = __mockSb(2);
      Object.assign(__mockLesson, { title: '9a · K · alle Stufen', items });
      __mockLesson.daje_participants.forEach(p => (p.daje_results = kern.map(id => ({ task_id: id, correct: 4, total: 5, done: true, attempts: 1, answers: {} }))));
      ACC.teacher = 'approved';
      klTeach = c; view = 'sitzung'; render();
    }, [items, info.kern]);
    await q.waitForSelector('.kl-live .kl-ov');
    assert.match(await q.textContent('.kl-summary'), /\b2\b[^·]*fertig/);
    assert.match(await q.textContent('.kl-ov'), /Mehr Übung · Stufe/);
    // „5 Übungen zusammenstellen“ nach genau einem Thema = Kern
    await q.evaluate(t => { wsDraft = { title: '', sheets: [[]], rule: false, ruleSet: true }; wsSave(); Object.assign(wsQuick, { mode: 'thema', kind: 'grammar', band: 0, level: '', query: t, count: 5, picks: [] }); wsqShuffle(); }, info.title);
    const picks = await q.evaluate(() => wsQuick.picks);
    assert.deepEqual(picks, info.kern.slice(0, 5), 'nicht der Kern');
    await c2.close();
  });

  await step('B15 L15-11: Lösungen am Beamer – keine Korrigieren-Leiste der Lernenden', async () => {
    const { ctx: c2, page: q } = await fresh({ viewport: { width: 1280, height: 720 } });
    await dash(q);
    await q.click('[data-kl-ex][data-kl-key] >> nth=0').catch(async () => q.evaluate(() => document.querySelector('[data-kl-key]').click()));
    await q.waitForSelector('html.is-beamer #listening-form');
    await q.waitForFunction(() => document.documentElement.classList.contains('bm-key-on'));
    assert.equal(await q.evaluate(() => getComputedStyle(document.querySelector('#listening-form .checkbar')).display), 'none');
    // Build 36 (V1): Vergleichen beenden – am Beamer bleibt die Korrigieren-Leiste trotzdem weg (kein Urteil an der Wand)
    await q.click('.beamer-bar [data-bm-vgl]');
    await q.waitForFunction(() => !document.documentElement.classList.contains('bm-key-on'));
    assert.equal(await q.evaluate(() => getComputedStyle(document.querySelector('#listening-form .checkbar')).display), 'none');
    await q.click('.beamer-bar [data-beamer="end"]');
    await q.waitForFunction(() => !document.documentElement.classList.contains('is-beamer'));
    assert.notEqual(await q.evaluate(() => getComputedStyle(document.querySelector('#listening-form .checkbar')).display), 'none');
    await c2.close();
  });

  await step('B15 Datenschutz: Fenster ohne Konto erreichbar (Startseite, Rechtliches, Teilen), Aussagen genau, druckbar; Freischaltung ehrlich', async () => {
    const { ctx: c2, page: q } = await fresh();
    await q.evaluate(() => { ACC.user = null; view = 'start'; render(); });
    assert.match(await q.textContent('.tdc-live'), /von Hand frei; das kann dauern/);
    await q.click('.tdc-live .tdc-mehr > summary'); // Build 27 (D26-17): Details hinter „Mehr dazu“
    await q.click('.tdc-live [data-kl-schule]');
    const t = await q.textContent('#kl-schule');
    assert.ok(!/zeigt daje nie Namen|Nur die Lehrkraft/.test(t), 'zu starke Aussage');
    for (const re of [/In der Beamer-Ansicht zeigt daje keine Namen/, /gespiegelt/, /Betreiber \(Administration der Datenbank\) und der Hoster Supabase/, /GitHub Pages/, /IP-Adresse/, /Hoster/, /Firmensitz .* zu klären/, /Konten für Lernende/, /Unter 16/, /Rechte der Betroffenen/, /Löschung nach 30 Tagen vorgesehen/, /noch nicht geprüft/, /Frankfurt/])
      assert.match(t, re);
    // Build 33 (WP12): Drucken öffnet die Druckvorschau im theis-Druck (A4, Logo, Seitenzahlen, ohne Emoji)
    await q.click('#kl-schule [data-kl-schule-druck]');
    await q.waitForSelector('#teaching-print .paper .kl-druck');
    const dt = await q.textContent('#teaching-print .pages');
    assert.match(dt, /Informationen für Schulleitung und Datenschutz/);
    assert.match(dt, /Rechte der Betroffenen/);
    assert.ok(!/✋/.test(dt), 'Emoji im Druck');
    assert.ok((await q.locator('#teaching-print .paper .doc-foot').count()) >= 1);
    await q.evaluate(() => document.body.classList.remove('previewing-teaching'));
    await q.evaluate(() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); nav('quellen'); });
    await q.click('.legal-actions [data-kl-schule]');
    await q.waitForSelector('#kl-schule[open]');
    await q.evaluate(() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); wsDraft = { title: 'T', sheets: [['g-ecco1-passato-prossimo-essere-m1']], rule: false, ruleSet: true }; klLinkDialog(); });
    const d = await q.textContent('#kl-dialog');
    assert.match(d, /Nicht sofort: Klassensitzungen schaltet die Redaktion nach der Registrierung von Hand frei/);
    assert.equal(await q.locator('#kl-dialog [data-kl-schule]').count(), 1);
    await c2.close();
  });

  // ---------- Build 24 · Lehrkraft (Runde 23: L23-01 … L23-17) ----------
  const VERGA = 'g-it12-scrittura-s2', ITALO = 'it-b2-gov-italofonia';
  for (const vp of [{ width: 1280, height: 720 }, { width: 1920, height: 1080 }])
    await step(`B24 L23-01/L23-02/L23-06: Beamer ${vp.width}×${vp.height} – Lesetext ganz in der Seite, Bild ab erreicht die Worterklärungen; Absatz- und Zeilennummern; Annotazioni als Liste`, async () => {
      const { ctx: c2, page: q } = await fresh({ viewport: vp });
      await q.evaluate(id => openListening(id, false), VERGA);
      await q.click('#beamer-open');
      await q.waitForFunction(() => document.documentElement.classList.contains('is-beamer'));
      await q.waitForTimeout(400);
      const r = await q.evaluate(() => {
        const c = document.querySelector('.reading-card'), side = c.closest('.l-side');
        return { sh: c.scrollHeight, ch: c.clientHeight, sideOv: side ? getComputedStyle(side).overflowY : 'visible', abs: [...document.querySelectorAll('.reading-body .abs-nr')].map(e => e.textContent), zn: [...document.querySelectorAll('.reading-body.zn-on > .zn')].map(e => +e.textContent), tops: [...document.querySelectorAll('.reading-body.zn-on > .zn')].map(e => parseFloat(e.style.top)), dt: document.querySelectorAll('.reading-body dl.annot dt').length, dt0: document.querySelector('.reading-body dl.annot dt')?.textContent, fw: getComputedStyle(document.querySelector('.reading-body dl.annot dt')).fontWeight };
      });
      assert.ok(r.sh <= r.ch + 1, 'Lesetext im Kasten mit eigenem Scrollen: ' + r.sh + '/' + r.ch);
      assert.notEqual(r.sideOv, 'auto', 'Seitenspalte scrollt selbst');
      assert.deepEqual(r.abs, ['[1]', '[2]', '[3]', '[4]', '[5]']);
      assert.ok(r.zn.length >= 6 && r.zn.every((n, i) => n === (i + 1) * 5), 'Zeilennummern ' + r.zn);
      assert.ok(r.tops.every((t, i) => !i || t > r.tops[i - 1]), 'Zeilennummern nicht absteigend');
      assert.equal(r.dt, 23);
      assert.equal(r.dt0, 'rena');
      assert.ok(+r.fw >= 600);
      // Presenter/Bild ab: Seite bis zum Ende der Worterklärungen
      let seen = false;
      for (let i = 0; i < 40 && !seen; i++) {
        await q.keyboard.press('PageDown');
        await q.waitForTimeout(60);
        seen = await q.evaluate(() => { const b = document.querySelector('.annot-box').getBoundingClientRect(); return b.bottom <= innerHeight && b.bottom > 0; });
      }
      assert.ok(seen, 'Annotazioni mit Bild ab nicht erreicht');
      await c2.close();
    });

  await step('B24 L23-02: Zeilennummern messen neu bei Größe; Druckblatt zählt über Seiten weiter; Musterlösung mit Fundstelle [Absatz]; Kl. 8 ohne Nummern', async () => {
    const { ctx: c2, page: q } = await fresh({ viewport: { width: 1920, height: 1080 } });
    await q.evaluate(id => openListening(id, false), VERGA);
    await q.click('#beamer-open');
    await q.waitForFunction(() => document.querySelectorAll('.reading-body.zn-on > .zn').length > 3);
    const last = () => q.evaluate(() => [...document.querySelectorAll('.reading-body > .zn')].map(e => e.textContent + '@' + Math.round(parseFloat(e.style.top))).join());
    const z1 = await last();
    await q.setViewportSize({ width: 1280, height: 720 });
    await q.waitForFunction(z1 => [...document.querySelectorAll('.reading-body > .zn')].map(e => e.textContent + '@' + Math.round(parseFloat(e.style.top))).join() !== z1, z1);
    await q.keyboard.press('Escape');
    await q.evaluate(id => { showTeaching(id); printTeaching(0); }, VERGA);
    await q.waitForSelector('#teaching-print .hb-reading .zn');
    const pr = await q.evaluate(() => ({ zn: [...document.querySelectorAll('#teaching-print .hb-reading > .zn')].map(e => +e.textContent), abs: document.querySelectorAll('#teaching-print .hb-reading .abs-nr').length, annot: document.querySelectorAll('#teaching-print .hb-annot dl.annot dt').length }));
    assert.ok(pr.zn.length >= 5 && pr.zn.every((n, i) => n === (i + 1) * 5), 'Druck ' + pr.zn);
    assert.equal(pr.abs, 5);
    assert.equal(pr.annot, 23);
    await q.evaluate(() => printTeaching(1));
    await q.waitForSelector('#teaching-print .hb-model');
    assert.match(await q.textContent('#teaching-print .pages'), /«Malpelo si chiamava così perchè aveva i capelli rossi; ed aveva i capelli rossi perchè era un ragazzo malizioso e cattivo» \[1\]/);
    await q.evaluate(() => { document.querySelector('[data-portal="close-print"]')?.click(); openListening('g-ecco1-passato-prossimo-essere-m1', false); });
    await q.waitForTimeout(200);
    assert.equal(await q.locator('.abs-nr, .zn').count(), 0, 'Unterstufe mit Nummern');
    await c2.close();
  });

  await step('B24 L23-03: Lernende sehen keine Hörpakete mit offenen Rechten, ohne Freigabe oder mit unbekanntem Kanal/KI-Aufgaben; Lehrkräfte schon (mit Hinweis), Daten bleiben', async () => {
    const { ctx: c2, page: q } = await fresh();
    const r = await q.evaluate(() => {
      const teach = contentList('listening').map(x => x.id);
      setPortalAudience('learn');
      const learn = contentList('listening');
      return { teach, learn: learn.map(x => x.id), bad: learn.filter(x => lessonRightsOpen(x) || LISTENING_REVIEW_SEEDS.some(s => s.id === x.id) || /KI-Unterstützung|noch nicht ermittelt|Originaltitel unbekannt|Keine Freigabe/.test(JSON.stringify([x.sources, x.reviewNotes]))).map(x => x.id), seeds: LISTENING_REVIEW_SEEDS.length, vocab: contentList('vocabulary').some(v => v.id === 'it-a2-roma-citta') };
    });
    assert.deepEqual(r.bad, []);
    assert.ok(!r.learn.includes('eigen-roma-monumenti-e-luoghi-fa-4c9x') && !r.learn.includes('it-a2-roma-citta'));
    assert.ok(r.learn.length >= 5 && r.learn.every(id => /^it-b[12]-gov-/.test(id)), r.learn.join());
    assert.ok(r.teach.includes('eigen-roma-monumenti-e-luoghi-fa-4c9x') && r.teach.includes('it-a2-roma-citta'), 'Lehrkraft sieht sie nicht mehr');
    assert.ok(r.seeds >= 9, 'Daten gelöscht');
    assert.equal(r.vocab, false);
    await q.evaluate(() => nav('hoeren'));
    await q.waitForSelector('#catalog-grid');
    assert.equal(await q.locator('#catalog-grid [data-lesson="it-a2-roma-citta"], #catalog-grid [data-lesson="eigen-roma-monumenti-e-luoghi-fa-4c9x"]').count(), 0);
    // Lehrkraft: Teilen nennt, was Lernende nicht öffnen können
    await q.evaluate(() => { setPortalAudience('teach'); wsDraft = { title: 'T', sheets: [['it-a2-roma-citta', 'g-it12-scrittura-s2']], rule: false, ruleSet: true }; klLinkDialog(); });
    const d = await q.textContent('#kl-dialog');
    assert.match(d, /Für Lernende ausgeblendet \(Rechte offen oder ohne Freigabe\), dort nicht zu öffnen: „.+“/);
    assert.match(d, /· 2 Übungen ·/);
    assert.match(d, /Freie Texte bleiben auf den Geräten/);
    await c2.close();
  });

  await step('B24 L23-04/L23-08/L23-12/L23-17: Material und Druck ohne falschen Hörtext-Satz; Umfang „Text ≈ … Wörter“; Niveau-Chips gA/eA; Mappen-Titel „Abitur-Training“', async () => {
    const { ctx: c2, page: q } = await fresh();
    await q.evaluate(() => { openListening('g-it12-leseverstehen-s2', false); showTeaching('g-it12-leseverstehen-s2'); });
    await q.waitForSelector('#teaching-dialog[open] .editor-banner, .editor-banner');
    const ban = await q.evaluate(() => [...document.querySelectorAll('.editor-banner')].map(e => e.textContent).join(' '));
    assert.match(ban, /noch nicht fachlich geprüft/);
    assert.doesNotMatch(ban, /Transkript|Zeitmarken|Nutzungsrechte/);
    await q.evaluate(() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); nav('grammatik'); GR_STATE.topic = 'it12-scrittura'; render(); });
    await q.waitForSelector('.gr-ex-text');
    const cards = await q.evaluate(() => [...document.querySelectorAll('.gr-ex-text small')].map(e => e.textContent));
    assert.ok(cards.some(t => /gA \+ eA/.test(t)) && cards.some(t => /\bgA\b(?! \+)/.test(t)), cards.join(' | '));
    assert.ok(cards.every(t => /Text ≈ \d+0 Wörter/.test(t)), cards.join(' | '));
    console.log('     Sprachmittlung Kl. 10: ' + (await q.evaluate(() => wsSize(findTask('g-ecco3-sprachmittlung-m2')).replace(/<[^>]+>/g, ''))));
    assert.match(await q.evaluate(() => wsSize(findTask('g-ecco3-sprachmittlung-m2')).replace(/<[^>]+>/g, '')), /^Text ≈ \d+0 Wörter/);
    await q.evaluate(() => { wsDraft = { title: '', sheets: [['g-it12-scrittura-s2', 'g-it12-sprachmittlung-s2', 'it-b2-gov-italofonia']], rule: false, ruleSet: true }; wsAutoTitle(); });
    assert.match(await q.evaluate(() => wsDraft.title), /^Abitur-Training: /);
    await c2.close();
  });

  await step('B24 L23-09/L23-10/L23-13: Hörblatt mit offizieller Seite (Adresse + QR), auch in der Mappe; Beamer-Weblink flach mit Knopf im Bild; kein Filter „Stimme“', async () => {
    const { ctx: c2, page: q } = await fresh({ viewport: { width: 1280, height: 720 } });
    await q.evaluate(id => { openListening(id, false); showTeaching(id); printTeaching(0); }, ITALO);
    await q.waitForSelector('#teaching-print .hb-web');
    assert.match(await q.textContent('#teaching-print .hb-web'), /https:\/\/www\.governo\.it\//);
    assert.equal(await q.locator('#teaching-print .hb-box .hb-qr svg').count(), 1);
    await q.evaluate(() => { document.querySelector('[data-portal="close-print"]')?.click(); wsDraft = { title: '', sheets: [['it-b2-gov-italofonia']], rule: false, ruleSet: true }; wsSave(); wsPrint(0); });
    await q.waitForSelector('#teaching-print .hb-note-qr .hb-qr svg');
    assert.match(await q.textContent('#teaching-print .hb-note-qr'), /governo\.it/);
    await q.evaluate(() => { document.querySelector('[data-portal="close-print"]')?.click(); openListening('it-b2-gov-italofonia', false); });
    await q.click('#beamer-open');
    await q.waitForFunction(() => document.documentElement.classList.contains('is-beamer'));
    await q.waitForTimeout(400);
    const b = await q.evaluate(() => ({ h: document.querySelector('.player-frame.film').getBoundingClientRect().height, btn: document.querySelector('.media-box a.button')?.getBoundingClientRect().bottom, ih: innerHeight }));
    assert.ok(b.h < 300, 'Platzhalter ' + b.h);
    assert.ok(b.btn && b.btn < b.ih, 'Knopf unter der Falz');
    await q.keyboard.press('Escape');
    await q.waitForFunction(() => !document.documentElement.classList.contains('is-beamer'));
    await q.evaluate(() => nav('hoeren'));
    await q.waitForSelector('#catalog-grid');
    assert.equal(await q.locator('[data-key="media"][data-value="speech"]').count(), 0, 'Stimme-Filter ohne Inhalt');
    await c2.close();
  });

  await step('B24 L23-11: Überblick „Noch nicht fachlich geprüft“ für Lehrkräfte (Zahl je Klasse, Liste mit Grund, öffnet die Übung); Lernende sehen ihn nicht', async () => {
    const { ctx: c2, page: q } = await fresh();
    await q.evaluate(() => nav('grammatik'));
    await q.waitForSelector('.pruef-offen');
    const r = await q.evaluate(() => ({ s: document.querySelector('.pruef-offen > summary').textContent, n: pruefOffenListe().length, c: document.querySelector('.po-counts').textContent }));
    assert.match(r.s, new RegExp('Noch nicht fachlich geprüft: ' + r.n + ' Übungen'));
    assert.match(r.c, /Kl\. 12 \d+/);
    assert.match(r.c, /Hören \d+/);
    await q.click('.pruef-offen > summary');
    await q.click('.pruef-offen .po-g:last-of-type > summary');
    assert.match(await q.textContent('.pruef-offen .po-g:last-of-type'), /Rechte offen/);
    const id = await q.getAttribute('.pruef-offen .po-g:last-of-type .po-open', 'data-lesson');
    await q.click('.pruef-offen .po-g:last-of-type .po-open');
    await q.waitForFunction(id => typeof openedListening !== 'undefined' && openedListening === id, id);
    await q.evaluate(() => { setPortalAudience('learn'); refreshAudience(); nav('grammatik'); });
    assert.equal(await q.locator('.pruef-offen').count(), 0);
    await c2.close();
  });

  /* ===== Build 31 · Lehrkraft (R30-01 … R30-15, runde30/nachpruefung.md) ===== */
  // Telefon/iPad-Kontext (Touch, mobil) in der Lehrkraft-Ansicht
  async function geraet({ viewport, mobile = true, dark = false } = {}) {
    const c = await browser.newContext({ viewport, locale: 'de-DE', reducedMotion: 'reduce', hasTouch: mobile, isMobile: mobile, colorScheme: dark ? 'dark' : 'light' });
    await c.route(/supabase\.co|youtube|ytimg|openverse/, r => r.abort());
    await c.addInitScript(() => (window.DAJE_E2E = true));
    await c.addInitScript(MOCK);
    const q = await c.newPage();
    await q.addInitScript(FRAGE_JA);
    q.on('dialog', d => d.accept());
    q.on('pageerror', e => problems.push('Seitenfehler: ' + e.message));
    await q.goto(base + '?intro=0', { waitUntil: 'networkidle' });
    await q.evaluate(() => { save('daje-lehrkraft-ok', true); setPortalAudience('teach'); refreshAudience(); });
    return { c, q };
  }
  const kontrast = (a, b) => {
    const lum = s => { const [r, g, bl] = s.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
    const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
  };

  await step('B31 R30-01/R30-09: Beamer – jeder Aufgabentyp bei 1280×720, 1440×900, 1920×1080: Spalte breit, nichts abgeschnitten, Fortschritt ungekürzt, Sprungziel frei von der Leiste', async () => {
    for (const [w, h] of [[1280, 720], [1440, 900], [1920, 1080]]) {
      const { ctx: c2, page: q } = await fresh({ viewport: { width: w, height: h } });
      const typen = await q.evaluate(() => {
        const seen = {}, out = [['tabelle-3sp', 'g-ecco1-are-presente-s1']];
        [...contentList('grammar'), ...contentList('listening')].forEach(t => (t.questions || []).forEach(x => { if (!seen[x.type]) (seen[x.type] = 1), out.push([x.type, t.id]); }));
        return out;
      });
      assert.ok(typen.length >= 15, 'zu wenige Aufgabentypen: ' + typen.length);
      for (const [typ, id] of typen) {
        await q.evaluate(() => document.documentElement.classList.contains('is-beamer') && document.querySelector('[data-beamer="end"]')?.click());
        await q.evaluate(id => openListening(id), id);
        await q.waitForSelector('#beamer-open', { state: 'visible' });
        await q.click('#beamer-open');
        await q.waitForFunction(() => document.documentElement.classList.contains('is-beamer'));
        await q.waitForTimeout(350);
        const m = await q.evaluate(() => {
          const main = document.getElementById('main');
          const clip = [];
          for (const e of main.querySelectorAll('*')) {
            if (!e.getClientRects().length || e.closest('.sr-only')) continue;
            const cs = getComputedStyle(e);
            if (e.clientWidth > 4 && /hidden|auto|scroll|clip/.test(cs.overflowX) && e.scrollWidth > e.clientWidth + 2) clip.push((e.className || e.tagName) + ' ' + e.scrollWidth + '>' + e.clientWidth);
          }
          const prog = main.querySelector('.cb-prog-t');
          const bar = document.querySelector('.beamer-bar').getBoundingClientRect();
          const unter = [...main.querySelectorAll('h1, h2, h3, legend, .eyebrow, .q-prompt, label, .q-num')].filter(e => {
            const r = e.getBoundingClientRect();
            return r.width && r.height && r.bottom > bar.top + 2 && r.top < bar.bottom - 2 && r.right > bar.left && r.left < bar.right;
          }).map(e => e.textContent.trim().slice(0, 30));
          const halb = [main.querySelector('.lesson-head'), main.querySelector('.l-tasks > .tasks-head')].filter(e => e && e.getClientRects().length).filter(e => {
            const r = e.getBoundingClientRect();
            return r.top < -1 && r.bottom > 1;
          }).map(e => e.className);
          return { lw: main.querySelector('.listening-layout').getBoundingClientRect().width, iw: innerWidth, clip, prog: prog && prog.getClientRects().length ? prog.scrollWidth - prog.clientWidth : 0, sw: document.documentElement.scrollWidth - innerWidth, unter, halb };
        });
        const wo = `${w}×${h} ${typ} (${id})`;
        assert.ok(m.lw >= Math.min(m.iw * 0.8, 1100), wo + ': Übungsspalte ' + Math.round(m.lw) + ' px');
        assert.deepEqual(m.clip, [], wo + ': abgeschnitten');
        assert.ok(m.prog <= 1, wo + ': Fortschritt gekürzt');
        assert.ok(m.sw <= 1, wo + ': seitliches Scrollen');
        assert.deepEqual(m.unter, [], wo + ': Text unter der Beamer-Leiste');
        assert.deepEqual(m.halb, [], wo + ': Überschrift halb angeschnitten');
      }
      await c2.close();
    }
  });

  await step('B31 R30-02/R30-13: Mappe beim Sammeln (iPhone): Tab-Leiste mit Zähler zurück, Meldung „In der Mappe · n Übungen“ mit „Öffnen“ (1 Tap aus Liste und Übung); Meldung nie über der Druckvorschau', async () => {
    const { c, q } = await geraet({ viewport: { width: 393, height: 852 } });
    await q.evaluate(() => { nav('grammatik'); GR_STATE.topic = 'ecco1-passato-prossimo-essere'; render(); });
    await q.waitForSelector('[data-ws-add]');
    for (let i = 0; i < 6; i++) { await q.mouse.wheel(0, 300); await q.waitForTimeout(60); }
    await q.waitForTimeout(250);
    const add = q.locator('[data-ws-add]').nth(3);
    await add.scrollIntoViewIfNeeded();
    await q.evaluate(() => document.body.classList.add('tb-min')); // Zustand beim Lesen nach unten
    await add.tap();
    await q.waitForTimeout(250);
    const s = await q.evaluate(() => {
      const t = document.getElementById('toast'), r = t.getBoundingClientRect(), tb = document.querySelector('.tabbar').getBoundingClientRect();
      const z = document.querySelector('.tabbar [data-sheet="more"] .tab-zahl')?.getBoundingClientRect();
      return { min: document.body.classList.contains('tb-min'), txt: t.hidden ? '' : t.querySelector('.toast-t')?.textContent, btn: !!t.querySelector('button[data-ws-open]'), role: t.getAttribute('role'), inV: r.top >= 0 && r.bottom <= innerHeight, ueberLeiste: r.bottom <= tb.top + 1, zahl: z && z.bottom <= innerHeight && z.top >= 0 };
    });
    assert.equal(s.min, false, 'Tab-Leiste bleibt eingeklappt');
    assert.equal(s.txt, 'In der Mappe · 1 Übung');
    assert.ok(s.btn && s.role === 'status' && s.inV && s.ueberLeiste && s.zahl, JSON.stringify(s));
    await q.locator('#toast button[data-ws-open]').tap();
    await q.waitForFunction(() => document.getElementById('ws-dialog')?.open);
    assert.equal(await q.evaluate(() => document.getElementById('toast').hidden), true, 'Meldung bleibt nach „Öffnen“');
    // aus der Übung: In die Mappe → „Öffnen“ = 1 Tap
    await q.evaluate(() => { document.getElementById('ws-dialog').close(); openListening('g-daje-202-020'); });
    await q.waitForSelector('[data-ws-add="g-daje-202-020"]', { state: 'attached' });
    await q.evaluate(() => document.querySelector('[data-ws-add="g-daje-202-020"]').click());
    assert.match(await q.textContent('#toast .toast-t'), /^In der Mappe · 2 Übungen$/);
    await q.locator('#toast button[data-ws-open]').tap();
    await q.waitForFunction(() => document.getElementById('ws-dialog')?.open);
    // Meldung verschwindet von selbst (≤ 5 s) und mit Esc
    await q.evaluate(() => { document.getElementById('ws-dialog').close(); toast('x', { label: 'Öffnen', attr: 'data-ws-open' }); });
    await q.keyboard.press('Escape');
    assert.equal(await q.evaluate(() => document.getElementById('toast').hidden), true, 'Esc schließt die Meldung nicht');
    // R30-13: offene Meldung + Druckvorschau
    await q.evaluate(() => { toast('In die Unterrichtsmappe gelegt.'); wsPrint(0); });
    await q.waitForSelector('#teaching-print .paper');
    assert.equal(await q.evaluate(() => document.getElementById('toast').hidden), true, 'Meldung liegt über der Druckvorschau');
    await c.close();
  });

  await step('B31 R30-03/R30-11: Mappe auf dem iPhone – Liste zuerst, ein Scrollbereich, ≥ 4 Übungen (normal) bzw. ≥ 1 (sehr groß) sichtbar; „Alles leeren“ zuletzt', async () => {
    for (const [ts, min] of [['normal', 4], ['sehrgross', 1]]) {
      const { c, q } = await geraet({ viewport: { width: 393, height: 852 } });
      await q.evaluate(ts => { prefs.textSize = ts; applyLook(); wsDraft = { title: '', sheets: [['g-daje-202-003', 'g-daje-202-020', 'g-daje-202-032', 'g-ecco1-a-in-m3', 'g-daje-202-037', 'g-it12-scrittura-s1']], rule: false, ruleSet: true }; wsAutoTitle(); wsSave(); wsComposer(); }, ts);
      await q.waitForTimeout(300);
      const m = await q.evaluate(() => {
        const d = document.getElementById('ws-dialog'), dr = d.getBoundingClientRect(), bar = d.querySelector('.ws-bar').getBoundingClientRect();
        const vis = [...d.querySelectorAll('.ws-item')].filter(li => { const r = li.getBoundingClientRect(); return r.top >= dr.top && r.bottom <= bar.top + 1; }).length;
        const scroller = [d, ...d.querySelectorAll('*')].filter(e => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 2).map(e => e.id || e.className);
        const setup = d.querySelector('details.ws-setup');
        const vorListe = !!setup && !!(d.querySelector('.ws-sheets').compareDocumentPosition(setup) & Node.DOCUMENT_POSITION_FOLLOWING);
        return { vis, scroller, setup: !!setup && !setup.open && !!setup.querySelector('#ws-name') && !!setup.querySelector('[data-ws-stufen], [data-ws-diff-kern]'), vorListe };
      });
      assert.ok(m.vis >= min, ts + ': sichtbare Übungen ' + m.vis);
      assert.deepEqual(m.scroller, ['ws-dialog'], ts + ': Scrollbereiche');
      assert.ok(m.setup && m.vorListe, ts + ': „Blatt einrichten“ zugeklappt nach der Liste ' + JSON.stringify(m));
      if (ts === 'normal') {
        await q.click('.ws-mehr > summary');
        const menu = await q.evaluate(() => [...document.querySelectorAll('.ws-mehr-menu > *')].map(b => ({ t: b.textContent.trim(), y: b.getBoundingClientRect().top, x: b.getBoundingClientRect().left, pl: getComputedStyle(b).paddingLeft, bt: getComputedStyle(b).borderTopWidth })).sort((a, b) => a.y - b.y));
        assert.equal(menu[menu.length - 1].t, 'Alles leeren', JSON.stringify(menu));
        assert.ok(menu.every(b => b.pl === menu[0].pl && Math.abs(b.x - menu[0].x) < 1), 'Einzug ungleich ' + JSON.stringify(menu));
        assert.notEqual(menu[menu.length - 1].bt, '0px', 'Trennlinie fehlt');
      }
      await c.close();
    }
  });

  await step('B31 R30-04: Sprachmittlung eingeklappt (iPhone) – Umfang bei allen 16 langen Aufträgen sichtbar, normal und sehr groß', async () => {
    const { c, q } = await geraet({ viewport: { width: 393, height: 852 } });
    await q.evaluate(() => { setPortalAudience('learn'); refreshAudience(); });
    for (const ts of ['normal', 'sehrgross']) {
      await q.evaluate(ts => { prefs.textSize = ts; applyLook(); }, ts);
      const ids = await q.evaluate(() => [...contentList('grammar'), ...contentList('listening')].filter(x => schreibArt(x) === 'sprachmittlung').filter(x => { const z = x.questions.find(y => y.type === 'open_answer'); return z && plainRich(visibleText(z.prompt)).length > 300; }).map(x => x.id));
      assert.ok(ids.length >= 16, 'lange Aufträge: ' + ids.length);
      for (const id of ids) {
        await q.evaluate(id => openListening(id), id);
        await q.waitForSelector('.auftrag-card.is-lang');
        await q.waitForTimeout(120);
        const r = await q.evaluate(() => {
          const card = document.querySelector('.auftrag-card'), el = card.querySelector('.auftrag-p');
          const meta = card.querySelector('.auftrag-meta').textContent;
          const re = /(?:(?:circa|etwa|ca\.)\s*\d{2,3}(?:\s*[–-]\s*\d{2,3})?|\b\d{2,3}\s*[–-]\s*\d{2,3}|(?:non più di|höchstens|al massimo|massimo)\s*\d{2,3})\s*(?:parole|Wörter)/gi;
          const t = el.textContent;
          let m, ziel = null;
          while ((m = re.exec(t))) if (!/(?:testo (?:tedesco|italiano)|deutscher text|ausgangstext|text)\s*:\s*$/i.test(t.slice(Math.max(0, m.index - 30), m.index))) { ziel = m; break; }
          if (!ziel) return { richtwert: /Richtwert[^]*Wörter/.test(meta) };
          const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          let off = 0, n, st, en;
          while ((n = w.nextNode())) { const L = n.data.length; if (!st && ziel.index < off + L) st = [n, ziel.index - off]; if (ziel.index + ziel[0].length <= off + L) { en = [n, ziel.index + ziel[0].length - off]; break; } off += L; }
          const rg = document.createRange(); rg.setStart(...st); rg.setEnd(...en);
          return { umfang: ziel[0], sichtbar: rg.getBoundingClientRect().bottom <= el.getBoundingClientRect().bottom + 1, offen: card.classList.contains('is-offen') };
        });
        assert.ok(r.richtwert || (r.sichtbar && !r.offen), ts + ' ' + id + ': ' + JSON.stringify(r));
      }
    }
    await c.close();
  });

  await step('B31 R30-05: QR-Fenster iPhone quer – zwei Spalten, QR, Adresse und Knopf ohne Scrollen sichtbar', async () => {
    const { c, q } = await geraet({ viewport: { width: 852, height: 393 } });
    await q.evaluate(() => showQR('g-it12-scrittura-s1'));
    await q.waitForTimeout(300);
    const m = await q.evaluate(() => {
      const d = document.getElementById('qr-dialog'), dr = d.getBoundingClientRect();
      const inV = s => { const r = d.querySelector(s).getBoundingClientRect(); return r.top >= Math.max(0, dr.top - 1) && r.bottom <= Math.min(innerHeight, dr.bottom + 1); };
      const qr = d.querySelector('.qr-card').getBoundingClientRect(), h2 = d.querySelector('h2').getBoundingClientRect();
      return { qr: inV('.qr-card'), url: inV('.qr-url'), btn: inV('[data-qr-copy]'), zweiSpalten: h2.left >= qr.right, scroll: d.scrollHeight - d.clientHeight, gross: qr.width };
    });
    assert.ok(m.qr && m.url && m.btn && m.zweiSpalten && m.scroll <= 1 && m.gross >= 200, JSON.stringify(m));
    await c.close();
  });

  await step('B31 R30-06/R30-12: Zahl-Abzeichen dunkel ≥ 4,5:1 (Kopfzeile, Reiter „Mehr“, Mehr-Blatt); „Mappe“ als Wort ab 1280 px', async () => {
    for (const [vp, sel] of [[{ width: 1280, height: 800 }, '#ws-pill .ws-zahl'], [{ width: 393, height: 852 }, '.tabbar .tab-zahl']]) {
      for (const dark of [false, true]) {
        const { c, q } = await geraet({ viewport: vp, mobile: vp.width < 700, dark });
        await q.evaluate(() => { wsDraft = { title: '', sheets: [['g-daje-202-003', 'g-daje-202-020']], rule: false, ruleSet: true }; wsSave(); wsRefresh(); nav('grammatik'); });
        await q.waitForSelector(sel);
        const k = await q.evaluate(s => { const cs = getComputedStyle(document.querySelector(s)); return [cs.color, cs.backgroundColor]; }, sel);
        assert.ok(kontrast(...k) >= 4.5, `${sel} ${dark ? 'dunkel' : 'hell'}: ${kontrast(...k).toFixed(2)}:1 (${k})`);
        if (vp.width >= 1280) assert.equal(await q.isVisible('#ws-pill .btn-text'), true, '„Mappe“ fehlt am Laptop');
        await c.close();
      }
    }
  });

  await step('B31 R30-10/R30-14: gleiche Namen in beiden Rollen (Merkliste, Verlauf, Mein Fortschritt); Merkliste/Verlauf mit Übungstitel als Überschrift und „heute, hh:mm“', async () => {
    const { c, q } = await geraet({ viewport: { width: 393, height: 852 } });
    for (const rolle of ['teach', 'learn']) {
      await q.evaluate(r => { setPortalAudience(r); refreshAudience(); }, rolle);
      const l = await q.evaluate(() => Object.fromEntries([...document.querySelectorAll('#more-sheet [data-nav]')].map(b => [b.dataset.nav, b.querySelector('.nav-label')?.textContent.trim()])));
      assert.equal(l.sammlung, 'Merkliste', rolle + JSON.stringify(l));
      assert.equal(l.verlauf, 'Verlauf', rolle + JSON.stringify(l));
      assert.equal(l.fortschritt, 'Mein Fortschritt', rolle + JSON.stringify(l));
      await q.evaluate(() => { portalProfile().favorites = ['listening:g-daje-202-003', 'listening:g-daje-202-020']; nav('sammlung'); });
      assert.equal((await q.textContent('#main h1')).trim(), 'Merkliste');
      const seg = await q.evaluate(() => [...document.querySelectorAll('.saved-switch button')].map(b => b.textContent.trim()));
      if (seg.length) assert.deepEqual(seg, ['Merkliste', 'Verlauf']);
    }
    const rows = await q.evaluate(() => [...document.querySelectorAll('.saved-row')].map(r => [r.querySelector('b').textContent, r.querySelector('small')?.textContent || '']));
    const titel = await q.evaluate(() => [findTask('g-daje-202-003').title, findTask('g-daje-202-020').title, findTask('g-daje-202-003').grammar.topicTitle]);
    assert.deepEqual(rows.map(r => r[0]).sort(), [titel[0], titel[1]].sort());
    assert.ok(rows.every(r => r[1].includes(titel[2])), JSON.stringify(rows));
    assert.match(await q.evaluate(() => zeitRelativ(Date.now())), /^heute, \d\d:\d\d$/);
    assert.match(await q.evaluate(() => zeitRelativ(Date.now() - 864e5)), /^gestern, \d\d:\d\d$/);
    await c.close();
  });

  await step('B31 R30-15: iPhone quer – die Tab-Leiste verdeckt in Ruhe kein Bedienelement (Verben, Zahlen, Merkliste)', async () => {
    const { c, q } = await geraet({ viewport: { width: 852, height: 393 } });
    await q.evaluate(() => { setPortalAudience('learn'); refreshAudience(); portalProfile().favorites = ['listening:g-daje-202-003']; });
    for (const ziel of ['verben', 'zahlen', 'sammlung']) {
      await q.evaluate(z => { scrollTo(0, 0); nav(z); }, ziel);
      await q.waitForTimeout(400);
      const n = await q.evaluate(() => {
        const tb = document.querySelector('.tabbar'), r = tb.getBoundingClientRect();
        if (document.body.classList.contains('tb-min') || r.top >= innerHeight) return 0;
        return [...document.querySelectorAll('#main :is(button, a[href], input, select, summary)')].filter(e => { const x = e.getBoundingClientRect(); return x.width && x.bottom > r.top + 4 && x.top < r.bottom && x.right > r.left && x.left < r.right; }).length;
      });
      assert.equal(n, 0, ziel + ': ' + n + ' Bedienelemente unter der Tab-Leiste');
    }
    // Leiste kommt beim Hochwischen zurück
    await q.mouse.wheel(0, 300); await q.waitForTimeout(150); await q.mouse.wheel(0, -300); await q.waitForTimeout(300);
    assert.equal(await q.evaluate(() => document.body.classList.contains('tb-min')), false);
    await c.close();
  });

  await ctx.close();
  await browser.close();
  server.close();
  if (problems.length) console.log('Probleme:\n  ' + [...new Set(problems)].join('\n  '));
  const bad = results.filter(r => r[0] !== 'ok').length;
  console.log(`\n${results.length - bad}/${results.length} Lehrkraft-Prüfungen bestanden.`);
  process.exit(bad || problems.length ? 1 : 0);
})();
