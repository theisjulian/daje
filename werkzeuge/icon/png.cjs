// Erzeugt die App-Icons aus den SVG-Vorlagen in diesem Ordner.
// Aufruf: node werkzeuge/icon/png.cjs   (Ausgabe nach portal/dist/assets)
// final.svg = abgerundet (Favicon, App-Zeichen), full.svg = randlos (iOS rundet selbst), mask.svg = Inhalt in der Schutzzone (Android).
const path = require('path');
const fs = require('fs');
const { chromium } = require(path.join(__dirname, '../../portal/node_modules/playwright'));
const dir = __dirname;
const assets = path.join(__dirname, '../../portal/dist/assets');
(async () => {
  const b = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const out = [['final.svg', 32, 'favicon-32.png'], ['final.svg', 256, 'daje-icon.png'], ['final.svg', 512, 'daje-icon-512.png'], ['mask.svg', 512, 'daje-icon-maskable.png'], ['full.svg', 180, 'apple-touch-icon.png']];
  for (const [f, s, n] of out) {
    const p = await b.newPage({ viewport: { width: s, height: s } });
    const src = fs.readFileSync(path.join(dir, f)).toString('base64');
    await p.setContent(`<style>html,body{margin:0;background:transparent}</style><img src="data:image/svg+xml;base64,${src}" width=${s} height=${s} style="display:block">`);
    await p.screenshot({ path: path.join(assets, n), omitBackground: true });
    await p.close();
  }
  fs.writeFileSync(path.join(assets, 'daje-icon.svg'), fs.readFileSync(path.join(dir, 'final.svg'), 'utf8').replace(/\n+/g, ' '));
  await b.close();
  console.log('Icons erzeugt.');
})();
