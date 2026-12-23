'use strict';
/* Build 11 · Layout der Übungsseite je Fenstergröße (UEBERGABE-OPUS.md, 7k-b11-layout).
 *
 * Größenklassen (CSS-Block „Build 11 · Layout“ am Ende von app.css):
 *   kompakt  < 700 px   iPhone hochkant: eine Spalte. Lesetext und Merkkasten bleiben über eine Kapsel erreichbar,
 *                       die ein Halbblatt von unten öffnet (Frage oben, Text unten: beides gleichzeitig im Blick).
 *                       Hören: mitlaufender Mini-Player, sobald der Player aus dem Bild gescrollt ist.
 *   mittel   700–1279   iPad hoch/quer, iPhone quer: Seitenleiste in der Übung aus; Text bzw. Video links mitlaufend,
 *                       Aufgaben rechts. Merkkasten ohne Text: unter 1000 px als Seitenblatt von rechts.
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
  let lessonId = null;
  let seen = { text: true, regel: true, media: true };
  let miniZu = false;
  const beobachtet = { text: null, regel: null, media: null };
  const io = new IntersectionObserver(entries => {
    for (const en of entries) {
      const k = en.target.dataset.exBeob;
      if (k) seen[k] = en.isIntersecting;
    }
    sync();
  });
  const el = (tag, attrs, html) => {
    const n = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v));
    if (html) n.innerHTML = html;
    return n;
  };
  const kapseln = () =>
    document.getElementById('ex-kapseln') ||
    document.body.appendChild(
      el('div', { id: 'ex-kapseln', class: 'ex-kapseln' },
        '<button type="button" class="ex-kapsel" data-ex-blatt="text" hidden><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 5h14M5 9.5h14M5 14h14M5 18.5h9"/></svg><span>Text ansehen</span></button>' +
          '<button type="button" class="ex-kapsel" data-ex-blatt="regel" hidden><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3z"/></svg><span>Merkkasten</span></button>')
    );
  /* Ein Blatt für Text und Merkkasten: kompakt von unten (Halbblatt), mittel von rechts (Seitenblatt). Nicht modal:
     Die Aufgabe darüber bzw. daneben bleibt bedienbar. Die Leseposition bleibt je Inhalt erhalten. */
  const blatt = () => {
    let b = document.getElementById('ex-blatt');
    if (b) return b;
    b = el('section', { id: 'ex-blatt', class: 'ex-blatt', role: 'region', 'aria-labelledby': 'ex-blatt-titel', hidden: '' },
      '<div class="ex-blatt-kopf"><h2 id="ex-blatt-titel" tabindex="-1"></h2><button type="button" class="ex-blatt-zu" data-ex-blatt-zu aria-label="Schließen"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="ex-blatt-inhalt" data-ex-inhalt="text"></div><div class="ex-blatt-inhalt" data-ex-inhalt="regel"></div>');
    document.body.appendChild(b);
    return b;
  };
  let opener = null;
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
      box.innerHTML = (t ? `<h3>${t.innerHTML}</h3>` : '') + `<div class="reading-body">${card?.querySelector('.reading-body')?.innerHTML || ''}</div>`;
    } else {
      const fold = document.querySelector('.lesson-page .rule-fold');
      const c = fold ? fold.cloneNode(true) : null;
      c?.querySelector('summary')?.remove();
      box.removeAttribute('lang');
      box.innerHTML = c ? `<p class="ex-blatt-thema">${fold.querySelector('summary b')?.innerHTML || ''}</p><div class="rule-card ex-regel">${c.innerHTML}</div>` : '';
    }
  }
  function oeffnen(art, von) {
    const b = blatt();
    fuellen(art);
    b.dataset.art = art;
    b.classList.toggle('is-seite', !EX_KOMPAKT.matches);
    b.querySelectorAll('[data-ex-inhalt]').forEach(x => (x.hidden = x.dataset.exInhalt !== art));
    b.querySelector('#ex-blatt-titel').textContent = art === 'text' ? 'Text' : 'Merkkasten';
    // Halbblatt: die Aufgabe, an der man gerade ist, nach oben holen, damit sie über dem Blatt sichtbar bleibt.
    if (EX_KOMPAKT.matches) {
      const qs = [...document.querySelectorAll('#listening-form fieldset.q')].filter(f => f.getClientRects().length);
      const cur = qs.find(f => f.getBoundingClientRect().bottom > 80) || null;
      const top = cur?.getBoundingClientRect().top;
      if (cur && (top > innerHeight * 0.3 || top < 0)) window.scrollBy({ top: top - 16, behavior: 'auto' });
    }
    b.hidden = false;
    document.body.classList.add('ex-blatt-offen');
    document.body.classList.toggle('ex-blatt-unten', EX_KOMPAKT.matches);
    opener = von || null;
    b.querySelector('#ex-blatt-titel').focus({ preventScroll: true });
    sync();
  }
  function schliessen(fokus = true) {
    const b = document.getElementById('ex-blatt');
    if (!b || b.hidden) return;
    b.hidden = true;
    document.body.classList.remove('ex-blatt-offen', 'ex-blatt-unten');
    sync();
    if (fokus) (opener && opener.isConnected && !opener.hidden ? opener : document.querySelector('#listening-form fieldset.q.is-current, #listening-form fieldset.q'))?.focus?.({ preventScroll: true });
  }
  document.addEventListener('click', e => {
    const k = e.target.closest?.('[data-ex-blatt]');
    if (k) {
      const b = document.getElementById('ex-blatt');
      if (b && !b.hidden && b.dataset.art === k.dataset.exBlatt) return schliessen();
      return oeffnen(k.dataset.exBlatt, k);
    }
    if (e.target.closest?.('[data-ex-blatt-zu]')) schliessen();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.body.classList.contains('ex-blatt-offen') && !document.querySelector('dialog[open]')) schliessen();
  });

  /* Mini-Player (Hören): Video klein oben rechts angedockt bzw. Audio-Leiste mit Pause, ±5 s und Zeit. Erscheint nur,
     wenn der Player schon gestartet wurde und aus dem Bild gescrollt ist. Das Video wird dabei nicht neu geladen
     (nur seine Lage ändert sich). */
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
    if (!au || !m) return;
    m.classList.toggle('is-paused', au.paused);
    m.querySelector('.ex-mini-play').setAttribute('aria-label', au.paused ? 'Abspielen' : 'Pause');
    m.querySelector('.ex-mini-zeit').textContent = `${zeit(au.currentTime)} / ${zeit(au.duration)}`;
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
      if (t === 'play' || t === 'pause') sync();
    }, true)
  );

  /* Platz unten: Kapseln liegen über der Korrigieren-Leiste bzw. der Fokus-Navigation, nie darauf. */
  function unten() {
    let b = 0;
    for (const n of document.querySelectorAll('#listening-form .checkbar:not([hidden]), #listening-form .focus-nav')) {
      if (!n.getClientRects().length) continue;
      const r = n.getBoundingClientRect();
      if (r.top < innerHeight && r.bottom > innerHeight - 160) b = Math.max(b, innerHeight - r.top);
    }
    return b;
  }
  /* Oberkante für mitlaufende Spalten: unter einer stehenbleibenden Kopfzeile (AL-17: früher 24 px darunter). */
  function oben() {
    const t = document.querySelector('.topbar');
    let top = 0;
    if (t && t.getClientRects().length && /sticky|fixed/.test(getComputedStyle(t).position)) top = Math.max(0, Math.round(t.getBoundingClientRect().bottom));
    document.documentElement.style.setProperty('--ex-top', top + 12 + 'px');
  }

  function sync() {
    const page = document.querySelector('#main > .lesson-page');
    const on = !!page && document.body.classList.contains('in-uebung');
    const x = on && typeof currentLesson === 'function' ? currentLesson() : null;
    const id = x ? x.id : null;
    if (id !== lessonId) {
      lessonId = id;
      seen = { text: true, regel: true, media: true };
      miniZu = false;
      schliessen(false);
    }
    // Beobachten; nach einem Neuaufbau der Seite (Prüfen, Fokus-Modus) die neuen Knoten.
    for (const [sel, k] of [['.reading-card', 'text'], ['.rule-fold', 'regel'], ['.media-box', 'media']]) {
      const n = page?.querySelector(sel) || null;
      if (n === beobachtet[k]) continue;
      if (beobachtet[k]) io.unobserve(beobachtet[k]);
      beobachtet[k] = n;
      seen[k] = true;
      if (n) {
        n.dataset.exBeob = k;
        io.observe(n);
      }
    }
    const k = kapseln();
    const blattOffen = document.body.classList.contains('ex-blatt-offen');
    const art = document.getElementById('ex-blatt')?.dataset.art;
    const lay = page?.querySelector('.listening-layout');
    // Text-Kapsel: nur kompakt und nur, wenn der Text nicht ohnehin zu sehen ist.
    const hatText = !!page?.querySelector('.reading-card');
    const hatRegel = !!page?.querySelector('.rule-fold');
    const regelImFluss = hatRegel && getComputedStyle(page.querySelector('.rule-fold')).display !== 'none';
    const textK = on && EX_KOMPAKT.matches && hatText && (!seen.text || (blattOffen && art === 'text'));
    const regelK = on && hatRegel && (EX_KOMPAKT.matches ? !seen.regel || (blattOffen && art === 'regel') : EX_SEITENBLATT.matches && lay?.classList.contains('lay-regel') && (!regelImFluss || !seen.regel));
    k.querySelector('[data-ex-blatt="text"]').hidden = !textK;
    k.querySelector('[data-ex-blatt="regel"]').hidden = !regelK;
    k.querySelectorAll('[data-ex-blatt]').forEach(b => b.setAttribute('aria-expanded', String(blattOffen && b.dataset.exBlatt === art)));
    k.classList.toggle('is-oben', !!blattOffen);
    // Offenes Halbblatt (kompakt): Kapsel ausblenden, sie würde Antworten verdecken; das Blatt hat ×.
    k.hidden = !(textK || regelK) || (blattOffen && EX_KOMPAKT.matches);
    // Blatt passt nicht mehr zur Fenstergröße (Drehen): schließen.
    if (blattOffen && ((art === 'text' && !EX_KOMPAKT.matches) || (art === 'regel' && !EX_KOMPAKT.matches && !EX_SEITENBLATT.matches))) schliessen(false);
    else if (blattOffen) document.getElementById('ex-blatt').classList.toggle('is-seite', !EX_KOMPAKT.matches);
    // Mini-Player
    const box = page?.querySelector('.media-box');
    const frame = page?.querySelector('#youtube-container');
    const au = page?.querySelector('#listening-audio');
    const video = !!frame?.querySelector('iframe');
    const audio = !!au && (!au.paused || au.currentTime > 0);
    // Nur, wenn der Player nicht ohnehin mitläuft (ab 700 px steht er links in der mitlaufenden Spalte).
    const mini = on && !!box && !seen.media && !miniZu;
    const vMini = mini && video;
    if (frame) {
      if (vMini && !frame.classList.contains('ex-mini-video')) box.style.minHeight = box.offsetHeight + 'px';
      frame.classList.toggle('ex-mini-video', vMini);
      if (!vMini) box.style.minHeight = '';
    }
    miniVideoZu().hidden = !vMini;
    const aMini = mini && audio;
    miniAudio().hidden = !aMini;
    if (aMini) miniAudioStand();
    document.body.classList.toggle('ex-mini-an', vMini || aMini);
    const u = unten();
    document.documentElement.style.setProperty('--ex-unten', u + 'px');
  }
  let raf = 0;
  const bald = () => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      oben();
      sync();
    });
  };
  addEventListener('scroll', bald, { passive: true });
  addEventListener('resize', bald);
  EX_KOMPAKT.addEventListener?.('change', bald);
  const start = () => {
    const main = document.getElementById('main');
    if (main) new MutationObserver(bald).observe(main, { childList: true, subtree: true });
    bald();
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', start);
  else start();
}
