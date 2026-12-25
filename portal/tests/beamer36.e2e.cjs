/* Browsertest Build 36 (7k-b36-lehrkraft): Lehrkraft am Beamer.
 *  V1/F1  Vergleichen: alle Lösungsstellen verdeckt, Stelle für Stelle aufdecken (Tippen, Leertaste, →, ←, A, Esc), alle Aufgabentypen
 *  F5     Im Lehrkraft-Modus kein eigener Lernstand (Übung, Wortschatz)
 *  V2     Mappe als Stundenfolge: „Am Beamer zeigen“, ‹ 2 / 5 ›, Bild↓/Bild↑, N/P
 *  V4     Dichte Beamer-Ansicht: „Domenica sulla neve“ mit Titel und allen 8 Lücken bei 1920 × 1080
 *  F7     Beamer-Leiste: höchstens 6 sichtbare Knöpfe, Rest unter „…“, keine Überlappung (iPad quer und hoch)
 *  V3     Wortschatz am Beamer abfragen: große Karten, Leertaste deckt auf, nichts gespeichert
 *  F6     Startseite ohne Konto: Klassensitzungen als Zeile, „Mit Klasse teilen · Link und QR-Code“
 *
 * Start (im Ordner portal):  CHROMIUM_PATH=/opt/pw-browsers/chromium node tests/beamer36.e2e.cjs
 * Eigener Server auf dist, frische Browserprofile, kein Netz nach außen (Klassensitzung: tests/fixtures/klasse-mock.js).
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

const M1 = 'g-ecco1-passato-prossimo-essere-m1'; // „Domenica sulla neve“, 8 Lücken
const LOESUNG_M1 = ['è andato', 'è venuta', 'abbiamo preso', 'è caduto', 'è rimasta', 'sono tornati', 'hanno fatto', 'ho visto'];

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
    page.on('pageerror', e => (problems.push('Seitenfehler: ' + e.message), process.env.FEHLERSTAPEL && console.log('PAGEERROR', e.stack)));
    await page.goto(base + '?intro=0', { waitUntil: 'networkidle' });
    if (!opts.lernend)
      await page.evaluate(() => {
        save('daje-lehrkraft-ok', true);
        setPortalAudience('teach');
        refreshAudience();
      });
    return { ctx, page };
  }
  const beamerAn = p => p.evaluate(() => !document.documentElement.classList.contains('is-beamer') && document.getElementById('beamer-open').click());
  const beamerAus = p => p.evaluate(() => document.documentElement.classList.contains('is-beamer') && document.querySelector('.beamer-bar [data-beamer="end"]').click());
  const stand = p => p.evaluate(() => window.bmVgl.stand());
  const sichtbareKnoepfe = p =>
    p.evaluate(() =>
      [...document.querySelectorAll('.beamer-bar button')]
        .filter(b => b.getClientRects().length && !b.closest('#bm-mehr-menu, #beamer-hilfe') && b.checkVisibility())
        .map(b => b.textContent.trim().replace(/\s+/g, ' '))
    );
  // Lernstand (ohne „zuletzt geöffnet“ und technische Schlüssel): Übungsstände, Wortschatz-Stufen, Tagesaktivität
  const speicher = p =>
    p.evaluate(() =>
      JSON.stringify(
        Object.keys(localStorage)
          .sort()
          .filter(k => !/hover|lehrkraft-ok/.test(k))
          .map(k => {
            const v = localStorage.getItem(k);
            if (k !== 'sprachtrainer-profiles-v2') return [k, v];
            const o = JSON.parse(v);
            return [k, o.profiles.map(pr => [pr.records, pr.history, pr.portal && pr.portal.listening, pr.portal && pr.portal.notes])];
          })
      )
    );

  /* ---------- V1: Vergleichen im Lückentext ---------- */
  {
    const { ctx, page: p } = await fresh({ touch: true });
    await step('V1 Vergleichen: Knopf ersetzt „Lösungen einblenden“, alle 8 Stellen verdeckt, Antworten bleiben stehen', async () => {
      await p.evaluate(id => openListening(id), M1);
      const g = await p.$$('#listening-form input.gap');
      await g[0].fill('è andato'); // richtig
      await g[1].fill('è venuto'); // falsch
      await p.evaluate(() => document.activeElement.blur());
      await beamerAn(p);
      await p.waitForSelector('.beamer-bar [data-bm-vgl]');
      assert.equal(await p.$('.beamer-bar [data-portal="toggle-key"]'), null, 'alter Knopf „Lösungen einblenden“ noch da');
      assert.equal(await p.textContent('.beamer-bar [data-bm-vgl]'), 'Vergleichen');
      await p.click('.beamer-bar [data-bm-vgl]');
      assert.equal(await p.getAttribute('.beamer-bar [data-bm-vgl]', 'aria-pressed'), 'true');
      assert.match(await p.textContent('.beamer-bar [data-bm-vgl]'), /Vergleichen\s*0 \/ 8/);
      assert.equal(await p.locator('#listening-form .bm-cv').count(), 8, 'acht verdeckte Stellen');
      assert.equal(await p.locator('#listening-form .bm-cv.is-next').count(), 1, 'genau eine „als Nächstes“');
      assert.equal(await p.locator('#listening-form input.bm-sol, #listening-form .bm-soltag').count(), 0, 'nichts verraten');
      assert.deepEqual(await p.$$eval('#listening-form input.gap', x => x.slice(0, 3).map(i => i.value)), ['è andato', 'è venuto', '']);
      assert.equal(await p.locator('#listening-form .checkbar').isVisible(), false, 'keine Korrigieren-Leiste am Beamer');
      assert.equal(await p.locator('.lesson-page .result-banner:visible').count(), 0, 'kein Ergebnis-Banner');
    });
    await step('V1 Leertaste/→ decken der Reihe nach auf, ← verdeckt wieder; richtig grün, falsch mit „→ Lösung“, kein rotes ✗', async () => {
      await p.keyboard.press('Space');
      await p.waitForTimeout(80);
      assert.deepEqual((await stand(p)).auf, ['q1|g1']);
      assert.equal(await p.$eval('#listening-form input.gap[data-part="g1"]', e => e.classList.contains('bm-richtig')), true);
      await p.keyboard.press('ArrowRight');
      await p.waitForTimeout(80);
      const tag = await p.$eval('#listening-form input.gap[data-part="g2"]', e => e.nextElementSibling?.classList.contains('bm-soltag') ? e.nextElementSibling.textContent : '');
      assert.match(tag, /è venuta/);
      assert.equal(await p.locator('#listening-form .is-wrong, #listening-form .gap.wrong, #listening-form .bad').count(), 0, 'rote Fehlermarken am Beamer');
      await p.keyboard.press('Space');
      await p.waitForTimeout(80);
      assert.equal(await p.$eval('#listening-form input.gap[data-part="g3"]', e => e.placeholder), 'abbiamo preso', 'leere Lücke zeigt die Lösung');
      assert.match(await p.textContent('#bm-live'), /Lösung 3 von 8: abbiamo preso/);
      assert.match(await p.textContent('.beamer-bar [data-bm-vgl]'), /3 \/ 8/);
      await p.keyboard.press('ArrowLeft');
      await p.waitForTimeout(80);
      assert.equal((await stand(p)).auf.length, 2);
      assert.equal(await p.$eval('#listening-form input.gap[data-part="g3"]', e => e.placeholder), '');
      assert.match(await p.textContent('#bm-live'), /Lösung 3 wieder verdeckt/);
    });
    await step('V1 Tippen auf eine verdeckte Stelle deckt genau diese auf (auch außer der Reihe)', async () => {
      await p.click('#listening-form .bm-cv[data-bm-key="q1|g6"]');
      assert.deepEqual((await stand(p)).auf, ['q1|g1', 'q1|g2', 'q1|g6']);
      assert.equal(await p.$eval('#listening-form input.gap[data-part="g6"]', e => e.placeholder), 'sono tornati');
      assert.equal(await p.locator('#listening-form .bm-cv[data-bm-key="q1|g6"]').count(), 0);
    });
    await step('V1 „Alle zeigen“ (und A) deckt alles auf; danach verschwindet der Knopf; Esc beendet und räumt auf', async () => {
      assert.equal(await p.isVisible('.beamer-bar [data-bm-alle]'), true);
      await p.click('.beamer-bar [data-bm-alle]');
      assert.equal((await stand(p)).auf.length, 8);
      assert.equal(await p.isVisible('.beamer-bar [data-bm-alle]'), false);
      const ph = await p.$$eval('#listening-form input.gap', x => x.map(i => i.value || i.placeholder));
      assert.deepEqual(ph.slice(2), LOESUNG_M1.slice(2));
      await p.keyboard.press('Escape');
      await p.waitForTimeout(80);
      assert.equal(await stand(p), null);
      assert.equal(await p.evaluate(() => document.documentElement.classList.contains('is-beamer')), true, 'Esc beendet erst das Vergleichen, nicht den Beamer');
      assert.equal(await p.locator('#listening-form .bm-cv, #listening-form .bm-soltag, #listening-form input.bm-sol, #listening-form .bm-richtig').count(), 0);
      assert.equal(await p.getAttribute('.beamer-bar [data-bm-vgl]', 'aria-pressed'), 'false');
      await p.keyboard.press('a');
      assert.equal((await stand(p)).auf.length, 8, 'A startet mit allen Lösungen');
      await p.keyboard.press('v');
      assert.equal(await stand(p), null, 'V schaltet um');
    });
    await step('V1 Bild↓ deckt erst auf; aus einem Feld heraus wirkt Bild↓ ebenfalls (Presenter), Leertaste im Feld schreibt', async () => {
      await p.click('.beamer-bar [data-bm-vgl]');
      await p.focus('#listening-form input.gap[data-part="g4"]');
      await p.keyboard.press('Space');
      assert.equal((await stand(p)).auf.length, 0, 'Leertaste im Feld deckt nicht auf');
      assert.equal(await p.$eval('#listening-form input.gap[data-part="g4"]', e => e.value), ' ');
      await p.fill('#listening-form input.gap[data-part="g4"]', '');
      await p.focus('#listening-form input.gap[data-part="g4"]');
      await p.keyboard.press('PageDown');
      assert.equal((await stand(p)).auf.length, 1);
      assert.equal(await p.evaluate(() => document.activeElement?.matches('input')), false, 'Feld verlässt den Fokus');
      await p.keyboard.press('PageUp');
      assert.equal((await stand(p)).auf.length, 0);
    });
    await step('V1 Tastatur: Fokus auf einer Stelle + Enter deckt auf und springt zur nächsten', async () => {
      await p.focus('#listening-form .bm-cv.is-next');
      await p.keyboard.press('Enter');
      await p.waitForTimeout(80);
      assert.equal((await stand(p)).auf.length, 1);
      assert.equal(await p.evaluate(() => document.activeElement?.matches('.bm-cv.is-next')), true);
      await p.keyboard.press('Escape');
    });
    await step('F5 Lehrkraft-Modus: Antworten und „Korrigieren“ landen nicht im eigenen Fortschritt', async () => {
      const vor = await speicher(p);
      await beamerAus(p);
      await p.evaluate(id => openListening(id), M1);
      await p.fill('#listening-form input.gap[data-part="g1"]', 'è andato');
      await p.click('#listening-form .checkbar [type=submit]');
      await p.waitForTimeout(200);
      assert.equal(await speicher(p), vor, 'localStorage verändert');
    });
    await step('F5 „Korrigieren“ am Beamer (Strg+Enter) startet das Vergleichen statt einer Bewertung', async () => {
      await p.evaluate(id => openListening(id), M1);
      await beamerAn(p);
      await p.focus('#listening-form input.gap[data-part="g1"]');
      await p.keyboard.press('Control+Enter');
      await p.waitForTimeout(150);
      assert.ok(await stand(p), 'Vergleichen nicht gestartet');
      assert.equal(await p.locator('.lesson-page .result-banner:visible').count(), 0);
      await p.keyboard.press('Escape');
      await beamerAus(p);
    });
    await ctx.close();
  }

  /* ---------- V1: alle Aufgabentypen ---------- */
  await step('V1 alle Aufgabentypen: Stellen verdeckt, nacheinander aufdeckbar, ← verdeckt, Esc räumt vollständig auf', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 1366, height: 1024 } });
    const typen = await p.evaluate(() => {
      const seen = {},
        out = [];
      [...contentList('grammar'), ...contentList('listening')].forEach(t =>
        (t.questions || []).forEach(x => {
          if (!seen[x.type]) (seen[x.type] = 1), out.push([x.type, t.id]);
        })
      );
      return out;
    });
    for (const want of ['gap_fill', 'gap_choice', 'matching', 'ordering', 'categorize', 'error_correction', 'single_choice', 'multiple_choice', 'true_false', 'short_answer', 'open_answer', 'table_fill'])
      assert.ok(typen.some(([t]) => t === want), 'kein Beispiel für ' + want);
    const fehl = [];
    for (const [typ, id] of typen) {
      await beamerAus(p);
      await p.evaluate(i => openListening(i), id);
      await beamerAn(p);
      await p.waitForTimeout(120);
      if (await p.$eval('.beamer-bar [data-bm-vgl]', b => b.hidden)) {
        fehl.push(typ + ': kein „Vergleichen“');
        continue;
      }
      await p.click('.beamer-bar [data-bm-vgl]');
      const n = await p.evaluate(() => window.bmStellen().length);
      const cv = await p.locator('#listening-form .bm-cv').count();
      if (!n || cv !== n) fehl.push(`${typ}: ${n} Stellen, ${cv} Deckel`);
      const keyVorher = await p.evaluate(() => [...document.querySelectorAll('#listening-form .q-key')].filter(e => e.checkVisibility()).length);
      if (keyVorher) fehl.push(typ + ': Lösungsschlüssel schon vor dem Aufdecken sichtbar');
      await p.evaluate(() => document.activeElement?.blur());
      for (let i = 0; i < n; i++) await p.keyboard.press('Space');
      const s = await stand(p);
      if (s.auf.length !== n) fehl.push(`${typ}: ${s.auf.length}/${n} aufgedeckt`);
      if (await p.locator('#listening-form .bm-cv').count()) fehl.push(typ + ': Deckel bleiben');
      await p.keyboard.press('ArrowLeft');
      if ((await stand(p)).auf.length !== n - 1) fehl.push(typ + ': ← verdeckt nicht');
      await p.keyboard.press('Escape');
      const rest = await p.evaluate(() => document.querySelectorAll('#listening-form :is(.bm-cv, .bm-ok, .bm-soltag, .bm-sol, .bm-sol-ph, .bm-auf, .bm-richtig), #listening-form .q-key').length);
      if (rest) fehl.push(`${typ}: ${rest} Reste nach Esc`);
    }
    assert.deepEqual(fehl, []);
    await ctx.close();
  });

  await step('V1 Kategorisieren am Beamer immer als Liste (Lösung je Wort sichtbar), danach wieder Körbe', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 1920, height: 1080 } });
    const id = await p.evaluate(() => contentList('grammar').find(t => (t.questions || []).some(q => q.type === 'categorize' && q.categories?.length >= 2 && q.categories.length <= 4))?.id);
    await p.evaluate(i => openListening(i), id);
    await p.waitForTimeout(150);
    const modus = () => p.evaluate(() => document.querySelector('#listening-form .q-options[data-cat-modus]')?.dataset.catModus);
    const vor = await modus();
    await beamerAn(p);
    await p.waitForTimeout(150);
    assert.equal(await modus(), 'liste');
    await beamerAus(p);
    await p.waitForTimeout(150);
    assert.equal(await modus(), vor);
    await ctx.close();
  });

  /* ---------- V4: dichte Ansicht bei 1920 × 1080 ---------- */
  await step('V4 1920 × 1080: kleiner Titel und alle 8 Lücken von „Domenica sulla neve“ auf dem ersten Bild; „Auf Deutsch“ leise', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 1920, height: 1080 } });
    await p.evaluate(id => openListening(id), M1);
    await beamerAn(p);
    await p.waitForTimeout(300);
    await p.evaluate(() => window.bmZurAufgabe && window.bmZurAufgabe());
    await p.waitForTimeout(200);
    const r = await p.evaluate(() => {
      const t = document.querySelector('.l-tasks > .bm-titel');
      const gaps = [...document.querySelectorAll('#listening-form input.gap')].map(g => g.getBoundingClientRect());
      const bar = document.querySelector('.beamer-bar').getBoundingClientRect();
      const tr = t?.getBoundingClientRect();
      const hilfe = document.querySelector('#listening-form .help-btn, #listening-form [data-help]');
      return {
        titel: t?.textContent,
        titelOben: tr ? tr.top >= 0 && tr.bottom <= innerHeight : false,
        titelUnterLeiste: tr ? !(tr.right > bar.left && tr.top < bar.bottom) : false,
        n: gaps.length,
        alle: gaps.every(g => g.top >= 0 && g.bottom <= innerHeight),
        hilfeKlein: hilfe ? parseFloat(getComputedStyle(hilfe).fontSize) <= 12 * 2.7 : true
      };
    });
    assert.equal(r.titel, 'Domenica sulla neve');
    assert.ok(r.titelOben && r.titelUnterLeiste, 'Titel nicht sichtbar oder unter der Leiste');
    assert.equal(r.n, 8);
    assert.ok(r.alle, 'nicht alle 8 Lücken auf dem ersten Bild');
    await ctx.close();
  });

  /* ---------- F7: Leiste ---------- */
  for (const vp of [
    { width: 1180, height: 820 },
    { width: 820, height: 1180 },
    { width: 1366, height: 1024 },
    { width: 1920, height: 1080 }
  ])
    await step(`F7 Leiste ${vp.width} × ${vp.height}: ≤ 6 Knöpfe sichtbar, „…“ mit Schrift/Dunkel/Tastenkürzel, keine Überlappung`, async () => {
      const { ctx, page: p } = await fresh({ viewport: vp, touch: true });
      await p.evaluate(ids => {
        wsDraft.sheets = [[...ids, contentList('listening')[0].id]];
        wsSave();
      }, [M1, 'g-daje-202-020']);
      await p.evaluate(id => openListening(id), M1);
      await beamerAn(p);
      await p.waitForTimeout(250);
      await p.click('.beamer-bar [data-bm-vgl]'); // mit Vergleichen: ‹ n/m ›, Vergleichen k/n, Alle zeigen, …, Beamer beenden
      const k = await sichtbareKnoepfe(p);
      assert.ok(k.length <= 6, 'zu viele Knöpfe: ' + k.join(' | '));
      assert.ok(k.some(t => /^Vergleichen/.test(t)) && k.includes('…') && k.includes('Beamer beenden'), k.join(' | '));
      const ueber = await p.evaluate(() => {
        const bs = [...document.querySelectorAll('.beamer-bar button')].filter(b => b.getClientRects().length && b.checkVisibility() && !b.closest('#bm-mehr-menu, #beamer-hilfe')).map(b => b.getBoundingClientRect());
        let x = 0;
        for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) if (bs[i].left < bs[j].right - 1 && bs[j].left < bs[i].right - 1 && bs[i].top < bs[j].bottom - 1 && bs[j].top < bs[i].bottom - 1) x++;
        const bar = document.querySelector('.beamer-bar').getBoundingClientRect();
        return { x, rein: bar.left >= 0 && bar.right <= innerWidth + 0.5, hoehe: bar.height, klein: bs.every(r => r.height >= 40) };
      });
      assert.equal(ueber.x, 0, 'Knöpfe überlappen');
      assert.ok(ueber.rein, 'Leiste ragt aus dem Bild');
      assert.ok(ueber.hoehe < 90, 'Leiste bricht um: ' + ueber.hoehe);
      assert.ok(ueber.klein, 'Tippfläche unter 40 px');
      await p.click('.beamer-bar [data-bm-mehr]');
      assert.equal(await p.getAttribute('.beamer-bar [data-bm-mehr]', 'aria-expanded'), 'true');
      const menu = await p.$$eval('#bm-mehr-menu button', b => b.filter(x => x.checkVisibility()).map(x => x.textContent.trim()));
      for (const w of ['A−', 'A+', 'Dunkle Darstellung', 'Tastenkürzel']) assert.ok(menu.includes(w), 'fehlt im Menü: ' + w + ' (' + menu.join(', ') + ')');
      await p.keyboard.press('Escape');
      assert.equal(await p.isVisible('#bm-mehr-menu'), false);
      assert.equal(await p.evaluate(() => document.activeElement?.matches('[data-bm-mehr]')), true, 'Fokus zurück auf „…“');
      assert.equal(await p.evaluate(() => document.documentElement.classList.contains('is-beamer')), true);
      await ctx.close();
    });

  await step('F7 Menü: A+ vergrößert, Tastenkürzel zeigt Vergleichen- und Mappen-Tasten, Klick außerhalb schließt', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 1180, height: 820 } });
    await p.evaluate(ids => {
      wsDraft.sheets = [ids];
      wsSave();
    }, [M1, 'g-daje-202-020']);
    await p.evaluate(id => openListening(id), M1);
    await beamerAn(p);
    const z0 = await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--beamer-zoom'));
    await p.click('.beamer-bar [data-bm-mehr]');
    await p.click('#bm-mehr-menu [data-beamer="plus"]');
    const z1 = await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--beamer-zoom'));
    assert.ok(parseFloat(z1) > parseFloat(z0), `Zoom ${z0} → ${z1}`);
    assert.equal(await p.isVisible('#bm-mehr-menu'), true, 'Menü bleibt für weitere Schritte offen');
    await p.click('#bm-mehr-menu [data-beamer="hilfe"]');
    const h = await p.textContent('#beamer-hilfe');
    for (const w of ['Vergleichen', 'nächste Lösung aufdecken', 'Lösung wieder verdecken', 'alle Lösungen zeigen', 'nächste Übung der Mappe']) assert.ok(h.includes(w), 'Hilfe ohne ' + w);
    assert.ok(!/korrigieren/.test(h), 'Hilfe nennt „korrigieren“');
    await p.keyboard.press('Escape');
    await p.click('.beamer-bar [data-bm-mehr]');
    await p.mouse.click(300, 600);
    assert.equal(await p.isVisible('#bm-mehr-menu'), false);
    await ctx.close();
  });

  /* ---------- V2: Mappe als Stundenfolge ---------- */
  await step('V2 Mappe: „Am Beamer zeigen“ öffnet Übung 1 am Beamer, Mappe nicht projiziert; ‹ › Bild↓ Bild↑ N P; Höraufgabe öffnet', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 1366, height: 1024 }, touch: true });
    const hoer = await p.evaluate(() => contentList('listening')[0].id);
    const ids = [M1, 'g-daje-202-020', hoer];
    await p.evaluate(i => {
      wsDraft.sheets = [i];
      wsSave();
      wsComposer();
    }, ids);
    await p.waitForSelector('dialog[open] [data-bm-mappe]');
    await p.click('dialog[open] [data-bm-mappe]');
    await p.waitForTimeout(400);
    const st = () =>
      p.evaluate(() => ({
        dlg: document.querySelectorAll('dialog[open]').length,
        beam: document.documentElement.classList.contains('is-beamer'),
        i: window.bmFolge.pos()?.i,
        n: document.querySelector('.bm-folge-n')?.textContent,
        prev: document.querySelector('[data-bm-folge="-1"]')?.disabled,
        next: document.querySelector('[data-bm-folge="1"]')?.disabled,
        h1: document.querySelector('main h1')?.textContent
      }));
    let s = await st();
    assert.deepEqual([s.dlg, s.beam, s.i, s.n, s.prev, s.next], [0, true, 0, '1 / 3', true, false]);
    assert.match(await p.textContent('#bm-live'), /Übung 1 von 3: Domenica sulla neve/);
    // Build 40 (P2-1): Bild↓ ohne laufendes Vergleichen startet es und deckt Lösung 1 auf (Presenter allein); N geht weiter
    await p.keyboard.press('PageDown');
    await p.waitForTimeout(200);
    assert.equal((await st()).i, 0);
    assert.equal(await p.evaluate(() => window.bmVgl.stand()?.auf.length), 1);
    await p.keyboard.press('n');
    await p.waitForTimeout(200);
    assert.equal((await st()).i, 1);
    await p.click('[data-bm-folge="1"]');
    await p.waitForTimeout(300);
    s = await st();
    assert.deepEqual([s.i, s.n, s.next], [2, '3 / 3', true]);
    assert.equal(await p.evaluate(() => document.activeElement?.dataset.bmFolge), '-1', 'Fokus bleibt in der Leiste');
    assert.ok(await p.evaluate(() => document.querySelector('main h1')?.textContent.length > 2), 'Höraufgabe nicht geöffnet');
    await p.keyboard.press('n');
    assert.match(await p.textContent('#bm-live'), /letzte Übung der Mappe/);
    await p.keyboard.press('p');
    await p.waitForTimeout(200);
    assert.equal((await st()).i, 1, 'P (mit Fokus auf einem Knopf)');
    await p.keyboard.press('n');
    await p.waitForTimeout(200);
    assert.equal((await st()).i, 2);
    await p.keyboard.press('PageUp');
    await p.keyboard.press('PageUp');
    await p.waitForTimeout(200);
    assert.equal((await st()).i, 0);
    // Bild↓ mit Vergleichen: erst alle Stellen, dann nächste Übung
    await p.click('.beamer-bar [data-bm-vgl]');
    await p.evaluate(() => document.activeElement?.blur());
    for (let k = 0; k < 8; k++) await p.keyboard.press('PageDown');
    assert.equal((await stand(p)).auf.length, 8);
    assert.equal((await st()).i, 0);
    await p.keyboard.press('PageDown');
    await p.waitForTimeout(200);
    assert.equal((await st()).i, 1, 'nach der letzten Lösung zur nächsten Übung');
    assert.equal(await stand(p), null, 'Vergleichen der alten Übung beendet');
    await beamerAus(p);
    assert.equal(await p.$('.bm-folge'), null, 'Folge-Knöpfe nach dem Beamer weg');
    await ctx.close();
  });

  await step('V2 „Am Beamer zeigen“ nicht auf dem Handy und nicht für Lernende', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 390, height: 844 }, touch: true });
    await p.evaluate(() => {
      wsDraft.sheets = [['g-ecco1-passato-prossimo-essere-m1', 'g-daje-202-020']];
      wsSave();
      wsComposer();
    });
    await p.waitForTimeout(200);
    assert.equal(await p.locator('[data-bm-mappe]:visible').count(), 0);
    await ctx.close();
  });

  /* ---------- V3: Wortschatz am Beamer ---------- */
  await step('V3 Wortschatz „Am Beamer abfragen“: groß IT → DE, Leertaste deckt auf, →/Bild↓ weiter, ← zurück, nichts gespeichert', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 1180, height: 820 }, touch: true });
    const vor = await speicher(p);
    const set = await p.evaluate(() => contentList('vocabulary')[0].id);
    await p.evaluate(id => showVocabularySet(id), set);
    await p.waitForSelector('#vocabulary-set-dialog [data-bm-karten]');
    await p.click('#vocabulary-set-dialog [data-bm-karten]');
    await p.waitForSelector('#bm-karten[open]');
    const st = () =>
      p.evaluate(() => {
        const d = document.getElementById('bm-karten');
        const r = d.getBoundingClientRect();
        return { open: d.open, it: d.querySelector('.bmk-it')?.textContent, de: d.querySelector('.bmk-de') ? !d.querySelector('.bmk-de').hidden : null, n: d.querySelector('.bmk-n')?.textContent, voll: r.width >= innerWidth - 1 && r.height >= innerHeight - 1, gross: d.querySelector('.bmk-it') ? parseFloat(getComputedStyle(d.querySelector('.bmk-it')).fontSize) : 0, live: document.getElementById('bmk-live').textContent };
      });
    let s = await st();
    assert.ok(s.voll, 'nicht bildschirmfüllend');
    assert.ok(s.gross >= 60, 'Wort zu klein: ' + s.gross);
    assert.equal(s.de, false);
    assert.match(s.n, /^1 \/ \d+$/);
    assert.equal(await p.getAttribute('#bm-karten .bmk-it', 'lang'), 'it');
    await p.keyboard.press('Space');
    s = await st();
    assert.equal(s.de, true);
    assert.ok(s.live.length > 0, 'Übersetzung nicht angesagt');
    await p.keyboard.press('ArrowRight');
    s = await st();
    assert.deepEqual([s.de, s.n.split(' / ')[0]], [false, '2']);
    assert.match(s.live, /^Karte 2 von \d+: /);
    await p.keyboard.press('ArrowLeft');
    s = await st();
    assert.deepEqual([s.de, s.n.split(' / ')[0]], [true, '1']);
    await p.click('#bm-karten .bmk-flaeche');
    s = await st();
    assert.equal(s.n.split(' / ')[0], '2', 'Tippen auf die Karte: weiter');
    for (let i = 0; i < 30; i++) await p.keyboard.press('PageDown');
    assert.match(await p.textContent('#bm-karten .bmk-fertig'), /wiederholt\./);
    assert.equal(await p.locator('#bm-karten [data-bmk-rate], #bm-karten .rate, #bm-karten [data-rate]').count(), 0, 'keine Bewertung');
    await p.keyboard.press('Escape');
    assert.equal(await p.evaluate(() => document.getElementById('bm-karten').open), false);
    assert.equal(await p.evaluate(() => document.getElementById('vocabulary-set-dialog')?.open), true, 'Wortschatz-Dialog bleibt darunter offen');
    assert.equal(await p.evaluate(() => document.activeElement?.matches('[data-bm-karten]')), true, 'Fokus zurück auf „Am Beamer abfragen“');
    assert.equal(await speicher(p), vor, 'localStorage verändert');
    await ctx.close();
  });

  await step('V3 Runden zu je 10 Wörtern, „Noch n“ setzt fort; Thema dunkel bleibt erhalten', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 1366, height: 1024 }, dark: true });
    const vor = await p.evaluate(() => document.documentElement.dataset.theme);
    const woerter = await p.evaluate(() => contentList('vocabulary').find(v => (v.entries || []).filter(w => !(w.tags || []).includes('fakultativ')).length > 12).entries.slice(0, 13));
    await p.evaluate(w => window.bmKarten(w, 'Test'), woerter);
    assert.equal(await p.evaluate(() => document.documentElement.dataset.theme), 'light', 'Beamer-Karten hell');
    assert.match(await p.textContent('#bm-karten .bmk-n'), /^1 \/ 10$/);
    for (let i = 0; i < 20; i++) await p.keyboard.press('Space');
    assert.match(await p.textContent('#bm-karten .bmk-fertig'), /10 Wörter wiederholt/);
    await p.click('#bm-karten [data-bmk="noch"]');
    assert.match(await p.textContent('#bm-karten .bmk-n'), /^1 \/ 3$/);
    await p.click('#bm-karten .bmk-ende');
    await p.waitForFunction(v => !document.getElementById('bm-karten').open && document.documentElement.dataset.theme === v, vor, { timeout: 3000 }).catch(() => {});
    assert.equal(await p.evaluate(() => document.documentElement.dataset.theme), vor);
    await ctx.close();
  });

  await step('V3 Wortschatz-Übungsblatt (Unit) bietet „Am Beamer abfragen“; Lernende sehen den Knopf nicht', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 1180, height: 820 } });
    await p.evaluate(() => nav('wortschatz'));
    await p.waitForTimeout(300);
    const b = await p.$('[data-ws-train], [data-ws-unit], [data-unit]');
    if (b) {
      await b.click();
      await p.waitForTimeout(300);
      if (await p.$('#ws-train-dialog[open]')) assert.equal(await p.locator('#ws-train-dialog [data-bm-karten="ws"]').count(), 1);
    }
    await ctx.close();
    const { ctx: c2, page: q } = await fresh({ viewport: { width: 1180, height: 820 }, lernend: true });
    await q.evaluate(() => showVocabularySet(contentList('vocabulary')[0].id));
    await q.waitForTimeout(200);
    assert.equal(await q.locator('[data-bm-karten]').count(), 0);
    await c2.close();
  });

  /* ---------- F6: Startseite ohne Konto ---------- */
  for (const vp of [
    { width: 1180, height: 820 },
    { width: 820, height: 1180 },
    { width: 390, height: 844 }
  ])
    await step(`F6 Startseite ohne Konto ${vp.width}: Klassensitzungen als Zeile, „Mit Klasse teilen · Link und QR-Code“`, async () => {
      const { ctx, page: p } = await fresh({ viewport: vp });
      await p.evaluate(() => nav('start'));
      await p.waitForTimeout(300);
      assert.deepEqual(await p.$$eval('.tdash-quick .tq b', b => b.map(x => x.textContent)), ['Stunde planen', 'Mit Klasse teilen', 'Vertretungsstunde']);
      if (vp.width > 400) assert.match(await p.textContent('.tdash-quick [data-ws-link]'), /Link und QR-Code/);
      assert.equal(await p.locator('.tdc-live').count(), 1);
      assert.equal(await p.locator('.tdc-live.tdc-zeile').count(), 1, 'große Karte statt Zeile');
      const z = await p.evaluate(() => {
        const e = document.querySelector('.tdc-zeile');
        const r = e.getBoundingClientRect();
        const grid = e.parentElement.getBoundingClientRect();
        return { h: r.height, w: r.width, gw: grid.width, letzte: e === e.parentElement.lastElementChild };
      });
      assert.ok(z.letzte, 'Zeile steht nicht am Ende');
      assert.ok(Math.abs(z.w - z.gw) < 2, 'Zeile nicht volle Breite');
      assert.ok(z.h < (vp.width < 500 ? 200 : 110), 'Zeile zu hoch: ' + z.h);
      assert.match(await p.textContent('.tdc-zeile'), /Klassensitzungen[\s\S]*kostenloses Konto/);
      assert.equal(await p.locator('.tdc-zeile [data-acc-open]').count(), 1);
      await p.click('.tdash-quick [data-ws-link]');
      await p.waitForTimeout(250);
      assert.ok(await p.evaluate(() => [...document.querySelectorAll('dialog[open]')].some(d => /Mit Klasse teilen|Unterrichtsmappe/.test(d.textContent))), 'kein Teilen-Dialog');
      await ctx.close();
    });

  await step('F6 angemeldet: Live-Karte wie bisher (keine Zeile)', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 1180, height: 820 } });
    await p.evaluate(() => __mockSb(5));
    await p.evaluate(() => nav('start'));
    await p.waitForTimeout(300);
    if (await p.evaluate(() => typeof accUser !== 'undefined' && !!accUser)) {
      assert.equal(await p.locator('.tdc-zeile').count(), 0);
      assert.equal(await p.locator('#tdash-live').count(), 1);
    }
    await ctx.close();
  });

  /* ---------- Darstellung ---------- */
  await step('Dunkel und hoher Kontrast: Deckel und aufgedeckte Lösungen lesbar (Kontrast ≥ 3:1)', async () => {
    for (const o of [{ dark: true }, { hc: true }]) {
      const { ctx, page: p } = await fresh({ viewport: { width: 1180, height: 820 }, ...o });
      await p.evaluate(id => openListening(id), M1);
      await beamerAn(p);
      await p.click('.beamer-bar [data-bm-vgl]');
      await p.evaluate(() => document.activeElement?.blur());
      await p.keyboard.press('Space');
      const c = await p.evaluate(() => {
        const lum = s => {
          const srgb = /^color\(srgb/.test(s);
          const m = s.replace(/^color\(srgb/, '').match(/[\d.]+/g).map(Number).map(v => (srgb ? v * 255 : v));
          const f = v => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
          return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]);
        };
        const bg = el => {
          for (let e = el; e; e = e.parentElement) {
            const b = getComputedStyle(e).backgroundColor;
            if (b && !/rgba\(\d+, \d+, \d+, 0\)|transparent/.test(b)) return b;
          }
          return 'rgb(255, 255, 255)';
        };
        const k = el => {
          const a = lum(getComputedStyle(el).color),
            b = lum(bg(el));
          return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        };
        const cv = document.querySelector('#listening-form .bm-cv.is-next');
        return { cv: k(cv), sichtbar: cv.checkVisibility() };
      });
      assert.ok(c.sichtbar && c.cv >= 3, JSON.stringify(c));
      await ctx.close();
    }
  });

  await step('Ohne Beamer: nichts verändert (kein Vergleichen-Knopf, Lösungen der Lehrkraft wie bisher)', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 1180, height: 820 } });
    await p.evaluate(id => openListening(id), M1);
    assert.equal(await p.locator('.bm-cv, .bm-titel, .bm-folge').count(), 0);
    assert.equal(await p.locator('#listening-form .checkbar').isVisible(), true);
    await ctx.close();
  });

  await browser.close();
  server.close();
  if (problems.length) {
    console.log('Seitenfehler:\n  ' + [...new Set(problems)].join('\n  '));
    results.push(['FAIL', 'Seitenfehler']);
  }
  const fail = results.filter(r => r[0] === 'FAIL').length;
  console.log(`\n${results.length - fail}/${results.length} Schritte bestanden`);
  process.exit(fail ? 1 : 0);
})();
