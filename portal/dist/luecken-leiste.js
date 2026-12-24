/*
 * daje · Lückentexte auf Handy und Tablet (Build 11, Abschnitt 7k-b11-luecken).
 *
 *  1. Lücken-Leiste über der Bildschirmtastatur (AL-04): „‹ Lücke 3 / 12 ›“, Akzente à è é ì ò ù, „Fertig“.
 *     Erscheint nur auf Touchgeräten, solange eine Lücke (gap_fill, error_correction, Tabelle, Satzergänzung) den
 *     Fokus hat. Sie sitzt am unteren Rand des sichtbaren Bereichs (visualViewport): im Web-Safari schrumpft nur der
 *     visualViewport, in der App (Capacitor-Tastatur, resize = native) das ganze Fenster; die Rechnung ist dieselbe.
 *     Die App meldet die Tastatur zusätzlich mit keyboardWillShow/keyboardWillHide (Fenster-Ereignisse des Plugins).
 *     Die Akzent-Tasten sind dieselben wie bei Verben und Wortschatz (verbs.js, data-vb-key / vbLastInput).
 *     Die aktive Lücke steht danach bei etwa 30 % der sichtbaren Höhe, damit die Angabe dahinter
 *     („(venire, condizionale)“) und die Zeile davor sichtbar bleiben.
 *  2. Fortschritt in der Korrigieren-Leiste (AL-08): „7 von 19 ausgefüllt“ (Build 13: nur noch der Stand; die Position
 *     „Lücke 3 von 19“ zeigt allein die Lücken-Leiste). Antippen springt zur nächsten leeren Lücke. Bei offener Tastatur steht die Korrigieren-Leiste
 *     nicht im Bild (body.kb-open); dann übernimmt die Lücken-Leiste.
 * Keine neuen Daten, keine neuen Speicherschlüssel: gezählt wird mit answerUnits() aus views.js.
 */
(function () {
  'use strict';
  const TXT = 'input[data-part]:not([type=radio]):not([type=checkbox]):not([type=hidden]):not([readonly]), textarea.sc-input[data-part]:not([readonly])';
  const GAP = TXT + ', .gc';
  const ACCENTS = ['à', 'è', 'é', 'ì', 'ò', 'ù'];
  const ACCENT_NAMES = { à: 'a mit Gravis', è: 'e mit Gravis', é: 'e mit Akut', ì: 'i mit Gravis', ò: 'o mit Gravis', ù: 'u mit Gravis' };
  const coarse = () => matchMedia('(pointer: coarse)').matches;
  // Build 12 (S12-11): auch die Verben-Tabelle („Feld 2 von 6“), gleiche Bedienung wie die Grammatik-Tabelle.
  const VB = '#vb-form input.vb-in[data-vb-in]:not([readonly])';
  const form = () => document.getElementById('listening-form');
  const scopeOf = el => (el && el.closest && el.closest('#listening-form, #vb-form')) || form();
  const inputsOf = f => (f ? [...f.querySelectorAll(f.id === 'vb-form' ? VB : TXT)] : []);
  const isGap = el => !!(el && el.matches && ((el.matches(TXT) && el.closest('#listening-form')) || el.matches(VB)));
  // Build 13 (R13-09, UI13-04): Schreibmodus – dieselbe Leiste über der Tastatur für das Schreibfeld der Sprachmittlung
  // und des Leseverstehens: [Text] · 54 Wörter · Ziel ca. 100 · Akzente · [Fertig]. Fokus bleibt im Feld.
  const isSchreib = el => !!(el && el.matches && el.matches('textarea[data-listen-answer]') && el.closest('#listening-form .oa-schreib'));
  const visible = el => !el.closest('[hidden]') && el.getClientRects().length > 0;

  /* Name einer Lücke je Aufgabentyp: Tabelle „Feld“, Satzergänzung „Satz“, sonst „Lücke“. */
  const kindOf = el => (el.classList.contains('cell') || el.classList.contains('vb-in') ? 'Feld' : el.classList.contains('sc-input') ? 'Satz' : 'Lücke');
  /* Nummer innerhalb der eigenen Aufgabe (wie aria-label „Lücke 4“ und die Nummern nach dem Prüfen). */
  function posOf(el) {
    const fs = el.closest('fieldset.q') || scopeOf(el);
    const list = fs.id === 'vb-form' ? inputsOf(fs) : [...fs.querySelectorAll(GAP)];
    const gc = el.closest('.gc');
    return { n: list.indexOf(gc || el) + 1, m: list.length, kind: kindOf(el) };
  }
  const isEmpty = el => (el.classList.contains('gc') ? !el.classList.contains('is-set') : !String(el.value || '').trim());

  /* ---------- 1. Leiste über der Tastatur ---------- */
  let bar = null;
  let kbNative = false; // App: Tastatur laut Plugin offen
  function build() {
    if (bar) return bar;
    bar = document.createElement('div');
    bar.id = 'll-bar';
    bar.className = 'll-bar';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'Lücken');
    bar.hidden = true;
    // Build 12: Trefferflächen 44 px hoch und ohne tote Lücke dazwischen (wie die iOS-Tastatur, UI12-10); die Position
    // („Lücke 3 von 10“) für VoiceOver immer lesbar (UI12-09); links „Text“ öffnet das Halbblatt über der Tastatur (UI12-03).
    bar.innerHTML =
      `<button type="button" class="ll-text" data-ex-blatt="text" tabindex="-1" aria-label="Text ansehen" hidden><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 5h14M5 9.5h14M5 14h14M5 18.5h9"/></svg><span class="ll-text-t" aria-hidden="true">Text</span></button>` +
      '<span class="ll-wc" aria-hidden="true"></span><div class="ll-nav"><button type="button" class="ll-step" data-ll="prev" tabindex="-1" aria-label="Vorige Lücke">‹</button>' +
      '<span class="ll-pos"><span class="ll-long"></span><span class="ll-short" aria-hidden="true"></span></span>' +
      '<button type="button" class="ll-step" data-ll="next" tabindex="-1" aria-label="Nächste Lücke">›</button></div>' +
      `<div class="ll-keys vb-keys" role="group" aria-label="Akzente einfügen">${ACCENTS.map(a => `<button type="button" class="vb-key ll-key" data-vb-key="${a}" tabindex="-1" aria-label="${ACCENT_NAMES[a]}">${a}</button>`).join('')}</div>` +
      '<button type="button" class="ll-done" data-ll="done" tabindex="-1" aria-label="Fertig"><span class="ll-done-t" aria-hidden="true">Fertig</span><svg class="ll-done-i" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>';
    // Fokus bleibt in der Lücke (sonst schließt iOS die Tastatur beim Antippen der Leiste).
    bar.addEventListener('mousedown', e => e.preventDefault());
    bar.addEventListener('click', e => {
      const b = e.target.closest('[data-ll]');
      if (!b) return;
      const a = document.activeElement;
      window.dajeHaptik?.('auswahl');
      if (b.dataset.ll === 'done') {
        if (a && a.blur) a.blur();
        hide();
        return;
      }
      step(a, b.dataset.ll === 'next' ? 1 : -1);
    });
    document.body.appendChild(bar);
    return bar;
  }
  /* Vorige/nächste Lücke im ganzen Formular, auch in die nächste Aufgabe (Fokus-Modus wie die Eingabetaste). */
  function step(from, dir) {
    const f = scopeOf(from);
    if (!f || !isGap(from)) return;
    const all = inputsOf(f);
    const next = all[all.indexOf(from) + dir];
    if (!next) return;
    const fs = next.closest('fieldset.q');
    if (f.classList.contains('focus') && fs && !fs.classList.contains('is-current') && typeof showFocus === 'function') showFocus(Number(fs.dataset.index));
    next.focus({ preventScroll: true });
    if (next.select) next.select();
    if (typeof vbLastInput !== 'undefined') vbLastInput = next;
    place(true);
  }
  function fill(el) {
    const schreib = isSchreib(el);
    bar.classList.toggle('is-schreib', schreib);
    bar.setAttribute('aria-label', schreib ? 'Schreiben' : 'Lücken');
    if (schreib) {
      wc(el);
      // Akzente nur, wenn auf Italienisch geschrieben wird (Sprachmittlung IT→DE: Antwort auf Deutsch)
      const keys = bar.querySelector('.ll-keys');
      const it = (el.getAttribute('lang') || 'it') === 'it';
      if (keys.hidden === it) keys.hidden = !it;
    } else bar.querySelector('.ll-keys').hidden = false;
    const t0 = bar.querySelector('.ll-text');
    if (schreib) {
      const mitText0 = !!document.querySelector('.lesson-page .reading-card') && matchMedia('(max-width: 699px)').matches;
      if (t0.hidden === mitText0) t0.hidden = !mitText0;
      return;
    }
    const p = posOf(el);
    const all = inputsOf(scopeOf(el));
    const i = all.indexOf(el);
    bar.querySelector('.ll-long').textContent = `${p.kind} ${p.n} von ${p.m}`;
    bar.querySelector('.ll-short').textContent = `${p.n} / ${p.m}`;
    bar.querySelector('[data-ll="prev"]').disabled = i <= 0;
    bar.querySelector('[data-ll="next"]').disabled = i < 0 || i >= all.length - 1;
    // „Text“ nur, wo es einen Lesetext gibt und das Halbblatt gilt (iPhone hochkant)
    const t = bar.querySelector('.ll-text');
    const mitText = !!el.closest('#listening-form') && !!document.querySelector('.lesson-page .reading-card') && matchMedia('(max-width: 699px)').matches;
    if (t.hidden === mitText) t.hidden = !mitText;
  }
  /* Wortzähler in der Leiste (kurz: „54 · ca. 100“, voll für VoiceOver steht unter dem Feld) */
  function wc(el) {
    const w = bar && bar.querySelector('.ll-wc');
    if (!w || typeof wortZahl !== 'function') return;
    const x = typeof currentLesson === 'function' ? currentLesson() : null;
    const q = x && x.questions.find(z => z.id === el.dataset.listenAnswer);
    const z = typeof wortZiel === 'function' ? wortZiel(q) : null;
    const n = wortZahl(el.value);
    // Build 24 (S23-12): bei einer Scaletta (Stichworte) kein Wortzähler
    const t = typeof scalettaVorlage === 'function' && scalettaVorlage(q) !== null ? '' : typeof wortZaehlerText === 'function' ? wortZaehlerText(n, z) : n === 1 ? '1 Wort' : n + ' Wörter';
    if (w.textContent !== t) w.textContent = t;
    const st = typeof wortStand === 'function' ? wortStand(n, z) : '';
    ['kurz', 'ok', 'lang'].forEach(k => w.classList.toggle('is-' + k, st === k));
  }
  // Build 24 (offener Punkt Runde 23): Tastatur + Textblatt auf dem iPhone – wächst das Schreibfeld beim Tippen, rutschte
  // sein Ende (dort steht die Einfügemarke) unter das Blatt; iOS scrollt nur über die Tastatur, nicht über das Blatt.
  let wachsRaf = 0;
  document.addEventListener('input', e => {
    if (bar && !bar.hidden && isSchreib(e.target)) {
      wc(e.target);
      if (document.body.classList.contains('ex-blatt-unten') && !wachsRaf)
        wachsRaf = requestAnimationFrame(() => {
          wachsRaf = 0;
          keepInView(false);
        });
    }
  });
  function hide() {
    if (!bar || bar.hidden) return;
    bar.hidden = true;
    document.body.classList.remove('ll-on');
  }
  /* Leiste an die Unterkante des sichtbaren Bereichs setzen. */
  function position() {
    if (!bar || bar.hidden) return;
    const vv = window.visualViewport;
    const h = bar.offsetHeight;
    const bottom = vv ? vv.offsetTop + vv.height : window.innerHeight;
    const top = Math.round(bottom - h);
    const tf = `translate3d(${vv ? vv.offsetLeft : 0}px, ${top}px, 0)`;
    if (bar.style.transform !== tf) bar.style.transform = tf;
    if (vv && bar.style.width !== vv.width + 'px') bar.style.width = vv.width + 'px';
    // Halbblatt bei offener Tastatur: endet an der Leiste, halbe sichtbare Höhe (CSS-Block „Build 12 · Leisten“)
    const sicht = top - (vv ? vv.offsetTop : 0);
    const root = document.documentElement.style;
    const setv = (k, v) => root.getPropertyValue(k) !== v && root.setProperty(k, v);
    setv('--ll-blatt-h', Math.round(sicht * 0.5) + 'px');
    setv('--ll-blatt-top', top - Math.round(sicht * 0.5) + 'px');
  }
  /* Aktive Lücke auf etwa 30 % der sichtbaren Höhe (über der Leiste), wenn sie außerhalb von 12–50 % liegt. */
  /* Tastatur offen? App: Plugin-Ereignis. Sonst: sichtbare Höhe deutlich kleiner als die größte bisher gesehene
     Fensterhöhe bei gleicher Breite (Safari: visualViewport schrumpft; App ohne Ereignis: Fenster schrumpft). */
  let fullH = 0,
    fullW = 0;
  function kbOpen() {
    const vv = window.visualViewport;
    const h = vv ? vv.height : window.innerHeight;
    if (window.innerWidth !== fullW) (fullW = window.innerWidth), (fullH = 0);
    fullH = Math.max(fullH, window.innerHeight, h);
    return kbNative || h < fullH - 120;
  }
  addEventListener('resize', kbOpen);
  kbOpen();
  // Nie scrollen, solange ein Finger bzw. die Maus unten ist (z. B. Wort aus dem Wortkasten ziehen): sonst läuft das Ziel weg.
  let pressed = 0;
  let placeTimer = 0;
  addEventListener(
    'pointerdown',
    e => {
      pressed++;
      if (!(bar && bar.contains(e.target))) clearTimeout(placeTimer); // eigene Bewegung des Nutzers hat Vorrang
    },
    true
  );
  ['pointerup', 'pointercancel'].forEach(t => addEventListener(t, () => (pressed = Math.max(0, pressed - 1)), true));
  function keepInView(force) {
    const a = document.activeElement;
    if (!(isGap(a) || isSchreib(a)) || !bar || bar.hidden || !kbOpen() || pressed > 0 || document.querySelector('.ix-ghost')) return;
    const vv = window.visualViewport;
    let top = vv ? vv.offsetTop : 0;
    let room = (vv ? vv.height : window.innerHeight) - bar.offsetHeight;
    // Oben: unter dem angedockten Mini-Video bzw. der Audio-Leiste (UI12-03.2); unten: über dem offenen Halbblatt.
    for (const n of document.querySelectorAll('#youtube-container.ex-mini-video, #ex-mini:not([hidden])')) {
      const b = n.getBoundingClientRect().bottom + 8;
      if (b > top) (room -= b - top), (top = b);
    }
    const blatt = document.body.classList.contains('ex-blatt-unten') && document.getElementById('ex-blatt');
    if (blatt && !blatt.hidden) room = Math.max(60, blatt.getBoundingClientRect().top - top);
    const r = a.getBoundingClientRect();
    // Schreibfeld: das Ende (dort wird meist geschrieben) über Blatt bzw. Leiste halten
    if (isSchreib(a)) {
      if (r.bottom > top + room - 8 || (force && r.bottom < top + 40)) {
        const d = r.height > room ? r.bottom - (top + room) + 12 : r.top - top - Math.max(8, (room - r.height) * 0.3);
        if (Math.abs(d) > 8) window.scrollBy(0, d);
      }
      return;
    }
    const rel = (r.top - top) / room;
    if (!force && rel >= 0.12 && rel + r.height / room <= 0.5) return;
    const delta = r.top - (top + room * 0.3);
    if (Math.abs(delta) > 8) window.scrollBy(0, delta);
  }
  /* Nach Fokuswechsel oder Größenänderung: zeigen/verstecken, setzen, Lücke ins Bild (verzögert: iOS scrollt beim
     Öffnen der Tastatur selbst, unsere Position soll danach gelten). */
  function place(force) {
    const a = document.activeElement;
    // S12-01: Wortkasten-Lücken ohne Tastatur (inputmode=none, Wort kommt aus dem Blatt) brauchen weder Akzente noch
    // Leiste. Sonst schob sich die Leiste beim ersten Antippen einer Lücke am unteren Rand unter den Finger.
    if (!coarse() || !(isGap(a) || isSchreib(a)) || a.inputMode === 'none' || document.querySelector('dialog[open]')) return hide();
    build();
    fill(a);
    if (bar.hidden) {
      bar.hidden = false;
      document.body.classList.add('ll-on');
    }
    position();
    clearTimeout(placeTimer);
    placeTimer = setTimeout(() => {
      position();
      keepInView(force);
    }, 90);
  }
  document.addEventListener('focusin', e => {
    if (!isGap(e.target) && !isSchreib(e.target)) return;
    if (typeof vbLastInput !== 'undefined') vbLastInput = e.target;
    place(false);
  });
  document.addEventListener('focusout', () =>
    setTimeout(() => {
      if (!isGap(document.activeElement) && !isSchreib(document.activeElement)) hide();
    }, 120)
  );
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', () => place(false));
    window.visualViewport.addEventListener('scroll', position);
  }
  addEventListener('resize', () => place(false));
  // App (Capacitor-Tastatur): das Plugin schickt diese Ereignisse an window; ohne Plugin bleibt es bei visualViewport.
  addEventListener('keyboardWillShow', () => (kbNative = true));
  addEventListener('keyboardDidShow', () => place(false));
  addEventListener('keyboardWillHide', () => {
    kbNative = false;
    hide();
  });
  window.dajeLueckenLeiste = { place, hide, get open() { return !!bar && !bar.hidden; }, get kbNative() { return kbNative; } };

  /* ---------- 2. Fortschritt in der Korrigieren-Leiste ---------- */
  function progressHTML() {
    // Lang („7 von 19 ausgefüllt“) ab 430 px Breite, auf dem iPhone kurz („7 / 19 ausgefüllt“) neben „Antworten korrigieren“.
    return '<button type="button" class="cb-prog" data-cb-prog><span class="cb-prog-t"></span><span class="cb-prog-s" aria-hidden="true"></span><span class="cb-prog-n" aria-hidden="true"></span><span class="sr-only">Zur nächsten leeren Lücke</span><span class="cb-prog-bar" aria-hidden="true"><i></i></span></button>';
  }
  function refresh() {
    const f = form();
    const cb = f && f.querySelector('.checkbar');
    if (!cb) return;
    const gaps = [...f.querySelectorAll(GAP)];
    let el = cb.querySelector('.cb-prog');
    if (!gaps.length) {
      if (el) el.remove();
      cb.classList.remove('has-prog');
      return;
    }
    if (!el) {
      cb.insertAdjacentHTML('afterbegin', progressHTML());
      el = cb.querySelector('.cb-prog');
      cb.classList.add('has-prog');
    }
    const x = typeof currentLesson === 'function' ? currentLesson() : null;
    const u = x && typeof answerUnits === 'function' ? answerUnits(x, lessonProgress()) : { done: gaps.filter(g => !isEmpty(g)).length, total: gaps.length };
    // Build 13 (UI13-06): Die Korrigieren-Leiste zeigt nur den STAND („3 von 10 ausgefüllt“, immer mit Balken). Die
    // POSITION („Lücke 6 von 10“) steht allein in der Lücken-Leiste über der Tastatur – vorher sah „6/10“ bei
    // fokussierter Lücke aus wie der Stand.
    const text = `${u.done} von ${u.total} ausgefüllt`;
    const short = `${u.done} / ${u.total}`;
    const t = el.querySelector('.cb-prog-t');
    if (t.dataset.src !== text) {
      t.dataset.src = text;
      t.textContent = text;
      el.querySelector('.cb-prog-s').textContent = `${short} ausgefüllt`;
      el.querySelector('.cb-prog-n').textContent = short.replace(/ \/ /, '\u202f/\u202f'); // nur die Zahl: iPhone-Leiste, große Schrift (UI12-12)
    }
    el.querySelector('i').style.width = (u.total ? Math.round((100 * u.done) / u.total) : 0) + '%';
    const open = gaps.some(isEmpty);
    el.setAttribute('aria-disabled', String(!open));
    // Hauptaktion passend zur Lage (U1): solange weniger als die Hälfte ausgefüllt ist, tritt „Korrigieren“ zurück.
    cb.classList.toggle('is-early', u.total > 3 && u.done < u.total / 2);
  }
  /* Nächste leere Lücke nach der aktuellen (sonst von vorn). */
  function goEmpty() {
    const f = form();
    if (!f) return;
    const gaps = [...f.querySelectorAll(GAP)];
    const a = document.activeElement;
    const cur = a && a.closest ? gaps.indexOf(a.closest('.gc') || a) : -1;
    const order = gaps.slice(cur + 1).concat(gaps.slice(0, cur + 1));
    const target = order.find(isEmpty);
    if (!target) return;
    const fs = target.closest('fieldset.q');
    if (f.classList.contains('focus') && fs && !fs.classList.contains('is-current') && typeof showFocus === 'function') showFocus(Number(fs.dataset.index));
    const focusEl = target.classList.contains('gc') ? target.querySelector('.gc-o, .gc-pick') : target;
    target.scrollIntoView({ block: 'center' });
    if (focusEl) focusEl.focus({ preventScroll: true });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-cb-prog]');
    if (!b) return;
    e.preventDefault();
    goEmpty();
  });
  let raf = 0;
  const later = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(refresh);
  };
  ['input', 'change', 'click', 'focusin', 'focusout'].forEach(t => document.addEventListener(t, later));
  const start = () => {
    const main = document.getElementById('main');
    if (main) new MutationObserver(later).observe(main, { childList: true, subtree: true });
    later();
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', start);
  else start();
})();
