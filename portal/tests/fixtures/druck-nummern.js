/* Build 44 · Druck Runde 7 (2): Nachweis, dass jede sichtbare Nummer auf Blatt und Lösung zur Antwort mit derselben Nummer im
   Schlüssel gehört. Liest nur das fertig aufgeteilte DOM (alle Seiten) und die Daten der Übung; die Zählfunktion der App
   (hbNums) wird bewusst nicht benutzt. Läuft in der Seite (page.evaluate).
     nummernLesen()                 → Aufgaben der offenen Vorschau { schluessel, ex, nr, … } (nur Text, serialisierbar)
     nummernPruefen(xs, a, l, k)    → { aufgaben, nummern, fehler[] }  xs: Übungen in Druckreihenfolge */
function nummernLesen() {
  const T = e => {
    if (!e) return '';
    const c = e.cloneNode(true);
    c.querySelectorAll('.pz').forEach(p => p.replaceWith(p.getAttribute('aria-label') || ''));
    return c.textContent.replace(/\s+/g, ' ').trim();
  };
  const ohne = (e, sel) => {
    const c = e.cloneNode(true);
    c.querySelectorAll(sel).forEach(x => x.remove());
    return T(c);
  };
  // sichtbare Nummer einer Lücke: hochgestellt davor (auch vor dem falschen Wort), sonst am Anfang ihrer Zeile
  const nrVon = g => {
    const gz = g.closest('.gz') || g;
    const s = gz.querySelector?.('sup.gn');
    if (s) return T(s);
    const z = g.closest('p, li, tr, .hb-of');
    const p = gz.previousElementSibling;
    if (p && p.matches('sup.gn')) return T(p);
    if (p && p.matches('u, s') && p.previousElementSibling?.matches('sup.gn')) return T(p.previousElementSibling);
    return T(z && z.querySelector(':scope > b.gn:first-child, :scope > td.n')) || (/^(\d+)[.)]\s/.exec(T(z)) || [])[1] || '';
  };
  const out = [];
  let blatt = '', ex = '', sek = 0, cur = null;
  const mehrere = !!document.querySelector('#teaching-print .pages .hb-ex-title, #teaching-print .pages .hb-kt');
  document.querySelectorAll('#teaching-print .pages .hb-list > li').forEach(li => {
    if (li.matches('.hb-cont')) return; // Überschrift nur wiederholt
    if (li.matches('.hb-sheet')) return void ((blatt = T(li)), (ex = ''));
    if (li.matches('.hb-ex-title')) return void (ex = T(li.querySelector('.hb-exn')));
    if (li.matches('.cs-h')) return void (ex = 'P' + ++sek);
    if (!li.matches('.hb-q')) return;
    const key = li.matches('.hb-kq');
    if (li.matches('.hb-q-cont') && cur) cur.teile++;
    else {
      const n = T(li.querySelector(key ? ':scope > b.n' : ':scope > .hb-qh b.n'));
      const kt = key && li.querySelector(':scope > .hb-kt');
      // Mappe: Übung mit einer Aufgabe – die Nummer steht am Titel (Blatt) bzw. vor dem Titel (Schlüssel)
      if (kt) ex = n;
      const solo = !key && li.matches('.hb-schreiblinien') && mehrere && n === ex;
      out.push((cur = { blatt, ex, nr: kt || solo ? '' : n, art: key ? 'key' : 'blatt', teile: 1, drill: li.matches('.hb-drill'), luecken: [], paare: [], rechts: {}, zeilen: [], raster: [], tabelle: [], kopf: [], optionen: [], kaesten: [], kn: [], kat: [], text: '', kurz: li.matches('.hb-kq-kurz') }));
    }
    if (key) {
      li.querySelectorAll('.hb-k .kk').forEach(k => {
        if (k.matches('.kcat')) return cur.kat.push([T(k.querySelector('.kl')).replace(/:$/, ''), ohne(k, '.kl').split(',').map(s => s.trim())]);
        cur.kn.push([T(k.querySelector('.kn')), ohne(k, '.kn, .kl'), T(k)]);
      });
      li.querySelectorAll('table.hb-ktbl tbody tr').forEach(r => cur.tabelle.push([...r.cells].map(c => [T(c), c.matches('.ans')])));
      cur.text += ' ' + T(li);
      return;
    }
    li.querySelectorAll('.gp, .hb-gc, .hb-folge i.bx').forEach(g => {
      if (g.closest('.hb-sc-row')) return;
      cur.luecken.push([nrVon(g), g.matches('.hb-gc') ? T(g.querySelector('.ok')) : T(g)]);
    });
    li.querySelectorAll('.hb-m').forEach(m => cur.paare.push([T(m.querySelector('b')), T(m.querySelector('span')), T(m.querySelector('em'))]));
    li.querySelectorAll('.hb-r').forEach(m => (cur.rechts[T(m.querySelector('b'))] = T(m.querySelector('span'))));
    li.querySelectorAll('.hb-sc-row').forEach(r => cur.zeilen.push([T(r.querySelector('b')), ohne(r, ':scope > b:first-child, .hb-sc-ans, .gp'), T(r.querySelector('.hb-sc-ans, .gp'))]));
    li.querySelectorAll('table.hb-grid').forEach(t => {
      const h = [...t.tHead.rows[0].cells].slice(1).map(T);
      [...t.tBodies[0].rows].forEach(r => cur.raster.push([T(r.querySelector('b')), ohne(r.cells[0], 'b:first-child'), h[[...r.querySelectorAll('td.c')].findIndex(c => c.querySelector('.on'))] || '']));
    });
    li.querySelectorAll('table.hb-tbl tbody tr').forEach(r => cur.tabelle.push([...r.cells].map(c => [T(c), c.matches('.blank')])));
    li.querySelectorAll('.hb-opts .hb-o').forEach(o => cur.optionen.push([T(o.querySelector('b')), ohne(o, 'b:first-child')]));
    li.querySelectorAll('i.bx.num').forEach(b => b.closest('.hb-folge') || cur.kaesten.push([T(b), T(b.nextElementSibling)]));
  });
  return out;
}
function nummernPruefen(xs, A, S, K) {
  const F = [];
  let aufgaben = 0, nummern = 0;
  const N = t => plainRich(String(t ?? '')).replace(/⅓/g, '1/3').replace(/₂/g, '2').replace(/Ė/g, 'E').replace(/[*_]/g, '').replace(/[’‘']/g, "'").replace(/[«»„“”"]/g, '"').replace(/…|\.\.\./g, '…').replace(/[\s\u00a0\u202f]+/g, '').toLocaleLowerCase();
  const eq = (a, b) => N(a) === N(b);
  const wo = (x, i) => `${x.id} Aufgabe ${i + 1}`;
  // Aufgaben des Blatts der Reihe nach den Fragen zuordnen; dieselbe Stelle im Schlüssel über die sichtbaren Nummern finden
  const id3 = z => [z.blatt, z.ex, z.nr].join('|');
  const lesen = (seq, sol) => {
    let k = 0;
    xs.forEach(x => {
      for (let qi = 0; qi < x.questions.length; ) {
        const s = seq[k++];
        const q = x.questions[qi];
        if (!s) return F.push(`${wo(x, qi)}: fehlt auf ${sol ? 'der Lösung' : 'dem Blatt'}`);
        const finde = nr => K.find(z => z.blatt === s.blatt && z.ex === s.ex && (z.kurz ? z.kn.some(n => n[0] === nr) : z.nr === nr));
        if (s.drill) {
          // gemeinsamer Auftrag: jede Zeile ist eine eigene Aufgabe mit eigener Nummer
          s.zeilen.forEach(([nr, , a]) => {
            const qq = x.questions[qi];
            const e = qq.modelAnswer || qq.acceptedAnswers?.[0] || '';
            const kk = finde(nr);
            nummern++;
            if (!kk || !eq(kk.kn[0]?.[1], e)) F.push(`${wo(x, qi)}: Nr. ${nr} im Schlüssel „${kk?.kn[0]?.[1]}“, erwartet „${e}“`);
            if (sol && !eq(a, e)) F.push(`${wo(x, qi)}: Lösung Nr. ${nr} „${a}“`);
            aufgaben++;
            qi++;
          });
          continue;
        }
        const key = finde(s.nr);
        aufgaben++;
        nummern++;
        if (!key) F.push(`${wo(x, qi)}: Nummer „${s.ex} ${s.nr}“ steht nicht im Schlüssel (${K.map(id3).slice(0, 6).join(' ')})`);
        else pruefe(x, qi, q, s, key, sol);
        qi++;
      }
    });
    if (k !== seq.length) F.push(`${sol ? 'Lösung' : 'Blatt'}: ${seq.length} Aufgaben, Daten ${k}`);
  };
  function pruefe(x, qi, q, s, key, sol) {
    const w = wo(x, qi) + (sol ? ' (Lösung)' : '');
    const kn = nr => key.kn.filter(z => z[0] === nr);
    // eine Nummer: genau einmal im Schlüssel, dahinter die Antwort
    const eins = (nr, e, a) => {
      nummern++;
      const z = kn(nr);
      if (z.length !== 1) F.push(`${w}: Nr. „${nr}“ ${z.length}× im Schlüssel`);
      else if (!eq(z[0][1], e)) F.push(`${w}: Nr. ${nr} im Schlüssel „${z[0][1]}“, erwartet „${e}“`);
      if (sol && a !== undefined && !eq(a, e)) F.push(`${w}: Nr. ${nr} auf der Lösung „${a}“, erwartet „${e}“`);
    };
    const anzahl = (a, b, was) => a === b || F.push(`${w}: ${a} ${was}, erwartet ${b}`);
    const ordnung = [...String(q.text || '').matchAll(/\[\[([\w-]+)\]\]/g)].map(m => m[1]);
    switch (q.type) {
      case 'gap_fill':
      case 'note_fill':
      case 'gap_choice':
      case 'error_correction': {
        const L = q.gaps || q.errors;
        anzahl(s.luecken.length, ordnung.length, 'Lücken');
        anzahl(key.kn.length, L.length, 'Antworten im Schlüssel');
        if (L.length > 1 && new Set(s.luecken.map(l => l[0])).size !== L.length) F.push(`${w}: Nummern nicht eindeutig (${s.luecken.map(l => l[0]).join(' ')})`);
        ordnung.forEach((id, i) => {
          const g = L.find(v => v.id === id);
          const [nr, a] = s.luecken[i] || ['?', ''];
          const e = g.answer !== undefined ? g.answer : g.acceptedAnswers[0];
          if (g.wrong === undefined) return eins(nr, e, a);
          eins(nr, g.wrong + ' ' + e);
          if (sol && !eq(a, e)) F.push(`${w}: Nr. ${nr} auf der Lösung „${a}“`);
        });
        // gleiche Reihenfolge auf Blatt und Schlüssel
        if (key.kn.map(z => z[0]).join() !== s.luecken.map(l => l[0]).join()) F.push(`${w}: Reihenfolge ${key.kn.map(z => z[0]).join(' ')} statt ${s.luecken.map(l => l[0]).join(' ')}`);
        break;
      }
      case 'matching':
        anzahl(s.paare.length, q.pairs.length, 'Paare');
        s.paare.forEach(([nr, l, a]) => {
          const ps = q.pairs.filter(p => eq(p.left, l));
          const b = kn(nr)[0]?.[1];
          nummern++;
          if (kn(nr).length !== 1 || !ps.some(p => eq(p.right, s.rechts[b]))) F.push(`${w}: Nr. ${nr} „${l}“ → ${b} „${s.rechts[b]}“`);
          if (sol && a !== b) F.push(`${w}: Nr. ${nr} Lösung ${a}, Schlüssel ${b}`);
        });
        break;
      case 'categorize':
      case 'speaker_match':
        anzahl(s.raster.length, q.items.length, 'Zeilen');
        s.raster.forEach(([nr, t, a]) => {
          const kat = key.kat.filter(k => k[1].includes(nr)).map(k => k[0]);
          nummern++;
          if (kat.length !== 1 || !q.items.some(i => eq(i.text, t) && eq(q.categories.find(c => c.id === i.category).label, kat[0]))) F.push(`${w}: Nr. ${nr} „${t}“ → ${kat.join('/')}`);
          if (sol && !eq(a, kat[0])) F.push(`${w}: Nr. ${nr} Lösung ${a}, Schlüssel ${kat[0]}`);
        });
        break;
      case 'sentence_completion':
        anzahl(s.zeilen.length, q.items.length, 'Sätze');
        q.items.forEach((it, i) => {
          const z = s.zeilen[i] || ['?', '', ''];
          if (!eq(z[1], it.start)) F.push(`${w}: Satz ${i + 1} „${z[1]}“ statt „${it.start}“`);
          eins(z[0], it.modelAnswer || it.acceptedAnswers[0], z[2]);
        });
        break;
      case 'table_fill': {
        const soll = q.rows.map(r => r.map(c => (typeof c === 'string' ? [c, false] : [c.acceptedAnswers[0], true])));
        anzahl(s.tabelle.length, soll.length, 'Tabellenzeilen');
        soll.forEach((r, i) => r.forEach(([t, leer], c) => {
          const b = s.tabelle[i]?.[c] || [], kz = key.tabelle[i]?.[c] || [];
          if (leer) nummern++;
          if (!!b[1] !== leer || !!kz[1] !== leer || !eq(kz[0], t) || ((sol || !leer) && !eq(b[0], t))) F.push(`${w}: Tabelle Zeile ${i + 1}, Spalte ${c + 1}: Blatt „${b[0]}“, Schlüssel „${kz[0]}“, erwartet „${t}“`);
        }));
        break;
      }
      case 'single_choice':
      case 'multiple_choice': {
        const ok = q.options.filter(o => o.id === q.correctOptionId || (q.correctOptionIds || []).includes(o.id));
        anzahl(key.kn.length, ok.length, 'Buchstaben im Schlüssel');
        key.kn.forEach(([b, t]) => {
          nummern++;
          const o = s.optionen.find(z => z[0] === b);
          if (!o || !eq(o[1], t) || !ok.some(z => eq(z.text, t))) F.push(`${w}: ${b} „${t}“, Blatt „${o?.[1]}“`);
        });
        break;
      }
      case 'ordering': {
        const m = /(\d+(?: · \d+)+)\)?$/.exec(key.kn.map(z => z[2]).join(' '));
        const ns = m ? m[1].split(' · ').map(Number) : [];
        anzahl(s.kaesten.length, q.items.length, 'Kästchen');
        s.kaesten.forEach(([a, t], i) => {
          nummern++;
          if (!q.items[ns[i] - 1] || !eq(q.items[ns[i] - 1].text, t)) F.push(`${w}: Kästchen ${i + 1} „${t}“ → ${ns[i]}`);
          if (sol && +a !== ns[i]) F.push(`${w}: Kästchen ${i + 1} Lösung ${a}, Schlüssel ${ns[i]}`);
        });
        break;
      }
      case 'open_answer':
        if (s.zeilen.length && key.kn.length) {
          anzahl(key.kn.length, s.zeilen.length, 'Einträge im Schlüssel');
          s.zeilen.forEach(([nr, t]) => {
            const z = String(q.prompt).split('\n').map(l => /^\s*(\d+)[.)]\s+(.+)$/.exec(l)).filter(Boolean).pop() && String(q.prompt).split('\n').map(l => /^\s*(\d+)[.)]\s+(.+)$/.exec(l)).filter(m => m && m[1] === nr).pop();
            const e = String(q.modelAnswer || '').split('\n').map(l => /^\s*(\d+)[.)]\s+(.+)$/.exec(l)).filter(m => m && m[1] === nr).pop();
            if (!z || !eq(z[2] + '→', t)) F.push(`${w}: Eintrag ${nr} „${t}“`);
            eins(nr, e ? e[2] : '–');
          });
        } else if (!key.text.trim()) F.push(`${w}: ohne Musterlösung im Schlüssel`);
        break;
      case 'true_false':
      case 'true_false_ng':
        if (key.kn.length !== 1 || !key.kn[0][1]) F.push(`${w}: ohne Antwort im Schlüssel`);
        break;
      default:
        if (q.modelAnswer || q.acceptedAnswers?.[0]) {
          const e = key.kurz ? kn(s.nr)[0]?.[1] : key.kn[0]?.[1];
          if (!eq(e, q.modelAnswer || q.acceptedAnswers[0])) F.push(`${w}: Schlüssel „${e}“`);
        }
    }
  }
  lesen(A, false);
  if (S) lesen(S, true);
  return { aufgaben, nummern, fehler: F };
}
/* Word (HTML der .doc): dieselben Lückennummern in derselben Folge wie auf den Seiten; in der Lösung stehen die Antworten fett und
   unterstrichen, falsche Wörter durchgestrichen – auch schwarz-weiß eindeutig */
function wordPruefen(seiten, html, sol) {
  const F = [];
  const d = new DOMParser().parseFromString(html, 'text/html').body;
  const T = s => String(s || '').replace(/[\s\u00a0]+/g, '');
  if (d.querySelector('.sr-only, template, svg, .gp')) F.push('Word: Reste aus der Vorschau im Dokument');
  const w = [...d.querySelectorAll('sup.gn, b.gn, table.hb-drt td.n')].filter(b => !(b.matches('b.gn') && b.parentElement.querySelector('sup.gn'))).map(b => T(b.textContent));
  const s = seiten.flatMap(a => a.luecken.map(l => T(l[0])).filter(Boolean));
  if (w.join() !== s.join()) F.push(`Word: Nummern ${w.slice(0, 12).join(' ')} statt ${s.slice(0, 12).join(' ')} (${w.length}/${s.length})`);
  if (sol) {
    const u = [...d.querySelectorAll('b > u, .nw')].map(e => T(e.textContent).replace(/^\[|\]$/g, ''));
    let i = 0;
    seiten.forEach(a => !a.drill && a.luecken.forEach(([n, t]) => {
      const k = u.indexOf(T(t), i);
      if (k < 0) F.push(`Word: Lösung Nr. ${n} „${t}“ nicht hervorgehoben`);
      else i = k + 1;
    }));
  }
  return F;
}
/* Daten des ganzen Bestands: Wortkasten ohne Satzanfänge (24), Klammerzusatz nicht doppelt (7), Punkte nach Textlänge (8) */
function bestandPruefen() {
  const F = [];
  const xs = [...contentList('grammar'), ...contentList('listening')];
  const namen = new Set(['Europeana', 'Paolo']);
  let kasten = 0, schreiben = 0;
  xs.forEach(x => (x.questions || []).forEach(q => {
    if (q.type === 'gap_fill' && q.wordBank) {
      kasten++;
      const ws = hbKasten(q, x.language);
      if (!ws.every(w => w.length === 1)) ws.forEach(w => /^\p{Lu}/u.test(w) && !namen.has(w) && F.push(`${x.id}: Wortkasten „${w}“ verrät den Satzanfang`));
    }
    const dop = /(\([^()]{4,}\))\s*\1/.exec([q.text, q.prompt, ...(q.items || []).map(i => i.text || i.start)].join('\n'));
    if (dop) F.push(`${x.id}: Zusatz doppelt „${dop[1]}“`);
    if (q.type === 'open_answer' && !q.points && !(x.catalog?.tags || []).includes('cils') && !hbList(q)) {
      const z = wortZiel(q);
      if (!z || !hbPoints(q, x)) return; // Teil B in Prozent, Kolloquium: ohne Punkte je Aufgabe
      schreiben++;
      const m = ((z.min || z.max) + (z.max || z.min)) / 2, p = hbPoints(q, x);
      // Build 47 (D47-13): Hat die Lösung ein Raster „(0–6) … (0–10)“, gilt seine Summe, sonst 20 Wörter = 1 Punkt
      const raster = [...String(q.explanation || '').matchAll(/\(0–(\d+)\)/g)].reduce((s, z) => s + +z[1], 0);
      if (p !== (raster || Math.min(10, Math.max(2, Math.round(m / 20))))) F.push(`${x.id}: ${m} Wörter, ${p} Punkte`);
    }
  }));
  return { fehler: F, text: `${xs.length} Pakete, ${kasten} Wortkästen, ${schreiben} Schreibaufgaben mit Textlänge, ${F.length} Fehler` };
}
if (typeof module !== 'undefined') module.exports = { nummernLesen, nummernPruefen, wordPruefen, bestandPruefen };
