'use strict';
/* Gemischte Wortschatz-Runde (Übungsart „Gemischt“, mode 'mix', Abschnitt 7k-gemischt in UEBERGABE-OPUS.md).
 *
 * Jedes Wort bekommt beim Start eine Übungsart, abgestuft nach dem Lernstand (records, Lernprofil):
 *   ohne Lernstand (nie gesehen)   → „Neues Wort“: ansehen, anhören, umdrehen (Build 10, R10-10: kein Raten beim Zuordnen)
 *   zuletzt falsch („schwierig“)    → erkennen: Zuordnen (Block aus 4–5 Paaren, ab 8 solcher Wörter) oder Auswählen
 *   einmal geübt, Stufe 0          → erinnern: Karten
 *   ab Stufe 1                     → selbst schreiben: Schreiben
 * Reihenfolge: erst erkennen und neue Wörter, dann erinnern, dann schreiben. Über jeder Karte steht die Übungsart.
 * Bewertung: Karten und Schreiben wie in den einzelnen Übungsarten. Erkennen (Auswählen, Zuordnen) zählt fürs Tagesziel;
 * die Wiederholungsstufe steigt dabei nicht, falsch Ausgewähltes gilt als nicht gewusst. Richtiges Erkennen an einem
 * späteren Tag nimmt „schwierig“ weg (Build 10, R10-01): am nächsten Tag kommt die Karte, danach Schreiben.
 * „Ganze Lektion abfragen“ (Build 10, R10-04): jedes Wort wird geschrieben; neue Wörter vorher einmal als „Neues Wort“.
 * Laufende Runden übersteht Neuladen (app.js saveRound/restoreRound mit mixSaveFields/mixRestore).
 */
const MIX_INFO = {
  cards: ['Karten', 'Laut sagen, umdrehen, einschätzen'],
  // neue Wörter: Karte Italienisch → Deutsch, „Gewusst“ zählt wie Erkennen (Stufe bleibt, Build 8 LP-3)
  // Build 49: nicht mehr raten – bei Fremdwörtern behält man nach dem Raten schlechter als nach dem Lesen (Butowska u. a. 2022)
  kennen: ['Neues Wort', 'Ansehen, anhören, umdrehen'],
  satz: ['Im Satz', 'Welches Wort fehlt?'],
  write: ['Schreiben', 'Gib die Antwort selbst ein'],
  choice: ['Auswählen', 'Tippe die passende Bedeutung an'],
  match: ['Zuordnen', 'Verbinde jedes Wort mit seiner Bedeutung']
};
const mixNorm = t => normalize(String(t || ''));
/* 0 = schwierig (zuletzt falsch), 1 = einmal geübt (Stufe 0), 2 = ab Stufe 1, 3 = ohne Lernstand (neu) */
function mixLevel(w) {
  const r = records[w.id];
  if (!r) return 3;
  if (r.difficult) return 0;
  return r.step >= 1 ? 2 : 1;
}
/* Grobe Form eines Eintrags: Satz/Ausruf, Nomen mit Artikel, Verb im Infinitiv, sonst ein Wort. */
function mixShape(w) {
  const de = String(w.translations?.[0] || ''),
    it = String(w.target || '').replace(/\s*\([^)]*\)\s*$/, '');
  if (/[!?]/.test(de + it) || it.trim().split(/\s+/).length >= 3) return 'satz';
  if (/^(der|die|das|ein|eine)\s/i.test(de) || WITH_ARTICLE.test(it)) return 'nomen';
  if (/(are|ere|ire|arsi|ersi|irsi|rre)$/i.test(it)) return 'verb';
  return 'wort';
}
/* Mögliche falsche Bedeutungen für „Auswählen“: andere Wörter derselben Sprache mit anderer Bedeutung. */
function mixDistractors(w, pool, n = 3) {
  const own = new Set((w.translations || []).map(mixNorm)),
    target = mixNorm(w.target),
    seen = new Set(own),
    pos = w.grammar?.partOfSpeech;
  const ok = x => x && x.id !== w.id && x.language === w.language && x.translations?.[0] && mixNorm(x.target) !== target && !(x.translations || []).some(t => own.has(mixNorm(t)));
  let cand = shuffle((pool || []).filter(ok));
  if (cand.length < n * 2) cand = cand.concat(shuffle(allTrainingWords().filter(ok)).slice(0, 60));
  // Ähnliche Wörter zuerst (Nomen zu Nomen, Verb zu Verb, Ausruf zu Ausruf), damit die Lösung nicht an der Form zu erkennen ist
  const shape = mixShape(w),
    score = x => (mixShape(x) === shape ? 0 : 2) + (pos && x.grammar?.partOfSpeech !== pos ? 1 : 0);
  cand = cand.map((x, i) => [score(x), i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(e => e[2]);
  const out = [];
  for (const x of cand) {
    const k = mixNorm(x.translations[0]);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(x);
    if (out.length === n) break;
  }
  return out;
}
/* Reihenfolge und Übungsart je Wort. sel: Wörter der Runde, pool: ganze Auswahl (für falsche Bedeutungen).
   opts.ganz („Ganze Lektion abfragen“): alle Wörter schreiben, neue vorher einmal als „Neues Wort“ (zählt nicht als Abfrage). */
function mixPlan(sel, pool, opts = {}) {
  const n = sel.length,
    L = [[], [], [], []];
  sel.forEach(w => L[mixLevel(w)].push(w));
  const items = [];
  const push = (w, k, b = -1, r = 0) => items.push({ w, k, b, r });
  if (opts.ganz) {
    L[3].forEach(w => push(w, 'kennen', -1, 2)); // Vorschau: wie eine Wiederholung in der Runde (keine Wertung)
    [...L[0], ...L[1], ...L[2], ...L[3]].forEach(w => push(w, typeof istWendung === 'function' && istWendung(w) ? (mixDistractors(w, pool, 3).length === 3 ? 'choice' : 'cards') : 'write'));
    return { words: items.map(x => x.w), kinds: items.map(x => x.k), blk: items.map(x => x.b), rep: items.map(x => x.r), choice: null, match: null };
  }
  const canChoose = w => mixDistractors(w, pool, 3).length === 3;
  // Erkennen (zuletzt falsch): Zuordnen-Blöcke (ab 8 Wörtern; Wörter und Bedeutungen im Block eindeutig), sonst Auswählen
  const blocks = [];
  let rest = L[0];
  // je Block mindestens 8 solche Wörter in der Runde, damit daneben noch Auswählen vorkommt
  const nBlocks = Math.min(n >= 16 ? 2 : 1, Math.floor(rest.length / 8)),
    size = rest.length >= 10 ? 5 : 4;
  for (let i = 0; i < nBlocks; i++) {
    const blk = matchingPool(rest).slice(0, size);
    if (blk.length < 4) break;
    blocks.push(blk);
    rest = rest.filter(w => !blk.includes(w));
  }
  // Auswählen für Schwieriges und „Neues Wort“ für Neues im Wechsel (R10-11: „Neues Wort“ nur ohne Lernstand)
  const recog = [],
    fresh = L[3];
  for (let i = 0; i < Math.max(rest.length, fresh.length); i++) {
    if (fresh[i]) recog.push([fresh[i], 'kennen']);
    if (rest[i]) recog.push([rest[i], canChoose(rest[i]) ? 'choice' : 'cards']);
  }
  const half = Math.ceil(recog.length / 2);
  blocks[0]?.forEach(w => push(w, 'match', 0));
  recog.slice(0, half).forEach(([w, k]) => push(w, k));
  blocks[1]?.forEach(w => push(w, 'match', 1));
  recog.slice(half).forEach(([w, k]) => push(w, k));
  // Erinnern, dann Schreiben
  L[1].forEach(w => push(w, 'cards'));
  // Build 49: ab Stufe 2 jedes zweite Wort im Beispielsatz (wechselnder Zusammenhang, zählt wie Schreiben)
  let imSatz = false;
  // Build 77: das sicherste Wort steht am Ende der Runde (app.js gutesEnde)
  gutesEnde(L[2]).forEach(w => {
    const geht = config.direction !== 'it-de' && (records[w.id]?.step || 0) >= 2 && krSatz(w);
    push(w, geht && (imSatz = !imSatz) ? 'satz' : 'write');
  });
  // Nur eine Übungsart (z. B. lauter sichere Wörter)? Dann mit der nächstliegenden abwechseln.
  if (n >= 3 && new Set(items.map(x => x.k)).size === 1 && items[0].k !== 'kennen') {
    const k = items[0].k;
    const known = k === 'write' && n >= 8 && matchingPool(items.map(x => x.w)).length >= 4;
    if (known) {
      const blk = matchingPool(items.map(x => x.w)).slice(0, 4);
      const others = items.filter(x => !blk.includes(x.w));
      items.length = 0;
      blk.forEach(w => push(w, 'match', 0));
      items.push(...others);
    } else {
      const other = { write: 'cards', cards: 'write', choice: 'cards', match: 'cards' }[k];
      items.forEach((x, i) => {
        if (i % 3 === 2) x.k = other;
      });
    }
  }
  // Build 15 (L15-06): Wendungen (Redemittel) nie selbst schreiben – statt dessen die Bedeutung auswählen (sonst Karte)
  if (typeof istWendung === 'function') items.forEach(x => istWendung(x.w) && x.k === 'write' && (x.k = canChoose(x.w) ? 'choice' : 'cards'));
  return { words: items.map(x => x.w), kinds: items.map(x => x.k), blk: items.map(x => x.b), rep: items.map(x => x.r), choice: null, match: null };
}
/* Kleines Etikett über der Karte: welche Übungsart gerade dran ist. */
function mixKindHTML(s, kind) {
  const [t, d] = MIX_INFO[kind] || KR_INFO[kind] || MIX_INFO.cards;
  return `<p class="mix-kind" data-kind="${kind}"><b>${t}</b><span>${d}</span></p>`;
}
/* Ankündigung, wenn nach dieser Karte die Übungsart wechselt (erst nach der Antwort sichtbar). */
function mixNextHTML(s, kind) {
  const i = kind === 'match' && s.match ? s.match.start + s.match.words.length : s.index + 1;
  const done = kind === 'match' ? s.match && s.match.solved.length === s.match.words.length : kind === 'cards' || kind === 'kennen' ? s.flipped : s.checked;
  const next = s.kinds?.[i];
  if (!done || !next || (MIX_INFO[next][0] === MIX_INFO[kind][0] && !(kind === 'match' && s.blk[i] !== s.blk[i - 1]))) return '';
  return `<p class="mix-next"><span>Als Nächstes:</span> <b>${MIX_INFO[next][0]}</b></p>`;
}
/* Auswählen: italienisches Wort, vier deutsche Bedeutungen. Nach der Antwort bleiben nur die gewählte und die richtige stehen,
   damit die Rückmeldung auch auf kleinen Geräten über „Weiter“ Platz hat (Build 9, S9-01). */
function mixChoiceHTML(s, w) {
  if (!s.choice || s.choice.i !== s.index) s.choice = { i: s.index, opts: shuffle([w, ...mixDistractors(w, s.pool, 3)]), pick: null };
  const c = s.choice,
    lang = w.language || config.language;
  const opt = (o, i) =>
    `<button type="button" class="vb-opt ${s.checked ? (o.id === w.id ? 'ok' : o.id === c.pick ? 'wrong' : '') : ''}" data-mix-pick="${esc(o.id)}" ${s.checked ? 'disabled' : ''} aria-keyshortcuts="${i + 1}">${esc(promptDe(o))}</button>`;
  // Lange deutsche Wörter („die Herausforderung“) brauchen die ganze Breite
  const lang1 = c.opts.some(o => wordChunk(promptDe(o)) > 12);
  // Falsch gewählt: auch zeigen, was die gewählte Bedeutung auf Italienisch heißt (Unterschied bemerken), dazu der Beispielsatz
  const picked = s.checked && !s.correct && c.pick ? c.opts.find(o => o.id === c.pick) : null;
  const feedback = s.checked
    ? `<div class="feedback ${s.correct ? 'good' : 'bad'}" role="status"><p class="fb-head">${esc(s.feedback)}</p>${s.correct ? '' : `<p class="fb-sol"><b>${esc(w.translations.join(' / '))}</b></p>`}${picked ? `<p class="fb-yours"><span>Gewählt:</span> <s>${esc(picked.translations[0])}</s> = <span lang="${lang}">${esc(picked.target)}</span></p>` : ''}${typeof exampleHTML === 'function' ? exampleHTML(w, lang) : ''}${typeof againHTML === 'function' ? againHTML(s) : ''}</div>`
    : '';
  return {
    content: `<div class="flashcard mix-choice"><div class="eyebrow">${portalLang(lang)}</div>${w.image && s.checked ? `<img class="card-image" src="${esc(w.image)}" alt="">` : ''}<div class="word-display ${wortLang(w.target)}" style="${wortMass(w.target)}" lang="${lang}">${wordHTML(w.target)}</div>${s.checked ? speakHTML(w) : ''}<p class="small muted mix-ask" id="mix-ask">Was bedeutet das?</p><div class="vb-opts${lang1 ? ' is-einspaltig' : ''}" role="group" aria-labelledby="mix-ask">${(s.checked ? c.opts.filter(o => o.id === w.id || o.id === c.pick) : c.opts).map(opt).join('')}</div>${feedback}</div>`,
    actions: s.checked ? '<button class="button primary large" data-action="next">Weiter</button>' : '<button class="quiet" data-action="reveal">Weiß ich nicht</button>'
  };
}
/* Erkannt (Auswählen oder Zuordnen beim ersten Versuch): zählt fürs Tagesziel, Stufe bleibt.
   Build 10 (R10-01): Richtig erkannt an einem späteren Tag als der Fehler → nicht mehr „schwierig“ (Stufe 0):
   am nächsten Tag kommt das Wort als Karte (erinnern), danach zum Schreiben. Am selben Tag bleibt es schwierig. */
function mixRecognized(w) {
  const r = records[w.id];
  const later = !!(r && r.difficult && r.lastDay && r.lastDay < nowDate());
  if (!r || !(r.step >= 1)) rateAssistedWord(w);
  else addActivity(w, true, 'checked');
  if (later && records[w.id]) {
    records[w.id].difficult = false;
    persistProfiles();
  }
}
/* Neues Wort als „Neu für mich“ markiert: gesehen, Stufe 0, morgen wieder; kein Fehler, nicht „schwierig“ (Build 9, S9-05). */
function mixSeen(w) {
  const old = records[w.id] || { step: 0 };
  records[w.id] = { step: old.step || 0, difficult: !!old.difficult, due: afterDays(1), lastDay: nowDate(), method: 'self', attempts: (old.attempts || 0) + 1 };
  addActivity(w, false, 'self');
}
/* Zuordnen-Block ab der aktuellen Karte (aufeinanderfolgende Wörter desselben Blocks). */
function mixBlock(s) {
  const start = s.index;
  if (s.match && s.match.start === start) return s.match;
  let end = start;
  while (end < s.words.length && s.kinds[end] === 'match' && s.blk[end] === s.blk[start]) end++;
  const words = s.words.slice(start, end);
  s.match = { start, words, left: shuffle(words), right: shuffle(words), selectedLeft: null, selectedRight: null, solved: [], failed: [], feedback: '' };
  return s.match;
}
function renderMixMatch() {
  const s = session,
    m = mixBlock(s),
    complete = m.solved.length === m.words.length;
  const at = complete ? m.start + m.words.length : m.start + m.solved.length + 1;
  $('breadcrumb').textContent = `${modeNames.mix} · ${m.words[0].label}`;
  $('main').innerHTML =
    `${sessionTopHTML(s, m.start + m.solved.length, at)}<section class="session mix-match">${mixKindHTML(s, 'match')}<section class="matching-panel glass"><div class="matching-head"><span>${portalLang(m.words[0].language || config.language)}</span><span>Deutsch</span></div><div class="matching-grid"><div>${m.left.map(w => matchTileHTML(m, w, 'left')).join('')}</div><div>${m.right.map(w => matchTileHTML(m, w, 'right')).join('')}</div></div><p class="match-feedback" role="status">${complete ? 'Alle Paare gefunden. Pronto!' : esc(m.feedback)}</p></section>${complete ? '<div class="session-actions"><button class="button primary large" data-extra="match-next">Weiter</button></div>' : ''}${mixNextHTML(s, 'match')}</section>`;
  saveRound();
  if (complete) return document.querySelector('[data-extra="match-next"]')?.focus({ preventScroll: true });
  if (!m.last) return;
  const tiles = side => [...document.querySelectorAll(`.match-tile[data-match-side="${side}"]:not(:disabled)`)];
  const same = tiles(m.last[0]).find(b => b.dataset.matchId === m.last[1]);
  (same || tiles(m.last[0])[0] || tiles(m.last[0] === 'left' ? 'right' : 'left')[0])?.focus({ preventScroll: true });
}
/* „Weiter“ nach einem Zuordnen-Block */
function mixMatchDone() {
  const s = session;
  if (!s?.match) return renderSession();
  s.index = s.match.start + s.match.words.length;
  s.match = null;
  Object.assign(s, { flipped: false, checked: false, showAnswer: false, usedHint: false, hint: '', draft: '', wrongInput: '', againNow: false });
  renderSession();
  window.scrollTo({ top: 0, behavior: 'instant' });
}
/* Rundenende: wie viele Wörter in welcher Übungsart geübt wurden */
function mixSummaryHTML(s) {
  const n = {};
  (s.kinds || []).forEach((k, i) => !(s.rep && s.rep[i]) && (n[k] = (n[k] || 0) + 1)); // Wiederholungen nicht doppelt zählen
  if (n.kennen) n.cards = (n.cards || 0) + n.kennen;
  const parts = ['match', 'choice', 'cards', 'write', 'satz'].filter(k => n[k]).map(k => `<span><span>${MIX_INFO[k][0]}</span> <b>${n[k]}</b></span>`);
  return parts.length ? `<p class="mix-summary small muted">${parts.join('')}</p>` : '';
}
/* Neuladen: Übungsarten, Auswahlmöglichkeiten und angefangener Zuordnen-Block (nur Wort-IDs) */
function mixSaveFields(s) {
  const ids = l => (l || []).map(w => w.id);
  return {
    ks: s.kinds,
    bk: s.blk,
    ch: s.choice && s.choice.i === s.index ? { o: ids(s.choice.opts), p: s.choice.pick || null } : null,
    mt: s.match ? { st: s.match.start, s: s.match.solved, f: s.match.failed } : null
  };
}
function mixRestore(s, r, byId) {
  if (!Array.isArray(r.ks) || r.ks.length !== s.words.length || !r.ks.every(k => MIX_INFO[k])) return false;
  s.kinds = r.ks;
  s.blk = Array.isArray(r.bk) && r.bk.length === r.ks.length ? r.bk : r.ks.map(() => -1);
  s.choice = null;
  s.match = null;
  if (r.ch && Array.isArray(r.ch.o)) {
    const opts = r.ch.o.map(id => byId.get(id) || s.pool.find(w => w.id === id));
    if (opts.length && opts.every(Boolean)) s.choice = { i: s.index, opts, pick: r.ch.p || null };
  }
  if (r.mt && r.mt.st === s.index && s.kinds[s.index] === 'match') {
    const m = mixBlock(s),
      inBlock = id => m.words.some(w => w.id === id);
    m.solved = (r.mt.s || []).filter(inBlock);
    m.failed = (r.mt.f || []).filter(inBlock);
  }
  return true;
}
/* Auswählen: Antippen oder Zifferntasten 1–4 */
function mixPick(id) {
  const s = session;
  if (!s || s.mode !== 'mix' || s.checked || sessionKind(s) !== 'choice' || !s.choice) return;
  const w = s.words[s.index];
  s.choice.pick = id;
  s.correct = id === w.id;
  s.checked = true;
  window.dajeHaptik?.(s.correct ? 'richtig' : 'falsch'); // nur in der iOS-App belegt
  s.feedback = s.correct ? 'Richtig erkannt!' : 'Noch nicht. Gemeint ist:';
  if (typeof isRepeat === 'function' && isRepeat(s)) secondTry(s, w, s.correct, 'checked');
  else if (s.correct) {
    s.good++;
    // Wendungen werden nur so geprüft: richtig erkannt zählt wie ein Abruf (Stufe steigt, Abstand wächst)
    if (typeof istWendung === 'function' && istWendung(w) && records[w.id] && records[w.id].step >= 1) rateWord(w, true, 'checked');
    else mixRecognized(w);
  } else {
    rateWord(w, false, 'checked');
    s.missed.push(w);
    s.againNow = requeueWord(s, w, 'choice');
  }
  renderSession();
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-mix-pick]');
  if (b && !b.disabled) mixPick(b.dataset.mixPick);
});
document.addEventListener('keydown', e => {
  const s = session;
  if (!s || s.mode !== 'mix' || s.checked || e.metaKey || e.ctrlKey || e.altKey || !/^[1-9]$/.test(e.key)) return;
  if (sessionKind(s) !== 'choice' || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '') || document.querySelector('dialog[open]')) return;
  const b = document.querySelectorAll('.vb-opts [data-mix-pick]')[Number(e.key) - 1];
  if (!b) return;
  e.preventDefault();
  mixPick(b.dataset.mixPick);
});
