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
  if (process.env.NUR && !name.includes(process.env.NUR)) return; // nur einzelne Prüfungen: NUR="Build 10"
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
    await page.addInitScript(FRAGE_JA);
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
    await p.click('[data-vb="auswahl"]'); // Build 67: laufende Runde zeigt nur die Aufgabe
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
      await z.page.click('.beamer-bar [data-bm-mehr]'); // Build 36: Schrift im Menü „…“
      await z.page.click('[data-beamer="plus"]');
      await z.page.keyboard.press('Escape');
      // Beamer-Stufe gilt auch bei gewählter Textgröße (Build 14: vier Stufen, größte 2,05 bei 1280 px Bildbreite)
      assert.equal(await z.page.evaluate(() => getComputedStyle(document.getElementById('main')).zoom), '2.05');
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
    const plan = await q.evaluate(() => ({ mode: session.mode, kinds: session.kinds, n: session.words.length, known: session.words.filter(w => records[w.id]).length }));
    assert.equal(plan.mode, 'mix');
    assert.equal(plan.kinds.length, plan.n);
    assert.ok(new Set(plan.kinds).size >= 2, plan.kinds.join());
    // erste Karte: Etikett nennt die Übungsart, Zähler „1 / 10“
    const kindLabel = { cards: 'Karten', kennen: 'Neues Wort', write: 'Schreiben', choice: 'Auswählen', match: 'Zuordnen', satz: 'Im Satz' };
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
      } else if (k === 'cards' || k === 'kennen') {
        await q.click('[data-action="flip"]');
        await q.click('[data-rate="yes"]');
      } else {
        const t = await q.evaluate(() => sessionKind(session) === 'satz' ? krSatz(session.words[session.index]).wort : (config.direction === 'de-it' ? session.words[session.index].target : session.words[session.index].translations[0]));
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
    // Build 8: neue Wörter werden gezählt („n neue Wörter kennengelernt“), die Medaille gilt nur für schon Geübtes
    assert.equal(await q.getAttribute('.round-result .erg-medal', 'aria-label'), plan.known + ' von ' + plan.known + ' richtig');
    { const neu = plan.n - plan.known; assert.equal(await q.textContent('.round-result h1'), neu === 1 ? '1 neues Wort kennengelernt' : neu + ' neue Wörter kennengelernt'); }
    assert.equal(await q.locator('.mix-summary').count(), 0, 'Build 9 (S9-04): keine Zeile mit Übungsarten im Ergebnis');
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
      // Build 10 (R10-10): Auswählen nur für schon geübte Wörter, die zuletzt falsch waren; neue kommen als „Neues Wort“
      ws.forEach(w => rateWord(w, false, 'checked'));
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
      } else if (k === 'cards' || k === 'kennen') {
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
    assert.deepEqual(again.ids, [...new Set(wrong)].sort());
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
    // Build 56: ein Thema darf bei mehreren Lehrplanpunkten stehen, aber je Punkt nur einmal
    const doppelt = await q.$$eval('.et-punkte > li', ls => ls.filter(l => { const t = [...l.querySelectorAll('.et-zeile b')].map(b => b.textContent); return new Set(t).size !== t.length; }).length);
    assert.equal(doppelt, 0, 'doppelte Themen');
    // Zwilling: Themenseite schaltet zwischen Klasse 12 und 13, IDs bleiben
    await q.evaluate(() => document.querySelectorAll('details.et').forEach(d => (d.open = true)));
    await q.click('.et-zeile[data-gr-topic="it12-grammatica"]');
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
    assert.deepEqual(await f.page.evaluate(() => [GR_STATE.band, VB_STATE.band, WF.band, !!document.querySelector('.jg-wahl:not(.niveau-wahl)'), !!document.querySelector('.niveau-wahl')]), [5, 3, 3, false, true]); // Build 14: Kl. 13 → danach die Niveaufrage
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
    // Grammatikübung mit lauter falschen Antworten korrigieren (Build 12, S12-02: leer prüfen speichert kein Ergebnis mehr)
    await q.evaluate(() => {
      openListening('g-ecco1-artikel-sg-l1');
      const t = currentLesson().questions[0];
      lessonProgress().answers[t.id] = JSON.stringify(Object.fromEntries(t.gaps.map(g => [g.id, g.options.find(o => o !== g.answer)])));
      renderListening();
      document.querySelector('#listening-form .checkbar [type=submit]').click();
    });
    assert.match(await q.textContent('.result-banner h2'), /^(Das braucht noch Übung\.|Gut gemacht!|Sehr gut!|Alles richtig!)$/);
    assert.match(await q.textContent('.result-banner [data-portal="retry-wrong"]'), /^Fehler wiederholen$/);
    // Wortschatz-Runde: alles „Nochmal“
    // (schon geübte Wörter; jedes falsche kommt einmal wieder, Build 8)
    await q.evaluate(() => { config.count = 5; const ws = WORDS.filter(w => w.group === '1a').slice(0, 3); ws.forEach(w => (records[w.id] = { step: 1, difficult: false, due: '2000-01-01', lastDay: '2000-01-01', method: 'checked', attempts: 1 })); start(ws, 'cards'); });
    for (let i = 0; i < 12 && !(await q.locator('.round-result').count()); i++) {
      await q.click('[data-action="flip"]');
      await q.click('[data-rate="no"]');
    }
    assert.equal(await q.getAttribute('.round-result .erg-medal', 'aria-label'), '0 von 3 richtig');
    assert.equal(await q.textContent('.round-result h1'), 'Das braucht noch Übung.');
    // Build 9 (S9-04): eine Zeile mit Zahl und Termin, die die Wörter aufklappt
    assert.equal(await q.textContent('.round-result .erg-need-list summary'), '3 Wörter noch nicht gewusst – sie kommen morgen wieder.');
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

  await step('Für heute üben startet „Gemischt“, auch mit nur 1–3 fälligen Wörtern (dazu neue); danach wieder „Für heute“ statt „Weitermachen“', async () => {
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
      // Build 10 (R10-02): die fälligen Wörter und dazu neue der empfohlenen Lektion
      const got = await q.evaluate(() => ({ mode: session.mode, due: session.words.filter((w, i) => !session.rep[i] && !session.fresh.includes(w.id)).length, neu: session.words.filter((w, i) => !session.rep[i] && session.fresh.includes(w.id)).length }));
      assert.equal(got.mode, 'mix');
      assert.equal(got.due, n);
      assert.ok(got.neu >= 3, 'neue Wörter dabei: ' + got.neu);
      let guard = 0;
      while (await q.evaluate(() => !document.querySelector('.round-result')) && guard++ < 40) {
        await q.evaluate(() => {
          const k = sessionKind(session);
          const w = session.words[session.index];
          if (k === 'cards' || k === 'kennen') {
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
      // R10-06: eine abgeschlossene „Für heute“-Runde erzeugt keine Weitermachen-Karte
      assert.match(await q.textContent('.resume .eyebrow'), /Für heute · Wortschatz/);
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

  // ---------- Build 8 · Wortschatz (UEBERGABE-OPUS.md 7k-b8-wortschatz) ----------
  await step('Build 8: Falsches Wort kommt in der Runde einmal wieder (Karten, Schreiben), Neuladen behält es, Ergebnis zählt erste Versuche', async () => {
    const f = await fresh({ viewport: { width: 390, height: 844 } });
    const q = f.page;
    await q.evaluate(() => {
      config.count = 10;
      config.direction = 'de-it';
      const ws = courseLessons(1)[1].words.filter(w => !/\//.test(w.target)).slice(0, 6);
      ws.forEach(w => (records[w.id] = { step: 1, difficult: false, due: '2000-01-01', lastDay: '2000-01-01', method: 'checked', attempts: 1 }));
      persistProfiles();
      start(ws, 'write');
    });
    // erstes Wort falsch: eigene Eingabe bleibt durchgestrichen sichtbar, Lösung daneben, Hinweis „Kommt gleich noch einmal“
    const first = await q.evaluate(() => session.words[0].id);
    await q.fill('#answer', 'qwertz');
    await q.keyboard.press('Enter');
    assert.equal(await q.textContent('.feedback .fb-yours s'), 'qwertz');
    assert.match(await q.textContent('.feedback .fb-head'), /Noch nicht richtig/);
    assert.ok(await q.locator('.feedback .fb-sol b').count());
    assert.ok(await q.locator('.feedback .fb-again').count());
    assert.equal((await q.textContent('.session-count')).trim(), '1 / 6 +1', 'Zähler bleibt bei der Rundengröße, Wiederholung als +1 (Build 9, S9-17)');
    const st = await q.evaluate(() => ({ ids: session.words.map(w => w.id), rep: session.rep }));
    assert.equal(st.ids[4], first, 'Wiederholung 3–4 Karten später');
    assert.deepEqual(st.rep, [0, 0, 0, 0, 1, 0, 0]);
    // Neuladen: Wiederholung bleibt eingeplant
    await q.reload({ waitUntil: 'networkidle' });
    assert.deepEqual(await q.evaluate(() => session.rep), st.rep);
    // Rest richtig; die Wiederholung richtig, aber ohne neue Stufe und ohne „auf Anhieb“
    let guard = 0;
    while (!(await q.locator('.round-result').count()) && guard++ < 20) {
      if (await q.locator('[data-action="next"]').count()) {
        await q.click('[data-action="next"]');
        continue;
      }
      const t = await q.evaluate(() => session.words[session.index].target);
      await q.fill('#answer', t);
      await q.keyboard.press('Enter');
      assert.equal(await q.locator('.feedback .fb-again').count(), 0);
    }
    assert.equal(await q.evaluate(id => records[id].step, first), 0);
    assert.equal(await q.getAttribute('.round-result .erg-medal', 'aria-label'), '5 von 6 richtig');
    assert.match(await q.textContent('.round-result'), /1 Wort noch nicht gewusst, beim zweiten Versuch richtig – es kommt morgen wieder\./);
    assert.equal(await q.locator('.round-result .erg-need-list').count(), 1, 'Build 9 (S9-04): nur eine Zeile dazu');
    // Karten: „Nochmal“ reiht ein, höchstens einmal je Wort
    await q.evaluate(() => start(courseLessons(1)[1].words.slice(0, 2), 'cards'));
    for (let i = 0; i < 8 && !(await q.locator('.round-result').count()); i++) {
      await q.click('[data-action="flip"]');
      await q.click('[data-rate="no"]');
    }
    assert.equal(await q.evaluate(() => document.querySelector('.round-result') && session.words.length), 4);
    await f.ctx.close();
  });

  await step('Build 8: Für heute üben nimmt die Lektion der gewählten Klasse; alter Lernstand der Grundliste wird übernommen', async () => {
    for (const [klasse, prefix] of [[8, 'it-ecco1-'], [9, 'it-ecco2-'], [10, 'it-ecco3-'], [12, 'it-redemittel-'] /* Build 15 (L15-07): Kl. 12 lernt Wendungen der Oberstufe statt Kl.-10-Wörtern */]) {
      const f = await fresh();
      const q = f.page;
      const ids = await q.evaluate(k => {
        localStorage.setItem('daje-jahrgang-v1', JSON.stringify({ klasse: k }));
        startRecommended();
        return session.words.map(w => w.id);
      }, klasse);
      assert.equal(ids.length, 10);
      assert.ok(ids.every(id => id.startsWith(prefix)), klasse + ': ' + ids.join());
      // eine Lektion: alle aus derselben Lektion, neue Wörter zuerst
      assert.equal(new Set(await q.evaluate(() => session.words.map(w => w.label.split(' · ').slice(0, 2).join(' · ')))).size, 1);
      await f.ctx.close();
    }
    // Lektion ganz geübt → nächste Lektion; alte Grundliste: Stand wird auf das gleiche Wort übertragen, nichts gelöscht
    const f = await fresh();
    const q = f.page;
    const r = await q.evaluate(() => {
      localStorage.setItem('daje-jahrgang-v1', JSON.stringify({ klasse: 8 }));
      const les = courseLessons(1);
      les[0].words.forEach(w => (records[w.id] = { step: 1, difficult: false, due: '2999-01-01', lastDay: '2026-01-01', method: 'checked', attempts: 1 }));
      const old = WORDS.find(w => legacyTwins().has(w.id));
      records[old.id] = { step: 2, difficult: false, due: '2999-01-01', lastDay: '2026-02-02', method: 'checked', attempts: 3 };
      persistProfiles();
      startRecommended();
      const neu = legacyTwins().get(old.id);
      return { unit: les[1].unit, labels: [...new Set(session.words.map(w => w.label))], old: records[old.id], neu: records[neu], dueOld: lernWoerter().some(w => w.id === old.id) };
    });
    assert.ok(r.labels.every(l => l.includes(r.unit)), r.unit + ' / ' + r.labels.join());
    assert.equal(r.old.step, 2, 'alter Lernstand bleibt');
    assert.deepEqual(r.neu, r.old, 'übernommen');
    assert.equal(r.dueOld, false, 'alte Doppel zählen nicht doppelt');
    // fällige Wörter: älteste zuerst
    const order = await q.evaluate(() => {
      config.count = 3;
      const ws = courseLessons(1)[2].words.slice(0, 6);
      ws.forEach((w, i) => (records[w.id] = { step: 1, difficult: false, due: '2000-01-0' + (6 - i), lastDay: '2000-01-01', method: 'checked', attempts: 1 }));
      startRecommended();
      // Build 10: dazu ein neues Wort (höchstens ein Drittel der Runde); die fälligen sind die ältesten
      const due = session.words.filter(w => !session.fresh.includes(w.id));
      return { got: due.map(w => w.id).sort(), want: ws.slice(6 - due.length).map(w => w.id).sort(), n: due.length };
    });
    assert.equal(order.n, 2);
    assert.deepEqual(order.got, order.want);
    await f.ctx.close();
  });

  await step('Build 8: Gemischt – neue Wörter als Karte Italienisch → Deutsch ohne Stufe; falsches Paar wird gespeichert; Gewusst höchstens Stufe 2', async () => {
    const f = await fresh({ viewport: { width: 390, height: 844 } });
    const q = f.page;
    await q.evaluate(() => {
      config.count = 10;
      config.direction = 'de-it';
      // Build 10: Zuordnen nur für zuletzt falsche Wörter (8 davon), „Neues Wort“ für Wörter ohne Lernstand (2)
      const ws = courseLessons(1)[1].words.slice(0, 10);
      ws.slice(0, 8).forEach(w => rateWord(w, false, 'checked'));
      start(ws, 'mix');
    });
    const kinds = await q.evaluate(() => session.kinds);
    assert.ok(kinds.includes('match') && kinds.includes('kennen'), kinds.join());
    // Zuordnen: erstes Wort falsch verbinden
    const bad = await q.evaluate(() => {
      const m = mixBlock(session);
      chooseMatch('left', m.words[0].id);
      chooseMatch('right', m.words[1].id);
      for (const w of m.words) {
        chooseMatch('left', w.id);
        chooseMatch('right', w.id);
      }
      return m.words[0].id;
    });
    const saved = await q.evaluate(id => ({ r: records[id], missed: session.missed.map(w => w.id), again: session.words.filter((w, i) => session.rep[i] && w.id === id).length, day: activeProfile().history[nowDate()].ids.includes(id) }), bad);
    assert.equal(saved.r.difficult, true);
    assert.equal(saved.r.step, 0);
    assert.deepEqual(saved.missed, [bad]);
    assert.equal(saved.again, 1, 'kommt nach dem Block noch einmal');
    assert.ok(saved.day, 'zählt fürs Tagesziel');
    await q.click('[data-extra="match-next"]');
    // Kennenlernen-Karte: Italienisch vorn, nach dem Umdrehen Frage klein und Lösung; „Gewusst“ hebt die Stufe nicht
    await q.evaluate(() => {
      while (sessionKind(session) !== 'kennen') session.index++;
      renderSession();
    });
    const w = await q.evaluate(() => session.words[session.index]);
    assert.equal(await q.textContent('.flashcard .word-display'), w.target);
    assert.equal(await q.getAttribute('.flashcard .word-display', 'lang'), 'it');
    await q.click('[data-action="flip"]');
    assert.equal(await q.textContent('.flashcard .card-question'), w.target);
    assert.equal(await q.textContent('.flashcard .word-display'), w.translations.join(' / '));
    await q.click('[data-rate="yes"]');
    const rec = await q.evaluate(id => records[id], w.id);
    assert.equal(rec.step, 0);
    assert.equal(rec.method, 'assisted');
    // Selbsteinschätzung: an fünf Tagen „Gewusst“ → höchstens Stufe 2; ein geprüfter Abruf hebt weiter
    const steps = await q.evaluate(() => {
      const x = courseLessons(1)[3].words[0];
      const out = [];
      for (let i = 0; i < 5; i++) {
        if (records[x.id]) records[x.id].lastDay = '2000-01-0' + (i + 1);
        rateWord(x, true, 'self');
        out.push(records[x.id].step);
      }
      records[x.id].lastDay = '2000-02-01';
      rateWord(x, true, 'checked');
      out.push(records[x.id].step);
      return out;
    });
    assert.deepEqual(steps, [1, 2, 2, 2, 2, 3]);
    await f.ctx.close();
  });

  await step('Build 8: Mein Fortschritt – Woche statt Serie, „sicher“ im Balken, fällige Wörter starten gemischt', async () => {
    const f = await fresh();
    const q = f.page;
    await q.evaluate(() => {
      const ws = courseLessons(1)[1].words.slice(0, 5);
      ws.forEach((w, i) => (records[w.id] = { step: i < 2 ? 3 : 1, difficult: false, due: '2000-01-01', lastDay: '2000-01-01', method: 'checked', attempts: 3 }));
      rateWord(courseLessons(1)[2].words[0], true, 'checked');
      persistProfiles();
      nav('fortschritt');
    });
    const txt = await q.textContent('.stat-grid');
    assert.match(txt, /1 \/ 4\s*Tag in dieser Woche geübt/);
    assert.doesNotMatch(txt, /in Folge/);
    assert.match(await q.textContent('.chapter-progress'), /2 sicher · 6 \/ \d+/);
    assert.ok(await q.locator('.chapter-progress .progress-sure').count());
    await q.click('[data-action="due"]');
    assert.equal(await q.evaluate(() => session.mode), 'mix');
    await f.ctx.close();
  });

  await step('Build 9: Rückmeldung über „Weiter“ (iPhone SE), neue Wörter ohne Fehler, Zähler „+1“, Tagesziel ohne Meldung in der Runde', async () => {
    const f = await fresh({ viewport: { width: 375, height: 667 } });
    const q = f.page;
    // S9-01: falsche Antwort → Rückmeldung vollständig über der festen „Weiter“-Leiste
    await q.evaluate(() => {
      config.count = 5;
      const ws = courseLessons(1)[1].words.slice(0, 3);
      ws.forEach(w => (records[w.id] = { step: 2, difficult: false, due: '2000-01-01', lastDay: '2000-01-01', method: 'checked', attempts: 2 }));
      config.direction = 'de-it';
      start(ws, 'write');
    });
    await q.fill('.session input[name="answer"], .session input', 'zzzz');
    await q.keyboard.press('Enter');
    await q.waitForTimeout(250);
    const pos = await q.evaluate(() => {
      const fb = document.querySelector('.session .feedback').getBoundingClientRect(),
        act = document.querySelector('.session .session-actions').getBoundingClientRect();
      return { fbTop: fb.top, fbBottom: fb.bottom, actTop: act.top };
    });
    assert.ok(pos.fbTop >= 0 && pos.fbBottom <= pos.actTop + 1, JSON.stringify(pos));
    // S9-17: Wiederholung wird als „+1“ gezählt, nicht als größere Gesamtzahl
    assert.match(await q.textContent('.session-count'), /^1 \/ 3\s*\+1$/);
    // S9-05: „Neu für mich“ auf der Kennenlernen-Karte ist kein Fehler; das Wort kommt als Auswahl wieder
    const r = await q.evaluate(() => {
      const ws = courseLessons(1)[2].words.slice(0, 6);
      ws.forEach(w => delete records[w.id]);
      start(ws, 'mix');
      while (sessionKind(session) !== 'kennen') session.index++;
      renderSession();
      return session.words[session.index].id;
    });
    assert.equal(await q.textContent('.session button[data-action="flip"]'), 'Bedeutung zeigen');
    await q.click('.session button[data-action="flip"]');
    assert.deepEqual(await q.$$eval('.session [data-rate]', bs => bs.map(b => b.textContent.trim())), ['Neu für mich', 'Kannte ich schon']);
    await q.click('[data-rate="no"]');
    const after = await q.evaluate(id => ({ missed: session.missed.map(w => w.id), seen: session.seenOnly, again: session.words.filter((w, i) => session.rep[i] && w.id === id).length, rec: records[id] }), r);
    assert.deepEqual(after.missed, [], 'kein Fehler');
    assert.deepEqual(after.seen, [r]);
    assert.equal(after.again, 1, 'kommt in der Runde wieder');
    assert.equal(after.rec.step, 0);
    assert.equal(after.rec.method, 'self');
    // S9-06/S9-13: Tagesziel in der Runde → keine Meldung, sondern Hinweis im Ergebnis
    const hit = await q.evaluate(() => {
      const p = activeProfile();
      p.goal = 5;
      delete p.history[nowDate()];
      session.goalHit = false;
      courseLessons(1)[3].words.slice(0, 5).forEach(w => addActivity(w, true, 'checked'));
      return session.goalHit;
    });
    assert.equal(hit, true);
    await q.waitForTimeout(600);
    assert.doesNotMatch((await q.evaluate(() => (document.getElementById('toast').hidden ? '' : document.getElementById('toast').textContent))), /Tagesziel/, 'keine Meldung in der Runde');
    await q.evaluate(() => finish());
    assert.equal(await q.textContent('.round-result .erg-goal'), 'Tagesziel geschafft');
    assert.equal(await q.locator('.round-result .mix-summary').count(), 0);
    await f.ctx.close();
  });

  await step('Build 9: Startseite mit genau einer Hauptaktion „Für heute“, Woche statt Serie; Lernjahr-Seite und Übungsart-Blatt', async () => {
    const f = await fresh({ viewport: { width: 393, height: 852 } });
    const q = f.page;
    await q.evaluate(() => {
      localStorage.setItem('daje-jahrgang-v1', JSON.stringify({ klasse: 8 }));
      nav('start');
    });
    await q.waitForSelector('[data-weiter="heute"]');
    assert.equal(await q.locator('[data-weiter]').count(), 1, 'genau eine Hauptaktion');
    assert.match(await q.textContent('main'), /Für heute · Wortschatz\s*Deine erste Runde/);
    assert.equal(await q.locator('.streak.woche').count(), 0, 'ohne Übung keine Woche');
    await q.click('[data-weiter="heute"]');
    assert.equal(await q.evaluate(() => session && session.mode), 'mix');
    await q.evaluate(() => { rateWord(session.words[0], true, 'checked'); session = null; nav('start'); });
    assert.match(await q.textContent('.streak.woche'), /an 1 von 4 Tagen/);
    assert.doesNotMatch(await q.textContent('main'), /in Folge/);
    // Lernjahr-Seite: Häkchen erst nach „Mehrere Abschnitte wählen …“; nichts breiter als der Bildschirm
    await q.goto(base + '?seite=vokabeln', { waitUntil: 'networkidle' });
    await q.locator('.ws-cover').first().click();
    await q.waitForSelector('[data-ws="multi-on"]');
    assert.equal(await q.locator('label.ws-pick input').count(), 0);
    await q.click('[data-ws="multi-on"]');
    assert.ok(await q.locator('label.ws-pick input').count() > 3);
    assert.ok((await q.evaluate(() => document.documentElement.scrollWidth)) <= 393, 'kein seitliches Scrollen');
    await q.click('[data-ws="multi-off"]');
    // Übungsart-Blatt: „Gemischt“ zuerst und empfohlen, dann „Ganze Lektion abfragen“
    await q.locator('.ws-unit-go').first().click();
    {
      await q.waitForSelector('#ws-train-dialog[open]');
      const modes = await q.$$eval('#ws-train-dialog .mode b', bs => bs.map(b => b.textContent));
      assert.equal(modes[0], 'Gemischt');
      assert.ok(modes.includes('Ganze Lektion abfragen') || modes.includes('Ganze Auswahl abfragen'), modes.join());
      assert.match(await q.textContent('#ws-train-dialog .mode-tag'), /Empfohlen/);
      await q.click('#ws-train-dialog [data-ws="ganz"]');
      assert.equal(await q.evaluate(() => session.mode), 'mix');
      assert.equal(await q.evaluate(() => session.meta.src.ganz), 1);
    }
    await f.ctx.close();
  });

  await step('Build 9: Schnell erkennen – nur sichere Wörter, eine Minute, Ergebnis gespeichert, keine Stufe geändert', async () => {
    const f = await fresh({ viewport: { width: 393, height: 852 } });
    const q = f.page;
    await q.evaluate(() => {
      courseLessons(1).flatMap(l => l.words).forEach(w => (records[w.id] = { step: 3, difficult: false, due: '2999-01-01', lastDay: '2026-01-01', method: 'checked', attempts: 3 }));
      persistProfiles();
    });
    await q.goto(base + '?seite=vokabeln', { waitUntil: 'networkidle' });
    await q.locator('.ws-cover').first().click();
    await q.locator('.ws-unit-go').first().click();
    await q.waitForSelector('#ws-train-dialog[open] [data-ws="schnell"]');
    const before = await q.evaluate(() => JSON.stringify(records));
    await q.click('#ws-train-dialog [data-ws="schnell"]');
    assert.match(await q.textContent('.schnell .mix-kind'), /Die Minute läuft ab dem ersten Antippen/);
    assert.equal(await q.locator('.schnell-opts .vb-opt').count(), 2);
    for (let i = 0; i < 3; i++) {
      // Build 10 (R10-13): nach jeder Wahl kurz grün/rot, dann das nächste Wort
      await q.waitForFunction(() => !schnellZustand().wait);
      const id = await q.evaluate(() => schnellZustand().item.w.id);
      await q.click(`.schnell-opts [data-id="${id}"]`);
    }
    await q.waitForFunction(() => !schnellZustand().wait);
    await q.evaluate(() => (schnellZustand().t0 = Date.now() - 61000));
    await q.waitForSelector('.round-result');
    assert.equal(await q.textContent('.round-result h1'), '3 Wörter in einer Minute erkannt');
    assert.equal(await q.evaluate(() => JSON.stringify(records)), before, 'keine Wiederholungsstufe geändert');
    assert.equal(await q.evaluate(() => JSON.parse(localStorage.getItem('daje-schnell-v1'))[activeProfile().id].n), 3);
    await f.ctx.close();
  });

  await step('Build 9: Zuordnen ohne Umbruch mitten im Wort, Endung „/-a“ bleibt am Wort', async () => {
    const f = await fresh({ viewport: { width: 375, height: 667 } });
    const q = f.page;
    await q.evaluate(() => {
      const all = allTrainingWords().filter(w => w.language === 'it');
      const ws = [all.find(w => /\/-a$/.test(w.target)), all.find(w => /Sehenswürdigkeit/.test(w.translations[0])), ...all.slice(300, 302)].filter(Boolean);
      start(ws, 'match');
    });
    const t = await q.evaluate(() => [...document.querySelectorAll('.match-tile')].map(b => ({ w: b.getBoundingClientRect().width, sw: b.scrollWidth, cw: b.clientWidth, nobr: !!b.querySelector('.nobr') , txt: b.textContent })));
    assert.ok(t.every(x => x.sw <= x.cw + 1), 'kein Text ragt aus der Kachel: ' + JSON.stringify(t));
    assert.ok(t.some(x => x.nobr), 'Endung als Einheit');
    assert.ok((await q.evaluate(() => document.documentElement.scrollWidth)) <= 375);
    assert.equal(await q.evaluate(() => wordHTML('biondo/-a')), 'biondo<wbr><span class="nobr">/-a</span>');
    assert.equal(await q.evaluate(() => wordHTML('il/la')), 'il/<wbr>la');
    await f.ctx.close();
  });

  // ---------- Build 10 · Wortschatz (7k-b10-wortschatz): Langzeitnutzung über mehrere Tage (page.clock) ----------
  // Tag weiterschalten wie in der echten App: Speicher bleibt, Seite lädt neu
  async function tag(q, iso) {
    await q.clock.setSystemTime(new Date(iso));
    await q.reload({ waitUntil: 'networkidle' });
  }
  async function mitUhr(iso, viewport) {
    const f = await fresh({ viewport: viewport || { width: 393, height: 852 } });
    await f.page.clock.install({ time: new Date(iso) });
    await f.page.reload({ waitUntil: 'networkidle' });
    return f;
  }

  await step('Build 10: „schwierig“ bleibt nicht hängen – erkannt an einem späteren Tag → Karte → Schreiben (R10-01); „Neues Wort“ nur ohne Lernstand (R10-10/11)', async () => {
    const f = await mitUhr('2027-01-11T16:00:00+01:00');
    const q = f.page;
    const id = await q.evaluate(() => {
      const w = courseLessons(1)[1].words[0];
      rateWord(w, false, 'checked');
      return w.id;
    });
    const runde = () =>
      q.evaluate(id => {
        const w = allTrainingWords().find(x => x.id === id);
        const pool = courseLessons(1)[1].words;
        start([w, ...pool.filter(x => !records[x.id]).slice(0, 2)], 'mix');
        session.pool = pool;
        return { kind: session.kinds[session.words.findIndex(x => x.id === id)], kinds: session.kinds.slice() };
      }, id);
    // Tag 1: zuletzt falsch → Auswählen; neue Wörter → „Neues Wort“; richtig erkannt am selben Tag bleibt schwierig
    let r = await runde();
    assert.equal(r.kind, 'choice');
    assert.deepEqual(r.kinds.filter(k => k === 'kennen').length, 2, r.kinds.join());
    await q.evaluate(id => mixRecognized(allTrainingWords().find(x => x.id === id)), id);
    assert.equal(await q.evaluate(id => records[id].difficult, id), true, 'am selben Tag noch schwierig');
    // Tag 2: richtig erkannt → nicht mehr schwierig, Stufe 0
    await tag(q, '2027-01-12T16:00:00+01:00');
    r = await runde();
    assert.equal(r.kind, 'choice');
    await q.evaluate(id => {
      session.index = session.words.findIndex(x => x.id === id);
      renderSession();
      mixPick(id);
    }, id);
    assert.deepEqual(await q.evaluate(id => [records[id].difficult, records[id].step], id), [false, 0]);
    // Tag 3: als Karte (erinnern), „Gewusst“ → Stufe 1; Tag 4: Schreiben
    await tag(q, '2027-01-13T16:00:00+01:00');
    r = await runde();
    assert.equal(r.kind, 'cards');
    await q.evaluate(id => rateWord(allTrainingWords().find(x => x.id === id), true, 'self'), id);
    await tag(q, '2027-01-14T16:00:00+01:00');
    r = await runde();
    assert.equal(r.kind, 'write');
    // Rückseite von „Neues Wort“ heißt „Bedeutung“, nicht „Lösung“
    await q.evaluate(() => {
      while (sessionKind(session) !== 'kennen') session.index++;
      renderSession();
    });
    await q.click('[data-action="flip"]');
    assert.equal(await q.textContent('.flashcard .eyebrow'), 'Bedeutung');
    await f.ctx.close();
  });

  await step('Build 10: Ergebnis zählt „beim zweiten Versuch“ nur vorher falsche Wörter (R10-05)', async () => {
    const f = await fresh({ viewport: { width: 393, height: 852 } });
    const q = f.page;
    const r = await q.evaluate(() => {
      const ws = courseLessons(1)[1].words.slice(0, 4);
      rateWord(ws[0], false, 'checked'); // zuletzt falsch → Auswählen
      records[ws[0].id].lastDay = '2000-01-01';
      start(ws, 'mix');
      session.pool = courseLessons(1)[1].words;
      let guard = 0;
      while (session && session.index < session.words.length && guard++ < 30) {
        const k = sessionKind(session),
          w = session.words[session.index];
        if (k === 'kennen') {
          document.querySelector('[data-action="flip"]').click();
          document.querySelector('[data-rate="no"]').click(); // „Neu für mich“: kommt als Auswählen wieder
        } else if (k === 'choice') {
          // erstes Mal beim schwierigen Wort falsch, sonst richtig
          const wrong = w.id === ws[0].id && !session.rep[session.index];
          mixPick(wrong ? session.choice.opts.find(o => o.id !== w.id).id : w.id);
          document.querySelector('[data-action="next"]').click();
        } else break;
      }
      return { second: session.second, need: document.querySelector('.erg-need-list summary')?.textContent || '' };
    });
    assert.equal(r.second, 1, 'nur das vorher falsche Wort');
    assert.match(r.need, /^1 Wort noch nicht gewusst, beim zweiten Versuch richtig/);
    assert.match(await q.textContent('.round-result [data-action="retry"]'), /^Dieses Wort nochmal$/);
    await f.ctx.close();
  });

  await step('Build 10: „Für heute“ über Tage – fällig und neu gemischt, nie der ganze Berg, Grenze 20 am Tag, Karte je nach Lage (R10-02/06/09)', async () => {
    const f = await mitUhr('2027-01-11T16:00:00+01:00');
    const q = f.page;
    await q.evaluate(() => localStorage.setItem('daje-jahrgang-v1', JSON.stringify({ klasse: 8 })));
    // 12 fällige Wörter der ersten Lektion: 7 wiederholen, 3 neue
    await q.evaluate(() => {
      courseLessons(1)[0].words.slice(0, 12).forEach(w => (records[w.id] = { step: 1, difficult: false, due: '2027-01-10', lastDay: '2027-01-09', method: 'checked', attempts: 2 }));
      persistProfiles();
      nav('start');
    });
    assert.match(await q.textContent('#main .resume h2'), /^7 wiederholen, 3 neue$/);
    assert.match(await q.textContent('#main .resume .eyebrow'), /^Für heute · Wortschatz$/);
    await q.click('#main .resume [data-weiter="heute"]');
    const plan = await q.evaluate(() => ({ n: session.words.length, neu: session.fresh.length, kinds: session.kinds.filter((k, i) => !session.rep[i]) }));
    assert.equal(plan.n, 10);
    assert.equal(plan.neu, 3);
    assert.ok(plan.kinds.includes('kennen') && plan.kinds.includes('write'), plan.kinds.join());
    // Berg: 115 fällige → Startseite nennt nicht 115, Runde ohne neue Wörter (über 30 fällig), höchstens 20 je Runde
    await q.evaluate(() => {
      session = null;
      forgetRound();
      lernWoerter().filter(w => w.language === 'it').slice(0, 115).forEach(w => (records[w.id] = { step: 1, difficult: false, due: '2027-01-10', lastDay: '2027-01-09', method: 'checked', attempts: 2 }));
      persistProfiles();
      nav('start');
    });
    const t = await q.textContent('#main');
    assert.doesNotMatch(t, /\b115\b/, t.match(/.{0,40}115.{0,40}/)?.[0]);
    assert.match(t, /Für heute: 10 Wörter/);
    assert.match(await q.textContent('#main .resume h2'), /^10 Wörter wiederholen$/);
    // 20 Wörter heute geübt → „Für heute geschafft“, der Rest wartet bis morgen; „Noch eine Runde“ geht trotzdem
    await q.evaluate(() => {
      const h = (activeProfile().history[nowDate()] = { attempts: 20, correct: 20, self: 0, checked: 20, ids: [] });
      lernWoerter().slice(0, 20).forEach(w => h.ids.push(w.id));
      persistProfiles();
      nav('start');
    });
    assert.equal(await q.textContent('#main .resume h2'), 'Für heute geschafft');
    assert.match(await q.textContent('#main .resume p'), /Weitere \d+ warten – morgen geht’s weiter\./);
    await q.click('#main .resume [data-weiter="heute-extra"]');
    assert.equal(await q.evaluate(() => session.words.length), 10);
    await q.evaluate(() => leaveRound());
    // nächster Tag: wieder eine Runde für heute, keine „Weitermachen“-Karte vom Vortag
    await tag(q, '2027-01-12T16:00:00+01:00');
    await q.evaluate(() => nav('start'));
    assert.match(await q.textContent('#main .resume .eyebrow'), /^Für heute · Wortschatz$/);
    assert.match(await q.textContent('#main .resume h2'), /^10 Wörter wiederholen$/);
    await f.ctx.close();
  });

  await step('Build 10: Ganze Lektion abfragen – jedes Wort schreiben, Stand übersteht Schließen der App, am Folgetag wieder „Für heute“ (R10-03/04/12)', async () => {
    const f = await mitUhr('2027-01-20T19:30:00+01:00');
    const q = f.page;
    await q.evaluate(() => {
      localStorage.setItem('daje-jahrgang-v1', JSON.stringify({ klasse: 8 }));
      courseLessons(1)[1].words.slice(0, 3).forEach(w => rateWord(w, true, 'checked'));
      nav('vokabeln');
    });
    await q.locator('.ws-cover').first().click();
    assert.equal(await q.locator('.ws-action').count(), 0, 'ohne Auswahl keine Leiste (R10-17)');
    assert.equal(await q.evaluate(() => document.getElementById('main').dataset.pgDir), 'vor', 'Buch gleitet von rechts herein (R10-16)');
    const btn = q.locator('[data-ws="unit"]').nth(1);
    assert.equal(await btn.textContent(), 'Lektion üben');
    await btn.click();
    await q.waitForSelector('#ws-train-dialog[open]');
    assert.match(await q.textContent('#ws-train-dialog > p'), /^\d+ Wörter · etwa \d+ Runden$/);
    await q.selectOption('#ws-direction', 'de-it');
    await q.click('#ws-train-dialog [data-ws="ganz"]');
    const r = await q.evaluate(() => {
      const kinds = session.kinds.filter((k, i) => !session.rep[i]);
      const preview = session.kinds.filter((k, i) => session.rep[i] === 2);
      let i = 0,
        wrong = null;
      while (session && session.index < session.words.length && i++ < 60) {
        const k = sessionKind(session),
          w = session.words[session.index];
        if (k === 'kennen') {
          document.querySelector('[data-action="flip"]').click();
          document.querySelector('[data-rate="no"]').click();
          continue;
        }
        const first = !wrong && !session.rep[session.index];
        if (first) wrong = w.id;
        document.getElementById('answer').value = first ? 'xyz' : config.direction === 'de-it' ? w.target : w.translations[0];
        document.querySelector('#answer-form button[type=submit]').click();
        document.querySelector('[data-action="next"]').click();
      }
      return { kinds, preview, n: kinds.length, stand: document.querySelector('.ganz-stand p').textContent };
    });
    assert.ok(r.kinds.every(k => k === 'write'), 'alle Wörter geschrieben: ' + r.kinds.join());
    assert.ok(r.preview.length >= 1 && r.preview.every(k => k === 'kennen'), 'neue Wörter vorher als „Neues Wort“');
    assert.equal(r.stand, `${r.n - 1} / ${await q.evaluate(() => JSON.parse(localStorage.getItem('daje-ganz-lokal-v1'))[activeProfile().id].total)} Wörter einmal richtig geschrieben`);
    // nächste Runde anfangen, dann App schließen (sessionStorage weg) und neu öffnen
    await q.click('[data-ws="ganz-weiter"]');
    const cur = (await q.evaluate(() => session.words.filter((w, i) => !session.rep[i]).map(w => w.id))).sort();
    const q2 = await f.ctx.newPage();
    await q.close();
    await q2.goto(base, { waitUntil: 'networkidle' });
    assert.match(await q2.textContent('#main .resume .eyebrow'), /Ganze Lektion abfragen/);
    assert.equal(await q2.textContent('#main .resume .button.primary'), 'Weiter in der Lektion');
    await q2.click('#main .resume .button.primary');
    assert.deepEqual((await q2.evaluate(() => session.words.filter((w, i) => !session.rep[i]).map(w => w.id))).sort(), cur, 'dieselben Wörter wie vor dem Schließen');
    assert.equal(await q2.evaluate(() => session.meta.src.ganz), 1);
    await q2.evaluate(() => leaveRound());
    // Folgetag: „Für heute“ statt „Ganze Lektion abfragen“; neue Wörter aus der Abfrage nicht alle am selben Tag fällig
    await q2.clock.setSystemTime(new Date('2027-01-21T07:10:00+01:00'));
    await q2.reload({ waitUntil: 'networkidle' });
    assert.match(await q2.textContent('#main .resume .eyebrow'), /^Für heute · Wortschatz$/);
    const dues = await q2.evaluate(() => new Set(Object.values(records).filter(r => r.step === 1 && r.attempts === 1).map(r => r.due)).size);
    assert.ok(dues >= 2, 'Fälligkeiten verteilt');
    await f.ctx.close();
  });

  await step('Build 10: Grammatik – angefangene Übung nach 2 Tagen nicht mehr Hauptkarte, Vorschläge wechseln (R10-07/R10-18); Fortschritt je Lektion, Schnell erkennen (R10-08/R10-13)', async () => {
    const f = await mitUhr('2027-01-11T16:00:00+01:00');
    const q = f.page;
    await q.evaluate(() => {
      localStorage.setItem('daje-jahrgang-v1', JSON.stringify({ klasse: 8 }));
      openListening('g-ecco1-artikel-sg-l1');
      nav('start');
    });
    assert.match(await q.textContent('#main .resume .eyebrow'), /Weitermachen · Grammatik/);
    const first = await q.evaluate(() => nextGrammar(3).map(x => x.grammar.topic));
    await tag(q, '2027-01-12T16:00:00+01:00');
    assert.match(await q.textContent('#main .resume .eyebrow'), /Weitermachen · Grammatik/, 'am nächsten Tag noch Hauptkarte');
    const second = await q.evaluate(() => nextGrammar(3).map(x => x.grammar.topic));
    assert.notEqual(first[0], second[0], 'Vorschlag oben wechselt täglich');
    assert.deepEqual([...first].sort(), [...second].sort(), 'aus denselben nächsten Themen');
    await tag(q, '2027-01-14T16:00:00+01:00');
    assert.match(await q.textContent('#main .resume .eyebrow'), /^Für heute · Wortschatz$/);
    assert.match(await q.textContent('#main .next-grid'), /Angefangen/);
    // Mein Fortschritt: aktuelle Lektion oben, „Wörter zum Festigen“, Schnell erkennen ab 6 bekannten Wörtern
    await q.evaluate(() => {
      courseLessons(1)[0].words.slice(0, 7).forEach((w, i) => (records[w.id] = { step: i < 6 ? 2 : 0, difficult: i === 6, due: '2999-01-01', lastDay: '2027-01-13', method: 'checked', attempts: 3 }));
      persistProfiles();
      nav('fortschritt');
    });
    assert.match(await q.textContent('.cp-lektion'), /^Lektion 0 · .+0 von \d+ sicher/);
    assert.match(await q.textContent('[data-action="difficult"]'), /^1 Wort zum Festigen$/);
    await q.click('[data-ws="schnell-alle"]');
    assert.equal(await q.locator('.schnell-opts .vb-opt').count(), 2);
    // falsche Wahl: kurz rot, richtige grün, dann das nächste Wort
    const ids = await q.evaluate(() => [schnellZustand().item.w.id, schnellZustand().item.opts.find(o => o.id !== schnellZustand().item.w.id).id]);
    await q.click(`.schnell-opts [data-id="${ids[1]}"]`);
    assert.deepEqual(await q.evaluate(ids => [document.querySelector(`.schnell-opts [data-id="${ids[0]}"]`).classList.contains('ok'), document.querySelector(`.schnell-opts [data-id="${ids[1]}"]`).classList.contains('wrong')], ids), [true, true]);
    await q.waitForFunction(() => !schnellZustand().wait);
    await q.evaluate(() => (schnellZustand().t0 = Date.now() - 61000));
    await q.waitForSelector('.round-result');
    assert.match(await q.textContent('.round-result'), /Nur zum Spaß, zählt nicht fürs Wiederholen\./);
    assert.doesNotMatch(await q.textContent('.round-result'), /Stufe/);
    await f.ctx.close();
  });

  await step('Build 13: Wer selten übt – bei 31–60 fälligen trotzdem 2 neue in der ersten Runde des Tages, danach und über 60 keine (R13-16)', async () => {
    const f = await mitUhr('2027-03-01T16:00:00+01:00');
    const q = f.page;
    await q.evaluate(() => localStorage.setItem('daje-jahrgang-v1', JSON.stringify({ klasse: 8 })));
    const faellig = n =>
      q.evaluate(n => {
        session = null;
        forgetRound();
        Object.keys(records).forEach(k => delete records[k]);
        // fällig aus der ersten Lektion und danach aus weiteren Listen; die empfohlene Lektion behält neue Wörter
        const les = courseLessons(1);
        const pool = [...les[0].words.slice(0, Math.min(n, les[0].words.length - 10)), ...lernWoerter().filter(w => w.language === 'it' && !les[0].words.includes(w))];
        pool.slice(0, n).forEach(w => (records[w.id] = { step: 3, difficult: false, due: '2027-02-01', lastDay: '2027-01-25', method: 'checked', attempts: 3 }));
        delete activeProfile().history[nowDate()];
        persistProfiles();
        const p = heutePlan();
        nav('start');
        return { due: p.due.length, take: p.take.length, neu: p.neu.length };
      }, n);
    let r = await faellig(35);
    assert.deepEqual(r, { due: 35, take: 8, neu: 2 });
    assert.equal(await q.textContent('#main .resume h2'), '8 wiederholen, 2 neue');
    // nach einer Runde am selben Tag (10 Wörter geübt): wieder nur Wiederholungen
    r = await q.evaluate(() => {
      const h = (activeProfile().history[nowDate()] = { attempts: 10, correct: 10, self: 0, checked: 10, ids: [] });
      lernWoerter().slice(0, 10).forEach(w => h.ids.push(w.id));
      const p = heutePlan();
      return { take: p.take.length, neu: p.neu.length };
    });
    assert.deepEqual(r, { take: 10, neu: 0 });
    // großer Berg (über 60): wie bisher erst wiederholen
    r = await faellig(75);
    assert.deepEqual(r, { due: 75, take: 10, neu: 0 });
    // bis 30 fällig: unverändert 7 + 3
    r = await faellig(20);
    assert.deepEqual(r, { due: 20, take: 7, neu: 3 });
    await f.ctx.close();
  });

  await step('Build 13: Start ohne Konto ohne Supabase-Bibliothek; Konto-Fenster lädt sie bei Bedarf; Korrekturen der Redaktion erst nach dem Start, höchstens alle 6 Stunden (UI13-08)', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, locale: 'de-DE', reducedMotion: 'reduce' });
    const fremd = [];
    await ctx.route(/supabase\.co|youtube|ytimg|openverse/, r => {
      fremd.push(r.request().url().replace(/\?.*/, ''));
      if (/rest\/v1\/daje_overrides/.test(r.request().url())) return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      return r.abort();
    });
    await ctx.addInitScript(() => (window.DAJE_E2E = true));
    const q = await ctx.newPage();
    q.on('pageerror', e => problems.push('Seitenfehler: ' + e.message));
    const lib = [];
    q.on('request', r => /vendor\/supabase/.test(r.url()) && lib.push(r.url()));
    await q.goto(base, { waitUntil: 'load' });
    // während des Starts: keine Bibliothek, keine Anfrage an den Server
    assert.deepEqual(await q.evaluate(() => [typeof window.supabase, sb === null]), ['undefined', true]);
    assert.equal(lib.length, 0, 'Supabase-Bibliothek beim Start geladen');
    // danach (Ruhepause): genau eine Abfrage der Korrekturen, ohne Bibliothek
    await q.waitForFunction(() => localStorage.getItem('daje-overrides-zeit-v1'), null, { timeout: 15000 });
    assert.deepEqual(fremd.filter(u => /supabase/.test(u)), ['https://holpayuwppblpupcgulo.supabase.co/rest/v1/daje_overrides']);
    assert.equal(lib.length, 0);
    // erneuter Start innerhalb von 6 Stunden: keine Abfrage
    fremd.length = 0;
    await q.reload({ waitUntil: 'load' });
    await q.waitForTimeout(1500);
    assert.deepEqual(fremd.filter(u => /supabase/.test(u)), []);
    // Konto öffnen: Anmeldeformular sofort, Bibliothek kommt nach
    assert.ok(await q.locator('#acc-open').count(), 'Anmelden-Knopf fehlt');
    await q.click('#acc-open');
    await q.waitForSelector('#acc-dialog[open] #acc-form');
    await q.waitForFunction(() => typeof window.supabase === 'object' && sb);
    assert.equal(lib.length, 1);
    await ctx.close();
  });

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
