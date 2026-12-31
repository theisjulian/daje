/* Browsertest Übungsseite, Grammatik und Hören (Build 8 und 9, UEBERGABE-OPUS.md 7k-b8-uebung, 7k-b9-uebung).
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
  if (process.env.NUR && !process.env.NUR.split(',').some(n => name.includes(n))) return; // Build 26: nur einzelne Prüfungen, z. B. NUR="B26"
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
    await page.addInitScript(FRAGE_JA);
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
            // Build 9: Eine fette erste Zeile (Spaltennamen) darf beim Stapeln verschwinden, wenn ihr Text als Etikett an den Zellen steht.
            const vis = [...tbs[i].querySelectorAll('tr')].filter(tr => !tr.closest('.rt-srhead')).filter(tr => (tr.offsetHeight > 0 && getComputedStyle(tr.parentElement).display !== 'none') || (tr.classList.contains('rt-headrow') && tbs[i].querySelector('td[data-label]'))).length;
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
      // Build 12 (S12-02): alle Lücken ausfüllen (unter der Hälfte wäre „noch nicht fertig“), übrige falsch
      s.answers = { [q.id]: JSON.stringify({ ...Object.fromEntries(q.gaps.map(g => [g.id, 'qqq'])), g1: 'sona', g3: 'e' }) };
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
      // Build 24 (L23-03): YouTube-Pakete haben offene Rechte; für die Lernenden-Ansicht des Players wie freigegeben behandeln
      window.DAJE_E2E_ALLE_HOEREN = true;
      const x = contentList('listening').find(y => y.media?.type === 'youtube' && y.questions.some(q => q.evidenceAt !== undefined));
      openListening(x.id);
      setFocusMode(false);
      const s = lessonProgress();
      // Build 21: eine Antwort selbst eintragen (vorher kam sie zufällig aus dem Schritt LP-5, der dieselbe Übung traf);
      // ganz leer prüft daje nicht („Noch nichts ausgefüllt“).
      const sc = x.questions.find(q => q.type === 'single_choice');
      s.answers = sc ? { [sc.id]: sc.options.find(o => o.id !== sc.correctOptionId).id } : {};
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
    await p.evaluate(() => (window.DAJE_E2E_ALLE_HOEREN = false));
  });

  await step('Geprüfte Grammatik zählt: Wochenbalken, „heute n Übungen“ auf der Startseite, eigener Abschnitt mit Plural (S8-04)', async () => {
    // Build 12 (S12-02): Die Hörübung oben wird leer geprüft und zählt nicht mehr → eine weitere Grammatikübung vollständig prüfen
    await p.evaluate(() => {
      openListening(contentList('grammar').find(x => x.id !== 'g-ecco1-artikel-sg-l1' && x.questions.every(q => q.type === 'gap_choice')).id);
      const s = lessonProgress();
      for (const q of currentLesson().questions) if (q.gaps) s.answers[q.id] = JSON.stringify(Object.fromEntries(q.gaps.map(g => [g.id, g.options ? g.options[0] : g.acceptedAnswers[0]])));
      s.checked = false;
      checkListening();
    });
    await p.evaluate(() => nav('fortschritt'));
    const today = await p.evaluate(() => Number([...document.querySelectorAll('.week-bars .day-bar b')].at(-1).textContent));
    assert.ok(today >= 3, 'heute im Wochenbalken: ' + today);
    const t = await p.textContent('main');
    assert.match(t, /Zuletzt geprüft/); // Build 60: die letzten Ergebnisse statt eines Zählsatzes
    assert.ok(await p.locator('.fs-letzte .listening-results > div').count() >= 3);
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

  /* ---------- Build 9 (UEBERGABE-OPUS.md 7k-b9-uebung) ---------- */
  // Misst alle Merkkasten-Tabellen im echten Rahmen (Übung: Seitenspalte bzw. Spalte; Thema: Karte).
  // Zu schmal = Zelle schmaler als ihr längstes Wort oder schmaler als ~4 Zeichen, obwohl der Inhalt breiter ist.
  const measureTables = (page, where) =>
    page.evaluate(async where => {
      if (where === 'uebung') openListening('g-ecco2-passati-contrasto-m1');
      else grGo('ecco2-passati-contrasto');
      await new Promise(r => setTimeout(r, 80));
      const card = document.querySelector('.rule-card');
      if (card.tagName === 'DETAILS') card.open = true;
      const body = card.querySelector('.rule-body:not([hidden])');
      const seen = new Set();
      const bad = [];
      let tables = 0;
      const probe = (td, css) => {
        const sp = document.createElement('span');
        sp.style.cssText = 'position:absolute;visibility:hidden;font:inherit;' + css;
        sp.innerHTML = td.innerHTML;
        td.append(sp);
        const w = sp.getBoundingClientRect().width;
        sp.remove();
        return w;
      };
      for (const x of contentList('grammar'))
        for (const src of [x.grammar.rule, x.grammar.ruleHelp].filter(Boolean)) {
          if (!/^\s*\|/m.test(src) || seen.has(src)) continue;
          seen.add(src);
          body.innerHTML = ruleHTML(ruleHoch(src), 'it'); // Build 63: wie in der App, am Handy hochkant
          const cw = body.getBoundingClientRect().width;
          for (const t of body.querySelectorAll('table')) {
            tables++;
            const sc = t.closest('.rule-scroll');
            const scrolls = sc.scrollWidth > sc.clientWidth + 1;
            if (!scrolls && t.getBoundingClientRect().width > cw + 2) bad.push(x.grammar.topic + ': breiter als die Karte');
            for (const tr of t.querySelectorAll('tr')) {
              if (!tr.offsetHeight || tr.closest('.rt-srhead')) continue; // Build 27: unsichtbarer Kopf nur für Bildschirmleser
              if (tr.offsetHeight > 400) bad.push(x.grammar.topic + ': Zeile ' + tr.offsetHeight + ' px hoch');
              for (const td of tr.children) {
                if (!td.textContent.trim()) continue;
                const cs = getComputedStyle(td);
                const w = td.getBoundingClientRect().width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
                const minc = probe(td, 'display:inline-block;width:min-content');
                const nat = probe(td, 'white-space:nowrap');
                if (w < minc - 1 || w < Math.min(nat, 36) - 1) bad.push(`${x.grammar.topic}: Zelle ${Math.round(w)} px („${td.textContent.trim().slice(0, 20)}“)`);
              }
            }
          }
        }
      return { tables, bad: [...new Set(bad)].slice(0, 6) };
    }, where);
  for (const [name, vp, touch, size] of [
    ['375 groß', { width: 375, height: 667 }, true, 'gross'],
    ['393', { width: 393, height: 852 }, true],
    ['834', { width: 834, height: 1194 }, true],
    ['1194 (Seitenspalte)', { width: 1194, height: 834 }, true],
    ['1440 (Seitenspalte)', { width: 1440, height: 900 }, false]
  ])
    await step(`Merkkasten-Tabellen ${name}: keine 0-px-Spalten, kein Buchstabe je Zeile, keine Zeile über 400 px (S9-02, N1)`, async () => {
      const { ctx, page } = await fresh({ viewport: vp, touch, storage: { 'daje-jahrgang-v1': '{"klasse":9}' } });
      if (size) await page.evaluate(s => (document.documentElement.dataset.textsize = s), size);
      for (const where of ['uebung', 'thema']) {
        const r = await measureTables(page, where);
        assert.ok(r.tables > 120, 'zu wenige Tabellen: ' + r.tables);
        assert.deepEqual(r.bad, [], where + ': ' + r.bad.join(' | '));
      }
      await ctx.close();
    });

  await step('Merkkasten: Kontrasttabelle auf iPhone als Karten mit Etikett, auf der Themenseite 50/50 (S9-02, N1)', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true });
    await page.evaluate(() => grGo('ecco2-passati-contrasto'));
    const m = await page.evaluate(() => {
      const t = document.querySelector('.rule-card .rule-body:not([hidden]) table');
      const td = t.querySelector('tr:not(.rt-headrow) td');
      return { cls: t.className, display: getComputedStyle(td).display, label: getComputedStyle(td, '::before').content };
    });
    assert.match(m.cls, /rt-long/);
    assert.equal(m.display, 'block');
    assert.equal(m.label, '"imperfetto"');
    await ctx.close();
    const { ctx: c2, page: p2 } = await fresh({ viewport: { width: 1440, height: 900 } });
    await p2.evaluate(() => grGo('ecco2-passati-contrasto'));
    const w = await p2.$$eval('.rule-card .rule-body:not([hidden]) table tr:nth-child(2) td', l => l.map(td => Math.round(td.getBoundingClientRect().width)));
    assert.ok(Math.abs(w[0] - w[1]) <= 2, 'Spalten nicht gleich breit: ' + w);
    await c2.close();
  });

  await step('Themenseite (Lehrkraft) 1280–1800 px: Übungstitel nie zerdrückt, Text nie unter den Knöpfen (N2)', async () => {
    for (const width of [1280, 1350, 1500, 1800]) {
      const { ctx, page } = await fresh({ viewport: { width, height: 900 } });
      const r = await page.evaluate(async () => {
        setPortalAudience('teach');
        grGo('ecco2-passati-contrasto');
        await new Promise(r => setTimeout(r, 80));
        let minT = 1e9, overlap = 0;
        for (const e of document.querySelectorAll('.gr-ex')) {
          const t = e.querySelector('.gr-ex-text').getBoundingClientRect();
          const a = e.querySelector('.gr-ex-actions').getBoundingClientRect();
          minT = Math.min(minT, t.width);
          for (const el of e.querySelectorAll('.gr-ex-text b, .gr-ex-text small')) {
            const s = el.getBoundingClientRect();
            if (a.width && s.right > a.left + 1 && s.left < a.right - 1 && s.bottom > a.top + 1 && s.top < a.bottom - 1) overlap++;
          }
        }
        return { minT: Math.round(minT), overlap };
      });
      assert.ok(r.minT >= 200, `${width}: Titelblock ${r.minT} px`);
      assert.equal(r.overlap, 0, `${width}: Text unter den Knöpfen`);
      await ctx.close();
    }
  });

  for (const [name, vp] of [
    ['iPhone quer 852×393', { width: 852, height: 393 }],
    ['iPhone Pro Max quer 932×430', { width: 932, height: 430 }],
    ['Stage Manager 700×600', { width: 700, height: 600 }]
  ])
    await step(`${name}: erste Aufgabe im ersten Bild, Korrigieren-Kapsel ≤ 56 px und im Bild (UI9-02, UI9-03)`, async () => {
      const { ctx, page } = await fresh({ viewport: vp, touch: true, storage: { 'daje-jahrgang-v1': '{"klasse":8}' } });
      await page.evaluate(id => openListening(id), G);
      await page.waitForTimeout(150);
      const m = await page.evaluate(() => {
        const r = s => document.querySelector(s).getBoundingClientRect();
        const c = r('#listening-form .checkbar');
        return { head: r('#listening-form fieldset.q .q-head').bottom, opt: r('#listening-form fieldset.q .q-options').top, cTop: c.top, cH: c.height, cBottom: c.bottom, cLeft: c.left, cW: c.width, fW: r('#listening-form').width, fBottom: r('#listening-form').bottom, dock: document.getElementById('listening-form').classList.contains('ex-dock'), vh: innerHeight, vw: innerWidth };
      });
      assert.ok(m.head < m.cTop, 'Aufgabenkopf unter der Leiste');
      assert.ok(m.opt < m.vh - 40, 'erste Antwort nicht im Bild: ' + m.opt);
      assert.ok(m.cH <= 56, 'Leiste zu hoch: ' + m.cH);
      assert.ok(m.cBottom <= m.vh, 'Leiste ragt aus dem Bild');
      // Build 15 (L15-08): iPhone quer behält die Kapsel rechts (weicht beim Scrollen aus); im Fenster (Stage Manager)
      // ist die Leiste eine deckende Werkzeugleiste über die ganze Aufgabenspalte
      if (vp.height <= 500) assert.ok(m.cLeft > m.vw / 2, 'Leiste nicht rechts');
      // Build 37 (D36-15): die Artikel-Liste steht ab 700 px zweispaltig – passt die Aufgabe ganz ins Bild, endet die
      // angedockte Leiste mit dem Formular (sticky) statt am unteren Rand
      else assert.ok(m.dock && (m.cBottom >= m.vh - 1 || m.cBottom >= m.fBottom - 1) && m.cW >= m.fW, 'Leiste nicht angedockt: ' + JSON.stringify(m));
      await ctx.close();
    });

  await step('Pro Max quer: Seitenleiste rückt um den sicheren Rand ein (UI9-02)', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 932, height: 430 }, touch: true });
    const found = await page.evaluate(() => {
      const hits = [];
      const walk = rules => {
        for (const r of rules) {
          if (r.cssRules) walk(r.cssRules);
          if (r.selectorText === '.sidebar' && /safe-area-inset-left/.test(r.style.paddingLeft)) hits.push('sidebar');
          if (r.selectorText === '.app-shell' && /safe-area-inset-left/.test(r.style.gridTemplateColumns)) hits.push('shell');
        }
      };
      for (const s of document.styleSheets) walk(s.cssRules);
      return hits;
    });
    assert.ok(found.includes('sidebar') && found.includes('shell'), 'Regel fehlt: ' + found);
    await ctx.close();
  });

  await step('Übungskopf: „Merken“ als Lesezeichen-Knopf 44 × 44 mit aria-pressed; Lektions-Etikett ganz sichtbar; kein „Italienisch“ (UI9-04, S9-19)', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 375, height: 667 }, touch: true });
    await page.evaluate(() => (document.documentElement.dataset.textsize = 'gross'));
    await page.evaluate(id => openListening(id), 'g-ecco2-passati-contrasto-m1');
    const b = page.locator('.lesson-head .save-icon');
    const box = await b.boundingBox();
    assert.ok(box.width >= 44 && box.height >= 44, 'Knopf zu klein');
    assert.equal(await b.getAttribute('aria-pressed'), 'false');
    assert.equal(await b.getAttribute('aria-label'), 'Merken');
    await b.click();
    assert.equal(await page.getAttribute('.lesson-head .save-icon', 'aria-pressed'), 'true');
    assert.equal(await page.evaluate(() => portalProfile().favorites.includes('listening:g-ecco2-passati-contrasto-m1')), true);
    const chips = await page.evaluate(() => {
      const head = document.querySelector('.lesson-head').getBoundingClientRect();
      return [...document.querySelectorAll('.lesson-chips > *')].map(c => ({ t: c.textContent, cut: c.getBoundingClientRect().right > head.right || c.scrollWidth > c.clientWidth + 1 }));
    });
    assert.ok(!chips.some(c => c.t === 'Italienisch'), 'Etikett „Italienisch“');
    assert.deepEqual(chips.filter(c => c.cut), [], 'abgeschnitten');
    assert.ok(chips.some(c => /Secondo anno · 1 · Ricordi/.test(c.t)));
    await ctx.close();
  });

  await step('Merkkasten-Sprache: Klasse 8/9 ohne eigene Wahl Deutsch; „Zielsprache“ ausdrücklich gewählt oder Lehrkraft → Italienisch (S9-11)', async () => {
    const shown = pg => pg.$eval('.rule-card [data-rule-body]:not([hidden])', e => e.dataset.ruleBody);
    for (const [st, want, teach] of [
      [{ 'daje-jahrgang-v1': '{"klasse":8}' }, 'de'],
      [{ 'daje-jahrgang-v1': '{"klasse":9}' }, 'de'],
      [{ 'daje-jahrgang-v1': '{"klasse":11}' }, 'it'],
      [{ 'daje-jahrgang-v1': '{"klasse":8}', 'daje-instr-v1': 'target' }, 'it'],
      [{ 'daje-jahrgang-v1': '{"klasse":8}' }, 'it', true]
    ]) {
      const { ctx, page } = await fresh({ storage: st });
      if (teach) await page.evaluate(() => setPortalAudience('teach'));
      await page.evaluate(id => openListening(id), G);
      assert.equal(await shown(page), want, JSON.stringify(st) + (teach ? ' Lehrkraft' : ''));
      if (want === 'de' && !teach) {
        await page.click('.rule-card [data-rule-lang="it"]');
        await page.evaluate(id => openListening(id), 'g-ecco1-artikel-sg-l2');
        assert.equal(await shown(page), 'it', 'Wahl nicht gemerkt');
      }
      await ctx.close();
    }
  });

  await step('Lösungsliste: falsche Lücken nummeriert wie die Liste, Folgewort grau und nicht fett; Rückmeldung in der Sprache der Oberfläche (S9-15, S9-16)', async () => {
    const { ctx, page } = await fresh();
    await page.evaluate(() => setInstrPref('target'));
    await page.evaluate(id => {
      openListening(id);
      setFocusMode(false);
      const s = lessonProgress();
      s.answers = {};
      s.checked = false;
      s.tries = 0;
      renderListening();
    }, G);
    const wrong = [...RIGHT];
    wrong[3] = 'la';
    wrong[6] = 'lo';
    await pick(page, wrong);
    await page.click('#listening-form .checkbar [type=submit]');
    const fb = page.locator('.listen-feedback').first();
    assert.match(await fb.locator('b').first().textContent(), /^Teilweise richtig$/, 'Rückmeldung nicht in der Sprache der Oberfläche');
    assert.equal(await fb.locator('[data-sol-show]').textContent(), 'Lösung zeigen');
    await fb.locator('[data-sol-show]').click();
    assert.equal(await fb.locator('[data-sol-show]').textContent(), 'Lösung ausblenden');
    const nums = await page.$$eval('#listening-form fieldset.q sup.gap-n', l => l.map(e => e.textContent));
    const vals = await fb.locator('.sol-list li').evaluateAll(l => l.map(e => e.getAttribute('value')));
    assert.deepEqual(nums, ['4', '7']);
    assert.deepEqual(vals, nums);
    const next = await fb.locator('.sol-list .sol-next').first().evaluate(e => ({ w: getComputedStyle(e).fontWeight, t: e.textContent }));
    assert.ok(Number(next.w) < 600, 'Folgewort fett');
    assert.ok(next.t.length > 0);
    // Anweisung bleibt in der Zielsprache
    assert.match(await page.textContent('#listening-form fieldset.q .q-prompt'), /Scegli/);
    await ctx.close();
  });

  await step('Inhalte: typografische Apostrophe, beide Genera bei essere, Person offen → beide Formen, sta’, Bedeutungs-Items, „Achte auf“ (UI9-18, FD-2, FD-4, FD-6, FD-11, FD-14)', async () => {
    const { ctx, page } = await fresh();
    const r = await page.evaluate(() => {
      const skip = new Set(['id', 'url', 'src', 'videoId', 'youtubeId', 'citation', 'format', 'kind', 'type']);
      const straight = [];
      const walk = (o, k, id) => {
        if (Array.isArray(o)) return o.forEach(v => walk(v, k, id));
        if (o && typeof o === 'object') return Object.entries(o).forEach(([kk, v]) => walk(v, kk, id));
        if (typeof o === 'string' && !skip.has(k) && !/^https?:/.test(o) && /[A-Za-zÀ-ÿ]'[A-Za-zÀ-ÿ]/.test(o)) straight.push(id + ' ' + k + ': ' + o.slice(0, 40));
      };
      for (const x of [...contentList('grammar'), ...contentList('listening')]) walk(x, '', x.id);
      const gap = (id, g, qi = 0) => findTask(id).questions[qi].gaps.find(v => v.id === g).acceptedAnswers;
      const masc = contentList('grammar').filter(x => x.questions.some(q => /usa la forma maschile|soggetto maschile|passato prossimo \(maschile\)|— (noi|io) \(maschile\)/.test(q.prompt + ' ' + (q.text || '')))).map(x => x.id);
      const meaningTopics = ['ecco2-passati-contrasto', 'ecco1-posizione-pronomi', 'ecco1-gia-ancora', 'ecco1-negazione-doppia', 'ecco2-cui', 'ecco2-chi-relativo', 'it11-si'];
      const meaning = meaningTopics.filter(t => !contentList('grammar').some(x => x.grammar.topic === t && x.questions.some(q => q.type === 'single_choice' && /^«.+»/.test(q.prompt))));
      return {
        straight: straight.slice(0, 5),
        g172: gap('g-daje-202-172', 'g2'),
        g101: gap('g-daje-202-101', 'g2'),
        g161: gap('g-daje-202-161', 'g17', 1),
        masc,
        sta: /sta’\/stai/.test(findTask('g-ecco1-imperativo-l1').grammar.rule),
        meaning
      };
    });
    assert.deepEqual(r.straight, [], 'gerade Apostrophe');
    assert.ok(r.g172.includes('abbiamo attraversato') && r.g172.includes('ho attraversato'));
    assert.ok(r.g101.includes('sono stata') && r.g101.includes('sono stato'));
    assert.deepEqual(r.g161, ['è morto', 'è morta']);
    assert.deepEqual(r.masc, [], 'nur männliche Form verlangt');
    assert.equal(r.sta, true, 'sta’ fehlt im Merkkasten');
    assert.deepEqual(r.meaning, [], 'ohne Bedeutungs-Item');
    // Offene Aufgabe einer Grammatikübung: Prüfpunkt nach dem Abgeben
    const id = await page.evaluate(() => contentList('grammar').find(x => x.questions.length === 1 && x.questions[0].type === 'open_answer').id);
    await page.evaluate(id => {
      openListening(id);
      const s = lessonProgress();
      s.answers = { [currentLesson().questions[0].id]: 'Una frase.' };
      s.checked = false;
      checkListening();
    }, id);
    assert.match(await page.textContent('.listen-feedback.open .oa-focus'), /^Achte auf: \S/);
    await ctx.close();
  });

  await step('Zuordnen in Gruppen: Satz nie zusammengedrückt, Knöpfe nie über dem Satz – 375/834/1194/1440 (Build 9, beim Prüfen gefunden)', async () => {
    for (const vp of [{ width: 375, height: 667 }, { width: 834, height: 1194 }, { width: 1194, height: 834 }, { width: 1440, height: 900 }]) {
      const { ctx, page } = await fresh({ viewport: vp, touch: vp.width < 1300 });
      const bad = await page.evaluate(async () => {
        const ids = contentList('grammar').filter(x => x.questions.some(q => q.type === 'categorize')).slice(0, 6).map(x => x.id);
        const out = [];
        for (const id of ids) {
          openListening(id);
          setFocusMode(false);
          await new Promise(r => setTimeout(r, 30));
          for (const row of document.querySelectorAll('.cat-row')) {
            if (!row.offsetHeight) continue; // Aufgabe im Fokus-Modus gerade nicht sichtbar
            const t = row.querySelector('.cat-text').getBoundingClientRect();
            const o = row.querySelector('.cat-opts').getBoundingClientRect();
            if (t.width < 150 || (o.top < t.bottom - 1 && o.left < t.right - 1)) out.push(`${id}: Satz ${Math.round(t.width)} px`);
          }
        }
        return [...new Set(out)].slice(0, 4);
      });
      assert.deepEqual(bad, [], vp.width + ' px');
      await ctx.close();
    }
  });

  await step('Prüfstand und Rechte getrennt: Hinweis für Lernende, Etiketten für Lehrkräfte, Wortlisten-Herkunft, Thema ohne Merkkasten, Quellenseite (Runde 10: IN-2, IN-3, IN-5, IN-8, IN-11)', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true });
    // Build 24 (L23-03): Lernende sehen nur Hörpakete mit geklärten Rechten (governo.it); Pakete mit offenen Rechten fehlen ganz
    await page.evaluate(() => { setPortalAudience('learn'); openListening('it-b2-gov-italofonia'); });
    assert.match(await page.$eval('.unchecked-note', e => e.textContent), /Noch nicht am Audio geprüft/);
    assert.equal(await page.$('.draftbar'), null, 'Lernende sehen keine Arbeitsfassung-Leiste');
    assert.doesNotMatch(await page.$eval('#main', e => e.textContent), /Arbeitsfassung|Rechte offen/);
    assert.equal(await page.evaluate(() => contentList('listening').some(x => x.id === 'eigen-roma-monumenti-e-luoghi-fa-4c9x' || x.id === 'it-a2-cucina-tiramisu')), false, 'Rechte offen → für Lernende ausgeblendet');
    await page.evaluate(() => nav('hoeren'));
    assert.ok((await page.$$('.lcard .flag-unchecked')).length >= 5, 'Karten der ungeprüften Hörübungen gekennzeichnet');
    await page.evaluate(() => { setPortalAudience('teach'); openListening('it-a2-cucina-tiramisu'); });
    const bar = await page.$eval('.draftbar', e => e.textContent);
    assert.match(bar, /noch nicht am Audio geprüft/);
    assert.match(bar, /Nutzungsrechte noch nicht geklärt/);
    await page.evaluate(() => openListening('eigen-roma-monumenti-e-luoghi-fa-4c9x'));
    assert.doesNotMatch(await page.$eval('.draftbar', e => e.textContent), /Audio/);
    await page.evaluate(() => nav('vokabeln'));
    await page.click('[data-ws="open"][data-vol="2"]');
    assert.match(await page.$eval('.ws-rights-note', e => e.textContent), /Rechte offen.*eingeführten Lehrwerk.*eigene Formulierungen/);
    await page.evaluate(() => setPortalAudience('learn'));
    await page.evaluate(() => nav('vokabeln'));
    await page.click('[data-ws="open"][data-vol="2"]');
    assert.equal(await page.$('.ws-rights-note'), null, 'Lernende sehen den Rechtehinweis nicht');
    // Build 57: jedes Thema hat einen Merkkasten
    assert.deepEqual(await page.evaluate(() => grTopics().filter(t => !t.rule).map(t => t.id)), [], 'Themen ohne Merkkasten');
    await page.evaluate(() => grGo('ecco2-messa-rilievo'));
    assert.equal(await page.$('.gr-norule'), null, 'Thema mit Merkkasten ohne Hinweis');
    await page.evaluate(() => nav('quellen'));
    const q = await page.$eval('#quellen-wortschatz', e => e.textContent) + (await page.$eval('#quellen-hoeren-ki', e => e.textContent));
    assert.match(q, /Vokabelverzeichnis des eingeführten Lehrwerks/);
    assert.doesNotMatch(q, /Cornelsen|Ecco più/);
    assert.match(q, /KI-Unterstützung/);
    assert.doesNotMatch(q, /Erklärungen, Beispielsätze und Übungen sind eigene Formulierungen/);
    await ctx.close();
  });

  // Build 12 (UI12-01): Zeilenhöhe 2,0 statt 1,8, damit übereinanderstehende Lücken (sichtbar 30 px) sich nicht mehr überlappen
  await step('Lückentext dichter (AL-01, UI12-01): Zeilenhöhe ≤ 2,0, Trefferfläche der Lücken 44 px, langer Text ≥ 18 % kürzer als mit 2,55 – 375×667 und 393×852', async () => {
    for (const vp of [{ width: 375, height: 667 }, { width: 393, height: 852 }]) {
      const { ctx, page } = await fresh({ viewport: vp, touch: true });
      for (const id of ['g-daje-b1b2-069', 'g-daje-b1b2-074']) {
        await page.evaluate(id => openListening(id, false), id);
        await page.waitForTimeout(150);
        const r = await page.evaluate(() => {
          const f = document.querySelector('#listening-form fieldset.q');
          const t = f.querySelector('.gap-text');
          const h = f.getBoundingClientRect().height;
          const lh = parseFloat(getComputedStyle(t).lineHeight) / parseFloat(getComputedStyle(t).fontSize);
          const hits = [...f.querySelectorAll('input.gap, .gc-o')].slice(0, 6).map(el => {
            if (el.tagName === 'INPUT') return el.getBoundingClientRect().height;
            const a = getComputedStyle(el, '::after');
            return el.getBoundingClientRect().height - parseFloat(a.top) - parseFloat(a.bottom);
          });
          // Gegenprobe: alte Zeilenhöhe 2,55 mit 38-px-Lücken (Stand Build 10)
          const st = document.createElement('style');
          st.textContent = '.lesson-page .gap-text{line-height:2.55!important} :root .lesson-page .q input.gap:not(.cell){height:38px!important;border-width:0!important;margin-block:0!important;vertical-align:1px!important} :root[data-skin] .lesson-page .gap-text .gc{margin-block:3px!important;padding:3px!important} .lesson-page .gap-text :is(.gc-o,.gc-pick){min-height:40px!important}';
          document.head.append(st);
          const old = f.getBoundingClientRect().height;
          st.remove();
          return { h, old, lh, hits };
        });
        assert.ok(r.lh <= 2, id + ': Zeilenhöhe ' + r.lh);
        assert.ok(r.h <= r.old * 0.82, `${id} ${vp.width}: ${Math.round(r.h)} statt ${Math.round(r.old)} px`);
        r.hits.forEach(v => assert.ok(v >= 44, id + ': Trefferfläche ' + v));
      }
      await ctx.close();
    }
  });

  await step('Lücken-Leiste über der Tastatur (AL-04): Lücke 3 / n, Akzente, ‹ ›, Fertig; Lücke bei ~30 % der sichtbaren Höhe – 375×667 und 393×852', async () => {
    for (const [vp, kb] of [[{ width: 375, height: 667 }, 260], [{ width: 393, height: 852 }, 336]]) {
      const { ctx, page } = await fresh({ viewport: vp, touch: true });
      await page.evaluate(() => openListening('g-daje-b1b2-069', false));
      await page.waitForTimeout(200);
      const g = page.locator('#listening-form input[data-part="g5"]');
      await g.scrollIntoViewIfNeeded();
      await g.tap();
      // Bildschirmtastatur nachgebildet: sichtbare Höhe kleiner (wie App mit resize = native bzw. visualViewport)
      await page.setViewportSize({ width: vp.width, height: vp.height - kb });
      await page.waitForTimeout(400);
      const m = () =>
        page.evaluate(() => {
          const a = document.activeElement.getBoundingClientRect();
          const b = document.getElementById('ll-bar');
          const br = b.getBoundingClientRect();
          return { part: document.activeElement.dataset.part, rel: a.top / (innerHeight - br.height), barTop: br.top, barBottom: br.bottom, vh: innerHeight, hidden: b.hidden, pos: b.querySelector('.ll-short').textContent, wide: document.documentElement.scrollWidth };
        });
      let r = await m();
      assert.equal(r.hidden, false, 'Leiste sichtbar');
      assert.equal(r.pos, '5 / 11');
      assert.ok(Math.abs(r.barBottom - r.vh) <= 1, 'Leiste an der Tastaturkante: ' + r.barBottom + '/' + r.vh);
      assert.ok(r.rel > 0.15 && r.rel < 0.45, 'Lücke bei ' + r.rel.toFixed(2));
      assert.ok(r.wide <= vp.width, 'kein waagerechtes Scrollen');
      await page.keyboard.type('x');
      await page.keyboard.press('Enter');
      await page.waitForTimeout(250);
      r = await m();
      assert.equal(r.part, 'g9');
      assert.ok(r.rel > 0.15 && r.rel < 0.45, 'nach Enter bei ' + r.rel.toFixed(2));
      await page.locator('#ll-bar [data-vb-key="è"]').tap();
      assert.equal(await page.evaluate(() => [document.activeElement.dataset.part, document.activeElement.value].join(':')), 'g9:è');
      assert.match(await page.evaluate(() => lessonProgress().answers.q1), /"g9":"è"/);
      await page.locator('#ll-bar [data-ll="next"]').tap();
      await page.waitForTimeout(150);
      assert.equal((await m()).part, 'g10');
      await page.locator('#ll-bar [data-ll="prev"]').tap();
      await page.waitForTimeout(150);
      assert.equal((await m()).pos, '6 / 11');
      await page.locator('#ll-bar [data-ll="done"]').tap();
      await page.waitForTimeout(200);
      assert.deepEqual(await page.evaluate(() => [document.activeElement.tagName, document.getElementById('ll-bar').hidden]), ['BODY', true]);
      await ctx.close();
    }
    // Maus und Trackpad: keine Leiste
    const { ctx, page } = await fresh();
    await page.evaluate(() => openListening('g-daje-b1b2-069', false));
    await page.click('#listening-form input[data-part="g2"]');
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => !document.getElementById('ll-bar') || document.getElementById('ll-bar').hidden), true);
    await ctx.close();
  });

  await step('Fortschritt in der Korrigieren-Leiste (AL-08): „n / m ausgefüllt“, nur der Stand (Build 13), Tipp → nächste leere Lücke; Tabelle „-zione“ ohne Umbruch (AL-19)', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true });
    await page.evaluate(() => openListening('g-daje-b1b2-069', false));
    await page.waitForTimeout(200);
    const s = () => page.$eval('#listening-form .checkbar .cb-prog-s', e => e.textContent);
    assert.equal(await s(), '0 / 11 ausgefüllt');
    assert.equal(await page.$eval('#listening-form .checkbar', e => e.classList.contains('is-early')), true);
    await page.evaluate(() => ['g1', 'g2'].forEach(k => { const el = document.querySelector(`[data-part="${k}"]`); el.value = 'x'; el.dispatchEvent(new Event('input', { bubbles: true })); }));
    await page.waitForTimeout(100);
    assert.equal(await s(), '2 / 11 ausgefüllt');
    const box = await page.$eval('#listening-form .checkbar', e => { const r = e.getBoundingClientRect(); return [r.bottom, innerHeight]; });
    assert.ok(box[0] <= box[1], 'Leiste im Bild');
    await page.tap('#listening-form .cb-prog');
    await page.waitForTimeout(250);
    assert.equal(await page.evaluate(() => document.activeElement.dataset.part), 'g3');
    // Build 13 (UI13-06): Die Korrigieren-Leiste zeigt nur den Stand; die Position („Lücke 3 von 11“) allein die Lücken-Leiste
    assert.equal(await page.$eval('#listening-form .cb-prog-t', e => e.textContent), '2 von 11 ausgefüllt');
    await page.setViewportSize({ width: 375, height: 667 });
    await page.evaluate(() => openListening('g-ecco2-avverbi-formazione-m2', false));
    await page.waitForTimeout(200);
    const td = await page.$$eval('.fill-table td.tf-affix', l => l.map(e => e.getBoundingClientRect().height));
    assert.ok(td.length >= 10, 'Affix-Zellen markiert');
    const one = await page.$eval('.fill-table td.tf-affix', e => e.getClientRects().length && e.firstChild && (() => { const r = document.createRange(); r.selectNodeContents(e); return r.getClientRects().length; })());
    assert.equal(one, 1, '„-zione“ in einer Zeile');
    await ctx.close();
  });

  /* ---------- Build 12 · Aufgabentypen (7k-b12-aufgaben) ---------- */
  const look = (skin, dark) => ({ 'ecco-look-v1': JSON.stringify({ skin, appearance: dark ? 'dark' : 'light', phase: 'auto' }) });
  const gapGeo = () =>
    [...document.querySelectorAll('#listening-form input.gap:not(.cell)')].map(i => {
      const r = i.getBoundingClientRect(), c = getComputedStyle(i);
      return { t: r.top + 5, b: r.bottom - 5, l: r.left + 5, r: r.right - 5, bw: [c.borderTopWidth, c.borderRightWidth, c.borderBottomWidth, c.borderLeftWidth].join(' '), w: r.width };
    });
  const overlaps = g => { let n = 0; for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) { const a = g[i], b = g[j]; if (Math.min(a.b, b.b) - Math.max(a.t, b.t) > 0 && Math.min(a.r, b.r) - Math.max(a.l, b.l) > 0) n++; } return n; };
  for (const [skin, dark] of [['daje', false], ['pop', false], ['glas', true], ['heft', true]])
    await step(`Lücken ${skin}${dark ? ' dunkel' : ''} (393 px): keine Überlappung, Fokus oben, vier gleiche Ränder (UI12-01, S12-06)`, async () => {
      const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true, storage: look(skin, dark) });
      for (const id of ['g-daje-202-015', 'g-daje-202-012']) {
        await page.evaluate(id => openListening(id, false), id);
        await page.waitForTimeout(250);
        const g = await page.evaluate(gapGeo);
        assert.ok(g.length >= 8, id + ': Lücken da');
        assert.equal(overlaps(g), 0, id + ': sichtbare Lücken überlappen nicht');
        assert.ok(g.every(x => new Set(x.bw.split(' ')).size === 1), id + ': alle vier Ränder gleich breit ' + g[0].bw);
        if (id === 'g-daje-202-012') assert.ok(Math.max(...g.map(x => x.w)) <= 0.5 * 393, id + ': Wortkasten-Lücke höchstens halbe Zeile (' + Math.round(Math.max(...g.map(x => x.w))) + ' px)');
        const top = await page.evaluate(() => {
          const i = document.querySelectorAll('#listening-form input.gap')[2];
          i.scrollIntoView({ block: 'center' });
          i.focus({ preventScroll: true });
          const r = i.getBoundingClientRect();
          // Unterkante (Fokusring) gehört der fokussierten Lücke, nicht der nächsten
          return document.elementFromPoint(r.left + r.width / 2, r.bottom - 6) === i && getComputedStyle(i).zIndex === '2';
        });
        assert.ok(top, id + ': Fokusring nicht verdeckt');
      }
      await ctx.close();
    });

  await step('Ordnen: ein Tausch gibt 6 von 8, „Fehler wiederholen“ lässt 6 Teile fest stehen, 2 Antipper genügen (S12-03)', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true });
    await page.evaluate(() => openListening('g-daje-202-032', false));
    await page.waitForTimeout(200);
    const q = await page.evaluate(() => currentLesson().questions[0]);
    const ids = q.items.map(i => i.id);
    [ids[2], ids[3]] = [ids[3], ids[2]];
    for (const id of ids) await page.click(`[data-ix-zone="pool"] [data-ix-item="${id}"]`);
    await page.evaluate(() => document.getElementById('listening-form').requestSubmit());
    await page.waitForTimeout(300);
    assert.equal(await page.$eval('.result-score', e => e.innerText.replace(/\s+/g, ' ')), '6 von 8');
    assert.match(await page.$eval('.listen-feedback', e => e.innerText), /6 \/ 8/);
    await page.click('[data-portal="retry-wrong"]');
    await page.waitForTimeout(300);
    assert.equal(await page.$$eval('.sb-slots .ix-chip.is-kept[disabled]', l => l.length), 6, '6 Teile fest');
    const frei = await page.$$eval('[data-ix-zone="pool"] [data-ix-item]', l => l.map(e => e.dataset.ixItem));
    assert.equal(frei.length, 2);
    for (const id of q.items.map(i => i.id).filter(i => frei.includes(i))) await page.click(`[data-ix-zone="pool"] [data-ix-item="${id}"]`);
    assert.equal(await page.evaluate(id => TheisContent.scoreAnswer(currentLesson().questions[0], lessonProgress().answers[id]).got, q.id), 8);
    await page.evaluate(() => document.getElementById('listening-form').requestSubmit());
    await page.waitForTimeout(300);
    assert.equal(await page.$eval('.result-score', e => e.innerText.replace(/\s+/g, ' ')), '8 von 8');
    await ctx.close();
  });

  await step('Lesetext ohne Leerzeichen bricht um, keine seitliche Verschiebung (S12-04)', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true });
    await page.evaluate(() => openListening('g-daje-202-009', false));
    await page.waitForTimeout(250);
    assert.ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= 393);
    await ctx.close();
  });

  await step('Wortkasten klein (Großschreibung verrät nichts), am Satzanfang groß eingesetzt, „più volte“ blasst nicht aus (FD-01, FD-11)', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 1194, height: 834 }, touch: true });
    await page.evaluate(() => openListening('g-ecco1-domande-m1', false));
    await page.waitForTimeout(250);
    const bank = await page.$$eval('[data-ix-word]', l => l.map(e => e.textContent));
    assert.ok(bank.length >= 10 && bank.every(w => w === w.toLocaleLowerCase()), 'alle klein: ' + bank.join('|'));
    await page.click('#listening-form input[data-part="g1"]');
    await page.click('[data-ix-word="come"]');
    assert.equal(await page.$eval('input[data-part="g1"]', e => e.value), 'Come');
    // Eigennamen bleiben groß
    await page.evaluate(() => openListening('g-daje-b1b2-081', false));
    await page.waitForTimeout(200);
    assert.ok((await page.$$eval('[data-ix-word]', l => l.map(e => e.textContent))).includes('Europeana'), 'Europeana bleibt groß');
    await page.evaluate(() => openListening('g-daje-202-053', false));
    await page.waitForTimeout(200);
    const w = await page.$eval('[data-ix-word]', e => e.dataset.ixWord);
    await page.click('#listening-form input.gap');
    await page.click(`[data-ix-word="${w}"]`);
    assert.equal(await page.$eval(`[data-ix-word="${w}"]`, e => e.classList.contains('is-used')), false);
    await ctx.close();
  });

  await step('Satzbau: erste Kachel klein, Schlusspunkt fest am Zeilenende, Bewertung unverändert (FD-04)', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true });
    await page.evaluate(() => openListening('g-ecco1-gia-ancora-s1', false));
    await page.waitForTimeout(250);
    const q = await page.evaluate(() => currentLesson().questions[0]);
    const tiles = await page.$$eval('#q-' + q.id + ' [data-ix-item]', l => Object.fromEntries(l.map(e => [e.dataset.ixItem, e.textContent])));
    assert.equal(tiles[q.items[0].id], q.items[0].text.charAt(0).toLowerCase() + q.items[0].text.slice(1));
    assert.ok(Object.values(tiles).every(t => !/[.!?]$/.test(t)), 'kein Satzzeichen auf einer Kachel');
    assert.equal(await page.$eval('#q-' + q.id + ' .sb-line', e => e.dataset.end), '.');
    for (const it of q.items) await page.click(`#q-${q.id} [data-ix-zone="pool"] [data-ix-item="${it.id}"]`);
    assert.equal(await page.evaluate(id => TheisContent.assessAnswer(currentLesson().questions[0], lessonProgress().answers[id]), q.id), true);
    await ctx.close();
  });

  await step('Körbe iPad quer: Korbspalte rechts neben den Wörtern, mitlaufend, Wort landet sichtbar, × legt zurück (S12-10, UI12-13, L5)', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 1194, height: 834 }, touch: true });
    // mit Merkkasten (schmale Spalte): Körbe über den Wörtern, beide so breit wie die Aufgabe
    await page.evaluate(() => openListening('g-daje-202-006', false));
    await page.waitForTimeout(300);
    const schmal = await page.evaluate(() => { const b = e => document.querySelector(e).getBoundingClientRect(); return b('.cat-offen').width / b('.cat-koerbe').width; });
    assert.ok(schmal > 0.95, 'Wörter nur ' + Math.round(schmal * 100) + ' % breit');
    // ohne Merkkasten (breite Spalte): nebeneinander
    await page.evaluate((id => { const t = contentList('grammar').find(x => x.id === id).grammar.topic; contentList('grammar').filter(x => x.grammar.topic === t).forEach(x => (delete x.grammar.rule, delete x.grammar.ruleHelp)); }), 'g-daje-202-006');
    await page.evaluate(() => openListening('g-daje-202-006', false));
    await page.waitForTimeout(300);
    const g = await page.evaluate(() => {
      const o = document.querySelector('.cat-offen').getBoundingClientRect(), k = document.querySelector('.cat-korb-spalte').getBoundingClientRect();
      return { modus: document.querySelector('[data-cat-modus]').dataset.catModus, rechts: k.left >= o.right, pos: getComputedStyle(document.querySelector('.cat-korb-spalte')).position };
    });
    assert.deepEqual(g, { modus: 'koerbe', rechts: true, pos: 'sticky' });
    await page.evaluate(() => { const r = [...document.querySelectorAll('.cat-offen .cat-row')].at(-1); r.scrollIntoView({ block: 'center' }); });
    await page.locator('.cat-offen .cat-row').last().locator('.cat-opt').first().click();
    await page.waitForTimeout(400);
    const sicht = await page.evaluate(() => { const k = document.querySelector('.cat-korb'); const r = k.querySelector('.cat-row').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && getComputedStyle(k.querySelector('.cat-opts')).display === 'none'; });
    assert.ok(sicht, 'Wort im Korb sichtbar, ohne Auswahlleiste');
    await page.click('.cat-korb .cat-weg');
    await page.waitForTimeout(150);
    assert.equal(await page.$$eval('.cat-korb .cat-row', l => l.length), 0);
    assert.equal(await page.evaluate(() => lessonProgress().answers.q1 || ''), '');
    await ctx.close();
  });

  await step('Zuordnen Laptop: Spalten 1:1, keine Silbentrennung auf den Karten (S12-13)', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 1440, height: 900 } });
    await page.evaluate(() => openListening('g-daje-202-022', false));
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => ({ h: getComputedStyle(document.querySelector('.mt-pool .ix-chip')).hyphens, rows: document.querySelector('.mt-rows').getBoundingClientRect().width, pool: document.querySelector('.mt-pool').getBoundingClientRect().width }));
    assert.equal(r.h, 'manual');
    assert.ok(Math.abs(r.rows - r.pool) < 30, JSON.stringify(r));
    await ctx.close();
  });

  // ---------- Build 12 · Leisten (7k-b12-leisten) ----------
  await step('S12-01: iPhone SE – Wortkasten-Lücke am unteren Rand öffnet beim ersten Antippen das Wortblatt, keine Lücken-Leiste ohne Tastatur', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 375, height: 667 }, touch: true });
    await page.evaluate(() => openListening('g-daje-202-012', false));
    await page.waitForTimeout(300);
    // Lücke 1 an den unteren Rand (wie beim Öffnen auf dem SE, dort unter der Korrigieren-Leiste im sicheren Bereich);
    // hier ohne sicheren Bereich die Leiste aus dem Weg nehmen, geprüft wird nur die Lücken-Leiste.
    // Auf dem Gerät schieben Statusleiste/sicherer Rand die erste Lücke an den unteren Rand – hier per Abstand nachgestellt.
    await page.addStyleTag({ content: '#listening-form .checkbar{position:static!important}' });
    await page.evaluate(() => { const g = document.querySelector('#listening-form input.gap'); const d = innerHeight - 26 - g.getBoundingClientRect().top; if (d > 0) document.getElementById('listening-form').style.marginTop = d + 'px'; else window.scrollBy(0, -d); });
    await page.waitForTimeout(200);
    const r = await page.evaluate(() => { const el = document.querySelector('#listening-form input.gap'); const g = el.getBoundingClientRect(); const y = (g.top + Math.min(g.bottom, innerHeight)) / 2; const x = g.left + g.width / 2; return { t: g.top, x, y, im: el.inputMode, hit: document.elementFromPoint(x, y) === el }; });
    assert.equal(r.im, 'none', 'Testannahme: Wortkasten im Streifen-Modus');
    assert.ok(r.t > 667 - 60 && r.hit, 'Testannahme: Lücke am unteren Rand und antippbar ' + JSON.stringify(r));
    await page.touchscreen.tap(r.x, r.y);
    await page.waitForTimeout(400);
    const z = await page.evaluate(() => ({ blatt: !!document.querySelector('dialog.ix-blatt.blatt-woerter[open]'), leiste: !!document.getElementById('ll-bar') && !document.getElementById('ll-bar').hidden }));
    assert.deepEqual(z, { blatt: true, leiste: false });
    await ctx.close();
  });

  await step('S12-08: Fokus-Modus + Sortierstapel – Pfeile ‹ › mit Namen statt zweitem „Zurück/Weiter“-Paar; „Weiter“ erst kräftig, wenn der Stapel fertig ist', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true });
    await page.evaluate(() => openListening('g-daje-b1b2-056', false));
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => {
      const nav = document.querySelector('#listening-form fieldset.q.is-current .cat-nav');
      const bs = [...nav.querySelectorAll('button')].map(b => ({ t: b.textContent.trim(), n: b.getAttribute('aria-label'), h: b.getBoundingClientRect().height, w: b.getBoundingClientRect().width }));
      const weiter = getComputedStyle(document.querySelector('.focus-nav [data-focus="next"]')).backgroundColor;
      return { bs, weiter };
    });
    assert.deepEqual(r.bs.map(b => b.t), ['‹', '›']);
    assert.deepEqual(r.bs.map(b => b.n), ['Vorige Karte', 'Nächste Karte']);
    r.bs.forEach(b => assert.ok(b.h >= 44 && b.w >= 44, 'Pfeil zu klein ' + JSON.stringify(b)));
    assert.match(r.weiter, /rgba\(0, 0, 0, 0\)|transparent/, '„Weiter“ kräftig, obwohl Wörter offen sind: ' + r.weiter);
    await ctx.close();
  });

  await step('S12-09: Hören im Fokus-Modus – Fragen zum Hördurchgang vorab lesen (Liste unter dem Player, Antippen springt zur Frage)', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true });
    await page.evaluate(() => { window.DAJE_E2E_ALLE_HOEREN = true; } );
    await page.evaluate(() => openListening('it-a2-conoscere-italia', false));
    await page.waitForTimeout(400);
    // erste Frage eines Durchgangs mit mehreren Fragen (z. B. „Primo ascolto“)
    const start = await page.evaluate(() => { const ph = currentLesson().questions.map(q => (q.prompt.match(QUESTION_PHASE) || [])[1]); return ph.findIndex((p, i) => p && ph.filter(x => x === p).length > 1 && ph.indexOf(p) === i); });
    assert.ok(start >= 0, 'Testannahme: Durchgang mit mehreren Fragen');
    await page.evaluate(i => showFocus(i), start);
    await page.waitForTimeout(200);
    const r = await page.evaluate(start => {
      const v = document.querySelector('.ex-vorschau');
      const box = document.querySelector('.media-box');
      const x = currentLesson();
      const phase = x.questions[start].prompt.match(QUESTION_PHASE)[1];
      const n = x.questions.filter(q => (q.prompt.match(QUESTION_PHASE) || [])[1] === phase).length;
      return { da: !!v, nach: !!v && box.nextElementSibling === v, n: v ? v.querySelectorAll('[data-focus-go]').length : 0, soll: n, sum: v?.querySelector('summary').textContent };
    }, start);
    assert.ok(r.da && r.nach && r.n === r.soll && r.n > 1, JSON.stringify(r));
    await page.locator('.ex-vorschau summary').tap();
    await page.locator('.ex-vorschau [data-focus-go]').nth(1).tap();
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => document.querySelector('#listening-form fieldset.q.is-current').dataset.index), String(start + 1));
    // Alle auf einmal: keine Vorschau (die Fragen stehen ohnehin da)
    await page.click('[data-focus="off"]');
    await page.waitForTimeout(250);
    assert.equal(await page.locator('.ex-vorschau').count(), 0);
    await page.click('[data-focus="on"]');
    await ctx.close();
  });

  await step('S12-11: Verben-Tabelle (SE) – Tabelle nach der Wahl im Bild, Lücken-Leiste „Feld 2 von 6“, Akzent und › über der Tastatur', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 375, height: 667 }, touch: true });
    await page.evaluate(() => nav('verben'));
    await page.waitForTimeout(300);
    await page.click('[data-vb="mode"][data-v="quiz"]');
    await page.click('[data-vb="mode"][data-v="table"]');
    await page.waitForTimeout(500);
    const t = await page.evaluate(() => ({ t: document.querySelector('[data-vb-in="0"]').getBoundingClientRect().top, b: document.querySelector('[data-vb-in="5"]').getBoundingClientRect().bottom }));
    assert.ok(t.t > 0 && t.b <= 667, 'Tabelle nicht im Bild: ' + JSON.stringify(t));
    await page.locator('[data-vb-in="1"]').tap();
    await page.setViewportSize({ width: 375, height: 667 - 260 });
    await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => !document.getElementById('ll-bar').hidden && document.querySelector('#ll-bar .ll-long').textContent), 'Feld 2 von 6');
    await page.locator('#ll-bar [data-vb-key="ò"]').tap();
    await page.locator('#ll-bar [data-ll="next"]').tap();
    await page.waitForTimeout(150);
    assert.deepEqual(await page.evaluate(() => [document.querySelector('[data-vb-in="1"]').value, document.activeElement.dataset.vbIn]), ['ò', '2']);
    await ctx.close();
  });

  await step('UI12-09/10: Lücken-Leiste – Position für VoiceOver lesbar, Akzente mit Namen, alle Ziele 44 px hoch ohne tote Lücke; Mini-Player-× 44 × 44', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 375, height: 667 }, touch: true });
    await page.evaluate(() => openListening('g-daje-b1b2-069', false));
    await page.waitForTimeout(200);
    const g = page.locator('#listening-form input[data-part="g3"]');
    await g.scrollIntoViewIfNeeded();
    await g.tap();
    await page.waitForTimeout(250);
    const r = await page.evaluate(() => {
      const bar = document.getElementById('ll-bar');
      const long = bar.querySelector('.ll-long');
      const keys = [...bar.querySelectorAll('.ll-key')];
      const all = [...bar.querySelectorAll('button')].filter(b => b.checkVisibility()).map(b => Math.round(b.getBoundingClientRect().height));
      const gaps = keys.slice(1).map((k, i) => Math.round(k.getBoundingClientRect().left - keys[i].getBoundingClientRect().right));
      return { long: getComputedStyle(long).display !== 'none' && long.textContent, labels: keys.map(k => k.getAttribute('aria-label')), all, gaps, kw: Math.min(...keys.map(k => k.getBoundingClientRect().width)), wide: document.documentElement.scrollWidth };
    });
    assert.equal(r.long, 'Lücke 3 von 11');
    assert.deepEqual(r.labels, ['a mit Gravis', 'e mit Gravis', 'e mit Akut', 'i mit Gravis', 'o mit Gravis', 'u mit Gravis']);
    r.all.forEach(h => assert.ok(h >= 44, 'Ziel ' + h + ' px hoch'));
    r.gaps.forEach(x => assert.ok(x <= 0.5, 'tote Lücke zwischen Akzenten: ' + x));
    assert.ok(r.kw >= 30 && r.wide <= 375, 'Akzent ' + r.kw + ' px breit / Seite ' + r.wide);
    await page.evaluate(() => { document.activeElement.blur(); document.getElementById('ex-mini-video-zu')?.remove(); });
    await page.evaluate(() => { window.DAJE_E2E_ALLE_HOEREN = true; } );
    await page.evaluate(() => openListening('it-a2-conoscere-italia', false));
    await page.waitForTimeout(300);
    await page.evaluate(() => { document.getElementById('youtube-container').innerHTML = '<iframe src="about:blank" title="x"></iframe>'; window.scrollTo(0, 1500); });
    await page.waitForTimeout(400);
    const x = await page.evaluate(() => { const b = document.getElementById('ex-mini-video-zu'); const r = b.getBoundingClientRect(); return [!b.hidden, Math.round(r.width), Math.round(r.height)]; });
    assert.deepEqual(x, [true, 44, 44]);
    await ctx.close();
  });

  await step('UI12-14: Haptik bei Karte aus dem Blatt, Wort aus dem Wortblatt, Kategorie im Stapel (nur App: window.dajeHaptik)', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true });
    await page.evaluate(() => { window.__h = []; window.dajeHaptik = a => window.__h.push(a); });
    await page.evaluate(() => openListening('g-daje-202-022', false));
    await page.waitForTimeout(300);
    await page.locator('[data-ix-slot]:visible').first().tap({ force: true });
    await page.locator('dialog.ix-blatt[open] [data-blatt-karte]').first().tap();
    await page.keyboard.press('Escape');
    await page.evaluate(() => openListening('g-daje-202-012', false));
    await page.waitForTimeout(300);
    await page.locator('#listening-form input.gap').first().tap();
    await page.locator('dialog.ix-blatt[open] [data-blatt-wort]').first().tap();
    await page.keyboard.press('Escape');
    await page.evaluate(() => openListening('g-daje-202-006', false));
    await page.waitForTimeout(300);
    await page.locator('#listening-form .cat-row.is-jetzt .cat-opt').first().tap();
    await page.waitForTimeout(250);
    const h = await page.evaluate(() => window.__h);
    assert.ok(h.filter(a => a === 'auswahl').length >= 3, 'Haptik: ' + JSON.stringify(h));
    await ctx.close();
  });

  /* ---------- Build 13 · Übung (7k-b13-uebung) ---------- */
  const SE = { width: 375, height: 667 };
  const I16 = { width: 393, height: 852 };

  await step('B13 R13-02/R13-15: Ordnen auf dem iPhone – nach der Korrektur Grün/Rot und ✓/✕ je Satz; Sätze bis 3 Zeilen, längere über „Ganze Sätze zeigen“', async () => {
    const { ctx, page } = await fresh({ viewport: SE, touch: true });
    await page.evaluate(() => openListening('g-daje-202-032', false));
    await page.waitForTimeout(200);
    const q = await page.evaluate(() => currentLesson().questions[0]);
    const ids = q.items.map(i => i.id);
    [ids[3], ids[4]] = [ids[4], ids[3]];
    for (const id of ids) await page.click(`[data-ix-zone="pool"] [data-ix-item="${id}"]`);
    // vor der Korrektur: kein Satz mit „…“ gekürzt (alle ≤ 3 Zeilen)
    const clip = await page.$$eval('.sq-line .sq-text', l => l.filter(t => t.scrollHeight > t.clientHeight + 1).length);
    assert.equal(clip, 0, 'Satz in der Reihenfolge abgeschnitten');
    await page.evaluate(() => document.getElementById('listening-form').requestSubmit());
    await page.waitForTimeout(300);
    const r = await page.$$eval('.sq-line .sq-item', l => l.map(e => ({ c: e.classList.contains('is-correct') ? 'ok' : e.classList.contains('is-wrong') ? 'bad' : '-', bg: getComputedStyle(e).backgroundColor, bc: getComputedStyle(e).borderTopColor, m: getComputedStyle(e, '::after').content })));
    assert.equal(r.filter(x => x.c === 'bad').length, 2, JSON.stringify(r));
    const weiss = c => /rgb\(255, 255, 255\)/.test(c);
    r.forEach(x => assert.ok(!weiss(x.bg) && x.m.includes(x.c === 'ok' ? '✓' : '✕'), 'ohne Farbe/Marke: ' + JSON.stringify(x)));
    assert.notEqual(r.find(x => x.c === 'ok').bc, r.find(x => x.c === 'bad').bc, 'Grün und Rot gleich');
    // lange Sätze (g-daje-b1b2-110): drei Zeilen, dann „Ganze Sätze zeigen“
    await page.evaluate(() => openListening('g-daje-b1b2-110', false));
    await page.waitForTimeout(200);
    const qi = await page.evaluate(() => currentLesson().questions.findIndex(q => q.type === 'ordering' && q.items.some(i => i.text.length > 200)));
    assert.ok(qi >= 0);
    const box = `#listening-form fieldset.q[data-index="${qi}"]`;
    if (await page.evaluate(() => document.getElementById('listening-form').classList.contains('focus'))) await page.evaluate(i => showFocus(i), qi);
    const lang = await page.evaluate(i => currentLesson().questions[i].items.slice().sort((a, b) => b.text.length - a.text.length)[0].id, qi);
    await page.click(`${box} [data-ix-zone="pool"] [data-ix-item="${lang}"]`);
    await page.waitForTimeout(150);
    const mehr = page.locator(`${box} .sq-mehr`);
    assert.ok(await mehr.isVisible(), '„Ganze Sätze zeigen“ fehlt');
    const zu = await page.$eval(`${box} .sq-line .sq-text`, t => [t.scrollHeight > t.clientHeight + 1, Math.round(t.clientHeight / parseFloat(getComputedStyle(t).lineHeight))]);
    assert.deepEqual(zu, [true, 3], 'nicht auf 3 Zeilen gekürzt');
    await mehr.tap();
    assert.equal(await page.$eval(`${box} .sq-line .sq-text`, t => t.scrollHeight > t.clientHeight + 1), false, 'nach „Ganze Sätze zeigen“ noch gekürzt');
    assert.equal(await mehr.getAttribute('aria-expanded'), 'true');
    await ctx.close();
  });

  await step('B13 UI13-02: Fokus-Modus – Werkzeuge stehen IN der Aufgaben-Leiste unten (keine freie Kapsel), nichts Sichtbares darunter verdeckt – SE, 16 Pro, sehr groß', async () => {
    for (const [vp, gross] of [[SE, false], [I16, true], [SE, true]]) {
      const storage = { 'daje-fokus-v1': '1' };
      if (gross) storage['ecco-look-v1'] = JSON.stringify({ skin: 'daje', appearance: 'light', phase: 'auto', textSize: 'sehrgross' });
      const { ctx, page } = await fresh({ viewport: vp, touch: true, storage });
      for (const id of ['g-it13-leseverstehen-s1', 'g-daje-b1b2-056', 'g-daje-202-014']) {
        await page.evaluate(id => openListening(id, false), id);
        await page.waitForTimeout(250);
        for (const y of [0, 300, 600, 900]) {
          await page.evaluate(y => scrollTo(0, y), y);
          await page.waitForTimeout(80);
          const r = await page.evaluate(() => {
            const nav = document.querySelector('#listening-form > .focus-nav');
            const n = nav.getBoundingClientRect();
            const k = document.getElementById('ex-kopf');
            const oben = k && !k.hidden ? k.getBoundingClientRect().bottom : 0; // schlanker Kopf deckt oben ab
            const wz = document.getElementById('ex-werkzeuge');
            const bad = [];
            for (const e of document.querySelectorAll('#listening-form fieldset.q.is-current :is(label.opt, button, .cat-opt, input:not([type=radio]))')) {
              const b = e.getBoundingClientRect();
              if (!b.width || b.bottom <= oben + 1 || b.top >= n.top - 1 || b.top >= innerHeight) continue; // ganz unter einer deckenden Leiste: unsichtbar
              const y = (Math.max(b.top, oben) + Math.min(b.bottom, n.top)) / 2;
              const h = document.elementFromPoint(b.left + b.width / 2, y);
              if (h && !e.contains(h) && !h.contains(e)) bad.push((e.innerText || e.className).trim().slice(0, 24) + ' → ' + h.className);
            }
            return { frei: !!document.querySelector('.ex-werkzeuge.is-frei'), inNav: !!wz && nav.contains(wz), pos: getComputedStyle(nav).position, unten: Math.round(innerHeight - n.bottom), rechts: Math.round(n.right), vw: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth, bad };
          });
          assert.ok(!r.frei && r.inNav && r.pos === 'sticky', `${vp.width}: ${JSON.stringify(r)}`);
          assert.ok(r.sw <= r.vw + 1, `${vp.width}${gross ? ' groß' : ''}: seitlich scrollbar ${JSON.stringify(r)}`);
          assert.deepEqual(r.bad, [], `${vp.width}${gross ? ' groß' : ''} ${id}: verdeckt`);
        }
        const zahl = await page.$eval('#listening-form > .focus-nav .focus-count', e => e.scrollWidth <= e.clientWidth + 1);
        assert.ok(zahl, `${vp.width}${gross ? ' groß' : ''}: Position „n von m“ abgeschnitten`);
      }
      // Weiter → nächste Aufgabe, Werkzeuge bleiben in der Leiste
      await page.locator('[data-focus="next"]').tap();
      await page.waitForTimeout(150);
      assert.ok(await page.evaluate(() => document.querySelector('#listening-form > .focus-nav').contains(document.getElementById('ex-werkzeuge'))), 'Werkzeuge nach „Weiter“ weg');
      assert.equal(await page.textContent('.focus-count .fn-lang'), 'Aufgabe 2 von 3');
      await ctx.close();
    }
  });

  await step('B13 UI13-05/06/12: iPhone – eine Leistenform, einzeilig auch ohne Zähler; Leiste bis zum unteren Rand; bei sehr großer Schrift „Korrigieren“ (Name bleibt lang)', async () => {
    for (const gross of [false, true]) {
      const storage = { 'daje-fokus-v1': '0' };
      if (gross) storage['ecco-look-v1'] = JSON.stringify({ skin: 'daje', appearance: 'light', phase: 'auto', textSize: 'sehrgross' });
      const { ctx, page } = await fresh({ viewport: SE, touch: true, storage });
      for (const id of ['g-daje-202-022', 'g-it12-sprachmittlung-s2', 'g-daje-202-015', 'g-daje-202-032']) {
        await page.evaluate(id => openListening(id, false), id);
        await page.waitForTimeout(250);
        const r = await page.evaluate(() => {
          const bar = document.querySelector('#listening-form > .checkbar');
          bar.scrollIntoView({ block: 'end' });
          const b = bar.getBoundingClientRect();
          const k = bar.querySelector('[type=submit]').getBoundingClientRect();
          const kids = [...bar.querySelectorAll('.ex-wz:not([hidden]), .cb-prog, [type=submit]')].filter(e => e.checkVisibility()).map(e => Math.round(e.getBoundingClientRect().top + e.getBoundingClientRect().height / 2));
          return { zeile: Math.max(...kids) - Math.min(...kids), voll: Math.round(b.width) >= document.documentElement.clientWidth - 1, kurz: bar.classList.contains('cb-eng'), clip: [...bar.querySelectorAll('[type=submit] > span')].filter(s => s.checkVisibility()).some(s => s.scrollWidth > s.parentElement.clientWidth), name: bar.querySelector('[type=submit]').textContent, h: Math.round(b.height), kh: Math.round(k.height) };
        });
        assert.ok(r.zeile <= 3, `${id}${gross ? ' groß' : ''}: zweizeilig ${JSON.stringify(r)}`);
        assert.ok(r.voll, `${id}: Leiste nicht über die volle Breite ${JSON.stringify(r)}`);
        assert.ok(!r.clip, `${id}: Knopftext abgeschnitten ${JSON.stringify(r)}`);
        if (!gross) assert.ok(r.h <= 64 && !r.kurz, `${id}: ${JSON.stringify(r)}`);
        else assert.ok(r.h <= 80, `${id} groß: Leiste ${r.h} px (> 12 % von 667)`);
      }
      if (gross) assert.equal(await page.getByRole('button', { name: 'Antworten korrigieren' }).count(), 1, 'Name für VoiceOver');
      // Stuck: Leiste unten bündig
      await page.evaluate(() => openListening('g-daje-202-015', false));
      await page.waitForTimeout(250);
      await page.evaluate(() => document.querySelector('#listening-form fieldset.q').scrollIntoView({ block: 'start' }));
      await page.waitForTimeout(100);
      const unten = await page.$eval('#listening-form > .checkbar', e => Math.round(innerHeight - e.getBoundingClientRect().bottom));
      assert.equal(unten, 0, 'Leiste nicht bündig am unteren Rand');
      await ctx.close();
    }
  });

  await step('B13 UI13-03: Laptop – beim Schreiben läuft die Leiste nicht mit, das Feld wächst mit, Schreibmarke bleibt sichtbar', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 1440, height: 900 }, storage: { 'daje-fokus-v1': '0' } });
    await page.evaluate(() => openListening('g-it12-sprachmittlung-s2', false));
    await page.waitForTimeout(250);
    const ta = page.locator('#listening-form textarea[data-listen-answer]').first();
    await ta.click();
    await page.keyboard.type(Array.from({ length: 14 }, (_, i) => 'Riga ' + (i + 1) + ' del testo.').join('\n'));
    await page.waitForTimeout(150);
    const r = await page.evaluate(() => {
      const t = document.querySelector('#listening-form textarea[data-listen-answer]');
      const bar = document.querySelector('#listening-form > .checkbar');
      const tb = t.getBoundingClientRect(), bb = bar.getBoundingClientRect();
      return { pos: getComputedStyle(bar).position, innen: t.scrollHeight <= t.clientHeight + 2, ueber: bb.top < tb.bottom && bb.bottom > tb.top && bb.top < innerHeight };
    });
    assert.ok(r.pos !== 'sticky' && r.innen && !r.ueber, JSON.stringify(r));
    await page.locator('#listening-form .checkbar [type=submit]').focus();
    assert.equal(await page.$eval('#listening-form > .checkbar', e => getComputedStyle(e).position), 'sticky', 'ohne Schreibfokus läuft die Leiste wieder mit');
    await ctx.close();
  });

  await step('B13 R13-04/R13-05: Wortkasten – kein kb-open ohne Tastatur, Leiste bleibt nach dem Wortblatt; nächste Lücke über der Leiste; Lücken gleich breit (UI13-07)', async () => {
    const { ctx, page } = await fresh({ viewport: SE, touch: true, storage: { 'daje-fokus-v1': '0' } });
    await page.evaluate(() => openListening('g-daje-202-012', false));
    await page.waitForTimeout(250);
    await page.locator('#listening-form input.gap').first().tap();
    await page.waitForTimeout(250);
    assert.equal(await page.evaluate(() => document.body.classList.contains('kb-open')), false, 'kb-open bei inputmode=none');
    for (let i = 0; i < 3; i++) {
      await page.locator('dialog.ix-blatt[open] [data-blatt-wort]:not([disabled]):not([aria-disabled="true"])').first().tap();
      await page.waitForTimeout(200);
    }
    const r = await page.evaluate(() => {
      const a = document.activeElement;
      const bar = document.querySelector('#listening-form > .checkbar');
      const dlg = document.querySelector('dialog.ix-blatt[open]');
      return { kb: document.body.classList.contains('kb-open'), bar: bar.checkVisibility(), dlg: !!dlg, unter: a && a.matches('input.gap') && dlg ? a.getBoundingClientRect().bottom <= dlg.getBoundingClientRect().top + 1 : true };
    });
    assert.ok(!r.kb && r.unter, JSON.stringify(r));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    const n = await page.evaluate(() => ({ kb: document.body.classList.contains('kb-open'), bar: document.querySelector('#listening-form > .checkbar').checkVisibility(), pos: getComputedStyle(document.querySelector('#listening-form > .checkbar')).position }));
    assert.ok(!n.kb && n.bar && n.pos === 'sticky', 'Leiste nach dem Wortblatt: ' + JSON.stringify(n));
    // „zur nächsten leeren Lücke“: Ziel landet über der Leiste
    await page.evaluate(() => scrollTo(0, 0));
    await page.tap('#listening-form .cb-prog');
    await page.waitForTimeout(300);
    const z = await page.evaluate(() => { const t = document.querySelector('#listening-form input.gap:focus, #listening-form .gc-o:focus') || document.activeElement; const bar = document.querySelector('#listening-form > .checkbar').getBoundingClientRect(); return { b: t.getBoundingClientRect().bottom, bar: bar.top }; });
    assert.ok(z.b <= z.bar, 'Lücke unter der Leiste ' + JSON.stringify(z));
    // UI13-07: eine Breite je Aufgabe (Wortkasten und freies Tippen)
    for (const id of ['g-daje-202-053', 'g-daje-b1b2-069', 'g-daje-202-012']) {
      await page.evaluate(id => openListening(id, false), id);
      await page.waitForTimeout(150);
      const w = await page.$$eval('#listening-form fieldset.q', l => l.map(f => [...new Set([...f.querySelectorAll('input.gap:not(.cell)')].map(e => Math.round(e.getBoundingClientRect().width)))].length));
      assert.ok(w.every(k => k <= 1), `${id}: Lückenbreiten je Aufgabe ${JSON.stringify(w)}`);
    }
    await ctx.close();
  });

  await step('B13 UI13-11: iPhone – schlanker Kopf (‹ Titel, Fortschritt) erst, wenn der Titel aus dem Bild ist; ‹ führt zurück', async () => {
    const { ctx, page } = await fresh({ viewport: I16, touch: true, storage: { 'daje-fokus-v1': '0' } });
    await page.evaluate(() => openListening('g-daje-202-015', false));
    await page.waitForTimeout(250);
    assert.equal(await page.evaluate(() => !document.getElementById('ex-kopf') || document.getElementById('ex-kopf').hidden), true, 'Kopf schon oben sichtbar');
    await page.evaluate(() => scrollTo(0, 900));
    await page.waitForTimeout(250);
    const r = await page.evaluate(() => { const k = document.getElementById('ex-kopf'); return { da: !!k && !k.hidden, t: k?.querySelector('.ex-kopf-t').textContent, h1: document.querySelector('.lesson-head h1').textContent.trim(), h: k ? Math.round(k.getBoundingClientRect().height) : 0, z: k?.querySelector('[data-ex-kopf-zurueck]').getBoundingClientRect().width }; });
    assert.ok(r.da && r.t === r.h1 && r.h <= 50 && r.z >= 44, JSON.stringify(r));
    await page.evaluate(() => { const el = document.querySelector('#listening-form input.gap'); el.value = 'x'; el.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.waitForTimeout(100);
    assert.notEqual(await page.$eval('#ex-kopf .ex-kopf-bar i', e => e.style.width), '0%', 'Fortschritt bewegt sich nicht');
    await page.tap('#ex-kopf [data-ex-kopf-zurueck]');
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => document.body.classList.contains('in-uebung')), false, '‹ führt nicht zurück');
    assert.equal(await page.evaluate(() => document.getElementById('ex-kopf').hidden), true, 'Kopf bleibt nach dem Verlassen');
    // iPad: kein schlanker Kopf
    await page.setViewportSize({ width: 834, height: 1194 });
    await page.evaluate(() => openListening('g-daje-202-015', false));
    await page.evaluate(() => scrollTo(0, 900));
    await page.waitForTimeout(250);
    assert.equal(await page.evaluate(() => document.getElementById('ex-kopf').checkVisibility()), false);
    await ctx.close();
  });

  await step('B13 R13-17/UI12-16/UI12-18: „Text ohne Leerzeichen“ auf dem iPhone ohne Abtippen (Lösung aufdecken), am Laptop mit Feld; Kartenstreifen zweizeilig; Meldung über der Fokus-Leiste', async () => {
    const { ctx, page } = await fresh({ viewport: SE, touch: true, storage: { 'daje-fokus-v1': '1' } });
    await page.evaluate(() => openListening('g-daje-202-009', false));
    await page.waitForTimeout(250);
    const r = await page.evaluate(() => ({ feld: document.querySelector('#listening-form textarea[data-listen-answer]').checkVisibility(), hinweis: document.querySelector('.oa-handy')?.checkVisibility(), bar: document.querySelector('#listening-form > .checkbar').checkVisibility() }));
    assert.deepEqual(r, { feld: false, hinweis: true, bar: false });
    await page.tap('.oa-handy summary');
    assert.match(await page.textContent('.oa-handy details > p'), /Nel nostro quartiere apre/);
    // Kartenstreifen: höchstens zwei Zeilen sichtbar
    await page.evaluate(() => openListening('g-daje-202-022', false));
    await page.waitForTimeout(300);
    const z = await page.$$eval('.mt.is-streifen .mt-pool .ix-chip-t', l => l.map(t => Math.round(t.clientHeight / parseFloat(getComputedStyle(t).lineHeight))));
    assert.ok(z.length && z.every(n => n <= 2), 'Kartenstreifen: ' + JSON.stringify(z));
    // Meldung weicht der Fokus-Leiste aus
    await page.evaluate(() => openListening('g-daje-202-014', false));
    await page.waitForTimeout(250);
    const t = await page.evaluate(() => { const el = document.createElement('div'); document.body.append(el); toastPlace(el); const v = parseFloat(el.style.getPropertyValue('--toast-bottom')) || 0; el.remove(); return { v, nav: innerHeight - document.querySelector('#listening-form > .focus-nav').getBoundingClientRect().top }; });
    assert.ok(t.v >= t.nav, 'Meldung unter der Fokus-Leiste ' + JSON.stringify(t));
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => openListening('g-daje-202-009', false));
    await page.waitForTimeout(250);
    assert.equal(await page.evaluate(() => document.querySelector('#listening-form textarea[data-listen-answer]').checkVisibility()), true, 'Laptop ohne Schreibfeld');
    await ctx.close();
  });

  // ---------- Build 14 · Didaktik (UEBERGABE-OPUS.md 7k-b14-didaktik) ----------
  await step('Umformung: stehengebliebenes „domani“ bzw. Passiv ohne Agens ist falsch, mit Hinweis (D14-01)', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true, storage: { 'daje-jahrgang-v1': '{"klasse":13}' } });
    await page.evaluate(() => openListening('g-it13-grammatica-s2'));
    await page.click('[data-focus="off"]').catch(() => {});
    const m = await page.evaluate(() => findTask('g-it13-grammatica-s2').questions[0].items.map(i => i.modelAnswer.split(' (Anche')[0]));
    m[1] = 'Paolo ha detto che domani sarebbe partito per Napoli.';
    m[6] = 'La festa è stata organizzata gli studenti.';
    const inp = await page.$$('.sc-input');
    for (let i = 0; i < inp.length; i++) await inp[i].fill(m[i]);
    await page.evaluate(() => document.querySelector('#listening-form [type=submit]').click());
    await page.waitForTimeout(300);
    const h = await page.$$eval('.sc-hint', l => l.map(e => e.textContent));
    assert.equal(h.length, 2, JSON.stringify(h));
    assert.match(h[0], /domani/);
    assert.match(await page.textContent('.listen-feedback'), /8 \/ 10/);
    await ctx.close();
  });

  await step('Thema: Kern (≈5, Erkennen → Frei) oben, Rest eingeklappt „Mehr Übung“; Lehrkraft sieht Phasen und „Alle in die Mappe“ (D14-16/-08)', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true, storage: { 'daje-jahrgang-v1': '{"klasse":8}' } });
    await page.evaluate(() => grGo('ecco1-riflessivi'));
    await page.waitForTimeout(200);
    const r = await page.evaluate(() => ({ kern: document.querySelectorAll('.gr-kern .gr-list > li').length, mehrZu: !document.querySelector('.gr-mehr').open, mehr: document.querySelectorAll('.gr-mehr li').length, phasen: document.querySelectorAll('.gr-phase').length, stand: document.querySelector('.gr-kern-stand').textContent }));
    assert.ok(r.kern >= 4 && r.kern <= 6 && r.mehrZu && r.mehr > 0 && r.phasen === 0 && r.stand === '0 von ' + r.kern, JSON.stringify(r));
    const ph = await page.evaluate(() => grKern(grTopics().find(t => t.id === 'ecco1-riflessivi')).map(grPhase).join(''));
    assert.match(ph, /^E.*B.*A.*F$/, 'Reihenfolge ' + ph);
    // Übersicht: Ring je Thema, gezählt wird der Kern
    await page.evaluate(() => grGo(null));
    assert.ok(await page.evaluate(() => document.querySelectorAll('.et-zeile .et-ring').length > 30));
    // „Nächste Übung“ folgt dem Kern
    const nx = await page.evaluate(() => { const t = grTopics().find(t => t.id === 'ecco1-riflessivi'); const k = grKern(t); return nextInTopic(k[0])?.id === k[1].id; });
    assert.ok(nx, 'nextInTopic folgt dem Kern');
    await page.evaluate(() => setPortalAudience('teach'));
    await page.evaluate(() => grGo('ecco1-riflessivi'));
    await page.waitForTimeout(200);
    const t = await page.evaluate(() => ({ phasen: document.querySelectorAll('.gr-kern .gr-phase').length, offen: document.querySelector('.gr-mehr').open }));
    assert.ok(t.phasen >= 4 && t.offen, JSON.stringify(t));
    await page.click('[data-gr-kern-mappe]');
    assert.equal(await page.evaluate(() => wsAll().length), r.kern);
    await ctx.close();
  });

  await step('Klasse 12: Niveaufrage einmal, gA blendet eA aus „Als Nächstes“ aus, Chip „nur eA“, Einstellungen ändern Klasse/Niveau (D14-06)', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true, storage: { 'daje-jahrgang-v1': '{"klasse":12}' } });
    assert.ok(await page.isVisible('.niveau-wahl'));
    await page.click('[data-niveau="gA"]');
    await page.waitForTimeout(200);
    assert.equal(await page.isVisible('.niveau-wahl'), false);
    assert.equal(await page.evaluate(() => abiNiveau()), 'gA');
    const ea = await page.evaluate(() => nextGrammar(20).filter(x => grEA(x) || grTopicEA(grTopics().find(t => t.id === x.grammar.topic))).map(x => x.id));
    assert.deepEqual(ea, []);
    await page.evaluate(() => { GR_STATE.band = 5; grGo(null); });
    assert.ok(await page.evaluate(() => document.querySelectorAll('.et-zeile .gr-ea').length >= 1));
    await page.evaluate(() => openSettings());
    await page.waitForTimeout(200);
    await page.click('#look-dialog details[data-falt="Niveau"] summary'); // Build 79: Zeile klappt am Handy auf
    await page.click('#look-dialog [data-niveau="eA"]');
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => abiNiveau()), 'eA');
    await page.click('#look-dialog details[data-falt="Klasse"] summary'); // Build 79: Zeile klappt am Handy auf
    await page.click('#look-dialog [data-jahrgang="11"]');
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => klassenLernjahr()), 4);
    assert.ok(await page.evaluate(() => document.querySelector('#look-dialog')?.open), 'Einstellungen bleiben offen');
    await ctx.close();
  });

  await step('Gemischt wiederholen: erst ab zwei geübten Themen, 6–9 Aufgaben im Wechsel, Thema in der Erklärung, einmal am Tag (D14-07)', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true, storage: { 'daje-jahrgang-v1': '{"klasse":8}' } });
    assert.equal(await page.evaluate(() => ggAngebot()), null);
    await page.evaluate(() => {
      const L = portalProfile().listening, g = new Date(Date.now() - 3 * 864e5).toISOString();
      for (const id of ['g-ecco1-pronomi-diretti-s2', 'g-ecco1-are-presente-m2', 'g-ecco1-imperativo-pronomi-m1']) L[id] = { answers: {}, lastResult: { correct: 7, total: 10, at: g } };
      persistPortal(); render();
    });
    // Build 15 (L15-04): je eine Übung in drei Themen reicht noch nicht – erst je zwei Kern-Übungen
    assert.equal(await page.evaluate(() => ggAngebot()), null, 'Gemischt erst nach der Grundsicherung');
    await page.evaluate(() => {
      const L = portalProfile().listening, g = new Date(Date.now() - 3 * 864e5).toISOString();
      for (const id of ['g-ecco1-pronomi-diretti-s2', 'g-ecco1-are-presente-m2', 'g-ecco1-imperativo-pronomi-m1']) {
        const t = grTopics().find(t => t.items.some(x => x.id === id));
        grKern(t).slice(0, 2).forEach(x => (L[x.id] = { answers: {}, lastResult: { correct: 7, total: 10, at: g } }));
      }
      persistPortal(); render();
    });
    await page.waitForTimeout(200);
    assert.ok(await page.isVisible('[data-gg-start]'));
    // L15-03: nur eine Karte „Gemischt wiederholen“ auf der Startseite, keine zweite als „Angefangen“
    assert.equal(await page.locator('main :text-is("Gemischt wiederholen")').count(), 1);
    await page.click('[data-gg-start]');
    await page.waitForTimeout(300);
    const x = await page.evaluate(() => { const x = findTask('gr-gemischt'); return { n: x.questions.length, themen: x.questions.map(q => q.explanation.split('Tema: ')[1]), view }; });
    assert.ok(x.n >= 6 && x.n <= 9 && x.view === 'hoeruebung', JSON.stringify(x));
    assert.notEqual(x.themen[0], x.themen[1], 'Themen im Wechsel');
    // Runde abschließen → heute keine Karte mehr
    await page.evaluate(() => { const L = portalProfile().listening; L['gr-gemischt'] = { ...(L['gr-gemischt'] || {}), lastResult: { correct: 5, total: 9, at: new Date().toISOString() } }; persistPortal(); });
    assert.equal(await page.evaluate(() => ggAngebot()), null);
    assert.equal(await page.evaluate(() => lessonSaveButton('gr-gemischt')), '');
    await ctx.close();
  });

  await step('Lesen Kl. 8: Kurzantworten werden ausgewertet, Varianten zählen (D14-09); Schreiben: Prüfliste der Textsorte (D14-11)', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true, storage: { 'daje-jahrgang-v1': '{"klasse":8}' } });
    await page.evaluate(() => openListening('g-daje-202-002'));
    await page.click('[data-focus="off"]');
    const inp = await page.$$('input[data-listen-answer]');
    const v = ['daria', 'Karim', 'Viola', 'Karim vive a Modena', 'un suo racconto', 'la luce'];
    for (let i = 0; i < v.length; i++) await inp[i].fill(v[i]);
    await page.evaluate(() => document.querySelector('#listening-form [type=submit]').click());
    await page.waitForTimeout(300);
    assert.deepEqual(await page.$$eval('.listen-feedback > b', l => l.map(e => e.textContent)), [...Array(5).fill('Richtig erkannt'), 'Noch nicht erkannt']);
    await page.evaluate(() => openListening('g-daje-202-047'));
    await page.fill('textarea[data-listen-answer]', 'Gentile professoressa, ho un problema con il progetto.');
    await page.evaluate(() => document.querySelector('#listening-form [type=submit]').click());
    await page.waitForTimeout(300);
    // Build 15 (L15-05): Umfang aus dem Auftrag – 8 Wörter sind noch nicht abgegeben; Build 16 (inhalt89): 047 jetzt „70–90 parole“
    assert.match(await page.textContent('.oa-kurz'), /Noch nicht fertig/);
    assert.match(await page.textContent('[data-oa-zaehler]'), /8 \/ 70–90 Wörter/);
    await page.fill('textarea[data-listen-answer]', 'Gentile professoressa, le scrivo perché ho un problema con il progetto di storia. Il mio gruppo non riesce a trovare le fonti sulla città. Ho già cercato in biblioteca e su internet. Potremmo parlarne giovedì dopo la lezione? Cordiali saluti, Luca');
    await page.evaluate(() => document.querySelector('#listening-form [type=submit]').click());
    await page.waitForTimeout(300);
    // Build 16 (K-17): eigene, abhakbare Prüfliste der Aufgabe ersetzt die allgemeine Liste der Textsorte (die bleibt erkannt)
    assert.equal(await page.$$eval('.oa-check input[type=checkbox]', l => l.length), 4);
    assert.match(await page.textContent('.oa-check'), /Cordiali saluti/);
    assert.equal(await page.evaluate(() => textsorte(findTask('g-daje-202-047'), findTask('g-daje-202-047').questions[0])), 'mail');
    assert.equal(await page.evaluate(() => textsorte(findTask('g-ecco1-artikel-sg-s4'), findTask('g-ecco1-artikel-sg-s4').questions[0])), '', '„Scrivi 5 frasi“ ohne Liste');
    await ctx.close();
  });

  await step('Hören Kl. 12: keine unpassende Hör-Empfehlung auf der Startseite (D14-04, Build 16 F16-06)', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true, storage: { 'daje-jahrgang-v1': '{"klasse":12}', 'daje-niveau-v1': 'gA' } });
    // Build 16: in Kl. 12/13 entfällt „Hörverstehen für dich“ (kein Abiturformat); wenn eine Leiste erscheint, nur B1/B2
    const lv = await page.evaluate(() => [...new Set([...document.querySelectorAll('.cards-grid.rail [data-lesson]')].map(b => b.dataset.lesson))].map(id => findTask(id)?.level).filter(l => l));
    assert.ok(lv.every(l => l === 'B1' || l === 'B2'), JSON.stringify(lv));
    assert.doesNotMatch(await page.textContent('main'), /Hörverstehen für dich/);
    await ctx.close();
  });

  await step('Build 15 Lernpfad: Umformung (** und Textfeld), Auftrag einmal, Geschrieben im Fortschritt, Frei-Phase, Wendungen, Startseite (L15-02/-04/-05/-06/-07/-09/-10/-11/-17)', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true, storage: { 'daje-jahrgang-v1': '{"klasse":10}' } });
    // L15-02: Markierung im Ausgangssatz fett, keine Sternchen; L15-09: mitwachsendes Textfeld
    await page.evaluate(() => openListening('g-ecco2-pronomi-testo-m2'));
    if (await page.$('[data-focus="off"]')) await page.click('[data-focus="off"]');
    assert.equal(await page.$eval('.sc-start', e => [e.textContent.includes('**'), !!e.querySelector('b')].join()), 'false,true');
    const ta = page.locator('textarea.sc-input[data-part="s1"]');
    const h0 = await ta.evaluate(e => e.clientHeight);
    await ta.fill('Lo guardo. Questa è una risposta lunga per vedere se il campo cresce e va a capo.');
    assert.ok((await ta.evaluate(e => e.clientHeight)) > h0 * 1.5, 'Textfeld wächst mit');
    // L15-17: Fortschritts-Segmente nur Anzeige
    assert.equal(await page.$eval('#qsteps', e => e.getAttribute('aria-hidden')), 'true');
    // L15-10: Sprachmittlung – am Feld nur der Verweis, der Auftrag steht einmal oben
    await page.evaluate(() => openListening('g-ecco3-sprachmittlung-m2'));
    if (await page.$('[data-focus="off"]')) await page.click('[data-focus="off"]');
    assert.ok(await page.isVisible('.auftrag-card'));
    assert.equal(await page.isVisible('fieldset.q .q-prompt'), false);
    // Build 29 (Stopp-Liste): Umfang nur einmal – im Wortzähler am Feld, nicht im Verweis und nicht in der Auftragskarte
    assert.equal((await page.textContent('.auftrag-ref')).trim().replace(/\s+/g, ' '), 'Auftrag oben Ganzer Auftrag');
    assert.match(await page.textContent('fieldset.q .oa-zaehler'), /70–100 Wörter/);
    assert.doesNotMatch(await page.textContent('.auftrag-meta'), /Umfang/);
    // L15-11: geschrieben + selbst geprüft erscheint unter „Mein Fortschritt“ (ohne Punktzahl)
    await page.fill('textarea[data-listen-answer]', Array(40).fill('parola').join(' '));
    await page.evaluate(() => document.querySelector('#listening-form [type=submit]').click());
    await page.waitForTimeout(300);
    const cb = await page.$$('.oa-check input[type=checkbox]');
    for (const c of cb.slice(0, 2)) await c.check();
    await page.evaluate(() => { view = 'fortschritt'; render(); });
    await page.waitForTimeout(200);
    assert.match(await page.textContent('.skill-list.schreiben'), /Il Castello scaligero di Sirmione.*Sprachmittlung · selbst geprüft: 2 von \d+ Punkten abgehakt/);
    // Frei nur für echtes freies Schreiben; Themen richtig einsortiert
    const ph = await page.evaluate(() => ['g-daje-202-112', 'g-daje-b1b2-085', 'g-daje-b1b2-151', 'g-daje-b1b2-176', 'g-daje-202-156', 'g-daje-202-047', 'g-daje-b1b2-144'].map(id => findTask(id).questions.map(grQPhase).join('')));
    assert.deepEqual(ph, ['AB', 'AA', 'AA', 'A', 'A', 'F', 'F']); // Build 27 (F26-11): 112 q2 jetzt Einzelsätze mit Lücken = Üben (B)
    assert.equal(await page.evaluate(() => grTopics().find(t => t.id === 'it11-riferimenti').unit), 'Lehrplan · Leseverstehen');
    assert.equal(await page.evaluate(() => findTask('g-daje-b1b2-143').grammar.topic), 'it11-ripasso-pronomi');
    await ctx.close();
    // L15-04: Kl. 8 nach 9 Tagen – dasselbe Thema nicht zweimal, „Als Nächstes“ bringt Neues; keine Trefferquote
    {
      const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true, storage: { 'daje-jahrgang-v1': '{"klasse":8}' } });
      await page.evaluate(() => {
        const L = portalProfile().listening, d = k => new Date(Date.now() - k * 864e5).toISOString();
        const k = grKern(grTopics().filter(t => t.band === 1)[0]);
        L[k[0].id] = { answers: {}, lastResult: { correct: 0, total: 10, at: d(9) } };
        L[k[1].id] = { answers: {}, lastResult: { correct: 8, total: 10, at: d(8) } };
        persistPortal(); render();
      });
      await page.waitForTimeout(200);
      const main = await page.textContent('main');
      assert.ok(!/von 10 richtig/.test(main), 'keine Trefferquote');
      const ids = await page.$$eval('main [data-lesson]', l => l.map(b => b.dataset.lesson));
      const topics = await page.evaluate(ids => ids.map(id => findTask(id)?.grammar?.topic), ids);
      assert.equal(new Set(topics).size, topics.length, 'jedes Thema nur einmal: ' + topics);
      await ctx.close();
    }
    // L15-06/L15-07: Kl. 12 – Hauptkarte bringt Wendungen der Oberstufe; Wendungen nur erkennen (Italienisch → Bedeutung)
    {
      const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true, storage: { 'daje-jahrgang-v1': '{"klasse":12}', 'daje-niveau-v1': 'eA' } });
      assert.match(await page.$eval('main', e => e.innerText.replace(/\s+/g, ' ')), /neue Wendungen.*Redemittel Oberstufe/);
      await page.evaluate(() => showVocabularySet('it-redemittel-discussione'));
      await page.waitForTimeout(200);
      const dlg = await page.textContent('#ws-train-dialog');
      assert.match(dlg, /Wendungen/);
      assert.equal(await page.$('#ws-direction'), null, 'keine Richtung Deutsch → Italienisch');
      assert.ok(!/Schreiben/.test(await page.textContent('#ws-train-dialog .mode-list')), 'kein Schreiben-Test');
      await ctx.close();
    }
  });

  /* ---------- Build 15 · Lernende UI (7k-b15-ui) ---------- */
  for (const [name, vp, touch] of [
    ['iPad 11″ hoch 834×1194', { width: 834, height: 1194 }, true],
    ['iPad 11″ quer 1194×834', { width: 1194, height: 834 }, true],
    ['iPad 13″ hoch 1032×1376', { width: 1032, height: 1376 }, true],
    ['Laptop 1440×900', { width: 1440, height: 900 }, false],
    ['Laptop 1920×1080', { width: 1920, height: 1080 }, false]
  ])
    await step(`B15 L15-08 ${name}: deckende Leiste über die ganze Aufgabenspalte, bündig unten; Lücke, Schreibfeld und Zuordnen landen über der Leiste`, async () => {
      const { ctx, page } = await fresh({ viewport: vp, touch, storage: { 'daje-jahrgang-v1': '{"klasse":10}' } });
      for (const id of ['g-daje-b1b2-069', 'g-it12-sprachmittlung-s2', 'g-daje-202-022']) {
        await page.evaluate(id => openListening(id, false), id);
        await page.waitForTimeout(250);
        // Aufgabe so stellen, dass ihr unterer Teil unter dem Leistenbereich läge
        await page.evaluate(() => { const q = document.querySelector('#listening-form fieldset.q'); scrollTo(0, Math.max(0, q.getBoundingClientRect().top + scrollY - innerHeight * 0.35)); });
        await page.waitForTimeout(200);
        const m = await page.evaluate(() => {
          const f = document.getElementById('listening-form');
          const bar = f.querySelector(':scope > .checkbar');
          const b = bar.getBoundingClientRect(), fr = f.getBoundingClientRect();
          const bg = getComputedStyle(bar).backgroundColor;
          const alpha = /rgba?\(([^)]+)\)/.exec(bg)[1].split(/[ ,/]+/).filter(Boolean).map(Number)[3];
          return { dock: f.classList.contains('ex-dock'), top: b.top, bottom: b.bottom, left: b.left, right: b.right, h: b.height, fl: fr.left, fr: fr.right, fb: fr.bottom, vh: innerHeight, alpha: alpha === undefined ? 1 : alpha, pos: getComputedStyle(bar).position };
        });
        assert.ok(m.dock, id + ': nicht angedockt');
        assert.equal(m.pos, 'sticky', id);
        // bündig unten – oder, wenn das Formular schon ganz im Bild ist, an seinem Ende im Fluss
        assert.ok(m.bottom <= m.vh + 1 && (m.bottom >= m.vh - 1 || Math.abs(m.fb - m.bottom) <= 2), id + ': nicht bündig unten ' + JSON.stringify(m));
        assert.ok(m.left <= m.fl + 1 && m.right >= m.fr - 1, id + ': Leiste schmaler als die Aufgabenspalte ' + JSON.stringify(m));
        assert.ok(m.alpha >= 0.99, id + ': Leiste nicht deckend (' + m.alpha + ')');
        assert.ok(m.h <= 64, id + ': Leiste zu hoch ' + m.h);
        // Fokus auf ein Feld, das gerade unter der Leiste läge: es landet darüber (scroll-padding/-margin)
        const r = await page.evaluate(() => {
          const f = document.getElementById('listening-form');
          const bar = f.querySelector(':scope > .checkbar').getBoundingClientRect();
          const all = [...f.querySelectorAll('input[data-part]:not([type=radio]), textarea, .gc-o, [data-ix-slot]')].filter(e => e.getClientRects().length);
          const el = all.find(e => e.getBoundingClientRect().bottom > bar.top) || all.at(-1);
          el.focus();
          const e = el.getBoundingClientRect(), b2 = f.querySelector(':scope > .checkbar').getBoundingClientRect();
          return { n: all.length, eb: e.bottom, et: e.top, bt: b2.top, tag: el.tagName, sticky: getComputedStyle(f.querySelector(':scope > .checkbar')).position };
        });
        if (r.tag !== 'TEXTAREA') assert.ok(r.eb <= r.bt + 1, id + ': Feld nach dem Fokus unter der Leiste ' + JSON.stringify(r));
        else assert.ok(r.et < r.bt, id + ': Schreibfeld nach dem Fokus unter der Leiste ' + JSON.stringify(r));
        await page.evaluate(() => document.activeElement?.blur());
      }
      await ctx.close();
    });

  await step('B15 L15-08 Fokus-Modus iPad hoch: die Fokus-Leiste ist die angedockte Leiste, Korrigieren erst bei der letzten Aufgabe', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 834, height: 1194 }, touch: true });
    await page.evaluate(() => { setFocusMode(true); openListening('g-daje-202-014', false); });
    await page.waitForTimeout(300);
    const m = await page.evaluate(() => {
      const f = document.getElementById('listening-form');
      const nav = f.querySelector(':scope > .focus-nav'), bar = f.querySelector(':scope > .checkbar');
      const r = nav.getBoundingClientRect();
      return { focus: f.classList.contains('focus'), dock: f.classList.contains('ex-dock'), barVis: !!bar && bar.getClientRects().length > 0, navBottom: Math.round(r.bottom), navW: Math.round(r.width), vw: innerWidth, vh: innerHeight, fb: Math.round(f.getBoundingClientRect().bottom) };
    });
    assert.ok(m.focus && m.dock, JSON.stringify(m));
    assert.equal(m.barVis, false, 'Korrigieren-Leiste zusätzlich sichtbar');
    assert.ok(m.navW >= m.vw - 2, 'Fokus-Leiste nicht über die ganze Breite ' + JSON.stringify(m));
    assert.ok(Math.abs(m.navBottom - m.vh) <= 1 || Math.abs(m.navBottom - m.fb) <= 2, JSON.stringify(m));
    await ctx.close();
  });

  await step('B15 R13-19: Werkzeuge mit Namen – iPad hoch „Merkkasten“ neben dem Symbol, iPhone Name unter dem Symbol; sehr groß nur Symbole + einmalige Sprechblase', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 834, height: 1194 }, touch: true });
    await page.evaluate(() => openListening('g-daje-b1b2-069', false));
    await page.waitForTimeout(300);
    const ipad = await page.evaluate(() => { const t = document.querySelector('#ex-werkzeuge [data-ex-blatt="regel"]:not([hidden]) .ex-wz-t'); return t && { vis: getComputedStyle(t).display !== 'none' && t.getBoundingClientRect().width > 20, txt: t.textContent }; });
    assert.deepEqual(ipad, { vis: true, txt: 'Merkkasten' });
    await ctx.close();
    const { ctx: c2, page: p2 } = await fresh({ viewport: { width: 393, height: 852 }, touch: true });
    await p2.evaluate(() => openListening('g-it12-sprachmittlung-s2', false));
    await p2.waitForTimeout(300);
    const ph = await p2.evaluate(() => [...document.querySelectorAll('#ex-werkzeuge .ex-wz:not([hidden])')].map(b => { const t = b.querySelector('.ex-wz-t'); const r = b.getBoundingClientRect(); return { name: b.getAttribute('aria-label'), t: getComputedStyle(t).display !== 'none' ? t.textContent : '', h: Math.round(r.height), w: Math.round(r.width) }; }));
    assert.ok(ph.length >= 1 && ph.every(x => x.t && x.h >= 44 && x.w >= 44), JSON.stringify(ph));
    assert.equal(await p2.evaluate(() => getComputedStyle(document.querySelector('#listening-form > .checkbar')).flexWrap), 'nowrap');
    await c2.close();
    const { ctx: c3, page: p3 } = await fresh({ viewport: { width: 375, height: 667 }, touch: true, storage: { 'ecco-look-v1': '{"skin":"daje","textSize":"sehrgross"}' } });
    await p3.evaluate(() => openListening('g-it12-sprachmittlung-s2', false));
    await p3.waitForTimeout(300);
    await p3.evaluate(() => scrollTo(0, 300));
    await p3.waitForTimeout(200);
    const gross = await p3.evaluate(() => ({ eng: !!document.querySelector('#listening-form > .checkbar.wz-eng'), namen: [...document.querySelectorAll('#ex-werkzeuge .ex-wz:not([hidden])')].map(b => b.getAttribute('aria-label')), key: localStorage.getItem('daje-werkzeug-tipp-v1') }));
    if (gross.eng) {
      assert.ok(gross.namen.every(Boolean), 'Name fehlt');
      assert.equal(gross.key, '1', 'Sprechblase beim ersten Mal nicht gezeigt');
    }
    await c3.close();
  });

  await step('B15 R13-21/L15-15: „Noch nicht fertig“ – neutraler Ring „3 von 10 ausgefüllt“; „Weiter ausfüllen“ fokussiert die erste leere Stelle mit Ring und Ansage', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 375, height: 667 }, touch: true });
    await page.evaluate(id => { openListening(id); const s = lessonProgress(); s.answers = {}; s.checked = false; delete s.openResult; delete s.lastResult; persistPortal(); renderListening(); }, G);
    for (let g = 1; g <= 3; g++) await page.click(`[data-part="g${g}"] [data-ix-opt]:first-of-type`);
    await page.evaluate(() => checkListening());
    await page.waitForTimeout(200);
    const ring = await page.evaluate(() => { const r = document.querySelector('.result-banner.is-unfinished .result-score'); return { cls: r.className, txt: r.innerText.replace(/\s+/g, ' ').trim(), p: r.style.getPropertyValue('--p') }; });
    assert.equal(ring.txt, '3 von 10 ausgefüllt');
    assert.ok(/is-stand/.test(ring.cls));
    assert.equal(ring.p, '30');
    assert.match(await page.textContent('.result-banner.is-unfinished'), /7 Stellen sind noch leer/);
    await page.waitForTimeout(300);
    assert.match(await page.textContent('#sr-live'), /3 von 10 ausgefüllt/, 'Ergebnis nicht vorgelesen');
    await page.click('.result-banner [data-portal="continue-fill"]');
    await page.waitForTimeout(250);
    const f = await page.evaluate(() => { const a = document.activeElement; const gc = a.closest('.gc'); return { part: gc?.dataset.part, ring: !!document.querySelector('#listening-form .ex-ziel'), live: document.getElementById('sr-live').textContent, y: Math.round(a.getBoundingClientRect().top), vh: innerHeight }; });
    assert.equal(f.part, 'g4', JSON.stringify(f));
    assert.ok(f.ring, 'kein sichtbarer Ring');
    assert.match(f.live, /Weiter bei/);
    assert.ok(f.y > 0 && f.y < f.vh - 60, 'Ziel nicht im Bild');
    await ctx.close();
  });

  await step('B15 R13-20/L15-13 + VoiceOver: Antwortfeld in der Anweisungssprache („La tua risposta (in tedesco)“), Augenbraue „Text“; „Achte auf“ ist mit dem Feld verbunden', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true });
    await page.evaluate(() => openListening('g-ecco3-sprachmittlung-m1', false));
    await page.waitForTimeout(200);
    const l1 = await page.evaluate(() => ({ lab: document.querySelector('#listening-form .oa-schreib > span').textContent.replace(/\s+/g, ' ').trim(), eb: document.querySelector('.reading-card .eyebrow').textContent }));
    assert.equal(l1.lab, 'La tua risposta (in tedesco)');
    assert.equal(l1.eb, 'Text');
    await page.evaluate(() => openListening('g-it12-sprachmittlung-s2', false));
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => document.querySelector('#listening-form .oa-schreib > span').textContent.replace(/\s+/g, ' ').trim()), 'La tua risposta (in italiano)');
    // Umformungen: den Ausgangssatz unverändert abgeben → „Achte auf“ (ersetztes Wort steht noch da)
    const id = 'g-ecco2-pronomi-testo-m2';
    await page.evaluate(id => openListening(id, false), id);
    await page.waitForTimeout(200);
    await page.evaluate(id => {
      const q = findTask(id).questions.find(q => q.items && q.items[0]?.start !== undefined);
      const o = {};
      q.items.forEach(it => (o[it.id] = String(it.start).replace(/\*\*/g, '').replace(/[.?!]\s*$/, '')));
      const s = lessonProgress();
      s.answers[q.id] = JSON.stringify(o);
      persistPortal();
      checkListening();
    }, id);
    await page.waitForTimeout(250);
    const v = await page.evaluate(() => [...document.querySelectorAll('#listening-form .sc-hint')].map(h => { const f = h.previousElementSibling?.querySelector('input, textarea'); return { id: h.id, ok: !!f && (f.getAttribute('aria-describedby') || '').split(' ').includes(h.id) }; }));
    assert.ok(v.length >= 1, 'kein „Achte auf“-Hinweis erzeugt');
    assert.ok(v.every(x => x.id && x.ok), JSON.stringify(v));
    await ctx.close();
  });

  /* ---------- Build 24 · Schüler-UI (Runde 23, UEBERGABE-OPUS.md 7k-b24-schueler) ---------- */
  const k = n => ({ 'daje-jahrgang-v1': JSON.stringify({ klasse: n }) });
  // Offene Aufgaben einer Übung mit langem Text füllen (über dem Mindestumfang) und abgeben
  const offenAbgeben = (page, id) =>
    page.evaluate(id => {
      openListening(id, false);
      const s = lessonProgress();
      findTask(id).questions.forEach(q => (s.answers[q.id] = 'Questa è una prova abbastanza lunga per la consegna. '.repeat(40)));
      persistPortal();
      checkListening();
    }, id);

  await step('B24 S23-01/S23-08: rein offene Aufgaben – Knopf „Abgeben und vergleichen“, danach „Nächste Übung“ bzw. „Zurück zum Thema“; bewertete Übung unverändert', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true, storage: k(12) });
    await page.evaluate(() => openListening('g-it12-scrittura-s1', false));
    await page.waitForTimeout(200);
    assert.equal(await page.$eval('#listening-form [type=submit] .cb-lang', e => e.textContent), 'Abgeben und vergleichen');
    const ids = await page.evaluate(() => { const t = grTopics().find(t => t.id === 'it12-scrittura'); const kern = grKern(t); return [...kern, ...t.items.filter(y => !kern.includes(y))].map(x => x.id); });
    await offenAbgeben(page, ids[0]);
    await page.waitForTimeout(250);
    assert.equal(await page.$eval('.result-banner [data-lesson]', b => b.dataset.lesson), ids[1], 'Nächste Übung im Thema');
    await offenAbgeben(page, ids[ids.length - 1]);
    await page.waitForTimeout(250);
    const zur = await page.$eval('.result-banner .retry-row button', b => [b.textContent, b.dataset.grTopic]);
    assert.deepEqual(zur, ['Zurück zum Thema', 'it12-scrittura']);
    await page.evaluate(id => openListening(id, false), G);
    await page.waitForTimeout(150);
    assert.equal(await page.$eval('#listening-form [type=submit] .cb-lang', e => e.textContent), 'Antworten korrigieren');
    await ctx.close();
  });

  await step('B24 S23-03/S23-18/S23-11: Weblink-Hören auf dem iPhone – Fragen-Überblick und Wörter vor den Aufgaben, Zähler „7 Aufgaben“, Dauer-Chip; Safari-Hinweis nur in der App', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true, storage: k(10) });
    await page.evaluate(() => openListening('it-b1-gov-cucina-unesco', false));
    await page.waitForTimeout(250);
    const r = await page.evaluate(() => {
      const v = document.querySelector('.hoer-vorher'), f = document.querySelector('#listening-form');
      return {
        vor: !!v && v.getBoundingClientRect().bottom <= f.getBoundingClientRect().top,
        fragen: document.querySelectorAll('.hoer-fragen li').length,
        n: findTask('it-b1-gov-cucina-unesco').questions.length,
        sichtbar: getComputedStyle(document.querySelector('.hoer-fragen')).display !== 'none',
        woerterVorn: !!v.querySelector('[data-portal="related-words"]'),
        woerterHinten: !!document.querySelector('.l-tools [data-portal="related-words"]'),
        zahl: document.getElementById('listen-answer-count').textContent,
        dauer: document.querySelector('.link-dauer')?.textContent,
        app: getComputedStyle(document.querySelector('.link-app-hinweis')).display
      };
    });
    assert.ok(r.vor && r.sichtbar && r.woerterVorn && !r.woerterHinten, JSON.stringify(r));
    assert.equal(r.fragen, r.n);
    assert.equal(r.zahl, r.n + ' Aufgaben');
    assert.equal(r.dauer, 'ca. 2–2,5 Min.');
    assert.equal(r.app, 'none', 'Web: kein App-Hinweis');
    await page.evaluate(() => document.documentElement.classList.add('native-app'));
    assert.notEqual(await page.$eval('.link-app-hinweis', e => getComputedStyle(e).display), 'none');
    // Tippen auf eine Frage im Überblick springt zur Aufgabe
    await page.tap('.hoer-fragen li:nth-child(3) .auftrag-q');
    await page.waitForTimeout(300);
    assert.ok(await page.evaluate(() => { const fs = document.querySelectorAll('#listening-form fieldset.q')[2]; const b = fs.getBoundingClientRect(); return fs.getClientRects().length && b.top < innerHeight && b.bottom > 0; }));
    await ctx.close();
    const lap = await fresh({ storage: k(10) });
    await lap.page.evaluate(() => openListening('it-b1-gov-cucina-unesco', false));
    await lap.page.waitForTimeout(200);
    assert.equal(await lap.page.$eval('.hoer-fragen', e => getComputedStyle(e).display), 'none', 'zweispaltig stehen die Aufgaben daneben');
    await lap.ctx.close();
  });

  await step('B24 S23-05: keine Anweisungen für die Lehrkraft („… zeigen:“, „Bildimpuls:“, „mitbringen:“, Partner-/Klasseninterview) bei Lernenden – alle Pakete; Lehrkraft sieht sie', async () => {
    const { ctx, page: pg } = await fresh();
    const bad = await pg.evaluate(() => {
      const o = [];
      for (const kind of ['grammar', 'listening']) for (const x of contentList(kind)) for (const key of ['warmup', 'followUp']) for (const n of learnerNotes(x.teacherNotes?.[key])) if (/\b(zeigen|mitbringen):|^Bildimpuls:|\b(Partnerinterview|Klassenumfrage|Klasseninterview|in Paaren|Lehrkraft|Lernenden)\b/i.test(n)) o.push(x.id + ': ' + n);
      return o;
    });
    assert.deepEqual(bad, []);
    const lk = await pg.evaluate(() => { portalAudience = 'teach'; const r = learnerNotes(findTask('g-ecco1-geografia-m1').teacherNotes.warmup).some(n => /Italienkarte zeigen/.test(n)); portalAudience = 'learn'; return r; });
    assert.ok(lk, 'Lehrkraft sieht die Anweisung');
    await ctx.close();
  });

  await step('B24 S23-09/S23-10/S23-20/S23-21/S23-22: B.3 als zwei Punkte, Parole utili als Liste unter dem Titel, ambito als eigene Zeile, Einstieg vor dem Text, „-ino“ bricht nicht', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true, storage: k(12) });
    await page.evaluate(() => openListening('g-it12-scrittura-s2', false));
    await page.waitForTimeout(200);
    const b3 = await page.$$eval('#listening-form .q-prompt .q-wahl li', l => l.map(x => x.textContent.slice(0, 3)));
    assert.deepEqual(b3, ['3.1', '3.2']);
    const kopf = await page.evaluate(() => ({ h1: document.querySelector('.lesson-head h1 .titel-ambito')?.textContent, bc: document.getElementById('breadcrumb').textContent }));
    assert.match(kopf.h1 || '', /^ambito tematico: /);
    assert.doesNotMatch(kopf.bc, /ambito/);
    const an = await page.evaluate(() => { const g = document.querySelector('.reading-card .glossar-card'); return g && { n: g.querySelectorAll('dt').length, vorText: !!(g.compareDocumentPosition(document.querySelector('.reading-body')) & Node.DOCUMENT_POSITION_FOLLOWING), zu: !g.open, rest: !!document.querySelector('.reading-body .annot-box') }; });
    assert.ok(an && an.n >= 20 && an.vorText && an.zu && !an.rest, JSON.stringify(an));
    await page.evaluate(() => openListening('g-ecco1-feste-m1', false));
    await page.waitForTimeout(200);
    const pu = await page.evaluate(() => ({ s: document.querySelector('.glossar-card summary').textContent.replace(/\s+/g, ' ').trim(), b: document.querySelector('.glossar-liste dt')?.textContent }));
    assert.equal(pu.s, 'Parole utili 22');
    assert.equal(pu.b, 'la strega');
    // Einstieg vor dem Text: erstes Grammatikpaket mit Lesetext und sichtbarem Einstieg
    const ein = await page.evaluate(() => {
      const x = contentList('grammar').find(x => x.reading && learnerNotes(x.teacherNotes?.warmup).length);
      openListening(x.id, false);
      const n = document.querySelector('.l-side .learn-note'), r = document.querySelector('.l-side .reading-card');
      return x.id + ':' + !!(n && r && n.compareDocumentPosition(r) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    assert.match(ein, /:true$/);
    assert.match(await page.evaluate(() => rich('il suffisso -ino e -etto')), /<span class="nw">-ino<\/span> e <span class="nw">-etto<\/span>/);
    assert.equal(await page.evaluate(() => rich('Roma-Milano - fine')), 'Roma-Milano - fine');
    await ctx.close();
  });

  await step('B24 S23-12/S23-23/S23-17: Scaletta mit vorgegebenen Zeilen und ohne Wortzähler (nichts gespeichert vor dem Tippen); kein „Achte auf: <Thementitel>“ bei Lehrplanthemen; Prüfhinweis einzeilig', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true, storage: k(13) });
    await page.evaluate(() => openListening('g-it13-kolloquium-m1', false));
    await page.waitForTimeout(200);
    const sc = await page.evaluate(() => { const fs = document.querySelector('#listening-form fieldset.q'); return { v: fs.querySelector('textarea').value, z: !!fs.querySelector('.oa-zaehler'), gespeichert: Object.keys(lessonProgress().answers).length }; });
    assert.equal(sc.v, 'Introduzione: \nMateriale: \nAlmeno due collegamenti: \nOpinione motivata: \nConclusione: ');
    assert.equal(sc.z, false);
    assert.equal(sc.gespeichert, 0);
    // zweite Aufgabe (kein Scaletta-Auftrag) behält ihren Zähler
    assert.equal(await page.evaluate(() => !!document.querySelectorAll('#listening-form fieldset.q')[1].querySelector('.oa-zaehler')), true);
    // geprüfte Übung ohne Hinweis, ungeprüfte mit einzeiligem Hinweis
    assert.equal(await page.locator('.unchecked-note').count(), 0);
    await page.evaluate(() => openListening('g-it13-kolloquium-m4', false));
    await page.waitForTimeout(200);
    const uh = await page.evaluate(() => ({ span: getComputedStyle(document.querySelector('.unchecked-note > span')).display, quelle: document.querySelector('.listen-sources').textContent }));
    assert.equal(uh.span, 'none');
    assert.match(uh.quelle, /Noch nicht fachlich geprüft\. Kommt dir eine Lösung falsch vor\? Frag deine Lehrkraft\./);
    await offenAbgeben(page, 'g-ecco1-feste-s1');
    await page.waitForTimeout(200);
    assert.equal(await page.locator('#listening-form .oa-focus').count(), 0, 'feste-s1: keine Zeile „Achte auf: Feste italiane …“');
    const gr = await page.evaluate(() => contentList('grammar').find(x => !schreibArt(x) && x.questions.some(q => q.type === 'open_answer') && !EXTRA_LP.test(grTopics().find(t => t.id === x.grammar.topic)?.unit || '') && !x.catalog?.tags?.includes('cils'))?.id);
    await offenAbgeben(page, gr);
    await page.waitForTimeout(200);
    assert.ok((await page.locator('#listening-form .oa-focus').count()) >= 1, gr + ': Grammatikthema behält „Achte auf“');
    await ctx.close();
  });

  await step('B24 offener Punkt R23: iPhone 852 px, Tastatur (−336 px) und Textblatt – das Schreibfeld bleibt über dem Blatt sichtbar, auch wenn es beim Tippen wächst', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true, storage: k(12) });
    await page.evaluate(() => openListening('g-it12-scrittura-s2', false));
    await page.waitForTimeout(250);
    const ta = page.locator('#listening-form textarea[data-listen-answer]').first();
    await ta.scrollIntoViewIfNeeded();
    await ta.tap();
    await page.waitForTimeout(200);
    await page.setViewportSize({ width: 393, height: 852 - 336 });
    await page.waitForTimeout(400);
    await page.evaluate(() => document.querySelector('.ll-bar .ll-text:not([hidden])').click());
    await page.waitForTimeout(400);
    const lage = () => page.evaluate(() => { const t = document.activeElement, b = document.getElementById('ex-blatt'); const r = t.getBoundingClientRect(); return { tag: t.tagName, bottom: Math.round(r.bottom), top: Math.round(r.top), blatt: b.hidden ? null : Math.round(b.getBoundingClientRect().top), vh: innerHeight }; });
    let l = await lage();
    assert.ok(l.tag === 'TEXTAREA' && l.blatt && l.blatt < l.vh && l.bottom <= l.blatt && l.bottom > 40, 'nach dem Öffnen: ' + JSON.stringify(l));
    await page.keyboard.type('Prova di testo lungo. '.repeat(30));
    await page.waitForTimeout(400);
    l = await lage();
    assert.ok(l.blatt && l.bottom <= l.blatt && l.bottom > 40, 'nach langem Tippen: ' + JSON.stringify(l));
    await ctx.close();
  });

  await step('Wortkasten Ordnen A–J auf dem iPhone 393×852: Buchstaben groß wie die Abschnitte, Zeile bricht um (N25-14)', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true, storage: { 'daje-jahrgang-v1': '{"klasse":10}' } });
    await page.evaluate(id => openListening(id), 'g-daje-b1b2-083');
    await page.waitForTimeout(300);
    const m = await page.evaluate(() => {
      const bank = document.querySelector('#listening-form .word-bank');
      const chips = [...bank.querySelectorAll('.wb-chip')];
      return {
        cls: bank.className,
        txt: chips.map(c => c.textContent).join(''),
        rechts: Math.max(...chips.map(c => c.getBoundingClientRect().right)),
        breit: document.documentElement.clientWidth,
        scroll: bank.scrollWidth - bank.clientWidth,
        zeilen: new Set(chips.map(c => Math.round(c.getBoundingClientRect().top))).size
      };
    });
    assert.ok(/is-buchstaben/.test(m.cls) && /is-streifen/.test(m.cls), 'Klassen: ' + m.cls);
    assert.equal(m.txt, 'ABCDEFGHIJ', 'Buchstaben im Kasten');
    assert.ok(m.rechts <= m.breit && m.scroll <= 1, 'Chip rechts außerhalb: ' + JSON.stringify(m));
    assert.ok(m.zeilen >= 2 && m.zeilen <= 3, 'Zeilen: ' + m.zeilen);
    if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/iphone-083-wortkasten.png' });
    // ein normaler Wortkasten bleibt ein Streifen mit kleingeschriebenen Wörtern am Satzanfang (FD-01)
    await page.evaluate(id => openListening(id), 'g-daje-b1b2-111');
    await page.waitForTimeout(300);
    const n = await page.evaluate(() => {
      const bank = document.querySelector('#listening-form .word-bank');
      return { cls: bank.className, w: [...bank.querySelectorAll('.wb-chip')].map(c => c.textContent) };
    });
    assert.ok(!/is-buchstaben/.test(n.cls) && n.w.includes('in sostanza') && !n.w.includes('In sostanza'), 'normaler Wortkasten: ' + JSON.stringify(n));
    await ctx.close();
  });

  await step('Wortkasten 393×852: benutzter Buchstabe gesperrt (Antippen, Blatt, Ziehen), frei nach dem Entfernen; doppelt zählt nicht (B26)', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true, storage: { 'daje-jahrgang-v1': '{"klasse":10}' } });
    await page.evaluate(id => openListening(id), 'g-daje-b1b2-038');
    await page.waitForTimeout(300);
    const F = '#listening-form';
    const chip = w => page.locator(`${F} .word-bank [data-ix-word="${w}"]`);
    const werte = () => page.evaluate(() => [...document.querySelectorAll('#listening-form input.gap')].map(i => i.value));
    await chip('C').tap();
    assert.equal((await werte())[0], 'C', 'C in Lücke 1');
    assert.equal(await chip('C').getAttribute('aria-disabled'), 'true', 'C nicht gesperrt');
    assert.match(await chip('C').getAttribute('class'), /is-used/);
    // nochmal antippen (erzwungen, Playwright wartet sonst auf „enabled“): nichts passiert
    await chip('C').tap({ force: true });
    assert.deepEqual((await werte()).filter(Boolean), ['C'], 'gesperrter Buchstabe eingesetzt');
    // Ziehen eines gesperrten Chips setzt nichts ein
    const r = await chip('C').boundingBox(), z = await page.locator(`${F} input.gap`).nth(3).boundingBox();
    await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
    await page.mouse.down();
    await page.mouse.move(z.x + 10, z.y + 10, { steps: 8 });
    await page.mouse.up();
    assert.deepEqual((await werte()).filter(Boolean), ['C'], 'gesperrter Buchstabe gezogen');
    // Blatt (Lücke antippen): C gesperrt, Antippen tut nichts
    await page.locator(`${F} input.gap`).nth(1).tap();
    const sheet = page.locator('dialog.ix-blatt.blatt-woerter[open]');
    await sheet.waitFor();
    assert.equal(await sheet.locator('[data-blatt-wort="C"]').getAttribute('aria-disabled'), 'true', 'Blatt: C nicht gesperrt');
    await sheet.locator('[data-blatt-wort="C"]').tap({ force: true });
    assert.equal((await werte())[1], '', 'Blatt: gesperrtes C eingesetzt');
    if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/iphone-038-gesperrt.png' });
    await page.keyboard.press('Escape');
    await page.evaluate(() => document.querySelector('dialog.ix-blatt[open]')?.close());
    // entfernen → wieder frei
    await page.evaluate(() => {
      const i = document.querySelector('#listening-form input.gap');
      i.value = '';
      i.dispatchEvent(new Event('input', { bubbles: true }));
    });
    assert.equal(await chip('C').getAttribute('aria-disabled'), null, 'C nach dem Entfernen noch gesperrt');
    // Bewertung: C in Lücke 5 und 6 (beide „richtig“ möglich) zählt nur einmal
    const r2 = await page.evaluate(() => {
      const q = TheisContent.singleUseGaps;
      const x = STOCK_PACKAGES.find(p => p.id === 'g-daje-b1b2-038').questions[0];
      const a = Object.fromEntries(x.gaps.map(g => [g.id, g.acceptedAnswers[0]]));
      a.g5 = 'C';
      a.g6 = 'C';
      return { single: q(x), got: TheisContent.scoreAnswer(x, JSON.stringify(a)).got, all: TheisContent.assessAnswer(x, JSON.stringify(a)) };
    });
    assert.deepEqual(r2, { single: true, got: 9, all: false });
    // nach dem Prüfen: Lücke 6 (zweites C) rot, Lücke 5 grün – wie die Wertung
    await page.evaluate(() => {
      const x = STOCK_PACKAGES.find(p => p.id === 'g-daje-b1b2-038').questions[0];
      document.querySelectorAll('#listening-form input.gap').forEach(i => {
        const g = x.gaps.find(v => v.id === i.dataset.part);
        i.value = g.id === 'g5' || g.id === 'g6' ? 'C' : g.acceptedAnswers[0];
        i.dispatchEvent(new Event('input', { bubbles: true }));
      });
    });
    await page.click('#listening-form .checkbar [type=submit]');
    await page.waitForTimeout(200);
    const cls = await page.evaluate(() => Object.fromEntries(['g5', 'g6'].map(g => [g, document.querySelector(`#listening-form input.gap[data-part="${g}"]`).className])));
    assert.match(cls.g5, /is-correct/, 'Lücke 5: ' + cls.g5);
    assert.match(cls.g6, /is-wrong/, 'Lücke 6: ' + cls.g6);
    await ctx.close();
  });

  await step('B26 Fettdruck: **…** im Lückentext (remoto-m1), in der deutschen Anweisung und in der Unterrichtsnotiz als <b>, nie wörtlich', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true, storage: { 'daje-jahrgang-v1': '{"klasse":11}' } });
    await page.evaluate(id => openListening(id), 'g-it11-remoto-m1');
    await page.waitForTimeout(200);
    const a = await page.evaluate(() => {
      const t = document.querySelector('#listening-form .gap-text');
      return { b: [...t.querySelectorAll('b')].map(b => b.textContent).slice(0, 3), stern: /\*/.test(t.innerText), gaps: t.querySelectorAll('input.gap').length };
    });
    assert.deepEqual(a.b, ['nacque', 'scrisse', 'Ebbe'], 'fett im Lückentext: ' + JSON.stringify(a));
    assert.equal(a.stern, false, 'Sternchen im Lückentext sichtbar');
    assert.ok(a.gaps >= 10, 'Lücken fehlen');
    // deutsche Anweisung zuerst (Einstellung) mit **lo**
    await page.evaluate(() => { setInstrPref('de'); openListening('g-ecco2-pronomi-testo-l1'); });
    await page.waitForTimeout(200);
    const b = await page.evaluate(() => [...document.querySelectorAll('#listening-form .q-prompt[lang="de"]')].map(e => ({ t: e.innerText, b: e.querySelectorAll('b').length })));
    assert.ok(b.length && b.every(x => !/\*/.test(x.t)) && b.some(x => x.b > 0), 'deutsche Anweisung: ' + JSON.stringify(b.slice(0, 2)));
    await page.evaluate(() => setInstrPref('target'));
    // Unterrichtsnotiz „Zum Einstieg“ (Lehrkraft)
    await page.evaluate(() => { setPortalAudience('teach'); openListening('g-ecco2-infinito-verbi-l1'); });
    await page.waitForTimeout(200);
    const c = await page.evaluate(() => { const n = document.querySelector('.learn-note'); return n ? { t: n.innerText, b: n.querySelectorAll('b').length } : null; });
    assert.ok(c && !/\*/.test(c.t) && c.b >= 4, 'Unterrichtsnotiz: ' + JSON.stringify(c));
    await ctx.close();
  });

  await step('B26 Markdown (QA F26-03/04): in den 39 gemeldeten Paketen nirgends wörtliche **, __ oder _kursiv_ – Lernende und Lehrkraft, 393×852', async () => {
    const ids = fs.readFileSync(path.join(__dirname, 'fixtures', 'offen26-markdown-ids.txt'), 'utf8').trim().split(/\s+/);
    assert.equal(ids.length, 39);
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true });
    const roh = /\*\*|__|(^|[\s(«„“"'’—–-])_[^\s_][^_\n]*_(?=[\s.,;:!?)»“"'’—–-]|$)|(^|[\s(«„“])\*[^\s*][^*\n]*\*(?=[\s.,;:!?)»“]|$)/m;
    const fehler = [], notiz = {};
    for (const who of ['learn', 'teach']) {
      await page.evaluate(w => setPortalAudience(w), who);
      for (const id of ids) {
        await page.evaluate(i => openListening(i), id);
        await page.waitForTimeout(60);
        const t = await page.evaluate(() => {
          const m = document.querySelector('#listening-form')?.closest('main, .view, section') || document.body;
          return { t: m.innerText, notiz: document.querySelectorAll('.learn-note li, .teacher-notes li').length };
        }).then(r => ((notiz[who + id] = r.notiz), r.t));
        const hit = roh.exec(t);
        if (hit) fehler.push(who + ' ' + id + ': „' + t.slice(Math.max(0, hit.index - 20), hit.index + 30).replace(/\n/g, ' ') + '“');
        else if (!notiz[who + id] && /ecco|modi-frase/.test(id)) fehler.push(who + ' ' + id + ': keine Unterrichtsnotiz geprüft');
      }
    }
    assert.deepEqual(fehler, []);
    // die drei Stellen sichtbar ausgezeichnet
    await page.evaluate(() => { setPortalAudience('learn'); openListening('g-it13-remoto-prod-m3'); });
    await page.waitForTimeout(100);
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('#listening-form .gap-text i')].some(e => /Divina Commedia/.test(e.textContent))), 'it13-remoto-prod-m3: Divina Commedia kursiv');
    await page.evaluate(() => openListening('g-ecco1-condizionale-regolare-l1'));
    await page.waitForTimeout(100);
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('li i')].some(e => /Al posto tuo/.test(e.textContent))), 'condizionale-regolare-l1: „Al posto tuo …“ kursiv');
    await ctx.close();
  });

  await step('B27 Quelle: Pakete ohne Lesetext (018/041/121/167/181) zeigen „da Wikipedia, adattato“ im Auftrag, die Quellenzeile mit oldid unter „Quelle und Hinweise“; 084 ohne ergänzte Ortsangaben', async () => {
    const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, touch: true, storage: { 'daje-jahrgang-v1': '{"klasse":8}' } });
    for (const n of ['018', '041', '121', '167', '181', '084']) {
      await page.evaluate(id => openListening(id), 'g-daje-202-' + n);
      await page.waitForTimeout(150);
      const r = await page.evaluate(() => {
        const d = document.querySelector('details.listen-sources');
        d.open = true;
        const vis = e => !!e && e.getClientRects().length > 0;
        const prompt = [...document.querySelectorAll('#listening-form .q-prompt, #listening-form h3, .reading h3, h3')].filter(vis).map(e => e.innerText).join(' | ');
        return { prompt, quelle: d.innerText, link: [...d.querySelectorAll('a')].map(a => a.href).find(h => /oldid=\d+/.test(h)) || '', text: document.body.innerText };
      });
      assert.match(r.prompt, /da Wikipedia, adattato/, n + ': Hinweis sichtbar: ' + r.prompt.slice(0, 160));
      assert.match(r.quelle, /Wikipedia \(it\.wikipedia\.org\), Version \d+/, n + ': Quellenzeile');
      assert.match(r.quelle, /CC BY-SA 4\.0/, n + ': Lizenz');
      assert.ok(r.link, n + ': Link mit oldid');
      if (n === '084') assert.ok(!/Francia|Atlanta, negli Stati Uniti/.test(r.text) && /nel cimitero americano/.test(r.text), '084: Ortsangaben wie in der Voce');
    }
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
