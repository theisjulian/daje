/*
 * Anmeldepflicht: Die Inhalte von daje sind nur für angemeldete Nutzerinnen und Nutzer.
 * Ohne Konto erreichbar bleiben:
 *  - Klassensitzung über den Klassenlink (?klasse=…) mit genau den freigegebenen Übungen, ohne Registrierung,
 *  - Aufgabenlinks einer Lehrkraft (#aufgaben=…),
 *  - eine kleine Probierstrecke (drei Übungen), Quellen und Impressum.
 * Hinweis: Die Sperre wirkt in der Oberfläche. Die Übungsdateien selbst werden weiterhin statisch ausgeliefert;
 * echter Schutz verlangt, die Inhalte aus der Datenbank zu laden (siehe UEBERGABE-OPUS.md, 6z).
 * Wird als letztes Skript geladen und umschließt render() und openListening().
 */
(function () {
  /* Gastmodus (Entscheidung der Inhaberin, Runde 10, App-Store-Richtlinie 5.1.1(v)): Alle Lerninhalte sind ohne Konto nutzbar,
     der Lernstand bleibt auf dem Gerät. Ein Konto dient nur der Synchronisierung und den Klassensitzungen der Lehrkräfte.
     Die Willkommensseite bleibt im Code, wird aber nicht mehr als Sperre gezeigt. */
  const GASTMODUS = true;
  const SAMPLES = ['g-ecco1-articolo-indeterminativo-l2', 'g-daje-202-005', 'eigen-roma-monumenti-e-luoghi-fa-4c9x'];
  const GUEST_VIEWS = new Set(['klasse', 'aufgabe', 'quellen']);
  // Eine gespeicherte Supabase-Sitzung zählt sofort als angemeldet (kein Aufblitzen der Willkommensseite beim Laden).
  const storedSession = () => {
    try {
      return Object.keys(localStorage).some(k => (k === 'daje-auth-v1' || /^sb-[a-z0-9]+-auth-token$/.test(k)) && localStorage.getItem(k));
    } catch {
      return false;
    }
  };
  const signedIn = () => !!(window.DAJE_E2E || (typeof ACC !== 'undefined' && ACC.user) || storedSession());
  const assignedIds = () => {
    const ids = new Set(SAMPLES);
    if (typeof klCur !== 'undefined' && klCur) (klCur.items || []).forEach(k => ids.add(String(k).slice(2)));
    if (typeof hwCurrent !== 'undefined' && hwCurrent)
      (hwCurrent.i || []).forEach(r => {
        const x = typeof hwResolve === 'function' ? hwResolve(r) : null;
        if (x?.x?.id) ids.add(x.x.id);
      });
    return ids;
  };
  const guestAllowed = () => {
    if (GASTMODUS || signedIn()) return true;
    if (GUEST_VIEWS.has(view)) return true;
    if (view === 'hoeruebung' && assignedIds().has(openedListening)) return true;
    // Wortschatz-Runde aus einer Klassensitzung oder einem Aufgabenlink
    if (session && ((typeof klCur !== 'undefined' && klCur) || (typeof hwCurrent !== 'undefined' && hwCurrent))) return true;
    return false;
  };
  window.dajeSignedIn = () => GASTMODUS || signedIn(); // „darf Inhalte nutzen“ (im Gastmodus immer)
  window.dajeAngemeldet = signedIn;

  const KIND = { grammar: ['Grammatik', 'grammatik'], listening: ['Hörverstehen', 'hoeren'] };
  function sampleCard(id, i) {
    const x = findTask(id);
    if (!x) return '';
    const [kind, ic] = KIND[x.kind] || KIND.listening;
    return `<button class="gate-sample" data-lesson="${esc(id)}" style="--i:${i}"><span class="gate-sample-ico" aria-hidden="true">${icon(ic)}</span><span class="gate-sample-txt"><span class="gate-kind">${kind} · ${esc(x.level)}${x.estimatedMinutes ? ` · ${Number(x.estimatedMinutes)} Min.` : ''}</span><b lang="it">${esc(x.title)}</b><small>${esc(x.grammar?.topicTitle || x.description || '')}</small></span><span class="gate-go" aria-hidden="true">›</span></button>`;
  }

  // Vorschau aus echten Inhalten (erste Lücke der ersten Probeübung, Titel der Hörübung); nur Dekoration.
  function stageHTML() {
    const g = findTask(SAMPLES[0]);
    const q = g?.questions?.[0];
    const line = (q?.text || '').split('\n')[0];
    const gap = q?.gaps?.[0];
    const m = line.match(/^(.*?)\[\[(\w+)\]\](.*)$/);
    const demoGap =
      m && gap?.options
        ? `<div class="gd gd-gap"><span class="gd-k">${icon('grammatik')}Grammatik · ${esc(g.level)}</span><p lang="it">${esc(m[1])}<span class="gd-slot">${esc(gap.answer)}</span>${esc(m[3])}</p><span class="gd-opts">${gap.options.map(o => `<i${o === gap.answer ? ' class="on"' : ''}>${esc(o)}</i>`).join('')}</span></div>`
        : '';
    const h = findTask(SAMPLES[2]);
    const demoAudio = h
      ? `<div class="gd gd-audio"><span class="gd-play">${'<svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>'}</span><span class="gd-at"><span class="gd-k">Hörverstehen · ${esc(h.level)}</span><b lang="it">${esc(h.title)}</b><span class="gd-wave">${'<i></i>'.repeat(22)}</span></span></div>`
      : '';
    const demoVerb = `<div class="gd gd-verb"><span class="gd-k">${icon('verben')}Verben</span><b lang="it">essere</b><span class="gd-conj" lang="it"><i>io <em>sono</em></i><i>tu <em>sei</em></i><i>lei <em>è</em></i></span></div>`;
    return `<div class="gate-stage" aria-hidden="true"><div class="gate-sun"></div><img class="gate-icon" src="assets/daje-icon.svg" alt="" width="132" height="132">${demoGap}${demoVerb}${demoAudio}</div>`;
  }

  const FEATS = [['grammatik', 'Grammatik'], ['vokabeln', 'Wortschatz'], ['verben', 'Verben'], ['hoeren', 'Hörverstehen'], ['cils', 'CILS-Prüfungstraining']];

  let gateShown = false;
  function gatePage() {
    const first = !gateShown;
    gateShown = true;
    view = 'gate';
    session = null;
    document.documentElement.classList.add('is-gated');
    $('breadcrumb').textContent = 'Willkommen';
    $('main').innerHTML = `<div class="page gate${first ? ' gate-anim' : ''}">
      <section class="gate-hero">
        <div class="gate-copy">
          <div class="eyebrow">Italienisch lernen und unterrichten</div>
          <h1>Willkommen bei <span class="gate-word">daje</span>.</h1>
          <p class="gate-lead">Geordnet nach Lernjahr und Lehrplan. Mit kostenlosem Konto auf allen Geräten.</p>
          <ul class="gate-feats" aria-label="Inhalte">${FEATS.map(([i, t]) => `<li>${icon(i)}${t}</li>`).join('')}</ul>
          <div class="gate-act"><button class="button primary large" data-gate="register">Konto erstellen</button><button class="button secondary large" data-gate="login">Anmelden</button></div>
        </div>
        ${stageHTML()}
      </section>
      <section class="gate-try">
        <div class="gate-sec-head"><h2>Erst mal ausprobieren</h2><p class="muted">Drei Übungen, ohne Konto.</p></div>
        <div class="gate-samples">${SAMPLES.map(sampleCard).join('')}</div>
      </section>
      <section class="gate-card glass">
        <span class="gate-card-ico" aria-hidden="true">${icon('klassen')}</span>
        <div class="gate-card-txt"><h2>Mit der Klasse dabei?</h2>
        <p class="muted">Code oder Link von deiner Lehrkraft? Dafür brauchst du kein Konto.</p></div>
        <form class="gate-code" id="gate-code" novalidate><label class="field">Klassencode<input id="gate-code-in" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="z. B. ab3k9x" maxlength="40"></label><button class="button primary" type="submit">Beitreten</button></form>
        <p class="small" id="gate-msg" role="status"></p>
      </section>
    </div>`;
  }

  const baseRender = render;
  render = function () {
    if (view === 'gate') {
      if (!GASTMODUS && !signedIn()) return gatePage();
      view = 'start';
    }
    if (!guestAllowed()) {
      // Ohne Konto in einer Klassensitzung: zurück zur Aufgabenliste statt zur Willkommensseite
      if (typeof klCur !== 'undefined' && klCur) {
        view = 'klasse';
        return klPage();
      }
      return gatePage();
    }
    document.documentElement.classList.toggle('is-gated', !GASTMODUS && !signedIn());
    return baseRender.apply(this, arguments);
  };
  const baseOpen = openListening;
  openListening = function (id) {
    if (!GASTMODUS && !signedIn() && !assignedIds().has(id)) {
      gatePage();
      return toast('Diese Übung gibt es mit einem kostenlosen Konto.');
    }
    document.documentElement.classList.toggle('is-gated', !GASTMODUS && !signedIn());
    return baseOpen.apply(this, arguments);
  };

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-gate]');
    if (!b) return;
    if (typeof accMode !== 'undefined') accMode = b.dataset.gate === 'register' ? 'register' : 'login';
    showTheisAccountSb();
  });
  document.addEventListener('submit', e => {
    if (e.target.id !== 'gate-code') return;
    e.preventDefault();
    const raw = $('gate-code-in').value.trim();
    const code = (raw.match(/[?&]klasse=([a-z0-9]+)/i) || [, raw])[1].toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!code) return ($('gate-msg').textContent = 'Bitte den Code deiner Lehrkraft eingeben.');
    document.documentElement.classList.remove('is-gated');
    klOpen(code);
  });

  // An- und Abmelden: Seite passend neu aufbauen
  const refresh = () =>
    setTimeout(() => {
      if (view === 'gate' && signedIn()) nav('start');
      else if (!guestAllowed()) render();
    }, 0);
  // Build 13: Die Konto-Bibliothek kommt erst bei Bedarf (konto.js); An- und Abmelden meldet konto.js als Ereignis.
  document.addEventListener('daje-konto', refresh);
  addEventListener('DOMContentLoaded', () => {
    if (!guestAllowed()) render();
  });
})();
