/*
 * Einstellungen an einem Ort: Konto, Ansicht, Üben, Aussehen, Sprache, Rechtliches.
 * Ab 600 px stehen die Auswahlen offen neben der Zeile; am Handy zeigt jede Zeile Symbol und aktuellen Wert, die Auswahl
 * klappt beim Tippen auf (immer nur eine). So passt alles auf gut einen Bildschirm.
 * Nutzt den bisherigen Dialog „look-dialog“ als Hülle; gespeichert wird wie bisher (ecco-look-v1, Oberflächensprache,
 * Lernsprache, Anweisungssprache, Fokus-Modus, Tagesziel im Lernprofil). Keine Daten gehen verloren.
 */
(function () {
  const SKIN_NOTE = {
    daje: 'Verlauf und Neon',
    pop: 'bunt und verspielt',
    glas: 'Liquid Glass, durchscheinend',
    heft: 'liniert, mit Textmarker'
  };
  const UI_LANGS = [['de', 'Deutsch'], ['it', 'Italiano'], ['en', 'English'], ['fr', 'Français']];
  const pill = (attr, v, label, on, extra = '') => `<button type="button" class="pill" ${attr}="${v}" aria-pressed="${on}">${extra}${label}</button>`;
  const pills = (attr, opts, cur) => `<div class="pills">${opts.map(([v, l, x]) => pill(attr, v, l, String(cur) === String(v), x || '')).join('')}</div>`;
  Object.assign(ICONS, {
    globus: '<circle cx="12" cy="12" r="8.5"/><path d="M3.500 12h17M12 3.500c2.600 2.400 3.800 5.200 3.800 8.500s-1.200 6.100-3.800 8.500c-2.600-2.400-3.800-5.200-3.800-8.500s1.200-6.100 3.800-8.500Z"/>',
    ziel: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.500"/><circle cx="12" cy="12" r=".8"/>',
    glocke: '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15Z"/><path d="M10 20.500h4"/>',
    schrift: '<path d="M3.500 18 8.200 6h.8l4.700 12M5.200 14h6.800"/><circle cx="17.500" cy="15" r="3"/><path d="M20.500 11.800V18"/>',
    groesse: '<path d="M3 18.500 9 5h.8l6 13.500M5.200 14h8.400"/><path d="M19 8v7M16.500 10.500 19 8l2.500 2.500"/>',
    hut: '<path d="M2.500 9.500 12 5l9.500 4.500L12 14Z"/><path d="M6.500 11.800V16c1.500 1.400 3.300 2 5.500 2s4-.6 5.500-2v-4.200M21.500 9.500V15"/>',
    niveau: '<path d="M4 20v-5h4.500v5M9.800 20v-9.500h4.500V20M15.500 20V5H20v15"/>'
  });
  // Symbol und Farbton je Zeile (deutscher Name; übersetzt wird erst die fertige Ansicht)
  const ZEILE = {
    Oberfläche: ['globus', 1], 'Einfache Sprache': ['hilfe', 3], 'Ich lerne': ['nachricht', 2], Anweisungen: ['nachricht', 2],
    Aufgaben: ['vokabeln', 1], Tagesziel: ['ziel', 3], Klasse: ['hut', 2], Niveau: ['niveau', 4], Erinnerung: ['glocke', 3], Uhrzeit: ['verlauf', 4],
    Helligkeit: ['look', 4], Textgröße: ['groesse', 1], Schrift: ['schrift', 2]
  };
  const schmal = () => matchMedia('(max-width: 599px)').matches;
  let offen = '';
  const row = (label, body, note = '') => {
    const [ic, ton] = ZEILE[label] || ['einstellungen', 1];
    const kopf = `<span class="set-ico ton-${ton}" aria-hidden="true">${icon(ic)}</span><span class="set-label"><b>${label}</b>${note ? `<small>${note}</small>` : ''}</span>`;
    const pillen = /class="pills"/.test(body);
    if (!schmal() || !pillen) return `<div class="set-row">${kopf}${body}</div>`;
    const wert = (body.match(/aria-pressed="true">(.*?)<\/button>/) || [])[1] || 'wählen';
    return `<details class="set-falt" name="einstellung" data-falt="${label}"${offen === label ? ' open' : ''}><summary class="set-row">${kopf}<span class="set-wert">${wert}</span><span class="set-pfeil" aria-hidden="true"></span></summary><div class="set-wahl">${body}</div></details>`;
  };
  const rolle = (v, ic, name, text, on) => `<button type="button" class="set-rolle" data-audience="${v}" aria-pressed="${on}"><span class="set-rolle-ico" aria-hidden="true">${icon(ic)}</span><span><b>${name}</b><small>${text}</small></span></button>`;

  function settingsHTML() {
    const u = typeof ACC !== 'undefined' ? ACC.user : null;
    const md = u?.user_metadata || {};
    const name = [md.first_name, md.last_name].filter(Boolean).join(' ') || (u ? u.email : '');
    const ini = ((md.first_name || u?.email || '?').charAt(0) + (md.last_name || '').charAt(0)).toUpperCase();
    const loc = typeof uiLocale === 'string' ? uiLocale : 'de';
    const base = loc.split('-')[0];
    const simple = /-simple$/.test(loc);
    const goal = (typeof activeProfile === 'function' && activeProfile()?.goal) || 10;
    const skin = prefs.skin;
    let klasse = 0; // Build 14: Klasse auch nachträglich ändern (vorher nur beim ersten Besuch)
    try {
      klasse = Number(JSON.parse(localStorage.getItem('daje-jahrgang-v1') || 'null')?.klasse) || 0;
    } catch {}
    return `<section class="set-card set-account">${
      u
        ? `<div class="set-avatar" aria-hidden="true">${esc(ini)}</div><div class="set-who"><b>${esc(name)}</b><small>${esc(u.email)}${typeof ACC !== 'undefined' && ACC.admin ? ' · Administrator' : md.role === 'teach' ? ' · Lehrkraft' : ''}</small></div><button class="pill" data-acc-open>Konto</button>`
        : `<div class="set-avatar is-guest" aria-hidden="true">${icon('account')}</div><div class="set-who"><b>Ohne Konto</b><small>Lernstand bleibt auf diesem Gerät</small></div><button class="pill is-strong" data-acc-open>Anmelden</button>`
    }</section>
      <h3 class="set-h">Ansicht</h3>
      <div class="set-rollen" role="group" aria-label="Ansicht">${rolle('learn', 'profile', 'Lernende', 'üben und wiederholen', !isTeacher())}${rolle('teach', 'klassen', 'Lehrkräfte', 'mit Lösungen und Material', isTeacher())}</div>
      <h3 class="set-h">Üben</h3>
      <section class="set-card">
        ${isTeacher() ? '' : row('Klasse', pills('data-jahrgang', [8, 9, 10, 11, 12, 13].map(k => [String(k), String(k)]), klasse || ''))}
        ${!isTeacher() && (klasse >= 12 || (typeof abiNiveau === 'function' && abiNiveau())) ? row('Niveau', pills('data-niveau', [['gA', 'grundlegend'], ['eA', 'erhöht'], ['?', 'offen']], abiNiveau())) : ''}
        ${row('Tagesziel', pills('data-set-goal', [['5', '5'], ['10', '10'], ['20', '20']], goal), 'Wörter pro Tag')}
        ${row('Aufgaben', pills('data-set-focus', [['1', 'einzeln'], ['0', 'alle']], focusMode() ? '1' : '0'))}
        ${row('Anweisungen', pills('data-set-instr', [['target', 'Zielsprache'], ['de', 'Deutsch']], instrPref))}
        ${typeof window.dajeAppSettingsHTML === 'function' ? window.dajeAppSettingsHTML(row, pills) : '' /* nur iOS-App: tägliche Erinnerung */}
      </section>
      <h3 class="set-h">Aussehen</h3>
      <section class="set-card">
        <div class="set-skins" role="group" aria-label="Farbwelt">${themeList.map(([k, n, bg, ac]) => `<button type="button" class="skin-pill" data-skin="${k}" aria-pressed="${skin === k}" title="${SKIN_NOTE[k] || ''}"><i style="--sb:${bg};--sa:${ac}"></i><span><b>${esc(n)}</b></span></button>`).join('')}</div>
        ${row('Helligkeit', pills('data-set-appearance', [['system', 'automatisch'], ['light', 'hell'], ['dark', 'dunkel']], prefs.appearance))}
        ${row('Textgröße', pills('data-set-textsize', [['normal', 'normal'], ['gross', 'groß'], ['sehrgross', 'sehr groß']], document.documentElement.dataset.textsize || 'normal'))}
        ${row('Schrift', pills('data-font', fontList.map(([k, n]) => [k, n.split(/ · | /)[0]]), document.documentElement.dataset.font || 'standard'))}
      </section>
      <h3 class="set-h">Sprache</h3>
      <section class="set-card">
        ${row('Oberfläche', pills('data-set-ui', UI_LANGS, base))}
        ${base !== 'de' ? row('Einfache Sprache', pills('data-set-simple', [['0', 'aus'], ['1', 'an']], simple ? '1' : '0')) : ''}
        ${Object.keys(LERN_NAMES).length > 1 ? row('Ich lerne', pills('data-set-lern', Object.entries(LERN_NAMES), lernSprache())) : ''}
      </section>
      <h3 class="set-h">Rechtliches</h3>
      <section class="set-card set-legal">
        <a class="set-link" href="${LEGAL.impressum}" target="_blank" rel="noopener"><span>Impressum</span><span class="set-link-go" aria-hidden="true">↗</span></a>
        <button type="button" class="set-link" data-legal="recht-datenschutz"><span>Datenschutz</span><span class="set-link-go" aria-hidden="true">›</span></button>
        <button type="button" class="set-link" data-legal="recht-lizenzen"><span>Lizenzen</span><span class="set-link-go" aria-hidden="true">›</span></button>
        <button type="button" class="set-link" data-legal=""><span>Quellen und Bildnachweise</span><span class="set-link-go" aria-hidden="true">›</span></button>
      </section>`;
  }

  function open() {
    const d = $('look-dialog');
    if (!d) return;
    let box = d.querySelector('.set-top');
    if (!box) {
      box = document.createElement('div');
      box.className = 'set-top';
      d.querySelector('.dialog-head').after(box);
      // Haarlinie unter dem Titel erst, wenn Inhalt darunter durchscrollt (wie in iOS)
      box.addEventListener('scroll', () => d.classList.toggle('is-scrolled', box.scrollTop > 4), { passive: true });
      d.querySelector('.dialog-head h2').textContent = 'Einstellungen';
      const close = d.querySelector('.dialog-head [data-close]');
      if (close) (close.className = 'set-x'), (close.innerHTML = '×'), close.setAttribute('aria-label', 'Schließen');
    }
    const y = box.scrollTop;
    offen = d.open ? box.querySelector('details[open]')?.dataset.falt || '' : '';
    box.innerHTML = settingsHTML();
    box.scrollTop = y;
    d.classList.add('settings-dialog');
    d.classList.toggle('is-scrolled', box.scrollTop > 4);
    if (!d.open) d.showModal();
  }
  window.openSettings = open;
  const look = () => (applyLook(), save('ecco-look-v1', prefs));

  document.addEventListener(
    'click',
    e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.id === 'look-open' || b.dataset.settingsOpen !== undefined) {
        e.stopImmediatePropagation();
        return open();
      }
      if (!b.closest('#look-dialog')) return;
      const reopen = () => setTimeout(open, 0);
      if (b.dataset.setUi || b.dataset.setSimple) {
        const cur = typeof uiLocale === 'string' ? uiLocale : 'de';
        const baseL = b.dataset.setUi || cur.split('-')[0];
        const simple = b.dataset.setSimple ? b.dataset.setSimple === '1' : /-simple$/.test(cur);
        const sel = $('ui-language');
        if (sel) {
          sel.value = simple && baseL !== 'de' ? baseL + '-simple' : baseL;
          sel.dispatchEvent(new Event('change', { bubbles: true }));
        }
        return reopen();
      }
      if (b.dataset.setLern) {
        setLernSprache(b.dataset.setLern);
        portalFilters.language = b.dataset.setLern;
        render();
        return reopen();
      }
      if (b.dataset.setInstr) {
        setInstrPref(b.dataset.setInstr);
        if ($('listening-form')) renderListening();
        return reopen();
      }
      if (b.dataset.setFocus) {
        setFocusMode(b.dataset.setFocus === '1');
        if ($('listening-form')) renderListening();
        return reopen();
      }
      if (b.dataset.setGoal) {
        activeProfile().goal = Number(b.dataset.setGoal);
        persistProfiles();
        render();
        return reopen();
      }
      if (b.dataset.setAppearance) {
        prefs.appearance = b.dataset.setAppearance;
        look();
        return reopen();
      }
      if (b.dataset.setTextsize) {
        prefs.textSize = b.dataset.setTextsize;
        look();
        return reopen();
      }
      if (b.dataset.setPhase) {
        prefs.phase = b.dataset.setPhase;
        look();
        return reopen();
      }
      // Farbwelt, Schrift, Ansicht, Klasse, Niveau: vorhandene Handler arbeiten lassen, danach neu aufbauen
      if (b.dataset.skin || b.dataset.font || b.dataset.audience || b.dataset.jahrgang || b.dataset.niveau) return reopen();
      if (b.dataset.accOpen !== undefined) $('look-dialog').close();
    },
    true
  );

  addEventListener('DOMContentLoaded', () => {
    const btn = $('look-open');
    if (btn) {
      btn.title = 'Einstellungen';
      btn.setAttribute('aria-label', 'Einstellungen');
      btn.innerHTML = `${icon('einstellungen')}<span class="btn-text">Einstellungen</span>`;
    }
    const sheetBtn = document.querySelector('#more-sheet [data-sheet-click="look-open"]');
    if (sheetBtn) sheetBtn.innerHTML = `${icon('einstellungen')}<span>Einstellungen</span>`;
    document.querySelector('#more-sheet .sheet-lang')?.setAttribute('hidden', '');
    document.documentElement.classList.add('has-settings');
  });
})();
