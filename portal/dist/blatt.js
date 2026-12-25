'use strict';
/*
 * Build 11 · Zuordnen-Aufgaben je Bildschirm (AL-02, AL-09, AL-10, AL-12)
 *
 * 1. dajeBlatt: ein kleines Blatt von unten (<dialog class="sheet">, modal: Fokus bleibt im Blatt, Esc schließt,
 *    nach unten wischen schließt, Antippen außerhalb schließt; ohne Bewegung bei „Bewegung reduzieren“).
 * 2. Zuordnen (matching): Auf schmalen Bildschirmen (Handy) zuerst das Feld antippen → Blatt mit den freien Karten,
 *    Antippen setzt ein und geht zum nächsten leeren Feld. Die Karten stehen zusätzlich als mitlaufender Streifen oben
 *    (zum Ziehen). Kurze Paare und ab etwa 500 px Aufgabenbreite: Felder links, Kartenstapel rechts mitlaufend.
 * 3. Wortkasten (gap_fill mit wordBank): Handy → Lücke antippen öffnet das Blatt mit den Wörtern (keine Tastatur),
 *    „Selbst schreiben“ schaltet für diese Aufgabe auf Tippen um. Breiter: Wortkasten läuft über dem Text mit.
 * 4. Kategorisieren / „Chi lo dice?“: Handy → Sortierstapel (ein Wort groß, Kategorien darunter, Zurück/Weiter,
 *    am Ende die Übersicht). Breiter: Körbe (eine Spalte je Kategorie), Wörter wandern beim Antippen in ihren Korb,
 *    Ziehen in einen Korb geht auch.
 * Gespeichert und bewertet wird unverändert: Die Blätter und Körbe bedienen dieselben Felder, Karten und Radioknöpfe.
 */
(function () {
  /* ---------- Texte (Anweisungssprache wie die übrigen Übungstexte, siehe instr.js) ---------- */
  const T = {
    it: {
      'Tippe auf ein Feld und wähle die passende Karte. Du kannst die Karten auch ziehen.': 'Tocca uno spazio e scegli la carta giusta. Puoi anche trascinare le carte.',
      'Tippe auf eine Lücke und wähle das Wort. Du kannst auch selbst schreiben.': 'Tocca uno spazio e scegli la parola. Puoi anche scrivere tu.',
      'Tippe die Sätze in der richtigen Reihenfolge an. Zum Zurücklegen antippen, zum Umstellen am Griff ⠿ ziehen.': 'Tocca le frasi nell’ordine giusto. Tocca di nuovo per toglierle, trascina con la maniglia ⠿ per spostarle.',
      'Karte wählen': 'Scegli la carta',
      'Wort wählen': 'Scegli la parola',
      'Selbst schreiben': 'Scrivi tu',
      'Alle Karten liegen in den Feldern.': 'Tutte le carte sono al loro posto.',
      'Noch zuordnen': 'Da abbinare',
      'Alles zugeordnet. Du kannst noch ändern.': 'Tutto abbinato. Puoi ancora cambiare.',
      'Einzeln ansehen': 'Una alla volta',
      'Zurücklegen': 'Rimetti',
      'Die grünen Teile stehen schon richtig. Tippe die übrigen der Reihe nach an, sie füllen die freien Plätze.': 'Le parti verdi sono già al posto giusto. Tocca le altre nell’ordine giusto: riempiono i posti liberi.',
      'Die grünen Teile stehen schon richtig. Tausche die übrigen: Pfeile nutzen oder zwei Einträge nacheinander antippen.': 'Le parti verdi sono già al posto giusto. Scambia le altre: usa le frecce o tocca due righe una dopo l’altra.',
      'Schließen': 'Chiudi'
    },
    en: {
      'Tippe auf ein Feld und wähle die passende Karte. Du kannst die Karten auch ziehen.': 'Tap a box and choose the matching card. You can also drag the cards.',
      'Tippe auf eine Lücke und wähle das Wort. Du kannst auch selbst schreiben.': 'Tap a gap and choose the word. You can also type it yourself.',
      'Tippe die Sätze in der richtigen Reihenfolge an. Zum Zurücklegen antippen, zum Umstellen am Griff ⠿ ziehen.': 'Tap the sentences in the right order. Tap again to put one back, drag the handle ⠿ to move it.',
      'Karte wählen': 'Choose a card',
      'Wort wählen': 'Choose a word',
      'Selbst schreiben': 'Type it myself',
      'Alle Karten liegen in den Feldern.': 'All cards are placed.',
      'Noch zuordnen': 'Still to sort',
      'Alles zugeordnet. Du kannst noch ändern.': 'All sorted. You can still change things.',
      'Einzeln ansehen': 'One at a time',
      'Zurücklegen': 'Put back',
      'Die grünen Teile stehen schon richtig. Tippe die übrigen der Reihe nach an, sie füllen die freien Plätze.': 'The green parts are already in the right place. Tap the others in order; they fill the free places.',
      'Die grünen Teile stehen schon richtig. Tausche die übrigen: Pfeile nutzen oder zwei Einträge nacheinander antippen.': 'The green parts are already in the right place. Swap the others: use the arrows or tap two entries one after the other.',
      'Schließen': 'Close'
    },
    fr: {
      'Tippe auf ein Feld und wähle die passende Karte. Du kannst die Karten auch ziehen.': 'Touche une case et choisis la bonne carte. Tu peux aussi faire glisser les cartes.',
      'Tippe auf eine Lücke und wähle das Wort. Du kannst auch selbst schreiben.': 'Touche un trou et choisis le mot. Tu peux aussi l’écrire toi-même.',
      'Tippe die Sätze in der richtigen Reihenfolge an. Zum Zurücklegen antippen, zum Umstellen am Griff ⠿ ziehen.': 'Touche les phrases dans le bon ordre. Touche à nouveau pour retirer, fais glisser la poignée ⠿ pour déplacer.',
      'Karte wählen': 'Choisis une carte',
      'Wort wählen': 'Choisis un mot',
      'Selbst schreiben': 'Écrire moi-même',
      'Alle Karten liegen in den Feldern.': 'Toutes les cartes sont placées.',
      'Noch zuordnen': 'À classer',
      'Alles zugeordnet. Du kannst noch ändern.': 'Tout est classé. Tu peux encore changer.',
      'Einzeln ansehen': 'Un par un',
      'Zurücklegen': 'Remettre',
      'Die grünen Teile stehen schon richtig. Tippe die übrigen der Reihe nach an, sie füllen die freien Plätze.': 'Les parties vertes sont déjà à la bonne place. Touche les autres dans l’ordre : elles remplissent les places libres.',
      'Die grünen Teile stehen schon richtig. Tausche die übrigen: Pfeile nutzen oder zwei Einträge nacheinander antippen.': 'Les parties vertes sont déjà à la bonne place. Échange les autres : utilise les flèches ou touche deux lignes l’une après l’autre.',
      'Schließen': 'Fermer'
    },
    es: {
      'Tippe auf ein Feld und wähle die passende Karte. Du kannst die Karten auch ziehen.': 'Toca una casilla y elige la tarjeta correcta. También puedes arrastrar las tarjetas.',
      'Tippe auf eine Lücke und wähle das Wort. Du kannst auch selbst schreiben.': 'Toca un hueco y elige la palabra. También puedes escribirla tú.',
      'Tippe die Sätze in der richtigen Reihenfolge an. Zum Zurücklegen antippen, zum Umstellen am Griff ⠿ ziehen.': 'Toca las frases en el orden correcto. Tócalas otra vez para quitarlas, arrastra el asa ⠿ para moverlas.',
      'Karte wählen': 'Elige una tarjeta',
      'Wort wählen': 'Elige una palabra',
      'Selbst schreiben': 'Escribir yo',
      'Alle Karten liegen in den Feldern.': 'Todas las tarjetas están colocadas.',
      'Noch zuordnen': 'Por clasificar',
      'Alles zugeordnet. Du kannst noch ändern.': 'Todo clasificado. Aún puedes cambiar.',
      'Einzeln ansehen': 'Una a una',
      'Zurücklegen': 'Devolver',
      'Die grünen Teile stehen schon richtig. Tippe die übrigen der Reihe nach an, sie füllen die freien Plätze.': 'Las partes verdes ya están en su sitio. Toca las demás en orden: llenan los huecos libres.',
      'Die grünen Teile stehen schon richtig. Tausche die übrigen: Pfeile nutzen oder zwei Einträge nacheinander antippen.': 'Las partes verdes ya están en su sitio. Intercambia las demás: usa las flechas o toca dos filas una tras otra.',
      'Schließen': 'Cerrar'
    }
  };
  if (typeof INSTR !== 'undefined') for (const l of Object.keys(T)) if (INSTR[l]) Object.assign(INSTR[l], T[l]);
  const lang = () => (typeof instrFor === 'function' && typeof currentLesson === 'function' ? instrFor(currentLesson()?.language || 'it') : 'de');
  const t = k => (T[lang()] || {})[k] || k;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Oberkante für mitlaufende Teile: unter einer festen Kopfzeile, sonst unter dem sicheren Bereich. */
  function oben() {
    let y = 0;
    document.querySelectorAll('.topbar').forEach(h => {
      const cs = getComputedStyle(h);
      if ((cs.position === 'sticky' || cs.position === 'fixed') && h.offsetHeight) y = Math.max(y, h.getBoundingClientRect().bottom);
    });
    return Math.max(0, Math.round(y));
  }

  /* ---------- 1. Blatt ---------- */
  let offen = null;
  let n = 0;
  /* dajeBlatt({ titel, klasse, lang, onClose, anker }) → { el, inhalt, fuss, unter(html), anker(el), close() }
     Build 12 (UI12-08a): Ab 700 px Fensterbreite und mit Anker (angetipptes Feld) erscheint das Blatt als Popover am
     Feld statt unten in der Bildschirmmitte (iPadOS: Auswahl am Auslöser). Gleicher Inhalt, ≤ 360 px breit. */
  window.dajeBlatt = function (o) {
    offen?.close();
    const id = 'blatt-' + ++n;
    const d = document.createElement('dialog');
    d.className = 'sheet ix-blatt ' + (o.klasse || '');
    d.setAttribute('aria-labelledby', id + '-t');
    d.setAttribute('aria-describedby', id + '-u');
    d.innerHTML = `<div class="blatt-griff"><div class="sheet-grip" aria-hidden="true"></div><div class="blatt-kopf"><div class="blatt-titel"><h2 id="${id}-t">${esc(o.titel)}</h2><p class="blatt-unter" id="${id}-u"${o.lang ? ` lang="${esc(o.lang)}"` : ''}></p></div><button type="button" class="dlg-x" data-blatt-zu aria-label="${esc(t('Schließen'))}"></button></div></div><div class="blatt-inhalt"${o.lang ? ` lang="${esc(o.lang)}"` : ''}></div><div class="blatt-fuss"></div>`;
    document.body.append(d);
    const api = {
      el: d,
      inhalt: d.querySelector('.blatt-inhalt'),
      fuss: d.querySelector('.blatt-fuss'),
      unter: html => (d.querySelector('.blatt-unter').innerHTML = html),
      anker: n => pop(d, n),
      close: () => {
        if (d.open) d.close();
        ende(); // sofort aufräumen (das close-Ereignis kommt erst danach)
      }
    };
    let fertig = false;
    const ende = () => {
      if (fertig) return;
      fertig = true;
      if (offen === api) offen = null;
      d.remove();
      o.onClose?.();
    };
    d.addEventListener('close', ende);
    d.addEventListener('click', e => {
      if (e.target.closest('[data-blatt-zu]')) return api.close();
      if (e.target !== d) return;
      // Antippen auf den abgedunkelten Hintergrund (außerhalb des Blatts) schließt
      const r = d.getBoundingClientRect();
      if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) api.close();
    });
    // Nach unten wischen (am Griff bzw. Kopf) schließt
    const griff = d.querySelector('.blatt-griff');
    let w = null;
    griff.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      w = { y: e.clientY, t: Date.now(), id: e.pointerId };
      griff.setPointerCapture?.(e.pointerId);
    });
    griff.addEventListener('pointermove', e => {
      if (!w || e.pointerId !== w.id) return;
      const dy = Math.max(0, e.clientY - w.y);
      d.style.transform = dy ? `translateY(${dy}px)` : '';
    });
    const los = e => {
      if (!w || e.pointerId !== w.id) return;
      const dy = e.clientY - w.y, v = dy / Math.max(1, Date.now() - w.t);
      w = null;
      d.style.transform = '';
      if (e.type === 'pointerup' && (dy > 80 || (dy > 24 && v > 0.6))) {
        window.dajeHaptik?.('karte');
        api.close();
      }
    };
    griff.addEventListener('pointerup', los);
    griff.addEventListener('pointercancel', los);
    offen = api;
    d.showModal();
    if (o.anker) pop(d, o.anker);
    if (!ruhig()) d.classList.add('is-rein');
    return api;
  };
  const popover = () => innerWidth >= 700;
  /* Popover neben das Feld setzen: darunter, wenn dort Platz ist, sonst darüber; Pfeil zeigt aufs Feld. */
  function pop(d, n) {
    if (!n || !popover()) return d.classList.remove('is-popover');
    d.classList.add('is-popover');
    const r = n.getBoundingClientRect();
    const w = Math.min(360, innerWidth - 24);
    const left = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2));
    const o = oben() + 8;
    const unten = innerHeight - r.bottom - 22;
    const drueber = r.top - o - 22;
    const unterhalb = unten >= 260 || unten >= drueber;
    Object.assign(d.style, {
      left: left + 'px',
      width: w + 'px',
      top: unterhalb ? r.bottom + 12 + 'px' : 'auto',
      bottom: unterhalb ? 'auto' : innerHeight - r.top + 12 + 'px',
      maxHeight: Math.max(200, unterhalb ? unten : drueber) + 'px'
    });
    d.classList.toggle('is-drueber', !unterhalb);
    d.style.setProperty('--pfeil', Math.max(20, Math.min(w - 20, r.left + r.width / 2 - left)) + 'px');
  }

  /* Zeile/Feld oberhalb des Blatts zeigen: in den oberen Teil des sichtbaren Bereichs scrollen. */
  function zeige(el, blatt) {
    const r = el.getBoundingClientRect();
    const pop = blatt && popover();
    const frei = (blatt && !pop ? blatt.el.getBoundingClientRect().top : innerHeight) - 12;
    const o = oben() + 12;
    if (r.top < o || r.bottom > frei) scrollTo({ top: Math.max(0, scrollY + r.top - o - Math.max(0, Math.min(80, (frei - o - r.height) / 3))), behavior: ruhig() || pop ? 'auto' : 'smooth' });
    if (pop) blatt.anker(el);
  }
  const perTaste = e => e && e.detail === 0; // Klick per Tastatur (Enter/Leertaste) hat detail 0

  /* Aufgabenbreite: schmal = Handy hochkant (Blätter, Stapel); sonst nebeneinander. */
  const SCHMAL = 500;
  const breite = fs => fs.closest('#listening-form')?.clientWidth || fs.clientWidth || innerWidth;
  // Blätter und Streifen nur mit dem Finger: Handy (schmales Fenster) oder schmale Spalte auf dem Tablet.
  // Mit Maus und Tastatur (Laptop mit Textspalte) bleibt es bei Nebeneinander und normalem Tippen.
  const fingerSchmal = fs => innerWidth < 600 || (breite(fs) < SCHMAL && matchMedia('(pointer: coarse)').matches);

  /* ---------- 2. Zuordnen ---------- */
  function mtLayout(fs) {
    const box = fs.querySelector('.mt');
    if (!box) return;
    const schmal = fingerSchmal(fs);
    const seite = !schmal || box.classList.contains('mt--kurz');
    box.classList.toggle('is-seite', seite);
    box.classList.toggle('is-streifen', !seite);
    fs.classList.toggle('ix-schmal', !seite);
  }
  window.ixMtBlatt = (box, slot, e) => {
    if (!box.classList.contains('is-streifen')) return false;
    const fs = box.closest('fieldset');
    let cur = slot;
    const taste = perTaste(e);
    const b = dajeBlatt({
      titel: t('Karte wählen'),
      klasse: 'blatt-karten',
      lang: box.getAttribute('lang'),
      anker: slot,
      onClose: () => {
        box.querySelectorAll('.mt-slot.is-target').forEach(s => s.classList.remove('is-target'));
        if (taste && fs.contains(cur)) cur.focus({ preventScroll: true });
      }
    });
    const fuellen = () => {
      box.querySelectorAll('.mt-slot.is-target').forEach(s => s.classList.remove('is-target'));
      cur.classList.add('is-target');
      b.unter(cur.closest('.mt-row').querySelector('.mt-left').innerHTML + ' →');
      const frei = [...box.querySelectorAll('.mt-pool [data-ix-right]')];
      b.inhalt.innerHTML = frei.length
        ? frei.map(c => `<button type="button" class="blatt-karte" data-blatt-karte="${esc(c.dataset.ixRight)}">${c.innerHTML}</button>`).join('')
        : `<p class="blatt-leer">${esc(t('Alle Karten liegen in den Feldern.'))}</p>`;
      zeige(cur.closest('.mt-row'), b);
      if (taste) b.inhalt.querySelector('button')?.focus({ preventScroll: true });
    };
    b.inhalt.addEventListener('click', ev => {
      const k = ev.target.closest('[data-blatt-karte]');
      if (!k) return;
      const chip = [...box.querySelectorAll('.mt-pool [data-ix-right]')].find(c => c.dataset.ixRight === k.dataset.blattKarte);
      if (!chip) return;
      ixPlace(box, cur, chip);
      ixMatchSave(box);
      window.dajeHaptik?.('auswahl'); // UI12-14
      const slots = [...box.querySelectorAll('[data-ix-slot]')].filter(s => !s.closest('[data-kept]'));
      const i = slots.indexOf(cur);
      const next = [...slots.slice(i + 1), ...slots.slice(0, i)].find(s => !s.querySelector('[data-ix-right]'));
      if (!next || !box.querySelector('.mt-pool [data-ix-right]')) return b.close();
      cur = next;
      fuellen();
    });
    fuellen();
    return true;
  };

  /* ---------- 3. Wortkasten ---------- */
  function wbLayout(fs) {
    const bank = fs.querySelector('.word-bank');
    if (!bank) return;
    const schmal = fingerSchmal(fs);
    bank.classList.toggle('is-streifen', schmal);
    bank.classList.toggle('is-mit', !schmal);
    fs.classList.toggle('ix-schmal', schmal);
    const ohneTastatur = schmal && !fs.dataset.selbst;
    fs.querySelectorAll('input.gap').forEach(i => {
      if (ohneTastatur) i.setAttribute('inputmode', 'none');
      else if (i.getAttribute('inputmode') === 'none') i.removeAttribute('inputmode');
    });
  }
  /* Satzumgebung der Lücke für den Blattkopf: „… vor ___ nach …“ */
  function umgebung(inp) {
    const txt = n => (n.nodeType === 3 ? n.textContent : n.matches?.('input.gap') ? n.value || '…' : n.matches?.('sup') ? '' : n.matches?.('br') ? '\n' : n.textContent || '');
    let vor = '', nach = '';
    for (let n = inp.previousSibling; n && vor.length < 70; n = n.previousSibling) vor = txt(n) + vor;
    for (let n = inp.nextSibling; n && nach.length < 50; n = n.nextSibling) nach += txt(n);
    vor = vor.replace(/\s+/g, ' ');
    nach = nach.replace(/\s+/g, ' ');
    // am Satzanfang bzw. an einer Wortgrenze abschneiden
    const satz = Math.max(vor.lastIndexOf('. '), vor.lastIndexOf('? '), vor.lastIndexOf('! '), vor.lastIndexOf('\n'));
    if (satz >= 0 && vor.length - satz < 80) vor = vor.slice(satz + 2);
    else if (vor.length > 56) vor = '… ' + vor.slice(vor.indexOf(' ', vor.length - 56) + 1);
    const ende = nach.search(/[.?!](\s|$)/);
    if (ende >= 0 && ende < 50) nach = nach.slice(0, ende + 1);
    else if (nach.length > 40) nach = nach.slice(0, nach.lastIndexOf(' ', 40)) + ' …';
    return `${esc(vor.trimStart())}<span class="blatt-luecke">${esc(inp.value || '\u2003\u2003')}</span>${esc(nach.trimEnd())}`;
  }
  function wbBlatt(inp, e) {
    const fs = inp.closest('fieldset');
    const bank = fs.querySelector('.word-bank');
    let cur = inp;
    const taste = perTaste(e);
    const b = dajeBlatt({
      titel: t('Wort wählen'),
      klasse: 'blatt-woerter',
      lang: bank.getAttribute('lang'),
      anker: inp,
      onClose: () => fs.querySelectorAll('input.gap.is-target').forEach(i => i.classList.remove('is-target'))
    });
    b.fuss.innerHTML = `<button type="button" class="button secondary blatt-selbst" data-blatt-selbst>${esc(t('Selbst schreiben'))} <span aria-hidden="true">⌨︎</span></button>`;
    const fuellen = () => {
      fs.querySelectorAll('input.gap.is-target').forEach(i => i.classList.remove('is-target'));
      cur.classList.add('is-target');
      b.unter(umgebung(cur));
      b.inhalt.innerHTML = [...bank.querySelectorAll('[data-ix-word]')]
        .map(c => `<button type="button" class="blatt-wort${c.classList.contains('is-used') ? ' is-used" aria-disabled="true' : ''}" data-blatt-wort="${esc(c.dataset.ixWord)}">${esc(c.dataset.ixWord)}</button>`)
        .join('');
      zeige(cur, b);
      if (taste) b.inhalt.querySelector('button:not(.is-used)')?.focus({ preventScroll: true });
    };
    b.inhalt.addEventListener('click', ev => {
      const w = ev.target.closest('[data-blatt-wort]');
      if (!w || w.getAttribute('aria-disabled') === 'true') return; // Build 26: schon eingesetzt
      ixFill(cur, w.dataset.blattWort);
      window.dajeHaptik?.('auswahl'); // UI12-14
      const all = [...fs.querySelectorAll('input.gap:not(:disabled)')];
      const i = all.indexOf(cur);
      const next = [...all.slice(i + 1), ...all.slice(0, i)].find(x => !x.value.trim());
      if (!next) return b.close();
      cur = next;
      fuellen();
    });
    b.fuss.addEventListener('click', ev => {
      if (!ev.target.closest('[data-blatt-selbst]')) return;
      fs.dataset.selbst = '1';
      wbLayout(fs);
      const ziel = cur;
      b.close();
      // im selben Antippen fokussieren, damit iOS die Tastatur öffnet
      ziel.blur();
      ziel.focus();
    });
    fuellen();
  }
  document.addEventListener('click', e => {
    const inp = e.target.closest?.('input.gap');
    if (!inp || inp.disabled || inp.readOnly) return;
    const fs = inp.closest('fieldset');
    if (!fs || fs.dataset.selbst || !fs.querySelector('.word-bank.is-streifen')) return;
    wbBlatt(inp, e);
  });

  /* ---------- 4. Kategorisieren / „Chi lo dice?“ ---------- */
  const catRows = fs => [...fs.querySelectorAll('.cat-row')].sort((a, b) => a.dataset.i - b.dataset.i);
  const gewaehlt = row => row.querySelector('input[type=radio]:checked')?.value || '';
  function catModus(fs, opts) {
    const cats = opts.querySelector('.cat-row').querySelectorAll('.cat-opt').length;
    // Build 36: am Beamer immer als Liste – jedes Wort mit seinen Körben in einer Zeile, Lösung Wort für Wort sichtbar
    if (document.documentElement.classList.contains('is-beamer')) return 'liste';
    const w = breite(fs);
    if (w < 420 && fingerSchmal(fs)) return lessonProgress().checked ? 'liste' : 'stapel';
    // Build 12: lange Sätze („Chi lo dice?“) brauchen breitere Körbe, sonst bricht jedes Wort einzeln um → dann Liste
    const texte = [...opts.querySelectorAll('.cat-text')].map(t => t.textContent.length);
    const lang = texte.length && texte.reduce((a, b) => a + b, 0) / texte.length > 28;
    const korbBreite = w >= 600 ? (w - 24) * 0.45 : (w - 24) / cats; // ab 600 px: Körbe in einer Spalte rechts
    return cats >= 2 && cats <= 4 && korbBreite >= (lang ? 230 : 150) ? 'koerbe' : 'liste';
  }
  function catZurueck(opts) {
    // alles in die ursprüngliche Reihenfolge direkt in .q-options zurück
    const rows = catRows(opts);
    opts.querySelectorAll(':scope > .cat-nav, :scope > .cat-koerbe, :scope > .cat-fertig').forEach(el => el.remove());
    rows.forEach(r => opts.append(r));
    opts.classList.remove('cat-stapel', 'cat-ist-koerbe', 'is-alle');
    rows.forEach(r => r.classList.remove('is-jetzt'));
  }
  function catLayout(fs) {
    const opts = fs.querySelector('.q-options');
    if (!opts || !opts.querySelector('.cat-row')) return;
    opts.querySelectorAll('.cat-row').forEach((r, i) => r.dataset.i ??= i);
    const modus = catModus(fs, opts);
    if (opts.dataset.catModus !== modus) {
      catZurueck(opts);
      opts.dataset.catModus = modus;
      if (modus === 'stapel') stapelBau(opts);
      if (modus === 'koerbe') koerbeBau(opts, fs);
    }
    if (modus === 'koerbe') koerbeOrdnen(opts);
    if (modus === 'stapel') stapelZeige(opts);
  }
  /* Sortierstapel (Handy) */
  function stapelBau(opts) {
    opts.classList.add('cat-stapel');
    opts.insertAdjacentHTML(
      'afterbegin',
      // S12-08: Pfeile ohne „Zurück/Weiter“ – die Wörter gehören im Fokus-Modus der Aufgaben-Navigation darunter.
      `<div class="cat-nav"><button type="button" class="quiet cat-zurueck" data-cat-schritt="-1" aria-label="Vorige Karte"><span aria-hidden="true">‹</span></button><span class="cat-zahl" aria-live="polite"></span><button type="button" class="quiet cat-weiter" data-cat-schritt="1" aria-label="Nächste Karte"><span aria-hidden="true">›</span></button></div>`
    );
    opts.insertAdjacentHTML('beforeend', `<div class="cat-fertig"><span>${esc(t('Alles zugeordnet. Du kannst noch ändern.'))}</span><button type="button" class="quiet" data-cat-einzeln>${esc(t('Einzeln ansehen'))}</button></div>`);
    const rows = catRows(opts);
    rows.forEach(r => r.classList.toggle('is-lang', (r.querySelector('.cat-text')?.textContent || '').length > 48));
    const erste = rows.find(r => !gewaehlt(r) && !r.hasAttribute('data-kept'));
    if (erste) erste.classList.add('is-jetzt');
    else opts.classList.add('is-alle');
  }
  function stapelZeige(opts) {
    const rows = catRows(opts);
    let jetzt = rows.find(r => r.classList.contains('is-jetzt'));
    if (!jetzt && !opts.classList.contains('is-alle')) (jetzt = rows[0]).classList.add('is-jetzt');
    const i = rows.indexOf(jetzt);
    const zahl = opts.querySelector('.cat-zahl');
    const txt = opts.classList.contains('is-alle') ? `${rows.filter(gewaehlt).length} / ${rows.length}` : `${i + 1} / ${rows.length}`;
    if (zahl && zahl.textContent !== txt) zahl.textContent = txt;
    const z = opts.querySelector('[data-cat-schritt="-1"]'), wt = opts.querySelector('[data-cat-schritt="1"]');
    if (z) z.disabled = opts.classList.contains('is-alle') || i <= 0;
    if (wt) wt.disabled = opts.classList.contains('is-alle');
  }
  function stapelGehe(opts, row) {
    catRows(opts).forEach(r => r.classList.toggle('is-jetzt', r === row));
    opts.classList.toggle('is-alle', !row);
    stapelZeige(opts);
    if (row && !ruhig()) {
      row.classList.remove('is-rein');
      void row.offsetWidth;
      row.classList.add('is-rein');
    }
  }
  function stapelWeiter(opts, von) {
    const rows = catRows(opts);
    const i = rows.indexOf(von);
    // zum nächsten noch offenen Wort (danach von vorn); sind alle zugeordnet: Übersicht
    const offen = r => !gewaehlt(r) && !r.hasAttribute('data-kept');
    stapelGehe(opts, [...rows.slice(i + 1), ...rows.slice(0, i)].find(offen) || null);
  }
  /* Körbe (iPad, Laptop) */
  function koerbeBau(opts, fs) {
    opts.classList.add('cat-ist-koerbe');
    const first = opts.querySelector('.cat-row');
    const cats = [...first.querySelectorAll('.cat-opt input')].map((inp, k) => ({ id: inp.value, label: inp.nextElementSibling?.textContent || '' }));
    const wrap = document.createElement('div');
    wrap.className = 'cat-koerbe';
    wrap.style.setProperty('--n', cats.length);
    // Build 12 (S12-10, UI12-13, L5): Körbe in einer eigenen Spalte. Ab etwa 600 px Aufgabenbreite steht sie rechts
    // neben den offenen Wörtern und läuft beim Scrollen mit, so sieht man, wohin ein Wort geht. Im Korb steht das Wort
    // ohne Auswahlleiste, nur mit „Zurücklegen“ (×).
    wrap.innerHTML =
      `<div class="cat-offen" data-cat-korb=""><div class="cat-korb-k">${esc(t('Noch zuordnen'))}</div><div class="cat-korb-l"></div></div>` +
      `<div class="cat-korb-spalte">${cats.map(c => `<div class="cat-korb" data-cat-korb="${esc(c.id)}"><div class="cat-korb-k" lang="${esc(fs.querySelector('.cat-text')?.getAttribute('lang') || '')}">${esc(c.label)}<span class="cat-korb-n" aria-hidden="true"></span></div><div class="cat-korb-l"></div></div>`).join('')}</div>`;
    opts.append(wrap);
    catRows(opts).forEach(r => {
      if (!r.querySelector('.cat-grip')) r.insertAdjacentHTML('afterbegin', '<span class="cat-grip" aria-hidden="true">⠿</span>');
      if (!r.querySelector('.cat-weg')) r.insertAdjacentHTML('beforeend', `<button type="button" class="cat-weg" data-cat-weg aria-label="${esc(t('Zurücklegen'))}: ${esc(r.querySelector('.cat-text')?.textContent || '')}"><span aria-hidden="true">×</span></button>`);
    });
  }
  function koerbeOrdnen(opts, bewegt) {
    const wrap = opts.querySelector('.cat-koerbe');
    if (!wrap) return;
    const korb = id => [...wrap.querySelectorAll('[data-cat-korb]')].find(k => k.dataset.catKorb === id) || wrap.querySelector('.cat-offen');
    // Bewegung zum Korb (FLIP): vorher merken, wo das Wort stand (nur beim Antippen/Ziehen, nicht beim Aufbau)
    const vorher = bewegt && !ruhig() ? bewegt.getBoundingClientRect() : null;
    catRows(opts).forEach(r => {
      const l = korb(gewaehlt(r)).querySelector('.cat-korb-l');
      if (r.parentElement !== l) {
        // in Korb in ursprünglicher Reihenfolge einsortieren
        const nach = [...l.children].find(c => +c.dataset.i > +r.dataset.i);
        l.insertBefore(r, nach || null);
      }
    });
    wrap.classList.toggle('is-alle', !wrap.querySelector('.cat-offen .cat-row'));
    // schmale Aufgabe (Körbe über den Wörtern): mitlaufen nur, solange die Körbe höchstens ein Drittel des Bildes einnehmen
    const spalte = wrap.querySelector('.cat-korb-spalte');
    if (spalte) {
      const klein = spalte.offsetHeight > 0 && spalte.offsetHeight < innerHeight * 0.34;
      if (spalte.classList.contains('is-sticky') !== klein) spalte.classList.toggle('is-sticky', klein);
    }
    wrap.querySelectorAll('.cat-korb').forEach(k => {
      const n = k.querySelectorAll('.cat-row').length;
      const z = k.querySelector('.cat-korb-n');
      const txt = n ? ' · ' + n : '';
      if (z && z.textContent !== txt) z.textContent = txt; // nur bei Änderung (MutationObserver baut sonst endlos neu auf)
    });
    if (!bewegt) return;
    const ziel = bewegt.closest('.cat-korb');
    if (ziel) {
      ziel.classList.remove('is-neu');
      void ziel.offsetWidth;
      ziel.classList.add('is-neu');
      setTimeout(() => ziel.classList.remove('is-neu'), 700);
    }
    if (vorher && bewegt.animate) {
      const nachher = bewegt.getBoundingClientRect();
      const dx = vorher.left - nachher.left, dy = vorher.top - nachher.top;
      if (Math.abs(dx) + Math.abs(dy) > 4)
        bewegt.animate([{ transform: `translate(${dx}px, ${dy}px)`, opacity: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
  }
  // Zurücklegen aus einem Korb: Auswahl löschen, das Wort steht wieder bei „Noch zuordnen“
  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-cat-weg]');
    if (!b || b.disabled) return;
    const row = b.closest('.cat-row');
    const opts = row?.closest('.q-options');
    const inp = row?.querySelector('input[type=radio]:checked');
    if (!opts || !inp) return;
    const st = lessonProgress();
    const cur = Object.assign(Object.create(null), answerParts(st.answers[inp.dataset.listenPart] || ''));
    delete cur[inp.dataset.part];
    st.answers[inp.dataset.listenPart] = Object.keys(cur).length ? JSON.stringify(cur) : '';
    st.checked = false;
    if (!persistPortal()) toast('Antwort konnte nicht dauerhaft gespeichert werden.');
    row.querySelectorAll('input[type=radio]').forEach(i => (i.checked = false));
    row.classList.remove('is-correct', 'is-wrong');
    updateListeningProgress();
    koerbeOrdnen(opts, row);
    if (perTaste(e)) row.querySelector('input[type=radio]')?.focus({ preventScroll: true });
  });
  // Antippen einer Kategorie: Stapel geht weiter (nur mit Finger/Maus), Körbe sortieren neu
  let zeiger = 0;
  addEventListener('pointerdown', () => (zeiger = Date.now()), true);
  document.addEventListener('change', e => {
    const inp = e.target;
    if (!inp.matches?.('.cat-opt input[type=radio]')) return;
    const opts = inp.closest('.q-options');
    if (!opts) return;
    window.dajeHaptik?.('auswahl'); // UI12-14: Kategorie im Stapel, Korb (auch nach dem Ziehen), Liste
    if (opts.dataset.catModus === 'koerbe') return koerbeOrdnen(opts, inp.closest('.cat-row'));
    if (opts.dataset.catModus === 'stapel' && !opts.classList.contains('is-alle') && Date.now() - zeiger < 1500) {
      const row = inp.closest('.cat-row');
      setTimeout(() => row.classList.contains('is-jetzt') && stapelWeiter(opts, row), ruhig() ? 0 : 180);
    } else if (opts.dataset.catModus === 'stapel') stapelZeige(opts);
  });
  document.addEventListener('click', e => {
    const s = e.target.closest?.('[data-cat-schritt]');
    const ein = e.target.closest?.('[data-cat-einzeln]');
    if (!s && !ein) return;
    const opts = (s || ein).closest('.q-options');
    const rows = catRows(opts);
    if (ein) return stapelGehe(opts, rows[0]);
    const i = rows.findIndex(r => r.classList.contains('is-jetzt'));
    const ziel = rows[i + Number(s.dataset.catSchritt)];
    if (Number(s.dataset.catSchritt) > 0 && !ziel) return stapelGehe(opts, null);
    if (ziel) stapelGehe(opts, ziel);
    if (perTaste(e)) (ziel?.querySelector('input:checked') || ziel?.querySelector('input'))?.focus({ preventScroll: true });
  });
  // Ziehen in einen Korb (Maus überall am Wort, Finger am Griff ⠿)
  {
    let d = null;
    document.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      const row = e.target.closest('.cat-ist-koerbe .cat-row');
      if (!row || e.target.closest('.cat-opt') || row.hasAttribute('data-kept') || row.querySelector('input:disabled')) return;
      if (e.pointerType === 'touch' && !e.target.closest('.cat-grip')) return;
      d = { row, x: e.clientX, y: e.clientY, id: e.pointerId, on: false };
    });
    document.addEventListener(
      'pointermove',
      e => {
        if (!d || e.pointerId !== d.id) return;
        if (!d.on) {
          if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
          d.on = true;
          const r = d.row.getBoundingClientRect();
          d.dx = e.clientX - r.left;
          d.dy = e.clientY - r.top;
          d.ghost = d.row.cloneNode(true);
          d.ghost.classList.add('ix-ghost');
          d.ghost.querySelectorAll('input').forEach(i => i.removeAttribute('name'));
          Object.assign(d.ghost.style, { width: r.width + 'px', left: r.left + 'px', top: r.top + 'px' });
          document.body.append(d.ghost);
          d.row.classList.add('ix-dragging');
        }
        e.preventDefault();
        d.ghost.style.left = e.clientX - d.dx + 'px';
        d.ghost.style.top = e.clientY - d.dy + 'px';
        d.ghost.hidden = true;
        const under = document.elementFromPoint(e.clientX, e.clientY);
        d.ghost.hidden = false;
        d.korb = under?.closest('[data-cat-korb]');
        if (d.korb && !d.row.closest('.cat-koerbe')?.contains(d.korb)) d.korb = null;
        document.querySelectorAll('.cat-korb.is-over').forEach(k => k !== d.korb && k.classList.remove('is-over'));
        d.korb?.classList.add('is-over');
        if (e.clientY < 60) scrollBy(0, -14);
        else if (e.clientY > innerHeight - 60) scrollBy(0, 14);
      },
      { passive: false }
    );
    const ende = e => {
      if (!d || e.pointerId !== d.id) return;
      const was = d;
      d = null;
      if (!was.on) return;
      was.ghost.remove();
      was.row.classList.remove('ix-dragging');
      document.querySelectorAll('.cat-korb.is-over').forEach(k => k.classList.remove('is-over'));
      if (e.type !== 'pointercancel' && was.korb?.dataset.catKorb) {
        const inp = [...was.row.querySelectorAll('.cat-opt input')].find(i => i.value === was.korb.dataset.catKorb);
        if (inp && !inp.checked) inp.click();
      }
      // Klick, den der Browser nach dem Ziehen auslöst, nicht als Antippen werten
      const stop = ev => (ev.stopPropagation(), ev.preventDefault());
      addEventListener('click', stop, { capture: true, once: true });
      setTimeout(() => removeEventListener('click', stop, { capture: true }), 0);
    };
    document.addEventListener('pointerup', ende);
    document.addEventListener('pointercancel', ende);
  }

  /* ---------- Aufbau nach jedem Rendern und bei Größenänderung ---------- */
  let geplant = false;
  function aufbau() {
    geplant = false;
    const form = document.getElementById('listening-form');
    if (!form) return;
    const fs0 = form.querySelectorAll('fieldset.q');
    if (![...fs0].some(fs => fs.querySelector('.mt, .word-bank, .cat-row'))) return; // nichts zu tun (z. B. Lückentext)
    const o = oben() + 'px';
    if (document.documentElement.style.getPropertyValue('--ix-oben') !== o) document.documentElement.style.setProperty('--ix-oben', o);
    fs0.forEach(fs => {
      if (fs.querySelector('.mt')) mtLayout(fs);
      if (fs.querySelector('.word-bank')) wbLayout(fs);
      if (fs.querySelector('.cat-row')) catLayout(fs);
    });
  }
  const plane = () => {
    if (geplant) return;
    geplant = true;
    requestAnimationFrame(aufbau);
  };
  window.ixAufbau = aufbau;
  const start = () => {
    const main = document.getElementById('main') || document.body;
    // gleich nach dem Aufbau (Mikroaufgabe, vor dem Zeichnen): kein sichtbares Umspringen, kein Verrutschen beim ersten Antippen
    new MutationObserver(() => document.getElementById('listening-form') && aufbau()).observe(main, { childList: true, subtree: true });
    plane();
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', start);
  else start();
  addEventListener('resize', plane);
})();
