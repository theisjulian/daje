/*
 * daje · Bilder der Lernjahre (Build 71): je Lernjahr ein Wahrzeichen als feine Linienzeichnung, selbst gezeichnet.
 *   1 Primo anno: Turin, Mole Antonelliana vor den Alpen · 2 Secondo anno: Rom, Kolosseum mit Schirmpinie ·
 *   3 Terzo anno: Siena (Torre del Mangia) und Venedig (Gondel) · ab Klasse 11: aufgeschlagenes Buch.
 * Nur Weiß mit Deckkraft; die Farbe kommt aus dem CSS (--lj-…), daher in jedem Design und im Dunkelmodus stimmig.
 * Reiner Schmuck (aria-hidden), kein Text darin. Der Ort steht als Wort in der Kachel (window.dajeLernjahrOrt).
 */
(function () {
  'use strict';
  const r = n => Math.round(n * 10) / 10;
  // l: Linie, f: zarte Fläche mit Linie, s: schwache Linie im Hintergrund
  const W = 0.78; // Strichstärke insgesamt
  const l = (d, w = 2) => `<path d="${d}" stroke-width="${r(w * W)}"/>`;
  const f = (d, w = 2, o = 0.1) => `<path d="${d}" stroke-width="${r(w * W)}" fill="#fff" fill-opacity="${o}"/>`;
  const s = (d, w = 1.6, o = 0.42) => `<path d="${d}" stroke-width="${r(w * W)}" stroke-opacity="${o}"/>`;
  // Rundbogen: linke untere Ecke x/y, Breite b, Höhe h
  const bogen = (x, y, b, h) => `M${r(x)} ${r(y)}v${r(-(h - b / 2))}a${r(b / 2)} ${r(b / 2)} 0 0 1 ${r(b)} 0v${r(h - b / 2)}`;
  const reihe = (von, bis, n, fn) => Array.from({ length: n }, (_, i) => fn(von + ((bis - von) * i) / (n - 1))).join('');

  function torino() {
    const x = 158; // Mittelachse
    return (
      // Alpen
      s('M-160 172L-122 146L-104 156L-64 122L-44 140L-28 128L6 160L30 138L62 110L84 134L96 124L108 138') +
      s('M208 140L224 126L262 156') +
      s('M-73 130L-64 138L-54 131M53 118L62 127L72 120', 1.3, 0.32) +
      // Sockel mit Säulen
      f(`M${x - 46} 196V158H${x + 46}V196`) +
      l(`M${x - 50} 158H${x + 50}`) +
      reihe(x - 38, x + 38, 8, c => l(`M${r(c)} 164V196`, 1.5)) +
      // Tempelgeschoss
      f(`M${x - 38} 158V138H${x + 38}V158`) +
      reihe(x - 28, x + 28, 6, c => l(bogen(c - 3, 158, 6, 13), 1.4)) +
      l(`M${x - 42} 138H${x + 42}`) +
      // Kuppel mit vier Feldern
      f(`M${x - 37} 138C${x - 35} 108 ${x - 24} 86 ${x - 10} 74H${x + 10}C${x + 24} 86 ${x + 35} 108 ${x + 37} 138Z`, 2, 0.16) +
      l(`M${x - 19} 138C${x - 18} 112 ${x - 12} 90 ${x - 4.5} 74M${x + 19} 138C${x + 18} 112 ${x + 12} 90 ${x + 4.5} 74M${x} 138V74`, 1.4) +
      // Laterne in zwei Stufen
      f(`M${x - 9} 74V62H${x + 9}V74`) + l(`M${x - 3} 74V65M${x + 3} 74V65`, 1.4) + l(`M${x - 12} 74H${x + 12}M${x - 11} 62H${x + 11}`) +
      f(`M${x - 6} 62V51H${x + 6}V62`, 1.8) + l(`M${x - 8} 51H${x + 8}`, 1.8) +
      // Nadel und Stern
      f(`M${x - 5} 51L${x} 15L${x + 5} 51`, 1.8) + l(`M${x} 15V6`, 1.6) +
      `<circle cx="${x}" cy="5" r="2.600" fill="#fff" stroke="none"/>` +
      l('M-160 196H262', 2)
    );
  }

  function roma() {
    const cx = 158, R = 78, K = 10; // Mitte, halbe Breite, Wölbung
    const X = g => cx + R * Math.sin((g * Math.PI) / 180);
    const tief = g => K * Math.cos((g * Math.PI) / 180);
    const kante = (y, von, bis) => { let d = ''; for (let g = von; g <= bis; g += 4) d += `${d ? 'L' : 'M'}${r(X(g))} ${r(y + tief(g))}`; return d; };
    const boegen = (y, h, von, bis, w) => { let o = ''; for (let g = von; g <= bis; g += 13) { const b = 10.5 * Math.cos((g * Math.PI) / 180); if (b > 2.8) o += l(bogen(X(g) - b / 2, y + tief(g), b, Math.max(h, b)), w); } return o; };
    const bruch = 24; // bis hier steht die hohe Außenmauer
    const xb = X(bruch);
    return (
      // hohe Außenmauer links, niedriger Ring rechts
      f(`${kante(184, -84, 84)}L${r(X(84))} ${r(116 + tief(84))}${kante(112, bruch + 12, 84).replace('M', 'M').split('L').reverse().map((p, i) => (i ? 'L' : 'L') + p.replace('M', '')).join('')}L${r(xb + 6)} ${r(94 + tief(bruch))}L${r(xb)} ${r(70 + tief(bruch))}${kante(68, -84, bruch).split('L').reverse().map(p => 'L' + p.replace('M', '')).join('')}Z`, 2, 0.1) +
      l(kante(150, -84, 84), 1.6) + l(kante(116, -84, 84), 1.6) + l(kante(84, -84, bruch), 1.6) +
      boegen(184, 25, -78, 78, 1.6) + boegen(150, 25, -78, 78, 1.5) + boegen(116, 23, -78, bruch - 6, 1.5) +
      // kleine Fenster im obersten Geschoss
      [-65, -39, -13, 13].map(g => l(`M${r(X(g) - 2)} ${r(74 + tief(g))}h4v5h-4z`, 1.3)).join('') +
      // Schirmpinie
      l('M36 197C38 178 37 164 35 151M35.500 164L24 149M36 160L47 148', 1.8) +
      f('M5 147C5 138 14 135 18 135C22 128 31 126 37 129C44 126 53 130 55 136C62 137 66 142 65 147C52 151 19 151 5 147Z', 1.8, 0.2) +
      l('M-160 197H262', 2)
    );
  }

  function sienaVenezia() {
    const x = 186;
    const zinnen = (a, b, y, n, h = 5) => { const w = (b - a) / (2 * n - 1); let d = `M${a} ${y}`; for (let i = 0; i < n; i++) d += `v${-h}h${r(w)}v${h}${i < n - 1 ? `h${r(w)}` : ''}`; return d; };
    return (
      // Hügel
      s('M-160 166C-120 140 -70 138 -28 152C16 166 40 126 126 134') +
      s('M-90 145C-60 126 -20 128 8 156', 1.4, 0.3) +
      // Palast
      f(`M126 180V122H236V180`) + l(zinnen(126, 172, 122, 5)) + l(zinnen(200, 236, 122, 4)) +
      [138, 156, 210, 226].map(c => l(bogen(c - 5, 148, 10, 15), 1.5)).join('') +
      [138, 156, 210, 226].map(c => l(bogen(c - 5, 180, 10, 20), 1.5)).join('') +
      l('M126 154H236', 1.4) +
      // Torre del Mangia
      f(`M${x - 11} 180V52H${x + 11}V180`, 2, 0.14) +
      l(`M${x - 2} 96h4v7h-4zM${x - 2} 74h4v7h-4z`, 1.3) + `<circle cx="${x}" cy="138" r="6.500" stroke-width="1.6"/>` + l(`M${x} 134.500V138L${x + 2.500} 139.500`, 1.3) +
      f(`M${x - 11} 52L${x - 17} 43V33H${x + 17}V43L${x + 11} 52Z`, 2, 0.24) + l(zinnen(x - 17, x + 17, 33, 5, 4.5), 1.8) +
      f(`M${x - 9} 28.500V14H${x + 9}V28.500`, 1.8) + l(bogen(x - 4, 28.5, 8, 10), 1.4) + l(zinnen(x - 9, x + 9, 14, 3, 3.5), 1.6) +
      l(`M${x} 10V3`, 1.5) +
      // Wasser und Gondel
      l('M-160 180H262', 2) +
      f('M4 147C5 158 10 167 24 171C46 176 76 175 94 166C102 162 106 156 107 148L111 148C112 160 104 172 92 177C70 184 38 184 18 177C6 172 0 160 0 147Z', 1.8, 0.26) +
      l('M0 147L-4 145M0.500 152L-3.500 151M1.500 157L-2 156.500', 1.5) + // Bugeisen
      l('M42 173.500V166H62V174M72 171L98 136', 1.6) +
      l('M12 191H58M72 191H138M-60 191H-20M166 191H210', 1.5)
    );
  }

  function libro() {
    return (
      f('M130 180C108 162 74 160 44 168V72C74 64 108 66 130 84C152 66 186 64 216 72V168C186 160 152 162 130 180Z', 2, 0.12) +
      l('M130 84V180') +
      s('M60 92C78 88 98 90 114 100M60 112C78 108 98 110 114 120M60 132C78 128 98 130 114 140M200 92C182 88 162 90 146 100M200 112C182 108 162 110 146 120M200 132C182 128 162 130 146 140', 1.6, 0.6) +
      l('M-160 196H262', 2)
    );
  }

  const BILD = { 1: torino, 2: roma, 3: sienaVenezia };
  const ORT = { 1: 'Torino', 2: 'Roma', 3: 'Siena e Venezia' };
  window.dajeLernjahrOrt = vol => ORT[vol] || '';
  /* Zeichen je Lektion (24 × 24, Linie), nach Stichwort im Titel; ohne Treffer ein Wortkärtchen */
  const LEKTION = [
    [/primi passi/i, 'M4 5h16v11H10l-5 4v-4H4zM8 9.500h8M8 12.500h5'],
    [/^la città/i, 'M4 20V10l5-4 5 4v10M14 20V4l6 3v13M3 20h18M8 20v-4h2v4M8 12h2M17 9.500h0M17 13h0M17 16.500h0'],
    [/camera/i, 'M3 19V6M3 16h18v3M21 16v-3a3 3 0 0 0-3-3H9v6M6 11.500a1.500 1.500 0 1 0 0 .1'],
    [/scuola/i, 'M12 5L2 9.500l10 4.500 10-4.500zM6 11.500V16c3.500 2.700 8.500 2.700 12 0v-4.500M22 9.500V15'],
    [/tempo libero/i, 'M12 3a9 9 0 1 0 .1 0M12 8l3.800 2.800-1.500 4.400H9.700l-1.500-4.400zM12 8V3.200M15.800 10.800l4.600-1.500M14.300 15.200l2.800 4M9.700 15.200l-2.800 4M8.200 10.800L3.600 9.300'],
    [/famiglia/i, 'M8 10a3 3 0 1 0-.1 0M17 11a2.500 2.500 0 1 0-.1 0M2.500 20v-2a5 5 0 0 1 11 0v2M15 14.300a4.200 4.200 0 0 1 6.500 3.700v2'],
    [/vestiti/i, 'M8.500 4L3 7l2 4.500 2-1V20h10v-9.500l2 1L21 7l-5.500-3a3.500 3.500 0 0 1-7 0z'],
    [/estate/i, 'M12 4a9 8 0 0 0-9 8h18a9 8 0 0 0-9-8zM12 4v16M12 4c-3 2-4 5-4 8M12 4c3 2 4 5 4 8M8 20h8'],
    [/in classe/i, 'M3 5h18v11H3zM8 20l2-4M16 20l-2-4M7 9h6M7 12h9'],
    [/in giro/i, 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14'],
    [/arte e scienza/i, 'M12 10.500a1.500 1.500 0 1 0 .1 0M12 7.500c5 0 9.500 2 9.500 4.500s-4.500 4.500-9.500 4.500S2.500 14.500 2.500 12 7 7.500 12 7.500zM8.100 9.700c2.500-4.300 6.500-7.200 8.700-5.900s1.600 6.100-.9 10.500-6.500 7.200-8.700 5.900-1.600-6.100.9-10.500z'],
    [/toscana/i, 'M2 19c5-5 9-5 12-2 2-2 5-2 8 0M17 15.500c-2-2-1.500-8 0-11 1.500 3 2 9 0 11zM17 16v-2M7 14.500c-1.500-1.500-1-6 0-8 1 2 1.500 6.500 0 8z'],
    [/musica/i, 'M9 17.500V5l11-2v12.500M9 17.500a2.500 2.500 0 1 1-.1-.6M20 15.500a2.500 2.500 0 1 1-.1-.6M9 9l11-2'],
    [/ricordi/i, 'M3 7h4l2-3h6l2 3h4v12H3zM12 9.500a3.500 3.500 0 1 0 .1 0'],
    [/online/i, 'M7 2.500h10v19H7zM10.500 18.500h3M9.500 7h5M9.500 10h5M9.500 13h3'],
    [/roma ed europa/i, 'M4 20h16M5 17h14M6 5h12M5 8h14M7.500 8v9M12 8v9M16.500 8v9M6 5l-1 3M18 5l1 3'],
    [/lavoro/i, 'M3 8h18v11H3zM8.500 8V5h7v3M3 12.500c6 2.600 12 2.600 18 0M12 13v2.500'],
    [/ieri e oggi/i, 'M4 12a8 8 0 1 1 2.500 5.800M4 12l-2-2.500M4 12l2.700-1.800M12 7.500V12l3 2'],
    [/creatività/i, 'M12 3a9 9 0 1 0 0 18c1.800 0 2-1.300 1.300-2.300-.8-1.200 0-2.700 1.500-2.700H17a4 4 0 0 0 4-4c0-5-4-9-9-9zM7.500 12h0M9.500 8h0M14 7.500h0M17 10.500h0'],
    [/numeri/i, 'M4 5h16v15H4zM4 9.500h16M8 3v4M16 3v4M8 13h2M14 13h2M8 16.500h2'],
    [/tradizioni/i, 'M3 7c3 2 6 .8 9-.6 3 1.400 6 2.600 9 .6 0 7-2.500 10.500-6 10.500-1.500 0-2.300-1-3-2-.7 1-1.500 2-3 2C5.500 17.500 3 14 3 7zM6.500 10.500c1.500-.8 2.800-.5 3.500.8M14 11.300c.7-1.300 2-1.600 3.500-.8'],
    [/estero/i, 'M21 3L3 10.500l6.500 3L13 20zM9.500 13.500L21 3'],
    [/solidarietà/i, 'M12 20C6 16 3 12.700 3 9.200A4.600 4.600 0 0 1 12 7a4.600 4.600 0 0 1 9 2.200c0 3.500-3 6.800-9 10.800z'],
    [/nord e sud/i, 'M12 3a9 9 0 1 0 .1 0M15.500 8.500L13.500 13.500 8.500 15.500l2-5z']
  ];
  window.dajeLektionBild = titel => {
    const z = LEKTION.find(([re]) => re.test(titel || ''));
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${z ? z[1] : 'M4 6h16v12H4zM8 10h8M8 14h5'}"/></svg>`;
  };
  window.dajeLernjahrBild = vol =>
    `<svg class="lj-bild" viewBox="0 0 240 204" preserveAspectRatio="xMaxYMax meet" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${(BILD[vol] || libro)()}</svg>`;
})();
