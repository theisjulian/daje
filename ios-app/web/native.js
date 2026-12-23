/*
 * daje · Anpassungen für die iPhone-/iPad-App (Capacitor). Nur in der App-Kopie (ios-app/www) eingebunden,
 * die Webfassung lädt diese Datei nie. web-kopieren.cjs setzt sie synchron in <head>, vor alle App-Skripte.
 *
 *  - window.DAJE_WEB_URL: Adresse der Webfassung. Geteilte Links, QR-Codes und E-Mail-Links (Bestätigung,
 *    Passwort zurücksetzen) zeigen dorthin, nicht auf capacitor://localhost. YouTube läuft über yt.html dort.
 *  - Nativer Startbildschirm: intro.js blendet ihn aus, wenn die Startanimation läuft; sonst diese Datei.
 *  - Statusleiste (Uhr, Akku) hell oder dunkel passend zur Darstellung der App.
 *  - Fremde Links (YouTube, Quellen, theisapps.de) öffnen in Safari außerhalb der App (Build 10, R10-09): kein Web-Browser
 *    in der App, mit dem man von YouTube aus beliebig weitersurfen kann (Altersfreigabe „Unrestricted Web Access“).
 *  - Tastatur (Build 10, R10-06, Plugin @capacitor/keyboard): ohne Leiste „∧ ∨ Fertig“ über der Tastatur; die Ansicht
 *    wird nativ verkleinert statt verschoben (capacitor.config.json: Keyboard.resize = native).
 *  - Dateien (PDF, Arbeitsblatt, Sicherung, Übungsdatei) gehen über das Teilen-Menü von iOS
 *    („In Dateien sichern“, AirDrop, Mail, Drucken), denn WKWebView lädt keine Dateien herunter.
 *  - Drucken: window.print() ruft den iOS-Druckdialog (eigenes Plugin DajeDruck in ios/App/App/DajeDruck.swift).
 *  - Links teilen: neben „Link kopieren“ ein Knopf „Teilen …“ (Teilen-Menü von iOS: Nachrichten, Mail, AirDrop …).
 *  - Haptik: window.dajeHaptik(art) für richtig / falsch / teilweise / Karte umdrehen / auswahl (Aufrufe in app.js,
 *    portal.js, verbs.js, zahlen.js, shell.js; im Web ist window.dajeHaptik nicht belegt, die Aufrufe tun dort nichts).
 *  - Tägliche Erinnerung (lokale Mitteilung) mit Uhrzeit, in den Einstellungen unter „Üben“ (window.dajeAppSettingsHTML).
 *  - Eigene Dateien, die die Web-App in einem neuen Fenster öffnet (Lizenztexte, CILS-Aufträge als .md), zeigt die
 *    Safari-Ansicht von der Webfassung; WKWebView öffnet target="_blank" sonst nicht.
 *  - iPhone: Klasse native-phone (Beamer-Ansicht nur auf dem iPad, dort mit AirPlay/Bildschirm am Kabel sinnvoll).
 */
(function () {
  'use strict';
  const cap = window.Capacitor;
  if (!cap || typeof cap.isNativePlatform !== 'function' || !cap.isNativePlatform()) return;
  const root = document.documentElement;
  const WEB = 'https://daje.theisapps.de/';
  window.DAJE_NATIVE = true;
  window.DAJE_WEB_URL = WEB;
  root.classList.add('native-app');
  if (/iPhone|iPod/.test(navigator.userAgent)) root.classList.add('native-phone');

  // Ohne Bundler gibt es kein @capacitor/core im Web-Code und damit keine fertigen Capacitor.Plugins.*.
  // Die native Brücke (von iOS vor jedem Skript eingespielt) bietet aber nativePromise(plugin, methode, optionen).
  // Hier entstehen schlanke Stellvertreter für die genutzten Plugins, damit z. B. intro.js
  // Capacitor.Plugins.SplashScreen.hide() aufrufen kann.
  const call = (plugin, method, arg) => {
    try {
      if (typeof cap.nativePromise !== 'function') return Promise.reject(new Error('Capacitor-Brücke fehlt'));
      return cap.nativePromise(plugin, method, arg || {});
    } catch (err) {
      return Promise.reject(err);
    }
  };
  const PLUGINS = {
    SplashScreen: ['show', 'hide'],
    StatusBar: ['setStyle', 'show', 'hide', 'getInfo'],
    Browser: ['open', 'close'],
    Filesystem: ['writeFile', 'deleteFile', 'getUri'],
    Share: ['share', 'canShare'],
    Haptics: ['impact', 'notification', 'selectionStart', 'selectionChanged'],
    LocalNotifications: ['schedule', 'cancel', 'getPending', 'checkPermissions', 'requestPermissions'],
    Keyboard: ['setAccessoryBarVisible', 'setResizeMode', 'hide'],
    DajeDruck: ['drucken']
  };
  const plugins = (cap.Plugins = cap.Plugins || {});
  Object.keys(PLUGINS).forEach(name => {
    if (plugins[name]) return;
    const available = (cap.PluginHeaders || []).some(h => h && h.name === name);
    if (!available) return;
    const proxy = {};
    PLUGINS[name].forEach(m => (proxy[m] = arg => call(name, m, arg)));
    plugins[name] = proxy;
  });

  /* ---------- Statusleiste ---------- */
  // Style.Dark = helle Schrift (für dunklen Grund), Style.Light = dunkle Schrift (für hellen Grund).
  // Solange der native Startbildschirm (dunkler Verlauf) steht, bleibt die Schrift hell (capacitor.config: DARK).
  function tone() {
    const intro = document.querySelector('.intro');
    if (intro && intro.dataset.tone) return intro.dataset.tone;
    return root.dataset.theme === 'dark' ? 'dark' : 'light';
  }
  let barReady = false;
  let lastBar = 'dark';
  function bar() {
    if (!barReady) return;
    const t = tone();
    if (t === lastBar) return;
    lastBar = t;
    call('StatusBar', 'setStyle', { style: t === 'dark' ? 'DARK' : 'LIGHT' }).catch(() => {});
  }
  function barNow() {
    barReady = true;
    bar();
  }
  new MutationObserver(() => bar()).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  document.addEventListener('daje:intro-ende', barNow);

  /* ---------- Nativer Startbildschirm ---------- */
  function hideSplash(ms) {
    call('SplashScreen', 'hide', { fadeOutDuration: ms }).catch(() => {});
  }
  document.addEventListener('DOMContentLoaded', () => {
    const intro = document.querySelector('.intro');
    if (intro) {
      // intro.js blendet den Splash im ersten Frame der Animation aus (Klasse is-playing); der Verlauf zieht sich
      // dann in 560 ms zurück. Etwa zur Hälfte wechselt die Statusleiste zur Farbe des Grunds.
      const mo = new MutationObserver(() => {
        if (!intro.classList.contains('is-playing') && intro.isConnected) return;
        mo.disconnect();
        setTimeout(barNow, 300);
      });
      mo.observe(intro, { attributes: true, attributeFilter: ['class'] });
    } else {
      barNow();
      requestAnimationFrame(() => hideSplash(220));
    }
  });
  setTimeout(() => {
    hideSplash(220); // Sicherheitsnetz, falls etwas hängt
    barNow();
  }, 4000);

  /* ---------- Tastatur ---------- */
  // Das Plugin blendet die Zubehörleiste schon beim Laden aus (hideFormAccessoryBar = YES); hier zur Sicherheit noch einmal.
  if ((cap.PluginHeaders || []).some(h => h && h.name === 'Keyboard')) call('Keyboard', 'setAccessoryBarVisible', { isVisible: false }).catch(() => {});

  /* ---------- Fremde Links ---------- */
  // Build 10 (R10-09): fremde Seiten in Safari außerhalb der App. window.open landet in Capacitors
  // WebViewDelegationHandler (createWebViewWith → UIApplication.shared.open), also im Standardbrowser.
  function openExternal(href) {
    window.open(href, '_blank');
  }
  // Eigene Dateien der Webfassung (Lizenztexte, CILS-Aufträge) ohne weiterführende Links: weiter in der Safari-Ansicht.
  function openOwnFile(href) {
    call('Browser', 'open', { url: href }).catch(() => window.open(href, '_blank'));
  }
  // Auf window (nach allen document-Handlern der App), damit eigene Klick-Logik der App Vorrang hat.
  window.addEventListener('click', e => {
    if (e.defaultPrevented || e.button > 0) return;
    const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || a.hasAttribute('download')) return;
    let u;
    try {
      u = new URL(a.getAttribute('href'), location.href);
    } catch {
      return;
    }
    if ((u.protocol === 'https:' || u.protocol === 'http:') && u.origin !== location.origin) {
      e.preventDefault();
      openExternal(u.href);
    } else if (u.origin === location.origin && a.target === '_blank') {
      // eigene Datei in neuem Fenster (z. B. vendor/…LICENSE.txt, imports/cils/….md): aus der Webfassung zeigen
      e.preventDefault();
      openOwnFile(new URL(u.pathname.replace(/^\//, '') + u.search + u.hash, WEB).href);
    }
  });

  /* ---------- Dateien: Teilen-Menü statt Download ---------- */
  function toBase64(blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).replace(/^data:[^,]*,/, ''));
      r.onerror = () => reject(r.error);
      r.readAsDataURL(blob);
    });
  }
  async function shareFile(blob, name) {
    const path = (String(name || 'daje-datei').replace(/[\\/:*?"<>|]+/g, '-').trim() || 'daje-datei').slice(0, 120);
    const data = await toBase64(blob);
    const res = await call('Filesystem', 'writeFile', { path, data, directory: 'CACHE' });
    await call('Share', 'share', { title: path, files: [res.uri] }).catch(err => {
      if (!/cancel/i.test(String((err && err.message) || err))) throw err;
    });
  }
  function fail() {
    if (typeof window.toast === 'function') window.toast('Die Datei konnte nicht geteilt werden. Bitte noch einmal versuchen.');
  }
  function handleDownload(a) {
    const href = a.href;
    const name = a.getAttribute('download') || 'daje-datei';
    // Sofort lesen: die App gibt blob:-Adressen nach ein bis zwei Sekunden wieder frei.
    fetch(href)
      .then(r => r.blob())
      .then(b => shareFile(b, name))
      .catch(err => {
        console.warn(err);
        fail();
      });
  }
  const isDownload = a => a && a.hasAttribute('download') && /^(blob|data):/.test(a.href || '');
  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (isDownload(this)) return handleDownload(this);
    return click.call(this);
  };
  document.addEventListener(
    'click',
    e => {
      const a = e.target && e.target.closest ? e.target.closest('a[download]') : null;
      if (!isDownload(a)) return;
      e.preventDefault();
      handleDownload(a);
    },
    true
  );

  /* ---------- Links teilen ---------- */
  function shareLink(url) {
    return call('Share', 'share', { title: 'daje', url }).catch(err => {
      if (!/cancel/i.test(String((err && err.message) || err))) console.warn(err);
    });
  }
  function addShareButtons(scope) {
    (scope || document).querySelectorAll('[data-qr-copy], #copy-link').forEach(b => {
      if (b.nextElementSibling && b.nextElementSibling.hasAttribute('data-native-share')) return;
      const s = document.createElement('button');
      s.type = 'button';
      s.className = 'button secondary';
      s.setAttribute('data-native-share', '');
      s.textContent = 'Teilen …';
      b.after(s);
    });
  }
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest ? e.target.closest('[data-native-share]') : null;
    if (!b) return;
    const copy = b.previousElementSibling;
    const url = copy && copy.id === 'copy-link' ? (document.getElementById('share-url') || {}).value : copy && copy.dataset.qrCopy;
    if (url) shareLink(url);
  });
  document.addEventListener('DOMContentLoaded', () => {
    addShareButtons();
    let pending = false;
    new MutationObserver(() => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        addShareButtons();
      });
    }).observe(document.body, { childList: true, subtree: true });
  });

  /* ---------- Haptik ---------- */
  // Leicht und sparsam. Build 9 (UI9-15): nicht mehr an „Bewegung reduzieren“ gekoppelt – Haptik folgt der
  // iOS-Einstellung „Systemhaptik“ (iOS schaltet sie dort selbst ab) und ist für viele gerade der Ersatz für Animation.
  // 'auswahl' = Auswahl geändert (Tab, Segment, Chip): UISelectionFeedbackGenerator (selectionStart einmal vorab).
  let selReady = null;
  window.dajeHaptik = function (art) {
    if (art === 'auswahl') {
      if (!selReady) selReady = call('Haptics', 'selectionStart').catch(() => {});
      selReady.then(() => call('Haptics', 'selectionChanged')).catch(() => {});
      return;
    }
    const p =
      art === 'richtig'
        ? call('Haptics', 'notification', { type: 'SUCCESS' })
        : art === 'falsch'
          ? call('Haptics', 'notification', { type: 'WARNING' })
          : art === 'teilweise'
            ? call('Haptics', 'impact', { style: 'MEDIUM' })
            : call('Haptics', 'impact', { style: 'LIGHT' });
    p.catch(() => {});
  };

  /* ---------- Tägliche Erinnerung ---------- */
  const REMIND_KEY = 'daje-erinnerung-v1';
  const REMIND_ID = 7301;
  const hasNotes = () => (cap.PluginHeaders || []).some(h => h && h.name === 'LocalNotifications');
  function remindPrefs() {
    try {
      const r = JSON.parse(localStorage.getItem(REMIND_KEY) || 'null');
      if (r && typeof r.on === 'boolean' && /^\d{2}:\d{2}$/.test(r.time)) return r;
    } catch {}
    return { on: false, time: '18:00' };
  }
  function saveRemind(r) {
    try {
      localStorage.setItem(REMIND_KEY, JSON.stringify(r));
    } catch {}
  }
  function goal() {
    try {
      const g = typeof window.activeProfile === 'function' && window.activeProfile() && window.activeProfile().goal;
      return [5, 10, 20].includes(g) ? g : 10;
    } catch {
      return 10;
    }
  }
  // Build 8: statt einer täglich wiederholten Mitteilung einzelne Mitteilungen für die nächsten 14 Tage
  // (kalendergenau über „on“ mit Jahr/Monat/Tag). Ist das Tagesziel heute schon erreicht, entfällt die heutige
  // (keine Erinnerung nach getaner Arbeit). Neu geplant beim Start, beim Zurückkehren in die App und beim Erreichen des Ziels.
  const REMIND_DAYS = 14,
    REMIND_FIRST = 7310;
  function goalReachedToday() {
    try {
      const p = typeof window.activeProfile === 'function' && window.activeProfile();
      const d = new Date(),
        key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      const h = p && p.history && p.history[key];
      return !!(h && Array.isArray(h.ids) && h.ids.length >= goal());
    } catch {
      return false;
    }
  }
  async function planRemind() {
    const r = remindPrefs();
    const ids = [REMIND_ID]; // alte, täglich wiederholte Mitteilung (bis Build 7) immer entfernen
    for (let i = 0; i < REMIND_DAYS; i++) ids.push(REMIND_FIRST + i);
    await call('LocalNotifications', 'cancel', { notifications: ids.map(id => ({ id })) }).catch(() => {});
    if (!r.on) return;
    const [hour, minute] = r.time.split(':').map(Number);
    const now = new Date(),
      done = goalReachedToday(),
      notifications = [];
    for (let i = 0; i < REMIND_DAYS; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, hour, minute);
      if (i === 0 && (done || d <= now)) continue;
      notifications.push({
        id: REMIND_FIRST + i,
        title: 'Daje!',
        body: goal() + ' Wörter für heute. Eine kleine Runde reicht.',
        schedule: { on: { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate(), hour, minute }, allowWhileIdle: true }
      });
    }
    if (notifications.length) await call('LocalNotifications', 'schedule', { notifications });
  }
  async function remindOn() {
    let perm = await call('LocalNotifications', 'checkPermissions').catch(() => ({}));
    if (perm.display !== 'granted') perm = await call('LocalNotifications', 'requestPermissions').catch(() => ({}));
    if (perm.display !== 'granted') {
      if (typeof window.toast === 'function') window.toast('Mitteilungen sind für daje ausgeschaltet. Du kannst sie in den iOS-Einstellungen unter „daje“ erlauben.');
      return false;
    }
    return true;
  }
  if (hasNotes()) {
    // Platz in den Einstellungen (einstellungen.js ruft das mit seinen eigenen Bausteinen auf).
    window.dajeAppSettingsHTML = (row, pills) => {
      const r = remindPrefs();
      return (
        row('Erinnerung', pills('data-set-remind', [['0', 'aus'], ['1', 'täglich']], r.on ? '1' : '0'), 'Mitteilung, wenn du üben möchtest') +
        (r.on ? row('Uhrzeit', `<input type="time" class="set-time" data-set-remind-time value="${r.time}" aria-label="Uhrzeit der Erinnerung">`) : '')
      );
    };
    document.addEventListener('click', async e => {
      const b = e.target && e.target.closest ? e.target.closest('[data-set-remind]') : null;
      if (!b) return;
      const r = remindPrefs();
      const want = b.dataset.setRemind === '1';
      if (want && !(await remindOn())) return;
      r.on = want;
      saveRemind(r);
      await planRemind().catch(err => console.warn(err));
      if (window.dajeHaptik) window.dajeHaptik('karte');
      if (typeof window.openSettings === 'function') window.openSettings();
    });
    document.addEventListener('change', e => {
      const t = e.target;
      if (!t || !t.matches || !t.matches('[data-set-remind-time]') || !/^\d{2}:\d{2}$/.test(t.value)) return;
      const r = remindPrefs();
      r.time = t.value;
      saveRemind(r);
      planRemind().catch(err => console.warn(err));
    });
    // Beim Start neu planen: Text folgt dem aktuellen Tagesziel.
    addEventListener('load', () => setTimeout(() => planRemind().catch(() => {}), 1500));
    // Tagesziel erreicht (features.js addActivity): heutige Erinnerung streichen; zurück in der App: 14 Tage nachplanen
    addEventListener('daje:tagesziel', () => planRemind().catch(() => {}));
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') planRemind().catch(() => {});
    });
  }

  /* ---------- Drucken ---------- */
  window.print = function () {
    call('DajeDruck', 'drucken', { titel: document.title || 'daje' })
      .catch(err => {
        console.warn(err);
        if (typeof window.toast === 'function') window.toast('Drucken ist gerade nicht möglich.');
      })
      .then(() => {
        try {
          window.dispatchEvent(new Event('afterprint'));
        } catch {}
      });
  };
})();
