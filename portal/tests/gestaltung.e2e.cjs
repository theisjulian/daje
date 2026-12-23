/* Browsertest Gestaltung Build 9 (7k-b9-gestaltung, Befunde UI9-01 … UI9-22 aus runde9/ui.md).
 *
 * Start (im Ordner portal):  CHROMIUM_PATH=/opt/pw-browsers/chromium node tests/gestaltung.e2e.cjs
 * Eigener Server auf dist; „App“-Geräte binden ios-app/web/native.js + native.css ein (wie rundgang.e2e.cjs) und setzen
 * die sicheren Bereiche je Gerät fest ein (iPhone hoch 59/34, quer links/rechts 59, unten 21). Kein Netz nach außen.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const DIST = path.resolve(path.join(__dirname, '..', 'dist'));
const NATIVE = path.resolve(path.join(__dirname, '..', '..', 'ios-app', 'web'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };
const SAFE = {
  hoch: { top: '59px', bottom: '34px', left: '0px', right: '0px' },
  quer: { top: '0px', bottom: '21px', left: '59px', right: '59px' }
};
const safeCss = (css, s) => css.replace(/env\(\s*safe-area-inset-(top|bottom|left|right)\s*(?:,[^()]*(?:\([^()]*\)[^()]*)*)?\)/g, (_, k) => s[k]);

function serve() {
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    const rel = decodeURIComponent(u.pathname);
    const lage = u.searchParams.get('app') || (/^\/__app\//.test(rel) ? 'hoch' : '');
    let file;
    if (rel === '/__app/native.js' || rel === '/__app/native.css') file = path.join(NATIVE, path.basename(rel));
    else file = path.join(DIST, rel === '/' ? 'index.html' : rel);
    if (!(file.startsWith(DIST) || file.startsWith(NATIVE)) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return res.writeHead(404).end('not found');
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    if (lage && /\.(css|html)$/.test(file)) {
      let s = fs.readFileSync(file, 'utf8');
      if (file.endsWith('.css')) s = safeCss(s, SAFE[lage] || SAFE.hoch);
      else {
        const anchor = '<link rel="stylesheet" href="intro.css">';
        s = s.replace(anchor, anchor + '<link rel="stylesheet" href="__app/native.css"><script src="__app/native.js"></script>');
        s = s.replace(/href="([^"]+\.css)"/g, (m, h) => (h.startsWith('__app') || /^https?:/.test(h) ? m : `href="${h}?app=${lage}"`));
      }
      return res.end(s);
    }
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
  const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
  async function open(opts = {}) {
    const ctx = await browser.newContext({
      viewport: opts.viewport || { width: 393, height: 852 },
      locale: 'de-DE',
      hasTouch: !!opts.app,
      isMobile: !!opts.app,
      reducedMotion: opts.motion || 'reduce',
      userAgent: opts.app ? UA_IPHONE : undefined
    });
    await ctx.route(/supabase\.co|youtube|ytimg|openverse|theisapps\.de/, r => r.abort());
    await ctx.addInitScript(
      ([app, skin, noE2E, intro]) => {
        if (!noE2E) window.DAJE_E2E = true;
        else Object.defineProperty(navigator, 'webdriver', { get: () => false });
        if (intro !== null) localStorage.setItem('daje-intro-v1', intro);
        if (skin) localStorage.setItem('ecco-look-v1', JSON.stringify({ skin, appearance: skin.endsWith('-dark') ? 'dark' : 'light', phase: 'auto', font: 'standard' }).replace(/-dark"/, '"'));
        if (app) {
          window.__nativeCalls = [];
          window.Capacitor = {
            isNativePlatform: () => true,
            getPlatform: () => 'ios',
            PluginHeaders: [{ name: 'Haptics' }],
            nativePromise: (p, m, a) => (window.__nativeCalls.push(p + '.' + m + (a && a.type ? ':' + a.type : '')), Promise.resolve({}))
          };
        }
      },
      [!!opts.app, opts.skin || '', !!opts.noE2E, opts.intro === undefined ? null : opts.intro]
    );
    const page = await ctx.newPage();
    page.on('dialog', d => d.accept());
    page.on('pageerror', e => problems.push('Seitenfehler: ' + e.message));
    const q = opts.app ? '?intro=0&app=' + opts.app : opts.noE2E ? '' : '?intro=0';
    await page.goto(base + q, { waitUntil: 'load' });
    if (!opts.noE2E) await page.waitForFunction(() => document.documentElement.classList.contains('shell-ready') && typeof nav === 'function');
    return { ctx, page };
  }

  // ---------- UI9-01 / UI9-02: Querformat ----------
  await step('Gestaltung B9: iPhone quer 852×393 und 844×390 – Tab-Leiste mittig und ganz sichtbar (Regression UI9-01)', async () => {
    for (const vp of [{ width: 852, height: 393 }, { width: 844, height: 390 }]) {
      const { ctx, page } = await open({ app: 'quer', viewport: vp });
      const r = await page.evaluate(() => {
        nav('start');
        const t = document.querySelector('.tabbar').getBoundingClientRect();
        return { l: t.left, r: t.right, w: innerWidth, vis: getComputedStyle(document.querySelector('.tabbar')).display };
      });
      assert.notEqual(r.vis, 'none', 'Tab-Leiste fehlt bei ' + vp.width);
      assert.ok(r.l >= 0 && r.r <= r.w, `Tab-Leiste über den Rand bei ${vp.width}: ${r.l}…${r.r}`);
      assert.ok(Math.abs((r.l + r.r) / 2 - r.w / 2) <= 2, `Tab-Leiste nicht mittig bei ${vp.width}: ${r.l}…${r.r}`);
      await ctx.close();
    }
  });

  await step('Gestaltung B9: iPhone Pro Max quer 932×430 – Seitenleiste und Inhalt außerhalb der sicheren Bereiche, Kopfzeile einzeilig', async () => {
    const { ctx, page } = await open({ app: 'quer', viewport: { width: 932, height: 430 } });
    const r = await page.evaluate(() => {
      nav('start');
      const box = s => document.querySelector(s)?.getBoundingClientRect();
      const icons = [...document.querySelectorAll('.nav-list button .ico')].map(i => i.getBoundingClientRect()).filter(r => r.width).map(r => r.left);
      const tops = [...document.querySelectorAll('.topbar .top-actions > button, .topbar .audience-switch')].filter(b => b.getBoundingClientRect().width).map(b => Math.round(b.getBoundingClientRect().top));
      return { mark: box('.appname .daje-mark').left, icons: Math.min(...icons), main: box('#main').right, tops, w: innerWidth };
    });
    assert.ok(r.mark >= 59, 'Logo unter der Sensorinsel: x=' + r.mark);
    assert.ok(r.icons >= 59, 'Symbole der Seitenleiste im sicheren Bereich: x=' + r.icons);
    assert.ok(r.main <= r.w - 59 + 1, 'Inhalt im rechten sicheren Bereich: ' + r.main);
    assert.ok(Math.max(...r.tops) - Math.min(...r.tops) < 30, 'Kopfzeile bricht um: ' + r.tops.join(','));
    await ctx.close();
  });

  // ---------- UI9-22: Startanimation nur beim ersten Start und nach einer neuen Fassung ----------
  await step('Gestaltung B9: Startanimation nicht nach langer Pause, aber beim ersten Start', async () => {
    const lang = Date.now() - 40 * 24 * 3600 * 1000;
    let { ctx, page } = await open({ noE2E: true, intro: JSON.stringify({ v: 1, t: lang, l: lang }) });
    assert.equal(await page.evaluate(() => !!document.querySelector('.intro')), false, 'Animation nach 40 Tagen Pause');
    await ctx.close();
    ({ ctx, page } = await open({ noE2E: true }));
    assert.equal(await page.evaluate(() => !!document.querySelector('.intro')), true, 'keine Animation beim ersten Start');
    await ctx.close();
  });

  // ---------- Hauptprüfungen auf dem iPhone (App) ----------
  const { ctx, page: p } = await open({ app: 'hoch' });

  await step('Gestaltung B9: Leerer Zustand einheitlich (Symbol, Titel, Satz, Aktion), Suchvorschläge antippbar', async () => {
    for (const v of ['sammlung', 'verlauf']) {
      const r = await p.evaluate(v => (nav(v), !!document.querySelector('#main .empty.has-ico .empty-ico svg') && !!document.querySelector('#main .empty.has-ico [data-nav]')), v);
      assert.ok(r, 'Leerzustand ohne Symbol/Aktion in ' + v);
    }
    await p.evaluate(() => {
      nav('suche');
      const i = document.getElementById('su-q');
      i.value = 'xqzw';
      i.dispatchEvent(new Event('input', { bubbles: true }));
    });
    assert.ok(await p.$('#su-res .empty.has-ico .empty-ico svg'), 'Suche ohne Treffer ohne Symbol');
    await p.click('#su-res .empty [data-su-q="congiuntivo"]');
    await p.waitForFunction(() => !document.querySelector('#su-res .empty') && document.getElementById('su-q').value === 'congiuntivo');
  });

  await step('Gestaltung B9: Drücken – Textknöpfe dimmen, Antwortfelder tönen (auch bei „Bewegung reduzieren“)', async () => {
    await p.evaluate(() => nav('fortschritt'));
    const quiet = await p.$('#main button.quiet:not(.button)');
    if (quiet) {
      const b = await quiet.boundingBox();
      await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      await p.mouse.down();
      const o = await quiet.evaluate(e => getComputedStyle(e).opacity);
      await p.mouse.move(2, 2); // loslassen außerhalb: kein Klick
      await p.mouse.up();
      assert.ok(+o < 0.9, 'Textknopf ohne Rückmeldung (opacity ' + o + ')');
    }
    await p.evaluate(() => openListening('g-ecco1-artikel-sg-l1'));
    const opt = await p.$('.gc-o');
    if (opt) {
      await opt.scrollIntoViewIfNeeded();
      const b = await opt.boundingBox();
      const before = await opt.evaluate(e => getComputedStyle(e).backgroundColor);
      await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      await p.mouse.down();
      const during = await opt.evaluate(e => getComputedStyle(e).backgroundColor);
      await p.mouse.move(2, 2);
      await p.mouse.up();
      assert.notEqual(during, before, 'Antwortfeld ohne Rückmeldung beim Drücken');
    }
  });

  await step('Gestaltung B9: Titelstufen – Seitentitel 34 px · 700, Abschnitte 22 px, Tab-Beschriftung 11 px', async () => {
    for (const v of ['start', 'grammatik', 'verben', 'fortschritt', 'suche']) {
      const h = await p.evaluate(v => {
        nav(v);
        const e = document.querySelector('#main h1:not(.sr-only)');
        const cs = getComputedStyle(e);
        return [cs.fontSize, cs.fontWeight];
      }, v);
      assert.deepEqual(h, ['34px', '700'], 'h1 in ' + v);
    }
    const h2 = await p.evaluate(() => (nav('grammatik'), getComputedStyle(document.querySelector('#main .sec-head h2')).fontSize));
    assert.equal(h2, '22px');
    const tab = await p.evaluate(() => getComputedStyle(document.querySelector('.tabbar .nav-label')).fontSize);
    assert.equal(tab, '11px');
  });

  await step('Gestaltung B9: Verben-Übungsart gewählt wie eine Auswahlkarte (Tönung + Kontur), kein Verlauf', async () => {
    const r = await p.evaluate(() => {
      nav('verben');
      const b = document.querySelector('.vb-mode-btn.on');
      const cs = getComputedStyle(b);
      return { img: cs.backgroundImage, shadow: cs.boxShadow, color: cs.color };
    });
    assert.ok(!/linear-gradient\(135deg/.test(r.img), 'noch Vollverlauf: ' + r.img);
    assert.match(r.shadow, /0px 0px 0px 2px/, 'keine 2-px-Kontur: ' + r.shadow);
    assert.notEqual(r.color, 'rgb(255, 255, 255)');
  });

  await step('Gestaltung B9: Seitenwechsel mit Richtung – hinein „vor“, zurück „zurueck“, Tabs ohne', async () => {
    const dirs = await p.evaluate(() => {
      const o = [];
      nav('grammatik');
      nav('verben');
      o.push(document.getElementById('main').dataset.pgDir);
      nav('grammatik');
      o.push(document.getElementById('main').dataset.pgDir);
      nav('hoeren');
      o.push(document.getElementById('main').dataset.pgDir);
      return o;
    });
    assert.deepEqual(dirs, ['vor', 'zurueck', '']);
  });

  await step('Gestaltung B9: Haptik – Auswahl-Rückmeldung bei Tab-Wechsel, nicht beim aktiven Tab; nicht an „Bewegung reduzieren“ gebunden', async () => {
    await p.evaluate(() => (document.querySelectorAll('dialog[open]').forEach(d => d.close()), document.activeElement?.blur(), nav('start'), (window.__nativeCalls.length = 0)));
    await p.waitForTimeout(400);
    await p.click('.tabbar [data-nav="grammatik"]');
    await p.waitForTimeout(50);
    await p.click('.tabbar [data-nav="grammatik"]');
    await p.waitForTimeout(50);
    const calls = await p.evaluate(() => window.__nativeCalls.slice());
    // selectionStart kommt nur einmal je Sitzung (evtl. schon bei einem früheren Chip), selectionChanged genau einmal
    assert.deepEqual(calls.filter(c => c !== 'Haptics.selectionStart'), ['Haptics.selectionChanged'], 'Aufrufe: ' + calls.join(','));
    // Kontext läuft mit reducedMotion: 'reduce' – Erfolgs-Haptik muss trotzdem kommen
    const ok = await p.evaluate(async () => {
      window.__nativeCalls.length = 0;
      window.dajeHaptik('richtig');
      await new Promise(r => setTimeout(r, 20));
      return window.__nativeCalls.slice();
    });
    assert.deepEqual(ok, ['Haptics.notification:SUCCESS']);
  });

  await step('Gestaltung B9: Textgröße „sehr groß“ wirkt auch in Fenstern/Blättern; Tab-Leiste bleibt', async () => {
    const r = await p.evaluate(() => {
      prefs.textSize = 'sehrgross';
      applyLook();
      nav('start');
      openSettings();
      const d = document.querySelector('dialog[open]');
      const z = getComputedStyle(d.firstElementChild).zoom;
      d.close();
      return { z, main: getComputedStyle(document.getElementById('main')).zoom, tab: getComputedStyle(document.querySelector('.tabbar')).zoom };
    });
    assert.equal(r.main, '1.25');
    assert.equal(r.z, '1.25', 'Fenster wächst nicht mit');
    assert.equal(r.tab, '1');
    await p.evaluate(() => {
      prefs.textSize = 'normal';
      applyLook();
    });
  });

  await step('Gestaltung B9: Konto-Fenster schließen 44 × 44 px, Symbole mit 1,8 px Linie', async () => {
    const r = await p.evaluate(() => {
      nav('start');
      showTheisAccountSb();
      const x = document.querySelector('dialog[open] .auth-x');
      const b = x ? x.getBoundingClientRect() : null;
      document.querySelector('dialog[open]')?.close();
      return { w: b && Math.round(b.width), h: b && Math.round(b.height), stroke: getComputedStyle(document.querySelector('.tabbar svg.ico')).strokeWidth };
    });
    if (r.w !== null) assert.deepEqual([r.w, r.h], [44, 44]);
    assert.equal(r.stroke, '1.8px');
  });

  await step('Gestaltung B9: Offline – Kapsel unter der Kopfzeile, Video-Kachel „braucht Internet“', async () => {
    await ctx.setOffline(true);
    await p.evaluate(() => dispatchEvent(new Event('offline')));
    const r = await p.evaluate(() => {
      nav('hoeren');
      const yt = contentList('listening').find(x => x.media && x.media.type === 'youtube');
      if (yt) openListening(yt.id);
      return { pill: !document.getElementById('offline-pill').hidden, yt: !!yt };
    });
    assert.ok(r.pill, 'keine Offline-Kapsel');
    if (r.yt) await p.waitForSelector('#youtube-container .player-offline');
    await ctx.setOffline(false);
    await p.evaluate(() => dispatchEvent(new Event('online')));
    assert.equal(await p.evaluate(() => document.getElementById('offline-pill').hidden), true);
  });

  await step('Gestaltung B9: 320 px + „sehr groß“ ohne waagerechtes Scrollen (Start, Verben, Fortschritt, Grammatik, Wortschatz)', async () => {
    await p.setViewportSize({ width: 320, height: 640 });
    const bad = await p.evaluate(() => {
      prefs.textSize = 'sehrgross';
      applyLook();
      const o = [];
      for (const v of ['start', 'verben', 'fortschritt', 'grammatik', 'vokabeln', 'zahlen']) {
        nav(v);
        const w = document.scrollingElement.scrollWidth;
        if (w > innerWidth + 1) o.push(v + ' ' + w);
      }
      prefs.textSize = 'normal';
      applyLook();
      return o;
    });
    assert.deepEqual(bad, []);
    await p.setViewportSize({ width: 393, height: 852 });
  });
  await ctx.close();

  // ---------- Farbwelten ----------
  await step('Gestaltung B9: Farbwelten – Kontrast Pop/Glas, Konto-Karte in Akzentfarbe, Glas-dunkel-Segment hell', async () => {
    const lum = c => {
      const m = c.match(/[\d.]+/g).map(Number);
      const f = v => ((v /= 255) <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
      return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]);
    };
    let { ctx: c1, page } = await open({ app: 'hoch', skin: 'pop' });
    assert.equal(await page.evaluate(() => (nav('verben'), getComputedStyle(document.querySelector('#main .eyebrow')).color)), 'rgb(196, 18, 108)');
    await c1.close();
    ({ ctx: c1, page } = await open({ app: 'hoch', skin: 'pop-dark' }));
    const tab = await page.evaluate(() => (nav('start'), getComputedStyle(document.querySelector('.tabbar [aria-current="page"]')).color));
    assert.ok(lum(tab) < 0.05, 'Pop dunkel: aktiver Tab noch weiß auf Pink: ' + tab);
    await c1.close();
    ({ ctx: c1, page } = await open({ app: 'hoch', skin: 'heft' }));
    const acc = await page.evaluate(() => {
      nav('start');
      openSettings();
      const a = document.querySelector('.settings-dialog .set-avatar.is-guest');
      const card = document.querySelector('.settings-dialog .set-card:not(.set-account)');
      return { img: a ? getComputedStyle(a).backgroundImage : 'none', bg: a ? getComputedStyle(a).backgroundColor : '', shadow: card ? getComputedStyle(card).boxShadow : 'none' };
    });
    assert.equal(acc.img, 'none', 'Heft: Schloss noch im daje-Verlauf');
    assert.equal(acc.bg, 'rgb(44, 74, 154)');
    assert.ok(!/4px 4px 0px/.test(acc.shadow), 'Heft: Versatzschatten in den Einstellungen');
    await c1.close();
    ({ ctx: c1, page } = await open({ app: 'hoch', skin: 'glas-dark' }));
    const seg = await page.evaluate(() => {
      nav('start');
      openSettings();
      const on = document.querySelector('.settings-dialog .pills .pill[aria-pressed="true"]');
      const off = on.parentElement.querySelector('.pill:not([aria-pressed="true"])');
      return [getComputedStyle(on).backgroundColor, getComputedStyle(off).backgroundColor];
    });
    const alpha = c => (c.match(/[\d.]+/g).length > 3 ? +c.match(/[\d.]+/g)[3] : 1);
    assert.ok(alpha(seg[0]) > alpha(seg[1]), 'Glas dunkel: gewählte Option nicht heller: ' + seg.join(' | '));
    await c1.close();
  });

  await browser.close();
  server.close();
  if (problems.length) console.log('Seitenfehler:\n  ' + problems.slice(0, 8).join('\n  '));
  const failed = results.filter(r => r[0] !== 'ok').length;
  console.log(`\n${results.length - failed}/${results.length} Prüfungen bestanden`);
  process.exit(failed || problems.length ? 1 : 0);
})();
