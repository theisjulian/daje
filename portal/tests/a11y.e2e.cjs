/* Barrierefreiheit und Bedienung mit Tastatur (App-Build 7, 12/2026). Ca. 20 s.
 *
 * Start (im Ordner portal):  CHROMIUM_PATH=/opt/pw-browsers/chromium node tests/a11y.e2e.cjs
 *
 * iPhone 393×852 als App (native.js/native.css, sichere Bereiche 59/34 px, Touch) und Computer 1440×900 (Maus/Tastatur).
 * Geprüft: Symbolknöpfe haben einen Namen (VoiceOver), jede Ansicht hat genau eine h1, dauerhafte Live-Region für
 * Rückmeldungen (wird nach dem Korrigieren gefüllt), lang="it" an italienischen Titeln/Aufgaben, Fokus nach dem
 * Seitenwechsel auf der h1, Fenster: Tab bleibt im Fenster, Esc schließt, Fokus zurück zum Auslöser, Pfeiltasten in
 * der Lücken-Auswahl, Tippflächen ≥ 44 px auf dem iPhone, Hinweis (Toast) fängt keine Tipps ab.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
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
const NATIVE = path.resolve(path.join(__dirname, '..', '..', 'ios-app', 'web'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.md': 'text/markdown; charset=utf-8', '.webmanifest': 'application/manifest+json' };

// App-Nachbildung: sichere Bereiche des iPhone 15/16 (hochkant) als feste Werte.
const SAFE = { top: '59px', bottom: '34px', left: '0px', right: '0px' };
const safeCss = css => css.replace(/env\(\s*safe-area-inset-(top|bottom|left|right)\s*(?:,[^()]*(?:\([^()]*\)[^()]*)*)?\)/g, (_, s) => SAFE[s]);

function serve() {
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    const rel = decodeURIComponent(u.pathname);
    const app = u.searchParams.has('app') || /^\/__app\//.test(rel);
    let file;
    if (rel === '/__app/native.js' || rel === '/__app/native.css') file = path.join(NATIVE, path.basename(rel));
    else file = path.join(DIST, rel === '/' ? 'index.html' : rel);
    if (!(file.startsWith(DIST) || file.startsWith(NATIVE)) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return res.writeHead(404).end('not found');
    const type = TYPES[path.extname(file)] || 'application/octet-stream';
    res.writeHead(200, { 'content-type': type });
    if (app && /\.(css|html)$/.test(file)) {
      let s = fs.readFileSync(file, 'utf8');
      if (file.endsWith('.css')) s = safeCss(s);
      else {
        // wie ios-app/scripts/web-kopieren.cjs: native.css/js synchron vor allen App-Skripten
        const anchor = '<link rel="stylesheet" href="intro.css">';
        s = s.replace(anchor, anchor + '<link rel="stylesheet" href="__app/native.css"><script src="__app/native.js"></script>');
        s = s.replace(/href="([^"]+\.css)"/g, (m, h) => (h.startsWith('__app') || /^https?:/.test(h) ? m : `href="${h}?app"`));
      }
      return res.end(s);
    }
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}


const VIEWS = [
  ['start', () => nav('start')],
  ['suche', () => nav('suche')],
  ['grammatik', () => nav('grammatik')],
  ['grammatik-uebung', () => openListening('g-ecco1-artikel-sg-l1')],
  ['verben', () => nav('verben')],
  ['zahlen', () => nav('zahlen')],
  ['vokabeln', () => nav('vokabeln')],
  ['hoeren', () => nav('hoeren')],
  ['hoeruebung', () => openListening(contentList('listening')[0].id)],
  ['ws-karten', () => { nav('lernen'); config.mode = 'cards'; document.querySelector('[data-action="start"]')?.click(); }],
  ['ws-schreiben', () => { nav('lernen'); config.mode = 'write'; document.querySelector('[data-action="start"]')?.click(); }],
  ['ws-zuordnen', () => { nav('lernen'); config.mode = 'match'; document.querySelector('[data-action="start"]')?.click(); }],
  ['ws-gemischt', () => { nav('lernen'); config.mode = 'mix'; document.querySelector('[data-action="start"]')?.click(); }],
  ['einstellungen', () => { nav('start'); openSettings(); }, 'dialog'],
  ['mehr-blatt', () => { nav('start'); document.querySelector('.tabbar [data-sheet="more"]')?.click(); }, 'dialog']
];

/* Im Browser: Knöpfe ohne Namen, Anzahl h1, zu kleine Tippflächen (Rechteck samt unsichtbarer ::after-Fläche) */
function check(phone) {
  const shown = el => (el.checkVisibility ? el.checkVisibility({ visibilityProperty: true }) : !!el.getClientRects().length) && el.getBoundingClientRect().width > 0;
  const scope = [...document.querySelectorAll('dialog[open]')].pop() || document;
  const nm = el => el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : '') + ' „' + (el.getAttribute('aria-label') || el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 30) + '“';
  const out = [];
  for (const el of scope.querySelectorAll('button, a[href], [role=button], [role=tab]')) {
    if (!shown(el) || el.closest('[aria-hidden="true"]')) continue;
    const t = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('title') || (el.innerText || el.textContent || '').trim();
    if (!t) out.push('ohne Namen: ' + nm(el) + ' ' + el.outerHTML.slice(0, 80));
  }
  if (scope === document) {
    const h1 = [...document.querySelectorAll('#main h1')].length;
    if (h1 !== 1) out.push(`${h1} h1 in der Ansicht`);
  }
  if (phone) {
    const hit = el => {
      const r = el.getBoundingClientRect();
      let w = r.width, h = r.height;
      const a = getComputedStyle(el, '::after');
      if (a.content !== 'none' && a.position === 'absolute') {
        const [t, b, l, rr] = ['top', 'bottom', 'left', 'right'].map(k => parseFloat(a[k]));
        if (!isNaN(t) && !isNaN(b)) h = Math.max(h, h - t - b);
        if (!isNaN(l) && !isNaN(rr)) w = Math.max(w, w - l - rr);
      }
      return { w, h };
    };
    for (const el of scope.querySelectorAll('.button, .chip, .pill, [role=tab], .tabbar button, .topbar button, .vb-chip, .vb-verb, .set-x, .auth-x, .close-btn, .back-link, .save-content')) {
      if (!shown(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) continue;
      const s = hit(el);
      if (s.h < 43.5) out.push(`Tippfläche ${Math.round(s.w)}×${Math.round(s.h)}: ${nm(el)}`);
    }
  }
  return out;
}

(async () => {
  const t0 = Date.now();
  const server = await serve();
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const fail = [];
  let n = 0;
  const ok = (cond, msg) => (n++, cond || fail.push(msg));
  const active = page => page.evaluate(() => { const a = document.activeElement; return a ? { tag: a.tagName, id: a.id, cls: String(a.className), inDlg: a.closest('dialog')?.id || '', text: (a.getAttribute('aria-label') || a.innerText || '').trim().slice(0, 40) } : {}; });

  for (const dev of [
    { name: 'iphone', viewport: { width: 393, height: 852 }, app: true },
    { name: 'computer', viewport: { width: 1440, height: 900 } }
  ]) {
    const ctx = await browser.newContext({ viewport: dev.viewport, locale: 'de-DE', reducedMotion: 'reduce', hasTouch: !!dev.app, isMobile: !!dev.app,
      userAgent: dev.app ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148' : undefined });
    await ctx.route(/supabase\.co|youtube|ytimg|openverse|theisapps\.de/, r => r.abort());
    await ctx.addInitScript(app => {
      window.DAJE_E2E = true;
      if (app) window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', PluginHeaders: [], nativePromise: () => Promise.reject(new Error('Nachbildung')) };
    }, !!dev.app);
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.addInitScript(FRAGE_JA);
    page.on('dialog', d => d.accept());
    await page.goto(base + (dev.app ? '?app' : ''), { waitUntil: 'load' });
    await page.waitForFunction(() => document.documentElement.classList.contains('shell-ready') && typeof nav === 'function');
    const D = dev.name;

    // 1. Ansichten: Namen, h1, Tippflächen
    for (const [v, fn, kind] of VIEWS) {
      if (kind && !dev.app && v === 'mehr-blatt') continue;
      await page.evaluate(() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); session = null; scrollTo(0, 0); });
      await page.evaluate(`(${fn})()`);
      await page.waitForTimeout(80);
      const f = await page.evaluate(check, !!dev.app);
      ok(!f.length, `${D} · ${v}: ${f.slice(0, 4).join(' | ')}`);
    }
    await page.evaluate(() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); session = null; nav('start'); });

    // 2. Live-Region und lang="it" in der Grammatikübung
    await page.evaluate(() => openListening('g-ecco1-artikel-sg-l1'));
    const lang = await page.evaluate(() => ({
      h1: document.querySelector('#main h1')?.closest('[lang]')?.lang,
      legend: document.querySelector('#listening-form legend [lang]')?.lang,
      gap: document.querySelector('#listening-form .gap-text')?.closest('[lang]')?.lang,
      live: document.getElementById('sr-live')?.getAttribute('aria-live')
    }));
    ok(lang.h1 === 'it', `${D}: Übungstitel ohne lang="it" (${lang.h1})`);
    ok(lang.legend === 'it', `${D}: Aufgabenstellung (legend) ohne lang="it" (${lang.legend})`);
    ok(lang.gap === 'it', `${D}: Lückentext ohne lang="it" (${lang.gap})`);
    ok(lang.live === 'polite', `${D}: Live-Region #sr-live fehlt oder nicht polite`);
    // Build 12 (S12-02): leer prüfen ergibt kein Ergebnis mehr → erst alle Lücken auswählen
    await page.evaluate(() => {
      const q = currentLesson().questions[0];
      lessonProgress().answers[q.id] = JSON.stringify(Object.fromEntries(q.gaps.map(g => [g.id, g.options[0]])));
      renderListening();
    });
    await page.click('#listening-form .checkbar [type=submit]');
    await page.waitForTimeout(700);
    const said = await page.evaluate(() => document.getElementById('sr-live')?.textContent || '');
    ok(/von/.test(said), `${D}: Ergebnis nach dem Korrigieren nicht in der Live-Region („${said}“)`);
    await page.evaluate(() => { const s = lessonProgress(); s.answers = {}; s.checked = false; delete s.lastResult; renderListening(); }); // für Schritt 6 wieder offen
    for (const v of ['verben', 'zahlen']) {
      await page.evaluate(v => nav(v), v);
      ok((await page.evaluate(() => document.querySelector('#main h1')?.closest('[lang]')?.lang)) === 'it', `${D}: Titel von ${v} ohne lang="it"`);
    }

    // 3. Meldung (Toast, Popover): wird angesagt (role=status), fängt keine Tipps ab
    await page.evaluate(() => toast('Test'));
    const t = await page.evaluate(() => { const el = document.getElementById('toast'); return { pe: getComputedStyle(el).pointerEvents, role: el.getAttribute('role'), text: el.textContent }; });
    ok(t.pe === 'none', `${D}: Toast fängt Tipps ab`);
    ok(t.role === 'status' && t.text === 'Test', `${D}: Toast ohne role=status`);

    // 3b. Ergebnis einer Wortschatz-Runde: Medaille mit Namen, Ergebnis in der Live-Region
    await page.evaluate(() => { nav('lernen'); config.mode = 'cards'; document.querySelector('[data-action="start"]')?.click(); session.index = session.words.length; renderSession(); });
    await page.waitForTimeout(700);
    const erg = await page.evaluate(() => ({ medal: document.querySelector('.erg-medal')?.getAttribute('aria-label') || '', head: document.querySelector('.round-result h1')?.textContent || '', said: document.getElementById('sr-live')?.textContent || '', h1: document.querySelectorAll('#main h1').length }));
    // Build 8: Runde nur mit neuen Wörtern zeigt „n neue Wörter kennengelernt“ ohne Medaille; sonst Medaille mit Namen
    ok(erg.medal ? /von \d+ richtig/.test(erg.medal) : /neue(s)? W(ö|o)rt(er)? kennengelernt/.test(erg.head), `${D}: Ergebnis-Medaille ohne Namen („${erg.medal}“)`);
    ok(erg.said.includes(erg.medal || erg.head), `${D}: Rundenergebnis nicht in der Live-Region („${erg.said}“)`);
    ok(erg.h1 === 1, `${D}: Rundenergebnis mit ${erg.h1} h1`);

    // 4. Fokus nach dem Seitenwechsel: h1 der neuen Ansicht
    await page.evaluate(() => nav('start'));
    const navBtn = dev.app ? '.tabbar [data-nav="grammatik"], .tabbar [data-tab="grammatik"]' : '.sidebar [data-nav="grammatik"]';
    const tapSel = await page.evaluate(s => { const b = [...document.querySelectorAll(s)].find(b => b.offsetParent); if (!b) return null; b.setAttribute('data-a11y-test', ''); return '[data-a11y-test]'; }, navBtn);
    ok(!!tapSel, `${D}: Navigationsknopf Grammatik nicht gefunden`);
    if (tapSel) {
      if (dev.app) await page.tap(tapSel); else await page.click(tapSel);
      await page.waitForTimeout(150);
      const a = await active(page);
      ok(a.tag === 'H1', `${D}: Fokus nach Seitenwechsel auf ${a.tag}.${a.cls} statt h1`);
    }

    // 5. Fenster mit Tastatur (Computer, iPad mit Tastatur)
    if (!dev.app) {
      await page.evaluate(() => document.getElementById('look-open')?.focus());
      await page.keyboard.press('Enter');
      await page.waitForTimeout(200);
      let out = 0;
      for (let i = 0; i < 40; i++) {
        await page.keyboard.press('Tab');
        if ((await active(page)).inDlg !== 'look-dialog') out++;
      }
      ok(out === 0, `${D}: Tab verlässt das Einstellungsfenster (${out}×)`);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(150);
      const a = await active(page);
      ok(!(await page.evaluate(() => document.querySelector('dialog[open]'))) && a.id === 'look-open', `${D}: Esc schließt nicht oder Fokus nicht zurück (${a.tag}#${a.id})`);

      // 6. Pfeiltasten in der Lücken-Auswahl, Fokus bleibt nach der Wahl
      await page.evaluate(() => openListening('g-ecco1-artikel-sg-l1'));
      await page.evaluate(() => document.querySelector('.gc .gc-o')?.focus());
      const before = (await active(page)).text;
      await page.keyboard.press('ArrowRight');
      const after = await active(page);
      ok(after.cls.includes('gc-o') && after.text !== before, `${D}: Pfeiltaste wechselt nicht zur nächsten Auswahl`);
      await page.keyboard.press('Enter');
      await page.waitForTimeout(80);
      const next = await active(page);
      ok(/gc-o|gc-pick/.test(next.cls), `${D}: Fokus nach der Wahl verloren (${next.tag})`);
    }
    errs.forEach(e => fail.push(`${D}: Seitenfehler: ${e}`));
    await ctx.close();
  }
  await browser.close();
  server.close();
  const secs = ((Date.now() - t0) / 1000).toFixed(0);
  if (fail.length) {
    console.log(fail.map(f => 'FAIL ' + f).join('\n'));
    console.log(`\n${fail.length} von ${n} Prüfungen fehlgeschlagen (${secs} s).`);
    process.exit(1);
  }
  console.log(`ok   Barrierefreiheit: ${n} Prüfungen auf iPhone-App und Computer bestanden (${secs} s).`);
})().catch(e => {
  console.error(e);
  process.exit(1);
});
