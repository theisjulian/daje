/* Build 50 ff.: Durchsicht der Darstellung auf allen Hauptseiten und Breiten – kein seitliches Scrollen, nichts ragt hinaus,
   Kurzlisten zweispaltig ohne Umbruch, Leiste rechtsbündig, „neu“ als Punkt.   CHROMIUM_PATH=… node tests/darstellung50.e2e.cjs */
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const DIST = path.resolve(__dirname, '../dist');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  const f = path.join(DIST, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(DIST) || !fs.existsSync(f)) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
});
let fehler = 0;
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const URL_ = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const fresh = async (w, h, lehr = false) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, locale: 'de-DE' });
    await ctx.route(u => !u.href.startsWith(URL_), r => r.abort());
    await ctx.addInitScript(() => (window.DAJE_E2E = true));
    const page = await ctx.newPage();
    page.fehler = [];
    page.on('pageerror', e => page.fehler.push(e.message));
    await page.goto(URL_);
    await page.waitForFunction(() => typeof krWoerter === 'function' && contentList('vocabulary').length > 20);
    if (lehr) await page.evaluate(() => document.querySelector('[data-role="teacher"], [data-view-as="teacher"]')?.click());
    return { ctx, page };
  };
  const step = async (name, fn) => {
    try {
      await fn();
      console.log('ok  ', name);
    } catch (e) {
      fehler++;
      console.log('FEHLER', name, '\n', e.message);
    }
  };
  const alle = [
    ...[[320, 568], [390, 844], [820, 1180], [1180, 820]].map(([w, h]) => [`Hauptseiten ${w} px: kein seitliches Scrollen, kein Text ragt aus dem Bild`, async () => {
      const { ctx, page } = await fresh(w, h);
      const r = await page.evaluate(async () => {
        const aus = [];
        for (const v of ['start', 'vokabeln', 'grammatik', 'hoeren', 'verben', 'zahlen', 'wuerfeln', 'fortschritt', 'sammlung', 'verlauf', 'hilfe', 'quellen']) {
          nav(v);
          await new Promise(r => setTimeout(r, 380));
          if (document.documentElement.scrollWidth > innerWidth + 1) aus.push(v + ' scrollt ' + document.documentElement.scrollWidth);
          for (const e of document.querySelectorAll('#main h1, #main h2, #main h3, #main button, #main p, #main select')) {
            const b = e.getBoundingClientRect();
            if (b.width > 1 && (b.right > innerWidth + 1 || b.left < -1) && !e.closest('.chip-row, .ws-seg, .rail, .cards-grid, .ws-books, .tbl-wrap, .vb-chips, .sr-only, [class*=table]')) aus.push(v + ' ' + e.tagName + ' ' + e.textContent.trim().slice(0, 30));
          }
        }
        return aus;
      });
      assert.deepEqual(r, []);
      assert.deepEqual(page.fehler, []);
      await ctx.close();
    }]),
    ['Zuordnen am Handy: alle Karten verteilt → Paare in einer Zeile, nach dem Korrigieren getönt, kein Text ragt aus der Karte', async () => {
      for (const w of [320, 390]) {
        const { ctx, page } = await fresh(w, 844);
        await page.evaluate(() => { openListening('g-daje-202-020'); setFocusMode(false); });
        await page.waitForTimeout(700);
        for (let i = 0; i < 8; i++) {
          await page.evaluate(() => document.querySelector('.mt-pool .ix-chip').click());
          await page.evaluate(() => [...document.querySelectorAll('.mt-slot')].find(x => !x.querySelector('.ix-chip')).click());
        }
        const paare = () => page.evaluate(() => [...document.querySelectorAll('.mt-row')].map(r => {
          const l = r.querySelector('.mt-left').getBoundingClientRect(), c = r.querySelector('.ix-chip').getBoundingClientRect(), t = r.querySelector('.ix-chip-t').getBoundingClientRect();
          return c.left >= l.right - 1 && Math.abs(c.top + c.height / 2 - l.top - l.height / 2) < 6 && t.right <= c.right - 4;
        }));
        assert.ok((await paare()).every(Boolean), w + ' vorher');
        await page.locator('#listening-form [type=submit]').tap();
        await page.waitForTimeout(900);
        assert.ok((await paare()).every(Boolean), w + ' nachher');
        const f = await page.evaluate(() => [getComputedStyle(document.querySelector('.mt-row.is-wrong')).backgroundColor !== getComputedStyle(document.querySelector('.mt-row.is-correct')).backgroundColor, getComputedStyle(document.querySelector('.result-banner')).outlineStyle]);
        assert.deepEqual(f, [true, 'none']);
        await page.keyboard.press('Tab');
        assert.equal(await page.evaluate(() => document.documentElement.classList.contains('per-touch')), false);
        await ctx.close();
      }
    }],
    ['Verben: eigenes Lernjahr vorgewählt, eigene Wahl bleibt; auf dem iPad Einzahl links, Mehrzahl rechts – auch nach dem Prüfen', async () => {
      const { ctx, page } = await fresh(820, 1180);
      const klasse = k => page.evaluate(k => localStorage.setItem('daje-jahrgang-v1', JSON.stringify({ klasse: k })), k);
      const band = () => page.evaluate(() => { nav('start'); nav('verben'); return VB_STATE.band; });
      await klasse(9);
      assert.equal(await band(), 2);
      await page.evaluate(() => document.querySelector('[data-vb="band"][data-v="1"]').click());
      assert.equal(await band(), 1, 'eigene Wahl');
      await klasse(10);
      assert.equal(await band(), 3, 'neue Klasse');
      await page.evaluate(() => { nav('wuerfeln'); });
      assert.equal(await page.evaluate(() => WF.band), 3);
      await page.evaluate(() => { VB_STATE.mode = 'table'; nav('verben'); });
      const lage = () => page.evaluate(() => {
        const r = [...document.querySelectorAll('.vb-table tr')].map(x => x.getBoundingClientRect());
        return r.length === 6 && [0, 1, 2].every(i => Math.abs(r[i].left - r[0].left) < 2 && r[i + 3].left >= r[i].right && Math.abs(r[i].top - r[i + 3].top) < 2) && r[0].top < r[1].top && r[1].top < r[2].top;
      });
      assert.ok(await lage(), 'vorher');
      await page.locator('[data-vb-in="0"]').fill('x');
      await page.locator('#vb-form [type=submit]').click();
      await page.waitForTimeout(400);
      assert.ok(await lage(), 'nachher');
      await ctx.close();
    }],
    ['Laufende Runde (Verben, Zahlen) am Handy: nur die Aufgabe, ganz im Bild; „Auswahl ändern“ behält die Runde', async () => {
      const { ctx, page } = await fresh(390, 844);
      for (const [start, wahl, art, leiste] of [['[data-vb="quiz-start"]', '[data-vb="auswahl"]', '[data-vb="mode"]', () => { VB_STATE.mode = 'choice'; nav('verben'); }], ['[data-nu="start"]', '[data-nu="auswahl"]', '[data-nu="mode"]', () => nav('zahlen')]]) {
        await page.evaluate(leiste);
        await page.locator(start).tap();
        await page.waitForTimeout(500);
        assert.equal(await page.locator(art).count(), 0, 'keine Filter');
        const r = await page.evaluate(() => { const k = document.querySelector('.vb-quiz').getBoundingClientRect(); return [k.top > 60, k.bottom < innerHeight - 80, scrollY]; });
        assert.deepEqual(r, [true, true, 0]);
        await page.locator('.vb-opt').first().tap();
        await page.locator('.vb-actions .button.primary').tap();
        await page.locator(wahl).tap();
        assert.ok(await page.locator(art).count() > 3, 'Filter wieder da');
        assert.match(await page.textContent('.vb-quiz .eyebrow'), /2 \/ 10/);
      }
      await ctx.close();
    }],
    ['Build 68–70: Auswahl-Liste als Umschalter, Formenreihen mit unverändertem Text, Hörübungen als Liste', async () => {
      const { ctx, page } = await fresh(1180, 820);
      const r = await page.evaluate(async () => {
        const w = () => new Promise(r => setTimeout(r, 250));
        const norm = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent.replace(/\s+/g, ''); };
        const flach = z => norm(rich(z));
        let reihen = 0;
        const anders = [];
        for (const t of grTopics()) for (const text of [t.rule, t.ruleHelp]) for (const z of ruleHoch(text || '').split('\n')) {
          const h = rulePaare(z, 'it');
          if (!h) continue;
          reihen++;
          if (norm(h) !== flach(z)) anders.push(z.slice(0, 80));
        }
        openListening('g-ecco1-artikel-sg-l1');
        await w();
        const gc = () => document.querySelector('.gc-reihe .gc');
        const hoehe = Math.min(...[...document.querySelectorAll('.gc-reihe .gc-o')].map(b => b.getBoundingClientRect().height));
        gc().querySelectorAll('.gc-o')[1].click();
        await w();
        const nachWahl = [gc().querySelectorAll('.gc-o').length, gc().querySelector('.gc-pick').textContent];
        gc().querySelector('.gc-o').click();
        await w();
        const geaendert = [gc().querySelector('.gc-pick').textContent, gc().querySelector('.gc-pick').getAttribute('aria-label')];
        nav('start');
        await w();
        const l = [...document.querySelectorAll('.is-reihen > .lcard')].map(e => Math.round(e.getBoundingClientRect().left));
        return { reihen, anders, hoehe, nachWahl, geaendert, links: new Set(l).size };
      });
      assert.deepEqual(r.anders, []);
      assert.ok(r.reihen >= 10, `${r.reihen} Formenreihen`);
      assert.ok(r.hoehe >= 40, `Umschalter nur ${r.hoehe} px hoch`);
      assert.deepEqual(r.nachWahl, [2, 'la']);
      assert.deepEqual(r.geaendert, ['il', 'Lücke 1: il (ändern)']);
      assert.equal(r.links, 1, 'Hörübungen stehen untereinander');
      await ctx.close();
    }],
    ['Neu würfeln am Handy: Auswahl links, Wort und Bedeutung bündig in einer Spalte – vor und nach dem Korrigieren', async () => {
      const { ctx, page } = await fresh(320, 700);
      await page.evaluate(() => [...document.querySelectorAll('#main button')].find(b => b.textContent.trim() === 'Klasse 9')?.click());
      await page.waitForTimeout(600);
      const spalte = () => page.evaluate(() => {
        const z = [...document.querySelectorAll('.gap-text > .gcz')];
        const l = z.map(e => Math.round(e.querySelector('.gcz-t').getBoundingClientRect().left));
        return { zeilen: z.length, spanne: Math.max(...l) - Math.min(...l), raus: z.some(e => e.scrollWidth > e.clientWidth + 1) };
      });
      for (let i = 0; i < 6; i++) {
        await page.evaluate(() => nav('wuerfeln'));
        await page.waitForTimeout(250);
        await page.evaluate(() => document.querySelector('.wf-levels .button').click());
        await page.waitForTimeout(450);
        assert.deepEqual(await spalte(), { zeilen: 12, spanne: 0, raus: false });
      }
      await page.evaluate(() => {
        document.querySelectorAll('#listening-form .gc').forEach(g => g.querySelector('button').click());
        document.querySelector('#listening-form [type=submit]').click();
      });
      await page.waitForTimeout(1100);
      const n = await spalte();
      assert.ok(n.zeilen === 12 && n.spanne <= 14 && !n.raus, JSON.stringify(n));
      await ctx.close();
    }],
    ['Verben am Handy: Filter je eine Reihe, gewählte Zeit im Blick, Aufgabe ohne langes Scrollen', async () => {
      const { ctx, page } = await fresh(390, 844);
      const r = await page.evaluate(async () => {
        nav('verben');
        await new Promise(r => setTimeout(r, 400));
        document.querySelector('[data-vb="band"][data-v="3"]').click();
        await new Promise(r => setTimeout(r, 200));
        [...document.querySelectorAll('[data-vb="tense"]')].at(-1).click();
        await new Promise(r => setTimeout(r, 300));
        const on = document.querySelector('[data-vb="tense"].on').getBoundingClientRect();
        return { reihen: [...document.querySelectorAll('.vb-ctrl > .vb-row:not(.vb-pick) > .vb-chips')].map(c => new Set([...c.children].map(b => Math.round(b.getBoundingClientRect().top))).size), sichtbar: on.left >= 0 && on.right <= innerWidth };
      });
      assert.deepEqual(r, { reihen: [1, 1], sichtbar: true });
      await ctx.close();
    }],
    ['Lehrkraft am Handy: Rückfrage einzeilig, Vertretungsstunde in zwei Spalten, Prüfliste mit eigenem Pfeil', async () => {
      const { ctx, page } = await fresh(390, 844);
      const klick = t => page.evaluate(t => [...document.querySelectorAll('button')].filter(e => e.getClientRects().length).find(e => e.textContent.trim().startsWith(t)).click(), t);
      await klick('Ich bin Lehrkraft'); // Build 79: Weg über die Klassenwahl auf der Startseite
      await page.waitForTimeout(400);
      const ja = await page.$eval('dialog[open] [data-frage=ok]', b => { const r = document.createRange(); r.selectNodeContents(b); return r.getClientRects().length; });
      assert.equal(ja, 1, 'Knopf der Rückfrage bricht um');
      await page.click('dialog[open] [data-frage=ok]');
      await page.waitForTimeout(500);
      await klick('Vertretungsstunde');
      await page.waitForTimeout(500);
      const sp = await page.evaluate(() => ['band', 'upto'].map(k => new Set([...document.querySelectorAll(`dialog[open] [data-vt="${k}"]`)].map(b => Math.round(b.getBoundingClientRect().left))).size));
      assert.deepEqual(sp, [2, 2]);
      await page.evaluate(() => { document.querySelector('dialog[open]').close(); nav('grammatik'); });
      await page.waitForTimeout(500);
      const l = await page.evaluate(() => { const d = document.querySelector('.pruef-offen'); d.open = true; const s = d.querySelector('.po-g > summary'); return [getComputedStyle(s).display, s.getBoundingClientRect().height < 50]; });
      assert.deepEqual(l, ['flex', true]);
      await ctx.close();
    }],
    ['iPad: Auswahl-Lücken ohne Umbruch, Rechenliste zweispaltig, Korrigieren rechts, neue Zeiten mit Punkt', async () => {
      for (const [w, h] of [[820, 1180], [1180, 820]]) {
        const { ctx, page } = await fresh(w, h);
        const r = await page.evaluate(async () => {
          const warte = ms => new Promise(r => setTimeout(r, ms));
          openListening('g-ecco1-articolo-indeterminativo-l2');
          await warte(900);
          const zeilen = [...document.querySelectorAll('.gc-liste .gc')].every(g => new Set([...g.querySelectorAll('button')].map(b => Math.round(b.getBoundingClientRect().top))).size === 1);
          const bar = document.querySelector('#listening-form > .checkbar'), k = bar.querySelector('[type=submit]').getBoundingClientRect(), b = bar.getBoundingClientRect();
          contentList('grammar').filter(x => x.grammar.topic === findTask('g-daje-202-004').grammar.topic).forEach(x => (delete x.grammar.rule, delete x.grammar.ruleHelp)); // ohne Merkkasten: volle Spalte
          openListening('g-daje-202-004');
          await warte(900);
          const xs = new Set([...document.querySelectorAll('.q .is-liste')][0].querySelectorAll('.gl')).size && new Set([...document.querySelector('.q .is-liste').querySelectorAll('.gl')].map(g => Math.round(g.getBoundingClientRect().left))).size;
          nav('verben');
          await warte(300);
          const neu = document.querySelector('.vb-chip.new:not(.on)');
          return { zeilen, spalten: xs, rechts: b.right - k.right < k.left - b.left, punkt: neu ? getComputedStyle(neu, '::before').width : '7px' };
        });
        assert.deepEqual(r, { zeilen: true, spalten: 2, rechts: true, punkt: '7px' }, w + ' px');
        await ctx.close();
      }
    }],
    ['Build 71–75: Lernjahr-Kacheln passen, Kurzlisten im Bild, kein „…“ am Zeilenanfang', async () => {
      for (const [w, h] of [[320, 640], [430, 932], [744, 1133], [820, 1180], [1024, 768]]) {
        const { ctx, page } = await fresh(w, h);
        const r = await page.evaluate(async () => {
          const warte = ms => new Promise(r => setTimeout(r, ms));
          nav('vokabeln');
          await warte(300);
          const main = document.getElementById('main'), orte = [...main.querySelectorAll('.lj-kacheln > [data-vol]')].length >= 3 && dajeLernjahrOrt(1) === 'Torino' && dajeLernjahrOrt(2) === 'Roma' && [...main.querySelectorAll('.lj-kacheln > [data-vol]')].every(k => k.scrollWidth <= k.clientWidth + 1), breit = document.documentElement.scrollWidth <= innerWidth + 1;
          openListening('g-daje-b1b2-019');
          await warte(500);
          const drin = [...document.querySelectorAll('.gl')].every(g => g.getBoundingClientRect().right <= innerWidth);
          openListening('g-daje-202-004');
          await warte(300);
          const halt = !/\S …/.test(document.querySelector('.rule-body').textContent);
          nav('hilfe');
          await warte(300);
          return { orte, breit, drin, halt, hilfe: document.documentElement.scrollWidth <= innerWidth + 1 };
        });
        assert.deepEqual(r, { orte: true, breit: true, drin: true, halt: true, hilfe: true }, w + ' px');
        await ctx.close();
      }
    }]
  ];
  await Promise.all([0, 1].map(async k => { for (let i = k; i < alle.length; i += 2) await step(...alle[i]); }));
  await browser.close();
  srv.close();
  console.log(fehler ? `\n${fehler} Schritte fehlgeschlagen` : '\nAlle Schritte bestanden');
  process.exit(fehler ? 1 : 0);
})();
