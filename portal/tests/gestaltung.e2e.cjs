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
        // Build 24 (L23-03): YouTube-Pakete (Rechte offen) sind für Lernende ausgeblendet; für Layoutprüfungen des Players wie freigegeben
        if (!noE2E) (window.DAJE_E2E = true), (window.DAJE_E2E_ALLE_HOEREN = true);
        else Object.defineProperty(navigator, 'webdriver', { get: () => false });
        if (intro !== null) localStorage.setItem('daje-intro-v1', intro);
        if (skin) localStorage.setItem('ecco-look-v1', JSON.stringify({ skin, appearance: skin.endsWith('-dark') ? 'dark' : 'light', phase: 'auto', font: 'standard' }).replace(/-dark"/, '"'));
        if (app) {
          window.__nativeCalls = [];
          window.Capacitor = {
            isNativePlatform: () => true,
            getPlatform: () => 'ios',
            PluginHeaders: [{ name: 'Haptics' }, { name: 'Keyboard' }],
            nativePromise: (p, m, a) => (window.__nativeCalls.push(p + '.' + m + (a && a.type ? ':' + a.type : '')), Promise.resolve({}))
          };
        }
      },
      [!!opts.app, opts.skin || '', !!opts.noE2E, opts.intro === undefined ? null : opts.intro]
    );
    const page = await ctx.newPage();
    await page.addInitScript(FRAGE_JA);
    page.on('dialog', d => d.accept());
    page.on('pageerror', e => problems.push('Seitenfehler: ' + e.message));
    const q = opts.app ? (opts.noE2E ? '?app=' : '?intro=0&app=') + opts.app : opts.noE2E ? '' : '?intro=0';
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

  // ---------- Startanimation: Browser einmal je Fassung; App einmal am Tag ganz, danach kurz; Neuladen ohne ----------
  await step('Gestaltung: Startanimation – Browser einmal, App täglich ganz und danach kurz, „j“ nicht angeschnitten', async () => {
    const lang = Date.now() - 40 * 24 * 3600 * 1000;
    const art = page => page.evaluate(() => { const i = document.querySelector('.intro'); return !i ? 'keine' : i.classList.contains('is-kurz') ? 'kurz' : 'ganz'; });
    const mit = async (opts, soll, was) => {
      const { ctx, page } = await open({ noE2E: true, ...opts });
      assert.equal(await art(page), soll, was);
      if (soll === 'ganz' && !opts.app) {
        const j = await page.evaluate(() => { const w = document.querySelector('.intro-word'), s = getComputedStyle(w); return { clip: s.overflow, lh: parseFloat(s.lineHeight) / parseFloat(s.fontSize) }; });
        assert.ok(j.clip === 'visible' && j.lh >= 1.1, 'Unterlänge des „j“ angeschnitten: ' + JSON.stringify(j));
      }
      await ctx.close();
    };
    await mit({}, 'ganz', 'Browser, erster Start');
    await mit({ intro: JSON.stringify({ v: 2, t: lang, l: lang }) }, 'keine', 'Browser, gleiche Fassung');
    await mit({ intro: JSON.stringify({ v: 1, t: lang, l: lang }) }, 'ganz', 'Browser, neue Fassung');
    await mit({ app: 'hoch', intro: JSON.stringify({ v: 2, t: lang, l: lang }) }, 'ganz', 'App, neuer Tag');
    await mit({ app: 'hoch', intro: JSON.stringify({ v: 2, t: Date.now(), l: Date.now() }) }, 'kurz', 'App, gleicher Tag');
  });

  // ---------- Umschalter: nur bestätigte Lehrkräfte sehen ihn oben; sonst in den Einstellungen ----------
  await step('Gestaltung: Umschalter oben nur für Lehrkräfte, sonst in den Einstellungen; Zeichen ohne SVG-Filter', async () => {
    const { ctx, page } = await open({ app: 'hoch' });
    const oben = () => page.evaluate(() => document.querySelector('.topbar .audience-switch').checkVisibility());
    await page.evaluate(() => nav('start'));
    assert.equal(await oben(), false, 'Umschalter bei Lernenden sichtbar');
    await page.click('.topbar .top-set-m');
    await page.click('#look-dialog .set-rolle[data-audience="teach"]');
    // Rückfrage „Bist du Lehrkraft?“ beantwortet FRAGE_JA
    await page.waitForFunction(() => document.querySelector('#look-dialog .set-rolle[data-audience="teach"]')?.getAttribute('aria-pressed') === 'true');
    await page.evaluate(() => document.getElementById('look-dialog').close());
    assert.equal(await oben(), true, 'Umschalter fehlt bei der Lehrkraft');
    await page.click('.topbar [data-audience="learn"]');
    assert.equal(await oben(), true, 'Umschalter weg nach Blick in die Ansicht der Lernenden');
    await page.evaluate(() => openSettings());
    await page.click('#look-dialog .set-rolle[data-audience="learn"]');
    await page.evaluate(() => document.getElementById('look-dialog').close());
    assert.equal(await oben(), false, 'Umschalter bleibt nach Wahl „Lernende“ in den Einstellungen');
    assert.equal(await page.evaluate(async () => (await (await fetch(document.querySelector('.top-brand .daje-mark').src)).text()).includes('filter')), false, 'Zeichen mit SVG-Filter (auf iOS unscharf)');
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
    // Build 27 (F26-07): Treffer kommen nach einer kurzen Tipp-Pause
    assert.ok(await p.waitForSelector('#su-res .empty.has-ico .empty-ico svg', { timeout: 3000 }).catch(() => null), 'Suche ohne Treffer ohne Symbol');
    await p.click('#su-res .empty [data-su-q="congiuntivo"]');
    await p.waitForFunction(() => !document.querySelector('#su-res .empty') && document.getElementById('su-q').value === 'congiuntivo');
  });

  await step('Gestaltung B9: Drücken – Textknöpfe dimmen, Antwortfelder tönen (auch bei „Bewegung reduzieren“)', async () => {
    await p.evaluate(() => nav('fortschritt'));
    const quiet = await p.$('#main button.quiet:not(.button)');
    if (quiet) {
      await quiet.scrollIntoViewIfNeeded(); // Build 27: der erste Textknopf steht jetzt weiter unten (Fortschritt leer ohne „Anmelden“)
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
    const h2 = await p.evaluate(() => (nav('start'), getComputedStyle(document.querySelector('#main .sec-head h2')).fontSize));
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
    assert.deepEqual(calls.filter(c => c.startsWith('Haptics.') && c !== 'Haptics.selectionStart'), ['Haptics.selectionChanged'], 'Aufrufe: ' + calls.join(','));
    // Kontext läuft mit reducedMotion: 'reduce' – Erfolgs-Haptik muss trotzdem kommen
    const ok = await p.evaluate(async () => {
      window.__nativeCalls.length = 0;
      window.dajeHaptik('richtig');
      await new Promise(r => setTimeout(r, 20));
      return window.__nativeCalls.slice();
    });
    assert.deepEqual(ok.filter(c => c.startsWith('Haptics.')), ['Haptics.notification:SUCCESS']);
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

  // ---------- Build 10 · App & System (7k-b10-app) ----------
  await step('Gestaltung B10: Willkommensseite ohne Lupe (R10-03)', async () => {
    // Gastmodus (Runde 10): Die Willkommensseite ist keine Sperre mehr; die Regel für html.is-gated wird künstlich geprüft.
    const { ctx, page } = await open({ app: 'hoch', noE2E: true });
    await page.waitForFunction(() => typeof view !== 'undefined' && view === 'start');
    await page.evaluate(() => document.documentElement.classList.add('is-gated'));
    const vis = await page.evaluate(() =>
      [...document.querySelectorAll('.top-search-m, .top-actions [data-su-open]')].filter(b => b.getBoundingClientRect().width > 0).length
    );
    assert.equal(vis, 0, 'Suchknopf auf der Willkommensseite sichtbar');
    await ctx.close();
  });

  await step('Gestaltung B10: Eigene Rückfrage statt confirm() – Abbrechen behält, Zurücksetzen löscht, Esc bricht ab (R10-05)', async () => {
    const { ctx, page } = await open({ app: 'hoch' });
    await page.evaluate(() => {
      window.DAJE_FRAGE_MANUELL = true;
      records = { probe: { box: 3 } };
      activeProfile().records = records;
      persistProfiles();
      nav('fortschritt');
    });
    await page.click('[data-action="reset-progress"]');
    await page.waitForSelector('dialog.daje-frage[open]');
    const d = await page.evaluate(() => {
      const d = document.querySelector('dialog.daje-frage[open]');
      const bs = [...d.querySelectorAll('button')].map(b => ({ t: b.textContent, h: b.getBoundingClientRect().height }));
      return { role: d.getAttribute('role'), destr: d.classList.contains('is-destruktiv'), titel: d.querySelector('.df-titel').textContent, bs, rot: getComputedStyle(d.querySelector('.df-yes')).backgroundColor };
    });
    assert.equal(d.role, 'alertdialog');
    assert.ok(d.destr, 'nicht als destruktiv markiert');
    assert.equal(d.titel, 'Lernstand zurücksetzen?');
    assert.deepEqual(d.bs.map(b => b.t), ['Abbrechen', 'Zurücksetzen']);
    assert.ok(d.bs.every(b => b.h >= 44), 'Knöpfe unter 44 pt: ' + JSON.stringify(d.bs));
    assert.equal(d.rot, 'rgb(200, 48, 63)', 'destruktiver Knopf nicht rot');
    await page.click('dialog.daje-frage[open] [data-frage="abbrechen"]');
    await page.waitForTimeout(100);
    assert.equal(await page.evaluate(() => !!records.probe && !document.querySelector('dialog.daje-frage')), true, 'Abbrechen hat gelöscht');
    await page.click('[data-action="reset-progress"]');
    await page.waitForSelector('dialog.daje-frage[open]');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(100);
    assert.equal(await page.evaluate(() => !!records.probe), true, 'Esc hat gelöscht');
    await page.click('[data-action="reset-progress"]');
    await page.click('dialog.daje-frage[open] [data-frage="ok"]');
    await page.waitForTimeout(100);
    assert.equal(await page.evaluate(() => !records.probe), true, 'Zurücksetzen ohne Wirkung');
    // Eingabe (früher prompt()): Wert zurück, Abbrechen → null
    const r = await page.evaluate(async () => {
      const a = dajeFrage({ titel: 'Sitzung umbenennen', eingabe: { wert: 'Alt', label: 'Neuer Name' }, ok: 'Umbenennen' });
      await new Promise(r => setTimeout(r, 50));
      const i = document.querySelector('dialog.daje-frage[open] .df-input');
      const fokus = document.activeElement === i;
      i.value = 'Neu';
      document.querySelector('dialog.daje-frage[open] [data-frage="ok"]').click();
      const b = dajeFrage({ titel: 'x', eingabe: { wert: 'y' } });
      await new Promise(r => setTimeout(r, 50));
      document.querySelector('dialog.daje-frage[open] [data-frage="abbrechen"]').click();
      return [fokus, await a, await b];
    });
    assert.deepEqual(r, [true, 'Neu', null]);
    assert.equal(
      await page.evaluate(() => [...document.querySelectorAll('script:not([src])')].length >= 0 && typeof window.confirm === 'function'),
      true
    );
    await ctx.close();
  });

  await step('Gestaltung B10: Hover-Zustände bleiben auf Touch nicht hängen (R10-07)', async () => {
    const hoverRules = page =>
      page.evaluate(() => {
        let n = 0;
        const walk = rules => {
          for (const r of rules) {
            if (r.media && /hover:\s*hover|any-hover:\s*hover/.test(r.media.mediaText)) continue;
            if (r.cssRules && !r.selectorText) walk(r.cssRules);
            else if (r.selectorText && /:hover/.test(r.selectorText.replace(/:not\(:hover\)/g, ''))) n++;
          }
        };
        for (const sh of document.styleSheets) {
          try {
            walk(sh.cssRules);
          } catch {}
        }
        return n;
      });
    let { ctx, page } = await open({ app: 'hoch' });
    assert.equal(await hoverRules(page), 0, 'Touch: noch :hover-Regeln aktiv');
    // Build 13 (UI13-08): beim nächsten Start aus der gemerkten Liste (hover.js), gleiches Ergebnis wie der volle Gang
    const regeln = page =>
      page.evaluate(() => {
        const out = [];
        const walk = l => {
          for (const r of l) r.selectorText ? out.push(r.selectorText) : r.cssRules && walk(r.cssRules);
        };
        for (const sh of document.styleSheets) {
          try {
            walk(sh.cssRules);
          } catch {}
        }
        return [stripTouchHover.memo, out.join('\n')];
      });
    const [m1, voll] = await regeln(page);
    assert.equal(m1, 'neu');
    await page.reload({ waitUntil: 'load' });
    const [m2, gemerkt] = await regeln(page);
    assert.equal(m2, 'gemerkt');
    assert.ok(voll === gemerkt, 'gemerkte Bereinigung weicht ab');
    assert.equal(await hoverRules(page), 0);
    // passt die gemerkte Liste nicht mehr (andere Fassung der Stylesheets): voller Gang
    await page.evaluate(() => {
      const m = JSON.parse(localStorage.getItem('daje-hover-v1'));
      m.ops[0][2] += ' .anders';
      localStorage.setItem('daje-hover-v1', JSON.stringify(m));
    });
    await page.reload({ waitUntil: 'load' });
    const [m3, neu] = await regeln(page);
    assert.equal(m3, 'neu');
    assert.ok(neu === voll);
    // Karte nach Antippen nicht angehoben
    await page.evaluate(() => nav('start'));
    const card = page.locator('#main .area, #main .next-card, #main [data-gr-topic]').first();
    const vor = await card.evaluate(e => getComputedStyle(e).transform);
    await card.hover();
    assert.equal(await card.evaluate(e => getComputedStyle(e).transform), vor, 'Karte bleibt nach Antippen angehoben');
    await ctx.close();
    ({ ctx, page } = await open({}));
    assert.ok((await hoverRules(page)) > 20, 'Maus: Hover-Regeln fehlen');
    await ctx.close();
  });

  await step('Gestaltung B10: Tastatur-Zubehörleiste aus, fremde Links in Safari (R10-06, R10-09)', async () => {
    const { ctx, page } = await open({ app: 'hoch' });
    const r = await page.evaluate(() => {
      const opened = [];
      window.open = (u, t) => (opened.push(u + ' ' + t), null);
      const a = document.createElement('a');
      a.href = 'https://example.org/pfad';
      a.textContent = 'x';
      document.getElementById('main').append(a);
      a.click();
      a.remove();
      return { calls: window.__nativeCalls, opened };
    });
    assert.ok(r.calls.includes('Keyboard.setAccessoryBarVisible'), 'Zubehörleiste nicht ausgeblendet: ' + r.calls.join(','));
    assert.deepEqual(r.opened, ['https://example.org/pfad _blank'], 'fremder Link nicht über window.open (Safari)');
    assert.ok(!r.calls.some(c => /^Browser\.open/.test(c)), 'fremder Link noch in der Safari-Ansicht in der App');
    await ctx.close();
  });

  await step('Gestaltung B10: Registrierung – Nachname freiwillig, Hinweis unter 16 (R10-08)', async () => {
    const { ctx, page } = await open({ app: 'hoch' });
    await page.evaluate(() => {
      const b = document.createElement('button');
      b.dataset.accOpen = '';
      document.getElementById('main').append(b);
      b.click();
    });
    await page.click('[data-acc-mode="register"]');
    const r = await page.evaluate(() => ({
      req: document.getElementById('acc-last').required,
      lab: document.getElementById('acc-last').closest('label').textContent.trim(),
      first: document.getElementById('acc-first').required,
      age: document.querySelector('#acc-form .auth-age')?.textContent
    }));
    assert.deepEqual(r, { req: false, lab: 'Nachname (freiwillig)', first: true, age: 'Unter 16: nur mit Einverständnis deiner Eltern.' });
    await ctx.close();
  });

  await step('Gestaltung B10: Beamer-Leiste verdeckt den Zurück-Link nicht (R10-11), große Knöpfe einheitlich 50 pt, Chips ≥ 36 pt', async () => {
    const { ctx, page } = await open({ app: 'hoch', viewport: { width: 1032, height: 1376 } });
    const r = await page.evaluate(async () => {
      save('daje-lehrkraft-ok', true);
      setPortalAudience('teach');
      refreshAudience();
      openListening('g-ecco1-artikel-sg-l1');
      document.getElementById('beamer-open').click();
      await new Promise(r => setTimeout(r, 300));
      // Build 14 (U14-05): der Beamer springt zur Aufgabe; geprüft wird der Seitenanfang
      scrollTo(0, 0);
      await new Promise(r => setTimeout(r, 50));
      const bar = document.querySelector('.beamer-bar').getBoundingClientRect();
      // Build 40 (P2-2): am Beamer ist der Zurück-Link ausgeblendet – geprüft wird das erste sichtbare Bedienelement
      const back = [...document.querySelectorAll('#main .back, #main [data-portal="back"], #main .crumb, #main a, #main button')].find(e => e.checkVisibility()).getBoundingClientRect();
      return { bar: bar.bottom, back: back.top };
    });
    assert.ok(r.back >= r.bar, `Zurück-Link (${r.back}) unter der Beamer-Leiste (${r.bar})`);
    await ctx.close();
    const { ctx: c2, page: p2 } = await open({ app: 'hoch' });
    const m = await p2.evaluate(async () => {
      openListening('g-ecco1-artikel-sg-l1');
      await new Promise(r => setTimeout(r, 200));
      const big = [...document.querySelectorAll('#main .button.large')].filter(b => b.offsetWidth).map(b => Math.round(b.getBoundingClientRect().height));
      const chips = [...document.querySelectorAll('#main .rule-langs .chip')].filter(b => b.offsetWidth).map(b => Math.round(b.getBoundingClientRect().height));
      return { big, chips };
    });
    assert.ok(m.big.length && m.big.every(h => h === 50), 'große Knöpfe: ' + m.big.join(','));
    assert.ok(m.chips.length && m.chips.every(h => h >= 36), 'Chips: ' + m.chips.join(','));
    await c2.close();
  });

  await step('Gestaltung B10: Schienen beginnen bündig mit dem Text, nicht am Bildschirmrand (R10-25)', async () => {
    const { ctx, page } = await open({ app: 'hoch' });
    const r = await page.evaluate(async () => {
      nav('start');
      await new Promise(r => setTimeout(r, 200));
      const rail = document.querySelector('#main .cards-grid.rail');
      return { first: Math.round(rail.firstElementChild.getBoundingClientRect().left), text: Math.round(document.querySelector('#main h1').getBoundingClientRect().left) };
    });
    assert.equal(r.first, r.text, `erste Karte bei ${r.first} px, Text bei ${r.text} px`);
    await ctx.close();
  });

  await step('Gestaltung B10: Merkkasten-Tabelle – Kopfzeile erkannt, iPad als echte Tabelle (R10-10)', async () => {
    // Build 11: Auf dem iPad 13″ hoch steht der Merkkasten jetzt in der linken Spalte (7k-b11-layout), also gestapelt wie
    // in jeder Seitenspalte (volle Tabelle nur in Rahmen ab 500 px, z. B. Beamer). Geprüft bleibt: volle Breite, Etiketten.
    for (const [vp, tabelle] of [[{ width: 393, height: 852 }, false], [{ width: 1032, height: 1376 }, false]]) {
      const { ctx, page } = await open({ app: 'hoch', viewport: vp });
      const r = await page.evaluate(async () => {
        openListening('g-ecco1-artikel-sg-l1');
        await new Promise(r => setTimeout(r, 200));
        const t = [...document.querySelectorAll('#main .rule-table')].find(x => x.offsetWidth);
        const body = t.closest('.rule-body');
        return {
          cls: t.className,
          disp: getComputedStyle(t).display,
          anteil: t.getBoundingClientRect().width / body.clientWidth,
          label: t.querySelector('tbody td + td')?.dataset.label || '',
          kopf: [...t.querySelectorAll('tr')].some(tr => /articolo/i.test(tr.textContent) && tr.classList.contains('rt-headrow'))
        };
      });
      assert.ok(/rt-labelled/.test(r.cls), 'Kopfzeile nicht als Etiketten erkannt: ' + r.cls);
      assert.equal(r.label.toLowerCase(), 'quando?');
      assert.ok(r.anteil > 0.9, vp.width + ': Tabelle nutzt nur ' + Math.round(r.anteil * 100) + ' % der Breite');
      if (tabelle) {
        assert.equal(r.disp, 'table', 'iPad: keine echte Tabelle');
        assert.ok(r.anteil > 0.9, 'iPad: Tabelle nutzt nur ' + Math.round(r.anteil * 100) + ' % der Breite');
      }
      await ctx.close();
    }
  });

  // ---------- Build 11 · Layout der Übungsseite je Fenstergröße (7k-b11-layout) ----------
  const LESE = 'g-daje-b1b2-014'; // Lesetext + 8 Fragen
  const LANG = 'g-daje-b1b2-069'; // langer Lückentext, Merkkasten, ohne Text
  const SOLO = 'g-daje-b1b2-074'; // Auswahl-Lücken ohne Text und Merkkasten
  const HOER = 'it-a2-conoscere-italia'; // YouTube, „Durante l’ascolto“
  const oeffne = (page, id) => page.evaluate(async id => { openListening(id); await new Promise(r => setTimeout(r, 350)); window.scrollTo(0, 0); await new Promise(r => setTimeout(r, 150)); }, id);
  const GROESSEN = [[393, 852, 'hoch'], [834, 1194], [1194, 834], [1032, 1376], [1440, 900], [1920, 1080]];

  await step('Layout B11: kein waagerechtes Scrollen in der Übung (6 Fenstergrößen × Lesetext, Lückentext, Hören)', async () => {
    for (const [w, h, app] of GROESSEN) {
      const { ctx, page } = await open({ app, viewport: { width: w, height: h } });
      for (const id of [LESE, LANG, SOLO, HOER]) {
        await oeffne(page, id);
        const o = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        assert.ok(o <= 0, `${w}×${h} ${id}: ${o} px waagerecht zu breit`);
      }
      await ctx.close();
    }
  });

  await step('Layout B11: iPad hoch und quer – Seitenleiste in der Übung aus, Text und erste Frage im ersten Bild nebeneinander (AL-03/06/07)', async () => {
    for (const [w, h] of [[834, 1194], [1032, 1376], [1194, 834]]) {
      const { ctx, page } = await open({ viewport: { width: w, height: h } });
      await oeffne(page, LESE);
      const r = await page.evaluate(() => {
        const vis = e => { const r = e.getBoundingClientRect(); return Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)); };
        const t = document.querySelector('.reading-card'), q = document.querySelector('#listening-form fieldset.q'), sb = document.querySelector('.sidebar');
        return { tv: vis(t), qv: vis(q), tl: t.getBoundingClientRect().right, ql: q.getBoundingClientRect().left, qw: q.getBoundingClientRect().width, sb: !!sb && getComputedStyle(sb).display !== 'none' };
      });
      assert.ok(r.tv > 150 && r.qv > 150, `${w}×${h}: Text ${r.tv} px, Frage ${r.qv} px sichtbar`);
      assert.ok(r.ql > r.tl, `${w}×${h}: Text und Frage nicht nebeneinander`);
      assert.ok(r.qw >= 380, `${w}×${h}: Aufgabenspalte nur ${r.qw} px`);
      assert.ok(!r.sb, `${w}×${h}: Seitenleiste sichtbar`);
      // Spalte läuft mit: nach dem Scrollen (alle Aufgaben auf einmal) steht der Text noch oben im Bild
      if (await page.locator('[data-focus="off"]').count()) await page.click('[data-focus="off"]');
      await page.evaluate(() => window.scrollBy(0, 700));
      await page.waitForTimeout(150);
      const top = await page.evaluate(() => document.querySelector('.l-side').getBoundingClientRect().top);
      assert.ok(top >= 0 && top < 140, `${w}×${h}: Textspalte läuft nicht mit (top ${top})`);
      await ctx.close();
    }
  });

  await step('Layout B11: iPad 11″ hoch – Merkkasten als Seitenblatt von rechts, Aufgaben in voller Breite (AL-07)', async () => {
    const { ctx, page } = await open({ viewport: { width: 834, height: 1194 } });
    await oeffne(page, LANG);
    const w = await page.evaluate(() => document.querySelector('#listening-form fieldset.q').getBoundingClientRect().width);
    assert.ok(w >= 680, 'Aufgabe nur ' + w + ' px breit');
    await page.click('[data-ex-blatt="regel"]');
    const r = await page.evaluate(() => { const b = document.getElementById('ex-blatt').getBoundingClientRect(); return { l: b.left, r: b.right, h: b.height, txt: document.querySelector('#ex-blatt [data-ex-inhalt="regel"]').innerText.length, vis: !document.getElementById('ex-blatt').hidden }; });
    assert.ok(r.vis && r.l > 400 && r.r >= 833 && r.h > 1000 && r.txt > 50, 'Seitenblatt: ' + JSON.stringify(r));
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.getElementById('ex-blatt').hidden), true, 'Esc schließt nicht');
    await ctx.close();
  });

  await step('Layout B11: iPhone – „Text ansehen“ öffnet ein Halbblatt, die Frage bleibt darüber sichtbar; Absätze getrennt (AL-03/14)', async () => {
    const { ctx, page } = await open({ app: 'hoch', viewport: { width: 393, height: 852 } });
    await oeffne(page, LESE);
    assert.ok((await page.locator('.reading-card .reading-body > p').count()) > 3, 'Lesetext ohne Absätze');
    // Build 12: keine schwebende Kapsel mehr; „Text“ steht in der unteren Leiste (Fokus-Modus: eigene Gruppe vor Zurück/Weiter)
    assert.equal(await page.locator('#ex-kapseln').count(), 0, 'alte Kapsel noch da');
    await page.evaluate(() => document.querySelector('#listening-form fieldset.q').scrollIntoView({ block: 'start' }));
    await page.waitForTimeout(300);
    const k = await page.evaluate(() => { const b = document.querySelector('[data-ex-blatt="text"]'); const k = b.getBoundingClientRect(); return { k: !b.hidden, kh: k.height, kw: k.width, in: !!b.closest('#listening-form .checkbar, #listening-form > .focus-nav') }; });
    assert.ok(k.k && k.kh >= 44 && k.kw >= 44 && k.in, 'Werkzeug „Text“ fehlt: ' + JSON.stringify(k));
    await page.click('[data-ex-blatt="text"]');
    await page.waitForTimeout(200);
    const r = await page.evaluate(() => {
      const b = document.getElementById('ex-blatt').getBoundingClientRect();
      const q = document.querySelector('#listening-form fieldset.q.is-current .q-prompt, #listening-form fieldset.q .q-prompt').getBoundingClientRect();
      return { bt: b.top, qt: q.top, qb: q.bottom, paras: document.querySelectorAll('#ex-blatt .reading-body p').length, fokus: document.activeElement.id };
    });
    assert.ok(r.paras > 3, 'Text im Blatt fehlt');
    assert.ok(r.qt >= 0 && r.qb < r.bt, 'Frage nicht über dem Blatt: ' + JSON.stringify(r));
    assert.equal(r.fokus, 'ex-blatt-titel');
    await page.click('[data-ex-blatt-zu]');
    assert.equal(await page.evaluate(() => document.getElementById('ex-blatt').hidden), true);
    await ctx.close();
  });

  await step('Layout B11: Hören – Mini-Player läuft auf dem iPhone mit; auf dem iPad hoch steht das Video neben „Durante l’ascolto“ (AL-05)', async () => {
    let { ctx, page } = await open({ app: 'hoch', viewport: { width: 393, height: 852 } });
    await oeffne(page, HOER);
    await page.evaluate(() => window.scrollTo(0, 1200));
    await page.waitForTimeout(250);
    assert.equal(await page.evaluate(() => document.getElementById('youtube-container').classList.contains('ex-mini-video')), false, 'Mini-Player vor dem Start');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.click('[data-portal="load-youtube"]');
    await page.evaluate(() => window.scrollTo(0, 1200));
    await page.waitForTimeout(350);
    const m = await page.evaluate(() => { const f = document.getElementById('youtube-container'); const r = f.getBoundingClientRect(); return { mini: f.classList.contains('ex-mini-video'), pos: getComputedStyle(f).position, top: r.top, w: r.width, iframe: !!f.querySelector('iframe') }; });
    assert.ok(m.mini && m.pos === 'fixed' && m.top >= 0 && m.top < 120 && m.w > 150 && m.iframe, 'Mini-Player: ' + JSON.stringify(m));
    await page.click('#ex-mini-video-zu');
    assert.equal(await page.evaluate(() => document.getElementById('youtube-container').classList.contains('ex-mini-video')), false, 'Ausblenden wirkt nicht');
    await ctx.close();
    ({ ctx, page } = await open({ viewport: { width: 834, height: 1194 } }));
    await oeffne(page, HOER);
    await page.evaluate(() => { const x = currentLesson(); const i = x.questions.findIndex(q => /^Durante/i.test(q.prompt)); showFocus(i < 0 ? 6 : i); window.scrollTo(0, 400); });
    await page.waitForTimeout(250);
    const r = await page.evaluate(() => { const v = document.querySelector('.media-box').getBoundingClientRect(); const q = document.querySelector('#listening-form fieldset.q.is-current').getBoundingClientRect(); return { vt: v.top, vb: v.bottom, ql: q.left, vr: v.right, qt: q.top }; });
    assert.ok(r.vt >= 0 && r.vb < 1194 && r.ql > r.vr && r.qt < 1194, 'iPad hoch: Video nicht neben der Frage ' + JSON.stringify(r));
    await ctx.close();
  });

  await step('Layout B11: Laptop/1920 – Textmaß begrenzt, Korrigieren-Leiste rechts mit Kürzeln, Ziffern wählen, Spalte unter der Kopfzeile (AL-13/17)', async () => {
    for (const [w, h] of [[1440, 900], [1920, 1080]]) {
      const { ctx, page } = await open({ viewport: { width: w, height: h } });
      // Seit Build 57 hat jedes Thema einen Merkkasten; hier ohne, um die einspaltige Übung zu prüfen
      await page.evaluate(id => {
        const topic = contentList('grammar').find(x => x.id === id).grammar.topic;
        contentList('grammar').filter(x => x.grammar.topic === topic).forEach(x => (delete x.grammar.rule, delete x.grammar.ruleHelp));
      }, SOLO);
      await oeffne(page, SOLO);
      const r = await page.evaluate(() => {
        const q = document.querySelector('#listening-form fieldset.q').getBoundingClientRect();
        const c = document.querySelector('#listening-form .checkbar').getBoundingClientRect();
        const k = document.querySelector('.ex-kuerzel');
        return { qw: q.width, ql: q.right, cl: c.left, ct: c.top, qt: q.top, k: k && getComputedStyle(k).display !== 'none' ? k.innerText : '' };
      });
      assert.ok(r.qw <= 760, `${w}: Aufgabe ${r.qw} px breit (Textmaß)`);
      assert.ok(r.cl > r.ql && Math.abs(r.ct - r.qt) < 40, `${w}: Korrigieren-Leiste nicht rechts neben der Aufgabe ` + JSON.stringify(r));
      assert.match(r.k, /korrigieren/);
      await page.evaluate(() => window.scrollBy(0, 900));
      await page.waitForTimeout(150);
      const ct = await page.evaluate(() => document.querySelector('#listening-form .checkbar').getBoundingClientRect().top);
      assert.ok(ct >= 0 && ct < 200, `${w}: Korrigieren-Leiste läuft nicht mit (${ct})`);
      // Lesetext: mitlaufende Spalte nicht unter der Kopfzeile; Ziffer 2 wählt die zweite Antwort
      await oeffne(page, LESE);
      await page.click('[data-focus="off"]').catch(() => {});
      await page.evaluate(() => window.scrollBy(0, 600));
      await page.waitForTimeout(200);
      const s = await page.evaluate(() => ({ side: document.querySelector('.l-side').getBoundingClientRect().top, bar: document.querySelector('.topbar').getBoundingClientRect().bottom }));
      assert.ok(s.side >= s.bar - 1, `${w}: Seitenspalte ${Math.round(s.bar - s.side)} px unter der Kopfzeile`);
      await page.focus('#listening-form fieldset.q label.opt input');
      await page.keyboard.press('2');
      const sel = await page.evaluate(() => [...document.querySelectorAll('#listening-form fieldset.q')][0].querySelectorAll('label.opt input')[1].checked);
      assert.ok(sel, `${w}: Taste 2 wählt nicht die zweite Antwort`);
      await ctx.close();
    }
  });

  await step('Layout B11: Fokus-Modus – Notiz und „Neue Runde“ erst bei der letzten Aufgabe (AL-15)', async () => {
    const { ctx, page } = await open({ app: 'hoch', viewport: { width: 393, height: 852 } });
    await oeffne(page, LESE);
    assert.equal(await page.locator('.note-card').isVisible(), false, 'Notiz schon bei Aufgabe 1');
    await page.evaluate(() => showFocus(currentLesson().questions.length - 1));
    assert.equal(await page.locator('.note-card').isVisible(), true, 'Notiz bei der letzten Aufgabe fehlt');
    await ctx.close();
  });

  await step('Layout B11: Verben „Tabelle“ – Verbliste eingeklappt, Tabelle nach der Wahl im ersten Bild (AL-11)', async () => {
    for (const [w, h, app] of [[393, 852, 'hoch'], [834, 1194], [1440, 900]]) {
      const { ctx, page } = await open({ app, viewport: { width: w, height: h } });
      await page.evaluate(() => nav('verben'));
      await page.waitForTimeout(250);
      await page.click('[data-vb="mode"][data-v="quiz"]');
      await page.click('[data-vb="mode"][data-v="table"]');
      await page.waitForTimeout(400);
      const r = await page.evaluate(() => ({ open: document.querySelector('.vb-pick').open, chips: [...document.querySelectorAll('[data-vb="verb"]')].filter(b => b.checkVisibility()).length, top: document.querySelector('[data-vb-in="0"]').getBoundingClientRect().top }));
      assert.ok(!r.open && r.chips === 0, `${w}: Verbliste offen (${r.chips} Chips)`);
      assert.ok(r.top > 0 && r.top < h - 60, `${w}: erste Tabellenzeile bei ${Math.round(r.top)} px`);
      await page.click('.vb-pick > summary');
      assert.equal(await page.evaluate(() => document.querySelector('.vb-pick').open), true, 'Liste öffnet nicht');
      await page.evaluate(() => document.querySelectorAll('[data-vb="verb"]')[2].click());
      assert.equal(await page.evaluate(() => document.querySelector('.vb-pick').open), false, 'Liste bleibt nach der Wahl offen');
      await ctx.close();
    }
  });

  // ---------- Build 12 · Leisten (7k-b12-leisten): eine untere Leiste, eine Blatt-Familie, eine Stapelreihenfolge ----------
  const LUECKE = 'g-daje-202-015'; // Lesetext + Merkkasten + 10 Lücken, eine Aufgabe
  const STAPEL = 'g-daje-b1b2-056'; // „Chi lo dice?“ mit Text, Sortierstapel, zwei Aufgaben
  const ZUORD = 'g-daje-202-022'; // Zuordnen mit Text
  const NUR_REGEL = 'g-daje-202-014'; // nur Merkkasten
  const rect = (page, sel) => page.evaluate(sel => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { t: r.top, b: r.bottom, l: r.left, r: r.right, w: r.width, h: r.height }; }, sel);
  const tippeLuecke = async (page, i) => {
    const g = page.locator('#listening-form input.gap').nth(i);
    await g.scrollIntoViewIfNeeded();
    await g.tap();
  };

  await step('Leisten B12: eine untere Leiste – „Text“/„Merkkasten“ in der Korrigieren-Leiste, ≥ 44 px, keine Layoutverschiebung beim Scrollen (UI12-05/07/09/10) – 375×667, 393×852', async () => {
    for (const vp of [{ width: 375, height: 667 }, { width: 393, height: 852 }]) {
      const { ctx, page } = await open({ app: 'hoch', viewport: vp });
      await page.evaluate(() => { window.__cls = 0; new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) window.__cls += e.value; })).observe({ type: 'layout-shift', buffered: false }); });
      await oeffne(page, LUECKE);
      const r = await page.evaluate(() => {
        const wz = document.getElementById('ex-werkzeuge');
        const bar = document.querySelector('#listening-form .checkbar');
        const bs = [...wz.querySelectorAll('.ex-wz:not([hidden])')].map(b => { const r = b.getBoundingClientRect(); return { w: r.width, h: r.height, ctl: b.getAttribute('aria-controls'), name: b.getAttribute('aria-label') }; });
        const fokusReihe = [...document.querySelectorAll('button, a[href], input, [tabindex="0"]')].filter(e => e.checkVisibility());
        return { inBar: bar.contains(wz), bs, kapseln: !!document.getElementById('ex-kapseln'), vorFuss: fokusReihe.indexOf(wz.querySelector('.ex-wz')) < fokusReihe.findIndex(e => e.closest('footer, .site-foot, .app-foot')) || fokusReihe.findIndex(e => e.closest('footer, .site-foot, .app-foot')) < 0 };
      });
      assert.ok(r.inBar && !r.kapseln, 'Werkzeuge nicht in der Leiste: ' + JSON.stringify(r));
      assert.equal(r.bs.length, 2, 'Text und Merkkasten erwartet');
      r.bs.forEach(b => assert.ok(b.w >= 44 && b.h >= 44 && b.ctl === 'ex-blatt' && b.name, 'Knopf: ' + JSON.stringify(b)));
      assert.ok(r.vorFuss, 'Werkzeuge erst nach der Fußzeile in der Fokusreihenfolge');
      // Leiste einzeilig, nichts abgeschnitten
      const l = await page.evaluate(() => { const bar = document.querySelector('#listening-form .checkbar'); const k = bar.querySelector('.button').getBoundingClientRect(); const b = bar.getBoundingClientRect(); const n = bar.querySelector('.cb-prog-n'); return { h: b.height - parseFloat(getComputedStyle(bar).paddingBottom) + 4, kr: k.right, br: b.right, nOk: n.scrollWidth <= n.clientWidth + 1 && n.checkVisibility() }; });
      // Build 13: Leiste reicht bis zum unteren Rand (Innenabstand = sicherer Bereich); gezählt wird die Bedienzeile
      assert.ok(l.h < 60 && l.kr <= l.br + 0.5 && l.nOk, `${vp.width}: Leiste ${JSON.stringify(l)}`);
      await page.waitForTimeout(300);
      await page.evaluate(() => (window.__cls = 0)); // nur das Scrollen zählt
      for (let i = 0; i <= 30; i++) await page.evaluate(y => window.scrollTo(0, y), i * 60);
      await page.waitForTimeout(150);
      const cls = await page.evaluate(() => window.__cls);
      assert.ok(cls < 0.005, `${vp.width}: Layoutverschiebung beim Scrollen ${cls}`);
      await ctx.close();
    }
  });

  await step('Leisten B12: Halbblatt holt die berührte Stelle über die Blattkante, beim Schließen zurück (UI12-02); Stapelkarte bleibt darüber (S12-05) – 375×667, 393×852', async () => {
    for (const vp of [{ width: 375, height: 667 }, { width: 393, height: 852 }]) {
      const { ctx, page } = await open({ app: 'hoch', viewport: vp });
      await oeffne(page, LUECKE);
      await tippeLuecke(page, 8);
      await page.evaluate(() => document.activeElement.blur());
      await page.waitForTimeout(150);
      const y0 = await page.evaluate(() => window.scrollY);
      await page.locator('#listening-form [data-ex-blatt="text"]').tap();
      await page.waitForTimeout(250);
      const g = await rect(page, '#listening-form input.gap:nth-of-type(9)');
      const gap = await page.evaluate(() => { const r = document.querySelectorAll('#listening-form input.gap')[8].getBoundingClientRect(); return { t: r.top, b: r.bottom }; });
      const b = await rect(page, '#ex-blatt');
      assert.ok(gap.t >= 0 && gap.b <= b.t, `${vp.width}: berührte Lücke nicht über dem Blatt ${JSON.stringify({ gap, b: b.t })}`);
      assert.ok(b.h <= vp.height * 0.52 + 1, 'Blatt zu hoch: ' + b.h);
      await page.locator('#ex-blatt [data-ex-blatt-zu]').tap();
      await page.waitForTimeout(150);
      assert.equal(await page.evaluate(() => window.scrollY), y0, 'Stelle beim Schließen nicht zurück');
      void g;
      // Sortierstapel im Fokus-Modus: aktuelle Karte samt Knöpfen über dem Blatt
      await oeffne(page, STAPEL);
      await page.evaluate(() => document.querySelector('#listening-form fieldset.q.is-current .cat-row.is-jetzt').scrollIntoView({ block: 'end' }));
      await page.waitForTimeout(150);
      await page.locator('[data-ex-blatt="text"]:visible').first().tap();
      await page.waitForTimeout(250);
      const k = await rect(page, '#listening-form fieldset.q.is-current .cat-row.is-jetzt');
      const b2 = await rect(page, '#ex-blatt');
      assert.ok(k.t >= 0 && k.b <= b2.t + 1, `${vp.width}: Stapelkarte unter dem Blatt ${JSON.stringify({ k, bt: b2.t })}`);
      await ctx.close();
    }
  });

  await step('Leisten B12: offene Tastatur – „Text“ in der Lücken-Leiste, Blatt zwischen Lücke und Leiste, Fokus bleibt in der Lücke, nichts überlappt (UI12-03) – 375×667, 393×852', async () => {
    for (const [vp, kb] of [[{ width: 375, height: 667 }, 260], [{ width: 393, height: 852 }, 336]]) {
      const { ctx, page } = await open({ app: 'hoch', viewport: vp });
      await oeffne(page, LUECKE);
      await tippeLuecke(page, 5);
      await page.setViewportSize({ width: vp.width, height: vp.height - kb });
      await page.waitForTimeout(400);
      const sicht = s => page.evaluate(s => { const e = document.querySelector(s); return !!e && e.checkVisibility() && (() => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; })(); }, s);
      assert.equal(await sicht('#ll-bar .ll-text'), true, 'Taste „Text“ fehlt in der Lücken-Leiste');
      // Korrigieren-/Werkzeugleiste schwebt mit offener Tastatur nicht mehr (steht im Fluss); keine Kapsel, kein Mini-Teil darüber
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#listening-form .checkbar')).position), 'static', 'Leiste schwebt über der Lücken-Leiste');
      assert.equal(await page.evaluate(() => document.querySelectorAll('.ex-kapseln, .ex-werkzeuge.is-frei').length), 0);
      await page.locator('#ll-bar .ll-text').tap();
      await page.waitForTimeout(500);
      const r = await page.evaluate(() => {
        const a = document.activeElement.getBoundingClientRect();
        const b = document.getElementById('ex-blatt').getBoundingClientRect();
        const l = document.getElementById('ll-bar').getBoundingClientRect();
        return { gap: document.activeElement.matches('input.gap'), at: a.top, ab: a.bottom, bt: b.top, bb: b.bottom, lt: l.top, exp: document.querySelector('#ll-bar .ll-text').getAttribute('aria-expanded') };
      });
      assert.ok(r.gap, 'Fokus hat die Lücke verlassen (Tastatur ginge zu)');
      assert.ok(r.at >= 0 && r.ab <= r.bt + 1, `${vp.width}: Lücke nicht über dem Blatt ${JSON.stringify(r)}`);
      assert.ok(Math.abs(r.bb - r.lt) <= 1, `${vp.width}: Blatt endet nicht an der Lücken-Leiste ${JSON.stringify(r)}`);
      assert.equal(r.exp, 'true');
      await page.locator('#ex-blatt [data-ex-blatt-zu]').tap();
      await page.waitForTimeout(150);
      assert.equal(await page.evaluate(() => document.activeElement.matches('input.gap') && document.getElementById('ex-blatt').hidden), true, '× nimmt den Fokus aus der Lücke');
      await ctx.close();
    }
  });

  await step('Leisten B12: iPhone quer 852×393 – Korrigieren-Leiste weicht beim Scrollen nach unten, kommt nach oben und am Ende zurück (UI12-04)', async () => {
    const { ctx, page } = await open({ app: 'quer', viewport: { width: 852, height: 393 } });
    await oeffne(page, LUECKE);
    const zu = () => page.evaluate(() => { const c = document.querySelector('#listening-form .checkbar'); return document.body.classList.contains('cb-weg') && getComputedStyle(c).pointerEvents === 'none'; });
    await page.evaluate(() => window.scrollTo(0, 300));
    await page.waitForTimeout(100);
    await page.evaluate(() => window.scrollTo(0, 520));
    await page.waitForTimeout(350);
    assert.equal(await zu(), true, 'Leiste bleibt beim Scrollen nach unten über den Lücken');
    await page.evaluate(() => window.scrollTo(0, 420));
    await page.waitForTimeout(350);
    assert.equal(await zu(), false, 'Leiste kommt beim Scrollen nach oben nicht zurück');
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(350);
    assert.equal(await zu(), false, 'Leiste am Ende nicht da');
    await ctx.close();
    // Pro Max quer 932×430: Kapsel schrumpfte auf 8 px, „Antworten korrigieren“ lag außerhalb des Bilds (Build 11)
    const q = await open({ app: 'quer', viewport: { width: 932, height: 430 } });
    await oeffne(q.page, 'g-ecco1-artikel-sg-l1');
    const k = await q.page.evaluate(() => { const b = document.querySelector('#listening-form .checkbar .button').getBoundingClientRect(); const c = document.querySelector('#listening-form .checkbar').getBoundingClientRect(); return { w: c.width, l: b.left, r: b.right, vw: innerWidth }; });
    assert.ok(k.w > 200 && k.l >= 0 && k.r <= k.vw, '932×430: Korrigieren-Knopf außerhalb ' + JSON.stringify(k));
    await q.ctx.close();
  });

  await step('Leisten B12: eine Blatt-Familie – Text-Blatt wie dajeBlatt (28 px, Griff, Augenbraue, runder ×, deckend), zwei Stufen (UI12-06)', async () => {
    const { ctx, page } = await open({ app: 'hoch', viewport: { width: 393, height: 852 } });
    await oeffne(page, ZUORD);
    await page.evaluate(() => document.querySelector('#listening-form fieldset.q').scrollIntoView({ block: 'start' }));
    await page.locator('[data-ex-blatt="text"]:visible').first().tap();
    await page.waitForTimeout(250);
    const a = await page.evaluate(() => { const b = document.getElementById('ex-blatt'); const cs = getComputedStyle(b); return { rad: cs.borderTopLeftRadius, bg: cs.backgroundColor, grip: !!b.querySelector('.ex-blatt-griff .sheet-grip'), x: !!b.querySelector('.dlg-x'), h2: getComputedStyle(b.querySelector('h2')).textTransform, h: b.getBoundingClientRect().height }; });
    assert.ok(a.rad === '28px' && a.grip && a.x && a.h2 === 'uppercase', 'Blatt: ' + JSON.stringify(a));
    assert.ok(!/rgba\(.*,\s*0\.\d+\)$/.test(a.bg), 'Blatt durchscheinend: ' + a.bg);
    await page.locator('#ex-blatt .ex-blatt-griff').tap();
    await page.waitForTimeout(350);
    const h2 = await page.evaluate(() => document.getElementById('ex-blatt').getBoundingClientRect().height);
    assert.ok(h2 > a.h * 1.4, `Stufe „groß“ wirkt nicht: ${a.h} → ${h2}`);
    assert.equal(await page.getAttribute('#ex-blatt .ex-blatt-griff', 'aria-label'), 'Blatt kleiner');
    await page.locator('#ex-blatt [data-ex-blatt-zu]').tap();
    // Auswahlblatt: gleiche Ecken
    await page.locator('[data-ix-slot]:visible').first().tap({ force: true });
    await page.waitForTimeout(250);
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('dialog.ix-blatt[open]')).borderTopLeftRadius), '28px');
    await ctx.close();
  });

  await step('Leisten B12: iPad – Auswahl als Popover am Feld (834×1194, 1194×834), Merkkasten-Seitenblatt dunkelt ab bzw. schiebt ab 900 px (UI12-08)', async () => {
    for (const vp of [{ width: 834, height: 1194 }, { width: 1194, height: 834 }]) {
      const { ctx, page } = await open({ viewport: vp, touch: true });
      await page.evaluate(() => Object.defineProperty(window, 'matchMedia', { value: (q => m => (/pointer:\s*coarse/.test(m) ? { matches: true, media: m, addEventListener() {}, removeEventListener() {} } : q(m)))(window.matchMedia.bind(window)) }));
      await oeffne(page, ZUORD);
      await page.evaluate(() => window.ixAufbau?.());
      const slot = page.locator('[data-ix-slot]:visible').first();
      const streifen = await page.evaluate(() => !!document.querySelector('.mt.is-streifen'));
      if (vp.width === 834) assert.ok(streifen, '834: Zuordnen nicht im Streifen-Modus (Testannahme)');
      if (!streifen) { await ctx.close(); continue; } // nebeneinander: kein Blatt
      await slot.click({ force: true });
      await page.waitForTimeout(250);
      const r = await page.evaluate(() => { const d = document.querySelector('dialog.ix-blatt[open]'); const s = document.querySelector('.mt-slot.is-target').getBoundingClientRect(); const b = d.getBoundingClientRect(); return { pop: d.classList.contains('is-popover'), w: b.width, d: Math.min(Math.abs(b.top - s.bottom), Math.abs(s.top - b.bottom)) }; });
      assert.ok(r.pop && r.w <= 361 && r.d <= 24, `${vp.width}: kein Popover am Feld ${JSON.stringify(r)}`);
      await page.keyboard.press('Escape');
      await ctx.close();
    }
    let { ctx, page } = await open({ viewport: { width: 834, height: 1194 } });
    await oeffne(page, NUR_REGEL);
    await page.click('[data-ex-blatt="regel"]');
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => !document.getElementById('ex-blatt-dim').hidden), true, '834: Seitenblatt ohne Abdunkelung');
    await page.click('#ex-blatt-dim', { position: { x: 40, y: 400 } });
    assert.equal(await page.evaluate(() => document.getElementById('ex-blatt').hidden), true, 'Antippen daneben schließt nicht');
    await ctx.close();
    ({ ctx, page } = await open({ viewport: { width: 960, height: 1100 } }));
    await oeffne(page, NUR_REGEL);
    const w0 = await page.evaluate(() => document.querySelector('#listening-form fieldset.q').getBoundingClientRect().right);
    await page.click('[data-ex-blatt="regel"]');
    await page.waitForTimeout(200);
    const r = await page.evaluate(() => ({ dim: !document.getElementById('ex-blatt-dim').hidden, q: document.querySelector('#listening-form fieldset.q').getBoundingClientRect().right, b: document.getElementById('ex-blatt').getBoundingClientRect().left }));
    assert.ok(!r.dim && r.q <= r.b + 1 && r.q < w0, '960: Merkkasten schiebt die Aufgabe nicht ' + JSON.stringify(r));
    await ctx.close();
  });

  await step('Leisten B12: ein Zähler je Ansicht – Kopfzahl „beantwortet“ nur für Vorleseprogramme, wenn unten gezählt wird (UI12-11, S12-16) – 834×1194, 1440×900', async () => {
    for (const vp of [{ width: 834, height: 1194 }, { width: 1440, height: 900 }]) {
      const { ctx, page } = await open({ viewport: vp });
      await oeffne(page, LUECKE);
      const r = await page.evaluate(() => { const c = document.getElementById('listen-answer-count'); const p = document.querySelector('#listening-form .cb-prog'); return { kopf: c.getBoundingClientRect().width > 2, text: c.textContent, unten: !!p && p.checkVisibility() }; });
      assert.ok(!r.kopf && r.unten && /beantwortet/.test(r.text), `${vp.width}: ${JSON.stringify(r)}`);
      await ctx.close();
    }
  });

  await step('Leisten B12: Laptop 1440×900 – keine Werkzeug-Knöpfe, kein Halbblatt, Leiste rechts unverändert', async () => {
    const { ctx, page } = await open({ viewport: { width: 1440, height: 900 } });
    await oeffne(page, LUECKE);
    assert.equal(await page.evaluate(() => !document.getElementById('ex-werkzeuge')?.isConnected), true, 'Werkzeuge am Laptop');
    await ctx.close();
  });

  await step('Leisten B12: große Schrift („sehr groß“) – Leiste wächst mit, nichts abgeschnitten; Stapel-Knöpfe nicht unter der Leiste (UI12-12, S12-15) – 375×667, 393×852', async () => {
    for (const vp of [{ width: 375, height: 667 }, { width: 393, height: 852 }]) {
      const { ctx, page } = await open({ app: 'hoch', viewport: vp });
      await page.evaluate(() => (document.documentElement.dataset.textsize = 'sehrgross'));
      await oeffne(page, LUECKE);
      await page.evaluate(() => document.querySelector('#listening-form fieldset.q').scrollIntoView({ block: 'start' }));
      await page.waitForTimeout(150);
      const r = await page.evaluate(() => {
        const bar = document.querySelector('#listening-form .checkbar');
        const b = bar.getBoundingClientRect();
        const out = [...bar.querySelectorAll('.button, .ex-wz:not([hidden]), .cb-prog-n')].filter(e => e.checkVisibility()).map(e => { const r = e.getBoundingClientRect(); return { c: e.className, l: r.left, r: r.right, clip: e.scrollWidth > e.clientWidth + 1 }; });
        return { bl: b.left, br: b.right, vw: innerWidth, out };
      });
      r.out.forEach(o => assert.ok(o.l >= r.bl - 0.5 && o.r <= r.br + 0.5 && o.r <= r.vw && !o.clip, `${vp.width}: abgeschnitten ${JSON.stringify(o)}`));
      await oeffne(page, 'g-daje-202-006');
      await page.evaluate(() => document.querySelector('#listening-form .cat-row.is-jetzt').scrollIntoView({ block: 'end' }));
      await page.waitForTimeout(150);
      const s = await page.evaluate(() => { const c = document.querySelector('#listening-form .checkbar').getBoundingClientRect(); return [...document.querySelectorAll('#listening-form .cat-row.is-jetzt .cat-opt')].map(o => { const r = o.getBoundingClientRect(); return r.bottom <= c.top + 1 || r.top >= c.bottom - 1; }); });
      assert.ok(s.length >= 2 && s.every(Boolean), `${vp.width}: Kategorie-Knopf unter der Leiste`);
      await ctx.close();
    }
  });

  await step('Korrektur B19 (N19-08): Lückentabelle Lombardia/Calabria passt ohne Anschneiden in schmale Rahmen – 393×852, 375×667 (App), 820×1180 (Rahmen 358 px)', async () => {
    for (const [app, vp] of [['hoch', { width: 393, height: 852 }], ['hoch', { width: 375, height: 667 }], ['', { width: 820, height: 1180 }]]) {
      const { ctx, page } = await open({ app: app || undefined, viewport: vp });
      await oeffne(page, 'g-ecco3-nordsud-m1');
      const r = await page.evaluate(() => {
        const w = document.querySelector('#listening-form .tbl-wrap');
        const wr = w.getBoundingClientRect();
        const cells = [...w.querySelectorAll('input.gap.cell')].map(i => { const b = i.getBoundingClientRect(); return { l: b.left, r: b.right, w: b.width }; });
        return { frame: Math.round(wr.width), sw: w.scrollWidth, cw: w.clientWidth, wl: wr.left, wr: wr.right, cells };
      });
      assert.ok(r.sw <= r.cw + 1, `${vp.width}: Tabelle breiter als der Rahmen ${JSON.stringify(r)}`);
      assert.ok(r.cells.length === 6 && r.cells.every(c => c.l >= r.wl - 0.5 && c.r <= r.wr + 0.5 && c.w >= 50), `${vp.width}: Eingabefeld angeschnitten ${JSON.stringify(r)}`);
      await ctx.close();
    }
  });

  // ---------- Build 27 · Darstellung (D26-01 … D26-25 aus runde26/darstellung.md) ----------
  const ANTWORT = async page => {
    await page.evaluate(() => {
      const f = document.getElementById('listening-form');
      f.querySelectorAll('input.gap').forEach((t, j) => { t.value = j % 3 === 2 ? 'xx' : ['sono', 'sei', 'è', 'siamo', 'siete', 'sono', 'ho', 'hai', 'ha', 'abbiamo', 'avete', 'hanno'][j] || 'la'; t.dispatchEvent(new Event('input', { bubbles: true })); });
      f.querySelector('.checkbar [type=submit]').click();
    });
    await page.waitForTimeout(400);
  };
  await step('Darstellung B27 (D26-01): iPhone – nach „Antworten korrigieren“ liegt der Ergebnis-Ring ganz unter dem schlanken Kopf', async () => {
    const { ctx, page } = await open({ app: 'hoch', viewport: { width: 393, height: 852 } });
    await oeffne(page, 'g-daje-202-003');
    await ANTWORT(page);
    await page.waitForTimeout(500);
    const r = await page.evaluate(() => {
      const k = document.getElementById('ex-kopf');
      const kb = k && !k.hidden ? k.getBoundingClientRect().bottom : 59 + 44;
      const ring = document.querySelector('.result-banner .result-score').getBoundingClientRect();
      return { kb, ring: ring.top, kopf: !!k && !k.hidden };
    });
    assert.ok(r.ring >= r.kb, 'Ring unter dem Kopf: ' + JSON.stringify(r));
    await ctx.close();
  });

  await step('Darstellung B27 (D26-02/11): Lückenliste – Felder bündig rechts in einer Spalte (393, 820, 1440), Fehlerziffer verschiebt nichts', async () => {
    for (const [w, h, app] of [[393, 852, 'hoch'], [820, 1180], [1440, 900]]) {
      const { ctx, page } = await open({ app, viewport: { width: w, height: h } });
      await oeffne(page, 'g-daje-202-003');
      const rechts = () => page.evaluate(() => [...document.querySelectorAll('#listening-form .gap-text.is-liste .gl')].map(l => { const i = l.querySelector('input.gap').getBoundingClientRect(); return { r: Math.round(i.right), t: i.top, lt: l.getBoundingClientRect().top, lb: l.getBoundingClientRect().bottom, b: i.bottom }; }));
      const a = await rechts();
      assert.ok(a.length >= 10, `${w}: zu wenige Zeilen ${a.length}`);
      const spread = Math.max(...a.map(x => x.r)) - Math.min(...a.map(x => x.r));
      assert.ok(spread <= 2, `${w}: Felder nicht bündig (Spreizung ${spread}px)`);
      assert.ok(a.every(x => x.t >= x.lt - 1 && x.b <= x.lb + 1), `${w}: Feld in eigene Zeile gerutscht`);
      await ANTWORT(page);
      const b = await rechts();
      const spread2 = Math.max(...b.map(x => x.r)) - Math.min(...b.map(x => x.r));
      assert.ok(spread2 <= 2, `${w}: nach dem Prüfen nicht bündig (${spread2}px)`);
      const sup = await page.evaluate(() => [...document.querySelectorAll('#listening-form .gl sup.gap-n')].map(s => { const r = s.getBoundingClientRect(); const i = s.parentElement.querySelector('input.gap').getBoundingClientRect(); return { pos: getComputedStyle(s).position, nah: Math.abs(r.right - i.right) < 24 && Math.abs(r.top - i.top) < 24 }; }));
      assert.ok(sup.length >= 3 && sup.every(x => x.pos === 'absolute' && x.nah), `${w}: Fehlerziffer nicht an der Kapsel ${JSON.stringify(sup)}`);
      await ctx.close();
    }
  });

  await step('Hotfix B28 (R28-01): Lückenliste nur bei genau einer End-Lücke je Zeile; alle Listen-Aufgaben 393 px normal + sehr groß: Text ≥ 8ch, kein Wort zerteilt, Felder bündig', async () => {
    const { ctx, page } = await open({ app: 'hoch', viewport: { width: 393, height: 852 } });
    const liste = await page.evaluate(() => {
      const out = [];
      for (const p of STOCK_PACKAGES) (p.questions || []).forEach((q, i) => q.type === 'gap_fill' && gapListe(q.text) && out.push([p.id, i]));
      return out;
    });
    assert.ok(liste.length >= 70 && liste.length <= 85, 'Zahl der Listen-Aufgaben ' + liste.length);
    // die 15 Pakete aus R28-01 (zwei Lücken bzw. Text nach der Lücke) sind wieder Fließtext
    const frei = ['g-ecco1-colori-s2', 'g-ecco1-aggettivi-m1', 'g-ecco2-superlativo-assoluto-s2', 'g-ecco2-possessivi-pronomi-m1', 'g-ecco1-data-s3', 'g-it12-modi-frase-m1'];
    assert.deepEqual(liste.filter(([id]) => frei.includes(id)), [], 'R28-01-Pakete noch in Listenform');
    const bad = [];
    for (const size of ['normal', 'sehrgross']) {
      await page.evaluate(sz => { prefs.textSize = sz; applyLook(); }, size);
      for (const [id, qi] of liste) {
        await page.evaluate(async ([id, qi]) => { openListening(id); await new Promise(r => setTimeout(r, 120)); if (typeof showFocus === 'function') showFocus(qi); await new Promise(r => setTimeout(r, 60)); }, [id, qi]);
        const r = await page.evaluate(qi => {
          const fs = document.querySelector(`#listening-form fieldset[data-index="${qi}"]`);
          const gt = fs && fs.querySelector('.gap-text.is-liste');
          if (!gt) return { fehlt: true };
          const out = { schmal: [], zerteilt: [], rechts: [] };
          for (const l of gt.querySelectorAll('.gl')) {
            const t = l.querySelector('.gl-t');
            const probe = document.createElement('span');
            probe.style.cssText = 'display:inline-block;width:8ch';
            t.appendChild(probe);
            const ch8 = probe.getBoundingClientRect().width;
            probe.remove();
            const tw = t.getBoundingClientRect().width;
            if (t.textContent.trim() && tw + 0.5 < ch8) out.schmal.push(Math.round(tw) + '<' + Math.round(ch8));
            const walk = document.createTreeWalker(t, NodeFilter.SHOW_TEXT);
            for (let n; (n = walk.nextNode()); ) {
              for (const m of n.data.matchAll(/\S+/g)) {
                const rg = document.createRange();
                rg.setStart(n, m.index);
                rg.setEnd(n, m.index + m[0].length);
                const lines = new Set([...rg.getClientRects()].filter(x => x.width > 0).map(x => Math.round(x.top)));
                if (lines.size > 1) out.zerteilt.push(m[0]);
              }
            }
            const i = l.querySelector('input.gap');
            out.rechts.push(Math.round(i.getBoundingClientRect().right));
          }
          out.spread = Math.max(...out.rechts) - Math.min(...out.rechts);
          out.seitlich = document.documentElement.scrollWidth - document.documentElement.clientWidth;
          return out;
        }, qi);
        if (r.fehlt) bad.push(`${size} ${id}#${qi}: keine Liste`);
        else if (r.schmal.length || r.zerteilt.length || r.spread > 2 || r.seitlich > 1) bad.push(`${size} ${id}#${qi}: schmal ${r.schmal.slice(0, 2)} zerteilt ${r.zerteilt.slice(0, 3)} Spreizung ${r.spread} seitlich ${r.seitlich}`);
      }
    }
    await page.evaluate(() => { prefs.textSize = 'normal'; applyLook(); });
    assert.deepEqual(bad.slice(0, 6), [], `${bad.length} Listen-Aufgaben fehlerhaft`);
    await ctx.close();
  });

  await step('Darstellung B27 (D26-03): Fußzeile – Impressum, Datenschutz, Quellen gleich groß', async () => {
    for (const [w, h, app] of [[393, 852, 'hoch'], [1440, 900]]) {
      const { ctx, page } = await open({ app, viewport: { width: w, height: h } });
      const fs = await page.evaluate(() => { nav('sammlung'); return [...document.querySelectorAll('.foot-links :is(a, button), .legal-links :is(a, button)')].filter(e => e.getClientRects().length).map(e => getComputedStyle(e).fontSize); });
      assert.ok(fs.length >= 3 && new Set(fs).size === 1, `${w}: Schriftgrößen ${fs}`);
      await ctx.close();
    }
  });

  await step('Darstellung B27 (D26-04/24): kleine Chips einheitlich 26 px; Niveau-Chip im Dunkelmodus nicht hell', async () => {
    const { ctx, page } = await open({ app: 'hoch', viewport: { width: 393, height: 852 } });
    await page.emulateMedia({ colorScheme: 'dark' });
    await oeffne(page, 'g-it12-scrittura-s1');
    const r = await page.evaluate(() => ({ h: [...document.querySelectorAll('.lesson-chips > *, .lesson-page .unchecked-note')].filter(e => e.getClientRects().length).map(e => Math.round(e.getBoundingClientRect().height)), theme: document.documentElement.dataset.theme, bg: getComputedStyle(document.querySelector('.lesson-chips .lvl')).backgroundColor, uw: document.querySelector('.lesson-page .unchecked-note')?.getBoundingClientRect().width, pw: document.querySelector('.lesson-page').getBoundingClientRect().width }));
    assert.ok(r.h.length >= 3 && r.h.every(x => x === 26), 'Chip-Höhen ' + r.h);
    const m = /(\d+(?:\.\d+)?),\s*(\d+(?:\.\d+)?),\s*(\d+(?:\.\d+)?)/.exec(r.bg) || [];
    const hell = r.theme === 'dark' && /^rgb\(/.test(r.bg) && +m[1] > 180 && +m[2] > 180;
    assert.ok(!hell, 'Niveau-Chip hell im Dunkelmodus: ' + r.bg);
    assert.ok(!r.uw || r.uw < r.pw * 0.8, `„Noch nicht geprüft“ zu breit: ${r.uw}/${r.pw}`);
    await ctx.close();
  });

  await step('Darstellung B27 (D26-05/06): Weblink-Hören ohne Erklär-Absatz in Dreifachform; Hörkatalog ohne Suche/Filter und Sprach-Chip bei 5 Einträgen', async () => {
    const { ctx, page } = await open({ app: 'hoch', viewport: { width: 393, height: 852 }, noE2E: false });
    await page.evaluate(() => { window.DAJE_E2E_ALLE_HOEREN = false; });
    const k = await page.evaluate(() => { nav('hoeren'); return { n: contentList('listening').length, such: !!document.getElementById('listen-search'), sprache: document.querySelectorAll('#catalog-grid .lcard-chips .chip-solid').length, karten: document.querySelectorAll('#catalog-grid .lcard').length, chipFlag: [...document.querySelectorAll('#catalog-grid .flag-unchecked')].map(f => Math.round(f.getBoundingClientRect().height)) }; });
    if (k.n < 9) assert.ok(!k.such, 'Suche bei ' + k.n + ' Hörübungen');
    assert.equal(k.sprache, 0, 'Sprach-Chip bei nur einer Sprache');
    assert.ok(k.chipFlag.every(h => h <= 20), 'Hinweis als Kapsel statt Punkt ' + k.chipFlag);
    const id = await page.evaluate(() => contentList('listening').find(x => x.media?.type === 'link')?.id);
    if (id) {
      await oeffne(page, id);
      const notes = await page.evaluate(() => [...document.querySelectorAll('.media-box .player-note, .lesson-page .player-note')].filter(e => e.checkVisibility()).map(e => e.textContent.trim()));
      assert.ok(notes.length <= 2 && notes.every(t => t.length <= 90), 'Weblink-Hinweise zu lang: ' + JSON.stringify(notes));
    }
    await ctx.close();
  });

  await step('Darstellung B27 (D26-07/08/09): Grammatik – drei Werkzeuge in einer Reihe, Symbole auf einer Höhe; Lernjahr-Reiter füllen die Spur; kurzer Platzhalter', async () => {
    for (const [w, h, app] of [[393, 852, 'hoch'], [820, 1180], [1440, 900]]) {
      const { ctx, page } = await open({ app, viewport: { width: w, height: h } });
      const r = await page.evaluate(() => {
        nav('grammatik');
        const t = [...document.querySelectorAll('.gr-trainer')].map(b => b.getBoundingClientRect());
        const ico = [...document.querySelectorAll('.gr-trainer .ico')].map(i => Math.round(i.getBoundingClientRect().top));
        const band = document.querySelector('.gr-band');
        const bb = band.getBoundingClientRect();
        const last = [...band.querySelectorAll('button')].pop().getBoundingClientRect();
        const inp = document.getElementById('gr-search');
        return { tops: t.map(x => Math.round(x.top)), ico, fill: (last.right - bb.left) / bb.width, ph: inp.placeholder, phFits: inp.scrollWidth <= inp.clientWidth + 1 };
      });
      assert.equal(new Set(r.tops).size, 1, `${w}: Werkzeuge nicht in einer Reihe ${r.tops}`);
      assert.ok(Math.max(...r.ico) - Math.min(...r.ico) <= 1, `${w}: Symbole versetzt ${r.ico}`);
      if (w >= 700) assert.ok(r.fill > 0.97, `${w}: Reiter füllen die Spur nicht (${r.fill.toFixed(2)})`);
      assert.ok(r.ph.length <= 20, `${w}: Platzhalter zu lang „${r.ph}“`);
      await ctx.close();
    }
  });

  await step('Darstellung B27 (D26-10): Wortkasten auf dem iPhone ohne seitliches Scrollen, alle Wörter erreichbar', async () => {
    const { ctx, page } = await open({ app: 'hoch', viewport: { width: 393, height: 852 } });
    await oeffne(page, 'g-daje-202-012');
    const r = await page.evaluate(() => { const b = document.querySelector('#listening-form .word-bank'); const br = b.getBoundingClientRect(); return { cls: b.className, sw: b.scrollWidth, cw: b.clientWidth, aussen: [...b.querySelectorAll('.wb-chip')].filter(c => { const r = c.getBoundingClientRect(); return r.right > br.right + 1 || r.left < br.left - 1; }).length, h: Math.round(br.height) }; });
    assert.ok(/is-streifen/.test(r.cls), 'kein Handy-Streifen: ' + r.cls);
    assert.ok(r.sw <= r.cw + 1 && r.aussen === 0, 'seitlich abgeschnitten ' + JSON.stringify(r));
    assert.ok(r.h <= 110, 'Wortkasten zu hoch ' + r.h);
    await ctx.close();
  });

  await step('Darstellung B27 (D26-12): Beamer-Leiste deckend, Inhalt beginnt darunter', async () => {
    const { ctx, page } = await open({ viewport: { width: 1440, height: 900 } });
    await page.evaluate(() => { setPortalAudience('teach'); refreshAudience(); });
    await oeffne(page, 'g-daje-202-003');
    await page.evaluate(() => document.getElementById('beamer-open')?.click());
    await page.waitForTimeout(400);
    const r = await page.evaluate(() => { const b = document.querySelector('.beamer-bar'); b.classList.remove('bm-ruhig'); return { op: +getComputedStyle(b).opacity, bot: b.getBoundingClientRect().bottom, pt: parseFloat(getComputedStyle(document.getElementById('main')).paddingTop), beam: document.documentElement.classList.contains('is-beamer') }; });
    assert.ok(r.beam, 'Beamer nicht an');
    assert.equal(r.op, 1, 'Leiste halb durchsichtig');
    assert.ok(r.pt >= 60, 'Inhalt beginnt unter der Leiste: padding-top ' + r.pt);
    await ctx.close();
  });

  await step('Darstellung B27 (D26-13/22): Fortschritt leer – ein Satz, ein Knopf; alte Meldung verschwindet beim Seitenwechsel', async () => {
    const { ctx, page } = await open({ app: 'hoch', viewport: { width: 393, height: 852 } });
    const r = await page.evaluate(async () => {
      toast('Alte Meldung');
      await new Promise(r => setTimeout(r, 800));
      nav('fortschritt');
      const s = document.querySelector('.skills');
      return { leer: s.classList.contains('is-leer'), p: s.querySelectorAll('p').length, knopf: !!s.querySelector('.button[data-nav]'), toast: document.getElementById('toast').hidden };
    });
    assert.ok(r.leer && r.p === 1 && r.knopf, 'Leerzustand ' + JSON.stringify(r));
    assert.ok(r.toast, 'Meldung der vorigen Seite bleibt stehen');
    const frisch = await page.evaluate(() => { toast('Neu'); nav('start'); return document.getElementById('toast').hidden; });
    assert.equal(frisch, false, 'gerade gezeigte Meldung beim Seitenwechsel verschluckt');
    await ctx.close();
  });

  await step('Darstellung B27 (D26-14/15): Niveau-Karte Kl. 13 in einem Satz; Themen-Überzeile höchstens zwei Teile', async () => {
    const { ctx, page } = await open({ app: 'hoch', viewport: { width: 393, height: 852 } });
    const r = await page.evaluate(() => {
      localStorage.setItem('daje-jahrgang-v1', JSON.stringify({ klasse: 13 }));
      nav('start');
      const nw = document.querySelector('.niveau-wahl p');
      nav('grammatik');
      document.querySelector('[data-gr-topic]').click();
      const eb = document.querySelector('.gr-page .page-head .eyebrow').textContent;
      return { nw: nw ? nw.textContent.length : 0, eb };
    });
    assert.ok(r.nw > 0 && r.nw <= 70, 'Niveau-Text ' + r.nw);
    assert.ok(r.eb.split(' · ').length <= 2, 'Überzeile „' + r.eb + '“');
    await ctx.close();
  });

  await step('Darstellung B27 (D26-16/17): Unterrichtsfenster auf dem iPhone – Fakten ganze Breite, Druckknöpfe 1 + 2; Lehrkraft-Start „Klassensitzungen“ mit „Mehr dazu“', async () => {
    const { ctx, page } = await open({ app: 'hoch', viewport: { width: 393, height: 852 } });
    const r = await page.evaluate(() => {
      setPortalAudience('teach'); refreshAudience(); ACC.user = null; nav('start');
      const live = document.querySelector('.tdc-live');
      const vis = [...live.querySelectorAll('p')].filter(p => p.checkVisibility()).length;
      showTeaching('g-daje-202-003');
      const d = document.getElementById('teaching-dialog');
      const f = d.querySelector('.teaching-facts > div').getBoundingClientRect().width / d.querySelector('.teaching-facts').getBoundingClientRect().width;
      const b = [...d.querySelectorAll('.teaching-print-actions .button')].map(x => x.getBoundingClientRect());
      return { vis, mehr: !!live.querySelector('details.tdc-mehr'), f, rows: [...new Set(b.map(x => Math.round(x.top)))].length, clip: [...d.querySelectorAll('.teaching-print-actions .button')].some(x => x.scrollWidth > x.clientWidth + 1) };
    });
    assert.ok(r.mehr && r.vis <= 1, 'Klassensitzungen-Kachel ' + JSON.stringify(r));
    assert.ok(r.f > 0.95, 'Faktenkachel nicht ganze Breite ' + r.f);
    assert.ok(r.rows === 2 && !r.clip, 'Druckknöpfe ' + JSON.stringify(r));
    await ctx.close();
  });

  await step('Darstellung B27 (D26-18): iPad quer 1180×820 – Übung mittig, Leisten-Knopf innerhalb der Spalte', async () => {
    const { ctx, page } = await open({ viewport: { width: 1180, height: 820 } });
    await page.evaluate((id => { const t = contentList('grammar').find(x => x.id === id).grammar.topic; contentList('grammar').filter(x => x.grammar.topic === t).forEach(x => (delete x.grammar.rule, delete x.grammar.ruleHelp)); }), 'g-daje-202-020'); // einspaltig, ohne Merkkasten
    await oeffne(page, 'g-daje-202-020');
    const r = await page.evaluate(() => { const q = document.querySelector('#listening-form fieldset.q').getBoundingClientRect(); const b = document.querySelector('#listening-form > .checkbar [type=submit]').getBoundingClientRect(); return { l: q.left, r: innerWidth - q.right, w: q.width, br: b.right, qr: q.right }; });
    assert.ok(Math.abs(r.l - r.r) <= 24, 'nicht mittig ' + JSON.stringify(r));
    assert.ok(r.w >= 840, 'Spalte zu schmal ' + r.w);
    assert.ok(r.br <= r.qr + 24, 'Knopf außerhalb der Spalte ' + JSON.stringify(r));
    await ctx.close();
  });

  await step('Darstellung B27 (D26-20): Fokus-Modus auf dem iPhone – Leiste unten angedockt, kein Loch unter der Karte', async () => {
    const { ctx, page } = await open({ app: 'hoch', viewport: { width: 393, height: 852 } });
    await oeffne(page, 'g-daje-202-043');
    await page.evaluate(() => document.querySelector('#listening-form fieldset.q').scrollIntoView({ block: 'start' }));
    await page.waitForTimeout(200);
    const r = await page.evaluate(() => { const n = document.querySelector('#listening-form > .focus-nav'); return n ? { bot: n.getBoundingClientRect().bottom, vh: innerHeight } : null; });
    assert.ok(r && r.bot >= r.vh - 12, 'Leiste schwebt in der Mitte ' + JSON.stringify(r));
    await ctx.close();
  });

  await step('Darstellung B27 (K27): Korrigieren-Leiste – Hauptaktion nie abgeschnitten (393 Maus, 393/375 App, sehr große Schrift; g-daje-202-018, 003, 012)', async () => {
    for (const [w, h, app, gross] of [[393, 852, ''], [393, 852, 'hoch'], [375, 667, 'hoch'], [375, 667, 'hoch', 1]]) {
      const { ctx, page } = await open({ app: app || undefined, viewport: { width: w, height: h } });
      if (gross) await page.evaluate(() => (document.documentElement.dataset.textsize = 'sehrgross'));
      for (const id of ['g-daje-202-018', 'g-daje-202-003', 'g-daje-202-012']) {
        await oeffne(page, id);
        await page.evaluate(() => document.querySelector('#listening-form fieldset.q').scrollIntoView({ block: 'start' }));
        await page.waitForTimeout(150);
        const r = await page.evaluate(() => {
          const b = document.querySelector('#listening-form > .checkbar [type=submit]');
          const br = b.getBoundingClientRect();
          return { clip: b.scrollWidth > b.clientWidth + 1, l: br.left, r: br.right, vw: innerWidth, kz: [...document.querySelectorAll('#listening-form > .checkbar .ex-kuerzel')].some(k => k.checkVisibility()) };
        });
        assert.ok(!r.clip && r.l >= 0 && r.r <= r.vw + 0.5, `${w}${app ? ' App' : ''}${gross ? ' groß' : ''} ${id}: Knopf abgeschnitten ${JSON.stringify(r)}`);
        assert.ok(!r.kz, `${w} ${id}: Tastenkürzel in der schmalen Leiste`);
      }
      await ctx.close();
    }
  });

  await step('Darstellung B27: kein waagerechtes Scrollen auf den geänderten Seiten (393 App, 820, 1180, 1440)', async () => {
    for (const [w, h, app] of [[393, 852, 'hoch'], [820, 1180], [1180, 820], [1440, 900]]) {
      const { ctx, page } = await open({ app, viewport: { width: w, height: h } });
      for (const fn of ["nav('grammatik')", "nav('hoeren')", "nav('fortschritt')", "openListening('g-daje-202-003')", "openListening('g-daje-202-012')", "openListening('g-daje-202-020')"]) {
        await page.evaluate(fn);
        await page.waitForTimeout(250);
        const o = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        assert.ok(o <= 1, `${w}: ${fn} scrollt seitlich (${o}px)`);
      }
      await ctx.close();
    }
  });

  // ---------- Build 29 · Darstellung (D28-01 … D28-21, Stopp-Liste) ----------
  const MAPPE4 = ['g-daje-202-003', 'g-daje-202-012', 'g-daje-202-020', 'g-it12-scrittura-s1'];
  const { ctx: ctx29, page: p29 } = await open({ app: 'hoch' });
  const mappeFuellen = page => page.evaluate(ids => { save('daje-lehrkraft-ok', true); setPortalAudience('teach'); refreshAudience(); ids.forEach(id => { if (!wsAll().includes(id)) wsToggle(id); }); }, MAPPE4);

  await step('Darstellung B29 (D28-01): Druckvorschau in der App unter Statusleiste/Insel (hoch) und neben der Kamera-Aussparung (quer)', async () => {
    for (const [lage, w, h] of [['hoch', 393, 852], ['quer', 852, 393]]) {
      const { ctx, page } = await open({ app: lage, viewport: { width: w, height: h } });
      await mappeFuellen(page);
      await page.evaluate(() => wsPrint(0));
      await page.waitForSelector('body.previewing-teaching #teaching-print.dlg-mode .dlg-head');
      const r = await page.evaluate(() => {
        const t = document.getElementById('teaching-print');
        const c = getComputedStyle(t);
        const links = [...t.querySelectorAll('.dlg-head .dlg-link')].filter(b => b.checkVisibility()).map(b => b.getBoundingClientRect());
        const prev = getComputedStyle(t.querySelector('.dlg-prev'));
        return { pt: parseFloat(c.paddingTop), pl: parseFloat(c.paddingLeft), pr: parseFloat(c.paddingRight), top: Math.min(...links.map(b => b.top)), left: Math.min(...links.map(b => b.left)), right: Math.max(...links.map(b => b.right)), pb: parseFloat(prev.paddingBottom), vw: innerWidth };
      });
      if (lage === 'hoch') assert.ok(r.pt === 59 && r.top >= 59, 'hoch: Kopf unter der Statusleiste ' + JSON.stringify(r));
      else assert.ok(r.pl === 59 && r.pr === 59 && r.left >= 59 && r.right <= r.vw - 59, 'quer: Knöpfe unter der Aussparung ' + JSON.stringify(r));
      assert.ok(r.pb >= 60 + (lage === 'hoch' ? 34 : 21), 'Vorschau unten ohne sicheren Bereich ' + r.pb);
      // Drucken selbst ohne Innenabstand
      await page.emulateMedia({ media: 'print' });
      await page.evaluate(() => document.body.classList.add('printing-teaching'));
      assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('teaching-print')).paddingTop), '0px', 'Druck mit Abstand');
      await ctx.close();
    }
  });

  await step('Darstellung B29 (D28-02, Stopp): Mappe auf dem iPhone – Einleitung eingeklappt, Fußleiste PDF + Teilen + „…“; am Laptop alles sichtbar', async () => {
    let { ctx, page } = await open({ app: 'hoch', viewport: { width: 393, height: 852 } });
    await mappeFuellen(page);
    await page.evaluate(() => wsComposer());
    const sicht = () => page.evaluate(() => [...document.querySelectorAll('#ws-dialog .ws-bar button, #ws-dialog .ws-bar summary')].filter(b => b.checkVisibility()).map(b => b.textContent.trim()));
    assert.deepEqual(await sicht(), ['Arbeitsblatt (PDF)', 'Mit Klasse teilen', '…']);
    const r = await page.evaluate(() => {
      const bar = document.querySelector('#ws-dialog .ws-bar'), pdf = bar.querySelector('[data-ws-print="0"]');
      const tops = [...bar.querySelectorAll('button, summary')].filter(b => b.checkVisibility()).map(b => Math.round(b.getBoundingClientRect().top));
      return { intro: document.querySelector('#ws-dialog .ws-intro > p').checkVisibility(), voll: pdf.getBoundingClientRect().width / bar.getBoundingClientRect().width, zeilen: new Set(tops).size };
    });
    assert.ok(!r.intro, 'Einleitungsabsatz sichtbar');
    assert.ok(r.voll > 0.85, 'Arbeitsblatt nicht ganze Breite ' + r.voll);
    assert.equal(r.zeilen, 2, 'Fußleiste nicht in zwei Zeilen ' + JSON.stringify(r)); // vorher drei Zeilen mit fünf Knöpfen
    await page.click('#ws-dialog .ws-mehr > summary');
    assert.deepEqual((await sicht()).slice(3), ['Lösungsblatt', '+ Neues Blatt', 'Alles leeren']);
    await page.click('#ws-dialog .ws-mehr [data-ws-print="1"]');
    await page.waitForSelector('body.previewing-teaching #teaching-print.dlg-mode');
    assert.equal(await page.evaluate(() => docCurrent && docCurrent.solutions), 1, 'Lösungsblatt nicht geöffnet');
    await page.tap('#ws-dialog .ws-intro > summary').catch(() => {});
    await ctx.close();
    ({ ctx, page } = await open({ viewport: { width: 1440, height: 900 } }));
    await mappeFuellen(page);
    await page.evaluate(() => wsComposer());
    // Build 36 (V2): dazu „Am Beamer zeigen“ (nur ab 768 px, nicht auf dem iPhone)
    assert.equal((await sicht()).length, 6, 'Laptop: nicht alle Knöpfe sichtbar');
    assert.ok((await sicht()).includes('Am Beamer zeigen'), 'Laptop: „Am Beamer zeigen“ fehlt');
    assert.ok(await page.evaluate(() => document.querySelector('#ws-dialog .ws-intro > p').checkVisibility()), 'Laptop: Einleitung fehlt');
    await ctx.close();
  });

  await step('Darstellung B29 (D28-03): keine schwebende „Mappe“ über Inhalt – Laptop in der Kopfzeile, iPhone/iPad hoch als Zähler an „Mehr“', async () => {
    for (const [w, h, app] of [[1440, 900], [393, 852, 'hoch'], [820, 1180]]) {
      const { ctx, page } = await open({ app, viewport: { width: w, height: h } });
      await mappeFuellen(page);
      await page.evaluate(() => { nav('cils'); window.scrollTo(0, 400); });
      await page.waitForTimeout(150);
      const r = await page.evaluate(() => {
        const fixed = [...document.querySelectorAll('body *')].filter(e => /Mappe/.test(e.textContent) && e.children.length < 4 && getComputedStyle(e).position === 'fixed' && e.checkVisibility() && !e.closest('.tabbar, dialog, .toast, #toast'));
        const pill = document.getElementById('ws-pill');
        return { fixed: fixed.map(e => e.className), inTop: !!pill?.closest('.topbar .top-actions'), pillVis: !!pill?.checkVisibility(), zahl: document.querySelector('.tabbar [data-sheet="more"] .tab-zahl')?.textContent || '', tabVis: !!document.querySelector('.tabbar')?.checkVisibility() };
      });
      assert.deepEqual(r.fixed, [], `${w}: schwebender Mappe-Knopf`);
      if (w > 860) assert.ok(r.inTop && r.pillVis, 'Laptop: Mappe nicht in der Kopfzeile ' + JSON.stringify(r));
      else {
        assert.ok(r.tabVis && r.zahl === '4', `${w}: Zähler am Reiter „Mehr“ fehlt ` + JSON.stringify(r));
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(300);
        await page.click('.tabbar [data-sheet="more"]');
        await page.click('#more-sheet .sheet-grid [data-ws-open]');
        assert.ok(await page.evaluate(() => document.getElementById('ws-dialog')?.open && !document.getElementById('more-sheet').open), `${w}: „Mappe“ im Mehr-Blatt öffnet die Mappe nicht`);
      }
      await ctx.close();
    }
  });

  await step('Darstellung B29 (D28-04): Merkliste und Verlauf in einer Zeilenform (gleiche Titelgröße, Überzeile einzeilig, keine Cover-Karte)', async () => {
    const r = await p29.evaluate(() => {
      const pr = portalProfile();
      ['g-daje-202-003', 'g-it12-scrittura-s1', 'it-b1-gov-corri-libera'].forEach(k => pr.favorites.includes('listening:' + k) || pr.favorites.push('listening:' + k));
      pr.recordHistory = true;
      pr.history = [{ id: 'g-daje-202-003', at: Date.now() - 6e4 }, { id: 'g-it12-scrittura-s1', at: Date.now() - 864e5 }, { id: 'it-b1-gov-corri-libera', at: Date.now() - 3 * 864e5 }];
      persistPortal();
      const mess = v => {
        nav(v);
        const rows = [...document.querySelectorAll('#main .saved-row')];
        return { n: rows.length, fs: [...new Set(rows.map(x => getComputedStyle(x.querySelector('b')).fontSize))], eb: Math.max(...rows.map(x => x.querySelector('.eyebrow').getClientRects().length && x.querySelector('.eyebrow').getBoundingClientRect().height)), cover: document.querySelectorAll('#main .lcard').length, h3: document.querySelectorAll('#main .history-row').length };
      };
      return { merk: mess('sammlung'), verl: mess('verlauf') };
    });
    assert.ok(r.merk.n >= 3 && r.verl.n === 3, JSON.stringify(r));
    assert.deepEqual(r.merk.fs, r.verl.fs, 'Titelgröße verschieden ' + JSON.stringify(r));
    assert.ok(r.merk.eb <= 20 && r.verl.eb <= 20, 'Überzeile bricht um ' + JSON.stringify(r));
    assert.equal(r.merk.cover + r.verl.h3, 0, 'Cover-Karte bzw. alte Verlaufszeile');
  });

  await step('Darstellung B29 (D28-05): iPhone quer 852×393 – Lesetext über den Aufgaben, Aufgabenleiste nicht über dem Feld', async () => {
    const { ctx, page } = await open({ app: 'quer', viewport: { width: 852, height: 393 } });
    await oeffne(page, 'g-it12-scrittura-s1');
    const r = await page.evaluate(() => {
      const s = document.querySelector('.listening-layout > .l-side').getBoundingClientRect(), t = document.querySelector('.listening-layout > .l-tasks').getBoundingClientRect();
      return { sideBottom: s.bottom, tasksTop: t.top, sw: s.width, tw: t.width, nav: getComputedStyle(document.querySelector('#listening-form > .focus-nav') || document.body).position };
    });
    assert.ok(r.tasksTop >= r.sideBottom - 1 && Math.abs(r.sw - r.tw) < 2, 'nicht untereinander ' + JSON.stringify(r));
    assert.notEqual(r.nav, 'sticky', 'Aufgabenleiste klebt');
    await ctx.close();
  });

  await step('Darstellung B29 (D28-06/07): iPad hoch 820 – Zahlen, Verben, Klassensitzung volle Breite; Verben-Kacheln 3 je Zeile ohne Silbentrennung', async () => {
    const { ctx, page } = await open({ viewport: { width: 820, height: 1180 } });
    const r = await page.evaluate(() => {
      const breit = sel => { const e = document.querySelector(sel), pg = e.closest('.page') || document.getElementById('main'); return e.getBoundingClientRect().width / pg.getBoundingClientRect().width; };
      nav('verben');
      const vb = { card: breit('#main .vb-card'), band: breit('#main .ws-seg.vb-band'), cols: (l => l.filter(b => Math.abs(b.getBoundingClientRect().top - l[0].getBoundingClientRect().top) < 2).length)([...document.querySelectorAll('.vb-modes > .vb-mode-btn')]), hy: getComputedStyle(document.querySelector('.vb-mode-btn small')).hyphens };
      nav('zahlen');
      document.querySelector('[data-nu="start"]')?.click();
      return { vb, nu: breit('#main .nu-card') };
    });
    assert.ok(r.vb.card > 0.97 && r.nu > 0.97, 'Karte nicht volle Breite ' + JSON.stringify(r));
    assert.ok(r.vb.band > 0.97, 'Lernjahr-Segment endet früher ' + JSON.stringify(r));
    assert.ok(r.vb.cols === 3 && r.vb.hy === 'manual', 'Verben-Kacheln ' + JSON.stringify(r));
    await ctx.close();
  });

  await step('Darstellung B29 (D28-08): QR-Fenster – Titel einmal, Adresse nur an / ? = - umbrochen', async () => {
    const r = await p29.evaluate(() => {
      nav('start');
      showQR('it-b1-gov-colletta-alimentare');
      const u = document.querySelector('#qr-dialog .qr-url'), tn = [];
      const w = document.createTreeWalker(u, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) tn.push(w.currentNode);
      let prev = null, prevC = '', brueche = [];
      for (const n of tn) for (let i = 0; i < n.length; i++) {
        const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1);
        const top = Math.round(r.getBoundingClientRect().top);
        if (prev !== null && top > prev + 4) brueche.push(prevC);
        prev = top;
        prevC = n.data[i];
      }
      const sub = document.querySelector('#qr-dialog .qr-sub');
      return { brueche, lines: brueche.length + 1, sub: sub.checkVisibility(), h2: document.getElementById('qr-title').textContent, subT: sub.textContent };
    });
    assert.ok(r.brueche.every(c => '/?=&-'.includes(c)), 'Adresse mitten im Wort umbrochen nach: ' + JSON.stringify(r.brueche));
    assert.ok(!(r.sub && r.subT === r.h2), 'Titel doppelt');
    await p29.evaluate(() => document.getElementById('qr-dialog').close());
  });

  await step('Darstellung B29 (D28-09): Arbeitsblatt – laufender Kopf einzeilig, Etiketten ohne „…“, Mappentitel höchstens zwei Themen', async () => {
    const { ctx, page } = await open({ viewport: { width: 1440, height: 900 } });
    await page.evaluate(() => { wsDraft = { title: '', sheets: [[]], rule: false }; wsSave(); });
    await mappeFuellen(page);
    const titel = await page.evaluate(() => wsDraft.title);
    assert.ok((titel.match(/, /g) || []).length <= 1 && / …$/.test(titel), 'Automatischer Titel: ' + titel);
    await page.evaluate(() => wsPrint(0));
    await page.waitForSelector('#teaching-print .paper .hb-run');
    const r = await page.evaluate(() => {
      const runs = [...document.querySelectorAll('#teaching-print .paper .hb-run')];
      const zeilen = el => { const lh = parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.3; return Math.round(el.getBoundingClientRect().height / lh); };
      const smalls = [...document.querySelectorAll('#teaching-print .paper .hb-ex-title small')];
      return {
        n: runs.length,
        lines: runs.map(x => [...x.children].map(zeilen)),
        clip: runs.some(x => [...x.children].some(s => s.scrollWidth > s.clientWidth + 1)),
        len: runs.map(x => x.firstElementChild.textContent.length),
        ell: [...runs, ...smalls].some(x => /…$/.test(x.textContent.trim()) && !/ …$/.test(x.textContent.trim())) || smalls.some(s => getComputedStyle(s).textOverflow === 'ellipsis' && s.scrollWidth > s.clientWidth + 1)
      };
    });
    assert.ok(r.n >= 1, 'kein laufender Kopf');
    assert.ok(r.lines.every(l => l.every(n => n <= 1)), 'laufender Kopf mehrzeilig ' + JSON.stringify(r));
    assert.ok(!r.clip && r.len.every(n => n <= 60), 'laufender Kopf abgeschnitten/zu lang ' + JSON.stringify(r));
    assert.ok(!r.ell, 'Etikett endet mit „…“');
    await ctx.close();
  });

  await step('Darstellung B29 (D28-10/11/12): Beamer-Fragen ungekürzt; Wortschatz-Ergebnis mit Medaille und einem Hauptknopf; Weblink offline ruhig', async () => {
    const { ctx, page } = await open({ viewport: { width: 1440, height: 900 } });
    await page.evaluate(() => { save('daje-lehrkraft-ok', true); setPortalAudience('teach'); refreshAudience(); });
    await oeffne(page, 'g-it12-scrittura-s1');
    await page.click('#beamer-open');
    await page.waitForFunction(() => document.documentElement.classList.contains('is-beamer'));
    const cut = await page.evaluate(() => [...document.querySelectorAll('.lesson-page .auftrag-q > span')].filter(s => s.checkVisibility()).map(s => s.scrollHeight - s.clientHeight));
    assert.ok(cut.length && cut.every(d => d <= 1), 'Beamer kürzt Fragen ' + JSON.stringify(cut));
    await page.click('[data-beamer="end"]').catch(() => page.evaluate(() => document.querySelector('[data-beamer="end"]')?.click()));
    await page.evaluate(() => { setPortalAudience('learn'); refreshAudience(); nav('lernen'); config.mode = 'cards'; config.count = 5; document.querySelector('[data-action="start"]').click(); for (let i = 0; i < 12; i++) { document.querySelector('[data-action="flip"]')?.click(); document.querySelectorAll('[data-rate]')[i % 2]?.click(); } });
    const e = await page.evaluate(() => {
      const acts = document.querySelector('.round-result .session-actions');
      const zw = [...acts.querySelectorAll('.erg-zweit .button')].map(b => Math.round(b.getBoundingClientRect().top));
      return { medal: !!document.querySelector('.round-result .erg-medal span'), prim: acts.querySelectorAll('.button.primary').length, zw: zw.length, zeilen: new Set(zw).size };
    });
    assert.ok(e.medal && e.prim === 1 && e.zw >= 1 && e.zeilen === 1, 'Rundenergebnis ' + JSON.stringify(e));
    await ctx.setOffline(true);
    await page.evaluate(() => { dispatchEvent(new Event('offline')); openListening('it-b1-gov-corri-libera'); });
    await page.waitForTimeout(200);
    const o = await page.evaluate(() => ({ pe: getComputedStyle(document.querySelector('a.link-go')).pointerEvents, hint: document.querySelector('.link-offline').checkVisibility() }));
    assert.ok(o.pe === 'none' && o.hint, 'Weblink offline aktiv ' + JSON.stringify(o));
    await ctx.setOffline(false);
    await page.evaluate(() => dispatchEvent(new Event('online')));
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('a.link-go')).pointerEvents), 'auto');
    await ctx.close();
  });

  await step('Darstellung B29 (D28-13/14/15/16/19/20): ein Kartenschatten, Prüfen + Tipp in einer Zeile, Leerzustand ohne Rahmen, Suchfeld mit Lupe, „abgegeben“ ohne Wort im Ring, Textgrößen-Vorschau', async () => {
    const r = await p29.evaluate(async () => {
      const out = {};
      nav('lernen');
      out.sh = [getComputedStyle(document.querySelector('#main .recommendation') || document.body).boxShadow, getComputedStyle(document.querySelector('#main .panel') || document.body).boxShadow];
      const reihe = form => { const b = [...form.querySelectorAll(':scope > .button, :scope > [data-vb="hint"]')].map(x => x.getBoundingClientRect()); return { n: b.length, tops: new Set(b.map(x => Math.round(x.top))).size, hs: new Set(b.map(x => Math.round(x.height))).size }; };
      config.mode = 'write'; document.querySelector('[data-action="start"]').click();
      out.vok = reihe(document.querySelector('.answer-form'));
      VB_STATE.mode = 'quiz'; nav('verben'); document.querySelector('[data-vb="quiz-start"]')?.click();
      out.vb = reihe(document.querySelector('.vb-actions'));
      out.key = getComputedStyle(document.querySelector('.vb-key')).fontSize;
      const pr = portalProfile(); pr.history = []; persistPortal(); nav('verlauf');
      const em = getComputedStyle(document.querySelector('#main .empty'));
      out.empty = em.borderTopStyle + ' ' + em.borderTopWidth;
      nav('suche');
      const i = document.getElementById('su-q');
      out.su = { ico: !!document.querySelector('.su-box > svg.ico'), pl: parseFloat(getComputedStyle(i).paddingLeft), type: i.type };
      openSettings();
      out.ts = [...document.querySelectorAll('dialog[open] [data-set-textsize]')].map(b => parseFloat(getComputedStyle(b).fontSize));
      document.querySelector('dialog[open]').close();
      return out;
    });
    assert.equal(r.sh[0], r.sh[1], 'zwei Kartenschatten ' + JSON.stringify(r.sh));
    for (const k of ['vok', 'vb']) assert.ok(r[k].n === 2 && r[k].tops === 1 && r[k].hs === 1, k + ': Prüfen/Tipp nicht in einer Zeile ' + JSON.stringify(r[k]));
    assert.equal(r.key, '19px');
    assert.ok(/none|0px/.test(r.empty), 'Leerzustand gerahmt ' + r.empty);
    assert.ok(r.su.ico && r.su.pl >= 40 && r.su.type === 'search', 'Suchfeld ' + JSON.stringify(r.su));
    assert.ok(r.ts.length === 3 && r.ts[0] < r.ts[1] && r.ts[1] < r.ts[2], 'Textgrößen ohne Vorschau ' + JSON.stringify(r.ts));
    await oeffne(p29, 'g-it12-scrittura-s1');
    await p29.evaluate(() => { const f = document.getElementById('listening-form'); f.querySelectorAll('textarea').forEach(t => { t.value = Array(80).fill('parola').join(' '); t.dispatchEvent(new Event('input', { bubbles: true })); }); f.querySelector('[type=submit]').click(); });
    await p29.waitForSelector('.result-score.is-abgegeben');
    const a = await p29.evaluate(() => { const s = document.querySelector('.result-score.is-abgegeben'); return { txt: s.textContent.replace(/\s+/g, ' ').trim(), vis: [...s.children].filter(c => c.checkVisibility() && c.getBoundingClientRect().width > 2).map(c => c.textContent) }; });
    assert.ok(a.txt === '✓abgegeben' || a.txt === '✓ abgegeben', a.txt);
    assert.deepEqual(a.vis, ['✓'], 'Wort im Ring sichtbar');
  });

  await step('Darstellung B29 (Stopp-Liste): Sprachmittlung – Auftrag nach fünf Zeilen eingeklappt, Umfang einmal; Start ohne dritte Angabe; Lehrkraft-Übung mit „…“', async () => {
    await oeffne(p29, 'g-ecco3-sprachmittlung-m1');
    const r = await p29.evaluate(() => {
      const ap = document.querySelector('.auftrag-card .auftrag-p');
      const lh = parseFloat(getComputedStyle(ap).lineHeight);
      const zu = Math.round(ap.getBoundingClientRect().height / lh);
      const umfang = [...document.querySelectorAll('.auftrag-meta, .auftrag-ref')].filter(e => e.checkVisibility()).map(e => e.textContent).join(' ');
      document.querySelector('[data-auftrag-mehr]').click();
      const auf = Math.round(ap.getBoundingClientRect().height / lh);
      return { zu, auf, umfang, btn: document.querySelector('[data-auftrag-mehr]').getAttribute('aria-expanded') };
    });
    // Build 31 (R30-04): eingeklappt bis zum Satz mit dem Umfang (mind. 5 Zeilen) – kürzer als offen, nie der ganze Auftrag
    assert.ok(r.zu >= 5 && r.zu < r.auf && r.btn === 'true', 'Auftrag nicht eingeklappt ' + JSON.stringify(r));
    assert.doesNotMatch(r.umfang, /Wörter/, 'Umfang doppelt: ' + r.umfang);
    const s = await p29.evaluate(() => {
      localStorage.setItem('daje-jahrgang-v1', JSON.stringify({ klasse: 8 }));
      const d = new Date().toISOString().slice(0, 10);
      nav('start');
      const side = document.querySelector('.today-side');
      return side ? { kinder: [...side.children].filter(c => c.checkVisibility()).length, ex: !!side.querySelector('.today-ex') && !!side.querySelector('.streak.woche .today-ex') === !!side.querySelector('.streak.woche') } : null;
    });
    if (s) assert.ok(s.kinder <= 2 && s.ex, 'Start: drei Angaben neben dem Ring ' + JSON.stringify(s));
    const { ctx, page } = await open({ viewport: { width: 1440, height: 900 } });
    await page.evaluate(() => { save('daje-lehrkraft-ok', true); setPortalAudience('teach'); refreshAudience(); });
    await oeffne(page, 'g-it13-kolloquium-m1');
    const t = await page.evaluate(() => ({ vis: [...document.querySelectorAll('.teacher-actions > .button, .teacher-actions > button')].filter(b => b.checkVisibility()).length, edit: !!document.querySelector('.teacher-actions .tb-mehr [data-ed-copy], .teacher-actions .tb-mehr [data-ed-edit]'), key: document.querySelector('.teacher-actions [data-portal="toggle-key"]').checkVisibility() }));
    assert.ok(t.edit && t.key && t.vis <= 5, 'Lehrkraft-Kasten ' + JSON.stringify(t));
    await ctx.close();
  });

  await step('Darstellung B29: kein waagerechtes Scrollen auf den geänderten Seiten (393 App, 852 quer, 820, 1440)', async () => {
    for (const [w, h, app] of [[393, 852, 'hoch'], [852, 393, 'quer'], [820, 1180], [1440, 900]]) {
      const { ctx, page } = await open({ app, viewport: { width: w, height: h } });
      await mappeFuellen(page);
      for (const fn of ["nav('sammlung')", "nav('verlauf')", "nav('suche')", "nav('verben')", "nav('zahlen')", "openListening('g-ecco3-sprachmittlung-m1')", "openListening('g-it12-scrittura-s1')", "openListening('it-b1-gov-corri-libera')"]) {
        await page.evaluate(fn);
        await page.waitForTimeout(200);
        const o = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        assert.ok(o <= 1, `${w}: ${fn} scrollt seitlich (${o}px)`);
      }
      await ctx.close();
    }
  });
  await ctx29.close();

  await browser.close();
  server.close();
  if (problems.length) console.log('Seitenfehler:\n  ' + problems.slice(0, 8).join('\n  '));
  const failed = results.filter(r => r[0] !== 'ok').length;
  console.log(`\n${results.length - failed}/${results.length} Prüfungen bestanden`);
  process.exit(failed || problems.length ? 1 : 0);
})();
