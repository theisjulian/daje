'use strict';
/* Build 11 · Layout der Übungsseite je Fenstergröße (UEBERGABE-OPUS.md, 7k-b11-layout).
 *
 * Größenklassen (CSS-Block „Build 11 · Layout“ am Ende von app.css):
 *   kompakt  < 700 px   iPhone hochkant: eine Spalte. Lesetext und Merkkasten über die Knöpfe „Text“/„Merkkasten“ in
 *                       der unteren Leiste (Build 12, vorher schwebende Kapseln), die ein Halbblatt von unten öffnen
 *                       (Frage oben, Text unten: beides gleichzeitig im Blick; zwei Stufen halb/groß). Mit offener
 *                       Tastatur dieselbe Taste in der Lücken-Leiste (luecken-leiste.js).
 *                       Hören: mitlaufender Mini-Player, sobald der Player aus dem Bild gescrollt ist.
 *   mittel   700–1279   iPad hoch/quer, iPhone quer: Seitenleiste in der Übung aus; Text bzw. Video links mitlaufend,
 *                       Aufgaben rechts. Merkkasten ohne Text: unter 1000 px als Seitenblatt von rechts (unter 900 px
 *                       mit Abdunkelung, ab 900 px schiebt es die Aufgabe zur Seite). iPhone quer: Korrigieren-Leiste
 *                       weicht beim Scrollen nach unten (Build 12).
 *   groß     ≥ 1280     Laptop: wie bisher, Lesebreite begrenzt; ab 1400 px steht die Korrigieren-Leiste bei
 *                       Übungen ohne Seitenspalte rechts daneben (mit Tastenkürzeln, nur bei Maus/Trackpad sichtbar).
 * Kein neuer Speicherschlüssel, keine Netzanfragen.
 */
const EX_KOMPAKT = matchMedia('(max-width: 699px)');
const EX_SEITENBLATT = matchMedia('(min-width: 700px) and (max-width: 999px)');

/* Tastenkürzel-Hinweis in der Korrigieren-Leiste (nur Maus/Trackpad, per CSS). Zeigt nur, was es gibt. */
const EX_TEXTFELD = ['gap_fill', 'note_fill', 'error_correction', 'table_fill', 'sentence_completion', 'short_answer'];
const EX_WAHL = ['single_choice', 'true_false', 'true_false_ng', 'multiple_choice'];
function exKuerzelHTML(x) {
  const types = (x?.questions || []).map(q => q.type);
  const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
  const parts = [];
  if (types.some(t => EX_TEXTFELD.includes(t))) parts.push('<span><kbd>↵</kbd> <span>nächste Lücke</span></span>');
  if (types.some(t => EX_WAHL.includes(t))) {
    const n = Math.min(9, Math.max(2, ...x.questions.filter(q => EX_WAHL.includes(q.type)).map(q => (q.type === 'true_false' ? 2 : q.type === 'true_false_ng' ? 3 : (q.options || []).length))));
    parts.push(`<span><kbd>1</kbd>–<kbd>${n}</kbd> <span>Antwort wählen</span></span>`);
  }
  parts.push(`<span><kbd>${mac ? '⌘' : 'Strg'}</kbd> <kbd>↵</kbd> <span>korrigieren</span></span>`);
  return `<small class="ex-kuerzel">${parts.join('<span aria-hidden="true"> · </span>')}</small>`;
}

/* Ziffern 1–9 wählen in der fokussierten Auswahlaufgabe (bzw. der aktuellen im Fokus-Modus) die n-te Antwort. */
document.addEventListener('keydown', e => {
  if (!/^[1-9]$/.test(e.key) || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
  const a = document.activeElement;
  if (a && (a.matches('textarea, select, [contenteditable="true"]') || (a.matches('input') && !/^(radio|checkbox)$/.test(a.type)))) return;
  if (document.querySelector('dialog[open]')) return;
  const form = document.getElementById('listening-form');
  if (!form) return;
  const fs = a?.closest?.('#listening-form fieldset.q') || form.querySelector('fieldset.q.is-current');
  if (!fs) return;
  const opts = [...fs.querySelectorAll('label.opt > input')];
  const inp = opts[Number(e.key) - 1];
  if (!inp || inp.disabled) return;
  e.preventDefault();
  inp.click();
  inp.focus({ preventScroll: true });
});

{
  /* Build 12 (7k-b12-leisten): Die schwebenden Kapseln „Text ansehen“/„Merkkasten“ sind weg. Dieselben Knöpfe stehen
     jetzt IN der unteren Leiste (Korrigieren-Leiste = Werkzeugleiste; im Fokus-Modus eine eigene mitlaufende Gruppe
     vor „Zurück/Weiter“). Damit gibt es unten genau eine Bedienebene, keine Positionsrechnung beim Scrollen und keine
     Layoutverschiebung (UI12-05/07). Stapelreihenfolge siehe CSS-Block „Build 12 · Leisten“. */
  let lessonId = null;
  let miniZu = false;
  let seen = { media: true };
  let beobMedia = null;
  const io = new IntersectionObserver(entries => {
    for (const en of entries) if (en.target === beobMedia) seen.media = en.isIntersecting;
    bald();
  });
  const el = (tag, attrs, html) => {
    const n = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v));
    if (html) n.innerHTML = html;
    return n;
  };
  // Nur schreiben, wenn sich etwas ändert (jeder Schreibzugriff kostet sonst eine Stil-Neuberechnung, UI12-07).
  const setHidden = (n, v) => n && n.hidden !== v && (n.hidden = v);
  const setAttr = (n, k, v) => n && n.getAttribute(k) !== v && n.setAttribute(k, v);
  const setVar = (k, v) => document.documentElement.style.getPropertyValue(k) !== v && document.documentElement.style.setProperty(k, v);
  const haptik = art => window.dajeHaptik?.(art);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  const ICON_TEXT = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 5h14M5 9.5h14M5 14h14M5 18.5h9"/></svg>';
  const ICON_REGEL = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3z"/></svg>';
  /* Werkzeug-Gruppe (Text · Merkkasten). Beschriftung sichtbar ab 700 px, auf dem iPhone nur Symbol mit Namen. */
  const werkzeuge = () =>
    document.getElementById('ex-werkzeuge') ||
    el('div', { id: 'ex-werkzeuge', class: 'ex-werkzeuge', role: 'group', 'aria-label': 'Text und Merkkasten' },
      `<button type="button" class="ex-wz" data-ex-blatt="text" aria-controls="ex-blatt" aria-expanded="false" aria-label="Text ansehen" title="Text ansehen" hidden>${ICON_TEXT}<span class="ex-wz-t" aria-hidden="true">Text</span></button>` +
        `<button type="button" class="ex-wz" data-ex-blatt="regel" aria-controls="ex-blatt" aria-expanded="false" aria-label="Merkkasten" title="Merkkasten" hidden>${ICON_REGEL}<span class="ex-wz-t" aria-hidden="true">Merkkasten</span></button>`);

  /* ---------- Blatt für Text und Merkkasten ----------
     Kompakt: Halbblatt von unten mit Griff und zwei Stufen (halb / groß, wie iOS-Detents), nicht modal – die Aufgabe
     darüber bleibt bedienbar. Mittel: Seitenblatt von rechts; ab 900 px schiebt es die Aufgabe zur Seite (Inspektor),
     darunter liegt es über der Aufgabe und dunkelt leicht ab (dann ehrlich: daneben arbeiten geht nicht). Gleiche
     Familie wie dajeBlatt: Ecken 28 px, Griff, Augenbraue + Titel, runder ×-Knopf, gleiche Bewegung (UI12-06). */
  const blatt = () => {
    let b = document.getElementById('ex-blatt');
    if (b) return b;
    b = el('section', { id: 'ex-blatt', class: 'ex-blatt', role: 'region', 'aria-labelledby': 'ex-blatt-titel', hidden: '' },
      '<button type="button" class="ex-blatt-griff" data-ex-stufe aria-label="Blatt größer"><span class="sheet-grip" aria-hidden="true"></span></button>' +
        '<div class="blatt-kopf"><div class="blatt-titel"><h2 id="ex-blatt-titel" tabindex="-1"></h2><p class="blatt-unter" id="ex-blatt-unter"></p></div><button type="button" class="dlg-x" data-ex-blatt-zu aria-label="Schließen"></button></div>' +
        '<div class="ex-blatt-inhalt" data-ex-inhalt="text"></div><div class="ex-blatt-inhalt" data-ex-inhalt="regel"></div>');
    document.body.appendChild(b);
    // Tastatur offen (Fokus in einer Lücke): Knöpfe im Blatt nehmen den Fokus nicht, sonst schließt iOS die Tastatur.
    b.addEventListener('mousedown', e => {
      if (e.target.closest('button') && istLuecke(document.activeElement)) e.preventDefault();
    });
    griffZiehen(b);
    return b;
  };
  const dim = () => document.getElementById('ex-blatt-dim') || document.body.appendChild(el('div', { id: 'ex-blatt-dim', class: 'ex-blatt-dim', hidden: '' }));
  const istLuecke = a => !!(a && a.matches && a.matches('input:not([type=radio]):not([type=checkbox]):not([type=hidden]), textarea') && a.closest('#listening-form'));
  let opener = null;
  let fokusLuecke = null;
  let scrollVor = null; // Seitenposition vor dem Öffnen (für das Zurückstellen beim Schließen)
  function fuellen(art) {
    const b = blatt();
    const box = b.querySelector(`[data-ex-inhalt="${art}"]`);
    if (box.dataset.lesson === lessonId) return;
    box.dataset.lesson = lessonId;
    box.scrollTop = 0;
    if (art === 'text') {
      const card = document.querySelector('.lesson-page .reading-card');
      box.setAttribute('lang', card?.getAttribute('lang') || 'it');
      const t = card?.querySelector('h3');
      box.dataset.titel = t ? t.textContent.trim() : '';
      const herkunft = card?.querySelector('.text-herkunft'); // Build 13: „Übungstext (eigener Text)“ auch im Text-Blatt
      box.innerHTML = `${herkunft ? `<p class="text-herkunft">${herkunft.innerHTML}</p>` : ''}<div class="reading-body">${card?.querySelector('.reading-body')?.innerHTML || ''}</div>`;
    } else {
      const fold = document.querySelector('.lesson-page .rule-fold');
      const c = fold ? fold.cloneNode(true) : null;
      c?.querySelector('summary')?.remove();
      box.removeAttribute('lang');
      box.dataset.titel = fold?.querySelector('summary b')?.textContent.trim() || '';
      box.innerHTML = c ? `<div class="rule-card ex-regel">${c.innerHTML}</div>` : '';
    }
  }
  /* Woran arbeite ich gerade? Zuletzt berührtes bzw. fokussiertes Teil der Aufgabe (UI12-02), sonst das Teil an der
     Stelle, auf die man schaut (35 % der Höhe). Im Sortierstapel immer die aktuelle Karte samt Knöpfen. */
  const TEIL = 'input[data-part], textarea[data-part], .gc, [data-ix-slot], .mt-row, .cat-row, label.opt, .sb, .q-options, fieldset.q';
  let zuletzt = null;
  const merke = e => {
    const t = e.target.closest?.('#listening-form') && e.target.closest(TEIL);
    if (t) zuletzt = t;
  };
  document.addEventListener('pointerdown', merke, true);
  document.addEventListener('focusin', merke, true);
  function anker() {
    const sicht = n => n && n.isConnected && n.getClientRects().length && !n.closest('[hidden]');
    let a = sicht(zuletzt) ? zuletzt : null;
    if (a) {
      const r = a.getBoundingClientRect();
      if (r.bottom < -innerHeight || r.top > innerHeight * 2) a = null; // längst weggescrollt: zählt nicht mehr
    }
    if (!a) {
      const x = Math.round(innerWidth / 2);
      const p = document.elementFromPoint(x, Math.round(innerHeight * 0.35));
      a = p?.closest?.('#listening-form') ? p.closest(TEIL) : null;
    }
    if (!a) a = [...document.querySelectorAll('#listening-form fieldset.q')].find(f => f.getClientRects().length && f.getBoundingClientRect().bottom > 80) || null;
    const fs = a?.closest?.('fieldset.q');
    const jetzt = fs?.querySelector('.cat-stapel .cat-row.is-jetzt');
    if (jetzt && (a === fs || a.closest('.cat-stapel'))) a = jetzt;
    if (a && a.matches('.cat-stapel, .q-options') && a.querySelector('.cat-row.is-jetzt')) a = a.querySelector('.cat-row.is-jetzt');
    return a;
  }
  const obenFrei = () => {
    let y = window.visualViewport ? visualViewport.offsetTop : 0;
    for (const n of document.querySelectorAll('.topbar, #youtube-container.ex-mini-video, #ex-mini:not([hidden])')) {
      if (!n.getClientRects().length) continue;
      const cs = getComputedStyle(n);
      if (cs.position === 'fixed' || cs.position === 'sticky') y = Math.max(y, n.getBoundingClientRect().bottom);
    }
    return y;
  };
  /* Das Teil über die Blattkante holen: zwischen Oberkante und Blatt, etwas über der Mitte. */
  function ueberBlatt(a, b) {
    if (!a) return;
    const kante = b.getBoundingClientRect().top;
    const o = obenFrei() + 12;
    const frei = kante - 12 - o;
    const r = a.getBoundingClientRect();
    const ziel = r.height >= frei ? o : o + Math.max(0, (frei - r.height) * 0.4);
    const d = r.top - ziel;
    if (Math.abs(d) > 4) window.scrollBy(0, d);
  }
  function setzeStufe(b, gross) {
    b.classList.toggle('is-gross', gross);
    setAttr(b.querySelector('[data-ex-stufe]'), 'aria-label', gross ? 'Blatt kleiner' : 'Blatt größer');
  }
  function oeffnen(art, von) {
    const b = blatt();
    fuellen(art);
    const kompakt = EX_KOMPAKT.matches;
    const seite = !kompakt;
    const schiebt = seite && innerWidth >= 900;
    const box = b.querySelector(`[data-ex-inhalt="${art}"]`);
    b.dataset.art = art;
    b.classList.toggle('is-seite', seite);
    setzeStufe(b, false);
    b.querySelectorAll('[data-ex-inhalt]').forEach(x => setHidden(x, x.dataset.exInhalt !== art));
    b.querySelector('#ex-blatt-titel').textContent = art === 'text' ? 'Text' : 'Merkkasten';
    b.querySelector('#ex-blatt-unter').textContent = box.dataset.titel || '';
    setHidden(b.querySelector('#ex-blatt-unter'), !box.dataset.titel);
    if (box.getAttribute('lang')) b.querySelector('#ex-blatt-unter').setAttribute('lang', box.getAttribute('lang'));
    else b.querySelector('#ex-blatt-unter').removeAttribute('lang');
    const a = kompakt ? anker() : null;
    const war = !b.hidden;
    fokusLuecke = istLuecke(document.activeElement) ? document.activeElement : null;
    if (!war) scrollVor = { y: scrollY, nach: null };
    document.body.classList.add('ex-blatt-offen');
    document.body.classList.toggle('ex-blatt-unten', kompakt);
    document.body.classList.toggle('ex-blatt-schiebt', schiebt);
    b.hidden = false;
    setHidden(dim(), !(seite && !schiebt));
    if (!war && !ruhig()) {
      b.classList.remove('is-rein');
      void b.offsetWidth;
      b.classList.add('is-rein');
    }
    // Halbblatt: die Stelle, an der man arbeitet, über die Blattkante holen (nicht den Anfang der Aufgabe).
    if (kompakt && !fokusLuecke) ueberBlatt(a, b);
    if (scrollVor) scrollVor.nach = scrollY;
    opener = von || null;
    document.querySelectorAll('[data-ex-blatt]').forEach(k => setAttr(k, 'aria-expanded', String(k.dataset.exBlatt === art)));
    // Mit offener Tastatur bleibt der Fokus in der Lücke (sonst geht die Tastatur zu); die Lücken-Leiste rückt die
    // Lücke selbst über das Blatt.
    if (fokusLuecke) window.dajeLueckenLeiste?.place(true);
    else b.querySelector('#ex-blatt-titel').focus({ preventScroll: true });
    haptik('auswahl');
    bald();
  }
  function schliessen(fokus = true) {
    const b = document.getElementById('ex-blatt');
    if (!b || b.hidden) return;
    b.hidden = true;
    b.classList.remove('is-rein', 'is-gross');
    setHidden(document.getElementById('ex-blatt-dim'), true);
    document.body.classList.remove('ex-blatt-offen', 'ex-blatt-unten', 'ex-blatt-schiebt');
    document.querySelectorAll('[data-ex-blatt]').forEach(k => setAttr(k, 'aria-expanded', 'false'));
    // Stelle zurück, wenn man dazwischen nicht selbst gescrollt hat.
    if (scrollVor && scrollVor.nach !== null && Math.abs(scrollY - scrollVor.nach) < 4 && !istLuecke(document.activeElement)) window.scrollTo(0, scrollVor.y);
    scrollVor = null;
    bald();
    if (!fokus) return;
    // Tastatur war offen: zurück in die Lücke (UI12-03.3), nicht auf den Knopf.
    if (istLuecke(document.activeElement)) return;
    if (fokusLuecke && fokusLuecke.isConnected) return fokusLuecke.focus({ preventScroll: true });
    (opener && opener.isConnected && !opener.hidden && opener.getClientRects().length ? opener : document.querySelector('#listening-form fieldset.q.is-current, #listening-form fieldset.q'))?.focus?.({ preventScroll: true });
  }
  /* Griff: nach oben ziehen → groß, nach unten → halb bzw. zu; Antippen/Enter wechselt die Stufe. */
  function griffZiehen(b) {
    const g = b.querySelector('.ex-blatt-griff');
    let w = null;
    g.addEventListener('pointerdown', e => {
      if (b.classList.contains('is-seite')) return;
      w = { y: e.clientY, t: Date.now(), id: e.pointerId, moved: false };
      g.setPointerCapture?.(e.pointerId);
    });
    g.addEventListener('pointermove', e => {
      if (!w || e.pointerId !== w.id) return;
      const dy = e.clientY - w.y;
      if (Math.abs(dy) > 6) w.moved = true;
      b.style.transform = dy > 0 ? `translateY(${dy}px)` : '';
    });
    const los = e => {
      if (!w || e.pointerId !== w.id) return;
      const dy = e.clientY - w.y, v = dy / Math.max(1, Date.now() - w.t);
      const moved = w.moved;
      w = null;
      b.style.transform = '';
      if (e.type !== 'pointerup' || !moved) return;
      g.dataset.gezogen = '1'; // folgenden Klick nicht als Antippen werten
      if (dy < -40 || (dy < -16 && v < -0.5)) setzeStufe(b, true), haptik('auswahl');
      else if (dy > 60 || (dy > 20 && v > 0.5)) {
        if (b.classList.contains('is-gross')) setzeStufe(b, false), haptik('auswahl');
        else schliessen(), haptik('karte');
      }
    };
    g.addEventListener('pointerup', los);
    g.addEventListener('pointercancel', los);
    g.addEventListener('click', () => {
      if (g.dataset.gezogen) return delete g.dataset.gezogen;
      setzeStufe(b, !b.classList.contains('is-gross'));
      haptik('auswahl');
    });
  }
  document.addEventListener('click', e => {
    const k = e.target.closest?.('[data-ex-blatt]');
    if (k) {
      const b = document.getElementById('ex-blatt');
      if (b && !b.hidden && b.dataset.art === k.dataset.exBlatt) return schliessen();
      return oeffnen(k.dataset.exBlatt, k);
    }
    if (e.target.closest?.('[data-ex-blatt-zu], #ex-blatt-dim')) schliessen();
  });
  // Build 13 (R13-09): „Text“ in der Werkzeugleiste nimmt dem Schreibfeld bzw. der Lücke nicht den Fokus (sonst
  // schließt iOS die Tastatur); gilt auch für Knöpfe, die das Blatt öffnen („Im Text zeigen“).
  document.addEventListener('mousedown', e => {
    if (e.target.closest?.('#ex-werkzeuge [data-ex-blatt]') && istLuecke(document.activeElement)) e.preventDefault();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.body.classList.contains('ex-blatt-offen') && !document.querySelector('dialog[open]')) schliessen();
  });
  window.dajeExBlatt = { oeffnen, schliessen };

  /* ---------- Mini-Player (Hören) ----------
     Video klein oben rechts angedockt bzw. Audio-Leiste mit Pause, ±5 s und Zeit. Erscheint nur, wenn der Player schon
     gestartet wurde und aus dem Bild gescrollt ist. Bei offener Tastatur wird das Video kleiner (CSS, body.ll-on), und
     die Lücken-Leiste setzt die aktive Lücke unter seine Unterkante. */
  const zeit = s => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '–:––');
  const miniAudio = () =>
    document.getElementById('ex-mini') ||
    document.body.appendChild(
      el('div', { id: 'ex-mini', class: 'ex-mini', role: 'group', 'aria-label': 'Aufnahme', hidden: '' },
        '<button type="button" data-ex-mini="-5" aria-label="5 Sekunden zurück"><span aria-hidden="true">−5</span></button>' +
          '<button type="button" class="ex-mini-play" data-ex-mini="play" aria-label="Pause"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path class="i-pause" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/><path class="i-play" d="M8 5l11 7-11 7z" fill="currentColor"/></svg></button>' +
          '<button type="button" data-ex-mini="5" aria-label="5 Sekunden vor"><span aria-hidden="true">+5</span></button>' +
          '<span class="ex-mini-zeit" aria-live="off"></span>' +
          '<button type="button" class="ex-mini-zu" data-ex-mini="zu" aria-label="Mini-Player ausblenden"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>')
    );
  const miniVideoZu = () =>
    document.getElementById('ex-mini-video-zu') ||
    document.body.appendChild(el('button', { type: 'button', id: 'ex-mini-video-zu', class: 'ex-mini-video-zu', 'data-ex-mini': 'zu', 'aria-label': 'Mini-Player ausblenden', hidden: '' }, '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'));
  function miniAudioStand() {
    const au = document.getElementById('listening-audio');
    const m = document.getElementById('ex-mini');
    if (!au || !m || m.hidden) return;
    m.classList.toggle('is-paused', au.paused);
    setAttr(m.querySelector('.ex-mini-play'), 'aria-label', au.paused ? 'Abspielen' : 'Pause');
    const t = `${zeit(au.currentTime)} / ${zeit(au.duration)}`;
    const z = m.querySelector('.ex-mini-zeit');
    if (z.textContent !== t) z.textContent = t;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-ex-mini]');
    if (!b) return;
    const au = document.getElementById('listening-audio');
    const a = b.dataset.exMini;
    if (a === 'zu') {
      miniZu = true;
      return sync();
    }
    if (!au) return;
    if (a === 'play') au.paused ? au.play()?.catch?.(() => {}) : au.pause();
    else au.currentTime = Math.max(0, Math.min((au.duration || 1e9) - 0.1, au.currentTime + Number(a)));
    miniAudioStand();
  });
  ['play', 'pause', 'timeupdate', 'loadedmetadata', 'ended'].forEach(t =>
    document.addEventListener(t, e => {
      if (e.target?.id !== 'listening-audio') return;
      if (t === 'play') miniZu = false;
      miniAudioStand();
      if (t === 'play' || t === 'pause') bald();
    }, true)
  );

  /* Oberkante für mitlaufende Spalten: unter einer stehenbleibenden Kopfzeile (AL-17). Nur bei Größenänderung und
     Seitenwechsel, nicht beim Scrollen. */
  function oben() {
    const t = document.querySelector('.topbar');
    let top = 0;
    if (t && t.getClientRects().length && /sticky|fixed/.test(getComputedStyle(t).position)) top = Math.max(0, Math.round(t.getBoundingClientRect().bottom));
    setVar('--ex-top', top + 12 + 'px');
  }

  /* Hören im Fokus-Modus (S12-09): Die Fragen eines Hördurchgangs („Primo ascolto“) vorher lesen können, ohne
     weiterzublättern. Eine zuklappbare Liste unter dem Player; Antippen springt zur Frage. */
  function vorschau(page) {
    const form = page?.querySelector('#listening-form');
    const box = page?.querySelector('.media-box');
    let v = page?.querySelector('.ex-vorschau');
    const fokus = !!form?.classList.contains('focus');
    const qs = fokus && box ? [...form.querySelectorAll('fieldset.q')] : [];
    const phase = f => f.querySelector('.q-phase')?.textContent.trim() || '';
    const cur = qs.find(f => f.classList.contains('is-current')) || qs[0];
    const ph = cur ? phase(cur) : '';
    const gruppe = ph ? qs.filter(f => phase(f) === ph) : [];
    if (gruppe.length < 2) return v?.remove(); // eine Frage steht ohnehin da
    const key = lessonId + '|' + ph;
    if (v && v.dataset.key === key) return;
    const offen = v?.open && v.dataset.key?.split('|')[0] === lessonId;
    v?.remove();
    v = el('details', { class: 'ex-vorschau', 'data-key': key });
    if (offen) v.open = true;
    const lang = (typeof currentLesson === 'function' && currentLesson()?.language) || 'it';
    v.innerHTML =
      `<summary><span>Fragen vorab lesen</span> <b lang="${lang}">${esc(ph)}</b> <span class="ex-vorschau-n">(${gruppe.length})</span></summary>` +
      `<ol>${gruppe.map(f => `<li><button type="button" class="ex-vorschau-q" data-focus-go="${f.dataset.index}" lang="${lang}">${esc(f.querySelector('.q-prompt')?.textContent.trim() || '')}</button></li>`).join('')}</ol>`;
    box.after(v);
  }

  /* Werkzeuge an die richtige Stelle: in die Korrigieren-Leiste; im Fokus-Modus (Korrigieren-Leiste erst am Ende)
     links IN die Aufgaben-Navigation, die dort selbst die mitlaufende untere Leiste ist (Build 13, UI13-02 – vorher
     eine freie Kapsel, die Antworten und Knöpfe verdeckte). */
  function werkzeugOrt(form) {
    if (!form) return null;
    const bar = form.querySelector(':scope > .checkbar');
    const fokus = form.classList.contains('focus') && !form.classList.contains('at-end');
    if (!fokus && bar) return { parent: bar, vor: bar.firstChild };
    const nav = form.querySelector(':scope > .focus-nav');
    return nav ? { parent: nav, vor: nav.firstChild } : bar ? { parent: bar, vor: bar.firstChild } : null;
  }

  function sync() {
    const page = document.querySelector('#main > .lesson-page');
    const on = !!page && document.body.classList.contains('in-uebung');
    const x = on && typeof currentLesson === 'function' ? currentLesson() : null;
    const id = x ? x.id : null;
    if (id !== lessonId) {
      lessonId = id;
      seen = { media: true };
      miniZu = false;
      zuletzt = null;
      schliessen(false);
    }
    const box = page?.querySelector('.media-box') || null;
    if (box !== beobMedia) {
      if (beobMedia) io.unobserve(beobMedia);
      beobMedia = box;
      seen.media = true;
      if (box) io.observe(box);
    }
    const form = page?.querySelector('#listening-form') || null;
    const lay = page?.querySelector('.listening-layout');
    const blattOffen = document.body.classList.contains('ex-blatt-offen');
    const art = document.getElementById('ex-blatt')?.dataset.art;
    // Werkzeuge: kompakt Text und Merkkasten; mittel nur der Merkkasten, wenn er als Seitenblatt kommt.
    const hatText = !!page?.querySelector('.reading-card');
    const hatRegel = !!page?.querySelector('.rule-fold');
    const textK = on && EX_KOMPAKT.matches && hatText;
    const regelK = on && hatRegel && (EX_KOMPAKT.matches || (EX_SEITENBLATT.matches && !!lay?.classList.contains('lay-regel')));
    const wz = werkzeuge();
    const ort = (textK || regelK) && werkzeugOrt(form);
    if (ort) {
      if (wz.parentElement !== ort.parent || wz !== ort.parent.firstChild) ort.parent.insertBefore(wz, ort.vor);
      ort.parent.classList?.add('has-wz');
      setHidden(wz.querySelector('[data-ex-blatt="text"]'), !textK);
      setHidden(wz.querySelector('[data-ex-blatt="regel"]'), !regelK);
    } else if (wz.parentElement) {
      wz.parentElement.classList.remove('has-wz');
      wz.remove();
    }
    form?.querySelectorAll(':scope > :is(.checkbar, .focus-nav).has-wz').forEach(c => c.contains(wz) || c.classList.remove('has-wz'));
    // Blatt passt nicht mehr zur Fenstergröße (Drehen): schließen.
    if (blattOffen && ((art === 'text' && !textK) || (art === 'regel' && !regelK))) schliessen(false);
    if (on) vorschau(page);
    // Mini-Player
    const frame = page?.querySelector('#youtube-container');
    const au = page?.querySelector('#listening-audio');
    const video = !!frame?.querySelector('iframe');
    const audio = !!au && (!au.paused || au.currentTime > 0);
    const mini = on && !!box && !seen.media && !miniZu;
    const vMini = mini && video;
    if (frame) {
      if (vMini && !frame.classList.contains('ex-mini-video')) box.style.minHeight = box.offsetHeight + 'px';
      frame.classList.toggle('ex-mini-video', vMini);
      if (!vMini && box.style.minHeight) box.style.minHeight = '';
    }
    if (vMini || document.getElementById('ex-mini-video-zu')) setHidden(miniVideoZu(), !vMini);
    const aMini = mini && audio;
    if (aMini || document.getElementById('ex-mini')) setHidden(miniAudio(), !aMini);
    if (aMini) miniAudioStand();
    document.body.classList.toggle('ex-mini-an', vMini || aMini);
  }

  /* iPhone quer (UI12-04): Die Korrigieren-Leiste verdeckte mitten im Bild Lücken und Knöpfe. Wie die Werkzeugleiste in
     Safari: beim Scrollen nach unten weg, beim Scrollen nach oben und am Ende der Aufgaben wieder da. Nur ein Vergleich
     der Scrollrichtung, keine Layoutabfrage je Bild. */
  const QUER = matchMedia('(max-height: 500px) and (min-width: 700px) and (pointer: coarse)');
  let letztesY = 0;
  let quer = false;
  const querScroll = () => {
    const y = scrollY;
    const amEnde = y + innerHeight >= document.documentElement.scrollHeight - 120;
    if (Math.abs(y - letztesY) < 10 && !amEnde) return;
    const weg = y > letztesY && !amEnde && y > 80;
    letztesY = y;
    if (document.body.classList.contains('cb-weg') !== weg) document.body.classList.toggle('cb-weg', weg);
  };
  function querPruefen() {
    const soll = QUER.matches;
    if (soll === quer) return;
    quer = soll;
    if (soll) addEventListener('scroll', querScroll, { passive: true });
    else {
      removeEventListener('scroll', querScroll);
      document.body.classList.remove('cb-weg');
    }
  }

  let raf = 0;
  let mitOben = false;
  function bald(groesse) {
    if (groesse === true) mitOben = true;
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      if (mitOben) oben();
      mitOben = false;
      sync();
    });
  }
  // Kein Scroll-Lauscher für sync: Sichtbarkeit meldet der IntersectionObserver, alles andere ändert sich nur bei
  // Größenänderung oder neuem Inhalt (UI12-07).
  addEventListener('resize', () => (querPruefen(), bald(true)));
  EX_KOMPAKT.addEventListener?.('change', () => bald(true));
  QUER.addEventListener?.('change', querPruefen);
  let letzteSeite = null;
  const start = () => {
    const main = document.getElementById('main');
    if (main)
      new MutationObserver(() => {
        // Kopfzeile kann sich nur mit einer neuen Seite ändern
        const p = main.firstElementChild;
        bald(p !== letzteSeite);
        letzteSeite = p;
      }).observe(main, { childList: true, subtree: true });
    querPruefen();
    bald(true);
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', start);
  else start();
}

/* Build 13 (7k-b13-uebung): untere Leiste messen, Knopftext kürzen, Schreibfeld wächst mit, Ordnen „ganze Sätze“,
   schlanker Kopf auf dem iPhone. Alles nur bei Inhaltsänderung bzw. Größenänderung, kein Scroll-Lauscher. */
{
  const KOMPAKT = matchMedia('(max-width: 699px)');
  const setVar = (k, v) => document.documentElement.style.getPropertyValue(k) !== v && document.documentElement.style.setProperty(k, v);

  /* Höhe der unteren Leiste für scroll-padding/scroll-margin (R13-05: nächste Lücke nie unter der Leiste). Passt
     „Antworten korrigieren“ nicht in die Zeile (große Schrift, Übersetzung), steht „Korrigieren“ da (UI13-12). */
  function leiste() {
    const form = document.getElementById('listening-form');
    if (!form) return;
    const bar = form.querySelector(':scope > .checkbar');
    const btn = bar?.querySelector('.button[type=submit]');
    const nav = form.querySelector(':scope > .focus-nav');
    const zahl = nav?.querySelector('.focus-count');
    const fokus = form.classList.contains('focus') && !form.classList.contains('at-end');
    const sicht = fokus ? nav : bar && !bar.hidden ? bar : null;
    // Abstand der Aufgabenspalte zum Fensterrand in eigenen (ggf. gezoomten) Pixeln: Die iPhone-Leiste reicht über
    // die volle Breite (50vw stimmt bei großer Schrift nicht, #main ist dann gezoomt).
    const fr = form.getBoundingClientRect();
    const z = form.offsetWidth ? fr.width / form.offsetWidth : 1;
    const rl = Math.max(0, Math.round(fr.left / z)) + 'px';
    const rr = Math.max(0, Math.round((document.documentElement.clientWidth - fr.right) / z)) + 'px';
    if (form.style.getPropertyValue('--ex-rand-l') !== rl) form.style.setProperty('--ex-rand-l', rl);
    if (form.style.getPropertyValue('--ex-rand-r') !== rr) form.style.setProperty('--ex-rand-r', rr);
    andocken(form, bar, fr, z);
    // Reihenfolge, wenn es eng wird (Build 15): zuerst verlieren die Werkzeuge ihre Namen, dann wird
    // „Antworten korrigieren“ zu „Korrigieren“ bzw. die Fokus-Leiste dichter.
    werkzeugPlatz(sicht, btn, zahl);
    if (btn && btn.querySelector('.cb-lang') && bar.getClientRects().length) {
      bar.classList.remove('cb-eng');
      if (btn.scrollWidth > btn.clientWidth + 1) bar.classList.add('cb-eng');
    }
    if (zahl && nav.getClientRects().length) {
      nav.classList.remove('fn-eng');
      if (zahl.scrollWidth > zahl.clientWidth + 1) nav.classList.add('fn-eng');
    }
    const h = sicht && sicht.getClientRects().length ? Math.round(sicht.getBoundingClientRect().height) : 0;
    setVar('--ex-leiste-h', (h || 64) + 'px');
  }

  /* Build 15 (L15-08): Auch auf iPad und Laptop ist die untere Leiste eine deckende Werkzeugleiste über die ganze
     Aufgabenspalte, bündig am unteren Rand – vorher schwebte rechts eine Kapsel, neben und unter der halb sichtbare
     Lücken und das Schreibfeld lagen (Fehltipp). Einspaltig reicht sie bis an den Rand des Inhaltsbereichs, zweispaltig
     bis zur Mitte des Spaltenabstands (der Text links bleibt frei). Nicht am Beamer und nicht, wenn die Leiste am
     breiten Bildschirm ohnehin in einer eigenen Spalte rechts neben der Aufgabe steht. */
  const BREIT = matchMedia('(min-width: 700px)');
  // iPhone quer: Höhe ist knapp, die Kapsel weicht dort beim Scrollen ohnehin aus (UI12-04) – bleibt wie bisher
  const QUER_TIEF = matchMedia('(max-height: 500px) and (orientation: landscape)');
  function andocken(form, bar, fr, z) {
    const beamer = document.documentElement.classList.contains('is-beamer');
    const eigeneSpalte = !!bar && !bar.hidden && bar.getClientRects().length && getComputedStyle(bar).gridColumnStart === '2';
    const an = BREIT.matches && !QUER_TIEF.matches && !beamer && !eigeneSpalte;
    if (form.classList.contains('ex-dock') !== an) form.classList.toggle('ex-dock', an);
    if (!an) return;
    // Inhaltsbereich: rechts bis zum Fensterrand, links bis zur Seitenleiste (Laptop) bzw. zum Fensterrand
    const sb = [...document.querySelectorAll('.sidebar')].find(e => e.getClientRects().length && getComputedStyle(e).display !== 'none');
    const sbr = sb ? sb.getBoundingClientRect() : null;
    const mr = { left: sbr && sbr.left < 10 && sbr.right < fr.left ? sbr.right : 0, right: document.documentElement.clientWidth };
    const seite = form.closest('.listening-layout')?.querySelector(':scope > .l-side');
    const sr = seite && seite.getClientRects().length ? seite.getBoundingClientRect() : null;
    const links = sr && sr.width > 40 && sr.right <= fr.left + 1 ? (fr.left - sr.right) / 2 : fr.left - Math.max(0, mr.left);
    const rechts = mr.right - fr.right;
    const dl = Math.max(0, Math.round(links / z)) + 'px';
    const dr = Math.max(0, Math.round(rechts / z)) + 'px';
    if (form.style.getPropertyValue('--ex-dock-l') !== dl) form.style.setProperty('--ex-dock-l', dl);
    if (form.style.getPropertyValue('--ex-dock-r') !== dr) form.style.setProperty('--ex-dock-r', dr);
  }

  /* Build 15 (R13-19/L15-22): Werkzeuge mit Namen („Text“, „Merkkasten“), solange die Leiste in einer Zeile bleibt.
     Passt es nicht (große Schrift, schmales Fenster), stehen nur die Symbole da (Name für VoiceOver bleibt), und beim
     ersten Mal erklärt eine kleine Sprechblase die Symbole. */
  function werkzeugPlatz(leiste, btn, zahl) {
    const wz = document.getElementById('ex-werkzeuge');
    if (!leiste) return;
    const mitWz = !!wz && leiste.contains(wz) && !!leiste.getClientRects().length;
    if (!mitWz) return leiste.classList.remove('wz-eng');
    // Messen ohne Kürzungen: volle Namen, langer Knopftext
    leiste.classList.remove('wz-eng', 'cb-eng', 'fn-eng');
    const zu = e => !!e && e.getClientRects().length && e.scrollWidth > e.clientWidth + 1;
    const knapp = zu(leiste) || (btn && leiste.contains(btn) && zu(btn)) || (zahl && leiste.contains(zahl) && zu(zahl)) || zweiZeilen(leiste);
    if (knapp) {
      leiste.classList.add('wz-eng');
      werkzeugTipp(wz);
    }
  }
  // Leiste bricht um (iPad/Laptop: flex-wrap) – dann sind die Namen zu viel
  const zweiZeilen = l => {
    const kids = [...l.children].filter(k => k.getClientRects().length && getComputedStyle(k).position !== 'absolute' && !k.classList.contains('ex-kuerzel'));
    if (kids.length < 2) return false;
    const r = kids.map(k => k.getBoundingClientRect());
    const unten = Math.min(...r.map(x => x.bottom));
    return r.some(x => x.top >= unten - 1);
  };
  const TIPP_KEY = 'daje-werkzeug-tipp-v1';
  function werkzeugTipp(wz) {
    if (document.getElementById('ex-wz-tipp')) return;
    try {
      if (localStorage.getItem(TIPP_KEY)) return;
    } catch {
      return;
    }
    const namen = [...wz.querySelectorAll('.ex-wz:not([hidden])')].map(b => b.getAttribute('aria-label'));
    if (!namen.length || !wz.getClientRects().length) return;
    const r = wz.getBoundingClientRect();
    if (r.top < innerHeight * 0.5) return;
    const t = document.createElement('div');
    t.id = 'ex-wz-tipp';
    t.className = 'ex-wz-tipp';
    t.setAttribute('aria-hidden', 'true'); // die Knöpfe tragen ihre Namen selbst
    t.innerHTML = [...wz.querySelectorAll('.ex-wz:not([hidden])')].map(b => `<span>${b.innerHTML.replace(/<span class="ex-wz-t"[^]*?<\/span>/, '')} ${b.getAttribute('aria-label')}</span>`).join('');
    t.style.left = Math.max(8, Math.round(r.left)) + 'px';
    t.style.bottom = Math.round(innerHeight - r.top + 10) + 'px';
    document.body.appendChild(t);
    try {
      localStorage.setItem(TIPP_KEY, '1');
    } catch {}
    const weg = () => {
      t.remove();
      removeEventListener('scroll', weg);
      document.removeEventListener('pointerdown', weg, true);
    };
    setTimeout(weg, 5000);
    addEventListener('scroll', weg, { passive: true, once: true });
    document.addEventListener('pointerdown', weg, true);
  }

  /* Schreibfeld wächst mit dem Text (UI13-03): kein Scrollen im Feld, die Schreibmarke bleibt im Bild. */
  const wachsen = t => {
    // Build 15 (L15-09): auch die einzeilige Satz-Umformung (textarea.sc-input) wächst, der ganze Satz bleibt sichtbar.
    if (t && t.matches?.('textarea.sc-input')) {
      t.style.height = 'auto';
      t.style.height = t.scrollHeight + 2 + 'px';
      return;
    }
    if (!t || !t.matches?.('#listening-form textarea[data-listen-answer]')) return;
    const min = Number(t.getAttribute('rows') || 4) * 26;
    t.style.height = 'auto';
    t.style.height = Math.max(min, t.scrollHeight + 2) + 'px';
  };
  document.addEventListener('input', e => wachsen(e.target));
  document.addEventListener('focusin', e => wachsen(e.target));

  /* Ordnen (R13-15): Sätze stehen in der Reihenfolge bis zu 3 Zeilen. Ist einer länger, klappt „Ganze Sätze zeigen“
     unter der Reihenfolge alle auf (Antippen eines Satzes legt ihn zurück, deshalb kein Aufklappen am Satz selbst). */
  function ordnen() {
    document.querySelectorAll('#listening-form .sq[data-ix-order]').forEach(box => {
      const line = box.querySelector(':scope > .sq-line');
      if (!line) return;
      let b = box.querySelector(':scope > .sq-mehr');
      const lang = [...line.querySelectorAll('.sq-text')].some(t => {
        const lh = parseFloat(getComputedStyle(t).lineHeight) || 20;
        return t.scrollHeight > lh * 3 + 4;
      });
      if (!lang) {
        if (b) b.hidden = true;
        return;
      }
      if (!b) {
        b = document.createElement('button');
        b.type = 'button';
        b.className = 'sq-mehr';
        b.setAttribute('aria-expanded', 'false');
        b.innerHTML = '<span class="sq-mehr-auf">Ganze Sätze zeigen</span><span class="sq-mehr-zu" hidden>Sätze kürzer zeigen</span>';
        line.after(b);
      }
      b.hidden = false;
    });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest?.('.sq-mehr');
    if (!b) return;
    const box = b.closest('.sq');
    const auf = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', String(auf));
    box.classList.toggle('sq-auf', auf);
    b.querySelector('.sq-mehr-auf').hidden = auf;
    b.querySelector('.sq-mehr-zu').hidden = !auf;
  });

  /* Schlanker Kopf (UI13-11, iPhone): Sobald der Übungstitel aus dem Bild ist, steht oben unter der Statusleiste
     ‹ Titel und ein 2-px-Fortschritt – wie die kleine Navigationsleiste in iOS. Kein Scroll-Lauscher: ein
     IntersectionObserver auf dem Titel. */
  let kopfZiel = null;
  let titelWeg = false;
  const kopf = () => {
    let k = document.getElementById('ex-kopf');
    if (k) return k;
    k = document.createElement('div');
    k.id = 'ex-kopf';
    k.className = 'ex-kopf';
    k.hidden = true;
    k.innerHTML =
      '<button type="button" class="ex-kopf-zurueck" data-ex-kopf-zurueck><span aria-hidden="true">‹</span><span class="sr-only">Zurück</span></button>' +
      '<span class="ex-kopf-t"></span><span class="ex-kopf-bar" aria-hidden="true"><i></i></span>';
    document.body.appendChild(k);
    return k;
  };
  const io = new IntersectionObserver(en => {
    for (const e of en) if (e.target === kopfZiel) titelWeg = !e.isIntersecting && e.boundingClientRect.top < 0;
    kopfStand();
  });
  function stand() {
    const x = typeof currentLesson === 'function' ? currentLesson() : null;
    if (!x || typeof answerUnits !== 'function' || typeof lessonProgress !== 'function') return 0;
    try {
      const u = answerUnits(x, lessonProgress());
      return u.total ? Math.round((100 * u.done) / u.total) : 0;
    } catch {
      return 0;
    }
  }
  /* Build 37 (D36-24): Die 2-px-Linie des Kopfes ist ein zweiter Fortschritt; solange die Aufgaben-Leiste (.qsteps)
     unter dem Kopf zu sehen ist, ruht sie. Eigener IntersectionObserver, Rand oben = Kopfhöhe (.ex-kopf-mass). */
  let stepsZiel = null,
    stepsDa = false,
    stepsIo = null,
    stepsRand = -1;
  function stepsBeobachten(page) {
    const s = page ? page.querySelector('.qsteps') : null;
    // Kopfhöhe samt sicherem Bereich: .ex-kopf-mass (nur wo portal.js es anlegt), sonst die Höhe des Kopfs selbst
    const mass = document.querySelector('.ex-kopf-mass');
    const kopf = document.querySelector('.ex-kopf');
    const rand = Math.round((mass?.getBoundingClientRect().height || kopf?.offsetHeight || 44) + 8);
    if (s === stepsZiel && rand === stepsRand) return;
    stepsIo?.disconnect();
    stepsZiel = s;
    stepsRand = rand;
    stepsDa = false;
    if (!s) return;
    stepsIo = new IntersectionObserver(
      en => {
        for (const e of en) stepsDa = e.isIntersecting;
        kopfStand();
      },
      { rootMargin: `-${rand}px 0px 0px 0px` }
    );
    stepsIo.observe(s);
  }
  function kopfStand() {
    const page = document.querySelector('#main > .lesson-page');
    const on = !!page && document.body.classList.contains('in-uebung') && KOMPAKT.matches && !document.documentElement.classList.contains('is-beamer');
    const h1 = on ? page.querySelector('.lesson-head h1') : null;
    if (h1 !== kopfZiel) {
      if (kopfZiel) io.unobserve(kopfZiel);
      kopfZiel = h1;
      titelWeg = false;
      if (h1) io.observe(h1);
    }
    const zeigen = on && !!h1 && titelWeg;
    const k = document.getElementById('ex-kopf') || (zeigen ? kopf() : null);
    if (!k) return;
    if (zeigen) {
      // Build 24 (S23-20): ohne die Zeile „ambito tematico: …“
      const t = [...h1.childNodes].filter(n => !(n.classList && n.classList.contains('titel-ambito'))).map(n => n.textContent).join('').trim();
      const te = k.querySelector('.ex-kopf-t');
      if (te.textContent !== t) te.textContent = t;
      te.setAttribute('lang', h1.getAttribute('lang') || 'it');
      const back = page.querySelector('.back-link');
      const zb = k.querySelector('[data-ex-kopf-zurueck]');
      zb.hidden = !back;
      if (back && zb.title !== back.textContent.trim()) zb.title = back.textContent.trim();
      k.querySelector('.ex-kopf-bar i').style.width = stand() + '%';
    }
    stepsBeobachten(on ? page : null);
    k.classList.toggle('ohne-bar', zeigen && stepsDa);
    if (k.hidden === zeigen) k.hidden = !zeigen;
    document.documentElement.classList.toggle('ex-kopf-an', zeigen);
  }
  document.addEventListener('click', e => {
    if (!e.target.closest?.('[data-ex-kopf-zurueck]')) return;
    document.querySelector('#main > .lesson-page .back-link')?.click();
  });
  ['input', 'change'].forEach(t => document.addEventListener(t, () => document.getElementById('ex-kopf')?.hidden === false && kopfStand()));

  let raf = 0;
  const bald = () => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      leiste();
      ordnen();
      kopfStand();
      document.querySelectorAll('#listening-form textarea[data-listen-answer], #listening-form textarea.sc-input').forEach(t => t.value && wachsen(t));
    });
  };
  addEventListener('resize', bald);
  // Build 49: Beim Hereingleiten der Seite ist der gemessene Rand um ein paar Pixel verschoben, die Leiste stand dann
  // schief und ragte am Handy links hinaus. Nach der Bewegung neu messen.
  ['animationend', 'animationcancel', 'transitionend'].forEach(t => document.addEventListener(t, e => e.target.contains?.(document.getElementById('listening-form')) && bald()));
  KOMPAKT.addEventListener?.('change', bald);
  const start = () => {
    const main = document.getElementById('main');
    if (main) new MutationObserver(bald).observe(main, { childList: true, subtree: true });
    new MutationObserver(bald).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    bald();
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', start);
  else start();
}
