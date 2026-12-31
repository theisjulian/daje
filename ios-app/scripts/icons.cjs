// Erzeugt App-Icon und Startbildschirm-Bilder der iOS-App aus den Vorlagen der Web-App.
// Aufruf (im Ordner ios-app): node scripts/icons.cjs   – braucht Playwright aus portal/node_modules
// (cd portal && npm install). Vorhandenen Chromium mit CHROMIUM_PATH=/pfad/zu/chromium angeben.
//
//  AppIcon      1024×1024, randlos aus werkzeuge/icon/full.svg, ohne Alphakanal (App-Store-Pflicht)
//  SplashGrund  Verlauf des nativen Startbildschirms, aus der Regel .intro-splash in portal/dist/intro.css
//               (iPhone: 430×932 pt @3x; iPad: 1366×1366 pt @2x, wird je nach Ausrichtung beschnitten)
//  SplashIcon   das Icon genau so, wie die Web-Animation es im ersten Frame der App-Fassung zeigt
//               (?intro=native), samt weichem Schatten; hell und dunkel. Bildkante = 1,32 × Icon-Kante,
//               das Icon sitzt mittig. LaunchScreen.storyboard setzt die Größe auf 1,32 × clamp(104, 27vmin, 208) pt.
'use strict';
const path = require('path');
const fs = require('fs');
const zlib = require('zlib');

const repo = path.join(__dirname, '..', '..');
const dist = path.join(repo, 'portal', 'dist');
const assets = path.join(__dirname, '..', 'ios', 'App', 'App', 'Assets.xcassets');
const { chromium } = require(path.join(repo, 'portal', 'node_modules', 'playwright'));
const PAD = 1.32; // Bildkante im Verhältnis zur Icon-Kante (Schatten reicht bis 114 % nach unten)

// PNG ohne Alphakanal (Farbtyp 2, 8 Bit) aus RGBA-Pixeln.
function pngRGB(width, height, rgba) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 3 + 1)] = 0;
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4, o = y * (width * 3 + 1) + 1 + x * 3;
      raw[o] = rgba[i];
      raw[o + 1] = rgba[i + 1];
      raw[o + 2] = rgba[i + 2];
    }
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

function writeSet(dir, contents, files) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, buf] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), buf);
  fs.writeFileSync(path.join(dir, 'Contents.json'), JSON.stringify(contents, null, 2) + '\n');
}

(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});

  // ---------- App-Icon ----------
  {
    const page = await browser.newPage({ viewport: { width: 1024, height: 1024 } });
    const svg = fs.readFileSync(path.join(repo, 'werkzeuge', 'icon', 'full.svg')).toString('base64');
    const rgba = await page.evaluate(async src => {
      const img = new Image();
      img.src = 'data:image/svg+xml;base64,' + src;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = c.height = 1024;
      const g = c.getContext('2d');
      g.fillStyle = '#2a1d6a'; // nur Sicherheitsgrund; full.svg ist randlos deckend
      g.fillRect(0, 0, 1024, 1024);
      g.drawImage(img, 0, 0, 1024, 1024);
      return Array.from(g.getImageData(0, 0, 1024, 1024).data);
    }, svg);
    await page.close();
    writeSet(
      path.join(assets, 'AppIcon.appiconset'),
      { images: [{ filename: 'AppIcon-1024.png', idiom: 'universal', platform: 'ios', size: '1024x1024' }], info: { author: 'xcode', version: 1 } },
      { 'AppIcon-1024.png': pngRGB(1024, 1024, Uint8Array.from(rgba)) }
    );
  }

  // ---------- Verlauf des Startbildschirms ----------
  const css = fs.readFileSync(path.join(dist, 'intro.css'), 'utf8');
  const rule = css.match(/\.intro-splash\s*\{[^}]*?(background:[^;]+;)/);
  if (!rule) throw new Error('Regel .intro-splash { background: … } nicht in intro.css gefunden');
  const bg = {};
  for (const [key, w, h, scale] of [['compact', 430, 932, 3], ['regular', 1366, 1366, 2]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
    await page.setContent(`<style>html,body{margin:0;height:100%}div{position:fixed;inset:0;${rule[1]}}</style><div></div>`);
    bg[key] = await page.screenshot({ type: 'png' });
    await page.close();
  }
  writeSet(
    path.join(assets, 'SplashGrund.imageset'),
    {
      images: [
        { filename: 'splash-grund-iphone.png', idiom: 'universal', scale: '3x', 'width-class': 'compact' },
        { filename: 'splash-grund-ipad.png', idiom: 'universal', scale: '2x' }
      ],
      info: { author: 'xcode', version: 1 }
    },
    { 'splash-grund-iphone.png': bg.compact, 'splash-grund-ipad.png': bg.regular }
  );

  // ---------- Icon im ersten Frame der App-Fassung ----------
  const files = {};
  const images = [];
  const url = 'file://' + path.join(dist, 'index.html') + '?intro=native';
  for (const tone of ['light', 'dark']) {
    for (const scale of [2, 3]) {
      const page = await browser.newPage({ viewport: { width: 1000, height: 1000 }, deviceScaleFactor: scale, colorScheme: tone });
      await page.addInitScript(t => {
        try {
          localStorage.setItem('ecco-look-v1', JSON.stringify({ appearance: t }));
        } catch {}
      }, tone);
      await page.goto(url);
      await page.waitForSelector('.intro.is-playing', { timeout: 15000 });
      const box = await page.evaluate(pad => {
        document.getAnimations().forEach(a => {
          a.pause();
          a.currentTime = 0;
        });
        const intro = document.querySelector('.intro');
        const st = document.createElement('style');
        st.textContent = 'html,body,.intro{background:transparent!important}body>*:not(.intro){visibility:hidden!important}';
        document.head.append(st);
        intro.querySelectorAll('.intro-bg, .intro-splash, .intro-copy, .intro-abend, .intro-szene').forEach(n => (n.style.visibility = 'hidden'));
        const r = intro.querySelector('.intro-mark').getBoundingClientRect();
        const side = r.width * pad;
        return { x: r.left + r.width / 2 - side / 2, y: r.top + r.height / 2 - side / 2, width: side, height: side, s: r.width };
      }, PAD);
      if (Math.round(box.s) !== 208) throw new Error('Icon-Kante unerwartet: ' + box.s);
      const name = `splash-icon-${tone}@${scale}x.png`;
      files[name] = await page.screenshot({ clip: box, omitBackground: true, type: 'png' });
      const img = { filename: name, idiom: 'universal', scale: scale + 'x' };
      if (tone === 'dark') img.appearances = [{ appearance: 'luminosity', value: 'dark' }];
      images.push(img);
      await page.close();
    }
  }
  writeSet(path.join(assets, 'SplashIcon.imageset'), { images, info: { author: 'xcode', version: 1 } }, files);

  // Vorlage von Capacitor (Splash.imageset) wird nicht mehr gebraucht
  fs.rmSync(path.join(assets, 'Splash.imageset'), { recursive: true, force: true });
  await browser.close();
  console.log('App-Icon und Startbildschirm-Bilder erzeugt in', path.relative(process.cwd(), assets));
})().catch(err => {
  console.error(err);
  process.exit(1);
});
