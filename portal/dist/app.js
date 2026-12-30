'use strict';
const $ = id => document.getElementById(id);
const esc = s =>
  String(s).replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
/* Build 27 (F26-01): Passt der gespeicherte Wert nicht zur Art des Ersatzwerts (Liste/Objekt/Text/Zahl), gilt der
   Ersatzwert – ein kaputter oder falsch zurückgeholter Eintrag darf keine Ansicht leer lassen. Der Eintrag selbst bleibt
   unverändert liegen (nichts wird gelöscht); erst das nächste normale Speichern ersetzt ihn. */
const readKind = v => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
const read = (key, fallback) => {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    if (v === null || v === undefined) return fallback;
    if (fallback !== null && fallback !== undefined && readKind(v) !== readKind(fallback)) return fallback;
    return v;
  } catch {
    return fallback;
  }
};
const save = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    toast(
      'Dein Browser erlaubt gerade keine dauerhafte Speicherung. Sichere deinen Lernstand bitte als Datei.'
    );
    return false;
  }
};
const params = new URLSearchParams(location.search);
let config = {
  language: 'it',
  bookId: 'ecco-piu-1-9783060229062',
  chapter: ['ciao', '1', 'approccio', '1a', '1b'].includes(params.get('kapitel'))
    ? params.get('kapitel')
    : '1',
  scope: params.get('umfang') === 'bis' ? 'bis' : 'nur',
  mode: ['cards', 'write', 'photo', 'definition', 'match', 'mix'].includes(params.get('modus'))
    ? params.get('modus')
    : 'cards',
  direction: params.get('richtung') === 'it-de' ? 'it-de' : 'de-it',
  count: [5, 10, 20].includes(Number(params.get('anzahl'))) ? Number(params.get('anzahl')) : 10
};
let prefs = {
    font: 'standard',
    ...read('ecco-look-v1', { skin: 'daje', appearance: 'system', phase: 'auto' })
  },
  records = read('ecco-progress-v1', {}),
  view = 'lernen',
  session = null;
// Bewusst wenige Möglichkeiten (Oktober 2026). Frühere Auswahl wird auf die nächste passende abgebildet.
const fontList = [
  ['standard', 'Standard'],
  ['atkinson', 'Atkinson Hyperlegible'],
  ['lora', 'Lora · wie im Buch']
];
const themeList = [
  ['daje', 'daje', 'linear-gradient(135deg, #f8e3f0, #f6f5fb 55%, #e6e2ff)', '#5136d6'],
  ['pop', 'Pop', 'linear-gradient(135deg, #ff9fd0, #b9a2ff 50%, #8ff0c4)', '#ff2e93'],
  ['glas', 'Glas', 'radial-gradient(circle at 32% 28%, #fff 0 14%, transparent 34%), conic-gradient(from 200deg, #7d96ff, #c08bff, #ff9ccc, #7fe3d4, #7d96ff)', '#3d5cff'],
  ['heft', 'Heft', '#f4efe2', '#2c4a9a']
];
// Graphit, Wald und Tageslicht (tag) gibt es seit 12/2026 nicht mehr; frühere Wahl (auch salbei, laguna, apple, klar) → daje.
// Der Schlüssel ecco-look-v1 bleibt, nur der Wert wird ersetzt und gleich gespeichert.
if (!themeList.some(t => t[0] === prefs.skin)) {
  prefs.skin = 'daje';
  if (prefs.phase !== 'auto') prefs.phase = 'auto';
  try {
    save('ecco-look-v1', prefs);
  } catch {}
}
if (!fontList.some(f => f[0] === prefs.font)) prefs.font = 'standard';
const modeNames = {
  cards: 'Vokabelkarten',
  write: 'Schreiben',
  photo: 'Bildimpulse',
  definition: 'Erklärungen',
  match: 'Zuordnen',
  mix: 'Gemischt',
  satz: 'Im Satz',
  buchstaben: 'Buchstaben verschwinden',
  hoeren: 'Hören und schreiben',
  zeichnen: 'Zeichnen',
  abfragen: 'Frag mich ab'
};
const chapterName = () =>
  config.chapter === '1' ? 'La città' : GROUPS.find(g => g[0] === config.chapter)?.[2] || 'La città';
const dateKey = d =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const nowDate = () => dateKey(new Date());
const afterDays = n => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
function pool() {
  let p = WORDS.filter(w => w.language === config.language && w.bookId === config.bookId).filter(
    w =>
      config.chapter === '1'
        ? config.scope === 'bis' || w.order > 0
        : config.scope === 'bis'
          ? w.order <= (GROUPS.find(g => g[0] === config.chapter)?.[1] ?? 3)
          : w.group === config.chapter
  );
  return p;
}
function available() {
  let p = pool();
  return config.mode === 'photo'
    ? p.filter(w => w.photo)
    : config.mode === 'definition'
      ? p.filter(w => w.def)
      : config.mode === 'match'
        ? matchingPool(p)
        : p;
}
function shuffle(a) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
let toastTimer;
let toastAt = 0;
/* Build 31 (R30-02): optional mit einer Aktion, z. B. toast('In der Mappe · 4 Übungen', { label: 'Öffnen', attr: 'data-ws-open' }).
   Der Knopf ist antippbar (sonst nimmt die Meldung keine Tipps an), die Meldung verschwindet nach 5 s, beim Tippen
   auf den Knopf, mit Esc und beim Öffnen einer Druckvorschau (R30-13). */
function toast(s, act) {
  if (typeof uiTranslateText === 'function') {
    const m = String(s).match(/^(Einbett-Code kopiert\. Direktlink:) (.*)$/);
    s = m ? uiTranslateText(m[1]) + ' ' + m[2] : uiTranslateText(String(s));
  }
  const el = $('toast');
  if (act && act.label && act.attr) {
    const label = typeof uiTranslateText === 'function' ? uiTranslateText(act.label) : act.label;
    el.innerHTML = `<span class="toast-t">${esc(s)}</span><button type="button" class="toast-act" ${act.attr}="${esc(act.value || '1')}">${esc(label)}</button>`;
    el.classList.add('has-act');
  } else {
    el.textContent = s;
    el.classList.remove('has-act');
  }
  toastPlace(el);
  el.hidden = false;
  // Popover (oberste Ebene): bleibt auch über einem gerade geöffneten Fenster sichtbar. Ohne Popover-Unterstützung wie bisher.
  if (el.showPopover) {
    try {
      if (el.matches(':popover-open')) el.hidePopover();
      el.showPopover();
    } catch {}
  }
  toastAt = Date.now();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(toastHide, act ? 5000 : 4000);
}
function toastHide() {
  const el = $('toast');
  if (!el) return;
  clearTimeout(toastTimer);
  el.hidden = true;
  try {
    if (el.matches(':popover-open')) el.hidePopover();
  } catch {}
}
document.addEventListener('click', e => {
  if (e.target.closest?.('#toast .toast-act')) setTimeout(toastHide);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('toast')?.hidden && $('toast')?.classList.contains('has-act')) toastHide();
});
// R30-13: Eine offene Meldung liegt nicht über der Druckvorschau.
addEventListener('DOMContentLoaded', () => {
  new MutationObserver(() => document.body.classList.contains('previewing-teaching') && !$('toast')?.hidden && toastHide()).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  // Build 43 (L41-15): auch beim Start des Beamers – die Meldung läge sonst groß auf der Aufgabe
  let warBeamer = false;
  new MutationObserver(() => {
    const an = document.documentElement.classList.contains('is-beamer');
    if (an && !warBeamer && !$('toast')?.hidden) toastHide();
    warBeamer = an;
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
});
/* Build 37 (D36-03): Kommt die Tab-Leiste beim Hochscrollen zurück (body.tb-min weg) oder weicht sie aus, solange eine
   Meldung steht, rückt die Meldung mit – sofort und noch einmal nach dem Einblenden der Leiste (Übergang 0,3 s). */
addEventListener('DOMContentLoaded', () => {
  let tb = document.body.classList.contains('tb-min'),
    t2 = 0;
  new MutationObserver(() => {
    const jetzt = document.body.classList.contains('tb-min');
    if (jetzt === tb) return;
    tb = jetzt;
    const el = $('toast');
    if (!el || el.hidden) return;
    requestAnimationFrame(() => toastPlace(el));
    clearTimeout(t2);
    t2 = setTimeout(() => !el.hidden && toastPlace(el), 380);
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
});
/* Meldung als kleine Kapsel am unteren Rand, immer über den Leisten dort (Tab-Leiste, Korrigieren-Leiste,
   Wortschatz-Auswahl, Klassen- und Beamer-Leiste): misst sie beim Zeigen, verdeckt so nie Kopfzeile oder Logo. */
function toastPlace(el) {
  const H = innerHeight;
  let bottom = 0;
  if (!document.querySelector('dialog[open]'))
    // Build 13 (UI12-18/UI13-18): auch Fokus-Leiste, Lücken-Leiste, Text-Blatt und Mini-Player
    document.querySelectorAll('.tabbar, .checkbar, .listen-checkbar, .kl-livebar, .beamer-bar, .ws-bar, .wc-bar, .teacher-bar, .session-actions, #listening-form > .focus-nav, .ll-bar:not([hidden]), #ex-blatt:not([hidden]), .ex-mini:not([hidden])').forEach(b => {
      const cs = getComputedStyle(b);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0 || !/fixed|sticky/.test(cs.position)) return;
      const r = b.getBoundingClientRect();
      if (!r.width || !r.height || r.top < H * 0.5 || r.top >= H) return;
      bottom = Math.max(bottom, H - r.top);
    });
  if (bottom) el.style.setProperty('--toast-bottom', Math.round(bottom + 10) + 'px');
  else el.style.removeProperty('--toast-bottom');
}
/* iOS/iPadOS: Systemtextgröße (Einstellungen → Anzeige & Helligkeit → Textgröße) über die Systemschrift
   -apple-system-body messen (Standard 17 px). Größer eingestellt → Inhalt wächst mit, höchstens um 35 %.
   Andere Systeme kennen die Schrift nicht: Faktor 1. */
function systemTextZoom() {
  if (systemTextZoom.v !== undefined) return systemTextZoom.v;
  let v = 1;
  try {
    if (window.CSS && CSS.supports('font', '-apple-system-body') && document.body) {
      const probe = document.createElement('span');
      probe.style.cssText = 'font: -apple-system-body; position: absolute; visibility: hidden';
      probe.textContent = 'x';
      document.body.append(probe);
      const px = parseFloat(getComputedStyle(probe).fontSize) || 17;
      probe.remove();
      v = Math.min(1.35, Math.max(1, px / 17));
    } else if (!document.body) return 1;
  } catch {}
  return (systemTextZoom.v = v);
}
function applyLook() {
  const root = document.documentElement;
  root.dataset.skin = prefs.skin;
  root.dataset.font = fontList.some(f => f[0] === prefs.font) ? prefs.font : 'standard';
  // Textgröße des Inhalts (Einstellungen → Darstellung); in der App ist das Zoomen gesperrt.
  root.dataset.textsize = ['gross', 'sehrgross'].includes(prefs.textSize) ? prefs.textSize : 'normal';
  // Build 9 (UI9-11): „normal“ folgt der iOS-Textgröße (Dynamic Type) über --sys-zoom (app.css, Block Build 9).
  root.style.setProperty('--sys-zoom', String(Math.round(systemTextZoom() * 100) / 100));
  root.dataset.theme =
    prefs.appearance === 'system'
      ? matchMedia('(prefers-color-scheme:dark)').matches
        ? 'dark'
        : 'light'
      : prefs.appearance;
  const hour = new Date().getHours();
  root.dataset.phase =
    prefs.phase === 'auto'
      ? hour < 6
        ? 'nacht'
        : hour < 9
          ? 'morgen'
          : hour < 12
            ? 'vormittag'
            : hour < 15
              ? 'mittag'
              : hour < 18
                ? 'nachmittag'
                : hour < 21
                  ? 'abend'
                  : 'nacht'
      : prefs.phase;
  $('appearance').value = prefs.appearance;
  $('appearance').disabled = false;
  $('phase').value = prefs.phase;
  $('phase-field').hidden = true;
  $('theme-grid').innerHTML = themeList
    .map(
      ([key, name, bg, accent]) =>
        `<button class="theme-choice" data-skin="${key}" aria-pressed="${prefs.skin === key}"><span class="theme-swatch" style="--sample:${bg};--sample-accent:${accent}"></span>${name}</button>`
    )
    .join('');
  $('font-grid').innerHTML = fontList
    .map(
      ([key, name]) =>
        `<button class="font-choice" data-font="${key}" aria-pressed="${root.dataset.font === key}"><b>Aa</b><span>${name}</span></button>`
    )
    .join('');
}
applyLook();
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => applyLook());
function nav(next) {
  stopListening();
  // Build 27 (D26-22): eine Meldung der vorigen Seite nicht über die neue legen. Gerade erst gezeigte Meldungen
  // („Klasse 10 ist eingestellt.“ direkt vor dem Seitenwechsel) bleiben stehen.
  {
    const t = $('toast');
    if (t && !t.hidden && Date.now() - toastAt > 600) {
      clearTimeout(toastTimer);
      t.hidden = true;
      try {
        if (t.matches(':popover-open')) t.hidePopover();
      } catch {}
    }
  }
  view = next;
  // Eine offene Wortschatz-Runde bleibt in sessionStorage stehen: „Weitermachen“ auf der Startseite setzt sie fort.
  // Schließen (×), Ende der Runde und „Zur Auswahl“ löschen sie (leaveRound, finish).
  session = null;
  markNav(next);
  $('breadcrumb').textContent =
    {
      start: 'Mein Lernbereich',
      hoeren: 'Hörverstehen',
      vokabeln: 'Wortschatz',
      sammlung: 'Merkliste',
      verlauf: 'Verlauf',
      redaktion: 'Eigene Übungen',
      lernen: 'Wortschatz trainieren',
      wortschatz: 'Dein Wortschatz',
      fortschritt: 'Mein Fortschritt',
      verben: 'Verben',
      grammatik: 'Grammatik',
      zahlen: 'Zahlen, Uhrzeit, Datum',
      quellen: 'Rechtliches und Quellen',
      hilfe: 'Hilfe'
    }[next] || 'Mein Lernbereich';
  render();
  window.dajeMarkPruefung?.();
  window.scrollTo({ top: 0, behavior: 'instant' });
  pageIn();
}
/* Seitenwechsel: kurzes Einblenden des Inhalts (nur beim Wechsel, nicht bei jedem Neuzeichnen).
   Build 9 (UI9-14): mit Richtung wie in iOS – tiefer hinein (Bereich → Unterseite → Übung) kommt von rechts,
   zurück von links, Wechsel zwischen Tabs nur Überblenden. Ohne Bewegung bei „Bewegung reduzieren“ (CSS). */
// 'vokabeln:buch' = Lernjahr/Liste im Wortschatz geöffnet (wortschatz.js, Build 10 R10-16)
const PAGE_DEPTH = { verben: 1, zahlen: 1, wuerfeln: 1, lernen: 1, wortschatz: 1, cils: 1, sitzung: 1, klasse: 1, hoeruebung: 2, 'vokabeln:buch': 1 };
function pageIn(key) {
  const m = $('main');
  if (!m) return;
  const cur = key || view;
  const d = PAGE_DEPTH[cur] || 0;
  const p = pageIn.prev === undefined ? d : PAGE_DEPTH[pageIn.prev] || 0;
  pageIn.prev = cur;
  // Feste Leisten im Inhalt (Korrigieren, Klassensitzung) würden beim Schieben mitwandern: dort nur Überblenden.
  const fixed = [...m.querySelectorAll('[class*="bar"], [id$="pill"]')].some(el => getComputedStyle(el).position === 'fixed');
  m.dataset.pgDir = fixed || d === p ? '' : d > p ? 'vor' : 'zurueck';
  m.classList.remove('pg-in');
  void m.offsetWidth;
  m.classList.add('pg-in');
  clearTimeout(pageIn.t);
  pageIn.t = setTimeout(() => m.classList.remove('pg-in'), 260);
}
function render() {
  document.body.classList.toggle('in-session', !!session);
  if (session) return renderSession();
  (
    ({
      start: portalHome,
      hoeren: listeningCatalog,
      vokabeln: vocabularyLibrary,
      sammlung: favoritePage,
      verlauf: historyPage,
      redaktion: renderStudio,
      lernen: home,
      wortschatz: collection,
      fortschritt: progress,
      quellen: sources,
      verben: () => verbsPage(),
      grammatik: () => grammarPage(),
      zahlen: () => numbersPage(),
      hilfe: help,
      // offene Übung neu zeichnen (z. B. nach einer Einstellung), statt auf die Wortschatz-Seite zu springen
      hoeruebung: () => renderListening()
    })[view] || home
  )();
}
function home() {
  config.language = 'it';
  config.bookId = 'ecco-piu-1-9783060229062';
  const total = pool().length,
    eligible = available().length;
  $('main').innerHTML =
    `<button class="quiet back-link" data-nav="vokabeln">Wortschatz</button><header class="page-head"><h1>Heute üben</h1></header>
 ${recommendationHTML()}<div class="training-layout"><section class="panel glass"><h3>Dein Lernstoff</h3><button class="chapter-choice chapter-row ${config.chapter === 'ciao' ? 'selected' : ''}" data-chapter="ciao" aria-pressed="${config.chapter === 'ciao'}"><span class="chapter-num">0</span><span><b lang="it">Primi passi</b><small>${WORDS.filter(w => w.group === 'ciao').length} Wörter</small></span><span class="chapter-check" aria-hidden="true"></span></button><button class="chapter-choice chapter-row ${config.chapter !== 'ciao' ? 'selected' : ''}" data-chapter="1" aria-pressed="${config.chapter !== 'ciao'}"><span class="chapter-num">1</span><span><b lang="it">La città</b><small>${WORDS.filter(w => w.order > 0).length} Wörter</small></span><span class="chapter-check" aria-hidden="true"></span></button><div class="subchapters" aria-label="Teilkapitel">${[
   ['1', 'Ganze Lektion'],
   ['approccio', 'Per cominciare'],
   ['1a', 'Parte A'],
   ['1b', 'Parte B']
 ]
   .map(
     ([v, l]) => `<button data-chapter="${v}" aria-pressed="${config.chapter === v}">${l}</button>`
   )
   .join(
     ''
   )}</div><div class="seg" aria-label="Lernumfang"><button data-scope="nur" aria-pressed="${config.scope === 'nur'}">Nur diese Auswahl</button><button data-scope="bis" aria-pressed="${config.scope === 'bis'}">Alles bis hier</button></div><p class="selection-note">${esc(chapterName())} · ${total} Wörter${config.scope === 'bis' ? ' einschließlich der vorherigen Abschnitte' : ''}</p></section>
 <section class="panel glass"><h3>So möchtest du lernen</h3><div class="mode-list">${[
   ['cards', 'Karten', 'Denken, umdrehen, einschätzen'],
   ['write', 'Schreiben', 'Aus dem Gedächtnis eingeben'],
   ['photo', 'Mit Bildern', 'Das passende Wort finden'],
   ['definition', 'Auf Italienisch', 'Erklärungen verstehen'],
   ['match', 'Zuordnen', 'Wörter und Bedeutungen verbinden'],
   ['mix', 'Gemischt', 'Erkennen, erinnern, schreiben im Wechsel']
 ]
   .map(
     ([v, l, t]) =>
       `<button class="mode" data-mode="${v}" aria-pressed="${config.mode === v}"><b>${l}</b><small>${t}</small></button>`
   )
   .join(
     ''
   )}</div><div class="settings-row"><label class="field">Runde<select id="round-count">${[5, 10, 20].map(n => `<option value="${n}" ${config.count === n ? 'selected' : ''}>${n} Wörter</option>`).join('')}</select></label><label class="field">Richtung<select id="direction" ${['photo', 'definition', 'match'].includes(config.mode) ? 'disabled' : ''}><option value="de-it" ${config.direction === 'de-it' ? 'selected' : ''}>Deutsch → Italienisch</option><option value="it-de" ${config.direction === 'it-de' ? 'selected' : ''}>Italienisch → Deutsch</option></select></label></div><button class="button primary full large" data-action="start" ${eligible ? '' : 'disabled'}>Runde starten · ${Math.min(config.count, eligible)} Wörter</button><p class="learn-help">${config.mode === 'mix' ? 'Neue Wörter erkennst du zuerst wieder, bekannte schreibst du selbst. Über jeder Karte steht, was als Nächstes kommt.' : config.mode === 'match' ? 'Paare verbinden, dann ohne Auswahl erinnern. Dieser Modus verändert deine Wiederholungsstufen nicht.' : config.mode === 'photo' ? `${eligible} passende Bildkarten in dieser Auswahl.` : config.mode === 'definition' ? `${eligible} eigene italienische Erklärungen in dieser Auswahl.` : 'Ohne Anmeldung. Dein Fortschritt bleibt auf diesem Gerät.'}</p></section></div>
<p class="load-note">Wortschatz des ersten Lernjahres. <button class="quiet" data-nav="hilfe">Wie lerne ich sinnvoll?</button></p>`;
}
/* Wörter nachschlagen: Suche über alle Wortlisten (Lehrwerke, Themenlisten, eigene). */
function collection(query = '') {
  const norm = t => String(t).toLocaleLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const q = norm(query.trim());
  const lists = contentList('vocabulary');
  const total = lists.reduce((n, x) => n + x.entries.length, 0);
  const hits = [];
  if (q.length >= 2)
    for (const x of lists) {
      for (const w of x.entries)
        if (norm(w.target + ' ' + w.translations.join(' ')).includes(q)) hits.push({ x, w });
      if (hits.length >= 80) break;
    }
  const results = !q
    ? '<p class="muted">Tippe mindestens zwei Buchstaben, auf Italienisch, Englisch oder Deutsch.</p>'
    : q.length < 2
      ? ''
      : hits
          .map(
            ({ x, w }) =>
              `<article class="word-item glass"><div><b lang="${esc(x.language)}">${esc(w.target)}</b><small>${esc(w.translations.join(' / '))}</small><small>${esc(x.title)}</small></div><button class="quiet" data-vocab-set="${esc(x.id)}">Liste üben</button></article>`
          )
          .join('') || '<p class="muted">Kein passender Eintrag gefunden.</p>';
  if (view === 'wortschatz' && $('word-results')) {
    $('word-results').innerHTML = results;
    return;
  }
  $('main').innerHTML = `<div class="page"><button class="quiet back-link" data-nav="vokabeln">Wortschatz</button><header class="page-head"><h1>Wörter nachschlagen</h1><p>${total} Einträge aus ${lists.length} Listen.</p></header><div class="collection-tools"><input class="search" id="word-search" type="search" aria-label="Wortschatz durchsuchen" placeholder="z. B. stazione oder Bahnhof" value="${esc(query)}" autocomplete="off" autocapitalize="none" spellcheck="false"></div><div class="word-list" id="word-results">${results}</div></div>`;
}
function progress() {
  progressV2();
}
/* ---------- Rechtliches und Quellen (Route „quellen“, auch ohne Konto erreichbar) ----------
   Datenschutz-Übersicht: nur, was der Code tatsächlich tut (Belege: konto.js, aufgabe.js, portal.js, sw.js, extras2.js).
   Impressum und vollständige Datenschutzerklärung stehen bei theis auf theisapps.de. */
const LEGAL = {
  impressum: 'https://theisapps.de/impressum.html',
  datenschutz: 'https://theisapps.de/datenschutz.html',
  mail: 'hallo@theisapps.de'
};
const LEGAL_PRIVACY = [
  ['Ohne Anmeldung', 'Alles bleibt auf deinem Gerät', 'Lernstand, Merkliste, Einstellungen und eigene Übungen speichert daje im Speicher deines Browsers. Davon wird nichts übertragen.'],
  ['Mit Konto', 'Server in der EU', 'Das Konto läuft über Supabase (Rechenzentrum Frankfurt). Gespeichert werden E-Mail-Adresse, Passwort (verschlüsselt), Vor- und Nachname, Rolle und Sprache der E-Mails sowie eine Kopie deines Lernstands, damit er auf allen Geräten gleich ist. Bei Lehrkräften kommt der Antrag auf Freischaltung dazu (Name, E-Mail-Adresse, Schule).'],
  ['Klassensitzungen', 'In der App sieht nur die Lehrkraft Ergebnisse', 'Wer einer Sitzung beitritt, gibt nur einen Namen ein, ein Konto ist nicht nötig. Übertragen werden Eingaben in Lücken und Sätzen und die Ergebnisse der Aufgaben dieser Sitzung; längere Texte aus offenen Aufgaben bleiben auf dem Gerät. In der App sieht sie nur die Lehrkraft; technisch haben auch der Betreiber (Administration) und der Hoster Supabase Zugriff. Sitzungen laufen nach 30 Tagen ab, danach ist die Löschung mit allen Antworten vorgesehen (Löschlauf eingerichtet, Prüfung offen); die Lehrkraft kann sie jederzeit früher löschen. Für Schulen: „Für Schulleitung und Datenschutz“ unten.'],
  ['Videos und Audio', 'Erst beim Abspielen', 'YouTube-Videos laden erst, wenn du auf Abspielen tippst, im erweiterten Datenschutzmodus (youtube-nocookie.com). Ab dann gelten die Regeln von YouTube. Aufnahmen und Links anderer Anbieter laden ebenfalls erst beim Abspielen oder Öffnen.'],
  ['KI-Aufträge', 'daje sendet nichts an KI-Dienste', 'Du kopierst einen Auftrag und fügst ihn selbst bei einem Dienst deiner Wahl ein; dort gelten dessen Regeln. Gib dort keine persönlichen Daten ein. Beim Import eigener Hörübungen sucht daje bei Openverse ein frei lizenziertes Titelbild; übertragen wird nur der Suchbegriff.'],
  ['Kein Tracking', 'Keine Werbung, keine Analyse', 'daje nutzt keine Analyse-, Werbe- oder Tracking-Dienste und setzt keine Cookies. Schriften liegen in der App. Damit daje auch ohne Netz läuft, speichert der Browser die Dateien der App (Service Worker), keine Daten anderer Anbieter.'],
  ['Deine Rechte', 'Auskunft, Export, Löschen', 'Du kannst deinen Lernstand jederzeit als Datei sichern, im Konto löschen oder das ganze Konto löschen. Fragen zum Datenschutz: hallo@theisapps.de.']
];
const LEGAL_LIBS = [
  ['jsPDF', '2.5.2', '© 2010–2021 James Hall, yWorks GmbH', 'PDF-Arbeitsblätter', 'MIT', 'vendor/LICENSE-jspdf.txt'],
  ['html2canvas-pro', '2.4.5', '© 2024 yorickshan and html2canvas-pro contributors', 'PDF-Arbeitsblätter', 'MIT', 'vendor/LICENSE-html2canvas-pro.txt'],
  ['supabase-js', '2.117.2', '© 2020 Supabase', 'Konto und Klassensitzungen', 'MIT', 'vendor/supabase-LICENSE'],
  ['QR Code Generator', '', '© 2009 Kazuhiko Arase', 'QR-Codes für Klassenlinks', 'MIT', 'vendor/LICENSE-qrcode.txt'],
  ['Inter', '', '© 2016 The Inter Project Authors', 'Schrift', 'OFL 1.1', 'assets/OFL-Inter.txt'],
  ['Schibsted Grotesk', '', '© 2023 The Schibsted-Grotesk Project Authors', 'Schrift', 'OFL 1.1', 'assets/OFL-Schibsted.txt'],
  ['Atkinson Hyperlegible', '', '© 2020 Braille Institute of America', 'Schrift', 'OFL 1.1', 'assets/fonts/OFL-atkinson-hyperlegible.txt'],
  ['Lora', '', '© 2011 The Lora Project Authors', 'Schrift', 'OFL 1.1', 'assets/fonts/OFL-lora.txt']
];
const LEGAL_ICON = {
  impressum: '<path d="M5 20.5V6.5L12 3l7 3.5v14"/><path d="M3.5 20.5h17"/><path d="M9 20.5v-5h6v5"/><path d="M9.5 10h5"/>',
  datenschutz: '<path d="M12 3.2 19 6v5.6c0 4.4-3 7.8-7 9.2-4-1.4-7-4.8-7-9.2V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  lizenzen: '<path d="M6 3.5h9l3.5 3.5v13.5H6z"/><path d="M15 3.5V7h3.5"/><path d="M9 12h6M9 15.5h6"/>'
};
const legalIcon = k => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LEGAL_ICON[k]}</svg>`;
let legalJump = '';
function legalOpen(target) {
  legalJump = target || '';
  if (view === 'quellen') return legalScroll();
  nav('quellen');
}
function legalScroll() {
  const id = legalJump;
  legalJump = '';
  const el = id && $(id);
  if (!el) return;
  setTimeout(() => {
    el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    el.querySelector('h2')?.focus({ preventScroll: true });
  }, 30);
}
function sources() {
  const ext = '<span class="legal-go" aria-hidden="true">↗</span>';
  const card = (k, title, sub, attrs) => `<${attrs.startsWith('href') ? 'a' : 'button type="button"'} class="legal-card glass" ${attrs}><span class="legal-ico">${legalIcon(k)}</span><span class="legal-txt"><b>${title}</b><small>${sub}</small></span>${attrs.startsWith('href') ? ext : '<span class="legal-go" aria-hidden="true">›</span>'}</${attrs.startsWith('href') ? 'a' : 'button'}>`;
  const signed = typeof ACC !== 'undefined' && ACC.user;
  $('main').innerHTML =
    `<div class="page legal-page"><div class="page-title"><div class="eyebrow">RECHTLICHES</div><h1>Rechtliches und Quellen.</h1><p>Impressum, Datenschutz, Lizenzen und Bildnachweise auf einen Blick.</p></div>
    <nav class="legal-cards" aria-label="Rechtliches">
      ${card('impressum', 'Impressum', 'Anbieter · theisapps.de', `href="${LEGAL.impressum}" target="_blank" rel="noopener"`)}
      ${card('datenschutz', 'Datenschutz', 'Was daje speichert', 'data-legal="recht-datenschutz"')}
      ${card('lizenzen', 'Lizenzen', 'Open Source und Schriften', 'data-legal="recht-lizenzen"')}
    </nav>
    <section class="legal-sec glass" id="recht-datenschutz" aria-labelledby="recht-ds-h"><h2 id="recht-ds-h" tabindex="-1">Datenschutz kurz erklärt</h2>
      <p class="legal-lead">Ohne Werbung, ohne Tracking. Hier das Wichtigste; verbindlich ist die vollständige Erklärung auf theisapps.de.</p>
      <div class="legal-list">${LEGAL_PRIVACY.map(([t, s, b]) => `<details class="legal-det"><summary><span class="legal-sum"><b>${t}</b><small>${s}</small></span><span class="acc-chev" aria-hidden="true">›</span></summary><p>${b}</p></details>`).join('')}</div>
      <div class="legal-actions"><a class="button secondary" href="${LEGAL.datenschutz}" target="_blank" rel="noopener">Vollständige Datenschutzerklärung</a><button class="button secondary" type="button" data-kl-schule>Für Schulleitung und Datenschutz</button>${signed ? '<button class="button secondary" type="button" data-acc-open>Konto und Daten verwalten</button>' : ''}<a class="quiet" href="mailto:${LEGAL.mail}">${LEGAL.mail}</a></div>
    </section>
    <section class="legal-sec glass" id="recht-lizenzen" aria-labelledby="recht-lz-h"><h2 id="recht-lz-h" tabindex="-1">Open Source und Schriften</h2>
      <p class="legal-lead">daje nutzt diese freien Bausteine. Die Lizenztexte liegen der App bei.</p>
      <ul class="legal-lic">${LEGAL_LIBS.map(([n, v, c, use, lic, file]) => `<li><span class="legal-lic-name"><b>${n}</b>${v ? `<small class="legal-ver">${v}</small>` : ''}<small>${c} · <span>${use}</span></small></span><a class="legal-badge" href="${file}" target="_blank" rel="noopener"><span class="sr-only">Lizenztext</span> ${lic}</a></li>`).join('')}</ul>
      <p class="legal-note small muted">„QR Code“ ist eine eingetragene Marke der DENSO WAVE INCORPORATED.</p>
    </section>
    <h2 class="legal-h">Bildnachweise und Inhalte</h2>${Object.entries(PHOTOS)
      .map(
        ([id, x]) =>
          `<article class="source-item glass" id="source-${id}"><img src="${x.file}" alt="${x.alt}"><div><h3>${esc(x.title)}</h3><p>${esc(x.author)} · ${x.platform} · ${x.license}</p><p>${x.changes} Recherche und Abruf: 24. Oktober 2026.</p><div class="source-links"><a href="${x.source}" target="_blank" rel="noopener">Original und Urheber</a><a href="${x.licenseUrl}" target="_blank" rel="noopener">Lizenzbedingungen</a></div></div></article>`
      )
      .join(
        ''
      )}<section class="source-text glass"><h3>Vorschaubilder der Hörübungen</h3><p>Die Titelbilder der Hörübungen sind für daje gestaltet: Schrift und Farbe, keine Fotos. Vorschaubilder werden nicht von YouTube geladen; eine Verbindung zum Anbieter entsteht erst beim Abspielen. Originalquelle und Anbieter stehen bei jeder Hörübung unter Quelle und Hinweise.</p></section><section class="source-text glass" id="quellen-wortschatz"><h3>Wortschatz und Grammatik</h3><p>Wortlisten: Wortauswahl, Reihenfolge und deutsche Entsprechungen folgen dem Vokabelverzeichnis des eingeführten Lehrwerks. Erklärungen und Beispielsätze sind eigene Formulierungen (daje).</p><p>Grammatikübungen sind nach Lernjahren gegliedert und orientieren sich am Lehrplan für Italienisch als dritte Fremdsprache. Merkkästen und Übungen sind eigene Texte; Sachangaben stehen mit Quelle bei der jeweiligen Übung.</p><p>Lesetexte für Sprachmittlung und Leseverstehen sind echte Texte: wörtliche, gekürzte Auszüge aus Wikipedia (Lizenz CC BY-SA 4.0) und von cultura.gov.it, der Website des italienischen Kulturministeriums (Lizenz CC BY 3.0). Autorinnen und Autoren, Fassung, Lizenz und Kürzungen stehen bei der jeweiligen Übung und auf dem Arbeitsblatt. Einige ältere Übungen nutzen noch eigene Übungstexte; sie sind bei der Übung als eigener Text gekennzeichnet und werden schrittweise ersetzt.</p><p>Für Klasse 12/13 (Schreiben Teil B, Kolloquium, passato remoto) kommen gemeinfreie literarische Texte aus Wikisource hinzu (Giovanni Verga, Luigi Pirandello, Edmondo De Amicis; die Autoren sind vor mehr als 70 Jahren gestorben) sowie Artikel der italienischen Verfassung (amtliches Werk, nicht urheberrechtlich geschützt).</p></section><section class="source-text glass" id="quellen-hoeren-ki"><h3>Hörübungen und KI-Unterstützung</h3><p>Hörübungen betten Videos der genannten Kanäle ein oder nutzen gemeinfreie Aufnahmen (Voice of America). Mitschriften zeigen wir nur bei freien Rechten. Übungen, die noch nicht am Audio geprüft sind, tragen einen Hinweis.</p><p>Ein Teil der Aufgaben, Erklärungen und Beispielsätze wurde mit KI-Unterstützung entworfen und redaktionell durchgesehen.</p></section><section class="source-text glass"><h3>Gestaltung und Schrift</h3><p>Eigene Farbwelt daje und weitere Farbwelten (darunter Glas). Schriften: Inter (Rasmus Andersson), Schibsted Grotesk (Bakken & Bæck), Atkinson Hyperlegible (Braille Institute) und Lora (Cyreal), alle unter der SIL Open Font License.</p><div class="source-links"><button class="quiet" data-nav="hilfe">Wissenschaftliche Quellen der Lerntipps</button></div></section></div>`;
  legalScroll();
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-legal]');
  if (!b) return;
  e.preventDefault();
  b.closest('dialog')?.close();
  legalOpen(b.dataset.legal);
});
function verbs() {
  const v = $('verb-select')?.value || 'essere';
  $('main').innerHTML =
    `<div class="page-title"><div class="eyebrow">ERWEITERUNG ZUM AUSPROBIEREN</div><h1>Verbi al presente.</h1><p>Ein erster Einblick in den Verbentrainer mit fünf Verben. Die vollständige Verknüpfung mit allen Lernabschnitten folgt später.</p></div><section class="panel glass"><div class="verb-selects"><label class="field">Verb<select id="verb-select">${Object.keys(
      VERBS
    )
      .map(x => `<option ${x === v ? 'selected' : ''}>${x}</option>`)
      .join(
        ''
      )}</select></label><label class="field">Zeit<select disabled><option>Presente</option></select></label></div><form id="verb-form"><table class="verb-table" aria-label="Verbformen eingeben"><tbody>${['io', 'tu', 'lui / lei', 'noi', 'voi', 'loro'].map((person, i) => `<tr><td><label for="verb-${i}">${person}</label></td><td><input id="verb-${i}" name="verb-${i}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" lang="${config.language}" aria-label="${person} ${v}"><span class="verb-result" id="verb-result-${i}" aria-live="polite"></span></td></tr>`).join('')}</tbody></table><button class="button primary" type="submit">Formen prüfen</button><button class="button secondary" type="reset">Noch einmal</button></form></section>`;
}
function help() {
  helpV2();
}
/* meta (optional): { label, sub, src } für „Weitermachen“ auf der Startseite (views.js weiterMerken);
   src: { secs, opt } (Abschnitte im Wortschatz) | { rec: 1 } (Für heute üben) | sonst Wort-IDs. */
/* Build 15 (L15-06): Redemittel („Wendungen“, Themenliste „Redemittel Oberstufe“) werden nur wiedererkannt – Italienisch →
   Bedeutung (Karten, Auswählen, Zuordnen). Kein Schreiben Deutsch → Italienisch (keine Übersetzungsabfrage, Inhaberregel) und kein
   wörtlicher Vergleich, der bedeutungsgleiche Varianten als falsch wertet. */
const istWendung = w => /^it-redemittel-/.test(String(w?.id || ''));
function start(custom, mode, meta) {
  if ((custom || []).length && custom.every(istWendung) && ['write', 'definition', 'photo'].includes(mode || config.mode)) mode = 'mix';
  if ((mode || config.mode) === 'erinnern') return krErinnern(custom || available(), meta);
  if (krIst(mode || config.mode)) custom = krWoerter(mode || config.mode, custom || available());
  const prev = session;
  const info = roundInfo(meta, prev, custom || available());
  if ((mode || config.mode) === 'match') {
    startMatching(custom || available());
    if (session && session !== prev) Object.assign(session, info);
    if (session && session !== prev) weiterRunde(session, custom || available());
    return;
  }
  const words = custom || available();
  if (!words.length) {
    toast('Für diesen Modus ist in der Auswahl noch kein Eintrag vorhanden.');
    return;
  }
  session = {
    words: shuffle(words).slice(0, Math.min(config.count, words.length)),
    pool: words, // Auswahl, aus der „Noch eine Runde“ neu zieht
    index: 0,
    mode: mode || config.mode,
    flipped: false,
    checked: false,
    correct: false,
    feedback: '',
    hint: '',
    draft: '',
    usedHint: false,
    assisted: 0,
    good: 0,
    missed: [],
    rep: [], // Wiederholung in derselben Runde (1 = zweiter Versuch, Build 8)
    second: 0,
    ...info
  };
  // Build 77: Die Runde endet mit einem Wort, das am ehesten sitzt (Finn 2010; Finn, Miele & Wigfield 2025)
  if (session.mode !== 'mix') session.words = gutesEnde(session.words);
  // Selbstvergleich im Ergebnis: Wörter, die beim letzten Mal an einem früheren Tag noch nicht saßen (Gürel u. a. 2020)
  session.vorher = session.words.filter(w => records[w.id]?.difficult && records[w.id].lastDay < nowDate()).map(w => w.id);
  // Neue Wörter dieser Runde (Ergebnis: „n neue Wörter kennengelernt“)
  session.fresh = session.words.filter(w => !records[w.id]).map(w => w.id);
  // Gemischt (gemischt.js): Reihenfolge und Übungsart je Wort festlegen; „Ganze Lektion abfragen“ schreibt jedes Wort (R10-04)
  if (session.mode === 'mix') Object.assign(session, mixPlan(session.words, words, { ganz: !!session.meta?.src?.ganz }));
  if (krPhasen(session.mode)) Object.assign(session, krBuchstabenPlan(words, session.mode));
  if (!(Array.isArray(session.rep) && session.rep.length === session.words.length)) session.rep = session.words.map(() => 0);
  session.etappe = etappenStart();
  weiterRunde(session, words);
  renderSession();
  window.scrollTo({ top: 0, behavior: 'instant' });
}
/* Das sicherste Wort (höchste Stufe, nicht schwierig, mindestens Stufe 1) ans Ende; sonst bleibt die Reihenfolge */
function gutesEnde(words) {
  const wert = w => (records[w.id] && !records[w.id].difficult ? records[w.id].step || 0 : 0),
    best = Math.max(0, ...words.map(wert));
  if (words.length < 3 || !best) return words;
  const i = words.findIndex(w => wert(w) === best);
  return [...words.slice(0, i), ...words.slice(i + 1), words[i]];
}
/* Woher kam die Runde (Schließen und „Zur Auswahl“ führen dorthin zurück) und wie heißt sie? */
function roundInfo(meta, prev, words) {
  const from = prev?.from || { v: view, coll: view === 'vokabeln' && typeof wsBook !== 'undefined' ? wsBook.get() : null, l: view === 'hoeruebung' && typeof openedListening !== 'undefined' ? openedListening : null };
  const w0 = (words || [])[0];
  return { from, meta: meta || prev?.meta || { label: w0?.label || 'Wortschatz', sub: '' } };
}
/* Für „Weitermachen“: Auswahl und Übungsart der letzten Runde merken (nicht die Bewertungen). */
function weiterRunde(s, pool) {
  if (typeof weiterMerken !== 'function') return;
  const m = s.meta || {};
  let src = m.src;
  if (!src) {
    const ids = (pool || []).map(w => w.id);
    if (!ids.length || ids.length > 800) return;
    src = { ids };
    s.meta = { ...m, src }; // „Fehler wiederholen“ erbt die ganze Auswahl, nicht nur die Fehler
  }
  weiterMerken({ k: 'ws', mode: s.mode, dir: config.direction, label: m.label || '', sub: m.sub || '', src });
}
/* Runde schließen: zurück dorthin, wo sie begonnen hat (Buch im Wortschatz, Hörübung, Startseite …). */
function leaveRound() {
  const f = session?.from || {};
  forgetRound();
  session = null;
  // Build 42 (L41-12): liegt die Ausgangsseite direkt darunter im Verlauf, dorthin zurück – mit der Stelle, an der du warst
  if (typeof verlaufZurueck === 'function' && verlaufZurueck({ v: f.v, b: f.v === 'vokabeln' ? f.coll : undefined, l: f.l || undefined })) return;
  if (f.v === 'vokabeln' && f.coll && typeof wsOpenUnit === 'function') return wsOpenUnit(f.coll);
  if (f.v === 'hoeruebung' && f.l && typeof openListening === 'function') return openListening(f.l);
  return nav(['start', 'vokabeln', 'lernen', 'wortschatz', 'fortschritt', 'hilfe', 'sammlung', 'grammatik', 'hoeren', 'suche'].includes(f.v) ? f.v : 'vokabeln');
}
/* „mit Artikel“ nur, wenn die Lösung selbst mit einem Artikel beginnt (nicht bei Verben, Präpositionen usw.). */
const WITH_ARTICLE = /^(il|lo|la|i|gli|le|un|uno|una|the|a|an|le|la|les|une|des)\s|^(l|un)['’]/i;
function renderSession() {
  const s = session;
  document.body.classList.toggle('in-session', !!s);
  if (!s) return;
  if (s.mode === 'match') return renderMatching();
  if (s.index >= s.words.length) return finish();
  const w = s.words[s.index];
  config.language = w.language || config.language;
  // Übungsart dieser Karte: in gemischten Runden je Wort (gemischt.js), sonst die der Runde
  const kind = sessionKind(s);
  if (kind === 'match') return renderMixMatch();
  // Kennenlernen (neue Wörter in Gemischt): immer Italienisch → Deutsch
  const kreativ = krIst(kind),
    reverse = !kreativ && (kind === 'kennen' || config.direction === 'it-de' || istWendung(w)),
    photo = kind === 'photo',
    def = kind === 'definition',
    cards = kind === 'cards' || kind === 'kennen',
    prompt = def ? w.def : reverse ? w.target : promptDe(w),
    answer = photo || def || !reverse ? w.target : w.translations.join(' / ');
  $('breadcrumb').textContent = `${modeNames[s.mode]} · ${w.label}`;
  const feedback = s.checked && !kreativ
    ? wordFeedbackHTML(s, w, answer, photo || def || !reverse ? config.language : 'de')
    : '';
  // Tipp/Tippfehler-Hinweis direkt unter dem Eingabefeld, über den Akzent-Tasten: bleibt bei offener Tastatur sichtbar
  // und liegt nicht unter „Weiß ich nicht“ (Build 9, S9-10)
  const hintBox = s.hint && !s.checked ? `<div class="feedback hint" role="status">${esc(s.hint)}</div>` : '';
  const form =
    !cards && !s.checked
      ? `<form class="answer-form" id="answer-form"><label class="small muted" for="answer">${photo || def || !reverse ? 'Auf ' + portalLang(config.language) + (WITH_ARTICLE.test(w.target) ? ', mit Artikel' : '') : 'Auf Deutsch'}</label><input class="answer-input" id="answer" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="${photo || def || !reverse ? config.language : 'de'}" placeholder="Deine Antwort" enterkeyhint="go" value="${esc(s.draft || '')}" required>${hintBox}${(photo || def || !reverse) && config.language === 'it' && typeof vbKeys === 'function' ? vbKeys() : ''}<button class="button primary" type="submit">Prüfen</button><button class="button secondary" type="button" data-action="word-hint">Tipp</button></form>`
      : '';
  const choice = kind === 'choice' ? mixChoiceHTML(s, w) : kreativ ? krKarte(s, w, kind) : null;
  const content = choice
    ? choice.content
    : photo
    ? `<div class="flashcard photo-card"><img src="${PHOTOS[w.photo].file}" alt="${PHOTOS[w.photo].alt}"><div class="photo-content"><div class="eyebrow">Auf Italienisch?</div>${s.checked ? `<div class="word-display ${wortLang(answer)}" style="${wortMass(answer)}" lang="${config.language}">${esc(answer)}</div>${speakHTML(w)}` : ''}${form}${feedback}</div></div>`
    : `<div class="flashcard ${cards && !s.flipped ? 'tappable' : ''}" ${cards && !s.flipped ? 'data-action="flip"' : ''}><div class="eyebrow">${def ? 'Welcher Begriff?' : s.flipped ? (kind === 'kennen' ? 'Bedeutung' : 'Lösung') : reverse ? portalLang(config.language) : 'Deutsch'}</div>${w.image && !(cards && s.flipped) && !(reverse && !s.checked) ? `<img class="card-image" src="${esc(w.image)}" alt="">` : ''}${cards && s.flipped ? `<p class="card-question" ${reverse ? `lang="${config.language}"` : ''}>${esc(prompt)}</p>` : ''}<div class="word-display ${def ? 'is-definition' : wortLang(cards && s.flipped ? answer : prompt)}" style="${wortMass(cards && s.flipped ? answer : prompt)}" ${(s.flipped ? !reverse : reverse) || def ? `lang="${config.language}"` : ''}>${wordHTML(cards && s.flipped ? answer : prompt)}</div>${(cards && s.flipped) || kind === 'kennen' || (!cards && !def && reverse && s.checked) ? speakHTML(w) : ''}${cards && s.flipped && w.example ? `<p class="card-example" lang="${config.language}">${esc(w.example)}</p>` : ''}${cards && s.flipped && w.contrast ? `<p class="card-contrast"><b>Unterscheide</b><span lang="${config.language}">${esc(w.contrast)}</span></p>` : ''}${cards && s.flipped ? wordLinksHTML(w, config.language) : ''}${cards && s.flipped && w.related ? relatedHTML(w.related) : ''}${cards ? '' : form + feedback}</div>`;
  const actions = choice
    ? choice.actions
    : cards
    ? s.flipped
      ? kind === 'kennen'
        ? '<button class="button secondary large" data-rate="no">Neu für mich</button><button class="button primary large" data-rate="yes">Kannte ich schon</button>'
        : '<button class="button secondary large" data-rate="no">Nochmal</button><button class="button primary large" data-rate="yes">Gewusst</button>'
      : `<button class="button primary large" data-action="flip">${kind === 'kennen' ? 'Bedeutung zeigen' : 'Lösung zeigen'}</button>`
    : s.checked
      ? '<button class="button primary large" data-action="next">Weiter</button>'
      : '<button class="quiet" data-action="reveal">Weiß ich nicht</button>';
  $('main').innerHTML =
    `${sessionTopHTML(s, s.index, s.index + 1)}<section class="session">${s.mode === 'mix' || kreativ ? mixKindHTML(s, kind) : ''}${content}<div class="session-actions">${actions}</div>${s.mode === 'mix' ? mixNextHTML(s, kind) : ''}</section>`;
  if ($('answer') && typeof vbLastInput !== 'undefined') vbLastInput = $('answer');
  saveRound();
  if (kind === 'hoeren' && !s.checked && !s.hint && s.gehoert !== s.index) {
    s.gehoert = s.index;
    krSprich(0.9);
  }
  sessionFocus(s);
  if (s.checked || s.hint || (cards && s.flipped)) sessionReveal();
}
/* Rückmeldung, Tipp und Kartenrückseite ganz über der klebenden Tastenleiste zeigen (Build 9, S9-01):
   Auf kleinen Geräten und mit großer Schrift lag die Rückmeldung sonst unter „Weiter“. Scrollt nur so weit wie nötig,
   und nie so weit, dass der Anfang der Rückmeldung oben verschwindet. */
function sessionReveal() {
  const go = () => {
    const box = document.querySelector('.session .feedback') || (session && sessionKind(session) !== 'choice' && session.flipped ? document.querySelector('.session .flashcard') : null);
    if (!box) return;
    const bar = document.querySelector('.session .session-actions'),
      r = box.getBoundingClientRect(),
      cs = bar ? getComputedStyle(bar) : null,
      sticky = cs && cs.position === 'sticky' && bar.offsetHeight,
      limit = sticky ? bar.getBoundingClientRect().top - 12 : innerHeight - 12,
      top = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sa-t')) || 0) + 8;
    const need = Math.min(r.bottom - limit, r.top - top);
    if (need > 1) window.scrollBy({ top: need, behavior: 'instant' });
  };
  go();
  requestAnimationFrame(go);
}
/* Wort mit Schrägstrichen anzeigen (Build 9, S9-14/S9-22): Endungen wie „biondo/-a“, „-essa“ bleiben am Wort (kein Umbruch
   zwischen „/“ und „-a“), sonst darf nach „/“ umbrochen werden („il/la“, „tra/fra“). textContent bleibt unverändert. */
/* Build 48: Schriftgröße der Karte nach dem längsten Wort (--wl, CSS), damit auf dem Handy kein Wort getrennt wird;
   lange Wendungen (über 28 Zeichen) eine Stufe kleiner. */
/* Zusatz am Ende in Klammern („aus (ursprüngliche Herkunft)“) steht klein darunter (Build 78); der Text bleibt derselbe */
const WORT_ZUSATZ = /^(.{2,}?)(\s+)(\([^()]{4,}\))$/;
const wortMass = t => `--wl:${Math.max(4, ...String(t || '').replace(WORT_ZUSATZ, '$1').split(/[\s/–-]+/).map(w => w.length))}`;
const wortLang = t => (String(t || '').length > 28 ? 'is-lang' : '');
function wordHTML(t) {
  const z = String(t ?? '').match(WORT_ZUSATZ);
  if (z) return `${wordHTML(z[1])}${z[2]}<small class="wort-zusatz">${esc(z[3])}</small>`;
  return String(t ?? '')
    .split(/(\s+)/)
    .map(tok => {
      if (/^\s+$/.test(tok)) return tok;
      if (/^-\p{L}{1,5}\W*$/u.test(tok)) return `<span class="nobr">${esc(tok)}</span>`;
      // „/-a“, „/-essa“: umbrechen höchstens vor dem Schrägstrich; „(Körper-)Behinderte“: nach „)“ bzw. „-“
      return esc(tok)
        .split(/(\/-\p{L}+)/u)
        .map((part, i) => (i % 2 ? `<wbr><span class="nobr">${part}</span>` : part.replace(/\//g, '/<wbr>').replace(/([)\-])(?=\p{L})/gu, '$1<wbr>')))
        .join('');
    })
    .join('');
}
/* Längster Teil, der nicht umbrochen wird (für kleinere Schrift in engen Kacheln) */
const wordChunk = t => Math.max(0, ...String(t ?? '').split(/\s+|\/(?!-)|(?<=[)\-])(?=\p{L})/u).map(x => x.length));
/* Rückmeldung nach Schreiben/„Weiß ich nicht“ (Build 8): eigene Antwort durchgestrichen neben der Lösung,
   Beispielsatz aus der Wortliste, Hinweis, wenn das Wort in dieser Runde noch einmal kommt. */
function wordFeedbackHTML(s, w, answer, ansLang) {
  const lang = w.language || config.language;
  // Build 42 (L41-17): das Wort steht auch bei „Richtig“ da, mit Lautsprecher (außer bei Fotos, dort zeigt es die Karte)
  const foto = sessionKind(s) === 'photo';
  const sol = !s.correct || s.showAnswer || !foto;
  const ton = ansLang !== 'de' && !foto ? speakHTML(w) : '';
  const yours = !s.correct && s.wrongInput ? `<p class="fb-yours"><span>Deine Antwort:</span> <s lang="${ansLang}">${esc(s.wrongInput)}</s></p>` : '';
  const solHTML = sol ? `<div class="fb-sol">${s.wrongInput && !s.correct ? '<span>Richtig:</span> ' : ''}<b lang="${ansLang}">${esc(answer)}</b>${ton}</div>` : '';
  return `<div class="feedback ${s.correct ? 'good' : 'bad'}" role="status"><p class="fb-head">${esc(s.feedback)}</p>${yours}${solHTML}${exampleHTML(w, lang)}${againHTML(s)}</div>`;
}
/* Deutsche Vorgabe: die erste Bedeutung; sehr kurze („in“ für a) sind allein nicht eindeutig → alle zeigen (Build 42, L41-02) */
const promptDe = w => (String(w.translations[0]).length < 3 ? w.translations.join(' / ') : w.translations[0]);
const exampleHTML = (w, lang) => {
  if (!w.example) return '';
  const l = krSatz(w); // das geübte Wort im Satz hervorheben (Build 78)
  return `<p class="fb-example" lang="${lang}">${l ? `${esc(l.vor)}<b>${esc(l.wort)}</b>${esc(l.nach)}` : esc(w.example)}</p>`;
};
const againHTML = s => (s.againNow ? '<p class="fb-again">Kommt gleich noch einmal.</p>' : '');
/* Falsch oder „Weiß ich nicht“: Das Wort kommt in dieser Runde einmal wieder, etwa 3–4 Karten später (Build 8, LP-2).
   Höchstens einmal je Wort; die Wiederholung ändert die Stufe nicht und zählt nicht ins Ergebnis „auf Anhieb“. */
function requeueWord(s, w, kind, from) {
  if (!s || s.mode === 'match' || !Array.isArray(s.rep)) return false;
  // rep 2 = Vorschau eines neuen Worts in „Ganze Lektion abfragen“: zählt nicht als Wiederholung
  if (s.rep[s.index] || s.words.some((x, i) => s.rep[i] === 1 && x.id === w.id)) return false;
  let p = Math.min(Math.max(from ?? s.index + 1, s.index + 1) + 3, s.words.length);
  // nicht mitten in einen Zuordnen-Block (Gemischt)
  if (s.kinds) while (p < s.words.length && p > 0 && s.kinds[p] === 'match' && s.kinds[p - 1] === 'match' && s.blk[p] === s.blk[p - 1]) p++;
  s.words.splice(p, 0, w);
  s.rep.splice(p, 0, 1);
  if (s.phase) s.phase.splice(p, 0, s.phase[s.index]);
  if (s.kinds) {
    s.kinds.splice(p, 0, kind || 'cards');
    s.blk.splice(p, 0, -1);
  }
  return true;
}
/* Zweiter Versuch (Wiederholung in der Runde): nur Aktivität, keine neue Stufe.
   „beim zweiten Versuch richtig“ zählt nur Wörter, die vorher nicht gewusst waren – nicht die Wiederholung eines
   neuen Worts nach „Neu für mich“ (Build 10, R10-05: sonst „4 nicht gewusst, 6 davon beim zweiten Versuch“). */
function secondTry(s, w, good, method) {
  addActivity(w, good, method);
  if (good && (s.missed || []).some(x => x.id === w.id) && !(s.secondIds || []).includes(w.id)) {
    (s.secondIds = s.secondIds || []).push(w.id);
    s.second = (s.second || 0) + 1;
  }
}
const isRepeat = s => !!(s.rep && s.rep[s.index]);
/* Kopfzeile einer Runde: Schließen, Fortschrittsbalken (done bearbeitet), Zähler „n / gesamt“. */
function sessionTopHTML(s, done, n) {
  const total = s.words.length;
  return `<h1 class="sr-only">${modeNames[s.mode]}</h1><div class="session-top"><button class="close-btn" data-action="end" aria-label="Runde beenden"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button><div class="progress-track" role="progressbar" aria-label="${modeNames[s.mode]}: bearbeitete Karten" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"><div class="progress-fill" style="width:${(100 * done) / total}%"></div></div><span class="session-count">${sessionCountHTML(s, n)}</span></div>`;
}
/* Zähler „5 / 10“: das Ziel bleibt bei der Rundengröße; Wiederholungen in der Runde stehen klein als „+2“ daneben (Build 9, S9-17). */
function sessionCountHTML(s, n) {
  const rep = s.rep || [],
    total = s.words.length,
    base = s.words.filter((w, i) => !rep[i]).length,
    extra = rep.filter(r => r === 1).length,
    pos = s.words.slice(0, Math.min(n, total)).filter((w, i) => !rep[i]).length;
  // Build 42 (L41-10): Vorschau neuer Wörter („Ganze Lektion abfragen“) zählt für sich, danach 1 / 10 fürs Schreiben
  const neu = Math.min(n, total);
  if (s.phase) return `${neu} / ${total}`;
  if (rep[neu - 1] === 2) return `<span>Neu</span> ${rep.slice(0, neu).filter(r => r === 2).length} / ${rep.filter(r => r === 2).length}`;
  return `${Math.max(1, pos)} / ${base}${extra ? `<small class="session-rep" title="Wiederholungen in dieser Runde"> +${extra}</small>` : ''}`;
}
const sessionKind = s => (s.mode === 'mix' ? s.kinds?.[s.index] || 'cards' : s.mode);
/* Laufende Wortschatz-Runde übersteht Neuladen (iPhone/iPad laden Seiten im Hintergrund neu).
   Nur Wort-Verweise, nur in sessionStorage dieses Tabs; Bewertungen sind schon gespeichert und werden nicht wiederholt. */
const ROUND_KEY = 'daje-runde-v1';
function saveRound() {
  try {
    const s = session;
    if (!s || s.mode === 'match' || s.index >= s.words.length) return sessionStorage.removeItem(ROUND_KEY);
    const ids = l => (l || []).map(w => w.id);
    sessionStorage.setItem(
      ROUND_KEY,
      JSON.stringify({ ...krSaveFields(s), t: Date.now(), me: s.meta ? { label: s.meta.label || '', sub: s.meta.sub || '', src: s.meta.src && !s.meta.src.ids ? s.meta.src : null } : null, fr: s.from || null, w: ids(s.words), p: s.pool && s.pool.length <= 500 ? ids(s.pool) : null, i: s.index, m: s.mode, g: s.good, a: s.assisted, x: ids(s.missed), c: s.checked, k: s.correct, f: s.feedback, d: s.draft || '', fl: s.flipped, dir: config.direction, rp: s.rep, sc: s.second || 0, si: s.secondIds || [], hi: s.hinted || [], nw: s.fresh || [], vo: s.vorher || [], wi: s.wrongInput || '', an: !!s.againNow, ...(s.mode === 'mix' ? mixSaveFields(s) : {}) })
    );
  } catch {}
}
function forgetRound() {
  try {
    sessionStorage.removeItem(ROUND_KEY);
  } catch {}
}
function restoreRound() {
  let r = null;
  try {
    r = JSON.parse(sessionStorage.getItem(ROUND_KEY) || 'null');
  } catch {}
  if (!r || !Array.isArray(r.w) || !r.w.length) return false;
  const byId = new Map(allTrainingWords().map(w => [w.id, w]));
  const get = l => (l || []).map(id => byId.get(id));
  const words = get(r.w);
  if (words.some(w => !w) || !(r.i < words.length)) return forgetRound(), false;
  const pool = r.p ? get(r.p).filter(Boolean) : words;
  if (r.dir === 'de-it' || r.dir === 'it-de') config.direction = r.dir;
  session = { words, pool, index: r.i, mode: r.m, flipped: !!r.fl, checked: !!r.c, correct: !!r.k, feedback: r.f || '', hint: '', draft: r.d || '', usedHint: false, assisted: r.a || 0, good: r.g || 0, missed: get(r.x).filter(Boolean), from: r.fr || null, meta: r.me || null, rep: Array.isArray(r.rp) && r.rp.length === words.length ? r.rp : words.map(() => 0), second: r.sc || 0, secondIds: Array.isArray(r.si) ? r.si : [], hinted: Array.isArray(r.hi) ? r.hi : [], vorher: Array.isArray(r.vo) ? r.vo : [], fresh: Array.isArray(r.nw) ? r.nw : [], wrongInput: r.wi || '', againNow: !!r.an };
  if (!krRestore(session, r, byId)) return (session = null), forgetRound(), false;
  if (r.m === 'mix' && !mixRestore(session, r, byId)) return (session = null), forgetRound(), false;
  renderSession();
  return true;
}
/* Tastatur: Eingabefeld bereit (am Computer, oder wenn gerade getippt wurde); nach dem Prüfen führt die Eingabetaste mit „Weiter“ weiter. */
function sessionFocus(s) {
  if (s.checked) return document.querySelector('.session-actions [data-action="next"]')?.focus({ preventScroll: true });
  if (!autoFocusOK()) return;
  // Karten: erster Knopf („Lösung zeigen“, danach „Nochmal“) – Leertaste/Eingabetaste ohne Maus
  const kind = sessionKind(s);
  if (kind === 'cards' || kind === 'kennen' || kind === 'abfragen') return document.querySelector('.session-actions button')?.focus({ preventScroll: true });
  if (kind === 'choice') return document.querySelector('.vb-opts .vb-opt')?.focus({ preventScroll: true });
  const inp = $('answer');
  if (!inp) return;
  inp.focus({ preventScroll: true });
  inp.setSelectionRange(inp.value.length, inp.value.length);
}
function speakHTML(w) {
  if (!w.ipa && !w.audio && !('speechSynthesis' in window)) return '';
  return `<div class="speak-row">${w.ipa ? `<span class="ipa">/${esc(w.ipa.replace(/^\/|\/$/g, ''))}/</span>` : ''}<button class="speak-btn" data-action="speak" aria-label="Aussprache anhören" type="button"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg></button></div>`;
}
function speakWord() {
  const w = session?.words[session.index];
  if (!w) return;
  if (w.audio) {
    new Audio(w.audio).play().catch(() => {});
    return;
  }
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  // Wörterbuch-Schreibweisen (bello/-a, qn, (-sc-), einzelnes „è“) sprechbar machen (speech.js).
  const lang = w.language || config.language;
  const u = new SpeechSynthesisUtterance(w.say || speakable(w.target, lang));
  u.lang = { it: 'it-IT', en: 'en-GB', fr: 'fr-FR', es: 'es-ES' }[lang] || 'it-IT';
  u.voice = pickVoice(u.lang);
  u.rate = 0.9;
  speechSynthesis.speak(u);
}
const normalize = t =>
  t
    .normalize('NFC')
    .toLocaleLowerCase()
    .replace(/[’‘`´]/g, "'")
    .trim()
    .replace(/[.!?]+$/g, '')
    .trim()
    .replace(/\s+/g, ' ');
// Teilen-Fenster ohne Link (N45-12): Feld und Knopf weg, der Hinweis bleibt
const teilenZu = zu => {
  for (const x of [$('share-url')?.closest('label'), $('copy-link')]) if (x) x.hidden = zu;
};
const noAccent = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
let synCache = { sig: '', map: null };
const synKey = t => TheisGrading.norm(String(t).replace(/\s*\([^)]*\)/g, '').replace(/^hier:\s*/i, ''));
// Nomen: nach der Angabe zur Wortart; fehlt sie („lo sportivo / la sportiva“), zählt der Artikel in beiden Sprachen (Build 46, N45-08)
const istNomen = x => (x.grammar ? x.grammar.partOfSpeech === 'noun' : /^(?:(?:il|lo|la|i|gli|le)(?:\/(?:lo|la|le))?\s|l['’])\S/i.test(x.target) && /^(?:der|die|das)(?:\/\S+)?\s\S/.test(x.translations?.[0] || ''));
// Gleichbedeutende Wörter: andere Einträge, die dieselbe (erste) Übersetzung teilen, z. B. adesso/ora = jetzt.
function siblingsOf(w) {
  const all = allTrainingWords(),
    sig = all.length + ':' + w.language;
  if (synCache.sig !== sig) {
    const map = new Map();
    all.forEach(x =>
      (x.translations || []).forEach((t, i) => {
        const k = synKey(t);
        if (k.length < 3) return;
        if (!map.has(k)) map.set(k, []);
        map.get(k).push({ w: x, first: i === 0 });
      })
    );
    synCache = { sig, map };
  }
  const out = new Map(),
    noun = istNomen;
  (w.translations || []).forEach((t, i) =>
    (synCache.map.get(synKey(t)) || []).forEach(e => {
      if (e.w.id === w.id || e.w.language !== w.language || noun(e.w) !== noun(w)) return;
      if (!(i === 0 || e.first)) return;
      if (TheisGrading.norm(e.w.target) === TheisGrading.norm(w.target)) return;
      out.set(e.w.id, { target: e.w.target, grammar: e.w.grammar });
    })
  );
  return [...out.values()];
}
/* Italienisch → Deutsch (Build 42, S3): Einträge mit demselben Stichwort in anderen Listen. Gefragt wird nur mit dem Wort, also gilt
   jede seiner Bedeutungen aus den Listen. Verschieden bleibt, was sich im Artikel (il finale / la finale), im Geschlecht, in Groß- und
   Kleinschreibung (Natale / natale) oder im Satzzeichen (Perché? / perché) unterscheidet. */
let stichCache = { sig: '', map: null };
function stichwort(t) {
  let k = String(t).normalize('NFC').replace(/[’‘`´]/g, "'").replace(/\s*\([^)]*\)/g, '').trim();
  if (/^[^,!?]+,? …$/.test(k)) k = (k[0].toLocaleLowerCase() + k.slice(1)).replace(/,? …$/, ''); // „Infine, …“ = infine
  if (!/[!?…]|\.$/.test(k)) k = k.split(', ')[0]; // „il lago, i laghi“ = il lago
  return k.replace(/\s+/g, ' ').trim();
}
function gleicheStichwoerter(w) {
  const all = allTrainingWords(),
    sig = all.length + ':' + w.language;
  if (stichCache.sig !== sig) {
    const map = new Map();
    all.forEach(x => {
      const k = x.language + '|' + stichwort(x.target);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(x);
    });
    stichCache = { sig, map };
  }
  const art = x => (['masculine', 'feminine'].includes(x.grammar?.gender) ? x.grammar.gender : '');
  return (stichCache.map.get(w.language + '|' + stichwort(w.target)) || []).filter(x => x.id !== w.id && !(art(x) && art(w) && art(x) !== art(w)));
}
// Synonyme, Gegenteil, Wortfamilie (wie die dritte Spalte im Schulbuch)
function wordLinksHTML(w, lang) {
  const rows = [['≈', 'Synonym', w.synonyms], ['↔', 'Gegenteil', w.antonyms], ['→', 'Wortfamilie', w.family]].filter(r => r[2]);
  return rows.length
    ? `<p class="card-links">${rows.map(([sym, name, v]) => `<span class="lnk" title="${name}"><b aria-label="${name}">${sym}</b> <span lang="${lang}">${esc(v)}</span></span>`).join('')}</p>`
    : '';
}
// "E: inhabitant; F: l’habitant; L: …" als kleine Chips
function relatedHTML(r) {
  const names = { E: 'Englisch', F: 'Französisch', L: 'Latein', S: 'Spanisch', D: 'Deutsch' };
  const chips = String(r)
    .split(/\s*[;·]\s*/)
    .filter(Boolean)
    .map(p => {
      const m = p.match(/^([EFLSD])\s*:?\s+(.+)$/);
      return m ? `<span class="rel" title="${names[m[1]]}"><b>${m[1]}</b> ${esc(m[2])}</span>` : `<span class="rel">${esc(p)}</span>`;
    })
    .join('');
  return `<p class="card-related" aria-label="Verwandte Wörter">${chips}</p>`;
}
function checkAnswer() {
  const s = session,
    w = s.words[s.index],
    raw = krRoh($('answer').value.trim(), sessionKind(s));
  if (!raw) return;
  s.draft = raw;
  const kind = sessionKind(s);
  const rev = !krIst(kind) && (istWendung(w) || !(kind === 'photo' || kind === 'definition' || config.direction === 'de-it'));
  const wort = krWort(w, kind);
  const result = TheisGrading.compare(wort, raw, rev, rev ? gleicheStichwoerter(w) : siblingsOf(w));
  if (result.status === 'hint') {
    s.usedHint = true;
    s.hint = TheisGrading.hint(wort, result.kind, rev, 1, result);
    renderSession();
    return;
  }
  s.correct = result.status === 'correct';
  window.dajeHaptik?.(s.correct ? 'richtig' : 'falsch'); // nur in der iOS-App belegt (ios-app/web/native.js)
  s.wrongInput = s.correct ? '' : raw;
  s.feedback = s.correct
    ? s.usedHint
      ? 'Richtig – mit Tipp.'
      : 'Richtig.'
    : 'Noch nicht richtig.';
  if (result.kind === 'article_optional')
    s.feedback = 'Das Wort stimmt. In dieser Liste ist der Artikel optional.';
  if (result.kind === 'article_indef') s.feedback = 'Richtig. Im Buch steht:';
  if (result.kind === 'synonym') s.feedback = rev ? 'Auch richtig! Hier gesucht:' : 'Auch richtig! Im Buch steht:';
  s.showAnswer = result.kind === 'apostrophe';
  if (s.showAnswer) s.feedback = 'Richtig. Mit Akzent:';
  s.checked = true;
  s.hint = '';
  s.hintLevel = 0;
  if (krWerten(s, w, kind)) return renderSession();
  if (isRepeat(s)) secondTry(s, w, s.correct, 'checked');
  else {
    if (s.correct && s.usedHint) {
      rateAssistedWord(w);
      s.assisted++;
      (s.hinted = s.hinted || []).push(w.id); // „Ganze Lektion abfragen“: mit Tipp zählt nicht als „einmal richtig“
    } else rateWord(w, s.correct, 'checked');
    if (s.correct) s.good++;
    else {
      s.missed.push(w);
      s.againNow = requeueWord(s, w, kind);
    }
  }
  renderSession();
}
function rateAssistedWord(w) {
  const old = records[w.id] || { step: 0 };
  records[w.id] = {
    step: old.step,
    difficult: old.difficult || false,
    due: afterDays(1),
    lastDay: nowDate(),
    method: 'assisted',
    attempts: (old.attempts || 0) + 1
  };
  addActivity(w, true, 'checked');
}
// Abstände in Tagen je Stufe (Build 12, FD-02): über 14 Tage hinaus wachsend bis 120 Tage, damit über ein Schuljahr
// neue Wörter dazukommen (vorher endete die Leiter bei 14 Tagen). „Sicher“ bleibt Stufe ≥ 3; alte Stände (höchstens 4) laufen weiter.
const WORD_INTERVALS = [1, 1, 3, 7, 14, 30, 60, 120];
function rateWord(w, good, method) {
  const old = records[w.id] || { step: 0 };
  let step = good
    ? old.lastDay === nowDate()
      ? Math.max(1, old.step)
      : Math.min(WORD_INTERVALS.length - 1, old.step + 1)
    : 0;
  // Selbsteinschätzung („Gewusst“ auf Karten) hebt höchstens bis Stufe 2; höher nur nach geprüftem Abruf (Build 8, LP-4)
  if (good && method === 'self') step = Math.min(step, Math.max(2, old.step || 0));
  records[w.id] = {
    step,
    difficult: !good,
    due: afterDays(WORD_INTERVALS[step]),
    lastDay: nowDate(),
    method,
    attempts: (old.attempts || 0) + 1
  };
  addActivity(w, good, method);
}
function finish() {
  const s = session;
  forgetRound();
  // Ergebnis zählt nur die ersten Versuche; Wiederholungen in der Runde stehen extra (Build 8)
  const rep = s.rep || [],
    first = s.words.filter((w, i) => !rep[i]),
    n = first.length,
    fresh = new Set(s.mode === 'match' ? [] : s.fresh || []),
    newN = first.filter(w => fresh.has(w.id)).length,
    missedIds = new Set(s.missed.map(w => w.id)),
    knownWords = first.filter(w => !fresh.has(w.id)),
    knownGood = knownWords.filter(w => !missedIds.has(w.id)).length,
    needN = missedIds.size;
  const lead = s.mode === 'mix' ? 'So viele Wörter hast du auf Anhieb gewusst.' : s.mode === 'cards' || s.mode === 'abfragen' ? 'So viele Wörter hast du gewusst.' : s.mode === 'match' ? 'So viele Paare hast du beim ersten Versuch verbunden.' : 'So viele Antworten hast du richtig eingegeben.';
  const kind = typeof WEITER_MODES !== 'undefined' && WEITER_MODES[s.mode] ? 'Wortschatz · ' + WEITER_MODES[s.mode] : 'Wortschatz';
  // Build 9 (S9-04): höchstens Überschrift + eine Zeile; die Fehler-Zeile klappt die Wörter auf. Schreiben zeigt immer die Trefferzahl.
  const written = !['mix', 'cards', 'match', 'abfragen'].includes(s.mode);
  const when = s.mode === 'match' ? 'bald' : 'morgen';
  const needText = needN
    ? (needN === 1 ? '1 Wort noch nicht gewusst' : needN + ' Wörter noch nicht gewusst') +
      (s.second ? (needN === 1 ? ', beim zweiten Versuch richtig' : `, ${s.second} davon beim zweiten Versuch richtig`) : '') +
      (needN === 1 ? ` – es kommt ${when} wieder.` : ` – sie kommen ${when} wieder.`)
    : '';
  let head, sub;
  if (newN && !written) {
    // Erste Begegnung mit neuen Wörtern: sachlich zählen statt „auf Anhieb“ bewerten (LP-7); Medaille nur für Wiederholtes
    const h = newN === 1 ? '1 neues Wort kennengelernt' : newN + ' neue Wörter kennengelernt';
    // Build 29 (D28-11): auch hier die Medaille „x von n“ (wie Grammatik, Zahlen, Verben) statt einer Zahl ohne Bezug
    head = knownWords.length ? `${ergebnisMedaille(knownGood, knownWords.length)}<h1>${h}</h1>` : `${ergebnisMedaille(Math.max(0, n - needN), n)}<h1>${h}</h1>`;
    sub = knownWords.length
      ? knownWords.length === 1
        ? knownGood
          ? '1 Wort wiederholt und gewusst.'
          : '1 Wort wiederholt, noch nicht gewusst.'
        : `${knownWords.length} Wörter wiederholt, davon ${knownGood} gewusst.`
      : needN
        ? ''
        : newN === 1
          ? 'Ab morgen kommt es zum Wiederholen.'
          : 'Ab morgen kommen sie zum Wiederholen.';
  } else {
    // „Bleib dran!“ ersetzt durch eine Zeile, die etwas sagt (EMPIRIE, Empfehlung 10)
    head = `${ergebnisMedaille(s.good, n)}<h1>${ergebnisLob(s.good, n)}</h1>`;
    sub = needN ? '' : newN ? (newN === 1 ? '1 neues Wort war dabei.' : newN + ' neue Wörter waren dabei.') : lead;
  }
  const need = needN ? `<details class="round-review erg-need-list"><summary>${needText}</summary><div>${[...new Map(s.missed.map(w => [w.id, w])).values()].map(w => `<div><b lang="${w.language}">${esc(w.target)}</b><span>${esc(w.translations.join(' / '))}</span></div>`).join('')}</div></details>` : '';
  const second = s.second && !needN ? `<p class="small muted">${s.second === 1 ? '1 Wort beim zweiten Versuch gewusst.' : s.second + ' Wörter beim zweiten Versuch gewusst.'}</p>` : '';
  // Ein klarer nächster Schritt: Fehler wiederholen, sonst noch eine Runde (Zuordnen: dieselben Wörter schreiben); „Fertig“ führt zurück.
  // „Ganze Lektion abfragen“ (wortschatz.js): Fehler kommen dort ohnehin wieder, nächster Schritt ist die nächste Runde
  const ganzHTML = typeof ganzStandHTML === 'function' ? ganzStandHTML(s) : '',
    ganzRun = !!s.meta?.src?.ganz;
  const acts = [];
  if (ganzRun) {
    if (typeof ganzOffen === 'function' && ganzOffen(s)) acts.push(['data-ws="ganz-weiter"', 'Weiter in der Lektion']);
  } else if (s.missed.length)
    // Nach dem ersten Kennenlernen ist „Fehler“ das falsche Wort (Build 10, R10-15)
    acts.push(['data-action="retry"', newN && !written ? (needN === 1 ? 'Dieses Wort nochmal' : `Diese ${needN} nochmal`) : `Fehler wiederholen (${needN})`]);
  if (!ganzRun && s.mode === 'match') acts.push(['data-extra="match-write"', 'Diese Wörter schreiben']);
  else if (!ganzRun && s.pool?.length) acts.push(['data-action="again"', 'Noch eine Runde']);
  acts.push(['data-action="leave"', 'Fertig']);
  // Tagesziel in dieser Runde erreicht: als Teil der Ergebnis-Karte statt als Meldung über den Knöpfen (S9-06)
  const geschafft = (s.vorher || []).filter(id => !missedIds.has(id)).length;
  const selbst = geschafft ? `<p class="erg-selbst">${geschafft === 1 ? '1 Wort, das zuletzt noch nicht saß, hast du heute gewusst.' : geschafft + ' Wörter, die zuletzt noch nicht saßen, hast du heute gewusst.'}</p>` : '';
  const goal = s.goalHit ? `<p class="erg-goal">Tagesziel geschafft</p>` : '';
  $('main').innerHTML =
    `<section class="round-result erg glass" style="border-radius:var(--r-xl, 28px)" data-erg="${s.good}/${n}"><div class="eyebrow">${esc(kind)}</div>${goal}${head}${sub ? `<p class="muted">${sub}</p>` : ''}${selbst}${ganzHTML}${etappenErgebnisHTML(s)}${second}${s.assisted ? `<p class="small muted">${s.assisted === 1 ? '1 Wort mit Tipp: Es kommt bald wieder.' : s.assisted + ' Wörter mit Tipp: Sie kommen bald wieder.'}</p>` : ''}${need}<div class="session-actions erg-acts">${acts.length > 1 ? `<button class="button primary" ${acts[0][0]}>${acts[0][1]}</button><div class="erg-zweit">${acts.slice(1).map(([a, t]) => `<button class="button quiet" ${a}>${t}</button>`).join('')}</div>` : acts.map(([a, t]) => `<button class="button primary" ${a}>${t}</button>`).join('')}</div><button class="quiet small" data-nav="hilfe">Wann sollte ich wiederholen?</button></section>`;
  window.scrollTo({ top: 0, behavior: 'instant' });
}
document.addEventListener('click', e => {
  const b = e.target.closest('button,[data-nav],[data-action=flip]');
  if (!b) return;
  const a = b.dataset.action;
  if (b.dataset.nav) {
    e.preventDefault();
    return nav(b.dataset.nav);
  }
  if (b.dataset.close) {
    $(b.dataset.close).close();
    return;
  }
  if (b.dataset.font) {
    prefs.font = b.dataset.font;
    applyLook();
    save('ecco-look-v1', prefs);
    return;
  }
  if (b.dataset.skin) {
    prefs.skin = b.dataset.skin;
    applyLook();
    save('ecco-look-v1', prefs);
    return;
  }
  if (b.dataset.chapter) {
    config.chapter = b.dataset.chapter;
    return home();
  }
  if (b.dataset.scope) {
    config.scope = b.dataset.scope;
    return home();
  }
  if (b.dataset.mode) {
    config.mode = b.dataset.mode;
    return home();
  }
  if (b.dataset.photo) {
    config.chapter = '1';
    config.mode = 'photo';
    const w = WORDS.find(w => w.photo === b.dataset.photo);
    return start([w], 'photo');
  }
  if (b.dataset.word) {
    const w = WORDS.find(w => w.id === b.dataset.word);
    return start([w], 'cards');
  }
  if (b.dataset.rate) {
    const good = b.dataset.rate === 'yes',
      w = session.words[session.index],
      kind = sessionKind(session);
    if (isRepeat(session)) secondTry(session, w, good, 'self');
    else if (kind === 'kennen' && !good) {
      // Neues Wort, „Neu für mich“: kein Fehler (Build 9, S9-05). Gilt als gesehen (Stufe 0) und kommt in der Runde
      // einmal zum Auswählen wieder.
      mixSeen(w);
      (session.seenOnly = session.seenOnly || []).push(w.id);
      requeueWord(session, w, typeof mixDistractors === 'function' && mixDistractors(w, session.pool, 3).length === 3 ? 'choice' : 'cards');
    } else {
      // Kennenlernen (neues Wort in Gemischt): „Gewusst“ zählt wie Erkennen, die Stufe bleibt (LP-3)
      if (kind === 'kennen' && good) mixRecognized(w);
      else rateWord(w, good, 'self');
      if (good) session.good++;
      else {
        session.missed.push(w);
        requeueWord(session, w, kind);
      }
    }
    session.index++;
    session.flipped = false;
    return renderSession();
  }
  if (a === 'word-hint') {
    session.draft = $('answer')?.value || '';
    session.usedHint = true;
    if (session.hintFor !== session.index) {
      session.hintFor = session.index;
      session.hintLevel = 0;
    }
    session.hintLevel += 1;
    session.hint = TheisGrading.hint(
      krWort(session.words[session.index], sessionKind(session)),
      undefined,
      !krIst(sessionKind(session)) && (istWendung(session.words[session.index]) || !(['photo', 'definition'].includes(sessionKind(session)) || config.direction === 'de-it')),
      session.hintLevel
    );
    return renderSession();
  }
  if (a === 'start') return start();
  if (a === 'allphotos') {
    config.chapter = '1';
    config.mode = 'photo';
    return start(
      WORDS.filter(w => w.photo),
      'photo'
    );
  }
  if (a === 'speak') speakWord();
  if (a === 'flip') {
    session.flipped = true;
    window.dajeHaptik?.('karte');
    return renderSession();
  }
  if (a === 'end' || a === 'leave') return leaveRound();
  if (a === 'next') {
    session.index++;
    session.flipped = false;
    session.checked = false;
    session.showAnswer = false;
    session.usedHint = false;
    session.hint = '';
    session.draft = '';
    session.wrongInput = '';
    session.againNow = false;
    return renderSession();
  }
  if (a === 'reveal') {
    const w = session.words[session.index];
    session.checked = true;
    session.correct = false;
    session.wrongInput = '';
    session.feedback = 'Das übst du noch. Die Lösung lautet:';
    if (krWerten(session, w, sessionKind(session))) return renderSession();
    if (isRepeat(session)) secondTry(session, w, false, 'checked');
    else {
      rateWord(w, false, 'checked');
      session.missed.push(w);
      session.againNow = requeueWord(session, w, sessionKind(session));
    }
    return renderSession();
  }
  if (a === 'retry') {
    const pool = session.pool;
    start([...new Map(session.missed.map(w => [w.id, w])).values()], session.mode);
    if (session) session.pool = pool;
    return;
  }
  // „Noch eine Runde“ nach „Für heute üben“: neue Empfehlung (fällige zuerst, sonst Lektion der Klasse)
  if (a === 'again') return session.meta?.src?.rec && typeof startRecommended === 'function' ? startRecommended() : start(session.pool, session.mode);
  // „Mein Fortschritt“: fällige (älteste zuerst) bzw. schwierige Wörter – gemischt wie „Für heute üben“ (LP-4, LP-14)
  if (a === 'due') {
    const due = dueByDate(lernWoerter().filter(w => records[w.id]?.due <= nowDate()));
    start(due.slice(0, Math.min(20, config.count)), 'mix', { label: 'Wörter wiederholen', sub: 'Die von früher zuerst' });
    if (session) session.pool = due;
    return;
  }
  if (a === 'difficult') {
    const hard = dueByDate(lernWoerter().filter(w => records[w.id]?.difficult));
    start(hard.slice(0, config.count), 'mix', { label: 'Wörter zum Festigen', sub: 'Zuletzt nicht gewusst' });
    if (session) session.pool = hard;
    return;
  }
  if (a === 'reset-progress') {
    dajeFrage({ titel: 'Lernstand zurücksetzen?', text: 'Der Lernstand im aktuellen Profil wird gelöscht. Andere Profile bleiben erhalten.', ok: 'Zurücksetzen', destruktiv: true }).then(ja => {
      if (!ja) return;
      records = {};
      activeProfile().records = records;
      activeProfile().history = {};
      persistProfiles();
      progress();
      toast('Dieses Lernprofil wurde zurückgesetzt.');
    });
    return;
  }
  if (b.id === 'look-open') $('look-dialog').showModal();
  if (b.id === 'share') {
    if (view === 'hoeruebung') {
      const u = dajeLinkBase();
      u.searchParams.set('hoeren', openedListening);
      $('share-url').value = u.href;
      // Bezeichnung nach Art der Übung (nicht jede Übung ist eine Hörübung)
      const task = typeof findTask === 'function' ? findTask(openedListening) : null;
      const gram = task?.kind === 'grammar';
      // Build 46 (N45-12): Hörübung, die Lernende nicht sehen → kein Link, kein QR-Code, nur der Hinweis
      const zu = !!task && !gram && listeningHiddenForLearners(task);
      teilenZu(zu);
      if ($('share-title')) $('share-title').textContent = 'Übung teilen';
      if ($('share-lead')) $('share-lead').textContent = zu ? 'Diese Hörübung ist nur für dich sichtbar. Ein Link öffnet sich bei Lernenden nicht. Zeig sie im Unterricht, zum Beispiel in der Beamer-Ansicht.' : gram ? 'Der Link öffnet diese Grammatikübung. Antworten und Notizen werden nicht übertragen.' : 'Der Link öffnet diese Hörübung. Antworten und Notizen werden nicht übertragen.';
      $('copy-result').textContent = !zu && typeof isTeacher === 'function' && isTeacher() ? 'Für die Klasse mit Übersicht, wer fertig ist: „Mit Klasse teilen“ in der Übung.' : '';
      const sq = $('share-qr');
      sq.innerHTML = !zu && typeof qrSVG === 'function' ? qrSVG(u.href, gram ? 'QR-Code zur Grammatikübung' : 'QR-Code zur Hörübung') : '';
      sq.hidden = !sq.innerHTML;
      $('share-dialog').showModal();
      return;
    }
    teilenZu(false);
    const seite = typeof dajeSeitenLink === 'function' ? dajeSeitenLink() : '';
    if (seite) {
      $('share-url').value = seite;
      if ($('share-title')) $('share-title').textContent = 'Diese Seite teilen';
      if ($('share-lead')) $('share-lead').textContent = 'Der Link öffnet genau diese Seite. Dein Lernstand wird nicht übertragen.';
      $('copy-result').textContent = '';
      const sq = $('share-qr');
      if (sq) {
        sq.innerHTML = typeof qrSVG === 'function' ? qrSVG(seite, 'QR-Code zu dieser Seite') : '';
        sq.hidden = !sq.innerHTML;
      }
      $('share-dialog').showModal();
      return;
    }
    const u = dajeLinkBase();
    u.searchParams.set('kapitel', config.chapter);
    u.searchParams.set('umfang', config.scope);
    u.searchParams.set('modus', config.mode);
    u.searchParams.set('richtung', config.direction);
    u.searchParams.set('anzahl', config.count);
    $('share-url').value = u.href;
    $('copy-result').textContent = '';
    if ($('share-title')) $('share-title').textContent = 'Diese Auswahl teilen';
    if ($('share-lead')) $('share-lead').textContent = 'Der Link übernimmt Kapitel, Umfang und Trainingsmodus. Dein Lernstand wird nicht übertragen.';
    if ($('share-qr')) $('share-qr').hidden = true;
    $('share-dialog').showModal();
  }
  if (b.id === 'copy-link') {
    navigator.clipboard
      .writeText($('share-url').value)
      .then(() => ($('copy-result').textContent = 'Link kopiert.'))
      .catch(() => {
        $('share-url').select();
        $('copy-result').textContent = 'Bitte den markierten Link kopieren.';
      });
  }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.id === 'round-count') config.count = Number(el.value);
  if (el.id === 'direction') config.direction = el.value;
  if (['round-count', 'direction'].includes(el.id)) home();
  if (el.id === 'appearance') {
    prefs.appearance = el.value;
    applyLook();
    save('ecco-look-v1', prefs);
  }
  if (el.id === 'phase') {
    prefs.phase = el.value;
    applyLook();
    save('ecco-look-v1', prefs);
  }
  if (el.id === 'verb-select') verbs();
});
// Akzent-Tasten (verbs.js vbKeys) schreiben ins Wortschatz-Feld
document.addEventListener('focusin', e => {
  if (e.target.id === 'answer' && typeof vbLastInput !== 'undefined') vbLastInput = e.target;
});
document.addEventListener('input', e => {
  if (e.target.id === 'answer' && session) {
    session.draft = e.target.value;
    saveRound();
  }
  if (e.target.id === 'word-search') collection(e.target.value);
});
document.addEventListener('submit', e => {
  if (e.target.id === 'answer-form') {
    e.preventDefault();
    checkAnswer();
  }
});
fetch('assets/theis.svg')
  .then(r => r.text())
  .then(s => {
    if (s.startsWith('<svg')) {
      $('brand-logo').innerHTML = s;
      if ($('brand-logo-m')) $('brand-logo-m').innerHTML = s;
    }
  })
  .catch(() => ($('brand-logo').textContent = 'theisapps'));
setupExtras();
setupPortal();
setupShell();
setupI18n();
mirrorLanguageSelect();
applyLook();
// Gewürfelte Runden (wf-…) öffnet wuerfel.js, das später geladen wird.
if (params.get('hoeren') && !/^wf-/.test(params.get('hoeren'))) openListening(params.get('hoeren'));
else if (params.get('reihe')) openSeries(params.get('reihe'));
else nav(params.has('kapitel') ? 'lernen' : 'start');
// Offline-Betrieb: nur über https (GitHub Pages), nicht lokal und nicht in den Tests.
if ('serviceWorker' in navigator && location.protocol === 'https:')
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
