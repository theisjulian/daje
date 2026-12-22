// Kopiert die Web-App (portal/dist) nach ios-app/www und bindet dort native.js/native.css ein.
// portal/dist bleibt unverändert; www ist eine reine Arbeitskopie (in .gitignore) und wird bei jedem Lauf neu angelegt.
// Aufruf: node scripts/web-kopieren.cjs   (oder: npm run sync, dann folgt cap sync ios)
'use strict';
const fs = require('fs');
const path = require('path');

const app = path.join(__dirname, '..');
const src = path.join(app, '..', 'portal', 'dist');
const out = path.join(app, 'www');
// Nur fürs Web: Domain-Datei für GitHub Pages, Suchmaschinen, Service Worker (registriert sich ohnehin nur unter https),
// Videohülle yt.html (wird in der App von https://daje.theisapps.de geladen, nicht lokal), versionen.json (nur sw.js).
const SKIP = new Set(['CNAME', 'robots.txt', 'sw.js', 'yt.html', 'versionen.json']);

if (!fs.existsSync(path.join(src, 'index.html'))) throw new Error('portal/dist/index.html fehlt: ' + src);
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(src, out, { recursive: true, filter: f => !(path.dirname(f) === src && SKIP.has(path.basename(f))) && path.basename(f) !== '.DS_Store' });
for (const f of ['native.js', 'native.css']) fs.copyFileSync(path.join(app, 'web', f), path.join(out, f));

const indexFile = path.join(out, 'index.html');
let html = fs.readFileSync(indexFile, 'utf8');
const anchor = '<link rel="stylesheet" href="intro.css">';
if (html.split(anchor).length !== 2) throw new Error('Ankerpunkt für native.js nicht eindeutig in index.html: ' + anchor);
// Synchron und vor allen App-Skripten (auch vor intro.js im <body>), damit DAJE_WEB_URL von Anfang an gilt.
html = html.replace(anchor, anchor + '<link rel="stylesheet" href="native.css"><script src="native.js"></script>');
fs.writeFileSync(indexFile, html);

let n = 0, bytes = 0;
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else { n++; bytes += fs.statSync(p).size; }
  }
})(out);
console.log(`Web-App kopiert: ${n} Dateien, ${(bytes / 1048576).toFixed(1)} MB → ${path.relative(process.cwd(), out) || out}`);
