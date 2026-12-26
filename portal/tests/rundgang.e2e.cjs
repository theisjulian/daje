/* Rundgang (Schlussprüfung vor TestFlight-Build 5, 12/2026): jede Ansicht einmal auf jedem Gerät, hell und dunkel.
 *
 * Start (im Ordner portal):  CHROMIUM_PATH=/opt/pw-browsers/chromium node tests/rundgang.e2e.cjs
 * Optional: RUNDGANG_FOTOS=<Ordner> legt zu jeder Ansicht ein Bildschirmfoto ab (sonst keine Bilder).
 *           RUNDGANG_GERAETE=iphone,ipad-quer  nur diese Geräte.
 *
 * Geräte: iPhone 393×852 als App (ios-app/web/native.js + native.css eingebunden, Capacitor vorgetäuscht,
 * sichere Bereiche 59/34 px), iPad 11″ quer 1194×834 und hoch 834×1194, Computer 1440×900.
 * Je Ansicht geprüft: Seitenfehler und console.error, waagerechtes Scrollen, Elemente über den Bildschirmrand,
 * abgeschnittener Text in Knöpfen/Überschriften, Überlappung in der Kopfzeile, Tab-Leiste über dem Inhalt.
 * Eigener Server auf dist, frische Browserprofile, kein Netz nach außen.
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
const FOTOS = process.env.RUNDGANG_FOTOS || '';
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

const DEVICES = [
  { name: 'iphone', viewport: { width: 393, height: 852 }, app: true, touch: true },
  { name: 'ipad-quer', viewport: { width: 1194, height: 834 }, touch: true },
  { name: 'ipad-hoch', viewport: { width: 834, height: 1194 }, touch: true },
  { name: 'computer', viewport: { width: 1440, height: 900 } },
  // iPhone SE (1. Gen.) bzw. iPad Split View: schmalste Breite, nur Kopfzeile und Startseiten
  { name: 'schmal-320', viewport: { width: 320, height: 640 }, touch: true, only: ['start', 'suche', 'grammatik-uebung', 'verben', 'L-start', 'L-unterricht'] }
].filter(d => !process.env.RUNDGANG_GERAETE || process.env.RUNDGANG_GERAETE.split(',').includes(d.name));

// Ansichten: [Name, Funktion im Browser (öffnet die Ansicht), nur für Lehrkräfte?, nur auf breiten Geräten?]
const VIEWS = [
  ['start', () => nav('start')],
  ['suche', () => { nav('suche'); const i = document.querySelector('#main input[type=search]'); if (i) { i.value = 'Perfekt'; i.dispatchEvent(new Event('input', { bubbles: true })); i.form?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); /* Build 27: Treffer sofort (sonst nach 150 ms Tipp-Pause) */ } }],
  ['grammatik', () => nav('grammatik')],
  ['grammatik-thema', () => { nav('grammatik'); document.querySelector('[data-gr-topic]')?.click(); }],
  ['grammatik-uebung', () => openListening('g-ecco1-artikel-sg-l1')],
  ['grammatik-uebung-korrigiert', () => { openListening('g-ecco1-artikel-sg-l1'); document.querySelector('#listening-form .checkbar [type=submit]')?.click(); }],
  ['verben', () => nav('verben')],
  ['verben-quiz', () => { VB_STATE.mode = 'quiz'; nav('verben'); document.querySelector('[data-vb="quiz-start"]')?.click(); }],
  ['zahlen', () => nav('zahlen')],
  ['wuerfeln', () => nav('wuerfeln')],
  ['vokabeln', () => nav('vokabeln')],
  ['wortschatz-buch', () => { nav('vokabeln'); document.querySelector('[data-vol]')?.click(); }],
  ['lernen', () => nav('lernen')],
  ['wortschatz-karten', () => { nav('lernen'); config.mode = 'cards'; document.querySelector('[data-action="start"]')?.click(); }],
  ['wortschatz-schreiben', () => { nav('lernen'); config.mode = 'write'; document.querySelector('[data-action="start"]')?.click(); }],
  ['wortschatz-zuordnen', () => { nav('lernen'); config.mode = 'match'; document.querySelector('[data-action="start"]')?.click(); }],
  ['wortschatz', () => nav('wortschatz')],
  ['hoeren', () => nav('hoeren')],
  ['hoeruebung', () => openListening(contentList('listening')[0].id)],
  ['pruefung', () => nav('pruefung')],
  ['sammlung', () => nav('sammlung')],
  ['verlauf', () => nav('verlauf')],
  ['fortschritt', () => nav('fortschritt')],
  ['hilfe', () => nav('hilfe')],
  ['quellen', () => nav('quellen')],
  ['redaktion', () => nav('redaktion')],
  ['einstellungen', () => { nav('start'); openSettings(); }, false, false, 'dialog'],
  ['mehr-blatt', () => { nav('start'); document.querySelector('.tabbar [data-sheet="more"]')?.click(); }, false, false, 'phone'],
  // Fenster (App-Build 6): Lernstand-Frage direkt nach der Anmeldung (Klasse is-auth stand noch), Konto, Teilen, QR, Wortschatz
  ['lernstand-frage', () => { nav('start'); accDialog().classList.add('is-auth'); syncChoose({ updated_at: '2026-11-27T09:54:00Z', data: {} }); }, false, false, 'dialog'],
  ['konto', () => { nav('start'); showTheisAccountSb(); }, false, false, 'dialog'],
  ['teilen', () => { nav('start'); document.getElementById('share')?.click(); }, false, false, 'dialog'],
  ['qr', () => { nav('start'); showQR(contentList('listening')[0].id); }, false, false, 'dialog'],
  ['wortschatz-ueben', () => { nav('vokabeln'); document.querySelector('[data-vol]')?.click(); document.querySelector('[data-ws="unit"]')?.click(); }, false, false, 'dialog'],
  ['vokabelset', () => { nav('start'); showVocabularySet(contentList('vocabulary')[0].id); }, false, false, 'dialog'],
  // Lehrkräfte
  ['L-start', () => nav('start'), true],
  ['L-hoeren', () => nav('hoeren'), true],
  ['L-unterricht', () => showTeaching(contentList('listening')[0].id), true],
  ['L-grammatik-uebung', () => openListening('g-ecco1-artikel-sg-l1'), true],
  ['L-klassen', () => nav('klassen'), true],
  ['L-cils', () => nav('cils'), true],
  ['L-redaktion', () => nav('redaktion'), true],
  ['L-mappe', () => { nav('start'); document.querySelector('[data-ws-open]')?.click(); }, true, false, 'dialog'],
  ['L-klassenlink', () => { nav('start'); klLinkDialog([contentList('listening')[0].id], 'Rundgang'); }, true, false, 'dialog'],
  ['L-unterricht-fenster', () => showTeaching(contentList('listening')[0].id), true, false, 'dialog'],
  ['L-beamer', () => { openListening('g-ecco1-artikel-sg-l1'); document.getElementById('beamer-open')?.click(); }, true, true],
  ['L-beamer-textgross', () => { prefs.textSize = 'sehrgross'; applyLook(); openListening(contentList('listening')[0].id); document.getElementById('beamer-open')?.click(); document.querySelector('[data-beamer="plus"]')?.click(); }, true, true]
];

/* Im Browser: Befunde der aktuellen Ansicht */
function inspect() {
  const out = [];
  const W = innerWidth;
  const vis = el => {
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const name = el => {
    const t = (el.getAttribute('aria-label') || el.innerText || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.classList.length ? '.' + [...el.classList].slice(0, 2).join('.') : '') + (t ? ` „${t}“` : '');
  };
  const main = document.getElementById('main');
  if (!document.querySelector('dialog[open]') && (!main || (main.innerText || '').trim().length < 20)) out.push('leere Ansicht');
  const sc = document.scrollingElement;
  if (sc.scrollWidth > W + 1) out.push(`waagerechtes Scrollen: ${sc.scrollWidth} > ${W}`);
  // Elemente über den Rand (außer in Bereichen, die selbst scrollen oder abschneiden)
  const clipped = el => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if (/auto|scroll|hidden|clip/.test(cs.overflowX)) return true;
      if (cs.position === 'fixed') return false;
    }
    return false;
  };
  const scope = document.querySelector('dialog[open]') || document.body;
  let edge = 0;
  for (const el of scope.querySelectorAll('button, a, input, select, textarea, h1, h2, h3, p, label, li, .chip, .pill, img, table')) {
    if (!vis(el) || clipped(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.right > W + 1 || r.left < -1) {
      if (edge++ < 3) out.push(`über den Rand: ${name(el)} (${Math.round(r.left)}…${Math.round(r.right)})`);
    }
  }
  // Abgeschnittener Text: Knöpfe, Reiter, Überschriften, deren Inhalt breiter/höher ist als ihr Kasten und abgeschnitten wird
  let cut = 0;
  for (const el of scope.querySelectorAll('button, [role=tab], h1, h2, h3, .chip, .pill, label, summary')) {
    if (!vis(el) || el.closest('.sr-only, [aria-hidden="true"]')) continue;
    const cs = getComputedStyle(el);
    if (cs.textOverflow === 'ellipsis') continue;
    const hid = /hidden|clip/.test(cs.overflowX) || /hidden|clip/.test(cs.overflowY);
    if (!hid) continue;
    if (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 3) {
      if (!(el.innerText || '').trim()) continue;
      if (cut++ < 3) out.push(`Text abgeschnitten: ${name(el)} (${el.scrollWidth}×${el.scrollHeight} in ${el.clientWidth}×${el.clientHeight})`);
    }
  }
  // Kopfzeile: sichtbare Bedienelemente dürfen sich nicht überlappen
  const top = document.querySelector('.topbar');
  if (top && vis(top) && !document.documentElement.classList.contains('is-beamer')) {
    const items = [...top.querySelectorAll('a, button, .audience-switch, #breadcrumb')].filter(el => vis(el) && !el.closest('.audience-switch button') && !(el.matches('a,button') && el.closest('.audience-switch')));
    for (let i = 0; i < items.length; i++)
      for (let j = i + 1; j < items.length; j++) {
        if (items[i].contains(items[j]) || items[j].contains(items[i])) continue;
        const a = items[i].getBoundingClientRect(),
          b = items[j].getBoundingClientRect();
        const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left),
          oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ox > 2 && oy > 2) out.push(`Kopfzeile überlappt: ${name(items[i])} / ${name(items[j])}`);
      }
    const sw = [...top.querySelectorAll('.audience-switch button')].filter(vis);
    if (sw.length > 1 && new Set(sw.map(b => Math.round(b.getBoundingClientRect().top))).size > 1) out.push('Kopfzeile: Umschalter Lernende/Lehrkräfte bricht um');
    for (const el of items) {
      const r = el.getBoundingClientRect();
      if (r.right > W + 1 || r.left < -1) out.push(`Kopfzeile über den Rand: ${name(el)}`);
    }
  }
  return out;
}

/* Im Browser: oberstes offenes Fenster/Blatt. Liegt es zwischen Statusleiste und Home-Balken, hat es Innenabstand,
   und ist nach dem Scrollen ans Ende jeder Inhalt sichtbar (nichts unten abgeschnitten, nichts am Rand)? */
function inspectDialog([safeTop, safeBottom]) {
  const out = [];
  const d = [...document.querySelectorAll('dialog[open]')].pop();
  if (!d) return ['kein Fenster offen'];
  const W = innerWidth, H = innerHeight;
  const r = d.getBoundingClientRect();
  const toBottom = r.bottom >= H - 1; // Blatt von unten: Home-Balken liegt im Blatt, Inhalt muss darüber enden
  const name = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + ' „' + (el.innerText || el.value || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 30) + '“';
  if (r.top < safeTop - 0.5) out.push(`Fenster unter der Statusleiste (oben ${Math.round(r.top)} < ${safeTop})`);
  if (!toBottom && r.bottom > H - safeBottom + 0.5) out.push(`Fenster im Home-Balken (unten ${Math.round(r.bottom)} > ${H - safeBottom})`);
  if (r.left < -0.5 || r.right > W + 0.5) out.push(`Fenster breiter als der Bildschirm`);
  const scrollers = [d, ...d.querySelectorAll('*')].filter(e => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1);
  scrollers.forEach(e => (e.scrollTop = e.scrollHeight));
  // Inhalt zugeklappter <details> ist nicht zu sehen, hat in Chromium aber Maße (content-visibility)
  const vis = el => { if (el.closest('details:not([open])') && !el.closest('summary')) return false; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return false; const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
  const els = [...d.querySelectorAll('h2, h3, p, small, button, a, label, input, select, textarea, li')].filter(vis);
  let edge = 0, cut = 0;
  for (const el of els) {
    const b = el.getBoundingClientRect();
    let hx = false;
    for (let p = el.parentElement; p && p !== d; p = p.parentElement) { const cs = getComputedStyle(p); if (/auto|scroll/.test(cs.overflowX) && p.scrollWidth > p.clientWidth + 1) { hx = true; break; } }
    if (!hx && !el.matches('.set-x, .auth-x, [data-close]') && (b.left < r.left + 14 || b.right > r.right - 14)) {
      if (edge++ < 2) out.push(`Inhalt am Fensterrand: ${name(el)} (${Math.round(b.left - r.left)} px / ${Math.round(r.right - b.right)} px)`);
    }
    let clipB = Math.min(H - (toBottom ? safeBottom : 0), r.bottom);
    for (let p = el.parentElement; p; p = p.parentElement) { if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowY)) clipB = Math.min(clipB, p.getBoundingClientRect().bottom); if (p === d) break; }
    if (b.bottom > clipB + 1 && b.top < clipB + 400) { if (cut++ < 2) out.push(`unten nicht erreichbar: ${name(el)} (${Math.round(b.bottom)} > ${Math.round(clipB)})`); }
  }
  scrollers.forEach(e => (e.scrollTop = 0));
  return out;
}

(async () => {
  const t0 = Date.now();
  const server = await serve();
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
  const findings = [];
  let count = 0;

  for (const dev of DEVICES) {
    const ctx = await browser.newContext({
      viewport: dev.viewport,
      locale: 'de-DE',
      reducedMotion: 'reduce',
      hasTouch: !!dev.touch,
      isMobile: !!dev.app,
      deviceScaleFactor: FOTOS ? 2 : 1,
      userAgent: dev.app ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148' : undefined
    });
    await ctx.route(/supabase\.co|youtube|ytimg|openverse|theisapps\.de/, r => r.abort());
    await ctx.addInitScript(app => {
      window.DAJE_E2E = true;
      if (app) window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', PluginHeaders: [], nativePromise: () => Promise.reject(new Error('Nachbildung')) };
    }, !!dev.app);
    const page = await ctx.newPage();
    let errs = [];
    await page.addInitScript(FRAGE_JA);
    page.on('dialog', d => d.accept());
    page.on('pageerror', e => errs.push('Seitenfehler: ' + e.message));
    page.on('console', m => {
      if (m.type() === 'error' && !/net::ERR|Failed to load resource|Nachbildung/.test(m.text())) errs.push('Konsole: ' + m.text());
    });
    await page.goto(base + (dev.app ? '?app' : ''), { waitUntil: 'load' });
    await page.waitForFunction(() => document.documentElement.classList.contains('shell-ready') && typeof nav === 'function');
    if (dev.app && !(await page.evaluate(() => document.documentElement.classList.contains('native-app')))) findings.push(`${dev.name}: App-Nachbildung nicht aktiv (native.js)`);
    if (dev.app && (await page.evaluate(() => { setPortalAudience('teach'); const v = !!document.getElementById('beamer-open')?.offsetParent; setPortalAudience('learn'); return v; }))) findings.push(`${dev.name}: Beamer-Knopf auf dem iPhone sichtbar`);
    errs.forEach(e => findings.push(`${dev.name} · Start: ${e}`));
    errs = [];
    const wide = dev.viewport.width > 860;
    for (const theme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: theme });
      let teach = false;
      for (const [vname, fn, forTeach, needWide, kind] of VIEWS) {
        if (needWide && !wide) continue;
        if (kind === 'phone' && wide) continue;
        if (dev.only && !dev.only.includes(vname)) continue;
        if (!!forTeach !== teach) {
          await page.evaluate(t => {
            document.querySelector('dialog[open]')?.close();
            setPortalAudience(t ? 'teach' : 'learn');
            refreshAudience();
          }, !!forTeach);
          teach = !!forTeach;
        }
        const label = `${dev.name} · ${theme} · ${vname}`;
        try {
          await page.evaluate(() => {
            document.querySelectorAll('dialog[open]').forEach(d => d.close());
            if (document.documentElement.classList.contains('is-beamer')) document.querySelector('[data-beamer="end"]')?.click();
            if (prefs.textSize !== 'normal') (prefs.textSize = 'normal'), applyLook();
            if (typeof session !== 'undefined' && session) session = null;
            window.scrollTo(0, 0);
          });
          await page.evaluate(`(${fn})()`);
          await page.waitForTimeout(60);
          if (dev.app && vname !== 'mehr-blatt' && kind !== 'dialog') {
            // einmal ans Seitenende und zurück: Tab-Leiste weicht aus, Bilder laden
            await page.evaluate(() => window.scrollTo(0, document.scrollingElement.scrollHeight));
            await page.waitForTimeout(30);
            await page.evaluate(() => window.scrollTo(0, 0));
          }
          if (FOTOS) await page.screenshot({ path: path.join(FOTOS, `${dev.name}-${theme}-${vname}.png`) });
          const f = await page.evaluate(inspect);
          if (kind === 'dialog' || kind === 'phone') f.push(...(await page.evaluate(inspectDialog, dev.app ? [59, 34] : [0, 0])));
          f.forEach(x => findings.push(`${label}: ${x}`));
        } catch (e) {
          findings.push(`${label}: Ablauf: ${String(e.message).split('\n')[0]}`);
        }
        errs.forEach(e => findings.push(`${label}: ${e}`));
        errs = [];
        count++;
      }
      await page.evaluate(() => {
        document.querySelectorAll('dialog[open]').forEach(d => d.close());
        if (document.documentElement.classList.contains('is-beamer')) document.querySelector('[data-beamer="end"]')?.click();
        setPortalAudience('learn');
        refreshAudience();
      });
    }
    await ctx.close();
  }
  await browser.close();
  server.close();
  const secs = ((Date.now() - t0) / 1000).toFixed(0);
  if (findings.length) {
    console.log(findings.map(f => 'FAIL ' + f).join('\n'));
    console.log(`\n${findings.length} Befunde in ${count} Ansichten (${secs} s).`);
    process.exit(1);
  }
  console.log(`ok   Rundgang: ${count} Ansichten auf ${DEVICES.length} Geräten, hell und dunkel, ohne Befund (${secs} s).`);
})().catch(e => {
  console.error(e);
  process.exit(1);
});
