/* Browsertest Übungsseite, Grammatik und Hören (Build 8, UEBERGABE-OPUS.md 7k-b8-uebung).
 *
 * Start (im Ordner portal):  CHROMIUM_PATH=/opt/pw-browsers/chromium node tests/uebung.e2e.cjs
 * Eigener Server auf dist, frische Browserprofile, kein Netz nach außen.
 * Jede Prüfung steht für einen Befund der Prüfrunde 8 (IDs in Klammern).
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const DIST = path.resolve(path.join(__dirname, '..', 'dist'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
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
const G = 'g-ecco1-artikel-sg-l1'; // eine Aufgabe, 10 Auswahl-Lücken
const RIGHT = ['il', 'la', 'lo', 'l’', 'il', 'la', 'l’', 'lo', 'il', 'la'];

(async () => {
  const server = await serve();
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const problems = [];
  async function fresh(opts = {}) {
    const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1280, height: 860 }, locale: 'de-DE', reducedMotion: 'reduce', hasTouch: !!opts.touch, isMobile: !!opts.touch });
    await ctx.route(/supabase\.co|youtube|ytimg|openverse|theisapps/, r => r.abort());
    await ctx.addInitScript(st => {
      window.DAJE_E2E = true;
      if (st && !sessionStorage.getItem('__st')) {
        for (const k in st) localStorage.setItem(k, st[k]);
        sessionStorage.setItem('__st', '1');
      }
    }, opts.storage || null);
    const page = await ctx.newPage();
    page.on('dialog', d => d.accept());
    page.on('pageerror', e => problems.push('Seitenfehler: ' + e.message));
    page.on('console', m => {
      if (m.type() === 'error' && !/net::ERR|Failed to load resource/.test(m.text())) problems.push('Konsole: ' + m.text());
    });
    await page.goto(base + '?intro=0', { waitUntil: 'networkidle' });
    return { ctx, page };
  }
  const pick = async (p, list) => {
    for (let g = 1; g <= list.length; g++) await p.click(`[data-part="g${g}"] [data-ix-opt="${list[g - 1]}"]`);
  };

  const { ctx: c1, page: p } = await fresh();

  await step('Merkkasten: jede Tabellenzeile sichtbar, Kopf nur bei Trennzeile – Übung (Seitenspalte), Thema, alle Pakete (L1)', async () => {
    const r = await p.evaluate(() => {
      const host = document.createElement('div');
      host.className = 'listening-layout';
      host.innerHTML = '<div class="l-side"><details class="rule-card rule-fold" open><summary>x</summary><div class="rule-body" id="tt"></div></details></div>';
      document.getElementById('main').append(host);
      const tt = document.getElementById('tt');
      let tables = 0;
      const bad = [];
      for (const x of contentList('grammar'))
        for (const src of [x.grammar.rule, x.grammar.ruleHelp].filter(Boolean)) {
          const blocks = [];
          let cur = null;
          for (const l of src.split('\n'))
            if (/^\s*\|/.test(l)) (cur || blocks.push((cur = [])), cur.push(l));
            else cur = null;
          if (!blocks.length) continue;
          tt.innerHTML = ruleHTML(src, 'it');
          const tbs = tt.querySelectorAll('table');
          blocks.forEach((b, i) => {
            tables++;
            const want = b.filter(l => !/^\s*\|[\s:|-]*-[\s:|-]*$/.test(l)).length;
            const vis = [...tbs[i].querySelectorAll('tr')].filter(tr => tr.offsetHeight > 0 && getComputedStyle(tr.parentElement).display !== 'none').length;
            if (vis !== want) bad.push(x.id);
          });
        }
      host.remove();
      // Trennzeile → Kopf; ohne → keine thead
      const withSep = ruleHTML('| a | b |\n|---|---|\n| 1 | 2 |', 'it');
      const noSep = ruleHTML('| chi? | wer? |\n| che cosa? | was? |', 'it');
      return { tables, bad: bad.slice(0, 5), withSep: /<thead>/.test(withSep), noSep: /<thead>/.test(noSep) };
    });
    assert.ok(r.tables > 900, 'zu wenige Tabellen geprüft: ' + r.tables);
    assert.deepEqual(r.bad, [], 'Zeilen fehlen in: ' + r.bad);
    assert.equal(r.withSep, true);
    assert.equal(r.noSep, false);
  });

  await step('Zähler in Lücken statt Aufgaben; bei einer Aufgabe echter Fortschritt statt vollem Segment (UI8-02)', async () => {
    await p.evaluate(id => openListening(id), G);
    assert.equal(await p.textContent('#listen-answer-count'), '0 / 10 beantwortet');
    assert.equal(await p.locator('#qsteps.is-single').count(), 1);
    await pick(p, RIGHT.slice(0, 5));
    assert.equal(await p.textContent('#listen-answer-count'), '5 / 10 beantwortet');
    const w = await p.evaluate(() => document.querySelector('#qsteps .qprog-fill').style.width);
    assert.equal(w, '50%');
  });

  await step('Erstes Prüfen (Lernende): richtig/falsch und Erklärung, Lösung erst auf Wunsch; eine Hauptaktion; Leiste weg (LP-5, UI8-04)', async () => {
    await p.evaluate(id => {
      openListening(id);
      const s = lessonProgress();
      s.answers = {};
      s.checked = false;
      s.tries = 0;
      renderListening();
    }, G);
    const wrong = [...RIGHT];
    wrong[0] = 'lo';
    wrong[2] = 'il';
    await pick(p, wrong);
    await p.click('#listening-form .checkbar [type=submit]');
    const fb = p.locator('.listen-feedback').first();
    assert.equal(await fb.locator('.sol-list').isVisible(), false, 'Lösung schon beim ersten Prüfen sichtbar');
    assert.equal(await fb.locator('[data-sol-show]').count(), 1);
    assert.match(await p.textContent('.result-banner'), /Fehler wiederholen/);
    assert.match(await p.getAttribute('.result-banner [data-portal="retry-wrong"]', 'class'), /primary/);
    assert.equal(await p.locator('#listening-form .checkbar').isVisible(), false, 'Korrigieren-Leiste nach dem Prüfen');
    // Lösung aufdecken
    await fb.locator('[data-sol-show]').click();
    assert.equal(await fb.locator('.sol-list').isVisible(), true);
    // Fehler wiederholen → zweites Prüfen zeigt die Lösung gleich
    await p.click('.result-banner [data-portal="retry-wrong"]');
    assert.equal(await p.locator('#listening-form .checkbar [type=submit]').textContent(), 'Erneut prüfen');
    await p.click('[data-part="g1"] [data-ix-opt="lo"]');
    await p.click('#listening-form .checkbar [type=submit]');
    assert.equal(await p.locator('.listen-feedback .sol-list').first().isVisible(), true, 'Lösung nach dem zweiten Prüfen');
    assert.equal(await p.locator('[data-sol-show]').count(), 0);
  });

  await step('Auswahlaufgaben: richtige Antwort beim ersten Prüfen nicht verraten (LP-5)', async () => {
    const id = await p.evaluate(() => contentList('grammar').find(x => x.questions.length === 1 && x.questions[0].type === 'single_choice')?.id || contentList('listening').find(x => x.questions[0].type === 'single_choice').id);
    await p.evaluate(id => {
      openListening(id);
      setFocusMode(false);
      const s = lessonProgress();
      s.answers = {};
      s.checked = false;
      s.tries = 0;
      renderListening();
    }, id);
    const q = await p.evaluate(() => currentLesson().questions[0]);
    const wrongOpt = q.options.find(o => o.id !== q.correctOptionId).id;
    await p.click(`#q-${q.id} input[value="${wrongOpt}"]`, { force: true });
    await p.evaluate(() => checkListening());
    assert.equal(await p.locator(`#q-${q.id} .opt.is-correct`).count(), 0, 'richtige Antwort grün markiert');
    assert.equal(await p.locator(`#q-${q.id} .opt.is-wrong`).count(), 1);
  });

  await step('Lehrkräfte sehen die Lösung wie bisher sofort (LP-5)', async () => {
    await p.evaluate(id => {
      setPortalAudience('teach');
      openListening(id);
      const s = lessonProgress();
      s.answers = { q1: JSON.stringify({ g1: 'lo' }) };
      s.checked = false;
      s.tries = 0;
      checkListening();
    }, G);
    assert.equal(await p.locator('.listen-feedback .sol-list').first().isVisible(), true);
    await p.evaluate(() => setPortalAudience('learn'));
  });

  await step('Lücken: Hinweis bei fehlendem Akzent und einem falschen Buchstaben, Wertung bleibt falsch (UI8-16, S8-10)', async () => {
    await p.evaluate(() => {
      openListening('g-daje-202-003');
      setFocusMode(false);
      const s = lessonProgress();
      const q = currentLesson().questions[0];
      s.answers = { [q.id]: JSON.stringify({ g1: 'sona', g3: 'e' }) };
      s.checked = false;
      s.tries = 0;
      checkListening();
    });
    const t = await p.textContent('#listening-form fieldset.q .listen-feedback');
    assert.match(t, /Lücke 1: Ein Buchstabe stimmt noch nicht\.|Spazio 1: Una lettera/);
    assert.match(t, /Lücke 3: Prüfe den Akzent\.|Spazio 3: Controlla l’accento/);
    assert.equal(await p.locator('input.gap.is-near').count(), 2);
    assert.equal(await p.evaluate(() => lessonProgress().lastResult.correct), 0);
    assert.equal(await p.getAttribute('input.gap', 'autocorrect'), 'off');
  });

  await step('Hören: „Stelle noch einmal hören“ ab 3 s vor der Belegstelle, nur wo evidenceAt da ist (LP-9)', async () => {
    const r = await p.evaluate(() => {
      const x = contentList('listening').find(y => y.media?.type === 'youtube' && y.questions.some(q => q.evidenceAt !== undefined));
      openListening(x.id);
      setFocusMode(false);
      const s = lessonProgress();
      s.answers = {};
      s.checked = false;
      s.tries = 0;
      checkListening();
      const q = x.questions.find(q => q.evidenceAt !== undefined && q.type !== 'open_answer');
      return { n: x.questions.filter(q => q.evidenceAt !== undefined && q.type !== 'open_answer').length, qid: q.id, at: q.evidenceAt };
    });
    assert.equal(await p.locator('[data-evidence-at]').count(), r.n);
    const b = p.locator(`#q-${r.qid} [data-evidence-at]`);
    assert.equal(Number(await b.getAttribute('data-evidence-at')), Math.max(0, r.at - 3));
    await b.click();
    const src = await p.getAttribute('#youtube-container iframe', 'src');
    assert.match(src, new RegExp(`start=${Math.max(0, r.at - 3)}(&|$)`));
    assert.match(src, /autoplay=1/);
  });

  await step('Geprüfte Grammatik zählt: Wochenbalken, „heute n Übungen“ auf der Startseite, eigener Abschnitt mit Plural (S8-04)', async () => {
    await p.evaluate(() => nav('fortschritt'));
    const today = await p.evaluate(() => Number([...document.querySelectorAll('.week-bars .day-bar b')].at(-1).textContent));
    assert.ok(today >= 3, 'heute im Wochenbalken: ' + today);
    const t = await p.textContent('main');
    assert.match(t, /GRAMMATIK\s*\d+ Grammatikübung(en)? geprüft\./);
    assert.doesNotMatch(t, /1 Hörübungen/);
    await p.evaluate(() => nav('start'));
    assert.match(await p.textContent('.today-ex'), /^heute \d+ Übung(en)?$/);
  });

  await step('„Sitzt schon“ erst nach 7 Tagen; Startseite schlägt eine Wiederholung vor (LP-8)', async () => {
    const r = await p.evaluate(() => {
      const t = grTopics().find(t => t.items.length >= 3 && t.id !== 'ecco1-artikel-sg');
      const L = portalProfile().listening;
      const now = Date.now();
      // frisch geübt, 100 %: noch nicht „Sitzt schon“
      L[t.items[0].id] = { answers: {}, checked: true, attempts: 1, lastResult: { correct: 5, total: 5, at: new Date(now).toISOString() } };
      persistPortal();
      const fresh = skillsData().strong.some(g => g.t.id === t.id);
      // erstes Üben vor 10 Tagen, heute wieder 100 %: jetzt „Sitzt schon“
      L[t.items[1].id] = { answers: {}, checked: true, attempts: 1, lastResult: { correct: 4, total: 5, at: new Date(now - 10 * 864e5).toISOString() } };
      persistPortal();
      const settled = skillsData().strong.some(g => g.t.id === t.id);
      return { fresh, settled, topic: t.id };
    });
    assert.equal(r.fresh, false, 'frisch geübt schon „Sitzt schon“');
    assert.equal(r.settled, true, 'nach 10 Tagen nicht „Sitzt schon“');
    // Wiederholung: ein Thema, zuletzt vor 10 Tagen geübt
    const t2 = await p.evaluate(() => {
      const t = grTopics().filter(t => t.items.length >= 2).at(-1);
      const L = portalProfile().listening;
      Object.keys(L).forEach(k => {
        if (L[k].lastResult && grTopics().some(x => x.id !== t.id && x.items.some(i => i.id === k))) delete L[k].lastResult;
      });
      L[t.items[0].id] = { answers: {}, checked: true, attempts: 1, lastResult: { correct: 2, total: 5, at: new Date(Date.now() - 10 * 864e5).toISOString() } };
      persistPortal();
      nav('start');
      return t.id;
    });
    const cards = await p.$$eval('.next-card.is-review', l => l.map(b => b.dataset.lesson));
    assert.equal(cards.length, 1, 'keine Wiederholungskarte');
    assert.equal(await p.evaluate(([id, t]) => findTask(id).grammar.topic === t, [cards[0], t2]), true);
    assert.match(await p.textContent('.next-card.is-review .eyebrow'), /^Wiederholen/);
  });

  await step('Merkkasten-Sprache: Wahl wird gemerkt, Einstellung „Arbeitsanweisungen: Deutsch“ gilt (S8-12)', async () => {
    const shown = () => p.$eval('.rule-card [data-rule-body]:not([hidden])', e => e.dataset.ruleBody);
    await p.evaluate(id => openListening(id), G);
    assert.equal(await shown(), 'it');
    await p.click('.rule-card [data-rule-lang="de"]');
    await p.evaluate(id => openListening(id), 'g-ecco1-artikel-sg-l2');
    assert.equal(await shown(), 'de', 'Wahl nicht gemerkt');
    await p.evaluate(() => setInstrPref('target'));
    await p.evaluate(id => openListening(id), G);
    assert.equal(await shown(), 'it', 'Einstellung setzt die Wahl zurück');
    await p.evaluate(() => setInstrPref('de'));
    await p.evaluate(id => openListening(id), G);
    assert.equal(await shown(), 'de', 'Einstellung Deutsch wirkt nicht');
    await p.evaluate(() => setInstrPref('target'));
  });

  await step('Prüfungstraining ohne Übungen: für Lernende weder im Menü noch in der Suche, Seite mit ehrlichem Hinweis (S8-06)', async () => {
    const empty = await p.evaluate(() => document.documentElement.dataset.pruefung === 'leer');
    if (!empty) return; // es gibt freigegebene Übungen
    assert.equal(await p.locator('[data-nav="pruefung"]:visible').count(), 0);
    await p.evaluate(() => nav('pruefung'));
    assert.equal(await p.locator('[data-pt-level]').count(), 0);
    assert.match(await p.textContent('main'), /noch keine Übungen/);
  });

  await step('„Heute üben“ (Primo anno): keine toten Bedienelemente mehr (UI8-03)', async () => {
    await p.evaluate(() => nav('lernen'));
    assert.equal(await p.locator('main button:disabled:not([data-action="start"])').count(), 0);
    assert.equal(await p.locator('#target-language').count(), 0);
  });
  await c1.close();

  for (const [name, vp] of [
    ['iPhone 393×852', { width: 393, height: 852 }],
    ['iPhone SE 375×667', { width: 375, height: 667 }]
  ])
    await step(`${name}: Übung ohne Tab-Leiste, erste Aufgabe im ersten Bild, Korrigieren-Leiste ganz sichtbar (UI8-01)`, async () => {
      const { ctx, page } = await fresh({ viewport: vp, touch: true, storage: { 'daje-jahrgang-v1': '{"klasse":8}' } });
      await page.evaluate(id => openListening(id), G);
      await page.waitForTimeout(200);
      const m = await page.evaluate(() => {
        const r = s => document.querySelector(s)?.getBoundingClientRect();
        const tab = document.querySelector('.tabbar');
        return {
          opt: r('#listening-form fieldset.q .q-options').top,
          check: r('#listening-form .checkbar').bottom,
          tab: tab ? getComputedStyle(tab).visibility : 'none',
          vh: innerHeight
        };
      });
      assert.ok(m.opt < m.vh - 120, 'erste Antwortfläche zu tief: ' + m.opt);
      assert.ok(m.check <= m.vh, 'Korrigieren-Leiste abgeschnitten: ' + m.check);
      assert.notEqual(m.tab, 'visible', 'Tab-Leiste in der Übung');
      // Treffer-Test: Unter der Mitte des Knopfs liegt der Knopf selbst
      const hit = await page.evaluate(() => {
        const b = document.querySelector('#listening-form .checkbar [type=submit]');
        const r = b.getBoundingClientRect();
        return b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
      });
      assert.equal(hit, true, 'Korrigieren-Knopf verdeckt');
      // zurück: Tab-Leiste wieder da
      await page.click('.lesson-page > .back-link');
      await page.waitForTimeout(200);
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.tabbar')).visibility), 'visible');
      await ctx.close();
    });

  await step('Keine Seiten- oder Konsolenfehler', async () => {
    assert.deepEqual(problems, []);
  });

  await browser.close();
  server.close();
  const ok = results.filter(r => r[0] === 'ok').length;
  console.log(`\n${ok} von ${results.length} Prüfungen bestanden`);
  process.exit(ok === results.length ? 0 : 1);
})();
