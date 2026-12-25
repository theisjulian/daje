/* Build 27 · Robustheit und Fehler aus der QA-Runde 26 (F26-01, -02, -05 … -10, -12). Ca. 1–2 min.
 *
 * Start (im Ordner portal):  CHROMIUM_PATH=/opt/pw-browsers/chromium node tests/robust27.e2e.cjs
 *                            VOLL=1 …  zusätzlich die ganze Matrix 61 Schlüssel × 7 kaputte Werte einzeln (≈ 15 min)
 *
 * F26-01: Kaputte Werte im Speicher (kein JSON, Zahl, Liste statt Objekt, Text, null, Objekt statt Liste) dürfen keine
 *         Ansicht leeren und keinen Seitenfehler werfen – Lernende und Lehrkraft, alle Bereiche, Übung öffnen und
 *         abgeben, Einstellungen, Neuladen. Gültige Daten bleiben unverändert; aus dem Konto kommt nichts Falschgeformtes.
 * Dazu: Fokus aufs Ergebnis (F26-06), Doppelklick ohne Konsolenwarnung (F26-10), Suche mit Tipp-Pause (F26-07),
 * Kopfzellen im Merkkasten (F26-08), Übersetzung „Quelle und Hinweise“ (F26-09), Ladeanzeige und frühes Hell/Dunkel
 * (F26-05), Satzergänzung „nur eine Lösung“ im Browser (F26-02), kein Supabase beim Start außer den Korrekturen (F26-12).
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const FRAGE_JA = () =>
  new MutationObserver(() => {
    if (window.DAJE_FRAGE_MANUELL) return;
    document.querySelectorAll('dialog.daje-frage[open]:not([data-auto])').forEach(d => {
      d.dataset.auto = '1';
      d.querySelector('[data-frage="ok"]').click();
    });
  }).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });

const DIST = path.resolve(path.join(__dirname, '..', 'dist'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };
const hold = { on: false };
function serve() {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = path.join(DIST, rel === '/' ? 'index.html' : rel);
    if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return res.writeHead(404).end('not found');
    // „Langsames Netz“: App-Skripte kommen nicht (nur hover.js/intro.js), damit die Ladeanzeige stehen bleibt
    if (hold.on && /\.js$/.test(file) && !/(hover|intro)\.js$/.test(file)) return;
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

const KEYS = 'daje-arbeitsblatt-v1 daje-aufgaben-v1 daje-auth-kurz daje-auth-tab daje-auth-v1 daje-beamer-dunkel-v1 daje-beamer-v1 daje-cils-v1 daje-einreichen-name daje-esami-v1 daje-fokus-v1 daje-ganz-lokal-v1 daje-ganz-v1 daje-geteilt-v1 daje-github-v1 daje-gr-gemischt-v1 daje-grammatik-v1 daje-hover-v1 daje-instr-v1 daje-intro-v1 daje-jahrgang-v1 daje-ki-entwurf-v1 daje-ki-grammatik-v1 daje-ki-wortschatz-v1 daje-klasse-ansicht-v1 daje-klasse-namenzu-v1 daje-klasse-queue-v1 daje-klasse-v1 daje-klasse-zusatz-v1 daje-klassennamen-v1 daje-kontext-v1 daje-konto daje-lehrkraft-ok daje-lehrkraft-zuletzt-v1 daje-lernsprache-v1 daje-mappe-schnell-v1 daje-mappen-frueher-v1 daje-merkkasten-sprache-v1 daje-niveau-v1 daje-offline-v2 daje-overrides-cache-v1 daje-overrides-zeit-v1 daje-pruefung-v1 daje-runde-v1 daje-schnell-v1 daje-selbstcheck-v1 daje-sync-v1 daje-uebtage-v1 daje-unterricht-kasten-v1 daje-verben-fehler-v1 daje-verben-v1 daje-weiter-v1 daje-werkzeug-tipp-v1 daje-wuerfel-v1 daje-zahlen-v1 ecco-look-v1 ecco-progress-v1 ripassa-doc-v1 ripassa-editor-v1 ripassa-ui-language-v1 sprachtrainer-profiles-v2'.split(' ');
const BAD = ['{x', '42', '[]', '{}', '"s"', 'null', '{"a":[null]}', '[null]'];
// Die Schlüssel, die in Runde 26 den Start leerten bzw. warfen: jeder Wert einzeln
const FRAGIL = ['daje-geteilt-v1', 'daje-aufgaben-v1', 'daje-klasse-v1', 'daje-lehrkraft-zuletzt-v1', 'daje-auth-v1', 'daje-klasse-queue-v1'];
const ROUTES = ['start', 'hoeren', 'grammatik', 'vokabeln', 'lernen', 'wortschatz', 'verben', 'zahlen', 'wuerfeln', 'pruefung', 'sammlung', 'verlauf', 'fortschritt', 'hilfe', 'suche'];

let n = 0;
const fail = [];
const ok = (c, m) => (c ? n++ : fail.push(m));

(async () => {
  const t0 = Date.now();
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const sbSeen = [];
  async function ctxNeu(opts = {}, init) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'de-DE', serviceWorkers: 'block', ...opts });
    await ctx.route(/youtube|ytimg|openverse|googleapis|gstatic/, r => r.abort());
    await ctx.route(/supabase\.co/, r => (sbSeen.push(r.request().url()), r.abort()));
    await ctx.addInitScript(() => (window.DAJE_E2E = true));
    await ctx.addInitScript(FRAGE_JA);
    if (init) await ctx.addInitScript(init.fn, init.arg);
    return ctx;
  }
  const errsOf = page => {
    const errs = [];
    page.on('pageerror', e => errs.push('pageerror: ' + e.message));
    page.on('console', m => {
      if ((m.type() === 'error' || m.type() === 'warning') && !/net::ERR|Failed to load resource/.test(m.text())) errs.push('console.' + m.type() + ': ' + m.text().slice(0, 200));
    });
    page.on('dialog', d => d.accept());
    return errs;
  };
  const ready = page => page.waitForFunction(() => document.documentElement.classList.contains('shell-ready') && typeof nav === 'function', null, { timeout: 15000 });

  /* Runde durch alle Bereiche (Lernende + Lehrkraft), Übung öffnen und abgeben, Einstellungen; meldet leere Ansichten */
  async function runde(page) {
    return page.evaluate(async ROUTES => {
      const f = [];
      for (const aud of ['learn', 'teach']) {
        try {
          setPortalAudience(aud);
        } catch (e) {
          f.push('aud ' + e.message);
        }
        for (const r of ROUTES.concat(aud === 'teach' ? ['klassen', 'cils', 'redaktion', 'unterricht'] : [])) {
          try {
            nav(r);
            await new Promise(x => setTimeout(x, 15));
            if ((document.getElementById('main')?.innerText || '').trim().length < 20) f.push(aud + ' leere Ansicht ' + r);
          } catch (e) {
            f.push(aud + ' ' + r + ': ' + e.message);
          }
        }
        try {
          openListening('g-ecco1-artikel-sg-l1');
          document.querySelector('#listening-form [type=submit]')?.click();
          if (!document.querySelector('#listening-form')) f.push(aud + ' Übung leer');
        } catch (e) {
          f.push(aud + ' Übung: ' + e.message);
        }
        try {
          openSettings();
          document.querySelector('dialog[open]')?.close();
        } catch (e) {
          f.push(aud + ' Einstellungen: ' + e.message);
        }
      }
      return f;
    }, ROUTES);
  }
  async function mitWerten(label, pairs) {
    const ctx = await ctxNeu({}, {
      fn: pairs => {
        if (sessionStorage.getItem('__gesetzt')) return;
        for (const [k, v] of pairs) localStorage.setItem(k, v);
        sessionStorage.setItem('__gesetzt', '1');
      },
      arg: pairs
    });
    const page = await ctx.newPage();
    const errs = errsOf(page);
    let stage = 'Start';
    try {
      await page.goto(base + '?intro=0');
      await ready(page);
      stage = 'Runde';
      errs.push(...(await runde(page)));
      stage = 'Neuladen';
      await page.reload();
      await ready(page);
      ok(((await page.textContent('#main')) || '').trim().length > 20, `${label}: nach dem Neuladen leer`);
    } catch (e) {
      errs.push(`${stage}: ${String(e.message).split('\n')[0]}`);
    }
    ok(!errs.length, `${label}: ${[...new Set(errs)].slice(0, 3).join(' | ')}`);
    await ctx.close();
  }

  // 1. Alle 61 Schlüssel zugleich je kaputtem Wert
  for (const v of BAD) await mitWerten(`F26-01 alle Schlüssel = ${v}`, KEYS.map(k => [k, v]));
  // 2. Die früher anfälligen Schlüssel einzeln
  for (const k of FRAGIL) for (const v of BAD) await mitWerten(`F26-01 ${k} = ${v}`, [[k, v]]);
  // 3. Volle Matrix auf Wunsch
  if (process.env.VOLL) for (const k of KEYS) for (const v of BAD) await mitWerten(`F26-01 ${k} = ${v}`, [[k, v]]);

  // 4. Gültige Daten bleiben unverändert; kaputte Einträge in einer Liste werden übersprungen, nicht gelöscht
  {
    const geteilt = JSON.stringify([null, 7, { payload: { id: 'kaputt' } }]);
    const klasse = JSON.stringify({ sessions: { abc: { items: 'x', at: '2026-12-01' }, def: 5 }, extra: 1 });
    const ctx = await ctxNeu({}, { fn: ([g, k]) => { if (!sessionStorage.getItem('__g')) { localStorage.setItem('daje-geteilt-v1', g); localStorage.setItem('daje-klasse-v1', k); sessionStorage.setItem('__g', 1); } }, arg: [geteilt, klasse] });
    const page = await ctx.newPage();
    const errs = errsOf(page);
    await page.goto(base + '?intro=0');
    await ready(page);
    errs.push(...(await runde(page)));
    const st = await page.evaluate(() => [localStorage.getItem('daje-geteilt-v1'), localStorage.getItem('daje-klasse-v1')]);
    ok(st[0] === geteilt && st[1] === klasse, 'F26-01: Einträge im Speicher wurden ungefragt verändert');
    ok(!errs.length, 'F26-01 Listen mit kaputten Einträgen: ' + errs.slice(0, 3).join(' | '));
    // read(): Art passt nicht → Ersatzwert, passt → Wert
    const r = await page.evaluate(() => {
      localStorage.setItem('__t', '{"a":1}');
      const a = read('__t', []), b = read('__t', {}), c = read('__t', null);
      localStorage.setItem('__t', 'true');
      const d = read('__t', false);
      localStorage.removeItem('__t');
      return [Array.isArray(a) && !a.length, b.a === 1, c.a === 1, d === true];
    });
    ok(r.every(Boolean), 'F26-01: read() prüft die Art ' + JSON.stringify(r));
    // Konto-Abgleich: falsch geformte Werte werden nicht übernommen, gültige schon, fehlende wie bisher entfernt
    const s = await page.evaluate(() => {
      localStorage.setItem('daje-geteilt-v1', '[]');
      localStorage.setItem('ecco-progress-v1', '{"x":1}');
      localStorage.setItem('daje-klasse-v1', '{"sessions":{}}');
      localStorage.setItem('daje-zahlen-v1', '{"mode":"a"}');
      syncApply({ 'daje-geteilt-v1': '{}', 'ecco-progress-v1': '42', 'daje-klasse-v1': '{kaputt', 'daje-zahlen-v1': '{"mode":"b"}', 'daje-wuerfel-v1': 5 });
      return ['daje-geteilt-v1', 'ecco-progress-v1', 'daje-klasse-v1', 'daje-zahlen-v1', 'sprachtrainer-profiles-v2'].map(k => localStorage.getItem(k));
    });
    ok(s[0] === '[]' && s[1] === '{"x":1}' && s[2] === '{"sessions":{}}', 'F26-01: falsch geformter Kontostand übernommen ' + JSON.stringify(s));
    ok(s[3] === '{"mode":"b"}' && s[4] === null, 'F26-01: gültiger Kontostand nicht übernommen ' + JSON.stringify(s));
    await ctx.close();
  }

  // 5. daje-auth-v1: Datenmüll wird entfernt (kein Laden der Bibliothek, keine Anfrage), gültige Form bleibt
  for (const [wert, bleibt] of [['42', false], ['"s"', false], ['[1]', false], ['{x', false], [JSON.stringify({ access_token: 'a', refresh_token: 'b', user: { id: 'u' } }), true]]) {
    sbSeen.length = 0;
    const ctx = await ctxNeu({}, { fn: v => { if (!sessionStorage.getItem('__a')) { localStorage.setItem('daje-auth-v1', v); sessionStorage.setItem('__a', 1); } }, arg: wert });
    const page = await ctx.newPage();
    const errs = errsOf(page);
    await page.goto(base + '?intro=0');
    await ready(page);
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => ({ v: localStorage.getItem('daje-auth-v1'), sdk: typeof window.supabase !== 'undefined' }));
    // gültige Form: gilt als gespeicherte Anmeldung → Bibliothek lädt wie bisher (was sie dann mit der Sitzung macht, ist ihre Sache)
    if (bleibt) ok(r.sdk && (await page.evaluate(v => sbSitzungOk(v), wert)), 'F26-01: gültige Anmeldung nicht erkannt ' + JSON.stringify(r));
    else {
      ok(r.v === null && !r.sdk, `F26-01: daje-auth-v1 = ${wert}: ${JSON.stringify(r)}`);
      ok(!sbSeen.some(u => !/daje_overrides/.test(u)), `F26-12: daje-auth-v1 = ${wert} → Anfrage an Supabase ${sbSeen.join(' ')}`);
      ok(!errs.length, `F26-01: daje-auth-v1 = ${wert}: ${errs.slice(0, 2).join(' | ')}`);
    }
    await ctx.close();
  }

  // 6. F26-12: Normaler Start und Rundgang: an Supabase geht nur die (dokumentierte) Abfrage der Korrekturen, sonst nichts
  {
    sbSeen.length = 0;
    const ctx = await ctxNeu();
    const page = await ctx.newPage();
    await page.goto(base + '?intro=0');
    await ready(page);
    await runde(page);
    await page.waitForTimeout(300);
    ok(!sbSeen.some(u => !/\/rest\/v1\/daje_overrides\?/.test(u)), 'F26-12: Supabase beim Start: ' + sbSeen.join(' '));
    ok(await page.evaluate(() => typeof window.supabase === 'undefined'), 'F26-12: Supabase-Bibliothek ohne Konto geladen');
    await ctx.close();
  }

  // 7. F26-06 Tastatur: nach „Antworten korrigieren“ steht der Fokus auf dem Ergebnis, Tab geht zum nächsten Schritt
  // 8. F26-10 Doppelklick: keine Konsolenwarnung, ein Versuch; leere Abgabe: Knopf bleibt bedienbar
  {
    const ctx = await ctxNeu({ reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const errs = errsOf(page);
    await page.goto(base + '?intro=0');
    await ready(page);
    await page.evaluate(() => {
      openListening('g-ecco1-a-in-m3');
      const q = currentLesson().questions[0];
      lessonProgress().answers[q.id] = JSON.stringify(Object.fromEntries(q.items.map(i => [i.id, i.acceptedAnswers[0]])));
      renderListening();
    });
    await page.focus('#listening-form [type=submit]');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(150);
    const f1 = await page.evaluate(() => ({ cls: document.activeElement.className, tag: document.activeElement.tagName, y: scrollY }));
    ok(/result-banner/.test(f1.cls), 'F26-06: Fokus nach dem Korrigieren auf ' + f1.tag + '.' + f1.cls);
    await page.keyboard.press('Tab');
    const f2 = await page.evaluate(() => ({ inBanner: !!document.activeElement.closest('.result-banner'), y: scrollY }));
    ok(f2.inBanner && Math.abs(f2.y - f1.y) < 200, 'F26-06: Tab springt nicht zum Nächsten im Ergebnis ' + JSON.stringify([f1, f2]));
    // Doppelklick (zweiter Klick auf den schon ersetzten Knopf)
    const att = await page.evaluate(() => {
      openListening('g-daje-202-020');
      const q = currentLesson().questions[0];
      lessonProgress().answers[q.id] = JSON.stringify(Object.fromEntries(q.pairs.map(p => [p.id, p.id])));
      renderListening();
      const b = document.querySelector('#listening-form [type=submit]');
      b.click();
      b.click();
      return portalProfile().listening['g-daje-202-020'].attempts;
    });
    await page.waitForTimeout(100);
    ok(att === 1, 'F26-10: Doppelklick zählt ' + att + ' Versuche');
    const leer = await page.evaluate(() => {
      openListening('g-ecco1-artikel-sg-l2');
      const b = document.querySelector('#listening-form [type=submit]');
      b.click();
      return { con: b.isConnected, dis: b.disabled };
    });
    ok(!leer.con || !leer.dis, 'F26-10: Knopf nach leerer Abgabe gesperrt');
    ok(!errs.length, 'F26-06/F26-10: ' + errs.slice(0, 3).join(' | '));

    // 9. F26-02 im Browser: Aufzählung zählt nicht, Hinweis „nur eine Lösung“
    const sc = await page.evaluate(() => {
      openListening('g-ecco1-a-in-m3');
      const q = currentLesson().questions[0];
      const s = lessonProgress();
      s.answers[q.id] = JSON.stringify({ ...Object.fromEntries(q.items.map(i => [i.id, i.acceptedAnswers[0]])), s1: 'in Torino / a Torino' });
      renderListening();
      document.querySelector('#listening-form [type=submit]').click();
      const row = document.querySelector('.sc-row textarea[data-part="s1"]').closest('.sc-row');
      return { wrong: !row.classList.contains('is-right') && !row.className.includes('correct') && !/\bok\b/.test(row.className), cls: row.className, hint: row.nextElementSibling?.textContent || '', score: portalProfile().listening['g-ecco1-a-in-m3'].lastResult };
    });
    ok(/nur eine Lösung/.test(sc.hint), 'F26-02: Hinweis fehlt: ' + JSON.stringify(sc));
    ok(sc.score && sc.score.correct === sc.score.total - 1, 'F26-02: Aufzählung bekommt Punkte ' + JSON.stringify(sc.score));

    // 10. F26-07 Suche: Treffer nach der Tipp-Pause wie ohne Pause; Enter zeigt sofort
    const su = await page.evaluate(async () => {
      nav('suche');
      const i = document.getElementById('su-q');
      for (const q of ['c', 'co', 'con', 'cong']) {
        i.value = q;
        i.dispatchEvent(new Event('input', { bubbles: true }));
      }
      const sofort = document.getElementById('su-res').innerHTML;
      await new Promise(r => setTimeout(r, 300));
      const spaeter = document.getElementById('su-res').innerHTML;
      // dieselben Treffer wie sofort gezeichnet (Enter zeichnet ohne Pause)
      i.form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      const direkt = document.getElementById('su-res').innerHTML;
      i.value = 'congiuntivo';
      i.dispatchEvent(new Event('input', { bubbles: true }));
      i.form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      const enter = document.getElementById('su-res').innerHTML;
      i.value = '';
      i.dispatchEvent(new Event('input', { bubbles: true }));
      const leer = document.getElementById('su-res').innerHTML;
      return { gebuendelt: sofort !== spaeter, gleich: spaeter === direkt, enter: /congiuntivo/i.test(enter), leerSofort: leer.length > 0 && !/congiuntivo/i.test(leer.slice(0, 50)) };
    });
    ok(su.gebuendelt && su.gleich && su.enter && su.leerSofort, 'F26-07: Suche ' + JSON.stringify(su));
    await ctx.close();
  }

  // 11. F26-08 Merkkasten-Tabellen: Kopfzellen für Bildschirmleser, sichtbare Zeilen unverändert
  {
    const ctx = await ctxNeu();
    const page = await ctx.newPage();
    await page.goto(base + '?intro=0');
    await ready(page);
    const t = await page.evaluate(() => {
      const host = document.createElement('div');
      host.innerHTML = ruleHTML('| | io | tu | lui / lei |\n| dare | do | dai | dà |\n| dire | dico | dici | dice |', 'it') + ruleHTML('| persona | prendere | vedere |\n| io | prendo | vedo |\n| tu | prendi | vedi |\n| lui | prende | vede |', 'it') + ruleHTML('| chi? | wer? |\n| che cosa? | was? |', 'it');
      const [a, b, c] = host.querySelectorAll('table');
      return {
        aCols: [...a.querySelectorAll('thead th[scope="col"]')].map(x => x.textContent),
        aRows: [...a.querySelectorAll('tbody [role="rowheader"]')].map(x => x.textContent),
        aHidden: a.querySelector('tbody tr').getAttribute('aria-hidden'),
        aTd: a.querySelectorAll('tbody tr:first-child td').length,
        bCols: [...b.querySelectorAll('thead th[scope="col"]')].map(x => x.textContent),
        bHead: b.querySelector('tbody tr').className,
        c: !c.querySelector('thead')
      };
    });
    ok(t.aCols.join('|') === 'io|tu|lui / lei' && t.aRows.join('|') === 'dare|dire' && t.aHidden === 'true' && t.aTd === 4, 'F26-08: Tabelle mit leerer Ecke ' + JSON.stringify(t));
    ok(t.bCols.join('|') === 'persona|prendere|vedere' && t.bHead === 'rt-headrow', 'F26-08: Tabelle mit Spaltennamen ' + JSON.stringify(t));
    ok(t.c, 'F26-08: Tabelle ohne Kopf bekommt keinen');
    // sichtbar bleibt der Kopf unsichtbar (Merkkasten g-daje-202-039 in der Übung)
    const v = await page.evaluate(() => {
      openListening('g-ecco1-dare-dire-indiretto-l1');
      const th = document.querySelector('.rt-srhead');
      return th ? th.getBoundingClientRect().height <= 1 : 'kein Kopf';
    });
    ok(v === true, 'F26-08: unsichtbarer Kopf sichtbar ' + v);
    await ctx.close();
  }

  // 12. F26-09 Englische Oberfläche: „Quelle und Hinweise“ übersetzt, Quellenangaben selbst bleiben im Original
  {
    const ctx = await ctxNeu({}, { fn: () => localStorage.setItem('ripassa-ui-language-v1', '"en"') });
    const page = await ctx.newPage();
    await page.goto(base + '?intro=0');
    await ready(page);
    const r = await page.evaluate(async () => {
      openListening('g-daje-202-020');
      await new Promise(x => setTimeout(x, 200));
      return { sum: document.querySelector('.listen-sources summary')?.textContent, quelle: document.querySelector('.listen-sources p')?.textContent || '' };
    });
    ok(r.sum === 'Source and notes', 'F26-09: ' + JSON.stringify(r));
    await ctx.close();
  }

  // 13. F26-05 Ladeanzeige: steht, solange die Skripte laden (hell/dunkel wie eingestellt), und verschwindet danach
  for (const scheme of ['light', 'dark']) {
    hold.on = true;
    const ctx = await ctxNeu({ colorScheme: scheme });
    const page = await ctx.newPage();
    await page.goto(base + '?intro=0', { waitUntil: 'commit' });
    await page.waitForSelector('#main .boot', { timeout: 5000 });
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => ({ theme: document.documentElement.dataset.theme, txt: document.querySelector('#main .boot').innerText, foot: getComputedStyle(document.querySelector('.foot')).visibility, mark: getComputedStyle(document.querySelector('.boot-mark')).color }));
    ok(r.theme === scheme, `F26-05: Hell/Dunkel vor den Skripten ${JSON.stringify(r)}`);
    ok(/daje/.test(r.txt) && /Wird geladen/.test(r.txt) && !/theis/i.test(r.txt.replace(/daje/g, '')) && r.foot === 'hidden', 'F26-05: Ladeanzeige ' + JSON.stringify(r));
    await ctx.close();
    hold.on = false;
  }
  {
    const ctx = await ctxNeu();
    const page = await ctx.newPage();
    await page.goto(base + '?intro=0');
    await ready(page);
    ok(!(await page.$('.boot')), 'F26-05: Ladeanzeige bleibt nach dem Start stehen');
    await ctx.close();
  }

  await browser.close();
  server.close();
  const secs = ((Date.now() - t0) / 1000).toFixed(0);
  if (fail.length) {
    console.log(fail.map(f => 'FAIL ' + f).join('\n'));
    console.log(`\n${fail.length} von ${n + fail.length} Prüfungen fehlgeschlagen (${secs} s).`);
    process.exit(1);
  }
  console.log(`ok   robust27: ${n} Prüfungen bestanden (${secs} s).`);
})().catch(e => {
  console.error(e);
  process.exit(1);
});
