/* Hörblatt: Aufgabenblatt und Lösungen als A4-Dokument, Sprache der Anweisungen waehlbar */
const HB_TXT = {
  it: { lang: 'Italiano', min: n => `circa ${n} minuti`, sheet: 'Ascolto · scheda di lavoro', key: 'Ascolto · soluzioni', name: 'Nome', cls: 'Classe', date: 'Data', pts: 'Punti', pt: p => (p === 1 ? '1 punto' : p + ' punti'), listen: 'Leggi prima le domande, poi ascolta il testo.', online: 'Ascolto online', src: 'Fonte', tr: 'Trascrizione', demo: 'Testo di esempio letto da una voce sintetica.',
    ins: { single_choice: 'Segna l’unica risposta corretta.', multiple_choice: 'Segna tutte le risposte corrette.', true_false: 'Vero o falso? Segna la risposta giusta.', matching: 'Abbina: scrivi la lettera giusta accanto a ogni numero.', ordering: 'Metti in ordine: scrivi i numeri da 1 a {n}.', gap_fill: 'Completa gli spazi vuoti.', short_answer: 'Rispondi in breve.', true_false_ng: 'Vero, falso o non detto? Segna la risposta.', word_select: 'Segna tutte le parole che senti.', gap_choice: 'Cerchia la parola giusta.', note_fill: 'Completa gli appunti.', table_fill: 'Completa la tabella.', error_correction: 'Le parole sottolineate sono sbagliate. Scrivi accanto la parola giusta.', categorize: 'Classifica: segna la colonna giusta.', speaker_match: 'Chi lo dice? Segna con una crocetta.', sentence_completion: 'Completa le frasi.', open_answer: 'Rispondi con frasi complete.' }, NG: 'Non detto', model: 'Possibile soluzione', T: 'Vero', F: 'Falso', kKey: 'Soluzioni in breve', kNo: 'N.', kAns: 'Soluzione', kPts: 'Punti', kDown: 'dall’alto in basso', kLR: 'da sinistra a destra', kAlso: 'anche' },
  en: { lang: 'English', min: n => `about ${n} minutes`, sheet: 'Listening · worksheet', key: 'Listening · answer key', name: 'Name', cls: 'Class', date: 'Date', pts: 'Score', pt: p => (p === 1 ? '1 mark' : p + ' marks'), listen: 'Read the questions first, then listen to the recording.', online: 'Listen online', src: 'Source', tr: 'Transcript', demo: 'Sample text read by a synthetic voice.',
    ins: { single_choice: 'Tick the one correct answer.', multiple_choice: 'Tick all correct answers.', true_false: 'True or false? Tick the right answer.', matching: 'Match: write the correct letter next to each number.', ordering: 'Put in order: write the numbers 1 to {n}.', gap_fill: 'Fill in the gaps.', short_answer: 'Answer briefly.', true_false_ng: 'True, false or not given? Tick the right answer.', word_select: 'Tick all the words you hear.', gap_choice: 'Circle the correct word.', note_fill: 'Complete the notes.', table_fill: 'Complete the table.', error_correction: 'The underlined words are wrong. Write the correct word next to them.', categorize: 'Sort: tick the correct column.', speaker_match: 'Who says it? Tick the right column.', sentence_completion: 'Complete the sentences.', open_answer: 'Answer in full sentences.' }, NG: 'Not given', model: 'Possible answer', T: 'True', F: 'False', kKey: 'Answer key (short)', kNo: 'No.', kAns: 'Answer', kPts: 'Marks', kDown: 'top to bottom', kLR: 'left to right', kAlso: 'also' },
  fr: { lang: 'Français', min: n => `environ ${n} minutes`, sheet: 'Écoute · fiche de travail', key: 'Écoute · corrigé', name: 'Nom', cls: 'Classe', date: 'Date', pts: 'Points', pt: p => (p === 1 ? '1 point' : p + ' points'), listen: 'Lis d’abord les questions, puis écoute l’enregistrement.', online: 'Écouter en ligne', src: 'Source', tr: 'Transcription', demo: 'Texte d’exemple lu par une voix de synthèse.',
    ins: { single_choice: 'Coche la seule réponse correcte.', multiple_choice: 'Coche toutes les réponses correctes.', true_false: 'Vrai ou faux ? Coche la bonne réponse.', matching: 'Associe : écris la bonne lettre à côté de chaque numéro.', ordering: 'Remets dans l’ordre : écris les numéros de 1 à {n}.', gap_fill: 'Complète les trous.', short_answer: 'Réponds brièvement.', true_false_ng: 'Vrai, faux ou non mentionné ? Coche la bonne réponse.', word_select: 'Coche tous les mots que tu entends.', gap_choice: 'Entoure le bon mot.', note_fill: 'Complète les notes.', table_fill: 'Complète le tableau.', error_correction: 'Les mots soulignés sont faux. Écris le bon mot à côté.', categorize: 'Classe : coche la bonne colonne.', speaker_match: 'Qui le dit ? Coche la bonne colonne.', sentence_completion: 'Complète les phrases.', open_answer: 'Réponds par des phrases complètes.' }, NG: 'Non mentionné', model: 'Réponse possible', T: 'Vrai', F: 'Faux', kKey: 'Corrigé (court)', kNo: 'N°', kAns: 'Réponse', kPts: 'Points', kDown: 'de haut en bas', kLR: 'de gauche à droite', kAlso: 'aussi' },
  es: { lang: 'Español', min: n => `unos ${n} minutos`, sheet: 'Comprensión auditiva · ficha', key: 'Comprensión auditiva · soluciones', name: 'Nombre', cls: 'Clase', date: 'Fecha', pts: 'Puntos', pt: p => (p === 1 ? '1 punto' : p + ' puntos'), listen: 'Lee primero las preguntas y después escucha la grabación.', online: 'Escuchar en línea', src: 'Fuente', tr: 'Transcripción', demo: 'Texto de ejemplo leído por una voz sintética.',
    ins: { single_choice: 'Marca la única respuesta correcta.', multiple_choice: 'Marca todas las respuestas correctas.', true_false: '¿Verdadero o falso? Marca la respuesta correcta.', matching: 'Relaciona: escribe la letra correcta junto a cada número.', ordering: 'Ordena: escribe los números del 1 al {n}.', gap_fill: 'Completa los huecos.', short_answer: 'Responde brevemente.', true_false_ng: '¿Verdadero, falso o no se menciona? Marca la respuesta.', word_select: 'Marca todas las palabras que oyes.', gap_choice: 'Rodea la palabra correcta.', note_fill: 'Completa las notas.', table_fill: 'Completa la tabla.', error_correction: 'Las palabras subrayadas son incorrectas. Escribe al lado la palabra correcta.', categorize: 'Clasifica: marca la columna correcta.', speaker_match: '¿Quién lo dice? Marca la columna correcta.', sentence_completion: 'Completa las frases.', open_answer: 'Responde con frases completas.' }, NG: 'No se menciona', model: 'Respuesta posible', T: 'Verdadero', F: 'Falso', kKey: 'Soluciones (breve)', kNo: 'N.º', kAns: 'Solución', kPts: 'Puntos', kDown: 'de arriba abajo', kLR: 'de izquierda a derecha', kAlso: 'también' },
  de: { lang: null, min: n => `ca. ${n} Minuten`, sheet: 'Hörverstehen · Arbeitsblatt', key: 'Hörverstehen · Lösungsblatt', name: 'Name', cls: 'Klasse', date: 'Datum', pts: 'Punkte', pt: p => (p === 1 ? '1 Punkt' : p + ' Punkte'), listen: 'Lies zuerst die Aufgaben, dann hörst du den Text.', online: 'Online anhören', src: 'Quelle', tr: 'Transkript', demo: 'Beispieltext, gelesen mit synthetischer Stimme.',
    ins: { single_choice: 'Kreuze die eine richtige Antwort an.', multiple_choice: 'Kreuze alle richtigen Antworten an.', true_false: 'Richtig oder falsch? Kreuze an.', matching: 'Ordne zu: Schreibe den passenden Buchstaben neben jede Zahl.', ordering: 'Bringe in die richtige Reihenfolge: Schreibe die Zahlen 1 bis {n}.', gap_fill: 'Ergänze die Lücken.', short_answer: 'Antworte kurz.', true_false_ng: 'Richtig, falsch oder nicht im Text? Kreuze an.', word_select: 'Kreuze alle Wörter an, die du hörst.', gap_choice: 'Kreise das richtige Wort ein.', note_fill: 'Ergänze die Notizen.', table_fill: 'Ergänze die Tabelle.', error_correction: 'Die unterstrichenen Wörter sind falsch. Schreibe das richtige Wort daneben.', categorize: 'Ordne zu: Kreuze die passende Spalte an.', speaker_match: 'Wer sagt das? Kreuze die passende Spalte an.', sentence_completion: 'Vervollständige die Sätze.', open_answer: 'Antworte in ganzen Sätzen.' }, NG: 'Nicht im Text', model: 'Mögliche Lösung', T: 'Richtig', F: 'Falsch', kKey: 'Lösungsschlüssel kurz', kNo: 'Nr.', kAns: 'Lösung', kPts: 'Punkte', kDown: 'von oben nach unten', kLR: 'von links nach rechts', kAlso: 'auch' }
};
/* Build 38 · Druck Runde 6 (P2-3): „Belegsatz:“ steht in den Daten der Hörübungen deutsch im Text der Erklärung – auf dem
   Blatt in der Sprache des Blatts („Nel testo:“ auf italienischen Lösungen). */
const HB_BELEG = { it: 'Nel testo:', de: 'Belegsatz:', en: 'In the text:', fr: 'Dans le texte :', es: 'En el texto:' };
/* Build 38 (P2-9): Erklärung, die nur den richtigen Satz einer Ordnungsaufgabe wiederholt, entfällt (der Satz steht schon fett) */
function hbExDup(q) {
  if (!q || q.type !== 'ordering' || !q.explanation || typeof hbFrag !== 'function' || !hbFrag(q)) return false;
  const n = t => hbNormT(t).replace(/ /g, '');
  return n(q.explanation) === n(hbSatz(q));
}
function hbExpl(text, L) {
  const v = visibleText(text);
  const m = /^\s*Belegsatz:\s*/.exec(v);
  return m ? `<span class="hb-bl">${esc(HB_BELEG[L] || HB_BELEG.de)}</span> ${rich(v.slice(m[0].length))}` : rich(v);
}
/* Build 44 (17): Erklärung in der Sprache des Blatts. Deutsches Blatt: die deutsche Fassung (explanationHelp); sonst nur, was zur
   Sprache passt – ein Beleg aus dem Text gilt immer („Falso. Nel testo: «…»“ → „Falsch. Im Text: «…»“), eine Erklärung in der
   anderen Sprache entfällt. */
const HB_DE = /(?:^|[^\p{L}])(?:der|die|das|den|dem|des|und|oder|ist|sind|wird|werden|steht|heißt|nicht|mit|von|für|genannt|beschrieben|hier|es|er|sie|im|am|wer|hilft|dieser|gegen|ohne|sich|als|aus|ich|auch|zum|zur|wie|dass)(?![\p{L}])|[äöüß]/giu;
const HB_IT = /(?:^|[^\p{L}])(?:il|lo|la|gli|le|un|uno|una|di|del|della|che|è|e|non|con|per|si|nel|nella|al|alla|ha|sono|dopo|come)(?![\p{L}])|[àèìòù]/giu;
function hbSprache(t) {
  const u = String(t || '').replace(/«[^»]*»|„[^“”]*[“”]|“[^”]*”|\*[^*]+\*/g, ' ');
  const d = (u.match(HB_DE) || []).length, i = (u.match(HB_IT) || []).length;
  return d > i ? 'de' : i > d ? 'it' : /\p{L}{3}/u.test(u) ? '' : 'beleg';
}
function hbErkl(q, L) {
  const e = String(q.explanation || '');
  if (L === 'de') {
    if (q.explanationHelp) return hbExpl(q.explanationHelp, L);
    const fv = /^(Falso|Vero)\.\s*Nel testo:\s*(«[^»]*»)/.exec(e);
    if (fv) return `${fv[1] === 'Vero' ? 'Richtig' : 'Falsch'}. <span class="hb-bl">Im Text:</span> ${rich(fv[2])}.`;
  }
  if (!e.trim()) return '';
  if (/^\s*Belegsatz:/.test(e)) return hbExpl(e, L);
  const s = hbSprache(visibleText(e));
  if (s === 'beleg' || s === L) return hbExpl(e, L);
  // „avrei dovuto = ich hätte … sollen“: Gegenüberstellungen gelten auf jedem Blatt
  if (/ = /.test(e)) return hbExpl(e, L);
  if (L === 'de' || L === 'it') return s || L === 'de' ? '' : hbExpl(e, L);
  return hbExpl(e, L);
}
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
// Build 38 (P3-5): Titel des Lesetexts = Titel des Blatts (h1 bzw. Übungstitel der Mappe) → nicht ein zweites Mal
const hbTitelGleich = x => {
  const n = t => String(t || '').replace(/[*_]/g, '').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  return !!x.title && n(x.reading.title) === n(typeof druckTitel === 'function' ? druckTitel(x.title) : x.title);
};
const hbReading = (x, srck = '') => {
  if (!x.reading) return '';
  const T = lesetextTeile(x);
  const text = { ...T, teile: T.teile.filter(t => t.p) };
  const annot = T.teile.filter(t => t.annot);
  const k = srck ? `<div class="hb-srck">${srck}</div>` : '';
  return `<li class="hb-reading${T.nummern ? ' hb-zn' : ''}"${T.nummern ? ` data-zn="${esc(x.id)}"` : ''}lang="${esc(x.reading.language || x.language || 'it')}">${x.reading.title && !hbTitelGleich(x) ? `<h3>${rich(x.reading.title)}</h3>` : ''}${lesetextHTML(text)}${annot.length ? '' : k}</li>${annot.length ? `<li class="hb-annot" lang="${esc(x.reading.language || x.language || 'it')}">${lesetextHTML({ teile: annot })}${k}</li>` : ''}`;
};
/* Build 33 · Druck (P3-01): Titel und Aufträge auf Papier ohne Teil-Zähler. „(2)“ am Titelende entfällt (steht nur ein
   Teil auf dem Blatt) bzw. wird in der Reihenfolge des Blatts neu gezählt (wsSheetHTML); „(parte 1/2)“ im Auftrag entfällt,
   die Teilaufgaben tragen ohnehin a, b, c. */
const druckTitel = t => String(t || '').replace(/\s*\(\d+\)\s*$/, '').replace(/\s\(\d\)(?=:)/, ''); // Build 34 (P4-06c): auch „Titel (2): Untertitel“
// Build 38 (P3-6): Verweise auf die App („(außerhalb der App)“, „(fuori dall’app)“) gehören nicht auf Papier
const druckAuftrag = p =>
  String(p || '')
    .replace(/\s*\((?:parte|Teil|part|partie)\s+\d+\s*\/\s*\d+\)/gi, '')
    .replace(/\s*\((?:außerhalb der App|fuori dall[’']app|outside the app|en dehors de l[’']app|fuera de la app)\)/gi, '');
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
/* Build 44 · Druck Runde 7 (3): Papierhinweis nur beim ersten Mal – beim Ordnen aber immer dann, wenn sich die Zahl der Teile
   gegenüber der vorigen Ordnen-Aufgabe ändert. Dann genügt „(1–5)“ hinter dem Auftrag, ohne eigene Zeile. Ergebnis: 1 = ganzer
   Hinweis, 2 = nur die Spanne, 0 = nichts. */
const hbSpanne = q => ` <span class="nw">(1–${q.items.length})</span>`;
function hbHintNeu(q, key) {
  if (q.type === 'ordering') {
    const alt = hbHeadCtx.ordN;
    hbHeadCtx.ordN = q.items.length;
    return !alt ? 1 : alt !== q.items.length ? 2 : 0;
  }
  if (hbHeadCtx.hints.has(key)) return 0;
  hbHeadCtx.hints.add(key);
  return 1;
}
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
/* Build 38 · Druck Runde 6 (P2-1): Papierhinweis nie als Dublette des Auftrags. Steht er schon im Auftrag, entfällt er;
   beginnt er mit demselben Verb („Abbina.“ / „Abbina: scrivi …“, „Bring …“ / „Bringe …: Schreibe …“), bleibt nur der Teil nach
   dem Doppelpunkt („Scrivi la lettera giusta accanto a ogni numero.“) bzw. nichts. */
const hbW1 = t => (hbTxt(String(t || '').replace(/\*\*/g, '')).trim().match(/^[\p{L}’']+/u) || [''])[0].toLocaleLowerCase();
const hbNormT = t => hbTxt(String(t || '').replace(/\*\*/g, '')).toLocaleLowerCase().replace(/[^\p{L}\d ]+/gu, ' ').replace(/\s+/g, ' ').trim();
function hbInsFor(prompt, ins) {
  if (!ins) return '';
  if (hbNormT(prompt).includes(hbNormT(ins))) return '';
  const a = hbW1(prompt), b = hbW1(ins);
  if (a.length >= 4 && b.length >= 4 && (a.startsWith(b.slice(0, 5)) || b.startsWith(a.slice(0, 5)))) {
    const k = ins.indexOf(': ');
    const rest = k > 0 ? ins.slice(k + 2).trim() : '';
    return rest && !hbNormT(prompt).includes(hbNormT(rest)) ? rest.charAt(0).toLocaleUpperCase() + rest.slice(1) : '';
  }
  return ins;
}
/* Build 40 (P3-5): Auftrag in Sätze teilen – nicht innerhalb von «…» bzw. „…“ (Ausgangssätze mit eigenem Punkt) */
function hbSaetze(t) {
  const out = [];
  let cur = '',
    tief = 0;
  const s = String(t || '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    cur += c;
    if (c === '«' || c === '„') tief++;
    else if ((c === '»' || c === '“') && tief) tief--;
    if (!tief && /[.!?]/.test(c) && /\s/.test(s[i + 1] || '') && !/\d/.test(s[i - 1] || '')) {
      out.push(cur.trim());
      cur = '';
    }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
function hbHead(x, q, no, t, prompt, sol = 0) {
  const de = instrFor(x.language) === 'de';
  const L = de ? 'de' : x.language;
  const list = hbList(q);
  if (list) prompt = prompt.split('\n').slice(0, -list.items.length).join('\n').trim();
  const deP = de && q.promptHelp;
  let p = druckAuftrag(deP ? q.promptHelp : prompt);
  // Build 44 (1): In der Lösung sind die falschen Wörter durchgestrichen – „Die unterstrichenen Wörter sind falsch“ entfällt dort
  const ins = (sol && q.type === 'error_correction' ? '' : t.ins[q.type] || '').replace('{n}', q.items ? q.items.length : '');
  // Build 34 · Druck (P4-05): Teil B – „B.1“ als Nummer, Gewichtung in Prozent rechts
  const tb = hbTeilB(q);
  if (tb) {
    no = tb.nr;
    p = tb.strip(p);
  }
  const pts = tb ? hbPctHTML(q) : hbPtsHTML(hbPoints(q, x));
  const noPts = !pts && hbPtsOn() && hbOral(x) ? ' no-pts' : '';
  // Build 47 (D47-01): deutscher Auftrag mit italienischen Zeilen (Ausgangssatz, Situation, Felder, Parole utili) – diese
  // Zeilen tragen ihre eigene Sprache (Silbentrennung, Vorlesen)
  const ziel = deP ? new Set(String(q.prompt).split(/\n|(?<=[.!?:])\s+(?=[«\p{Lu}])/u).map(hbNormT)) : null;
  const quelle = z => ziel.has(hbNormT(z)) || hbNormT(q.prompt).includes(hbNormT(z));
  const zeilen = (h, satz) => (deP && (h.includes('\n') || h !== q.promptHelp) ? h.split('\n').map((z, i) => (z.trim() && (i || h !== q.promptHelp) && quelle(z) ? `<span lang="${esc(x.language)}">${satz(z)}</span>` : satz(z))).join('<br>') : satz(h));
  // Build 34 · Druck (P4-02): Auftrag in seiner Sprache (deutsch oder Zielsprache), Hinweise in der Sprache des Blatts
  const pl = deP ? 'de' : x.language;
  if (x.kind === 'grammar') {
    if (hbHeadCtx.x !== x) hbHeadCtx = { x, p: '', hints: new Set() };
    // Build 34 (P4-23): „Satz 4:“ streichen; gleicher Auftrag wie die Teilaufgabe davor → nur einmal
    if (x.questions.length > 1) p = p.replace(/^\s*(?:\*\*)?(?:Satz|Frase|Sentence|Phrase)\s+\d+(?:\*\*)?\s*:\s*/i, '');
    // Build 38 (P1-5): nur ausblenden, wenn die Aufgabe danach eigenen Inhalt hat (sonst stünde eine nackte Linie da)
    // Build 47 (D47-04): auch bei einer offenen Aufgabe mit nummerierter Liste – die Liste ist ihr eigener Inhalt
    const same = x.questions.length > 1 && p.trim() && p.trim() === hbHeadCtx.p && (!['short_answer', 'open_answer'].includes(q.type) || !!list);
    hbHeadCtx.p = p.trim();
    // Build 38 (P1-5): „Frase 2: riordina …“ → „Riordina …“ (Großbuchstabe nach dem gestrichenen Zähler)
    p = p.replace(/^(\s*(?:\*\*)?)(\p{Ll})/u, (m, a, c) => a + c.toLocaleUpperCase());
    const insP = HB_PAPER_HINT.has(q.type) ? hbInsFor(same ? hbHeadCtx.full : p, ins) : '';
    const zeigen = insP ? hbHintNeu(q, q.type) : 0;
    const showHint = zeigen === 1 || (zeigen === 2 && same);
    const spanne = zeigen === 2 && !same ? hbSpanne(q) : '';
    const voll = p;
    // Build 40 (P3-5): Gleicher Auftrag am Anfang wie bei der Teilaufgabe davor („Metti le parole in ordine. Il sondaggio
    // dice: …“ 4×) – der gemeinsame Satz steht nur beim ersten Mal, danach nur der eigene Teil („Il sondaggio dice: …“).
    if (!same && hbHeadCtx.t === q.type && hbHeadCtx.full) {
      const a = hbSaetze(p),
        b = hbSaetze(hbHeadCtx.full);
      let k = 0;
      while (k < a.length - 1 && k < b.length && a[k] === b[k]) k++;
      // Build 47 (D47-04): nur kürzen, wenn der Rest neu ist. Ist er es nicht (gleicher Auftrag bei einer offenen Aufgabe),
      // blieb sonst ein Nebensatz ohne Anweisung stehen. Zeilenumbrüche im Rest bleiben erhalten.
      if (k && a.slice(k).some(s => !b.includes(s))) {
        let pos = 0;
        a.slice(0, k).forEach(s => (pos = p.indexOf(s, pos) + s.length));
        p = p.slice(pos).trim();
      }
    }
    if (!same) hbHeadCtx.full = voll;
    hbHeadCtx.t = q.type;
    // Build 44 (6): ausgelassener bzw. gekürzter Auftrag liegt bereit – beginnt eine Seite mit dieser Teilaufgabe, setzt ihn
    // die Seitenaufteilung wieder ein (mitAuftrag in dialog.js)
    const satz = h => zeilen(h, typeof promptWahlHTML === 'function' ? promptWahlHTML : rich);
    const vorrat = same || p !== voll ? `<template class="hb-voll">${satz(hbHeadCtx.full)}${spanne}</template>` : '';
    const hint = showHint ? `<div class="hb-hint" lang="${esc(L)}">${esc(insP)}</div>` : '';
    // Build 32 · Druck (R30-08): Wahlaufgabe B.3 mit 3.1/3.2 als hängende Teile (wie in der App, promptWahlHTML)
    return `<div class="hb-qh g${pts ? ' has-pts' : ''}${noPts}${same ? ' same' : ''}"><b class="n">${no}</b>${same ? '' : `<div class="hb-p" lang="${esc(pl)}">${satz(p)}${spanne}</div>`}${hint}${vorrat}${pts}</div>`;
  }
  // Build 38 (P2-1): Hörblatt – Hinweis je Aufgabentyp nur beim ersten Mal, nie als Dublette; im Markup nach dem Auftrag (Word)
  if (hbHeadCtx.x !== x) hbHeadCtx = { x, p: '', hints: new Set() };
  let insL = hbInsFor(p, ins);
  const zeigen = insL ? hbHintNeu(q, q.type + '|' + insL) : 0;
  if (zeigen !== 1) insL = '';
  return `<div class="hb-qh${pts ? ' has-pts' : ''}${noPts}"><b class="n">${no}</b><div class="hb-p" lang="${esc(pl)}">${zeilen(p, rich)}${zeigen === 2 ? hbSpanne(q) : ''}</div>${insL ? `<div class="hb-ins" lang="${esc(L)}">${esc(insL)}</div>` : ''}${pts}</div>`;
}
/* Build 34 · Druck (P4-05): Kolloquium (mündlich) ohne Punkte – ein Referat wird nicht in Punkten je Auftrag gewertet. */
const hbOral = x => !!(x && x.catalog && (x.catalog.tags || []).includes('kolloquium'));

const hbRaster = q => [...String(q.explanation || q.explanationHelp || '').matchAll(/\(0\s*[–-]\s*(\d{1,2})(?:\s*(?:punti|Punkte|P\.|pt\.?))?\)/g)].reduce((s, m) => s + +m[1], 0);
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
    // Build 47 (D47-13): Nennt die Prüfliste ein Raster („Inhalt … (0–4). · Aufbau … (0–4)“), ist dessen Summe die Punktzahl –
    // Blatt und Lösung zeigen immer dieselbe Zahl.
    const R = hbRaster(q);
    if (R) return R;
    if (q.points) return q.points;
    const L = hbList(q);
    if (L) return L.items.length;
    // Build 44 (8): Nennt der Auftrag eine Textlänge, zählt sie – je 20 Wörter (Mitte der Spanne) ein Punkt, 2–10. Zahlen wie
    // „mindestens zwei Fragen“ sind dann Inhalt des Texts, nicht der Umfang. CILS-Aufgaben behalten ihre bisherigen Punkte.
    const z = !(x?.catalog?.tags || []).includes('cils') && typeof wortZiel === 'function' ? wortZiel(q) : null;
    const w = z ? ((z.min || z.max) + (z.max || z.min)) / 2 : 0;
    if (w) return Math.min(10, Math.max(2, Math.round(w / 20)));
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
/* Build 47 (D47-10): Ausfülltabelle – Spalten nur mit Text so breit wie ihr Inhalt, die Schreibspalten teilen sich den Rest
   gleichmäßig; steht in einer Schreibspalte längerer Text („il quattordicesimo secolo“), bekommt sie so viel, wie er braucht.
   Angaben in mm auf 168 mm Satzbreite, als Prozent ausgegeben. */
function hbTblCols(q) {
  const W = 168, n = q.columns.length;
  const mm = t => String(t || '').trim().length * 2.25 + 5;
  const leer = q.columns.map((_, i) => q.rows.some(r => typeof r[i] === 'object'));
  const wort = i => Math.max(...[q.columns[i], ...q.rows.map(r => r[i])].filter(c => typeof c === 'string').flatMap(c => c.split(/\s+/)).map(mm));
  const text = i => Math.max(...[...q.rows.map(r => r[i])].filter(c => typeof c === 'string').map(mm), 0);
  const brauch = q.columns.map((_, i) => Math.max(wort(i), Math.min(text(i), 62), 16));
  const w = brauch.slice();
  const frei = leer.map((l, i) => (l ? i : -1)).filter(i => i >= 0);
  const fest = brauch.reduce((s, b, i) => s + (leer[i] ? 0 : b), 0);
  if (frei.length) {
    // gleiche Teile; wer mehr braucht, bekommt es, die übrigen teilen neu
    let offen = frei.slice(), rest = W - fest;
    for (let eng; (eng = offen.filter(i => brauch[i] > rest / offen.length)).length && eng.length < offen.length; ) {
      eng.forEach(i => (rest -= brauch[i]));
      offen = offen.filter(i => !eng.includes(i));
    }
    if (rest > 0) offen.forEach(i => (w[i] = Math.max(brauch[i], rest / offen.length)));
  }
  const sum = w.reduce((s, b) => s + b, 0);
  return `<colgroup>${w.map(b => `<col style="width:${((100 * b) / sum).toFixed(2)}%">`).join('')}</colgroup>`;
}
const hbGapW = answers => ` style="min-width:${hbGapMM([].concat(answers))}mm"`;
/* Build 35 · Druck (Runde 5): Lückentext mit mehreren Zeilen (eine Zeile je Satz/Aussage) → je Zeile ein eigener Block mit
   gleichem Abstand; die Seitenaufteilung teilt nur zwischen den Zeilen, nie innerhalb (vorher ein Fließabsatz mit <br>:
   ungleiche Abstände und „«Non tornare tardi!»“ auf Seite 1, „→ … di non ___ tardi.“ auf Seite 2). Ein Absatz bleibt Fließtext. */
// Build 35: Adressen nur an „/“, „?“, „&“ umbrechen (dzUrl in worksheet.js)
const hbUrl = h => (typeof dzUrl === 'function' ? dzUrl(h) : h);
/* Build 44 · Druck Runde 7 (2): EINE Zählung für Blatt, Lösung, Schlüssel und Word. hbNums(q) liefert die Teile einer Aufgabe
   in der Reihenfolge des Blatts mit genau der Nummer, die dort steht; hbGap/hbGapNums (Blatt, Lösung) und hbKeyHTML
   (Schlüssel) lesen nur noch daraus, der Word-Export wandelt deren HTML um. Arten der Nummer (art):
   keine   nur eine Lücke – keine Nummer
   eigen   jede Zeile trägt schon ihre Nummer („31. venire — …“): Sie gilt; mehrere Lücken in einer Zeile: 7a, 7b
   folge   „1. ___ · 2. ___ · 3. ___“ (Text ordnen): Die Nummern im Text gelten
   zeile   jede Zeile genau eine Lücke: Nummer hängend am Zeilenanfang
   hoch    sonst: kleine Nummer vor der Lücke, gezählt in der Reihenfolge des Texts */
function hbNums(q) {
  const mk = (art, parts, ns) => ({ art, parts: parts.map((z, i) => ({ z, n: ns ? ns[i] : String(i + 1) })) });
  if (q.type === 'matching') return mk('zeile', q.pairs);
  if (q.type === 'categorize') return mk('zeile', seededOrder(q.items, q.id));
  if (q.type === 'speaker_match' || q.type === 'sentence_completion') return mk('zeile', q.items);
  if (q.type === 'open_answer') {
    const its = hbList(q)?.items || [];
    return mk('eigen', its, its.map(z => z.n));
  }
  const all = q.gaps || q.errors || [];
  const text = String(q.text || '');
  const ids = t => [...t.matchAll(/\[\[([\w-]+)\]\]/g)].map(m => m[1]);
  const parts = [...new Set([...ids(text), ...all.map(g => g.id)])].map(id => all.find(g => g.id === id)).filter(Boolean);
  if (parts.length < 2) return mk('keine', parts, parts.map(() => ''));
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const per = lines.map(ids);
  const eindeutig = ns => new Set(ns).size === parts.length && ns.length === parts.length;
  if (/^\s*(?:\d+[.)]\s*\[\[[\w-]+\]\]\s*[·•|,;/]?\s*)+$/.test(text) && !per.every(p => p.length === 1)) {
    const ns = [...text.matchAll(/(\d+)[.)]\s*\[\[/g)].map(m => m[1]);
    if (eindeutig(ns)) return mk('folge', parts, ns);
  }
  const own = lines.map(l => (/^[*_]{0,3}(\d+)[.)][*_]{0,3}\s+/.exec(l) || [])[1]);
  if (own.every(Boolean)) {
    const ns = per.flatMap((p, i) => p.map((_, k) => own[i] + (p.length > 1 ? 'abcdefghijkmnopqrstuvwxyz'[k] || '-' + (k + 1) : '')));
    if (new Set(own).size === own.length && eindeutig(ns)) return mk('eigen', parts, ns);
  }
  return mk(lines.length > 1 && per.every(p => p.length === 1) ? 'zeile' : 'hoch', parts);
}
const hbNrOf = (N, id) => N.parts.find(p => p.z.id === id)?.n || '';
/* Eine Lücke mit ihrer Nummer. Platzhalter: \u0001n\u0001 Zeilennummer (hbGapNums setzt sie an den Zeilenanfang), \u0002…\u0003
   untrennbares Stück. Build 44 (4/10): Nummer, Lücke und das Satzzeichen danach stehen in .gz (kein Umbruch dazwischen). */
function hbGap(N, id, html, vor = '') {
  const n = hbNrOf(N, id);
  if (N.art === 'zeile') return `\u0001${n}\u0001${vor}\u0002${html}\u0003`;
  const hoch = N.art === 'hoch' || (N.art === 'eigen' && !/^\d+$/.test(n)) ? `<sup class="gn">${esc(n)}</sup>` : '';
  return vor ? `${hoch}${vor}\u0002${html}\u0003` : `\u0002${hoch}${html}\u0003`;
}
const hbLuecke = (sol, text, list, cls = '') => `<span class="gp${cls}${sol ? ' filled' : ''}"${hbGapW(list.map(v => v.acceptedAnswers[0]))}>${sol ? hbKlammer(esc(text)) : ''}</span>`;
function hbGapNums(lines, N) {
  const re = /\u0001([^\u0001]*)\u0001/g;
  return lines.map(l => {
    const nr = (/\u0001([^\u0001]*)\u0001/.exec(l) || [])[1];
    l = l.replace(re, '');
    if (nr) l = `<b class="gn">${esc(nr)}</b>${l}`;
    else if (N.art === 'eigen') l = l.replace(/^(?:<(?:b|i|strong|em)>)*(\d+)[.)](?:<\/(?:b|i|strong|em)>)*\s+/, '<b class="gn">$1</b>');
    return l.replace(/((?:[«“„(‘]|(?<![\p{L}&#;])\p{L}{1,6}’)*)\u0002([^\u0002\u0003]*)\u0003([.,;:!?…»”’)\]]*)/gu, (m, a, x, z) => `<span class="gz">${a}${x}${z}</span>`);
  });
}
function hbGapBlock(html, N, cls = '') {
  const items = hbGapNums(html.split(/<br>/).map(s => s.trim()).filter(Boolean), N);
  if (items.length < 2) return `<p class="hb-gap${cls}${/^<b class="gn">/.test(items[0] || '') ? ' hb-gnl' : ''}">${items[0] || ''}</p>`;
  return `<div class="hb-gap hb-gis${cls}">${items.map(s => `<p class="hb-gi${/^<b class="gn">/.test(s) ? ' hb-gnl' : ''}">${s}</p>`).join('')}</div>`;
}
/* Build 44 (14): „1. ___ · 2. ___“ (Text ordnen) – Nummer und Feld fest verbunden; für Buchstaben ein Kästchen statt der Linie */
function hbFolge(q, N, sol) {
  const kurz = N.parts.every(p => p.z.acceptedAnswers[0].length <= 2);
  return `<div class="hb-ord hb-folge">${N.parts.map(p => `<span class="hb-of"><b class="gn">${esc(p.n)}</b>${kurz ? `<i class="bx num ${sol ? 'filled' : ''}">${sol ? esc(p.z.acceptedAnswers[0]) : ''}</i>` : hbLuecke(sol, p.z.acceptedAnswers[0], N.parts.map(v => v.z))}</span>`).join('')}</div>`;
}
/* Build 44 (16): Klammern bis 40 Zeichen nie im Innern umbrechen („(soggetto: i fratelli Alinari)“) */
const hbKlammer = h => String(h || '').replace(/\([^()<>]{1,40}\)[.,;:!?]?/g, m => `<span class="nw">${m}</span>`);
/* Build 44 (24): Der Wortkasten verrät keine Satzanfänge – häufige Wörter stehen dort klein („chi“, „abitando“). Bewusst eine
   geschlossene Liste: Eigennamen und die Höflichkeitsform „Lei“ behalten ihren Großbuchstaben. */
const HB_KLEIN = new Set(('il lo la i gli le l un uno una mi ti si ci vi ne li me te se io tu lui noi voi loro a al alla alle ai agli allo di del della delle dei degli dello da dal dalla dalle dai dagli in nel nella nelle nei negli nello su sul sulla sulle sui sugli con per tra fra e ed o ma anche non più molto molti molte poco pochi poche tanto tanti tante troppo tutto tutti tutte ' +
  'chi che cosa come dove quando quanto quanta quanti quante perché quale quali qual ciò coloro colui colei quello quella quelli quelle quel quei quegli questo questa questi queste ognuno ognuna ogni qualcuno qualcosa qualche alcuni alcune nessuno nessuna niente nulla ' +
  'così poi quindi tuttavia però infatti inoltre infine prima dopo mentre appena siccome dunque allora certo quasi rispetto sostanza oggi ieri domani sempre mai spesso già ancora subito adesso ora forse ' +
  'c è sono sei siamo siete ho hai ha abbiamo avete hanno sto stai sta stiamo stanno vorrei scusi scusa preparo frequento abitando conoscendo parlando ripensando').split(' '));
const hbKastenWort = (w, lang) => {
  const m = /^\p{L}+/u.exec(String(w));
  return m && lang === 'it' && HB_KLEIN.has(m[0].toLocaleLowerCase()) ? w.charAt(0).toLocaleLowerCase() + w.slice(1) : w;
};
function hbKasten(q, lang) {
  const xs = [...q.gaps.map(g => g.acceptedAnswers[0]), ...(q.extraWords || [])];
  // Lauter Buchstaben (Text ordnen): bleiben groß
  const buchstaben = xs.every(w => w.length === 1);
  return [...new Set(xs.map(w => (buchstaben ? w : hbKastenWort(w, lang))))].sort((a, b) => a.localeCompare(b));
}
/* Build 38 · Druck Runde 6 (P2-10): Lückentext aus mindestens sechs gleich gebauten Zeilen „n. a — b — c → [[g]]“ (Formen-Drill)
   → Tabelle: Nummer, die Angaben je in einer Spalte (untereinander ausgerichtet), Schreiblinie rechts. Liest sich wie ein
   Konjugationsraster statt wie 28 Sätze; die Seitenaufteilung teilt zwischen den Zeilen. */
function hbDrill(q) {
  if (!q.text || q.wordBank) return null;
  const re = /^(\d+)\.\s+([^—→\[]+?)\s+—\s+([^—→\[]+?)(?:\s+—\s+([^—→\[]+?))?\s+→\s+\[\[([\w-]+)\]\]\s*$/;
  const ls = q.text.split('\n').map(l => l.trim()).filter(Boolean);
  if (ls.length < 6) return null;
  const rows = ls.map(l => re.exec(l));
  if (rows.some(m => !m) || new Set(rows.map(m => !!m[4])).size > 1) return null;
  const N = hbNums(q);
  return rows.map(m => ({ n: hbNrOf(N, m[5]), c: [m[2], m[3], m[4]].filter(Boolean), id: m[5] }));
}
function hbBody(q, t, sol) {
  const o = txt => `<div class="hb-o"><i class="bx"></i><span>${esc(txt)}</span></div>`;
  switch (q.type) {
    case 'single_choice':
    case 'multiple_choice':
      // Build 34 · Druck (P4-26): Lösungen nur mit der richtigen Antwort (Buchstabe wie auf dem Blatt) – kürzer zum Vergleichen
      if (sol) {
        const ok = op => q.correctOptionId === op.id || (q.correctOptionIds || []).includes(op.id);
        return `<div class="hb-opts hb-opts-sol">${optOrder(q).map((op, i) => (ok(op) ? `<div class="hb-o ok"><i class="bx"></i><span><b>${hbLetters[i]}</b>${rich(op.text)}</span></div>` : '')).join('')}</div>`;
      }
      // Kurze Antworten zweispaltig: spart Platz, ohne die Lesbarkeit zu verlieren.
      return `<div class="hb-opts${q.options.length >= 3 && q.options.every(op => op.text.length <= 34) ? ' cols2' : ''}">${optOrder(q).map((op, i) => `<div class="hb-o ${sol && (q.correctOptionId === op.id || (q.correctOptionIds || []).includes(op.id)) ? 'ok' : ''}"><i class="bx"></i><span><b>${hbLetters[i]}</b>${rich(op.text)}</span></div>`).join('')}</div>`;
    case 'true_false':
      return `<div class="hb-tf"><div class="hb-o ${sol && q.answer ? 'ok' : ''}"><i class="bx"></i><span>${esc(t.T)}</span></div><div class="hb-o ${sol && !q.answer ? 'ok' : ''}"><i class="bx"></i><span>${esc(t.F)}</span></div></div>`;
    case 'matching': {
      const right = hbMatchRight(q);
      const letter = id => hbLetters[right.findIndex(r => r.ids.includes(id))];
      return `<div class="hb-match"><div>${hbNums(q).parts.map(({ z: p, n }) => `<div class="hb-m"><b>${n}</b><span>${rich(p.left)}</span><em class="${sol ? 'filled' : ''}">${sol ? letter(p.id) : ''}</em></div>`).join('')}</div><div>${right.map((r, i) => `<div class="hb-r"><b>${hbLetters[i]}</b><span>${rich(r.text)}</span></div>`).join('')}</div></div>`;
    }
    case 'ordering':
      // Build 38 (P2-9): Satzbausteine in einer Zeile (Kästchen vor jedem Baustein), Textabschnitte weiter untereinander
      if (hbFrag(q)) return `<div class="hb-ord">${seededOrder(q.items, q.id).map(it => `<span class="hb-of"><i class="bx num ${sol ? 'filled' : ''}">${sol ? q.items.findIndex(z => z.id === it.id) + 1 : ''}</i><span>${rich(it.text)}</span></span>`).join('')}</div>${sol ? `<p class="hb-sol hb-ord-s">${rich(hbSatz(q))}</p>` : ''}`;
      return seededOrder(q.items, q.id).map(it => `<div class="hb-o"><i class="bx num ${sol ? 'filled' : ''}">${sol ? q.items.findIndex(z => z.id === it.id) + 1 : ''}</i><span>${rich(it.text)}</span></div>`).join('');
    case 'gap_fill': {
      // Build 38 (P2-10): Formen-Drill („1. vendere — congiuntivo imperfetto — tu → ___“) als Tabelle mit Spalten
      const dr = hbDrill(q);
      if (dr) return `<table class="hb-drt"><tbody>${dr.map(r => `<tr><td class="n">${r.n}</td>${r.c.map(c => `<td>${rich(c)}</td>`).join('')}<td class="w"><span class="gp ${sol ? 'filled' : ''}">${sol ? esc(q.gaps.find(g => g.id === r.id)?.acceptedAnswers[0] || '') : ''}</span></td></tr>`).join('')}</tbody></table>`;
      // Build 26: **fett**/*kursiv* im Lückentext wie in der App (gapHTML: erst escapen, dann auszeichnen)
      const N = hbNums(q);
      const bank = q.wordBank ? hbKasten(q, hbBelegCtx?.language || 'it') : [];
      const body = N.art === 'folge' ? hbFolge(q, N, sol) : hbGapBlock(gapHTML(q.text, id => hbGap(N, id, hbLuecke(sol, q.gaps.find(v => v.id === id).acceptedAnswers[0], q.gaps))), N);
      return `${bank.length ? `<div class="hb-bank">${bank.map(w => `<span>${esc(w)}</span>`).join('')}</div>` : ''}${body}`;
    }
    case 'true_false_ng':
      return `<div class="hb-tf">${[['true', t.T], ['false', t.F], ['not_given', t.NG]].map(([v, l]) => `<div class="hb-o ${sol && q.answer === v ? 'ok' : ''}"><i class="bx"></i><span>${esc(l)}</span></div>`).join('')}</div>`;
    case 'word_select':
      return `<div class="hb-words">${q.options.map(o => `<div class="hb-o ${sol && q.correctOptionIds.includes(o.id) ? 'ok' : ''}"><i class="bx"></i><span>${rich(o.text)}</span></div>`).join('')}</div>`;
    case 'gap_choice': {
      const N = hbNums(q);
      return hbGapBlock(
        gapHTML(q.text, id => {
          const g = q.gaps.find(v => v.id === id);
          // Klammern als echter Text (nicht ::before/::after): Die PDF-Ausgabe zeigte sonst „()“ vor den Möglichkeiten.
          return hbGap(N, id, `<span class="hb-gc hb-gc-t"><i class="hb-gc-p">(</i>${[...g.options].sort((a, b) => a.localeCompare(b)).map(o => `<span class="${sol && o === g.answer ? 'ok' : ''}">${esc(o)}</span>`).join('<i>/</i>')}<i class="hb-gc-p">)</i></span>`);
        }),
        N,
        ' hb-gch'
      );
    }
    case 'note_fill': {
      const N = hbNums(q);
      const html = gapHTML(q.text, id => hbGap(N, id, hbLuecke(sol, q.gaps.find(v => v.id === id).acceptedAnswers[0], q.gaps)));
      return `<ul class="hb-notes">${hbGapNums(html.split(/\n|<br>/).filter(l => l.trim()), N).map(l => `<li>${l}</li>`).join('')}</ul>`;
    }
    case 'error_correction': {
      // Build 44 (1): in der Lösung ist das falsche Wort durchgestrichen (wie im Schlüssel), das richtige fett auf der Linie
      const N = hbNums(q);
      return hbGapBlock(
        gapHTML(q.text, id => {
          const e = q.errors.find(v => v.id === id);
          return hbGap(N, id, hbLuecke(sol, e.acceptedAnswers[0], q.errors), sol ? `<s>${esc(e.wrong)}</s> ` : `<u>${esc(e.wrong)}</u> `);
        }),
        N,
        ' hb-ec'
      );
    }
    case 'table_fill':
      return `<table class="hb-tbl">${hbTblCols(q)}<thead><tr>${q.columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${q.rows
        .map(r => `<tr>${r.map(c => (typeof c === 'string' ? `<td>${esc(c)}</td>` : `<td class="blank ${sol ? 'filled' : ''}">${sol ? esc(c.acceptedAnswers[0]) : ''}</td>`)).join('')}</tr>`)
        .join('')}</tbody></table>`;
    case 'categorize':
    case 'speaker_match': {
      // Build 44 (20): bis drei Spalten mit langen Köpfen („azione unica e finita …“) breiter – der Kopf wird nicht fünf Zeilen hoch
      const weit = q.categories.length <= 3 && q.categories.some(c => c.label.length > 14) ? ' weit' : '';
      return `<table class="hb-grid${weit}"><thead><tr><th></th>${q.categories.map(c => `<th>${docNw(c.label)}</th>`).join('')}</tr></thead><tbody>${hbNums(q).parts
        .map(({ z: it, n }) => `<tr><td><b>${n}</b>${rich(it.text)}</td>${q.categories.map(c => `<td class="c"><i class="bx ${sol && it.category === c.id ? 'on' : ''}"></i></td>`).join('')}</tr>`)
        .join('')}</tbody></table>`;
    }
    case 'sentence_completion':
      return hbScRows(hbNums(q).parts.map(({ z: it, n }) => ({ n, stem: rich(it.start), ans: it.modelAnswer || it.acceptedAnswers[0] })), sol);
    case 'open_answer':
      if (hbList(q)) {
        const L = hbList(q);
        return hbScRows(hbNums(q).parts.map(({ z: it, n }) => ({ n: esc(n), stem: `${rich(it.text)} →`, ans: L.model[it.n] || '' })), sol, ' hb-entries');
      }
      return sol
        ? `<div class="hb-sol hb-model"><span>${esc(t.model)}</span> ${q.answerLanguage ? `<div lang="${esc(q.answerLanguage)}">${rich(belegAbsatz(hbBelegCtx, q.modelAnswer) || '–')}</div>` : rich(belegAbsatz(hbBelegCtx, q.modelAnswer) || '–')}</div>` /* Build 13: Absätze und Auszeichnung wie in der App */
        : hbLines(q, t);
    default:
      return sol
        ? `<div class="hb-sol"><b>${esc(q.modelAnswer || q.acceptedAnswers?.[0] || '')}</b>${hbAlso(q).length ? ` <span>· ${esc(t.kAlso)}: ${esc(hbAlso(q).join(' / '))}</span>` : ''}</div>`
        : '<div class="hb-line"></div>';
  }
}
/* Build 38 · Druck Runde 6 (P1-1): Satzergänzung und Einträge mit eigener Antwort. Verlangt die Lösung einen ganzen Satz
   (mehr als drei Wörter, über 28 Zeichen oder eine Hilfe „(dopo che …)“ im Satz), steht der Satz als Absatz und darunter
   eine volle Schreiblinie (zwei ab etwa 58 Zeichen Lösung, höchstens drei) – nicht mehr eine 30-mm-Lücke neben dem
   umbrochenen Satz. Kurze Satzenden (bis drei Wörter) bleiben in der Zeile, die Lücke direkt hinter dem Satz, alle Lücken
   der Aufgabe gleich breit; passen alle Zeilen in eine halbe Breite (ab sechs Sätzen), zweispaltig. Lösung: die Antwort
   an derselben Stelle (unter dem Satz bzw. in der Lücke). */
const hbTxt = h => String(h || '').replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/gi, 'x');
const hbScLong = rows => rows.some(r => { const a = String(r.ans || '').trim(); return a.split(/\s+/).length > 3 || a.length > 28; }) || rows.some(r => /\([^()]*(?:\.\.\.|…)\s*\)/.test(hbTxt(r.stem)));
function hbScRows(rows, sol, cls = '') {
  // Build 38 (P1-1): Hinweis in Klammern („(dopo che …)“) nie mitten in der Klammer umbrechen; Build 44 (16): auch in Antworten
  rows = rows.map(r => ({ ...r, stem: hbKlammer(r.stem) }));
  const A = rows.map(r => String(r.ans || '').trim());
  const maxA = Math.max(0, ...A.map(a => a.length));
  const maxS = Math.max(0, ...rows.map(r => hbTxt(r.stem).length));
  if (hbScLong(rows)) {
    // Kurzer Satzanfang (eine Zeile) und Platz für die Antwort daneben (Handschrift ~2,3 mm je Zeichen, mind. 60 mm):
    // Linie rechts neben dem Satz bis zum Rand; sonst Satz als Absatz, darunter volle Linien.
    const need = Math.max(60, maxA * 2.3 + 8);
    if (maxS * 1.95 + need <= 158 && !rows.some(r => /\([^()]*(?:\.\.\.|…)\s*\)/.test(hbTxt(r.stem))))
      return `<div class="hb-sc hb-sc-row1${cls}">${rows.map((r, i) => `<div class="hb-sc-row"><b>${r.n}</b><span>${r.stem}</span><span class="gp${sol ? ' filled' : ''}">${sol ? hbKlammer(esc(A[i])) : ''}</span></div>`).join('')}</div>`;
    const k = Math.min(3, Math.max(1, Math.ceil(maxA / 58)));
    return `<div class="hb-sc hb-sc-lng${cls}">${rows.map((r, i) => `<div class="hb-sc-row lng"><b>${r.n}</b><span class="hb-sc-st">${r.stem}</span>${sol ? `<div class="hb-sc-ans">${hbKlammer(esc(A[i] || '–'))}</div>` : '<div class="hb-line"></div>'.repeat(k)}</div>`).join('')}</div>`;
  }
  const mm = hbGapMM(A);
  // halbe Breite: (175 − 9 − 8) / 2 mm; Text grob 1,95 mm je Zeichen (11 pt), Nummer 8 mm
  const cols = rows.length >= 6 && rows.every(r => hbTxt(r.stem).length * 1.95 + mm + 10 <= 78);
  return `<div class="hb-sc hb-sc-inl${cols ? ' cols2' : ''}${cls}">${rows.map((r, i) => `<p class="hb-sc-row inl"><b>${r.n}</b>${r.stem} <span class="gp${sol ? ' filled' : ''}" style="min-width:${mm}mm">${sol ? hbKlammer(esc(A[i])) : ''}</span></p>`).join('')}</div>`;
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
    // Build 38 (P2-2): mindestens sechs Linien für Notizen; die Seitenaufteilung füllt den Rest der Seite mit Linien (hb-fl)
    return `<p class="hb-paper" lang="${esc(L)}" data-w="${w}">${esc(hbLbl(L).paper(n))}</p><div class="hb-notes-h" lang="${esc(L)}">${esc(hbLbl(L).notes)}</div>${'<div class="hb-line hb-fl"></div>'.repeat(6)}`;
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
/* Build 38 · Druck Runde 6 (P2-6): weitere richtige Antworten ohne Dubletten – gleich nach Kleinschreibung, ohne Artikel
   und Satzzeichen („Sei.“ = „Sei“ = „sei“, „la forza“ = „forza“); die Hauptantwort selbst nie, höchstens drei. */
const hbNorm = a => String(a || '').toLocaleLowerCase().replace(/[’']/g, "'").replace(/^(?:il|lo|la|i|gli|le|l'|un|uno|una|un'|der|die|das|the|a|an)\s*(?=\S)/, '').replace(/[.,;:!?«»"“”„()]/g, '').replace(/\s+/g, ' ').trim();
function hbAlso(q) {
  const main = q.modelAnswer || q.acceptedAnswers?.[0] || '';
  const seen = new Set([hbNorm(main)]);
  const out = [];
  (q.acceptedAnswers || []).forEach(a => {
    const k = hbNorm(a);
    if (!k || seen.has(k)) return;
    seen.add(k);
    out.push(a);
  });
  return out.slice(0, 3);
}
/* Build 38 (P2-7): Mehrfachauswahl im Schlüssel in der Reihenfolge der Buchstaben (A, B, E statt E, A, B) */
const hbMcSorted = q => (q.correctOptionIds || []).map(id => [optOrder(q).findIndex(o => o.id === id), id]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
/* Build 38 (P2-7): Zuordnung zu Kategorien im Schlüssel gruppiert („conseguenza: 1, 2, 3, 7 · soluzione: 4, 5, 6, 8“) */
function hbCatGroups(q) {
  const parts = hbNums(q).parts;
  return q.categories.map(c => [c.label, parts.filter(p => p.z.category === c.id).map(p => p.n)]).filter(([, ns]) => ns.length);
}
/* Build 38 (P2-9): Ordnen von Satzbausteinen (kurze Teile eines Satzes) statt Textabschnitten */
const hbFrag = q => q.type === 'ordering' && q.items.length >= 3 && q.items.length <= 12 && q.items.every(i => plainRich(i.text).length <= 60) && q.items.reduce((n, i) => n + plainRich(i.text).length, 0) <= 320;
const hbSatz = q => q.items.map(i => i.text.trim()).join(' ').replace(/\s+([,.;:!?»”])/g, '$1').replace(/([«“])\s+/g, '$1');
/* Build 33 · Druck (WP8): kompakter Schlüssel für Lehrkräfte (Konzept S. 7). Je Aufgabe eine Zeile: Nummer in der
   hängenden Spalte, die Lösungen als Fließzeile mit kleinen grauen Indizes (gleiche Nummern wie auf dem Blatt), rechts
   die Punkte. Offene Aufgaben: Musterlösung kompakt mit linker Linie. Keine Erklärungen (die stehen in „Lösungen“). */
function hbKeyHTML(q, t) {
  const it = (n, v) => `<span class="kk">${n ? `<span class="kn">${n}</span>` : ''}${v}</span>`;
  // Build 44 (2): Nummern nur aus hbNums – dieselben wie auf dem Blatt
  const teile = f => hbNums(q).parts.map(({ z, n }) => it(esc(n), f(z))).join('');
  const list = arr => arr.map(([n, v]) => it(n, v)).join('');
  const letter = id => hbLetters[(q.options ? optOrder(q) : []).findIndex(o => o.id === id)];
  switch (q.type) {
    case 'single_choice':
      return it(letter(q.correctOptionId), rich(q.options.find(o => o.id === q.correctOptionId).text));
    case 'multiple_choice':
      return list(hbMcSorted(q).map(id => [letter(id), rich(q.options.find(o => o.id === id).text)]));
    case 'true_false':
      return `<span class="kk">${esc(q.answer ? t.T : t.F)}</span>`;
    case 'true_false_ng':
      return `<span class="kk">${esc({ true: t.T, false: t.F, not_given: t.NG }[q.answer])}</span>`;
    case 'matching': {
      const right = hbMatchRight(q);
      return teile(p => hbLetters[right.findIndex(r => r.ids.includes(p.id))]);
    }
    case 'ordering':
      // Build 38 (P2-9): Satzbausteine – der ganze Satz, dahinter die Zahlen in den Kästchen (von links nach rechts)
      if (hbFrag(q)) {
        const nums = seededOrder(q.items, q.id).map(x => q.items.findIndex(z => z.id === x.id) + 1).join(' · ');
        const lbl = hbKeyCtx.lr ? '' : `${esc(t.kLR)}: `;
        hbKeyCtx.lr = true;
        return `<span class="kk">${rich(hbSatz(q))}</span><span class="kk kl">(${lbl}${nums})</span>`;
      }
      // Build 34 (P4-11): „von oben nach unten“ nur bei der ersten Reihenfolge einer Übung
      if (hbKeyCtx.down) return `<span class="kk">${seededOrder(q.items, q.id).map(x => q.items.findIndex(z => z.id === x.id) + 1).join(' · ')}</span>`;
      hbKeyCtx.down = true;
      return `<span class="kk"><span class="kl">${esc(t.kDown)}</span> ${seededOrder(q.items, q.id).map(x => q.items.findIndex(z => z.id === x.id) + 1).join(' · ')}</span>`;
    case 'gap_fill':
    case 'note_fill':
      return teile(g => esc(g.acceptedAnswers[0]));
    case 'gap_choice':
      return teile(g => esc(g.answer));
    case 'error_correction':
      return teile(e => `<s>${esc(e.wrong)}</s> ${esc(e.acceptedAnswers[0])}`);
    case 'table_fill':
      // Build 38 (P2-7): die Tabelle des Blatts mit eingetragenen Lösungen – keine Indizes neben Zahlenwerten („3 423“)
      return `<table class="hb-ktbl"><thead><tr>${q.columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${q.rows.map(r => `<tr>${r.map(c => (typeof c === 'string' ? `<td>${esc(c)}</td>` : `<td class="ans">${esc(c.acceptedAnswers[0])}</td>`)).join('')}</tr>`).join('')}</tbody></table>`;
    case 'categorize':
    case 'speaker_match':
      return hbCatGroups(q).map(([l, ns]) => `<span class="kk kcat"><span class="kl">${esc(l)}:</span> ${ns.join(', ')}</span>`).join('');
    case 'word_select':
      return q.options.filter(o => q.correctOptionIds.includes(o.id)).map(o => `<span class="kk">${rich(o.text)}</span>`).join('');
    case 'sentence_completion':
      return teile(x => esc(x.modelAnswer || x.acceptedAnswers[0]));
    case 'open_answer': {
      const L = hbList(q);
      if (L && Object.keys(L.model).length) return teile(x => esc(L.model[x.n] || '–'));
      // Build 34 (P4-11): kurze Musterlösung (unter 120 Zeichen) als Fließzeile statt eigenem Block
      if (hbKurz(q)) return `<span class="kk">${rich(belegAbsatz(hbBelegCtx, q.modelAnswer))}</span>`;
      return '';
    }
    default: {
      const more = hbAlso(q);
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
  // Build 38 (P2-7): „Possibile soluzione“ als Kapitälchen-Zeile über der Antwort (wie bei langen Musterlösungen) – die
  // Antworten stehen alle an derselben linken Kante
  const label = hbKurz(q) ? `<div class="hb-kl">${esc(t.model)}</div>` : '';
  return `<li class="hb-q hb-kq${pp ? '' : ' no-pts'}"${lang ? ` lang="${esc(lang)}"` : ''}><b class="n">${esc(String(no))}</b>${pp ? `<span class="hb-pts${tb ? ' hb-pct' : ''}">${esc(pp)}</span>` : ''}${kt ? `<div class="hb-kt">${kt}</div>` : ''}${model ? `<div class="hb-kl">${esc(t.model)}</div>${model}` : `${label}<div class="hb-k">${k}</div>`}</li>`;
}
/* Build 34 · Druck (P4-11): mehrere kurze offene Antworten einer Übung (a–j) als EINE Fließzeile mit Indizes, das Etikett
   „Possibile soluzione“ einmal; Punkte zusammen. qs: [[q, Buchstabe], …] */
function hbKeyLiKurz(qs, t, x = hbBelegCtx) {
  const pts = qs.reduce((s, [q]) => s + hbPoints(q, x), 0);
  const lang = (x && x.language) || '';
  return `<li class="hb-q hb-kq hb-kq-kurz"${lang ? ` lang="${esc(lang)}"` : ''}><b class="n"></b>${pts ? `<span class="hb-pts">${esc(t.pt(pts))}</span>` : ''}<div class="hb-kl">${esc(t.model)}</div><div class="hb-k">${qs.map(([q, n]) => `<span class="kk"><span class="kn">${esc(String(n))}</span>${rich(belegAbsatz(hbBelegCtx, q.modelAnswer))}</span>`).join('')}</div></li>`;
}
/* Kopfzeile des Schlüssels unter dem Titel: „Solo per l’insegnante · Punti: 46“ */
const HB_LK = { it: 'Solo per l’insegnante', de: 'Nur für Lehrkräfte', en: 'For teachers only', fr: 'Réservé à l’enseignant', es: 'Solo para el profesorado' };
const hbKeyMark = (L, t, total) => `<p class="hb-mark">${esc(HB_LK[L] || HB_LK.de)}${total ? ` · ${esc(t.pts)}: ${total}` : ''}</p>`;
/* Build 44 (2): Nummer einer Aufgabe – gleich auf Blatt, Lösung und Schlüssel. qi: Stelle in der Übung; multi: Mappe mit
   mehreren Übungen (Teilaufgaben a, b, c; eine einzige Aufgabe trägt nur die Nummer der Übung); allein: eine einzelne Aufgabe
   ohne Nummer (CILS). no: laufende Nummer ohne Mappe. */
const hbAufgNr = (x, qi, { multi = false, allein = false, no = qi + 1 } = {}) => {
  // Teil B der Abiturprüfung: „B.1“ ist die Nummer – überall
  const tb = hbTeilB(x.questions[qi]);
  if (tb) return tb.nr;
  const eine = x.questions.length === 1;
  if (multi) return eine ? '' : WS_ABC[qi] || String(qi + 1);
  return allein && eine ? '' : String(no);
};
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
    if (key) return head + hbKeyLi(q, t, hbAufgNr(x, i));
    return `${head}<li class="hb-q" lang="${esc(x.language || 'it')}">${hbHead(x, q, hbAufgNr(x, i), t, prompt, sol)}${hbBody(q, t, sol)}${sol && !hbExDup(q) && hbErkl(q, L) ? `<p class="hb-ex">${hbErkl(q, L)}</p>` : ''}</li>`;
  }).join('');
  const speech = x.media?.type === 'speech';
  // Build 33 · Druck (WP7): Quellen gesammelt am Ende (vollständig, ohne Dubletten)
  // Build 38 (P2-4): Kurzschlüssel nur mit Verweis aufs Blatt (die vollständigen Angaben stehen dort)
  const Q = druckQuellen([x], L, speech ? t.demo : '', key ? 'key' : '');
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
