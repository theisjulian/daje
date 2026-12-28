/* Nur für .github/workflows/ios-simulator.yml: läuft in der echten App im Simulator, öffnet nacheinander die Ansichten,
   sammelt Fehler und schreibt nach jedem Schritt eine Datei in den Dokumentenordner der App. Nie in der ausgelieferten App. */
(() => {
  const errs = [];
  addEventListener('error', e => errs.push('error: ' + (e.message || (e.target && (e.target.src || e.target.href)) || '?')), true);
  addEventListener('unhandledrejection', e => errs.push('rejection: ' + ((e.reason && e.reason.message) || e.reason)));
  // Datenbank im Test nie ansprechen (Startabfrage der Korrekturen, Konto)
  const gf = window.fetch;
  window.fetch = (u, o) => (/supabase\.co/.test(String((u && u.url) || u)) ? Promise.reject(new Error('im Test gesperrt')) : gf.call(window, u, o));
  const cap = window.Capacitor;
  const write = (path, data) => cap.nativePromise('Filesystem', 'writeFile', { path, data, directory: 'DOCUMENTS', encoding: 'utf8' });
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const until = async (f, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (f()) return true; } catch {} await wait(100); } return false; };
  const zu = () => document.querySelectorAll('dialog[open]').forEach(d => d.close());
  const STEPS = [
    ['start', () => nav('start')],
    ['grammatik', () => nav('grammatik')],
    ['uebung', () => openListening('g-ecco1-artikel-sg-l1')],
    ['uebung-korrigiert', () => { document.querySelectorAll('#listening-form select').forEach(e => { e.selectedIndex = 1; e.dispatchEvent(new Event('change', { bubbles: true })); }); document.querySelector('#listening-form .checkbar [type=submit]').click(); }],
    ['wortschatz', () => nav('vokabeln')],
    ['karten', () => { nav('lernen'); config.mode = 'cards'; document.querySelector('[data-action="start"]').click(); }],
    ['verben', () => nav('verben')],
    ['zahlen', () => nav('zahlen')],
    ['hoeren', () => nav('hoeren')],
    ['video', async () => { openListening('eigen-roma-monumenti-e-luoghi-fa-4c9x'); await wait(800); loadYouTube(findTask('eigen-roma-monumenti-e-luoghi-fa-4c9x'), 5); await wait(9000); document.querySelector('#main iframe').scrollIntoView({ block: 'center' }); }],
    ['suche', () => nav('suche')],
    ['konto', () => { nav('start'); showTheisAccountSb(); }],
    ['rechtliches', () => nav('quellen')],
    ['einstellungen', () => { nav('start'); openSettings(); }],
    ['lehrkraft', () => { setPortalAudience('teach'); nav('start'); }]
  ];
  addEventListener('load', async () => {
    const res = { ua: navigator.userAgent, breite: innerWidth, hoehe: innerHeight, plugins: (cap.PluginHeaders || []).map(h => h.name), online: navigator.onLine, schritte: [] };
    await wait(6000);
    document.querySelector('.intro')?.remove();
    res.safeTop = getComputedStyle(document.documentElement).paddingTop;
    for (let i = 0; i < STEPS.length; i++) {
      const [name, f] = STEPS[i];
      const vorher = errs.length;
      let fehler = '';
      zu();
      try { await f(); } catch (e) { fehler = String(e.message || e); }
      await wait(1800);
      const d = document.querySelector('dialog[open]') || document.getElementById('main');
      res.schritte.push({ name, fehler, errs: errs.slice(vorher), text: (d.innerText || '').trim().length, quer: document.documentElement.scrollWidth - innerWidth });
      await write('schritt-' + String(i + 1).padStart(2, '0') + '-' + name + '.txt', 'ok');
      await wait(5000);
    }
    zu();
    // native Funktionen, soweit ohne Tippen prüfbar
    const nat = {};
    const tu = async (k, p) => { try { nat[k] = JSON.stringify(await Promise.race([p(), wait(5000).then(() => 'Zeitüberschreitung')])) || 'ok'; } catch (e) { nat[k] = 'FEHLER ' + (e.message || e); } };
    await tu('haptik', () => cap.nativePromise('Haptics', 'impact', { style: 'LIGHT' }));
    await tu('mitteilungen', () => cap.nativePromise('LocalNotifications', 'checkPermissions', {}));
    await tu('teilen', () => cap.nativePromise('Share', 'canShare', {}));
    await tu('statusleiste', () => cap.nativePromise('StatusBar', 'getInfo', {}));
    res.stimmen = (window.speechSynthesis?.getVoices() || []).filter(v => /^it/i.test(v.lang)).map(v => v.name);
    await tu('drucken', async () => { cap.nativePromise('DajeDruck', 'drucken', { titel: 'Test' }).catch(e => errs.push('drucken: ' + e.message)); await wait(3500); return 'geöffnet'; });
    res.nativ = nat;
    res.errs = errs;
    await write('schritt-90-drucken.txt', 'ok');
    await wait(5000);
    await write('ergebnis.json', JSON.stringify(res, null, 1));
  });
})();
