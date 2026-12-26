/* Dokumentdialog: Einstellungen links, A4-Vorschau rechts (wie in Orario und Gruppen) */
function dlgSeg(attr, name, opts, cur) {
  // Build 33 · Druck (WP10): Optionen mit Kurzbeschreibung ([Wert, Name, Beschreibung]) stehen untereinander
  const v = opts.some(o => o[2]);
  return `<div class="dlg-seg${v ? ' dlg-seg-v' : ''}">${opts.map(([val, l, d]) => `<label><input type="radio" name="${name}" ${attr} value="${val}" ${String(cur) === String(val) ? 'checked' : ''}><span>${l}${d ? `<small>${d}</small>` : ''}</span></label>`).join('')}</div>`;
}
/* Build 33 · Druck (WP10): Ausgabe für alle Blätter gleich benannt und beschrieben */
const dlgAusgabe = (attr, name, cur, first = 'Arbeitsblatt', second = 'Lösungsblatt') =>
  dlgSeg(attr, name, [[0, first, 'Für die Klasse, mit Namensfeld'], [1, second, 'Ausgefüllt, mit Erklärungen'], [2, 'Kurzer Schlüssel', 'Kompakt zum Korrigieren, mit Punkten']], cur);
/* Zusätze, die es auf jedem Blatt gibt: Punkte; Zeilennummern nur, wenn ein Text sie hat */
const dlgHatZeilen = xs => xs.some(x => x && x.reading && typeof lesetextTeile === 'function' && lesetextTeile(x).nummern);
function dlgZusaetze(xs, extra = '') {
  const chk = (k, l) => `<label class="dlg-check"><input type="checkbox" data-doc-opt="${k}" ${docState[k] !== false ? 'checked' : ''}><span>${l}</span></label>`;
  return extra + chk('points', 'Punkte je Aufgabe') + (dlgHatZeilen(xs) ? chk('zeilen', 'Zeilennummern im Text') : '');
}
/* Build 32 · Druck: drei Gestaltungen mit mitgelieferten Schriften (Seitenaufteilung auf jedem Gerät gleich),
   schwarz-weiß ohne Farbflächen. Die frühere Wahl von Schrift und Farbe entfällt (gespeicherte Werte bleiben, wirken nicht). */
function dlgDesigns() {
  return `<div class="dlg-chips">${DOC_DESIGNS.map(([k, l, d]) => `<label class="dlg-chip" title="${d}"><input type="radio" name="dz" data-doc="design" value="${k}" ${docState.design === k ? 'checked' : ''}><span class="dlg-chip-${k}">${l}</span></label>`).join('')}</div>`;
}
function dlgStyle(sheet) {
  sheet.dataset.design = docState.design;
  delete sheet.dataset.font;
  sheet.style.removeProperty('--doc-font');
  sheet.style.removeProperty('--doc-ac');
}
let dlgLast = null; // Build 38: letzte Vorschau (für die Neuaufteilung nach dem Laden der Schrift, wenn sonst niemand neu aufbaut)
function dlgShow({ title, side, paper }) {
  dlgLast = { title, side, paper };
  let sheet = $('teaching-print');
  if (!sheet) { sheet = document.createElement('section'); sheet.id = 'teaching-print'; document.body.append(sheet); }
  sheet.className = 'dlg-mode';
  sheet.dataset.title = title;
  dlgStyle(sheet);
  const keepScroll = sheet.querySelector('.dlg-prev')?.scrollTop || 0;
  sheet.innerHTML = `<div class="dlg-head"><button class="dlg-link" data-portal="close-print">Abbrechen</button><b>${esc(title)}</b><span class="dlg-acts"><button class="dlg-link dlg-tune" data-dlg-side aria-expanded="false">Anpassen</button><button class="dlg-link" data-doc="word">Word<span class="hide-m">-Datei</span></button><button class="dlg-link" data-portal="do-print" title="Drucken oder im Druckdialog als PDF mit markierbarem Text sichern">Drucken</button><button class="dlg-link strong" data-dlg-pdf title="${window.DAJE_NATIVE ? 'PDF der Vorschau über das Teilen-Menü sichern. Für markierbaren Text: „Drucken“, dann „Als PDF sichern“.' : 'PDF mit markierbarem Text: Im Druckdialog „Als PDF sichern“ wählen.'}">PDF<span class="hide-m"> speichern</span></button></span></div>
  <div class="dlg-grid"><aside class="dlg-side">${side}</aside><div class="dlg-prev"><div class="pages"><div class="paper">${paper}</div></div></div>`;
  document.body.classList.add('previewing-teaching');
  sheet.querySelectorAll('.pages > .paper').forEach(druckZeichen);
  dlgPaginate();
  hbPaginate();
  // Build 32 · Druck: Schrift der Gestaltung wird erst bei Bedarf geladen – danach neu aufteilen.
  // Build 34 · Druck (P4-03): statische Schnitte („Inter Druck“, „Lora Druck“, Atkinson) – im PDF als TrueType, nicht Type 3.
  const fams = { leicht: ['Atkinson'], klassisch: ['Inter Druck', 'Lora Druck'] }[docState.design] || ['Inter Druck'];
  const faces = fams.flatMap(f => [`400 11pt "${f}"`, `600 11pt "${f}"`, `italic 400 11pt "${f}"`]);
  if (document.fonts && document.fonts.load && !faces.every(f => document.fonts.check(f)))
    Promise.all(faces.map(f => document.fonts.load(f))).then(() => document.body.classList.contains('previewing-teaching') && dlgRelayout()).catch(() => {});
  dlgFit();
  // Schriften laden nach: danach neu messen, sonst stimmt die Seitenaufteilung nicht.
  if (document.fonts && document.fonts.status === 'loading')
    document.fonts.ready.then(() => document.body.classList.contains('previewing-teaching') && dlgRelayout());
  const pv = sheet.querySelector('.dlg-prev');
  if (pv) pv.scrollTop = keepScroll;
}
/* Build 32 · Druck (R15): Zeichen, die in den mitgelieferten Schriften fehlen (→, †), als kleine Zeichnung setzen –
   sonst wählt jedes Gerät eine andere Ersatzschrift (andere Breite, andere Seitenaufteilung). */
const DRUCK_ZEICHEN = {
  '→': '<svg viewBox="0 0 16 10" width="0.92em" height="0.6em" aria-hidden="true"><path d="M1 5h13M10 1.2 14 5l-4 3.8" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  '†': '<svg viewBox="0 0 10 16" width="0.5em" height="0.8em" aria-hidden="true"><path d="M5 1v14M1.6 5h6.8" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>',
  // Build 34 · Druck (P4-22): ↔ (Gegenteil) und ≈ (Synonyme) fehlen ebenfalls in Inter/Lora/Atkinson
  '↔': '<svg viewBox="0 0 18 10" width="1.04em" height="0.6em" aria-hidden="true"><path d="M1.2 5h15.6M5 1.2 1.2 5 5 8.8M13 1.2 16.8 5 13 8.8" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  '≈': '<svg viewBox="0 0 12 10" width="0.66em" height="0.56em" aria-hidden="true"><path d="M1 3.6c1.6-1.6 3.2-1.6 5 0s3.4 1.6 5 0M1 7.4c1.6-1.6 3.2-1.6 5 0s3.4 1.6 5 0" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>',
  // ✓ ✗ (Bewertungszeichen in Aufgaben) fehlen in den statischen Druckschnitten → sonst Ersatzschrift als Type 3
  '✓': '<svg viewBox="0 0 12 10" width="0.7em" height="0.6em" aria-hidden="true"><path d="M1.4 5.4 4.4 8.4 10.6 1.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  '✗': '<svg viewBox="0 0 10 10" width="0.6em" height="0.6em" aria-hidden="true"><path d="M1.6 1.6 8.4 8.4M8.4 1.6 1.6 8.4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
  // Build 38 · Druck (Runde 6, P3-1): Sterne einer Bewertung („Voto: ★★★★☆“) – sonst Ersatzschrift als Type 3 im PDF
  '★': '<svg viewBox="0 0 24 24" width="0.82em" height="0.82em" aria-hidden="true"><path d="M12 2.6l2.85 6.05 6.65.8-4.9 4.55 1.28 6.55L12 17.3l-5.88 3.25 1.28-6.55-4.9-4.55 6.65-.8z" fill="currentColor"/></svg>',
  '☆': '<svg viewBox="0 0 24 24" width="0.82em" height="0.82em" aria-hidden="true"><path d="M12 2.6l2.85 6.05 6.65.8-4.9 4.55 1.28 6.55L12 17.3l-5.88 3.25 1.28-6.55-4.9-4.55 6.65-.8z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  // Build 44 · Druck (18): weitere Zeichen, die in keiner Druckschrift stehen (↑ ↓ nur in Inter)
  '≠': '<svg viewBox="0 0 12 12" width="0.66em" height="0.66em" aria-hidden="true"><path d="M1.4 4.2h9.2M1.4 7.8h9.2M8.6 1.2 3.4 10.8" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>',
  '↑': '<svg viewBox="0 0 10 14" width="0.56em" height="0.78em" aria-hidden="true"><path d="M5 13V1.4M1.4 5 5 1.4 8.6 5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  '↓': '<svg viewBox="0 0 10 14" width="0.56em" height="0.78em" aria-hidden="true"><path d="M5 1v11.6M1.4 9 5 12.6 8.6 9" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  '☺': '<svg viewBox="0 0 16 16" width="0.98em" height="0.98em" style="vertical-align:-0.14em" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="5.5" cy="6.2" r="1" fill="currentColor"/><circle cx="10.5" cy="6.2" r="1" fill="currentColor"/><path d="M4.4 9.6c1.6 2.7 5.6 2.7 7.2 0" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>',
  '☹': '<svg viewBox="0 0 16 16" width="0.98em" height="0.98em" style="vertical-align:-0.14em" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="5.5" cy="6.2" r="1" fill="currentColor"/><circle cx="10.5" cy="6.2" r="1" fill="currentColor"/><path d="M4.4 11.8c1.6-2.5 5.6-2.5 7.2 0" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>',
  'ʃ': '<svg viewBox="0 0 9 20" width="0.44em" height="0.98em" style="vertical-align:-0.24em" aria-hidden="true"><path d="M8 2.6C7.3 1.2 5.2 1.3 5 3.9L4.1 16c-.2 2.7-2.3 2.9-3.1 1.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  'ʒ': '<svg viewBox="0 0 11 17" width="0.54em" height="0.83em" style="vertical-align:-0.25em" aria-hidden="true"><path d="M1.4 1.4h7.8L4.8 7.2c3 0 4.8 1.6 4.8 4 0 2.6-2 4.5-4.8 4.5-1.6 0-2.9-.5-3.8-1.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  '₂': '<span class="pz-tief">2</span>',
  '⅓': '1/3',
  'Ė': '<span class="pz-punkt">E</span>'
};
function druckZeichen(root) {
  druckTypo(root);
  const re = new RegExp(`[${Object.keys(DRUCK_ZEICHEN).join('')}]`);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: t => (re.test(t.textContent) && !t.parentElement.closest('svg') ? 1 : 2) });
  const nodes = [];
  for (let t = w.nextNode(); t; t = w.nextNode()) nodes.push(t);
  nodes.forEach(t => {
    const f = document.createDocumentFragment();
    // Build 35 · Druck: Pfeil bleibt beim folgenden Wort („scrivere / → scrissi“, nie „prendere → / presi“)
    t.textContent.split(new RegExp(`([${Object.keys(DRUCK_ZEICHEN).join('')}])`)).forEach((part, i, all) => {
      if (!part) return;
      if (/^[→↔≈]$/.test(all[i - 1] || '') && /^ \S/.test(part)) part = '\u00a0' + part.slice(1);
      if (DRUCK_ZEICHEN[part]) {
        const s = document.createElement('span');
        s.className = 'pz';
        s.setAttribute('role', 'img');
        s.setAttribute('aria-label', part);
        s.innerHTML = DRUCK_ZEICHEN[part];
        f.append(s);
      } else f.append(part);
    });
    t.replaceWith(f);
  });
}
/* Build 34 · Druck (P4-19/P4-20): Feinsatz auf Papier – Zahl und Einheit untrennbar (geschütztes Leerzeichen),
   Apostroph ’ statt ', gerade Anführungszeichen als «…» (Italienisch u. a.) bzw. „…“ (Deutsch). Adressen bleiben unverändert. */
const DRUCK_EINHEIT = /(\d) (?=(?:%|‰|€|°C?|m²|km²|m|km|cm|mm|kg|g|t|l|ha|h|min|anni|mila|milioni|miliardi|euro|Euro|Mio\.|Mrd\.|Prozent|Jahre|Uhr|ore|metri|chilometri)(?![\p{L}\d]))/gu;
function druckTypo(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: t => (t.parentElement.closest('svg, script, style') ? 2 : 1) });
  const url = /(https?:\/\/\S+|www\.\S+|\S+@\S+\.\S+)/;
  for (let t = w.nextNode(); t; t = w.nextNode()) {
    const v = t.textContent;
    if (!/[ '".“]/.test(v)) continue;
    const lang = (t.parentElement.closest('[lang]')?.getAttribute('lang') || 'it').slice(0, 2);
    const q = lang === 'de' ? ['„', '“'] : lang === 'en' ? ['“', '”'] : ['«', '»'];
    const n = v
      .split(url)
      .map((part, i) =>
        i % 2
          ? part
          : part
              .replace(DRUCK_EINHEIT, '$1\u00a0')
              .replace(/(\p{L})'(?=\p{L}|\s|$|[.,;:!?)])/gu, '$1’')
              .replace(/"([^"\n]{1,200})"/g, `${q[0]}$1${q[1]}`)
              // Build 38 (P3-2): drei Punkte als Auslassungszeichen; Italienisch «…» statt “…” (außer als Zitat im Zitat)
              .replace(/(^|[^.])\.\.\.(?!\.)/g, '$1…')
              .replace(/“([^“”\n]{1,200})”/g, (m, x) => (lang === 'it' && !/«/.test(v) ? `«${x}»` : m))
      )
      .join('');
    if (n !== v) t.textContent = n;
  }
}
function dlgFit() {
  const pv = document.querySelector('#teaching-print .dlg-prev'), p = pv && pv.querySelector('.pages');
  if (!p) return;
  p.style.zoom = Math.min(1.15, Math.max(0.35, (pv.clientWidth - 28) / 794));
}
/* Wortlisten werden in echte A4-Seiten geteilt: Tabellenkopf auf jeder Seite, Abschnittstitel nie allein am Seitenende */
function dlgPaginate() {
  const sheet = $('teaching-print'), paper = sheet && sheet.querySelector('.pages > .paper'), table = paper && paper.querySelector('.doc-table');
  if (!table) return;
  const pages = paper.parentElement;
  pages.style.zoom = 1;
  const cs = getComputedStyle(paper);
  // Build 32 · Druck: Satzspiegel wie bei den Blättern (272 mm inkl. Fuß), gemessen in denselben Regeln wie der Druck.
  const inner = Math.floor(mmPx(hbPageMM)) - 3;
  const foot = paper.querySelector('.doc-foot'), thead = table.tHead;
  const footH = (foot ? foot.getBoundingClientRect().height : 0) + mmPx(DRUCK_MM.fussAbstand);
  // Build 33 · Druck (WP9): laufender Kopf ab Seite 2 (Titel links; Testfassung: Namensfeld rechts)
  const title = esc((paper.querySelector('h1')?.textContent || '').trim());
  const nameLbl = table.dataset.name || '';
  const run = `<div class="hb-run"><span>${title}</span>${nameLbl ? `<span class="hb-run-name">${esc(nameLbl)}<i></i></span>` : `<span>${esc(paper.querySelector('.hb-top span')?.textContent || '')}</span>`}</div>`;
  const probe = document.createElement('div');
  probe.innerHTML = run;
  paper.prepend(probe.firstElementChild);
  const runEl = paper.firstElementChild;
  const runH = runEl.getBoundingClientRect().height + parseFloat(getComputedStyle(runEl).marginBottom);
  runEl.remove();
  const rows = [...table.tBodies[0].rows];
  // Build 34 · Druck (P4-07): Spaltenbreiten EINMAL über die ganze Liste messen (automatisches Layout) und als <colgroup> mit
  // festem Tabellenlayout auf jede Seite übernehmen – die Spalten stehen auf allen Seiten an derselben Stelle. Die
  // Schreibspalte der Testfassung bekommt 55 % (mit Linie), die übrigen Spalten teilen sich den Rest nach ihrem Inhalt.
  table.querySelector(':scope > colgroup')?.remove();
  table.style.tableLayout = 'auto';
  const hcells = [...thead.rows[0].cells];
  // Breite je Spalte aus dem Inhalt (gemessen in der Druckschrift): nie schmaler als das längste Wort (+ Innenabstand),
  // der übrige Platz nach der mittleren Textmenge – Erklärung und Beispiel bekommen Platz, fast leere Spalten wenig.
  const body = rows.filter(r => r.cells.length === hcells.length);
  const ctx = document.createElement('canvas').getContext('2d');
  const W = table.offsetWidth || 1;
  const px = (el, t) => { const c = getComputedStyle(el); ctx.font = `${c.fontStyle} ${c.fontWeight} ${c.fontSize} ${c.fontFamily}`; return ctx.measureText(t).width; };
  const minW = [], want = [];
  hcells.forEach((h, i) => {
    const cells = body.map(r => r.cells[i]);
    const probe = cells.find(c => c.textContent.trim()) || h;
    const cs2 = getComputedStyle(probe);
    const pad = parseFloat(cs2.paddingLeft) + parseFloat(cs2.paddingRight) + 2;
    const longest = (el, t) => Math.max(0, ...t.split(/\s+/).filter(Boolean).map(w => px(el, w)));
    minW[i] = Math.max(longest(h, h.textContent.trim()), ...cells.map(c => longest(c, c.textContent.trim()))) + pad;
    want[i] = cells.reduce((s, c) => s + px(c, c.textContent.trim()), 0) / Math.max(1, cells.length) + pad;
  });
  const blankIdx = (() => {
    const r = rows.find(r => r.querySelector('td.blank'));
    return r ? [...r.cells].findIndex(c => c.matches('.blank')) : -1;
  })();
  // Schreibspalte der Testfassung: 55 % (Build 44: mit Zusatzspalten 42 bzw. 36 %, sonst stehen Erklärung und Beispiel in Drei-Wort-Zeilen), aber nie unter 60 mm und so, dass die Wörter daneben ganz passen
  const minBlank = (60 / 25.4) * 96;
  let blankW = 0;
  if (blankIdx >= 0) {
    const others = minW.reduce((s, w, i) => s + (i === blankIdx ? 0 : w), 0);
    blankW = Math.max(minBlank, Math.min(W * (hcells.length > 3 ? 0.36 : hcells.length > 2 ? 0.42 : 0.55), W - others));
    minW[blankIdx] = want[blankIdx] = 0;
  }
  const avail = W - blankW;
  const idx = hcells.map((_, i) => i).filter(i => i !== blankIdx);
  const fillAt = k => idx.reduce((s, i) => s + Math.max(minW[i], k * want[i]), 0);
  let width;
  if (idx.reduce((s, i) => s + minW[i], 0) >= avail) {
    const tot = idx.reduce((s, i) => s + minW[i], 0) || 1;
    width = i => (avail * minW[i]) / tot;
  } else {
    let lo = 0, hi = 1;
    while (fillAt(hi) < avail && hi < 1e6) hi *= 2;
    for (let n = 0; n < 40; n++) { const mid = (lo + hi) / 2; if (fillAt(mid) < avail) lo = mid; else hi = mid; }
    width = i => Math.max(minW[i], hi * want[i]);
  }
  const pct = hcells.map((_, i) => (100 * (i === blankIdx ? blankW : width(i))) / W);
  const colgroup = document.createElement('colgroup');
  colgroup.innerHTML = pct.map(p => `<col style="width:${p.toFixed(2)}%">`).join('');
  table.prepend(colgroup);
  table.style.tableLayout = '';
  const legend = paper.querySelector(':scope > .doc-legend');
  const plan = () => {
    const hs = rows.map(r => r.getBoundingClientRect().height);
    const hh = thead.getBoundingClientRect().height;
    const top = table.getBoundingClientRect().top - paper.getBoundingClientRect().top - parseFloat(cs.paddingTop);
    const legH = legend ? legend.getBoundingClientRect().height + parseFloat(getComputedStyle(legend).marginTop) : 0;
    const chunks = [];
    let cur = [], used = 0, cap = inner - top - hh - footH;
    rows.forEach((r, i) => {
      if (used + hs[i] > cap && cur.length) {
        // Abschnittstitel nie allein am Seitenende
        const moved = cur[cur.length - 1].classList.contains('doc-sec') ? [cur.pop()] : [];
        chunks.push(cur);
        cur = moved;
        used = moved.reduce((acc, m) => acc + hs[rows.indexOf(m)], 0);
        cap = inner - hh - footH - runH;
      }
      cur.push(r);
      used += hs[i];
    });
    // Build 38 (P2-11): die Legende steht unter der Liste auf der letzten Seite – Platz dafür freihalten
    if (legH && used + legH > cap && cur.length > 1) {
      const r = cur.pop();
      chunks.push(cur);
      cur = [r];
      used = hs[rows.indexOf(r)];
      cap = inner - hh - footH - runH;
    }
    if (cur.length) chunks.push(cur);
    return { chunks, fill: used / cap };
  };
  // Build 33 · Druck (WP9): Bliebe auf der letzten Seite nur ein Rest (unter 20 %), dichter setzen – wenn es eine Seite spart.
  let { chunks, fill } = plan();
  // Build 38 (P1-2): die Testfassung nie – dort wird geschrieben (Zeilen mindestens 8 mm), lieber eine Seite mehr.
  if (chunks.length > 1 && fill < 0.2 && !table.classList.contains('doc-test')) {
    table.classList.add('dense');
    const d = plan();
    if (d.chunks.length < chunks.length) chunks = d.chunks;
    else table.classList.remove('dense');
  }
  // Build 38 (P1-4): keine letzte Seite mit nur ein, zwei Einträgen – drei Einträge von der Seite davor mitnehmen
  if (chunks.length > 1) {
    const last = chunks[chunks.length - 1], prev = chunks[chunks.length - 2];
    while (last.length < 3 && prev.length > 8) last.unshift(prev.pop());
    if (prev.length && prev[prev.length - 1].classList.contains('doc-sec')) last.unshift(prev.pop());
  }
  const tops = [...paper.children].filter(c => c !== table && c !== foot && c !== legend);
  const out = chunks.map((rs, n) => {
    const pg = document.createElement('div');
    pg.className = 'paper pg';
    if (n === 0) tops.forEach(t => pg.append(t.cloneNode(true)));
    else pg.insertAdjacentHTML('beforeend', run);
    const t = table.cloneNode(false);
    t.append(colgroup.cloneNode(true), thead.cloneNode(true));
    const tb = document.createElement('tbody');
    rs.forEach(r => tb.append(r.cloneNode(true)));
    t.append(tb);
    pg.append(t);
    if (legend && n === chunks.length - 1) pg.append(legend.cloneNode(true));
    if (foot) {
      const f = foot.cloneNode(true);
      f.insertAdjacentHTML('beforeend', `<span class="doc-pn">${druckSeite('de', n + 1, chunks.length)}</span>`);
      pg.append(f);
    }
    return pg;
  });
  pages.replaceChildren(...out);
}
/* Hörblatt in echte A4-Seiten teilen, damit Vorschau und Druck übereinstimmen: Aufgaben werden nie geteilt,
   ein Abschnittstitel bleibt bei seiner ersten Aufgabe, die Quellenzeile bei der letzten. Ab Seite 2 steht eine
   schmale Kopfzeile, auf jeder Seite die Seitenzahl. Bliebe die letzte Seite fast leer, wird der Abstand
   verdichtet, sofern das eine Seite spart. */
let hbFlatHTML = '';
/* Teilbare Aufgabe: Zeilen eines Lückentexts, Zeilen von Tabellen und Satzlisten, Antwortzeilen.
   make(a, b) liefert eine Kopie mit den Zeilen a … b−1; Fortsetzungen ohne Kopf, Wortkasten und Erklärung. */
/* Inline-Inhalt eines Absatzes in Einheiten zerlegen: Schnitt nach jedem <br> und nach jedem Satzende im Text.
   Die Einheiten ergeben zusammen genau das ursprüngliche HTML. */
function hbInlineUnits(p) {
  const escT = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const units = [];
  let cur = '';
  let ende = false; // Build 44: Satzende in der Klammer .gz („___.“) – das Leerzeichen danach schließt die Einheit ab
  p.childNodes.forEach(nd => {
    if (nd.nodeType === 3) {
      let text = nd.textContent;
      const ws = ende && /^\s+/.exec(text);
      if (ws) {
        units.push(cur + ws[0]);
        cur = '';
        text = text.slice(ws[0].length);
      }
      ende = false;
      (text.match(/[^.!?…]*[.!?…]+["»”’)\]]*\s*|[^.!?…]+$/g) || []).forEach(t => {
        cur += escT(t);
        if (/[.!?…]["»”’)\]]*\s+$/.test(t)) units.push(cur), (cur = '');
      });
      return;
    }
    cur += nd.outerHTML || '';
    ende = !!nd.matches?.('.gz') && /[.!?…]["»”’)\]]*$/.test(nd.textContent);
    if (nd.nodeName === 'BR') units.push(cur), (cur = '');
  });
  if (cur.trim() || !units.length) units.push(cur);
  return units;
}
/* Build 34 · Druck (P4-04): Fortsetzung einer Aufgabe auf der Folgeseite trägt ihre Nummer und „Fortsetzung“ / „continua“
   (8 pt grau in der Kopfzeile der Aufgabe), damit Schreiblinien, Prüflisten und Musterlösungen nie ohne Bezug stehen. */
// Build 44: Sprache des Blatts merken – der dritte Teil einer Aufgabe entsteht aus einem abgelösten Teil ohne Blatt darüber
// und hieß sonst „Fortsetzung“ auf einem italienischen Blatt
let hbContL = 'de';
function hbContMark(li) {
  const L = li.closest('.hb')?.dataset.l || hbContL;
  // Build 38 (P3-5): auch im Kurzschlüssel (Nummer direkt im li: <b class="n">B.3</b>)
  const no = li.dataset.no || li.querySelector('.hb-qh .n, :scope > b.n')?.textContent.trim() || '';
  const lbl = typeof hbLbl === 'function' ? hbLbl(L).cont : 'Fortsetzung';
  return `<div class="hb-qh hb-qh-cont"><b class="n">${esc(no)}</b><span class="hb-fts">${esc(lbl)}</span></div>`;
}
function hbSplitter(li) {
  // Lesetext: an Satzgrenzen teilen (auch mitten im Absatz, sonst läuft ein langer Absatz über die Seite);
  // die Fortsetzung ohne Überschrift, ein angeschnittener Absatz läuft ohne Abstand weiter.
  if (li.matches('.hb-reading')) {
    const ps = [...li.querySelectorAll(':scope > p')];
    if (!ps.length) return null;
    const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    // Eine Zwischenüberschrift (Absatz nur aus Fettdruck, z. B. Interviewfrage) bleibt bei ihrem Absatz
    // Build 34 (P4-18): auch kurze Zeile, die fett beginnt (Quellen-Zwischentitel „Fonte A – …“, ohne Absatznummer)
    const head = p => p.firstChild && p.firstChild === p.firstElementChild && p.firstElementChild.tagName === 'B' && (p.textContent.trim() === p.firstElementChild.textContent.trim() || (!p.dataset.abs && p.textContent.length <= 120 && !/[.!?…]\s+\S/.test(p.textContent)));
    const units = [];
    ps.forEach((p, pi) => {
      const parts = [];
      let cur = '';
      p.childNodes.forEach(nd => {
        if (nd.nodeType !== 3) return void (cur += nd.outerHTML || '');
        (nd.textContent.match(/[^.!?…]*[.!?…]+["»”’)\]]*\s*|[^.!?…]+$/g) || []).forEach(t => {
          cur += esc(t);
          if (/[.!?…]["»”’)\]]*\s+$/.test(t)) parts.push(cur), (cur = '');
        });
      });
      if (cur.trim() || !parts.length) parts.push(cur);
      parts.forEach((html, si) => units.push({ pi, html, first: si === 0, last: si === parts.length - 1, head: head(p) }));
    });
    if (units.length < 2) return null;
    return {
      org: li,
      n: units.length,
      // nicht nach einer Zwischenüberschrift trennen
      bad: k => units[k - 1].head && units[k - 1].last,
      // Schnitt mitten im Absatz?
      cutMid: k => !units[k - 1].last,
      make(a, b) {
        const c = li.cloneNode(true);
        const tpl = [...c.querySelectorAll(':scope > p')];
        tpl.forEach(el => el.remove());
        const anchor = c.querySelector(':scope > .hb-srck, :scope > .hb-src, :scope > figcaption') || null;
        let p = null, pi = -1;
        units.slice(a, b).forEach((u, i) => {
          if (u.pi !== pi) {
            pi = u.pi;
            p = tpl[pi].cloneNode(false);
            if (i === 0 && !u.first) p.classList.add('hb-p-cont');
            c.insertBefore(p, anchor);
          }
          p.insertAdjacentHTML('beforeend', u.html);
        });
        if (a > 0) {
          c.classList.add('hb-reading-cont');
          c.querySelector(':scope > h3')?.remove();
        }
        // Kurz-Quelle nur unter dem letzten Teil des Texts
        if (b < units.length) c.querySelector(':scope > .hb-srck')?.remove();
        return c;
      }
    };
  }
  const rowsOf = el => {
    // Build 32 · Druck (P1-01): Lückentext an Zeilenumbrüchen (<br>) und Satzgrenzen teilen – auch Fließtext ohne Umbrüche.
    if (el.matches('p.hb-gap')) {
      const units = hbInlineUnits(el);
      return { kind: 'inline', n: units.length, units };
    }
    if (el.matches('table')) return { kind: 'rows', n: el.tBodies[0]?.rows.length || 0 };
    // Build 35 · Druck: Lückentext aus Zeilen (.hb-gis) nur zwischen den Zeilen teilen – eine Zeile nie über zwei Seiten
    if (el.matches('.hb-sc, .hb-notes, .hb-gis')) return { kind: 'kids', n: el.children.length };
    return null;
  };
  const kids = [...li.children];
  let body = kids.find(el => rowsOf(el) && rowsOf(el).n > 1);
  let info = body && rowsOf(body);
  // Ordnen und Antwortzeilen: mehrere gleichartige Kinder direkt in der Aufgabe
  if (!body) {
    // Auswahl und Reihenfolge („Scrivi i numeri da 1 a 5“) bleiben ungeteilt: sonst fehlen auf der Seite Kästchen und Nummern.
    const run = kids.filter(el => el.matches('.hb-line'));
    if (run.length > 1) info = { kind: 'direct', n: run.length };
  }
  // Build 32 · Druck: Lösungsblatt mit langer Musterlösung und Prüfliste – zwischen den Teilen und innerhalb der
  // Musterlösung an Zeilen- und Satzgrenzen teilen (der Kopf bleibt beim ersten Teil).
  if ((!info || info.n < 2) && kids.length >= 2 && kids.some(el => el.matches('.hb-sol, .hb-ex'))) {
    const target = el => (el.matches('.hb-model') && el.children.length && el.lastElementChild.matches('div[lang]') ? el.lastElementChild : el);
    const units = [];
    kids.forEach((el, i) => {
      if (i === 0 && el.matches('.hb-qh')) return;
      if (el.matches('.hb-model')) hbInlineUnits(target(el)).forEach(html => units.push({ i, html }));
      // Build 35 · Druck: Ordnen-Kästchen (.hb-o) einer Aufgabe bleiben zusammen (nie „continua“ mitten in der Reihenfolge)
      else if (el.matches('.hb-o') && kids[i - 1]?.matches('.hb-o') && units.length) units[units.length - 1].also.push(i);
      else units.push({ i, html: null, also: [] });
    });
    if (units.length < 2) return null;
    return {
      org: li,
      n: units.length,
      // Build 44 (22): Auf der Folgeseite stünde nur noch die Erklärung – ohne ihre Aufgabe sagt sie nichts
      // Build 47 (D47-08): Grenze zwischen Musterlösung und Prüfliste – dort darf man immer trennen; nie nur der letzte kurze
      // Satz der Musterlösung allein auf der Folgeseite
      grenze: k => units[k].i !== units[k - 1].i,
      bad: k => k > 0 && k < units.length && units[k].i === units[k - 1].i && units[k + 1]?.i !== units[k].i && String(units[k].html || '').replace(/<[^>]*>/g, '').length < 110,
      nurEx: k => units.slice(k).every(u => kids[u.i].matches('p.hb-ex')),
      make(a, b) {
        const c = li.cloneNode(true);
        const ck = [...c.children];
        ck.forEach((el, i) => {
          if (i === 0 && el.matches('.hb-qh')) return a > 0 && el.remove();
          const mine = units.slice(a, b).filter(u => u.i === i || (u.also || []).includes(i));
          if (!mine.length) return el.remove();
          if (mine[0].html !== null) {
            const t = target(el);
            t.innerHTML = mine.map(u => u.html).join('').replace(/^(\s|<br>)+/, '');
            // Fortsetzung der Musterlösung ohne erneutes Etikett
            if (units.findIndex(u => u.i === i) < a && t === el) el.querySelector(':scope > span:first-child')?.remove();
          }
        });
        if (a > 0) {
          c.classList.add('hb-q-cont');
          c.insertAdjacentHTML('afterbegin', hbContMark(li));
        }
        return c;
      }
    };
  }
  if (!info || info.n < 2) return null;
  const idx = body ? kids.indexOf(body) : -1;
  return {
    org: li,
    n: info.n,
    make(a, b) {
      const c = li.cloneNode(true);
      const ck = [...c.children];
      if (info.kind === 'direct') ck.filter(el => el.matches('.hb-line')).forEach((el, i) => (i < a || i >= b) && el.remove());
      else {
        const cb = ck[idx];
        if (info.kind === 'inline') cb.innerHTML = info.units.slice(a, b).join('').replace(/^(\s|<br>)+/, '');
        else if (info.kind === 'rows') [...cb.tBodies[0].rows].forEach((r, i) => (i < a || i >= b) && r.remove());
        else [...cb.children].forEach((r, i) => (i < a || i >= b) && r.remove());
      }
      if (a > 0) {
        c.classList.add('hb-q-cont');
        c.querySelectorAll(':scope > .hb-qh, :scope > .hb-bank, :scope > .hb-paper, :scope > .hb-notes-h').forEach(el => el.remove());
        c.insertAdjacentHTML('afterbegin', hbContMark(li));
      }
      if (b < info.n) c.querySelectorAll(':scope > .hb-ex, :scope > .hb-sol').forEach(el => el.remove());
      return c;
    }
  };
}
/* Build 32 · Druck (WP2): EIN Seitenmodell für Vorschau, „Drucken“ und PDF. Jede Seite ist ein A4-Blatt (210 × 297 mm,
   Innenrand oben 14, rechts 15, unten 11, links 20 mm für die Lochung; @page ohne Rand). Vorschau und Druck nutzen
   dieselben Regeln (app.css, Block „Build 32 · Druck“), deshalb gilt die hier gemessene Aufteilung auch auf Papier.
   Die frühere zweite Aufteilung mit 240 mm vor dem Drucken (hbRepaginate) entfällt. */
const DRUCK_MM = { w: 210, h: 297, top: 14, right: 15, bottom: 11, left: 20, fussAbstand: 4 };
const mmPx = mm => (mm * 96) / 25.4;
/* Seitenzahl in der Sprache des Blatts („Seite 1 von 3“, „Pagina 1 di 3“ …) */
const DRUCK_SEITE = { de: (n, N) => `Seite ${n} von ${N}`, it: (n, N) => `Pagina ${n} di ${N}`, en: (n, N) => `Page ${n} of ${N}`, fr: (n, N) => `Page ${n} sur ${N}`, es: (n, N) => `Página ${n} de ${N}` };
const druckSeite = (L, n, N) => (DRUCK_SEITE[L] || DRUCK_SEITE.de)(n, N);
let hbPageMM = DRUCK_MM.h - DRUCK_MM.top - DRUCK_MM.bottom; // Satzspiegel 272 mm (Kopf, Inhalt und Fuß)
function hbPaginate() {
  const sheet = $('teaching-print'), pages = sheet && sheet.querySelector('.pages');
  const paper = pages && pages.querySelector(':scope > .paper'), hb = paper && paper.querySelector(':scope > .hb');
  if (!hb) return;
  hbFlatHTML = paper.innerHTML;
  pages.style.zoom = 1;
  const y = el => el.getBoundingClientRect().top;
  const list = hb.querySelector(':scope > .hb-list'), key = hb.querySelector(':scope > .hb-key');
  const tr = hb.querySelector(':scope > .hb-tr'), src = hb.querySelector(':scope > .hb-src'), foot = hb.querySelector(':scope > .doc-foot');
  const body = list || key;
  if (!body) return;
  const L = (hbContL = hb.dataset.l || 'de');
  // Fuß aus dem Fluss nehmen: Er steht auf jeder Seite unten im Blatt (eigener Platz, siehe footH).
  if (foot) foot.remove();
  const head = [...hb.children].slice(0, [...hb.children].indexOf(body));
  const after = el => el.nextElementSibling;
  const endY = el => {
    const n = after(el);
    return n ? y(n) : hb.getBoundingClientRect().bottom;
  };
  // Einheiten, die mit der folgenden zusammenbleiben (nie allein am Seitenende): Abschnitts- und Übungstitel, Auftrag vor
  // dem Text, Verweis auf den Text, Link- und Hinweiszeilen.
  const GLUE = '.hb-phase, .hb-auftrag, .hb-note, .hb-rule';
  // Build 34 · Druck (P4-06): Nur das Aufgabenblatt (mit Namensfeld) beginnt jedes Blatt der Mappe auf einer neuen Seite – mit
  // eigenem Kopf (Name, Klasse, Datum) und eigener Seitenzählung. Lösungen und Schlüssel laufen ohne erzwungenen Umbruch durch.
  const blattWechsel = !!hb.dataset.name && !!list && list.querySelectorAll(':scope > li.hb-sheet').length > 1;
  const sessionEl = hb.querySelector(':scope > .hb-session');
  const measure = () => {
    const u = [];
    if (list) [...list.children].forEach((li, i, a) => u.push({ box: 'list', node: li, h: (a[i + 1] ? y(a[i + 1]) : endY(list)) - y(li), glue: li.matches(GLUE), brk: blattWechsel && li.classList.contains('hb-sheet'), stick: li.matches('.hb-srck-li, .hb-srcl') }));
    if (key) {
      const rows = [...key.tBodies[0].rows], tf = key.tFoot;
      rows.forEach((r, i) => u.push({ box: 'key', node: r, h: (rows[i + 1] || tf ? y(rows[i + 1] || tf) : key.getBoundingClientRect().bottom) - y(r) }));
      if (tf) u.push({ box: 'keyfoot', node: tf, h: endY(key) - y(tf), stick: true });
    }
    if (tr) {
      const ps = [...tr.children];
      ps.forEach((p, i) => u.push({ box: 'tr', node: p, h: (ps[i + 1] ? y(ps[i + 1]) : endY(tr)) - (i ? y(p) : y(tr)), glue: i === 0 }));
    }
    // Build 33 · Druck (WP7): Quellen am Ende zeilenweise (lange Angaben dürfen auf die nächste Seite laufen)
    if (src) {
      const ps = [...src.children];
      ps.forEach((p, i) => u.push({ box: 'src', node: p, h: (ps[i + 1] ? y(ps[i + 1]) : endY(src)) - (i ? y(p) : y(src)), stick: true }));
    }
    // Zusammengehöriges zu Blöcken: Titel mit Folgeelement, Quellenzeile/Tabellenfuß mit Vorgänger.
    // Build 9 (N12): Teilaufgaben a, b, c … einer kurzen Übung der Mappe (data-exg, zusammen höchstens 45 % einer Seite)
    // bleiben beieinander, statt nach Teil a umzubrechen.
    const exg = x => (x.box === 'list' && x.node.dataset ? x.node.dataset.exg : '') || '';
    const exH = {};
    u.forEach(x => exg(x) && (exH[exg(x)] = (exH[exg(x)] || 0) + x.h));
    const exShort = g => g && exH[g] <= capRun * 0.45;
    const blocks = [];
    u.forEach((x, i) => {
      const prev = u[i - 1];
      if (blocks.length && (x.stick || (prev && prev.glue && !x.brk) || (prev && exShort(exg(x)) && exg(prev) === exg(x)))) blocks[blocks.length - 1].push(x);
      else blocks.push([x]);
    });
    return { headH: y(body) - y(hb), headH2: y(body) - y(hb) - (sessionEl ? y(sessionEl.nextElementSibling) - y(sessionEl) : 0), blocks };
  };
  // Höhe des laufenden Kopfs ab Seite 2 und des Fußes: an echten Elementen gemessen (gleiche Regeln wie im Druck).
  const probe = document.createElement('div');
  probe.className = 'hb-run';
  probe.innerHTML = '<span>x</span><span class="hb-run-name">x<i></i></span>';
  hb.prepend(probe);
  const runH = probe.getBoundingClientRect().height + parseFloat(getComputedStyle(probe).marginBottom);
  probe.remove();
  const fprobe = document.createElement('div');
  fprobe.innerHTML = docFooter();
  paper.append(fprobe);
  const footH = fprobe.firstElementChild.getBoundingClientRect().height + mmPx(DRUCK_MM.fussAbstand);
  fprobe.remove();
  const INNER = Math.floor(mmPx(hbPageMM)) - 3; // 3 px Reserve für Rundung
  const capRun = INNER - footH - runH;
  // Höhe eines (abgetrennten) Aufgabenteils in der fortlaufenden Liste messen.
  const hOf = node => {
    const end = document.createElement('li');
    end.style.cssText = 'margin:0;padding:0;height:0;border:0;list-style:none;display:block';
    list.append(node, end);
    const h = y(end) - y(node);
    node.remove();
    end.remove();
    return h;
  };
  /* Build 44 · Druck: Jede Messung setzt das ganze lange Blatt neu um. Höhe der ersten i Einheiten einer Aufgabe deshalb nur
     einmal je Dichte messen und die Trennstelle durch Halbieren suchen (die Höhe wächst mit i) statt Einheit für Einheit. */
  const teiler = new Map();
  const teilerVon = node => {
    let t = teiler.get(node);
    if (!t || t.kinder !== node.childElementCount) teiler.set(node, (t = { kinder: node.childElementCount, sp: hbSplitter(node), h: {} }));
    return t;
  };
  // Lange Aufgabe an Zeilen- oder Satzgrenzen teilen; je Teil mindestens 2 Einheiten (keine einzelne Zeile allein).
  const splitQ = (u, room) => {
    const merk = teilerVon(u.node);
    const sp = merk.sp;
    if (!sp || sp.n < 2) return null;
    const nichtHier = i => sp.bad?.(i) || (u.h <= capRun && sp.nurEx?.(i));
    const mess = (art, a, b, f) => (merk.h[[hb.className, art, a, b]] ??= f());
    const hTeil = (a, b) => mess('teil', a, b, () => hOf(sp.make(a, b)));
    const hBis = i => hTeil(0, i);
    let k = 0;
    for (let zu = sp.n; zu - k > 1; ) {
      const i = (k + zu) >> 1;
      if (hBis(i) <= room) k = i;
      else zu = i;
    }
    while (k && nichtHier(k)) k--;
    // Schreiblinien: auf jeder Seite mindestens zwei (R6), auch bei kurzen Aufträgen mit 4–5 Linien
    const linien = sp.n === u.node.querySelectorAll(':scope > .hb-line').length;
    // Build 34 · Druck (P4-04): Schreiblinien nie mit weniger als drei Linien auf einer Seite
    // Build 38 (P1-4): Lesetext – die Mindestmenge prüfen die Zeilenregeln (je Seite drei Zeilen), nicht die Zahl der Sätze;
    // sonst rutscht ein ganzer Absatz mit, wenn danach nur noch ein langer Block (Parole utili) folgt.
    const minU = linien ? 3 : u.node.matches('.hb-reading') ? 1 : sp.n >= 6 ? 2 : 1;
    // Passen mindestens 75 % der Linien, wird gekürzt statt ein Rest von 1–3 Linien auf die nächste Seite getragen
    if (linien && k >= Math.ceil(sp.n * 0.75) && k < sp.n) {
      return [{ ...u, node: sp.make(0, k), h: hBis(k), kurz: true }];
    }
    if (sp.n < 2 * minU) return null;
    // Kurzer Schreibauftrag (bis 8 Linien) bleibt ganz – lieber mit dem Auftrag auf die nächste Seite als 3 + 3 Linien
    if (linien && sp.n <= 8 && u.h <= capRun * 0.9) return null;
    if (k && k < minU) k = 0;
    if (k && k < sp.n && sp.n - k < minU && !sp.grenze?.(k)) k = sp.n - minU;
    // Fortsetzung nie nur eine Zeile: notfalls weitere Einheiten mitnehmen
    const hBox = j =>
      mess('box', j, sp.n, () => {
        const node = sp.make(j, sp.n);
        list.append(node);
        const h = node.getBoundingClientRect().height;
        node.remove();
        return h;
      });
    // Build 33 · Druck: Lesetext nie mit weniger als drei Zeilen vor oder nach dem Seitenwechsel (Witwen und Waisen)
    const lesen = u.node.matches('.hb-reading');
    const lh = lesen ? parseFloat(getComputedStyle(u.node.querySelector(':scope > p') || u.node).lineHeight) || 22 : parseFloat(getComputedStyle(u.node).lineHeight) || 16;
    const zwei = (lesen ? 3 : 2) * lh - 2;
    // Lesetext: Ein angeschnittener Absatz hat auf beiden Seiten mindestens drei Zeilen.
    const pH = (a, b, sel) =>
      mess(sel, a, b, () => {
        const node = sp.make(a, b);
        list.append(node);
        const el = node.querySelector(sel);
        const h = el ? el.getBoundingClientRect().height : 1e9;
        node.remove();
        return h;
      });
    const witwe = j => lesen && (pH(j, sp.n, ':scope > p.hb-p-cont') < zwei || (sp.cutMid?.(j) && pH(0, j, ':scope > p:last-of-type') < zwei));
    // Build 38 (P1-4): auch beim Zurückgehen nie direkt nach einer Zwischenüberschrift trennen
    while (k > 1 && (hBox(k) < zwei || witwe(k) || nichtHier(k))) k--;
    if (k <= 0 || hBox(k) < zwei || witwe(k) || nichtHier(k)) return null;
    const a = sp.make(0, k), b = sp.make(k, sp.n);
    // Build 44 (5): Herkunft der Teile merken – landen beide auf derselben Seite, fügt vereint() sie wieder zusammen
    const t = u.teil && u.teil.b - u.teil.a === sp.n ? u.teil : { sp, a: 0, b: sp.n };
    const teil = (x, y) => ({ sp: t.sp, a: t.a + x, b: t.a + y });
    return [{ ...u, node: a, h: hBis(k), teil: teil(0, k) }, { ...u, node: b, h: hTeil(k, sp.n), glue: false, teil: teil(k, sp.n) }];
  };
  const vereint = page => {
    const out = [];
    page.forEach(x => {
      const v = out[out.length - 1];
      if (!(x.teil && v?.teil && v.teil.sp === x.teil.sp && v.teil.b === x.teil.a)) return out.push(x);
      const { sp, a } = v.teil, b = x.teil.b;
      const node = a === 0 && b === sp.n ? sp.org : sp.make(a, b);
      out[out.length - 1] = { ...v, node, h: v.h + x.h, teil: { sp, a, b } };
    });
    return out;
  };
  // Build 44 (6): Beginnt eine Seite mit einer Teilaufgabe, deren gemeinsamer Auftrag oben ausgelassen ist, steht er hier wieder
  const mitAuftrag = x => {
    const tp = x.box === 'list' && x.node.querySelector?.(':scope > .hb-qh > template.hb-voll');
    if (!tp) return x;
    const node = x.node.cloneNode(true);
    const qh = node.querySelector(':scope > .hb-qh'), v = qh.querySelector(':scope > template.hb-voll');
    let p = qh.querySelector(':scope > .hb-p');
    if (!p) {
      p = document.createElement('div');
      p.className = 'hb-p';
      qh.querySelector(':scope > .n').after(p);
    }
    p.innerHTML = v.innerHTML;
    v.remove();
    qh.classList.remove('same');
    return { ...x, node, h: hOf(node) };
  };
  const splittable = x => x && x.box === 'list' && (x.node.classList?.contains('hb-q') || x.node.classList?.contains('hb-reading'));
  // Teilbare Einheit eines Blocks: die letzte Aufgabe/der letzte Lesetext; danach angeheftete Einheiten (Quellenzeile).
  const cut = (b, room) => {
    let idx = -1;
    for (let i = b.length - 1; i >= 0; i--) if (splittable(b[i])) { idx = i; break; }
    if (idx < 0) return null;
    const pre = b.slice(0, idx).reduce((s, x) => s + x.h, 0);
    const parts = splitQ(b[idx], room - pre);
    return parts && { head: [...b.slice(0, idx), parts[0]], rest: parts[1] ? [parts[1], ...b.slice(idx + 1)] : b.slice(idx + 1), last: b[idx] };
  };
  // Build 34 · Druck (P4-04/P4-29): Schreiblinien kürzen (höchstens 25 %), wenn die Aufgabe dann noch auf diese Seite passt –
  // besser als die ganze Aufgabe auf die nächste Seite zu schieben und eine halbleere Seite zu lassen.
  const kuerze = (b, room) => {
    const idx = b.findIndex(x => x.box === 'list' && x.node.classList?.contains('hb-q'));
    if (idx < 0 || b.slice(idx + 1).some(x => !x.stick)) return null;
    const x = b[idx];
    const n = x.node.querySelectorAll(':scope > .hb-line').length;
    if (n < 4) return null;
    const { sp, h: H } = teilerVon(x.node);
    if (!sp || sp.n !== n) return null;
    const rest = b.reduce((s, y, i) => s + (i === idx ? 0 : y.h), 0);
    for (let k = n - 1; k >= Math.ceil(n * 0.75); k--) {
      const a = sp.make(0, k);
      const h = (H[[hb.className, 'teil', 0, k]] ??= hOf(a));
      if (rest + h <= room) return [...b.slice(0, idx), { ...x, node: a, h, kurz: true }, ...b.slice(idx + 1)];
    }
    return null;
  };
  const split = ({ headH, headH2, blocks }, opt = {}) => {
    const out = [];
    let cur = [], used = 0, cap = INNER - footH - headH, phase = null;
    // Build 38 (P1-4): opt.caps[Seite] begrenzt den Platz einer Seite (Ausgleich eines zu kleinen Rests auf der Folgeseite)
    const capFor = c => (opt.caps && opt.caps[out.length] !== undefined ? Math.min(c, opt.caps[out.length]) : c);
    cap = capFor(cap);
    const fills = [], useds = [];
    blocks = blocks.slice();
    for (let bi = 0; bi < blocks.length; bi++) {
      let b = blocks[bi];
      let bh = b.reduce((s, x) => s + x.h, 0);
      if (list && used + bh > cap && !b[0].brk) {
        const k = kuerze(b, cap - used);
        if (k) {
          b = k;
          bh = b.reduce((s, x) => s + x.h, 0);
        }
      }
      // Passt der Block nicht mehr, ist aber noch viel Platz (oder ist er länger als eine Seite)? Dann teilen.
      if (list && used + bh > cap && !b[0].brk) {
        const room = cap - used;
        const big = b.find(splittable);
        // Kurze Übungen (bis knapp die Hälfte einer Seite) bleiben zusammen: lieber auf die nächste Seite als zerteilt.
        const short = big && big.h <= capRun * 0.45 && !opt.teilen;
        if (big && ((room > Math.max(mmPx(30), cap * 0.18) && !short) || bh > capRun * 0.9)) {
          const c = cut(b, cur.length || used ? room : cap);
          if (c) {
            b = c.head;
            if (c.rest.length) blocks.splice(bi + 1, 0, c.rest);
            bh = b.reduce((s, x) => s + x.h, 0);
          }
        }
      }
      // Neues Blatt (Arbeitsblatt-Mappe) beginnt immer auf einer neuen Seite.
      if ((used + bh > cap || b[0].brk) && cur.length) {
        out.push(cur);
        fills.push(b[0].brk ? 1 : used / cap); // Seitenende vor einem neuen Blatt der Mappe zählt nicht
        useds.push(used);
        cur = [];
        used = 0;
        cap = capFor(b[0].brk ? INNER - footH - headH2 : capRun);
        // Abschnitt (Hörblatt) läuft auf der neuen Seite weiter: Überschrift ohne Zusatz wiederholen.
        if (phase && b[0].box === 'list' && !b[0].glue && !b[0].brk) {
          cur.push({ ...phase, repeat: true });
          used += phase.h;
        }
        const erste = mitAuftrag(b[0]);
        if (erste !== b[0]) {
          b = [erste, ...b.slice(1)];
          bh = b.reduce((s, x) => s + x.h, 0);
        }
      }
      // Auch auf einer frischen Seite zu lang (z. B. Überschrift + langer Lesetext): hier teilen.
      if (list && used + bh > cap) {
        const c = cut(b, cap - used);
        if (c) {
          b = c.head;
          if (c.rest.length) blocks.splice(bi + 1, 0, c.rest);
          bh = b.reduce((acc, x) => acc + x.h, 0);
        }
      }
      // Passt es dann noch immer nicht: angeheftete Einheiten am Ende (Quellenblock, Tabellenfuß) lösen und auf die
      // nächste Seite geben – nie über den Seitenrand hinaus (P1-03).
      if (used + bh > cap && b.length > 1 && b[b.length - 1].stick) {
        let k = b.length;
        while (k > 1 && b[k - 1].stick && used + b.slice(0, k).reduce((acc, x) => acc + x.h, 0) > cap) k--;
        while (k > 1 && b[k - 1].stick) k--;
        if (k < b.length) {
          blocks.splice(bi + 1, 0, b.slice(k).map((x, i) => (i ? x : { ...x, stick: false })));
          b = b.slice(0, k);
          bh = b.reduce((acc, x) => acc + x.h, 0);
        }
      }
      // Immer noch zu lang (z. B. großer Merkkasten + unteilbare Zuordnung): die Klammer lösen – vorne, was passt
      // (nie mit einer Überschrift am Seitenende), der Rest auf die nächste Seite.
      if (used + bh > cap && b.length > 1) {
        const heading = x => x.node.classList?.contains('hb-phase') || x.node.classList?.contains('hb-auftrag');
        let k = b.length - 1;
        while (k > 0 && (used + b.slice(0, k).reduce((acc, x) => acc + x.h, 0) > cap || heading(b[k - 1]))) k--;
        if (k > 0) {
          blocks.splice(bi + 1, 0, b.slice(k).map((x, i) => (i ? x : { ...x, glue: false, stick: false })));
          b = b.slice(0, k);
          bh = b.reduce((acc, x) => acc + x.h, 0);
        }
      }
      for (const x of b) if (x.box === 'list' && x.node.classList?.contains('hb-phase') && !x.node.classList.contains('hb-ex-title') && !x.node.classList.contains('hb-sheet')) phase = x;
      for (const x of b) if (x.box === 'list' && x.node.classList?.contains('hb-sheet')) phase = null;
      cur.push(...b);
      used += bh;
    }
    out.push(cur);
    useds.push(used);
    out.forEach((page, i) => (out[i] = vereint(page)));
    return { out, fill: used / cap, low: Math.min(1, ...fills), useds };
  };
  /* Build 38 · Druck Runde 6 (P1-4): Seitenende eines Blatts (letzte Seite bzw. Seite vor einem neuen Blatt der Mappe) ohne
     Rest: Stehen dort nur Quellen, nur die Wiederholung einer Überschrift oder weniger als etwa fünf Zeilen Inhalt (unter
     50 mm, z. B. „continua“ mit zwei Zeilen), wird auf der Seite davor weniger gesetzt – so viel, dass die Folgeseite einen sinnvollen
     Teil trägt, die Seite davor aber mindestens 74 % gefüllt bleibt und die Seitenzahl gleich bleibt. */
  const SRC = x => x.box === 'src' || x.node.classList?.contains('hb-srcl') || x.node.classList?.contains('hb-srck-li');
  const tailBad = (p, i) => {
    const page = p.out[i];
    const endOfSheet = i === p.out.length - 1 || (p.out[i + 1] && p.out[i + 1][0] && p.out[i + 1][0].brk);
    if (!i || !endOfSheet || page[0]?.brk) return false;
    const content = page.filter(x => !SRC(x) && !x.repeat);
    const h = content.reduce((s, x) => s + x.h, 0);
    return !content.length || h < mmPx(50);
  };
  const ausgleich = (p, teilen) => {
    for (let i = 1; i < p.out.length; i++) {
      if (!tailBad(p, i)) continue;
      const vor = i - 1;
      const capVor = vor === 0 ? INNER - footH - measure().headH : capRun;
      for (let c = p.useds[vor] - mmPx(6); c >= capVor * 0.74; c -= mmPx(6)) {
        const q = split(measure(), { teilen: true, caps: { ...(p.caps || {}), [vor]: c } });
        // keine andere Seite darf dadurch zu leer werden (Mindestfüllung wie die Prüfung R7: 74 %)
        if (q.out.length <= p.out.length && !tailBad(q, i) && q.useds[vor] / capVor >= 0.74) {
          q.caps = { ...(p.caps || {}), [vor]: c };
          p = q;
          break;
        }
      }
    }
    return p;
  };
  let plan = split(measure());
  // Verdichtet probieren, sobald es mehr als eine Seite ist; nur übernehmen, wenn es Seiten spart (Kopierkosten).
  // Build 33 · Druck: danach auch kurze Übungen an Zeilengrenzen teilen (je Teil mindestens zwei Zeilen) – ebenfalls nur,
  // wenn es eine Seite spart. Reihenfolge: normal, dicht, geteilt, dicht + geteilt; bei Gleichstand das Erste.
  if (plan.out.length > 1) {
    // Stufe 2 (noch engere Abstände) nur, wenn sie eine Seite spart.
    const tries = [[0, true], [1, false], [1, true], [2, false], [2, true]];
    const stufe = d => (hb.classList.toggle('dense', d >= 1), hb.classList.toggle('dense2', d >= 2));
    let best = { plan, dense: 0, teilen: false };
    for (const [dense, teilen] of tries) {
      stufe(dense);
      const p = split(measure(), { teilen });
      // Gleich viele Seiten, aber eine vordere Seite unter 70 % gefüllt: die Fassung nehmen, die die vorderen Seiten besser füllt.
      // (72 %: Hier zählen auch die Abstände am Seitenende; sichtbar sind das 70 %.)
      if (p.out.length < best.plan.out.length || (dense < 2 && p.out.length === best.plan.out.length && best.plan.low < 0.72 && p.low > best.plan.low + 0.05)) best = { plan: p, dense, teilen };
    }
    plan = best.plan;
    stufe(best.dense);
    // Bleibt von einem langen Schreibauftrag (ab 8 Linien) nur ein Rest auf der letzten Seite: bis zu zwei Linien weniger,
    // wenn das eine Seite spart (Kopierkosten; mindestens 6 Linien bleiben).
    const lang = list && [...list.children].reverse().find(li => li.querySelectorAll(':scope > .hb-line').length >= 8);
    if (lang) {
      const weg = [];
      for (let k = 1; k <= 2; k++) {
        const l = [...lang.querySelectorAll(':scope > .hb-line')].pop();
        weg.push([l, l.nextSibling]);
        l.remove();
        const p = split(measure(), { teilen: best.teilen });
        if (p.out.length < plan.out.length) {
          plan = p;
          weg.length = 0;
          break;
        }
      }
      weg.reverse().forEach(([l, n]) => lang.insertBefore(l, n));
    }
    plan = ausgleich(plan, best.teilen);
  }
  // Build 29 (D28-09): laufender Kopf in einer Zeile – lange Titel an einer Trennstelle („, “ „ · “ „: “) bzw. am Wortende kürzen, ohne „…“
  const kurzTitel = t => {
    if (t.length <= 60) return t;
    const cut = Math.max(t.lastIndexOf(', ', 60), t.lastIndexOf(' · ', 60), t.lastIndexOf(': ', 60));
    let k = (cut > 20 ? t.slice(0, cut) : t.slice(0, t.lastIndexOf(' ', 60) > 20 ? t.lastIndexOf(' ', 60) : 60)).replace(/[\s,:·]+$/, '');
    // Build 34 · Druck (P4-16): keine offene Klammer – vor „(“ kürzen
    const offen = k.lastIndexOf('(');
    if (offen > k.lastIndexOf(')')) k = k.slice(0, offen).replace(/[\s,:·]+$/, '');
    return k;
  };
  const title = esc(kurzTitel((hb.querySelector('h1')?.textContent || '').trim()));
  // Ab Seite 2: Kurztitel links, rechts das Namensfeld (lose Blätter bleiben zuordenbar); Lösungen ohne Namensfeld.
  const nameLbl = hb.dataset.name || '';
  const kind = esc(hb.querySelector('.hb-top span')?.textContent || '');
  const N = plan.out.length;
  // Build 34 · Druck (P4-06): Blatt je Seite (Mappe mit mehreren Blättern): eigene Zählung „Blatt 2 · Seite 1 von 2“
  const blattOf = [];
  let bl = 0;
  plan.out.forEach(units => {
    if (units[0] && units[0].brk) bl++;
    blattOf.push(Math.max(1, bl));
  });
  const blattName = k => (list.querySelectorAll(':scope > li.hb-sheet')[k - 1]?.textContent || '').trim();
  const made = plan.out.map((units, n) => {
    const pg = document.createElement('div');
    pg.className = 'paper pg hbp';
    const h = hb.cloneNode(false);
    pg.append(h);
    const neuesBlatt = blattWechsel && n > 0 && units[0] && units[0].brk;
    if (n === 0) head.forEach(e => h.append(e.cloneNode(true)));
    else if (neuesBlatt) head.forEach(e => e !== sessionEl && h.append(e.cloneNode(true)));
    else h.insertAdjacentHTML('beforeend', `<div class="hb-run"><span>${title}${blattWechsel ? ` · ${esc(blattName(blattOf[n]))}` : ''}</span>${nameLbl ? `<span class="hb-run-name">${esc(nameLbl)}<i></i></span>` : `<span>${kind}</span>`}</div>`);
    // Build 38 (P2-5): Kopf eines Blatts der Mappe mit dessen eigenen Niveaus
    const blattLi = blattWechsel && (n === 0 || neuesBlatt) ? units.find(x => x.node.classList?.contains('hb-sheet')) : null;
    if (blattLi && blattLi.node.dataset.top && h.querySelector('.hb-top > b')) h.querySelector('.hb-top > b').textContent = blattLi.node.dataset.top;
    let box = '', cont = null, table = null;
    for (const x of units) {
      if (x.box === 'keyfoot') { table.append(x.node.cloneNode(true)); continue; }
      if (x.box !== box) {
        box = x.box;
        if (box === 'list') h.append((cont = list.cloneNode(false)));
        else if (box === 'key') {
          table = key.cloneNode(false);
          table.append(key.tHead.cloneNode(true), (cont = document.createElement('tbody')));
          h.append(table);
        } else if (box === 'tr') h.append((cont = tr.cloneNode(false)));
        else if (box === 'src') h.append((cont = src.cloneNode(false)));
        else cont = h;
      }
      const c = x.node.cloneNode(true);
      if (x.repeat) c.classList.add('hb-cont');
      cont.append(c);
    }
    pg.insertAdjacentHTML('beforeend', docFooter());
    const imBlatt = blattOf.filter((b, i) => b === blattOf[n] && i <= n).length;
    const proBlatt = blattOf.filter(b => b === blattOf[n]).length;
    pg.lastElementChild.insertAdjacentHTML('beforeend', `<span class="doc-pn">${blattWechsel ? `${esc(blattName(blattOf[n]))} · ${druckSeite(L, imBlatt, proBlatt)}` : druckSeite(L, n + 1, N)}</span>`);
    return pg;
  });
  pages.replaceChildren(...made);
  // Build 38 · Druck Runde 6 (P2-2): Notizlinien zu einem langen Text (Linienpapier) füllen den Rest ihrer Seite – kein leerer
  // Raum unter sechs Linien. Gemessen an der fertigen Seite (gleiche Regeln in Vorschau und Druck).
  const fl = {};
  made.forEach((pg, i) => pg.querySelectorAll('.hb-list > li:has(> .hb-line.hb-fl)').forEach(li => (fl[li.dataset.no || ''] = [pg, li])));
  const fillUp = (pg, li) => {
    const ft = pg.querySelector(':scope > .doc-foot');
    const hbEl = pg.querySelector(':scope > .hb');
    const last = [...li.querySelectorAll(':scope > .hb-line')].pop();
    if (!ft || !hbEl || !last) return;
    const bottom = Math.max(...[...hbEl.children].map(c => c.getBoundingClientRect().bottom));
    const k = Math.floor((ft.getBoundingClientRect().top - mmPx(DRUCK_MM.fussAbstand) - bottom - 3) / mmPx(9));
    for (let j = 0; j < k; j++) last.insertAdjacentHTML('afterend', '<div class="hb-line hb-fl"></div>');
  };
  Object.values(fl).forEach(([pg, li]) => {
    fillUp(pg, li);
    // Reichen die Linien jetzt für den ganzen Text (etwa 10 Wörter je Linie), wird hier geschrieben: kein Hinweis auf
    // Linienpapier, die Linien heißen wieder „Deine Antwort“.
    const paperP = [...pages.querySelectorAll(`.hb-list > li${li.dataset.no ? `[data-no="${CSS.escape(li.dataset.no)}"]` : ''} > .hb-paper`)].pop();
    const all = li.dataset.no ? pages.querySelectorAll(`.hb-list > li[data-no="${CSS.escape(li.dataset.no)}"] > .hb-line.hb-fl`).length : li.querySelectorAll(':scope > .hb-fl').length;
    if (paperP && all >= Math.ceil((+paperP.dataset.w || 0) / 10)) {
      const own = paperP.parentElement;
      own.querySelector(':scope > .hb-notes-h')?.remove();
      const lbl = own.querySelector(':scope > .hb-qh-lines .hb-fts');
      if (lbl && typeof hbLbl === 'function') lbl.textContent = hbLbl(L).ans;
      paperP.remove();
      fillUp(pg, li);
    }
  });
  // Schreiblinien, die auf die letzte Seite weiterlaufen und dort allein stehen (nur „continua“ und wenige Linien):
  // Rest dieser Seite ebenfalls mit Linien füllen – die Seite wird ohnehin gedruckt.
  const lastPg = made[made.length - 1];
  const items = lastPg ? [...lastPg.querySelectorAll('.hb-list > li')].filter(li => !li.matches('.hb-srcl, .hb-srck-li')) : [];
  if (made.length > 1 && items.length === 1 && items[0].matches('.hb-q-cont') && items[0].querySelector(':scope > .hb-line') && !items[0].querySelector(':scope > :not(.hb-line, .hb-qh)'))
    fillUp(lastPg, items[0]);
}
window.addEventListener('resize', dlgFit);
/* Build 32 · Druck: Seitenränder 0 nur für die Blätter (jedes Blatt bringt seinen Rand mit). Die Regel gilt nur, solange
   die Vorschau offen ist – andere Drucke (Schulleitung, Elterngespräch) behalten ihre @page-Ränder. Chromium und Firefox
   nutzen zusätzlich die benannte Seite „theisblatt“ aus app.css. */
function dlgPageRule() {
  let st = document.getElementById('druck-seite');
  if (!st) {
    st = document.createElement('style');
    st.id = 'druck-seite';
    document.head.append(st);
  }
  const on = document.body.classList.contains('previewing-teaching') || document.body.classList.contains('printing-teaching');
  st.textContent = on && document.querySelector('#teaching-print .pages > .paper.pg') ? '@page { size: A4; margin: 0; }' : '';
}
window.addEventListener('beforeprint', dlgPageRule);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-dlg-side]');
  const sheet = document.getElementById('teaching-print');
  if (b && sheet) { const on = sheet.classList.toggle('side-open'); b.setAttribute('aria-expanded', String(on)); b.textContent = on ? 'Fertig' : 'Anpassen'; setTimeout(dlgFit, 50); }
});
/* Design und Schrift ändern Zeilenhöhen: Seiten neu aufteilen. */
function dlgRelayout() {
  if (docCurrent && docCurrent.kind === 'listening') printTeaching(docCurrent.solutions);
  else if (docCurrent && docCurrent.kind === 'vocab' && typeof renderVocabDoc === 'function') renderVocabDoc();
  // Build 38 (Runde 6): sonst dieselbe Vorschau neu aufbauen – Zeilenhöhen ändern sich mit der Schrift (z. B. Lora lädt nach)
  else if (dlgLast && document.querySelector('#teaching-print .pages > .paper .hb')) dlgShow(dlgLast);
  else dlgStyle($('teaching-print'));
}
const dlgBlock = (h, inner) => `<section class="dlg-block"><h4>${h}</h4>${inner}</section>`;

renderVocabDoc = function () {
  const x = contentList('vocabulary').find(x => x.id === docCurrent.id);
  const avail = docColumnsFor(x);
  const test = docState.layout !== 'list';
  // Build 43 (V1): Anzahl, Neu mischen, Test oder Lösungsblatt – nur beim Test
  const t = test ? docTestStand(x) : null;
  const sizes = test ? DOC_TEST_N.filter(n => n < docTestWoerter(x).length) : [];
  const testBlock = test
    ? dlgBlock('Blatt', dlgSeg('data-doc-loes', 'doc-loes', [[0, 'Test'], [1, 'Lösungsblatt']], t.loesung ? 1 : 0)) +
      dlgBlock('Wörter', (sizes.length ? dlgSeg('data-doc-n', 'doc-n', [[0, 'alle'], ...sizes.map(n => [n, String(n)])], t.n) : '') + `<button type="button" class="button secondary doc-mix" data-doc-mix>${icon('wuerfeln')}<span>Neu mischen</span></button>`)
    : '';
  // L41-07: Der Test hat eigene Spalten; nur solche, die die Lösung nicht zeigen (docs.js DOC_TEST_COLS)
  const spalten = test ? avail.filter(([k]) => DOC_TEST_COLS[docState.layout].includes(k)) : avail;
  const an = k => (test ? docState.testCols : docState.cols).includes(k) || k === 'target';
  const side =
    dlgBlock('Ausgabe', dlgSeg('data-doc-layout', 'doc-layout', DOC_LAYOUTS(x).map(([k, l], i) => [k, l, ['Zum Lernen', 'Zielsprache leer, mit Namensfeld', 'Deutsch leer, mit Namensfeld'][i]]), docState.layout)) +
    testBlock +
    (spalten.length ? dlgBlock(test ? 'Zusätzliche Spalten' : 'Spalten', spalten.map(([k, l]) => `<label class="dlg-check"><input type="checkbox" data-doc-col="${k}" ${an(k) ? 'checked' : ''} ${k === 'target' ? 'disabled' : ''}><span>${l}</span></label>`).join('')) : '') +
    dlgBlock('Gestaltung', dlgDesigns());
  const offen = $('teaching-print')?.classList.contains('side-open') && document.body.classList.contains('previewing-teaching');
  dlgShow({ title: x.title.replace(/^Wortschatz · /, ''), side, paper: vocabDocHTML(x) });
  // Auf schmalen Geräten bleibt „Anpassen“ offen, wenn darin etwas geändert wurde
  if (offen) {
    $('teaching-print').classList.add('side-open');
    const b = $('teaching-print').querySelector('[data-dlg-side]');
    if (b) b.setAttribute('aria-expanded', 'true'), (b.textContent = 'Fertig');
    dlgFit();
  }
  // Build 43 (L41-02/V1): Wörter und Seiten über der Vorschau, vor dem Drucken sichtbar
  $('teaching-print').querySelector('.dlg-prev')?.insertAdjacentHTML('afterbegin', `<p class="doc-zahl" role="status">${docZahl(x)}</p>`);
};
function printTeaching(solutions) {
  const x = findTask(teacherLessonId);
  if (!x) return;
  hbOpt.solutions = !!solutions;
  hbOpt.compact = solutions === 2;
  docCurrent = { kind: 'listening', solutions };
  const side =
    dlgBlock('Ausgabe', dlgAusgabe('data-hb="mode"', 'hb-mode', solutions === 2 ? 2 : solutions ? 1 : 0)) +
    dlgBlock('Sprache der Anweisungen', dlgSeg('data-instr="pref"', 'instr', [['target', 'Zielsprache'], ['de', 'Deutsch']], instrPref)) +
    dlgBlock('Gestaltung', dlgDesigns()) +
    dlgBlock(
      'Zusätze',
      dlgZusaetze(
        [x],
        x.kind === 'grammar'
          ? x.grammar?.rule
            ? `<label class="dlg-check"><input type="checkbox" data-hb-opt="rule" ${(typeof hbRuleOn === 'function' ? hbRuleOn(x) : hbOpt.rule !== false) ? 'checked' : ''}><span>Merkkasten mitdrucken</span></label>`
            : ''
          : `<label class="dlg-check"><input type="checkbox" data-hb-opt="link" ${hbOpt.link ? 'checked' : ''}><span>Link zum Anhören aufdrucken</span></label>${transcriptShown(x) ? `<label class="dlg-check"><input type="checkbox" data-hb-opt="transcript" ${hbOpt.transcript ? 'checked' : ''}><span>Transkript bei den Lösungen</span></label>` : ''}`
      )
    );
  if ($('teaching-dialog')?.open) $('teaching-dialog').close();
  dlgShow({ title: typeof druckTitel === 'function' ? druckTitel(x.title) : x.title, side, paper: hbHTML(x, !!solutions) });
};
document.addEventListener('change', e => {
  const t = e.target;
  if (t.matches('input[data-doc="design"]')) {
    docState.design = t.value; saveDocState(); dlgRelayout();
  } else if (t.matches('input[data-doc-opt]')) {
    docState[t.dataset.docOpt] = t.checked; saveDocState(); dlgRelayout();
  } else if (t.matches('input[data-hb="mode"]')) printTeaching(Number(t.value));
  else if (t.matches('input[data-instr="pref"]')) { setInstrPref(t.value); printTeaching(docCurrent && docCurrent.solutions); }
});

/* Dateiname für PDF und Druck: „daje – Titel – Art.pdf“ (Art: Aufgabenblatt, Lösungen …) */
function dlgFileName() {
  const sheet = $('teaching-print');
  const title = (sheet?.dataset.title || 'Arbeitsblatt').trim();
  const art = sheet?.querySelector('.hb-top span, .doc-head span');
  const kind = (art?.dataset.art || art?.textContent || '').trim(); // data-art: ohne Gesamtpunkte im Dateinamen
  const name = ['daje', title, kind && !title.includes(kind) ? kind : ''].filter(Boolean).join(' - ');
  // Build 10 (L16): nur ASCII im Dateinamen – mit „·“ oder Umlauten hieß die Datei in Chromium sonst „download“ ohne Endung
  const ascii = name
    .replace(/\s*·\s*/g, ' - ')
    .replace(/[ÄäÖöÜü]/g, c => ({ Ä: 'Ae', ä: 'ae', Ö: 'Oe', ö: 'oe', Ü: 'Ue', ü: 'ue' })[c])
    .replace(/ß/g, 'ss')
    .replace(/[’‘]/g, "'")
    .replace(/[–—]/g, '-')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7e]/g, '');
  return ascii.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').replace(/(?: - )+/g, ' - ').trim().slice(0, 140) || 'daje';
}
const dlgLoad = src =>
  new Promise((ok, fail) => {
    if (document.querySelector(`script[data-lib="${src}"]`)) return ok();
    const s = document.createElement('script');
    s.src = src;
    s.dataset.lib = src;
    s.onload = ok;
    s.onerror = () => fail(new Error('Laden fehlgeschlagen: ' + src));
    document.head.append(s);
  });
/* PDF direkt speichern, ohne Druckdialog: jede A4-Seite der Vorschau wird als Bild in hoher Auflösung
   in eine PDF übernommen (gleiches Aussehen wie die Vorschau; Text nicht markierbar). */
async function dlgSavePdf(btn) {
  // Build 32 · Druck: Im Browser entsteht das PDF über den Druckweg – mit markierbarem, scharfem Text und genau den
  // Seiten der Vorschau. Nur in der iPhone-/iPad-App (WKWebView, Druckränder des Geräts) bleibt das Bild der Vorschau.
  if (!window.DAJE_NATIVE) {
    toast('Im Druckdialog „Als PDF sichern“ bzw. „Ziel: Als PDF speichern“ wählen.');
    document.querySelector('#teaching-print [data-portal="do-print"]')?.click();
    return;
  }
  const sheet = $('teaching-print');
  const wrap = sheet && sheet.querySelector('.pages');
  if (!wrap) return;
  const label = btn ? btn.innerHTML : '';
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'PDF wird erstellt …';
  }
  const zoom = wrap.style.zoom;
  try {
    await Promise.all([dlgLoad('vendor/html2canvas-pro-2.4.5.min.js'), dlgLoad('vendor/jspdf-2.5.2.umd.min.js')]);
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    wrap.style.zoom = 1;
    const pdf = new window.jspdf.jsPDF({ orientation: 'p', unit: 'mm', format: 'a4', compress: true });
    const papers = [...wrap.querySelectorAll(':scope > .paper')];
    const paged = papers.every(p => p.classList.contains('pg'));
    let first = true;
    const addCanvas = c => {
      if (!first) pdf.addPage();
      first = false;
      pdf.addImage(c.toDataURL('image/jpeg', 0.85), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
    };
    // Build 9 (N4): Im geklonten Dokument von html2canvas fehlte gelegentlich das Stylesheet (erste Seite des zweiten PDFs
    // unformatiert, ohne Lösungskreuze). Deshalb die Regeln der eigenen Stylesheets direkt als <style> in den Klon legen
    // und prüfen, ob die Seite gestaltet ankommt; sonst einmal neu zeichnen.
    const cssText = (() => {
      try {
        return [...document.styleSheets]
          .filter(s => !s.href || new URL(s.href, location.href).origin === location.origin)
          .map(s => [...s.cssRules].map(r => r.cssText).join('\n'))
          .join('\n');
      } catch {
        return '';
      }
    })();
    const shoot = async p => {
      let styled = true;
      const c = await window.html2canvas(p, {
        scale: 2,
        backgroundColor: '#ffffff',
        useCORS: true,
        logging: false,
        onclone: doc => {
          if (cssText) {
            const st = doc.createElement('style');
            st.textContent = cssText;
            doc.head.append(st);
          }
          // Gestaltet? app.css setzt den Seitenrand des body auf 0 (Browser-Standard: 8 px) und die A4-Seite als Flexbox.
          const view = doc.defaultView;
          const cp = doc.querySelectorAll('#teaching-print .pages > .paper')[papers.indexOf(p)];
          if (view) styled = view.getComputedStyle(doc.body).marginTop === '0px' && (!cp || !cp.classList.contains('pg') || view.getComputedStyle(cp).display === 'flex');
        }
      });
      return { c, styled };
    };
    for (const p of papers) {
      let { c, styled } = await shoot(p);
      if (!styled) {
        await new Promise(r => setTimeout(r, 300));
        ({ c, styled } = await shoot(p));
      }
      if (!styled) throw new Error('Seite ohne Gestaltung');
      if (paged) addCanvas(c);
      else {
        // Ohne Seitenaufteilung: in A4-hohe Abschnitte schneiden
        const pageH = Math.round((c.width * 297) / 210);
        for (let y = 0; y < c.height; y += pageH) {
          const part = document.createElement('canvas');
          part.width = c.width;
          part.height = pageH;
          const g = part.getContext('2d');
          g.fillStyle = '#fff';
          g.fillRect(0, 0, part.width, part.height);
          g.drawImage(c, 0, -y);
          addCanvas(part);
        }
      }
    }
    // Selbst speichern (fester Dateiname, auch in Safari und auf dem iPad)
    const blob = pdf.output('blob');
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = dlgFileName() + '.pdf';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  } catch (err) {
    toast('PDF konnte nicht erstellt werden. Bitte „Drucken“ und dort „Als PDF sichern“ verwenden.');
    console.warn(err);
  } finally {
    wrap.style.zoom = zoom;
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = label;
    }
  }
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-dlg-pdf]');
  if (b) dlgSavePdf(b);
});
