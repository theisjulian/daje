/* Hörblatt: Aufgabenblatt und Lösungen als A4-Dokument, Sprache der Anweisungen waehlbar */
const HB_TXT = {
  it: { lang: 'Italiano', min: n => `circa ${n} minuti`, sheet: 'Ascolto · scheda di lavoro', key: 'Ascolto · soluzioni', name: 'Nome', cls: 'Classe', date: 'Data', pts: 'Punti', pt: p => (p === 1 ? '1 punto' : p + ' punti'), listen: 'Leggi prima le domande, poi ascolta il testo.', online: 'Ascolto online', src: 'Fonte', tr: 'Trascrizione', demo: 'Testo di esempio letto da una voce sintetica.',
    ins: { single_choice: 'Segna l’unica risposta corretta.', multiple_choice: 'Segna tutte le risposte corrette.', true_false: 'Vero o falso? Segna la risposta giusta.', matching: 'Abbina: scrivi la lettera giusta accanto a ogni numero.', ordering: 'Metti in ordine: scrivi i numeri da 1 a {n}.', gap_fill: 'Completa gli spazi vuoti.', short_answer: 'Rispondi in breve.', true_false_ng: 'Vero, falso o non detto? Segna la risposta.', word_select: 'Segna tutte le parole che senti.', gap_choice: 'Cerchia la parola giusta.', note_fill: 'Completa gli appunti.', table_fill: 'Completa la tabella.', error_correction: 'Le parole sottolineate sono sbagliate. Scrivi accanto la parola giusta.', categorize: 'Classifica: segna la colonna giusta.', speaker_match: 'Chi lo dice? Segna con una crocetta.', sentence_completion: 'Completa le frasi.', open_answer: 'Rispondi con frasi complete.' }, NG: 'Non detto', model: 'Possibile soluzione', T: 'Vero', F: 'Falso', kKey: 'Soluzioni in breve', kNo: 'N.', kAns: 'Soluzione', kPts: 'Punti', kDown: 'dall’alto in basso', kAlso: 'anche' },
  en: { lang: 'English', min: n => `about ${n} minutes`, sheet: 'Listening · worksheet', key: 'Listening · answer key', name: 'Name', cls: 'Class', date: 'Date', pts: 'Score', pt: p => (p === 1 ? '1 mark' : p + ' marks'), listen: 'Read the questions first, then listen to the recording.', online: 'Listen online', src: 'Source', tr: 'Transcript', demo: 'Sample text read by a synthetic voice.',
    ins: { single_choice: 'Tick the one correct answer.', multiple_choice: 'Tick all correct answers.', true_false: 'True or false? Tick the right answer.', matching: 'Match: write the correct letter next to each number.', ordering: 'Put in order: write the numbers 1 to {n}.', gap_fill: 'Fill in the gaps.', short_answer: 'Answer briefly.', true_false_ng: 'True, false or not given? Tick the right answer.', word_select: 'Tick all the words you hear.', gap_choice: 'Circle the correct word.', note_fill: 'Complete the notes.', table_fill: 'Complete the table.', error_correction: 'The underlined words are wrong. Write the correct word next to them.', categorize: 'Sort: tick the correct column.', speaker_match: 'Who says it? Tick the right column.', sentence_completion: 'Complete the sentences.', open_answer: 'Answer in full sentences.' }, NG: 'Not given', model: 'Possible answer', T: 'True', F: 'False', kKey: 'Answer key (short)', kNo: 'No.', kAns: 'Answer', kPts: 'Marks', kDown: 'top to bottom', kAlso: 'also' },
  fr: { lang: 'Français', min: n => `environ ${n} minutes`, sheet: 'Écoute · fiche de travail', key: 'Écoute · corrigé', name: 'Nom', cls: 'Classe', date: 'Date', pts: 'Points', pt: p => (p === 1 ? '1 point' : p + ' points'), listen: 'Lis d’abord les questions, puis écoute l’enregistrement.', online: 'Écouter en ligne', src: 'Source', tr: 'Transcription', demo: 'Texte d’exemple lu par une voix de synthèse.',
    ins: { single_choice: 'Coche la seule réponse correcte.', multiple_choice: 'Coche toutes les réponses correctes.', true_false: 'Vrai ou faux ? Coche la bonne réponse.', matching: 'Associe : écris la bonne lettre à côté de chaque numéro.', ordering: 'Remets dans l’ordre : écris les numéros de 1 à {n}.', gap_fill: 'Complète les trous.', short_answer: 'Réponds brièvement.', true_false_ng: 'Vrai, faux ou non mentionné ? Coche la bonne réponse.', word_select: 'Coche tous les mots que tu entends.', gap_choice: 'Entoure le bon mot.', note_fill: 'Complète les notes.', table_fill: 'Complète le tableau.', error_correction: 'Les mots soulignés sont faux. Écris le bon mot à côté.', categorize: 'Classe : coche la bonne colonne.', speaker_match: 'Qui le dit ? Coche la bonne colonne.', sentence_completion: 'Complète les phrases.', open_answer: 'Réponds par des phrases complètes.' }, NG: 'Non mentionné', model: 'Réponse possible', T: 'Vrai', F: 'Faux', kKey: 'Corrigé (court)', kNo: 'N°', kAns: 'Réponse', kPts: 'Points', kDown: 'de haut en bas', kAlso: 'aussi' },
  es: { lang: 'Español', min: n => `unos ${n} minutos`, sheet: 'Comprensión auditiva · ficha', key: 'Comprensión auditiva · soluciones', name: 'Nombre', cls: 'Clase', date: 'Fecha', pts: 'Puntos', pt: p => (p === 1 ? '1 punto' : p + ' puntos'), listen: 'Lee primero las preguntas y después escucha la grabación.', online: 'Escuchar en línea', src: 'Fuente', tr: 'Transcripción', demo: 'Texto de ejemplo leído por una voz sintética.',
    ins: { single_choice: 'Marca la única respuesta correcta.', multiple_choice: 'Marca todas las respuestas correctas.', true_false: '¿Verdadero o falso? Marca la respuesta correcta.', matching: 'Relaciona: escribe la letra correcta junto a cada número.', ordering: 'Ordena: escribe los números del 1 al {n}.', gap_fill: 'Completa los huecos.', short_answer: 'Responde brevemente.', true_false_ng: '¿Verdadero, falso o no se menciona? Marca la respuesta.', word_select: 'Marca todas las palabras que oyes.', gap_choice: 'Rodea la palabra correcta.', note_fill: 'Completa las notas.', table_fill: 'Completa la tabla.', error_correction: 'Las palabras subrayadas son incorrectas. Escribe al lado la palabra correcta.', categorize: 'Clasifica: marca la columna correcta.', speaker_match: '¿Quién lo dice? Marca la columna correcta.', sentence_completion: 'Completa las frases.', open_answer: 'Responde con frases completas.' }, NG: 'No se menciona', model: 'Respuesta posible', T: 'Verdadero', F: 'Falso', kKey: 'Soluciones (breve)', kNo: 'N.º', kAns: 'Solución', kPts: 'Puntos', kDown: 'de arriba abajo', kAlso: 'también' },
  de: { lang: null, min: n => `ca. ${n} Minuten`, sheet: 'Hörverstehen · Aufgabenblatt', key: 'Hörverstehen · Lösungsschlüssel', name: 'Name', cls: 'Klasse', date: 'Datum', pts: 'Punkte', pt: p => (p === 1 ? '1 Punkt' : p + ' Punkte'), listen: 'Lies zuerst die Aufgaben, dann hörst du den Text.', online: 'Online anhören', src: 'Quelle', tr: 'Transkript', demo: 'Beispieltext, gelesen mit synthetischer Stimme.',
    ins: { single_choice: 'Kreuze die eine richtige Antwort an.', multiple_choice: 'Kreuze alle richtigen Antworten an.', true_false: 'Richtig oder falsch? Kreuze an.', matching: 'Ordne zu: Schreibe den passenden Buchstaben neben jede Zahl.', ordering: 'Bringe in die richtige Reihenfolge: Schreibe die Zahlen 1 bis {n}.', gap_fill: 'Ergänze die Lücken.', short_answer: 'Antworte kurz.', true_false_ng: 'Richtig, falsch oder nicht im Text? Kreuze an.', word_select: 'Kreuze alle Wörter an, die du hörst.', gap_choice: 'Kreise das richtige Wort ein.', note_fill: 'Ergänze die Notizen.', table_fill: 'Ergänze die Tabelle.', error_correction: 'Die unterstrichenen Wörter sind falsch. Schreibe das richtige Wort daneben.', categorize: 'Ordne zu: Kreuze die passende Spalte an.', speaker_match: 'Wer sagt das? Kreuze die passende Spalte an.', sentence_completion: 'Vervollständige die Sätze.', open_answer: 'Antworte in ganzen Sätzen.' }, NG: 'Nicht im Text', model: 'Mögliche Lösung', T: 'Richtig', F: 'Falsch', kKey: 'Lösungsschlüssel kurz', kNo: 'Nr.', kAns: 'Lösung', kPts: 'Punkte', kDown: 'von oben nach unten', kAlso: 'auch' }
};
let hbBelegCtx = null; // Build 24: Übung, deren Musterlösungen gerade gedruckt werden (Fundstellen [Absatz])
let hbOpt = { link: true, transcript: false, solutions: false, compact: false };
/* Build 24 (L23-09): Weblink-Hörpakete – die offizielle Seite mit dem Video steht auf dem Blatt (Adresse und QR-Code),
   damit die Klasse sie mit Papier und iPad ohne Abtippen öffnet. */
const hbWeb = x => (x?.media?.type === 'link' && /^https:\/\//.test(x.media.url || '') ? x.media.url : '');
const hbWebLabel = L => ({ it: 'Video sul sito ufficiale', en: 'Video on the official website', fr: 'Vidéo sur le site officiel', es: 'Vídeo en la web oficial' })[L] || 'Video auf der offiziellen Seite';
const hbLetters = 'ABCDEFGHIJKLMNOP';

// Kopf einer Aufgabe auf dem Blatt: genau eine Anweisung.
// Grammatik: die Aufgabenanweisung selbst; der Hinweis zur Papierform nur, wo das Blatt anders funktioniert als die App.
// Zielsprache: keine deutsche Klammer. Deutsch: die deutsche Fassung ersetzt die zielsprachige.
// Lesetext auf dem Blatt: vor den Aufgaben, als eigener Kasten (wird beim Seitenumbruch nicht geteilt, wenn möglich)
// Build 24 (L23-02/L23-06): gleiche Absätze wie in der App (lesetextTeile), Oberstufen-Texte mit Absatznummern und
// Zeilennummern (dialog.js → zeilenNummern nach dem Seitenumbruch); Worterklärungen als eigener Kasten mit Liste.
// Build 33 · Druck (WP7): kein Herkunftsvermerk im Text („Übungstext (eigener Text)“ steht in den Quellen am Ende);
// die Kurz-Quelle (srck) steht direkt unter dem Text, die vollständige Angabe am Ende des Dokuments.
const hbReading = (x, srck = '') => {
  if (!x.reading) return '';
  const T = lesetextTeile(x);
  const text = { ...T, teile: T.teile.filter(t => t.p) };
  const annot = T.teile.filter(t => t.annot);
  const k = srck ? `<div class="hb-srck">${srck}</div>` : '';
  return `<li class="hb-reading${T.nummern ? ' hb-zn' : ''}"${T.nummern ? ` data-zn="${esc(x.id)}"` : ''}lang="${esc(x.reading.language || x.language || 'it')}">${x.reading.title ? `<h3>${rich(x.reading.title)}</h3>` : ''}${lesetextHTML(text)}${annot.length ? '' : k}</li>${annot.length ? `<li class="hb-annot" lang="${esc(x.reading.language || x.language || 'it')}">${lesetextHTML({ teile: annot })}${k}</li>` : ''}`;
};
/* Build 33 · Druck (P3-01): Titel und Aufträge auf Papier ohne Teil-Zähler. „(2)“ am Titelende entfällt (steht nur ein
   Teil auf dem Blatt) bzw. wird in der Reihenfolge des Blatts neu gezählt (wsSheetHTML); „(parte 1/2)“ im Auftrag entfällt,
   die Teilaufgaben tragen ohnehin a, b, c. */
const druckTitel = t => String(t || '').replace(/\s*\(\d+\)\s*$/, '').replace(/\s\(\d\)(?=:)/, ''); // Build 34 (P4-06c): auch „Titel (2): Untertitel“
const druckAuftrag = p => String(p || '').replace(/\s*\((?:parte|Teil|part|partie)\s+\d+\s*\/\s*\d+\)/gi, '');
/* Build 33 · Druck: Punkte rechts neben dem Auftrag („/ 10“), abschaltbar im Anpassen-Dialog (docState.points). */
const hbPtsOn = () => typeof docState === 'undefined' || docState.points !== false;
const hbPtsHTML = n => (n && hbPtsOn() ? `<span class="hb-pts">/ ${n}</span>` : '');
/* Build 34 · Druck (P4-05): Abitur Teil B – der Auftrag beginnt mit „**B.1**“ und nennt die Gewichtung „(30 %)“. Auf Papier
   wird „B.1“ zur Nummer in der hängenden Spalte und „30 %“ steht rechts (statt „/ n“ Punkte); gewertet wird in Prozent. */
const hbTeilB = q => {
  const m = /^\s*\*\*(B\.\d)\*\*\s*/.exec(String(q && q.prompt || ''));
  if (!m) return null;
  const pc = /\s*\((\d{1,3})\s*%\)/.exec(q.prompt);
  // ohne Angabe im Auftrag: Gewichtung des Formats (B.1 30 %, B.2 40 %, B.3 30 % – wie im Kasten „Consigli“ der Übungen)
  return { nr: m[1], pct: pc ? +pc[1] : { 'B.1': 30, 'B.2': 40, 'B.3': 30 }[m[1]] || 0, strip: t => String(t || '').replace(/^\s*\*\*B\.\d\*\*\s*/, '').replace(/\s*\(\d{1,3}\s*%\)/, '') };
};
const hbPctHTML = q => {
  const b = hbTeilB(q);
  return b && b.pct && hbPtsOn() ? `<span class="hb-pts hb-pct">${b.pct}\u202f%</span>` : '';
};
/* Build 34 · Druck (P4-23): gleicher Auftrag in mehreren Teilaufgaben einer Übung („Riordina i gruppi di parole.“) und der
   Papierhinweis stehen nur einmal; „Satz 4:“/„Frase 4:“ vor dem Auftrag entfällt (die Teilaufgabe trägt ihren Buchstaben). */
let hbHeadCtx = { x: null, p: '', hints: new Set() };
const HB_LBL = {
  de: { cont: 'Fortsetzung', ans: 'Deine Antwort', notes: 'Notizen', paper: n => `Schreibe deinen Text (${n}) auf Linienpapier.` },
  it: { cont: 'continua', ans: 'La tua risposta', notes: 'Appunti', paper: n => `Scrivi il testo (${n}) su un foglio a righe.` },
  en: { cont: 'continued', ans: 'Your answer', notes: 'Notes', paper: n => `Write your text (${n}) on lined paper.` },
  fr: { cont: 'suite', ans: 'Ta réponse', notes: 'Notes', paper: n => `Écris ton texte (${n}) sur une feuille lignée.` },
  es: { cont: 'continuación', ans: 'Tu respuesta', notes: 'Notas', paper: n => `Escribe tu texto (${n}) en una hoja rayada.` }
};
const hbLbl = L => HB_LBL[L] || HB_LBL.de;
const HB_PAPER_HINT = new Set(['matching', 'ordering', 'categorize', 'error_correction', 'speaker_match']);
/* Build 10 (L8): Offene Aufgabe mit nummerierter Liste im Auftrag („1. prendili … 10. scegli“): Auf Papier steht hinter
   jedem Eintrag die eigene Schreiblinie (wie bei Satzergänzungen), statt Einträge oben und lose Linien darunter. */
function hbList(q) {
  if (q.type !== 'open_answer') return null;
  const lines = String(q.prompt || '').split('\n');
  const items = [];
  for (let i = lines.length - 1; i >= 0; i--) {
    const m = /^\s*(\d+)[.)]\s+(.+)$/.exec(lines[i]);
    if (!m) break;
    items.unshift({ n: m[1], text: m[2].trim() });
  }
  if (items.length < 3) return null;
  const model = {};
  String(q.modelAnswer || '').split('\n').forEach(l => {
    const m = /^\s*(\d+)[.)]\s+(.+)$/.exec(l);
    if (m) model[m[1]] = m[2].trim();
  });
  return { head: lines.slice(0, lines.length - items.length).join('\n').trim(), items, model };
}
function hbHead(x, q, no, t, prompt) {
  const de = instrFor(x.language) === 'de';
  const L = de ? 'de' : x.language;
  const list = hbList(q);
  if (list) prompt = prompt.split('\n').slice(0, -list.items.length).join('\n').trim();
  const deP = de && q.promptHelp;
  let p = druckAuftrag(deP ? q.promptHelp : prompt);
  const ins = (t.ins[q.type] || '').replace('{n}', q.items ? q.items.length : '');
  // Build 34 · Druck (P4-05): Teil B – „B.1“ als Nummer, Gewichtung in Prozent rechts
  const tb = hbTeilB(q);
  if (tb) {
    no = tb.nr;
    p = tb.strip(p);
  }
  const pts = tb ? hbPctHTML(q) : hbPtsHTML(hbPoints(q, x));
  const noPts = !pts && hbPtsOn() && hbOral(x) ? ' no-pts' : '';
  // Build 34 · Druck (P4-02): Auftrag in seiner Sprache (deutsch oder Zielsprache), Hinweise in der Sprache des Blatts
  const pl = deP ? 'de' : x.language;
  if (x.kind === 'grammar') {
    if (hbHeadCtx.x !== x) hbHeadCtx = { x, p: '', hints: new Set() };
    // Build 34 (P4-23): „Satz 4:“ streichen; gleicher Auftrag wie die Teilaufgabe davor → nur einmal
    if (x.questions.length > 1) p = p.replace(/^\s*(?:\*\*)?(?:Satz|Frase|Sentence|Phrase)\s+\d+(?:\*\*)?\s*:\s*/i, '');
    const same = x.questions.length > 1 && p.trim() && p.trim() === hbHeadCtx.p;
    hbHeadCtx.p = p.trim();
    const showHint = HB_PAPER_HINT.has(q.type) && ins && !hbHeadCtx.hints.has(q.type);
    if (showHint) hbHeadCtx.hints.add(q.type);
    const hint = showHint ? `<div class="hb-hint" lang="${esc(L)}">${esc(ins)}</div>` : '';
    // Build 32 · Druck (R30-08): Wahlaufgabe B.3 mit 3.1/3.2 als hängende Teile (wie in der App, promptWahlHTML)
    return `<div class="hb-qh g${pts ? ' has-pts' : ''}${noPts}${same ? ' same' : ''}"><b class="n">${no}</b>${same ? '' : `<div class="hb-p" lang="${esc(pl)}">${typeof promptWahlHTML === 'function' ? promptWahlHTML(p) : rich(p)}</div>`}${hint}${pts}</div>`;
  }
  return `<div class="hb-qh${pts ? ' has-pts' : ''}${noPts}"><b class="n">${no}</b><div class="hb-ins" lang="${esc(L)}">${esc(ins)}</div><div class="hb-p" lang="${esc(pl)}">${rich(p)}</div>${pts}</div>`;
}
/* Build 34 · Druck (P4-05): Kolloquium (mündlich) ohne Punkte – ein Referat wird nicht in Punkten je Auftrag gewertet. */
const hbOral = x => !!(x && x.catalog && (x.catalog.tags || []).includes('kolloquium'));

function hbPoints(q, x) {
  if (hbTeilB(q) || hbOral(x)) return 0; // Build 34 (P4-05): Teil B in Prozent, Kolloquium ohne Punkte
  if (q.type === 'matching') return q.pairs.length;
  if (q.type === 'gap_fill' || q.type === 'note_fill' || q.type === 'gap_choice') return q.gaps.length;
  if (q.type === 'error_correction') return q.errors.length;
  if (q.type === 'table_fill') return q.rows.flat().filter(c => typeof c === 'object').length;
  if (q.type === 'categorize' || q.type === 'speaker_match') return q.items.length;
  if (q.type === 'word_select') return q.correctOptionIds.length;
  if (q.type === 'open_answer') {
    // Build 34 · Druck (P4-05): offene Aufgaben nach ihrem Umfang – Einträge der Liste, verlangte Zahl („Scrivi 5 frasi“),
    // sonst nach dem Schreibraum (je zwei Linien ein Punkt, 2–6)
    if (q.points) return q.points;
    const L = hbList(q);
    if (L) return L.items.length;
    const NUM = { due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, dieci: 10, two: 2, three: 3, four: 4, five: 5, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6 };
    const m = /\b(\d{1,2}|due|tre|quattro|cinque|sei|sette|otto|dieci|two|three|four|five|zwei|drei|vier|fünf|sechs)\s+(?:(?:brevi|kurze|short)\s+)?(frasi|domande|esempi|Sätze|Fragen|Beispiele|sentences|questions|examples)\b/i.exec(q.prompt || '');
    if (m) return Math.min(10, +m[1] || NUM[m[1].toLowerCase()] || 2);
    return Math.min(6, Math.max(2, Math.round((q.lines || 4) / 2)));
  }
  if (q.type === 'sentence_completion') return q.items.length;
  return 1;
}
/* Build 32 · Druck (P2-03): Alle Lücken einer Aufgabe gleich breit – die Breite richtet sich nach der längsten Lösung
   der Aufgabe (2,6 mm je Zeichen + 8 mm für die Handschrift, 28–60 mm) und verrät so keine einzelne Antwort.
   Lösungsblatt mit derselben Mindestbreite (gleiches Seitenbild zum Vergleichen). */
const hbGapMM = answers => {
  const n = Math.max(0, ...answers.map(a => String(a || '').trim().length));
  return Math.round(Math.min(60, Math.max(28, n * 2.6 + 8)));
};
const hbGapW = answers => ` style="min-width:${hbGapMM([].concat(answers))}mm"`;
const hbGaps = (q, sol, list) =>
  gapHTML(q.text, id => {
    const g = list.find(v => v.id === id);
    return `<span class="gp ${sol ? 'filled' : ''}"${hbGapW(list.map(v => v.acceptedAnswers[0]))}>${sol ? esc(g.acceptedAnswers[0]) : ''}</span>`;
  });
/* Build 35 · Druck (Runde 5): Lückentext mit mehreren Zeilen (eine Zeile je Satz/Aussage) → je Zeile ein eigener Block mit
   gleichem Abstand; die Seitenaufteilung teilt nur zwischen den Zeilen, nie innerhalb (vorher ein Fließabsatz mit <br>:
   ungleiche Abstände und „«Non tornare tardi!»“ auf Seite 1, „→ … di non ___ tardi.“ auf Seite 2). Ein Absatz bleibt Fließtext. */
// Build 35: Adressen nur an „/“, „?“, „&“ umbrechen (dzUrl in worksheet.js)
const hbUrl = h => (typeof dzUrl === 'function' ? dzUrl(h) : h);
function hbGapBlock(html, cls = '') {
  const items = html.split(/<br>/).map(s => s.trim()).filter(Boolean);
  if (items.length < 2) return `<p class="hb-gap${cls}">${html}</p>`;
  return `<div class="hb-gap hb-gis${cls}">${items.map(s => `<p class="hb-gi">${s}</p>`).join('')}</div>`;
}
function hbBody(q, t, sol) {
  const o = txt => `<div class="hb-o"><i class="bx"></i><span>${esc(txt)}</span></div>`;
  switch (q.type) {
    case 'single_choice':
    case 'multiple_choice':
      // Build 34 · Druck (P4-26): Lösungen nur mit der richtigen Antwort (Buchstabe wie auf dem Blatt) – kürzer zum Vergleichen
      if (sol) {
        const ok = op => q.correctOptionId === op.id || (q.correctOptionIds || []).includes(op.id);
        return `<div class="hb-opts hb-opts-sol">${optOrder(q).map((op, i) => (ok(op) ? `<div class="hb-o ok"><i class="bx"></i><span><b>${hbLetters[i]}</b> ${rich(op.text)}</span></div>` : '')).join('')}</div>`;
      }
      // Kurze Antworten zweispaltig: spart Platz, ohne die Lesbarkeit zu verlieren.
      return `<div class="hb-opts${q.options.length >= 3 && q.options.every(op => op.text.length <= 34) ? ' cols2' : ''}">${optOrder(q).map((op, i) => `<div class="hb-o ${sol && (q.correctOptionId === op.id || (q.correctOptionIds || []).includes(op.id)) ? 'ok' : ''}"><i class="bx"></i><span><b>${hbLetters[i]}</b> ${rich(op.text)}</span></div>`).join('')}</div>`;
    case 'true_false':
      return `<div class="hb-tf"><div class="hb-o ${sol && q.answer ? 'ok' : ''}"><i class="bx"></i><span>${esc(t.T)}</span></div><div class="hb-o ${sol && !q.answer ? 'ok' : ''}"><i class="bx"></i><span>${esc(t.F)}</span></div></div>`;
    case 'matching': {
      const right = hbMatchRight(q);
      const letter = id => hbLetters[right.findIndex(r => r.ids.includes(id))];
      return `<div class="hb-match"><div>${q.pairs.map((p, i) => `<div class="hb-m"><b>${i + 1}</b><span>${rich(p.left)}</span><em class="${sol ? 'filled' : ''}">${sol ? letter(p.id) : ''}</em></div>`).join('')}</div><div>${right.map((r, i) => `<div class="hb-r"><b>${hbLetters[i]}</b><span>${rich(r.text)}</span></div>`).join('')}</div></div>`;
    }
    case 'ordering':
      return seededOrder(q.items, q.id).map(it => `<div class="hb-o"><i class="bx num ${sol ? 'filled' : ''}">${sol ? q.items.findIndex(z => z.id === it.id) + 1 : ''}</i><span>${rich(it.text)}</span></div>`).join('');
    case 'gap_fill': {
      // Build 26: **fett**/*kursiv* im Lückentext wie in der App (gapHTML: erst escapen, dann auszeichnen)
      const html = gapHTML(q.text, id => {
        const g = q.gaps.find(v => v.id === id);
        return `<span class="gp ${sol ? 'filled' : ''}"${hbGapW(q.gaps.map(v => v.acceptedAnswers[0]))}>${sol ? esc(g.acceptedAnswers[0]) : ''}</span>`;
      });
      const bank = q.wordBank ? [...new Set([...q.gaps.map(g => g.acceptedAnswers[0]), ...(q.extraWords || [])])].sort((a, b) => a.localeCompare(b)) : [];
      return `${bank.length ? `<div class="hb-bank">${bank.map(w => `<span>${esc(w)}</span>`).join('')}</div>` : ''}${hbGapBlock(html)}`;
    }
    case 'true_false_ng':
      return `<div class="hb-tf">${[['true', t.T], ['false', t.F], ['not_given', t.NG]].map(([v, l]) => `<div class="hb-o ${sol && q.answer === v ? 'ok' : ''}"><i class="bx"></i><span>${esc(l)}</span></div>`).join('')}</div>`;
    case 'word_select':
      return `<div class="hb-words">${q.options.map(o => `<div class="hb-o ${sol && q.correctOptionIds.includes(o.id) ? 'ok' : ''}"><i class="bx"></i><span>${rich(o.text)}</span></div>`).join('')}</div>`;
    case 'gap_choice':
      return hbGapBlock(
        gapHTML(q.text, id => {
          const g = q.gaps.find(v => v.id === id);
          // Klammern als echter Text (nicht ::before/::after): Die PDF-Ausgabe zeigte sonst „()“ vor den Möglichkeiten.
          return `<span class="hb-gc hb-gc-t"><i class="hb-gc-p">(</i>${[...g.options].sort((a, b) => a.localeCompare(b)).map(o => `<span class="${sol && o === g.answer ? 'ok' : ''}">${esc(o)}</span>`).join('<i>/</i>')}<i class="hb-gc-p">)</i></span>`;
        }),
        ' hb-gch'
      );
    case 'note_fill':
      return `<ul class="hb-notes">${hbGaps(q, sol, q.gaps).split('\n').filter(l => l.trim()).map(l => `<li>${l}</li>`).join('')}</ul>`;
    case 'error_correction':
      return hbGapBlock(
        gapHTML(q.text, id => {
          const e = q.errors.find(v => v.id === id);
          return `<u>${esc(e.wrong)}</u> <span class="gp ${sol ? 'filled' : ''}"${hbGapW(q.errors.map(v => v.acceptedAnswers[0]))}>${sol ? esc(e.acceptedAnswers[0]) : ''}</span>`;
        }),
        ' hb-ec'
      );
    case 'table_fill':
      return `<table class="hb-tbl"><thead><tr>${q.columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${q.rows
        .map(r => `<tr>${r.map(c => (typeof c === 'string' ? `<td>${esc(c)}</td>` : `<td class="blank ${sol ? 'filled' : ''}">${sol ? esc(c.acceptedAnswers[0]) : ''}</td>`)).join('')}</tr>`)
        .join('')}</tbody></table>`;
    case 'categorize':
    case 'speaker_match': {
      const items = q.type === 'categorize' ? seededOrder(q.items, q.id) : q.items;
      return `<table class="hb-grid"><thead><tr><th></th>${q.categories.map(c => `<th>${esc(c.label)}</th>`).join('')}</tr></thead><tbody>${items
        .map((it, i) => `<tr><td><b>${i + 1}</b> ${rich(it.text)}</td>${q.categories.map(c => `<td class="c"><i class="bx ${sol && it.category === c.id ? 'on' : ''}"></i></td>`).join('')}</tr>`)
        .join('')}</tbody></table>`;
    }
    case 'sentence_completion':
      return `<div class="hb-sc">${q.items.map((it, i) => `<div class="hb-sc-row"><b>${i + 1}</b><span>${rich(it.start)}</span><span class="gp ${sol ? 'filled' : ''}">${sol ? esc(it.modelAnswer || it.acceptedAnswers[0]) : ''}</span></div>`).join('')}</div>`;
    case 'open_answer':
      if (hbList(q)) {
        const L = hbList(q);
        return `<div class="hb-sc hb-entries">${L.items.map(it => `<div class="hb-sc-row"><b>${esc(it.n)}</b><span>${rich(it.text)} →</span><span class="gp ${sol ? 'filled' : ''}">${sol ? esc(L.model[it.n] || '') : ''}</span></div>`).join('')}</div>`;
      }
      return sol
        ? `<div class="hb-sol hb-model"><span>${esc(t.model)}</span> ${q.answerLanguage ? `<div lang="${esc(q.answerLanguage)}">${rich(belegAbsatz(hbBelegCtx, q.modelAnswer) || '–')}</div>` : rich(belegAbsatz(hbBelegCtx, q.modelAnswer) || '–')}</div>` /* Build 13: Absätze und Auszeichnung wie in der App */
        : hbLines(q, t);
    default:
      return sol
        ? `<div class="hb-sol"><b>${esc(q.modelAnswer || q.acceptedAnswers?.[0] || '')}</b>${(q.acceptedAnswers || []).filter(a => a !== q.modelAnswer).length ? ` <span>· ${esc(t.kAlso)}: ${esc(q.acceptedAnswers.filter(a => a !== q.modelAnswer).join(' / '))}</span>` : ''}</div>`
        : '<div class="hb-line"></div>';
  }
}
/* Build 34 · Druck (P4-24): Schreibraum nach dem Umfang. Nennt der Auftrag ein Wortziel, gibt es etwa 10 Wörter je Linie
   (9 mm, Handschrift); längere Texte (über 150 Wörter) schreibt man auf Linienpapier – auf dem Blatt stehen dann der Hinweis
   und sechs Linien für Notizen (wie im Abitur). Ohne Wortziel gilt die Zahl der Linien aus der Aufgabe (2–12). */
function hbLines(q, t) {
  const L = Object.keys(HB_TXT).find(k => HB_TXT[k] === t) || 'de';
  const z = typeof wortZiel === 'function' ? wortZiel(q) : null;
  const w = z ? z.max || z.min || 0 : 0;
  const line = '<div class="hb-line"></div>';
  if (w > 150) {
    const W = { de: 'Wörter', it: 'parole', en: 'words', fr: 'mots', es: 'palabras' }[L] || 'Wörter';
    const ca = { de: 'ca.', it: 'circa', en: 'about', fr: 'environ', es: 'unas' }[L] || 'ca.';
    const n = z.min && z.max && z.min !== z.max ? `${z.min}–${z.max}\u00a0${W}` : `${ca} ${w}\u00a0${W}`;
    return `<p class="hb-paper" lang="${esc(L)}">${esc(hbLbl(L).paper(n))}</p><div class="hb-notes-h" lang="${esc(L)}">${esc(hbLbl(L).notes)}</div>${line.repeat(6)}`;
  }
  const n = w ? Math.min(15, Math.max(q.lines || 4, Math.ceil(w / 10))) : Math.min(12, Math.max(2, q.lines || 4));
  return line.repeat(n);
}
/* Build 10 (L4): Rechte Spalte einer Zuordnung auf Papier. Gleich lautende Werte (z. B. „noi“ und „Marco e io“ → abbiamo)
   stehen nur einmal da, mit einem Buchstaben: So ist der Schlüssel eindeutig. Digital zählt ohnehin der Text. */
function hbMatchRight(q) {
  const key = t => String(t).toLocaleLowerCase().replace(/\s+/g, ' ').trim();
  const out = [];
  for (const r of seededOrder([...q.pairs.map(p => ({ id: p.id, text: p.right })), ...(q.distractors || []).map((d, i) => ({ id: 'x' + i, text: d }))], q.id)) {
    const same = out.find(o => key(o.text) === key(r.text));
    if (same) same.ids.push(r.id);
    else out.push({ text: r.text, ids: [r.id] });
  }
  return out;
}
/* Kurzer Lösungsschlüssel: eine Zeile pro Aufgabe, so wie Lehrkräfte ihn zum Korrigieren neben das Blatt legen. */
function hbAnswer(q, t) {
  const letter = id => hbLetters[(q.options ? optOrder(q) : []).findIndex(o => o.id === id)];
  switch (q.type) {
    case 'single_choice':
      return `<b>${letter(q.correctOptionId)}</b> ${esc(q.options.find(o => o.id === q.correctOptionId).text)}`;
    case 'multiple_choice':
      return q.correctOptionIds.map(id => `<b>${letter(id)}</b>`).join(', ');
    case 'true_false':
      return `<b>${esc(q.answer ? t.T : t.F)}</b>`;
    case 'matching': {
      const right = hbMatchRight(q);
      return q.pairs.map((p, i) => `${i + 1} <b>${hbLetters[right.findIndex(r => r.ids.includes(p.id))]}</b>`).join(' · ');
    }
    case 'ordering':
      return `${esc(t.kDown)}: <b>${seededOrder(q.items, q.id).map(it => q.items.findIndex(z => z.id === it.id) + 1).join(' · ')}</b>`;
    case 'gap_fill':
    case 'note_fill':
      return q.gaps.map((g, i) => `(${i + 1}) <b>${esc(g.acceptedAnswers[0])}</b>`).join(' · ');
    case 'true_false_ng':
      return `<b>${esc({ true: t.T, false: t.F, not_given: t.NG }[q.answer])}</b>`;
    case 'word_select':
      return q.options.filter(o => q.correctOptionIds.includes(o.id)).map(o => `<b>${rich(o.text)}</b>`).join(' · ');
    case 'gap_choice':
      return q.gaps.map((g, i) => `(${i + 1}) <b>${esc(g.answer)}</b>`).join(' · ');
    case 'error_correction':
      return q.errors.map(e => `${esc(e.wrong)} → <b>${esc(e.acceptedAnswers[0])}</b>`).join(' · ');
    case 'table_fill':
      return q.rows.flat().filter(c => typeof c === 'object').map((g, i) => `(${i + 1}) <b>${esc(g.acceptedAnswers[0])}</b>`).join(' · ');
    case 'categorize':
    case 'speaker_match': {
      const items = q.type === 'categorize' ? seededOrder(q.items, q.id) : q.items;
      return items.map((it, i) => `${i + 1} <b>${esc(q.categories.find(c => c.id === it.category).label)}</b>`).join(' · ');
    }
    case 'sentence_completion':
      return q.items.map((it, i) => `(${i + 1}) <b>${esc(it.modelAnswer || it.acceptedAnswers[0])}</b>`).join(' · ');
    case 'open_answer':
      if (hbList(q) && Object.keys(hbList(q).model).length) return hbList(q).items.map(it => `(${esc(it.n)}) <b>${esc(hbList(q).model[it.n] || '–')}</b>`).join(' · ');
      return `<span class="hb-also">${esc(t.model)}:</span> ${esc(q.modelAnswer || '–')}`;
    default: {
      const more = (q.acceptedAnswers || []).filter(a => a !== q.modelAnswer);
      return `<b>${esc(q.modelAnswer || q.acceptedAnswers?.[0] || '')}</b>${more.length ? ` <span class="hb-also">${esc(t.kAlso)}: ${esc(more.join(' / '))}</span>` : ''}`;
    }
  }
}
/* Build 33 · Druck (WP8): kompakter Schlüssel für Lehrkräfte (Konzept S. 7). Je Aufgabe eine Zeile: Nummer in der
   hängenden Spalte, die Lösungen als Fließzeile mit kleinen grauen Indizes (gleiche Nummern wie auf dem Blatt), rechts
   die Punkte. Offene Aufgaben: Musterlösung kompakt mit linker Linie. Keine Erklärungen (die stehen in „Lösungen“). */
function hbKeyHTML(q, t) {
  const it = (n, v) => `<span class="kk"><span class="kn">${n}</span>${v}</span>`;
  const list = arr => arr.map(([n, v]) => it(n, v)).join('');
  const letter = id => hbLetters[(q.options ? optOrder(q) : []).findIndex(o => o.id === id)];
  switch (q.type) {
    case 'single_choice':
      return it(letter(q.correctOptionId), rich(q.options.find(o => o.id === q.correctOptionId).text));
    case 'multiple_choice':
      return list(q.correctOptionIds.map(id => [letter(id), rich(q.options.find(o => o.id === id).text)]));
    case 'true_false':
      return `<span class="kk">${esc(q.answer ? t.T : t.F)}</span>`;
    case 'true_false_ng':
      return `<span class="kk">${esc({ true: t.T, false: t.F, not_given: t.NG }[q.answer])}</span>`;
    case 'matching': {
      const right = hbMatchRight(q);
      return list(q.pairs.map((p, i) => [i + 1, hbLetters[right.findIndex(r => r.ids.includes(p.id))]]));
    }
    case 'ordering':
      // Build 34 (P4-11): „von oben nach unten“ nur bei der ersten Reihenfolge einer Übung
      if (hbKeyCtx.down) return `<span class="kk">${seededOrder(q.items, q.id).map(x => q.items.findIndex(z => z.id === x.id) + 1).join(' · ')}</span>`;
      hbKeyCtx.down = true;
      return `<span class="kk"><span class="kl">${esc(t.kDown)}</span> ${seededOrder(q.items, q.id).map(x => q.items.findIndex(z => z.id === x.id) + 1).join(' · ')}</span>`;
    case 'gap_fill':
    case 'note_fill':
      return list(q.gaps.map((g, i) => [i + 1, esc(g.acceptedAnswers[0])]));
    case 'gap_choice':
      return list(q.gaps.map((g, i) => [i + 1, esc(g.answer)]));
    case 'error_correction':
      return list(q.errors.map((e, i) => [i + 1, `<s>${esc(e.wrong)}</s> ${esc(e.acceptedAnswers[0])}`]));
    case 'table_fill':
      return list(q.rows.flat().filter(c => typeof c === 'object').map((g, i) => [i + 1, esc(g.acceptedAnswers[0])]));
    case 'categorize':
    case 'speaker_match': {
      const items = q.type === 'categorize' ? seededOrder(q.items, q.id) : q.items;
      return list(items.map((x, i) => [i + 1, esc(q.categories.find(c => c.id === x.category).label)]));
    }
    case 'word_select':
      return q.options.filter(o => q.correctOptionIds.includes(o.id)).map(o => `<span class="kk">${rich(o.text)}</span>`).join('');
    case 'sentence_completion':
      return list(q.items.map((x, i) => [i + 1, esc(x.modelAnswer || x.acceptedAnswers[0])]));
    case 'open_answer': {
      const L = hbList(q);
      if (L && Object.keys(L.model).length) return list(L.items.map(x => [esc(x.n), esc(L.model[x.n] || '–')]));
      // Build 34 (P4-11): kurze Musterlösung (unter 120 Zeichen) als Fließzeile statt eigenem Block
      if (hbKurz(q)) return `<span class="kk">${rich(belegAbsatz(hbBelegCtx, q.modelAnswer))}</span>`;
      return '';
    }
    default: {
      const more = (q.acceptedAnswers || []).filter(a => a !== q.modelAnswer);
      return `<span class="kk">${esc(q.modelAnswer || q.acceptedAnswers?.[0] || '')}${more.length ? ` <span class="kl">${esc(t.kAlso)}: ${esc(more.join(' / '))}</span>` : ''}</span>`;
    }
  }
}
/* Build 34 · Druck (P4-11): kurze offene Antwort (Musterlösung unter 120 Zeichen, eine Zeile) */
const hbKurz = q => q.type === 'open_answer' && !hbList(q) && q.modelAnswer && !/\n/.test(q.modelAnswer.trim()) && plainRich(q.modelAnswer).length < 120;
let hbKeyCtx = { down: false };
/* Eine Zeile des Schlüssels (Einheit der Seitenaufteilung); kt: Übungstitel davor (Mappe, Übung mit nur einer Aufgabe) */
function hbKeyLi(q, t, no, kt = '', x = hbBelegCtx) {
  const k = hbKeyHTML(q, t);
  const tb = hbTeilB(q);
  if (tb) no = tb.nr; // Build 34 (P4-05): Teil B mit „B.1“ und Gewichtung in Prozent
  const pts = hbPoints(q, x);
  const pp = tb ? (tb.pct ? `${tb.pct}\u202f%` : '') : pts ? t.pt(pts) : '';
  const lang = (x && x.language) || '';
  const model = !k && q.type === 'open_answer' ? `<div class="hb-sol hb-model hb-kmodel"${q.answerLanguage ? ` lang="${esc(q.answerLanguage)}"` : ''}>${rich(belegAbsatz(hbBelegCtx, q.modelAnswer) || '–')}</div>` : '';
  const label = hbKurz(q) ? `<span class="kl">${esc(t.model)}:</span> ` : '';
  return `<li class="hb-q hb-kq${pp ? '' : ' no-pts'}"${lang ? ` lang="${esc(lang)}"` : ''}><b class="n">${esc(String(no))}</b>${pp ? `<span class="hb-pts${tb ? ' hb-pct' : ''}">${esc(pp)}</span>` : ''}${kt ? `<div class="hb-kt">${kt}</div>` : ''}${model ? `<div class="hb-kl">${esc(t.model)}</div>${model}` : `<div class="hb-k">${label}${k}</div>`}</li>`;
}
/* Build 34 · Druck (P4-11): mehrere kurze offene Antworten einer Übung (a–j) als EINE Fließzeile mit Indizes, das Etikett
   „Possibile soluzione“ einmal; Punkte zusammen. qs: [[q, Buchstabe], …] */
function hbKeyLiKurz(qs, t, x = hbBelegCtx) {
  const pts = qs.reduce((s, [q]) => s + hbPoints(q, x), 0);
  const lang = (x && x.language) || '';
  return `<li class="hb-q hb-kq hb-kq-kurz"${lang ? ` lang="${esc(lang)}"` : ''}><b class="n"></b>${pts ? `<span class="hb-pts">${esc(t.pt(pts))}</span>` : ''}<div class="hb-k"><span class="kl">${esc(t.model)}:</span> ${qs.map(([q, n]) => `<span class="kk"><span class="kn">${esc(String(n))}</span>${rich(belegAbsatz(hbBelegCtx, q.modelAnswer))}</span>`).join('')}</div></li>`;
}
/* Kopfzeile des Schlüssels unter dem Titel: „Solo per l’insegnante · Punti: 46“ */
const HB_LK = { it: 'Solo per l’insegnante', de: 'Nur für Lehrkräfte', en: 'For teachers only', fr: 'Réservé à l’enseignant', es: 'Solo para el profesorado' };
const hbKeyMark = (L, t, total) => `<p class="hb-mark">${esc(HB_LK[L] || HB_LK.de)}${total ? ` · ${esc(t.pts)}: ${total}` : ''}</p>`;
function hbKeyTable(x, t) {
  return `<table class="hb-key"><thead><tr><th>${esc(t.kNo)}</th><th>${esc(t.kAns)}</th></tr></thead><tbody>${x.questions
    .map((q, i) => `<tr><td>${i + 1}</td><td>${hbAnswer(q, t)}${q.explanation ? `<small>${rich(visibleText(q.explanation))}</small>` : ''}</td></tr>`)
    .join('')}</tbody></table>`;
}
function hbHTML(x, sol) {
  const L = instrFor(x.language) === 'de' ? 'de' : x.language;
  const t = HB_TXT[L] || HB_TXT.de;
  const lang = t.lang || portalLang(x.language);
  const total = x.questions.reduce((s, q) => s + hbPoints(q, x), 0);
  // Link nur für Übungen, die unter dieser Adresse für alle abrufbar sind (Katalog), nicht für private Entwürfe.
  const local = ![...LISTENING_SEEDS, ...LISTENING_REVIEW_SEEDS, ...STOCK_PACKAGES].some(s => s.id === x.id);
  const link = dajeLinkBase().href + '?hoeren=' + encodeURIComponent(x.id);
  instrCtx = x.language;
  hbBelegCtx = x;
  const key = sol && hbOpt.compact;
  hbKeyCtx = { down: false };
  hbHeadCtx = { x: null, p: '', hints: new Set() };
  // Abschnitte („Prima dell’ascolto: …“) werden als Zwischenüberschrift gedruckt, nicht in jeder Frage.
  let phase = '';
  const qs = x.questions.map((q, i) => {
    const m = q.prompt.match(QUESTION_PHASE);
    const head = m && m[1] !== phase ? `<li class="hb-phase">${esc(m[1])}</li>` : '';
    if (m) phase = m[1];
    const prompt = m ? q.prompt.slice(m[0].length) : q.prompt;
    if (key) return head + hbKeyLi(q, t, i + 1);
    return `${head}<li class="hb-q" lang="${esc(x.language || 'it')}">${hbHead(x, q, i + 1, t, prompt)}${hbBody(q, t, sol)}${sol && q.explanation ? `<p class="hb-ex">${rich(visibleText(q.explanation))}</p>` : ''}</li>`;
  }).join('');
  const speech = x.media?.type === 'speech';
  // Build 33 · Druck (WP7): Quellen gesammelt am Ende (vollständig, ohne Dubletten)
  const Q = druckQuellen([x], L, speech ? t.demo : '');
  const title = druckTitel(x.title);
  // Build 32 · Druck (WP4): Kopf mit Metazeile (Sprache · Niveau | Art des Blatts), Titel und Feldern Name/Klasse/Datum.
  return `<div class="hb${key ? ' hb-compact' : ''}" lang="${esc(L)}" data-l="${esc(L)}" data-name="${sol ? '' : esc(t.name)}"><header class="hb-top"><b>${esc([lang, x.level].filter(Boolean).join(' · '))}</b><span>${esc(sol ? (key ? t.kKey : t.key) : t.sheet)}</span></header>
  <h1 lang="${esc(x.language || L)}">${esc(title)}</h1>
  ${key ? hbKeyMark(L, t, total) : ''}
  ${sol ? '' : `<div class="hb-id"><span>${esc(t.name)}</span><span>${esc(t.cls)}</span><span>${esc(t.date)}</span></div>`}
  ${sol ? '' : `<div class="hb-box"><div class="hb-box-t"><b>${esc(t.listen)}</b>${hbOpt.link && !local && !speech ? `<span>${esc(t.online)}: ${hbUrl(esc(link))}</span>` : ''}${hbOpt.link && hbWeb(x) ? `<span class="hb-web">${esc(hbWebLabel(L))}: ${hbUrl(esc(hbWeb(x)))}</span>` : ''}</div>${hbOpt.link && (hbWeb(x) || (!local && !speech)) && typeof qrSVG === 'function' ? `<i class="hb-qr">${qrSVG(!local ? link : hbWeb(x), 'QR')}</i>` : ''}</div>`}
  <ol class="hb-list${key ? ' hb-keylist' : ''}">${key ? '' : hbReading(x, Q.short.get(x.id))}${qs}</ol>
  ${sol && hbOpt.transcript && transcriptShown(x) ? `<section class="hb-tr"><h3>${esc(t.tr)}</h3>${transcriptShown(x).split(/\n+/).filter(l => l.trim()).map(l => `<p>${esc(l)}</p>`).join('')}</section>` : ''}
  ${Q.end}
  ${docFooter()}</div>`;
}
/* Build 33 · Druck: Die Druckvorschau baut dialog.js (printTeaching); hier nur die Zusätze (Link, Transkript, Merkkasten). */
document.addEventListener('change', e => {
    const o = e.target.closest('[data-hb-opt]');
  if (o) { hbOpt[o.dataset.hbOpt] = o.checked; printTeaching(hbOpt.compact ? 2 : hbOpt.solutions); }
});
