'use strict';
/*
 * Browserverlauf: Zurück-Taste, Wischgeste (iPad/iPhone) und Adresszeile bleiben in der App.
 * Jede Ansicht bekommt einen Eintrag (?seite=…, ?hoeren=…, ?buch=…). Zuletzt geladen,
 * weil nav, openListening und renderSession aus früheren Dateien umhüllt werden.
 */
{
  const PAGES = [
    'start',
    'hoeren',
    'vokabeln',
    'sammlung',
    'verlauf',
    'fortschritt',
    'hilfe',
    'verben',
    'grammatik',
    'zahlen',
    'wuerfeln',
    'klassen',
    'cils',
    'quellen',
    'wortschatz',
    'lernen',
    'redaktion',
    'suche'
  ];
  let restoring = false;
  // Scrollposition je Eintrag: Zurück führt an die vorige Stelle, neue Ansichten beginnen oben.
  // Der Wert hinkt bewusst einen Bildaufbau nach (scroll-Ereignis), damit er beim Wechsel noch die alte Stelle ist.
  let curY = 0;
  try {
    history.scrollRestoration = 'manual';
  } catch {}
  addEventListener('scroll', () => (curY = scrollY), { passive: true });

  const snapshot = () => ({
    v: view,
    l: view === 'hoeruebung' ? openedListening : null,
    b: view === 'vokabeln' ? wsBook.get() : view === 'grammatik' ? grRoute.get() : null,
    a: view === 'aufgabe' && hwCurrent ? hwCurrent.code : null,
    k: view === 'klasse' && klCur ? klCur.code : view === 'sitzung' ? klTeach : null,
    s: !!session
  });
  const same = (a, b) =>
    !!a && a.v === b.v && a.l === b.l && a.b === b.b && a.a === b.a && a.k === b.k && a.s === b.s;
  function urlOf(st) {
    const q = new URLSearchParams();
    if (st.a) q.set('aufgabe', st.a);
    else if (st.k && st.v === 'klasse') q.set('k', st.k);
    else if (st.k && st.v === 'sitzung') q.set('sitzung', st.k);
    else if (st.l) q.set('hoeren', st.l);
    else if (st.v && !['start', 'hoeruebung', 'aufgabe', 'klasse', 'sitzung'].includes(st.v)) q.set('seite', st.v);
    if (st.b) q.set('buch', st.b);
    if (EMBED) q.set('embed', '1');
    const s = q.toString();
    return location.pathname + (s ? '?' + s : '');
  }
  /* Build 43 (L41-03): „Teilen“ gibt die Adresse der Seite weiter, die gerade offen ist (Thema, Buch, Werkzeug, Aufgabe).
     Auf Seiten ohne teilbaren Inhalt (Start, Fortschritt, Klassen …) gibt es den Knopf nicht. „lernen“ teilt weiter die
     Trainingsauswahl (app.js), Übungen ihren eigenen Link. */
  const TEILBAR = ['grammatik', 'vokabeln', 'verben', 'zahlen', 'wuerfeln', 'hoeren', 'aufgabe'];
  window.dajeSeitenLink = () => {
    if (!TEILBAR.includes(view)) return '';
    const u = dajeLinkBase();
    const st = snapshot();
    if (st.a) u.searchParams.set('aufgabe', st.a);
    else {
      u.searchParams.set('seite', st.v);
      if (st.b) u.searchParams.set('buch', st.b);
    }
    return u.href;
  };
  function teilenKnopf() {
    const geht = view === 'lernen' || view === 'hoeruebung' || TEILBAR.includes(view);
    document.querySelectorAll('#share, [data-sheet-click="share"]').forEach(b => (b.hidden = !geht));
  }
  function record() {
    teilenKnopf();
    if (restoring) return;
    const st = snapshot();
    if (same(history.state, st) && !history.state.d) return;
    if (history.state && !history.state.d && history.state.y !== curY) history.replaceState({ ...history.state, y: curY }, '', location.href);
    // Ein offener Dialog-Eintrag wird ersetzt, damit Zurück nicht zweimal dieselbe Seite zeigt.
    if (history.state && history.state.d) history.replaceState(st, '', urlOf(st));
    else history.pushState(st, '', urlOf(st));
  }

  const baseNav = nav;
  nav = function (next) {
    if (next === 'vokabeln' && !restoring) wsBook.set(null);
    if (next === 'grammatik' && !restoring && !grRoute.keep) grRoute.set(null);
    const r = baseNav.apply(this, arguments);
    record();
    return r;
  };
  const baseOpen = openListening;
  openListening = function () {
    const r = baseOpen.apply(this, arguments);
    record();
    return r;
  };
  const baseSession = renderSession;
  renderSession = function () {
    const r = baseSession.apply(this, arguments);
    if (session && !(history.state && history.state.s)) record();
    return r;
  };
  // Buch öffnen oder zurück zur Bücherübersicht (Klicks werden in wortschatz.js zuerst verarbeitet).
  document.addEventListener('click', e => {
    if (e.target.closest('[data-ws="open"],[data-ws="home"]')) record();
  });

  // Dialoge und Blätter: Öffnen legt einen Eintrag an, Zurück schließt nur den Dialog.
  let dialogBack = false,
    closingByHistory = false;
  const openDialogs = () => document.querySelectorAll('dialog[open]');
  new MutationObserver(list => {
    for (const m of list) {
      if (m.target.tagName !== 'DIALOG') continue;
      if (m.target.open) {
        if (!(history.state && history.state.d))
          history.pushState({ ...snapshot(), d: true }, '', location.href);
      } else if (!closingByHistory) {
        // Per Knopf geschlossen: den Dialog-Eintrag wieder entfernen, falls kein anderer Dialog offen ist.
        // Build 40 (P2-6): history.back() ist asynchron, history.state bleibt bis zum popstate „d“. Schließen zwei Dialoge
        // kurz nacheinander, wären zwei Zeitgeber fällig → zweimal back(), eine Seite zu weit (Sitzung → Start).
        // dialogBack wird deshalb sofort beim Aufruf gesetzt; nur ein Zeitgeber ruft back(), popstate setzt es zurück.
        setTimeout(() => {
          if (!dialogBack && !openDialogs().length && history.state && history.state.d) {
            dialogBack = true;
            history.back();
          }
        }, 0);
      }
    }
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });

  window.addEventListener('popstate', e => {
    if (dialogBack) {
      dialogBack = false;
      // Inzwischen wieder ein Dialog offen (geöffnet, bevor das popstate kam): Eintrag neu anlegen, sonst schlösse Zurück
      // nicht den Dialog, sondern verließe die Seite.
      if (openDialogs().length && !(history.state && history.state.d)) history.pushState({ ...snapshot(), d: true }, '', location.href);
      return;
    }
    const st = e.state || { v: 'start' };
    if (openDialogs().length) {
      closingByHistory = true;
      openDialogs().forEach(d => d.close());
      setTimeout(() => (closingByHistory = false), 0);
      if (same(st, snapshot())) return;
    }
    restoring = true;
    try {
      if (st.a) hwShow(st.a);
      else if (st.k && st.v === 'klasse') klCur && klCur.code === st.k ? nav('klasse') : klOpen(st.k);
      else if (st.k && st.v === 'sitzung') {
        klTeach = st.k;
        nav('sitzung');
      }
      else if (st.l) openListening(st.l);
      else {
        if (st.v === 'vokabeln') wsBook.set(st.b || null);
        if (st.v === 'grammatik') grRoute.set(st.b || null);
        nav(PAGES.includes(st.v) ? st.v : 'start');
      }
    } finally {
      restoring = false;
      teilenKnopf();
    }
    const y = +st.y || 0;
    curY = y;
    requestAnimationFrame(() => window.scrollTo({ top: y, behavior: 'instant' }));
  });

  // Einstieg: ?seite= und ?buch= öffnen die Ansicht direkt; der erste Eintrag ersetzt den aktuellen.
  const p = new URLSearchParams(location.search);
  const page = p.get('seite');
  if (view === 'start' && PAGES.includes(page)) {
    restoring = true;
    if (page === 'vokabeln' && p.get('buch')) wsBook.set(p.get('buch'));
    if (page === 'grammatik' && p.get('buch')) grRoute.set(p.get('buch'));
    nav(page);
    restoring = false;
  }
  // Neu geladen mitten in einer Wortschatz-Runde (Verlaufseintrag mit s): Runde fortsetzen (app.js restoreRound).
  const before = history.state;
  if (before && before.s && !before.l && !before.a && !before.k && (!window.dajeSignedIn || dajeSignedIn())) {
    restoring = true;
    try {
      restoreRound();
    } finally {
      restoring = false;
    }
  }
  history.replaceState(snapshot(), '', location.href);
  teilenKnopf();
}
