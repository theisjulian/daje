/* Browsertest Build 46 · Nachprüfung (UEBERGABE-OPUS.md 7k-b46-nachpruefung; Befunde aus der unabhängigen Nachprüfung runde45)
 *  N45-02 Sperre zeigt ihren eigenen Tipp   N45-03 Suche „c’è“   N45-04 Aufgabenlink mit Stufen: gleicher Stand in Liste und Ergebnis
 *  N45-05 Lernjahre bei jeder Schriftgröße lesbar   N45-06/07 Bedeutungen und „und“ in der Schreibrunde
 *  N45-12 Ausgeblendete Hörübung teilen   N45-13 Druckfenster dunkel   N45-15 Übungsart-Blatt, Aufgabenlink, Startkarte, Buchdeckel
 *
 * Start (im Ordner portal):  CHROMIUM_PATH=/opt/pw-browsers/chromium node tests/nachpruefung46.e2e.cjs
 * Eigener Server auf dist, frische Browserprofile, kein Netz nach außen. BILDER=<Ordner> speichert Aufnahmen.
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
    const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1180, height: 820 }, locale: 'de-DE', reducedMotion: 'reduce', hasTouch: !!opts.touch, deviceScaleFactor: 2, colorScheme: opts.dark ? 'dark' : 'light', forcedColors: opts.hc ? 'active' : 'none' });
    await ctx.route(/supabase\.co|youtube|ytimg|openverse/, r => r.abort());
    await ctx.addInitScript(() => (window.DAJE_E2E = true));
    await ctx.addInitScript(MOCK);
    const page = await ctx.newPage();
    page.on('dialog', d => d.accept());
    page.on('pageerror', e => problems.push('Seitenfehler: ' + e.message));
    await page.goto(base + (opts.url || '?intro=0'), { waitUntil: 'networkidle' });
    if (opts.klasse || opts.schrift) {
      await page.evaluate(([k, g]) => {
        if (k) localStorage.setItem('daje-jahrgang-v1', JSON.stringify({ klasse: k }));
        if (g) { prefs.textSize = g; applyLook(); }
      }, [opts.klasse, opts.schrift]);
      if (opts.klasse) await page.reload({ waitUntil: 'networkidle' });
      if (opts.schrift) await page.evaluate(g => { prefs.textSize = g; applyLook(); }, opts.schrift);
    }
    if (opts.lehrkraft)
      await page.evaluate(() => {
        save('daje-lehrkraft-ok', true);
        setPortalAudience('teach');
        refreshAudience();
      });
    return { ctx, page };
  }
  const IPHONE = { width: 393, height: 852 }, SE = { width: 320, height: 568 };
  const bild = (p, n, full) => process.env.BILDER && p.screenshot({ path: path.join(process.env.BILDER, n + '.png'), fullPage: !!full });
  /* Texte, die über den Rand ihres Knopfs ragen */
  const ragt = (p, sel, rand = 0) => p.evaluate(([sel, rand]) => {
    const r = [];
    for (const b of document.querySelectorAll(sel)) {
      const B = b.getBoundingClientRect(), w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
      if (!B.width) continue;
      while (w.nextNode()) {
        const g = document.createRange();
        g.selectNodeContents(w.currentNode);
        for (const q of g.getClientRects()) if (q.width && (q.right > B.right - rand + 0.5 || q.left < B.left + rand - 0.5)) r.push(w.currentNode.textContent.trim() + ' ' + Math.round(q.right - B.right));
      }
    }
    return [...new Set(r)];
  }, [sel, rand]);
  const breit = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

  await step('N45-05 Lernjahre: jede Schriftgröße, 320–1194 px, hell und dunkel – kein Text über dem Nachbarn, gewähltes Jahr sichtbar', async () => {
    for (const [v, dark] of [[SE], [{ width: 375, height: 667 }], [IPHONE], [IPHONE, true], [{ width: 744, height: 1133 }], [{ width: 834, height: 1194 }], [{ width: 1194, height: 834 }]])
      for (const schrift of ['normal', 'gross', 'sehrgross']) {
        const { ctx, page: p } = await fresh({ viewport: v, touch: true, dark, klasse: 9, schrift });
        for (const seite of ['grammatik', 'wuerfeln', 'verben', 'zahlen']) {
          await p.evaluate(s => nav(s), seite);
          await p.waitForTimeout(120);
          const wo = `${seite} ${v.width} ${schrift}`;
          assert.deepEqual(await ragt(p, '.ws-seg > button'), [], wo);
          assert.ok((await breit(p)) <= 1, wo + ': Seite nicht breiter als der Bildschirm');
          const s = await p.evaluate(() => { const z = document.querySelector('.ws-seg'), on = z?.querySelector('[aria-selected="true"]'); if (!on) return true; const Z = z.getBoundingClientRect(), O = on.getBoundingClientRect(); return O.left >= Z.left - 1 && O.right <= Z.right + 1; });
          assert.ok(s, wo + ': gewählter Knopf ganz sichtbar');
          if (seite === 'grammatik') {
            const h = await p.evaluate(() => { const z = [...document.querySelectorAll('.gr-band .band-grade')].map(e => e.getClientRects().length); return Math.max(...z); });
            assert.equal(h, 1, wo + ': „Klasse 9“ in einer Zeile');
            if (v.width >= 700) assert.ok(await p.evaluate(() => { const z = document.querySelector('.gr-band'); return z.scrollWidth <= z.clientWidth + 1; }), wo + ': am iPad alle Lernjahre auf einen Blick');
            if (schrift === 'sehrgross') await bild(p, `band-${v.width}${dark ? '-dunkel' : ''}`);
          }
        }
        await ctx.close();
      }
  });

  await step('N45-04 Aufgabenlink mit Stufen: „1 von 5“ in Liste und Ergebnis, nach dem Kern die gewählte Stufe', async () => {
    const T = await fresh({ lehrkraft: true });
    const url = await T.page.evaluate(() => {
      const t = grTopics().find(t => t.id === 'ecco2-si-ripasso');
      grKern(t).forEach(x => wsToggle(x.id));
      wsComposer();
      document.querySelector('[data-ws-diff-kern]').click();
      return hwURL({ title: wsDraft.title + ' · alle Stufen', items: wsDraft.sheets.flat().map(i => 'g:' + i) });
    });
    await T.ctx.close();
    const loesen = p => p.evaluate(() => {
      const x = currentLesson(), st = lessonProgress();
      for (const k of x.questions) {
        if (k.pairs) st.answers[k.id] = JSON.stringify(Object.fromEntries(k.pairs.map(p => [p.id, p.id])));
        else if (k.gaps) st.answers[k.id] = JSON.stringify(Object.fromEntries(k.gaps.map(g => [g.id, (g.acceptedAnswers || [g.answer])[0]])));
        else if (k.items) st.answers[k.id] = JSON.stringify(Object.fromEntries(k.items.map(g => [g.id, (g.acceptedAnswers || ['x'])[0]])));
        else st.answers[k.id] = 'x';
      }
      persistPortal();
      renderListening();
      checkListening();
    });
    for (const stufe of [3, 0]) {
      const { ctx, page: p } = await fresh({ viewport: IPHONE, touch: true, url: url.replace(/^https?:\/\/[^/]+\//, '') });
      await p.waitForSelector('.hw-stufen');
      if (!stufe) {
        // N45-15: „alle“ steht nicht allein in einer Zeile, keine Zeile beginnt mit „·“
        const z = await p.evaluate(() => [...document.querySelectorAll('.hw-stufen .pill')].map(b => Math.round(b.getBoundingClientRect().top)));
        assert.equal(new Set(z).size, 1, 'Stufen in einer Zeile: ' + z);
        const punkt = await p.evaluate(() => {
          const r = [];
          for (const s of document.querySelectorAll('.hw-text > small')) {
            const w = document.createTreeWalker(s, NodeFilter.SHOW_TEXT);
            const L = s.getBoundingClientRect().left;
            while (w.nextNode()) { const i = w.currentNode.textContent.indexOf('·'); if (i < 0) continue; const g = document.createRange(); g.setStart(w.currentNode, i); g.setEnd(w.currentNode, i + 1); if (g.getBoundingClientRect().left < L + 3) r.push(s.textContent); }
          }
          return r;
        });
        assert.deepEqual(punkt, []);
        await bild(p, 'aufgabenlink', true);
      }
      if (stufe) await p.click(`[data-kl-stufe="${stufe}"]`);
      const kern = await p.evaluate(() => [...document.querySelectorAll('.hw-tasks:not(.hw-frei) [data-lesson]')].map(b => b.dataset.lesson));
      assert.equal(kern.length, 5);
      let id = kern[0];
      for (let i = 1; i <= 5; i++) {
        await p.evaluate(i => document.querySelector(`#main [data-lesson="${i}"]`).click(), id);
        await p.waitForTimeout(150);
        await loesen(p);
        await p.waitForSelector('.hw-next');
        const t = await p.innerText('.hw-next');
        const erledigt = await p.evaluate(() => hwDone(hwResolve('g:' + currentLesson().id)));
        assert.ok(erledigt, 'Übung gelöst: ' + id);
        assert.match(t, new RegExp(`^${i} von 5 erledigt`), `Stufe ${stufe}, Übung ${i}: ${t}`);
        if (i === 5) await bild(p, 'aufgabenlink-kern-fertig-' + stufe);
        const next = await p.evaluate(() => { const b = document.querySelector('.hw-next [data-lesson]'); return b ? { id: b.dataset.lesson, st: STOCK_PACKAGES.find(x => x.id === b.dataset.lesson).grammar.difficulty } : null; });
        if (i < 5) assert.ok(kern.includes(next.id), 'erst der Kern');
        else if (stufe) assert.equal(next.st, 'schwer', 'dann die gewählte Stufe');
        else assert.equal(next, null, 'ohne Wahl nur „Zur Aufgabenliste“');
        id = next?.id;
      }
      await p.click('.hw-next [data-kl-list]');
      await p.waitForTimeout(150);
      assert.match(await p.innerText('.page-head'), /5 von 5 erledigt/);
      await ctx.close();
    }
  });

  await step('N45-02 Jede Sperre zeigt ihren eigenen Tipp in der Übung', async () => {
    const { ctx, page: p } = await fresh({ viewport: IPHONE, touch: true });
    const faelle = await p.evaluate(() => {
      const r = [];
      for (const x of STOCK_PACKAGES) for (const q of x.questions || []) if (q.type === 'sentence_completion') for (const it of q.items) if (it.rejectHints) { const w = Object.keys(it.rejectHints)[0], o = it.reject.find(z => !it.rejectHints[z]); r.push([x.id, q.id, it.id, w, it.rejectHints[w], o, it.hint]); }
      return r;
    });
    assert.ok(faelle.length >= 10);
    for (const [id, q, i, w, tipp, o, hint] of faelle.slice(0, 4))
      for (const [a, t] of [[w, tipp], [o, hint]]) {
        if (!a) continue;
        await p.evaluate(([id, q, i, a]) => { openListening(id); const st = lessonProgress(); st.answers = { [q]: JSON.stringify({ [i]: a }) }; persistPortal(); renderListening(); checkListening(); }, [id, q, i, a]);
        await p.waitForTimeout(100);
        const txt = await p.evaluate(() => document.querySelector('.sc-hint')?.textContent.replace(/\s+/g, ' ') || '');
        const nackt = s => s.replace(/[*_\s]/g, '');
        assert.ok(nackt(txt).includes(nackt(t)), `${id} ${i} „${a}“: ${txt} ≠ ${t}`);
      }
    await bild(p, 'sperre-tipp');
    await ctx.close();
  });

  await step('N45-03/14 Suche: „c’è“ in jeder Schreibung, naheliegende Wörter', async () => {
    const { ctx, page: p } = await fresh({ viewport: IPHONE, touch: true });
    const suche = q => p.evaluate(q => { dajeSuche.open(q); return [...document.querySelectorAll('#su-res .su-item b')].map(b => b.textContent); }, q);
    for (const q of ['c’è', "c'è", 'ce', 'c e']) assert.equal((await suche(q))[0], 'C’è e ci sono', q);
    await bild(p, 'suche-ce');
    for (const [q, re] of [['noch nicht', /ancora/], ['Artikel vor Vokal', /articolo/], ['Zahlen bis 100', /Numeri|Zahlen/], ['Emigration', /emigra|periodo|trapassato/]]) assert.ok((await suche(q)).some(t => re.test(t)), q);
    await ctx.close();
    const L = await fresh({ lehrkraft: true });
    for (const q of ['Klausur', 'Kurzarbeit']) assert.ok((await L.page.evaluate(q => { dajeSuche.open(q); return [...document.querySelectorAll('#su-res .su-item b')].map(b => b.textContent); }, q)).includes('Unterrichtsmappe'), q);
    assert.ok((await L.page.evaluate(() => { dajeSuche.open('Wörter Lektion 2 Klasse 9'); return document.querySelector('#su-res').innerText; })).includes('Secondo anno · 2'), 'Wörter Lektion 2 Klasse 9');
    await L.ctx.close();
  });

  await step('N45-12 Ausgeblendete Hörübung: Lehrkraft bekommt keinen Link, Lernende den richtigen Hinweis; andere Seiten teilen wie bisher', async () => {
    const { ctx, page: p } = await fresh({ lehrkraft: true });
    await p.evaluate(() => openListening('it-a2-ordine-al-bar'));
    assert.equal(await p.evaluate(() => document.querySelectorAll('#main [data-kl-one]').length), 0, 'kein „Mit Klasse teilen“');
    assert.ok(await p.evaluate(() => !!document.querySelector('#main [data-bm-enter]')), 'Beamer-Ansicht bleibt');
    await p.click('#share');
    const stand = () => p.evaluate(() => ({ lead: document.getElementById('share-lead').textContent, url: document.getElementById('share-url').checkVisibility(), knopf: document.getElementById('copy-link').checkVisibility(), qr: document.getElementById('share-qr').checkVisibility(), zu: document.querySelector('#share-dialog [data-close]').checkVisibility() }));
    let s = await stand();
    assert.match(s.lead, /nur für dich sichtbar.*öffnet sich bei Lernenden nicht/);
    assert.deepEqual([s.url, s.knopf, s.qr, s.zu], [false, false, false, true]);
    await bild(p, 'teilen-hoeren');
    await p.click('#share-dialog [data-close]');
    for (const weg of [() => openListening('g-ecco2-si-ripasso-m2'), () => nav('grammatik')]) {
      await p.evaluate(weg);
      await p.click('#share');
      s = await stand();
      assert.deepEqual([s.url, s.knopf], [true, true]);
      assert.ok(!/Lernenden nicht/.test(s.lead));
      await p.click('#share-dialog [data-close]');
    }
    await ctx.close();
    for (const [id, t] of [['it-a2-ordine-al-bar', 'Diese Hörübung zeigt dir deine Lehrkraft im Unterricht.'], ['gibt-es-nicht', 'Diese Übung ist hier nicht verfügbar.']]) {
      const L = await fresh({ viewport: IPHONE, touch: true, url: '?intro=0&hoeren=' + id });
      await L.page.waitForFunction(t => document.getElementById('toast').textContent.includes(t), t, { timeout: 4000 });
      await bild(L.page, 'link-' + id);
      await L.ctx.close();
    }
  });

  await step('N45-13 Druckfenster dunkel: Gewähltes hebt sich ab; das Blatt bleibt weiß', async () => {
    const { ctx, page: p } = await fresh({ viewport: IPHONE, touch: true, dark: true, lehrkraft: true });
    await p.evaluate(() => { docState.layout = 'test-de'; openVocabDoc('it-ecco1-m2-arte-cultura-scienze'); });
    await p.waitForTimeout(300);
    await p.click('[data-dlg-side]');
    await p.waitForTimeout(400);
    await bild(p, 'druckfenster-dunkel');
    const r = await p.evaluate(() => {
      const rgba = s => (s.match(/[\d.]+/g) || []).map(Number);
      const mix = (el) => { const l = []; for (let e = el; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); const a = c.length === 4 ? c[3] : 1; if (c.length && a) l.push([c, a]); if (a === 1 && c.length) break; } let o = [0, 0, 0]; for (const [c, a] of l.reverse()) o = o.map((x, i) => x * (1 - a) + c[i] * a); return o; };
      const lum = c => { const [r, g, b] = c.map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const kon = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
      return [...document.querySelectorAll('#teaching-print .dlg-seg input:checked')].map(i => { const s = i.nextElementSibling; return { t: s.textContent.trim().slice(0, 20), flaeche: kon(mix(s), mix(s.parentElement)), text: kon(rgba(getComputedStyle(s).color).slice(0, 3), mix(s)) }; });
    });
    assert.ok(r.length >= 3, 'gewählte Knöpfe: ' + r.length);
    for (const x of r) assert.ok(x.flaeche >= 1.35 && x.text >= 4.5, JSON.stringify(x));
    await ctx.close();
  });

  await step('N45-15 Übungsart-Blatt: Text bleibt mit Abstand in der Kachel (320 und 393 px, groß und sehr groß)', async () => {
    for (const v of [SE, IPHONE])
      for (const schrift of ['normal', 'gross', 'sehrgross']) {
        const { ctx, page: p } = await fresh({ viewport: v, touch: true, klasse: 8, schrift, dark: v === IPHONE });
        await p.evaluate(() => nav('vokabeln'));
        await p.evaluate(() => document.querySelector('.ws-cover[data-vol="1"]').click());
        await p.evaluate(() => document.querySelector('[data-ws="unit"]').click());
        await p.waitForSelector('#ws-train-dialog[open]');
        assert.deepEqual(await ragt(p, '#ws-train-dialog .mode', 8), [], v.width + ' ' + schrift);
        await p.evaluate(() => document.querySelector('#ws-train-dialog [data-training-mode="definition"]')?.scrollIntoView({ block: 'end' }));
        await bild(p, `blatt-${v.width}-${schrift}`);
        await ctx.close();
      }
  });

  await step('N45-15 Startkarte „Lektion 1“ ungetrennt; Buchdeckel mit Luft zwischen Titel und Ziffer', async () => {
    const { ctx, page: p } = await fresh({ viewport: IPHONE, touch: true, klasse: 9 });
    await p.evaluate(() => nav('start'));
    assert.match(await p.evaluate(() => document.querySelector('#main').textContent), /Lektion\u00a0\d/);
    await bild(p, 'start');
    await ctx.close();
    for (const v of [{ width: 1194, height: 834 }, { width: 1440, height: 900 }, IPHONE])
      for (const schrift of ['normal', 'gross', 'sehrgross']) {
        const { ctx, page: p } = await fresh({ viewport: v, klasse: 9, schrift });
        await p.evaluate(() => nav('vokabeln'));
        await p.waitForTimeout(150);
        const r = await p.evaluate(() => [...document.querySelectorAll('.ws-cover')].filter(b => b.querySelector('.wc-num') && b.querySelector('.wc-series')).map(b => {
          const t = document.createRange(); t.selectNodeContents(b.querySelector('.wc-series'));
          const z = b.querySelector('.wc-num'), fs = parseFloat(getComputedStyle(z).fontSize) * z.currentCSSZoom, Z = z.getBoundingClientRect();
          const f = b.querySelector('.wc-foot').getBoundingClientRect();
          // Ziffer: Höhe rund 0,72 em, mittig in der Zeile
          return { luft: Math.round(Z.top + Z.height / 2 - 0.36 * fs - b.querySelector('.wc-series').getBoundingClientRect().bottom + parseFloat(getComputedStyle(b.querySelector('.wc-series')).paddingBottom)), unten: Math.round(b.getBoundingClientRect().bottom - f.bottom) };
        }));
        await bild(p, `deckel-${v.width}-${schrift}`);
        for (const x of r) assert.ok(x.luft >= 5 && x.unten >= 0, `${v.width} ${schrift}: ${JSON.stringify(r)}`);
        await ctx.close();
      }
  });

  await step('N45-06/07 Schreibrunde Italienisch → Deutsch: „wann“, „am Montag“, „ansehen und schauen“ zählen', async () => {
    const { ctx, page: p } = await fresh({ viewport: IPHONE, touch: true });
    const r = await p.evaluate(() => {
      const w = t => allTrainingWords().find(x => x.target === t);
      const wert = (t, a) => TheisGrading.compare(w(t), a, true, gleicheStichwoerter(w(t))).status;
      return [wert('quando', 'wann'), wert('il lunedì', 'am Montag'), wert('guardare', 'ansehen und schauen'), wert('basare su qs', 'auf etwas basieren'), TheisGrading.compare(w('l’atleta'), 'lo sportivo', false, siblingsOf(w('l’atleta'))).status, wert('quando', 'wo')];
    });
    assert.deepEqual(r, ['correct', 'correct', 'correct', 'correct', 'correct', 'wrong']);
    await ctx.close();
  });

  await browser.close();
  server.close();
  const bad = results.filter(r => r[0] !== 'ok');
  if (problems.length) console.log('Seitenfehler:\n  ' + [...new Set(problems)].join('\n  '));
  console.log(`\nnachpruefung46: ${results.length - bad.length}/${results.length} Schritte ok`);
  process.exit(bad.length || problems.length ? 1 : 0);
})();
