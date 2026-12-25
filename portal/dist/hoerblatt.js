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
const hbReading = x => {
  if (!x.reading) return '';
  const T = lesetextTeile(x);
  const text = { ...T, teile: T.teile.filter(t => t.p) };
  const annot = T.teile.filter(t => t.annot);
  return `<li class="hb-reading${T.nummern ? ' hb-zn' : ''}"${T.nummern ? ` data-zn="${esc(x.id)}"` : ''}${x.reading.language ? ` lang="${esc(x.reading.language)}"` : ''}>${x.reading.title ? `<h3>${rich(x.reading.title)}</h3>` : ''}${x.reading.origin === 'own' ? '<p class="text-herkunft">Übungstext (eigener Text)</p>' : ''}${lesetextHTML(text)}</li>${annot.length ? `<li class="hb-annot"${x.reading.language ? ` lang="${esc(x.reading.language)}"` : ''}>${lesetextHTML({ teile: annot })}</li>` : ''}`;
};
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
  const list = hbList(q);
  if (list) prompt = prompt.split('\n').slice(0, -list.items.length).join('\n').trim();
  const p = de && q.promptHelp ? q.promptHelp : prompt;
  const ins = (t.ins[q.type] || '').replace('{n}', q.items ? q.items.length : '');
  if (x.kind === 'grammar') {
    const hint = HB_PAPER_HINT.has(q.type) && ins ? `<div class="hb-hint">${esc(ins)}</div>` : '';
    // Build 32 · Druck (R30-08): Wahlaufgabe B.3 mit 3.1/3.2 als hängende Teile (wie in der App, promptWahlHTML)
    return `<div class="hb-qh g"><b class="n">${no}</b><div class="hb-p">${typeof promptWahlHTML === 'function' ? promptWahlHTML(p) : rich(p)}</div>${hint}</div>`;
  }
  return `<div class="hb-qh"><b class="n">${no}</b><div class="hb-ins">${esc(ins)}</div><div class="hb-p">${rich(p)}</div></div>`;
}

function hbPoints(q) {
  if (q.type === 'matching') return q.pairs.length;
  if (q.type === 'gap_fill' || q.type === 'note_fill' || q.type === 'gap_choice') return q.gaps.length;
  if (q.type === 'error_correction') return q.errors.length;
  if (q.type === 'table_fill') return q.rows.flat().filter(c => typeof c === 'object').length;
  if (q.type === 'categorize' || q.type === 'speaker_match') return q.items.length;
  if (q.type === 'word_select') return q.correctOptionIds.length;
  if (q.type === 'open_answer') return q.points || 2;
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
function hbBody(q, t, sol) {
  const o = txt => `<div class="hb-o"><i class="bx"></i><span>${esc(txt)}</span></div>`;
  switch (q.type) {
    case 'single_choice':
    case 'multiple_choice':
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
      return `${bank.length ? `<div class="hb-bank">${bank.map(w => `<span>${esc(w)}</span>`).join('')}</div>` : ''}<p class="hb-gap">${html}</p>`;
    }
    case 'true_false_ng':
      return `<div class="hb-tf">${[['true', t.T], ['false', t.F], ['not_given', t.NG]].map(([v, l]) => `<div class="hb-o ${sol && q.answer === v ? 'ok' : ''}"><i class="bx"></i><span>${esc(l)}</span></div>`).join('')}</div>`;
    case 'word_select':
      return `<div class="hb-words">${q.options.map(o => `<div class="hb-o ${sol && q.correctOptionIds.includes(o.id) ? 'ok' : ''}"><i class="bx"></i><span>${rich(o.text)}</span></div>`).join('')}</div>`;
    case 'gap_choice':
      return `<p class="hb-gap">${gapHTML(q.text, id => {
        const g = q.gaps.find(v => v.id === id);
        // Klammern als echter Text (nicht ::before/::after): Die PDF-Ausgabe zeigte sonst „()“ vor den Möglichkeiten.
        return `<span class="hb-gc hb-gc-t"><i class="hb-gc-p">(</i>${[...g.options].sort((a, b) => a.localeCompare(b)).map(o => `<span class="${sol && o === g.answer ? 'ok' : ''}">${esc(o)}</span>`).join('<i>/</i>')}<i class="hb-gc-p">)</i></span>`;
      })}</p>`;
    case 'note_fill':
      return `<ul class="hb-notes">${hbGaps(q, sol, q.gaps).split('\n').filter(l => l.trim()).map(l => `<li>${l}</li>`).join('')}</ul>`;
    case 'error_correction':
      return `<p class="hb-gap hb-ec">${gapHTML(q.text, id => {
        const e = q.errors.find(v => v.id === id);
        return `<u>${esc(e.wrong)}</u> <span class="gp ${sol ? 'filled' : ''}"${hbGapW(q.errors.map(v => v.acceptedAnswers[0]))}>${sol ? esc(e.acceptedAnswers[0]) : ''}</span>`;
      })}</p>`;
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
        : '<div class="hb-line"></div>'.repeat(Math.min(12, Math.max(2, q.lines || 4)));
    default:
      return sol
        ? `<div class="hb-sol"><b>${esc(q.modelAnswer || q.acceptedAnswers?.[0] || '')}</b>${(q.acceptedAnswers || []).filter(a => a !== q.modelAnswer).length ? ` <span>· ${esc(t.kAlso)}: ${esc(q.acceptedAnswers.filter(a => a !== q.modelAnswer).join(' / '))}</span>` : ''}</div>`
        : '<div class="hb-line"></div>';
  }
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
function hbKeyTable(x, t) {
  return `<table class="hb-key"><thead><tr><th>${esc(t.kNo)}</th><th>${esc(t.kAns)}</th></tr></thead><tbody>${x.questions
    .map((q, i) => `<tr><td>${i + 1}</td><td>${hbAnswer(q, t)}${q.explanation ? `<small>${rich(visibleText(q.explanation))}</small>` : ''}</td></tr>`)
    .join('')}</tbody></table>`;
}
function hbHTML(x, sol) {
  const L = instrFor(x.language) === 'de' ? 'de' : x.language;
  const t = HB_TXT[L] || HB_TXT.de;
  const lang = t.lang || portalLang(x.language);
  const total = x.questions.reduce((s, q) => s + hbPoints(q), 0);
  // Link nur für Übungen, die unter dieser Adresse für alle abrufbar sind (Katalog), nicht für private Entwürfe.
  const local = ![...LISTENING_SEEDS, ...LISTENING_REVIEW_SEEDS, ...STOCK_PACKAGES].some(s => s.id === x.id);
  const link = dajeLinkBase().href + '?hoeren=' + encodeURIComponent(x.id);
  instrCtx = x.language;
  hbBelegCtx = x;
  // Abschnitte („Prima dell’ascolto: …“) werden als Zwischenüberschrift gedruckt, nicht in jeder Frage.
  let phase = '';
  const qs = x.questions.map((q, i) => {
    const m = q.prompt.match(QUESTION_PHASE);
    const head = m && m[1] !== phase ? `<li class="hb-phase">${esc(m[1])}</li>` : '';
    if (m) phase = m[1];
    const prompt = m ? q.prompt.slice(m[0].length) : q.prompt;
    return `${head}<li class="hb-q">${hbHead(x, q, i + 1, t, prompt)}${hbBody(q, t, sol)}${sol && q.explanation ? `<p class="hb-ex">${rich(visibleText(q.explanation))}</p>` : ''}</li>`;
  }).join('');
  const speech = x.media?.type === 'speech';
  // Build 32 · Druck (WP4): Kopf mit Metazeile (Sprache · Niveau | Art des Blatts), Titel und Feldern Name/Klasse/Datum.
  return `<div class="hb${sol && hbOpt.compact ? ' hb-compact' : ''}" data-l="${esc(L)}" data-name="${sol ? '' : esc(t.name)}"><header class="hb-top"><b>${esc([lang, x.level].filter(Boolean).join(' · '))}</b><span>${esc(sol ? (hbOpt.compact ? t.kKey : t.key) : t.sheet)}</span></header>
  <h1>${esc(x.title)}</h1>
  ${sol ? '' : `<div class="hb-id"><span>${esc(t.name)}</span><span>${esc(t.cls)}</span><span>${esc(t.date)}</span></div>`}
  ${sol ? '' : `<div class="hb-box"><div class="hb-box-t"><b>${esc(t.listen)}</b>${hbOpt.link && !local && !speech ? `<span>${esc(t.online)}: ${esc(link)}</span>` : ''}${hbOpt.link && hbWeb(x) ? `<span class="hb-web">${esc(hbWebLabel(L))}: ${esc(hbWeb(x))}</span>` : ''}</div>${hbOpt.link && (hbWeb(x) || (!local && !speech)) && typeof qrSVG === 'function' ? `<i class="hb-qr">${qrSVG(hbWeb(x) || link, 'QR')}</i>` : ''}</div>`}
  ${sol && hbOpt.compact ? hbKeyTable(x, t) : `<ol class="hb-list">${hbReading(x)}${qs}</ol>`}
  ${sol && hbOpt.transcript && transcriptShown(x) ? `<section class="hb-tr"><h3>${esc(t.tr)}</h3>${transcriptShown(x).split(/\n+/).filter(l => l.trim()).map(l => `<p>${esc(l)}</p>`).join('')}</section>` : ''}
  <footer class="hb-src"><b>${esc(t.src)}</b> ${x.sources.map(s => esc(sol ? s.citation : visibleText(s.citation))).filter(Boolean).join(' · ')}${speech ? ' · ' + esc(t.demo) : ''}</footer>
  ${docFooter()}</div>`;
}
printTeaching = function (solutions) {
  const x = findTask(teacherLessonId);
  if (!x) return;
  hbOpt.solutions = !!solutions;
  docCurrent = { kind: 'listening', solutions: !!solutions };
  let sheet = $('teaching-print');
  if (!sheet) { sheet = document.createElement('section'); sheet.id = 'teaching-print'; document.body.append(sheet); }
  sheet.dataset.design = docState.design;
  sheet.classList.add('hb-mode');
  sheet.style.setProperty('--doc-ac', getComputedStyle(document.documentElement).getPropertyValue('--blue').trim() || '#1a6dff');
  const pick = `<label class="doc-design">Ausgabe <select data-hb="mode"><option value="0" ${solutions ? '' : 'selected'}>Aufgabenblatt</option><option value="1" ${solutions ? 'selected' : ''}>Lösungsschlüssel</option></select></label>
    <label class="doc-design">Anweisungen <select data-instr="pref"><option value="target" ${instrPref === 'target' ? 'selected' : ''}>in der Zielsprache</option><option value="de" ${instrPref === 'de' ? 'selected' : ''}>auf Deutsch</option></select></label>`;
  const opts = `<div class="doc-options"><label><input type="checkbox" data-hb-opt="link" ${hbOpt.link ? 'checked' : ''}>Link zum Anhören aufdrucken</label>${transcriptShown(x) ? `<label><input type="checkbox" data-hb-opt="transcript" ${hbOpt.transcript ? 'checked' : ''}>Transkript im Lösungsschlüssel</label>` : ''}</div>`;
  sheet.innerHTML = docControls(designPicker() + pick) + opts + hbHTML(x, !!solutions);
  if ($('teaching-dialog')?.open) $('teaching-dialog').close();
  document.body.classList.add('previewing-teaching');
};
document.addEventListener('change', e => {
    const o = e.target.closest('[data-hb-opt]');
  if (o) { hbOpt[o.dataset.hbOpt] = o.checked; printTeaching(hbOpt.compact ? 2 : hbOpt.solutions); }
});
