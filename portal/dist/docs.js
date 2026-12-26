'use strict';
/*
 * Dokumente: Wortlisten und Aufgabenblätter als PDF (Browserdruck) oder Word-Datei,
 * mit wählbaren Spalten und Dokument-Designs.
 */
const DOC_BRAND = 'daje';
// Build 32 · Druck: drei Gestaltungen, nur mitgelieferte Schriften (Inter, Atkinson Hyperlegible, Lora), schwarz-weiß.
// Schlüssel bleiben (gespeicherte Wahl „schlicht“/„klassisch“ wirkt weiter); „heft“ und Altwerte → Standard.
const DOC_DESIGNS = [
  ['schlicht', 'Standard', 'Inter, sachlich und kompakt'],
  ['leicht', 'Leicht lesbar', 'Atkinson Hyperlegible, etwas größer, mehr Zeilenabstand'],
  ['klassisch', 'Klassisch', 'Lora für Titel und Lesetexte, wie im Buch']
];
// Nicht mehr wählbar (Build 32): Die Seitenaufteilung soll auf jedem Gerät gleich sein; Systemschriften fehlen oft.
const DOC_COLUMNS = [
  ['target', 'Zielsprache'],
  ['de', 'Deutsch'],
  ['ipa', 'Lautschrift'],
  ['definition', 'Erklärung'],
  ['example', 'Beispiel'],
  ['usage', 'Hinweis'],
  ['contrast', 'Unterscheide'],
  ['synonyms', 'Synonyme (≈)'],
  ['antonyms', 'Gegenteil (↔)'],
  ['family', 'Wortfamilie'],
  ['related', 'Verwandte Wörter'],
  ['image', 'Bild']
];
// font/accent: nur noch gespeichert (Build 32); points/zeilen: Zusätze im Anpassen-Dialog (Build 33); layout: Wortliste oder Testfassung;
// cols: Spalten der Wortliste; testCols: Zusatzspalten des Tests (Build 43, L41-07 – getrennt, damit kein Beispielsatz aus der Liste in den Test gerät)
let docState = { design: 'schlicht', font: 'auto', accent: 'schwarz', layout: 'list', cols: ['target', 'de'], testCols: [], points: true, zeilen: true };
try {
  Object.assign(docState, JSON.parse(localStorage.getItem('ripassa-doc-v1') || '{}'));
} catch {
  /* ohne Speicher */
}
if (!['list', 'test-de', 'test-it'].includes(docState.layout)) docState.layout = 'list';
if (!Array.isArray(docState.cols)) docState.cols = ['target', 'de'];
if (!Array.isArray(docState.testCols)) docState.testCols = [];
if (!DOC_DESIGNS.some(d => d[0] === docState.design)) docState.design = 'schlicht';
const saveDocState = () => {
  try {
    localStorage.setItem('ripassa-doc-v1', JSON.stringify(docState));
  } catch {
    /* ohne Speicher */
  }
};

function docFooter() {
  const logo = $('brand-logo')?.innerHTML || 'theisapps';
  // Build 32 · Druck: links das theis-Logo und „© 2026“, rechts die Seitenzahl (fügt die Seitenaufteilung an)
  return `<footer class="doc-foot"><span class="doc-marke"><span class="doc-logo">${logo}</span><span class="doc-c">© 2026</span></span></footer>`;
}
function docColumnsFor(x) {
  const has = k =>
    k === 'target' || k === 'de' || x.entries.some(w => (k === 'definition' ? w.definition : k === 'example' ? w.example : w[k]));
  return DOC_COLUMNS.filter(([k]) => has(k)).map(([k, l]) => (k === 'target' ? [k, portalLang(x.language)] : [k, l]));
}
/* Build 43 (L41-07): Der Test zeigt nie die Lösung. Je Richtung sind nur Spalten erlaubt, die sie nicht enthalten
   können (Beispiel, Lautschrift, Synonyme, Wortfamilie … zeigen das italienische Wort oder seinen Stamm; Hinweis und
   Unterscheide die deutsche Bedeutung). Kommt das Wort trotzdem vor (in einer Erklärung), steht dort „…“. */
const DOC_TEST_COLS = { 'test-de': ['definition', 'image'], 'test-it': ['ipa', 'definition', 'example', 'synonyms', 'antonyms', 'family', 'image'] };
const docNorm = t => String(t || '').toLocaleLowerCase('de').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const DOC_KLEIN = new Set('il lo la gli le un una uno di da in con su per che non si mi ti ci vi ne ed al del der die das den dem des ein eine sich und oder etwas jemand'.split(' '));
function docStaemme(texte) {
  const alle = docNorm(texte.join(' ')).match(/[\p{L}]+/gu) || [];
  const woerter = alle.filter(w => w.length > 1 && !DOC_KLEIN.has(w));
  return [...new Set(woerter.length ? woerter : alle)].map(w => {
    const verb = w.length >= 6 && /(?:are|ere|ire|rsi)$/.test(w) ? w.replace(/(?:ar|er|ir)?si$|(?:are|ere|ire)$/, '') : '';
    const st = verb.length >= 3 ? verb : w.length >= 5 ? w.replace(/[aeiou]$/, '') : w;
    return { w, st: st.length >= 4 || verb ? st : '' };
  });
}
function docOhneLoesung(w, text, layout) {
  const st = docStaemme(layout === 'test-de' ? [w.target] : w.translations);
  if (layout === 'test-it') {
    // Italienischer Text: nur ein deutsches Wort, das nicht ohnehin im abgefragten Wort steht
    const t = new Set(docNorm(w.target).match(/\p{L}+/gu) || []);
    return String(text || '').replace(/[\p{L}\p{M}]+/gu, x => (st.some(s => s.w.length > 3 && s.w === docNorm(x) && !t.has(s.w)) ? '…' : x)).replace(/…\./g, '…');
  }
  return String(text || '').replace(/[\p{L}\p{M}]+/gu, x => {
    const n = docNorm(x);
    return st.some(s => n === s.w || (s.st && n.startsWith(s.st) && n.length <= s.w.length + 5)) ? '…' : x;
  }).replace(/…\./g, '…'); // Build 47 (f): Auslassung am Satzende ist „…“, nie „….“
}
// „Hallo! / Ciao!“: Übersetzungen, die das gesuchte Wort selbst sind, stehen nicht in der Frage (wenn es andere gibt)
function docFrage(w) {
  const andere = w.translations.filter(t => docNorm(t) !== docNorm(w.target));
  return andere.length ? andere : w.translations;
}
// Build 47 (f): Formen wie „nato/-a“ nie nach „/-“ umbrechen
const docNw = t => esc(t).replace(/(^|[\s(])([^\s<>()/]{0,24}(?:\/-[^\s<>()/]{1,8})+)/g, '$1<span class="nw">$2</span>');
function docCell(w, k, layout, loesung = false) {
  const t = layout === 'test-de' ? 'target' : layout === 'test-it' ? 'de' : null;
  if (k === t)
    return loesung
      ? `<td class="blank filled"${k === 'de' ? ' lang="de"' : ''}>${docNw(k === 'de' ? w.translations.join(' / ') : w.target)}</td>`
      : '<td class="blank"></td>';
  if (t && k === 'de') return `<td lang="de">${docNw(docFrage(w).join(' / '))}</td>`;
  if (t && k !== 'target' && k !== 'image' && k !== 'ipa') return `<td>${docNw(docOhneLoesung(w, w[k], layout))}</td>`;
  switch (k) {
    case 'target':
      return `<td class="t">${docNw(w.target)}</td>`;
    case 'de':
      return `<td lang="de">${docNw(w.translations.join(' / '))}</td>`;
    case 'image':
      return `<td class="img">${w.image ? `<img src="${esc(w.image)}" alt="">` : ''}</td>`;
    case 'related':
      return `<td class="rel">${esc(String(w.related || '').replace(/;\s*/g, ' · '))}</td>`;
    default:
      return `<td>${docNw(w[k] || '')}</td>`;
  }
}
/* Build 33 · Druck (WP9): Wortliste wie die Blätter – Metazeile, Titel, in der Testfassung Name/Klasse/Datum und eine
   leere Spalte mit Schreiblinie; ab Seite 2 laufender Kopf (dlgPaginate). Keine Lehrwerk- oder Verlagsnamen. */
const DOC_LAYOUTS = x => [
  ['list', 'Wortliste'],
  ['test-de', `Test: ${portalLang(x.language)} eintragen`],
  ['test-it', 'Test: Deutsch eintragen']
];
/* Build 38 · Druck Runde 6 (P2-11): Ab fünf Spalten werden die Zusatzangaben (Hinweis, Unterscheide, Synonyme, Gegenteil,
   Wortfamilie, Verwandte Wörter) keine eigenen schmalen Spalten mehr, sondern stehen klein unter dem Eintrag in der letzten
   Hauptspalte („Hinweis: …“) – sonst läuft ein Hinweis über 25 Zeilen. Kürzel der verwandten Wörter (E, F, L) erklärt eine
   Legende unter der Liste. */
const DOC_SIDE = ['usage', 'contrast', 'synonyms', 'antonyms', 'family', 'related'];
const DOC_REL = { E: 'Englisch', F: 'Französisch', L: 'Latein', S: 'Spanisch', D: 'Deutsch' };
/* Build 43 (V1): Wörter des Tests – „alle · 10 · 20 · 30“ und „Neu mischen“. Gilt nur für die offene Vorschau (nichts
   gespeichert); Test und Lösungsblatt nutzen dieselbe Reihenfolge. „alle“ bleibt in Listenfolge mit Abschnitten, eine
   Stichprobe steht gemischt und ohne Abschnitte (sonst verriete der Abschnitt, was kommt). */
const DOC_TEST_N = [10, 20, 30];
let docTest = null; // { n: 0 = alle, perm: gemischte Einträge, gemischt, loesung }
// Jedes Wort einmal (steht ein Wort in zwei Abschnitten, zählt die erste Stelle)
const docTestWoerter = x => {
  const da = new Set();
  return x.entries.filter(w => !da.has(docNorm(w.target).trim()) && da.add(docNorm(w.target).trim()));
};
function docTestStand(x) {
  if (!docTest || docTest.id !== x.id) {
    const alle = docTestWoerter(x);
    // Ab 31 Wörtern ist „alle“ kein Test mehr, sondern mehrere Seiten: 20 passen auf eine Seite
    docTest = { id: x.id, n: alle.length > 30 ? 20 : 0, perm: shuffle([...alle]), gemischt: false, loesung: false };
  }
  return docTest;
}
function docTestListe(x) {
  const t = docTestStand(x);
  if (!t.n && !t.gemischt) return docTestWoerter(x);
  return (t.n ? t.perm.slice(0, t.n) : t.perm).map(({ group, ...w }) => w);
}
// Wörter und Seiten vor dem Drucken, aus der fertigen Vorschau
function docZahl(x) {
  const n = $('teaching-print')?.querySelectorAll('.pages > .paper').length || 1;
  const test = docState.layout !== 'list';
  const alle = test ? docTestWoerter(x).length : x.entries.length;
  const k = test ? docTestListe(x).length : alle;
  return `<span>${k < alle ? `${k} von ${alle} Wörtern` : plural(alle, 'Wort', 'Wörter')}</span> · <span>${plural(n, 'Seite', 'Seiten')}</span>`;
}
function vocabDocHTML(x) {
  const layout = docState.layout;
  const test = layout !== 'list';
  const loesung = test && docTestStand(x).loesung;
  const entries = test ? docTestListe(x) : x.entries;
  const cols = docColumnsFor(x).filter(([k]) => k === 'target' || (test ? k === 'de' || (DOC_TEST_COLS[layout].includes(k) && docState.testCols.includes(k)) : docState.cols.includes(k)));
  let order = cols.length ? cols : [['target', portalLang(x.language)], ['de', 'Deutsch']];
  // Zusatzangaben unter den Eintrag (nur Wortliste)
  // Build 44 (21): Eine Spalte, die bei höchstens zwei (bzw. 10 %) der Einträge etwas enthält, wird ebenfalls Zusatzangabe
  const duenn = k => !['target', 'de', 'image'].includes(k) && x.entries.filter(w => w[k]).length <= Math.max(2, x.entries.length * 0.1);
  const neben = k => (order.length >= 5 && DOC_SIDE.includes(k)) || duenn(k);
  const side = layout === 'list' ? order.filter(([k]) => neben(k)) : [];
  if (side.length && order.length - side.length >= 2) order = order.filter(([k]) => !side.some(([z]) => z === k));
  else side.length = 0;
  const sideHTML = w => {
    const xs = side.map(([k, l]) => {
      const v = k === 'related' ? String(w.related || '').replace(/;\s*/g, ' · ') : w[k] || '';
      return v ? `<span class="doc-x"><b lang="de">${esc(l.replace(/\s*\(.\)$/, ''))}:</b> ${esc(v)}</span>` : '';
    }).filter(Boolean);
    return xs.length ? `<div class="doc-xs">${xs.join('')}</div>` : '';
  };
  const head = order.map(([, l]) => `<th>${esc(l)}</th>`).join('');
  let last = null;
  const rows = entries
    .map(w => {
      const sec = w.group && w.group !== last ? `<tr class="doc-sec"><th colspan="${order.length}">${esc(w.group)}</th></tr>` : '';
      last = w.group || last;
      const cells = order.map(([k]) => docCell(w, k, layout, loesung));
      const xs = side.length ? sideHTML(w) : '';
      if (xs) cells[cells.length - 1] = cells[cells.length - 1].replace(/<\/td>$/, xs + '</td>');
      return sec + `<tr>${cells.join('')}</tr>`;
    })
    .join('');
  // Legende der Sprachkürzel, wenn verwandte Wörter gedruckt werden
  const relShown = order.some(([k]) => k === 'related') || side.some(([k]) => k === 'related');
  const used = relShown ? [...new Set(entries.flatMap(w => String(w.related || '').split(/;\s*/).map(p => (p.match(/^([A-Z](?:\/[A-Z])*)\s/) || [])[1] || '').join('/').split('/')).filter(k => DOC_REL[k]))] : [];
  const legend = used.length ? `<p class="doc-legend" lang="de">${used.sort().map(k => `${k} = ${DOC_REL[k]}`).join(' · ')}</p>` : '';
  // Build 47 (b): im Test rechts oben dezent die Gesamtpunkte („Test · ___ / 20“, kurze Linie für die erreichten Punkte, 20 = Zahl der Wörter) statt „20 Einträge“
  const punkte = test && !loesung;
  const meta = [portalLang(x.language), x.level && x.level !== 'A1' ? x.level : '', punkte ? '' : `${entries.length} Einträge`].filter(Boolean).join(' · ');
  // Build 34 · Druck (P4-02/P4-07): Sprache je Spalte (Deutsch „de“, sonst Zielsprache); Spaltenbreiten setzt dlgPaginate
  // einmal für alle Seiten (colgroup), die Schreibspalte der Testfassung bekommt 55 %.
  return `<header class="hb-top" lang="de"><b>${esc(meta)}</b><span${punkte ? ' data-art="Test"' : ''}>${punkte ? `<span>Test</span><span class="doc-ges"> · <i></i> / ${entries.length}</span>` : loesung ? 'Lösungsblatt' : test ? 'Test' : 'Wortliste'}</span></header>
  <h1 lang="${esc(x.language || 'it')}">${esc(x.title.replace(/^Wortschatz · /, ''))}</h1>
  ${test && !loesung ? '<div class="hb-id" lang="de"><span>Name</span><span>Klasse</span><span>Datum</span></div>' : ''}
  <table class="doc-table${test ? ' doc-test' : ''}${order.length > 3 ? ' many' : ''}" lang="${esc(x.language || 'it')}" data-name="${test && !loesung ? 'Name' : ''}" data-cols="${esc(order.map(([k]) => k).join(' '))}"><thead lang="de"><tr>${head}</tr></thead><tbody>${rows}</tbody></table>
  ${legend}${docFooter()}`;
}
let docCurrent = null;
function openVocabDoc(id) {
  const x = contentList('vocabulary').find(x => x.id === id);
  if (!x) return;
  docCurrent = { kind: 'vocab', id };
  docTest = null; // jede Vorschau beginnt mit einer eigenen Stichprobe
  renderVocabDoc();
}
/* renderVocabDoc: dialog.js (Vorschau mit Anpassen-Dialog) */
function renderVocabDoc() {}
/* Build 33 · Druck (WP12): Word-Export mit derselben Gliederung wie das PDF – Kopfzeile, Titel, nummerierte Aufgaben mit
   Punkten, Lücken als Unterstriche, Kästchen als ☐/☒, Schreiblinien, Schlüssel als fließende Zeile, Quellen am Ende,
   theis · © 2026. Schrift wie im Druck (mit Arial/Georgia als Ersatz), schwarz-weiß. Word teilt selbst in Seiten. */
function docWordHTML() {
  const src = $('teaching-print');
  const box = document.createElement('div');
  // Hörblatt/Arbeitsblatt: die ungeteilte Fassung; Wortliste: alle Seiten zu einer Tabelle
  if (src.querySelector('.hbp') && typeof hbFlatHTML === 'string' && hbFlatHTML) box.innerHTML = hbFlatHTML;
  else {
    const pgs = [...src.querySelectorAll('.pages > .paper')].map(p => p.cloneNode(true));
    const first = pgs[0];
    if (!first) return '';
    const tb = first.querySelector('tbody');
    pgs.slice(1).forEach(p => p.querySelectorAll('tbody tr').forEach(r => tb?.append(r)));
    box.append(...first.childNodes);
  }
  const q = sel => [...box.querySelectorAll(sel)];
  const rep = (n, html) => n.replaceWith(Object.assign(document.createElement('template'), { innerHTML: html }).content);
  q('.print-controls,.doc-options,.dlg-head,.dlg-side,img,.doc-pn,.zn,.hb-run,.doc-foot,.hb-cut').forEach(n => n.remove());
  // Build 38 (Runde 6): jedes Zeichen als es selbst (vorher wurde jedes Zeichen zu „→“)
  q('.pz').forEach(n => rep(n, esc(n.getAttribute('aria-label') || '→')));
  // Build 44 (9): nur für Bildschirmleser bzw. die Seitenaufteilung gedacht – in Word stünde es doppelt im Text
  q('.sr-only, template').forEach(n => n.remove());
  q('.gp').forEach(n => {
    const t = n.textContent.trim();
    const mm = parseFloat(n.style.minWidth) || 30;
    // Build 44 (1): Lösung fett und unterstrichen, falsches Wort durchgestrichen (<s>) – auch schwarz-weiß eindeutig
    rep(n, t ? `<b><u>${esc(t)}</u></b>` : '_'.repeat(Math.max(6, Math.round(mm / 2.4))));
  });
  q('.hb-gc .ok').forEach(n => rep(n, `<b><u>${esc(n.textContent)}</u></b>`));
  q('i.bx').forEach(n => rep(n, n.classList.contains('num') ? `<span class="nw">[${n.textContent.trim() || '\u00a0\u00a0'}]</span> ` : n.classList.contains('on') || n.closest('.hb-o.ok') ? '☒ ' : '☐ '));
  // Build 34 · Druck (P4-14g): Schreiblinien als Tabelle mit Unterkante (Absatzrahmen zeigen Word/LibreOffice nicht verlässlich)
  q('.hb-line').forEach(n => {
    if (n.previousElementSibling?.matches('.hb-line')) return;
    let k = 0;
    for (let e = n; e && e.matches('.hb-line'); e = e.nextElementSibling) k++;
    n.insertAdjacentHTML('beforebegin', `<table class="wl">${'<tr><td>&nbsp;</td></tr>'.repeat(k)}</table>`);
  });
  q('.hb-line').forEach(n => n.remove());
  // P4-14a: Nummern mit Abstand zum Text („1 Oggi …“, nicht „1Oggi …“)
  // Build 44 (9): ebenso hängende Lückennummern („8 Nel 1957“) und die Nummern in Ankreuztabellen
  q('.hb-sc-row > b, .hb-o > span > b:first-child, .hb-exn, b.gn, table.hb-grid td > b:first-child').forEach(n => n.insertAdjacentHTML('beforeend', '&ensp;'));
  // hochgestellte Lückennummer: Lage direkt am Element (Word liest sie aus Klassen nicht verlässlich) und etwas Abstand
  q('sup.gn').forEach(n => (n.setAttribute('style', 'vertical-align:super;font-size:8pt'), n.insertAdjacentHTML('beforeend', '&nbsp;')));
  // Build 47 (c): Schreibzellen auch in Textprogrammen, die nur Angaben am Element lesen: Breite, Höhe und Linie direkt daran
  q('table.doc-table, table.hb-tbl').forEach(t => {
    t.setAttribute('width', '100%');
    t.setAttribute('cellpadding', '4');
    const cols = t.querySelectorAll('col');
    cols.forEach((n, i) => n.style.width && t.rows[0]?.cells[i]?.setAttribute('width', Math.round(parseFloat(n.style.width)) + '%'));
    t.querySelector('colgroup')?.remove();
  });
  q('td.blank').forEach(n => (n.setAttribute('style', 'border-bottom:0.5pt solid #777777;height:18pt'), n.textContent.trim() || (n.innerHTML = '&nbsp;')));
  q('.oa-grp-h > span').forEach(n => n.insertAdjacentText('afterbegin', ' · ')); // Build 47 (D47-20): „Inhalt · im Abitur 40 %“
  q('.hb-qh-lines, .hb-qh-cont').forEach(n => n.remove());
  // Build 44 (9): Etikett „Mögliche Lösung“ in eigener Zeile; Zusatzangaben der Wortliste je in eigener Zeile
  q('.hb-model > span:first-child').forEach(n => rep(n, `<p class="lab">${esc(n.textContent.trim())}</p>`));
  q('.doc-x').forEach(n => rep(n, `<p class="dx">${n.innerHTML}</p>`));
  q('.hb-id').forEach(n => rep(n, `<p class="id">${[...n.children].map(c => esc(c.textContent) + ': ' + '_'.repeat(c === n.firstElementChild ? 28 : 14)).join('&emsp;')}</p>`));
  q('.doc-ges i').forEach(n => (n.textContent = '____'));
  q('.hb-top').forEach(n => rep(n, `<p class="top">${[...n.children].map(c => esc(c.textContent)).join(' · ')}</p>`));
  q('.hb-ex-title').forEach(n => {
    const no = n.querySelector('.hb-exn')?.textContent || '';
    const sub = n.querySelector('small')?.textContent || '';
    n.querySelectorAll('.hb-exn, small').forEach(x => x.remove());
    rep(n, `<h2>${no ? esc(no) + '&emsp;' : ''}${esc(n.textContent.trim())}${sub ? ` <span class="sub">· ${esc(sub)}</span>` : ''}</h2>`);
  });
  q('.hb-phase:not(.hb-ex-title)').forEach(n => rep(n, `<h3>${esc(n.textContent.trim())}</h3>`));
  // P4-14b: Punkte als „(8 P.)“ bzw. „(8 pt.)“ statt „(/ 8)“; Teil B bleibt „(30 %)“
  const PL = { de: 'P.', it: 'pt.', en: 'pts', fr: 'pts', es: 'ptos' }[box.querySelector('.hb')?.dataset.l || 'de'] || 'P.';
  const ptsTxt = t => esc(t.trim().replace(/^\/\s*(\d+)$/, `$1 ${PL}`)).replace(/ /g, '&nbsp;');
  q('.hb-qh').forEach(n => {
    const pts = n.querySelector('.hb-pts');
    if (pts) n.querySelector('.hb-p')?.insertAdjacentHTML('beforeend', ` <span class="pts">(${ptsTxt(pts.textContent)})</span>`), pts.remove();
  });
  q('.hb-kq').forEach(n => {
    const pts = n.querySelector(':scope > .hb-pts');
    if (pts) pts.replaceWith(Object.assign(document.createElement('span'), { className: 'pts', textContent: ' · ' + pts.textContent.trim() + ' ' }));
  });
  q('.hb-k .kk').forEach((n, i, all) => n.insertAdjacentHTML('beforeend', n.nextElementSibling ? '&emsp;' : ''));
  q('.kn').forEach(n => n.insertAdjacentHTML('beforeend', '&nbsp;'));
  // Zuordnen: zwei Spalten als Tabelle (Word kennt kein Grid)
  q('.hb-match').forEach(n => {
    const [L, R] = [...n.children].map(c => [...c.children]);
    const rows = Array.from({ length: Math.max(L.length, R.length) }, (_, i) => {
      const l = L[i], r = R[i];
      const cell = x => (x ? `<b>${esc(x.querySelector('b')?.textContent || '')}</b>&ensp;${x.querySelector('span')?.innerHTML || ''}` : '');
      const box = l ? `<span class="nw">[${esc(l.querySelector('em')?.textContent.trim() || '') || '\u00a0\u00a0\u00a0'}]</span>` : '';
      return `<tr><td>${cell(l)}</td><td class="c">${box}</td><td>${cell(r)}</td></tr>`;
    });
    rep(n, `<table class="m">${rows.join('')}</table>`);
  });
  q('.hb-bank').forEach(n => rep(n, `<p class="bank">${[...n.children].map(c => esc(c.textContent)).join(' · ')}</p>`));
  // Listen ohne Word-Nummerierung (die Nummern stehen im Text)
  q('ol, ul').forEach(n => {
    const d = document.createElement('div');
    d.className = n.className;
    [...n.children].forEach(li => {
      if (li.tagName !== 'LI') return d.append(li);
      const x = document.createElement('div');
      x.className = li.className;
      x.append(...li.childNodes);
      d.append(x);
    });
    n.replaceWith(d);
  });
  /* Build 38 · Druck Runde 6 (P2-13): Kopfkasten des Hörblatts als eigene Absätze (Anweisung, Hör-Link, Video-Link),
     Adressen als echte Links (in Word anklickbar); Richtig/Falsch nebeneinander; Ordnen-Bausteine in einer Zeile. */
  q('.hb-box-t > b, .hb-box-t > span').forEach(n => {
    const p = document.createElement('p');
    p.className = n.tagName === 'B' ? 'boxh' : 'boxl';
    p.innerHTML = n.tagName === 'B' ? `<b>${n.innerHTML}</b>` : n.innerHTML;
    n.replaceWith(p);
  });
  q('.hb-qr').forEach(n => n.remove());
  q('span.url').forEach(n => {
    const t = n.textContent.replace(/\s+/g, '');
    const m = /^(\(?)(https?:\/\/.*?)([).,;:»]*)$/.exec(t);
    if (m) rep(n, `${esc(m[1])}<a href="${esc(m[2])}">${esc(m[2])}</a>${esc(m[3])}`);
  });
  q('.hb-tf').forEach(n => rep(n, `<p class="tf">${[...n.children].map(o => o.innerHTML).join('&emsp;&emsp;')}</p>`));
  q('.hb-ord').forEach(n => rep(n, `<p class="ord">${[...n.children].map(o => o.innerHTML).join('&emsp;')}</p>`));
  q('svg').forEach(n => n.remove()); // QR-Code und Zeichen: in Word nur die Adresse
  q('.hb-qh > div.hb-p').forEach(n => {
    const x = document.createElement('span');
    x.innerHTML = n.innerHTML;
    n.replaceWith(x);
  });
  q('b.n').forEach(n => n.textContent.trim() ? n.insertAdjacentHTML('beforeend', '&ensp;') : n.remove());
  // Build 39 · Nacharbeit: Word/LibreOffice kennen kein white-space: nowrap – Hinweise in Klammern („(dopo che …)“),
  // Ankreuzfelder und Punkte bleiben durch geschützte Leerzeichen zusammen; vor „…“ und „)“ kein Umbruch.
  q('.nw').forEach(n => {
    const tw = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
    for (let t; (t = tw.nextNode()); ) t.data = t.data.replace(/[ \t\n]+/g, '\u00a0');
  });
  box.querySelector('.hb')?.removeAttribute('style');
  return box.innerHTML + '<p class="foot">theis · © 2026</p>';
}
function docWordFile() {
  const body = docWordHTML();
  // Build 47 (D47-05): nur die erste Schrift zählt („sans-serif“ ist keine Serifenschrift); Titel in der Schrift der Gestaltung
  const blatt = $('teaching-print').querySelector('.paper');
  const schrift = e => {
    const f = (getComputedStyle(e || document.body).fontFamily || 'Arial').replace(/"/g, "'").replace(/'(Inter|Lora) Druck'/g, '$1').split(',')[0];
    return f + (/^\s*'?Lora/i.test(f) ? ", Georgia, 'Times New Roman', serif" : ', Arial, Helvetica, sans-serif');
  };
  const wf = schrift(blatt);
  const wt = schrift(blatt?.querySelector('h1') || blatt);
  const css = `@page{size:21cm 29.7cm;margin:1.4cm 1.5cm 1.4cm 2cm}body{font-family:${wf};font-size:11pt;line-height:1.4;color:#111}
p{margin:0 0 6pt}.top{font-size:8pt;color:#555;border-bottom:.5pt solid #999;padding-bottom:3pt;margin-bottom:10pt}
h1,h2,h3,h4{font-family:${wt};color:#000}
h1{font-size:20pt;margin:0 0 10pt;font-weight:bold}h2{font-size:12pt;margin:16pt 0 6pt;padding-bottom:2pt;border-bottom:.75pt solid #111}h3{font-size:11pt;margin:8pt 0 4pt}
.nw{white-space:nowrap}table.wl{margin:2pt 0 8pt}table.wl td{border:0;border-bottom:.5pt solid #777;height:22pt;padding:0}td.c{white-space:nowrap}
.sub{font-size:8pt;font-weight:normal;color:#555}.id{margin:0 0 12pt;font-size:9pt}.pts{font-size:8pt;font-weight:normal;color:#555}
.hb-qh{font-weight:bold;margin:10pt 0 4pt}.hb-note,.hb-hint{font-size:9pt;color:#555}.bank{border:.75pt solid #111;padding:4pt 6pt}
.wl{border-bottom:.5pt solid #777;margin:0;line-height:22pt}.hb-o{margin:0 0 2pt}
table{border-collapse:collapse;width:100%;margin:4pt 0 8pt}table.m td{border:0;padding:1pt 6pt}table.m td.c{width:12mm;text-align:center}th{text-align:left;font-size:9pt;border-bottom:1pt solid #111;padding:3pt 6pt}td{border-bottom:.5pt solid #999;padding:3pt 6pt;vertical-align:top}td.blank{height:18pt;border-bottom:.5pt solid #777}
.hb-kq{margin:0 0 6pt}.hb-kt{font-weight:bold}
.hb-box{border:.75pt solid #111;padding:4pt 6pt;margin:0 0 10pt}.boxh{margin:0 0 3pt}.boxl{font-size:9pt;margin:0 0 2pt}
.hb-ins{display:block;font-weight:normal;font-size:9pt;color:#555;margin:2pt 0 0}.tf,.ord{margin:2pt 0 6pt}
.hb-sc-ans{font-weight:bold}b.gn{font-size:11pt}.hb-ord-s{font-weight:bold}.gn{font-size:8pt;font-weight:bold}.hb-kl{font-size:8pt;text-transform:uppercase;letter-spacing:.5pt;color:#555;margin:2pt 0 0}
table.hb-ktbl td{padding:1pt 6pt}table.hb-ktbl td.ans{font-weight:bold}.hb-srcl{font-size:8pt;color:#333}.hb-srcl-1{border-top:.5pt solid #999;margin-top:12pt;padding-top:4pt}.hb-bl{font-size:8pt;color:#555}.kn{font-size:8pt;color:#555}.lab{font-size:8pt;color:#555;margin:2pt 0 0}.dx{font-size:9pt;margin:0}sup.gn{font-weight:normal}.hb-mark{font-size:8pt;text-transform:uppercase;letter-spacing:.5pt;color:#555}
p.hb-gap,p.hb-gi,.hb-notes>div{line-height:2;margin:0 0 4pt}.hb-gis{margin:0 0 6pt}.hb-src{border-top:.5pt solid #999;margin-top:16pt;padding-top:4pt;font-size:8pt;color:#333}.foot{margin-top:18pt;font-size:8pt;color:#555}a{color:inherit;text-decoration:none}.hb-kt{display:inline}`;
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>Dokument</title><style>${css}</style></head><body>${body}</body></html>`;
  // P4-14f: Dateiname ohne doppelte Leerzeichen
  const title = (Object.assign(document.createElement('div'), { innerHTML: body }).querySelector('h1')?.textContent || 'Dokument').replace(/[^\p{L}\p{N} _-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 60).trim() || 'Dokument';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff', html], { type: 'application/msword' }));
  a.download = title + '.doc';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
document.addEventListener('click', e => {
  const open = e.target.closest('[data-doc-open]');
  if (open) {
    $('ws-train-dialog')?.close();
    openVocabDoc(open.dataset.id);
    return;
  }
  const w = e.target.closest('[data-doc="word"]');
  if (w) docWordFile();
  const col = e.target.closest('[data-doc-col]');
  if (col) {
    const k = col.dataset.docCol;
    const feld = docState.layout === 'list' ? 'cols' : 'testCols';
    docState[feld] = col.checked ? [...new Set([...docState[feld], k])] : docState[feld].filter(c => c !== k);
    saveDocState();
    renderVocabDoc();
  }
  const lay = e.target.closest('input[data-doc-layout]');
  if (lay) {
    docState.layout = lay.value || lay.dataset.docLayout;
    saveDocState();
    renderVocabDoc();
  }
  // Build 43 (V1): Anzahl, Mischen, Test oder Lösungsblatt – nur für diese Vorschau
  const tn = e.target.closest('input[data-doc-n]');
  const tl = e.target.closest('input[data-doc-loes]');
  const tm = e.target.closest('[data-doc-mix]');
  if ((tn || tl || tm) && docCurrent?.kind === 'vocab') {
    const x = contentList('vocabulary').find(x => x.id === docCurrent.id);
    if (!x) return;
    const t = docTestStand(x);
    if (tn) { t.n = Number(tn.value); if (!t.n) t.gemischt = false; }
    if (tl) t.loesung = tl.value === '1';
    if (tm) { t.perm = shuffle([...t.perm]); t.gemischt = true; }
    renderVocabDoc();
    if (tm) document.querySelector('#teaching-print [data-doc-mix]')?.focus({ preventScroll: true });
    else document.querySelector(`#teaching-print input[${tn ? 'data-doc-n' : 'data-doc-loes'}]:checked`)?.focus({ preventScroll: true });
  }
});
