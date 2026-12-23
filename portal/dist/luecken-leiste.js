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
 *  2. Fortschritt in der Korrigieren-Leiste (AL-08): „7 von 19 ausgefüllt“ bzw. „Lücke 3 von 19“, solange eine Lücke
 *     den Fokus hat. Antippen springt zur nächsten leeren Lücke. Bei offener Tastatur steht die Korrigieren-Leiste
 *     nicht im Bild (body.kb-open); dann übernimmt die Lücken-Leiste.
 * Keine neuen Daten, keine neuen Speicherschlüssel: gezählt wird mit answerUnits() aus views.js.
 */
(function () {
  'use strict';
  const TXT = 'input[data-part]:not([type=radio]):not([type=checkbox]):not([type=hidden]):not([readonly])';
  const GAP = TXT + ', .gc';
  const ACCENTS = ['à', 'è', 'é', 'ì', 'ò', 'ù'];
  const coarse = () => matchMedia('(pointer: coarse)').matches;
  const form = () => document.getElementById('listening-form');
  const isGap = el => !!(el && el.matches && el.matches(TXT) && el.closest('#listening-form'));
  const visible = el => !el.closest('[hidden]') && el.getClientRects().length > 0;

  /* Name einer Lücke je Aufgabentyp: Tabelle „Feld“, Satzergänzung „Satz“, sonst „Lücke“. */
  const kindOf = el => (el.classList.contains('cell') ? 'Feld' : el.classList.contains('sc-input') ? 'Satz' : 'Lücke');
  /* Nummer innerhalb der eigenen Aufgabe (wie aria-label „Lücke 4“ und die Nummern nach dem Prüfen). */
  function posOf(el) {
    const fs = el.closest('fieldset.q') || form();
    const list = [...fs.querySelectorAll(GAP)];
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
    bar.innerHTML =
      '<div class="ll-nav"><button type="button" class="ll-step" data-ll="prev" tabindex="-1" aria-label="Vorige Lücke">‹</button>' +
      '<span class="ll-pos"><span class="ll-long"></span><span class="ll-short" aria-hidden="true"></span></span>' +
      '<button type="button" class="ll-step" data-ll="next" tabindex="-1" aria-label="Nächste Lücke">›</button></div>' +
      `<div class="ll-keys vb-keys" aria-label="Akzente einfügen">${ACCENTS.map(a => `<button type="button" class="vb-key ll-key" data-vb-key="${a}" tabindex="-1">${a}</button>`).join('')}</div>` +
      '<button type="button" class="ll-done" data-ll="done" tabindex="-1">Fertig</button>';
    // Fokus bleibt in der Lücke (sonst schließt iOS die Tastatur beim Antippen der Leiste).
    bar.addEventListener('mousedown', e => e.preventDefault());
    bar.addEventListener('click', e => {
      const b = e.target.closest('[data-ll]');
      if (!b) return;
      const a = document.activeElement;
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
    const f = form();
    if (!f || !isGap(from)) return;
    const all = [...f.querySelectorAll(TXT)];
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
    const p = posOf(el);
    const f = form();
    const all = f ? [...f.querySelectorAll(TXT)] : [];
    const i = all.indexOf(el);
    bar.querySelector('.ll-long').textContent = `${p.kind} ${p.n} von ${p.m}`;
    bar.querySelector('.ll-short').textContent = `${p.n} / ${p.m}`;
    bar.querySelector('[data-ll="prev"]').disabled = i <= 0;
    bar.querySelector('[data-ll="next"]').disabled = i < 0 || i >= all.length - 1;
  }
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
    bar.style.transform = `translate3d(${vv ? vv.offsetLeft : 0}px, ${Math.round(bottom - h)}px, 0)`;
    if (vv) bar.style.width = vv.width + 'px';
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
    if (!isGap(a) || !bar || bar.hidden || !kbOpen() || pressed > 0 || document.querySelector('.ix-ghost')) return;
    const vv = window.visualViewport;
    const top = vv ? vv.offsetTop : 0;
    const room = (vv ? vv.height : window.innerHeight) - bar.offsetHeight;
    const r = a.getBoundingClientRect();
    const rel = (r.top - top) / room;
    if (!force && rel >= 0.12 && rel + r.height / room <= 0.5) return;
    const delta = r.top - (top + room * 0.3);
    if (Math.abs(delta) > 8) window.scrollBy(0, delta);
  }
  /* Nach Fokuswechsel oder Größenänderung: zeigen/verstecken, setzen, Lücke ins Bild (verzögert: iOS scrollt beim
     Öffnen der Tastatur selbst, unsere Position soll danach gelten). */
  function place(force) {
    const a = document.activeElement;
    if (!coarse() || !isGap(a)) return hide();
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
    if (!isGap(e.target)) return;
    if (typeof vbLastInput !== 'undefined') vbLastInput = e.target;
    place(false);
  });
  document.addEventListener('focusout', () =>
    setTimeout(() => {
      if (!isGap(document.activeElement)) hide();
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
    return '<button type="button" class="cb-prog" data-cb-prog><span class="cb-prog-t"></span><span class="cb-prog-s" aria-hidden="true"></span><span class="sr-only">Zur nächsten leeren Lücke</span><span class="cb-prog-bar" aria-hidden="true"><i></i></span></button>';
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
    const a = document.activeElement;
    const inGap = a && a.closest && a.closest('#listening-form') && (isGap(a) || a.closest('.gc'));
    const p = inGap ? posOf(isGap(a) ? a : a.closest('.gc').querySelector('.gc-o, .gc-pick') || a) : null;
    const text = p ? `${p.kind} ${p.n} von ${p.m}` : `${u.done} von ${u.total} ausgefüllt`;
    const short = p ? `${p.n} / ${p.m}` : `${u.done} / ${u.total}`;
    const t = el.querySelector('.cb-prog-t');
    if (t.dataset.src !== text) {
      t.dataset.src = text;
      t.textContent = text;
      el.querySelector('.cb-prog-s').textContent = p ? `${p.kind} ${short}` : `${short} ausgefüllt`;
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
