/*
 * daje · Bilder der Lernjahre (Build 48): drei selbst gezeichnete Landschaften als SVG, je Lernjahr eine.
 *   1 Primo anno: Stadt mit Kuppel, Glockenturm und Arkaden · 2 Secondo anno: Küste mit Dorf und Segelboot ·
 *   3 Terzo anno: Hügel mit Zypressen, Weg und Flugzeug.
 * Nur Weiß und Dunkel mit Deckkraft; die Farbe kommt aus dem CSS (--lj-a, --lj-b, --lj-c), daher in jedem Design und im
 * Dunkelmodus stimmig. Reiner Schmuck (aria-hidden), kein Text darin.
 */
(function () {
  'use strict';
  const W = (o, d) => `<path fill="#fff" fill-opacity="${o}" d="${d}"/>`;
  const D = (o, d) => `<path fill="var(--lj-tief)" fill-opacity="${o}" d="${d}"/>`;
  const bogen = (x, y, b, h) => `M${x} ${y}v${-h + b / 2}a${b / 2} ${b / 2} 0 0 1 ${b} 0v${h - b / 2}z`;
  const fenster = (list, b = 5, h = 8, o = 0.75) => list.map(([x, y]) => `<rect x="${x}" y="${y}" width="${b}" height="${h}" rx="1.2" fill="#ffe9b8" fill-opacity="${o}"/>`).join('');
  const sonne = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r * 2.1}" fill="#fff" fill-opacity=".08"/><circle cx="${x}" cy="${y}" r="${r * 1.5}" fill="#fff" fill-opacity=".12"/><circle cx="${x}" cy="${y}" r="${r}" fill="#fff" fill-opacity=".55"/>`;
  const zypresse = (x, y, h, o) => D(o, `M${x} ${y}c${-h * 0.17} ${-h * 0.2} ${-h * 0.13} ${-h * 0.72} 0 ${-h}c${h * 0.13} ${h * 0.28} ${h * 0.17} ${h * 0.8} 0 ${h}z`);
  const BILD = {
    1: () => {
      let arkaden = '';
      for (let x = 6; x < 400; x += 26) arkaden += bogen(x, 260, 17, 27);
      return (
        sonne(196, 92, 25) +
        // ferne Dächer
        W(0.14, 'M0 206l22-14 20 12 18-26 24 16 12-34 14 34 26-8 20 14 26-22 20 18 30-12 24 14 28-20 26 16 40-14 50 20v60H0z') +
        // Kuppel mit Laterne
        D(0.34, 'M226 232v-52h9v-8a37 37 0 0 1 32-36.700v-7h-3v-4h5v-9l3-9 3 9v9h5v4h-3v7a37 37 0 0 1 32 36.700v8h9v52z') +
        W(0.16, 'M271 137c-15 6-24 18-26 35h6c1-17 8-29 20-35zM273 137c15 6 24 18 26 35h-6c-1-17-8-29-20-35z') +
        fenster([[241, 186], [254, 186], [268, 186], [282, 186], [295, 186]], 5, 10, 0.5) +
        // Glockenturm
        D(0.5, 'M338 240V112h-3v-6h4V84h-3v-5l17-25 17 25v5h-3v22h4v6h-3v128z') +
        `<path fill="#ffe9b8" fill-opacity=".8" d="${bogen(345, 104, 7, 15)}${bogen(355, 104, 7, 15)}"/>` +
        `<circle cx="353.500" cy="128" r="7" fill="#fff" fill-opacity=".7"/><path d="M353.500 124v4l3 2" stroke="var(--lj-tief)" stroke-width="1.300" fill="none" stroke-linecap="round"/>` +
        // Häuser
        D(0.46, 'M176 260v-54l24-13 24 13v54zM310 260v-46l14-10 14 10v46zM372 260v-66l18-11 14 9v68z') +
        D(0.38, 'M96 260v-38l22-12 22 12v38zM40 260v-28l24-11 24 11v28z') +
        fenster([[188, 212], [198, 212], [208, 212], [381, 202], [391, 202], [318, 218], [326, 218], [108, 226], [122, 226]]) +
        // Arkaden im Vordergrund
        `<path fill="var(--lj-tief)" fill-opacity=".72" fill-rule="evenodd" d="M0 226h400v34H0z${arkaden}"/>` +
        W(0.18, 'M0 224h400v2.500H0z')
      );
    },
    2: () =>
      sonne(206, 120, 30) +
      W(0.13, 'M60 60c10-9 24-6 28 2 9-4 20 0 21 8H50c0-6 4-10 10-10zM150 40c7-6 17-4 20 2 7-3 14 0 15 6h-42c0-5 3-8 7-8z') +
      // Meer in drei Tiefen
      W(0.16, 'M0 150h400v110H0z') +
      W(0.2, 'M168 158h76v2.500h-76zM182 166h50v2.500h-50zM174 174h62v2.500h-62zM192 182h32v2.500h-32z') +
      D(0.2, 'M0 184c30-8 50 6 80 0s50-8 80 0 50 7 80 0 50-7 80 0 50 6 80 0v76H0z') +
      // Felsküste mit Dorf
      D(0.42, 'M400 88c-22 6-34 20-46 26-10 12-30 14-36 30-14 8-18 22-32 30-6 10-16 14-20 26h134z') +
      W(0.5, 'M322 150v-20h16v20zM350 124v-24h15v24zM300 176v-18h15v18z') +
      W(0.72, 'M338 146v-27h15v27zM318 172v-22h17v22zM366 118V92h17v26z') +
      W(0.34, 'M353 150v-22h19v22zM335 174v-24h18v24zM383 126v-24h17v24zM372 152v-24h16v24zM353 176v-24h20v24zM388 158v-26h12v26z') +
      W(0.58, 'M374 178v-24h15v24zM389 180v-22h11v22zM283 190v-15h16v15z') +
      D(0.55, 'M336 119l9.500-7 9.500 7zM364 92l10.500-8 10.500 8zM316 150l10.500-7 10.500 7zM298 158l9.500-6 9.500 6zM281 175l10-6 10 6zM348 100l9.500-6 9.500 6zM372 154l9.500-6 9.500 6z') +
      `<g fill="var(--lj-tief)" fill-opacity=".55"><path d="${bogen(343, 146, 5, 9)}${bogen(323, 172, 5, 9)}${bogen(371, 118, 6, 10)}${bogen(379, 178, 5, 9)}"/></g>` +
      // Segelboot
      W(0.92, 'M128 200c0-24 6-40 14-52v52zM146 200v-46c10 14 16 30 17 46z') +
      D(0.75, 'M116 204h56c-4 9-10 13-17 13h-24c-7 0-12-4-15-13z') +
      // Wellen vorn
      D(0.4, 'M0 222c28-9 48 7 78 0s50-9 80 0 50 8 80 0 50-8 80 0 50 7 82 0v38H0z') +
      D(0.5, 'M0 242c26-7 50 6 80 0s50-7 80 0 50 6 80 0 50-6 80 0 50 5 80 0v18H0z'),
    3: () =>
      sonne(244, 104, 26) +
      // Flugzeug mit Spur
      `<path d="M58 118c44-44 96-62 150-68" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-dasharray="1 7" stroke-linecap="round" fill="none"/>` +
      `<path fill="#fff" fill-opacity=".95" transform="translate(222 47) rotate(-6)" d="M16 0c0 1.600-3 2.400-6 2.400H3.500L-3 11h-3.400l2.800-8.600h-6L-12.600 6h-2.600l1.500-6-1.500-6h2.600l3 3.600h6L-6.400-11H-3l6.500 8.600H10c3 0 6 .8 6 2.400z"/>` +
      W(0.13, 'M0 176l50-46 34 26 44-52 50 50 34-22 44 38 40-34 50 34 54-20v110H0z') +
      D(0.2, 'M0 190c60-30 110-14 160-8s110-34 240-18v96H0z') +
      zypresse(300, 176, 42, 0.4) + zypresse(312, 177, 54, 0.45) + zypresse(324, 178, 38, 0.4) +
      // Bauernhaus
      W(0.75, 'M342 182v-20h34v20z') + D(0.5, 'M338 163l21-12 21 12z') + W(0.55, 'M364 162v-24h12v24z') + D(0.55, 'M362 139l8-6 8 6z') +
      `<path fill="var(--lj-tief)" fill-opacity=".6" d="${bogen(347, 182, 6, 11)}${bogen(367, 156, 5, 9)}"/>` +
      D(0.36, 'M0 216c70-34 150-20 210-20 70 0 120-26 190-16v80H0z') +
      // Weg
      W(0.42, 'M262 260c-30-14-18-24 14-32 34-9 60-16 72-42h7c-8 32-34 42-60 50-20 6-22 13 4 24z') +
      zypresse(212, 214, 58, 0.62) + zypresse(230, 214, 44, 0.55) +
      D(0.6, 'M0 246c70-26 130-12 190-6s60 10 90 20H0zM400 214c-40 6-70 22-96 46h96z') +
      zypresse(374, 246, 78, 0.8) + zypresse(392, 248, 62, 0.72)
  };
  BILD[4] = BILD[3];
  window.dajeLernjahrBild = vol => `<svg class="lj-bild" viewBox="0 0 400 260" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false">${(BILD[vol] || BILD[3])()}</svg>`;
})();
