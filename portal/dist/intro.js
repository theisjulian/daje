/*
 * daje · Startanimation („Was heißt daje?“).
 * Das Icon-„d“ zeichnet sich, der goldene Punkt springt hinein, darunter erscheinen „daje“, die Lautschrift
 * [ˈdaːje] und die Bedeutung: römisch (romanesco) für italienisch „dai!“ – Los! Auf geht’s! Komm schon!
 *
 * Läuft als einziges Skript synchron gleich nach <body>, damit der erste Frame vor der App-Oberfläche steht
 * (kein Aufblitzen). Es legt nur eine Ebene über die Seite; die App lädt dahinter ungestört weiter. Die
 * Bewegung beginnt erst, wenn die App-Skripte gelaufen sind (DOMContentLoaded), damit nichts ruckelt.
 *
 * Wann sie kommt: beim ersten Start und nach einer neuen Fassung (VERSION erhöhen), sonst nie – auch nicht nach
 * langer Pause (UI9-22, Build 9: Lernende, die nur vor Schulaufgaben üben, sahen sie sonst fast jedes Mal). Nie in Klassensitzungen, Aufgabenlinks, eingebetteten Ansichten, beim Drucken, in Tests
 * (window.DAJE_E2E oder automatisierter Browser) und nie ohne nutzbaren localStorage (sonst käme sie bei jedem
 * Laden). Vorschau: ?intro=1 erzwingt sie, ?intro=native zeigt die Fassung nach dem nativen Splash (iOS/iPadOS).
 * Eigener Schlüssel daje-intro-v1: { v: Fassung, t: letzte Vorführung, l: letzter Besuch } (beides ms).
 * Native App: siehe uebergabe/START-ANIMATION.md.
 */
(function () {
  'use strict';
  const KEY = 'daje-intro-v1';
  const VERSION = 1; // bei einer neuen App-Fassung erhöhen, dann sehen alle die Animation genau einmal
  const q = new URLSearchParams(location.search);
  const force = q.get('intro');
  const cap = window.Capacitor;
  const native = force === 'native' || !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const now = Date.now();

  const blocked = () => {
    if (force === '0') return true;
    if (force === '1' || force === 'native') return false;
    if (window.DAJE_E2E || navigator.webdriver) return true;
    if (['k', 'aufgabe', 'klasse', 'embed', 'druck', 'print'].some(p => q.has(p))) return true;
    if (/aufgabe/i.test(location.hash)) return true;
    if (window.matchMedia && matchMedia('print').matches) return true;
    return false;
  };
  const decide = () => {
    if (blocked()) return false;
    if (force) return true;
    let rec = null;
    try {
      rec = JSON.parse(localStorage.getItem(KEY) || 'null');
      localStorage.setItem(KEY, JSON.stringify({ v: rec ? rec.v : 0, t: rec ? rec.t : 0, l: now }));
    } catch {
      return false; // ohne Speicher lieber nie als bei jedem Laden
    }
    const show = !rec || rec.v !== VERSION;
    if (show) {
      try {
        localStorage.setItem(KEY, JSON.stringify({ v: VERSION, t: now, l: now }));
      } catch {}
    }
    return show;
  };
  if (!decide()) return;

  // Hell oder dunkel wie die App (eigene Wahl in „Darstellung“, sonst das Gerät); nur lesen, nie schreiben.
  let tone = 'light';
  try {
    const look = JSON.parse(localStorage.getItem('ecco-look-v1') || '{}') || {};
    const ap = look.appearance;
    tone = ap === 'dark' || ap === 'light' ? ap : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    tone = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // Icon wie assets/daje-icon.svg, aber in Teilen (d-Bogen, d-Stamm, Punkt) und mit eigenen ids.
  const icon =
    '<svg class="intro-icon" viewBox="0 0 1024 1024" aria-hidden="true" focusable="false"><defs>' +
    '<linearGradient id="di-bg" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#2a1d6a"/><stop offset=".52" stop-color="#7b2b8e"/><stop offset="1" stop-color="#ea5a6c"/></linearGradient>' +
    '<radialGradient id="di-sun" cx=".8" cy=".92" r=".62"><stop offset="0" stop-color="#ffb46a" stop-opacity=".9"/><stop offset="1" stop-color="#ffb46a" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="di-glow" cx=".18" cy=".04" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".24"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="di-ink" gradientUnits="userSpaceOnUse" x1="0" y1="200" x2="0" y2="810"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#ffe2d4"/></linearGradient>' +
    '<radialGradient id="di-dot" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#ffe3a3"/><stop offset=".6" stop-color="#ffbe5c"/><stop offset="1" stop-color="#f59a3c"/></radialGradient>' +
    '<linearGradient id="di-edge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".25" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    '<filter id="di-sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="18" stdDeviation="22" flood-color="#1a0b3a" flood-opacity=".42"/></filter>' +
    '</defs><g class="intro-tile"><rect width="1024" height="1024" rx="228" fill="url(#di-bg)"/><rect width="1024" height="1024" rx="228" fill="url(#di-sun)"/>' +
    '<rect width="1024" height="1024" rx="228" fill="url(#di-glow)"/><rect x="4" y="4" width="1016" height="1016" rx="224" fill="none" stroke="url(#di-edge)" stroke-width="8"/></g>' +
    '<g filter="url(#di-sh)" fill="none" stroke="url(#di-ink)" stroke-width="104" stroke-linecap="round">' +
    // Bogen beginnt oben rechts am Stamm und läuft wie mit der Hand gegen den Uhrzeigersinn herum.
    '<path class="intro-bowl" pathLength="1" d="M570.8 471.2A168 168 0 0 0 333.2 708.8A168 168 0 0 0 570.8 471.2"/>' +
    '<path class="intro-stem" pathLength="1" d="M620 250v508"/></g>' +
    '<circle class="intro-dot" cx="744" cy="262" r="56" fill="url(#di-dot)" filter="url(#di-sh)"/></svg>';

  const el = document.createElement('div');
  el.className = 'intro' + (native ? ' is-native' : '') + (reduce ? ' is-calm' : '');
  el.dataset.tone = tone;
  el.innerHTML =
    '<div class="intro-bg" aria-hidden="true"><i class="intro-aura a"></i><i class="intro-aura b"></i><i class="intro-aura c"></i></div>' +
    '<div class="intro-splash" aria-hidden="true"></div>' +
    '<div class="intro-stage" aria-hidden="true">' +
    '<div class="intro-mark"><i class="intro-shadow"></i><i class="intro-flash"></i>' +
    icon +
    '</div>' +
    '<div class="intro-copy">' +
    '<p class="intro-word" lang="it">' +
    ['d', 'a', 'j', 'e'].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('') +
    '</p>' +
    '<p class="intro-ipa"><i class="intro-rule"></i><span><span class="intro-ipa-b">[</span>ˈdaːje<span class="intro-ipa-b">]</span></span><i class="intro-rule"></i></p>' +
    '<p class="intro-mean"><span class="intro-eyebrow">Römisch für <i lang="it">„dai!“</i></span>' +
    '<span class="intro-gloss"><span class="g1">Los!</span><span class="g2">Auf geht’s!</span><span class="g3">Komm schon!</span></span></p>' +
    '</div></div>' +
    '<p class="intro-sr" aria-live="polite"></p>';
  document.body.insertBefore(el, document.body.firstChild);
  const root = document.documentElement;
  root.classList.add('intro-active');

  // Schrift der Wortmarke früh anstoßen, damit die Maße beim Start stimmen.
  const fontReady =
    document.fonts && document.fonts.load
      ? Promise.race([document.fonts.load('600 80px SG'), new Promise(r => setTimeout(r, 350))]).catch(() => {})
      : Promise.resolve();

  let done = false;
  let leaving = false;
  const timers = [];
  let target = null;
  function finish() {
    if (done) return;
    done = true;
    timers.forEach(clearTimeout);
    // Fokus nie in der entfernten Ebene lassen: liegt er nirgends, bleibt er am Dokumentanfang (Tab führt
    // zuerst zu „Zum Inhalt“). Wurde inzwischen etwas in der App fokussiert, bleibt es dabei.
    if (document.activeElement && el.contains(document.activeElement)) document.activeElement.blur();
    if (target) target.style.removeProperty('opacity');
    el.remove();
    root.classList.remove('intro-active');
    removeEventListener('keydown', onKey, true);
    try {
      document.dispatchEvent(new CustomEvent('daje:intro-ende'));
    } catch {}
  }
  // Ziel für den Abflug: das Icon der Willkommensseite oder das kleine daje-Zeichen in der Kopfzeile,
  // wenn es gerade sichtbar ist. Dann fliegt unser Icon genau dorthin und wird dort zum echten Icon.
  function findTarget() {
    for (const t of [...document.querySelectorAll('.gate-icon'), ...document.querySelectorAll('.daje-mark')]) {
      if (el.contains(t)) continue;
      const r = t.getBoundingClientRect();
      if (r.width > 8 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth && getComputedStyle(t).visibility !== 'hidden') return t;
    }
    return null;
  }
  function flyTo(t) {
    const mark = el.querySelector('.intro-mark');
    if (!mark || !mark.animate) return false;
    const a = mark.getBoundingClientRect();
    const b = t.getBoundingClientRect();
    const m = getComputedStyle(t).transform;
    let rot = 0;
    const mm = m && m !== 'none' ? m.match(/matrix\(([^,]+),\s*([^,]+)/) : null;
    if (mm) rot = (Math.atan2(parseFloat(mm[2]), parseFloat(mm[1])) * 180) / Math.PI;
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const sc = (t.offsetWidth || b.width) / mark.offsetWidth;
    t.style.setProperty('opacity', '0');
    mark.animate([{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg) scale(${sc})` }], {
      duration: FLY,
      easing: 'cubic-bezier(0.6, 0, 0.2, 1)',
      fill: 'forwards'
    });
    return true;
  }
  const FLY = 560;
  function leave(quick) {
    if (leaving) return;
    leaving = true;
    timers.forEach(clearTimeout);
    root.classList.remove('intro-active');
    let ms = 300;
    if (quick || reduce || !started) el.classList.add('is-skipping');
    else {
      target = findTarget();
      el.classList.add('is-leaving');
      if (target && flyTo(target)) ms = FLY;
      else {
        target = null;
        el.classList.add('is-noland');
        ms = 480;
      }
    }
    timers.push(setTimeout(finish, ms + 20));
  }
  function onKey(e) {
    if (e.key === 'Tab') return leave(true); // Tab darf gleich weiter in die App
    if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    leave(true);
  }
  el.addEventListener('pointerdown', e => {
    e.preventDefault();
    leave(true);
  });
  el.addEventListener('click', e => e.preventDefault());
  addEventListener('keydown', onKey, true);

  let started = false;
  function start() {
    if (started || leaving) return;
    started = true;
    // Der Stapel steht anfangs mit dem Icon genau in der Bildmitte (wie der native Splash) und hebt sich dann.
    const copy = el.querySelector('.intro-copy');
    const lift = copy ? (copy.offsetHeight + parseFloat(getComputedStyle(copy).marginTop || 0)) / 2 : 0;
    el.style.setProperty('--lift', Math.round(lift) + 'px');
    requestAnimationFrame(() => {
      el.classList.add('is-playing');
      try {
        const splash = cap && cap.Plugins && cap.Plugins.SplashScreen;
        if (splash && splash.hide) splash.hide({ fadeOutDuration: 0 });
      } catch {}
      timers.push(
        setTimeout(() => {
          const sr = el.querySelector('.intro-sr');
          if (sr) sr.textContent = 'daje, gesprochen [ˈdaːje]: römisch für „dai!“ – Los! Auf geht’s! Komm schon!';
        }, 200)
      );
      timers.push(setTimeout(() => leave(false), reduce ? 2000 : native ? 1980 : 2150));
    });
  }
  const ready = () => fontReady.then(() => requestAnimationFrame(start));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, { once: true });
  else ready();
  timers.push(setTimeout(start, 1800)); // sehr langsame Geräte: nicht ewig auf die App warten
})();
