/* Browsertest Build 40 · Nachprüfung (UEBERGABE-OPUS.md 7k-b40-nachpruefung; Befunde aus der unabhängigen Nachprüfung runde40)
 *  P1-1 Tastatur am Beamer: Leertaste/→/← decken beim Vergleichen auf, auch mit Fokus auf einem Knopf der Leiste;
 *       nach Eingabe auf „Vergleichen“ steht der Fokus auf der nächsten verdeckten Stelle; Esc im Menü sperrt nichts
 *  P1-2 Vollbild endet (Esc im Browser): nur ein Schritt zurück (Vergleichen bzw. Menü), Beamer läuft im Fenster weiter;
 *       „…“ → „Vollbild“ holt es zurück; ist nichts offen, endet der Beamer; gehaltenes Esc nimmt nur einen Schritt
 *  P1-3 Sätze ergänzen am Beamer: eine Stelle je Zeile, Zeilen nummeriert, Lösung in ihrer Zeile
 *  P2-1 Presenter allein (Bild↓/Bild↑): erst Lösungen, dann nächste Übung; zurück wie bei Folien
 *  P2-2 Hörübung am Beamer ohne Redaktionskasten und Zurück-Link
 *  P2-3 Unsichtbare Leiste (iPad): Tipp holt sie zurück, löst nichts aus
 *  P2-4 Ordnen: Lösung als Satz      P2-5 hoher Kontrast: Lösung in CanvasText      P2-8 Auswahl-Lücke: Deckel vor der Wahl
 *  P2-6 Verlauf: zwei kurz nacheinander geschlossene Dialoge gehen nur einen Eintrag zurück
 *  P2-7/P3-6 Inhalte: Ordnen-Aufgaben ohne festes Geschlecht der angesprochenen Person, Aufträge als ganze Sätze
 *  P3-1 Kategorisieren am Beamer kompakt   P3-2 Wortschatz-Endkarte   P3-3 Neu laden am Beamer   P3-4 Tastenkürzel
 *  P3-5 Druck Ordnen: gemeinsamer Auftrag einmal, „È poco“ ungetrennt   P3-7 lange Eingabe mit „…“
 *
 * Start (im Ordner portal):  CHROMIUM_PATH=/opt/pw-browsers/chromium node tests/nachpruefung40.e2e.cjs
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
const M1 = 'g-ecco1-passato-prossimo-essere-m1'; // „Domenica sulla neve“, 8 Lücken
const SC = 'g-ecco1-a-in-m3'; // Sätze ergänzen, 8 Zeilen
const ORD = 'g-ecco1-aggettivi-m4'; // Ordnen von Satzbausteinen
const GC = 'g-daje-202-134'; // Auswahl-Lücken im Fließtext
const CAT = 'g-daje-202-001'; // Kategorisieren, 20 Wörter, 4 Körbe
const HOER = 'it-a2-conoscere-italia'; // Hörübung (Arbeitsfassung)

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
  const beamerAn = p => p.evaluate(() => !document.documentElement.classList.contains('is-beamer') && document.getElementById('beamer-open').click());
  const auf = p => p.evaluate(() => (window.bmVgl.stand() ? window.bmVgl.stand().auf.length : null));
  const fokus = p => p.evaluate(() => {
    const a = document.activeElement;
    return a === document.body ? 'body' : a.matches('.bm-cv') ? 'deckel' : a.matches('[data-bm-vgl]') ? 'vgl' : a.matches('[data-bm-mehr]') ? 'mehr' : a.matches('[data-beamer="end"]') ? 'ende' : a.tagName;
  });
  const beam = p => p.evaluate(() => document.documentElement.classList.contains('is-beamer'));
  const oeffnen = async (p, id) => {
    await p.evaluate(i => openListening(i), id);
    await beamerAn(p);
    await p.waitForTimeout(250);
  };

  /* ---------- P1-1: Tastatur am Beamer ---------- */
  await step('P1-1 Weg 1: „…“ → Dunkel → Esc → V → Leertaste/→ decken auf (Fokus auf „…“), ← verdeckt, nie „Beamer beenden“', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 1920, height: 1080 } });
    await oeffnen(p, M1);
    await p.click('[data-bm-mehr]');
    await p.click('[data-bm-dark]');
    await p.keyboard.press('Escape');
    assert.equal(await fokus(p), 'mehr', 'Fokus nach Esc zurück auf „…“ (Menü-Muster)');
    await p.keyboard.press('v');
    assert.equal(await auf(p), 0);
    await p.keyboard.press('Space');
    await p.keyboard.press('Space');
    assert.equal(await auf(p), 2, 'Leertaste deckt nicht auf');
    assert.equal(await p.locator('#bm-mehr-menu:not([hidden])').count(), 0, 'Menü ging wieder auf');
    await p.keyboard.press('ArrowRight');
    assert.equal(await auf(p), 3, '→ deckt nicht auf');
    assert.notEqual(await fokus(p), 'ende', '→ schob den Fokus auf „Beamer beenden“');
    await p.keyboard.press('ArrowLeft');
    assert.equal(await auf(p), 2, '← verdeckt nicht');
    assert.ok(await beam(p));
    assert.match(await p.textContent('.beamer-bar [data-bm-vgl]'), /2 \/ 8/);
    await ctx.close();
  });
  await step('P1-1 Weg 2 nur Tastatur: Tab auf „Vergleichen“ → Eingabe → Fokus auf Stelle 1 → Leertaste 1/8, → 2/8; Eingabe auf „Vergleichen“ beendet', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 1920, height: 1080 } });
    await oeffnen(p, M1);
    await p.focus('.beamer-bar [data-bm-vgl]');
    await p.keyboard.press('Enter');
    assert.equal(await auf(p), 0);
    assert.equal(await fokus(p), 'deckel', 'Fokus nicht auf der nächsten verdeckten Stelle');
    await p.keyboard.press('Space');
    assert.equal(await auf(p), 1, 'Leertaste beendete das Vergleichen statt aufzudecken');
    await p.waitForTimeout(80);
    assert.equal(await fokus(p), 'deckel', 'Fokus geht nicht zur nächsten Stelle');
    await p.keyboard.press('ArrowRight');
    await p.waitForTimeout(80);
    assert.equal(await auf(p), 2);
    assert.equal(await fokus(p), 'deckel', '→ auf einem Deckel: Fokus ins Leere');
    // Leertaste auf „Vergleichen“ (läuft) deckt auf, Eingabe löst den Knopf aus (beendet)
    await p.focus('.beamer-bar [data-bm-vgl]');
    await p.keyboard.press('Space');
    assert.equal(await auf(p), 3, 'Leertaste auf „Vergleichen“ deckt nicht auf');
    await p.keyboard.press('Enter');
    assert.equal(await auf(p), null, 'Eingabe auf „Vergleichen“ beendet nicht');
    assert.ok(await beam(p));
    // Ohne Vergleichen bleiben Knöpfe Knöpfe: Leertaste auf „…“ öffnet das Menü
    await p.focus('.beamer-bar [data-bm-mehr]');
    await p.keyboard.press('Space');
    assert.equal(await p.locator('#bm-mehr-menu:not([hidden])').count(), 1, 'Leertaste auf „…“ öffnet das Menü nicht');
    await p.keyboard.press('Escape');
    // A mit Fokus auf einer Stelle: alle auf, Fokus nicht verloren
    await p.keyboard.press('v');
    await p.waitForTimeout(80);
    await p.keyboard.press('a');
    assert.equal(await auf(p), 8);
    assert.notEqual(await fokus(p), 'body', 'Fokus nach „A“ im Leeren');
    // Esc mit Fokus auf einem Deckel: Vergleichen endet, Fokus auf „Vergleichen“
    await p.keyboard.press('Escape');
    await p.keyboard.press('v');
    await p.waitForTimeout(80);
    await p.locator('#listening-form .bm-cv.is-next').focus();
    await p.keyboard.press('Escape');
    assert.equal(await auf(p), null);
    assert.equal(await fokus(p), 'vgl', 'Fokus nach Esc auf einem Deckel im Leeren');
    await ctx.close();
  });

  /* ---------- P1-2: Vollbild und Esc ---------- */
  await step('P1-2 Vollbild endet beim Vergleichen bzw. mit offenem Menü: nur dieser Schritt, Beamer bleibt (Fenster); ohne offenen Schritt endet er', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 1440, height: 900 } });
    await p.evaluate(i => openListening(i), M1);
    await p.click('#beamer-open'); // echter Klick (Vollbild braucht eine Nutzergeste)
    await p.waitForTimeout(300);
    const st = () => p.evaluate(() => ({ fs: !!document.fullscreenElement, beam: document.documentElement.classList.contains('is-beamer'), vgl: window.bmVgl.stand() ? window.bmVgl.stand().auf.length : null, menu: !document.querySelector('#bm-mehr-menu').hidden }));
    let s = await st();
    if (!s.fs) {
      // Browser ohne Vollbild-API im Test: dann gibt es nichts zu prüfen (Fenster-Esc prüft beamer36)
      console.log('     (Vollbild im Testbrowser nicht verfügbar – übersprungen)');
      return ctx.close();
    }
    assert.equal(await p.locator('#bm-mehr-menu [data-beamer="vollbild"]').count(), 1, '„Vollbild“ fehlt im Menü');
    await p.keyboard.press('v');
    await p.keyboard.press('Space');
    await p.waitForTimeout(800); // Esc/Taste von eben zählt nicht als dasselbe Esc
    await p.evaluate(() => document.exitFullscreen());
    await p.waitForTimeout(250);
    s = await st();
    assert.deepEqual([s.fs, s.beam, s.vgl], [false, true, null], 'Vollbild-Ende beim Vergleichen: ' + JSON.stringify(s));
    // „…“ → „Vollbild“ holt es zurück, Menü bleibt offen
    await p.click('[data-bm-mehr]');
    await p.click('#bm-mehr-menu [data-beamer="vollbild"]');
    await p.waitForTimeout(250);
    s = await st();
    assert.deepEqual([s.fs, s.menu], [true, true]);
    assert.equal(await p.getAttribute('[data-beamer="vollbild"]', 'aria-pressed'), 'true');
    await p.waitForTimeout(800);
    await p.evaluate(() => document.exitFullscreen());
    await p.waitForTimeout(250);
    s = await st();
    assert.deepEqual([s.fs, s.beam, s.menu], [false, true, false], 'Vollbild-Ende mit offenem Menü: ' + JSON.stringify(s));
    // nichts offen: Vollbild-Ende beendet den Beamer (wie bisher)
    await p.click('[data-bm-mehr]');
    await p.click('#bm-mehr-menu [data-beamer="vollbild"]');
    await p.click('[data-bm-mehr]'); // Menü zu
    await p.waitForTimeout(800);
    await p.evaluate(() => document.exitFullscreen());
    await p.waitForTimeout(250);
    s = await st();
    assert.deepEqual([s.fs, s.beam], [false, false], 'nichts offen: ' + JSON.stringify(s));
    await ctx.close();
  });
  await step('P1-2 Esc im Vollbild (Keyboard-Lock) nimmt einen Schritt; gehaltenes Esc (repeat) beendet den Beamer nicht', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 1440, height: 900 } });
    await oeffnen(p, M1);
    await p.keyboard.press('v');
    await p.keyboard.press('Space');
    await p.evaluate(() => {
      const ev = { key: 'Escape', bubbles: true, cancelable: true, repeat: true };
      for (let i = 0; i < 5; i++) document.body.dispatchEvent(new KeyboardEvent('keydown', ev));
    });
    assert.ok(await beam(p), 'gehaltenes Esc beendete den Beamer');
    assert.equal(await auf(p), 1, 'gehaltenes Esc nahm einen Schritt zurück');
    await p.keyboard.press('Escape');
    assert.equal(await auf(p), null);
    assert.ok(await beam(p));
    await p.keyboard.press('Escape');
    assert.ok(!(await beam(p)), 'letztes Esc beendet den Beamer');
    await ctx.close();
  });

  /* ---------- P1-3: Sätze ergänzen ---------- */
  for (const vp of [{ width: 1920, height: 1080 }, { width: 1180, height: 820 }])
    await step(`P1-3 Sätze ergänzen ${vp.width}: 8 Stellen, Zeilen nummeriert, Lösung in ihrer Zeile, Deckel an der Zeile`, async () => {
      const { ctx, page: p } = await fresh({ viewport: vp });
      await oeffnen(p, SC);
      const nr = await p.$$eval('#listening-form .sc-row .sc-start > .bm-gapno', b => b.map(x => x.textContent));
      assert.deepEqual(nr, ['1', '2', '3', '4', '5', '6', '7', '8'], 'Zeilen ohne Nummer');
      await p.keyboard.press('v');
      assert.equal(await p.evaluate(() => window.bmStellen().length), 8, 'nicht eine Stelle je Zeile');
      assert.equal(await p.locator('#listening-form .sc-row .bm-cv.is-nr').count(), 8, 'Deckel nicht an den Zeilen');
      await p.keyboard.press('Space');
      await p.keyboard.press('Space');
      const r = await p.evaluate(() => {
        const rows = [...document.querySelectorAll('#listening-form .sc-row')];
        const x = findTask(openedListening);
        const items = x.questions.flatMap(q => q.items || []);
        const sol = id => { const it = items.find(z => z.id === id); return it.modelAnswer || it.acceptedAnswers[0]; };
        return rows.map(r => { const t = r.querySelector('textarea'); return { ph: t.classList.contains('bm-sol') ? t.getAttribute('placeholder') : '', sol: sol(t.dataset.part), cv: !!r.querySelector('.bm-cv') }; });
      });
      assert.equal(r[0].ph, r[0].sol);
      assert.equal(r[1].ph, r[1].sol);
      assert.ok(!r[2].ph && r[2].cv, 'Zeile 3 schon aufgedeckt');
      assert.equal(await p.evaluate(() => [...document.querySelectorAll('#listening-form .q-key')].filter(e => e.checkVisibility()).length), 0, 'Lösungsblock am Ende sichtbar');
      // Eingetragen und falsch: „→ Lösung“ in der Zeile; richtig: still grün
      await p.locator('#listening-form .sc-row textarea').nth(2).fill('xyz');
      await p.evaluate(() => document.activeElement.blur());
      await p.keyboard.press('Space');
      assert.ok(await p.evaluate(() => !!document.querySelectorAll('#listening-form .sc-row')[2].querySelector('.bm-soltag')), 'kein „→ Lösung“ bei falscher Eingabe');
      await ctx.close();
    });

  /* ---------- P2-1: Presenter allein ---------- */
  await step('P2-1 Presenter: Bild↓ startet Vergleichen (1/n), deckt auf, danach nächste Übung; Bild↑ zurück zeigt die erledigte Übung aufgedeckt', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 1180, height: 820 }, touch: true });
    await p.evaluate(ids => ((wsDraft.sheets = [ids]), wsSave(), wsComposer()), [M1, SC]);
    await p.click('dialog[open] [data-bm-mappe]');
    await p.waitForTimeout(300);
    const pos = () => p.evaluate(() => window.bmFolge.pos().i);
    await p.keyboard.press('PageDown');
    assert.deepEqual([await pos(), await auf(p)], [0, 1], 'erstes Bild↓');
    assert.match(await p.textContent('.beamer-bar [data-bm-vgl]'), /1 \/ 8/);
    assert.match(await p.textContent('#bm-live'), /Lösung 1 von 8/);
    for (let i = 0; i < 7; i++) await p.keyboard.press('PageDown');
    assert.deepEqual([await pos(), await auf(p)], [0, 8]);
    await p.keyboard.press('PageDown');
    await p.waitForTimeout(150);
    assert.deepEqual([await pos(), await auf(p)], [1, null], 'nach der letzten Lösung nicht zur nächsten Übung');
    await p.keyboard.press('PageDown');
    assert.equal(await auf(p), 1, 'zweite Übung: Bild↓ startet Vergleichen');
    await p.keyboard.press('PageUp');
    assert.equal(await auf(p), 0);
    await p.keyboard.press('PageUp');
    await p.waitForTimeout(150);
    assert.deepEqual([await pos(), await auf(p)], [0, 8], 'zurück: erledigte Übung nicht aufgedeckt');
    await p.keyboard.press('PageUp');
    assert.equal(await auf(p), 7);
    // Tastenkürzel erklären den Ablauf
    await p.click('[data-bm-mehr]');
    await p.click('#bm-mehr-menu [data-beamer="hilfe"]');
    const h = await p.textContent('#beamer-hilfe');
    assert.match(h, /nächste Lösung, danach nächste Übung/);
    assert.match(h, /Vergleichen aus einem Feld heraus/, 'P3-4: Strg+↵ fehlt in den Tastenkürzeln');
    assert.match(h, /einen Schritt zurück, zuletzt Beamer beenden/);
    await ctx.close();
  });
  await step('P2-1 ohne Mappe: Bild↓ startet Vergleichen; alle auf → Ansage statt Sprung; Bild↑ verdeckt', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 1180, height: 820 } });
    await oeffnen(p, M1);
    await p.keyboard.press('PageDown');
    assert.equal(await auf(p), 1);
    for (let i = 0; i < 7; i++) await p.keyboard.press('PageDown');
    assert.equal(await auf(p), 8);
    // danach blättert Bild↓ bis zum Seitenende, dort Ansage statt Sprung
    for (let i = 0; i < 12; i++) await p.keyboard.press('PageDown');
    assert.ok(await p.evaluate(() => document.documentElement.scrollHeight - innerHeight - scrollY <= 2), 'nicht bis zum Seitenende geblättert');
    assert.match(await p.textContent('#bm-live'), /Alle 8 Lösungen sind aufgedeckt/);
    await p.keyboard.press('PageUp');
    assert.equal(await auf(p), 7);
    await ctx.close();
  });
  await step('P2-1 Lesetext: Bild↓ blättert erst die Seite (Text, Worterklärungen), deckt erst auf, wenn die erste Stelle im Bild ist', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 1280, height: 720 } });
    const id = await p.evaluate(() => contentList('listening').concat(contentList('grammar')).find(x => x.reading && (x.reading.text || '').length > 1500 && (x.questions || []).length).id);
    await p.evaluate(i => openListening(i, false), id);
    await beamerAn(p);
    await p.waitForTimeout(300);
    await p.evaluate(() => scrollTo(0, 0));
    const y0 = await p.evaluate(() => scrollY);
    await p.keyboard.press('PageDown');
    assert.equal(await auf(p), null, 'Bild↓ startet Vergleichen, obwohl die erste Stelle noch nicht im Bild ist');
    assert.ok((await p.evaluate(() => scrollY)) > y0, 'Bild↓ blättert nicht');
    let n = 0;
    while ((await auf(p)) === null && n++ < 40) await p.keyboard.press('PageDown');
    assert.equal(await auf(p), 1, 'Vergleichen beginnt nie');
    await ctx.close();
  });

  /* ---------- P2-2: Hörübung ohne Redaktion ---------- */
  await step('P2-2 Hörübung am Beamer: kein „Arbeitsfassung … Redaktion“, kein „← Alle Hörübungen“; ohne Beamer weiter da', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 1180, height: 820 } });
    await p.evaluate(i => openListening(i), HOER);
    await p.waitForTimeout(200);
    const sicht = () => p.evaluate(() => [...document.querySelectorAll('.lesson-page :is(.draftbar, .back-link)')].filter(e => e.checkVisibility()).length);
    const vorher = await sicht();
    assert.ok(vorher >= 1, 'Gegenprobe: ohne Beamer kein Kasten/Link');
    await beamerAn(p);
    await p.waitForTimeout(200);
    assert.equal(await sicht(), 0, 'am Beamer sichtbar');
    assert.ok(!/Nutzungsrechte|In der Redaktion bearbeiten|Alle Hörübungen/.test(await p.evaluate(() => document.getElementById('main').innerText)));
    await ctx.close();
  });

  /* ---------- P2-3: unsichtbare Leiste ---------- */
  await step('P2-3 iPad: Leiste beim Lesen unsichtbar → Tipp auf „Beamer beenden“ holt sie nur zurück; zweiter Tipp beendet', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 1180, height: 820 }, touch: true });
    await oeffnen(p, CAT);
    await p.waitForTimeout(600); // nach dem Sprung zur Aufgabe (dabei bleibt die Leiste sichtbar)
    await p.evaluate(() => scrollBy(0, 300));
    await p.waitForTimeout(150);
    await p.evaluate(() => scrollBy(0, 300));
    await p.waitForTimeout(300);
    assert.ok(await p.evaluate(() => document.querySelector('.beamer-bar').classList.contains('bm-ruhig')), 'Leiste nicht zurückgetreten');
    const box = await p.evaluate(() => { const r = document.querySelector('.beamer-bar [data-beamer="end"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 + 12 }; });
    assert.notEqual(await p.evaluate(b => document.elementFromPoint(b.x, b.y)?.closest('.beamer-bar') ? 'bar' : 'inhalt', box), 'bar', 'unsichtbare Leiste fängt Tipps');
    await p.touchscreen.tap(box.x, box.y);
    await p.waitForTimeout(300);
    assert.ok(await beam(p), 'Tipp auf die unsichtbare Leiste beendete den Beamer');
    assert.ok(await p.evaluate(() => !document.querySelector('.beamer-bar').classList.contains('bm-ruhig')), 'Leiste nicht zurückgeholt');
    assert.equal(await auf(p), null, 'der Tipp hat darunter etwas ausgelöst');
    const b2 = await p.evaluate(() => { const r = document.querySelector('.beamer-bar [data-beamer="end"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await p.touchscreen.tap(b2.x, b2.y);
    await p.waitForTimeout(200);
    assert.ok(!(await beam(p)), 'sichtbare Leiste: Tipp löst nicht aus');
    await ctx.close();
  });
  await step('P2-3 Sprung zur Aufgabe beim Einschalten: Leiste bleibt sichtbar', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 1180, height: 820 }, touch: true });
    await oeffnen(p, HOER);
    await p.waitForTimeout(300);
    assert.ok(await p.evaluate(() => !document.querySelector('.beamer-bar').classList.contains('bm-ruhig')), 'Leiste nach dem Sprung unsichtbar');
    await ctx.close();
  });

  /* ---------- P2-4 Ordnen, P2-8 Auswahl-Lücke, P2-5 Kontrast ---------- */
  await step('P2-4 Ordnen am Beamer: Lösung als fertiger Satz („Giulia è una ragazza molto simpatica.“)', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 1920, height: 1080 } });
    await oeffnen(p, ORD);
    await p.keyboard.press('v');
    await p.keyboard.press('Space');
    await p.keyboard.press('Space');
    const t = await p.evaluate(() => [...document.querySelectorAll('#listening-form .q-key')].filter(e => e.checkVisibility()).map(e => e.textContent.replace(/\s+/g, ' ').trim()));
    assert.ok(t.some(x => /^(Lösung|Soluzione): Giulia è una ragazza molto simpatica\.$/.test(x)), JSON.stringify(t));
    assert.ok(t.every(x => !/\d\. /.test(x)), 'noch nummerierte Teile');
    await ctx.close();
  });
  for (const vp of [{ width: 1920, height: 1080 }, { width: 1180, height: 820 }])
    await step(`P2-8 Auswahl-Lücke ${vp.width}: Deckel mit Nummer vor der Wahl, mit ihr in einer Zeile`, async () => {
      const { ctx, page: p } = await fresh({ viewport: vp });
      await oeffnen(p, GC);
      await p.keyboard.press('v');
      const r = await p.evaluate(() =>
        [...document.querySelectorAll('#listening-form .gc[data-part]')].map(gc => {
          const w = gc.parentElement;
          const d = w.querySelector(':scope > .bm-cv');
          if (!d) return { ok: false, why: 'kein Deckel in der Klammer' };
          const a = d.getBoundingClientRect(),
            b = gc.getBoundingClientRect();
          const first = gc.getClientRects()[0];
          return { ok: w.classList.contains('bm-wahl-paar') && d.compareDocumentPosition(gc) & Node.DOCUMENT_POSITION_FOLLOWING && /^\d+$/.test(d.textContent.trim()) && Math.abs((a.top + a.bottom) / 2 - (first.top + first.bottom) / 2) < first.height / 2 && a.right <= b.left + 1, why: d.textContent };
        })
      );
      assert.ok(r.length >= 5);
      assert.deepEqual(r.filter(x => !x.ok), []);
      await ctx.close();
    });
  await step('P2-5 hoher Kontrast am Beamer: aufgedeckte Lösung in CanvasText (nicht Rot/GrayText)', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 1180, height: 820 }, hc: true });
    await oeffnen(p, M1);
    await p.keyboard.press('v');
    await p.keyboard.press('Space');
    const c = await p.evaluate(() => {
      const probe = document.createElement('i');
      probe.style.cssText = 'color: CanvasText; forced-color-adjust: none';
      document.body.append(probe);
      const i = document.querySelector('#listening-form input.gap.bm-sol');
      return { ph: getComputedStyle(i, '::placeholder').color, txt: getComputedStyle(probe).color };
    });
    assert.equal(c.ph, c.txt, 'Platzhalter-Farbe ' + c.ph);
    await ctx.close();
  });

  /* ---------- P2-6: Verlauf ---------- */
  await step('P2-6 Verlauf: zwei Dialoge kurz nacheinander geschlossen → genau ein Eintrag zurück (nicht eine Seite zu weit)', async () => {
    const { ctx, page: p } = await fresh();
    await p.evaluate(() => nav('hoeren'));
    await p.evaluate(() => nav('grammatik'));
    await p.evaluate(async () => {
      const a = document.createElement('dialog'),
        b = document.createElement('dialog');
      document.body.append(a, b);
      a.showModal();
      await new Promise(r => setTimeout(r, 50)); // Dialog-Eintrag angelegt
      a.close();
      b.showModal();
      b.close();
    });
    await p.waitForTimeout(400);
    const s = await p.evaluate(() => ({ view, d: !!(history.state && history.state.d) }));
    assert.deepEqual(s, { view: 'grammatik', d: false });
    await ctx.close();
  });

  /* ---------- P2-7, P3-6: Inhalte ---------- */
  await step('P2-7/P3-6 Ordnen-Aufgaben: Figur mit Namen statt „tu/mi“ bei Geschlechtsformen, Aufträge als ganze Sätze', async () => {
    const { ctx, page: p } = await fresh();
    const r = await p.evaluate(() => {
      const q = id => findTask(id).questions;
      const satz = qq => qq.items.map(i => i.text).join(' ');
      const caus = q('g-it11-causativi-m3').filter(x => x.type === 'ordering');
      const ind = q('g-ecco3-indiretto-passato-m3').filter(x => x.type === 'ordering');
      const pas = q('g-it11-passivo-andare-m3').filter(x => x.type === 'ordering');
      const imp = q('g-it11-implicite-m4').filter(x => x.type === 'ordering');
      return {
        caus: caus.map(x => x.prompt + ' => ' + satz(x)),
        ind: ind.map(x => x.prompt + ' => ' + satz(x)),
        pas: pas.map(x => x.prompt),
        imp: imp.map(x => x.prompt),
        cong: findTask('g-ecco3-congiuntivo-imperfetto-m4').questions.map(x => x.prompt).join(' '),
        ip: findTask('g-ecco3-ipotetico-realta-m3').questions.map(x => x.prompt).join(' ')
      };
    });
    assert.ok(!r.caus.some(t => /da solo,|vorresti fare un viaggio da sola/.test(t)), r.caus.join(' | '));
    assert.ok(r.caus.some(t => /Sara vorrebbe .* => I suoi genitori non la lasciano viaggiare da sola\./.test(t)), r.caus.join(' | '));
    assert.ok(r.ind.some(t => /chiesto a Luca.* => I cugini gli hanno chiesto quando sarebbe tornato in Sicilia\./.test(t)), r.ind.join(' | '));
    assert.ok(!r.ind.some(t => /sarei tornato/.test(t)));
    assert.ok(r.pas.every(t => /^Riscrivi con andare \+ participio e metti le parole in ordine\. «/.test(t)), r.pas.join(' | '));
    assert.ok(r.imp.every(t => /^Riscrivi in forma implicita e metti le parti in ordine\. «/.test(t)), r.imp.join(' | '));
    assert.match(r.cong, /finiscono le vacanze, ma tu e la tua famiglia vorreste/);
    assert.match(r.ip, /Fai una previsione: come sarà il suo inglese\?/);
    await ctx.close();
  });

  /* ---------- P3-1: Kategorisieren ---------- */
  await step('P3-1 Kategorisieren am Beamer 1920: eine Zeile je Wort, Chips in einer Reihe, 20 Wörter auf ≤ 3 Bildschirmen', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 1920, height: 1080 } });
    await oeffnen(p, CAT);
    await p.keyboard.press('v');
    const r = await p.evaluate(() => {
      const rows = [...document.querySelectorAll('#listening-form fieldset.q')[0].querySelectorAll('.cat-row')];
      const hoch = rows.map(r => r.getBoundingClientRect().height);
      const chipZeilen = rows.map(r => new Set([...r.querySelectorAll('.cat-opt span')].map(s => Math.round(s.getBoundingClientRect().top))).size);
      const ges = rows[rows.length - 1].getBoundingClientRect().bottom - rows[0].getBoundingClientRect().top;
      return { n: rows.length, max: Math.max(...hoch), chipZeilen: Math.max(...chipZeilen), ges };
    });
    assert.ok(r.n >= 10, 'zu wenige Zeilen');
    assert.equal(r.chipZeilen, 1, 'Chips brechen um');
    assert.ok(r.ges <= 3 * 1080, 'zu lang: ' + Math.round(r.ges));
    await ctx.close();
  });

  /* ---------- P3-2: Wortschatz-Endkarte ---------- */
  await step('P3-2 Wortschatz am Beamer: Endkarte mit einem „Beenden“, Bild↓ = „Noch n“, nach der letzten Runde „Neu mischen“', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 1366, height: 1024 } });
    const woerter = await p.evaluate(() => contentList('vocabulary').find(v => (v.entries || []).filter(w => !(w.tags || []).includes('fakultativ')).length > 12).entries.slice(0, 13));
    await p.evaluate(w => window.bmKarten(w, 'Test'), woerter);
    for (let i = 0; i < 20; i++) await p.keyboard.press('Space');
    assert.match(await p.textContent('#bm-karten .bmk-fertig'), /10 Wörter wiederholt/);
    assert.equal(await p.locator('#bm-karten [data-bmk="ende"]').count(), 1, 'zwei „Beenden“');
    await p.keyboard.press('PageDown');
    assert.match(await p.textContent('#bm-karten .bmk-n'), /^1 \/ 3$/, 'Bild↓ am Ende ≠ „Noch 3“');
    for (let i = 0; i < 6; i++) await p.keyboard.press('PageDown');
    assert.match(await p.textContent('#bm-karten .bmk-fertig'), /3 Wörter wiederholt/);
    assert.equal(await p.locator('#bm-karten [data-bmk="noch"]').count(), 0);
    await p.click('#bm-karten [data-bmk="mischen"]');
    assert.match(await p.textContent('#bm-karten .bmk-n'), /^1 \/ 10$/, '„Neu mischen“ beginnt nicht von vorn');
    await p.keyboard.press('Escape');
    await ctx.close();
  });

  /* ---------- P3-3: Neu laden ---------- */
  await step('P3-3 Neu laden mitten in der Stundenfolge: Beamer und „2 / 3“ laufen weiter (nur dieser Tab); nach „Beamer beenden“ nicht', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 1180, height: 820 } });
    await p.evaluate(ids => ((wsDraft.sheets = [ids]), wsSave(), wsComposer()), [M1, SC, ORD]);
    await p.click('dialog[open] [data-bm-mappe]');
    await p.waitForTimeout(200);
    await p.keyboard.press('n');
    await p.waitForTimeout(200);
    await p.reload({ waitUntil: 'networkidle' });
    await p.waitForTimeout(400);
    assert.ok(await beam(p), 'Beamer nach dem Neuladen aus');
    assert.equal(await p.evaluate(() => document.querySelector('.bm-folge-n')?.textContent), '2 / 3');
    assert.equal(await p.evaluate(() => openedListening), SC);
    await p.click('.beamer-bar [data-beamer="end"]');
    await p.reload({ waitUntil: 'networkidle' });
    await p.waitForTimeout(300);
    assert.ok(!(await beam(p)), 'nach „Beamer beenden“ beim Neuladen wieder an');
    await ctx.close();
  });

  /* ---------- P3-5: Druck ---------- */
  await step('P3-5 Druck Ordnen: gemeinsamer Auftrag nur einmal, je Zeile „Il sondaggio dice: …“, „È poco“ ungetrennt', async () => {
    const { ctx, page: p } = await fresh({ viewport: { width: 1280, height: 900 } });
    const r = await p.evaluate(() => {
      showTeaching('g-ecco3-statistiche-m3');
      printTeaching(0);
      const t = document.querySelector('#teaching-print').innerText;
      const ps = [...document.querySelectorAll('#teaching-print .hb-q .hb-p')].map(e => e.textContent.trim());
      return { n: (t.match(/Metti le parole in ordine/g) || []).length, ps, poco: /È\u00a0poco/.test(t) };
    });
    assert.equal(r.n, 1, 'Auftrag wiederholt: ' + r.ps.join(' | '));
    assert.ok(r.ps.slice(1).every(x => /^Il sondaggio dice:/.test(x)), r.ps.join(' | '));
    assert.ok(r.poco, '„È poco“ nicht geschützt');
    await ctx.close();
  });

  /* ---------- P3-7: lange Eingabe ---------- */
  await step('P3-7 iPhone: sehr lange falsche Eingabe nach dem Prüfen endet sichtbar mit „…“', async () => {
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, locale: 'de-DE', reducedMotion: 'reduce' });
    await ctx.route(/supabase\.co|youtube|ytimg|openverse/, r => r.abort());
    await ctx.addInitScript(() => (window.DAJE_E2E = true));
    const p = await ctx.newPage();
    p.on('pageerror', e => problems.push('Seitenfehler: ' + e.message));
    await p.goto(base + '?intro=0', { waitUntil: 'networkidle' });
    await p.evaluate(i => openListening(i), M1);
    await p.fill('#listening-form input.gap >> nth=2', 'abbiamo presso il treno delle otto e mezza');
    await p.evaluate(() => checkListening());
    await p.waitForTimeout(200);
    const r = await p.evaluate(() => { const i = document.querySelectorAll('#listening-form input.gap')[2]; return { to: getComputedStyle(i).textOverflow, voll: i.scrollWidth > i.clientWidth }; });
    assert.equal(r.to, 'ellipsis');
    await ctx.close();
  });

  await browser.close();
  server.close();
  const bad = results.filter(r => r[0] !== 'ok');
  if (problems.length) console.log('Seitenfehler:\n  ' + [...new Set(problems)].join('\n  '));
  console.log(`\nnachpruefung40: ${results.length - bad.length}/${results.length} Schritte ok`);
  process.exit(bad.length || problems.length ? 1 : 0);
})();
