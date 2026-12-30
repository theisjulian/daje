'use strict';
/* Kreative Abfrageformen neben Karten, Schreiben und Zuordnen (Build 49). Belege: quellen.js, uebergabe/EMPIRIE.md.
 *   satz        Wort im Beispielsatz ergänzen, deutsche Bedeutung daneben     → zählt wie Schreiben (Stufe steigt)
 *   buchstaben  Hinweise werden von Durchgang zu Durchgang weniger            → Stufe bleibt, morgen wieder
 *   hoeren      hören, schreiben, Bedeutung wählen (experimentell)            → Stufe bleibt; nur mit Stimme der Sprache
 *   erinnern    „Was weißt du noch?“, freies Erinnern (experimentell)         → nur Aktivität, Stufen bleiben
 *   zeichnen    erst skizzieren, dann zur eigenen Zeichnung schreiben (Build 78, experimentell) → Stufe bleibt, morgen wieder
 *   abfragen    jemand anderes hält das Gerät und fragt ab (Build 78)          → zählt wie Karten (höchstens Stufe 2)
 * Grundregel: Nur ein freier, richtiger Abruf ohne Hilfe hebt die Stufe. Keine Uhr, keine Punkte.
 */
const KR_INFO = {
  satz: ['Im Satz', 'Welches Wort fehlt?'],
  buchstaben: ['Buchstaben verschwinden', 'Jedes Mal ein bisschen weniger Hilfe'],
  hoeren: ['Hören und schreiben', 'Erst schreiben, dann die Bedeutung'],
  erinnern: ['Was weißt du noch?', 'Schreib auf, was dir einfällt'],
  zeichnen: ['Zeichnen', 'Erst zeichnen, dann schreiben'],
  abfragen: ['Frag mich ab', 'Gib das Gerät weiter']
};
const krIst = kind => kind === 'satz' || kind === 'buchstaben' || kind === 'hoeren' || kind === 'zeichnen' || kind === 'abfragen';
/* Formen in Durchgängen (s.phase): Lösung stand in derselben Runde schon da */
const krPhasen = kind => kind === 'buchstaben' || kind === 'zeichnen';
const KR_ARTIKEL = /^(?:(?:il|lo|la|i|gli|le|un|uno|una|the|a|an|les|une|des)\s+|(?:l|un)['’]\s*)/i;
/* Ein Eintrag, den man als ein festes Wort schreiben kann: keine Varianten, Klammern oder Platzhalter. */
const krGlatt = w => !istWendung(w) && /^[\p{L}'’ ]+[!?]?$/u.test(w.target || '') && w.target.length <= 26;
const krKern = w => String(w.target).replace(KR_ARTIKEL, '').replace(/[!?]$/, '').trim();
/* Lücke im eigenen Beispielsatz: nur wenn die Grundform genau einmal darin steht und der Satz mehr sagt als das Wort. */
function krSatz(w) {
  if (!w?.example || !krGlatt(w) || /[!?]$/.test(w.target)) return null;
  const kern = krKern(w);
  if (kern.length < 4) return null;
  const re = new RegExp('(?<!\\p{L})' + kern.replace(/['’]/g, "['’]") + '(?!\\p{L})', 'giu');
  const hits = [...w.example.matchAll(re)];
  if (hits.length !== 1) return null;
  const m = hits[0],
    vor = w.example.slice(0, m.index),
    nach = w.example.slice(m.index + m[0].length);
  if ((vor + ' ' + nach).split(/\s+/).filter(x => /\p{L}/u.test(x)).length < 2) return null;
  return { vor, wort: m[0], nach };
}
const krSprache = lang => ({ it: 'it-IT', en: 'en-GB', fr: 'fr-FR', es: 'es-ES' })[lang] || 'it-IT';
const krStimme = lang => 'speechSynthesis' in window && typeof pickVoice === 'function' && !!pickVoice(krSprache(lang || 'it'));
if ('speechSynthesis' in window) speechSynthesis.getVoices(); // Stimmen laden oft erst nach dem ersten Fragen
const KR_GLEICHKLANG = new Set(['anno', 'hanno']);
/* Welche Wörter einer Auswahl eignen sich für eine Form? */
function krWoerter(mode, words) {
  if (mode === 'satz') return words.filter(krSatz);
  if (mode === 'buchstaben') return words.filter(w => krGlatt(w) && krKern(w).length >= 4 && krKern(w).split(' ').length <= 2);
  if (mode === 'hoeren') return krStimme(words[0]?.language) ? words.filter(w => krGlatt(w) && krKern(w).length >= 3 && !KR_GLEICHKLANG.has(krKern(w).toLowerCase())) : [];
  if (mode === 'zeichnen') return words.filter(krMalbar);
  if (mode === 'erinnern') return words.filter(w => records[w.id] && !istWendung(w));
  return words;
}
/* Zeichnen: Dinge, Personen, Orte (Nomen mit Artikel) und Verben im Infinitiv; keine Wörter auf -ione, -tà, -ezza usw., die man kaum zeichnen kann */
const KR_NICHT_MALEN = /(?:(ione|ioni|tà|ezza|enza|anza|ismo|mento|tudine|ura)|dì|^(sabato|domenica|genere|luogo|uso|fenomeno|processo|brano|valore|motivo|modo|tipo|obbligo|realtà|essere|avere|potere|dovere|volere|stare|diventare|sembrare|declinarsi|uccidere|morire|sparare|picchiare))$/i;
const krMalbar = w => krGlatt(w) && !/\(/.test(w.translations?.[0] || '') && !/\?$/.test(w.target) && krKern(w).length >= 3 && !KR_NICHT_MALEN.test(krKern(w)) && (/^(il|lo|la|i|gli|le|un|uno|una)\s|^(l|un)['’]/i.test(w.target) || /^\p{L}+(are|ere|ire|arsi|ersi|irsi)$/iu.test(w.target));
const KR_MIN = { satz: 4, buchstaben: 3, hoeren: 4, erinnern: 6, zeichnen: 3, abfragen: 1 };
/* Knöpfe für das Übungsart-Blatt (wortschatz.js) */
function krArten(words) {
  return [
    ['abfragen', 'Frag mich ab', 'Zu zweit: Gib das Gerät weiter'],
    ['satz', 'Im Satz', 'Welches Wort fehlt?'],
    ['buchstaben', 'Buchstaben verschwinden', 'Für schwierige Wörter'],
    ['zeichnen', 'Zeichnen', 'Skizze machen, erinnern', 1],
    ['hoeren', 'Hören und schreiben', 'Anhören, dann schreiben', 1],
    ['erinnern', 'Was weißt du noch?', 'Frei aufschreiben', 1]
  ].filter(([m]) => krWoerter(m, words).length >= KR_MIN[m]);
}
/* Buchstaben verschwinden: höchstens fünf Wörter, vier Durchgänge, dazwischen immer die anderen Wörter.
   Neue und schwierige Wörter zuerst. rep 2 = zählt nicht als Abfrage (wie die Vorschau in „Ganze Lektion abfragen“). */
function krBuchstabenPlan(words, form = 'buchstaben') {
  const stufen = form === 'zeichnen' ? [1, 4] : [1, 2, 3, 4];
  const rang = w => (records[w.id]?.difficult ? 0 : !records[w.id] ? 1 : 2 + (records[w.id].step || 0));
  const sel = shuffle(words)
    .map((w, i) => [rang(w), i, w])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
    .slice(0, 5)
    .map(e => e[2]);
  const out = { words: [], phase: [], rep: [] };
  let vorher = null;
  for (const p of stufen) {
    const reihe = p === 1 ? sel : shuffle(sel);
    if (reihe.length > 1 && reihe[0] === vorher) reihe.push(reihe.shift());
    for (const w of reihe) {
      out.words.push(w);
      out.phase.push(p);
      out.rep.push(p === 4 ? 0 : 2);
    }
    vorher = reihe[reihe.length - 1];
  }
  return out;
}
/* Buchstabenkästchen: 1 alles, 2 jeder dritte Buchstabe fehlt (Akzente bleiben), 3 nur der erste Buchstabe. Artikel bleibt stehen. */
function krKaestchen(w, phase) {
  const art = (String(w.target).match(KR_ARTIKEL) || [''])[0].trim(),
    kern = krKern(w);
  let n = 0;
  const teile = kern.split(' ').map(t => {
    const zeichen = [...t].map(c => {
      const i = n++;
      const da = !/\p{L}/u.test(c) || phase === 1 || (phase === 2 ? i % 3 !== 1 || /[àèéìòù]/i.test(c) : i === 0);
      return `<span class="kb ${da ? '' : 'leer'}">${da ? esc(c) : ''}</span>`;
    });
    const a = art && n === t.length ? `<span class="kb-art" lang="it">${esc(art)}</span>` : '';
    return `<span class="kb-wort">${a}${zeichen.join('')}</span>`;
  });
  const lies = phase === 1 ? w.target : 'Wort mit fehlenden Buchstaben';
  return `<div class="kb-reihe" style="--kn:${Math.max(...kern.split(' ').map((t, i) => t.length + (art && !i ? 1.5 : 0)))}" role="img" aria-label="${esc(lies)}" ${phase === 1 ? `lang="${w.language || 'it'}"` : ''}>${teile.join('')}</div>`;
}
function krDreiBedeutungen(s, w) {
  if (!s.hoer || s.hoer.i !== s.index) s.hoer = { i: s.index, opts: shuffle([w, ...mixDistractors(w, s.pool, 2)]), pick: null };
  return s.hoer;
}
const krEingabe = (s, w, label) =>
  `<form class="answer-form" id="answer-form"><label class="small muted" for="answer">${label}</label><input class="answer-input" id="answer" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="${w.language || 'it'}" placeholder="Deine Antwort" enterkeyhint="go" value="${esc(s.draft || '')}" required>${s.hint ? `<div class="feedback hint" role="status">${esc(s.hint)}</div>` : ''}${(w.language || 'it') === 'it' && typeof vbKeys === 'function' ? vbKeys() : ''}<button class="button primary" type="submit">Prüfen</button><button class="button secondary" type="button" data-action="word-hint">Tipp</button></form>`;
/* Karte der drei Formen; Rückgabe wie mixChoiceHTML: { content, actions } */
function krKarte(s, w, kind) {
  const lang = w.language || config.language,
    weiter = '<button class="button primary large" data-action="next">Weiter</button>',
    weissNicht = '<button class="quiet" data-action="reveal">Weiß ich nicht</button>',
    deutsch = esc(w.translations.join(' / '));
  const urteil = extra =>
    `<div class="feedback ${s.correct ? 'good' : 'bad'}" role="status"><p class="fb-head">${esc(s.feedback)}</p>${!s.correct && s.wrongInput ? `<p class="fb-yours"><span>Deine Antwort:</span> <s lang="${lang}">${esc(s.wrongInput)}</s></p>` : ''}<div class="fb-sol">${s.wrongInput && !s.correct ? '<span>Richtig:</span> ' : ''}<b lang="${lang}">${esc(w.target)}</b>${speakHTML(w)}</div>${extra || ''}${againHTML(s)}</div>`;
  if (kind === 'satz') {
    const l = krSatz(w) || { vor: '', wort: krKern(w), nach: '' };
    const satz = `${esc(l.vor)}<span class="kr-fest">${s.checked ? `<mark>${esc(l.wort)}</mark>` : '<span class="kr-luecke" role="img" aria-label="Lücke"></span>'}${esc((l.nach.match(/^[^\s\p{L}]+/u) || [''])[0])}</span>${esc(l.nach.replace(/^[^\s\p{L}]+/u, ''))}`;
    return {
      content: `<div class="flashcard kr-satz"><div class="eyebrow">Ergänze</div><div class="word-display is-definition" lang="${lang}">${satz}</div><p class="kr-gesucht"><span>Gesucht:</span> <b lang="de">${esc(promptDe(w))}</b></p>${s.checked ? urteil() : krEingabe(s, w, 'Das fehlende Wort')}</div>`,
      actions: s.checked ? weiter : weissNicht
    };
  }
  if (kind === 'buchstaben') {
    const p = s.phase?.[s.index] || 4;
    const punkte = `<div class="kr-stufen" role="img" aria-label="Durchgang ${p} von 4">${[1, 2, 3, 4].map(i => `<i class="${i <= p ? 'an' : ''}"></i>`).join('')}</div>`;
    const kopf = `<div class="kr-kopf"><div class="eyebrow">${['Einprägen', 'Fast alles da', 'Nur der Anfang', 'Jetzt allein'][p - 1]}</div>${punkte}</div>`;
    if (p === 1)
      return { content: `<div class="flashcard kr-buch">${kopf}${krKaestchen(w, 1)}<p class="kr-bedeutung" lang="de">${deutsch}</p>${speakHTML(w)}</div>`, actions: weiter };
    return {
      content: `<div class="flashcard kr-buch">${kopf}<div class="word-display ${wortLang(promptDe(w))}" style="${wortMass(promptDe(w))}">${wordHTML(promptDe(w))}</div>${s.checked || p === 4 ? '' : krKaestchen(w, p)}${s.checked ? urteil() : krEingabe(s, w, 'Schreib das ganze Wort' + (WITH_ARTICLE.test(w.target) ? ', mit Artikel' : ''))}</div>`,
      actions: s.checked ? weiter : weissNicht
    };
  }
  if (kind === 'zeichnen') {
    const p = s.phase?.[s.index] || 4;
    const kopf = `<div class="kr-kopf"><div class="eyebrow">${p === 1 ? 'Zeichne' : 'Was hast du gezeichnet?'}</div></div>`;
    if (p === 1)
      return {
        content: `<div class="flashcard kr-malen">${kopf}<div class="kr-malwort"><b lang="${lang}">${esc(w.target)}</b>${speakHTML(w)}<span lang="de">${deutsch}</span></div>${krMalflaeche(s, w)}<p class="small muted kr-malhinweis">Eine schnelle Skizze reicht. Schreib das Wort nicht dazu.</p></div>`,
        actions: weiter
      };
    const striche = s.bild?.[w.id];
    return {
      content: `<div class="flashcard kr-malen">${kopf}${striche?.length ? krBildSVG(striche, 'Deine Zeichnung') : `<div class="word-display ${wortLang(promptDe(w))}" style="${wortMass(promptDe(w))}">${wordHTML(promptDe(w))}</div>`}${s.checked ? (striche?.length ? `<p class="kr-bedeutung" lang="de">${deutsch}</p>` : '') + urteil() : krEingabe(s, w, 'Auf ' + portalLang(lang) + (WITH_ARTICLE.test(w.target) ? ', mit Artikel' : ''))}</div>`,
      actions: s.checked ? weiter : weissNicht
    };
  }
  if (kind === 'abfragen') {
    const rev = config.direction === 'it-de',
      frage = rev ? w.target : promptDe(w),
      loesung = rev ? w.translations.join(' / ') : w.target;
    return {
      content: `<div class="flashcard kr-frag"><div class="kr-frage"><div class="eyebrow">Lies vor</div><div class="word-display ${wortLang(frage)}" style="${wortMass(frage)}" lang="${rev ? lang : 'de'}">${wordHTML(frage)}</div></div><div class="kr-loesung"><p class="kr-rolle">Richtig ist</p><p class="kr-wort" lang="${rev ? 'de' : lang}">${esc(loesung)}</p>${speakHTML(w)}${exampleHTML(w, lang)}</div></div>`,
      actions: '<button class="button secondary large" data-rate="no">Noch nicht</button><button class="button primary large" data-rate="yes">Gewusst</button>'
    };
  }
  // hoeren
  const ohr = `<div class="kr-hoeren"><button type="button" class="kr-play" data-kr="hoeren" aria-label="Wort anhören"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg></button><button type="button" class="button secondary" data-kr="langsam">Langsam</button></div>`;
  if (!s.checked)
    return { content: `<div class="flashcard kr-ohr"><div class="eyebrow">Hör zu</div>${ohr}${krEingabe(s, w, 'Was hörst du?' + (WITH_ARTICLE.test(w.target) ? ' Mit Artikel' : ''))}</div>`, actions: weissNicht };
  const h = krDreiBedeutungen(s, w);
  const opt = o => `<button type="button" class="vb-opt ${h.pick ? (o.id === w.id ? 'ok' : o.id === h.pick ? 'wrong' : '') : ''}" data-kr-pick="${esc(o.id)}" ${h.pick ? 'disabled' : ''}>${esc(promptDe(o))}</button>`;
  return {
    content: `<div class="flashcard kr-ohr">${urteil()}<p class="small muted mix-ask" id="kr-ask">Was bedeutet das?</p><div class="vb-opts" role="group" aria-labelledby="kr-ask">${(h.pick ? h.opts.filter(o => o.id === w.id || o.id === h.pick) : h.opts).map(opt).join('')}</div></div>`,
    actions: h.pick ? weiter : ''
  };
}
/* Vergleichswort: im Satz und beim Tippen des Kerns ist der Artikel nicht gefragt */
const krWort = (w, kind) => (kind === 'satz' ? { ...w, target: krKern(w) } : w);
const krRoh = (raw, kind) => (kind === 'satz' ? raw.replace(KR_ARTIKEL, '') || raw : raw);
/* Fehler in Durchgang 2 oder 3: dieselbe Hilfe kommt noch einmal, nicht zurück auf Anfang (höchstens einmal je Wort und Durchgang). */
function krNochmal(s, w) {
  const p = s.phase[s.index];
  if (s.words.some((x, i) => i !== s.index && x.id === w.id && s.phase[i] === p)) return false;
  const at = Math.min(s.index + 3, s.words.length);
  s.words.splice(at, 0, w);
  s.phase.splice(at, 0, p);
  s.rep.splice(at, 0, p === 4 ? 1 : 2);
  return true;
}
/* Bewertung nach „Prüfen“ oder „Weiß ich nicht“; true = hier erledigt */
function krWerten(s, w, kind) {
  if (krPhasen(kind)) {
    const vier = s.phase[s.index] === 4;
    if (s.rep[s.index]) secondTry(s, w, s.correct, 'checked');
    else if (s.correct) {
      rateAssistedWord(w); // Lösung stand in derselben Runde da: Stufe bleibt, morgen ohne Hilfe
      s.good++;
    } else {
      rateWord(w, false, 'checked');
      s.missed.push(w);
    }
    if (!s.correct) s.againNow = krNochmal(s, w) || !vier;
    return true;
  }
  if (kind === 'hoeren') return true; // gewertet wird nach der Bedeutung (krPick)
  return false;
}
function krPick(id) {
  const s = session;
  if (!s || !s.checked || sessionKind(s) !== 'hoeren') return;
  const w = s.words[s.index],
    h = krDreiBedeutungen(s, w);
  if (h.pick) return;
  h.pick = id;
  const kennt = id === w.id;
  window.dajeHaptik?.(kennt ? 'richtig' : 'falsch');
  if (isRepeat(s)) secondTry(s, w, s.correct && kennt, 'checked');
  else if (s.correct && kennt) {
    s.good++;
    if (s.usedHint) s.assisted++;
    mixRecognized(w);
  } else {
    if (kennt) rateAssistedWord(w); // verhört oder vertippt, Bedeutung sitzt: kein „nicht gewusst“
    else rateWord(w, false, 'checked');
    s.missed.push(w);
    s.againNow = requeueWord(s, w, 'hoeren');
  }
  renderSession();
}
function krSprich(rate) {
  const w = session?.words[session.index];
  if (!w || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const lang = w.language || config.language,
    u = new SpeechSynthesisUtterance(w.say || speakable(w.target, lang));
  u.lang = krSprache(lang);
  u.voice = pickVoice(u.lang);
  u.rate = rate;
  speechSynthesis.speak(u);
}
const krSaveFields = s => ({ ph: s.phase || null, zb: s.bild || null, hp: s.hoer && s.hoer.i === s.index ? { o: s.hoer.opts.map(o => o.id), p: s.hoer.pick } : null });
function krRestore(s, r, byId) {
  if (krPhasen(r.m)) {
    if (!Array.isArray(r.ph) || r.ph.length !== s.words.length) return false;
    s.phase = r.ph;
    s.bild = r.zb && typeof r.zb === 'object' ? r.zb : {};
  }
  if (r.hp && Array.isArray(r.hp.o)) {
    const opts = r.hp.o.map(id => byId.get(id));
    if (opts.length && opts.every(Boolean)) s.hoer = { i: s.index, opts, pick: r.hp.p || null };
  }
  return true;
}

/* ---- Zeichnen (Build 78) ----
   Fläche 300 × 200; Striche als Zahlenreihen nur in dieser Runde (sessionStorage), nichts wird gespeichert oder gesendet. */
const krStrich = p => (p.length === 2 ? `M${p[0]} ${p[1]}h.01` : 'M' + p.reduce((a, v, i) => a + (i ? (i % 2 ? ' ' : 'L') : '') + v, ''));
const krBildSVG = (striche, name) => `<svg class="kr-bild" viewBox="0 0 300 200" role="img" aria-label="${name}">${striche.map(p => `<path d="${krStrich(p)}"/>`).join('')}</svg>`;
function krMalflaeche(s, w) {
  s.bild = s.bild || {};
  const striche = (s.bild[w.id] = s.bild[w.id] || []);
  return `<div class="kr-flaeche"><svg class="kr-bild" id="kr-malen" viewBox="0 0 300 200" role="img" aria-label="Zeichenfläche">${striche.map(p => `<path d="${krStrich(p)}"/>`).join('')}</svg><div class="kr-malknoepfe"><button type="button" class="quiet" data-kr="zurueck" ${striche.length ? '' : 'disabled'}>Rückgängig</button><button type="button" class="quiet" data-kr="leeren" ${striche.length ? '' : 'disabled'}>Neu</button></div></div>`;
}
const krStriche = () => (session?.bild && session.words[session.index] ? session.bild[session.words[session.index].id] : null);
function krMalNeu() {
  const f = $('kr-malen'),
    st = krStriche();
  if (!f || !st) return;
  f.innerHTML = st.map(p => `<path d="${krStrich(p)}"/>`).join('');
  document.querySelectorAll('.kr-malknoepfe button').forEach(b => (b.disabled = !st.length));
}
let krStift = null;
document.addEventListener('pointerdown', e => {
  const f = e.target.closest?.('#kr-malen'),
    st = krStriche();
  if (!f || !st || krStift || (e.pointerType === 'mouse' && e.button)) return;
  e.preventDefault();
  const pfad = document.createElementNS('http://www.w3.org/2000/svg', 'path'),
    r = f.getBoundingClientRect(),
    punkt = z => [Math.round(Math.min(300, Math.max(0, ((z.clientX - r.left) * 300) / r.width))), Math.round(Math.min(200, Math.max(0, ((z.clientY - r.top) * 200) / r.height)))];
  const p = punkt(e);
  f.append(pfad);
  krStift = { id: e.pointerId, p, pfad, punkt, st };
  pfad.setAttribute('d', krStrich(p));
  try {
    f.setPointerCapture(e.pointerId);
  } catch {}
});
document.addEventListener('pointermove', e => {
  if (!krStift || e.pointerId !== krStift.id) return;
  for (const z of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
    const [x, y] = krStift.punkt(z),
      n = krStift.p.length;
    if (Math.abs(krStift.p[n - 2] - x) + Math.abs(krStift.p[n - 1] - y) >= 2) krStift.p.push(x, y);
  }
  krStift.pfad.setAttribute('d', krStrich(krStift.p));
});
for (const art of ['pointerup', 'pointercancel'])
  document.addEventListener(art, e => {
    if (!krStift || e.pointerId !== krStift.id) return;
    krStift.st.push(krStift.p);
    krStift = null;
    krMalNeu();
    saveRound();
  });

/* ---- Was weißt du noch? ---- */
let krFrei = null;
function krErinnern(words, meta) {
  const pool = krWoerter('erinnern', words);
  if (pool.length < KR_MIN.erinnern) return toast('Übe zuerst ein paar Wörter dieser Auswahl.');
  krFrei = { pool, meta: meta || {}, von: { v: view, coll: view === 'vokabeln' && typeof wsBook !== 'undefined' ? wsBook.get() : null }, liste: [], fertig: false };
  session = null;
  document.body.classList.add('in-session');
  krFreiZeigen();
  window.scrollTo({ top: 0, behavior: 'instant' });
}
/* Großzügig: Tippfehler, Akzent oder Artikel daneben zählen als erinnert, die richtige Schreibung steht dabei. */
function krFinde(text) {
  const f = krFrei,
    ohne = f.pool.filter(w => !f.liste.some(e => e.w === w));
  const st = w => TheisGrading.compare(w, text, false, []).status;
  const kern = t => TheisGrading.norm(noAccent(String(t).replace(KR_ARTIKEL, '')));
  return ohne.find(w => st(w) === 'correct') || ohne.find(w => krGlatt(w) && kern(krKern(w)) === kern(text)) || ohne.find(w => st(w) === 'hint') || null;
}
function krFreiZeigen() {
  const f = krFrei,
    da = f.liste.filter(e => e.w);
  const kopf = `<h1 class="sr-only">${KR_INFO.erinnern[0]}</h1><div class="session-top"><button class="close-btn" data-kr="schliessen" aria-label="Beenden"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button><span class="session-count">${da.length === 1 ? '1 Wort' : da.length + ' Wörter'}</span></div>`;
  const chip = e => `<li class="${e.w ? '' : 'fremd'}"><b lang="${e.w?.language || 'it'}">${esc(e.w ? e.w.target : e.t)}</b><small>${e.w ? esc(promptDe(e.w)) : 'nicht in dieser Auswahl'}</small></li>`;
  $('main').innerHTML = `${kopf}<section class="session kr-frei"><p class="mix-kind"><b>${KR_INFO.erinnern[0]}</b><span>${KR_INFO.erinnern[1]}</span></p><div class="panel glass kr-frei-karte"><p class="kr-frei-wo">${esc(f.meta.label || 'Deine Wörter')}</p><form id="kr-frei-form" class="kr-frei-form"><label class="sr-only" for="kr-frei-feld">Ein italienisches Wort</label><input class="answer-input" id="kr-frei-feld" lang="it" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Nächstes Wort" enterkeyhint="enter"><button class="button primary" type="submit" aria-label="Wort hinzufügen"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></form>${typeof vbKeys === 'function' ? vbKeys() : ''}<ul class="kr-frei-liste" aria-live="polite">${[...f.liste].reverse().map(chip).join('')}</ul></div><div class="session-actions"><button class="button ${da.length ? 'primary' : 'secondary'} large" data-kr="fertig">Fertig</button></div></section>`;
  const feld = $('kr-frei-feld');
  if (typeof vbLastInput !== 'undefined') vbLastInput = feld;
  feld?.focus({ preventScroll: true });
}
function krFreiErgebnis() {
  const f = krFrei;
  if (f.fertig) return;
  f.fertig = true;
  const da = f.liste.filter(e => e.w).map(e => e.w),
    offen = shuffle(f.pool.filter(w => !da.includes(w)));
  da.forEach(w => addActivity(w, true, 'checked'));
  f.offen = offen.slice(0, 10);
  $('main').innerHTML = `<section class="round-result erg glass" style="border-radius:var(--r-xl, 28px)"><div class="eyebrow">Wortschatz · ${KR_INFO.erinnern[0]}</div><div class="erg-new" aria-hidden="true">${da.length}</div><h1>${da.length === 1 ? 'Ein Wort wusstest du noch' : da.length + ' Wörter wusstest du noch'}</h1>${f.offen.length ? `<div class="kr-offen"><h2>Diese gehören auch dazu</h2><ul>${f.offen.map(w => `<li><b lang="${w.language}">${esc(w.target)}</b><span>${esc(promptDe(w))}</span></li>`).join('')}</ul></div>` : ''}<div class="session-actions erg-acts">${f.offen.length ? `<button class="button primary large" data-kr="ueben">${f.offen.length === 1 ? 'Dieses Wort üben' : `Diese ${f.offen.length} kurz üben`}</button>` : ''}<button class="button quiet" data-kr="schliessen">Fertig</button></div></section>`;
  window.scrollTo({ top: 0, behavior: 'instant' });
}
function krFreiZu() {
  const f = krFrei;
  krFrei = null;
  document.body.classList.remove('in-session');
  if (f?.von.coll && typeof wsOpenUnit === 'function') return wsOpenUnit(f.von.coll);
  nav(f?.von.v && ['start', 'vokabeln', 'lernen', 'fortschritt'].includes(f.von.v) ? f.von.v : 'vokabeln');
}
document.addEventListener('submit', e => {
  if (e.target.id !== 'kr-frei-form') return;
  e.preventDefault();
  const t = $('kr-frei-feld').value.trim();
  if (!t || !krFrei) return;
  const key = TheisGrading.norm(t);
  if (!krFrei.liste.some(x => TheisGrading.norm(x.t) === key)) krFrei.liste.push({ t, w: krFinde(t) });
  krFreiZeigen();
});
document.addEventListener('click', e => {
  const p = e.target.closest?.('[data-kr-pick]');
  if (p && !p.disabled) return krPick(p.dataset.krPick);
  const a = e.target.closest?.('[data-kr]')?.dataset.kr;
  if (!a) return;
  if (a === 'hoeren') krSprich(0.9);
  if (a === 'langsam') krSprich(0.6);
  if (a === 'fertig' && krFrei) krFrei.liste.some(x => x.w) ? krFreiErgebnis() : krFreiZu();
  if (a === 'schliessen') krFreiZu();
  if (a === 'zurueck' || a === 'leeren') {
    a === 'leeren' ? krStriche()?.splice(0) : krStriche()?.pop();
    krMalNeu();
    saveRound();
  }
  if (a === 'ueben' && krFrei) {
    const { offen, meta } = krFrei;
    krFrei = null;
    start(offen, 'mix', { label: meta.label || 'Wortschatz', sub: meta.sub || '' });
  }
});
