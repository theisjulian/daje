/* Build 49: kreative Abfrageformen, Etappen, Wochenziel, Plan, Quellenverzeichnis.
   CHROMIUM_PATH=… node tests/kreativ49.e2e.cjs */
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
  const fresh = async ({ w = 390, h = 844, stimme = true } = {}) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, locale: 'de-DE' });
    await ctx.route(u => !u.href.startsWith(URL_), r => r.abort());
    await ctx.addInitScript(s => {
      window.DAJE_E2E = true;
      speechSynthesis.getVoices = () => (s ? [{ lang: 'it-IT', name: 'Alice' }] : []);
      speechSynthesis.speak = () => (window.GESPROCHEN = (window.GESPROCHEN || 0) + 1);
      Object.defineProperty(SpeechSynthesisUtterance.prototype, 'voice', { set() {}, get: () => null });
    }, stimme);
    const page = await ctx.newPage();
    page.fehler = [];
    page.on('pageerror', e => page.fehler.push(e.message));
    await page.goto(URL_);
    await page.waitForFunction(() => typeof krWoerter === 'function' && contentList('vocabulary').length > 20);
    await page.evaluate(() => {
      window.L2 = recommendedLesson().words.filter(w => !w.target.includes('/'));
      window.tippe = t => {
        document.querySelector('#answer').value = t;
        document.querySelector('#answer-form').requestSubmit();
      };
      window.weiter = () => document.querySelector('[data-action="next"]').click();
    });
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
    ['Im Satz: jede Lücke ergibt wieder den Beispielsatz, das Wort steht nicht noch einmal da', async () => {
      const { ctx, page } = await fresh();
      const r = await page.evaluate(() => {
        const a = allTrainingWords().filter(krSatz);
        return { n: a.length, kaputt: a.filter(w => { const l = krSatz(w); return l.vor + l.wort + l.nach !== w.example || (l.vor + l.nach).toLowerCase().split(/[^\p{L}]+/u).includes(l.wort.toLowerCase()); }).map(w => w.id), unloesbar: a.filter(w => TheisGrading.compare(krWort(w, 'satz'), krRoh(krSatz(w).wort, 'satz'), false, []).status !== 'correct').map(w => w.target) };
      });
      assert.ok(r.n > 1000, String(r.n));
      assert.deepEqual([r.kaputt, r.unloesbar], [[], []]);
      await ctx.close();
    }],
    ['Im Satz: richtig hebt die Stufe wie Schreiben, mit Artikel getippt gilt auch, falsch kommt wieder', async () => {
      const { ctx, page } = await fresh();
      const r = await page.evaluate(() => {
        const w = allTrainingWords().filter(x => krSatz(x) && /^la /.test(x.target) && !x.target.includes('/')).slice(0, 2);
        w.forEach(x => (records[x.id] = { step: 1, due: nowDate(), lastDay: '2026-01-01' }));
        start(w, 'satz');
        const a = session.words[0];
        tippe(a.target);
        const hoch = [session.correct, records[a.id].step];
        weiter();
        const b = session.words[session.index];
        tippe('qqqqqq');
        return { hoch, falsch: [session.correct, records[b.id].step, session.words.length, !!document.querySelector('.fb-again')] };
      });
      assert.deepEqual(r, { hoch: [true, 2], falsch: [false, 0, 3, true] });
      assert.deepEqual(page.fehler, []);
      await ctx.close();
    }],
    ['Buchstaben verschwinden: vier Durchgänge, Stufe bleibt, Fehler wiederholt denselben Durchgang, Neuladen setzt fort', async () => {
      const { ctx, page } = await fresh();
      const r = await page.evaluate(() => {
        const w = krWoerter('buchstaben', L2).slice(0, 3);
        start(w, 'buchstaben');
        const plan = session.phase.join('');
        for (let i = 0; i < 3; i++) weiter();
        const vorher = session.words.length, p = session.phase[session.index], id = session.words[session.index].id;
        tippe('qqqqqq');
        const nochmal = session.words.length - vorher === 1 && session.phase.filter((x, i) => x === p && session.words[i].id === id).length === 2;
        weiter();
        return { plan, nochmal, index: session.index };
      });
      assert.deepEqual([r.plan, r.nochmal], ['111222333444', true]);
      await page.reload();
      await page.waitForFunction(() => typeof session !== 'undefined' && !!session);
      const e = await page.evaluate(() => {
        const i0 = session.index;
        while (session.index < session.words.length) {
          const f = document.querySelector('#answer-form');
          if (f) { document.querySelector('#answer').value = session.words[session.index].target; f.requestSubmit(); }
          document.querySelector('[data-action="next"]').click();
        }
        return { i0, stufen: [...new Set(session.words.map(w => records[w.id].step))], erg: document.querySelector('.erg').dataset.erg };
      });
      assert.deepEqual(e, { i0: r.index, stufen: [0], erg: '3/3' });
      assert.deepEqual(page.fehler, []);
      await ctx.close();
    }],
    ['Hören und schreiben: Wort steht nicht da, Bedeutung wird gewertet, Stufe bleibt; ohne Stimme nicht angeboten', async () => {
      const { ctx, page } = await fresh();
      const r = await page.evaluate(() => {
        const w = krWoerter('hoeren', L2).slice(0, 5);
        w.forEach(x => (records[x.id] = { step: 2, due: nowDate(), lastDay: '2026-01-01' }));
        start(w, 'hoeren');
        const a = session.words[0], verraten = document.querySelector('.session').textContent.includes(a.target);
        tippe(a.target);
        const offen = !document.querySelector('[data-action="next"]');
        document.querySelector(`[data-kr-pick="${a.id}"]`).click();
        const gut = [session.good, records[a.id].step];
        weiter();
        const b = session.words[session.index];
        tippe(b.target);
        [...document.querySelectorAll('[data-kr-pick]')].find(x => x.dataset.krPick !== b.id).click();
        return { verraten, ton: window.GESPROCHEN >= 1, offen, gut, falsch: [session.good, records[b.id].step, session.missed.length] };
      });
      assert.deepEqual(r, { verraten: false, ton: true, offen: true, gut: [1, 2], falsch: [1, 0, 1] });
      await ctx.close();
      const ohne = await fresh({ stimme: false });
      assert.deepEqual(await ohne.page.evaluate(() => krArten(L2).map(a => a[0])), ['abfragen', 'satz', 'buchstaben']);
      await ohne.ctx.close();
    }],
    ['Zeichnen: Skizze bleibt beim Neuladen, danach zur Zeichnung schreiben, Stufe bleibt', async () => {
      const { ctx, page } = await fresh();
      const n = await page.evaluate(() => { start(krWoerter('zeichnen', allTrainingWords()).slice(0, 3), 'zeichnen'); return session.phase.join(''); });
      assert.equal(n, '111444');
      const mal = async () => {
        const f = await page.locator('#kr-malen').boundingBox();
        await page.mouse.move(f.x + 40, f.y + 40);
        await page.mouse.down();
        await page.mouse.move(f.x + 120, f.y + 90, { steps: 4 });
        await page.mouse.up();
      };
      await mal();
      await mal();
      await page.click('[data-kr="zurueck"]');
      assert.equal(await page.locator('#kr-malen path').count(), 1);
      await page.reload();
      await page.waitForFunction(() => typeof session !== 'undefined' && !!session);
      assert.equal(await page.locator('#kr-malen path').count(), 1);
      const r = await page.evaluate(() => {
        const id = session.words[0].id, next = () => document.querySelector('[data-action="next"]').click();
        while (session.phase[session.index] === 1) next();
        const bilder = [];
        while (session.index < session.words.length) {
          const w = session.words[session.index];
          bilder.push([w.id === id, !!document.querySelector('.kr-bild path')]);
          if (document.querySelector('.session').textContent.includes(w.target)) bilder.push('verraten');
          document.querySelector('#answer').value = w.target;
          document.querySelector('#answer-form').requestSubmit();
          next();
        }
        return { passt: bilder.every(b => Array.isArray(b) && b[0] === b[1]), erg: document.querySelector('.erg').dataset.erg, stufe: records[id].step };
      });
      assert.deepEqual(r, { passt: true, erg: '3/3', stufe: 0 });
      assert.deepEqual(page.fehler, []);
      await ctx.close();
    }],
    ['Frag mich ab: Lösung steht für die fragende Person da, zählt wie Karten (höchstens Stufe 2), Fehler kommt wieder', async () => {
      const { ctx, page } = await fresh();
      const r = await page.evaluate(() => {
        const w = L2.filter(krGlatt).slice(0, 2);
        w.forEach(x => (records[x.id] = { step: 2, due: nowDate(), lastDay: '2026-01-01' }));
        start(w, 'abfragen');
        const a = session.words[0], da = document.querySelector('.kr-loesung').textContent.includes(a.target);
        document.querySelector('[data-rate="yes"]').click();
        const b = session.words[1];
        document.querySelector('[data-rate="no"]').click();
        return { da, a: records[a.id].step, b: records[b.id].step, n: session.words.length };
      });
      assert.deepEqual(r, { da: true, a: 2, b: 0, n: 3 });
      await ctx.close();
    }],
    ['Runde endet mit dem sichersten Wort; Ergebnis nennt, was zuletzt noch nicht saß', async () => {
      const { ctx, page } = await fresh();
      const r = await page.evaluate(() => {
        const w = L2.filter(krGlatt).slice(0, 6), alt = '2026-01-01';
        w.forEach((x, i) => (records[x.id] = { step: i === 2 ? 4 : i === 4 ? 0 : 1, difficult: i === 4, due: nowDate(), lastDay: alt }));
        start(w, 'write');
        const ende = session.words[5].id === w[2].id;
        while (session.index < session.words.length) { tippe(session.words[session.index].target); weiter(); }
        const text = document.querySelector('.erg-selbst')?.textContent;
        w.forEach((x, i) => (records[x.id] = { step: i === 2 ? 4 : 1, due: nowDate(), lastDay: alt }));
        start(w, 'mix');
        return { ende, text: /^1 Wort, das zuletzt/.test(text), mix: session.words[5].id === w[2].id };
      });
      assert.deepEqual(r, { ende: true, text: true, mix: true });
      await ctx.close();
    }],
    ['Was weißt du noch: großzügig gewertet, Stufen bleiben, danach kurz üben', async () => {
      const { ctx, page } = await fresh();
      const r = await page.evaluate(() => {
        const w = L2.filter(x => krGlatt(x) && krKern(x).length > 5).slice(0, 12);
        w.forEach(x => (records[x.id] = { step: 2, due: nowDate(), lastDay: '2026-01-01' }));
        start(w, 'erinnern', { label: 'Test' });
        const rein = t => { document.querySelector('#kr-frei-feld').value = t; document.querySelector('#kr-frei-form').requestSubmit(); };
        rein(w[0].target); rein(noAccent(krKern(w[1]))); rein('xyxyxy'); rein(w[0].target);
        const liste = krFrei.liste.map(e => !!e.w);
        document.querySelector('[data-kr="fertig"]').click();
        const n = document.querySelector('.erg-new').textContent, stufen = w.every(x => records[x.id].step === 2);
        document.querySelector('[data-kr="ueben"]').click();
        return { liste, n, stufen, runde: session.mode, wörter: session.pool.length };
      });
      assert.deepEqual(r, { liste: [true, true, false], n: '2', stufen: true, runde: 'mix', wörter: 10 });
      assert.deepEqual(page.fehler, []);
      await ctx.close();
    }],
    ['Handy 320 bis Tablet: kein seitliches Scrollen, nichts ragt aus der Karte, kein Wort getrennt', async () => {
      for (const [w, h] of [[320, 568], [390, 844], [820, 1180]]) {
        const { ctx, page } = await fresh({ w, h });
        const r = await page.evaluate(() => {
          const schlecht = [];
          const pruefe = was => {
            if (document.documentElement.scrollWidth > innerWidth) schlecht.push(was + ' scrollt seitlich');
            const K = document.querySelector('.flashcard, .kr-frei-karte').getBoundingClientRect();
            document.querySelectorAll('.flashcard *, .kr-frei-karte *').forEach(e => { const x = e.getBoundingClientRect(); if (x.width && (x.right > K.right + 1 || x.left < K.left - 1)) schlecht.push(was + ' ' + e.className); });
          };
          const lang = f => allTrainingWords().filter(f).sort((a, b) => Math.max(...b.target.split(' ').map(t => t.length)) - Math.max(...a.target.split(' ').map(t => t.length))).slice(0, 5);
          start(lang(krSatz), 'satz'); pruefe('satz');
          start(lang(x => krWoerter('buchstaben', [x]).length), 'buchstaben');
          for (let i = 0; i < 5; i++) { pruefe('buchstaben ' + session.words[session.index].target); weiter(); }
          pruefe('buchstaben 2');
          start(lang(x => krWoerter('zeichnen', [x]).length), 'zeichnen');
          for (let i = 0; i < 5; i++) { pruefe('zeichnen ' + session.words[session.index].target); weiter(); }
          pruefe('zeichnen 2');
          start(lang(krGlatt), 'abfragen'); pruefe('abfragen');
          start(lang(x => krWoerter('hoeren', [x]).length), 'hoeren'); pruefe('hoeren');
          tippe('x'); pruefe('hoeren Bedeutung');
          return schlecht;
        });
        assert.deepEqual(r, [], w + ' px');
        await ctx.close();
      }
    }],
    ['Etappen, Wochenziel und Plan auf der Startseite; „Nein danke“ fragt nicht wieder', async () => {
      const { ctx, page } = await fresh();
      const r = await page.evaluate(() => {
        const P = activeProfile();
        recommendedLesson().words.slice(0, 14).forEach((x, i) => (records[x.id] = { step: i < 9 ? 3 : 2, due: nowDate(), lastDay: '2026-01-01' }));
        for (const d of [0, -1]) P.history[afterDays(d)] = { attempts: 1, correct: 1, self: 0, checked: 1, ids: ['a'] };
        nav('start');
        const e = document.querySelector('.etappe').textContent, w = document.querySelector('.streak.woche').textContent;
        document.querySelector('[data-plan="nein"]').click();
        const weg = !document.querySelector('.plan');
        localStorage.removeItem('daje-plan-v1');
        nav('start');
        document.querySelector('[data-plan="wann"]').click();
        document.querySelector('[data-plan="sonst"]').click();
        P.weekGoal = 3;
        return { e: /Noch 1 Wort bis zur nächsten Etappe/.test(e), w: /von 4 Tagen/.test(w), weg, plan: !!document.querySelector('.plan-zeile'), kopie: wochenZiel() };
      });
      assert.deepEqual(r, { e: true, w: true, weg: true, plan: true, kopie: 3 });
      assert.deepEqual(page.fehler, []);
      await ctx.close();
    }],
    ['Untere Leiste am Handy: nach dem Hereingleiten bündig mit dem Bildschirm, nichts ragt hinaus', async () => {
      for (const w of [320, 390]) {
        const { ctx, page } = await fresh({ w });
        await page.evaluate(() => openListening('g-ecco1-articolo-indeterminativo-l2'));
        await page.waitForTimeout(1200);
        const r = await page.evaluate(() => {
          const b = document.querySelector('#listening-form > .checkbar').getBoundingClientRect();
          return [Math.round(b.left), Math.round(innerWidth - b.right), [...document.querySelectorAll('.checkbar .ex-wz')].some(x => x.getClientRects().length && x.getBoundingClientRect().left < 0)];
        });
        assert.deepEqual(r, [0, 0, false], w + ' px');
        await ctx.close();
      }
    }],
    ['Quellenverzeichnis unter Hilfe: vollständig, mit Lehrplan, jede Quelle mit Kernaussage, Nutzen, Fundstelle und Link', async () => {
      const { ctx, page } = await fresh();
      const r = await page.evaluate(() => {
        nav('hilfe');
        document.querySelector('[data-tip-view="quellen"]').click();
        const q = [...document.querySelectorAll('.qv-q')];
        return { n: q.length, daten: dajeQuellen.gruppen.reduce((a, g) => a + g.q.length, 0), plan: document.querySelectorAll('.qv-gruppe')[0].textContent.includes('LehrplanPLUS'), luecke: q.filter(x => [...x.querySelectorAll('dd')].some(d => d.textContent.trim().length < 8) || !/^https:/.test(x.querySelector('a').href)).map(x => x.id), breit: document.documentElement.scrollWidth <= innerWidth };
      });
      assert.ok(r.n >= 80 && r.n === r.daten, JSON.stringify(r));
      assert.deepEqual([r.plan, r.luecke, r.breit], [true, [], true]);
      await ctx.close();
    }]
  ];
  await Promise.all([0, 1, 2].map(async k => { for (let i = k; i < alle.length; i += 3) await step(...alle[i]); }));
  await browser.close();
  srv.close();
  console.log(fehler ? `\n${fehler} Schritte fehlgeschlagen` : '\nAlle Schritte bestanden');
  process.exit(fehler ? 1 : 0);
})();
