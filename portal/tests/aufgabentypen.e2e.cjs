/* Browser-Test (Playwright): alle Aufgabentypen und Bedienwege der Übungsseite.
 *
 * Start (im Ordner portal):  node tests/aufgabentypen.e2e.cjs
 * (CHROMIUM_PATH=<Pfad> nutzt einen vorinstallierten Browser.) Dauer etwa 8 Minuten.
 * OHNE_ALLE=1 überspringt den Durchlauf über alle Pakete, NUR_BEREICHE=1 prüft nur Teil 3 und 4.
 * NUR=id1,id2,… (Build 17): Teil 1 nur für diese Pakete (z. B. die in einer Runde geänderten), auch zusammen mit OHNE_ALLE.
 * SCHRITT=<Textteil> (Build 29): in Teil 2–4 nur Schritte, deren Name den Text enthält; WDH=n wiederholt jeden davon n-mal
 *   (Nachweis gegen wackelnde Schritte, z. B. SCHRITT="kurze Paare" WDH=8 OHNE_ALLE=1).
 *
 * 1. Durchlauf über ALLE Hör- und Grammatikpakete: jede Aufgabe hat ein bedienbares Eingabeelement,
 *    die Musterlösung über die Oberfläche eingegeben ergibt die volle Punktzahl, ohne rote Markierung,
 *    falsche Eingaben ergeben keine Punkte; keine Konsolenfehler.
 * 2. Je Aufgabentyp zwei echte Pakete mit echten Klicks, Tastatur, Ziehen (Maus) und Ziehen (Touch, iPhone 13):
 *    volle Punktzahl, Teilpunkte, „Nur die falschen noch einmal“, „Neue Runde“, Fokus-Modus, Neuladen, Zurück.
 * 3. Wortschatz (alle Modi), Verben (alle Modi und Lernjahre), Zahlen/Uhrzeit, Neu würfeln (alle Übungen),
 *    Transkript, Merkliste, Fortschritt, Druck aller Pakete, Prüfungstraining.
 * 4. Ohne Konto: Aufgabenlink und Klassenlink (Server nachgebildet).
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');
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
const SCHRITT = process.env.SCHRITT || '';
const WDH = Math.max(1, +process.env.WDH || 1);
async function step(name, fn) {
  if (SCHRITT && !name.includes(SCHRITT)) return;
  for (let i = 1; i < WDH; i++) await step1(name + ' [' + i + '/' + WDH + ']', fn);
  return step1(name + (WDH > 1 ? ' [' + WDH + '/' + WDH + ']' : ''), fn);
}
async function step1(name, fn) {
  const t = Date.now();
  try {
    await fn();
    results.push(['ok', name]);
    console.log('ok   ' + name + ' (' + Math.round((Date.now() - t) / 1000) + ' s)');
  } catch (e) {
    results.push(['FAIL', name, e]);
    console.log('FAIL ' + name + '\n     ' + String(e.message).split('\n').slice(0, 12).join('\n     '));
  }
}

/* Im Browser: Aufgabe q über die Oberfläche lösen (DOM-Ereignisse wie beim Antippen bzw. Tippen).
   mode: 'right' (Musterlösung), 'wrong' (überall falsch), 'model' (Satzergänzung mit der gezeigten Musterlösung). */
const IN_PAGE = () => {
  window.__solve = (q, mode) => {
    const fs = document.getElementById('q-' + q.id);
    if (!fs) throw new Error('Aufgabe fehlt im DOM: ' + q.id);
    const $$ = s => [...fs.querySelectorAll(s)];
    const one = (s, f = () => true) => {
      const el = $$(s).find(f);
      if (!el) throw new Error(q.id + ' (' + q.type + '): Element fehlt ' + s);
      return el;
    };
    const type = (el, v) => {
      el.value = v;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const W = mode === 'wrong';
    const other = (list, good) => list.find(x => x !== good);
    switch (q.type) {
      case 'single_choice':
        return one('input[type=radio]', i => (W ? i.value !== q.correctOptionId : i.value === q.correctOptionId)).click();
      case 'true_false':
        return one('input[type=radio]', i => i.value === String(W ? !q.answer : q.answer)).click();
      case 'true_false_ng':
        return one('input[type=radio]', i => (W ? i.value !== q.answer : i.value === q.answer)).click();
      case 'multiple_choice':
      case 'word_select': {
        const want = W ? q.options.filter(o => !q.correctOptionIds.includes(o.id)).slice(0, 1).map(o => o.id) : q.correctOptionIds;
        return want.forEach(id => one('input[type=checkbox]', i => i.value === id).click());
      }
      case 'matching': {
        const ids = q.pairs.map(p => p.id);
        q.pairs.forEach((p, i) => {
          // falsch: Karte des nächsten Paars (mit anderem Text) in dieses Feld
          const nx = q.pairs[(i + 1) % ids.length];
          const cid = W && TheisContent.normAnswer(nx.right) !== TheisContent.normAnswer(p.right) ? nx.id : p.id;
          const chip = one('[data-ix-right]', c => c.dataset.ixRight === cid);
          chip.click();
          one('[data-ix-slot]', s => s.dataset.ixSlot === p.id).click();
        });
        return;
      }
      case 'ordering': {
        const want = (W ? [...q.items.slice(1), q.items[0]] : q.items).map(i => i.id); // falsch: um eins verschoben (Build 12: Punkte je Platz)
        if (fs.querySelector('.sb')) return want.forEach(id => one('.sb-pool [data-ix-item]', c => c.dataset.ixItem === id).click());
        for (let i = 0; i < want.length; i++) {
          const cur = $$('[data-ix-item]').map(e => e.dataset.ixItem);
          if (cur[i] === want[i]) continue;
          one('[data-ix-item]', e => e.dataset.ixItem === cur[i]).querySelector('.ord-text').click();
          one('[data-ix-item]', e => e.dataset.ixItem === want[i]).querySelector('.ord-text').click();
        }
        // Schon richtig angezeigt (z. B. nur gleich lautende Teile): einmal hin- und zurücktauschen speichert die Reihenfolge
        if (!lessonProgress().answers[q.id]) {
          const it = $$('[data-ix-item]');
          it[0].querySelector('[data-ix-step="1"]').click();
          $$('[data-ix-item]')[1].querySelector('[data-ix-step="-1"]').click();
        }
        return;
      }
      case 'gap_fill':
      case 'note_fill':
        return q.gaps.forEach(g => type(one('input[data-part]', i => i.dataset.part === g.id), W ? 'zzqx' : g.acceptedAnswers[0]));
      case 'error_correction':
        return q.errors.forEach(g => type(one('input[data-part]', i => i.dataset.part === g.id), W ? g.wrong : g.acceptedAnswers[0]));
      case 'table_fill':
        return q.rows.flat().filter(c => typeof c === 'object').forEach(g => type(one('input[data-part]', i => i.dataset.part === g.id), W ? 'zzqx' : g.acceptedAnswers[0]));
      case 'gap_choice':
        return q.gaps.forEach(g => {
          const span = one('[data-ix-gc]', s => s.dataset.part === g.id);
          const val = W ? other(g.options, g.answer) : g.answer;
          [...span.querySelectorAll('[data-ix-opt]')].find(b => b.dataset.ixOpt === val).click();
        });
      case 'categorize':
      case 'speaker_match':
        return q.items.forEach(it => {
          const cat = W ? q.categories.find(c => c.id !== it.category).id : it.category;
          one('input[type=radio]', i => i.dataset.part === it.id && i.value === cat).click();
        });
      case 'sentence_completion':
        return q.items.forEach(it => type(one('textarea.sc-input[data-part]', i => i.dataset.part === it.id), W ? 'zzqx' : (mode === 'model' || it.require?.length) && it.modelAnswer ? it.modelAnswer : it.acceptedAnswers[0])); // Build 14: mit Pflichtteil (require) reicht der Schlüssel allein nicht
      case 'open_answer':
        // Build 13: zu kurze Texte gelten bei Schreibaufgaben mit Umfang nicht als abgegeben → Musterlösung (bzw. kurzer Satz)
        return type(one('textarea[data-listen-answer]'), W ? '' : q.modelAnswer || 'Una risposta.');
      case 'short_answer':
        return type(one('input[data-listen-answer]'), W ? 'zzqx' : q.acceptedAnswers[0]);
      default:
        throw new Error('Unbekannter Aufgabentyp ' + q.type);
    }
  };
  /* Prüfung nach dem Lösen: Punktzahl und sichtbare Markierungen. */
  window.__check = () => {
    document.querySelector('#listening-form [type=submit]').click();
    // Build 13: leere/zu kurze reine Schreibaufgabe → „Noch nicht fertig“, kein Ergebnis gespeichert
    const r = lessonProgress().lastResult || { correct: 0, total: 0 };
    return {
      correct: r.correct,
      total: r.total,
      wrongMarks: [...document.querySelectorAll('#listening-form .is-wrong, #listening-form .listen-feedback.wrong, #listening-form .listen-feedback.partial')].map(e => e.closest('fieldset')?.id),
      okMarks: document.querySelectorAll('#listening-form .listen-feedback.correct').length
    };
  };
};

/* ---------- 2. Echte Bedienung je Aufgabentyp ---------- */
/* Einheiten einer Aufgabe (für Teilpunkte): Lücken, Paare, Sätze, Zuordnungen; sonst die Aufgabe selbst. */
const units = q =>
  q.type === 'gap_fill' || q.type === 'note_fill' || q.type === 'gap_choice' ? q.gaps
    : q.type === 'error_correction' ? q.errors
      : q.type === 'table_fill' ? q.rows.flat().filter(c => typeof c === 'object')
        : q.type === 'matching' ? q.pairs
          : ['categorize', 'speaker_match', 'sentence_completion', 'ordering'].includes(q.type) ? q.items
            : q.type === 'open_answer' ? [] : [q];
const MULTI = q => !['single_choice', 'true_false', 'true_false_ng', 'multiple_choice', 'word_select', 'ordering', 'short_answer', 'open_answer'].includes(q.type);

/* Ziehen wie ein Mensch: Karte greifen, zum Ziel bewegen; liegt das Ziel außerhalb des sichtbaren Bereichs
   oder unter einer Leiste, am Bildschirmrand verweilen, bis die Seite mitgescrollt hat; dann loslassen.
   how: drag (Maus) | touch (Finger, Chromium-Touch-Emulation). at: Punkt im Ziel (Anteil von Breite/Höhe). */
async function drag(page, how, from, to, at = [0.5, 0.5]) {
  await from.evaluate(e => e.scrollIntoView({ block: 'center' }));
  const vh = page.viewportSize().height;
  const a = await from.boundingBox();
  let cdp = null;
  const ev = async (type, p) => {
    if (how === 'touch') return cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y }] : [] });
    if (type === 'touchStart') {
      await page.mouse.move(p.x, p.y);
      return page.mouse.down();
    }
    if (type === 'touchMove') return page.mouse.move(p.x, p.y);
    return page.mouse.up();
  };
  if (how === 'touch') cdp = await page.context().newCDPSession(page);
  let p = { x: a.x + a.width / 2, y: a.y + a.height / 2 };
  const glide = async (q, n = 8) => {
    for (let i = 1; i <= n; i++) await ev('touchMove', { x: p.x + ((q.x - p.x) * i) / n, y: p.y + ((q.y - p.y) * i) / n });
    p = q;
  };
  await ev('touchStart', p);
  await glide({ x: p.x + 8, y: p.y + 6 }, 2);
  let ok = false;
  for (let k = 0; k < 400 && !ok; k++) {
    const b = await to.boundingBox();
    const t = { x: b.x + b.width * at[0], y: b.y + b.height * at[1] };
    const free = t.y > 70 && t.y < vh - 70 && (await to.evaluate((e, t) => {
      const g = document.querySelector('.ix-ghost');
      if (g) g.hidden = true;
      const r = e.contains(document.elementFromPoint(t.x, t.y));
      if (g) g.hidden = false;
      return r;
    }, t));
    if (free) {
      if (Math.hypot(t.x - p.x, t.y - p.y) < 3) ok = true;
      else await glide(t);
    } else await glide({ x: t.x, y: (t.y > vh / 2 ? vh - 20 : 20) + (k % 2) * 4 }, 2); // am Rand verweilen: Seite scrollt mit
  }
  await ev('touchEnd', p);
  if (cdp) await cdp.detach();
  await page.waitForTimeout(60);
  assert.ok(ok, 'Ziel beim Ziehen nicht erreichbar');
}

/* Aufgabe q mit echter Bedienung beantworten.
   how: click | tap | keys | drag | touch (Ziehen nur bei Zuordnen, Ordnen und Wortkasten; sonst wie click bzw. tap).
   mode: right | wrong | partial (jede zweite Einheit falsch bzw. leer). Gesperrte (behaltene) Teile werden übersprungen. */
async function solveReal(page, q, how, mode) {
  await solveReal1(page, q, how, mode);
  // Die Chromium-Touch-Emulation erkennt kurz nach Ziehgesten ein Antippen nicht als Klick (auch auf einer leeren Testseite);
  // ein Mensch braucht ohnehin einen Moment bis zum nächsten Antippen.
  if (how === 'touch' && ['matching', 'ordering', 'gap_fill'].includes(q.type)) await page.waitForTimeout(1500);
}
async function solveReal1(page, q, how, mode) {
  const F = `#q-${q.id}`;
  const press = async loc => {
    if (how === 'keys') {
      await loc.focus();
      await page.keyboard.press((await loc.evaluate(e => e.tagName)) === 'INPUT' ? 'Space' : 'Enter');
    } else if (how === 'tap' || how === 'touch') await loc.tap();
    else await loc.click();
  };
  const write = async (loc, v) => {
    if (await loc.isDisabled()) return;
    if (how === 'keys') {
      await loc.focus();
      await page.keyboard.press('ControlOrMeta+a');
      if (v) await page.keyboard.type(v);
      else await page.keyboard.press('Backspace');
    } else {
      // Wortkasten auf dem Handy (Build 11): Antippen öffnet das Wortblatt; geschrieben wird hier direkt
      if ((how === 'tap' || how === 'touch') && (await loc.getAttribute('inputmode')) !== 'none') await loc.tap();
      await loc.fill(v);
    }
  };
  const bad = i => mode === 'wrong' || (mode === 'partial' && i % 2 === 1);
  const label = (v, sel = 'input') => page.locator(`${F} label:has(> ${sel}[value="${v}"])`);
  const input = v => page.locator(`${F} input[value="${v}"]`);
  const pick = async v => {
    if (await input(v).isDisabled()) return;
    if (await input(v).isChecked()) return;
    await press(how === 'keys' ? input(v) : label(v));
  };
  const opts = q.options || [];
  switch (q.type) {
    case 'single_choice':
      return pick(bad(0) ? opts.find(o => o.id !== q.correctOptionId).id : q.correctOptionId);
    case 'true_false':
      return pick(String(bad(0) ? !q.answer : q.answer));
    case 'true_false_ng':
      return pick(bad(0) ? ['true', 'false', 'not_given'].find(v => v !== q.answer) : q.answer);
    case 'multiple_choice':
    case 'word_select': {
      const want = bad(0) ? opts.filter(o => !q.correctOptionIds.includes(o.id)).slice(0, 1).map(o => o.id) : q.correctOptionIds;
      for (const id of want) await pick(id);
      return;
    }
    case 'matching': {
      const n = q.pairs.length;
      for (let i = 0; i < n; i++) {
        const p = q.pairs[i];
        const slot = page.locator(`${F} [data-ix-slot="${p.id}"]`);
        if (await slot.locator('[data-ix-right]').count()) continue; // schon belegt (behalten)
        if (mode === 'partial' && i % 2) continue; // leer lassen
        const nx = q.pairs[(i + 1) % n];
        const cid = mode === 'wrong' && nx.right.trim().toLowerCase() !== p.right.trim().toLowerCase() ? nx.id : p.id;
        const chip = page.locator(`${F} .mt-pool [data-ix-right="${cid}"]`);
        if (how === 'drag' || how === 'touch') await drag(page, how, chip, slot);
        else if (how === 'keys') {
          await chip.focus();
          await page.keyboard.press('Enter');
          await slot.focus();
          await page.keyboard.press('Enter');
        } else {
          await press(chip);
          await press(slot);
        }
      }
      return;
    }
    case 'ordering': {
      const want = (bad(0) ? [...q.items.slice(1), q.items[0]] : q.items).map(i => i.id); // falsch: um eins verschoben, kein Teil an seinem Platz
      if (await page.locator(`${F} .sb`).count()) {
        if (await page.locator(`${F} .sb-line [data-ix-item]`).count()) return; // behalten
        for (const id of want) {
          const chip = page.locator(`${F} .sb-pool [data-ix-item="${id}"]`);
          // Antipp-Folge langer Sätze (Handy, Build 11): mit dem Finger am Griff ⠿ ziehen
          const grip = chip.locator('.ord-grip');
          if (how === 'drag' || how === 'touch') await drag(page, how, (await grip.count()) ? grip : chip, page.locator(`${F} .sb-line`), [0.97, 0.85]);
          else await press(chip);
        }
        return;
      }
      if (await page.locator(`${F} .ord-text:disabled`).count()) return;
      for (let i = 0; i < want.length; i++) {
        const cur = await page.$$eval(`${F} [data-ix-item]`, l => l.map(e => e.dataset.ixItem));
        if (cur[i] === want[i]) continue;
        if (how === 'drag' || how === 'touch')
          await drag(page, how, page.locator(`${F} [data-ix-item="${want[i]}"] .ord-grip`), page.locator(`${F} [data-ix-item="${cur[i]}"]`), [0.5, 0.2]);
        else {
          await press(page.locator(`${F} [data-ix-item="${cur[i]}"] .ord-text`));
          await press(page.locator(`${F} [data-ix-item="${want[i]}"] .ord-text`));
        }
      }
      if (!(await page.evaluate(id => lessonProgress().answers[id], q.id))) {
        // Anzeige stimmt schon: einmal hin- und zurückschieben speichert die Reihenfolge
        await press(page.locator(`${F} [data-ix-item="${want[0]}"] [data-ix-step="1"]`));
        await press(page.locator(`${F} [data-ix-item="${want[0]}"] [data-ix-step="-1"]`));
      }
      return;
    }
    case 'gap_fill':
    case 'note_fill':
    case 'error_correction':
    case 'table_fill':
    case 'sentence_completion': {
      const list = units(q);
      const bank = await page.locator(`${F} .wb-chip`).count();
      for (let i = 0; i < list.length; i++) {
        const g = list[i];
        const inp = page.locator(`${F} :is(input,textarea)[data-part="${g.id}"]`); // Build 15 (L15-09): Umformungen als mitwachsendes Textfeld
        if (await inp.isDisabled()) continue;
        const right = q.type === 'sentence_completion' ? g.modelAnswer || g.acceptedAnswers[0] : g.acceptedAnswers[0];
        const v = bad(i) ? (q.type === 'error_correction' ? g.wrong : 'zzqx') : right;
        // Wortkasten: richtige Wörter antippen bzw. ziehen
        const chip = page.locator(`${F} .wb-chip`).filter({ hasText: new RegExp('^\\s*' + right.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$', 'i') });
        if (bank && !bad(i) && (await chip.count())) {
          await write(inp, '');
          if (how === 'drag' || how === 'touch') await drag(page, how, chip.first(), inp);
          else {
            if (how === 'keys') await inp.focus();
            else await press(inp);
            await press(chip.first());
          }
          continue;
        }
        await write(inp, v);
      }
      return;
    }
    case 'gap_choice':
      for (let i = 0; i < q.gaps.length; i++) {
        const g = q.gaps[i];
        const span = `${F} [data-ix-gc][data-part="${g.id}"]`;
        if (await page.locator(`${span} button:disabled`).count()) continue;
        if (await page.locator(`${span} .gc-pick`).count()) await press(page.locator(`${span} .gc-pick`));
        const val = bad(i) ? g.options.find(o => o !== g.answer) : g.answer;
        const k = await page.$$eval(`${span} [data-ix-opt]`, (l, v) => l.findIndex(b => b.dataset.ixOpt === v), val);
        await press(page.locator(`${span} [data-ix-opt]`).nth(k));
      }
      return;
    case 'categorize':
    case 'speaker_match':
      // Sortierstapel (Handy, Build 11): immer das gerade gezeigte Wort; Übersprungenes mit „Weiter“
      if (await page.locator(`${F} .cat-stapel:not(.is-alle)`).count()) {
        const seen = new Set();
        while (seen.size < q.items.length) {
          const row = page.locator(`${F} .cat-row.is-jetzt`);
          if (!(await page.locator(`${F} .cat-stapel:not(.is-alle)`).count()) || !(await row.count())) break;
          const id = await row.getAttribute('data-cat-item');
          if (seen.has(id)) break;
          seen.add(id);
          const i = q.items.findIndex(it => it.id === id), it = q.items[i];
          const cat = mode === 'wrong' ? q.categories.find(c => c.id !== it.category).id : it.category;
          const inp = page.locator(`${F} input[data-part="${it.id}"][value="${cat}"]`);
          if ((mode === 'partial' && i % 2) || (await inp.isDisabled()) || (await inp.isChecked())) await press(page.locator(`${F} [data-cat-schritt="1"]`));
          else await press(page.locator(`${F} label.cat-opt:has(> input[data-part="${it.id}"][value="${cat}"])`));
          await page.waitForTimeout(40);
        }
        return;
      }
      for (let i = 0; i < q.items.length; i++) {
        const it = q.items[i];
        if (mode === 'partial' && i % 2) continue;
        const cat = mode === 'wrong' ? q.categories.find(c => c.id !== it.category).id : it.category;
        const inp = page.locator(`${F} input[data-part="${it.id}"][value="${cat}"]`);
        if ((await inp.isDisabled()) || (await inp.isChecked())) continue;
        await press(how === 'keys' ? inp : page.locator(`${F} label.cat-opt:has(> input[data-part="${it.id}"][value="${cat}"])`));
      }
      return;
    case 'open_answer':
      return write(page.locator(`${F} textarea`), bad(0) ? 'Non lo so.' : q.modelAnswer || 'Una risposta completa.');
    case 'short_answer':
      return write(page.locator(`${F} input[data-listen-answer]`), bad(0) ? 'zzqx' : q.acceptedAnswers[0]);
  }
  throw new Error('Typ ohne Bedienung: ' + q.type);
}
/* erwartete Punkte nach mode */
function expected(x, mode) {
  let got = 0, max = 0;
  for (const q of x.questions) {
    const u = units(q);
    max += u.length;
    if (mode === 'right') got += u.length;
    else if (mode === 'partial') got += MULTI(q) ? Math.ceil(u.length / 2) : u.length;
  }
  return [got, max];
}
const fmt = (got, max) => (max ? `${got} von ${max}` : '✓ abgegeben');
const score = page => page.evaluate(() => [...document.querySelectorAll('.result-score > *')].map(e => e.textContent.trim()).join(' '));
// „Neue Runde“: Die Rückfrage wird asynchron bestätigt (dialog „close“) – erst weiter, wenn die Antworten geleert sind,
// sonst leert sie mitten im Ausfüllen (zeitabhängig, Build 12 beim Prüfen gefunden).
const neueRunde = async page => {
  await page.click('[data-portal="reset-listening"]');
  await page.waitForFunction(() => !Object.values(lessonProgress().answers).filter(Boolean).length && !lessonProgress().checked, null, { timeout: 5000 });
};
const submit = async (page, how) => {
  const b = page.locator('#listening-form [type=submit]');
  if (how === 'keys') {
    await b.focus();
    await page.keyboard.press('Enter');
  } else if (how === 'tap' || how === 'touch') await b.tap();
  else await b.click();
  await page.waitForSelector('.result-banner');
};

(async () => {
  const server = await serve();
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const problems = [];
  async function fresh({ guest, ...opts } = {}) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'de-DE', reducedMotion: 'reduce', ...opts });
    await ctx.route(/youtube|ytimg|supabase\.co/, r => r.abort());
    if (!guest) await ctx.addInitScript(() => (window.DAJE_E2E = true));
    await ctx.addInitScript(IN_PAGE);
    const page = await ctx.newPage();
    await page.addInitScript(FRAGE_JA);
    page.on('dialog', d => d.accept());
    page.on('pageerror', e => problems.push('Seitenfehler: ' + e.message));
    page.on('console', m => {
      if (m.type() === 'error' && !/youtube|ytimg|net::ERR|supabase/.test(m.text())) problems.push('Konsole: ' + m.text());
    });
    return { ctx, page };
  }

  /* ---------- 1. Alle Pakete (OHNE_ALLE=1 überspringt den Durchlauf) ---------- */
  const NUR = (process.env.NUR || '').split(',').map(s => s.trim()).filter(Boolean);
  if ((!process.env.OHNE_ALLE || NUR.length) && !process.env.NUR_BEREICHE) {
    const { ctx, page } = await fresh();
    await page.goto(base, { waitUntil: 'networkidle' });
    // Beispielpakete der Redaktion (enthalten note_fill und true_false_ng) als Vorschau dazunehmen
    await page.evaluate(async () => {
      for (const f of ['listening-all-task-types', 'listening-weitere-aufgabentypen', 'listening-example', 'listening-with-vocabulary']) {
        const v = TheisContent.validatePackage(await (await fetch('examples/' + f + '.json')).json());
        if (!v.ok) throw new Error(f + ': ' + v.errors.join('; '));
        editorState.items.push({ payload: v.value, status: 'draft', updatedAt: new Date().toISOString() });
      }
      setFocusMode(false);
    });
    let ids = await page.evaluate(() => [
      ...contentList('listening').map(x => [x.id, false]),
      ...contentList('grammar').map(x => [x.id, false]),
      ...editorState.items.filter(i => i.payload?.questions).map(i => [i.payload.id, true])
    ]);
    if (NUR.length) {
      const fehlt = NUR.filter(id => !ids.some(([x]) => x === id));
      assert.deepEqual(fehlt, [], 'NUR: unbekannte Pakete ' + fehlt.join(', '));
      ids = ids.filter(([id]) => NUR.includes(id));
    }
    const typeCount = {};
    await step(`Alle ${ids.length} Pakete: jede Aufgabe bedienbar, Musterlösung volle Punktzahl, Falsches 0 Punkte`, async () => {
      const bad = [];
      for (let k = 0; k < ids.length; k += 40) {
        const r = await page.evaluate(batch => {
          const out = [];
          for (const [id, preview] of batch) {
            try {
              openListening(id, preview);
              const x = currentLesson();
              const types = x.questions.map(q => q.type);
              // jede Aufgabe: mindestens ein bedienbares Eingabeelement, alle mit Tastatur erreichbar
              for (const q of x.questions) {
                const fs = document.getElementById('q-' + q.id);
                const ctl = [...(fs?.querySelectorAll('.q-options input, .q-options textarea, .q-options button, .q-options [role=button]') || [])];
                if (!ctl.length) out.push(id + ' ' + q.id + ' (' + q.type + '): kein Eingabeelement');
                else if (ctl.some(c => c.disabled || c.tabIndex < 0)) out.push(id + ' ' + q.id + ': Element gesperrt oder nicht per Tab erreichbar');
                else if (ctl.some(c => !(c.matches('input[type=radio],input[type=checkbox]') ? c.closest('label') : c)?.checkVisibility())) out.push(id + ' ' + q.id + ' (' + q.type + '): Eingabeelement unsichtbar');
              }
              // 'model': Satzergänzung mit der angezeigten Musterlösung (nur wo es sie gibt)
              for (const mode of ['right', 'wrong', ...(types.includes('sentence_completion') ? ['model'] : [])]) {
                const s = lessonProgress();
                s.answers = {};
                s.checked = false;
                // Build 16: Ergebnis des vorigen Durchgangs löschen – sonst zählt, wenn nichts gespeichert wird (leere Schreibaufgabe
                // mit Umfang neben Ordnen/Zuordnen: Hinweis „zu kurz“), das alte Ergebnis der Musterlösung als „Punkte für falsche Eingaben“
                delete s.lastResult;
                delete s.openResult;
                renderListening(preview);
                for (const q of x.questions) __solve(q, mode);
                const c = __check();
                const unfertig = mode === 'wrong' && !lessonProgress().lastResult; // nichts gespeichert = 0 Punkte
                if (x.questions.some(q => q.type !== 'open_answer') && !c.total && !unfertig) out.push(id + ': keine Punkte vergeben');
                if (mode !== 'wrong') {
                  if (c.correct !== c.total) {
                    const lost = x.questions.filter(q => q.type !== 'open_answer' && !TheisContent.assessAnswer(q, lessonProgress().answers[q.id])).map(q => q.id + ' (' + q.type + ') gespeichert: ' + String(lessonProgress().answers[q.id]).slice(0, 160));
                    out.push(id + ' [' + mode + ']: ' + c.correct + ' von ' + c.total + ' · ' + lost.join(' | '));
                  } else if (c.wrongMarks.length) out.push(id + ' [' + mode + ']: volle Punktzahl, aber rot markiert in ' + [...new Set(c.wrongMarks)].join(', '));
                } else if (c.correct) {
                  const got = x.questions.filter(q => TheisContent.scoreAnswer(q, lessonProgress().answers[q.id]).got).map(q => q.id + ' (' + q.type + ')');
                  out.push(id + ' [falsch]: ' + c.correct + ' Punkte für falsche Eingaben · ' + got.join(', '));
                }
              }
              // Lernprofil klein halten (sonst wird jede Eingabe mit allen bisherigen Paketen gespeichert)
              delete portalProfile().listening[id];
              portalProfile().history = [];
              out.push({ types });
            } catch (e) {
              out.push(id + ': ' + e.message);
            }
          }
          return out;
        }, ids.slice(k, k + 40));
        for (const v of r) {
          if (typeof v === 'string') bad.push(v);
          else v.types.forEach(t => (typeCount[t] = (typeCount[t] || 0) + 1));
        }
      }
      console.log('     Aufgaben je Typ: ' + JSON.stringify(typeCount));
      assert.deepEqual(bad, [], bad.length + ' Probleme:\n' + bad.slice(0, 60).join('\n'));
    });
    await ctx.close();
  }


  if (!process.env.NUR_BEREICHE) {
    const { ctx, page } = await fresh();
    await page.goto(base, { waitUntil: 'networkidle' });
    await page.evaluate(async () => {
      const v = TheisContent.validatePackage(await (await fetch('examples/listening-weitere-aufgabentypen.json')).json());
      editorState.items.push({ payload: v.value, status: 'draft', updatedAt: new Date().toISOString() });
    });
    // Je Typ zwei Pakete: bevorzugt mit mehreren Einheiten (für Teilpunkte); Hör- und Grammatikpakete gemischt.
    const samples = await page.evaluate(() => {
      const all = [...contentList('listening'), ...contentList('grammar')];
      const preview = editorState.items.map(i => i.payload);
      const types = [...new Set([...all, ...preview].flatMap(x => x.questions.map(q => q.type)))].sort();
      const out = {};
      for (const t of types) {
        const has = x => x.questions.some(q => q.type === t);
        const small = x => x.questions.length <= 8;
        const rich = x => x.questions.some(q => q.type === t && ((q.gaps || q.errors || q.pairs || q.items || []).length > 2));
        const pool = all.filter(has);
        const first = pool.find(x => rich(x) && small(x) && x.kind === 'grammar') || pool.find(rich) || pool[0];
        const second = pool.find(x => x !== first && small(x) && x.kind !== first?.kind && (rich(x) || !first)) || pool.find(x => x !== first && small(x)) || pool.find(x => x !== first);
        out[t] = [first, second].filter(Boolean).map(x => [x.id, false]);
        if (out[t].length < 2) out[t].push(...preview.filter(has).map(x => [x.id, true]));
      }
      return out;
    });
    const uniq = new Map();
    for (const [t, l] of Object.entries(samples)) l.forEach(([id, pv], k) => uniq.set(id, { pv, how: uniq.get(id)?.how || (k ? 'keys' : 'click'), types: [...(uniq.get(id)?.types || []), t] }));
    console.log('     Stichprobe: ' + Object.entries(samples).map(([t, l]) => t + ' → ' + l.map(x => x[0]).join(', ')).join(' · '));
    // Redaktionsentwurf (nur im Speicher) nach jedem Neuladen wieder einsetzen
    const ensure = () =>
      page.evaluate(async () => {
        if (editorState.items.some(i => i.payload?.id === 'it-demo-weitere-typen')) return;
        const v = TheisContent.validatePackage(await (await fetch('examples/listening-weitere-aufgabentypen.json')).json());
        editorState.items.push({ payload: v.value, status: 'draft', updatedAt: new Date().toISOString() });
      });
    const lesson = async (id, pv) => (await ensure(), page.evaluate(([id, pv]) => findTask(id) || editorState.items.find(i => i.payload.id === id).payload, [id, pv]));
    const open = async (id, pv) => {
      await ensure();
      await page.evaluate(([id, pv]) => {
        setFocusMode(false);
        openListening(id, pv);
        const s = lessonProgress();
        s.answers = {};
        s.checked = false;
        renderListening(pv);
      }, [id, pv]);
    };
    const DRAGGY = q => q.type === 'matching' || q.type === 'ordering' || (q.type === 'gap_fill' && q.wordBank);

    for (const [id, { pv, how, types }] of uniq) {
      const x = await lesson(id, pv);
      const ways = [how];
      if (x.questions.some(DRAGGY)) ways.push('drag');
      await step(`${id} (${types.join(', ')}): ${ways.join(' + ')} → volle Punktzahl; falsch; Teilpunkte; nur die falschen; neue Runde${pv ? '' : '; Neuladen'}`, async () => {
        const [, max] = expected(x, 'right');
        for (const w of ways) {
          await open(id, pv);
          for (const q of x.questions) await solveReal(page, q, w, 'right');
          // Zähler in Teilantworten (Lücken, Paare …): alle gefüllt = n / n
          assert.match(await page.textContent('#listen-answer-count'), /^(\d+) \/ \1 beantwortet$/, w + ': nicht alle beantwortet');
          await submit(page, w);
          assert.equal(await score(page), fmt(max, max), w + ': volle Punktzahl');
          assert.equal(await page.locator('#listening-form .is-wrong, .listen-feedback.wrong, .listen-feedback.partial').count(), 0, w + ': rot markiert');
        }
        // Neue Runde: leert die Antworten, Ergebnis verschwindet
        await neueRunde(page);
        // Build 24 (S23-18): vor der ersten Antwort steht bei mehreren Aufgaben mit Teilantworten die Zahl der Aufgaben
        assert.match(await page.textContent('#listen-answer-count'), /^(0 \/ \d+ beantwortet|\d+ Aufgaben)$/);
        assert.equal(await page.locator('.result-banner').count(), 0);
        assert.equal(await page.evaluate(() => Object.values(lessonProgress().answers).filter(Boolean).length), 0);
        // Alles falsch
        for (const q of x.questions) await solveReal(page, q, 'click', 'wrong');
        await submit(page, 'click');
        assert.equal(await score(page), fmt(0, max), 'falsch: 0 Punkte');
        for (const q of x.questions.filter(q => q.type !== 'open_answer'))
          assert.equal(await page.locator(`#q-${q.id} .listen-feedback.wrong`).count(), 1, q.id + ': nicht als falsch markiert');
        // Teilweise richtig → Teilpunkte, dann nur die falschen noch einmal
        const [pgot] = expected(x, 'partial');
        await neueRunde(page);
        for (const q of x.questions) await solveReal(page, q, 'click', 'partial');
        await submit(page, 'click');
        assert.equal(await score(page), fmt(pgot, max), 'Teilpunkte');
        for (const q of x.questions.filter(q => MULTI(q) && units(q).length > 1)) {
          const fb = page.locator(`#q-${q.id} .listen-feedback`);
          assert.match(await fb.getAttribute('class'), /partial/, q.id + ': nicht „teilweise“');
          assert.equal((await fb.locator('.fb-score').textContent()).trim(), `${Math.ceil(units(q).length / 2)} / ${units(q).length}`);
        }
        if (pgot < max) {
          await page.click('.result-banner [data-portal="retry-wrong"]');
          assert.equal(await page.locator('.result-banner').count(), 0);
          for (const q of x.questions) await solveReal(page, q, 'click', 'right');
          await submit(page, 'click');
          assert.equal(await score(page), fmt(max, max), 'nach „nur die falschen“');
        }
        // Neuladen mitten in der Übung: Antworten bleiben erhalten und ergeben die volle Punktzahl
        if (!pv) {
          await neueRunde(page);
          for (const q of x.questions) await solveReal(page, q, 'click', 'right');
          await page.reload({ waitUntil: 'networkidle' });
          assert.equal(await page.evaluate(() => openedListening), id, 'nach Neuladen andere Seite');
          assert.match(await page.textContent('#listen-answer-count'), /^(\d+) \/ \1 beantwortet$/, 'Antworten nach Neuladen weg');
          await submit(page, 'click');
          assert.equal(await score(page), fmt(max, max), 'nach Neuladen');
        }
      });
    }
    await step('Tastatur: Karte aus dem Feld zurücknehmen, Satzbaukasten mit Enter weiterbauen, Fokus bleibt', async () => {
      const act = () => page.evaluate(() => { const a = document.activeElement; return a.dataset.ixItem || a.dataset.ixSlot || a.dataset.ixRight || a.className; });
      const mid = await page.evaluate(() => contentList('grammar').find(x => x.questions[0].type === 'matching').id);
      await open(mid, false);
      const q = await page.evaluate(() => currentLesson().questions[0]);
      const F = `#q-${q.id}`, p = q.pairs[0];
      await page.focus(`${F} .mt-pool [data-ix-right="${p.id}"]`);
      await page.keyboard.press('Enter');
      await page.focus(`${F} [data-ix-slot="${p.id}"]`);
      await page.keyboard.press('Enter');
      assert.equal(await page.locator(`${F} [data-ix-slot="${p.id}"] [data-ix-right]`).count(), 1, 'Karte nicht im Feld');
      await page.keyboard.press('Tab'); // auf die Karte im Feld
      await page.keyboard.press('Enter');
      assert.equal(await page.locator(`${F} [data-ix-slot="${p.id}"] [data-ix-right]`).count(), 0, 'Enter auf der Karte im Feld nimmt sie nicht zurück');
      assert.equal(await act(), p.id, 'Fokus nicht beim Feld');
      // Nach „Nur die falschen noch einmal“: behaltenes richtiges Paar lässt sich auch per Tastatur nicht überschreiben
      await page.focus(`${F} .mt-pool [data-ix-right="${p.id}"]`);
      await page.keyboard.press('Enter');
      await page.focus(`${F} [data-ix-slot="${p.id}"]`);
      await page.keyboard.press('Enter');
      // Build 12 (S12-02): unter der Hälfte ausgefüllt ist „noch nicht fertig“ → übrige Felder vertauscht (falsch) belegen
      await page.evaluate(([qid, first]) => {
        const s = lessonProgress(), q = currentLesson().questions.find(z => z.id === qid);
        const v = JSON.parse(s.answers[qid] || '{}'), rest = q.pairs.filter(z => z.id !== first);
        rest.forEach((z, i) => (v[z.id] = rest[(i + 1) % rest.length].id));
        s.answers[qid] = JSON.stringify(v);
        renderListening();
      }, [q.id, p.id]);
      await submit(page, 'click');
      await page.click('.result-banner [data-portal="retry-wrong"]');
      const other = q.pairs.find(z => z.right !== p.right).id;
      await page.focus(`${F} .mt-pool [data-ix-right="${other}"]`);
      await page.keyboard.press('Enter');
      await page.focus(`${F} [data-ix-slot="${p.id}"]`);
      await page.keyboard.press('Enter');
      assert.equal(JSON.parse(await page.evaluate(id => lessonProgress().answers[id], q.id))[p.id], p.id, 'behaltenes Paar überschrieben');
      // Satzbaukasten: Enter, Enter, Enter baut mit den jeweils nächsten Teilen weiter
      const sid = await page.evaluate(() => contentList('grammar').find(x => x.questions[0].type === 'ordering' && x.questions[0].items.every(i => i.text.length <= 20)).id);
      await open(sid, false);
      const o = await page.evaluate(() => currentLesson().questions[0]);
      await page.focus(`#q-${o.id} .sb-pool [data-ix-item]`);
      for (let i = 0; i < 3; i++) await page.keyboard.press('Enter');
      assert.equal(await page.locator(`#q-${o.id} .sb-line [data-ix-item]`).count(), 3, 'Satzbaukasten per Tastatur');
      assert.match(await act(), /^[a-z0-9-]+$/, 'Fokus verloren');
    });
    await ctx.close();
  }
  if (!process.env.NUR_BEREICHE) {
    // iPhone 13 (Chromium mit Touch-Emulation): „Eine nach der anderen“, Antippen und Ziehen mit dem Finger
    const { defaultBrowserType, ...iphone } = devices['iPhone 13'];
    const { ctx, page } = await fresh({ ...iphone, locale: 'de-DE' });
    await page.goto(base, { waitUntil: 'networkidle' });
    const ids = await page.evaluate(() => {
      const all = [...contentList('listening'), ...contentList('grammar')];
      const pick = (f, n) => all.filter(f).slice(0, n).map(x => x.id);
      const sb = q => q.type === 'ordering' && q.items.every(i => i.text.length <= 30);
      return [
        ...pick(x => x.kind === 'listening' && x.questions.some(q => q.type === 'matching') && x.questions.some(q => q.type === 'ordering'), 1),
        ...pick(x => x.kind === 'grammar' && x.questions.some(q => q.type === 'matching'), 2),
        ...pick(x => x.kind === 'grammar' && x.questions.some(sb), 2),
        ...pick(x => x.questions.some(q => q.type === 'ordering' && !q.items.every(i => i.text.length <= 30)), 2),
        ...pick(x => x.questions.some(q => q.type === 'gap_fill' && q.wordBank), 2),
        ...pick(x => x.kind === 'grammar' && x.questions.length >= 4 && new Set(x.questions.map(q => q.type)).size >= 3, 2)
      ];
    });
    for (const id of [...new Set(ids)]) {
      await step(`iPhone 13 ${id}: eine nach der anderen, Antippen und Ziehen mit dem Finger → volle Punktzahl, kein Querscrollen`, async () => {
        const x = await page.evaluate(id => findTask(id), id);
        await page.goto(base + '?hoeren=' + encodeURIComponent(id), { waitUntil: 'networkidle' });
        await page.evaluate(() => {
          const s = lessonProgress();
          s.answers = {};
          s.checked = false;
          renderListening();
        });
        const focus = x.questions.length > 1;
        if (focus) assert.equal(await page.getAttribute('[data-focus="on"]', 'aria-pressed'), 'true', 'Fokus-Modus am Handy nicht Standard');
        for (let i = 0; i < x.questions.length; i++) {
          const q = x.questions[i];
          if (focus) {
            assert.equal(await page.locator('#listening-form fieldset.q:visible').count(), 1, 'mehr als eine Aufgabe sichtbar');
            assert.ok(await page.locator(`#q-${q.id}`).isVisible(), q.id + ' nicht sichtbar');
          }
          await solveReal(page, q, ['matching', 'ordering'].includes(q.type) || (q.type === 'gap_fill' && q.wordBank) ? 'touch' : 'tap', 'right');
          assert.ok((await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 1, 'Querscrollen bei ' + q.id);
          if (focus && i < x.questions.length - 1) await page.locator('[data-focus="next"]').tap();
        }
        const [, max] = expected(x, 'right');
        await submit(page, 'tap');
        assert.equal(await score(page), fmt(max, max));
      });
    }

    await step('Zurück-Taste: Grammatikthema → Übung → zurück → vor; Antworten bleiben', async () => {
      await page.goto(base + '?seite=grammatik', { waitUntil: 'networkidle' });
      await page.evaluate(() => document.querySelectorAll('details.et').forEach(d => (d.open = true)));
      await page.locator('[data-gr-topic="ecco1-artikel-sg"]').first().tap();
      await page.waitForSelector('.rule-card');
      const id = await page.evaluate(() => contentList('grammar').find(x => x.grammar.topic === 'ecco1-artikel-sg' && x.questions[0].type === 'gap_choice').id);
      await page.locator(`[data-lesson="${id}"]`).first().tap();
      assert.equal(await page.evaluate(() => openedListening), id);
      const q = await page.evaluate(id => findTask(id).questions[0], id);
      await solveReal(page, q, 'tap', 'right');
      await page.locator('.back-link').tap();
      // Build 42 (L41-12): „← Thema“ geht im Verlauf wirklich zurück (alte Stelle); zur Übung führt dann „Vor“
      await page.waitForFunction(() => view === 'grammatik');
      await page.goForward();
      assert.equal(await page.evaluate(() => view + ':' + openedListening), 'hoeruebung:' + id);
      await page.goBack();
      assert.equal(await page.evaluate(() => view), 'grammatik');
      await page.goForward();
      assert.equal(await page.evaluate(() => openedListening), id);
      await submit(page, 'tap');
      const n = q.gaps.length;
      assert.equal(await score(page), `${n} von ${n}`);
    });
    await ctx.close();
  }

  /* ---------- Build 11: Zuordnen je Bildschirm (Blatt, Streifen, Stapel, Körbe, Antipp-Folge) ---------- */
  if (!process.env.NUR_BEREICHE) {
    const pick = page =>
      page.evaluate(() => {
        const g = contentList('grammar');
        const one = f => g.find(x => x.questions.length === 1 && f(x.questions[0]))?.id;
        const kurz = q => [...q.pairs.flatMap(p => [p.left, p.right]), ...(q.distractors || [])].every(t => plainRich(t).length <= 28);
        return {
          mtLang: one(q => q.type === 'matching' && q.pairs.length >= 6 && !kurz(q)),
          mtKurz: one(q => q.type === 'matching' && q.pairs.length >= 6 && kurz(q)),
          bank: one(q => q.type === 'gap_fill' && q.wordBank && q.gaps.length >= 4),
          cat: one(q => q.type === 'categorize' && q.items.length >= 6 && q.categories.length === 2),
          ord: one(q => q.type === 'ordering' && !q.items.every(i => i.text.length <= 30))
        };
      });
    const oeffne = async (page, id) => {
      const url = base + '?hoeren=' + encodeURIComponent(id);
      // Build 29 (wackelnder Schritt „kurze Paare“, etwa jeder vierte Lauf „0 !== 1“): Ein eben geschlossenes Fenster (hier das
      // Kartenblatt des Schritts davor, per Esc) nimmt seinen Verlaufseintrag per history.back() zurück (verlauf.js, setTimeout 0).
      // Kam page.goto dazwischen, lief die Seite danach auf die vorige Übung zurück – #q-… fehlte. Erst navigieren, wenn kein
      // Fenster mehr offen und der Fenster-Eintrag aus dem Verlauf genommen ist (nachgestellt: scratchpad b29-darstellung/race.cjs).
      await page.waitForFunction(() => !document.querySelector('dialog[open]') && !(history.state && history.state.d), null, { timeout: 5000 });
      await page.goto(url, { waitUntil: 'networkidle' }).catch(async e => {
        if (!/ERR_ABORTED/.test(e.message)) throw e;
        await page.waitForTimeout(300); // die Seite hat sich selbst neu geladen: noch einmal
        await page.goto(url, { waitUntil: 'networkidle' });
      });
      await page.evaluate(() => {
        const s = lessonProgress();
        s.answers = {};
        s.checked = false;
        renderListening();
      });
      await page.waitForTimeout(120);
      // dieselbe Übung, die angefordert wurde (kein späteres Zurückspringen)
      await page.waitForFunction(id => new URLSearchParams(location.search).get('hoeren') === id && !!document.querySelector('#listening-form fieldset.q'), id, { timeout: 5000 });
      return page.evaluate(id => findTask(id), id);
    };
    const voll = async (page, x, how = 'tap') => {
      const [, max] = expected(x, 'right');
      await submit(page, how);
      assert.equal(await score(page), fmt(max, max));
    };
    const bis = async (loc, n, msg) => {
      for (let i = 0; i < 60 && (await loc.count()) !== n; i++) await page0(loc).waitForTimeout(50);
      assert.equal(await loc.count(), n, msg);
    };
    const page0 = loc => loc.page();
    const box = (page, sel) => page.locator(sel).first().evaluate(e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom, pos: getComputedStyle(e).position }; });

    { // iPhone 16 Pro hochkant
      const { ctx, page } = await fresh({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, serviceWorkers: 'block' });
      await page.goto(base, { waitUntil: 'networkidle' });
      const ids = await pick(page);
      await step('393×852 Zuordnen (lange Paare): Feld antippen → Blatt mit den freien Karten, weiter zum nächsten Feld, kein Scrollweg; Esc schließt', async () => {
        const x = await oeffne(page, ids.mtLang), q = x.questions[0], F = `#q-${q.id}`;
        assert.equal(await page.locator(`${F} .mt.is-streifen`).count(), 1, 'kein Kartenstreifen');
        assert.equal((await box(page, `${F} .mt-pool`)).pos, 'sticky', 'Streifen läuft nicht mit');
        assert.ok(await page.locator(`${F} .ix-hint-schmal`).isVisible(), 'Hinweis fürs Handy fehlt');
        await page.locator(`${F} [data-ix-slot]`).first().tap();
        const sheet = page.locator('dialog.ix-blatt[open]');
        await sheet.waitFor();
        assert.equal(await sheet.locator('.blatt-karte').count(), await page.locator(`${F} .mt-pool [data-ix-right]`).count(), 'Blatt zeigt nicht die freien Karten');
        for (let k = 0; k < q.pairs.length; k++) {
          const target = await page.locator(`${F} .mt-slot.is-target`).getAttribute('data-ix-slot');
          // Ziel bleibt über dem Blatt sichtbar: Antippen ohne Scrollen
          const row = await page.locator(`${F} .mt-slot.is-target`).evaluate(e => e.closest('.mt-row').getBoundingClientRect().bottom);
          await page.waitForTimeout(30);
          const top = await sheet.evaluate(d => d.getBoundingClientRect().top);
          assert.ok(row <= top + 1, `Feld ${k + 1} liegt unter dem Blatt (${Math.round(row)} > ${Math.round(top)})`);
          await sheet.locator(`[data-blatt-karte="${target}"]`).tap();
          await page.waitForTimeout(40);
        }
        assert.equal(await page.locator('dialog.ix-blatt[open]').count(), 0, 'Blatt bleibt nach der letzten Karte offen');
        await voll(page, x);
        // Esc schließt, Fokus zurück
        await neueRunde(page);
        await page.locator(`${F} [data-ix-slot]`).nth(1).focus();
        await page.keyboard.press('Enter');
        await sheet.waitFor();
        assert.equal(await page.evaluate(() => document.activeElement.className), 'blatt-karte', 'mit der Tastatur geöffnet: Fokus nicht auf der ersten Karte');
        await page.keyboard.press('Enter');
        assert.equal(await page.locator(`${F} [data-ix-slot]`).nth(1).locator('[data-ix-right]').count(), 1, 'Enter setzt die Karte nicht ein');
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('dialog.ix-blatt[open]').count(), 0, 'Esc schließt nicht');
        assert.ok(await page.evaluate(() => !!document.activeElement.closest('[data-ix-slot]')), 'Fokus nicht zurück beim Feld');
      });
      await step('393×852 Zuordnen (kurze Paare): Felder und Karten nebeneinander, Antippen und Ziehen', async () => {
        const x = await oeffne(page, ids.mtKurz), q = x.questions[0], F = `#q-${q.id}`;
        assert.equal(await page.locator(`${F} .mt.is-seite`).count(), 1);
        const rows = await box(page, `${F} .mt-rows`), pool = await box(page, `${F} .mt-pool`);
        assert.ok(pool.x >= rows.r - 1 && pool.y < rows.b, 'Karten nicht neben den Feldern');
        await solveReal(page, q, 'tap', 'right');
        await voll(page, x);
        await neueRunde(page);
        await solveReal(page, q, 'touch', 'right');
        await voll(page, x);
      });
      await step('393×852 Wortkasten: Streifen oben, Lücke antippen → Blatt (ohne Tastatur), „Selbst schreiben“', async () => {
        const x = await oeffne(page, ids.bank), q = x.questions[0], F = `#q-${q.id}`;
        assert.equal(await page.locator(`${F} .word-bank.is-streifen`).count(), 1);
        assert.equal(await page.locator(`${F} input.gap`).first().getAttribute('inputmode'), 'none', 'Tastatur würde aufgehen');
        await page.locator(`${F} input.gap`).first().tap();
        const sheet = page.locator('dialog.ix-blatt.blatt-woerter[open]');
        await sheet.waitFor();
        for (let k = 0; k < q.gaps.length; k++) {
          const part = await page.locator(`${F} input.gap.is-target`).getAttribute('data-part');
          const want = q.gaps.find(g => g.id === part).acceptedAnswers[0].toLocaleLowerCase();
          const b = sheet.locator('[data-blatt-wort]').filter({ hasText: new RegExp('^' + want.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i') }).first();
          await b.tap();
          await page.waitForTimeout(30);
          if (!(await sheet.count())) break;
        }
        assert.equal(await page.locator('dialog.ix-blatt[open]').count(), 0);
        await voll(page, x);
        await neueRunde(page);
        await page.locator(`${F} input.gap`).nth(1).tap();
        await sheet.locator('[data-blatt-selbst]').tap();
        assert.equal(await page.locator('dialog.ix-blatt[open]').count(), 0);
        assert.equal(await page.locator(`${F} input.gap`).nth(1).getAttribute('inputmode'), null, 'Tippen nicht freigeschaltet');
        assert.equal(await page.evaluate(() => document.activeElement.dataset.part), q.gaps[1].id, 'Lücke nicht fokussiert');
      });
      await step('393×852 Kategorisieren: Sortierstapel (ein Wort, Zurück, Übersicht am Ende)', async () => {
        const x = await oeffne(page, ids.cat), q = x.questions[0], F = `#q-${q.id}`;
        assert.equal(await page.locator(`${F} .cat-row:visible`).count(), 1, 'mehr als ein Wort sichtbar');
        assert.match(await page.textContent(`${F} .cat-zahl`), /^1 \/ \d+$/);
        await page.locator(`${F} .cat-row.is-jetzt label.cat-opt`).first().tap();
        await page.waitForTimeout(60);
        assert.match(await page.textContent(`${F} .cat-zahl`), /^2 \//, 'nicht weiter zum nächsten Wort');
        await page.locator(`${F} [data-cat-schritt="-1"]`).tap();
        assert.match(await page.textContent(`${F} .cat-zahl`), /^1 \//, 'Zurück geht nicht');
        assert.equal(await page.locator(`${F} .cat-row.is-jetzt input:checked`).count(), 1, 'Wahl beim Zurückgehen verloren');
        await neueRunde(page);
        await solveReal(page, q, 'tap', 'right');
        assert.equal(await page.locator(`${F} .cat-stapel.is-alle`).count(), 1, 'keine Übersicht am Ende');
        assert.equal(await page.locator(`${F} .cat-row:visible`).count(), q.items.length);
        await voll(page, x);
      });
      await step('393×852 Ordnen langer Sätze: der Reihe nach antippen (nummeriert), Ziehen am Griff', async () => {
        const x = await oeffne(page, ids.ord), q = x.questions[0], F = `#q-${q.id}`;
        assert.equal(await page.locator(`${F} .sq`).count(), 1, 'keine Antipp-Folge');
        await solveReal(page, q, 'tap', 'right');
        assert.equal(await page.locator(`${F} .sq-line [data-ix-item]`).count(), q.items.length);
        await voll(page, x);
        await neueRunde(page);
        await solveReal(page, q, 'touch', 'right');
        await voll(page, x);
      });
      await ctx.close();
    }
    { // iPad 11″ hochkant
      const { ctx, page } = await fresh({ viewport: { width: 834, height: 1194 }, hasTouch: true, serviceWorkers: 'block' });
      await page.goto(base, { waitUntil: 'networkidle' });
      const ids = await pick(page);
      await step('834×1194 Zuordnen: Felder links, Kartenstapel rechts mitlaufend; Antippen → volle Punktzahl', async () => {
        const x = await oeffne(page, ids.mtLang), q = x.questions[0], F = `#q-${q.id}`;
        assert.equal(await page.locator(`${F} .mt.is-seite`).count(), 1);
        const rows = await box(page, `${F} .mt-rows`), pool = await box(page, `${F} .mt-pool`);
        assert.ok(pool.x >= rows.r - 1 && pool.pos === 'sticky', 'Kartenstapel nicht rechts mitlaufend');
        await page.locator(`${F} .mt-row`).last().scrollIntoViewIfNeeded();
        const p2 = await box(page, `${F} .mt-pool`);
        assert.ok(p2.y >= 0 && p2.y < 852, 'Kartenstapel beim letzten Feld nicht sichtbar');
        await solveReal(page, q, 'tap', 'right');
        await voll(page, x);
      });
      await step('834×1194 Kategorisieren: Körbe je Kategorie, Antippen sortiert ein', async () => {
        const x = await oeffne(page, ids.cat), q = x.questions[0], F = `#q-${q.id}`;
        await bis(page.locator(`${F} .cat-koerbe .cat-korb`), q.categories.length, 'keine Körbe');
        const it = q.items[0];
        await page.locator(`${F} label.cat-opt:has(> input[data-part="${it.id}"][value="${it.category}"])`).tap();
        await page.waitForTimeout(60);
        await bis(page.locator(`${F} [data-cat-korb="${it.category}"] .cat-row[data-cat-item="${it.id}"]`), 1, 'Wort nicht im Korb');
        await solveReal(page, q, 'tap', 'right');
        assert.equal(await page.locator(`${F} .cat-koerbe.is-alle`).count(), 1);
        await voll(page, x);
      });
      await step('834×1194 Wortkasten läuft über dem Text mit, Tippen bleibt normal', async () => {
        const x = await oeffne(page, ids.bank), q = x.questions[0], F = `#q-${q.id}`;
        assert.equal(await page.locator(`${F} .word-bank.is-mit`).count(), 1);
        assert.equal((await box(page, `${F} .word-bank`)).pos, 'sticky');
        assert.equal(await page.locator(`${F} input.gap[inputmode="none"]`).count(), 0);
        await solveReal(page, q, 'tap', 'right');
        await voll(page, x);
      });
      await ctx.close();
    }
    { // Laptop
      const { ctx, page } = await fresh({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
      await page.goto(base, { waitUntil: 'networkidle' });
      const ids = await pick(page);
      await step('1440×900 Kategorisieren: Wort mit der Maus in den Korb ziehen; Tastatur; Zuordnen nebeneinander', async () => {
        const x = await oeffne(page, ids.cat), q = x.questions[0], F = `#q-${q.id}`;
        const it = q.items[1];
        await drag(page, 'drag', page.locator(`${F} .cat-row[data-cat-item="${it.id}"] .cat-text`), page.locator(`${F} [data-cat-korb="${it.category}"]`));
        await page.waitForTimeout(80);
        await bis(page.locator(`${F} [data-cat-korb="${it.category}"] .cat-row[data-cat-item="${it.id}"]`), 1, 'Ziehen in den Korb');
        assert.equal(JSON.parse(await page.evaluate(id => lessonProgress().answers[id], q.id))[it.id], it.category, 'Ziehen nicht gespeichert');
        await solveReal(page, q, 'keys', 'right');
        await voll(page, x, 'keys');
        const y = await oeffne(page, ids.mtLang);
        assert.equal(await page.locator(`#q-${y.questions[0].id} .mt.is-seite`).count(), 1);
        await solveReal(page, y.questions[0], 'drag', 'right');
        await voll(page, y, 'click');
      });
      await ctx.close();
    }
  }

  /* ---------- 3. Weitere Bereiche ---------- */
  {
    const { ctx, page } = await fresh();
    await page.goto(base, { waitUntil: 'networkidle' });

    /* Wortschatz-Runde bis zum Ergebnis; wrongFirst: erste Antwort falsch (für „Schwierige Wörter noch einmal“). */
    async function vocabRound(mode, wrongFirst) {
      for (let k = 0; k < 200; k++) {
        if (await page.locator('.round-result').count()) return (await page.getAttribute('.round-result', 'data-erg')).replace(/^(\d+)\/(\d+)$/, '$1 / $2'); // Build 8: erste Versuche (Medaille nur bei schon geübten Wörtern)
        if (mode === 'match') {
          const m = await page.evaluate(() => ({ ids: session.match.words.map(w => w.id), solved: session.match.solved }));
          if (m.solved.length === m.ids.length) {
            await page.click('[data-extra="match-next"]');
            continue;
          }
          const id = m.ids.find(i => !m.solved.includes(i));
          if (wrongFirst && k === 0) {
            const other = m.ids.find(i => i !== id);
            await page.click(`[data-match-side="left"][data-match-id="${id}"]`);
            await page.click(`[data-match-side="right"][data-match-id="${other}"]`);
            assert.match(await page.textContent('main'), /passen noch nicht/);
          }
          await page.click(`[data-match-side="left"][data-match-id="${id}"]`);
          await page.click(`[data-match-side="right"][data-match-id="${id}"]`);
          continue;
        }
        if (mode === 'cards') {
          await page.click('.session-actions [data-action="flip"]');
          await page.click(`[data-rate="${wrongFirst && k === 0 ? 'no' : 'yes'}"]`);
          continue;
        }
        const w = await page.evaluate(() => {
          const w = session.words[session.index];
          return { target: w.target, de: w.translations[0], rev: !(session.mode === 'photo' || session.mode === 'definition' || config.direction === 'de-it') };
        });
        await page.fill('#answer', wrongFirst && k === 0 ? 'zzqx' : w.rev ? w.de : w.target);
        await page.press('#answer', 'Enter');
        const fb = await page.getAttribute('.feedback', 'class');
        assert.match(fb, wrongFirst && k === 0 ? /bad/ : /good/, `${mode}: „${w.rev ? w.de : w.target}“ nicht als richtig erkannt (${await page.textContent('.feedback')})`);
        await page.click('[data-action="next"]');
      }
      throw new Error('Runde endet nicht');
    }
    await step('Wortschatz: Buch wählen, alle Abschnitte, Karten · Schreiben (beide Richtungen) · Zuordnen · Erklärungen, Rundenergebnis, Wiederholung', async () => {
      await page.goto(base + '?seite=vokabeln', { waitUntil: 'networkidle' });
      const books = await page.locator('.ws-cover').count();
      assert.ok(books >= 1, 'keine Bücher');
      for (let b = 0; b < Math.min(books, 3); b++) {
        await page.goto(base + '?seite=vokabeln', { waitUntil: 'networkidle' });
        await page.locator('.ws-cover').nth(b).click();
        if (await page.locator('[data-ws="multi-on"]').count()) await page.click('[data-ws="multi-on"]'); // Build 9: Mehrfachauswahl eingeklappt
        await page.click('[data-ws="all"]');
        for (const [mode, dir] of [['cards', 'de-it'], ['write', 'de-it'], ['write', 'it-de'], ['match', 'de-it'], ['definition', 'de-it']]) {
          await page.click('[data-ws="train"]');
          await page.selectOption('#ws-direction', dir);
          const n = await page.evaluate(() => Math.min(config.count, 99));
          await page.click(`[data-ws="go"][data-training-mode="${mode}"]`);
          if (!(await page.evaluate(() => !!session))) {
            assert.equal(mode, 'definition', mode + ': Runde startet nicht');
            continue; // Buch ohne Erklärungen
          }
          const total = await page.evaluate(() => session.words.length);
          assert.ok(total >= 1 && total <= n);
          const res = await vocabRound(mode, true);
          assert.equal(res, `${total - 1} / ${total}`, `${mode} ${dir}: Ergebnis`);
          // Schwierige Wörter noch einmal: genau das eine verfehlte Wort
          await page.click('[data-action="retry"]');
          assert.equal(await page.evaluate(() => session.words.length), 1, 'Wiederholung mit dem verfehlten Wort');
          assert.equal(await vocabRound(mode, false), '1 / 1');
          await page.goBack();
          if (!(await page.locator('[data-ws="train"]').count())) {
            await page.goto(base + '?seite=vokabeln', { waitUntil: 'networkidle' });
            await page.locator('.ws-cover').nth(b).click();
            if (await page.locator('[data-ws="multi-on"]').count()) await page.click('[data-ws="multi-on"]');
            await page.click('[data-ws="all"]');
          }
        }
      }
    });

    await step('Wortschatz: jedes Wort jeder Liste wird mit der Lösung als richtig erkannt (beide Richtungen)', async () => {
      const bad = await page.evaluate(() => {
        const out = [];
        const lists = contentList('vocabulary').map(x => x.entries.map(w => ({ ...w, id: x.id + '-' + w.id, language: x.language, label: x.id })));
        lists.push(WORDS);
        for (const list of lists)
          for (const w of list) {
            if (TheisGrading.compare(w, w.target, false, list.filter(o => o !== w && o.translations?.[0] === w.translations?.[0])).status !== 'correct') out.push((w.label || '') + ' ' + w.target + ' (de→it)');
            if (TheisGrading.compare(w, w.translations[0], true, []).status !== 'correct') out.push((w.label || '') + ' ' + w.translations[0] + ' (it→de)');
          }
        return out;
      });
      assert.deepEqual(bad, [], bad.slice(0, 30).join('\n'));
    });

    await step('Verben: alle Lernjahre, Tabelle (alle Zeiten), Blitzrunde, Im Satz, Welche Form?, Hilfsverb → volle Punktzahl', async () => {
      await page.goto(base + '?seite=verben', { waitUntil: 'networkidle' });
      for (const band of [1, 2, 3]) {
        await page.click(`[data-vb="band"][data-v="${band}"]`);
        // Tabelle: jede Zeit (im dritten Lernjahr sind alle dabei) für das erste Verb
        await page.click('[data-vb="mode"][data-v="table"]');
        const tenses = band < 3 ? [] : await page.$$eval('[data-vb="tense"]', l => l.map(b => b.dataset.v).filter(v => v !== 'mix'));
        for (const t of tenses) {
          await page.click(`[data-vb="tense"][data-v="${t}"]`);
          const forms = await page.evaluate(() => vbCurrent().tenses[VB_STATE.tense].map(f => f[0]));
          for (let i = 0; i < forms.length; i++) await page.fill(`[data-vb-in="${i}"]`, forms[i]);
          await page.press(`[data-vb-in="${forms.length - 1}"]`, 'Enter');
          assert.match(await page.textContent('.vb-score'), new RegExp(`^${forms.length} von ${forms.length}`), `Tabelle ${band} ${t}`);
          await page.click('[data-vb="next"]');
        }
        for (const mode of ['quiz', 'sent', 'choice', 'aux']) {
          await page.click(`[data-vb="mode"][data-v="${mode}"]`);
          if (await page.locator('[data-vb="tense"][data-v="mix"]').count()) await page.click('[data-vb="tense"][data-v="mix"]');
          await page.click('[data-vb="quiz-start"]');
          for (let k = 0; k < 12; k++) {
            const q = await page.evaluate(() => { const q = VB_STATE.quiz; return q.done ? null : { c: q.items[q.i], aux: q.items[q.i].verb.aux }; });
            if (!q) break;
            if (mode === 'choice') await page.locator('[data-vb="pick"]').filter({ hasText: new RegExp('^' + q.c.forms[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }).first().click();
            else {
              if (mode === 'aux') await page.click(`[data-vb="aux-pick"][data-v="${q.aux}"]`);
              await page.fill('#vb-q', q.c.forms[0]);
              await page.press('#vb-q', 'Enter');
            }
            assert.match(await page.getAttribute('.vb-fb', 'class'), /\bok\b/, `${band} ${mode}: ${q.c.verb.inf} ${q.c.forms[0]} → ${await page.textContent('.vb-fb')}`);
            await page.click('[data-vb="quiz-next"]');
          }
          const fin = await page.getAttribute('.vb-quiz .erg-medal', 'aria-label');
          const [, a, b] = fin.match(/(\d+) von (\d+)/);
          assert.equal(a, b, `${band} ${mode}: ${fin}`);
        }
      }
      // Akzenttaste fügt ein, falsche Form wird markiert
      await page.click('[data-vb="mode"][data-v="table"]');
      await page.click('[data-vb="band"][data-v="1"]');
      await page.click('[data-vb="tense"][data-v="pres"]');
      await page.fill('[data-vb-in="0"]', 'sono');
      await page.click('[data-vb-in="1"]');
      await page.click('.vb-key:text-is("è")');
      assert.equal(await page.inputValue('[data-vb-in="1"]'), 'è');
      await page.press('[data-vb-in="1"]', 'Enter');
      await page.click('#vb-form [type=submit]');
      assert.ok(await page.locator('.vb-r.wrong, .vb-r.accent').count(), 'falsche Formen nicht markiert');
    });

    await step('Zahlen, Uhrzeit, Datum: alle Übungen und Stufen → 10 von 10', async () => {
      await page.goto(base + '?seite=zahlen', { waitUntil: 'networkidle' });
      const modes = await page.$$eval('[data-nu="mode"]', l => l.map(b => b.dataset.v));
      assert.ok(modes.length >= 6, 'Übungen: ' + modes);
      for (const mode of modes)
        for (const level of ['leicht', 'mittel', 'schwer']) {
          await page.click(`[data-nu="mode"][data-v="${mode}"]`);
          await page.click(`[data-nu="level"][data-v="${level}"]`);
          await page.click('[data-nu="start"]');
          for (let k = 0; k < 10; k++) {
            const it = await page.evaluate(() => NU_STATE.quiz.items[NU_STATE.quiz.i]);
            if (it.options) await page.click(`.vb-opt[data-v="${it.answers[0].replace(/"/g, '\\"')}"]`);
            else {
              await page.fill('#nu-in', it.answers[0]);
              await page.press('#nu-in', 'Enter');
            }
            assert.match(await page.getAttribute('.vb-fb', 'class'), /\bok\b/, `${mode} ${level}: ${it.q} → ${it.answers[0]}: ${await page.textContent('.vb-fb')}`);
            await page.click('[data-nu="next"]');
          }
          assert.match(await page.getAttribute('.nu-card .erg-medal', 'aria-label'), /10 von 10/, `${mode} ${level}`);
        }
    });

    await step('Neu würfeln: alle Lernjahre, Übungen, Stufen und Zeiten, je mehrere Runden → volle Punktzahl, Falsches 0', async () => {
      await page.goto(base + '?seite=wuerfeln', { waitUntil: 'networkidle' });
      const bad = [];
      for (const band of [1, 2, 3]) {
        await page.evaluate(() => nav('wuerfeln'));
        await page.click(`[data-wf-band="${band}"]`);
        const tenses = await page.$$eval('[data-wf-tense]', l => l.map(b => b.dataset.wfTense));
        const drills = await page.$$eval('[data-wf-go][data-level="leicht"]', l => l.map(b => b.dataset.wfGo));
        for (const tense of tenses.length ? tenses : ['pres'])
          for (const d of drills)
            for (const level of ['leicht', 'mittel', 'schwer']) {
              if (d !== 'verbi' && tense !== (tenses[0] || 'pres')) continue;
              const r = await page.evaluate(([d, level, tense, band]) => {
                WF.band = band;
                WF.tense = tense;
                const out = [];
                for (let roll = 0; roll < 4; roll++) {
                  wfStart(d, level);
                  const x = currentLesson();
                  if (!x || !/^wf-/.test(x.id)) return ['startet nicht'];
                  setFocusMode(false);
                  for (const mode of ['right', 'wrong']) {
                    const s = lessonProgress();
                    s.answers = {};
                    s.checked = false;
                    renderListening();
                    x.questions.forEach(q => __solve(q, mode));
                    const c = __check();
                    if (mode === 'right' && (c.correct !== c.total || c.wrongMarks.length)) out.push(`${c.correct}/${c.total} ${JSON.stringify(x.questions[0]).slice(0, 300)}`);
                    if (mode === 'wrong' && c.correct) out.push(`falsch ergibt ${c.correct} Punkte: ${JSON.stringify(x.questions[0]).slice(0, 300)}`);
                  }
                }
                return out;
              }, [d, level, tense, band]);
              r.forEach(m => bad.push(`${band} ${d} ${level} ${tense}: ${m}`));
            }
      }
      assert.deepEqual(bad, [], bad.slice(0, 20).join('\n'));
      // „Neu würfeln“ im Ergebnis
      await page.goto(base + '?seite=wuerfeln', { waitUntil: 'networkidle' });
      await page.click('[data-wf-go="plurale"][data-level="leicht"]');
      // Build 12 (S12-02): leer prüfen ergibt kein Ergebnis → erst (falsch) ausfüllen
      await page.evaluate(() => { currentLesson().questions.forEach(q => __solve(q, 'wrong')); });
      await page.click('#listening-form [type=submit]');
      await page.click('.result-banner [data-wf-roll]');
      assert.equal(await page.locator('.result-banner').count(), 0);
    });

    await step('Hörübung: fremdes Video ohne Mitschrift; freigegebenes Transkript wird als Hilfe vermerkt, Merkliste, Fortschritt, Verlauf', async () => {
      // Mitschriften fremder Videos werden nicht ausgeliefert und nicht angezeigt (Rechte beim Kanal).
      // Build 24 (L23-03): YouTube-Pakete (Rechte offen) sind für Lernende ausgeblendet; für diese Ansicht wie freigegeben
      await page.addInitScript(() => (window.DAJE_E2E_ALLE_HOEREN = true));
      await page.evaluate(() => (window.DAJE_E2E_ALLE_HOEREN = true));
      const id = await page.evaluate(() => contentList('listening').find(x => x.media.type === 'youtube' && LISTENING_REVIEW_SEEDS.some(s => s.id === x.id)).id);
      await page.goto(base + '?hoeren=' + id, { waitUntil: 'networkidle' });
      await page.evaluate(() => (setFocusMode(false), renderListening()));
      assert.equal(await page.locator('.listen-transcript').count(), 0, 'Mitschrift eines fremden Videos sichtbar');
      assert.equal(await page.locator('.listen-sources .no-transcript').count(), 1, 'Hinweis „Keine Mitschrift“ fehlt');
      // Eigenes Material mit freigegebener Mitschrift (transcriptPublic: true): Öffnen zählt als Hilfe.
      await page.evaluate(i => {
        // Vorlage und Redaktionskopie (editorState) gleich setzen: die Kopie überlagert die Vorlage im Katalog.
        for (const s of [LISTENING_REVIEW_SEEDS.find(x => x.id === i), ...editorState.items.map(x => x.payload).filter(p => p?.id === i)]) {
          s.transcript = 'Eigene Mitschrift für den Test. '.repeat(4);
          s.transcriptPublic = true;
        }
        renderListening();
      }, id);
      await page.click('.listen-transcript summary');
      assert.ok(await page.locator('.transcript-text').isVisible());
      assert.ok((await page.textContent('.transcript-text')).length > 50, 'Transkript leer');
      const x = await page.evaluate(() => currentLesson());
      for (const q of x.questions) await solveReal(page, q, 'click', 'right');
      await submit(page, 'click');
      assert.match(await page.textContent('.result-banner'), /Transkript als Hilfe/);
      // Merkliste
      await page.click('main [data-favorite-id]');
      await page.goto(base + '?seite=sammlung', { waitUntil: 'networkidle' });
      assert.ok(await page.locator(`main [data-lesson="${id}"], main [data-open-listening="${id}"], main :text("${x.title.replace(/"/g, '')}")`).count(), 'nicht in der Merkliste');
      await page.goto(base + '?hoeren=' + id, { waitUntil: 'networkidle' });
      await page.click('main [data-favorite-id]');
      await page.goto(base + '?seite=sammlung', { waitUntil: 'networkidle' });
      assert.match(await page.textContent('main'), /Hier beginnt deine Sammlung|Merkliste/);
      // Fortschritt und Verlauf zeigen die Übung bzw. Zahlen
      for (const s of ['fortschritt', 'verlauf', 'start']) {
        await page.goto(base + (s === 'start' ? '' : '?seite=' + s), { waitUntil: 'networkidle' });
        assert.ok((await page.textContent('main')).trim().length > 50, s + ' leer');
      }
      await page.goto(base + '?seite=verlauf', { waitUntil: 'networkidle' });
      assert.match(await page.textContent('main'), new RegExp(x.title.slice(0, 12).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    });

    await step('Druck: Aufgabenblatt, Lösungen und Kurzschlüssel aller Pakete (vollständig, ohne Lösungen auf dem Aufgabenblatt); Mappe als Dialog', async () => {
      await page.goto(base, { waitUntil: 'networkidle' });
      const bad = await page.evaluate(() => {
        const out = [];
        const div = document.createElement('div');
        for (const x of [...contentList('listening'), ...contentList('grammar')]) {
          for (const [sol, compact] of [[0, false], [1, false], [1, true]]) {
            hbOpt.compact = compact;
            div.innerHTML = hbHTML(x, sol);
            const txt = div.textContent;
            const m = txt.match(/.{0,30}(undefined|\[object Object\]|NaN).{0,30}/);
            if (m) out.push(`${x.id} [${sol}${compact ? ' kurz' : ''}]: ${m[0]}`);
            const n = compact ? div.querySelectorAll('.hb-keylist > li.hb-kq').length // Build 33: fließender Schlüssel
              : [...div.querySelectorAll('.hb-q')].reduce((a, li) => a + (li.classList.contains('hb-drill') ? li.querySelectorAll('.hb-sc-row').length : 1), 0); // Build 38 (P1-5): gleiche Kurzaufgaben als eine Drill-Aufgabe, eine Zeile je Aufgabe
            if (n !== x.questions.length) out.push(`${x.id} [${sol}${compact ? ' kurz' : ''}]: ${n} statt ${x.questions.length} Aufgaben`);
            if (!sol && div.querySelector('.hb-o.ok, .filled, .bx.on, .hb-sol, .hb-gc .ok, .hb-sc-ans')) out.push(`${x.id}: Lösung auf dem Aufgabenblatt`);
            if (sol && !compact && x.questions.some(q => q.type !== 'open_answer') && !div.querySelector('.ok, .filled, .bx.on, .hb-sol, .hb-sc-ans')) out.push(`${x.id}: Lösungsblatt ohne Lösungen`); // Build 38 (P1-1): Satzergänzung mit Lösung unter dem Satz
          }
        }
        hbOpt.compact = false;
        return out;
      });
      assert.deepEqual(bad, [], bad.length + ':\n' + bad.slice(0, 25).join('\n'));
      // Mappe mit je einer Übung jedes Typs: Druckdialog in allen drei Ausgaben
      const ids = await page.evaluate(() => {
        const all = contentList('grammar');
        const types = [...new Set(all.flatMap(x => x.questions.map(q => q.type)))];
        return [...new Set(types.map(t => all.find(x => x.questions.some(q => q.type === t)).id))];
      });
      await page.evaluate(ids => {
        save('daje-lehrkraft-ok', true);
        setPortalAudience('teach');
        wsDraft = { title: 'Ferien', sheets: [ids.slice(0, 6), ids.slice(6)], rule: true };
        wsSave();
      }, ids);
      for (const sol of [0, 1, 2]) {
        const r = await page.evaluate(sol => {
          wsPrint(sol);
          const paper = document.querySelector('dialog[open] .hb, .dlg-paper .hb, .hb');
          return paper ? paper.textContent : '';
        }, sol);
        assert.ok(r.length > 200, 'Mappe ' + sol + ' leer');
        assert.doesNotMatch(r, /undefined|\[object Object\]|NaN/);
      }
      await page.evaluate(() => {
        document.querySelectorAll('dialog[open]').forEach(d => d.close());
        localStorage.removeItem('daje-arbeitsblatt-v1');
        setPortalAudience('learn');
      });
    });

    await step('Prüfungstraining: alle Niveaus öffnen ohne Fehler', async () => {
      await page.goto(base + '?seite=cils', { waitUntil: 'networkidle' });
      await page.evaluate(() => nav('pruefung'));
      // Lernende ohne freigegebene Übungen: ehrlicher Hinweis statt Niveaus voller „–“ (Build 8, S8-06)
      if (await page.evaluate(() => !isTeacher() && document.documentElement.dataset.pruefung === 'leer')) {
        assert.equal(await page.locator('[data-pt-level]').count(), 0, 'leere Niveaus für Lernende');
        assert.match(await page.textContent('main'), /noch keine Übungen/);
        await page.evaluate(() => {
          setPortalAudience('teach');
          nav('pruefung');
        });
      }
      const levels = await page.$$eval('[data-pt-level]', l => l.map(b => b.dataset.ptLevel));
      assert.ok(levels.length >= 4, 'Niveaus: ' + levels);
      for (const l of levels) {
        await page.click(`[data-pt-level="${l}"]`);
        assert.ok((await page.textContent('main')).includes(l));
      }
      await page.evaluate(() => setPortalAudience('learn'));
    });
    await ctx.close();
  }

  /* ---------- 4. Ohne Konto: Aufgabenlink und Klassenlink ---------- */
  await step('Ohne Konto: Aufgabenlink mit Hörübung, Grammatik und Wortliste; fremde Übung bleibt gesperrt', async () => {
    const { ctx, page } = await fresh({ guest: true });
    await page.goto(base, { waitUntil: 'networkidle' });
    const pick = await page.evaluate(() => ({
      l: contentList('listening').find(x => x.id !== 'eigen-roma-monumenti-e-luoghi-fa-4c9x').id,
      g: contentList('grammar').find(x => x.questions.length >= 2 && x.id !== 'g-daje-202-005').id,
      v: contentList('vocabulary')[0].id,
      other: contentList('grammar').at(-1).id
    }));
    const code = Buffer.from(JSON.stringify({ t: 'Ferienaufgaben', i: ['l:' + pick.l, 'g:' + pick.g, 'v:' + pick.v] })).toString('base64url');
    await page.goto(base + '?aufgabe=' + code, { waitUntil: 'networkidle' });
    await page.waitForSelector('.hw-tasks li');
    assert.equal(await page.locator('.hw-tasks li').count(), 3);
    assert.match(await page.textContent('main'), /0 von 3 erledigt/);
    await page.click(`.hw-tasks [data-lesson="${pick.g}"]`);
    assert.equal(await page.evaluate(() => openedListening), pick.g);
    await page.evaluate(() => (setFocusMode(false), renderListening()));
    const x = await page.evaluate(() => currentLesson());
    for (const q of x.questions) await solveReal(page, q, 'click', 'right');
    await submit(page, 'click');
    const [, max] = expected(x, 'right');
    assert.equal(await score(page), fmt(max, max));
    await page.goBack();
    await page.waitForSelector('.hw-tasks li');
    assert.match(await page.textContent('main'), /1 von 3 erledigt/);
    // Wortliste aus dem Link: Runde startbar
    await page.click(`.hw-tasks [data-vocab-set="${pick.v}"]`);
    assert.ok(!(await page.locator('.gate').count()), 'Wortliste gesperrt');
    // Hörübung aus dem Link
    await page.goto(base + '?aufgabe=' + code, { waitUntil: 'networkidle' });
    await page.click(`.hw-tasks [data-lesson="${pick.l}"]`);
    assert.ok(await page.locator('#listening-form .q').count(), 'Hörübung gesperrt');
    // Gastmodus (Runde 10): auch nicht zugewiesene Übungen sind ohne Konto nutzbar
    await page.goto(base + '?hoeren=' + pick.other, { waitUntil: 'networkidle' });
    assert.ok(await page.locator('#listening-form').count(), 'Übung im Gastmodus nicht sichtbar');
    await ctx.close();
  });

  await step('Ohne Konto: Klassenlink (Server nachgebildet) – Name, Aufgabe lösen, Ergebnis gemeldet', async () => {
    const { ctx, page } = await fresh({ guest: true });
    await ctx.unroute(/youtube|ytimg|supabase\.co/);
    await ctx.route(/youtube|ytimg/, r => r.abort());
    const reports = [];
    const lesson = { title: 'Ferien', language: 'it', items: ['g:g-ecco1-artikel-sg-l1', 'g:g-daje-202-020'], packages: [], expires_at: '2099-01-01T00:00:00Z' };
    const json = (r, b) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b) });
    await ctx.route('**/rest/v1/rpc/daje_lesson_get', r => json(r, lesson));
    await ctx.route('**/rest/v1/rpc/daje_lesson_join', r => json(r, { participant: '11111111-1111-1111-1111-111111111111', secret: '22222222-2222-2222-2222-222222222222', name: JSON.parse(r.request().postData()).p_name }));
    await ctx.route('**/rest/v1/rpc/daje_lesson_state', r => json(r, { open: true, items: lesson.items, packages: [], title: lesson.title, locked: false, message: null, timer_end: null, blocked: false, block_reason: null, name: 'Mia', hand: false }));
    await ctx.route('**/rest/v1/rpc/daje_lesson_report', async r => {
      reports.push(JSON.parse(r.request().postData()));
      await r.fulfill({ status: 204, body: '' });
    });
    await ctx.route(/supabase\.co\/(auth|storage|functions)/, r => r.abort());
    await ctx.route(/supabase\.co\/rest\/v1\/(?!rpc\/daje_lesson)/, r => json(r, []));
    await page.goto(base + '?k=ferien12345', { waitUntil: 'networkidle' });
    await page.waitForSelector('#kl-join');
    await page.fill('#kl-first', 'Mia');
    await page.click('#kl-join [type=submit]');
    await page.waitForSelector('.hw-tasks li');
    assert.equal(await page.locator('.hw-tasks li').count(), 2);
    await page.click('.hw-tasks [data-lesson="g-daje-202-020"]');
    await page.evaluate(() => (setFocusMode(false), renderListening()));
    const x = await page.evaluate(() => currentLesson());
    for (const q of x.questions) await solveReal(page, q, 'click', 'right');
    await submit(page, 'click');
    await page.waitForTimeout(400);
    const done = reports.find(r => r.p_done && r.p_task === 'g-daje-202-020');
    assert.ok(done && done.p_correct === done.p_total && done.p_total > 0, 'Ergebnis gemeldet: ' + JSON.stringify(reports.slice(-2)));
    await ctx.close();
  });

  await step('Keine Seiten- oder Konsolenfehler', async () => {
    assert.deepEqual(problems, [], problems.slice(0, 20).join('\n'));
  });
  await browser.close();
  server.close();
  const failed = results.filter(r => r[0] === 'FAIL');
  console.log('\n' + (results.length - failed.length) + ' von ' + results.length + ' Prüfungen bestanden');
  process.exit(failed.length ? 1 : 0);
})();
