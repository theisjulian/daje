/* Browsertest der Werkzeuge (Werkzeug-Prüfung 12/2026): Trainer, Klassenlink, Mappe, Sicherung, Einstellungen.
 *
 * Start (im Ordner portal):  CHROMIUM_PATH=/opt/pw-browsers/chromium node tests/werkzeuge.e2e.cjs
 * Startet einen eigenen Server auf dist, frische Browserprofile, kein Netz nach außen.
 * Jede Prüfung steht für einen Fehler, der behoben wurde (siehe UEBERGABE-OPUS.md, 7k-werkzeuge).
 */
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const DIST = path.resolve(path.join(__dirname, '..', 'dist'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.md': 'text/markdown; charset=utf-8' };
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
    const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1280, height: 860 }, locale: 'de-DE', reducedMotion: 'reduce', acceptDownloads: true });
    await ctx.route(/supabase\.co|youtube|ytimg|openverse/, r => r.abort());
    if (!opts.guest) await ctx.addInitScript(() => (window.DAJE_E2E = true));
    const page = await ctx.newPage();
    page.on('dialog', d => d.accept());
    page.on('pageerror', e => problems.push('Seitenfehler: ' + e.message));
    page.on('console', m => {
      if (m.type() === 'error' && !/net::ERR|Failed to load resource/.test(m.text())) problems.push('Konsole: ' + m.text());
    });
    await page.goto(base, { waitUntil: 'networkidle' });
    return { ctx, page };
  }
  const active = page => page.evaluate(() => document.activeElement?.dataset?.vb || document.activeElement?.dataset?.nu || document.activeElement?.dataset?.action || document.activeElement?.id || document.activeElement?.tagName);

  const { page: p } = await fresh();

  await step('Verben: Eingabetaste prüft, zweite Eingabetaste führt weiter; Apostroph statt Akzent zählt', async () => {
    await p.evaluate(() => {
      VB_STATE.mode = 'quiz';
      nav('verben');
    });
    await p.click('[data-vb="quiz-start"]');
    // erste Aufgabe: richtige Form mit Apostroph statt Akzent, falls die Form auf Akzent endet; sonst groß geschrieben
    const f = await p.evaluate(() => VB_STATE.quiz.items[0].forms[0]);
    const typed = /[àèéìòù]$/.test(f) ? f.normalize('NFD').replace(/[\u0300-\u036f]$/, '') + "'" : f.toUpperCase() + '.';
    await p.fill('#vb-q', typed);
    await p.keyboard.press('Enter');
    assert.equal(await p.evaluate(() => VB_STATE.quiz.good), 1, 'richtige Form nicht gewertet: ' + typed);
    assert.equal(await active(p), 'quiz-next');
    await p.keyboard.press('Enter');
    assert.equal(await p.evaluate(() => VB_STATE.quiz.i), 1);
    assert.equal(await active(p), 'vb-q');
  });

  await step('Verben: „Fehler wiederholen“ übt genau die falschen Aufgaben', async () => {
    const n = await p.evaluate(() => VB_STATE.quiz.total);
    for (let i = 1; i < n; i++) {
      await p.fill('#vb-q', i % 2 ? 'sbagliato' : await p.evaluate(() => VB_STATE.quiz.items[VB_STATE.quiz.i].forms[0]));
      await p.keyboard.press('Enter');
      await p.keyboard.press('Enter');
    }
    const wrong = await p.evaluate(() => VB_STATE.quiz.missed.map(c => c.verb.inf + c.p + c.tense).sort());
    assert.ok(wrong.length >= 1);
    assert.match(await p.textContent('[data-vb="quiz-retry"]'), new RegExp('Fehler wiederholen \\(' + wrong.length + '\\)'));
    await p.click('[data-vb="quiz-retry"]');
    assert.deepEqual(await p.evaluate(() => VB_STATE.quiz.items.map(c => c.verb.inf + c.p + c.tense).sort()), wrong);
    // Akzent-Hinweis im Satzmodus ändert nichts; Tabelle: nach dem Prüfen steht der Fokus auf „Nächstes Verb“
    await p.click('[data-vb="mode"][data-v="table"]');
    await p.fill('[data-vb-in="5"]', 'x');
    await p.focus('[data-vb-in="5"]');
    await p.keyboard.press('Enter');
    assert.equal(await active(p), 'next');
  });

  await step(`Zahlen: Eingabetaste führt weiter, „ventitre'“ zählt, Fehler wiederholen`, async () => {
    await p.evaluate(() => {
      NU_STATE.mode = 'num';
      NU_STATE.level = 'mittel';
      nav('zahlen');
    });
    await p.click('[data-nu="start"]');
    for (let i = 0; i < 10; i++) {
      const a = await p.evaluate(() => NU_STATE.quiz.items[NU_STATE.quiz.i].answers[0]);
      await p.fill('#nu-in', i === 0 ? 'falsch' : a.replace(/é$/, "e'"));
      await p.keyboard.press('Enter');
      assert.equal(await active(p), 'next');
      await p.keyboard.press('Enter');
    }
    assert.equal(await p.evaluate(() => NU_STATE.quiz.good), 9);
    await p.click('[data-nu="retry"]');
    assert.equal(await p.evaluate(() => NU_STATE.quiz.items.length), 1);
  });

  await step('Wortschatz schreiben: Fokus im Feld, Eingabetaste weiter, Runde übersteht Neuladen samt Entwurf', async () => {
    await p.evaluate(() => {
      config.mode = 'write';
      config.direction = 'de-it';
      nav('lernen');
    });
    await p.click('[data-action="start"]');
    assert.equal(await active(p), 'answer');
    const t = await p.evaluate(() => session.words[0].target);
    await p.fill('#answer', t);
    await p.keyboard.press('Enter');
    assert.equal(await active(p), 'next');
    await p.keyboard.press('Enter');
    await p.fill('#answer', 'bozza');
    const before = await p.evaluate(() => ({ i: session.index, g: session.good, w: session.words.map(w => w.id).join() }));
    await p.reload({ waitUntil: 'networkidle' });
    const after = await p.evaluate(() => session && { i: session.index, g: session.good, w: session.words.map(w => w.id).join() });
    assert.deepEqual(after, before);
    assert.equal(await p.inputValue('#answer'), 'bozza');
    // Runde verlassen: kein Wiederherstellen mehr
    await p.click('[data-action="end"]');
    await p.reload({ waitUntil: 'networkidle' });
    assert.equal(await p.evaluate(() => !!session), false);
  });

  await step('Wortschatz: Akzent als Apostroph zählt und zeigt die Schreibung mit Akzent', async () => {
    const ok = await p.evaluate(() => {
      const w = allTrainingWords().find(x => /[àèìòù]$/.test(x.target) && !/\s/.test(x.target));
      if (!w) return 'kein Wort';
      config.direction = 'de-it';
      start([w], 'write');
      document.getElementById('answer').value = w.target.normalize('NFD').replace(/[\u0300-\u036f]$/, '') + '’';
      checkAnswer();
      return session.correct && /Mit Akzent/.test(document.querySelector('.feedback').textContent) ? 'ok' : document.querySelector('.feedback').textContent;
    });
    assert.equal(ok, 'ok');
  });

  await step('Einstellungen in einer Übung: Tagesziel ändern lässt die Übung offen', async () => {
    await p.goto(base + '?hoeren=g-daje-202-005', { waitUntil: 'networkidle' });
    await p.evaluate(() => openSettings());
    await p.click('#look-dialog [data-set-goal="20"]');
    await p.waitForTimeout(100);
    assert.equal(await p.evaluate(() => view + ':' + !!document.getElementById('listening-form')), 'hoeruebung:true');
    await p.keyboard.press('Escape');
  });

  await step(`Übung: „E'“ und „perche’“ gelten in Lücken als è und perché`, async () => {
    const r = await p.evaluate(() => [
      TheisContent.assessAnswer({ type: 'gap_fill', gaps: [{ id: 'a', acceptedAnswers: ['è'] }] }, JSON.stringify({ a: "E'" })),
      TheisContent.assessAnswer({ type: 'short_answer', acceptedAnswers: ['perché'] }, 'perche’'),
      TheisContent.assessAnswer({ type: 'gap_fill', gaps: [{ id: 'a', acceptedAnswers: ["po'"] }] }, JSON.stringify({ a: 'pò' }))
    ]);
    assert.deepEqual(r, [true, true, false]);
  });

  await step('Unterrichtsmappe: Pfeile überspringen gelöschte Übungen, Fokus bleibt am Eintrag', async () => {
    await p.evaluate(() => {
      wsDraft = { title: '', rule: true, sheets: [['g-daje-202-005', 'gibt-es-nicht-mehr', 'g-ecco1-articolo-indeterminativo-l2']] };
      setPortalAudience('teach');
      wsComposer();
    });
    assert.match(await p.textContent('.ws-sum'), /^2 Übungen/);
    await p.focus('[data-ws-move="g-daje-202-005"][data-dir="1"]');
    await p.keyboard.press('Enter');
    const order = await p.evaluate(() => wsDraft.sheets[0].filter(id => findTask(id)));
    assert.deepEqual(order, ['g-ecco1-articolo-indeterminativo-l2', 'g-daje-202-005']);
    assert.equal(await p.evaluate(() => document.activeElement?.dataset.wsMove), 'g-daje-202-005');
    await p.evaluate(() => {
      document.getElementById('ws-dialog').close();
      setPortalAudience('learn');
    });
  });

  await step('Sicherung: zweimal importieren, Name wächst nicht und die neue Sicherung bleibt gültig', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'daje-sicherung-'));
    let file = '';
    for (let round = 0; round < 3; round++) {
      await p.evaluate(() => nav('fortschritt'));
      const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-extra="export"]')]);
      file = path.join(tmp, 'sicherung-' + round + '.json');
      await dl.saveAs(file);
      await p.setInputFiles('#progress-import', file);
      await p.waitForFunction(r => activeProfile().name.endsWith('importiert') && profileState.profiles.length === r + 2, round);
    }
    const name = await p.evaluate(() => activeProfile().name);
    assert.equal(name, 'Mein Lernprofil · importiert');
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  // Lernende ohne Konto mit einem Link der Lehrkraft: Neuladen mitten in der Übung bleibt in der Übung
  await step('Zurück führt an die vorige Scrollposition, neue Ansicht beginnt oben', async () => {
    const z = await fresh({ viewport: { width: 1280, height: 700 } });
    await z.page.evaluate(() => nav('grammatik'));
    await z.page.waitForTimeout(100);
    await z.page.evaluate(() => window.scrollTo(0, 900));
    await z.page.waitForTimeout(120);
    const y0 = await z.page.evaluate(() => scrollY);
    assert.ok(y0 > 500, 'Grammatik zu kurz zum Scrollen: ' + y0);
    await z.page.evaluate(() => nav('verben'));
    await z.page.waitForTimeout(120);
    assert.equal(await z.page.evaluate(() => scrollY), 0);
    await z.page.goBack();
    await z.page.waitForTimeout(250);
    assert.equal(await z.page.evaluate(() => view), 'grammatik');
    assert.ok(Math.abs((await z.page.evaluate(() => scrollY)) - y0) < 4, 'nicht an der vorigen Stelle');
    await z.ctx.close();
  });

  /* Textgröße „groß“ und Beamer-Ansicht vergrößern #main mit CSS zoom (Design-Runde 4). Ziehen muss trotzdem
     treffen: Schatten unter dem Zeiger, Einfügen an der Stelle, über der losgelassen wird. */
  async function zoomDrag(page, label) {
    const id = await page.evaluate(() => contentList('grammar').find(x => x.questions.length === 1 && x.questions[0].type === 'ordering' && x.questions[0].items.length >= 4).id);
    await page.evaluate(i => openListening(i), id);
    await page.waitForTimeout(150);
    const list = page.locator('#listening-form ol.ord-list[data-ix-order]').first();
    if (!(await list.count())) throw new Error(label + ': keine Ordnen-Liste');
    await list.locator('[data-ix-item]').nth(1).evaluate(e => e.scrollIntoView({ block: 'center' }));
    const before = await list.evaluate(e => [...e.querySelectorAll('[data-ix-item]')].map(x => x.dataset.ixItem));
    const items = list.locator('[data-ix-item]');
    const a = await items.nth(0).boundingBox();
    const t = await items.nth(1).boundingBox();
    const start = { x: a.x + a.width / 2, y: a.y + a.height / 2 };
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    const end = { x: t.x + t.width / 2, y: t.y + t.height * 0.8 };
    for (let k = 1; k <= 12; k++) await page.mouse.move(start.x + ((end.x - start.x) * k) / 12, start.y + ((end.y - start.y) * k) / 12);
    // Schatten liegt unter dem Zeiger (gleiche Lage wie das gegriffene Element)
    const g = await page.evaluate(() => { const r = (window.__origRect || Element.prototype.getBoundingClientRect).call(document.querySelector('.ix-ghost')); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width }; });
    assert.ok(end.x > g.l && end.x < g.r && end.y > g.t - 4 && end.y < g.b + 4, label + ': Schatten nicht unter dem Zeiger ' + JSON.stringify({ end, g }));
    assert.ok(Math.abs(g.w - a.width) < a.width * 0.08, label + ': Schatten hat andere Breite ' + g.w + ' statt ' + a.width);
    await page.mouse.up();
    await page.waitForTimeout(80);
    const after = await list.evaluate(e => [...e.querySelectorAll('[data-ix-item]')].map(x => x.dataset.ixItem));
    assert.deepEqual(after.slice(0, 3), [before[1], before[0], before[2]], label + ': falsch eingefügt ' + before.join(',') + ' → ' + after.join(','));
  }
  {
    const z = await fresh({ viewport: { width: 1280, height: 860 } });
    await step('Ziehen bei Textgröße „groß“ (zoom auf #main): Schatten unter dem Zeiger, richtig eingefügt', async () => {
      await z.page.evaluate(() => (document.documentElement.dataset.textsize = 'sehrgross'));
      assert.equal(await z.page.evaluate(() => getComputedStyle(document.getElementById('main')).zoom), '1.25');
      await zoomDrag(z.page, 'Textgröße');
    });
    await step('Ziehen in der Beamer-Ansicht (größte Stufe, zusammen mit Textgröße): Schatten und Einfügen stimmen', async () => {
      await z.page.evaluate(() => { save('daje-lehrkraft-ok', true); setPortalAudience('teach'); refreshAudience(); nav('grammatik'); });
      await z.page.evaluate(() => document.getElementById('beamer-open').click());
      await z.page.click('[data-beamer="plus"]');
      // Beamer-Stufe gilt auch bei gewählter Textgröße
      assert.equal(await z.page.evaluate(() => getComputedStyle(document.getElementById('main')).zoom), '1.65');
      await zoomDrag(z.page, 'Beamer');
    });
    await step('Ziehen wie im älteren WebKit (getBoundingClientRect geteilt durch zoom, nachgebildet): Schatten und Einfügen stimmen', async () => {
      const w = await fresh({ viewport: { width: 1280, height: 860 } });
      await w.page.evaluate(() => {
        const orig = (window.__origRect = Element.prototype.getBoundingClientRect);
        Element.prototype.getBoundingClientRect = function () {
          const r = orig.call(this);
          let z = 1;
          for (let n = this; n && n.nodeType === 1; n = n.parentElement) z *= parseFloat(getComputedStyle(n).zoom) || 1;
          return z === 1 ? r : new DOMRect(r.x / z, r.y / z, r.width / z, r.height / z);
        };
        document.documentElement.dataset.textsize = 'sehrgross';
      });
      await zoomDrag(w.page, 'WebKit');
      assert.equal(await w.page.evaluate(() => dajeZoom.isLegacy()), true);
      await w.ctx.close();
    });
    await z.ctx.close();
  }

  const g = await fresh({ guest: true, viewport: { width: 390, height: 844 } });
  await step('Klassenlink ohne Konto: Neuladen in einer Übung zeigt die Übung, nicht die Willkommensseite', async () => {
    const id = await g.page.evaluate(() => contentList('grammar')[40].id);
    const code = await g.page.evaluate(i => hwEncode({ t: 'Stunde', i: ['g:' + i] }), id);
    await g.page.goto(base + '?aufgabe=' + code, { waitUntil: 'networkidle' });
    await g.page.click('main [data-lesson]');
    await g.page.reload({ waitUntil: 'networkidle' });
    assert.equal(await g.page.evaluate(() => view + ':' + openedListening), 'hoeruebung:' + id);
    assert.equal(await g.page.evaluate(() => document.documentElement.classList.contains('is-gated') && !!document.querySelector('.gate')), false);
  });
  await step('Klassensitzung ohne Konto: Neuladen in einer Übung (Sitzung auf dem Gerät gespeichert)', async () => {
    const id = await g.page.evaluate(() => contentList('grammar')[41].id);
    await g.page.evaluate(i => {
      localStorage.setItem('daje-klasse-v1', JSON.stringify({ sessions: { abc123: { participant: 'p1', secret: 's1', name: 'Anna', title: 'Stunde', items: ['g:' + i], language: 'it', reported: {} } } }));
      sessionStorage.setItem('daje-kontext-v1', JSON.stringify({ k: 'abc123' }));
    }, id);
    await g.page.goto(base + '?hoeren=' + id, { waitUntil: 'networkidle' });
    assert.equal(await g.page.evaluate(() => view + ':' + (klCur && klCur.code)), 'hoeruebung:abc123');
  });

  // Lernfluss (7k-Lernfluss): „Weitermachen“ kennt Wortschatz-Runden; Lernjahr 5 und 6 sind ein Reiter
  const w = await fresh({ viewport: { width: 390, height: 844 } });
  await step('Weitermachen: offene Wortschatz-Runde fortsetzen, danach dieselbe Lektion als neue Runde', async () => {
    const q = w.page;
    await q.evaluate(() => nav('vokabeln'));
    await q.click('[data-ws="open"][data-vol="2"]');
    const unit = await q.getAttribute('[data-ws="unit"]', 'data-unit');
    await q.click('[data-ws="unit"]');
    await q.click('[data-training-mode="cards"]');
    await q.click('[data-action="flip"]');
    await q.click('[data-rate="yes"]');
    await q.evaluate(() => nav('start'));
    const card = await q.textContent('.resume');
    assert.match(card, /Weitermachen · Wortschatz · Karten/);
    assert.ok(card.includes('Lektion ' + unit), card);
    assert.match(card, /Karte 2 von \d+/);
    await q.click('.resume .button.primary');
    assert.equal(await q.evaluate(() => session && session.index), 1);
    // Schließen führt zurück ins Buch, nicht auf „Heute üben“
    await q.click('[data-action="end"]');
    assert.equal(await q.evaluate(() => view + '|' + wsBook.get()), 'vokabeln|tb:Corso daje:2');
    await q.evaluate(() => nav('start'));
    assert.match(await q.textContent('.resume .button.primary'), /^Weitermachen$/);
    await q.click('.resume .button.primary');
    const s = await q.evaluate(() => session && { mode: session.mode, label: session.meta.label, n: session.pool.length });
    assert.equal(s.mode, 'cards');
    assert.equal(s.label, 'Lektion ' + unit);
    assert.ok(s.n > 20);
    // Grammatik danach geöffnet: die neueste Aktivität gewinnt
    await q.click('[data-action="end"]');
    await q.evaluate(() => openListening(grTopics().find(t => t.band === 2).items[0].id));
    await q.evaluate(() => nav('start'));
    assert.match(await q.textContent('.resume .eyebrow'), /Weitermachen · Grammatik/);
  });
  // Gemischt (7k-gemischt): Übungsarten im Wechsel, Bewertung, Neuladen, Rundenende, „Weitermachen“
  await step('Gemischt: Runde mit mehreren Übungsarten, Bewertung, Neuladen, Ergebnis und „Weitermachen“', async () => {
    const g = await fresh({ viewport: { width: 390, height: 844 } });
    const q = g.page;
    await q.evaluate(() => nav('vokabeln'));
    await q.click('[data-ws="open"][data-vol="1"]');
    const unit = await q.getAttribute('[data-ws="unit"]', 'data-unit');
    await q.click('[data-ws="unit"]');
    // einige Wörter der Lektion als bekannt markieren: dann kommen Erkennen, Karten und Schreiben vor
    await q.evaluate(() => {
      const d = document.getElementById('ws-train-dialog');
      wsWordsFor(d._secs.map(z => z.key), true).forEach((w, i) => {
        if (i % 3 === 1) records[w.id] = { step: 0, difficult: false, due: '2000-01-01', lastDay: '2000-01-01', method: 'self', attempts: 1 };
        if (i % 3 === 2) records[w.id] = { step: 2, difficult: false, due: '2000-01-01', lastDay: '2000-01-01', method: 'checked', attempts: 2 };
      });
      persistProfiles();
      config.count = 10;
    });
    await q.click('[data-training-mode="mix"]');
    const plan = await q.evaluate(() => ({ mode: session.mode, kinds: session.kinds, n: session.words.length }));
    assert.equal(plan.mode, 'mix');
    assert.equal(plan.kinds.length, plan.n);
    assert.ok(new Set(plan.kinds).size >= 2, plan.kinds.join());
    // erste Karte: Etikett nennt die Übungsart, Zähler „1 / 10“
    const kindLabel = { cards: 'Karten', write: 'Schreiben', choice: 'Auswählen', match: 'Zuordnen' };
    assert.equal(await q.textContent('.mix-kind b'), kindLabel[plan.kinds[0]]);
    assert.equal((await q.textContent('.session-count')).trim(), '1 / ' + plan.n);
    const seen = new Set();
    const solve = async () => {
      const k = await q.evaluate(() => sessionKind(session));
      seen.add(k);
      assert.equal(await q.textContent('.mix-kind b'), kindLabel[k]);
      if (k === 'match') {
        await q.evaluate(() => {
          for (const w of session.match.words) {
            document.querySelector(`.match-tile[data-match-side=left][data-match-id="${w.id}"]`).click();
            document.querySelector(`.match-tile[data-match-side=right][data-match-id="${w.id}"]`).click();
          }
        });
        await q.click('[data-extra="match-next"]');
      } else if (k === 'choice') {
        const right = await q.evaluate(() => session.words[session.index].id);
        await q.click(`[data-mix-pick="${right}"]`);
        assert.equal(await active(q), 'next');
        await q.keyboard.press('Enter');
      } else if (k === 'cards') {
        await q.click('[data-action="flip"]');
        await q.click('[data-rate="yes"]');
      } else {
        const t = await q.evaluate(() => (config.direction === 'de-it' ? session.words[session.index].target : session.words[session.index].translations[0]));
        await q.fill('#answer', t);
        await q.keyboard.press('Enter');
        assert.equal(await active(q), 'next');
        await q.keyboard.press('Enter');
      }
    };
    await solve();
    const after1 = await q.evaluate(() => ({ i: session.index, good: session.good, day: activeProfile().history[nowDate()]?.ids.length || 0 }));
    assert.ok(after1.i >= 1 && after1.good === after1.i, JSON.stringify(after1));
    assert.ok(after1.day >= 1, 'Tagesziel zählt nicht');
    // Neuladen setzt die Runde an derselben Stelle mit denselben Übungsarten fort
    await q.reload({ waitUntil: 'networkidle' });
    const reloaded = await q.evaluate(() => session && { mode: session.mode, i: session.index, kinds: session.kinds, good: session.good });
    assert.deepEqual(reloaded, { mode: 'mix', i: after1.i, kinds: plan.kinds, good: after1.good });
    // Startseite: offene Runde unter „Weitermachen“ mit Übungsart, dort fortsetzen
    await q.evaluate(() => nav('start'));
    assert.match(await q.textContent('.resume'), /Weitermachen · Wortschatz · Gemischt/);
    await q.click('.resume .button.primary');
    const back = await q.evaluate(() => ({ mode: session.mode, i: session.index, kinds: session.kinds, good: session.good }));
    assert.deepEqual(back, { mode: 'mix', i: after1.i, kinds: plan.kinds, good: after1.good });
    let guard = 0;
    while (await q.evaluate(() => !document.querySelector('.round-result')) && guard++ < 30) await solve();
    assert.ok(seen.size >= 2, [...seen].join());
    assert.equal(await q.getAttribute('.round-result .erg-medal', 'aria-label'), plan.n + ' von ' + plan.n + ' richtig');
    assert.ok(await q.isVisible('.mix-summary'));
    // „Weitermachen“ nennt Lektion und Übungsart und startet wieder gemischt
    await q.click('[data-action="leave"]');
    await q.evaluate(() => nav('start'));
    const card = await q.textContent('.resume');
    assert.match(card, /Weitermachen · Wortschatz · Gemischt/);
    assert.ok(card.includes('Lektion ' + unit), card);
    await q.click('.resume .button.primary');
    assert.equal(await q.evaluate(() => session.mode + ':' + session.kinds.length), 'mix:' + plan.n);
    await g.ctx.close();
  });
  await step('Gemischt: „Fehler wiederholen“ übt genau die falsch ausgewählten Wörter, Zifferntasten wählen aus', async () => {
    const g = await fresh();
    const q = g.page;
    await q.evaluate(() => {
      config.count = 5;
      const ws = WORDS.filter(w => w.group === '1a').slice(0, 5);
      start(ws, 'mix');
    });
    const plan = await q.evaluate(() => session.kinds);
    assert.ok(plan.includes('choice'), plan.join());
    const wrong = [];
    while (await q.evaluate(() => !document.querySelector('.round-result'))) {
      const k = await q.evaluate(() => sessionKind(session));
      if (k === 'choice') {
        // Taste der ersten falschen Bedeutung
        const { idx, id } = await q.evaluate(() => {
          const ids = [...document.querySelectorAll('.vb-opts [data-mix-pick]')].map(b => b.dataset.mixPick);
          const id = session.words[session.index].id;
          return { idx: ids.findIndex(x => x !== id) + 1, id };
        });
        await q.keyboard.press(String(idx));
        wrong.push(id);
        assert.equal(await q.evaluate(() => records[session.words[session.index].id].difficult), true);
        await q.keyboard.press('Enter');
      } else if (k === 'cards') {
        await q.click('[data-action="flip"]');
        await q.click('[data-rate="yes"]');
      } else {
        await q.click('[data-action="reveal"]');
        wrong.push(await q.evaluate(() => session.words[session.index].id));
        await q.click('[data-action="next"]');
      }
    }
    await q.click('[data-action="retry"]');
    const again = await q.evaluate(() => ({ mode: session.mode, ids: session.words.map(w => w.id).sort() }));
    assert.equal(again.mode, 'mix');
    assert.deepEqual(again.ids, wrong.sort());
    await g.ctx.close();
  });
  await step('Lernjahr 5/6: ein Reiter „5./6. Lernjahr · Klasse 12/13“, gespeichertes Lernjahr 6 wird übernommen', async () => {
    const q = w.page;
    await q.evaluate(() => localStorage.setItem('daje-grammatik-v1', JSON.stringify({ band: 6, level: 'alle' })));
    await q.goto(base + '?seite=grammatik', { waitUntil: 'networkidle' });
    assert.equal(await q.evaluate(() => GR_STATE.band), 5);
    const tabs = await q.$$eval('[data-gr-band]', bs => bs.map(b => b.textContent.trim()));
    assert.ok(!tabs.some(t => /^6\. Lernjahr/.test(t)), tabs.join());
    assert.ok(tabs.includes('5./6. LernjahrKlasse 12/13'), tabs.join());
    const titles = await q.$$eval('.gr-topic b', bs => bs.map(b => b.textContent));
    assert.equal(new Set(titles).size, titles.length, 'doppelte Themen');
    // Zwilling: Themenseite schaltet zwischen Klasse 12 und 13, IDs bleiben
    await q.click('.gr-topic');
    assert.equal(await q.evaluate(() => GR_STATE.topic), 'it12-grammatica');
    await q.click('.gr-twin [aria-selected="false"]');
    assert.equal(await q.evaluate(() => GR_STATE.topic), 'it13-grammatica');
    // Startseite: „Als Nächstes in der Grammatik“ nennt Themen aus Klasse 12/13
    await q.evaluate(() => nav('start'));
    const next = await q.evaluate(() => nextGrammar(3).map(x => grYear(grTopics().find(t => t.id === x.grammar.topic).band)));
    assert.ok(next.length && next.every(b => b === 5), String(next));
  });
  await step('Erster Besuch: Klasse wählen stellt Grammatik, Verben und Neu würfeln ein und verschwindet', async () => {
    const f = await fresh();
    await f.page.click('[data-jahrgang="13"]');
    assert.deepEqual(await f.page.evaluate(() => [GR_STATE.band, VB_STATE.band, WF.band, !!document.querySelector('.jg-wahl')]), [5, 3, 3, false]);
    await f.ctx.close();
  });

  await step('Startseite (wiederkehrend): Tagesziel nur einmal genannt, eine Hauptaktion „Weitermachen“', async () => {
    const f = await fresh({ viewport: { width: 393, height: 852 } });
    const q = f.page;
    await q.evaluate(() => {
      allTrainingWords().slice(0, 3).forEach(w => rateWord(w, true, 'checked'));
      openListening('g-ecco1-artikel-sg-l1');
      nav('start');
    });
    const t = await q.evaluate(() => document.getElementById('main').innerText);
    assert.equal((t.match(/von 10\s+Wörtern/g) || []).length, 1, 'Tagesziel doppelt: ' + t.slice(0, 300));
    assert.ok(!/Wörtern heute geübt/.test(t), 'Satz zum Tagesziel neben dem Ring');
    assert.equal(await q.locator('#main .resume .button.primary').count(), 1);
    assert.match(await q.textContent('#main .resume .eyebrow'), /Weitermachen · Grammatik/);
    // erster Besuch: kein leerer Ring „0 von 10“
    const g = await fresh({ viewport: { width: 393, height: 852 } });
    assert.equal(await g.page.locator('#main .today-ring').count(), 0);
    assert.equal(await g.page.locator('#main .jg-wahl').count(), 1);
    await f.ctx.close();
    await g.ctx.close();
  });
  await step('Meldung (toast): kleine Kapsel über der Tab-Leiste, verdeckt weder Kopfzeile noch Korrigieren-Leiste', async () => {
    const f = await fresh({ viewport: { width: 393, height: 852 } });
    const q = f.page;
    const box = sel => q.evaluate(s => { const r = document.querySelector(s)?.getBoundingClientRect(); return r && r.height ? { top: r.top, bottom: r.bottom } : null; }, sel);
    await q.evaluate(() => toast('Klasse 9 ist eingestellt.'));
    const t = await box('#toast');
    const head = await box('.topbar');
    const tab = await box('.tabbar');
    assert.ok(t && head && tab, 'Elemente fehlen');
    assert.ok(t.top >= head.bottom, `Meldung über der Kopfzeile: ${t.top} < ${head.bottom}`);
    assert.ok(t.bottom <= tab.top, `Meldung über der Tab-Leiste: ${t.bottom} > ${tab.top}`);
    assert.ok(t.bottom - t.top < 70, 'Meldung zu hoch');
    // in einer Übung: über der Korrigieren-Leiste
    await q.evaluate(() => openListening('g-ecco1-artikel-sg-l1'));
    await q.evaluate(() => toast('Test'));
    const t2 = await box('#toast');
    const bar = await box('#listening-form .checkbar');
    if (bar && bar.top > 426) assert.ok(t2.bottom <= bar.top, `Meldung über der Korrigieren-Leiste: ${t2.bottom} > ${bar.top}`);
    // über einem offenen Fenster sichtbar (oberste Ebene)
    await q.evaluate(() => { openSettings(); toast('Über dem Fenster'); });
    assert.ok(await q.evaluate(() => document.getElementById('toast').matches(':popover-open')), 'Meldung nicht in der obersten Ebene');
    await f.ctx.close();
  });
  await step('Ergebnis überall gleich: Medaille, Lob, „Fehler wiederholen“ (Übung, Wortschatz, Zahlen)', async () => {
    const f = await fresh();
    const q = f.page;
    // Grammatikübung ohne Antworten korrigieren
    await q.evaluate(() => { openListening('g-ecco1-artikel-sg-l1'); document.querySelector('#listening-form .checkbar [type=submit]').click(); });
    assert.match(await q.textContent('.result-banner h2'), /^(Bleib dran|Gut gemacht|Sehr gut|Alles richtig)!$/);
    assert.match(await q.textContent('.result-banner [data-portal="retry-wrong"]'), /^Fehler wiederholen$/);
    // Wortschatz-Runde: alles „Nochmal“
    await q.evaluate(() => { config.count = 5; start(WORDS.filter(w => w.group === '1a').slice(0, 3), 'cards'); });
    for (let i = 0; i < 3; i++) {
      await q.click('[data-action="flip"]');
      await q.click('[data-rate="no"]');
    }
    assert.equal(await q.getAttribute('.round-result .erg-medal', 'aria-label'), '0 von 3 richtig');
    assert.equal(await q.textContent('.round-result h1'), 'Bleib dran!');
    assert.deepEqual(await q.$$eval('.round-result .session-actions .button', bs => bs.map(b => b.textContent)), ['Fehler wiederholen (3)', 'Noch eine Runde', 'Fertig']);
    // Zahlen: zehn Aufgaben richtig
    await q.evaluate(() => nav('zahlen'));
    await q.click('[data-nu="start"]');
    for (let k = 0; k < 10; k++) {
      const it = await q.evaluate(() => NU_STATE.quiz.items[NU_STATE.quiz.i]);
      await q.click(`.vb-opt[data-v="${it.answers[0].replace(/"/g, '\\"')}"]`);
      await q.click('[data-nu="next"]');
    }
    assert.equal(await q.textContent('.nu-card.erg h2'), 'Alles richtig!');
    assert.ok(await q.locator('.nu-card.erg .erg-medal.is-perfect').count());
    await f.ctx.close();
  });

  await step('Für heute üben startet „Gemischt“, auch mit nur 1–3 fälligen Wörtern; Weitermachen nennt „Gemischt“', async () => {
    for (const n of [1, 2, 3]) {
      const f = await fresh();
      const q = f.page;
      await q.evaluate(n => {
        const ws = WORDS.filter(w => w.group === '1a').slice(0, n);
        ws.forEach(w => rateWord(w, true, 'checked'));
        ws.forEach(w => (records[w.id].due = '2000-01-01'));
        persistProfiles();
        nav('vokabeln');
      }, n);
      await q.click('[data-extra="recommend"]');
      assert.deepEqual(await q.evaluate(() => [session.mode, session.words.length]), ['mix', n]);
      let guard = 0;
      while (await q.evaluate(() => !document.querySelector('.round-result')) && guard++ < 40) {
        await q.evaluate(() => {
          const k = sessionKind(session);
          const w = session.words[session.index];
          if (k === 'cards') {
            document.querySelector('[data-action="flip"]')?.click();
            document.querySelector('[data-rate="yes"]')?.click();
          } else if (k === 'choice') {
            document.querySelector(`[data-mix-pick="${w.id}"]`)?.click();
            document.querySelector('[data-action="next"]')?.click();
          } else if (k === 'write') {
            const a = document.getElementById('answer');
            if (a && !a.readOnly) {
              a.value = w.target;
              a.form.requestSubmit();
            } else document.querySelector('[data-action="next"]')?.click();
          } else if (session.match) {
            const m = session.match;
            const id = m.words.map(x => x.id).find(i => !m.solved.includes(i));
            if (id) {
              document.querySelector(`[data-match-side="left"][data-match-id="${id}"]`)?.click();
              document.querySelector(`[data-match-side="right"][data-match-id="${id}"]`)?.click();
            } else document.querySelector('[data-extra="match-next"]')?.click();
          }
        });
      }
      assert.ok(guard < 40, 'Runde endet nicht (' + n + ' Wörter)');
      await q.click('[data-action="leave"]');
      await q.evaluate(() => nav('start'));
      assert.match(await q.textContent('.resume .eyebrow'), /Weitermachen · Wortschatz · Gemischt/);
      await f.ctx.close();
    }
  });

  // Build 8 (7k-b8-gestaltung): Ortstitel, Schließen, Mehr-Blatt, Zuordnen immersiv, iPad hoch, Rechtliches einmal, Heft, Beamer
  {
    const t = await fresh({ viewport: { width: 393, height: 852 } });
    const q = t.page;
    await step('Gestaltung: Ortstitel = Name des Bereichs, Kopf auf dem iPhone höchstens 130 px', async () => {
      for (const [v, name] of [['grammatik', 'Grammatik'], ['vokabeln', 'Wortschatz'], ['hoeren', 'Hören'], ['fortschritt', 'Mein Fortschritt']]) {
        await q.evaluate(v => nav(v), v);
        const r = await q.evaluate(() => { const h = document.querySelector('.place-head'); return { t: h.querySelector('h1').textContent.trim(), hgt: h.getBoundingClientRect().height, eb: !!h.querySelector('.eyebrow') }; });
        assert.equal(r.t, name);
        assert.ok(!r.eb, v + ': Überzeile doppelt');
        assert.ok(r.hgt <= 130, v + ': Kopf ' + r.hgt + ' px');
      }
    });
    await step('Gestaltung: Mehr-Blatt als Liste ohne leere Zelle, oben ×, kein zweites „Schließen“', async () => {
      await q.evaluate(() => nav('start'));
      await q.click('.tabbar [data-sheet="more"]');
      const r = await q.evaluate(() => {
        const d = document.getElementById('more-sheet');
        const rows = [...d.querySelectorAll('.sheet-grid button')].filter(b => b.offsetParent);
        const hs = rows.map(b => Math.round(b.getBoundingClientRect().height));
        const xs = new Set(rows.map(b => Math.round(b.getBoundingClientRect().left)));
        return { closes: d.querySelectorAll('[data-close]').length, x: d.querySelector('.sheet-head [data-close]')?.getAttribute('aria-label'), hs, xs: xs.size };
      });
      assert.equal(r.closes, 1);
      assert.equal(r.x, 'Schließen');
      assert.equal(new Set(r.hs).size, 1, 'Zeilenhöhen ' + r.hs);
      assert.equal(r.xs, 1, 'Zeilen nicht bündig');
      await q.click('#more-sheet [data-close]');
      assert.ok(!(await q.evaluate(() => document.getElementById('more-sheet').open)));
    });
    await step('Gestaltung: Fenster schließen mit rundem × (44 px), Name „Schließen“ bleibt', async () => {
      await q.evaluate(() => { setPortalAudience('teach'); refreshAudience(); showTeaching(contentList('listening')[0].id); });
      const r = await q.evaluate(() => { const b = document.querySelector('#teaching-dialog .dialog-head [data-close]'); const x = b.getBoundingClientRect(); const h2 = parseFloat(getComputedStyle(document.querySelector('#teaching-dialog h2')).fontSize); const h3 = Math.max(...[...document.querySelectorAll('#teaching-dialog h3')].map(e => parseFloat(getComputedStyle(e).fontSize))); const p = Math.min(...[...document.querySelectorAll('#teaching-dialog p, #teaching-dialog .teaching-facts span')].map(e => parseFloat(getComputedStyle(e).fontSize))); return { w: x.width, h: x.height, name: b.textContent.trim(), h2, h3, p }; });
      assert.ok(r.w >= 44 && r.h >= 44 && Math.abs(r.w - r.h) < 1, 'Größe ' + r.w + '×' + r.h);
      assert.equal(r.name, 'Schließen');
      assert.ok(r.h2 > r.h3, 'Fenstertitel ' + r.h2 + ' ≤ Abschnitt ' + r.h3);
      assert.ok(r.p >= 13, 'Text ' + r.p + ' px');
      await q.click('#teaching-dialog [data-close]');
      await q.evaluate(() => { setPortalAudience('learn'); refreshAudience(); });
    });
    await step('Gestaltung: Zuordnen läuft immersiv wie Karten (×, Zähler, ohne Tab-Leiste), falsches Paar an den Feldern markiert', async () => {
      await q.evaluate(() => { nav('lernen'); config.mode = 'match'; document.querySelector('[data-action="start"]').click(); });
      const r = await q.evaluate(() => ({ imm: document.body.classList.contains('in-session'), x: !!document.querySelector('.session-top .close-btn'), tab: getComputedStyle(document.querySelector('.tabbar')).display, end: [...document.querySelectorAll('main .button')].some(b => /Runde beenden/.test(b.textContent)) }));
      assert.ok(r.imm && r.x && !r.end, JSON.stringify(r));
      assert.equal(r.tab, 'none');
      const wrong = await q.evaluate(() => { const m = session.match; const [a, b] = m.words; document.querySelector(`[data-match-side="left"][data-match-id="${a.id}"]`).click(); document.querySelector(`[data-match-side="right"][data-match-id="${b.id}"]`).click(); return document.querySelectorAll('.match-tile.is-wrong').length; });
      assert.equal(wrong, 2);
      await q.click('.session-top .close-btn');
    });
    await step('Gestaltung: Rechtliches und theis-Logo am Computer nur einmal (Fußzeile)', async () => {
      await q.setViewportSize({ width: 1280, height: 860 });
      await q.evaluate(() => nav('start'));
      const n = await q.evaluate(() => [...document.querySelectorAll('.brandmark')].filter(e => e.offsetParent).length);
      assert.equal(n, 1);
    });
    await step('Gestaltung: iPad hochkant – Inhalt höchstens 720 px, Tab-Leiste als Kapsel höchstens 560 px, mittig', async () => {
      await q.setViewportSize({ width: 834, height: 1194 });
      await q.evaluate(() => nav('grammatik'));
      const r = await q.evaluate(() => { const m = document.getElementById('main').getBoundingClientRect(), t = document.querySelector('.tabbar').getBoundingClientRect(); return { mw: m.width, ml: m.left, mr: innerWidth - m.right, tw: t.width, tl: t.left, tr: innerWidth - t.right }; });
      assert.ok(r.mw <= 720 && Math.abs(r.ml - r.mr) < 2, JSON.stringify(r));
      assert.ok(r.tw <= 560 && Math.abs(r.tl - r.tr) < 2, JSON.stringify(r));
    });
    await step('Gestaltung: Heft-Karten ohne Linien, Beamer-Fließtext ≥ 24 px (Stufe 1), Schrift ohne Wirkungsversprechen', async () => {
      await q.setViewportSize({ width: 1440, height: 900 });
      await q.evaluate(() => { document.documentElement.dataset.skin = 'heft'; openListening('g-ecco1-artikel-sg-l1'); });
      const img = await q.evaluate(() => getComputedStyle(document.querySelector('.listen-sources, .tool-card')).backgroundImage);
      assert.equal(img, 'none');
      await q.evaluate(() => { document.documentElement.dataset.skin = 'daje'; document.getElementById('beamer-open').click(); });
      const px = await q.evaluate(() => { const e = document.querySelector('.rule-card p'); return parseFloat(getComputedStyle(e).fontSize) * parseFloat(getComputedStyle(document.getElementById('main')).zoom || 1); });
      assert.ok(px >= 24, 'Beamer-Text ' + px + ' px');
      await q.evaluate(() => document.querySelector('[data-beamer="end"]')?.click());
      assert.ok(!(await q.evaluate(() => fontList.some(f => /leicht lesbar/.test(f[1])))));
    });
    await t.ctx.close();
  }

  await browser.close();
  server.close();
  if (problems.length) {
    results.push(['FAIL', 'Fehler auf der Seite']);
    console.log('FAIL Fehler auf der Seite\n     ' + [...new Set(problems)].slice(0, 8).join('\n     '));
  }
  const ok = results.filter(r => r[0] === 'ok').length;
  console.log(`\n${ok} von ${results.length} Prüfungen bestanden`);
  process.exit(ok === results.length ? 0 : 1);
})();
