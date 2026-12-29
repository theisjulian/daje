/* Build 47 · Druck Runde 8 (D47-01/02/04/14/15/16, e, f, g): Alles, was in den Übungsdaten steht und man zum Lösen braucht, steht auf
   dem fertigen Blatt und in Word – auf dem italienischen UND auf dem deutschen Blatt. Läuft in der Seite (page.evaluate) und liest
   die offene Vorschau bzw. das Word-HTML; Vergleich nur über Buchstaben und Ziffern.
     inhaltPruefen(ids, schnell)  → { blaetter, stuecke, fehler[] }   schnell: ohne Seitenaufteilung (ungeteiltes Blatt)
     inhaltDaten()                → { fehler[], text }                Regeln, die nur die Daten betreffen (ganzer Bestand)
   UEBERSETZT: Zitate aus dem italienischen Auftrag, die der deutsche Auftrag vollständig übersetzt (keine Vorlage zum Lösen).
   Jede Zeile „Paket Aufgabe: Anfang des Zitats“ ist von Hand geprüft; ein neues Zitat muss hier eingetragen oder in promptHelp
   aufgenommen werden. */
const UEBERSETZT = [
  'g-daje-202-015 q1: Osserva il contesto del testo.',
  'g-daje-202-032 q1: domande',
  'g-daje-202-032 q1: risposte',
  'g-daje-202-032 q1: indicatori temporali',
  'g-daje-202-046 q1r1: Gruppo 1',
  'g-daje-202-054 q1r1: Gruppo 1',
  'g-daje-202-072 q1: domande',
  'g-daje-202-072 q1: risposte',
  'g-daje-202-072 q1: indicatori temporali',
  'g-daje-202-080 q1: Osserva il contesto del testo.',
  'g-daje-202-127 q1r1: Gruppo 1',
  'g-daje-b1b2-094 q1: almeno due trapassati',
  'g-daje-b1b2-107 q1r3: perde l’orientamento',
  'g-daje-b1b2-139 q1r2: meno evidente',
  'g-daje-b1b2-144 q1: meno evidente',
  'g-daje-b1b2-172 q1s1: Sostituisci con il contrario richiesto: «gratuito».',
  'g-ecco1-non-m4 q1: Tu abiti a Roma, vero?',
  'g-ecco1-posizione-pronomi-m4 q3: Vuole provare le scarpe?',
  'g-ecco1-pp-modali-s3 q1: volere al passato prossimo',
  'g-ecco2-alterati-prefissi-s1 q1: falsi alterati',
  'g-ecco2-buono-s2 q1: cattivo (nella forma giusta)',
  'g-ecco2-chi-relativo-s3 q2: regole',
  'g-ecco2-ci-ne-s4 q5: di questo problema',
  'g-ecco2-date-storiche-s4 q1: il + data',
  'g-ecco2-discorso-indiretto-presente-s3 q1: il verbo al presente',
  'g-ecco2-futuro-s2 q1: irregolari (avrò',
  'g-ecco2-superlativo-relativo-s3 q1: C = comparativo',
  'g-ecco2-superlativo-relativo-s3 q1: R = superlativo relativo',
  'g-ecco2-superlativo-relativo-s3 q1: A = superlativo assoluto',
  'g-ecco3-credenze-s1 q2: precedente',
  'g-ecco3-credenze-s1 q2: almeno due frasi con',
  'g-ecco3-credenze-s1 q2: solo informazioni del testo',
  'g-ecco3-indiretto-passato-s2 q1: verbi',
  'g-ecco3-narrazione-s4 q1: almeno un trapassato prossimo',
  'g-ecco3-narrazione-s4 q1: quattro connettivi diversi',
  'g-ecco3-sprachmittlung-m4 q1: Feste di primavera in Europa',
  'g-it11-arte-s1 q2: La gita scolastica',
  'g-it11-risorgimento-s1 q1: interviste impossibili',
  'g-it11-societa-m2 q3: andare + participio',
  'g-it11-societa-m2 q3: venire + participio',
  'g-it11-sprachmittlung-m2 q1: usa e getta',
  'g-it11-sprachmittlung-m3 q1: Natale nel mondo',
  'g-it12-sprachmittlung-s2 q1: Scuola e lavoro',
  'g-it12-sprachmittlung-s3 q1: I giovani e l’Europa',
  'g-it13-kolloquium-m1 q1: La libertà di espressione e i media oggi',
  'g-it13-kolloquium-m2 q1: Uguaglianza e società multiculturale',
  'g-it13-kolloquium-m3 q1: Proteggere il patrimonio culturale e naturale dell’Italia',
  'g-it13-kolloquium-m4 q1: Turismo sì, ma come? Sfide e soluzioni',
  'g-it13-lessico-s4 q1: nominali',
  'g-it13-scrittura-s2 q3: scoprire',
  'g-it13-sprachmittlung-s3 q1: Comitato verde',
  'g-daje-b1b2-154 q1: dove c’è scritto',
  'g-daje1-in-primo-piano-s1 q1: il soggetto (io',
  'g-daje12-istituzioni-s1 q2: Da noi comanda',
  'g-daje2-regioni-s1 q2: dov’è',
  'g-daje2-regioni-s1 q2: qual è il capoluogo',
  'g-daje2-regioni-s1 q2: quanti abitanti',
  'g-daje2-regioni-s1 q2: quanti comuni ha',
  'g-daje2-vacanze-s1 q2: posto libero',
  'g-daje2-vacanze-s1 q2: Dagli del Lei.',
  'g-ecco2-preposizioni-ripasso-m1 q1: semplice (di',
  'g-it11-formen-m1 q1: il congiuntivo imperfetto',
  'g-it11-formen-m1 q1: il condizionale presente',
  'g-it11-ripasso-pronomi-m1 q1: i pronomi',
  'g-it11-ripasso-pronomi-m1 q1: semplici'
];
const inhaltN = t => String(t ?? '').normalize('NFC').replace(/⅓/g, '1/3').replace(/₂/g, '2').toLocaleLowerCase().replace(/[^\p{L}\p{N}✓✗☺☹→+=%€]+/gu, '');
/* Stücke der Daten einer Aufgabe: Körper (steht in jeder Sprache gleich da) */
function inhaltKoerper(q) {
  const ohneLuecke = t => String(t || '').split(/\[\[[\w-]+\]\]|\n/);
  const s = [...ohneLuecke(q.text)];
  (q.options || []).forEach(o => s.push(o.text));
  (q.items || []).forEach(o => s.push(o.text ?? o.start));
  (q.categories || []).forEach(o => s.push(o.label));
  (q.pairs || []).forEach(p => s.push(p.left, p.right));
  (q.distractors || []).forEach(p => s.push(p.text ?? p));
  (q.columns || []).forEach(c => s.push(c));
  (q.rows || []).flat().forEach(c => typeof c === 'string' && s.push(c));
  (q.errors || []).forEach(e => s.push(e.wrong));
  (q.gaps || []).forEach(g => (g.options ? s.push(...g.options) : q.wordBank && s.push(g.acceptedAnswers[0])));
  if (q.wordBank) s.push(...(q.extraWords || []));
  return s;
}
const inhaltSaetze = t => String(t || '').split(/(?<=[.!?…][»“”)]?)\s+|\n/).filter(z => /\p{L}/u.test(z));
/* Vorgaben im italienischen Auftrag, ohne die sich die Aufgabe nicht lösen lässt: Zitate, eigene Zeilen, Situation/Beispiel, Wortlisten */
function inhaltVorgaben(q) {
  const p = String(q.prompt || '').replace(/^\s*\*\*B\.\d\*\*/, '');
  const s = [];
  [...p.matchAll(/«([^«»]+)»/g)].forEach(m => s.push(m[1]));
  p.split('\n').slice(1).forEach(z => z.trim() && s.push(z));
  const m = /(?:Situazione|Realtà|Significato|Esempio|esempio|Il sondaggio dice|Parole utili|parole utili):\s*([\s\S]+)$/.exec(p);
  if (m) s.push(...inhaltSaetze(m[1]).filter(z => !/^(?:\*\*)?Mediazione|^riferisci/.test(z)));
  // „Usa almeno tre di queste espressioni: a, b, c“ · „Usa vorrei, mi dia, quanto costa …“: jeder Ausdruck einzeln (ohne Grammatikwörter)
  inhaltSaetze(p.replace(/«[^«»]*»/g, ' ')).forEach(z => {
    const l = /(?:^|\. )(?:Usa|Usate|Completa|Scegli)\b[^:]*?(?::\s*|\s(?=\p{Ll}+(?: \p{Ll}+)?, ))(.+)$/u.exec(z);
    if (!l || /esempio/.test(l[1])) return;
    const xs = l[1].split(/,\s*|\s+(?:e|o|oppure)\s+/).map(w => w.replace(/^(?:(?:e|o|oppure|anche|con|di|come|articoli)\s+)+|[.\s]+$/g, ''));
    if (xs.length >= 3 && xs.every(w => w.split(' ').length <= 4)) s.push(...xs);
  });
  return s;
}
function inhaltPruefen(ids, schnell) {
  const F = [];
  let blaetter = 0, stuecke = 0;
  const text = el => {
    const c = el.cloneNode(true);
    c.querySelectorAll('template, sup.gn, .abs-nr, .zn, .hb-run, .doc-foot').forEach(x => x.remove());
    c.querySelectorAll('.pz').forEach(p => p.replaceWith(p.getAttribute('aria-label') || '→'));
    return c.textContent;
  };
  const alt = window.hbPaginate, altP = instrPref;
  if (schnell) window.hbPaginate = () => { hbFlatHTML = document.querySelector('#teaching-print .pages > .paper').innerHTML; };
  const druckt = t => druckAuftrag(t).replace(/\s*\(\d{1,3}\s*%\)/, '').replace(/^\s*(?:\*\*)?(?:Satz|Frase|Sentence|Phrase)\s+\d+(?:\*\*)?\s*:\s*/i, '').replace(/^\s*\*\*B\.\d\*\*\s*/, '');
  const quer = t => { const d = document.createElement('div'); d.innerHTML = t; return d; };
  try {
    ids.forEach(id => {
      const x = findTask(id);
      if (!x) return F.push(id + ': nicht gefunden');
      ['target', 'de'].forEach(instr => {
        setInstrPref(instr);
        document.querySelectorAll('dialog[open]').forEach(d => d.close());
        showTeaching(id);
        printTeaching(0);
        const de = instr === 'de';
        const seiten = quer([...document.querySelectorAll('#teaching-print .pages > .paper')].map(p => p.innerHTML).join('\n'));
        // Köpfe: gekürzter Auftrag (Rest liegt in template) muss Neues sagen, nicht den Schluss des vorigen wiederholen (D47-04)
        let vor = '';
        seiten.querySelectorAll('.hb-qh:not(.hb-qh-cont):not(.hb-qh-lines)').forEach(h => {
          const p = h.querySelector(':scope > .hb-p'), v = h.querySelector(':scope > template.hb-voll');
          const t = p ? inhaltN(text(p)) : '';
          if (v && p && vor.includes(t)) F.push(`${id} ${instr}: vom Auftrag bleibt nur „${text(p).trim().slice(0, 60)}“`);
          vor = inhaltN(v ? text(quer(v.innerHTML)) : p ? text(p) : '');
        });
        [['Blatt', inhaltN(text(seiten))], ['Word', inhaltN(quer(docWordHTML()).textContent)]].forEach(([wo, T]) => {
          blaetter++;
          const soll = (t, q, was) => {
            const n = inhaltN(t);
            if (!n) return;
            stuecke++;
            // „1. fare — condizionale — io →“: Die Nummer steht als Zeilennummer in einer eigenen Spalte
            const teile = String(t).replace(/^\s*\d+[.)]\s+/, '').replace(/→\s*$/, '').split(' — ').map(inhaltN);
            const ohneNr = inhaltN(String(t).replace(/^\s*\d+[.)]\s+/, ''));
            // gemeinsamer Auftrag über den Zeilen: Es bleibt das Zitat
            const zitate = was === 'Auftrag' && q.type === 'short_answer' && seiten.querySelector('.hb-drill') ? [...String(t).matchAll(/[«„]([^»“]+)(?:[»“]|$)/g)].map(m => inhaltN(m[1])) : [];
            if (!T.includes(n) && !T.includes(ohneNr) && !(teile.length > 2 && teile.every(z => T.includes(z))) && !(zitate.length && zitate.every(z => T.includes(z)))) F.push(`${id}${q ? ' ' + q.id : ''} ${de ? 'deutsch' : 'italienisch'} ${wo}: ${was} fehlt „${String(t).trim().replace(/\s+/g, ' ').slice(0, 70)}“`);
          };
          // Lesetext: Absätze; Worterklärungen („**Parole utili:** a = b · c = d“) je Eintrag
          String(x.reading?.text || '').split('\n').flatMap(z => (/ · .* · /.test(z) ? z.split(' · ') : [z])).forEach(z => inhaltSaetze(z).forEach(s => soll(s, null, 'Lesetext')));
          x.questions.forEach(q => {
            inhaltKoerper(q).forEach(z => soll(z, q, 'Inhalt'));
            const drill = /^[^\n]{0,90}[«„][^»“\n]{1,40}[»“][.?!]?$/.test(druckt(q.prompt)) && q.type === 'short_answer';
            if (!drill) inhaltSaetze(druckt(de && q.promptHelp ? q.promptHelp : q.prompt)).forEach(z => soll(z, q, 'Auftrag'));
            if (!de || !q.promptHelp || x.language !== 'it') return;
            const frei = UEBERSETZT.filter(u => u.startsWith(id + ' ' + q.id + ': ')).map(u => inhaltN(u.slice(u.indexOf(': ') + 2)));
            // Fragen zum Text (Zitat bzw. Zeile mit „?“): Der deutsche Auftrag stellt dieselbe Frage; „richtig oder falsch“ ebenso
            const frage = z => (/\?$/.test(z.trim()) && /\?[“‘]?/.test(q.promptHelp)) || /^true_false/.test(q.type);
            inhaltVorgaben(q).forEach(z => frage(z) || frei.some(f => f && inhaltN(z).startsWith(f)) || soll(druckt(z), q, 'Vorgabe'));
          });
        });
      });
    });
  } finally {
    window.hbPaginate = alt;
    setInstrPref(altP);
  }
  return { blaetter, stuecke, fehler: F };
}
function inhaltDaten() {
  const F = [];
  const N = inhaltN;
  const xs = contentList('grammar').filter(x => x.language === 'it');
  let raster = 0, briefe = 0;
  const titel = new Set(contentList('grammar').map(x => N(x.title)));
  const anrede = /^(?:Risposta: )?(?:Car[aoie]|Gentil[ei]) [^,.!?\n]{2,32}, ?\S.*[.!?] \S/;
  const gruss = /[.!?…»] (?:Un (?:abbraccio|(?:caro )?saluto)|A presto|A domani|Cordiali saluti|Grazie(?: mille| per il (?:tuo|vostro) aiuto)?),? (?:la )?\p{Lu}[\p{L} ]{1,20}\.?$/u;
  xs.forEach(x => {
    const gleich = {};
    [['Lesetext', x.reading?.text], ...x.questions.flatMap(q => [[q.id + ' Text', q.text], [q.id + ' Musterlösung', q.modelAnswer]])].forEach(([wo, t]) =>
      String(t || '').split('\n').forEach(z => {
        if (/^(?:Car[aoie]|Gentil[ei]) [^,.!?\n]{2,32},$/.test(z)) briefe++;
        if (anrede.test(z) || gruss.test(z)) F.push(`${x.id} ${wo}: Anrede oder Gruß klebt am Text „${z.slice(0, 40)} … ${z.slice(-30)}“`);
        if ((z.match(/(?:^|[.!?»] – )\p{Lu}\p{Ll}+: /gu) || []).length > 1) F.push(`${x.id} ${wo}: zwei Sprecher in einer Zeile „${z.slice(0, 60)}“`);
      })
    );
    x.questions.forEach(q => {
      const p = q.prompt, h = q.promptHelp || '', w = `${x.id} ${q.id}`;
      // Gleicher deutscher Auftrag bei verschiedenem italienischen: Das Unterschiedliche geht auf dem deutschen Blatt verloren
      if (h) {
        const k = N(druckAuftrag(h)), a = N(druckAuftrag(p));
        if (gleich[k] && gleich[k] !== a && !hbList(q) && !inhaltKoerper(q).some(z => N(z).length > 2)) F.push(`${w}: gleicher deutscher Auftrag, anderer italienischer „${h.slice(0, 50)}“`);
        gleich[k] = a;
      }
      if (/Italienisch dabei|steht in der Aufgabe|in der Aufgabe erklärt/.test(h)) F.push(`${w}: Verweis auf etwas, das auf dem deutschen Blatt nicht steht`);
      if (/wie im Beispiel|(?:mit|der|die) (?:angegebenen|folgenden) (?:Ausdrücke|Wörter)/.test(h) && !/[:→]/.test(h) && !hbList(q) && !(q.rows || q.items || String(q.text || '').includes('→'))) F.push(`${w}: Beispiel bzw. Liste fehlt im deutschen Auftrag`);
      // D47-15/16: Der Auftrag passt zur Darstellung
      if (['gap_fill', 'gap_choice'].includes(q.type) && /tra parentesi/.test(p) && !/\(/.test(q.text)) F.push(`${w}: „tra parentesi“, im Text stehen keine Klammern`);
      if (/riquadro|aus dem (?:Merk)?[Kk]asten/.test(p + h) && !q.wordBank) F.push(`${w}: „riquadro“ bzw. „Kasten“, es gibt keinen`);
      // D47-14: Verweis auf einen Text, der nicht auf dem Blatt ist
      if (q.type === 'open_answer' && !x.reading) [...p.matchAll(/«([^«»]{8,})»/g)].forEach(m => N(m[1]) === N(x.title) && titel.has(N(m[1])) && F.push(`${w}: verweist auf den Text «${m[1]}», er steht nicht auf dem Blatt`));
      // g/D47-13: Punkte = Summe des Rasters
      const R = [...String(q.explanation || '').matchAll(/\(0–(\d+)\)/g)].reduce((s, m) => s + +m[1], 0);
      if (R && q.type === 'open_answer') {
        raster++;
        if (hbPoints(q, x) !== R) F.push(`${w}: Raster ${R} Punkte, Blatt ${hbPoints(q, x)}`);
      }
    });
  });
  // f: Test aus dem Wortschatz – nie „….“
  let verdeckt = 0;
  contentList('vocabulary').forEach(x => x.entries.forEach(w => ['definition', 'example', 'usage', 'synonyms', 'antonyms', 'family'].forEach(k => ['test-de', 'test-it'].forEach(l => {
    if (!w[k]) return;
    const t = docOhneLoesung(w, w[k], l);
    if (t.includes('…')) verdeckt++;
    if (/…\./.test(t)) F.push(`${x.id} ${w.target}: „….“ im Test`);
  }))));
  return { fehler: F, text: `${xs.length} Pakete, ${briefe} Anreden in eigener Zeile, ${raster} Schreibaufgaben mit Raster, ${verdeckt} verdeckte Wörter im Test, ${F.length} Fehler` };
}
if (typeof module !== 'undefined') module.exports = { UEBERSETZT, inhaltN, inhaltKoerper, inhaltSaetze, inhaltVorgaben, inhaltPruefen, inhaltDaten };
