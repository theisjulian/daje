'use strict';
/*
 * Rahmen der App: Navigation mit Symbolen, Umschalter Lernende/Lehrkräfte,
 * kompakte Kopfzeile, Tab-Leiste und „Mehr“-Blatt auf dem Handy.
 */

/* Hover-Bereinigung auf Touch-Geräten (R10-07): seit Build 13 in hover.js, das vor dem ersten Bildaufbau läuft. */

/* Build 13 (UI13-08): Skripte, die nur manche brauchen (Konto-Bibliothek), erst bei Bedarf laden. Jedes Skript nur einmal;
   ein fehlgeschlagener Versuch darf wiederholt werden. In index.html stehen sie als <script type="text/x-daje-bei-bedarf">:
   Der Browser lädt sie dort nicht, der Service Worker (sw.js) nimmt sie aber in die Offline-Fassung auf, und die iOS-App
   hat sie ohnehin im Paket. */
const dajeSkriptLaeuft = new Map();
function dajeSkript(src) {
  if (!dajeSkriptLaeuft.has(src))
    dajeSkriptLaeuft.set(
      src,
      new Promise((ok, fail) => {
        const s = document.createElement('script');
        s.src = src;
        s.dataset.lib = src;
        s.onload = () => ok(src);
        s.onerror = () => {
          dajeSkriptLaeuft.delete(src);
          s.remove();
          fail(new Error('Laden fehlgeschlagen: ' + src));
        };
        document.head.append(s);
      })
    );
  return dajeSkriptLaeuft.get(src);
}

const ICONS = {
  start: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/>',
  hoeren:
    '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4.5" height="6.5" rx="1.6"/><rect x="16.5" y="14" width="4.5" height="6.5" rx="1.6"/>',
  vokabeln:
    '<rect x="4" y="3.5" width="16" height="17" rx="2.6"/><path d="M8 8.5h8M8 12.5h8M8 16.5h4.5"/>',
  sammlung: '<path d="M6.5 3.5h11a1 1 0 0 1 1 1V21l-6.5-4.2L5.5 21V4.5a1 1 0 0 1 1-1Z"/>',
  verlauf: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  fortschritt: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
  verben: '<path d="M5 6h14M5 12h14M5 18h9"/>',
  grammatik: '<path d="M3.5 19 8.5 5h1.5l5 14"/><path d="M5.6 13.5h7.3"/><path d="M17 8.5h4M19 6.5v4"/>',
  wuerfeln: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="9" cy="9" r="1.1" fill="currentColor"/><circle cx="15" cy="15" r="1.1" fill="currentColor"/><circle cx="15" cy="9" r="1.1" fill="currentColor"/><circle cx="9" cy="15" r="1.1" fill="currentColor"/>',
  zahlen: '<path d="M9.5 4 7.5 20M16.5 4l-2 16M4.5 9h15M3.5 15h15"/>',
  hilfe:
    '<path d="M9 18h6M10 21h4"/><path d="M12 3.5a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2h5c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3.5Z"/>',
  mehr: '<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>',
  look: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17" fill="currentColor"/>',
  share: '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 12v7.5h14V12"/>',
  profile: '<circle cx="12" cy="8.5" r="3.6"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/>',
  account:
    '<rect x="4" y="10" width="16" height="10.5" rx="2.4"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10"/>',
  quellen: '<path d="M7 4h8l4 4v12.5H7z"/><path d="M15 4v4h4"/>',
  redaktion: '<path d="M4 20l1-4.5L16.5 4a2 2 0 0 1 3 3L8 18.5z"/>',
  klassen: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19.5c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="17" cy="9.5" r="2.5"/><path d="M15.8 14.6c2.4.1 4.1 1.7 4.7 4.4"/>',
  mappe: '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
  cils: '<circle cx="12" cy="9" r="5.5"/><path d="m9 13.7-1.5 6.8L12 18l4.5 2.5-1.5-6.8"/><path d="m10 9 1.4 1.4L14.3 7.6"/>',
  ki: '<path d="M12 3.5 13.8 9 19.5 10.5 13.8 12 12 17.5 10.2 12 4.5 10.5 10.2 9z"/><path d="M18.5 16.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
  druck: '<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="8" rx="2"/><path d="M7 14.5h10v6H7z"/>',
  qr: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2"/>',
  einstellungen: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'
};
// Markenzeichen in der Kopfzeile: das App-Icon (Ohr) unverändert, klein neben dem Namen.
ICONS.pruefung = ICONS.cils;
// Kleine Symbole in Schaltflächen (Klassensitzung): gleiche Linienführung wie die Navigation.
Object.assign(ICONS, {
  pause: '<path d="M9 5.5v13M15 5.5v13"/>',
  play: '<path d="M8 5.5v13l10-6.5z"/>',
  nachricht: '<path d="M5.5 4.5h13a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4.5 3.5v-3.5H5.5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z"/>',
  timer: '<circle cx="12" cy="13.5" r="7"/><path d="M12 10v3.5l2.3 1.6M10 3h4M12 3v3.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  stift: ICONS.redaktion,
  beamer: '<rect x="3" y="4" width="18" height="12" rx="1.8"/><path d="M12 16v4M8.5 20.5h7"/>',
  suche: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>'
});
// Eigene Fassung ohne Schattenfilter: Safari rastert SVG-Filter in einfacher Auflösung, das Zeichen wäre auf iPhone und iPad unscharf.
const DAJE_MARK = '<img class="daje-mark" src="assets/daje-zeichen.svg" alt="" width="30" height="30">';
const icon = name =>
  `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

const PRIMARY_NAV = [
  ['start', 'Mein Lernbereich'],
  ['grammatik', 'Grammatik'],
  ['vokabeln', 'Wortschatz'],
  ['hoeren', 'Hörverstehen'],
  ['pruefung', 'Prüfungstraining'],
  ['sammlung', 'Merkliste']
];
// Handy: vier Bereiche unten, die Merkliste wandert ins „Mehr“-Blatt.
const TAB_NAV = PRIMARY_NAV.filter(([r]) => r !== 'sammlung' && r !== 'pruefung');
const SECONDARY_NAV = [
  ['fortschritt', 'Mein Fortschritt'],
  ['hilfe', 'Hilfe und Quellen'],
  ['redaktion', 'Eigene Übungen']
];
const NAV_GROUP = {
  lernen: 'vokabeln',
  wortschatz: 'vokabeln',
  verben: 'grammatik',
  zahlen: 'grammatik',
  wuerfeln: 'grammatik',
  klassen: 'start',
  cils: 'pruefung',
  sitzung: 'start',
  klasse: 'start',
  hoeruebung: 'hoeren',
  verlauf: 'sammlung'
};
const MORE_ROUTES = ['pruefung', 'fortschritt', 'hilfe', 'quellen', 'redaktion', 'sammlung', 'verlauf'];

const navButton = ([route, label]) =>
  `<button data-nav="${route}">${icon(route)}<span class="nav-label">${label}</span></button>`;

function markNav(route) {
  const current = NAV_GROUP[route] || route;
  document.querySelectorAll('.nav-list [data-nav],.tabbar [data-nav]').forEach(b => {
    if (b.dataset.nav === current) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  document.querySelectorAll('[data-su-open].top-btn').forEach(b => (route === 'suche' ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  const more = document.querySelector('.tabbar [data-sheet="more"]');
  if (more) {
    if (MORE_ROUTES.includes(current)) more.setAttribute('aria-current', 'page');
    else more.removeAttribute('aria-current');
  }
}

function refreshAudience() {
  applyAudienceLabels();
  if (view === 'hoeruebung') renderListening();
  else if (session) renderSession();
  else render();
  if (view === 'hoeruebung' || view === 'start' || view === 'hoeren' || view === 'vokabeln')
    window.scrollTo({ top: 0, behavior: 'instant' });
}

function iconButton(el, name, label) {
  el.classList.add('top-btn');
  el.setAttribute('aria-label', label);
  el.title = label;
  el.innerHTML = `${icon(name)}<span class="btn-text">${label}</span>`;
}

function setupShell() {
  // Seitenleiste: Navigation mit Symbolen
  document.querySelector('.wordmark')?.remove();
  const appname = document.querySelector('.appname');
  appname.innerHTML =
    '<a href="#start" data-nav="start">' + DAJE_MARK + 'daje</a><small>Sprachen lernen</small>';
  document.querySelector('.nav-list').innerHTML =
    PRIMARY_NAV.map(navButton).join('') +
    '<hr class="nav-sep">' +
    SECONDARY_NAV.map(navButton).join('');
  const bottom = document.querySelector('.sidebar-bottom');
  bottom.innerHTML =
    '<div class="privacy-note">Dein Lernstand bleibt auf diesem Gerät.</div>' +
    `<span class="legal-links"><a href="${LEGAL.impressum}" target="_blank" rel="noopener">Impressum</a><button class="quiet" data-legal="recht-datenschutz">Datenschutz</button><button class="quiet" data-nav="quellen">Quellen</button></span>` +
    '<a class="brandmark" href="https://theisapps.de" target="_blank" rel="noopener" aria-label="© 2026 theisapps · theisapps.de"><span>© 2026</span><span id="brand-logo"></span></a>';

  // Kopfzeile: Logo (Handy), Titel, Aktionen. Der Umschalter steht nur bei bestätigten Lehrkräften oben (Klasse kann-lehren),
  // für alle anderen in den Einstellungen: Lernende brauchen ihn nicht, und er führt zu Lösungen.
  const top = document.querySelector('.topbar');
  const actions = top.querySelector('.top-actions');
  const crumb = $('breadcrumb');
  const brand = document.createElement('a');
  brand.className = 'top-brand';
  brand.href = '#start';
  brand.dataset.nav = 'start';
  brand.innerHTML = DAJE_MARK + 'daje';
  brand.setAttribute('aria-label', 'daje · Start');
  const sw = document.createElement('div');
  sw.className = 'audience-switch';
  sw.setAttribute('role', 'group');
  sw.setAttribute('aria-label', 'Ansicht wählen');
  sw.innerHTML =
    `<button data-audience="learn" aria-pressed="true">${icon('profile')}<span>Lernende</span></button><button data-audience="teach" aria-pressed="false">${icon('klassen')}<span>Lehrkräfte</span></button>`;
  top.prepend(brand);
  crumb.after(sw);
  // Suche: am Computer bei den Aktionen oben rechts, auf iPhone/iPad neben dem Umschalter (dort ohne Aktionsleiste)
  const searchM = document.createElement('button');
  searchM.type = 'button';
  searchM.className = 'top-search-m';
  searchM.dataset.suOpen = '';
  iconButton(searchM, 'suche', 'Suchen');
  sw.after(searchM);
  const setM = document.createElement('button');
  setM.type = 'button';
  setM.className = 'top-search-m top-set-m';
  setM.dataset.settingsOpen = '';
  iconButton(setM, 'einstellungen', 'Einstellungen');
  searchM.after(setM);
  const search = document.createElement('button');
  search.type = 'button';
  search.dataset.suOpen = '';
  iconButton(search, 'suche', 'Suchen');

  iconButton($('look-open'), 'look', 'Darstellung');
  iconButton($('share'), 'share', 'Teilen');
  const profile = $('profile-open');
  if (profile) iconButton(profile, 'profile', 'Lernprofil');
  [search, profile, $('share'), $('look-open')].filter(Boolean).forEach(b => actions.append(b));
  // Beamer-Ansicht (nur Lehrkräfte, ab Tablet-Breite; per CSS ein- und ausgeblendet)
  const beam = document.createElement('button');
  beam.id = 'beamer-open';
  beam.type = 'button';
  iconButton(beam, 'beamer', 'Beamer-Ansicht');
  actions.prepend(beam);

  // Fußzeile: Redaktion nur hier
  const foot = document.querySelector('.foot');
  foot.innerHTML =
    '<a class="brandmark" href="https://theisapps.de" target="_blank" rel="noopener" aria-label="© 2026 theisapps · theisapps.de"><span>© 2026</span><span id="brand-logo-m"></span></a><span class="foot-links"><a href="' + LEGAL.impressum + '" target="_blank" rel="noopener">Impressum</a><button class="quiet" data-legal="recht-datenschutz">Datenschutz</button><button class="quiet" data-nav="quellen">Quellen</button></span>';

  // Handy: Tab-Leiste und „Mehr“-Blatt
  const tabs = document.createElement('nav');
  tabs.className = 'tabbar';
  tabs.setAttribute('aria-label', 'Schnellzugriff');
  tabs.innerHTML =
    TAB_NAV.map(
      ([r, l]) => `<button data-nav="${r}">${icon(r)}<span class="nav-label">${l}</span></button>`
    ).join('') + `<button data-sheet="more">${icon('mehr')}<span>Mehr</span></button>`;
  document.body.append(tabs);

  const sheet = document.createElement('dialog');
  sheet.id = 'more-sheet';
  sheet.className = 'sheet';
  sheet.setAttribute('aria-label', 'Weitere Bereiche');
  sheet.innerHTML = `<div class="sheet-grip" aria-hidden="true"></div>
    <div class="sheet-head"><h2>Mehr</h2><button type="button" class="dlg-x" data-close="more-sheet" aria-label="Schließen"></button></div>
    <div class="sheet-grid">${navButton(['pruefung', 'Prüfungs&shy;training'])}${navButton(['sammlung', 'Merkliste'])}${SECONDARY_NAV.map(navButton).join('')}<button data-nav="verlauf">${icon('verlauf')}<span class="nav-label">Verlauf</span></button><button data-nav="quellen">${icon('quellen')}<span class="nav-label">Rechtliches</span></button></div>
    <div class="sheet-grid actions">
      <button data-sheet-click="look-open">${icon('look')}<span>Darstellung</span></button>
      <button data-acc-open>${icon('account')}<span>Konto und Lernprofil</span></button>
      <button data-sheet-click="share">${icon('share')}<span>Teilen</span></button>
    </div>
    <label class="field sheet-lang">Sprache der Oberfläche<select id="ui-language-m"></select></label>`;
  document.body.append(sheet);

  document.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.sheet === 'more') {
      sheet.showModal();
      return;
    }
    if (b.dataset.sheetClick) {
      sheet.close();
      (b.dataset.sheetClick === 'share' ? $('share') : $(b.dataset.sheetClick))?.click();
      return;
    }
    if (b.dataset.nav && sheet.open) sheet.close();
  });
  sheet.addEventListener('click', e => {
    if (e.target === sheet) sheet.close();
  });
  document.addEventListener('keydown', e => {
    const card = e.target.closest?.('.flashcard[data-action="flip"]');
    if (card && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      card.click();
    }
  });
  applyAudienceLabels();
}

/* Sprachauswahl der Oberfläche auch im „Mehr“-Blatt anbieten (nach setupI18n aufrufen). */
function mirrorLanguageSelect() {
  const src = $('ui-language'),
    dst = $('ui-language-m');
  if (!dst) return;
  if (!src) {
    dst.closest('label').hidden = true;
    return;
  }
  dst.innerHTML = src.innerHTML;
  dst.value = src.value;
  dst.addEventListener('change', () => {
    src.value = dst.value;
    src.dispatchEvent(new Event('change', { bubbles: true }));
  });
  src.addEventListener('change', () => (dst.value = src.value));
}

/* Barrierefreiheit: Rückmeldungen zu Antworten („Richtig“, „Lösung: …“, Ergebnis) entstehen beim
   Neuzeichnen als neue Elemente. Neu eingefügte Live-Regionen lesen Screenreader (v. a. VoiceOver
   auf iPad/iPhone) oft nicht vor; deshalb wird ihr Text in eine dauerhafte, unsichtbare Region kopiert. */
(() => {
  // .erg: einheitliche Ergebnisse (Verben, Zahlen, Wortschatz-Runde): Medaille (aria-label „x von y richtig“) und Lob
  const SEL = '.feedback[role="status"], .match-feedback, div.vb-fb, .vb-score, .result-banner, .erg';
  let live, timer;
  const say = () => {
    const found = [...document.querySelectorAll(SEL)].filter(el => el.isConnected && el.__srNew);
    found.forEach(el => delete el.__srNew);
    const text = found
      .map(el =>
        (el.matches('.result-banner') ? [...el.querySelectorAll('.result-score, h2')] : el.matches('.erg') ? [...el.querySelectorAll('.erg-medal, h1, h2')] : [el])
          .map(x => (x.matches('.erg-medal') && x.getAttribute('aria-label')) || x.innerText || x.textContent)
          .join(' ')
      )
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!text) return;
    live.textContent = '';
    setTimeout(() => (live.textContent = text), 50);
  };
  addEventListener('DOMContentLoaded', () => {
    live = document.createElement('div');
    live.id = 'sr-live';
    live.className = 'sr-only';
    live.setAttribute('aria-live', 'polite');
    document.body.append(live);
    new MutationObserver(list => {
      let hit = false;
      for (const m of list)
        for (const n of m.addedNodes) {
          if (n.nodeType !== 1) continue;
          const els = n.matches(SEL) ? [n] : n.querySelectorAll(SEL);
          for (const el of els) (el.__srNew = true), (hit = true);
        }
      if (hit) {
        clearTimeout(timer);
        timer = setTimeout(say, 120); // nach Übersetzung der Oberfläche vorlesen
      }
    }).observe(document.body, { childList: true, subtree: true });
  });
})();

/* ===== Geräte: Leiste beim Lesen einklappen, Tastenkürzel, Beamer-Ansicht (22.12.2026) ===== */

/* Handy und schmales iPad (Tab-Leiste sichtbar): beim Herunterscrollen weicht die Tab-Leiste nach unten aus
   (wie die Leisten in iOS), beim Hochscrollen oder am Seitenende kommt sie zurück. Die Korrekturleiste rückt
   dann an den unteren Rand, in Daumenreichweite. Nur eine Klasse am body, keine gespeicherten Daten. */
(() => {
  let lastY = 0,
    acc = 0,
    ticking = false;
  const mq = matchMedia('(max-width: 860px)');
  const set = on => document.body && document.body.classList.toggle('tb-min', on);
  const step = () => {
    ticking = false;
    const y = Math.max(0, scrollY);
    const dy = y - lastY;
    lastY = y;
    if (!mq.matches) return set(false);
    const nearEnd = innerHeight + y >= document.documentElement.scrollHeight - 48;
    if (y < 80 || nearEnd) return (acc = 0), set(false);
    acc = Math.sign(dy) === Math.sign(acc) ? acc + dy : dy;
    if (acc > 24) set(true);
    else if (acc < -24) set(false);
  };
  addEventListener('scroll', () => {
    if (!ticking) (ticking = true), requestAnimationFrame(step);
  }, { passive: true });
  // Neue Ansicht: Leiste wieder zeigen.
  addEventListener('DOMContentLoaded', () => {
    const main = document.getElementById('main');
    // Build 13 (UI13-08): erst die Klasse prüfen; scrollY erzwingt sonst nach jedem Neuzeichnen ein Layout.
    if (main) new MutationObserver(() => document.body.classList.contains('tb-min') && window.scrollY < 80 && set(false)).observe(main, { childList: true });
  });
})();

/* Build 31 (R30-15): iPhone quer (≤ 500 px hoch) – die schwebende Tab-Leiste lag beim Öffnen einer Seite über dem ersten
   Bedienelement (Lernjahr bei Verben, erste Karte, erste Zeile der Merkliste). Liegt in Ruhe ein Bedienelement darunter,
   startet die Leiste eingeklappt; Hochwischen, Seitenende oder Scrollen am Seitenanfang holen sie wie gewohnt zurück. */
(() => {
  const tief = matchMedia('(max-height: 500px) and (orientation: landscape) and (max-width: 860px)');
  const pruefen = () => {
    if (!tief.matches || scrollY > 4 || document.querySelector('dialog[open]')) return;
    const tb = document.querySelector('.tabbar');
    if (!tb || !tb.getClientRects().length || document.body.classList.contains('tb-min')) return;
    const r = tb.getBoundingClientRect();
    const drunter = [...document.querySelectorAll('#main :is(button, a[href], input, select, textarea, summary, [role="button"])')].some(e => {
      const q = e.getBoundingClientRect();
      return q.width && q.height && q.bottom > r.top + 4 && q.top < r.bottom && q.right > r.left && q.left < r.right;
    });
    if (drunter) document.body.classList.add('tb-min');
  };
  addEventListener('DOMContentLoaded', () => {
    const main = document.getElementById('main');
    if (main) new MutationObserver(() => requestAnimationFrame(() => requestAnimationFrame(pruefen))).observe(main, { childList: true });
    tief.addEventListener?.('change', pruefen);
  });
})();

/* Tastatur (Computer, iPad mit Tastatur): Strg/⌘ + Eingabe korrigiert die geöffnete Übung. */
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || !(e.metaKey || e.ctrlKey) || e.isComposing) return;
  const form = document.getElementById('listening-form');
  if (!form || document.querySelector('dialog[open]')) return;
  const btn = form.querySelector('.checkbar [type=submit], .checkbar .button.primary');
  if (!btn || btn.disabled || !btn.offsetParent) return;
  e.preventDefault();
  btn.click();
});

/* Beamer-Ansicht für Lehrkräfte: Navigation, Kopf- und Fußzeile weg, Inhalt groß und ruhig, auf Wunsch Vollbild.
   Schriftgröße in drei Stufen (eigener Schlüssel daje-beamer-v1); Esc oder „Beenden“ schließt. */
(() => {
  const KEY = 'daje-beamer-v1';
  /* Build 14 (U14-03): vier Stufen; die Stufe wird mit der Bildgröße multipliziert (Bildhöhe/720 bzw. Breite/1280, das
     Kleinere, 1–2). So ist die Schrift auf der Leinwand bei 720p, 1080p und 1440p physisch gleich groß. Voreinstellung
     Stufe 3 (1,75): Übungstext ≈ 1/23 der Bildhöhe → x-Höhe ≈ 12′ Sehwinkel aus 8 m bei 1,25 m Bildhöhe
     (Rechnung in UEBERGABE 7k-b14-unterricht). */
  const ZOOM = [1.3, 1.5, 1.75, 2.05];
  let level = 2;
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    if (v && Number.isInteger(v.level) && ZOOM[v.level]) level = v.level;
  } catch {}
  const root = document.documentElement;
  let bar = null,
    viaFullscreen = false;
  const bildFaktor = () => Math.min(2, Math.max(1, Math.min(innerHeight / 720, innerWidth / 1280)));
  const apply = () => root.style.setProperty('--beamer-zoom', String(Math.round(ZOOM[level] * bildFaktor() * 100) / 100));
  addEventListener('resize', () => root.classList.contains('is-beamer') && apply());
  const store = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ level }));
    } catch {}
  };
  let watch = null;
  function makeBar() {
    bar = document.createElement('div');
    bar.className = 'beamer-bar';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'Beamer-Ansicht');
    /* Build 36 (F7): höchstens 6 sichtbare Knöpfe. Sichtbar: Vergleichen (statt „Lösungen einblenden“), beim Vergleichen
       „Alle zeigen“, „…“ und Beenden; Schrift, Dunkel, Tastenkürzel und „Zur Übung“ liegen im Menü „…“ (beamer.js ordnet ein). */
    bar.innerHTML =
      '<button type="button" data-bm-vgl class="is-key" hidden aria-pressed="false" aria-keyshortcuts="V">Vergleichen</button>' +
      '<button type="button" data-bm-alle hidden aria-keyshortcuts="A">Alle zeigen</button>' +
      '<div class="bm-mehr"><button type="button" data-bm-mehr aria-expanded="false" aria-controls="bm-mehr-menu" aria-label="Weitere Einstellungen" title="Weitere Einstellungen">…</button>' +
      '<div id="bm-mehr-menu" class="bm-mehr-menu" role="group" aria-label="Weitere Einstellungen" hidden>' +
      '<div class="bm-schrift" role="group" aria-label="Schriftgröße"><span aria-hidden="true">Schrift</span>' +
      '<button type="button" data-beamer="minus" aria-label="Schrift kleiner" title="Schrift kleiner">A−</button>' +
      '<button type="button" data-beamer="plus" aria-label="Schrift größer" title="Schrift größer">A+</button></div>' +
      // Build 13 (UI13-10): Tastenkürzel nicht auf der Projektion, sondern auf Abruf (nur für die Lehrkraft)
      '<button type="button" data-beamer="hilfe" class="is-hilfe" aria-expanded="false" aria-controls="beamer-hilfe">Tastenkürzel</button>' +
      // Build 40 (P1-2): Vollbild wieder an bzw. aus (nur am Computer; Esc im Vollbild kann es beenden, der Beamer bleibt)
      '<button type="button" data-beamer="vollbild" aria-pressed="false" hidden>Vollbild</button>' +
      '</div></div>' +
      '<button type="button" data-beamer="end" class="is-end">Beamer beenden</button>' +
      '<div id="beamer-hilfe" class="beamer-hilfe" role="group" aria-label="Tastenkürzel" hidden></div>';
    document.body.append(bar);
    watch = new MutationObserver(() => root.classList.contains('is-beamer') && sync());
    watch.observe(document.getElementById('main'), { childList: true });
  }
  const sync = () => {
    if (!bar) return;
    // „Vergleichen“, „Alle zeigen“, Stundenfolge und Menü „…“: beamer.js (Build 36)
    bar.querySelector('[data-beamer="minus"]').disabled = level === 0;
    bar.querySelector('[data-beamer="plus"]').disabled = level === ZOOM.length - 1;
    vollSync();
    if (typeof window.bmLeiste === 'function') window.bmLeiste();
  };
  // ab 768 px: auch iPad hochkant (AirPlay-Spiegelung am Ständer)
  const wide = matchMedia('(min-width: 768px)');
  /* Build 40 (P1-2) · Vollbild und Esc.
     Im Vollbild nehmen Chrome, Edge, Firefox und Safari die Esc-Taste selbst (die Seite bekommt kein keydown).
     1. Wo es die Keyboard-Lock-API gibt (Chrome, Edge), wird Esc im Vollbild für die Seite gesperrt: Esc nimmt dann wie
        im Fenster genau einen Schritt zurück (Menü → Tastenkürzel → Vergleichen → Beamer). Langes Drücken von Esc beendet
        das Vollbild weiter (Browser-Regel).
     2. Endet das Vollbild trotzdem (Firefox/Safari beim ersten Esc, langes Esc, Browser-Knopf), gilt das als ein Schritt:
        Ist Menü, Tastenkürzel oder Vergleichen offen, wird nur das geschlossen und der Beamer läuft im Fenster weiter
        („…“ → „Vollbild“ holt es zurück). Ist nichts offen, endet der Beamer wie bisher.
     Kam zum Vollbild-Ende auch ein Esc-keydown durch (manche Browser), wird kein zweiter Schritt zurückgenommen. */
  const fein = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  const kannVoll = () => !!((document.fullscreenEnabled || document.webkitFullscreenEnabled) && (root.requestFullscreen || root.webkitRequestFullscreen));
  // Esc als keydown bei der Seite angekommen (Schritt schon getan) bzw. noch gedrückt (langes Esc mit Keyboard-Lock)
  let escZeit = -1e9,
    escUnten = false;
  addEventListener('keydown', e => e.key === 'Escape' && ((escZeit = performance.now()), (escUnten = true)), true);
  addEventListener('keyup', e => e.key === 'Escape' && (escUnten = false), true);
  addEventListener('blur', () => (escUnten = false));
  function sperre(an) {
    const kb = navigator.keyboard;
    try {
      if (an && kb && typeof kb.lock === 'function') kb.lock(['Escape'])?.catch?.(() => {});
      else if (!an && kb && typeof kb.unlock === 'function') kb.unlock();
    } catch {}
  }
  function vollAn() {
    const req = root.requestFullscreen || root.webkitRequestFullscreen;
    if (!req || fsEl()) return;
    try {
      const r = req.call(root);
      viaFullscreen = true;
      if (r && r.then) r.then(() => (sperre(true), vollSync()), () => ((viaFullscreen = false), vollSync()));
      else sperre(true);
    } catch {
      viaFullscreen = false;
    }
  }
  function vollAus() {
    viaFullscreen = false; // kein Schritt zurück: das Vollbild endet hier gewollt
    sperre(false);
    if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {});
  }
  function vollSync() {
    const b = bar && bar.querySelector('[data-beamer="vollbild"]');
    if (!b) return;
    const zeig = kannVoll() && fein();
    if (b.hidden === zeig) b.hidden = !zeig;
    const p = String(!!fsEl());
    if (b.getAttribute('aria-pressed') !== p) b.setAttribute('aria-pressed', p);
  }
  function enter() {
    if (root.classList.contains('is-beamer') || !wide.matches) return;
    apply();
    root.classList.add('is-beamer');
    if (!bar) makeBar();
    sync();
    window.scrollTo({ top: 0, behavior: 'instant' });
    viaFullscreen = false;
    if (!fsEl() && fein()) vollAn();
    merken();
  }
  function leave() {
    if (!root.classList.contains('is-beamer')) return;
    root.classList.remove('is-beamer');
    hilfe(false);
    vollAus();
    merken();
    document.getElementById('beamer-open')?.focus({ preventScroll: true });
  }
  /* Build 40 (P3-3): versehentliches Neuladen (F5) am Beamer – der Beamer läuft in diesem Tab weiter (sessionStorage,
     nur dieser Tab, endet mit „Beamer beenden“). Vollbild braucht nach dem Laden einen Klick („…“ → „Vollbild“). */
  const LAUF = 'daje-beamer-lauf-v1';
  function merken() {
    try {
      if (root.classList.contains('is-beamer')) sessionStorage.setItem(LAUF, '1');
      else sessionStorage.removeItem(LAUF);
    } catch {}
  }
  window.dajeBeamerFortsetzen = () => {
    let an = false;
    try {
      an = sessionStorage.getItem(LAUF) === '1';
    } catch {}
    if (!an || root.classList.contains('is-beamer') || !wide.matches || root.dataset.audience !== 'teach') return false;
    apply();
    root.classList.add('is-beamer');
    if (!bar) makeBar();
    sync();
    return true;
  };
  document.addEventListener('click', e => {
    const b = e.target.closest?.('#beamer-open, [data-beamer]');
    if (!b) return;
    if (b.id === 'beamer-open') return root.classList.contains('is-beamer') ? leave() : enter();
    const a = b.dataset.beamer;
    if (a === 'end') return leave();
    if (a === 'hilfe') return hilfe(b.getAttribute('aria-expanded') !== 'true');
    if (a === 'vollbild') return fsEl() ? (vollAus(), setTimeout(vollSync, 0)) : vollAn();
    level = Math.max(0, Math.min(ZOOM.length - 1, level + (a === 'plus' ? 1 : -1)));
    apply();
    store();
    sync();
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !root.classList.contains('is-beamer') || document.querySelector('dialog[open]')) return;
    if (e.repeat) return; // gehaltenes Esc (Keyboard-Lock im Vollbild) nimmt nur einen Schritt zurück
    if (bar && !bar.querySelector('#beamer-hilfe').hidden) return hilfe(false, true); // erst die Hilfe schließen
    leave();
  });
  /* „?“: Tastenkürzel der geöffneten Übung (dieselben wie bisher in der Korrigieren-Leiste) und Esc. */
  function hilfe(on, fokus) {
    const box = bar?.querySelector('#beamer-hilfe'),
      btn = bar?.querySelector('[data-beamer="hilfe"]');
    if (!box) return;
    if (on) {
      // Build 36: am Beamer wird nicht korrigiert (kein Strg+↵), dafür Vergleichen und Stundenfolge (beamer.js)
      box.innerHTML =
        '<b>Tastenkürzel</b>' +
        (typeof window.bmHilfeHTML === 'function' ? window.bmHilfeHTML() : '') +
        '<small class="ex-kuerzel"><span><kbd>Esc</kbd> <span>einen Schritt zurück, zuletzt Beamer beenden</span></span></small>';
      bar.querySelector('#bm-mehr-menu')?.setAttribute('hidden', '');
      bar.querySelector('[data-bm-mehr]')?.setAttribute('aria-expanded', 'false');
    }
    box.hidden = !on;
    btn.setAttribute('aria-expanded', String(!!on));
    // Der Knopf liegt im Menü „…“: ist es zu, bekommt „…“ den Fokus zurück
    if (!on && fokus) (btn.getClientRects().length ? btn : bar.querySelector('[data-bm-mehr]') || btn).focus({ preventScroll: true });
  }
  document.addEventListener('click', e => {
    if (bar && !bar.contains(e.target) && !bar.querySelector('#beamer-hilfe').hidden) hilfe(false);
  });
  /* Beim Lesen nach unten tritt die Leiste zurück (sie liegt oben rechts über dem Inhalt); Maus, Tastatur oder
     Hochscrollen holen sie wieder (Build 13, UI13-10). */
  let ruhY = 0,
    sprungBis = 0;
  // Build 40: Der Sprung zur Aufgabe (Beamer an, andere Übung) ist kein Lesen nach unten – die Leiste bleibt dabei sichtbar
  // Ende: kurz nachdem der Sprung fertig gescrollt hat (scrollend), sonst spätestens nach 500 ms. Die 200 ms Nachlauf decken
  // den zweiten, kleinen Scrollschritt ab, wenn das Layout nach dem Sprung noch einmal nachrückt.
  window.bmSprung = () => {
    sprungBis = performance.now() + 500;
    bar?.classList.remove('bm-ruhig');
    addEventListener('scrollend', () => (sprungBis = Math.min(sprungBis, performance.now() + 200)), { once: true });
  };
  addEventListener(
    'scroll',
    () => {
      const y = scrollY,
        vorher = ruhY;
      ruhY = y; // auch außerhalb der Beamer-Ansicht mitführen, sonst vergleicht der erste Schritt mit einem alten Stand
      if (!bar || !root.classList.contains('is-beamer')) return;
      if (performance.now() < sprungBis) return bar.classList.remove('bm-ruhig');
      bar.classList.toggle('bm-ruhig', y > 60 && y >= vorher && bar.querySelector('#beamer-hilfe').hidden);
    },
    { passive: true }
  );
  // Nur echte Bewegung: Browser schicken nach dem Scrollen ein mousemove ohne Ortswechsel.
  let mx = -1,
    my = -1;
  document.addEventListener(
    'mousemove',
    e => {
      const moved = Math.abs(e.screenX - mx) + Math.abs(e.screenY - my) > 3;
      mx = e.screenX;
      my = e.screenY;
      if (moved) bar?.classList.remove('bm-ruhig');
    },
    { passive: true }
  );
  /* Build 40 (P2-3): Ist die Leiste unsichtbar (.bm-ruhig, pointer-events: none), holt ein Tipp in ihre Zone sie nur zurück –
     er löst weder einen Leistenknopf noch etwas darunter aus. Der nächste Tipp trifft dann den Knopf. */
  let schluck = 0;
  document.addEventListener(
    'pointerdown',
    e => {
      if (e.pointerType === 'mouse' || !bar || !root.classList.contains('is-beamer') || !bar.classList.contains('bm-ruhig') || bar.matches(':focus-within')) return;
      const r = bar.getBoundingClientRect();
      // Die versteckte Leiste ist 12 px nach oben verschoben: Zone großzügig um ihre Ruhelage
      if (e.clientX < r.left - 12 || e.clientX > r.right + 12 || e.clientY < r.top - 12 || e.clientY > r.bottom + 24) return;
      bar.classList.remove('bm-ruhig');
      schluck = performance.now();
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true
  );
  document.addEventListener(
    'click',
    e => {
      if (!schluck) return;
      const frisch = performance.now() - schluck < 1000;
      schluck = 0;
      if (frisch) e.preventDefault(), e.stopImmediatePropagation();
    },
    true
  );
  const onFs = () => {
    vollSync();
    if (fsEl() || !viaFullscreen) return;
    viaFullscreen = false;
    sperre(false);
    if (!root.classList.contains('is-beamer')) return;
    // Esc kam auch als keydown an (der Schritt ist schon getan) oder wird lang gehalten: im Fenster weiter, kein zweiter Schritt
    if (escUnten || performance.now() - escZeit < 700) return;
    if (bar && !bar.querySelector('#beamer-hilfe').hidden) return hilfe(false, true);
    if (typeof window.bmSchrittZurueck === 'function' && window.bmSchrittZurueck()) return;
    leave();
  };
  wide.addEventListener?.('change', () => !wide.matches && leave());
  document.addEventListener('fullscreenchange', onFs);
  document.addEventListener('webkitfullscreenchange', onFs);
  // Wechsel zur Ansicht für Lernende beendet die Beamer-Ansicht.
  new MutationObserver(() => root.dataset.audience !== 'teach' && leave()).observe(root, { attributes: true, attributeFilter: ['data-audience'] });
})();

/* ===== Beamer · Lösungen für die Klasse (Build 8, Lehrkraft) =====
   Mit „Lösungen einblenden“ stehen die Lösungen am Beamer direkt in den (nummerierten) Lücken, groß und grün;
   der Hinweis „Lösungen erscheinen nach der Korrektur“ wird dann ersetzt. Dazu „Zur Übung“ in der Beamer-Leiste
   (Merkkasten füllt sonst den ersten Bildschirm) und Fokus nach einem Klick in der Leiste zurück auf die Seite. */
(() => {
  const root = document.documentElement;
  const main = document.getElementById('main');
  if (!main) return;
  const keyOn = () => typeof teacherKeyVisible !== 'undefined' && teacherKeyVisible && typeof isTeacher === 'function' && isTeacher();
  const HINT_ON = 'Lösungen sind eingeblendet.';
  const ruleUser = {};
  const openedKey = () => (typeof openedListening !== 'undefined' && openedListening) || '';
  // Beim Einschalten des Beamers: offenen Merkkasten der aktuellen Übung einklappen (Build 14, U14-03: bei jeder Breite)
  new MutationObserver(() => {
    const beam = root.classList.contains('is-beamer');
    main.querySelectorAll('details.rule-fold').forEach(d => {
      if (beam && d.open && !ruleUser[openedKey()] && !d.hasAttribute('data-bm-was-open')) {
        d.setAttribute('data-bm-was-open', '');
        busy = true;
        d.open = false;
        busy = false;
      } else if (!beam && d.hasAttribute('data-bm-was-open')) {
        d.removeAttribute('data-bm-was-open');
        d.open = true;
      }
    });
  }).observe(root, { attributes: true, attributeFilter: ['class'] });
  let busy = false;
  /* Build 14 (U14-05): Beim Betreten des Beamers aus einer Übung (und beim Öffnen einer anderen Übung im Beamer) gleich
     zur Aufgabe springen, wie „Zur Übung“. Bei Lesetexten (Text links, Aufgaben rechts) beginnt die Aufgabe mit dem Text. */
  let jumped = '';
  window.bmZurAufgabe = () => {
    if (!root.classList.contains('is-beamer') || view !== 'hoeruebung') return;
    const lay = main.querySelector('.listening-layout');
    const t = lay && lay.classList.contains('lay-text') ? lay.querySelector('.l-side') : main.querySelector('#listening-form fieldset.q') || main.querySelector('.l-tasks');
    if (!t) return;
    /* Build 31 (R30-09): Ziel unter der schwebenden Beamer-Leiste (+16 px), und keine halb angeschnittene Überschrift
       darüber: Steht die zugehörige Überschrift (Übungstitel bzw. „Aufgaben“) nah genug, beginnt das Bild mit ihr. */
    const bar = document.querySelector('.beamer-bar');
    const oben = Math.max(16, bar && bar.getClientRects().length ? Math.round(bar.getBoundingClientRect().bottom) + 16 : 16);
    const titel = main.querySelector('.lesson-head');
    const kopf = t.classList.contains('l-side') ? null : lay && lay.querySelector('.l-tasks > .tasks-head');
    const sicht = e => e && e.getClientRects().length;
    const tTop = t.getBoundingClientRect().top;
    // Kandidat passt, wenn die Aufgabe im oberen Bildteil bleibt und keine Überschrift halb angeschnitten ist.
    const rest = shift => Math.max(0, ...[titel, kopf].filter(sicht).map(h => {
      const r = h.getBoundingClientRect();
      return r.top - shift < 0 && r.bottom - shift > 0 ? r.bottom - shift : 0;
    }));
    const passt = c => {
      const shift = c.getBoundingClientRect().top - oben;
      return (c === t || tTop - shift <= innerHeight * 0.5) && !rest(shift);
    };
    const ziel = [titel, kopf, t].filter(sicht).find(passt) || t;
    let y = scrollY + ziel.getBoundingClientRect().top - oben;
    const r0 = rest(ziel.getBoundingClientRect().top - oben);
    if (r0 && r0 < oben) y += r0 + 4; // Rest einer Überschrift ganz hinausschieben
    window.bmSprung?.();
    window.scrollTo({ top: Math.max(0, Math.round(y)), behavior: 'instant' });
  };
  function sync() {
    if (busy) return;
    busy = true;
    try {
      const beam = root.classList.contains('is-beamer');
      if (!beam) jumped = '';
      else if (view === 'hoeruebung' && openedKey() && openedKey() !== jumped && main.querySelector('#listening-form')) {
        jumped = openedKey();
        requestAnimationFrame(() => requestAnimationFrame(window.bmZurAufgabe));
      }
      const x = typeof openedListening !== 'undefined' && typeof findTask === 'function' && view === 'hoeruebung' ? findTask(openedListening) : null;
      // Build 36 (V1): „Vergleichen“ am Beamer zeigt die Lösungen Stelle für Stelle (beamer.js); dann bleibt „alles“ hier aus.
      const vgl = !!(beam && x && window.bmVgl && window.bmVgl.aktiv(x));
      const on = keyOn() && !vgl;
      main.querySelectorAll('#listening-form input.gap[data-listen-part][data-part]').forEach(inp => {
        // Nummer vor der Lücke (wie „1: …“ im Lösungskasten), nur am Beamer sichtbar (CSS)
        const n = (/(\d+)/.exec(inp.getAttribute('aria-label') || '') || [])[1];
        if (beam && n && !(inp.previousElementSibling && inp.previousElementSibling.classList.contains('bm-gapno'))) inp.insertAdjacentHTML('beforebegin', `<span class="bm-gapno" aria-hidden="true">${n}</span>`);
        const q = x && x.questions.find(z => z.id === inp.dataset.listenPart);
        const sol = q ? bmPartSol(q, inp.dataset.part) : '';
        if (vgl) return; // Platzhalter setzt beamer.js je aufgedeckter Stelle
        if (beam && on && sol) {
          if (!inp.hasAttribute('data-bm-ph')) inp.setAttribute('data-bm-ph', inp.getAttribute('placeholder') || '');
          inp.setAttribute('placeholder', sol);
          inp.classList.add('bm-sol');
        } else if (inp.hasAttribute('data-bm-ph')) {
          const ph = inp.getAttribute('data-bm-ph');
          ph ? inp.setAttribute('placeholder', ph) : inp.removeAttribute('placeholder');
          inp.removeAttribute('data-bm-ph');
          inp.classList.remove('bm-sol');
        }
      });
      // Build 12 (L4): Am Beamer unter 1500 px (iPad quer gespiegelt, 1280er-Projektor) steht alles in einer Spalte;
      // der Merkkasten ist dann zunächst eine Zeile über den Aufgaben, damit die Aufgabe im ersten Bild steht.
      main.querySelectorAll('details.rule-fold').forEach(d => {
        if (d.hasAttribute('data-bm-seen')) return;
        d.setAttribute('data-bm-seen', '');
        if (beam && d.open && !ruleUser[openedKey()]) d.open = false;
        d.addEventListener('toggle', () => {
          if (root.classList.contains('is-beamer') && !busy) ruleUser[openedKey()] = d.open;
        });
      });
      // Build 12 (L1): auch Auswahl, Zuordnen, Kategorisieren und Auswahl-Lücken zeigen die Lösung in der Aufgabe
      if (x && !vgl) bmShowInline(x, beam && on);
      if (vgl) window.bmVgl.zeigen(x);
      // Build 15 (L15-11): Lösungen am Beamer – die Korrigieren-Leiste der Lernenden hat dort keine Aufgabe und verdeckte Zeilen
      root.classList.toggle('bm-key-on', !!(beam && (on || vgl) && x));
      // Kein widersprüchlicher Hinweis, solange die Lösungen eingeblendet sind
      const hint = document.getElementById('check-hint');
      if (hint && !vgl) {
        if (on && hint.textContent !== HINT_ON && !hint.hasAttribute('data-bm-was')) {
          hint.setAttribute('data-bm-was', hint.textContent);
          hint.textContent = HINT_ON;
        } else if (!on && hint.hasAttribute('data-bm-was')) {
          hint.textContent = hint.getAttribute('data-bm-was');
          hint.removeAttribute('data-bm-was');
        }
      }
      // „Zur Übung“ in der Beamer-Leiste, wenn es eine Übung unter dem Merkkasten gibt
      const bar = document.querySelector('.beamer-bar');
      if (bar) {
        let j = bar.querySelector('[data-bm-jump]');
        if (!j) {
          bar.insertAdjacentHTML('afterbegin', '<button type="button" data-bm-jump hidden>Zur Übung</button>');
          j = bar.querySelector('[data-bm-jump]');
        }
        j.hidden = !main.querySelector('.l-tasks #listening-form');
      }
    } finally {
      busy = false;
    }
  }
  // Lösung einer Lücke (Lückentext, Fehlerkorrektur, Tabelle)
  function bmPartSol(q, id) {
    const g = (q.gaps || []).find(z => z.id === id) || (q.errors || []).find(z => z.id === id) || (q.rows || []).flat().find(c => c && typeof c === 'object' && c.id === id);
    return g ? (g.acceptedAnswers ? g.acceptedAnswers[0] : g.answer) || '' : '';
  }
  // Richtige Wahl je Typ (Werte der Eingaben); null = Typ ohne Auswahl
  function bmRight(q) {
    if (q.type === 'single_choice') return [q.correctOptionId];
    if (q.type === 'true_false') return [String(q.answer)];
    if (q.type === 'true_false_ng') return [q.answer];
    if (q.type === 'multiple_choice' || q.type === 'word_select') return q.correctOptionIds || [];
    return null;
  }
  const INLINE = new Set(['single_choice', 'true_false', 'true_false_ng', 'multiple_choice', 'word_select', 'categorize', 'speaker_match', 'matching', 'gap_choice', 'gap_fill', 'note_fill', 'error_correction', 'table_fill']);
  const esc2 = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const tag = (el, txt, where) => {
    // kleiner grüner Hinweis „→ richtig“ hinter einer falsch gesetzten Antwort (nur einmal)
    const nx = where === 'after' ? el.nextElementSibling : el.lastElementChild;
    if (nx && nx.classList.contains('bm-soltag')) return nx.textContent !== txt && (nx.textContent = txt);
    el.insertAdjacentHTML(where === 'after' ? 'afterend' : 'beforeend', `<span class="bm-soltag" aria-hidden="true">${esc2(txt)}</span>`);
  };
  function bmShowInline(x, show) {
    const form = main.querySelector('#listening-form');
    if (!form) return;
    if (!show) {
      form.querySelectorAll('.bm-ok').forEach(e => e.classList.remove('bm-ok'));
      form.querySelectorAll('.bm-inline').forEach(e => e.classList.remove('bm-inline'));
      form.querySelectorAll('.bm-soltag').forEach(e => e.remove());
      form.querySelectorAll('.mt-ph[data-bm-was]').forEach(ph => {
        ph.textContent = ph.getAttribute('data-bm-was');
        ph.removeAttribute('data-bm-was');
        ph.classList.remove('bm-sol-ph');
      });
      return;
    }
    x.questions.forEach(q => {
      const fs = form.querySelector(`#q-${CSS.escape(q.id)}`);
      if (!fs) return;
      if (INLINE.has(q.type)) fs.classList.add('bm-inline');
      const right = bmRight(q);
      if (right) fs.querySelectorAll('label.opt input, label.chip-opt input').forEach(i => i.closest('label').classList.toggle('bm-ok', right.includes(i.value)));
      if (q.type === 'categorize' || q.type === 'speaker_match')
        fs.querySelectorAll('[data-cat-item]').forEach(row => {
          const it = q.items.find(z => z.id === row.dataset.catItem);
          row.querySelectorAll('.cat-opt input').forEach(i => i.closest('.cat-opt').classList.toggle('bm-ok', !!it && i.value === it.category));
        });
      if (q.type === 'matching') {
        // Karten-Texte nach id (Paare + Ablenker)
        fs.querySelectorAll('.mt-slot[data-ix-slot]').forEach(slot => {
          const p = q.pairs.find(z => z.id === slot.dataset.ixSlot);
          if (!p) return;
          const ph = slot.querySelector('.mt-ph');
          const chip = slot.querySelector('[data-ix-right]');
          if (ph && !ph.hasAttribute('data-bm-was')) {
            ph.setAttribute('data-bm-was', ph.textContent);
            ph.textContent = p.right.replace(/\*\*/g, '');
            ph.classList.add('bm-sol-ph');
          }
          const row = slot.closest('.mt-row');
          const wrong = chip && chip.textContent.trim().toLowerCase() !== p.right.replace(/\*\*/g, '').trim().toLowerCase();
          if (wrong) tag(slot, '→ ' + p.right.replace(/\*\*/g, ''), 'after');
          else if (slot.nextElementSibling?.classList.contains('bm-soltag')) slot.nextElementSibling.remove();
          row && row.classList.toggle('bm-ok', !!chip && !wrong);
        });
      }
      if (q.type === 'gap_choice')
        fs.querySelectorAll('.gc[data-part]').forEach(gc => {
          const g = q.gaps.find(z => z.id === gc.dataset.part);
          if (!g) return;
          gc.querySelectorAll('.gc-o').forEach(o => o.classList.toggle('bm-ok', o.dataset.ixOpt === g.answer));
          const pick = gc.querySelector('.gc-pick');
          if (pick && pick.textContent.trim() !== g.answer) tag(gc, '→ ' + g.answer, 'after');
          else if (gc.nextElementSibling?.classList.contains('bm-soltag')) gc.nextElementSibling.remove();
          gc.classList.toggle('bm-ok', !!pick && pick.textContent.trim() === g.answer);
        });
    });
  }
  // Build 36: für „Vergleichen“ (beamer.js) dieselben Bausteine
  window.bmTeile = { bmPartSol, bmRight, tag, INLINE, sync };
  new MutationObserver(sync).observe(main, { childList: true, subtree: true });
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('click', e => {
    const b = e.target.closest?.('.beamer-bar button');
    if (!b) return;
    if (b.hasAttribute('data-bm-jump')) window.bmZurAufgabe();
    // Maus-Klick: Leiste nicht dauerhaft deckend lassen (sie verdeckt sonst Text oben rechts)
    if (e.detail > 0) setTimeout(() => b.blur(), 0);
    setTimeout(sync, 0);
  });
})();

/* ===== Design-Runde 4: Kopfzeile mit Material erst beim Scrollen (22.12.2026) =====
   Oben liegt die Kopfzeile ohne Grund auf der Seite; sobald Inhalt darunter läuft, bekommt sie (wie eine
   iOS-Navigationsleiste) einen deckenden Glasgrund und eine Haarlinie. Nur eine Klasse am body. */
(() => {
  let on = null,
    ticking = false;
  const step = () => {
    ticking = false;
    const v = scrollY > 4;
    if (v !== on && document.body) document.body.classList.toggle('is-scrolled', (on = v));
  };
  addEventListener('scroll', () => {
    if (!ticking) (ticking = true), requestAnimationFrame(step);
  }, { passive: true });
  // Build 13 (UI13-08): im nächsten Bild statt mitten im Start (scrollY erzwang dort ein zusätzliches Layout)
  addEventListener('DOMContentLoaded', () => requestAnimationFrame(step));
})();

/* Design-Runde 4: Die Seitenleiste, Kopf- und Fußzeile aus index.html werden in setupShell umgebaut. Bis dahin
   unsichtbar (app.css, „shell-ready“), damit sie beim Start nicht sichtbar springen (Layout-Verschiebung). */
{
  const baseSetup = setupShell;
  setupShell = function () {
    try {
      return baseSetup.apply(this, arguments);
    } finally {
      document.documentElement.classList.add('shell-ready');
    }
  };
}

/* ===== Barrierefreiheit und Tastatur, App-Build 7 (23.12.2026) ===== */

/* Seitenwechsel: Fokus auf die Hauptüberschrift der neuen Ansicht (VoiceOver liest sie vor, Tab geht von dort weiter).
   Nur nach einer Eingabe (Tippen, Klicken, Taste), nicht beim Laden; nicht, wenn die Ansicht selbst ein Feld fokussiert hat
   oder ein Fenster offen ist. Programmatischer Fokus ohne sichtbaren Rahmen (.focus-target in app.css). */
(() => {
  let armed = false;
  const arm = () => (armed = true);
  addEventListener('pointerdown', arm, { capture: true, once: true });
  addEventListener('keydown', arm, { capture: true, once: true });
  const focusHead = () =>
    requestAnimationFrame(() => {
      const main = document.getElementById('main');
      if (!main || document.querySelector('dialog[open]')) return;
      const a = document.activeElement;
      if (a && a !== document.body && main.contains(a)) return;
      const h = main.querySelector('h1');
      if (!h) return;
      if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1');
      h.classList.add('focus-target');
      h.focus({ preventScroll: true });
    });
  const inSession = () => {
    try {
      return !!session;
    } catch {
      return false;
    }
  };
  addEventListener('DOMContentLoaded', () => {
    ['nav', 'openListening', 'hwShow', 'klOpen'].forEach(name => {
      const f = window[name];
      if (typeof f !== 'function') return;
      window[name] = function () {
        const r = f.apply(this, arguments);
        if (armed) focusHead();
        return r;
      };
    });
    const rs = window.renderSession;
    if (typeof rs === 'function') {
      let was = false;
      window.renderSession = function () {
        const had = was;
        const r = rs.apply(this, arguments);
        was = inSession();
        if (!had && was && armed) focusHead();
        return r;
      };
    }
  });
})();

/* Fenster (iPad mit Tastatur, Computer): Tab bleibt im offenen Fenster (von der letzten Schaltfläche zurück zur ersten). */
document.addEventListener('keydown', e => {
  if (e.key !== 'Tab' || e.altKey || e.ctrlKey || e.metaKey) return;
  const d = [...document.querySelectorAll('dialog[open]')].pop();
  if (!d) return;
  const shown = el =>
    !el.disabled &&
    !el.closest('[hidden], [inert]') &&
    (el.checkVisibility ? el.checkVisibility({ visibilityProperty: true }) : el.getClientRects().length > 0);
  const items = [...d.querySelectorAll('a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])')].filter(
    el => shown(el) && !(el.matches('input[type=radio]') && !el.checked)
  );
  if (!items.length) return;
  const first = items[0],
    last = items[items.length - 1],
    a = document.activeElement;
  if (e.shiftKey && (a === first || a === d || !d.contains(a))) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && (a === last || !d.contains(a))) {
    e.preventDefault();
    first.focus();
  }
});

/* Pfeiltasten in Auswahlgruppen (Lücken-Auswahl, Reiter, Segmente, Antwortknöpfe): Fokus zum Nachbarn, Auswahl erst mit Eingabe/Leertaste. */
document.addEventListener('keydown', e => {
  if (!/^Arrow(Left|Right|Up|Down)$/.test(e.key) || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const b = e.target;
  if (!b || !b.matches || !b.matches('button')) return;
  const GROUP = '[role=group], [role=radiogroup], [role=tablist], [role=toolbar], .vb-opts, .vb-chips, .seg';
  const g = b.parentElement && b.parentElement.closest(GROUP);
  if (!g || g.matches('dialog')) return;
  const items = [...g.querySelectorAll('button')].filter(x => !x.disabled && x.getClientRects().length && x.parentElement.closest(GROUP) === g);
  const i = items.indexOf(b);
  if (items.length < 2 || i < 0) return;
  const dir = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
  e.preventDefault();
  items[(i + dir + items.length) % items.length].focus();
});

/* Bildschirmtastatur (iPhone): bei einer Frage mit einem Feld (Verben, Zahlen, Wortschatz schreiben) auch „Prüfen“ sichtbar halten,
   wenn Feld und Knopf zusammen in die sichtbare Höhe passen. */
if (window.visualViewport) {
  const vv = window.visualViewport;
  let t;
  const keep = () => {
    clearTimeout(t);
    t = setTimeout(() => {
      const a = document.activeElement;
      if (!document.body.classList.contains('kb-open') || !a || !a.matches || !a.matches('#vb-q, #nu-in, #answer')) return;
      const btn = a.form && a.form.querySelector('[type=submit]');
      if (!btn || !btn.getClientRects().length) return;
      const ir = a.getBoundingClientRect(),
        br = btn.getBoundingClientRect();
      const need = br.bottom - vv.height + 12;
      if (need > 0 && br.bottom - ir.top < vv.height - 24) window.scrollBy({ top: need, behavior: 'smooth' });
    }, 380);
  };
  vv.addEventListener('resize', keep);
  document.addEventListener('focusin', keep);
}

/* ===== Build 9 · Gestaltung: Offline-Hinweis und Auswahl-Haptik (7k-b9-gestaltung) ===== */

/* UI9-12: Ohne Netz eine schmale Kapsel unter der Kopfzeile („Offline – gespeicherte Inhalte“); Video-Kacheln sagen,
   dass sie Internet brauchen. Übungen, Wortschatz, Verben laufen offline weiter (sw.js). Nur Anzeige, nichts gespeichert. */
(() => {
  const root = document.documentElement;
  let pill = null;
  const mark = () => {
    const off = navigator.onLine === false;
    root.classList.toggle('is-offline', off);
    if (pill) pill.hidden = !off;
    document.querySelectorAll('#youtube-container .player-poster').forEach(b => {
      let n = b.querySelector('.player-offline');
      if (off && !n) {
        n = document.createElement('span');
        n.className = 'player-offline';
        n.textContent = 'Video braucht Internet';
        b.append(n);
      } else if (!off && n) n.remove();
    });
  };
  addEventListener('online', mark);
  addEventListener('offline', mark);
  addEventListener('DOMContentLoaded', () => {
    pill = document.createElement('div');
    pill.id = 'offline-pill';
    pill.className = 'offline-pill';
    pill.setAttribute('role', 'status');
    pill.hidden = true;
    pill.innerHTML = '<span class="op-dot" aria-hidden="true"></span><span>Offline – gespeicherte Inhalte</span>';
    const top = document.querySelector('.topbar');
    if (top) top.after(pill);
    else document.body.prepend(pill);
    const main = document.getElementById('main');
    if (main) new MutationObserver(() => root.classList.contains('is-offline') && mark()).observe(main, { childList: true, subtree: true });
    mark();
  });
})();

/* UI9-15: kurze Auswahl-Haptik (nur iOS-App, window.dajeHaptik aus native.js), wenn sich eine Auswahl ändert:
   Tab, Segment, Chip, Stufe. Nicht beim erneuten Tippen auf das schon Gewählte. */
document.addEventListener(
  'click',
  e => {
    if (!window.dajeHaptik) return;
    const b = e.target.closest?.(
      '.tabbar button, .ws-seg button, .seg button, .pills .pill, .skin-pill, .audience-switch button, [role="tab"], .chip, .vb-chip, .subchapters button, .cils-levels button, .pt-levels button, .font-choice'
    );
    if (!b || b.disabled) return;
    if (b.getAttribute('aria-current') === 'page' || b.getAttribute('aria-selected') === 'true') return;
    // Segmente/Pillen sind Einzelauswahl: das schon Gewählte ändert nichts. Chips schalten um (beides zählt).
    if (b.getAttribute('aria-pressed') === 'true' && !b.matches('.chip, .vb-chip')) return;
    window.dajeHaptik('auswahl');
  },
  true
);
