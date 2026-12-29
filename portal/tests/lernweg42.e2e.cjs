/* Browsertest Build 42 · Lernweg (UEBERGABE-OPUS.md 7k-b42-lernweg; Befunde runde41/lernweg, L41-01 … L41-22)
 *  Wertung über die Oberfläche: mehrere Bedeutungen, un/un’, Umlaut, Hinweise, Tipp, Lösung mit Lautsprecher, Lernstand
 *  Suche „Lektion 3“ · ein Abschnitt mit demselben Übungsart-Blatt · Zähler „Neu 3 / 10“
 *  Nächster Schritt nach Neuladen und am Themenende · kompaktes Ergebnis · Fehler wiederholen springt · leere Aufgabe
 *  Lernjahr in der Mitte (iPhone) · Rückweg an die alte Stelle · Kleinigkeiten (0 von 0, Umbrüche, Verbendung)
 *
 * Start (im Ordner portal):  CHROMIUM_PATH=/opt/pw-browsers/chromium node tests/lernweg42.e2e.cjs
 * Eigener Server auf dist, frische Browserprofile, kein Netz nach außen.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const DIST = path.resolve(path.join(__dirname, '..', 'dist'));
const MOCK = fs.readFileSync(path.join(__dirname, 'fixtures', 'klasse-mock.js'), 'utf8');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.md': 'text/markdown; charset=utf-8' };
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
  if (process.env.SCHRITT && !name.includes(process.env.SCHRITT)) return;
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
    const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1180, height: 820 }, locale: 'de-DE', reducedMotion: 'reduce', hasTouch: !!opts.touch, colorScheme: opts.dark ? 'dark' : 'light', forcedColors: opts.hc ? 'active' : 'none' });
    await ctx.route(/supabase\.co|youtube|ytimg|openverse/, r => r.abort());
    await ctx.addInitScript(() => (window.DAJE_E2E = true));
    await ctx.addInitScript(MOCK);
    const page = await ctx.newPage();
    page.on('dialog', d => d.accept());
    page.on('pageerror', e => problems.push('Seitenfehler: ' + e.message));
    await page.goto(base + '?intro=0', { waitUntil: 'networkidle' });
    if (!opts.lernend)
      await page.evaluate(() => {
        save('daje-lehrkraft-ok', true);
        setPortalAudience('teach');
        refreshAudience();
      });
    return { ctx, page };
  }

  const PHONE = { viewport: { width: 393, height: 852 }, touch: true, lernend: true };
  const klasse = (p, k) => p.evaluate(k => { localStorage.setItem('daje-jahrgang-v1', JSON.stringify({ klasse: k })); if (k > 11) localStorage.setItem('daje-niveau-v1', 'eA'); }, k).then(() => p.reload({ waitUntil: 'networkidle' }));
  const wort = (p, ziel, modus = 'write', richtung = 'de-it') =>
    p.evaluate(([z, m, r]) => {
      config.direction = r;
      const w = (typeof courseLessons === 'function' ? [1, 2, 3, 4].flatMap(b => courseLessons(b) || []) : []).flatMap(l => l.words).find(w => w.target === z);
      if (!w) throw new Error('Wort fehlt: ' + z);
      records[w.id] = { step: 3, difficult: false, due: '2000-01-01', lastDay: '2000-01-01', method: 'checked', attempts: 3 };
      persistProfiles();
      start([w], m);
      return w.id;
    }, [ziel, modus, richtung]);
  const antworte = async (p, text) => {
    await p.fill('#answer', text);
    await p.keyboard.press('Enter');
    await p.waitForTimeout(60);
    return (await p.innerText('.session .feedback, .session .hint')).replace(/\s+/g, ' ');
  };
  /* Beantwortet alle bewerteten Aufgaben richtig (außer den genannten Nummern) und korrigiert. */
  const loese = (p, falsch = []) =>
    p.evaluate(falsch => {
      const x = currentLesson(), s = lessonProgress();
      const wahl = q => (q.options ? q.options.map(o => o.id) : q.type === 'true_false' ? ['true', 'false'] : []);
      x.questions.forEach((q, i) => {
        if (!GRADED(q)) return;
        const probe = wahl(q).find(id => TheisContent.assessAnswer(q, id));
        const bad = wahl(q).find(id => !TheisContent.assessAnswer(q, id));
        if (probe) s.answers[q.id] = falsch.includes(i + 1) ? bad : probe;
        else if (q.gaps) s.answers[q.id] = JSON.stringify(Object.fromEntries(q.gaps.map((g, k) => [g.id ?? k, falsch.includes(i + 1) && !k ? 'zzz' : (g.acceptedAnswers || [g.answer])[0]])));
      });
      persistPortal();
      checkListening();
      return s.lastResult;
    }, falsch);
  const banner = async p => (await p.innerText('.result-banner')).replace(/\s+/g, ' ');

  await step('L41-01/02 Italienisch → Deutsch: beide Bedeutungen in einem Feld, „der Montag“ allein; gemischt → Hinweis, Lernstand steigt nur bei richtig', async () => {
    const { ctx, page: p } = await fresh(PHONE);
    const id = await wort(p, 'per terra', 'write', 'it-de');
    assert.match(await antworte(p, 'auf der Erde, auf dem Boden'), /^Richtig\./);
    assert.ok((await p.evaluate(id => records[id].step, id)) > 3, 'Stufe steigt');
    await wort(p, 'per terra', 'write', 'it-de');
    assert.match(await antworte(p, 'auf dem Boden, im Himmel'), /Ein Teil stimmt\. Das passt nicht: „im Himmel“/);
    assert.equal(await p.evaluate(() => session.checked), false, 'noch einmal versuchen');
    await wort(p, 'il lunedì', 'write', 'it-de');
    assert.match(await antworte(p, 'der Montag'), /^Richtig\./);
    await wort(p, 'la strada', 'write', 'it-de');
    assert.match(await antworte(p, 'Strasse'), /^Richtig\./, 'L41-13');
    await ctx.close();
  });

  await step('S1/S3 Ergänzung: „il lago“ genügt (DE → IT), „die Wohnung“ für la casa: „Auch richtig! Hier gesucht: das Haus“', async () => {
    const { ctx, page: p } = await fresh(PHONE);
    await wort(p, 'il lago, i laghi');
    assert.match(await antworte(p, 'il lago'), /^Richtig\. il lago, i laghi/);
    await wort(p, 'la casa', 'write', 'it-de');
    assert.match(await antworte(p, 'die Wohnung'), /^Auch richtig! Hier gesucht: das Haus/);
    assert.equal(await p.evaluate(() => session.correct), true);
    await ctx.close();
  });

  await step('L41-02 Gespeicherter Lernstand der aufgeteilten Einträge bleibt nach Neuladen (Schlüssel unverändert)', async () => {
    const { ctx, page: p } = await fresh(PHONE);
    const id = await wort(p, 'il lunedì');
    assert.match(id, /-aa-giorni-001$/);
    await p.reload({ waitUntil: 'networkidle' });
    assert.equal(await p.evaluate(id => records[id].step, id), 3);
    await ctx.close();
  });

  await step('L41-03/16 un’armadio, un amica, citta, l armadio: Hinweis mit Grund, danach richtig; L41-17 Wort mit Lautsprecher bei „Richtig“', async () => {
    const { ctx, page: p } = await fresh(PHONE);
    await wort(p, 'l’armadio');
    assert.match(await antworte(p, "un'armadio"), /Es ist männlich, also un ohne Apostroph/);
    const r = await antworte(p, 'un armadio');
    assert.match(r, /Richtig/);
    assert.equal(await p.textContent('.feedback .fb-sol b'), 'l’armadio');
    assert.equal(await p.locator('.feedback .fb-sol .speak-btn').count(), 1);
    await wort(p, 'l’armadio');
    assert.match(await antworte(p, 'l armadio'), /fehlt ein Apostroph/);
    await wort(p, 'la città');
    assert.match(await antworte(p, 'citta'), /Artikel und Akzent fehlen noch/);
    const fb = await antworte(p, 'la città');
    assert.ok(!/Gut erinnert/.test(fb) && /la città/.test(fb), fb);
    // Rückmeldung bleibt über der festen Leiste
    const lage = await p.evaluate(() => [document.querySelector('.session .feedback').getBoundingClientRect().bottom, document.querySelector('.session .session-actions').getBoundingClientRect().top]);
    assert.ok(lage[0] <= lage[1] + 1, 'Rückmeldung verdeckt: ' + lage);
    await ctx.close();
  });

  await step('L41-15 Tipp: Artikel sofort, jeder weitere Tipp ein Buchstabe des Worts', async () => {
    const { ctx, page: p } = await fresh(PHONE);
    await wort(p, 'la donna');
    const tipps = [];
    for (let i = 0; i < 2; i++) {
      await p.click('[data-action="word-hint"]');
      tipps.push((await p.innerText('main')).replace(/\s+/g, ' '));
    }
    assert.match(tipps[0], /5 Buchstaben\. Beginnt mit „la d…“/);
    assert.match(tipps[1], /Beginnt mit „la do…“/);
    await ctx.close();
  });

  await step('L41-04 Suche „Lektion 3“ und „Primo anno“ finden Lektionen, das eigene Lernjahr zuerst; Treffer öffnet die Lektion', async () => {
    const { ctx, page: p } = await fresh(PHONE);
    await klasse(p, 9);
    await p.evaluate(() => nav('suche'));
    await p.fill('.su-field input, input[type=search]', 'Lektion 3');
    await p.waitForTimeout(400);
    const treffer = await p.$$eval('[data-su-unit]', l => l.map(e => e.innerText.replace(/\s+/g, ' ')));
    assert.ok(treffer.length >= 2, 'Treffer: ' + treffer);
    assert.match(treffer[0], /Secondo anno/, 'Klasse 9: zuerst das zweite Lernjahr – ' + treffer[0]);
    await p.fill('.su-field input, input[type=search]', 'Primo anno');
    await p.waitForTimeout(400);
    assert.ok((await p.locator('[data-su-unit]').count()) >= 3);
    await p.locator('[data-su-unit]').first().click();
    await p.waitForTimeout(200);
    assert.equal(await p.evaluate(() => view), 'vokabeln');
    await ctx.close();
  });

  await step('L41-09 Ein Abschnitt öffnet dasselbe Übungsart-Blatt: Empfohlen, „Alles abfragen“, Wörter ansehen, Liste drucken', async () => {
    const { ctx, page: p } = await fresh(PHONE);
    await p.evaluate(() => nav('vokabeln'));
    await p.click('[data-ws="open"]');
    await p.locator('[data-ws="one"]').nth(1).click();
    const d = p.locator('#ws-train-dialog[open]');
    await d.waitFor();
    const t = (await d.innerText()).replace(/\s+/g, ' ');
    assert.match(t, /Empfohlen Gemischt .*Alles abfragen/);
    assert.match(t, /Richtung beim Schreiben/);
    await d.locator('.ws-train-liste summary').click();
    assert.ok((await d.locator('.activity-word-preview p').count()) > 5);
    const ende = await d.evaluate(e => ((e.scrollTop = e.scrollHeight), [e.querySelector('[data-doc-open]').getBoundingClientRect().bottom, innerHeight]));
    assert.ok(ende[0] <= ende[1], 'Ende der offenen Liste erreichbar: ' + ende);
    assert.equal(await p.locator('#vocabulary-set-dialog').count(), 0, 'nur noch ein Fenster');
    // L41-10: Vorschau zählt für sich
    await d.locator('[data-ws="ganz"]').click();
    const zaehler = async () => (await p.innerText('.session-count')).replace(/\s+/g, ' ').trim();
    assert.match(await zaehler(), /^Neu 1 \/ 10$/);
    await p.evaluate(() => document.querySelector('.session [data-rate], .session [data-action="flip"]')?.click());
    for (let i = 0; i < 24 && /^Neu/.test(await zaehler()); i++) {
      await p.evaluate(() => (document.querySelector('.session .rate button, .session [data-rate], .session .session-actions .button') || document.querySelector('.flashcard')).click());
      await p.waitForTimeout(30);
    }
    assert.match(await zaehler(), /^1 \/ 10$/);
    await ctx.close();
  });

  await step('L41-06 „Nächste Übung“ steht auch nach dem Neuladen; am Themenende „Zurück zum Thema“', async () => {
    const { ctx, page: p } = await fresh(PHONE);
    const erste = await p.evaluate(() => grTopics().find(t => t.items.length > 2 && t.items[0].questions.some(q => q.gaps)).items[0].id);
    await p.evaluate(id => openListening(id), erste);
    await loese(p);
    assert.match(await banner(p), /Nächste Übung/);
    await p.reload({ waitUntil: 'networkidle' });
    assert.match(await banner(p), /Nächste Übung/, 'nach Neuladen');
    await p.evaluate(() => openListening(grTopics().find(t => /leseverstehen$/.test(t.id)).items.at(-1).id));
    const r = await loese(p);
    const text = await banner(p);
    assert.match(text, /Zurück zum Thema/, JSON.stringify(r));
    await p.click('.result-banner [data-gr-topic]');
    await p.waitForTimeout(150);
    assert.equal(await p.evaluate(() => view + '/' + !!GR_STATE.topic), 'grammatik/true');
    await ctx.close();
  });

  await step('L41-07/08/14 Eine nach der anderen: falsche Aufgabe genannt und zuerst gezeigt, Ergebnis wird eine Zeile, Verbessern überspringt Erledigtes, leere Aufgabe mit Sprung', async () => {
    const { ctx, page: p } = await fresh(PHONE);
    const id = await p.evaluate(() => grTopics().filter(t => /leseverstehen$/.test(t.id)).flatMap(t => t.items).find(x => x.questions[1].type === 'true_false' && !GRADED(x.questions.at(-1)))?.id);
    assert.ok(id, 'passende Leseübung');
    await p.evaluate(id => (setFocusMode(true), openListening(id)), id);
    const n = await p.evaluate(() => currentLesson().questions.length);
    await loese(p, [2]);
    const text = await banner(p);
    assert.match(text, /Noch nicht richtig: Aufgabe 2/);
    assert.match(text, /noch leer/);
    assert.equal(await p.locator('.qstep.is-falsch').count(), 1);
    assert.equal(await p.getAttribute('#listening-form fieldset.is-current', 'data-index'), '1', 'erste falsche Aufgabe zuerst');
    const hoch = async () => p.$eval('.result-banner', e => e.getBoundingClientRect().height);
    assert.ok((await hoch()) > 150, 'direkt nach dem Korrigieren groß');
    await p.click('[data-focus="next"]');
    assert.ok((await hoch()) <= 70, 'eine Zeile: ' + (await hoch()));
    assert.ok(await p.isVisible('.result-banner [data-portal="retry-wrong"]'));
    // Verbessern: nur Aufgabe 2, sofort „Erneut prüfen“
    await p.click('.result-banner [data-portal="retry-wrong"]');
    assert.equal(await p.getAttribute('#listening-form fieldset.is-current', 'data-index'), '1');
    assert.equal(await p.locator('[data-focus="next"]:visible').count(), 0, 'kein Weiter durch Erledigtes');
    assert.ok(await p.isVisible('#listening-form [type=submit]'));
    await p.evaluate(() => { const q = currentLesson().questions[1]; document.querySelector(`#q-${CSS.escape(q.id)} input[value="${['true', 'false'].find(v => TheisContent.assessAnswer(q, v))}"]`).click(); });
    assert.ok(await p.isVisible('#listening-form [type=submit]'), 'auch nach der Antwort');
    await p.click('#listening-form [type=submit]');
    assert.match(await banner(p), /Alles richtig!/);
    assert.match(await banner(p), /(Aufgabe \d+ ist|\d+ Aufgaben sind) noch leer/);
    await p.click('.result-banner [data-focus-go]');
    assert.ok(await p.$eval('#listening-form fieldset.is-current', (f, n) => !GRADED(currentLesson().questions[+f.dataset.index]) && +f.dataset.index < n, n));
    await ctx.close();
  });

  await step('L41-08 Zwei falsche: Weiter springt von der ersten zur zweiten falschen Aufgabe, Zurück ebenso', async () => {
    const { ctx, page: p } = await fresh(PHONE);
    const id = await p.evaluate(() => grTopics().flatMap(t => t.items).find(x => x.questions.length > 4 && x.questions.slice(0, 5).every(q => GRADED(q) && q.options))?.id);
    await p.evaluate(id => (setFocusMode(true), openListening(id)), id);
    await loese(p, [1, 4]);
    assert.match(await banner(p), /Noch nicht richtig: Aufgabe 1, 4/);
    await p.click('[data-portal="retry-wrong"]');
    await p.click('[data-focus="next"]');
    const idx = () => p.getAttribute('#listening-form fieldset.is-current', 'data-index');
    assert.equal(await idx(), '3');
    await p.click('[data-focus="prev"]');
    assert.equal(await idx(), '0');
    assert.ok(await p.isDisabled('[data-focus="prev"]'));
    await ctx.close();
  });

  await step('L41-05 Reine Schreibaufgabe: „Geschrieben“ statt „0 von 0 richtig“', async () => {
    const { ctx, page: p } = await fresh(PHONE);
    await p.evaluate(() => {
      const x = grTopics().find(t => /it13-scrittura$/.test(t.id)).items.find(x => !x.questions.some(GRADED));
      openListening(x.id);
      const s = lessonProgress();
      x.questions.forEach(q => (s.answers[q.id] = 'parola '.repeat(300)));
      checkListening();
      grGo(x.grammar.topic);
    });
    const t = await p.innerText('main');
    assert.ok(!/0 von 0/.test(t));
    assert.match(t, /Geschrieben/);
    await ctx.close();
  });

  await step('L41-11/20 iPhone, Klasse 11–13: gewähltes Lernjahr ganz sichtbar; „Teil B“ bricht nicht um', async () => {
    for (const k of [11, 12, 13]) {
      const { ctx, page: p } = await fresh(PHONE);
      await klasse(p, k);
      await p.evaluate(() => nav('grammatik'));
      const r = await p.$eval('.gr-band [aria-selected="true"]', e => { const b = e.getBoundingClientRect(); return [b.left, b.right, innerWidth, document.documentElement.scrollWidth]; });
      assert.ok(r[0] >= 0 && r[1] <= r[2], `Klasse ${k}: ${r}`);
      assert.ok(r[3] <= r[2], 'Seite rollt waagrecht');
      await ctx.close();
    }
  });

  await step('L41-12 Rückweg an die alte Stelle: Runde ✕, Browser-Zurück und „← Grammatik“', async () => {
    const { ctx, page: p } = await fresh(PHONE);
    await p.evaluate(() => nav('vokabeln'));
    await p.click('[data-ws="open"]');
    const runter = async y => {
      await p.evaluate(y => scrollTo(0, y), y);
      await p.waitForTimeout(80);
      return p.evaluate(() => scrollY);
    };
    const nah = async (y, was) => {
      await p.waitForTimeout(250);
      const j = await p.evaluate(() => scrollY);
      assert.ok(Math.abs(j - y) < 4, `${was}: ${y} → ${j}`);
    };
    const y1 = await runter(1200);
    assert.ok(y1 > 800);
    const unit = () => p.evaluate(() => [...document.querySelectorAll('[data-ws="unit"]')].find(b => b.getBoundingClientRect().top > 100).click());
    for (const weg of ['x', 'zurueck']) {
      await unit();
      await p.click('#ws-train-dialog [data-training-mode="cards"]');
      await p.waitForSelector('.session');
      if (weg === 'x') await p.click('[data-action="end"]');
      else await p.goBack();
      await p.waitForSelector('[data-ws="unit"]');
      await nah(y1, 'Runde ' + weg);
    }
    // „Wortschatz“ oben führt zur Übersicht, Browser-Vor bleibt möglich
    await p.evaluate(() => nav('grammatik'));
    await p.evaluate(() => document.querySelectorAll('details.et').forEach(d => (d.open = true)));
    await p.waitForTimeout(100);
    const y2 = await runter(1500);
    await p.evaluate(() => [...document.querySelectorAll('.et-zeile[data-gr-topic]')].find(b => b.getBoundingClientRect().top > 100).click());
    await p.waitForSelector('[data-gr-home]');
    await p.evaluate(() => document.querySelector('[data-gr-home]').click());
    await p.waitForSelector('.gr-band');
    await nah(y2, '← Grammatik');
    // Thema direkt geöffnet (kein Eintrag „Grammatik“ darunter): öffnet die Übersicht wie bisher
    const thema = await p.evaluate(() => grTopics()[0].id);
    await p.goto(base + '?seite=grammatik&buch=' + encodeURIComponent(thema), { waitUntil: 'networkidle' });
    await p.evaluate(() => document.querySelector('[data-gr-home]').click());
    await p.waitForSelector('.gr-band');
    await ctx.close();
  });

  await step('L41-18/19/21 Kleinigkeiten: „Die von früher zuerst“ nicht vor neuen Wörtern, Hinweis nicht gekappt, „Lies zuerst“ nur einmal', async () => {
    const { ctx, page: p } = await fresh(PHONE);
    await p.evaluate(() => nav('hoeren'));
    const f = await p.$$eval('.flag-unchecked', l => l.map(e => [e.scrollHeight, e.clientHeight, parseFloat(getComputedStyle(e).lineHeight) / parseFloat(getComputedStyle(e).fontSize)]));
    f.forEach(([s, c, lh]) => assert.ok(s <= c + 1 && lh >= 1.3, [s, c, lh].join()));
    const link = await p.evaluate(() => contentList('listening').find(x => x.media?.type === 'link' && x.questions.length > 1)?.id);
    await p.evaluate(id => openListening(id), link);
    assert.equal(((await p.innerText('.media-box')).match(/Lies zuerst/g) || []).length, 0);
    assert.match(await p.innerText('main'), /Zuerst die Fragen lesen/i);
    await ctx.close();
  });

  await step('L41-22 Verbtabelle: parlono heißt „Prüfe die Endung“, ohne „Deine Antwort“; echter Tippfehler im Stamm bleibt Tippfehler', async () => {
    const { ctx, page: p } = await fresh(PHONE);
    await p.evaluate(() => nav('verben'));
    const m = await p.evaluate(() => {
      const v = vbVerb('parlare');
      return ['parlono', 'palrano'].map(x => vbDiagnose(v.tenses.pres[5], x, { verb: v, tense: 'pres', p: 5 }));
    });
    assert.match(m[0].msg, /Prüfe die Endung für „loro“/);
    assert.equal(m[1].kind, 'typo');
    const t = await p.evaluate(() => vbFeedback('wrong', ['parlano'], 'parlono', { verb: vbVerb('parlare'), tense: 'pres', p: 5, tabelle: true }));
    assert.ok(!/Deine Antwort/.test(t));
    await ctx.close();
  });

  await step('Sprachen: neue Texte sind übersetzt (Englisch), auch mit geschütztem Leerzeichen', async () => {
    const { ctx, page: p } = await fresh(PHONE);
    const r = await p.evaluate(() => {
      uiLocale = 'en';
      return ['Richtig. Im Buch steht:', 'Aufgabe 6 ist noch leer.', 'Noch nicht richtig: Aufgabe', 'Fast: Prüfe Umlaut oder ß.', 'Schreiben (Teil\u00a0B)'].map(uiTranslateText);
    });
    assert.deepEqual(r, ['Correct. The book has:', 'Task 6 is still empty.', 'Not right yet: task', 'Almost: check the umlaut or ß.', 'Writing (part B)']);
    await ctx.close();
  });

  await browser.close();
  server.close();
  const bad = results.filter(r => r[0] !== 'ok');
  if (problems.length) console.log('Seitenfehler:\n  ' + [...new Set(problems)].join('\n  '));
  console.log(`\nlernweg42: ${results.length - bad.length}/${results.length} Schritte ok`);
  process.exit(bad.length || problems.length ? 1 : 0);
})();
