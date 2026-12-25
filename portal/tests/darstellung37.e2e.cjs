/* Browsertest Darstellung Build 37 (7k-b37-darstellung, Befunde D36-01 … D36-24 aus runde36/design-review.md).
 *
 * Start (im Ordner portal):  CHROMIUM_PATH=/opt/pw-browsers/chromium node tests/darstellung37.e2e.cjs
 * Eigener Server auf dist (wie gestaltung.e2e.cjs); „App“-Geräte mit ios-app/web/native.js + native.css und festen
 * sicheren Bereichen. Kein Netz nach außen. Aufgaben werden im Browser wie in aufgabentypen.e2e.cjs gelöst (__solve).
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
  }).observe(document, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['open']
  });

const DIST = path.resolve(path.join(__dirname, '..', 'dist'));
const NATIVE = path.resolve(path.join(__dirname, '..', '..', 'ios-app', 'web'));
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
  '.webmanifest': 'application/manifest+json'
};
const SAFE = {
  hoch: { top: '59px', bottom: '34px', left: '0px', right: '0px' },
  quer: { top: '0px', bottom: '21px', left: '59px', right: '59px' }
};
const safeCss = (css, s) =>
  css.replace(
    /env\(\s*safe-area-inset-(top|bottom|left|right)\s*(?:,[^()]*(?:\([^()]*\)[^()]*)*)?\)/g,
    (_, k) => s[k]
  );

function serve() {
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    const rel = decodeURIComponent(u.pathname);
    const lage = u.searchParams.get('app') || (/^\/__app\//.test(rel) ? 'hoch' : '');
    let file;
    if (rel === '/__app/native.js' || rel === '/__app/native.css')
      file = path.join(NATIVE, path.basename(rel));
    else file = path.join(DIST, rel === '/' ? 'index.html' : rel);
    if (
      !(file.startsWith(DIST) || file.startsWith(NATIVE)) ||
      !fs.existsSync(file) ||
      fs.statSync(file).isDirectory()
    )
      return res.writeHead(404).end('not found');
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    if (lage && /\.(css|html)$/.test(file)) {
      let s = fs.readFileSync(file, 'utf8');
      if (file.endsWith('.css')) s = safeCss(s, SAFE[lage] || SAFE.hoch);
      else {
        const anchor = '<link rel="stylesheet" href="intro.css">';
        s = s.replace(
          anchor,
          anchor +
            '<link rel="stylesheet" href="__app/native.css"><script src="__app/native.js"></script>'
        );
        s = s.replace(/href="([^"]+\.css)"/g, (m, h) =>
          h.startsWith('__app') || /^https?:/.test(h) ? m : `href="${h}?app=${lage}"`
        );
      }
      return res.end(s);
    }
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

const results = [];
async function step(name, fn) {
  if (process.env.NUR && !process.env.NUR.split(',').some(k => name.includes(k))) return; // gezielt: NUR=D36-02,D36-05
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
  const browser = await chromium.launch(
    process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}
  );
  const problems = [];
  const UA_IPHONE =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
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
        if (!noE2E) ((window.DAJE_E2E = true), (window.DAJE_E2E_ALLE_HOEREN = true));
        else Object.defineProperty(navigator, 'webdriver', { get: () => false });
        if (intro !== null) localStorage.setItem('daje-intro-v1', intro);
        if (skin)
          localStorage.setItem(
            'ecco-look-v1',
            JSON.stringify({
              skin,
              appearance: skin.endsWith('-dark') ? 'dark' : 'light',
              phase: 'auto',
              font: 'standard'
            }).replace(/-dark"/, '"')
          );
        if (app) {
          window.__nativeCalls = [];
          window.Capacitor = {
            isNativePlatform: () => true,
            getPlatform: () => 'ios',
            PluginHeaders: [{ name: 'Haptics' }, { name: 'Keyboard' }],
            nativePromise: (p, m, a) => (
              window.__nativeCalls.push(p + '.' + m + (a && a.type ? ':' + a.type : '')),
              Promise.resolve({})
            )
          };
        }
      },
      [!!opts.app, opts.skin || '', !!opts.noE2E, opts.intro === undefined ? null : opts.intro]
    );
    const page = await ctx.newPage();
    await page.addInitScript(FRAGE_JA);
    page.on('dialog', d => d.accept());
    page.on('pageerror', e => problems.push('Seitenfehler: ' + e.message));
    const q = opts.app ? '?intro=0&app=' + opts.app : opts.noE2E ? '' : '?intro=0';
    await page.goto(base + q, { waitUntil: 'load' });
    if (!opts.noE2E)
      await page.waitForFunction(
        () =>
          document.documentElement.classList.contains('shell-ready') && typeof nav === 'function'
      );
    return { ctx, page };
  }

  // Aufgaben im Browser lösen: richtig oder falsch (wie aufgabentypen.e2e.cjs)
  const IN_PAGE = () => {
    window.__solve = (q, mode) => {
      const fs = document.getElementById('q-' + q.id);
      if (!fs) throw new Error('Aufgabe fehlt im DOM: ' + q.id);
      const $$ = s => [...fs.querySelectorAll(s)];
      const one = (s, f = () => true) => {
        const el = $$(s).find(f);
        if (!el) throw new Error(q.id + ' (' + q.type + '): Element fehlt ' + s);
        return el;
      };
      const type = (el, v) => {
        el.value = v;
        el.dispatchEvent(new Event('input', { bubbles: true }));
      };
      const W = mode === 'wrong';
      const other = (list, good) => list.find(x => x !== good);
      switch (q.type) {
        case 'single_choice':
          return one('input[type=radio]', i =>
            W ? i.value !== q.correctOptionId : i.value === q.correctOptionId
          ).click();
        case 'true_false':
          return one(
            'input[type=radio]',
            i => i.value === String(W ? !q.answer : q.answer)
          ).click();
        case 'true_false_ng':
          return one('input[type=radio]', i =>
            W ? i.value !== q.answer : i.value === q.answer
          ).click();
        case 'multiple_choice':
        case 'word_select': {
          const want = W
            ? q.options
                .filter(o => !q.correctOptionIds.includes(o.id))
                .slice(0, 1)
                .map(o => o.id)
            : q.correctOptionIds;
          return want.forEach(id => one('input[type=checkbox]', i => i.value === id).click());
        }
        case 'matching': {
          const ids = q.pairs.map(p => p.id);
          q.pairs.forEach((p, i) => {
            // falsch: Karte des nächsten Paars (mit anderem Text) in dieses Feld
            const nx = q.pairs[(i + 1) % ids.length];
            const cid =
              W && TheisContent.normAnswer(nx.right) !== TheisContent.normAnswer(p.right)
                ? nx.id
                : p.id;
            const chip = one('[data-ix-right]', c => c.dataset.ixRight === cid);
            chip.click();
            one('[data-ix-slot]', s => s.dataset.ixSlot === p.id).click();
          });
          return;
        }
        case 'ordering': {
          const want = (W ? [...q.items.slice(1), q.items[0]] : q.items).map(i => i.id); // falsch: um eins verschoben (Build 12: Punkte je Platz)
          if (fs.querySelector('.sb'))
            return want.forEach(id =>
              one('.sb-pool [data-ix-item]', c => c.dataset.ixItem === id).click()
            );
          for (let i = 0; i < want.length; i++) {
            const cur = $$('[data-ix-item]').map(e => e.dataset.ixItem);
            if (cur[i] === want[i]) continue;
            one('[data-ix-item]', e => e.dataset.ixItem === cur[i])
              .querySelector('.ord-text')
              .click();
            one('[data-ix-item]', e => e.dataset.ixItem === want[i])
              .querySelector('.ord-text')
              .click();
          }
          // Schon richtig angezeigt (z. B. nur gleich lautende Teile): einmal hin- und zurücktauschen speichert die Reihenfolge
          if (!lessonProgress().answers[q.id]) {
            const it = $$('[data-ix-item]');
            it[0].querySelector('[data-ix-step="1"]').click();
            $$('[data-ix-item]')[1].querySelector('[data-ix-step="-1"]').click();
          }
          return;
        }
        case 'gap_fill':
        case 'note_fill':
          return q.gaps.forEach(g =>
            type(
              one('input[data-part]', i => i.dataset.part === g.id),
              W ? 'zzqx' : g.acceptedAnswers[0]
            )
          );
        case 'error_correction':
          return q.errors.forEach(g =>
            type(
              one('input[data-part]', i => i.dataset.part === g.id),
              W ? g.wrong : g.acceptedAnswers[0]
            )
          );
        case 'table_fill':
          return q.rows
            .flat()
            .filter(c => typeof c === 'object')
            .forEach(g =>
              type(
                one('input[data-part]', i => i.dataset.part === g.id),
                W ? 'zzqx' : g.acceptedAnswers[0]
              )
            );
        case 'gap_choice':
          return q.gaps.forEach(g => {
            const span = one('[data-ix-gc]', s => s.dataset.part === g.id);
            const val = W ? other(g.options, g.answer) : g.answer;
            [...span.querySelectorAll('[data-ix-opt]')].find(b => b.dataset.ixOpt === val).click();
          });
        case 'categorize':
        case 'speaker_match':
          return q.items.forEach(it => {
            const cat = W ? q.categories.find(c => c.id !== it.category).id : it.category;
            one('input[type=radio]', i => i.dataset.part === it.id && i.value === cat).click();
          });
        case 'sentence_completion':
          return q.items.forEach(it =>
            type(
              one('textarea.sc-input[data-part]', i => i.dataset.part === it.id),
              W
                ? 'zzqx'
                : (mode === 'model' || it.require?.length) && it.modelAnswer
                  ? it.modelAnswer
                  : it.acceptedAnswers[0]
            )
          ); // Build 14: mit Pflichtteil (require) reicht der Schlüssel allein nicht
        case 'open_answer':
          // Build 13: zu kurze Texte gelten bei Schreibaufgaben mit Umfang nicht als abgegeben → Musterlösung (bzw. kurzer Satz)
          return type(
            one('textarea[data-listen-answer]'),
            W ? '' : q.modelAnswer || 'Una risposta.'
          );
        case 'short_answer':
          return type(one('input[data-listen-answer]'), W ? 'zzqx' : q.acceptedAnswers[0]);
        default:
          throw new Error('Unbekannter Aufgabentyp ' + q.type);
      }
    };
  };

  // Hilfe: Paket öffnen, alle Aufgaben lösen (richtig/falsch), prüfen
  const loese = (page, id, mode) =>
    page.evaluate(
      ([id, mode]) => {
        if (typeof setFocusMode === 'function') setFocusMode(false);
        openListening(id);
        const s = lessonProgress();
        s.answers = {};
        s.checked = false;
        delete s.lastResult;
        renderListening();
        for (const q of currentLesson().questions) {
          try {
            __solve(q, mode);
          } catch (e) {}
        }
        document.querySelector('#listening-form [type=submit]').click();
      },
      [id, mode]
    );
  const ersteMit = (page, typ) =>
    page.evaluate(
      t =>
        [...contentList('grammar'), ...contentList('listening')].find(x =>
          (x.questions || []).some(q => q.type === t)
        )?.id,
      typ
    );

  // frischer Stand mit Löser im Browser
  async function neu(opts = { app: 'hoch' }) {
    const o = await open(opts);
    await o.page.addInitScript(IN_PAGE);
    await o.page.reload({ waitUntil: 'load' });
    await o.page.waitForFunction(
      () =>
        document.documentElement.classList.contains('shell-ready') && typeof __solve === 'function'
    );
    return o;
  }
  const { ctx, page } = await neu();

  await step(
    'Darstellung B37: Oberflächenschrift mit „l mit Haken“ (D36-06) – Kl. 8 nicht wie KI. 8',
    async () => {
      const r = await page.evaluate(async () => {
        await document.fonts.load('16px Inter', 'lI');
        const c = document.createElement('canvas').getContext('2d');
        c.font = '400 16px Inter';
        return { l: c.measureText('l').width, I: c.measureText('I').width };
      });
      // Inter (Textgröße): l ohne Haken 496/2048 em (≈ 3,9 px bei 16 px), mit Haken (cv05) 564/2048 (≈ 4,4 px); I ≈ 4,2 px
      assert.ok(r.l > 4.15 && r.l > r.I, 'kleines l ohne Haken: ' + JSON.stringify(r));
    }
  );

  await step(
    'Darstellung B37: Mehrfachauswahl korrigiert – kein gedrehtes Rahmen-Häkchen neben ✓/✕ (D36-01)',
    async () => {
      await loese(page, await ersteMit(page, 'multiple_choice'), 'wrong');
      const r = await page.evaluate(() =>
        [
          ...document.querySelectorAll(
            '#listening-form :is(.opt.is-correct, .opt.is-wrong) .opt-mark.box'
          )
        ].map(m => {
          const a = getComputedStyle(m, '::after');
          return a.content === 'none' ? 'leer' : a.borderTopWidth + '/' + a.transform;
        })
      );
      assert.ok(r.length, 'keine korrigierte Auswahl gefunden');
      assert.ok(
        r.every(x => x === 'leer' || x.startsWith('0px/none')),
        'Häkchen-Rahmen sichtbar: ' + r.join(', ')
      );
    }
  );

  await step(
    'Darstellung B37: korrigierte Lücken zeigen die Antwort ganz (D36-02) – alle Pakete, richtig und falsch, 393 px',
    async () => {
      const ids = await page.evaluate(() =>
        [...contentList('grammar'), ...contentList('listening')]
          .filter(x =>
            (x.questions || []).some(q => /^(gap_fill|note_fill|error_correction)$/.test(q.type))
          )
          .map(x => x.id)
      );
      assert.ok(ids.length > 100, 'zu wenige Pakete: ' + ids.length);
      for (const mode of ['right', 'wrong']) {
        const bad = [];
        for (const id of ids) {
          await loese(page, id, mode);
          const b = await page.evaluate(() =>
            [...document.querySelectorAll('#listening-form input.gap:is(.is-correct, .is-wrong)')]
              .filter(i => i.scrollWidth > i.clientWidth + 1)
              .map(i => i.value + ' ' + i.scrollWidth + '/' + i.clientWidth)
          );
          if (b.length) bad.push(id + ': ' + b.slice(0, 2).join(', '));
        }
        assert.equal(bad.length, 0, mode + ' – abgeschnitten: ' + bad.slice(0, 5).join(' | '));
      }
    }
  );

  await step(
    'Darstellung B37: Fehlerziffer und Lücke in einer Zeile (D36-05) und Rückmeldung ohne 44-px-Lücke (D36-04)',
    async () => {
      // eigener, frischer Stand: nach vielen falschen Runden zeigt die Übung die Lösung ohne Knopf
      const { ctx: c5, page: p5 } = await neu();
      await loese(p5, 'g-daje-202-005', 'wrong');
      const r = await p5.evaluate(() => {
        const paare = [...document.querySelectorAll('#listening-form .gap-paar')];
        const getrennt = paare.filter(p => {
          const s = p.querySelector('sup.gap-n').getBoundingClientRect();
          const i = p.querySelector('input, .gc').getBoundingClientRect();
          return s.bottom < i.top - 14 || Math.abs(s.left - i.left) > 14;
        }).length;
        const btn = [
          ...document.querySelectorAll('#listening-form .listen-feedback .sol-btn')
        ].find(b => b.getBoundingClientRect().height);
        return { n: paare.length, getrennt, solH: btn ? btn.getBoundingClientRect().height : 0 };
      });
      assert.ok(r.n > 0, 'keine Ziffer-Lücken-Paare');
      assert.equal(r.getrennt, 0, 'Ziffer von der Lücke getrennt: ' + JSON.stringify(r));
      assert.ok(r.solH > 0 && r.solH < 36, '„Lösung zeigen“ zu hoch: ' + JSON.stringify(r));
      await c5.close();
    }
  );

  await step(
    'Darstellung B37: Zuordnen korrigiert – eine Spalte, keine leere Ablage (D36-07)',
    async () => {
      await loese(page, await ersteMit(page, 'matching'), 'wrong');
      const r = await page.evaluate(() => {
        const mt = document.querySelector('#listening-form .mt.is-seite');
        if (!mt) return null;
        const row = mt.querySelector('.mt-row').getBoundingClientRect();
        return {
          cols: getComputedStyle(mt).gridTemplateColumns.split(' ').length,
          ratio: row.width / mt.getBoundingClientRect().width
        };
      });
      if (r) assert.ok(r.cols === 1 && r.ratio > 0.9, 'Zuordnen zweispaltig: ' + JSON.stringify(r));
    }
  );

  await step(
    'Darstellung B37: Ordnen falsch – ✓/✕ innen rechts in der Zeile (D36-08)',
    async () => {
      await loese(page, await ersteMit(page, 'ordering'), 'wrong');
      const r = await page.evaluate(() =>
        [
          ...document.querySelectorAll(
            '#listening-form .sq-item:is(.is-correct, .is-wrong):not(.is-kept)'
          )
        ].map(i => {
          const a = getComputedStyle(i, '::after');
          return {
            right: parseFloat(a.right),
            top: parseFloat(a.top),
            h: i.clientHeight,
            pad: parseFloat(getComputedStyle(i).paddingRight)
          };
        })
      );
      if (r.length)
        assert.ok(
          r.every(x => x.right >= 0 && Math.abs(x.top - x.h / 2) < 2 && x.pad >= 28),
          'Zeichen über der Kante: ' + JSON.stringify(r[0])
        );
    }
  );

  await step(
    'Darstellung B37: Klassifizieren mit vier Körben auf 393 px als 2 × 2 (D36-09)',
    async () => {
      const id = await page.evaluate(
        () =>
          [...contentList('grammar'), ...contentList('listening')].find(x =>
            (x.questions || []).some(q => q.type === 'categorize' && q.categories.length === 4)
          )?.id
      );
      assert.ok(id, 'kein Paket mit vier Körben');
      await loese(page, id, 'wrong');
      const r = await page.evaluate(() => {
        const o = [
          ...document.querySelectorAll('#listening-form .cat-row:not(.is-jetzt) > .cat-opts')
        ].find(o => o.children.length === 4);
        return o
          ? {
              d: getComputedStyle(o).display,
              cols: getComputedStyle(o).gridTemplateColumns.split(' ').length
            }
          : null;
      });
      if (r) assert.ok(r.d === 'grid' && r.cols === 2, 'nicht 2 × 2: ' + JSON.stringify(r));
    }
  );

  await step(
    'Darstellung B37: volle Punktzahl ohne doppelte Unterzeile (D36-18), Aufgabenstellung 590 (D36-20)',
    async () => {
      await loese(page, 'g-ecco1-artikel-sg-l1', 'right');
      const r = await page.evaluate(() => ({
        p: document
          .querySelector('.result-banner.is-perfect')
          ?.querySelectorAll('p:not(.retry-row)').length,
        w: getComputedStyle(document.querySelector('#listening-form .q-prompt')).fontWeight
      }));
      assert.equal(r.p, 0, 'Unterzeile bei voller Punktzahl');
      assert.equal(r.w, '590');
    }
  );

  await step(
    'Darstellung B37: Start mit Übungsstand auf 393 px – Titel einzeilig, Ring 72 px, Wochenzeile darunter (D36-19)',
    async () => {
      await loese(page, 'g-ecco1-artikel-sg-l1', 'right');
      await page.evaluate(() => nav('start'));
      await page.waitForTimeout(150);
      const r = await page.evaluate(() => {
        const h = document.querySelector('.today h1');
        const ring = document.querySelector('.today .today-ring');
        const w = document.querySelector('.today .streak.woche');
        if (!w) return null;
        const lh = parseFloat(getComputedStyle(h).fontSize) * 1.4;
        return {
          hH: h.getBoundingClientRect().height,
          lh,
          ring: ring.getBoundingClientRect().width,
          wTop: w.getBoundingClientRect().top,
          hBottom: h.getBoundingClientRect().bottom,
          wH: w.getBoundingClientRect().height,
          ov: document.documentElement.scrollWidth - innerWidth
        };
      });
      assert.ok(r, 'Wochenzeile fehlt');
      assert.ok(r.hH < r.lh, 'Titel zweizeilig: ' + JSON.stringify(r));
      assert.ok(Math.abs(r.ring - 72) < 1, 'Ring ' + r.ring);
      assert.ok(
        r.wTop >= r.hBottom - 1 && r.wH < 40 && r.ov <= 0,
        'Wochenzeile: ' + JSON.stringify(r)
      );
      // 320 px: nichts ragt über den Rand (Wochenzeile bricht notfalls um)
      await page.setViewportSize({ width: 320, height: 640 });
      await page.waitForTimeout(150);
      const ov = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      await page.setViewportSize({ width: 393, height: 852 });
      assert.ok(ov <= 1, '320 px: waagerechtes Scrollen ' + ov);
    }
  );

  await step(
    'Darstellung B37: Fortschritt ganz leer – keine Nullen-Übersicht (D36-11)',
    async () => {
      const { ctx: c2, page: p2 } = await open({ app: 'hoch' });
      const r = await p2.evaluate(() => {
        nav('fortschritt');
        return {
          leer: !!document.querySelector('.progress-layout.is-leer'),
          woche: !!document.querySelector('.week-panel'),
          grid: !!document.querySelector('.stat-grid')
        };
      });
      assert.deepEqual(r, { leer: true, woche: false, grid: false });
      // Hörübungen ohne Stand: Karte ohne „Noch nicht bearbeitet“ und ohne leere Leiste (D36-12)
      const k = await p2.evaluate(() => {
        nav('hoeren');
        return {
          state: document.querySelectorAll('.lcard .lcard-state').length,
          bar: document.querySelectorAll('.lcard .lcard-progress').length,
          cards: document.querySelectorAll('.lcard').length
        };
      });
      assert.ok(k.cards > 3 && k.state === 0 && k.bar === 0, 'Hörkarten: ' + JSON.stringify(k));
      await c2.close();
    }
  );

  await step(
    'Darstellung B37: Würfeln ohne vorgewählte Stufe (D36-16), Verben „Alle“ zuerst (D36-23), Suchfelder mit Lupe (D36-17)',
    async () => {
      const r = await page.evaluate(() => {
        nav('wuerfeln');
        const prim = document.querySelectorAll('.wf-levels .button.primary').length;
        const lv = document.querySelectorAll('.wf-levels .button').length;
        nav('verben');
        const first = document.querySelector('.vb-chip[data-vb="group"]')?.dataset.v;
        nav('grammatik');
        const gs = document.getElementById('gr-search');
        return {
          prim,
          lv,
          first,
          lupe: gs ? getComputedStyle(gs).backgroundImage.includes('svg') : null
        };
      });
      assert.ok(r.lv > 0 && r.prim === 0, 'Würfeln: ' + JSON.stringify(r));
      assert.equal(r.first, 'all');
      if (r.lupe !== null) assert.ok(r.lupe, 'Grammatik-Suche ohne Lupe');
    }
  );

  await step('Darstellung B37: Weblink – Dauer in der Adresszeile (D36-21)', async () => {
    const r = await page.evaluate(() => {
      const x = contentList('listening').find(
        x => x.media && x.media.type === 'link' && /ca\. /.test(x.description || '')
      );
      if (!x) return null;
      openListening(x.id);
      const d = document.querySelector('.film-card .link-dauer');
      return d ? { parent: d.parentElement.tagName, disp: getComputedStyle(d).display } : 'fehlt';
    });
    if (r) assert.deepEqual(r, { parent: 'P', disp: 'inline' });
  });

  await step(
    'Darstellung B37: Aufgaben-Kopf ohne zweite Fortschrittslinie, solange die Aufgaben-Leiste sichtbar ist (D36-24)',
    async () => {
      await page.evaluate(() => {
        openListening('g-ecco1-artikel-sg-l1');
        const s = lessonProgress();
        s.answers = {};
        s.checked = false;
        delete s.lastResult;
        renderListening();
      });
      // so weit scrollen, dass der schlanke Kopf erscheint und die Aufgaben-Leiste knapp darunter steht
      const ziel = await page.evaluate(() =>
        Math.round(
          document.querySelector('.qsteps').getBoundingClientRect().top +
            scrollY -
            (document.querySelector('.ex-kopf')?.offsetHeight || 103) -
            40
        )
      );
      await page.mouse.wheel(0, ziel);
      await page.waitForTimeout(600);
      const r = await page.evaluate(() => {
        const k = document.querySelector('.ex-kopf');
        const st = document.querySelector('.qsteps');
        if (!k || !st) return null;
        const sr = st.getBoundingClientRect();
        return {
          sy: scrollY,
          st: Math.round(sr.top),
          k: Math.round(k.getBoundingClientRect().bottom),
          sichtbar: sr.bottom > k.getBoundingClientRect().bottom && sr.top < innerHeight,
          ohne: k.classList.contains('ohne-bar'),
          zeigen:
            getComputedStyle(k).visibility !== 'hidden' && k.getBoundingClientRect().height > 0
        };
      });
      assert.ok(
        r && r.zeigen && r.sichtbar,
        'Kopf oder Aufgaben-Leiste nicht zu sehen: ' + JSON.stringify(r)
      );
      assert.ok(
        r.ohne,
        'zweite Fortschrittslinie trotz sichtbarer Aufgaben-Leiste: ' + JSON.stringify(r)
      );
      await page.mouse.wheel(0, 900);
      await page.waitForTimeout(600);
      const weg = await page.evaluate(() =>
        document.querySelector('.ex-kopf').classList.contains('ohne-bar')
      );
      assert.equal(
        weg,
        false,
        'Fortschrittslinie fehlt, obwohl die Aufgaben-Leiste unter dem Kopf verschwunden ist'
      );
    }
  );

  await step('Darstellung B37: Meldung folgt der zurückkehrenden Tab-Leiste (D36-03)', async () => {
    await page.evaluate(() => nav('grammatik'));
    const r = await page.evaluate(async () => {
      const tb = document.querySelector('.tabbar');
      document.body.classList.add('tb-min');
      await new Promise(r => setTimeout(r, 450));
      toast('Gespeichert.');
      await new Promise(r => setTimeout(r, 100));
      document.body.classList.remove('tb-min');
      await new Promise(r => setTimeout(r, 600));
      const t = document.getElementById('toast').getBoundingClientRect();
      return { toastBottom: t.bottom, tabTop: tb.getBoundingClientRect().top };
    });
    assert.ok(r.toastBottom <= r.tabTop + 1, 'Meldung unter der Tab-Leiste: ' + JSON.stringify(r));
  });
  await ctx.close();

  await step(
    'Darstellung B37: iPad 820 – kurze Auswahl-Liste zweispaltig, 393 einspaltig (D36-15)',
    async () => {
      const res = {};
      for (const [w, h] of [
        [820, 1180],
        [393, 852]
      ]) {
        const { ctx: c, page: p } = await open({ viewport: { width: w, height: h } });
        res[w] = await p.evaluate(() => {
          openListening('g-ecco1-artikel-sg-l1');
          const g = document.querySelector('#listening-form .gap-text.gc-liste');
          return g ? getComputedStyle(g).columnCount : 'fehlt';
        });
        await c.close();
      }
      assert.deepEqual(res, { 820: '2', 393: 'auto' });
    }
  );

  await step(
    'Darstellung B37: Einstellungen dunkel – gewähltes Segment in voller Schriftfarbe (D36-10)',
    async () => {
      const { ctx: c, page: p } = await open({ skin: 'daje-dark' });
      const r = await p.evaluate(() => {
        if (typeof openSettings === 'function') openSettings();
        else document.querySelector('[data-action="settings"], [data-open-settings]')?.click();
        const pill = document.querySelector('.settings-dialog .pills .pill[aria-pressed="true"]');
        if (!pill) return null;
        const probe = document.createElement('span');
        probe.style.color = 'var(--label)';
        pill.parentElement.append(probe);
        const want = getComputedStyle(probe).color;
        probe.remove();
        return { ist: getComputedStyle(pill).color, want };
      });
      assert.ok(r, 'Einstellungen ohne gewähltes Segment');
      assert.equal(r.ist, r.want);
      await c.close();
    }
  );

  await browser.close();
  server.close();
  if (problems.length) console.log('Seitenfehler:\n  ' + problems.slice(0, 8).join('\n  '));
  const failed = results.filter(r => r[0] !== 'ok').length;
  console.log(`\n${results.length - failed}/${results.length} Prüfungen bestanden`);
  process.exit(failed || problems.length ? 1 : 0);
})();
