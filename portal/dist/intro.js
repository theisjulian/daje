/*
 * daje · Startanimation („Was heißt daje?“).
 * Das Icon-„d“ zeichnet sich, der goldene Punkt springt hinein, darunter erscheinen „daje“, die Lautschrift
 * [ˈdaːje] und die Bedeutung: römisch (romanesco) für italienisch „dai!“ – Los! Auf geht’s! Komm schon!
 *
 * Läuft als einziges Skript synchron gleich nach <body>, damit der erste Frame vor der App-Oberfläche steht
 * (kein Aufblitzen). Es legt nur eine Ebene über die Seite; die App lädt dahinter ungestört weiter. Die
 * Bewegung beginnt erst, wenn die App-Skripte gelaufen sind (DOMContentLoaded), damit nichts ruckelt.
 *
 * Bild: Abendhimmel in den Icon-Farben wie der native Startbildschirm; die goldene Sonne sinkt hinter Rom
 * (Kolosseum, Peterskuppel, Schirmpinien, selbst gezeichnet).
 *
 * Wann sie kommt: beim ersten Start und nach einer neuen Fassung (VERSION erhöhen). In der App (auch als
 * Home-Bildschirm-App) zusätzlich beim ersten Öffnen jedes Tages ganz (≈ 2,5 s) und bei weiteren Starten am selben
 * Tag als kurzer Auftakt ohne Text (≈ 1 s). Im Browser nicht bei jedem Besuch. Nie beim Neuladen innerhalb einer
 * Sitzung, in Klassensitzungen, Aufgabenlinks, eingebetteten Ansichten, beim Drucken, in Tests
 * (window.DAJE_E2E oder automatisierter Browser) und nie ohne nutzbaren localStorage (sonst käme sie bei jedem
 * Laden). Vorschau: ?intro=1 erzwingt sie, ?intro=native zeigt die Fassung nach dem nativen Splash (iOS/iPadOS),
 * ?intro=kurz den kurzen Auftakt.
 * Eigener Schlüssel daje-intro-v1: { v: Fassung, t: letzte Vorführung, l: letzter Besuch } (beides ms).
 * Native App: siehe uebergabe/START-ANIMATION.md.
 */
(function () {
  'use strict';
  const KEY = 'daje-intro-v1';
  const VERSION = 2; // bei einer neuen App-Fassung erhöhen, dann sehen alle die Animation genau einmal
  const q = new URLSearchParams(location.search);
  const force = q.get('intro');
  const cap = window.Capacitor;
  const native = force === 'native' || force === 'kurz' || !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const app = native || navigator.standalone === true || !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  const now = Date.now();
  let kurz = force === 'kurz';

  const blocked = () => {
    if (force === '0') return true;
    if (force === '1' || force === 'native' || force === 'kurz') return false;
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
    // Neuladen innerhalb derselben Sitzung ist kein Öffnen der App
    let schon = false;
    try {
      schon = sessionStorage.getItem(KEY) === '1';
      sessionStorage.setItem(KEY, '1');
    } catch {}
    const neu = !rec || rec.v !== VERSION;
    const heute = !!rec && new Date(rec.t || 0).toDateString() === new Date(now).toDateString();
    const show = neu || (app && !schon);
    kurz = show && !neu && heute;
    if (show && !kurz) {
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
    '</defs><g class="intro-tile"><rect width="1024" height="1024" rx="228" fill="url(#di-bg)"/><rect width="1024" height="1024" rx="228" fill="url(#di-sun)"/>' +
    '<rect width="1024" height="1024" rx="228" fill="url(#di-glow)"/><rect x="4" y="4" width="1016" height="1016" rx="224" fill="none" stroke="url(#di-edge)" stroke-width="8"/></g>' +
    // Schatten als breitere Linie statt Filter: Safari zeichnet SVG-Filter unscharf
    '<g fill="none" stroke="#1a0b3a" stroke-opacity=".14" stroke-width="124" stroke-linecap="round" transform="translate(0 16)"><path class="intro-bowl" pathLength="1" d="M570.8 471.2A168 168 0 0 0 333.2 708.8A168 168 0 0 0 570.8 471.2"/><path class="intro-stem" pathLength="1" d="M620 250v508"/></g>' +
    '<g fill="none" stroke="url(#di-ink)" stroke-width="104" stroke-linecap="round">' +
    // Bogen beginnt oben rechts am Stamm und läuft wie mit der Hand gegen den Uhrzeigersinn herum.
    '<path class="intro-bowl" pathLength="1" d="M570.8 471.2A168 168 0 0 0 333.2 708.8A168 168 0 0 0 570.8 471.2"/>' +
    '<path class="intro-stem" pathLength="1" d="M620 250v508"/></g>' +
    '<circle class="intro-dot" cx="744" cy="262" r="56" fill="url(#di-dot)"/></svg>';

  // Rom im Gegenlicht (viewBox 1200 × 300, Boden y = 300). Die Bögen sind ausgespart, der Himmel leuchtet hindurch.
  const bogen = (x, y, b, h) => `M${x} ${y}v${-(h - b / 2)}a${b / 2} ${b / 2} 0 0 1 ${b} 0v${h - b / 2}z`;
  const boegen = (y, h, n, von = 0) => Array.from({ length: n - von }, (_, i) => bogen(+(338 + (i + von) * 24.4).toFixed(1), y, 13, h)).join('');
  const pinie = (x, y, k) =>
    `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-4 0C-2-34-3-62-6-86L-26-108-22-111-3-92 0-112H5L5-92 24-112 28-108 8-84C6-60 6-32 8 0Z"/>` +
    '<path d="M-70-108C-74-124-60-134-46-133-38-150-14-156 0-149 16-157 40-150 47-134 62-134 74-123 70-108 44-100-44-100-70-108Z"/></g>';
  const rom =
    '<svg class="intro-rom" viewBox="0 0 1200 300" aria-hidden="true" focusable="false">' +
    '<g class="intro-fern"><path d="M-2600 300V236C-1900 200-1300 246-700 222-300 206 0 244 260 226 420 216 600 236 690 232H960C1100 220 1300 238 1600 224 2200 206 2900 240 3800 222V300Z"/>' +
    // Peterskuppel mit Tambour, Laterne und Kreuz
    '<path d="M706 236V206H894V236ZM738 206V170H862V206ZM746 170C748 122 772 92 792 84V68H808V84C828 92 852 122 854 170ZM789 68L800 52 811 68ZM798.500 54V34H801.500V54ZM794 40H806V43H794Z"/>' +
    '<path d="M700 206C700 192 708 184 716 184S732 192 732 206ZM868 206C868 192 876 184 884 184S900 192 900 206Z"/></g>' +
    '<g class="intro-nah"><path fill-rule="evenodd" d="M322 288V146C400 136 470 136 520 144L532 158 526 166 546 176 562 172 570 194C592 197 610 201 624 206V288Z' +
    boegen(278, 34, 12) + boegen(236, 27, 12) + boegen(200, 24, 9) +
    [0, 2, 4, 6].map(i => `M${344 + i * 26} 160h7v8h-7z`).join('') +
    '"/><path d="M-2600 300V282C-1500 268-700 288 0 278 200 272 320 280 640 280 800 282 960 272 1200 279 1900 290 2700 272 3800 282V300Z"/>' +
    pinie(262, 282, 0.82) + pinie(214, 284, 0.6) + pinie(700, 284, 0.62) + pinie(938, 284, 0.95) + pinie(1010, 284, 0.68) + pinie(-60, 284, 0.8) + pinie(1290, 284, 0.75) +
    '</g></svg>';

  const el = document.createElement('div');
  el.className = 'intro' + (native ? ' is-native' : '') + (reduce ? ' is-calm' : '') + (kurz ? ' is-kurz' : '');
  el.dataset.tone = tone;
  el.innerHTML =
    '<div class="intro-splash" aria-hidden="true"></div><div class="intro-abend" aria-hidden="true"></div>' +
    '<div class="intro-szene" aria-hidden="true"><i class="intro-sonne"></i>' +
    rom +
    '</div>' +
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
    '<span class="intro-gloss"><span class="g1">Los!</span> <span class="g2">Auf geht’s!</span> <span class="g3">Komm schon!</span></span></p>' +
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
  const FLY = 520;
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
    const mark = el.querySelector('.intro-mark');
    const stage = el.querySelector('.intro-stage');
    const cs = getComputedStyle(el);
    const oben = parseFloat(cs.paddingTop) || 0;
    const mitte = oben + (el.clientHeight - oben - (parseFloat(cs.paddingBottom) || 0)) / 2;
    el.style.setProperty('--lift', (mitte - (stage.offsetTop + mark.offsetTop + mark.offsetHeight / 2)).toFixed(1) + 'px');
    requestAnimationFrame(() => {
      el.classList.add('is-playing');
      try {
        const splash = cap && cap.Plugins && cap.Plugins.SplashScreen;
        if (splash && splash.hide) splash.hide({ fadeOutDuration: 0 });
      } catch {}
      timers.push(
        setTimeout(() => {
          const sr = el.querySelector('.intro-sr');
          if (sr && !kurz) sr.textContent = 'daje, gesprochen [ˈdaːje]: römisch für „dai!“ – Los! Auf geht’s! Komm schon!';
        }, 200)
      );
      timers.push(setTimeout(() => leave(false), kurz ? 620 : reduce ? 2100 : native ? 2060 : 2200));
    });
  }
  const ready = () => fontReady.then(() => requestAnimationFrame(start));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, { once: true });
  else ready();
  timers.push(setTimeout(start, 1800)); // sehr langsame Geräte: nicht ewig auf die App warten
})();
