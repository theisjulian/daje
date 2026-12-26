'use strict';
/*
 * Build 36 · Lehrkraft am Beamer (UEBERGABE-OPUS.md 7k-b36-lehrkraft)
 *
 * Für die Stunde selbst, ohne Konto, ohne Schülerdaten, offline:
 *  1. Lernstand: Was die Lehrkraft im Lehrkraft-Modus übt (Übungen, Wortschatz), landet nicht in ihrem eigenen Lernstand.
 *  2. „Vergleichen“ (V1): am Beamer sind alle Lösungsstellen verdeckt; Tippen auf eine Stelle, Leertaste oder → deckt die
 *     nächste auf, ← verdeckt sie wieder, „Alle zeigen“, Esc beendet. Keine Bewertung, kein Ergebnis, keine Speicherung.
 *  3. Stundenfolge (V2): Die Übungen der Mappe nacheinander am Beamer („‹ 2 / 5 ›“, Bild↓/Bild↑ vom Presenter, N/P).
 *  4. Beamer-Leiste (F7): höchstens 6 sichtbare Knöpfe, der Rest im Menü „…“.
 *  5. Wortschatz am Beamer (V3): große Karten Italienisch → Deutsch, Leertaste deckt auf, keine Bewertung.
 * Baut auf shell.js („Beamer-Ansicht“, „Beamer · Lösungen“: bmPartSol, bmRight, tag) auf.
 */
(() => {
  const root = document.documentElement;
  const main = document.getElementById('main');
  if (!main) return;
  const beam = () => root.classList.contains('is-beamer');
  // Klasse am <html> nur bei echter Änderung setzen (add/remove lösen sonst immer eine Mutation aus → Beobachter-Schleife)
  const rootKl = (k, on) => root.classList.contains(k) !== !!on && root.classList.toggle(k, !!on);
  const lehrkraft = () => typeof isTeacher === 'function' && isTeacher();
  const T = () => window.bmTeile || {};
  const escH = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const ohneSterne = t => String(t ?? '').replace(/\*\*/g, '');
  const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const aufgabe = () => {
    try {
      return view === 'hoeruebung' && openedListening ? findTask(openedListening) || null : null;
    } catch {
      return null;
    }
  };

  /* Ansage für VoiceOver (Aufdecken, Wechsel der Übung) – eine Zeile, höflich */
  let live = null;
  // Übersetzen (Oberfläche nicht auf Deutsch): feste Teile einzeln, Titel und Lösungen bleiben wie sie sind
  const tr = txt => (typeof uiTranslateText === 'function' ? uiTranslateText(txt) : txt);
  function ansage(t) {
    if (!live) {
      live = document.createElement('p');
      live.className = 'sr-only';
      live.id = 'bm-live';
      live.setAttribute('aria-live', 'polite');
      document.body.append(live);
    }
    live.textContent = '';
    t = tr(t);
    requestAnimationFrame(() => (live.textContent = t));
  }

  /* ---------- 1 · Lernstand der Lehrkraft (F1, F5) ----------
     Im Lehrkraft-Modus (ohne Klassensitzung/Aufgabe als Lernende) gilt ein Zwischenstand je Übung nur bis zum Neuladen:
     keine Antworten, kein Ergebnis, kein „geübt“ im eigenen Fortschritt. Wortschatz: keine Stufe, keine Tagesaktivität. */
  const ohneLernstand = () => {
    if (!lehrkraft()) return false;
    try {
      if (typeof klCur !== 'undefined' && klCur) return false;
    } catch {}
    try {
      if (typeof hwCurrent !== 'undefined' && hwCurrent) return false;
    } catch {}
    return true;
  };
  const fluechtig = Object.create(null);
  window.bmFluechtig = fluechtig; // Tests
  if (typeof lessonProgress === 'function') {
    const base = lessonProgress;
    lessonProgress = function () {
      if (!ohneLernstand()) return base.apply(this, arguments);
      return (fluechtig[openedListening] = fluechtig[openedListening] || { answers: {}, checked: false, transcriptOpened: false });
    };
  }
  if (typeof uebLogCheck === 'function') {
    const base = uebLogCheck;
    uebLogCheck = function () {
      if (ohneLernstand()) return;
      return base.apply(this, arguments);
    };
  }
  // Wortschatz: jede Stelle, die Stufe, Fälligkeit oder Tagesaktivität schreibt
  for (const name of ['rateWord', 'rateAssistedWord', 'addActivity', 'mixSeen']) {
    if (typeof window[name] !== 'function') continue;
    const base = window[name];
    window[name] = function () {
      if (lehrkraft()) return;
      return base.apply(this, arguments);
    };
  }
  if (typeof mixRecognized === 'function') {
    const base = mixRecognized;
    mixRecognized = function () {
      if (lehrkraft()) return;
      return base.apply(this, arguments);
    };
  }
  // Build 39 · Nacharbeit: Verbmaschine und Zahlen-Trainer wie die übrigen Übungen – im Lehrkraft-Modus keine
  // Tagesaktivität (Wochenbalken, Serie) und keine Fehlergewichtung der Verben (daje-verben-fehler-v1).
  // Gewählte Stufe/Übungsart und „Zuletzt geöffnet“ bleiben (Einstellungen, kein Lernstand).
  if (typeof window.dajeUebung === 'function') {
    const base = window.dajeUebung;
    window.dajeUebung = function () {
      if (lehrkraft()) return;
      return base.apply(this, arguments);
    };
  }
  if (typeof vbMark === 'function') {
    const base = vbMark;
    vbMark = function () {
      if (lehrkraft()) return;
      return base.apply(this, arguments);
    };
  }
  // Am Beamer wird nicht korrigiert (kein Urteil an der Wand): Strg+↵ startet stattdessen „Vergleichen“.
  if (typeof checkListening === 'function') {
    const base = checkListening;
    checkListening = function () {
      if (beam() && lehrkraft()) {
        const x = aufgabe();
        if (x && !vglAktiv(x) && stellen(x).length) starten(x);
        return;
      }
      return base.apply(this, arguments);
    };
  }

  /* ---------- 2 · Vergleichen (V1) ---------- */
  let vgl = null; // { id, auf: [Schlüssel in Aufdeck-Reihenfolge] }
  const vglAktiv = x => !!(vgl && beam() && x && vgl.id === x.id);
  const LUECKE = new Set(['gap_fill', 'note_fill', 'error_correction', 'table_fill']);
  /* Lösungsstellen in der Reihenfolge der Nummerierung am Beamer */
  function stellen(x) {
    const form = main.querySelector('#listening-form');
    if (!form || !x) return [];
    const { bmPartSol, bmRight } = T();
    if (!bmPartSol) return [];
    const out = [];
    x.questions.forEach(q => {
      const fs = form.querySelector('#q-' + CSS.escape(q.id));
      if (!fs) return;
      const add = (teil, el, art) => out.push({ key: q.id + '|' + teil, teil, q, fs, el, art });
      if (LUECKE.has(q.type)) fs.querySelectorAll('input.gap[data-part]').forEach(i => bmPartSol(q, i.dataset.part) && add(i.dataset.part, i, 'luecke'));
      else if (q.type === 'gap_choice') fs.querySelectorAll('.gc[data-part]').forEach(g => (q.gaps || []).some(z => z.id === g.dataset.part) && add(g.dataset.part, g, 'wahl'));
      else if (q.type === 'matching') fs.querySelectorAll('.mt-slot[data-ix-slot]').forEach(s => (q.pairs || []).some(z => z.id === s.dataset.ixSlot) && add(s.dataset.ixSlot, s, 'paar'));
      else if (q.type === 'categorize' || q.type === 'speaker_match') fs.querySelectorAll('[data-cat-item]').forEach(r => (q.items || []).some(z => z.id === r.dataset.catItem) && add(r.dataset.catItem, r, 'korb'));
      // Build 40 (P1-3): Sätze ergänzen – jede Zeile eine Stelle, die Lösung steht in ihrer Zeile (nicht als Block am Ende)
      else if (q.type === 'sentence_completion') fs.querySelectorAll('.sc-row textarea[data-part]').forEach(t => scItem(q, t.dataset.part) && add(t.dataset.part, t, 'satz'));
      else if (bmRight(q)) add('q', fs, 'auswahl');
      else if (q.type === 'open_answer' ? !!q.modelAnswer : hatSchluessel(q)) add('q', fs, 'schluessel');
    });
    return out;
  }
  const scItem = (q, id) => (q.items || []).find(z => z.id === id) || null;
  const scLoes = it => (it ? String(it.modelAnswer || (it.acceptedAnswers || [])[0] || '').trim() : '');
  // Ordnen, Kurzantwort: Lösung als ein Schritt (Schlüssel wie in der Lehrkraft-Ansicht)
  function hatSchluessel(q) {
    try {
      return typeof solutionText === 'function' && !!String(solutionText(q) || '').replace(/^[–-]$/, '').trim();
    } catch {
      return false;
    }
  }
  window.bmStellen = () => stellen(aufgabe()).map(s => s.key); // Tests
  // Build 40 (P2-4): Ordnen von Satzbausteinen – Lösung als fertiger Satz (wie im Druck, hoerblatt.js hbFrag/hbSatz)
  window.dajeOrdSatz = q => {
    try {
      return q && q.type === 'ordering' && typeof hbFrag === 'function' && hbFrag(q) ? ohneSterne(hbSatz(q)) : '';
    } catch {
      return '';
    }
  };
  // Was die Lehrkraft eingetragen hat, aus dem Feld (nicht aus dem Speicher): Teilpunkt der Stelle
  function richtig(s) {
    try {
      const parts = {};
      s.fs.querySelectorAll('input.gap[data-part], textarea.sc-input[data-part]').forEach(i => (parts[i.dataset.part] = i.value));
      const r = TheisContent.scoreAnswer(s.q, JSON.stringify(parts));
      return !!(r && r.units && r.units[s.teil]);
    } catch {
      return false;
    }
  }
  const loesText = s => {
    const q = s.q;
    if (s.art === 'luecke') return T().bmPartSol(q, s.teil);
    if (s.art === 'satz') return scLoes(scItem(q, s.teil));
    if (q.type === 'ordering' && typeof window.dajeOrdSatz === 'function' && window.dajeOrdSatz(q)) return window.dajeOrdSatz(q);
    if (s.art === 'wahl') return q.gaps.find(z => z.id === s.teil)?.answer || '';
    if (s.art === 'paar') return ohneSterne(q.pairs.find(z => z.id === s.teil)?.right);
    if (s.art === 'korb') {
      const it = q.items.find(z => z.id === s.teil);
      return it ? q.categories.find(c => c.id === it.category)?.label || '' : '';
    }
    if (q.type === 'open_answer') return 'Mögliche Lösung';
    return typeof solutionText === 'function' ? ohneSterne(solutionText(q)) : '';
  };
  function setze(s, offen) {
    const { tag } = T();
    const el = s.el,
      q = s.q;
    const weg = after => {
      const n = after ? el.nextElementSibling : null;
      if (n && n.classList.contains('bm-soltag')) n.remove();
    };
    if (s.art === 'luecke' || s.art === 'satz') {
      const sol = loesText(s);
      const leer = !el.value.trim();
      if (offen && leer) {
        if (!el.hasAttribute('data-bm-ph')) el.setAttribute('data-bm-ph', el.getAttribute('placeholder') || '');
        if (el.getAttribute('placeholder') !== sol) el.setAttribute('placeholder', sol);
        el.classList.add('bm-sol');
      } else if (el.hasAttribute('data-bm-ph')) {
        const ph = el.getAttribute('data-bm-ph');
        ph ? el.setAttribute('placeholder', ph) : el.removeAttribute('placeholder');
        el.removeAttribute('data-bm-ph');
        el.classList.remove('bm-sol');
      }
      const ok = offen && !leer && richtig(s);
      el.classList.toggle('bm-richtig', ok);
      if (offen && !leer && !ok) tag(el, '→ ' + sol, 'after');
      else weg(true);
      return;
    }
    if (s.art === 'wahl') {
      const g = q.gaps.find(z => z.id === s.teil);
      el.querySelectorAll('.gc-o').forEach(o => o.classList.toggle('bm-ok', offen && o.dataset.ixOpt === g.answer));
      const pick = el.querySelector('.gc-pick');
      const ok = !!pick && pick.textContent.trim() === g.answer;
      if (offen && pick && !ok) tag(el, '→ ' + g.answer, 'after');
      else weg(true);
      el.classList.toggle('bm-ok', offen && ok);
      return;
    }
    if (s.art === 'paar') {
      const p = q.pairs.find(z => z.id === s.teil);
      const rechts = ohneSterne(p.right);
      const ph = el.querySelector('.mt-ph');
      if (ph && offen && !ph.hasAttribute('data-bm-was')) {
        ph.setAttribute('data-bm-was', ph.textContent);
        ph.textContent = rechts;
        ph.classList.add('bm-sol-ph');
      } else if (ph && !offen && ph.hasAttribute('data-bm-was')) {
        ph.textContent = ph.getAttribute('data-bm-was');
        ph.removeAttribute('data-bm-was');
        ph.classList.remove('bm-sol-ph');
      }
      const chip = el.querySelector('[data-ix-right]');
      const falsch = !!chip && chip.textContent.trim().toLowerCase() !== rechts.trim().toLowerCase();
      if (offen && falsch) tag(el, '→ ' + rechts, 'after');
      else weg(true);
      el.closest('.mt-row')?.classList.toggle('bm-ok', offen && !!chip && !falsch);
      return;
    }
    if (s.art === 'korb') {
      const it = q.items.find(z => z.id === s.teil);
      el.querySelectorAll('.cat-opt input').forEach(i => i.closest('.cat-opt').classList.toggle('bm-ok', offen && !!it && i.value === it.category));
      return;
    }
    if (s.art === 'auswahl') {
      const right = T().bmRight(q) || [];
      el.querySelectorAll('label.opt input, label.chip-opt input').forEach(i => i.closest('label').classList.toggle('bm-ok', offen && right.includes(i.value)));
      return;
    }
    el.classList.toggle('bm-auf', offen); // Schlüssel (Ordnen, Kurzantwort, Sätze, offene Antwort): .q-key per CSS
  }
  // Verdeckte Stelle: Fläche zum Antippen, an der Stelle der Lösung
  function deckel(s, i, n, zu, naechste) {
    const form = main.querySelector('#listening-form');
    let d = form.querySelector(`.bm-cv[data-bm-key="${CSS.escape(s.key)}"]`);
    if (!zu) return d && d.remove();
    const gross = s.art === 'auswahl' || s.art === 'schluessel';
    const label = `Lösung ${i + 1} von ${n} aufdecken`;
    // Lücke: die Nummer vor dem Feld wird zur verdeckten Fläche (keine zusätzliche Breite, kein Umbruch)
    const nr =
      s.art === 'luecke'
        ? s.el.previousElementSibling?.classList.contains('bm-gapno')
          ? s.el.previousElementSibling
          : null
        : s.art === 'satz'
        ? s.el.closest('.sc-row')?.querySelector('.sc-start > .bm-gapno') || null
        : s.art === 'wahl'
        ? paar(s.el).querySelector(':scope > .bm-gapno')
        : null;
    if (!d) {
      d = document.createElement('button');
      d.type = 'button';
      d.className = 'bm-cv' + (gross ? ' is-gross' : nr ? ' is-nr' : '');
      d.dataset.bmKey = s.key;
      d.innerHTML = gross ? '<span>Lösung</span>' : `<span aria-hidden="true">${nr ? escH(nr.textContent) : '?'}</span>`;
      if (nr) nr.before(d);
      // Build 40 (P2-8): Auswahl-Lücke – der Deckel steht vor der Wahl und bricht nicht von ihr weg
      else if (s.art === 'wahl') paar(s.el).prepend(d);
      else if (s.art === 'luecke' || s.art === 'paar') s.el.after(d);
      else if (s.art === 'korb') s.el.append(d);
      else {
        const key = s.fs.querySelector(':scope > .q-key');
        if (key) key.after(d);
        else s.fs.append(d);
      }
    }
    else if (nr && d.nextElementSibling !== nr) {
      // Die Nummer kam erst nach dem Deckel (shell.js): Deckel an ihre Stelle
      d.className = 'bm-cv is-nr';
      d.innerHTML = `<span aria-hidden="true">${escH(nr.textContent)}</span>`;
      const hatte = document.activeElement === d;
      nr.before(d);
      if (hatte) d.focus({ preventScroll: true }); // Verschieben im DOM nimmt den Fokus (Tastatur bliebe sonst im Leeren)
    }
    if (d.getAttribute('aria-label') !== label) d.setAttribute('aria-label', label);
    d.classList.toggle('is-next', !!naechste);
  }
  /* Build 40 (P1-3, P2-8): Nummern am Beamer auch für „Sätze ergänzen“ (am Zeilenanfang, wie „1:“ im Lösungskasten) und
     für Auswahl-Lücken (vor der Wahl, mit ihr in einer untrennbaren Klammer .bm-wahl-paar). Außerhalb des Beamers
     blendet CSS die Nummer aus; die Klammer ändert dort nichts. */
  const nrAus = t => (/(\d+)/.exec(t || '') || [])[1] || '';
  function paar(gc) {
    let w = gc.parentElement;
    if (w && w.classList.contains('bm-wahl-paar')) return w;
    const n = nrAus(gc.getAttribute('aria-label') || gc.dataset.gapName || gc.querySelector('.gc-pick')?.getAttribute('aria-label'));
    w = document.createElement('span');
    w.className = 'bm-wahl-paar';
    gc.before(w);
    if (n) w.insertAdjacentHTML('beforeend', `<span class="bm-gapno" aria-hidden="true">${n}</span>`);
    const fokus = gc.contains(document.activeElement) ? document.activeElement : null;
    w.append(gc);
    if (fokus) fokus.focus({ preventScroll: true });
    return w;
  }
  function nummern() {
    const form = beam() && main.querySelector('#listening-form');
    if (!form) return;
    form.querySelectorAll('.sc-row textarea.sc-input[data-part]').forEach(t => {
      const st = t.closest('.sc-row')?.querySelector('.sc-start');
      const n = nrAus(t.getAttribute('aria-label'));
      if (st && n && !st.querySelector(':scope > .bm-gapno')) st.insertAdjacentHTML('afterbegin', `<span class="bm-gapno" aria-hidden="true">${n}</span>`);
    });
    form.querySelectorAll('.gc[data-part]').forEach(paar);
  }
  let busy = false;
  function zeigen(x) {
    if (busy || !vglAktiv(x)) return;
    busy = true;
    try {
      nummern();
      const list = stellen(x);
      const auf = new Set(vgl.auf);
      const next = list.find(s => !auf.has(s.key));
      const { INLINE } = T();
      list.forEach((s, i) => {
        if (INLINE && INLINE.has(s.q.type)) s.fs.classList.add('bm-inline');
        setze(s, auf.has(s.key));
        deckel(s, i, list.length, !auf.has(s.key), s === next);
      });
      leiste();
    } finally {
      busy = false;
    }
  }
  function sichtbar(el) {
    if (!el || !el.getClientRects().length) return;
    const r = el.getBoundingClientRect();
    const oben = 24,
      unten = innerHeight - 24;
    if (r.top >= oben && r.bottom <= unten) return;
    const y = scrollY + r.top - Math.max(oben, (innerHeight - r.height) / 2.6);
    window.scrollTo({ top: Math.max(0, Math.round(y)), behavior: ruhig() ? 'instant' : 'smooth' });
  }
  // Neu zeichnen, ohne dass das Bild springt (Titelzeile sofort wieder da, Scrollstand bleibt)
  function neuZeichnen() {
    const y = scrollY;
    renderListening();
    titelZeile(aufgabe());
    if (Math.abs(scrollY - y) > 1) window.scrollTo({ top: y, behavior: 'instant' });
  }
  function starten(x, alle, still) {
    if (!x || !beam()) return;
    if (typeof teacherKeyVisible !== 'undefined') teacherKeyVisible = false;
    vgl = { id: x.id, auf: [] };
    rootKl('bm-vgl', true);
    neuZeichnen(); // Lösungsschlüssel (Ordnen, Kurzantwort, offene Antwort) mitzeichnen, verdeckt
    if (alle) vgl.auf = stellen(x).map(s => s.key);
    zeigen(x);
    const n = stellen(x).length;
    if (alle) fertig(x);
    if (!still) ansage(alle ? `Alle ${n} Lösungen sind aufgedeckt.` : `Vergleichen: ${n} Lösungen verdeckt. Leertaste deckt die nächste auf.`);
  }
  function beenden(still) {
    if (!vgl) return;
    vgl = null;
    rootKl('bm-vgl', false);
    if (view === 'hoeruebung' && beam()) neuZeichnen();
    else if (view === 'hoeruebung') renderListening();
    leiste();
    if (!still) ansage('Vergleichen beendet.');
  }
  function aufdecken(key) {
    const x = aufgabe();
    if (!vglAktiv(x)) return false;
    const list = stellen(x);
    const s = key ? list.find(z => z.key === key) : list.find(z => !vgl.auf.includes(z.key));
    if (!s || vgl.auf.includes(s.key)) return false;
    vgl.auf.push(s.key);
    if (vgl.auf.length >= list.length) fertig(x);
    zeigen(x);
    sichtbar(s.art === 'auswahl' || s.art === 'schluessel' ? s.fs.querySelector('.q-key, .bm-ok') || s.el : s.el);
    const i = list.indexOf(s);
    ansage(`${tr(`Lösung ${i + 1} von ${list.length}`)}: ${loesText(s)}`);
    return true;
  }
  function verdecken() {
    const x = aufgabe();
    if (!vglAktiv(x) || !vgl.auf.length) return false;
    const key = vgl.auf.pop();
    zeigen(x);
    const list = stellen(x);
    const s = list.find(z => z.key === key);
    if (s) sichtbar(s.el);
    ansage(`Lösung ${list.indexOf(s) + 1} wieder verdeckt.`);
    return true;
  }
  function alleZeigen() {
    const x = aufgabe();
    if (!vglAktiv(x)) return starten(x, true);
    const list = stellen(x);
    list.forEach(s => !vgl.auf.includes(s.key) && vgl.auf.push(s.key));
    fertig(x);
    zeigen(x);
    ansage(`Alle ${list.length} Lösungen sind aufgedeckt.`);
  }
  window.bmVgl = {
    aktiv: vglAktiv,
    zeigen,
    starten: alle => starten(aufgabe(), alle),
    beenden,
    aufdecken,
    verdecken,
    stand: () => (vgl ? { id: vgl.id, auf: vgl.auf.slice() } : null)
  };
  // Eingabe der Lehrkraft während des Vergleichens: „→ Lösung“ bzw. stilles Häkchen sofort nachführen
  main.addEventListener('input', e => {
    if (vgl && e.target.matches?.('input.gap')) requestAnimationFrame(() => zeigen(aufgabe()));
  });
  // Auswahl-Lücken und Zuordnen ändern ihr DOM selbst; shell.js ruft dann zeigen() (MutationObserver)

  /* ---------- 3 · Stundenfolge der Mappe (V2) ---------- */
  let folge = null; // { ids, i } – zuletzt angesteuerte Stelle (für doppelte Übungen in der Mappe)
  // Build 40 (P3-3): Stundenfolge übersteht ein versehentliches Neuladen am Beamer (nur dieser Tab, sessionStorage)
  const FOLGE = 'daje-beamer-folge-v1';
  function folgeSetzen(f) {
    folge = f;
    try {
      if (f) sessionStorage.setItem(FOLGE, JSON.stringify(f));
      else sessionStorage.removeItem(FOLGE);
    } catch {}
  }
  // Build 40 (P2-1): Übungen, deren Lösungen in dieser Beamer-Stunde schon alle aufgedeckt waren (Bild↑ zeigt sie wieder so)
  const erledigt = new Set();
  function fertig(x) {
    if (x) erledigt.add(x.id);
  }
  const mappe = () => (typeof wsKnown === 'function' ? wsKnown() : []);
  function folgePos() {
    const x = aufgabe();
    if (!x || !beam()) return null;
    const ids = mappe();
    if (ids.length < 2) return null;
    let i = folge && folge.ids.join() === ids.join() && ids[folge.i] === x.id ? folge.i : ids.indexOf(x.id);
    return i < 0 ? null : { ids, i };
  }
  const zurSitzung = () => !!document.querySelector('.beamer-bar [data-kl-back]');
  function folgeGehen(d, wieFolien) {
    const p = folgePos();
    if (!p || zurSitzung()) return false;
    const j = p.i + d;
    if (j < 0 || j >= p.ids.length) {
      ansage(d > 0 ? 'Das war die letzte Übung der Mappe.' : 'Das ist die erste Übung der Mappe.');
      return true;
    }
    folgeOeffnen(p.ids, j);
    // Presenter rückwärts (Bild↑) wie bei Folien: eine schon verglichene Übung erscheint mit allen Lösungen, das nächste
    // Bild↑ verdeckt dort wieder Stelle für Stelle. Noch nicht verglichene Übungen bleiben verdeckt (nichts vorwegnehmen).
    if (wieFolien && d < 0 && erledigt.has(p.ids[j])) {
      const x = aufgabe();
      if (x && x.id === p.ids[j] && stellen(x).length) starten(x, true, true);
    }
    return true;
  }
  function folgeOeffnen(ids, j) {
    const fokus = document.activeElement?.closest?.('[data-bm-folge]')?.dataset.bmFolge;
    folgeSetzen({ ids: ids.slice(), i: j });
    if (vgl) beenden(true);
    if (typeof teacherKeyVisible !== 'undefined') teacherKeyVisible = false;
    openListening(ids[j]);
    const x = findTask(ids[j]);
    ansage(`${tr(`Übung ${j + 1} von ${ids.length}`)}: ${x ? ohneSterne(x.title) : ''}`);
    // Tastatur: Fokus bleibt auf ‹ bzw. › (sonst nimmt ihn die Überschrift der neuen Seite)
    if (fokus) requestAnimationFrame(() => requestAnimationFrame(() => {
      const b = document.querySelector(`.beamer-bar [data-bm-folge="${fokus}"]`);
      (b && !b.disabled ? b : document.querySelector('.beamer-bar [data-bm-folge]:not(:disabled)'))?.focus({ preventScroll: true });
    }));
  }
  window.bmFolge = { pos: folgePos, gehen: folgeGehen };
  // Mappe: „Am Beamer zeigen“ (Computer und iPad; die Beamer-Ansicht gibt es ab 768 px)
  const breit = matchMedia('(min-width: 768px)');
  if (typeof wsBar === 'function') {
    const base = wsBar;
    wsBar = function (n) {
      const html = base.apply(this, arguments);
      if (!n || !breit.matches || (typeof wsHandy === 'function' && wsHandy()) || mappe().length < 1) return html;
      const b = '<button class="button secondary" data-bm-mappe>Am Beamer zeigen</button>';
      return html.replace(/<button class="button secondary" data-ws-(?:link|alle-stufen)>/, m => b + m);
    };
  }
  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-bm-mappe]');
    if (!b) return;
    const ids = mappe();
    if (!ids.length) return;
    document.querySelectorAll('dialog[open]').forEach(d => d.close()); // Mappe nicht mitprojizieren
    folgeSetzen({ ids: ids.slice(), i: 0 });
    if (typeof teacherKeyVisible !== 'undefined') teacherKeyVisible = false;
    openListening(ids[0]);
    if (!beam()) document.getElementById('beamer-open')?.click();
    const x = findTask(ids[0]);
    ansage(`${tr(`Übung 1 von ${ids.length}`)}: ${x ? ohneSterne(x.title) : ''}`);
  });
  // Neu geladen mitten in der Stunde: Beamer (shell.js) und Stundenfolge wieder aufnehmen, wenn die Übung dieselbe ist
  function fortsetzen() {
    let f = null;
    try {
      f = JSON.parse(sessionStorage.getItem(FOLGE) || 'null');
    } catch {}
    const x = aufgabe();
    if (!x || !lehrkraft() || typeof window.dajeBeamerFortsetzen !== 'function' || !window.dajeBeamerFortsetzen()) return;
    if (f && Array.isArray(f.ids) && f.ids[f.i] === x.id && f.ids.join() === mappe().join()) folge = f;
    else folgeSetzen(null);
    leiste();
    ansage(folge ? `${tr(`Übung ${folge.i + 1} von ${folge.ids.length}`)}: ${ohneSterne(x.title)}` : ohneSterne(x.title));
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', () => setTimeout(fortsetzen, 0));
  else setTimeout(fortsetzen, 0);

  /* ---------- 4 · Beamer-Leiste: Ordnung, Menü „…“, Zustand ---------- */
  let ordnet = false;
  function ordnen(bar) {
    const menu = bar.querySelector('#bm-mehr-menu');
    const mehr = bar.querySelector('.bm-mehr');
    if (!menu || !mehr) return;
    ordnet = true;
    try {
      // Ins Menü: Zur Übung, Schrift, Dunkel, Tastenkürzel
      const schrift = menu.querySelector('.bm-schrift');
      const ins = [bar.querySelector('[data-bm-jump]'), schrift, bar.querySelector('[data-bm-dark]'), bar.querySelector('[data-beamer="vollbild"]'), bar.querySelector('[data-beamer="hilfe"]')].filter(Boolean);
      ins.forEach((el, i) => menu.children[i] !== el && menu.insertBefore(el, menu.children[i] || null));
      const dark = menu.querySelector('[data-bm-dark]');
      if (dark && dark.textContent !== 'Dunkle Darstellung') dark.textContent = 'Dunkle Darstellung';
      // Sichtbar, in dieser Reihenfolge
      const vor = [
        bar.querySelector('[data-kl-back]'),
        bar.querySelector('.bm-folge'),
        bar.querySelector('[data-kl-beam-ctl]'),
        bar.querySelector('.kl-bb-runde'),
        bar.querySelector('[data-bm-vgl]'),
        bar.querySelector('[data-bm-alle]'),
        mehr,
        bar.querySelector('[data-beamer="end"]'),
        bar.querySelector('#beamer-hilfe')
      ].filter(Boolean);
      vor.forEach((el, i) => bar.children[i] !== el && bar.insertBefore(el, bar.children[i] || null));
    } finally {
      ordnet = false;
    }
  }
  function menue(on, fokus) {
    const bar = document.querySelector('.beamer-bar');
    const m = bar?.querySelector('#bm-mehr-menu'),
      b = bar?.querySelector('[data-bm-mehr]');
    if (!m) return;
    m.hidden = !on;
    b.setAttribute('aria-expanded', String(!!on));
    if (on) bar.classList.remove('bm-ruhig');
    if (!on && fokus) b.focus({ preventScroll: true });
  }
  function leiste() {
    const bar = document.querySelector('.beamer-bar');
    if (!bar) return;
    if (!bar.dataset.b36) {
      bar.dataset.b36 = '1';
      new MutationObserver(() => !ordnet && ordnen(bar)).observe(bar, { childList: true, subtree: true });
      if (typeof ResizeObserver === 'function') new ResizeObserver(() => titelPlatz()).observe(bar);
    }
    ordnen(bar);
    const x = aufgabe();
    if (x && beam() && !busy) nummern();
    // Übung gewechselt oder Beamer aus: Vergleichen endet still
    if (vgl && (!x || x.id !== vgl.id || !beam())) {
      vgl = null;
      rootKl('bm-vgl', false);
    }
    // „Lösungen am Beamer“ aus der Sitzung bzw. vorher eingeblendete Lösungen: am Beamer alle aufgedeckt im Vergleichen
    if (beam() && x && lehrkraft() && typeof teacherKeyVisible !== 'undefined' && teacherKeyVisible && main.querySelector('#listening-form') && !busy) {
      requestAnimationFrame(() => {
        const y = aufgabe();
        if (y && beam() && teacherKeyVisible && !vglAktiv(y) && stellen(y).length) starten(y, true);
      });
    }
    // Ergebnis einer früheren Korrektur nicht an die Wand (Zwischenstand der Lehrkraft)
    if (beam() && x && ohneLernstand()) {
      const st = fluechtig[x.id];
      if (st && (st.checked || st.openResult)) {
        st.checked = false;
        delete st.openResult;
        delete st.lastResult;
        requestAnimationFrame(() => aufgabe() === x && neuZeichnen());
      }
    }
    titelZeile(x);
    const list = x && beam() && main.querySelector('#listening-form') ? stellen(x) : [];
    const an = vglAktiv(x);
    const n = list.length,
      k = an ? vgl.auf.filter(key => list.some(s => s.key === key)).length : 0;
    const v = bar.querySelector('[data-bm-vgl]'),
      a = bar.querySelector('[data-bm-alle]');
    if (v) {
      v.hidden = !n;
      v.setAttribute('aria-pressed', String(an));
      const html = an ? `Vergleichen <span class="bm-zahl">${k} / ${n}</span>` : 'Vergleichen';
      if (v.innerHTML !== html) v.innerHTML = html;
      const t = an ? 'Vergleichen beenden (Esc)' : 'Lösungen Stelle für Stelle aufdecken (V)';
      if (v.title !== t) v.title = t;
    }
    if (a) a.hidden = !an || k >= n;
    // Stundenfolge
    const p = folgePos();
    let f = bar.querySelector('.bm-folge');
    const zeig = !!p && !zurSitzung();
    if (zeig && !f) {
      bar.insertAdjacentHTML(
        'afterbegin',
        '<span class="bm-folge" role="group" aria-label="Übungen der Mappe"><button type="button" data-bm-folge="-1" aria-label="Vorige Übung der Mappe" aria-keyshortcuts="PageUp P" title="Vorige Übung (Bild↑)">‹</button><span class="bm-folge-n"></span><button type="button" data-bm-folge="1" aria-label="Nächste Übung der Mappe" aria-keyshortcuts="PageDown N" title="Nächste Übung (Bild↓)">›</button></span>'
      );
      f = bar.querySelector('.bm-folge');
    } else if (!zeig && f) f.remove();
    if (zeig) {
      const t = `${p.i + 1} / ${p.ids.length}`;
      const nEl = f.querySelector('.bm-folge-n');
      if (nEl.textContent !== t) nEl.textContent = t;
      f.querySelector('[data-bm-folge="-1"]').disabled = p.i === 0;
      f.querySelector('[data-bm-folge="1"]').disabled = p.i === p.ids.length - 1;
      rootKl('bm-in-folge', true);
    } else rootKl('bm-in-folge', false);
  }
  window.bmLeiste = leiste;
  // Build 40 (P1-2): Vollbild endete (Esc im Browser): genau einen Schritt zurücknehmen – Menü, sonst Vergleichen
  window.bmSchrittZurueck = () => {
    const m = document.querySelector('.beamer-bar #bm-mehr-menu');
    if (m && !m.hidden) return menue(false, true), true;
    if (vgl) return beenden(), true;
    return false;
  };

  /* ---------- V4 · Dichteres Beamer-Bild ----------
     Statt großem Kopf, „Aufgaben“ und Fortschrittslinie steht über der ersten Aufgabe eine kleine Titelzeile; der Sprung
     beim Öffnen beginnt mit ihr. Bei Lesetexten (Text links, Aufgaben rechts) bleibt alles wie bisher. */
  function titelZeile(x) {
    const tasks = main.querySelector('.listening-layout:not(.lay-text) > .l-tasks');
    let t = main.querySelector('.l-tasks > .bm-titel');
    const want = beam() && x && tasks && tasks.querySelector('#listening-form');
    if (!want) return t && t.remove();
    const h = main.querySelector('.lesson-head h1');
    const text = (h ? h.textContent : ohneSterne(x.title)).trim();
    if (!t) {
      tasks.insertAdjacentHTML('afterbegin', `<p class="bm-titel" lang="${escH(x.language)}"></p>`);
      t = tasks.firstElementChild;
    }
    if (t.textContent !== text) t.textContent = text;
    titelPlatz();
  }
  /* Build 43 (L41-14): Die Leiste wächst beim Vergleichen („k / n“, „Alle zeigen“). Die Titelzeile hält rechts genau so viel
     Platz frei, wie die Leiste gerade breit ist, und kürzt mit „…“ statt darunter zu verschwinden. */
  function titelPlatz() {
    const t = main.querySelector('.l-tasks > .bm-titel');
    if (!t || !beam()) return;
    const bar = document.querySelector('.beamer-bar');
    const br = bar && bar.getClientRects().length ? bar.getBoundingClientRect() : null;
    const p = t.parentElement.getBoundingClientRect();
    const z = t.parentElement.offsetWidth ? p.width / t.parentElement.offsetWidth : 1;
    const frei = br ? Math.round((br.left - 16 - p.left) / (z || 1)) : 0;
    // Hochkant liegt die Leiste über fast der ganzen Breite: dann springt die Titelzeile unter die Leiste (bmZurAufgabe)
    const w = br && frei > 240 && frei * z < p.width ? frei + 'px' : '';
    if (t.style.maxWidth !== w) t.style.maxWidth = w;
  }
  window.bmTitelPlatz = titelPlatz; // Tests
  addEventListener('resize', () => requestAnimationFrame(titelPlatz));
  if (typeof window.bmZurAufgabe === 'function') {
    const base = window.bmZurAufgabe;
    window.bmZurAufgabe = function () {
      const t = beam() && view === 'hoeruebung' ? main.querySelector('.l-tasks > .bm-titel') : null;
      if (!t || !t.getClientRects().length) return base.apply(this, arguments);
      // Titelzeile oben; nur wenn sie neben der Leiste keinen Platz hat, unter die Leiste
      const bar = document.querySelector('.beamer-bar');
      const br = bar && bar.getClientRects().length ? bar.getBoundingClientRect() : null;
      const tr = t.getBoundingClientRect();
      const oben = br && tr.right > br.left - 12 ? Math.round(br.bottom) + 12 : 16;
      window.bmSprung?.();
      window.scrollTo({ top: Math.max(0, Math.round(scrollY + tr.top - oben)), behavior: 'instant' });
    };
  }
  /* Build 39 · Nacharbeit (D36-15, Beamer): Auswahl-Listen („il / la / lo parco“) zweispaltig, aber nur wenn jede Zeile
     in eine halbe Breite passt – gemessen bei der aktuellen Beamer-Vergrößerung. Lange Zeilen würden in der Spalte
     umbrechen; dann bleibt die Liste einspaltig. Neu gemessen bei neuem Inhalt, Beamer an/aus, Schriftstufe, Fenstergröße. */
  const SPALTE = 32; // column-gap in app.css (Build 39 · Nacharbeit)
  function spalten() {
    main.querySelectorAll('.gap-text.gc-liste').forEach(t => {
      if (!beam()) return t.classList.remove('bm-2sp');
      t.classList.remove('bm-2sp');
      const W = t.clientWidth;
      const box = t.getBoundingClientRect();
      const z = t.offsetWidth ? box.width / t.offsetWidth : 1;
      const rg = document.createRange();
      rg.selectNodeContents(t);
      const breit = Math.max(0, ...[...rg.getClientRects()].map(r => r.right - box.left)) / (z || 1);
      if (W > 0 && breit > 0 && breit <= (W - SPALTE) / 2 - 2) t.classList.add('bm-2sp');
    });
  }
  window.bmSpalten = spalten; // Tests
  let spaltenAuf = 0;
  const spaltenBald = () => {
    if (spaltenAuf) return;
    spaltenAuf = requestAnimationFrame(() => ((spaltenAuf = 0), spalten()));
  };
  new MutationObserver(recs => recs.some(r => r.type === 'childList') && spaltenBald()).observe(main, { childList: true, subtree: true });
  new MutationObserver(spaltenBald).observe(root, { attributes: true, attributeFilter: ['class', 'style', 'data-textsize'] });
  addEventListener('resize', spaltenBald);

  let warBeam = beam();
  new MutationObserver(() => {
    if (!beam()) {
      menue(false);
      if (vgl) beenden(true);
      if (folge) folgeSetzen(null);
      erledigt.clear();
    }
    // Beamer an/aus: Körbe ↔ Liste beim Kategorisieren neu aufbauen (am Beamer immer Liste)
    if (warBeam !== beam()) {
      warBeam = beam();
      if (typeof window.ixAufbau === 'function') window.ixAufbau();
    }
    leiste();
  }).observe(root, { attributes: true, attributeFilter: ['class'] });
  addEventListener('DOMContentLoaded', () => {
    if (typeof render === 'function') {
      const base = render;
      render = function () {
        const r = base.apply(this, arguments);
        leiste();
        return r;
      };
    }
  });

  document.addEventListener('click', e => {
    const t = e.target;
    const bar = document.querySelector('.beamer-bar');
    const b = t.closest?.('[data-bm-vgl], [data-bm-alle], [data-bm-mehr], [data-bm-folge], .bm-cv');
    // Klick außerhalb schließt das Menü; eine Aktion im Menü (außer Schrift/Dunkel) auch
    if (bar && !bar.querySelector('#bm-mehr-menu')?.hidden) {
      if (!bar.contains(t) || t.closest('#bm-mehr-menu [data-bm-jump]')) menue(false);
    }
    if (!b) return;
    const x = aufgabe();
    if (b.hasAttribute('data-bm-mehr')) return menue(b.getAttribute('aria-expanded') !== 'true');
    const tast = e.detail === 0; // Eingabetaste/Leertaste (kein Zeiger)
    if (b.hasAttribute('data-bm-vgl')) {
      if (vglAktiv(x)) return beenden();
      starten(x);
      if (tast) fokusInsBild();
      return;
    }
    if (b.hasAttribute('data-bm-alle')) {
      alleZeigen();
      if (tast) fokusNachAlle(b);
      return;
    }
    if (b.dataset.bmFolge) return folgeGehen(Number(b.dataset.bmFolge));
    if (b.classList.contains('bm-cv')) {
      aufdecken(b.dataset.bmKey);
      // Tastatur: weiter zur nächsten verdeckten Stelle; nach der letzten auf „Vergleichen n / n“ (nicht ins Leere)
      if (tast) fokusWeiter();
    }
  });

  /* Tastatur am Beamer: Leertaste/→ nächste Lösung, ← verdecken, A alle, V Vergleichen, Esc einen Schritt zurück;
     Bild↓/Bild↑ (Presenter) erst aufdecken, dann nächste Übung – wie Folien mit Animationen; N/P nur Übung.
     Build 40 (P1-1) · Fokus: Beim Vergleichen gelten Leertaste, → und ← auch dann als Aufdeck-Tasten, wenn ein Knopf der
     Beamer-Leiste den Fokus hat (dort lösen Eingabetaste bzw. Klick den Knopf aus). Ausnahmen: Schreibfelder, das offene
     Menü „…“ und die Tastenkürzel (dort bleiben Tasten wie gewohnt), Deckel: Leertaste/Eingabe deckt genau diesen auf.
     Ohne Vergleichen bleiben alle Knöpfe, wie sie sind (Leertaste löst aus, Pfeile wandern in der Leiste). */
  const FELD = 'input, textarea, select, [contenteditable="true"], [contenteditable=""]';
  // Presenter (Bild↓): erst Vergleichen starten und Stelle 1 zeigen, dann Stelle für Stelle, danach die nächste Übung
  // Presenter wie beim Lesen: steht die nächste verdeckte Stelle noch unter dem Bildschirm (langer Lesetext, Worterklärungen
  // davor), blättert Bild↓ erst die Seite weiter; aufgedeckt wird, sobald die Stelle im Bild ist.
  function nochLesen(x) {
    if (vglAktiv(x)) return false;
    const s = stellen(x)[0];
    const el = s && (s.el || s.fs);
    if (!el) return false;
    const unten = document.documentElement.scrollHeight - innerHeight - scrollY > 2;
    return unten && el.getBoundingClientRect().top > innerHeight * 0.85;
  }
  function weiter() {
    const x = aufgabe();
    if (x) {
      if (nochLesen(x) && (!erledigt.has(x.id) || !folgePos() || zurSitzung())) return 'lesen';
      // In der Stundenfolge gilt eine fertig verglichene Übung als erledigt (Bild↓ geht weiter); ohne Folge beginnt das
      // Vergleichen von vorn.
      if (!vglAktiv(x) && stellen(x).length && (!erledigt.has(x.id) || !folgePos() || zurSitzung())) {
        starten(x, false, true);
        aufdecken();
        return true;
      }
      if (vglAktiv(x) && aufdecken()) return true;
    }
    return folgeGehen(1, true);
  }
  function zurueck() {
    const x = aufgabe();
    if (vglAktiv(x) && verdecken()) return true;
    return folgeGehen(-1, true);
  }
  window.bmPresenter = { weiter, zurueck }; // Tests
  addEventListener(
    'keydown',
    e => {
      if (!beam() || e.isComposing) return;
      if (document.querySelector('dialog[open]')) return;
      // Strg/⌘ + ↵ („korrigieren“) startet am Beamer das Vergleichen (die Korrigieren-Leiste ist am Beamer ausgeblendet)
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.altKey) {
        const x = aufgabe();
        if (x && lehrkraft() && stellen(x).length) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (document.activeElement?.matches?.(FELD)) document.activeElement.blur();
          if (!vglAktiv(x)) starten(x);
        }
        return;
      }
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const bar = document.querySelector('.beamer-bar');
      const t = e.target instanceof Element ? e.target : null;
      const menuAuf = bar && bar.querySelector('#bm-mehr-menu') && !bar.querySelector('#bm-mehr-menu').hidden;
      const stop = () => {
        e.preventDefault();
        e.stopImmediatePropagation();
      };
      if (e.key === 'Escape') {
        if (e.repeat) return stop(); // gehaltenes Esc (Vollbild mit Keyboard-Lock): nur ein Schritt
        if (menuAuf) return stop(), menue(false, true);
        if (bar && !bar.querySelector('#beamer-hilfe')?.hidden) return; // shell.js schließt die Hilfe
        if (vgl) {
          stop();
          const warDeckel = !!(t && t.closest('.bm-cv'));
          beenden();
          // Fokus lag auf einem Deckel (die es jetzt nicht mehr gibt): auf „Vergleichen“, nicht ins Leere
          if (warDeckel) bar?.querySelector('[data-bm-vgl]:not([hidden])')?.focus({ preventScroll: true });
        }
        return;
      }
      const feld = t && t.closest(FELD);
      // Presenter (Bild↓/Bild↑) auch aus einem Feld heraus, nur nicht in einem Schreibfeld
      if (feld && !((e.key === 'PageDown' || e.key === 'PageUp') && !feld.matches('textarea'))) return;
      if (feld) t.blur();
      const knopf = t && t.closest('button, a[href], summary, label, [role="button"]');
      const imMenue = !!(t && t.closest('#bm-mehr-menu, #beamer-hilfe'));
      const inLeiste = !!(t && bar && bar.contains(t)) && !imMenue;
      const deckelFokus = !!(t && t.closest('.bm-cv'));
      const x = aufgabe();
      const an = vglAktiv(x);
      const k = e.key;
      // Aufdeck-Tasten: ohne Knopf im Fokus, beim Vergleichen auch auf Knöpfen der Leiste und (nur Pfeile) auf Deckeln
      const frei = !knopf || (an && (inLeiste || (deckelFokus && k !== ' ')));
      if ((k === ' ' || k === 'ArrowRight') && frei && !e.shiftKey) {
        if (an) return stop(), aufdecken(), deckelFokus && fokusWeiter();
        return;
      }
      if (k === 'ArrowLeft' && frei && !e.shiftKey) {
        if (an) return stop(), verdecken(), deckelFokus && fokusWeiter();
        return;
      }
      if (k === 'PageDown') {
        if (menuAuf) menue(false);
        const w = weiter();
        if (w === 'lesen') return stop(), scrollBy(0, Math.round(innerHeight * 0.8)); // eine Bildschirmseite weiter (auch aus einem Feld)
        if (w) return stop();
        // alles aufgedeckt, keine weitere Übung: erst zu Ende blättern, dann ansagen
        if (an && document.documentElement.scrollHeight - innerHeight - scrollY > 2) return stop(), scrollBy(0, Math.round(innerHeight * 0.8));
        if (an) return stop(), ansage(`Alle ${stellen(x).length} Lösungen sind aufgedeckt.`);
        return;
      }
      if (k === 'PageUp') {
        if (menuAuf) menue(false);
        if (zurueck()) return stop();
        return;
      }
      // Buchstaben auch mit Fokus auf einem Knopf (Knöpfe reagieren nur auf Leertaste und Eingabe)
      if (e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
      const l = k.toLowerCase();
      if ((l === 'n' || l === 'p') && folgePos() && !zurSitzung()) return stop(), folgeGehen(l === 'n' ? 1 : -1);
      if (l === 'v' && x && stellen(x).length) {
        stop();
        if (an) return beenden();
        starten(x);
        if (inLeiste || imMenue) fokusInsBild();
        return;
      }
      if (l === 'a' && x && stellen(x).length) {
        stop();
        const vorher = document.activeElement;
        alleZeigen();
        return fokusNachAlle(vorher);
      }
    },
    true
  );
  // Nach dem Start über die Tastatur: Fokus auf die nächste verdeckte Stelle (Leertaste/Eingabe deckt sie auf, Tab geht
  // von dort durch die Übung), nicht auf dem Knopf, der gerade ausgelöst wurde.
  function fokusInsBild() {
    const hin = () => main.querySelector('#listening-form .bm-cv.is-next')?.focus({ preventScroll: true });
    hin();
    // Nummern und Deckel setzt shell.js im selben Bild noch einmal an ihre Stelle: danach erneut
    requestAnimationFrame(() => requestAnimationFrame(() => document.activeElement?.matches?.('.bm-cv') || hin()));
  }
  // Fokus lag auf einem Deckel, der gerade aufgedeckt (entfernt) wurde: zur nächsten verdeckten Stelle bzw. auf „Vergleichen“
  function fokusWeiter() {
    requestAnimationFrame(() => (main.querySelector('#listening-form .bm-cv.is-next') || document.querySelector('.beamer-bar [data-bm-vgl]:not([hidden])') || main).focus({ preventScroll: true }));
  }
  // „Alle zeigen“ verschwindet nach dem Auslösen: der Fokus bleibt in der Leiste („Vergleichen n / n“)
  function fokusNachAlle(vorher) {
    const a = vorher || document.activeElement;
    if (a && a.matches?.('[data-bm-alle], .bm-cv')) document.querySelector('.beamer-bar [data-bm-vgl]:not([hidden])')?.focus({ preventScroll: true });
  }

  /* Tastenkürzel hinter „…“ → „Tastenkürzel“ (shell.js hilfe) */
  window.bmHilfeHTML = () => {
    const x = aufgabe();
    const zeilen = [];
    if (x && typeof exKuerzelHTML === 'function') {
      const box = document.createElement('div');
      box.innerHTML = exKuerzelHTML(x);
      box.querySelectorAll('.ex-kuerzel > span:not([aria-hidden])').forEach(s => !/korrigieren/.test(s.textContent) && zeilen.push(s.outerHTML));
    }
    const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
    const inFolge = !!folgePos() && !zurSitzung();
    if (x && stellen(x).length) {
      zeilen.push(
        '<span><kbd>V</kbd> <span>Vergleichen</span></span>',
        // Build 40 (P3-4): aus einem Feld heraus (V schriebe ein „v“ ins Feld)
        `<span><kbd>${mac ? '⌘' : 'Strg'}</kbd> <kbd>↵</kbd> <span>Vergleichen aus einem Feld heraus</span></span>`,
        '<span><kbd>Leertaste</kbd> <kbd>→</kbd> <span>nächste Lösung aufdecken</span></span>',
        '<span><kbd>←</kbd> <span>Lösung wieder verdecken</span></span>',
        '<span><kbd>A</kbd> <span>alle Lösungen zeigen</span></span>'
      );
      // Build 40 (P2-1): Presenter – erst die Lösungen, dann die nächste Übung
      zeilen.push(
        inFolge ? '<span><kbd>Bild↓</kbd> <span>nächste Lösung, danach nächste Übung</span></span>' : '<span><kbd>Bild↓</kbd> <span>nächste Lösung aufdecken</span></span>',
        inFolge ? '<span><kbd>Bild↑</kbd> <span>Lösung verdecken, davor vorige Übung</span></span>' : '<span><kbd>Bild↑</kbd> <span>Lösung wieder verdecken</span></span>'
      );
    } else if (inFolge) zeilen.push('<span><kbd>Bild↓</kbd> <kbd>Bild↑</kbd> <span>nächste bzw. vorige Übung</span></span>');
    if (inFolge) zeilen.push('<span><kbd>N</kbd> <span>nächste Übung der Mappe</span></span>', '<span><kbd>P</kbd> <span>vorige Übung der Mappe</span></span>');
    return zeilen.length ? `<small class="ex-kuerzel">${zeilen.join('')}</small>` : '';
  };

  /* ---------- 5 · Wortschatz am Beamer (V3) ----------
     Große Karten Italienisch → Deutsch, je 10 in zufälliger Reihenfolge. Leertaste, Tippen, → oder Bild↓ deckt auf bzw.
     geht weiter; ← oder Bild↑ zurück. Keine Bewertung, nichts wird gespeichert. */
  const wortIt = w => w.target || w.it || '';
  const wortDe = w => [].concat(w.translations || w.de || []).filter(Boolean).join(' / ');
  const beispiel = w => (typeof w.example === 'string' ? w.example : w.example?.target || w.example?.it || '');
  let kr = null; // { titel, woerter, start, i, offen, fertig }
  const RUNDE = 10;
  const mischen = a => {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  };
  let vorherTheme = null,
    vollbild = false;
  function karten(woerter, titel) {
    const ws = woerter.filter(w => wortIt(w) && wortDe(w));
    if (!ws.length) return;
    // Der Dialog, aus dem die Abfrage kommt (Wortschatz), bleibt darunter offen; danach geht es dort weiter
    kr = { titel, woerter: mischen(ws), start: 0, i: 0, offen: false, fertig: false };
    let d = document.getElementById('bm-karten');
    if (!d) {
      d = document.createElement('dialog');
      d.id = 'bm-karten';
      d.className = 'bm-karten';
      d.setAttribute('aria-labelledby', 'bmk-h');
      // Inhalt wird je Karte neu gezeichnet; die Ansage-Zeile bleibt dauerhaft (sonst liest der Screenreader sie nicht)
      d.innerHTML = '<div class="bmk-in"></div><p class="sr-only" aria-live="polite" id="bmk-live"></p>';
      document.body.append(d);
      d.addEventListener('keydown', kartenTaste);
      d.addEventListener('click', kartenKlick);
      d.addEventListener('close', kartenZu);
    }
    // Hell wie der Beamer (eigene Wahl „Dunkel“ am Beamer gilt auch hier)
    let dunkel = false;
    try {
      dunkel = localStorage.getItem('daje-beamer-dunkel-v1') === '1';
    } catch {}
    vorherTheme = root.dataset.theme;
    root.dataset.theme = dunkel ? 'dark' : 'light';
    d.querySelector('#bmk-live').textContent = '';
    kartenZeichnen();
    d.showModal();
    d.querySelector('.bmk-flaeche')?.focus({ preventScroll: true });
    sage(`${kr.titel}: ${tr(`${Math.min(RUNDE, kr.woerter.length)} Karten. Leertaste deckt auf.`)}`);
    vollbild = false;
    if (matchMedia('(hover: hover) and (pointer: fine)').matches && !document.fullscreenElement && d.requestFullscreen) {
      try {
        const r = d.requestFullscreen();
        vollbild = true;
        // Build 40 (P1-2): Esc schließt die Karten mit einem Druck (sonst nimmt der Browser das erste Esc fürs Vollbild)
        r?.then?.(
          () => {
            try {
              navigator.keyboard?.lock?.(['Escape'])?.catch?.(() => {});
            } catch {}
          },
          () => (vollbild = false)
        );
      } catch {
        vollbild = false;
      }
    }
  }
  window.bmKarten = karten;
  function kartenZu() {
    if (vollbild) {
      try {
        navigator.keyboard?.unlock?.();
      } catch {}
    }
    if (vollbild && document.fullscreenElement) document.exitFullscreen?.().catch?.(() => {});
    vollbild = false;
    if (vorherTheme !== null) {
      if (typeof applyLook === 'function') applyLook();
      else root.dataset.theme = vorherTheme;
    }
    vorherTheme = null;
    kr = null;
  }
  const sage = txt => {
    const l = document.getElementById('bmk-live');
    if (l) l.textContent = txt;
  };
  function kartenZeichnen(fokus, ansagen) {
    const d = document.getElementById('bm-karten')?.querySelector('.bmk-in');
    if (!d || !kr) return;
    const runde = kr.woerter.slice(kr.start, kr.start + RUNDE);
    const rest = kr.woerter.length - kr.start - runde.length;
    // Build 40 (P3-2): auf der Endkarte nur ein „Beenden“ (unten, bei den anderen Wegen), nicht zusätzlich im Kopf
    const kopf = `<div class="bmk-kopf"><h2 id="bmk-h">${escH(kr.titel)}</h2>${kr.fertig ? '' : `<span class="bmk-n" aria-label="Karte ${kr.i + 1} von ${runde.length}">${kr.i + 1} / ${runde.length}</span><button type="button" class="bmk-ende" data-bmk="ende">Beenden</button>`}</div>`;
    if (kr.fertig) {
      // Weitere Wörter: „Noch n“ (auch Bild↓/→ vom Presenter); alle durch: „Neu mischen“ beginnt die Wörter von vorn
      const weg = rest > 0 ? `<button type="button" class="button primary large" data-bmk="noch" aria-keyshortcuts="PageDown ArrowRight">Noch ${Math.min(RUNDE, rest)}</button>` : `<button type="button" class="button secondary large" data-bmk="mischen">Neu mischen</button>`;
      d.innerHTML = `${kopf}<div class="bmk-flaeche is-ende" tabindex="-1"><p class="bmk-fertig">${runde.length === 1 ? '1 Wort' : runde.length + ' Wörter'} wiederholt.</p></div><div class="bmk-fuss">${weg}<button type="button" class="button ${rest > 0 ? 'secondary' : 'primary'} large" data-bmk="ende">Beenden</button></div>`;
      sage(`${runde.length === 1 ? '1 Wort' : runde.length + ' Wörter'} wiederholt.`);
      d.querySelector(fokus === 'ende' ? '[data-bmk="ende"].large' : '.bmk-fuss .button')?.focus({ preventScroll: true });
      return;
    }
    const w = runde[kr.i];
    const bsp = beispiel(w);
    d.innerHTML = `${kopf}<div class="bmk-flaeche${kr.offen ? ' is-offen' : ''}" tabindex="-1" data-bmk="tipp"><p class="bmk-it" lang="it">${escH(wortIt(w))}</p><div class="bmk-de"${kr.offen ? '' : ' hidden'}><p lang="de">${escH(wortDe(w))}</p>${bsp ? `<p class="bmk-bsp" lang="it">${escH(bsp)}</p>` : ''}</div></div><div class="bmk-fuss"><button type="button" class="button secondary large" data-bmk="zurueck"${kr.i === 0 && !kr.offen ? ' disabled' : ''} aria-keyshortcuts="ArrowLeft">Zurück</button><button type="button" class="button primary large" data-bmk="weiter" aria-keyshortcuts="Space ArrowRight">${kr.offen ? (kr.i === runde.length - 1 ? 'Fertig' : 'Weiter') : 'Aufdecken'}</button></div>`;
    const f = fokus && d.querySelector(`[data-bmk="${fokus}"]:not(:disabled)`);
    (f || d.querySelector('.bmk-flaeche')).focus({ preventScroll: true });
    if (ansagen) sage(kr.offen ? wortDe(w) : `${tr(`Karte ${kr.i + 1} von ${runde.length}`)}: ${wortIt(w)}`);
  }
  function kartenSchritt(r, fokus) {
    if (!kr) return;
    const n = Math.min(RUNDE, kr.woerter.length - kr.start);
    if (kr.fertig) {
      if (r < 0) {
        kr.fertig = false;
        kr.i = n - 1;
        kr.offen = true;
      }
      return kartenZeichnen(fokus, true);
    }
    if (r > 0) {
      if (!kr.offen) kr.offen = true;
      else if (kr.i < n - 1) (kr.i += 1), (kr.offen = false);
      else kr.fertig = true;
    } else {
      if (kr.offen) kr.offen = false;
      else if (kr.i > 0) (kr.i -= 1), (kr.offen = true);
    }
    kartenZeichnen(fokus, true);
  }
  function kartenTaste(e) {
    if (!kr || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target instanceof Element ? e.target : null;
    const knopf = t && t.closest('button');
    const k = e.key;
    if (k === 'PageDown' || (!knopf && (k === ' ' || k === 'Enter' || k === 'ArrowRight')) || (kr.fertig && k === 'ArrowRight')) {
      e.preventDefault();
      if (kr.fertig) return kr.woerter.length - kr.start > RUNDE ? kartenNoch() : sage(tr('Alle Wörter wiederholt.'));
      return kartenSchritt(1);
    }
    if (k === 'PageUp' || (!knopf && k === 'ArrowLeft')) {
      e.preventDefault();
      return kartenSchritt(-1);
    }
  }
  function kartenKlick(e) {
    const b = e.target.closest?.('[data-bmk]');
    if (!b || !kr) return;
    const a = b.dataset.bmk;
    if (a === 'ende') return document.getElementById('bm-karten').close();
    if (a === 'tipp') return !kr.fertig && kartenSchritt(1);
    if (a === 'weiter') return kartenSchritt(1, 'weiter');
    if (a === 'zurueck') return kartenSchritt(-1, 'zurueck');
    if (a === 'noch') return kartenNoch();
    if (a === 'mischen') {
      kr.woerter = mischen(kr.woerter);
      kr.start = 0;
      kr.i = 0;
      kr.offen = false;
      kr.fertig = false;
      return kartenZeichnen(undefined, true);
    }
  }
  function kartenNoch() {
    kr.start += RUNDE;
    kr.i = 0;
    kr.offen = false;
    kr.fertig = false;
    kartenZeichnen(undefined, true);
  }
  const kartenKnopf = (attr, title) => (lehrkraft() && breit.matches ? `<button class="button secondary bm-karten-start" ${attr} data-titel="${escH(title)}">Am Beamer abfragen</button>` : '');
  if (typeof showVocabularySet === 'function') {
    const base = showVocabularySet;
    showVocabularySet = function (id) {
      const r = base.apply(this, arguments);
      const d = document.getElementById('vocabulary-set-dialog');
      const x = contentList('vocabulary').find(z => z.id === id);
      const k = x && kartenKnopf(`data-bm-karten="set" data-id="${escH(id)}"`, x.title);
      if (d && k && !d.querySelector('[data-bm-karten]')) {
        const ort = d.querySelector('[data-doc-open="vocab"]') || d.querySelector('.mode-list');
        ort?.insertAdjacentHTML('afterend', k);
      }
      return r;
    };
  }
  window.bmKartenKnopf = kartenKnopf; // wortschatz.js (Übungsart-Blatt)
  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-bm-karten]');
    if (!b) return;
    let ws = [];
    if (b.dataset.bmKarten === 'set') ws = (contentList('vocabulary').find(z => z.id === b.dataset.id)?.entries || []).filter(w => !(w.tags || []).includes('fakultativ'));
    else if (typeof window.wsDialogWoerter === 'function') ws = window.wsDialogWoerter();
    karten(ws, b.dataset.titel || 'Wortschatz');
  });
})();
