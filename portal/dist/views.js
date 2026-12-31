'use strict';
/*
 * Ansichten des Portals: Startseite, Hörkatalog, Übungsseite und Wortschatzbibliothek.
 * Wird nach portal.js geladen und nutzt dessen Zustand (portalAudience, portalFilters, contentList ...).
 * Die Markup-Bausteine sind klein gehalten, damit Änderungen am Design nachvollziehbar bleiben.
 */

const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const MEDIA_LABELS = { video: 'Video', audio: 'Audio', speech: 'Stimme', film: 'Film', link: 'Weblink' };
const TRANSCRIPT_LABELS = {
  it: {
    auto: 'Trascrizione generata automaticamente',
    provider: 'Trascrizione del fornitore',
    own: 'Trascrizione propria',
    reviewed: 'Trascrizione verificata'
  },
  en: {
    auto: 'Automatically generated transcript',
    provider: 'Transcript from the provider',
    own: 'Our own transcript',
    reviewed: 'Verified transcript'
  },
  fr: {
    auto: 'Transcription générée automatiquement',
    provider: 'Transcription du fournisseur',
    own: 'Transcription propre',
    reviewed: 'Transcription vérifiée'
  },
  es: {
    auto: 'Transcripción generada automáticamente',
    provider: 'Transcripción del proveedor',
    own: 'Transcripción propia',
    reviewed: 'Transcripción verificada'
  }
};
let teacherKeyVisible = false;
const EMBED = new URLSearchParams(location.search).get('embed') === '1';
if (EMBED) document.documentElement.dataset.embed = '1';

const isTeacher = () => portalAudience === 'teach';
const mediaKind = x =>
  x.media.type === 'youtube' ? 'video' : x.media.type === 'audio' ? 'audio' : x.media.type === 'film' ? 'film' : x.media.type === 'link' ? 'link' : 'speech';
const levelClass = level => 'lvl-' + String(level || 'a1')[0].toLowerCase();
const levelPill = level => `<span class="lvl ${levelClass(level)}">${esc(level)}</span>`;
const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);

/* Interne Herkunfts- und Prüfhinweise gehören nicht in sichtbare Beschreibungen und Erklärungen. */
const INTERNAL_NOTE =
  /Gemini|Audioabgleich|am Audio prüfen|Abgleich mit der Aufnahme|Wiedergabe derzeit manuell|Grundlage: übermittelte Mitschrift|Rechte prüfen|übermittelt|Einbettbarkeit|incorporabilità|vor dem Einsatz|beleidigende Wörter/i;
function visibleText(text) {
  const original = String(text || '').trim();
  const kept = original
    .split(/(?<=[.!?;])\s+/)
    .filter(sentence => !INTERNAL_NOTE.test(sentence))
    .join(' ')
    .trim();
  return kept || (INTERNAL_NOTE.test(original) ? '' : original);
}

/* Herkunft des Transkripts: eigenes Metadatum, nie Teil des Transkripttexts. */
function transcriptSource(x) {
  if (!x.transcript) return '';
  if (x.transcriptOrigin) return x.transcriptOrigin;
  return x.media.type === 'youtube' ? 'auto' : x.media.type === 'speech' ? 'own' : '';
}
function transcriptLabel(x) {
  const source = transcriptSource(x);
  return (TRANSCRIPT_LABELS[x.language] || TRANSCRIPT_LABELS.en)[source] || '';
}

function lessonStatus(x) {
  const progress = portalProfile().listening[x.id];
  const answered = Object.values(progress?.answers || {}).filter(v => String(v).trim()).length;
  return {
    progress,
    answered,
    done: !!progress?.lastResult,
    percent: progress?.lastResult?.total
      ? Math.round((100 * progress.lastResult.correct) / progress.lastResult.total)
      : Math.round((100 * answered) / x.questions.length)
  };
}

/* ---------- Karten ---------- */

/* Runde 10 (IN-5): Prüfstand und Rechte getrennt benennen (nur Lehrkräfte). Je Satz ein eigenes Element (Übersetzung je Textknoten). */
function workingFlagsHTML(x) {
  const f = [];
  if (isUncheckedLesson(x)) f.push(x.kind === 'grammar' || !x.media ? '<span class="flag">Nicht fachlich geprüft</span>' : '<span class="flag">Nicht am Audio geprüft</span>');
  // Build 43 (L41-12): gleich sagen, was es für die Klasse heißt – Grund „Rechte offen“ steht auf der Übungsseite
  if (x.kind !== 'grammar' && listeningHiddenForLearners(x)) f.push('<span class="flag">nur für dich sichtbar</span>');
  else if (lessonRightsOpen(x)) f.push('<span class="flag">Rechte offen</span>');
  return f.join('') || '<span class="flag">Arbeitsfassung</span>';
}
function workingStatusHTML(x, gram) {
  const p = [];
  // Build 13 (R13-12): Lesetexte und Grammatik haben kein Audio – dort „fachlich geprüft“
  if (isUncheckedLesson(x)) p.push(gram || x.kind === 'grammar' || !x.media ? 'Aufgaben und Lösungen sind noch nicht fachlich geprüft. Lernende sehen dazu einen kurzen Hinweis.' : 'Aufgaben und Lösungen sind noch nicht am Audio geprüft. Lernende sehen dazu einen kurzen Hinweis.');
  if (lessonRightsOpen(x)) p.push('Nutzungsrechte noch nicht geklärt: vor „Für alle freigeben“ prüfen.');
  if (!p.length) p.push('Aufgaben, Transkript und Nutzungsrechte sind noch nicht abschließend geprüft.');
  if (!gram && !x.transcript && !x.series && x.transcriptPublic !== false && !['youtube', 'film', 'link'].includes(x.media?.type)) p.push('Das Transkript fehlt noch.');
  return p.map(t => `<span>${t}</span>`).join(' ');
}

function lessonCard(x) {
  const st = lessonStatus(x);
  const teacher = isTeacher();
  const working = teacher && isWorkingLesson(x);
  const action = teacher
    ? 'Material ansehen'
    : st.done
      ? 'Erneut üben'
      : st.answered
        ? 'Weiterlernen'
        : 'Üben';
  const state = teacher
    ? plural(x.questions.length, 'Aufgabe', 'Aufgaben') + ' mit Lösungen'
    : st.done
      ? st.progress.lastResult.total ? `${st.progress.lastResult.correct} von ${st.progress.lastResult.total} erkannt` : 'Geschrieben'
      : st.answered
        ? `${st.answered} von ${x.questions.length} beantwortet`
        : 'Noch nicht bearbeitet';
  // Build 62: Lernende sehen Hörübungen als ruhige Zeilen (alle auf einen Blick), Lehrkräfte weiter als Karten mit Material
  return `<article class="lcard${teacher ? '' : ' is-zeile'}">
    <button class="lcard-media" data-lesson="${esc(x.id)}" data-cover tabindex="-1" aria-hidden="true">
      ${lessonCoverHTML(x)}
      <span class="lcard-chips">${einSprache() ? '' : `<span class="chip-solid">${esc(portalLang(x.language))}</span>`}${levelPill(x.level)}</span>
      <span class="lcard-kind">${MEDIA_LABELS[mediaKind(x)]}</span>
      ${x.media?.type === 'link' ? '<span class="lcard-play is-extern" aria-hidden="true">↗</span>' : '<span class="lcard-play" aria-hidden="true"></span>'}
    </button>
    <div class="lcard-body">
      <div class="lcard-meta">${teacher ? '' : levelPill(x.level)}<span>${plural(x.questions.length, 'Aufgabe', 'Aufgaben')}</span>${!teacher && x.media?.type === 'link' ? '<span class="sr-only">Weblink</span>' : ''}${working ? workingFlagsHTML(x) : !teacher && isUncheckedLesson(x) ? `<span class="flag flag-unchecked">${x.kind === 'grammar' ? 'Noch nicht fachlich geprüft' : 'Noch nicht am Audio geprüft'}</span>` : ''}</div>
      <h3 ${!teacher || hasPhotoCover(x) ? '' : 'class="sr-only"'} lang="${esc(x.language)}"><button data-lesson="${esc(x.id)}">${esc(x.title)}</button></h3>
      ${teacher ? `<p>${esc(visibleText(x.description))}</p>` : '' /* Build 37 (D36-12): Lernende – Karte mit wenig Text, die Beschreibung steht in der Übung */}
      ${teacher || !(st.done || st.answered) ? '' : `<div class="lcard-progress" aria-hidden="true"><i style="width:${st.percent}%"></i></div>`}
      ${teacher || st.done || st.answered ? `<div class="lcard-state">${esc(state)}</div>` : ''}
      <div class="lcard-foot">
        <button class="button primary" data-lesson="${esc(x.id)}">${action}</button>
        ${teacher ? `<button class="button secondary" data-teaching="${esc(x.id)}">Arbeitsblatt</button>` : ''}
        ${favoriteButton('listening', x.id)}
      </div>
    </div>
  </article>`;
}

function setCard(x, kind) {
  const seen = x.entries.filter(w => records[x.id + '-' + w.id]).length;
  return `<article class="set-card">
    <div class="eyebrow">${esc(portalLang(x.language))} · ${esc(x.level)}${kind === 'activity' && !(x.catalog && x.catalog.origin === 'textbook') ? ' · aus einer Hörübung' : ''}</div>
    <h3>${esc(x.title.replace(/^Wortschatz · /, ''))}</h3>
    <p>${plural(x.entries.length, 'Eintrag', 'Einträge')}</p>
    <div class="lcard-progress" role="progressbar" aria-label="Geübte Einträge" aria-valuemin="0" aria-valuemax="${x.entries.length}" aria-valuenow="${seen}"><i style="width:${Math.round((100 * seen) / x.entries.length)}%"></i></div>
    <div class="lcard-state">${seen} von ${x.entries.length} schon geübt</div>
    <div class="lcard-foot"><button class="button primary" data-vocab-set="${esc(x.id)}">Üben</button>${favoriteButton('vocabulary', x.id)}</div>
  </article>`;
}
const vocabCard = x => setCard(x, 'package');

function baseVocabCard() {
  const seen = WORDS.filter(w => records[w.id]).length;
  return `<article class="set-card">
    <div class="eyebrow">1. Lernjahr</div>
    <h3>Primo anno</h3>
    <p>Primi passi und La città · ${WORDS.length} Wörter</p>
    <div class="lcard-progress" role="progressbar" aria-label="Geübte Einträge" aria-valuemin="0" aria-valuemax="${WORDS.length}" aria-valuenow="${seen}"><i style="width:${Math.round((100 * seen) / WORDS.length)}%"></i></div>
    <div class="lcard-state">${seen} von ${WORDS.length} schon geübt</div>
    <div class="lcard-foot"><button class="button primary" data-nav="lernen">Üben</button>${favoriteButton('vocabulary', 'ecco-piu-1')}</div>
  </article>`;
}

function sectionHead(eyebrow, title, linkNav, linkText) {
  return `<div class="sec-head"><div>${eyebrow ? `<div class="eyebrow">${eyebrow}</div>` : ''}<h2>${title}</h2></div>${linkNav ? `<button class="quiet" data-nav="${linkNav}">${linkText}</button>` : ''}</div>`;
}

/* ---------- Startseite ---------- */

function dueWordCount() {
  // ohne die alten Doppel der Grundliste (features.js lernWoerter, Build 8)
  return (typeof lernWoerter === 'function' ? lernWoerter() : allTrainingWords()).filter(w => records[w.id]?.due <= nowDate()).length;
}

/* Build 24 (S23-02, S23-07): Hörübungen passend zur Klasse zuerst – Kl. 8/9 A1/A2, Kl. 10/11 B1, Kl. 12/13 B2; der Rest nach
   Abstand zum Zielniveau darunter. Ohne gewählte Klasse (oder für Lehrkräfte) bleibt es bei der Niveaufolge. */
function hoerZielRang(x) {
  const lj = !isTeacher() && typeof klassenLernjahr === 'function' ? klassenLernjahr() : 0;
  const i = LEVELS.indexOf(x.level);
  if (!lj || x.language !== 'it' || i < 0) return i;
  const ziel = lj <= 2 ? ['A1', 'A2'] : lj <= 4 ? ['B1'] : ['B2'];
  const j = ziel.indexOf(x.level);
  if (j >= 0) return lj === 2 ? 1 - j : j; // Kl. 9: A2 vor A1
  const z = LEVELS.indexOf(ziel[0]);
  return 10 + Math.abs(i - z) * 2 + (i < z ? 0 : 1);
}
function nextLessons(list, limit) {
  const rank = x => (lessonStatus(x).done ? 1 : 0) * 100 + hoerZielRang(x);
  return [...list].sort((a, b) => rank(a) - rank(b)).slice(0, limit);
}

function stepCard({ kicker, title, text, action, media, progress }) {
  return `<article class="step-card">
    ${media ? `<div class="step-media" data-cover>${media}</div>` : ''}
    <div class="step-body">
      <div class="eyebrow">${kicker}</div>
      <h3>${title}</h3>
      <p>${text}</p>
      ${progress === undefined ? '' : `<div class="lcard-progress" aria-hidden="true"><i style="width:${progress}%"></i></div>`}
      ${action}
    </div>
  </article>`;
}

/* Nächste Grammatikübungen: Themen des gewählten Lernjahrs mit offenen Übungen, einfach zuerst.
   Build 10 (R10-18): Themen, in denen schon 3 Übungen gemacht sind, rücken nach hinten (das nächste Thema kommt dran);
   die ersten offenen Themen wechseln sich täglich vorne ab, damit nicht drei Wochen dieselbe Karte oben steht. */
const EXTRA_LP = /^Extra · Lehrplanthemen/;
function nextGrammar(limit = 3) {
  if (typeof grTopics !== 'function' || lernSprache() !== 'it') return [];
  const band = typeof GR_STATE !== 'undefined' ? GR_STATE.band || 1 : 1;
  const order = { leicht: 0, mittel: 1, schwer: 2 };
  const L = portalProfile().listening || {};
  const fresh = [],
    later = [];
  let kernFertig = false;
  // Build 14: bei grundlegendem Niveau (gA) kein eA-Stoff (D14-06); Kern-Übungen zuerst, in ihrer Folge (D14-16)
  const ohneEA = typeof grSkipEA === 'function' && grSkipEA();
  for (const t of grTopics().filter(t => grYear(t.band) === band && !(ohneEA && grTopicEA(t)))) {
    const kern = typeof grKern === 'function' ? grKern(t) : [];
    const open = t.items
      .filter(x => !lessonStatus(x).done && !(ohneEA && grEA(x)))
      .sort((a, b) => (kern.includes(a) ? 0 : 1) - (kern.includes(b) ? 0 : 1) || (kern.includes(a) ? kern.indexOf(a) - kern.indexOf(b) : order[a.grammar.difficulty] - order[b.grammar.difficulty]));
    if (kern.length && kern.every(x => lessonStatus(x).done)) kernFertig = true;
    if (!open.length) continue;
    const tried = t.items.filter(x => L[x.id]?.lastResult?.total || lessonStatus(x).done).length;
    // Build 15 (L15-04): ein Thema rückt erst nach hinten, wenn sein Kern geschafft ist (vorher blieb der Kern halb liegen)
    const kernOffen = kern.some(x => !lessonStatus(x).done && !(ohneEA && grEA(x)));
    (tried >= 3 && !kernOffen ? later : fresh).push(open[0]);
  }
  const day = Math.floor(Date.parse(nowDate()) / 864e5);
  // Build 24 (S23-04): Die Lehrplanthemen („Extra · Lehrplanthemen“, Feste, Geografia …) stehen am Ende der Liste und kamen
  // so nie dran. Wer in diesem Lernjahr schon den Kern eines Themas geschafft hat, bekommt jeden dritten Tag eines davon vorne.
  const extraI = fresh.findIndex(x => EXTRA_LP.test(grTopics().find(t => t.items.includes(x))?.unit || ''));
  if (extraI > 0 && day % 3 === 0 && kernFertig) fresh.unshift(...fresh.splice(extraI, 1));
  const front = fresh.slice(0, Math.min(3, fresh.length));
  const turn = front.length ? day % front.length : 0;
  return [...front.slice(turn), ...front.slice(0, turn), ...fresh.slice(front.length), ...later].slice(0, limit);
}
/* Build 15 (L15-04): nächster offener Kern-Schritt des zuletzt geübten Themas im eigenen Lernjahr („-are: 4 von 5“). */
function naechsterKernSchritt(p) {
  if (typeof grTopics !== 'function' || typeof grKern !== 'function' || lernSprache() !== 'it') return null;
  const band = typeof GR_STATE !== 'undefined' ? GR_STATE.band || 1 : 1;
  const ohneEA = typeof grSkipEA === 'function' && grSkipEA();
  const topics = grTopics().filter(t => grYear(t.band) === grYear(band) && !(ohneEA && grTopicEA(t)) && !/(?:^|-)(sprachmittlung|scrittura|leseverstehen|kolloquium|formen)$/.test(t.id));
  const seen = new Set();
  for (const h of p.history || []) {
    if (h.id === 'gr-gemischt' || seen.has(h.id)) continue;
    seen.add(h.id);
    const t = topics.find(z => z.items.some(x => x.id === h.id));
    if (!t) continue;
    const next = grKern(t).find(x => !lessonStatus(x).done && !(ohneEA && grEA(x)));
    if (next) return next;
  }
  return null;
}
/* Wiederholung (LP-8, verteiltes Üben): ein Grammatikthema, das vor 7–28 Tagen zuletzt geübt wurde, bevorzugt mit
   dem schwächsten Ergebnis. Geöffnet wird eine noch nicht gelöste Übung des Themas, sonst die schwächste. */
function reviewGrammar() {
  if (typeof grTopics !== 'function' || lernSprache() !== 'it') return null;
  const L = portalProfile().listening || {};
  const now = Date.now();
  let best = null;
  const ohneEA = typeof grSkipEA === 'function' && grSkipEA();
  for (const t of grTopics()) {
    if (ohneEA && grTopicEA(t)) continue; // Build 14 (D14-06)
    const done = t.items.filter(x => L[x.id]?.lastResult?.total);
    if (!done.length) continue;
    const last = Math.max(...done.map(x => Date.parse(L[x.id].lastResult.at) || 0));
    const age = (now - last) / 864e5;
    if (age < 7 || age > 28) continue;
    const pc = done.reduce((n, x) => n + L[x.id].lastResult.correct / L[x.id].lastResult.total, 0) / done.length;
    if (!best || pc < best.pc) best = { t, pc, done };
  }
  if (!best) return null;
  // Build 15 (L15-04): zuerst der nächste offene Kern-Schritt des Themas – sonst stünde dasselbe Thema auf der Startseite
  // zweimal (Hauptkarte „Wiederholen“ und „Als Nächstes · Kern 3 von 5“) mit verschiedenen Übungen.
  const offen = x => !L[x.id]?.lastResult && !(ohneEA && grEA(x));
  const open = (typeof grKern === 'function' ? grKern(best.t).find(offen) : null) || best.t.items.find(offen);
  const weakest = [...best.done].sort((a, b) => L[a.id].lastResult.correct / L[a.id].lastResult.total - L[b.id].lastResult.correct / L[b.id].lastResult.total)[0];
  return open || weakest;
}
/* Suchfeld der Startseite: öffnet die Suche (suche.js) mit Tastatur. */
const searchField = label => `<button type="button" class="su-field" data-su-open>${icon('suche')}<span>${label}</span></button>`;
/* Kachel für einen Lernbereich */
const areaTile = (nav, title, text, extra = '') => `<button class="area" data-nav="${nav}">${icon(nav === 'wuerfeln' ? 'wuerfeln' : nav)}<span><b>${title}</b><small>${text}</small></span>${extra}</button>`;
function areaTiles(teacher) {
  const lang = lernSprache();
  const it = lang === 'it';
  const listen = contentList('listening').filter(x => x.language === lang).length;
  const topics = it && typeof grMerged === 'function' ? grMerged(grTopics()).length : 0; // Klasse 12/13: gleichnamige Themen einmal
  const due = dueWordCount();
  return `<div class="areas">
    ${it ? areaTile('grammatik', 'Grammatik', `${topics} Themen mit Merkkasten`) : ''}
    ${it ? areaTile('vokabeln', 'Wortschatz', teacher ? 'Wortlisten nach Lernjahr, zum Üben und Drucken' : due ? (typeof HEUTE_MAX !== 'undefined' && due > HEUTE_MAX ? 'Für heute: ' + Math.min(20, config.count || 10) + ' Wörter' : plural(due, 'Wort wartet', 'Wörter warten') + ' auf dich') : 'Karten, Schreiben, Zuordnen') : ''}
    ${areaTile('hoeren', 'Hörverstehen', listen ? plural(listen, 'Übung', 'Übungen') + ' mit Video und Audio' : 'In dieser Sprache noch im Aufbau')}
    ${it ? areaTile('verben', 'Verben', 'Alle Zeiten, nach Lernjahr') : ''}
    ${it ? areaTile('wuerfeln', 'Neu würfeln', 'Artikel, Plural, Endungen') : ''}
    ${it ? areaTile('zahlen', 'Zahlen, Uhrzeit, Datum', 'Hören, lesen, schreiben') : ''}
  </div>${it ? '' : `<p class="small muted">Grammatik, Wortschatz und Verben gibt es zurzeit für Italienisch.</p>`}`;
}
/* ---------- „Weitermachen“ auf der Startseite (Lernende) ----------
   Eine Karte für die zuletzt benutzte Aktivität: offene Wortschatz-Runde (sessionStorage daje-runde-v1, hat Vorrang),
   sonst das Neueste aus Grammatik/Hörübung (Verlauf im Lernprofil) und Wortschatz/Verben/Zahlen (daje-weiter-v1,
   je Lernprofil: nur Auswahl und Übungsart, keine Bewertungen). */
const WEITER_KEY = 'daje-weiter-v1';
const WEITER_MODES = { cards: 'Karten', write: 'Schreiben', match: 'Zuordnen', definition: 'Erklärungen', photo: 'Bilder', mix: 'Gemischt', satz: 'Im Satz', buchstaben: 'Buchstaben verschwinden', hoeren: 'Hören und schreiben', zeichnen: 'Zeichnen', abfragen: 'Frag mich ab' };
function weiterAlle() {
  try {
    const x = JSON.parse(localStorage.getItem(WEITER_KEY) || '{}');
    return x && typeof x === 'object' && !Array.isArray(x) ? x : {};
  } catch {
    return {};
  }
}
function weiterMerken(x) {
  try {
    const all = weiterAlle();
    all[activeProfile().id] = { ...x, at: Date.now() };
    localStorage.setItem(WEITER_KEY, JSON.stringify(all));
  } catch {}
}
function weiterLetzte() {
  const x = weiterAlle()[activeProfile().id];
  return x && typeof x.k === 'string' && Number.isFinite(x.at) ? x : null;
}
function weiterOffeneRunde() {
  try {
    const r = JSON.parse(sessionStorage.getItem('daje-runde-v1') || 'null');
    return r && Array.isArray(r.w) && r.w.length && r.i < r.w.length ? r : null;
  } catch {
    return null;
  }
}
/* Die eine Karte: { kind, title, sub, media, pct, attr, button } oder null.
   Build 10 (R10-03/R10-06/R10-07): „Weitermachen“ nur, wenn wirklich etwas offen ist – eine offene Runde, eine heute
   angefangene „Ganze Lektion abfragen“, sonst nur Einträge von heute. Abgeschlossene „Für heute“-Runden erzeugen keine
   Weitermachen-Karte; an späteren Tagen gilt wieder „Für heute“ (heuteKarte). Eine angefangene Grammatikübung ist
   nur am selben und am nächsten Tag die Hauptkarte, danach steht sie unter „Als Nächstes in der Grammatik“. */
const weiterHeute = at => Number.isFinite(at) && dateKey(new Date(at)) === nowDate();
function weiterKarte(p, lang) {
  if (lang !== 'it') return weiterLektion(p, lang);
  const r = weiterOffeneRunde();
  if (r) {
    const me = r.me || {};
    return { kind: 'Wortschatz · ' + (WEITER_MODES[r.m] || 'Runde'), title: me.label || 'Wortschatz-Runde', sub: [me.sub, `Karte ${r.i + 1} von ${r.w.length}`].filter(Boolean).join(' · '), media: (me.sub || '').split(' · ')[0] || 'Wortschatz', pct: Math.round((100 * r.i) / r.w.length), attr: 'data-weiter="runde"', button: 'Runde fortsetzen' };
  }
  const g = typeof ganzHeute === 'function' ? ganzHeute() : null;
  if (g) return { kind: 'Wortschatz · Ganze Lektion abfragen', title: g.label || 'Ganze Lektion abfragen', sub: `${g.right} / ${g.total} Wörter einmal richtig geschrieben`, media: 'Wortschatz', pct: g.total ? Math.round((100 * g.right) / g.total) : 0, attr: 'data-weiter="ganz"', button: 'Weiter in der Lektion' };
  const lesson = weiterLektion(p, lang, true);
  const w = weiterLetzte();
  const wOk = w && weiterHeute(w.at) && !(w.k === 'ws' && (!w.src || w.src.rec || w.src.ganz));
  if (!wOk || (lesson && lesson.at >= w.at)) return lesson;
  if (w.k === 'ws') return { kind: 'Wortschatz · ' + (WEITER_MODES[w.mode] || 'Runde'), title: w.label || 'Wortschatz', sub: [w.sub, w.dir === 'it-de' ? 'Italienisch → Deutsch' : ''].filter(Boolean).join(' · '), media: (w.sub || '').split(' · ')[0] || 'Wortschatz', attr: 'data-weiter="ws"', button: 'Weitermachen' };
  if (w.k === 'verben' && typeof VB_MODES !== 'undefined') {
    const m = VB_MODES.find(z => z[0] === w.mode) || VB_MODES[0];
    return { kind: 'Verben', title: m[1], sub: `${w.band || 1}. Lernjahr · Klasse ${(w.band || 1) + 7} · ${m[2]}`, media: 'Verben', attr: 'data-weiter="verben"', button: 'Weitermachen' };
  }
  if (w.k === 'zahlen' && typeof NU_MODES !== 'undefined') {
    const m = NU_MODES.find(z => z[0] === w.mode) || NU_MODES[0];
    const lv = (typeof NU_LEVELS !== 'undefined' && NU_LEVELS.find(z => z[0] === w.level)) || ['', ''];
    return { kind: 'Zahlen, Uhrzeit, Datum', title: m[1], sub: [m[2], lv[1]].filter(Boolean).join(' · '), media: 'Zahlen', attr: 'data-weiter="zahlen"', button: 'Weitermachen' };
  }
  return lesson;
}
/* Grammatik oder Hörübung: die zuletzt geöffnete, solange sie nicht fertig ist. frisch: nur von heute oder gestern (R10-07). */
function weiterLektion(p, lang, frisch) {
  for (const h of p.history) {
    // Build 15 (L15-03): „Gemischt wiederholen“ ist eine Tagesrunde, kein Weitermachen (am nächsten Tag gibt es sie nicht mehr)
    if (h.id === 'gr-gemischt') continue;
    const x = findTask(h.id);
    if (!x || x.language !== lang) continue;
    const st = lessonStatus(x);
    if (st.done) continue;
    const at = Date.parse(h.at) || 0;
    if (frisch && dateKey(new Date(at)) < afterDays(-1)) return null;
    // Übungstitel gleich dem Thema: nur „Thema · Stufe“ (R10-07)
    const same = x.kind === 'grammar' && String(x.title).trim() === String(x.grammar.topicTitle || '').trim();
    return {
      at,
      kind: x.kind === 'grammar' ? 'Grammatik' : 'Hörverstehen',
      title: x.title,
      sub: x.kind === 'grammar' ? (same ? [GRAMMAR_LEVELS[x.grammar.difficulty]] : [x.grammar.topicTitle, GRAMMAR_LEVELS[x.grammar.difficulty]]).filter(Boolean).join(' · ') : `${x.level} · ${plural(x.questions.length, 'Aufgabe', 'Aufgaben')}`,
      task: x,
      pct: st.percent || 0,
      attr: `data-lesson="${esc(x.id)}"`,
      button: 'Weitermachen'
    };
  }
  return null;
}
/* Angefangene Grammatikübung, die nicht mehr Hauptkarte ist (älter als gestern): als erste Karte unter „Als Nächstes“. */
function weiterAngefangen(p, lang) {
  const x = weiterLektion(p, lang);
  return x && x.task && x.task.kind === 'grammar' && !weiterLektion(p, lang, true) ? x.task : null;
}
/* Eine ruhige Karte mit genau einer Hauptaktion: Symbol des Bereichs, was es ist, wo du stehst, „Weitermachen“. */
const WEITER_ICONS = { Grammatik: 'grammatik', Hörverstehen: 'hoeren', Verben: 'verben', 'Zahlen, Uhrzeit, Datum': 'zahlen' };
function weiterHTML(c) {
  if (!c) return '';
  const ico = WEITER_ICONS[c.kind] || (/^Wortschatz/.test(c.kind) ? 'vokabeln' : 'start');
  const lang = c.task && c.task.kind === 'grammar' && !c.subDe ? ` lang="${c.task.language}"` : '';
  return `<article class="resume resume-b7">
      <span class="resume-ico" aria-hidden="true">${icon(ico)}</span>
      <div class="resume-body">
        <div class="eyebrow">${c.eyebrow ? esc(c.eyebrow) : 'Weitermachen · ' + esc(c.kind)}</div>
        <h2${c.task ? ` lang="${c.task.language}"` : ''}>${esc(c.title)}</h2>
        <p${lang}>${esc(c.sub)}</p>
        ${c.pct ? `<div class="lcard-progress" aria-hidden="true"><i style="width:${c.pct}%"></i></div>` : ''}
      </div>
      <button class="button primary large" ${c.attr}>${esc(c.button)}</button>
    </article>`;
}
/* Klick auf „Weitermachen“: Runde fortsetzen bzw. dieselbe Auswahl in derselben Übungsart neu starten. */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-weiter]');
  if (!b) return;
  const k = b.dataset.weiter;
  if (k === 'runde') {
    if (typeof restoreRound === 'function' && restoreRound()) {
      view = 'lernen';
      markPortalNav('vokabeln');
      return window.scrollTo({ top: 0, behavior: 'instant' });
    }
    toast('Diese Runde ist nicht mehr verfügbar.');
    return render();
  }
  // Hauptkarte „Für heute üben“ / „Erste Runde starten“ (Build 9, S9-03): gemischte Runde der Empfehlung
  if ((k === 'heute' || k === 'heute-extra') && typeof startRecommended === 'function') {
    config.language = 'it';
    startRecommended(k === 'heute-extra');
    view = 'lernen';
    markPortalNav('vokabeln');
    return window.scrollTo({ top: 0, behavior: 'instant' });
  }
  // „Ganze Lektion abfragen“ von heute: nächste Runde mit dem gespeicherten Stand (R10-03/R10-12)
  if (k === 'ganz') {
    if (typeof ganzWeiter === 'function' && ganzWeiter()) return window.scrollTo({ top: 0, behavior: 'instant' });
    return render();
  }
  const w = weiterLetzte();
  if (!w) return render();
  if (k === 'verben') {
    if ([1, 2, 3].includes(w.band)) VB_STATE.band = w.band;
    if (VB_MODES.some(m => m[0] === w.mode)) VB_STATE.mode = w.mode;
    VB_STATE.quiz = null;
    return nav('verben');
  }
  if (k === 'zahlen') {
    if (NU_MODES.some(m => m[0] === w.mode)) NU_STATE.mode = w.mode;
    if (NU_LEVELS.some(m => m[0] === w.level)) NU_STATE.level = w.level;
    NU_STATE.quiz = null;
    return nav('zahlen');
  }
  if (k !== 'ws' || !w.src) return;
  if (w.src.rec) return startRecommended();
  if (w.src.ganz && typeof ganzWeiter === 'function' && ganzWeiter()) return;
  let words = [];
  if (Array.isArray(w.src.secs) && typeof wsWordsFor === 'function') words = wsWordsFor(w.src.secs, w.src.opt);
  else if (Array.isArray(w.src.ids)) {
    const byId = new Map(allTrainingWords().map(z => [z.id, z]));
    words = w.src.ids.map(id => byId.get(id)).filter(Boolean);
  }
  if (w.mode === 'definition') words = words.filter(z => z.def);
  if (!words.length) {
    toast('Diese Wörter sind hier nicht mehr verfügbar. Wähle im Wortschatz eine neue Lektion.');
    return nav('vokabeln');
  }
  config.language = 'it';
  if (w.dir === 'de-it' || w.dir === 'it-de') config.direction = w.dir;
  config.mode = WEITER_MODES[w.mode] ? w.mode : 'cards';
  start(words, config.mode, { label: w.label, sub: w.sub, src: w.src });
  view = 'lernen';
  markPortalNav('vokabeln');
});
/* Erster Besuch: „In welcher Klasse bist du?“ stellt Grammatik, Verben und Neu würfeln auf das passende Lernjahr
   (Klasse 8 = 1. Lernjahr … 12/13 = 5./6. Lernjahr). Verschwindet nach der Wahl oder sobald geübt wurde. */
const JG_KEY = 'daje-jahrgang-v1';
const jgGewaehlt = () => {
  try {
    return !!localStorage.getItem(JG_KEY);
  } catch {
    return true;
  }
};
const jgWahlHTML = () => `<section class="jg-wahl glass" aria-labelledby="jg-h"><div><h2 id="jg-h">In welcher Klasse bist du?</h2><p class="small muted">Dann passen Grammatik und Verben zu deinem Lernjahr. Ändern kannst du das jederzeit.</p></div><div class="chip-row" role="group" aria-label="Klasse">${[8, 9, 10, 11, 12, 13].map(k => `<button type="button" class="chip" data-jahrgang="${k}">Klasse ${k}</button>`).join('')}</div><button type="button" class="quiet jg-lehr" data-audience="teach">Ich bin Lehrkraft</button></section>`;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-jahrgang]');
  if (!b) return;
  const k = Number(b.dataset.jahrgang);
  const band = Math.min(5, Math.max(1, k - 7));
  try {
    localStorage.setItem(JG_KEY, JSON.stringify({ klasse: k }));
  } catch {}
  if (typeof GR_STATE !== 'undefined') (GR_STATE.band = band), grSave();
  if (typeof VB_STATE !== 'undefined') (VB_STATE.band = Math.min(3, band)), vbSave();
  if (typeof WF !== 'undefined') (WF.band = Math.min(3, band)), wfSave();
  render();
  toast(`Klasse ${k} ist eingestellt.`);
});
/* Build 14 (D14-06): Klasse 12/13 einmal fragen: grundlegendes oder erhöhtes Niveau? Ändern unter Einstellungen → Üben. */
const niveauWahlHTML = () =>
  `<section class="jg-wahl niveau-wahl glass" aria-labelledby="nv-h"><div><h2 id="nv-h">Grundlegendes oder erhöhtes Niveau?</h2><p class="small muted">Wähle dein Niveau. Ändern kannst du es in den Einstellungen.</p></div><div class="jg-knoepfe"><button class="button secondary" data-niveau="gA">grundlegend (gA)</button><button class="button secondary" data-niveau="eA">erhöht (eA)</button><button class="quiet" data-niveau="?">Weiß ich noch nicht</button></div></section>`;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-niveau]');
  if (!b || typeof setAbiNiveau !== 'function') return;
  setAbiNiveau(b.dataset.niveau);
  if (b.closest('#look-dialog')) return; // Einstellungen bauen sich selbst neu auf
  render();
  if (b.dataset.niveau !== '?') toast(b.dataset.niveau === 'gA' ? 'Grundlegendes Niveau ist eingestellt.' : 'Erhöhtes Niveau ist eingestellt.');
});
/* Build 13 (R13-11): Ab Klasse 10 eine ruhige Karte „Abitur-Training“ mit Sprachmittlung und Leseverstehen des eigenen
   Lernjahrs (echte Texte). Keine Hauptaktion: die bleibt „Weitermachen“ bzw. „Für heute“. */
/* Build 16 (F16-01/F16-15): dazu Schreiben (Teil B: Zusammenfassung, Analyse, Kommentar/kreativer Text) und Kolloquium
   (Kurzreferat vorbereiten). Die Karte sagt ehrlich, was es gibt; Hörverstehen im Abiturformat fehlt noch. */
const ABI_THEMA = /(?:^|-)(sprachmittlung|scrittura|leseverstehen|kolloquium)$/;
const ABI_TEILE = { sprachmittlung: 'Sprachmittlung', scrittura: 'Schreiben (Teil B)', leseverstehen: 'Leseverstehen', kolloquium: 'Kolloquium' };
const abiTeil = id => (ABI_THEMA.exec(id || '') || [])[1] || '';
const abiRang = id => Object.keys(ABI_TEILE).indexOf(abiTeil(id));
// Build 24 (S23-13): „Schreiben (Teil B)“ nur, wo es Teil B ist (Kl. 12/13); in Kl. 11 heißt die Karte „Scrivere per uno scopo“
const abiName = id => (abiTeil(id) === 'scrittura' && !/^it1[23]-/.test(id) ? 'Schreiben' : ABI_TEILE[abiTeil(id)]);
// „Hörverstehen“ auf der Abitur-Karte: Hörliste auf B2 gefiltert (Italienisch)
document.addEventListener('click', e => {
  if (!e.target.closest?.('[data-abi-hoeren]')) return;
  portalFilters = { ...portalFilters, language: 'it', level: 'B2', media: 'all', series: '', query: '' };
  nav('hoeren');
});
function abiturKarteHTML(lang) {
  if (lang !== 'it' || typeof grTopics !== 'function' || typeof klassenLernjahr !== 'function') return '';
  const lj = klassenLernjahr();
  if (lj < 3) return '';
  const ts = grTopics()
    .filter(t => t.band === lj && ABI_THEMA.test(t.id) && t.items.length)
    .sort((a, b) => abiRang(a.id) - abiRang(b.id));
  if (!ts.length) return '';
  const done = items => items.filter(x => lessonStatus(x).done).length;
  const teile = ts.map(t => abiName(t.id));
  const liste = teile.length > 1 ? teile.slice(0, -1).join(', ') + ' und ' + teile[teile.length - 1] : teile[0];
  // Build 24 (S23-07): Hörverstehen auf B2 gibt es inzwischen als Weblink-Pakete – ehrlich nennen (Zahl, Weblink, Prüfstand)
  // statt „noch im Aufbau“; ohne solche Pakete bleibt der alte Satz.
  const hoer = lj >= 5 ? contentList('listening').filter(x => x.language === 'it' && x.level === 'B2') : [];
  const hoerUngeprueft = hoer.length && hoer.every(isUncheckedLesson);
  const hoerLink = hoer.length && hoer.every(x => x.media?.type === 'link');
  const text =
    lj >= 5
      ? hoer.length
        ? `<span>${liste} mit echten Texten und Quellenangabe.</span> <span>Hörverstehen: ${plural(hoer.length, 'Hörtext', 'Hörtexte')}${hoerLink ? ' als Weblink' : ''}${hoerUngeprueft ? ' (noch nicht am Audio geprüft)' : ''}.</span>`
        : `${liste} mit echten Texten und Quellenangabe. Hörverstehen im Abiturformat ist noch im Aufbau.`
      : 'Echte Texte mit Quellenangabe, Aufträge im Prüfungsformat.';
  const hoerWeg = hoer.length
    ? `<button type="button" class="abi-weg" data-abi-hoeren><b>Hörverstehen</b><small>${hoer.filter(x => lessonStatus(x).done).length} von ${plural(hoer.length, 'Übung', 'Übungen')}${hoerLink ? ' · Weblink' : ''}</small></button>`
    : '';
  return `<section class="abi-karte glass" aria-labelledby="abi-h"><div class="abi-kopf"><div class="eyebrow">Klasse ${lj + 7}</div><h2 id="abi-h">Abitur-Training</h2><p class="small muted">${text}</p></div><div class="abi-wege">${ts
    .map(t => `<button type="button" class="abi-weg" data-gr-topic="${esc(t.id)}"><b>${abiName(t.id).replace(' B)', '\u00a0B)')}</b><small>${done(t.items)} von ${plural(t.items.length, 'Übung', 'Übungen')}</small></button>`)
    .join('')}${hoerWeg}</div></section>`;
}
/* Startseite Lernende (Build 7): oben Begrüßung mit Tagesziel-Ring (Zahl nur dort), darunter genau eine Hauptaktion
   (Weitermachen, beim ersten Besuch die Klassenwahl), dann Suche, Bereiche, Vorschläge. Wenig Text, keine Doppelungen. */
function learnerHome(list, p) {
  const lang = lernSprache();
  const inLang = list.filter(x => x.language === lang);
  // Eine „Weitermachen“-Karte: offene Wortschatz-Runde, sonst das zuletzt Benutzte (siehe weiterKarte)
  const resume = weiterKarte(p, lang);
  const recent = resume && resume.task;
  const due = dueWordCount();
  const day = activeProfile().history[nowDate()];
  const goal = activeProfile().goal || 10;
  const doneToday = day?.ids.length || 0;
  const percent = Math.min(100, Math.round((100 * doneToday) / goal));
  const fresh = !p.history.length && !Object.keys(records).length;
  // Zwei Vorschläge: das nächste neue Thema und – wenn fällig – eine Wiederholung eines früheren Themas
  const review = reviewGrammar();
  // Build 9 (S9-03, S9-21): ohne „Weitermachen“ immer genau eine Hauptaktion – fällige Wörter, sonst eine fällige
  // Grammatik-Wiederholung (mit Grund), sonst die erste/nächste Wortschatz-Runde der empfohlenen Lektion.
  const main = !resume && lang === 'it' && !(fresh && !jgGewaehlt()) && typeof heuteKarte === 'function' ? heuteKarte(due, review) : null;
  const reviewUp = review && review !== recent && !(main && main.review);
  // R10-07: eine ältere angefangene Grammatikübung steht als erste Karte hier statt als Hauptkarte
  const begun = lang === 'it' && !recent ? weiterAngefangen(p, lang) : null;
  // Build 15 (L15-03/L15-04, „eine Empfehlung“): feste Plätze. Platz 1 = Neues: eine angefangene Übung, sonst der nächste
  // offene Kern-Schritt des zuletzt geübten Themas, sonst das nächste Thema. Platz 2 = höchstens eine Wiederholung:
  // „Gemischt wiederholen“ ODER ein Thema von früher (nicht beides). Keine zweite neue Karte.
  const kernNext = lang === 'it' ? naechsterKernSchritt(p) : null;
  const neu = [begun, kernNext, ...nextGrammar(3)].find(x => x && x !== recent && x !== review && x.id !== 'gr-gemischt') || null;
  const gg0 = lang === 'it' && typeof ggAngebot === 'function' ? ggAngebot() : null;
  const wieder = gg0 ? null : reviewUp && review !== neu ? review : null;
  const gram = [neu, wieder].filter(Boolean);
  const exToday = typeof uebDay === 'function' ? uebDay(nowDate()) : 0;
  // Klasse 8 (1. Lernjahr): nur Hörübungen auf A1 vorschlagen (S9-23); alle bleiben unter „Hörverstehen“ erreichbar
  const lj = typeof klassenLernjahr === 'function' ? klassenLernjahr() : 0;
  // Build 13 (R13-11): ab Klasse 10 keine A1-, ab Klasse 11 keine A2-Hörübungen als Vorschlag (alle bleiben unter „Hörverstehen“)
  const unpassend = x => lang === 'it' && x.kind !== 'grammar' && x.level && ((lj === 1 && x.level !== 'A1') || (lj >= 3 && x.level === 'A1') || (lj >= 4 && x.level === 'A2'));
  const more = nextLessons(inLang.filter(x => !unpassend(x)), 4)
    .filter(x => x !== recent)
    .slice(0, 3);
  // Build 14 (D14-07): „Gemischt wiederholen“ als erste Karte unter „Als Nächstes“ (kein neuer Menüpunkt), höchstens einmal am Tag
  const gg = gg0;
  const gramGrid = () => `<div class="next-grid">${gram.slice(0, 1).map(gramCard).join('')}${gg ? ggKarteHTML(gg) : gram.slice(1).map(gramCard).join('')}</div>`;
  // Kern-Stand auf der Karte („Kern 4 von 5“) statt der Stufe; Wiederholung mit Grund ohne Trefferquote
  const kernStand = x => {
    const t = typeof grTopics === 'function' && typeof grKern === 'function' ? grTopics().find(z => z.items.includes(x)) : null;
    const k = t ? grKern(t) : [];
    const i = k.indexOf(x);
    return i >= 0 ? `Kern ${i + 1} von ${k.length}` : GRAMMAR_LEVELS[x.grammar.difficulty] || '';
  };
  const gramCard = x => `<button class="next-card is-gram${x === review ? ' is-review' : ''}" data-lesson="${esc(x.id)}"><span class="ico" aria-hidden="true">${icon('grammatik')}</span><span class="eyebrow">${x === begun ? 'Angefangen' : x === review ? 'Wiederholen' : 'Grammatik'} · ${esc(x === review ? GRAMMAR_LEVELS[x.grammar.difficulty] || '' : kernStand(x))}</span><b lang="${x.language}">${esc(x.grammar.topicTitle)}</b><small${x === review ? '' : ` lang="${x.language}"`}>${x === review && typeof reviewGrund === 'function' ? esc(reviewGrund(x)) : esc(x.title)}</small></button>`;
  // Build 77: nach einer Pause ohne Vorwurf zurück (Hwang u. a. 2024: Pausen gehören dazu)
  const tage = [...activeDays()].sort(),
    pause = !fresh && tage.length && tage[tage.length - 1] <= afterDays(-7);
  const line = pause ? 'Eine kurze Runde reicht für den Anfang.' : fresh
    ? 'Grammatik, Wortschatz, Verben und Hörverstehen. In deinem Tempo.'
    : doneToday >= goal
      ? 'Tagesziel geschafft. Bravo!'
      : due
      ? due > HEUTE_MAX
        ? 'Für heute: ' + Math.min(20, config.count || 10) + ' Wörter. Der Rest kommt in den nächsten Tagen.' // R10-09: nie den ganzen Berg
        : plural(due, 'Wort wartet', 'Wörter warten') + ' auf ein Wiedersehen.'
      : '';
  return `<section class="today${fresh ? ' is-fresh' : ''}">
      <div class="today-copy">
        <div class="eyebrow">Mein Lernbereich</div>
        <h1>${fresh ? 'Sprachen lernen,<br><em>Schritt für Schritt.</em>' : pause ? 'Schön, dass du wieder da bist.' : 'Weiter geht’s.'}</h1>
        ${line ? `<p>${line}</p>` : ''}
        ${lernSwitch()}
      </div>
      ${
        fresh
          ? ''
          : `<div class="today-side">
        <button class="today-ring${doneToday >= goal ? ' is-done' : ''}" data-nav="fortschritt" style="--p:${percent}" aria-label="Tagesziel: ${doneToday} von ${goal} Wörtern"><b>${doneToday >= goal ? '<span class="ring-ok" aria-hidden="true">✓</span>' : ''}${doneToday}</b> <small>${doneToday >= goal ? 'heute' : `von ${goal} Wörtern`}</small></button>
        ${(() => {
          // Build 29 (Stopp-Liste Start): „heute n Übungen“ steht in der Wochenzeile statt als eigene dritte Angabe neben dem Ring
          const ex = exToday ? `<span class="today-ex">heute ${plural(exToday, 'Übung', 'Übungen')}</span>` : '';
          const w = typeof wocheHTML === 'function' ? wocheHTML(ex) : '';
          return w || ex;
        })()}
      </div>`
      }
    </section>
    ${weiterHTML(resume || main)}
    ${!fresh && (gram.length || gg) ? sectionHead('', 'Als Nächstes in der Grammatik', 'grammatik', 'Alle Themen') + gramGrid() : ''}
    ${!fresh && lang === 'it' ? etappenHTML() + planHTML() : ''}
    ${fresh && lang === 'it' && !jgGewaehlt() ? jgWahlHTML() : ''}
    ${lang === 'it' && typeof abiNiveau === 'function' && !abiNiveau() && typeof klassenLernjahr === 'function' && klassenLernjahr() >= 5 ? niveauWahlHTML() : ''}
    ${searchField('Thema, Lektion oder Wort suchen')}
    ${abiturKarteHTML(lang)}
    ${sectionHead('', 'Was möchtest du üben?')}
    ${areaTiles(false)}
    ${fresh && (gram.length || gg) ? sectionHead('', 'Als Nächstes in der Grammatik', 'grammatik', 'Alle Themen') + gramGrid() : ''}
    ${more.length && !(lang === 'it' && lj >= 5) ? sectionHead('', 'Hörverstehen für dich', 'hoeren', 'Alle ansehen') + `<div class="cards-grid rail is-reihen">${more.map(lessonCard).join('')}</div>` : ''}
    <div class="stat-row" aria-label="Dein Lernstand">
      <button data-nav="fortschritt"><b>Mein Fortschritt</b><span>Stärken und Schwächen${typeof ACC !== 'undefined' && ACC.user ? ' · im Konto gespeichert' : ''}</span></button>
      <button data-nav="sammlung"><b>Merkliste</b><span>${p.favorites.length ? `${p.favorites.length} gemerkt` : 'noch leer'}</span></button>
    </div>`;
}

/* Lehrkräfte: Dashboard. Oben Begrüßung und Schnellaktionen, dann Kennzahlen und laufende Klassensitzungen
   (live aus dem Konto, tdashLoad in aufgabe.js), daneben Mappe, CILS-Aufgaben, eigene Übungen und Material. */
function teacherHome(list, p) {
  const lang = lernSprache();
  // Build 10 (L12): statt der Karte „Zuletzt angesehen“ eine Zeile mit den zuletzt geöffneten Themen (mit Klasse)
  const last = typeof grRecent === 'function' ? grRecent(3).filter(t => (t.lang || 'it') === lang) : [];
  const ids = typeof wsAll === 'function' ? wsAll() : [];
  const mappe = ids.map(id => findTask(id)).filter(Boolean);
  // Nur echte eigene Übungen zählen, nicht die Katalog-Arbeitsfassungen der Redaktion (wie in studio.js)
  const own = typeof editorState !== 'undefined' ? editorState.items.filter(x => !(typeof edReviewIds === 'function' && edReviewIds().has(edId(x)))).length : 0;
  const user = typeof ACC !== 'undefined' ? ACC.user : null;
  const first = user?.user_metadata?.first_name || '';
  const h = new Date().getHours();
  const hello = h < 11 ? 'Buongiorno' : h < 18 ? 'Buon pomeriggio' : 'Buonasera';
  const today = new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  const cils = typeof cilsSetsHTML === 'function' ? cilsSetsHTML(1) : '';
  if (user) setTimeout(() => typeof tdashLoad === 'function' && tdashLoad(), 0);
  return `<section class="tdash">
    <header class="tdash-hero">
      <div class="tdash-hello"><div class="eyebrow">Mein Unterricht · ${esc(today)}</div><h1>${hello}${first ? ', ' + esc(first) : ''}.</h1><p>Stunde vorbereiten, Klasse starten, Ergebnisse im Blick.</p></div>
      <div class="tdash-quick">
        <button class="tq" data-ws-open="1">${icon('mappe')}<span><b>Stunde planen</b><small>Unterrichtsmappe</small></span></button>
        <button class="tq" data-ws-link>${icon('qr')}<span><b>Mit Klasse teilen</b><small>Link und QR-Code</small></span></button>
        <button class="tq" data-ws-vertretung>${icon('verlauf')}<span><b>Vertretungsstunde</b><small>Blatt, Lösung und QR-Code</small></span></button>
      </div>
      ${last.length ? `<p class="tdash-last"><span>Zuletzt:</span>${last.map(t => `<button class="chip" data-gr-topic="${esc(t.id)}"><small>Kl. ${grYear(t.band) === 5 ? '12/13' : t.band + 7}</small><span>${esc(t.title)}</span></button>`).join('')}</p>` : ''}
    </header>
    ${searchField('Material suchen')}
    <div class="tdash-grid${user ? '' : ' ohne-live'}">
      ${user ? `<article class="tdc tdc-live"><header><span class="tdc-ico">${icon('klassen')}</span><div><h2>Klassensitzungen</h2><small>Wer arbeitet woran?</small></div><button class="quiet" data-nav="klassen">Alle</button></header>
        <div id="tdash-live"><p class="muted small">Wird geladen …</p></div></article>` : ''}
      ${typeof ACC !== 'undefined' && ACC.admin ? `<article class="tdc tdc-admin"><header><span class="tdc-ico">${icon('account')}</span><div><h2>Lehrkräfte freischalten</h2><small id="tdash-admin-n">wird geladen …</small></div></header><div id="tdash-admin"></div></article>` : ''}
      ${user && !(typeof accIsTeacher === 'function' && accIsTeacher()) ? `<article class="tdc tdc-admin"><header><span class="tdc-ico">${icon('account')}</span><div><h2>Freischaltung als Lehrkraft</h2><small>${ACC.teacher === 'pending' ? 'Antrag liegt vor' : 'nötig für Klassensitzungen'}</small></div></header><p class="muted small">${ACC.teacher === 'pending' ? 'Die Redaktion prüft jeden Antrag von Hand; eine feste Frist und eine E-Mail dazu gibt es nicht. Sobald du freigeschaltet bist, kannst du hier Klassensitzungen starten. Alles andere funktioniert schon.' : 'Material, Mappe, Arbeitsblätter und CILS-Aufgaben kannst du sofort nutzen. Für Klassensitzungen schaltet die Redaktion dich einmal frei.'}</p>${ACC.teacher === 'pending' ? '' : '<div class="tdc-act"><button class="button primary" data-ws-link>Freischaltung beantragen</button></div>'}</article>` : ''}
      <article class="tdc tdc-mappe"><header><span class="tdc-ico">${icon('mappe')}</span><div><h2>Unterrichtsmappe</h2><small>${mappe.length ? plural(mappe.length, 'Übung', 'Übungen') : 'noch leer'}</small></div><button class="quiet" data-ws-open="1">Öffnen</button></header>
        ${mappe.length ? `<ol class="tlist">${mappe.slice(0, 4).map(x => `<li><button class="quiet" data-lesson="${esc(x.id)}"><b>${esc(x.title)}</b><small>${esc(portalLang(x.language))} · ${esc(x.level)}${x.kind === 'grammar' ? ' · ' + esc(x.grammar.topicTitle) : ''}</small></button></li>`).join('')}${mappe.length > 4 ? `<li class="muted small">und ${mappe.length - 4} weitere</li>` : ''}</ol>` : '<p class="muted small">Sammle Übungen mit „In die Mappe“ oder lass dir fünf passende zusammenstellen.</p>'}
        <div class="tdc-act">${mappe.length ? '<button class="button primary" data-ws-link>Mit Klasse teilen</button><button class="button secondary" data-ws-print="0">Arbeitsblatt</button>' : '<button class="button primary" data-ws-open="1">Fünf Übungen vorschlagen</button>'}</div></article>
      ${/* Build 12 (L8): ehrlich benennen – ohne vorhandene CILS-Aufgaben kein „Neu“, das nach fertigem Material klingt */ ''}<article class="tdc tdc-cils"><header><span class="tdc-ico">${icon('cils')}</span><div><h2>${cils ? 'CILS-Aufgaben' : 'CILS-Aufgaben selbst erstellen'}</h2><small>${cils ? 'A1 bis C2, für das Prüfungstraining' : 'Noch keine fertigen Aufgaben in daje'}</small></div>${cils ? '<button class="quiet" data-nav="cils">Erstellen</button>' : ''}</header>
        ${cils || '<p class="muted small">Für A1 bis C2 im Format der Prüfung: Aufgabentyp wählen, Auftrag an eine KI kopieren, Antwort einfügen. daje macht daraus eine Übung mit Lösungen und Druckfassung.</p><div class="tdc-act"><button class="button primary" data-nav="cils">CILS-Aufgabe erstellen</button></div>'}</article>
      <article class="tdc tdc-own"><header><span class="tdc-ico">${icon('ki')}</span><div><h2>Eigene Übungen</h2><small>${own ? plural(own, 'eigene Übung', 'eigene Übungen') : 'aus Text, Buchseite oder Video'}</small></div><button class="quiet" data-nav="redaktion">Alle</button></header>
        <div class="tdc-chips"><button class="chip" data-ed-ki="gk">Grammatik mit KI</button><button class="chip" data-ed-ki="vk">Wortliste mit KI</button><button class="chip" data-ed-ki="ki">Aufgaben zu einer Aufnahme</button></div></article>
      <article class="tdc tdc-material"><header><span class="tdc-ico">${icon('grammatik')}</span><div><h2>Material</h2><small>mit Lösungen und Druckfassung</small></div></header>
        <div class="tdc-body">${lernSwitch()}
</div>
        <div class="tdc-chips"><button class="chip" data-nav="grammatik">Grammatik</button><button class="chip" data-lp-sicht="plan">Lehrplan</button><button class="chip" data-nav="vokabeln">Wortschatz</button><button class="chip" data-nav="hoeren">Hörverstehen</button><button class="chip" data-nav="verben">Verben</button><button class="chip" data-nav="wuerfeln">Neu würfeln</button></div></article>
      ${/* Build 36 (F6): ohne Konto ist die Klassensitzung (noch) nicht nutzbar – eine Zeile statt der größten Karte */ user ? '' : `<div class="tdc-live tdc-zeile"><span class="tdc-ico">${icon('klassen')}</span><p><b>Klassensitzungen</b> <span class="muted">mit Übersicht, wer woran arbeitet: kostenloses Konto und Freischaltung nötig.</span></p><button class="quiet" data-acc-open>Anmelden oder registrieren</button><details class="tdc-mehr"><summary>Mehr dazu</summary><p class="muted small">Klassensitzungen schaltet die Redaktion nach der Registrierung von Hand frei; das kann dauern (keine feste Frist). Für heute geht „Mit Klasse teilen“ ohne Anmeldung, nur ohne Übersicht.</p><p class="small"><button type="button" class="quiet kl-schule-link" data-kl-schule>Für Schulleitung und Datenschutz</button></p></details></div>`}
    </div>
  </section>`;
}

function portalHome() {
  $('breadcrumb').textContent = isTeacher() ? 'Mein Unterricht' : 'Mein Lernbereich';
  if (portalFilters.language !== 'all') portalFilters.language = lernSprache();
  const list = contentList('listening'),
    p = portalProfile();
  $('main').innerHTML =
    `<div class="page">${isTeacher() ? teacherHome(list, p) : learnerHome(list, p)}</div>`;
}

/* ---------- Katalog ---------- */

function filteredLessons(mitArbeit = false) {
  const f = portalFilters;
  return contentList('listening').filter(
    x =>
      (f.language === 'all' || x.language === f.language) &&
      (f.level === 'all' || x.level === f.level) &&
      (!f.media || f.media === 'all' || mediaKind(x) === f.media) &&
      (!f.series || x.series === f.series) &&
      !(f.hideWorking && !mitArbeit && isTeacher() && isWorkingLesson(x)) &&
      (x.title + ' ' + x.description + ' ' + x.topics.join(' '))
        .toLocaleLowerCase()
        .includes(f.query.toLocaleLowerCase())
  );
}

/* Lernsprache als deutlich sichtbarer Bereich: Italiano · English · Français · Español (im Katalog auch „Alle Sprachen“). */
function lernSwitch(langs, mode = 'home') {
  if (Object.keys(LERN_NAMES).length < 2) return '';
  const cur = mode === 'filter' ? portalFilters.language : lernSprache();
  const list = Object.keys(LERN_NAMES).filter(l => !langs || langs.includes(l));
  const btn = (v, t) => `<button class="lern-opt" data-portal="${mode === 'filter' ? 'filter-set' : 'lern-set'}" data-key="language" data-value="${v}" aria-pressed="${cur === v}"><span lang="${v}">${t}</span></button>`;
  return `<div class="lern-switch" role="group" aria-label="Lernsprache"><span class="lern-label">Ich lerne</span>${list.map(l => btn(l, LERN_NAMES[l])).join('')}${mode === 'filter' ? btn('all', 'Alle Sprachen') : ''}</div>`;
}
function chipRow(label, key, options) {
  // Filter ohne passende Inhalte nicht ausgegraut zeigen, sondern weglassen (keine Knöpfe ohne Funktion);
  // ein gerade aktiver Filter bleibt sichtbar, damit man ihn wieder lösen kann.
  options = options.filter(([value, , disabled]) => !disabled || (portalFilters[key] || 'all') === value);
  return `<div class="filter-group"><span class="filter-label" id="fl-${key}">${label}</span><div class="chip-row" role="group" aria-labelledby="fl-${key}">${options
    .map(
      ([value, text, disabled]) =>
        `<button class="chip" data-portal="filter-set" data-key="${key}" data-value="${value}" aria-pressed="${(portalFilters[key] || 'all') === value}" ${disabled ? 'disabled' : ''}>${text}</button>`
    )
    .join('')}</div></div>`;
}

function refreshCatalog() {
  const list = filteredLessons();
  const grid = $('catalog-grid');
  if (!grid) return;
  grid.innerHTML =
    list
      .map((x, i) => [x, i])
      .sort((a, b) => hoerZielRang(a[0]) - hoerZielRang(b[0]) || a[1] - b[1])
      .map(([x]) => lessonCard(x))
      .join('') ||
    (portalFilters.hideWorking && isTeacher() && filteredLessons(true).length
      ? // Build 43 (L41-19): Der Leertext nennt den wahren Grund und bietet den Weg zurück
        `<section class="empty"><h2>Alles ausgeblendet.</h2><p>Hier gibt es im Moment nur Arbeitsfassungen.</p><button class="button secondary" data-working-show>Arbeitsfassungen wieder zeigen</button></section>`
      : '') ||
    emptyPortal(
      'Hier ist es noch ruhig.',
      'Für diese Auswahl gibt es noch keine Hörübung. Wähle eine andere Sprache oder ein anderes Niveau.'
    );
  $('catalog-count').innerHTML = esc(plural(list.length, 'Hörübung', 'Hörübungen')) +
    (portalFilters.series ? ` · <button class="quiet" data-portal="series-clear">Alle Hörübungen anzeigen</button>` : '');
  document.querySelectorAll('[data-portal="filter-set"]').forEach(b => {
    b.setAttribute(
      'aria-pressed',
      String((portalFilters[b.dataset.key] || 'all') === b.dataset.value)
    );
  });
}

/* Ab Klasse 11 (Ziel B1/B2): ehrlich sagen, wenn es auf B2 und höher noch keine italienischen Hörübungen gibt. */
function listenLevelNote(all) {
  if (isTeacher() || lernSprache() !== 'it') return '';
  let k = 0;
  try {
    k = Number(JSON.parse(localStorage.getItem(JG_KEY))?.klasse) || 0;
  } catch {}
  const high = all.some(x => x.language === 'it' && ['B2', 'C1', 'C2'].includes(x.level));
  return k >= 11 && !high ? '<p class="small muted listen-level-note">Hörübungen auf B2 gibt es noch nicht. Bis dahin passen die B1-Übungen.</p>' : '';
}
/* Build 27 (D26-06): Sprach-Chip auf den Karten nur, wenn es Hörübungen in mehr als einer Sprache gibt */
const einSprache = () => new Set(contentList('listening').map(x => x.language)).size <= 1;
function listeningCatalog() {
  const all = contentList('listening');
  const teacher = isTeacher();
  const languages = Object.entries(TheisContent.LANGUAGES).filter(([k]) =>
    all.some(x => x.language === k)
  );
  const working = isTeacher() ? all.filter(isWorkingLesson).length : 0;
  // Build 27 (D26-06, „Stopp“): Suche und Filter erst ab 9 Hörübungen; bei wenigen Karten genügt der Blick auf die Liste.
  // Ein gesetzter Filter oder Suchbegriff bleibt sichtbar, damit man ihn wieder lösen kann.
  const wenige = all.length < 9 && !portalFilters.query && [portalFilters.level, portalFilters.media].every(v => !v || v === 'all');
  $('main').innerHTML = `<div class="page${wenige ? ' is-wenige' : ''}">
    <header class="page-head place-head">
      <h1>${teacher ? 'Hörmaterial' : 'Hören'}</h1>
      <p>${teacher ? 'Aufgaben, Lösungen und Transkripte. Filtern, ansehen, drucken oder als Link teilen.' : wenige ? 'Wähle eine Übung und starte.' : 'Wähle Sprache und Niveau und starte mit einer Übung.'}</p>
    </header>
    ${wenige ? '' : `<section class="filters">
      <label class="searchbox"><span class="sr-only">Thema oder Titel</span><input id="listen-search" type="search" placeholder="Thema oder Titel, zum Beispiel città" value="${esc(portalFilters.query)}" autocomplete="off"></label>
      ${lernSwitch(languages.map(([k]) => k), 'filter')}
      ${chipRow('Niveau', 'level', [['all', 'Alle'], ...LEVELS.map(l => [l, l, !all.some(x => x.level === l)])])}
      ${/* Build 24 (L23-13): nur Medien, die es gibt (keine Computerstimme mehr → kein „Stimme“); bei nur einem Medium kein Filter */
      (kinds => (kinds.length > 1 || (portalFilters.media && portalFilters.media !== 'all') ? chipRow('Medium', 'media', [['all', 'Alle'], ...['video', 'audio', 'link', 'film', 'speech'].map(k => [k, MEDIA_LABELS[k], !kinds.includes(k)])]) : ''))([...new Set(all.map(mediaKind))])}
      ${/* Build 43 (L41-19): Schalter nur, wenn ohne Arbeitsfassungen etwas übrig bleibt (oder er schon an ist) */ working && (working < all.length || portalFilters.hideWorking) ? `<label class="switch"><input id="hide-working" type="checkbox" ${portalFilters.hideWorking ? 'checked' : ''}><span>Arbeitsfassungen ausblenden (${working})</span></label>` : ''}
    </section>`}
    ${listenLevelNote(all)}
    <div class="catalog-count" id="catalog-count" aria-live="polite"></div>
    <div class="cards-grid" id="catalog-grid"></div>
  </div>`;
  refreshCatalog();
}

document.addEventListener('click', e => {
  if (!e.target.closest?.('[data-working-show]')) return;
  portalFilters.hideWorking = false;
  listeningCatalog();
  $('main').querySelector('h1')?.focus?.({ preventScroll: true });
});
/* Leerer Zustand (Build 9, UI9-12): eine Komponente für Merkliste, Verlauf, Suche – Symbol, Titel, Satz, eine Aktion. */
function emptyPortal(title, text, to = 'hoeren', label = 'Hörverstehen entdecken', sym = '') {
  const ico = sym && typeof icon === 'function' ? `<span class="empty-ico" aria-hidden="true">${icon(sym)}</span>` : '';
  return `<section class="empty${sym ? ' has-ico' : ''}">${ico}<h2>${title}</h2><p>${text}</p><button class="button secondary" data-nav="${to}">${label}</button></section>`;
}

/* ---------- Übungsseite ---------- */

function playerHTML(x) {
  if (x.media.type === 'link') {
    const host = (() => { try { return new URL(x.media.url).hostname.replace(/^www\./, ''); } catch (e) { return ''; } })();
    // Build 24 (S23-11): Dauer aus der Beschreibung („(ca. 1,5 Minuten)“) als Chip; in der iOS-App ein Satz, wie man zurückkommt
    const dauer = /\(ca\. ([\d,–-]+) Minuten\)/.exec(x.description || '');
    return `<div class="player-frame film"><div class="film-card is-link"><span class="film-ico" aria-hidden="true">${icon('hoeren')}</span><span class="film-kicker">Weblink</span><b>${esc(x.media.provider || host)}</b><p>${esc(host)}${dauer ? ` · <span class="link-dauer">ca. ${esc(dauer[1])} Min.</span>` : '' /* Build 37 (D36-21): Dauer in der Zeile der Adresse, keine Kapsel */}</p></div></div><a class="button primary large link-go" href="${esc(x.media.url)}" target="_blank" rel="noopener noreferrer">Beim Anbieter öffnen</a><p class="player-note link-offline">Braucht Internet</p><p class="player-note link-app-hinweis">Öffnet Safari · zurück oben links „◀ daje“</p><p class="player-note">${hoerVorherHTML(x) ? '' : 'Lies zuerst die Aufgaben. ' /* Build 42 (L41-21): sonst sagt es schon der Kasten darunter */}Steht dort auch der Text, lies ihn erst nach dem Lösen.</p>`;
  }
  if (x.media.type === 'film') {
    return `<div class="player-frame film"><div class="film-card"><span class="film-ico is-film" aria-hidden="true"></span><span class="film-kicker">Film${x.media.year ? ' · ' + x.media.year : ''}</span><b>${esc(x.media.title)}</b>${x.media.scene ? `<p>${esc(x.media.scene)}</p>` : ''}</div></div><p class="player-note">Die Szene zeigt deine Lehrkraft im Unterricht. Die Aufgaben kannst du trotzdem schon ansehen und danach lösen.</p>${x.media.trailerVideoId ? `<p class="player-note"><a href="https://www.youtube.com/watch?v=${x.media.trailerVideoId}" target="_blank" rel="noopener">Trailer ansehen</a></p>` : ''}`;
  }
  if (x.media.type === 'youtube') {
    return `<div class="player-frame" id="youtube-container" data-cover>
        <button class="player-poster" data-portal="load-youtube">
          ${lessonCoverHTML(x)}<span class="player-play" aria-hidden="true"></span><span class="player-hint">Video abspielen</span>
        </button>
      </div>
      <p class="player-note">Beim Abspielen wird eine Verbindung zu YouTube hergestellt. Falls das Video gesperrt ist: <a href="https://www.youtube.com/watch?v=${x.media.videoId}" target="_blank" rel="noopener">Originalquelle öffnen</a></p>`;
  }
  const art = x.coverImage
    ? `<div class="player-frame audio has-cover">${lessonCoverHTML(x)}</div>`
    : `<div class="player-frame audio">${waveHTML()}</div>`;
  // Hörübungen nur mit echten Aufnahmen: ältere eigene Übungen mit Vorlesetext bleiben erhalten, werden aber nicht mehr vorgelesen
  if (x.media.type === 'speech')
    return `<p class="player-note is-ohne-aufnahme" role="note">${isTeacher() ? 'Zu dieser Übung fehlt eine echte Aufnahme. Ergänze im Editor ein YouTube-Video oder eine Audiodatei.' : 'Zu dieser Übung gibt es noch keine Aufnahme.'}</p>`;
  return `${art}<div class="player-controls"><button class="button primary large audio-play-button" data-portal="play-audio">Aufnahme abspielen</button><label class="speed-control">Tempo<select id="listen-speed"><option value="0.8">Langsamer · 0,8×</option><option value="1" selected>Normal · 1×</option></select></label></div><audio id="listening-audio" controls preload="none" src="${esc(x.localMedia || x.media.url)}"></audio><p class="player-note" id="audio-status" role="status">${x.localMedia ? 'Originalaufnahme · VOA Learning English' : 'Audio wird vom angegebenen Anbieter geladen.'}</p>`;
}

/* Stabile Mischung je Aufgabe: gleiche Reihenfolge bei jedem Aufruf, aber nicht die Lösungsreihenfolge. */
function seededOrder(list, seed) {
  let h = 2166136261;
  for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const rnd = () => (h = (Math.imul(h, 1664525) + 1013904223) >>> 0) / 4294967296;
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  if (out.length > 1 && out.every((v, i) => v === list[i])) out.push(out.shift());
  return out;
}
/* Reihenfolge der Antworten bei Ankreuzaufgaben: fest gemischt je Frage (App, Arbeitsblatt und Schlüssel gleich).
   Viele Pakete speichern die richtige Antwort zuerst; ohne Mischen stünde sie immer bei A. Bewertet wird über die ID. */
const optOrder = q =>
  // Ausnahme: Antworten mit eigenem Buchstaben im Text („A. …“, wie bei CILS C1/C2) bleiben in ihrer Reihenfolge
  (q.options || []).every(o => /^[A-Z]\. /.test(o.text)) ? q.options : seededOrder(q.options, 'opt|' + q.id + '|' + q.prompt);
function answerParts(value) {
  try {
    const v = JSON.parse(value);
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}
const ownPart = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const GAP_MARK = /\[\[([a-z0-9-]+)\]\]/g;

/* Nach der Korrektur: nur die Stellen zeigen, die noch nicht stimmen (als Liste statt als langer Absatz). */
function solutionListHTML(q, score, lang) {
  const u = score.units || {};
  const bad = id => u[id] === false;
  let rows = null;
  const n = (i, t, html) => `<li value="${i + 1}"><span lang="${lang}">${html ?? rich(t)}</span></li>`;
  // Lücken: Lösung mit dem folgenden Wort („**il** paese“), damit man sie der richtigen Stelle zuordnen kann.
  // Build 9 (S9-15): Das Folgewort steht grau und normal, damit es nicht als Teil der Lösung gelesen wird.
  const withNext = (g, ans) => {
    const after = String(q.text || '').split('[[' + g.id + ']]')[1];
    const word = after && (after.split('\n')[0].match(/^\s*([^\s[]+)/) || [])[1];
    const w = word && word.replace(/[.,;:!?…»“”"]+$/, '');
    return `<b>${rich(ans)}</b>` + (w ? (/['’]$/.test(ans) || !/^\s/.test(after) ? '' : ' ') + `<span class="sol-next">${rich(w)}</span>` : '');
  };
  if (q.type === 'gap_fill' || q.type === 'note_fill') rows = q.gaps.map((g, i) => (bad(g.id) ? n(i, '', withNext(g, g.acceptedAnswers[0])) : ''));
  else if (q.type === 'gap_choice') rows = q.gaps.map((g, i) => (bad(g.id) ? n(i, '', withNext(g, g.answer)) : ''));
  else if (q.type === 'error_correction') rows = q.errors.map((g, i) => (bad(g.id) ? n(i, '~~' + g.wrong + '~~ → ' + g.acceptedAnswers[0]) : ''));
  else if (q.type === 'table_fill') rows = q.rows.flat().filter(c => typeof c === 'object').map((g, i) => (bad(g.id) ? n(i, g.acceptedAnswers[0]) : ''));
  else if (q.type === 'sentence_completion') rows = q.items.map((it, i) => (bad(it.id) ? n(i, it.modelAnswer || it.acceptedAnswers[0]) : ''));
  else if (q.type === 'matching') rows = q.pairs.map((p, i) => (bad(p.id) ? n(i, p.left + ' → ' + p.right) : ''));
  else if (q.type === 'categorize' || q.type === 'speaker_match') rows = q.items.map((it, i) => (bad(it.id) ? n(i, it.text + ' → ' + q.categories.find(c => c.id === it.category).label) : ''));
  if (!rows) return `<div>Lösung: ${esc(solutionText(q))}</div>`;
  const numbered = !['matching', 'categorize', 'speaker_match'].includes(q.type);
  return `<div>Lösung:</div><${numbered ? 'ol' : 'ul'} class="sol-list">${rows.join('')}</${numbered ? 'ol' : 'ul'}>`;
}
function solutionText(q) {
  switch (q.type) {
    case 'single_choice':
      return q.options.find(o => o.id === q.correctOptionId).text;
    case 'true_false':
      return q.answer ? 'Richtig' : 'Falsch';
    case 'multiple_choice':
      return q.options
        .filter(o => q.correctOptionIds.includes(o.id))
        .map(o => o.text)
        .join(' · ');
    case 'matching':
      return q.pairs.map(p => p.left + ' → ' + p.right).join(' · ');
    case 'ordering':
      return q.items.map((it, i) => i + 1 + '. ' + it.text).join(' · ');
    case 'gap_fill':
    case 'note_fill':
      return q.gaps.map((g, i) => i + 1 + ': ' + g.acceptedAnswers[0]).join(' · ');
    case 'true_false_ng':
      return { true: 'Richtig', false: 'Falsch', not_given: 'Nicht im Text' }[q.answer];
    case 'word_select':
      return q.options.filter(o => q.correctOptionIds.includes(o.id)).map(o => o.text).join(' · ');
    case 'gap_choice':
      return q.gaps.map((g, i) => i + 1 + ': ' + g.answer).join(' · ');
    case 'error_correction':
      return q.errors.map(e => e.wrong + ' → ' + e.acceptedAnswers[0]).join(' · ');
    case 'table_fill':
      return q.rows.flat().filter(c => typeof c === 'object').map((g, i) => i + 1 + ': ' + g.acceptedAnswers[0]).join(' · ');
    case 'categorize':
    case 'speaker_match':
      return q.items.map(it => it.text + ' → ' + q.categories.find(c => c.id === it.category).label).join(' · ');
    case 'open_answer':
      return q.modelAnswer || '–';
    case 'sentence_completion':
      return q.items.map((it, i) => i + 1 + ': ' + (it.modelAnswer || it.acceptedAnswers[0])).join(' · ');
    default:
      return q.modelAnswer;
  }
}
/* Text mit [[id]]-Lücken: jede Lücke über fn(id, Nummer) darstellen (Lückentext, Notizen, Fehler, Auswahl). */
/* Lückenbreite nach der längsten Lösung; Endungen wie „-a“ bekommen ein schmales Feld. */
const gapSize = answers => {
  const n = Math.max(...answers.map(a => a.length));
  return n <= 3 ? 3 : Math.max(8, Math.min(24, n + 3));
};
/* Build 12 (UI12-01/S12-06): sichtbare Lückenbreite in Zeichen (CSS --gap-ch), gedeckelt, damit ein Satz mit
   mehreren Lücken auf dem Handy nicht in Einzelzeilen zerfällt. */
const gapCh = answers => Math.max(4, Math.min(16, Math.max(...answers.map(a => String(a).length)) + 1));
/* Build 37 (D36-02): Nach dem Korrigieren steht rechts in der Lücke ✓/✕ (26 statt 8 px Innenabstand) – die eigene Antwort
   muss trotzdem ganz zu sehen sein, auch wenn sie länger ist als die erwartete. Breite dann aus der geschätzten Textbreite
   (breite Buchstaben m/w 1,5, schmale i/l/j/t/f/r und Satzzeichen ≈ 0,6, Großbuchstaben 1,2 Zeichen; 10 % Puffer) plus
   2,3 Zeichen (≈ 18 px) für das Zeichen, höchstens 32 (max-width 100 % bleibt). Nur breiter, nie schmaler; vor dem
   Korrigieren unverändert (verrät nichts). */
const textCh = v => [...String(v)].reduce((n, c) => n + (/[mwMW]/.test(c) ? 1.5 : /[iljtfr.,;:'’ !|]/.test(c) ? 0.6 : /[A-ZÀ-Ý]/.test(c) ? 1.2 : 1), 0);
const gapChFest = (ch, val, checked) => (checked && val ? Math.max(ch, Math.min(32, Math.ceil(textCh(val) * 1.1 + 2.3))) : ch);
/* Lücke am Satzanfang (Text davor endet mit Satzende, Zeilenanfang, Gedankenstrich oder Anführungszeichen) */
const SATZ_ANFANG = /(^|[.!?…:]["»”)]?\s*|\n\s*|^\s*[-–—]\s*|\n\s*[-–—]\s*|[-–—]\s+|["«“„]\s*)$/;
/* Listenform: mindestens drei Zeilen und JEDE Zeile hat genau eine Lücke, nach der nur noch Satzzeichen stehen
   („sono → ___“). Build 28 (R28-01): vorher reichten 60 % der Zeilen – Zeilen mit zwei Lücken oder Text nach der Lücke
   zerfielen dann in Buchstabenspalten. Alles andere bleibt Fließtext. */
function gapListe(text) {
  const lines = String(text).split('\n').filter(l => l.trim());
  return lines.length >= 3 && lines.every(l => (l.match(/\[\[[a-z0-9-]+\]\]/g) || []).length === 1 && /\[\[[a-z0-9-]+\]\][\s.,;:!?…)»”"*]*$/.test(l));
}
/* Build 27 (D26-02): Listenform Zeile für Zeile in <span class="gl"> – CSS stellt die Felder bündig rechts in eine Spalte
   (wie eine iOS-Tabelle) statt an wechselnde x-Positionen im Fließtext. Leere Zeilen fallen weg. Zeilenende: <br> (rich, Build 26) oder \n.
   Build 28 (R28-01): Text vor der Lücke in <span class="gl-t">, Satzzeichen danach in <span class="gl-e"> – so bleibt der Text
   ein Block, der umbricht wie Fließtext; bei großer Schrift rutscht das Feld in die nächste Zeile statt den Text zu quetschen. */
const gapZeilen = html =>
  html
    .split(/<br>|\n/)
    .filter(l => l.trim())
    .map(l => {
      const at = l.search(/<sup class="gap-n"|<input class="gap/);
      // Lücke innerhalb einer Auszeichnung (**…[[g1]]…**): Zeile nicht zerschneiden
      const offen = l.slice(0, at).match(/<[a-z]+[\s>]/g) || [], zu = l.slice(0, at).match(/<\/[a-z]+>/g) || [];
      if (at < 0 || offen.length !== zu.length) return `<span class="gl">${l}</span>`;
      const end = l.indexOf('>', l.indexOf('<input', at)) + 1;
      const rest = l.slice(end).trim();
      return `<span class="gl${plainRich(l.replace(/<[^>]*>/g, '')).trim().length > 28 ? ' gl-lang' : ''}"><span class="gl-t">${l.slice(0, at).trim()}</span>${l.slice(at, end)}${rest ? `<span class="gl-e">${rest}</span>` : ''}</span>`;
    })
    .join('');
/* Build 37 (D36-15): Auswahl-Lücken als kurze Liste – mindestens vier Zeilen, jede mit genau einer Lücke und höchstens
   32 Zeichen Text daneben. Fließtext und Dialoge bleiben einspaltig. */
function gcListe(text) {
  const lines = String(text).split('\n').filter(l => l.trim());
  return lines.length >= 4 && lines.every(l => (l.match(GAP_MARK) || []).length === 1 && plainRich(l.replace(GAP_MARK, '')).trim().length <= 32);
}
/* Build 52: Zeilen „il / la / lo nome (die Bedeutung)“ als <span class="gcz"> – am Handy steht die Auswahl links, das Wort mit
   seiner Bedeutung rechts daneben in einer Spalte (CSS). Umbrüche bleiben im HTML, überall sonst sieht es aus wie vorher. */
const gcZeilen = (html, reihe = false) => {
  const zeilen = html.split(/<br>|\n/);
  if (zeilen.length < 4 || !(reihe || html.includes('class="gl-de"'))) return html;
  const flach = l => l.replace(/<span class="nw">([^<]*)<\/span>/g, '$1').replace(/<span class="gl-de">([^<]*)<\/span>/g, '$1');
  const teile = zeilen.map(l => /^\s*<span class="(gc|gap-paar)[\s"]/.test(l) && flach(l).match(/^(.*<\/span>)\s*([^<>(]+)(\([^<>]*\))?\s*$/));
  if (!teile.every(Boolean)) return html;
  return teile.map(([, wahl, wort, de]) => `<span class="gcz">${wahl}<span class="gcz-t">${wort}${de ? `<span class="gl-de" lang="de">${de}</span>` : ''}</span></span>`).join('<br>');
};
/* Build 50: Breite der längsten Zeile samt Auswahl (in ch) – zweispaltig nur, wenn sie ohne Umbruch in die Spalte passt */
function gcBreite(q) {
  const wahl = Math.max(0, ...(q.gaps || []).map(g => (g.options || []).reduce((n, o) => n + String(o).length + 3.5, 0)));
  const text = Math.max(...String(q.text).split('\n').filter(l => l.trim()).map(l => plainRich(l.replace(GAP_MARK, '')).trim().length));
  return Math.ceil((text + wahl) * 0.95);
}
function gapHTML(text, fn, kleb = false) {
  // Lücken erst durch Platzhalter ersetzen, damit Auszeichnungen auch über eine Lücke hinweg reichen dürfen
  const parts = [];
  const marked = String(text).replace(GAP_MARK, (m, id) => '\uE000' + parts.push(id) + '\uE001');
  let n = 0;
  // Build 48: Satzzeichen (und Apostroph/Anführung davor) hängen untrennbar an der Lücke (<span class="gap-kleb">, nowrap) –
  // auf dem Handy standen Punkt und Komma sonst allein am Anfang der nächsten Zeile. Nur auf dem Bildschirm (kleb).
  // Absätze längerer Texte (Schnitt über 45 Zeichen je Zeile) bekommen Luft (.gap-abs)
  const zeilen = String(text).split('\n').filter(l => l.trim());
  const luft = kleb && zeilen.length > 1 && String(text).length / zeilen.length > 45;
  const html = luft ? rich(marked).replace(/(?:<br>|\n)+/g, '<span class="gap-abs"></span>') : rich(marked);
  return html.replace(/((?:[^\s<>&;\uE001]*(?:’|&#39;)|[«„“(])?)\uE000(\d+)\uE001([.,;:!?…)»”]*)/g, (m, vor, k, nach) => {
    const h = fn(parts[k - 1], ++n);
    return kleb && (vor || nach) ? `<span class="gap-kleb">${vor}${h}${nach ? '\u2060' + nach : ''}</span>` : vor + h + nach;
  }).replace(kleb ? /\((?:der|die|das) (?:[^()<>]|\([^()<>]*\)){1,30}\)/g : /(?!)/g, m => `<span class="gl-de">${m}</span>`); // Build 52: deutsche Bedeutung ruhig und als Einheit
}
const sameAnswer = (list, v) => list.some(a => TheisContent.sameText(a, v));


/* ---------- Rückmeldung nach dem Korrigieren (Lernende): erst Hinweis, dann Lösung (LP-5, S4) ----------
   Beim ersten Prüfen: richtig/falsch je Lücke, Hinweise (Akzent, ein Buchstabe) und die Erklärung; die Lösung liegt
   hinter „Lösung zeigen“. Ab dem zweiten Prüfen (z. B. nach „Fehler wiederholen“) steht sie gleich da.
   Lehrkräfte und Beamer sehen die Lösung wie bisher sofort. */
const solutionOpen = state => isTeacher() || document.documentElement.classList.contains('is-beamer') || (state.tries || 1) >= 2;
// Build 13 (UI13-03): Nur freie Texte → es gibt nichts, „was schon stimmt“, sondern eine mögliche Lösung zum Vergleichen.
const checkHint = state => (typeof currentLesson === 'function' && currentLesson()?.questions?.every(q => q.type === 'open_answer') ? 'Danach siehst du eine mögliche Lösung zum Vergleichen.' : solutionOpen({ ...state, tries: (state.tries || 0) + 1 }) ? 'Lösungen erscheinen nach der Korrektur.' : 'Nach der Korrektur siehst du, was schon stimmt.');
const solShown = new Set(); // aufgedeckte Lösungen (Aufgaben-ID) bis zum nächsten Prüfen, nicht gespeichert
function nearMap(q, parts, value) {
  const out = {};
  if (typeof TheisContent.nearMiss !== 'function') return out;
  const add = (id, accepted, val) => {
    const k = TheisContent.nearMiss(accepted, val);
    if (k) out[id] = k;
  };
  if (q.type === 'gap_fill' || q.type === 'note_fill') q.gaps.forEach(g => ownPart(parts, g.id) && add(g.id, g.acceptedAnswers, parts[g.id]));
  else if (q.type === 'table_fill') q.rows.flat().filter(c => typeof c === 'object').forEach(g => ownPart(parts, g.id) && add(g.id, g.acceptedAnswers, parts[g.id]));
  else if (q.type === 'error_correction') q.errors.forEach(g => ownPart(parts, g.id) && !TheisContent.sameFix(g, parts[g.id]) && add(g.id, g.acceptedAnswers, parts[g.id]));
  else if (q.type === 'short_answer') add('_', q.acceptedAnswers, value);
  return out;
}
/* Build 14 (D14-01): Hinweis zur Selbstkorrektur bei Umformungen – nur wenn der Schlüssel stimmt, aber das Geübte
   (Zeitangabe, Demonstrativ, Agens, ersetztes Nomen) nicht. Nennt die Regel, nicht die ganze Lösung (erst Hinweis, dann Lösung). */
function scHintHTML(it, chk, lang) {
  // Build 27 (F26-02): mehrere Lösungen aufgezählt bzw. viel zu lang → klarer Hinweis statt „falsch“ ohne Grund
  if (chk.tooLong) return '<p class="sc-hint"><b>Achte auf:</b> <span>Zu lang – bitte nur eine Lösung.</span></p>';
  if (chk.stuffed) return '<p class="sc-hint"><b>Achte auf:</b> <span>Bitte nur eine Lösung – mehrere Möglichkeiten zählen nicht.</span></p>';
  if (!chk.reject && !chk.missing) return '';
  // Build 46 (N45-02): Jede Sperre zeigt ihren Tipp (rejectHints, sonst hint des Satzes). Build 15 (L15-01): bei einem fehlenden
  // Pflichtteil nur, wenn der Tipp diesen Teil nennt bzw. (Agens „da …“) von „da“ spricht. Sonst die neutrale, genaue Angabe.
  const bareW = s => String(s || '').toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, "'");
  const nennt = w => new RegExp('(^|[^\\p{L}])' + bareW(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^\\p{L}]|$)', 'u').test(bareW(it.hint));
  const teil = chk.missingPart ? String(chk.missingPart).split('|').map(t => t.trim()) : [];
  const agens = teil.some(t => /^(da|dal|dallo|dalla|dall|dai|dagli|dalle)\b/i.test(bareW(t)));
  const tipp = chk.reject ? it.rejectHints?.[chk.reject] || it.hint : it.hint && (teil.some(nennt) || (agens && nennt('da'))) ? it.hint : '';
  const was = tipp
    ? `<span lang="${esc(lang)}">${rich(tipp)}</span>`
    : chk.reject
      ? `<span lang="${esc(lang)}">«${esc(chk.reject)}»</span> <span>passt hier nicht.</span>`
      : teil.length && !agens
        ? `<span lang="${esc(lang)}">«${esc(teil[0])}»</span> <span>gehört auch in den Satz.</span>`
        : '<span>Ein Teil der Umformung fehlt noch.</span>';
  return `<p class="sc-hint"><b>Achte auf:</b> ${was}</p>`;
}
const NEAR_TEXT = { accent: 'Prüfe den Akzent.', typo: 'Ein Buchstabe stimmt noch nicht.' };
function nearListHTML(q, near) {
  const ids = Object.keys(near);
  if (!ids.length) return '';
  if (ids[0] === '_') return `<p class="near-hint">${NEAR_TEXT[near._]}</p>`;
  const order = q.type === 'table_fill' ? q.rows.flat().filter(c => typeof c === 'object').map(c => c.id) : (q.gaps || q.errors || []).map(g => g.id);
  const label = q.type === 'error_correction' ? 'Korrektur' : 'Lücke';
  return `<ul class="near-hint">${ids
    .sort((a, b) => order.indexOf(a) - order.indexOf(b))
    .map(id => `<li><span>${label} ${order.indexOf(id) + 1}</span>: ${NEAR_TEXT[near[id]]}</li>`)
    .join('')}</ul>`;
}
function solutionRevealHTML(q, score, lang, extra = '') {
  const open = solShown.has(q.id);
  return `<div class="sol-reveal"><button type="button" class="q-help-btn sol-btn" data-sol-show="${esc(q.id)}" aria-expanded="${open}">${open ? 'Lösung ausblenden' : 'Lösung zeigen'}</button><div class="sol-box"${open ? '' : ' hidden'}>${solutionListHTML(q, score, lang)}${extra}</div></div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-sol-show]');
  if (!b) return;
  const box = b.nextElementSibling;
  box.hidden = !box.hidden;
  if (box.hidden) solShown.delete(b.dataset.solShow);
  else solShown.add(b.dataset.solShow);
  b.setAttribute('aria-expanded', String(!box.hidden));
  // Build 9 (S9-16): wie die übrige Rückmeldung in der Sprache der Oberfläche
  b.textContent = box.hidden ? 'Lösung zeigen' : 'Lösung ausblenden';
});
/* Hören ohne Transkript (LP-9): Hat eine Aufgabe eine Belegstelle (evidenceAt, Sekunden), lässt sich die Stelle
   nach dem Korrigieren gezielt noch einmal hören – ab 3 Sekunden davor. Nur die Zeitmarke aus dem Paket, kein Text. */
function evidenceHTML(x, q) {
  const at = Number(q.evidenceAt);
  if (x.kind === 'grammar' || q.evidenceAt === undefined || !Number.isFinite(at) || at < 0) return '';
  if (!['youtube', 'audio'].includes(x.media?.type)) return '';
  const from = Math.max(0, Math.floor(at) - 3);
  const mmss = Math.floor(from / 60) + ':' + String(from % 60).padStart(2, '0');
  return `<button type="button" class="q-help-btn evid-btn" data-evidence-at="${from}"><span>▶ Stelle noch einmal hören</span> <small>(${mmss})</small></button>`;
}
/* ===== Build 13 · Schreiben (7k-b13-schreiben): Auftrag vor dem Text, Wortzähler, Selbstcheck zum Abhaken,
   Vergleich „Meine Antwort | Mögliche Lösung“, „Im Text zeigen“. Nur Darstellung: Inhalte der Pakete bleiben, wie sie
   sind. Neuer Speicherschlüssel nur für die Häkchen (lokal, daje-selbstcheck-v1). ===== */
/* Sprachmittlung oder Leseverstehen mit Lesetext? (Thema „it11-sprachmittlung“, „ecco3-leseverstehen“ …); Build 16 auch
   Schreiben Teil B („it12-scrittura“) und Kolloquium („it13-kolloquium“). */
function schreibArt(x) {
  if (!x || x.kind !== 'grammar' || !x.reading) return '';
  const m = /(?:^|-)(sprachmittlung|scrittura|leseverstehen|kolloquium)$/.exec(x.grammar?.topic || '');
  return m ? m[1] : '';
}
/* Abitur-Teile mit Bewertung 40 % Inhalt / 60 % Sprache (Selbstcheck gruppiert und mit Anteil) */
const abiGewichtet = x => ['sprachmittlung', 'scrittura', 'kolloquium'].includes(schreibArt(x));
/* Wörter zählen wie ein Textprogramm: „l’ambiente“ und „E-Mail“ zählen je als ein Wort. */
function wortZahl(t) {
  const m = String(t || '').match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu);
  return m ? m.length : 0;
}
/* Umfang aus dem Auftrag („circa 100 parole“, „etwa 100–150 Wörter“). Die erste Angabe ist der Umfang des eigenen
   Textes; die zweite („Testo tedesco: circa 281 parole“) die Länge des Ausgangstextes. Nichts erfunden: ohne Angabe
   kein Ziel. */
function wortZiel(q) {
  if (!q || q.type !== 'open_answer') return null;
  // Build 15 (L15-05): auch „180–240 parole“ / „in 130–170 parole“ ohne „circa“ und „non più di 50 parole“ (nur Obergrenze)
  const re = /(?:(?:circa|etwa|ca\.)\s*(\d{2,3})(?:\s*[–-]\s*(\d{2,3}))?|\b(\d{2,3})\s*[–-]\s*(\d{2,3}))\s*(?:parole|Wörter|words|mots)/i;
  // Build 16 (F16-16): „(Testo tedesco: circa 450 parole.)“ ist die Länge des Ausgangstextes, kein Ziel. Steht im Auftrag
  // nur sie (Kl. 13, wie im Abitur), gilt als Richtwert die Faustregel „etwa ein Drittel“ (± 20 %), gekennzeichnet.
  const quelle = /(?:testo (?:tedesco|italiano)|deutscher text|ausgangstext|text)\s*:\s*$/i;
  const finde = t => {
    const g = new RegExp(re.source, 'gi');
    let k, src = null;
    while ((k = g.exec(t))) {
      if (quelle.test(t.slice(Math.max(0, k.index - 30), k.index))) src = src || k;
      else return { m: k };
    }
    return { src };
  };
  const fp = finde(String(q.prompt || '')),
    fh = finde(String(q.promptHelp || ''));
  const m = fp.m || fh.m;
  const src = fp.src || fh.src;
  if (!m && src) {
    const n = Number(src[1] || src[3]);
    return n >= 90 ? { min: Math.round(n / 3 * 0.8 / 5) * 5, max: Math.round(n / 3 * 1.2 / 5) * 5, drittel: true } : null;
  }
  if (!m) {
    const hm = /(?:non più di|höchstens|al massimo|massimo)\s*(\d{2,3})\s*(?:parole|Wörter)/i.exec(String(q.prompt || '') + ' ' + String(q.promptHelp || ''));
    return hm ? { min: 0, max: Number(hm[1]) } : null;
  }
  const min = Number(m[1] || m[3]),
    max = Number(m[2] || m[4] || m[1] || m[3]);
  return min > 0 && max >= min ? { min, max } : null;
}
const zielText = z => (z.min === z.max ? `Ziel ca. ${z.min}` : z.min === 0 ? `höchstens ${z.max}` : `Ziel ${z.min}–${z.max}`);
/* Stand des eigenen Textes: kurz (< 30 % des Mindestumfangs, zählt nicht als abgegeben), ok (70 % … 130 %), lang. */
function wortStand(n, z) {
  if (!z) return '';
  if (n < Math.ceil(z.min * 0.3)) return 'kurz';
  if (n > z.max * 1.3) return 'lang';
  return n >= z.min * 0.7 ? 'ok' : '';
}
/* Build 15 (L15-14): eine Schreibweise für beide Zähler (unter dem Feld und in der Schreibleiste): „12 / 70–100 Wörter“. */
function wortZaehlerText(n, z) {
  if (!z) return n === 1 ? '1 Wort' : n + ' Wörter';
  return `${n} / ${z.min === z.max ? 'ca. ' + z.min : z.min === 0 ? 'höchstens ' + z.max : z.min + '–' + z.max} Wörter`;
}
function wortZaehlerHTML(q, value) {
  const z = wortZiel(q);
  const n = wortZahl(value);
  return `<p class="oa-zaehler${wortStand(n, z) ? ' is-' + wortStand(n, z) : ''}" data-oa-zaehler="${esc(q.id)}" aria-live="polite">${wortZaehlerText(n, z)}</p>`;
}
/* Build 15 (L15-05): Schreibfeld mit Zähler und Mindestumfang – Sprachmittlung/Leseverstehen und jede freie
   Grammatik-Schreibaufgabe, deren Auftrag einen Umfang nennt („180–240 parole“). Ohne Umfang: unverändert. */
function schreibFeld(x, q) {
  return !!schreibArt(x) || (!!x && x.kind === 'grammar' && q?.type === 'open_answer' && !!wortZiel(q));
}
/* Zu kurz zum Abgeben? (freie Aufgabe mit Umfang, Lernende) → { q, n, z } der ersten zu kurzen Antwort */
function oaZuKurz(x, s) {
  if (!x || x.kind !== 'grammar') return null;
  for (const q of x.questions) {
    if (!schreibFeld(x, q)) continue;
    const z = wortZiel(q);
    if (!z || !z.min) continue;
    const n = wortZahl(s.answers[q.id]);
    if (wortStand(n, z) === 'kurz') return { q, n, z, min: Math.ceil(z.min * 0.3) };
  }
  return null;
}
/* Selbstcheck aus der Erklärung „Controlla: (1) **Contenuto:** … (2) …“ bzw. „Prüfe selbst: (1) …“. Die Punkte stehen
   so im Paket; hier werden sie nur als Liste gesetzt. Gruppen nach dem ISB-Bewertungsraster der Sprachmittlung
   (Stand Juni 2024): „Inhalt und Textstruktur (40 %)“ – Inhalt, Textsorte, Situations- und Adressatenbezug –
   und „Sprache (60 %)“ – u. a. eigenständige Formulierungen, Wortwahl, Korrektheit. */
function selbstcheckParse(text) {
  const t = visibleText(String(text || '')).trim();
  const head = /^(Controlla|Prüfe selbst|Prüft selbst)\s*:\s*/i.exec(t);
  if (!head) return null;
  const parts = t.slice(head[0].length).split(/\s*\((\d)\)\s+/).filter(Boolean);
  const items = [];
  for (let i = 0; i + 1 < parts.length; i += 2) items.push(parts[i + 1].trim());
  if (items.length < 2 || parts.length % 2) return null;
  // Schlusssatz („Im Abitur zählt …“) gehört nicht zum letzten Punkt
  let note = '';
  const last = items.length - 1;
  const nm = /\s+((?:Im Abitur|All[’']esame|Nell[’']esame|Il modello mostra|Das Muster zeigt)[\s\S]*)$/.exec(items[last]);
  if (nm) (note = nm[1].trim()), (items[last] = items[last].slice(0, nm.index).trim());
  const out = items.map(s => {
    const lm = /^\*\*([^*]+?):?\*\*:?\s*/.exec(s);
    const label = lm ? lm[1].replace(/:$/, '') : '';
    // Build 16: „Lingua e stile del testo“ / „Sprache und Stil des Textes“ (B.2) prüft die Analyse, also den Inhalt
    const sprache = /eigene Worte|parole (?:tue|vostre)|^lingua(?! e stile del testo)|^sprache(?! und stil des textes)|^verknüpfung|^gesprächssprache/i.test(label);
    return { label, text: lm ? s.slice(lm[0].length) : s, grp: label && !sprache ? 'inhalt' : label ? 'sprache' : '' };
  });
  return { lang: /^Prüf/i.test(head[1]) ? 'de' : '', items: out, note };
}
const SC_KEY = 'daje-selbstcheck-v1';
function scLaden() {
  try {
    return JSON.parse(localStorage.getItem(SC_KEY) || '{}') || {};
  } catch {
    return {};
  }
}
function scHaken(lid, qid) {
  const v = scLaden()[lid]?.[qid];
  return Array.isArray(v) ? v : [];
}
function scSetzen(lid, qid, i, an) {
  const all = scLaden();
  const l = (all[lid] = all[lid] || {});
  const v = Array.isArray(l[qid]) ? l[qid] : [];
  v[i] = !!an;
  l[qid] = v;
  try {
    localStorage.setItem(SC_KEY, JSON.stringify(all));
  } catch {}
}
/* Abhakliste (interaktiv) bzw. für Lehrkraft/Beamer nur die Liste. */
function selbstcheckHTML(x, q, { lesen = false, blatt = '' } = {}) {
  const de = blatt ? blatt === 'de' : typeof instrPref !== 'undefined' && instrPref === 'de';
  const a = selbstcheckParse(q.explanation);
  const h = selbstcheckParse(q.explanationHelp);
  const sc = de && h ? h : a || h;
  if (!sc) return '';
  const lang = sc.lang || (sc === h ? 'de' : x.language);
  const itB = blatt === 'it' && lang !== 'de'; // Druck mit Anweisungen in der Zielsprache
  // Build 16: Abitur-Gewichtung (40 % / 60 %) nur ab Klasse 10 – Sprachmittlung in Klasse 8/9 ist Übung, keine Prüfung.
  const sm = abiGewichtet(x) && !(Number(x.catalog?.grade) > 0 && Number(x.catalog?.grade) < 10);
  const haken = lesen ? [] : scHaken(x.id, q.id);
  // Build 38 (P3-6): Etikett, das nur die Gruppenüberschrift wiederholt („Lingua“ unter „Lingua“), entfällt
  const item = (it, i, titel = '') => {
    const lbl = it.label && it.label.trim().toLocaleLowerCase() !== titel.trim().toLocaleLowerCase() ? it.label : '';
    const body = `<span lang="${esc(lang)}">${lbl ? `<b>${esc(lbl)}:</b> ` : ''}${rich(it.text)}</span>`;
    return lesen
      ? `<li>${body}</li>`
      : `<li><label class="oa-item"><input type="checkbox" data-oa-check="${esc(q.id)}" data-i="${i}"${haken[i] ? ' checked' : ''}>${body}</label></li>`;
  };
  const grp = (g, titel, anteil) => {
    const li = sc.items.map((it, i) => (it.grp === g ? item(it, i, titel) : '')).join('');
    return li ? `<div class="oa-grp"><p class="oa-grp-h"><b>${titel}</b>${sm ? `<span>${itB ? 'all’esame' : 'im Abitur'} ${anteil}</span>` : ''}</p><ul>${li}</ul></div>` : '';
  };
  const grouped = sc.items.every(it => it.grp);
  const list = grouped ? grp('inhalt', itB ? 'Contenuto e struttura' : 'Inhalt und Textstruktur', '40 %') + grp('sprache', itB ? 'Lingua' : 'Sprache', '60 %') : `<ul>${sc.items.map((it, i) => item(it, i)).join('')}</ul>`;
  const n = sc.items.length,
    d = sc.items.filter((_, i) => haken[i]).length;
  const other = sc === a ? q.explanationHelp : sc === h && a ? q.explanation : '';
  return `<section class="oa-check${lesen ? ' is-lesen' : ''}"><h4>${itB ? 'Controlla' : 'Prüfe selbst'}${lesen ? '' : '<small>Hake ab, was dein Text schon erfüllt.</small>'}</h4>${list}${sc.note ? `<p class="oa-note" lang="${esc(lang)}">${rich(sc.note)}</p>` : ''}${lesen ? '' : `<p class="oa-stand" data-oa-stand="${esc(q.id)}">${d} von ${n} abgehakt</p>`}${!lesen && other && sc === a ? helpToggleHTML(other) : ''}</section>`;
}
/* Build 14 (D14-11): Prüfliste je Textsorte für freies Schreiben Kl. 8–11 (E-Mail/Nachricht, Erzählung, Beschreibung/
   Präsentation, Stellungnahme). Kein neuer Inhalt je Aufgabe: die Textsorte kommt aus dem Auftrag; Aufgaben, die nur
   umformen („Riscrivi“, „in terza persona“) oder „Scrivi 5 frasi“ verlangen, bekommen keine Liste. Die Punkte sind
   allgemein gehalten und folgen den Kompetenzerwartungen „Schreiben“ im LehrplanPLUS Gymnasium Italienisch
   (Textsorte, Adressat, Aufbau, Verknüpfung, sprachliche Mittel) – eigene Zusammenstellung, kein ISB-Wortlaut. */
const TS_LISTEN = {
  mail: 'Prüfe selbst: (1) **Anrede und Gruß:** passend zur Person (Ciao …/Un abbraccio oder Gentile …/Cordiali saluti), du oder Lei durchgehend gleich. (2) **Inhalt:** Du gehst auf jeden Punkt des Auftrags ein und sagst, warum du schreibst. (3) **Verknüpfung und Formen:** Sätze verbunden (e, ma, perché, quindi); Verbformen und Endungen kontrolliert.',
  erzaehlung: 'Prüfe selbst: (1) **Aufbau:** Anfang, Mitte, Schluss; die Reihenfolge ist klar (prima, poi, dopo, alla fine). (2) **Inhalt:** Wer, wann, wo, was ist passiert – und wie war es für dich? (3) **Verknüpfung und Formen:** Zeitformen passen (Ereignisse im passato prossimo, Hintergrund im imperfetto, sobald du ihn kennst); geforderte Formen verwendet.',
  praesentation: 'Prüfe selbst: (1) **Aufbau:** Du sagst zuerst, worum es geht, dann der Reihe nach die Punkte. (2) **Inhalt:** Genug Einzelheiten, damit sich jemand ein Bild machen kann. (3) **Verknüpfung und Formen:** Abwechslung statt Wiederholung (inoltre, anche, invece); geforderte Formen verwendet.',
  stellung: 'Prüfe selbst: (1) **Meinung:** klar gesagt (secondo me, penso che …). (2) **Begründung:** mindestens zwei Gründe oder ein Beispiel (perché, per esempio, inoltre). (3) **Verknüpfung und Formen:** Schluss mit einem Satz (quindi, per questo); Verbformen kontrolliert.'
};
function textsorte(x, q) {
  if (!x || x.kind !== 'grammar' || q.type !== 'open_answer' || schreibArt(x)) return '';
  if ((Number(x.catalog?.grade) || 0) > 11) return '';
  if (typeof grQPhase === 'function' && grQPhase(q) !== 'F') return '';
  const t = String(q.prompt || '').replace(/^.*\n/s, m => (/^Leggi/.test(m) ? '' : m)).trim();
  if (/\b(riscrivi|trasforma|adegua|ricostruisci|completa|rileggi|terza persona|punto di vista|conserva|meccanicamente)\b|:\s*(noi|lei|lui|loro)\b/i.test(t)) return '';
  if (/^scrivi\s+(\d+|due|tre|quattro|cinque|sei|otto)\b/i.test(t)) return ''; // „Scrivi 5 frasi“: Sätze, keine Textsorte
  if (/\bscrivi (?:una|un[’']?|a)\s?[^.]{0,50}\b(e-?mail|mail|messaggio|lettera|cartolina)\b/i.test(t)) return 'mail';
  if (/\bscrivi una presentazione\b/i.test(t)) return 'praesentation';
  if (/\b(secondo te|la tua opinione|sei d[’']accordo|che cosa ne pensi|cosa ne pensi)\b/i.test(t)) return 'stellung';
  if (/^(racconta|che cosa hai fatto)\b/i.test(t)) return 'erzaehlung';
  if (/^(presentati|presenta|descrivi)\b|presenta i risultati/i.test(t)) return 'praesentation';
  return '';
}
/* Prüfliste der Aufgabe selbst, sonst die der Textsorte (gleiche Darstellung und Haken wie bei der Sprachmittlung) */
function tsCheckHTML(x, q, opts) {
  if (selbstcheckParse(q.explanation) || selbstcheckParse(q.explanationHelp)) return selbstcheckHTML(x, q, opts);
  const ts = textsorte(x, q);
  return ts ? selbstcheckHTML(x, { id: q.id, explanation: '', explanationHelp: TS_LISTEN[ts] }, opts) : '';
}
/* Rückmeldung zur offenen Antwort bei Sprachmittlung/Leseverstehen: Vergleich + Abhakliste. Schmal (Container unter
   400 px): Umschalter „Meine Antwort | Mögliche Lösung“ über einer Karte; breiter zwei Spalten nebeneinander. */
function oaFeedbackHTML(x, q, value) {
  const lang = q.answerLanguage || x.language;
  const model = q.modelAnswer ? `<p lang="${esc(lang)}">${rich(belegAbsatz(x, q.modelAnswer))}</p>` : '';
  const mine = String(value || '').trim();
  const check = selbstcheckHTML(x, q);
  const vergleich = model
    ? `<div class="oa-vergleich" data-oa-zeigt="loes"><div class="oa-seg" role="group" aria-label="Vergleichen"><button type="button" data-oa-zeige="mein" aria-pressed="false">Meine Antwort</button><button type="button" data-oa-zeige="loes" aria-pressed="true">Mögliche Lösung</button></div><section class="oa-mein"><h4>Deine Antwort <small>${wortZaehlerText(wortZahl(mine), null)}</small></h4><p lang="${esc(lang)}">${mine ? esc(mine).replace(/\n/g, '<br>') : '–'}</p></section><section class="oa-loes"><h4>Mögliche Lösung <small>${wortZaehlerText(wortZahl(plainRich(q.modelAnswer)), null)}</small></h4>${model}</section></div>`
    : '';
  const expl = !check && q.explanation ? `<p>${rich(visibleText(q.explanation))}</p>${q.explanationHelp ? helpToggleHTML(q.explanationHelp) : ''}` : '';
  return `<div class="listen-feedback open oa-fb"><b>Vergleiche selbst</b><small>daje bewertet freie Texte nicht automatisch.</small>${vergleich}${check}${expl}${imTextHTML(x, q)}</div>`;
}
/* „Im Text zeigen“: die Belegstelle (steht wörtlich im Lesetext, vom Inhaltstest erzwungen) markieren. */
function imTextHTML(x, q) {
  return x.reading && q.evidence && typeof q.evidence === 'string' ? `<p class="evid-row"><button type="button" class="q-help-btn evid-text" data-im-text="${esc(q.id)}">Im Text zeigen</button></p>` : '';
}
/* Build 31 (R30-04): Eingeklappter langer Auftrag (Telefon) zeigt immer den Kern – bis zum Ende des Satzes mit dem Umfang
   („scrivi un messaggio (60–80 parole).“), mindestens fünf Zeilen. Passt dann (fast) alles, wird gar nicht eingeklappt.
   Gemessen am gerenderten Text (Schriftgröße, Breite), neu bei Größenänderung. Der Umfang steht weiterhin nur einmal. */
const AUFTRAG_UMFANG = /(?:(?:circa|etwa|ca\.)\s*\d{2,3}(?:\s*[–-]\s*\d{2,3})?|\b\d{2,3}\s*[–-]\s*\d{2,3}|(?:non più di|höchstens|al massimo|massimo)\s*\d{2,3})\s*(?:parole|Wörter|words|mots)/gi;
const AUFTRAG_QUELLE = /(?:testo (?:tedesco|italiano)|deutscher text|ausgangstext|text)\s*:\s*$/i;
function auftragKlemme() {
  const card = document.querySelector('.lesson-page .auftrag-card.is-lang');
  const el = card && card.querySelector('.auftrag-p');
  if (!el) return;
  card.style.removeProperty('--auftrag-zeilen');
  card.classList.remove('ist-kurz');
  if (!matchMedia('(max-width: 699px)').matches || document.documentElement.classList.contains('is-beamer')) return;
  card.classList.add('is-messen');
  try {
    const nodes = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let text = '';
    for (let n; (n = w.nextNode()); ) nodes.push([n, text.length]), (text += n.data);
    let m,
      ziel = null;
    AUFTRAG_UMFANG.lastIndex = 0;
    while ((m = AUFTRAG_UMFANG.exec(text))) {
      // Nur die Länge des Ausgangstextes („Testo tedesco: circa 450 parole“) zählt nicht: der Richtwert steht darunter.
      if (!AUFTRAG_QUELLE.test(text.slice(Math.max(0, m.index - 30), m.index))) { ziel = m; break; }
    }
    const lh = parseFloat(getComputedStyle(el).lineHeight) || 23;
    const top = el.getBoundingClientRect().top;
    const alle = Math.round(el.scrollHeight / lh);
    let zeilen = 5;
    if (ziel) {
      const rest = text.slice(ziel.index + ziel[0].length);
      const satz = /[.!?;:](?=\s|$)/.exec(rest);
      const ende = ziel.index + ziel[0].length + (satz && satz.index < 160 ? satz.index + 1 : 0);
      const at = nodes.filter(([, o]) => o < ende).pop();
      if (at) {
        const r = document.createRange();
        r.setStart(nodes[0][0], 0);
        r.setEnd(at[0], Math.min(at[0].data.length, ende - at[1]));
        const rs = r.getClientRects();
        const unten = rs.length ? rs[rs.length - 1].bottom : top;
        zeilen = Math.max(5, Math.ceil((unten - top) / lh - 0.2));
      }
    }
    if (zeilen >= alle - 1) card.classList.add('ist-kurz');
    else card.style.setProperty('--auftrag-zeilen', String(zeilen));
  } finally {
    card.classList.remove('is-messen');
  }
}
{
  let ro = null;
  const plan = () => requestAnimationFrame(() => {
    auftragKlemme();
    const card = document.querySelector('.lesson-page .auftrag-card.is-lang');
    if (card && typeof ResizeObserver === 'function') {
      ro?.disconnect();
      let bw = card.clientWidth;
      ro = new ResizeObserver(() => card.clientWidth !== bw && ((bw = card.clientWidth), auftragKlemme()));
      ro.observe(card);
    }
  });
  addEventListener('DOMContentLoaded', () => {
    const main = document.getElementById('main');
    if (main) new MutationObserver(() => document.querySelector('.lesson-page .auftrag-card.is-lang:not([data-geklemmt])') && (document.querySelector('.lesson-page .auftrag-card.is-lang').setAttribute('data-geklemmt', ''), plan())).observe(main, { childList: true, subtree: true });
    new MutationObserver(plan).observe(document.documentElement, { attributes: true, attributeFilter: ['data-textsize', 'data-font'] });
  });
}
/* Auftrag zuerst (R13-06): auf dem iPhone (eine Spalte) steht der Auftrag vor dem langen Text; iPad und Laptop zeigen
   Text und Auftrag ohnehin nebeneinander (CSS blendet die Karte dort aus). */
function auftragHTML(x) {
  const art = schreibArt(x);
  if (!art) return '';
  const de = typeof instrPref !== 'undefined' && instrPref === 'de';
  if (art === 'sprachmittlung') {
    const q = x.questions.find(z => z.type === 'open_answer');
    if (!q) return '';
    const z = wortZiel(q);
    const p = de && q.promptHelp ? q.promptHelp : q.prompt;
    // Build 29 (Stopp-Liste Sprachmittlung/Kolloquium): langer Auftrag auf dem Handy nach fünf Zeilen eingeklappt („Ganzen Auftrag lesen“);
    // der Umfang steht nur noch am Antwortfeld (Verweis und Wortzähler) – hier nur der besondere Richtwert „ein Drittel des Textes“.
    const lang = plainRich(visibleText(p)).length > 300;
    return `<section class="auftrag-card${lang ? ' is-lang' : ''}" aria-labelledby="auftrag-h"><h2 class="eyebrow" id="auftrag-h">Zuerst den Auftrag lesen</h2><div class="auftrag-p" id="auftrag-p" lang="${de && q.promptHelp ? 'de' : esc(x.language)}">${rich(p)}</div><p class="auftrag-meta">${z && z.drittel ? `<span>Richtwert (etwa ein Drittel des Textes): ${z.min === z.max ? 'ca. ' + z.min : z.min + '–' + z.max} Wörter</span>` : ''}${lang ? '<button type="button" class="auftrag-mehr" data-auftrag-mehr aria-controls="auftrag-p" aria-expanded="false">Ganzen Auftrag lesen</button>' : ''}<a class="auftrag-go" href="#q-${esc(q.id)}" data-auftrag-q="${x.questions.indexOf(q)}">Zum Antwortfeld</a></p>${q.promptHelp && !de ? helpToggleHTML(q.promptHelp) : ''}</section>`;
  }
  const qs = x.questions;
  if (qs.length < 2) return '';
  return `<details class="auftrag-card auftrag-fragen" open><summary><span class="eyebrow">Zuerst die Fragen lesen</span> <span class="auftrag-n">${qs.length} Fragen</span></summary><ol>${qs
    .map((q, i) => `<li><button type="button" class="auftrag-q" data-auftrag-q="${i}" lang="${de && q.promptHelp ? 'de' : esc(x.language)}"><span>${esc(plainRich(visibleText(de && q.promptHelp ? q.promptHelp : q.prompt)))}</span></button></li>`)
    .join('')}</ol></details>`;
}
/* Build 24 (S23-12): Kolloquium – die Scaletta ist eine Stichwortliste. Nennt der Auftrag die Teile („divise in introduzione,
   materiale, …“), steht je Teil eine Zeile im Feld („Introduzione: “); gespeichert wird erst, was du tippst. Ein Wortzähler
   sagt bei Stichworten nichts und entfällt. null = keine Scaletta (normales Schreibfeld). */
function scalettaVorlage(q) {
  if (!q || q.type !== 'open_answer' || !/\bscaletta\b/i.test(q.prompt || '')) return null;
  const m = /divise in ([^.;:]+)/i.exec(q.prompt);
  if (!m) return '';
  const teile = m[1].split(/,\s*|\s+e\s+/).map(t => t.trim()).filter(Boolean);
  return teile.length >= 3 ? teile.map(t => t[0].toLocaleUpperCase('it') + t.slice(1) + ': ').join('\n') : '';
}
/* Build 24 (S23-20): „(ambito tematico: …)“ am Titelende als eigene kleine Zeile statt im Titel (3–4 Zeilen in Listen).
   Gibt fertiges HTML zurück. */
function titelAmbito(t) {
  const m = /^(.+?)\s*\(ambito tematico:\s*([^)]+)\)\s*$/.exec(String(t || ''));
  return m ? `${esc(m[1])} <span class="titel-ambito">ambito tematico: ${esc(m[2])}</span>` : esc(t);
}
/* Build 24 (S23-09): Wahlaufgaben („**3.1** … **3.2** …“, Teil B) als zwei eingerückte Punkte statt eines Textblocks.
   Nur Darstellung; der Wortlaut bleibt. */
function promptWahlHTML(p) {
  const teile = String(p || '').split(/(?=\*\*\d\.\d\*\*)/);
  if (teile.length < 3 || !/^\*\*\d\.1\*\*/.test(teile[1])) return rich(p);
  return `${rich(teile[0].trim())}<ul class="q-wahl">${teile.slice(1).map(t => { const m = /^\*\*(\d\.\d)\*\*\s*([\s\S]*)$/.exec(t); return `<li><b class="wahl-n">${m[1]} </b><span>${rich(m[2].trim())}</span></li>`; }).join('')}</ul>`;
}
/* Build 24 (S23-23): „Achte auf: <Thema>“ nur bei Grammatikthemen – bei den Lehrplanthemen (Feste, Geografia …) wiederholte
   die Zeile nur den Thementitel. */
function ohneGrammatikFokus(x) {
  const t = typeof grTopics === 'function' ? grTopics().find(z => z.id === x.grammar?.topic) : null;
  return !!t && EXTRA_LP.test(t.unit || '');
}
/* Build 24 (S23-03): Weblink-Hören – das Video läuft beim Anbieter. „Vor dem Hören: Lies zuerst alle Aufgaben und die Wörter“
   heißt: Überblick über alle Aufgaben und die Wörter stehen VOR den Aufgaben (auch auf dem iPhone, wo sonst nur Frage 1
   zu sehen ist). Ab 900 px stehen die Aufgaben ohnehin daneben; dort blendet CSS den Überblick aus. */
const hoerVorher = x => x.kind !== 'grammar' && x.media?.type === 'link';
function hoerVorherHTML(x) {
  if (!hoerVorher(x)) return '';
  const de = typeof instrPref !== 'undefined' && instrPref === 'de';
  const qs = x.questions;
  const fragen = qs.length > 1
    ? `<details class="auftrag-card auftrag-fragen hoer-fragen" open><summary><span class="eyebrow">Zuerst die Fragen lesen</span> <span class="auftrag-n">${plural(qs.length, 'Aufgabe', 'Aufgaben')}</span></summary><ol>${qs
        .map((q, i) => `<li><button type="button" class="auftrag-q" data-auftrag-q="${i}" lang="${de && q.promptHelp ? 'de' : esc(x.language)}"><span>${esc(plainRich(visibleText(de && q.promptHelp ? q.promptHelp : q.prompt)))}</span></button></li>`)
        .join('')}</ol></details>`
    : '';
  const n = x.vocabulary?.length || 0;
  const words = n || x.vocabularyIds?.length
    ? `<section class="tool-card hoer-woerter"><div><div class="eyebrow">Passend dazu</div><h3>Wörter zu dieser Übung</h3></div><button class="button secondary" data-portal="related-words">Wörter ansehen${n ? ' · ' + n : ''}</button></section>`
    : '';
  return fragen || words ? `<div class="hoer-vorher">${fragen}${words}</div>` : '';
}
/* Belegstelle im Text markieren: Textknoten durchlaufen, die Stelle über Knotengrenzen hinweg finden und jeden
   betroffenen Abschnitt in <mark class="evid-mark"> setzen. Gibt die erste Markierung zurück. */
function belegMarkieren(root, beleg) {
  if (!root || !beleg) return null;
  root.querySelectorAll('mark.evid-mark').forEach(m => m.replaceWith(...m.childNodes));
  root.normalize();
  const norm = s => s.replace(/[’']/g, "'").replace(/\s+/g, ' ');
  const nodes = [];
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let all = '';
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    nodes.push({ n, at: all.length });
    all += norm(n.nodeValue);
  }
  const want = norm(String(beleg).replace(/\*\*|__/g, '').trim());
  const start = all.indexOf(want);
  if (start < 0) return null;
  const end = start + want.length;
  let first = null;
  for (const { n, at } of nodes) {
    const len = n.nodeValue.length;
    const a = Math.max(start, at),
      b = Math.min(end, at + len);
    if (a >= b) continue;
    let t = n;
    if (a > at) t = t.splitText(a - at);
    if (b - a < t.nodeValue.length) t.splitText(b - a);
    const m = document.createElement('mark');
    m.className = 'evid-mark';
    t.replaceWith(m);
    m.appendChild(t);
    first = first || m;
  }
  return first;
}
function imTextZeigen(qid) {
  const x = currentLesson();
  const q = x?.questions.find(z => z.id === qid);
  if (!q?.evidence) return;
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  const card = document.querySelector('.lesson-page .reading-card .reading-body');
  const m = belegMarkieren(card, q.evidence);
  const kompakt = typeof EX_KOMPAKT !== 'undefined' && EX_KOMPAKT.matches;
  if (kompakt && window.dajeExBlatt) {
    // iPhone: Text-Blatt öffnen, darin an der Stelle markiert
    const b = document.getElementById('ex-blatt');
    if (!(b && !b.hidden && b.dataset.art === 'text')) window.dajeExBlatt.oeffnen('text', document.querySelector(`[data-im-text="${CSS.escape(qid)}"]`));
    const box = document.querySelector('#ex-blatt [data-ex-inhalt="text"]');
    const bm = belegMarkieren(box?.querySelector('.reading-body'), q.evidence);
    if (bm && box) box.scrollTop += bm.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight * 0.3;
    return;
  }
  if (!m) return;
  // Zwei Spalten: nur die mitlaufende Textspalte scrollen, die Aufgabe bleibt, wo sie ist
  const side = m.closest('.l-side');
  if (side && side.scrollHeight > side.clientHeight + 4 && getComputedStyle(side).position === 'sticky') {
    const d = m.getBoundingClientRect().top - side.getBoundingClientRect().top - side.clientHeight * 0.3;
    side.scrollBy({ top: d, behavior: ruhig });
  } else m.scrollIntoView({ block: 'center', behavior: ruhig });
}
document.addEventListener('click', e => {
  const t = e.target.closest?.('[data-im-text]');
  if (t) return imTextZeigen(t.dataset.imText);
  const z = e.target.closest?.('[data-oa-zeige]');
  if (z) {
    const v = z.closest('.oa-vergleich');
    v.dataset.oaZeigt = z.dataset.oaZeige;
    v.querySelectorAll('[data-oa-zeige]').forEach(b => b.setAttribute('aria-pressed', String(b === z)));
    return;
  }
  // Build 15 (L15-10): „Ganzer Auftrag“ in der Aufgabe springt zur Auftragskarte oben (kein Hash-Wechsel)
  const mehr = e.target.closest?.('[data-auftrag-mehr]');
  if (mehr) {
    const offen = mehr.closest('.auftrag-card').classList.toggle('is-offen');
    mehr.setAttribute('aria-expanded', String(offen));
    mehr.textContent = offen ? 'Auftrag einklappen' : 'Ganzen Auftrag lesen';
    return;
  }
  if (e.target.closest?.('[data-auftrag-oben]')) {
    e.preventDefault();
    const card = document.querySelector('.lesson-page .auftrag-card');
    if (card?.classList.contains('is-lang') && !card.classList.contains('is-offen')) card.querySelector('[data-auftrag-mehr]')?.click();
    card?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    if (card) card.setAttribute('tabindex', '-1'), card.focus({ preventScroll: true });
    return;
  }
  const a = e.target.closest?.('[data-auftrag-q]');
  if (a) {
    e.preventDefault();
    const i = Number(a.dataset.auftragQ);
    const form = document.getElementById('listening-form');
    if (form?.classList.contains('focus') && typeof showFocus === 'function') showFocus(i);
    const fs = form?.querySelectorAll('fieldset.q')[i];
    if (!fs) return;
    fs.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    // Antwortfeld: Fokus nur ohne Bildschirmtastatur (sonst springt sie ungefragt auf)
    const ta = fs.querySelector('textarea[data-listen-answer]');
    if (ta && matchMedia('(hover: hover) and (pointer: fine)').matches) ta.focus({ preventScroll: true });
    else fs.setAttribute('tabindex', '-1'), fs.focus({ preventScroll: true });
    return;
  }
  const k = e.target.closest?.('[data-oa-trotzdem]');
  if (k && typeof oaTrotzdem === 'function') oaTrotzdem();
});
document.addEventListener('change', e => {
  const c = e.target.closest?.('[data-oa-check]');
  if (!c) return;
  const x = currentLesson();
  if (!x) return;
  scSetzen(x.id, c.dataset.oaCheck, Number(c.dataset.i), c.checked);
  const box = c.closest('.oa-check');
  const all = box.querySelectorAll('[data-oa-check]');
  const st = box.querySelector('[data-oa-stand]');
  if (st) st.textContent = `${[...all].filter(i => i.checked).length} von ${all.length} abgehakt`;
  window.dajeHaptik?.('auswahl');
});
/* Wortzähler beim Tippen; Antwortfeld wächst mit (kein Scrollen im Feld; field-sizing fehlt in älterem Safari). */
document.addEventListener('input', e => {
  const t = e.target;
  if (!t.matches?.('textarea[data-listen-answer]')) return;
  const p = document.querySelector(`[data-oa-zaehler="${CSS.escape(t.dataset.listenAnswer)}"]`);
  if (t.closest('.oa-schreib') && t.scrollHeight > t.clientHeight + 2) t.style.height = t.scrollHeight + 2 + 'px';
  if (!p) return;
  const x = currentLesson();
  const q = x?.questions.find(z => z.id === t.dataset.listenAnswer);
  const z = wortZiel(q);
  const n = wortZahl(t.value);
  const txt = wortZaehlerText(n, z);
  if (p.textContent !== txt) p.textContent = txt;
  ['kurz', 'ok', 'lang'].forEach(k => p.classList.toggle('is-' + k, wortStand(n, z) === k));
  p.closest('fieldset')?.querySelector('.oa-kurz')?.remove();
});
/* Zu kurzer Text beim Korrigieren: Hinweis direkt am Feld (statt Meldung, die man übersieht), Fokus zurück ins Feld. */
function oaKurzHinweis(k) {
  const fs = document.getElementById('q-' + k.q.id);
  const form = document.getElementById('listening-form');
  if (form?.classList.contains('focus') && fs && !fs.classList.contains('is-current') && typeof showFocus === 'function') showFocus(Number(fs.dataset.index));
  if (!fs) return toast(`Dein Text ist noch sehr kurz (${k.n} von ca. ${k.z.min} Wörtern).`);
  fs.querySelector('.oa-kurz')?.remove();
  const p = document.createElement('div');
  p.className = 'oa-kurz';
  p.setAttribute('role', 'alert');
  p.innerHTML = `<p><b>Noch nicht fertig.</b> <span>Dein Text hat erst ${k.n === 1 ? '1 Wort' : k.n + ' Wörter'} (${zielText(k.z)}). Als abgegeben zählt er ab etwa ${k.min} Wörtern.</span></p><p class="retry-row"><button type="button" class="button secondary" data-oa-trotzdem>Trotzdem Lösung ansehen</button></p>`;
  (fs.querySelector('[data-oa-zaehler]') || fs.querySelector('.q-options')).after(p);
  fs.querySelector('[data-oa-zaehler]')?.classList.add('is-kurz');
  const ta = fs.querySelector('textarea[data-listen-answer]');
  p.scrollIntoView({ block: 'nearest' });
  if (ta && matchMedia('(hover: hover) and (pointer: fine)').matches) ta.focus({ preventScroll: true });
}
/* „Trotzdem Lösung ansehen“: Lösung und Abhakliste zeigen, aber nichts als Ergebnis speichern (wie „Noch nicht fertig“). */
function oaTrotzdem() {
  const x = currentLesson(),
    s = lessonProgress();
  const k = x && oaZuKurz(x, s);
  if (!k) return checkListening();
  s.checked = true;
  s.openResult = { correct: 0, total: 0, answered: 0, kurz: { n: k.n, min: k.z.min, max: k.z.max }, at: new Date().toISOString() };
  persistPortal();
  renderListening();
  document.getElementById('q-' + k.q.id)?.querySelector('.oa-fb')?.scrollIntoView({ block: 'start' });
}
const langesWort = (c, n) => typeof c === 'string' && c.split(/[\s-]+/).some(w => w.length > n);
const tfKarten = q =>
  q.columns.length > 3 ||
  (q.columns.length === 3 &&
    (q.rows.some(r => typeof r[0] === 'string' && r[0].length > 12) || q.rows.flat().some(c => (typeof c === 'string' ? c.length > 14 : c.acceptedAnswers[0].length > 7)) || q.rows.some(r => r.slice(1).some(c => langesWort(c, 7))))) ||
  (q.columns.length === 2 && q.rows.flat().some(c => langesWort(c, 14)));
function questionHTML(x, q, index, state) {
  const value = state.answers[q.id] ?? '';
  const correct = state.checked && TheisContent.assessAnswer(q, value);
  const score = state.checked ? TheisContent.scoreAnswer(q, value) : { got: 0, max: 0, units: {} };
  const optionState = id => {
    if (!state.checked) return '';
    const right =
      q.type === 'single_choice'
        ? id === q.correctOptionId
        : q.type === 'true_false_ng'
          ? id === q.answer
          : id === (q.answer ? 'true' : 'false');
    // Erstes Prüfen (Lernende): nur die eigene Wahl markieren; die richtige Antwort erst mit der Lösung
    if (right) return value === id || solutionOpen(state) ? 'is-correct' : '';
    return value === id ? 'is-wrong' : '';
  };
  const option = (id, text) =>
    `<label class="opt ${optionState(id)}"><input type="radio" name="${q.id}" value="${id}" data-listen-answer="${q.id}" ${value === id ? 'checked' : ''}><span class="opt-mark" aria-hidden="true"></span><span class="opt-text">${rich(text)}</span></label>`;
  const parts = answerParts(value);
  const mark = ok => (state.checked ? (ok ? ' is-correct' : ' is-wrong') : '');
  // Fast richtig (Akzent, ein Buchstabe): Hinweis an der Lücke, zählt weiter als falsch (S4: erst Hinweis, dann Lösung)
  const near = state.checked ? nearMap(q, parts, value) : {};
  const nearCls = id => (near[id] ? ' is-near' : '');
  // Build 9 (S9-15): nach dem Prüfen tragen falsche Lücken ihre Nummer; Lösungsliste und Hinweise („Lücke 4“) zeigen darauf.
  const gapNo = (n, ok) => (state.checked && !ok ? `<sup class="gap-n" aria-hidden="true">${n}</sup>` : '');
  // Build 37 (D36-05): Ziffer und Lücke im Fließtext untrennbar (<span class="gap-paar">, nowrap) – vorher fiel der Umbruch
  // dazwischen und die Ziffer stand allein am Ende der Zeile davor. Die Listenform (gapZeilen) bleibt ohne Hülle.
  const mitNr = (n, ok, html, liste) => (state.checked && !ok ? (liste ? gapNo(n, ok) + html : `<span class="gap-paar">${gapNo(n, ok)}${html}</span>`) : html);
  let field;
  if (q.type === 'single_choice') field = optOrder(q).map(o => option(o.id, o.text)).join('');
  else if (q.type === 'true_false') field = option('true', 'Richtig') + option('false', 'Falsch');
  else if (q.type === 'multiple_choice') {
    const chosen = String(value).split(',').filter(Boolean);
    field =
      '<p class="q-hint">Mehrere Antworten sind richtig.</p>' +
      optOrder(q)
        .map(o => {
          const st = state.checked
            ? q.correctOptionIds.includes(o.id)
              ? chosen.includes(o.id) || solutionOpen(state) ? ' is-correct' : ''
              : chosen.includes(o.id)
                ? ' is-wrong'
                : ''
            : '';
          return `<label class="opt${st}"><input type="checkbox" name="${q.id}" value="${o.id}" data-listen-multi="${q.id}" ${chosen.includes(o.id) ? 'checked' : ''}><span class="opt-mark box" aria-hidden="true"></span><span class="opt-text">${rich(o.text)}</span></label>`;
        })
        .join('');
  } else if (q.type === 'matching') field = ixMatchingHTML(x, q, parts, state);
  else if (q.type === 'ordering') field = ixOrderingHTML(x, q, parts, state);
  else if (q.type === 'gap_fill') {
    // Wortkasten: alle Lösungen (erste Schreibweise) und Zusatzwörter, alphabetisch.
    // Groß-/Kleinschreibung zählt nicht: „Hai“ und „hai“ sind ein Wort im Kasten (die kleingeschriebene Form bleibt).
    // Build 12 (FD-01): Wörter am Satzanfang stehen im Kasten klein (sonst verraten Großbuchstaben Lösung und Ablenker);
    // Eigennamen und Abkürzungen bleiben groß (ixKlein). Bewertung unverändert (ohne Groß-/Kleinschreibung).
    const bankMap = new Map();
    const bankN = new Map(); // Build 26: wie oft ein Wort im Kasten vorkommt (Lösungen + Zusatzwörter) – so oft darf es eingesetzt werden
    // Build 25 (N25-14): Ordnen mit Buchstaben (nur einzelne Großbuchstaben A–J) – Chips groß wie die Abschnitte, Zeile bricht um
    const bankAll = q.wordBank ? [...q.gaps.map(g => g.acceptedAnswers[0]), ...(q.extraWords || [])] : [];
    const buchstaben = bankAll.length > 1 && bankAll.every(w => /^\p{Lu}$/u.test(w));
    if (q.wordBank)
      bankAll.forEach(w0 => {
        const w = buchstaben ? w0 : ixKlein(w0, x);
        const k = w.toLocaleLowerCase();
        bankN.set(k, (bankN.get(k) || 0) + 1);
        if (!bankMap.has(k) || (bankMap.get(k) !== k && w === k)) bankMap.set(k, w);
      });
    const bank = [...bankMap.values()].sort((a, b) => a.localeCompare(b));
    // Build 12 (S12-06): Lückenbreite im Wortkasten nach dem längsten Wort des Kastens (gleich für alle Lücken, verrät nichts)
    const bankCh = bank.length ? gapCh(bank) : 0;
    // Build 13 (UI13-07): eine Breite je Aufgabe – auch ohne Wortkasten nach der längsten Lösung der ganzen Aufgabe,
    // sonst verrät die Lückenbreite die Antwort (Artikel 57 px, Inhaltswort 140 px).
    const qAns = q.gaps.flatMap(g => g.acceptedAnswers);
    const qCh = bankCh || gapCh(qAns);
    const qShort = !bank.length && gapSize(qAns) === 3;
    const gapUnits = TheisContent.singleUseGaps?.(q) ? TheisContent.scoreAnswer(q, JSON.stringify(parts)).units : null;
    const gap = (id, n, satz) => {
      const g = q.gaps.find(v => v.id === id);
      const val = ownPart(parts, id) ? parts[id] : '';
      // Build 26: bei Ordnen mit Buchstaben zählt ein Buchstabe nur an einer Stelle (wie scoreAnswer)
      const ok = gapUnits ? !!gapUnits[id] : sameAnswer(g.acceptedAnswers, val);
      return mitNr(n, ok, `<input class="gap${qShort ? ' gap-short' : ''}${mark(ok)}${nearCls(id)}" data-listen-part="${q.id}" data-part="${id}"${satz ? ' data-satz' : ''} value="${esc(val)}" maxlength="80" size="${gapSize(qAns)}" style="--gap-ch:${gapChFest(qCh, val, state.checked)}" lang="${x.language}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" aria-label="Lücke ${n}">`, gfListe);
    };
    // Build 26: Lückentext mit **fett**/*kursiv* (gapHTML: erst escapen, dann auszeichnen) statt wörtlicher Sternchen
    const satzAnf = {};
    for (const m of q.text.matchAll(GAP_MARK)) satzAnf[m[1]] = SATZ_ANFANG.test(q.text.slice(0, m.index).replace(GAP_MARK, 'x').replace(/\*/g, ''));
    const gfListe = gapListe(q.text);
    const html = gapHTML(q.text, (id, n) => gap(id, n, satzAnf[id]), !gfListe);
    const liste = gfListe;
    // Build 12 (FD-11): „Alcune parole si usano più volte“ – benutzte Wörter nicht ausgrauen
    // Build 26 (B24-offen): benutzte Wörter sind gesperrt (nicht nur grau), bis sie aus der Lücke entfernt werden
    const usedVals = q.gaps.map(g => (ownPart(parts, g.id) ? ixNorm(parts[g.id]) : '')).filter(Boolean);
    const reuse = q.reuse === true || /più volte|mehrmals|mehrfach|more than once|plusieurs fois/i.test(`${q.prompt} ${q.promptHelp || ''}`);
    field = `${bank.length ? `<p class="q-hint ix-hint-breit">Tippe ein Wort an oder ziehe es in die Lücke. Du kannst auch selbst schreiben.</p><p class="q-hint ix-hint-schmal">Tippe auf eine Lücke und wähle das Wort. Du kannst auch selbst schreiben.</p><div class="word-bank${buchstaben ? ' is-buchstaben' : ''}"${reuse ? ' data-reuse' : ''} lang="${x.language}">${bank.map(w => { const nW = bankN.get(w.toLocaleLowerCase()) || 1; const used = !reuse && usedVals.filter(v => v === ixNorm(w)).length >= nW; return `<button type="button" class="wb-chip${used ? ' is-used' : ''}" data-ix-word="${esc(w)}" data-ix-n="${nW}"${used ? ' aria-disabled="true"' : ''}>${esc(w)}</button>`; }).join('')}</div>` : ''}<p class="gap-text${liste ? ' is-liste' + (/--gap-ch:\s*\d\d/.test(html) ? ' gl-weit' : '') : ''}" lang="${x.language}">${liste ? gapZeilen(html) : html}</p>`;
  } else if (q.type === 'true_false_ng')
    field = option('true', 'Richtig') + option('false', 'Falsch') + option('not_given', 'Nicht im Text');
  else if (q.type === 'word_select') {
    const chosen = String(value).split(',').filter(Boolean);
    field =
      '<p class="q-hint">Wähle alle Wörter, die du hörst.</p><div class="word-chips">' +
      q.options
        .map(o => {
          const st = state.checked ? (q.correctOptionIds.includes(o.id) ? (chosen.includes(o.id) || solutionOpen(state) ? ' is-correct' : '') : chosen.includes(o.id) ? ' is-wrong' : '') : '';
          return `<label class="chip-opt${st}"><input type="checkbox" name="${q.id}" value="${o.id}" data-listen-multi="${q.id}" ${chosen.includes(o.id) ? 'checked' : ''}><span lang="${x.language}">${rich(o.text)}</span></label>`;
        })
        .join('') +
      '</div>';
  } else if (q.type === 'gap_choice')
    // Build 37 (D36-15): kurze Zeilen mit je einer Lücke („il / la / lo parco“) als Liste – ab 700 px zweispaltig (CSS .gc-liste)
    field = `${gcReihe(q) ? '<div class="gc-rahmen">' : ''}<p class="gap-text${gcListe(q.text) ? ' gc-liste' : ''}${gcReihe(q) ? ' gc-reihe' + (q.gaps.some(g => g.options.length > 3 || g.options.join('').length > 6) || String(q.text).split('\n').some(l => plainRich(l.replace(GAP_MARK, '')).trim().length > 10) ? ' gc-lang' : '') : ''}" ${gcListe(q.text) ? `style="--gc-b: ${gcBreite(q)}ch"` : ''} lang="${x.language}">${gcZeilen(gapHTML(q.text, (id, n) => {
      const g = q.gaps.find(v => v.id === id);
      const val = ownPart(parts, id) ? parts[id] : '';
      return mitNr(n, val === g.answer, ixChoiceGap(q, id, n, val, val === g.answer, state.checked));
    }, true), gcReihe(q))}</p>${gcReihe(q) ? '</div>' : ''}`;
  else if (q.type === 'note_fill') {
    const qAns = q.gaps.flatMap(g => g.acceptedAnswers);
    const html = gapHTML(q.text, (id, n) => {
      const g = q.gaps.find(v => v.id === id);
      const val = ownPart(parts, id) ? parts[id] : '';
      return mitNr(n, sameAnswer(g.acceptedAnswers, val), `<input class="gap${gapSize(qAns) === 3 ? ' gap-short' : ''}${mark(sameAnswer(g.acceptedAnswers, val))}${nearCls(id)}" data-listen-part="${q.id}" data-part="${id}" value="${esc(val)}" maxlength="80" size="${gapSize(qAns)}" style="--gap-ch:${gapChFest(gapCh(qAns), val, state.checked)}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" aria-label="Lücke ${n}">`);
    });
    field = `<ul class="note-lines" lang="${x.language}">${html.split('\n').filter(l => l.trim()).map(l => `<li>${l}</li>`).join('')}</ul>`;
  } else if (q.type === 'error_correction') {
    const qAns = q.errors.flatMap(e => e.acceptedAnswers);
    field =
      '<p class="q-hint">Die durchgestrichenen Wörter sind falsch. Schreibe das richtige Wort.</p>' +
      `<p class="gap-text ec-text" lang="${x.language}">${gapHTML(q.text, (id, n) => {
        const e = q.errors.find(v => v.id === id);
        const val = ownPart(parts, id) ? parts[id] : '';
        return `<span class="ec"><s>${esc(e.wrong)}</s> <input class="gap${gapSize(qAns) === 3 ? ' gap-short' : ''}${mark(TheisContent.assessAnswer({ type: 'error_correction', errors: [e] }, JSON.stringify({ [id]: val })))}${nearCls(id)}" data-listen-part="${q.id}" data-part="${id}" value="${esc(val)}" maxlength="80" size="${gapSize(qAns)}" style="--gap-ch:${gapChFest(gapCh(qAns), val, state.checked)}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" aria-label="Korrektur ${n}"></span>`;
      }, true)}</p>`;
  } else if (q.type === 'table_fill')
    // Build 48: auf dem Handy eine Karte je Zeile (CSS .tf-karten), wenn die Tabelle sonst seitlich scrollt oder Wörter zerreißt
    field = `<div class="tbl-wrap"><table class="fill-table${tfKarten(q) ? ' tf-karten' : ''}" lang="${x.language}"><thead><tr>${q.columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${q.rows
      .map(
        r =>
          `<tr>${r
            .map((c, k) => {
              if (typeof c === 'string') return `<td data-label="${esc(q.columns[k])}"${/^-\S{1,12}$|^\S{1,12}-$/.test(c.trim()) ? ' class="tf-affix"' : ''}>${esc(c)}</td>`; // „-zione“, „in-“: nie am Bindestrich umbrechen (AL-19)
              const val = ownPart(parts, c.id) ? parts[c.id] : '';
              return `<td data-label="${esc(q.columns[k])}"><input class="gap cell${mark(sameAnswer(c.acceptedAnswers, val))}${nearCls(c.id)}" data-listen-part="${q.id}" data-part="${c.id}" value="${esc(val)}" maxlength="80" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" aria-label="${esc(q.columns[k])}"></td>`;
            })
            .join('')}</tr>`
      )
      .join('')}</tbody></table></div>`;
  else if (q.type === 'categorize' || q.type === 'speaker_match')
    field = (q.type === 'categorize' ? seededOrder(q.items, q.id) : q.items)
      .map(it => {
        const val = ownPart(parts, it.id) ? parts[it.id] : '';
        return `<div class="cat-row${q.categories.length > 4 && q.categories.every(k => String(k.label).length <= 10) ? ' sind-kurz' : ''}${mark(val === it.category)}" data-cat-item="${esc(it.id)}"><span class="cat-text" lang="${x.language}">${rich(it.text)}</span><span class="cat-opts">${q.categories
          .map(c => `<label class="cat-opt"><input type="radio" name="${q.id}-${it.id}" value="${c.id}" data-listen-part="${q.id}" data-part="${it.id}" ${val === c.id ? 'checked' : ''}><span>${esc(c.label)}</span></label>`)
          .join('')}</span></div>`;
      })
      .join('');
  else if (q.type === 'sentence_completion')
    field = q.items
      .map((it, n) => {
        const val = ownPart(parts, it.id) ? parts[it.id] : '';
        // Build 14 (D14-01): auch verbotene/fehlende Teile (domani → il giorno dopo, Agens mit „da“) zählen
        const chk = TheisContent.completionCheck ? TheisContent.completionCheck(it, val, q) : { ok: it.acceptedAnswers.some(a => TheisContent.containsKey(val, a, it.start)) };
        return `<label class="sc-row${mark(chk.ok)}"><span class="sc-start" lang="${x.language}">${rich(it.start)}</span><textarea class="sc-input" rows="1" data-listen-part="${q.id}" data-part="${it.id}" maxlength="200" lang="${x.language}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="next" aria-label="Satz ${n + 1} ergänzen">${esc(val)}</textarea></label>${state.checked && !chk.ok && val ? scHintHTML(it, chk, x.language) : ''}`;
      })
      .join('');
  else if (q.type === 'open_answer') {
    // Build 12: Antwortsprache kann von der Paketsprache abweichen (Sprachmittlung IT→DE: Antwort auf Deutsch).
    field = schreibFeld(x, q)
      ? // Build 13: Schreibfeld mit Wortzähler („54 Wörter · Ziel ca. 100“), Antwortsprache im Namen, wächst mit
        `<label class="field answer-field oa-schreib"><span>Deine Antwort${schreibArt(x) === 'sprachmittlung' ? ` <small>${{ de: '(auf Deutsch)', it: '(auf Italienisch)' }[q.answerLanguage || x.language] || '(' + esc(portalLang(q.answerLanguage || x.language)) + ')'}</small>` : ''}</span><textarea data-listen-answer="${q.id}" rows="${Math.min(8, Math.max(3, q.lines || 4))}" maxlength="3000" lang="${esc(q.answerLanguage || x.language)}" autocorrect="off" spellcheck="false"${scalettaVorlage(q) === null ? ` aria-describedby="oa-z-${esc(q.id)}"` : ''}>${esc(value || scalettaVorlage(q) || '')}</textarea></label>${scalettaVorlage(q) === null ? wortZaehlerHTML(q, value).replace('<p ', `<p id="oa-z-${esc(q.id)}" `) : ''}`
      : `<label class="field answer-field"><span>Deine Antwort</span><textarea data-listen-answer="${q.id}" rows="${Math.min(8, Math.max(3, q.lines || 4))}" maxlength="3000" lang="${esc(q.answerLanguage || x.language)}" autocorrect="off" spellcheck="false">${esc(value)}</textarea></label>`;
    // Build 13 (R13-17): „Text ohne Leerzeichen“ (Lesetext mit langen Ketten ohne Leerzeichen) heißt 170 Wörter neu
    // abtippen – auf dem Handy viel Tipparbeit, wenig Sprachlernen. Dort (CSS, < 700 px) stattdessen: Wortgrenzen im
    // Kopf finden, dann die Lösung aufdecken und vergleichen. iPad/Computer mit Tastatur: unverändert.
    if (x.reading?.text && /\S{60,}/.test(x.reading.text) && q.modelAnswer && !state.checked)
      field += `<div class="oa-handy"><p>Auf dem Handy: Lies den Text halblaut und finde die Wortgrenzen im Kopf. Dann deck die Lösung auf und vergleiche. Abtippen geht am iPad oder Computer.</p><details><summary>Lösung ansehen</summary><p lang="${esc(x.language)}">${rich(belegAbsatz(x, q.modelAnswer))}</p></details></div>`;
  }
  else
    field = `<label class="field answer-field"><span>Deine Antwort</span><input class="${near._ ? 'is-near' : ''}" data-listen-answer="${q.id}" value="${esc(value)}" maxlength="1000" lang="${x.language}" autocomplete="off" autocorrect="off" placeholder="Kurz antworten"></label>`;
  const key =
    isTeacher() && (teacherKeyVisible || (window.bmVgl && window.bmVgl.aktiv(x))) // Build 36: beim Vergleichen am Beamer verdeckt bis zum Aufdecken
      ? q.type === 'open_answer' && schreibArt(x)
        ? // Build 13 (R13-12): Musterlösung und Prüfpunkte direkt unter dem Auftrag, gesetzt wie in der App
          `<div class="q-key oa-key"><b>Mögliche Lösung</b><div lang="${esc(q.answerLanguage || x.language)}">${rich(belegAbsatz(x, q.modelAnswer) || '–')}</div>${selbstcheckHTML(x, q, { lesen: true })}</div>`
        : q.type === 'open_answer' && textsorte(x, q)
        ? `<div class="q-key oa-key"><b>Mögliche Lösung</b><div lang="${esc(q.answerLanguage || x.language)}">${rich(belegAbsatz(x, q.modelAnswer) || '–')}</div>${tsCheckHTML(x, q, { lesen: true })}</div>`
        : q.type === 'ordering' && window.dajeOrdSatz && window.dajeOrdSatz(q)
        ? // Build 40 (P2-4): Satzbausteine – der fertige Satz statt „1. Giulia · 2. è · …“ (Lehrkraft-Ansicht und Beamer)
          `<div class="q-key"><b>Lösung:</b> <span lang="${esc(x.language)}">${esc(window.dajeOrdSatz(q))}</span></div>`
        : q.type === 'ordering'
        ? // Textabschnitte: eine Zeile je Abschnitt, in der richtigen Reihenfolge
          `<div class="q-key"><b>Lösung:</b><ol class="q-key-ord" lang="${esc(x.language)}">${q.items.map(it => `<li>${esc(String(it.text).replace(/\*\*/g, ''))}</li>`).join('')}</ol></div>`
        : `<div class="q-key"><b>Lösung:</b> ${esc(solutionText(q))}${q.type === 'short_answer' ? `<br><span class="muted">Weitere Varianten: ${esc(q.acceptedAnswers.join(' / '))}</span>` : ''}</div>`
      : '';
  // Hören: Die Erklärung nennt meist die Belegstelle, also die Lösung – beim ersten Prüfen mit hinter „Lösung zeigen“.
  const explHTML = !String(visibleText(q.explanation) || '').trim() && !q.explanationHelp ? '' : `<p${q.explanationHelp ? ` lang="${x.language}"` : ''}>${timeLinks(rich(visibleText(q.explanation)))}</p>${q.explanationHelp ? helpToggleHTML(q.explanationHelp) : ''}`;
  const hideExpl = state.checked && !correct && x.kind !== 'grammar' && !solutionOpen(state);
  const feedback = state.checked && q.type === 'open_answer' && schreibArt(x)
    ? oaFeedbackHTML(x, q, value)
    : state.checked && q.type === 'open_answer'
    ? `<div class="listen-feedback open"><b>Mögliche Lösung</b>${q.modelAnswer ? `<p lang="${esc(q.answerLanguage || x.language)}">${rich(belegAbsatz(x, q.modelAnswer))}</p>` : ''}<small>Vergleiche deine Antwort selbst mit der möglichen Lösung.</small>${x.kind === 'grammar' && x.grammar?.topicTitle && !ohneGrammatikFokus(x) ? `<p class="oa-focus"><b>Achte auf:</b> <span lang="${x.language}">${esc(x.grammar.topicTitle)}</span></p>` : '' /* Build 9 (FD-14): ein Prüfpunkt für den Selbstvergleich */}${tsCheckHTML(x, q) /* Build 14 (D14-11) */}${textsorte(x, q) && /^Controlla\s*:/.test(q.explanation || '') /* die allgemeine „Controlla: …“-Zeile ersetzt die Liste der Textsorte */ ? '' : `${q.explanation ? `<p>${timeLinks(rich(visibleText(q.explanation)))}</p>` : ''}${q.explanationHelp ? helpToggleHTML(q.explanationHelp) : ''}`}</div>`
    : state.checked
    ? `<div class="listen-feedback ${correct ? 'correct' : score.got ? 'partial' : 'wrong'}"><b>${correct ? 'Richtig erkannt' : score.got ? 'Teilweise richtig' : value ? 'Noch nicht erkannt' : 'Noch keine Antwort'}</b>${score.max > 1 ? ` <span class="fb-score">${score.got} / ${score.max}</span>` : ''}${correct ? '' : nearListHTML(q, near)}${correct || !solutionOpen(state) ? '' : solutionListHTML(q, score, x.language)}${hideExpl ? '' : explHTML}${correct || explHTML ? '' : ruleLineHTML(x)}${correct || solutionOpen(state) ? '' : solutionRevealHTML(q, score, x.language, hideExpl ? explHTML : '')}${correct ? '' : evidenceHTML(x, q)}${hideExpl ? '' : imTextHTML(x, q)}${q.type === 'short_answer' && !correct ? '<small>Andere passende Formulierungen sind möglich. Vergleiche selbst mit der Musterlösung.</small>' : ''}</div>`
    : '';
  const phase = q.prompt.match(QUESTION_PHASE);
  const prompt = phase ? q.prompt.slice(phase[0].length) : q.prompt;
  // Build 12 (S12-07): „Arbeitsanweisungen: Deutsch“ gilt auch für die Anweisung selbst. Die deutsche Fassung steht
  // als Hauptanweisung da, die italienische klein darunter (kein „Auf Deutsch“-Knopf mehr nötig).
  const deFirst = !!q.promptHelp && typeof instrPref !== 'undefined' && instrPref === 'de';
  const promptHTML = deFirst
    ? `<div class="q-prompt" lang="de">${rich(hilfeDaneben(q))}</div><div class="q-prompt-ziel" lang="${esc(x.language)}">${rich(prompt)}</div>`
    : `<div class="q-prompt">${promptWahlHTML(prompt)}</div>`;
  // Build 15 (L15-10): Sprachmittlung – der Auftrag steht auf dem iPhone schon ganz oben (auftragHTML). In der Aufgabe
  // dann nur ein kurzer Verweis „Auftrag oben · 70–100 Wörter“; wo die Karte fehlt (iPad/Laptop mit Textspalte), bleibt der
  // ganze Auftrag hier (CSS „Build 15 · Lernpfad“).
  const ref = schreibArt(x) === 'sprachmittlung' && q.type === 'open_answer' && x.questions.find(z => z.type === 'open_answer') === q;
  // Build 29 (Stopp-Liste): der Umfang steht einmal – im Wortzähler am Feld („0 / 70–100 Wörter“), nicht noch im Verweis
  const refHTML = ref ? `<p class="auftrag-ref"><span>Auftrag oben</span> <a href="#auftrag-h" data-auftrag-oben>Ganzer Auftrag</a></p>` : '';
  return `<fieldset class="q${index === focusIndex ? ' is-current' : ''}${ref ? ' hat-auftrag' : ''}" id="q-${esc(q.id)}" data-index="${index}"><legend class="sr-only">Frage ${index + 1}: ${deFirst ? `<span lang="de">${esc(hilfeDaneben(q))}</span>` : `<span lang="${esc(x.language)}">${esc(plainRich(q.prompt))}</span>`}</legend>
    <div class="q-head" aria-hidden="true"><span class="q-num">${index + 1}</span><div><div class="q-type">${phase ? `<span class="q-phase">${esc(phase[1])}</span>` : ''}${LISTENING_FORMAT_LABELS[q.type]}</div>${promptHTML}</div></div>${refHTML}
    ${q.promptHelp && !deFirst ? helpToggleHTML(hilfeDaneben(q)) : ''}${q.type === 'open_answer' ? key : ''}<div class="q-options">${field}</div>${q.type === 'open_answer' ? '' : key}${feedback}</fieldset>`;
}
/* Build 12 (FD-03 a): Grammatikaufgabe ohne eigene Erklärung, falsch oder teilweise richtig → Verweis auf den Merkkasten
   des Themas als Hinweis vor der Lösung. Öffnet auf dem Handy das Halbblatt, mittel das Seitenblatt, breit die linke Spalte. */
function ruleLineHTML(x) {
  if (x.kind !== 'grammar' || !x.grammar?.topicTitle || !grammarRuleOf(x)) return '';
  return `<p class="fb-rule"><button type="button" class="fb-rule-btn" data-rule-jump>Regel: Merkkasten · <span lang="${esc(x.language)}">${esc(x.grammar.topicTitle)}</span></button></p>`;
}
document.addEventListener('click', e => {
  if (!e.target.closest?.('[data-rule-jump]')) return;
  const wide = typeof EX_KOMPAKT === 'undefined' || (!EX_KOMPAKT.matches && !EX_SEITENBLATT.matches);
  const fold = document.querySelector('.lesson-page .rule-fold');
  if (wide && fold && fold.getClientRects().length) {
    fold.open = true;
    fold.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    fold.querySelector('summary')?.focus({ preventScroll: true });
    return;
  }
  const kapsel = document.querySelector('#ex-werkzeuge [data-ex-blatt="regel"]:not([hidden])'); // Build 15: vorher .ex-kapsel (gibt es seit Build 12 nicht mehr)
  if (kapsel) {
    if (document.body.classList.contains('ex-blatt-offen') && document.getElementById('ex-blatt')?.dataset.art === 'regel') return;
    kapsel.click();
  } else if (fold) {
    fold.open = true;
    fold.scrollIntoView({ block: 'start' });
  }
});
/* Hilfe in der Muttersprache: Anweisung bzw. Merkkasten bleiben in der Zielsprache, ein Tipp zeigt die deutsche Fassung. */
function helpToggleHTML(text) {
  return `<div class="q-help-row"><button type="button" class="q-help-btn" data-help-toggle aria-expanded="false">Auf Deutsch</button><p class="q-help" lang="de" hidden>${rich(text)}</p></div>`;
}
/* Sprache des Merkkastens: zuletzt gewählte (gemerkt), sonst nach „Arbeitsanweisungen“ in den Einstellungen. */
const RULE_LANG_KEY = 'daje-merkkasten-sprache-v1';
function ruleLangPref() {
  try {
    const v = localStorage.getItem(RULE_LANG_KEY);
    if (v === 'de' || v === 'it') return v;
  } catch {}
  if (typeof instrPref !== 'undefined' && instrPref === 'de') return 'de';
  // Build 9 (S9-11): Lernende in Klasse 8 und 9 (1./2. Lernjahr) sehen ohne eigene Wahl zuerst Deutsch
  // (Hilfe für Novizen, EMPIRIE 1.6). Wer „Arbeitsanweisungen: Zielsprache“ ausdrücklich gewählt hat, bleibt bei Italienisch.
  try {
    if (localStorage.getItem('daje-instr-v1') === null && (typeof portalAudience === 'undefined' || portalAudience !== 'teach')) {
      const k = Number(JSON.parse(localStorage.getItem('daje-jahrgang-v1') || 'null')?.klasse) || 0;
      if (k === 8 || k === 9) return 'de';
    }
  } catch {}
  return 'it';
}
/* Build 63: Breite Formentabellen (io | tu | lui …, il | lo | l’ …) stehen am Handy untereinander, wie im Heft;
   vorher war die Hälfte der Formen rechts abgeschnitten. Nur für die Anzeige, der gespeicherte Text bleibt gleich. */
function ruleHoch(text) {
  if (window.innerWidth >= 600) return text;
  return String(text || '').replace(/(?:^[ \t]*\|.*(?:\n|$))+/gm, t => {
    const rows = t.trim().split('\n').map(l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()));
    const n = rows[0].length;
    const z = x => x.map(r => '| ' + r.join(' | ') + ' |').join('\n');
    // Doppelspalten (100 | cento | 1.000 | mille; chi? | wer? | dove? | wo?) werden eine Liste
    if (n === 4 && rows.every(r => /^[\d.]+$/.test(plainRich(r[0]).trim()) || /\?$/.test(plainRich(r[0]).trim())))
      return z([...rows.map(r => r.slice(0, 2)), ...rows.map(r => r.slice(2)).filter(r => r[0])].sort((a, b) => (/^\d/.test(a[0]) ? Number(a[0].replace(/\./g, '')) - Number(b[0].replace(/\./g, '')) : 0))) + '\n';
    if (n < 6 || n <= rows.length || rows.some(r => r.length !== n || r.every(c => /^:?-+:?$/.test(c)))) return t;
    const hoch = rows[0].map((_, i) => rows.map(r => r[i]));
    // mehr als fünf Spalten (Person + 5 Verben): in zwei Tabellen, jede mit der Personenspalte
    const m = Math.ceil((hoch[0].length - 1) / 2);
    const teile = hoch[0].length > 5 && hoch.flat().some(c => plainRich(c).trim().length > 6) ? [hoch.map(r => r.slice(0, m + 1)), hoch.map(r => [r[0], ...r.slice(m + 1)])] : [hoch];
    return teile.map(z).join('\n\n') + '\n';
  });
}
function ruleBodyHTML(rule, ruleHelp, lang) {
  rule = ruleHoch(rule);
  if (ruleHelp) ruleHelp = ruleHoch(ruleHelp);
  const de = ruleLangPref() === 'de';
  return ruleHelp
    ? `<div class="rule-langs" role="group" aria-label="Sprache des Merkkastens"><button type="button" class="chip" data-rule-lang="it" aria-pressed="${!de}">Italiano</button><button type="button" class="chip" data-rule-lang="de" aria-pressed="${de}">Deutsch</button></div><div class="rule-body" data-rule-body="it" lang="${lang}"${de ? ' hidden' : ''}>${ruleHTML(rule, lang)}</div><div class="rule-body" data-rule-body="de" lang="de"${de ? '' : ' hidden'}>${ruleHTML(ruleHelp, lang)}</div>`
    : `<div class="rule-body">${ruleHTML(rule, lang)}</div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-help-toggle],[data-rule-lang]');
  if (!b) return;
  if (b.hasAttribute('data-help-toggle')) {
    const p = b.nextElementSibling;
    p.hidden = !p.hidden;
    b.setAttribute('aria-expanded', String(!p.hidden));
    b.textContent = p.hidden ? 'Auf Deutsch' : 'Ausblenden';
    return;
  }
  const box = b.closest('.rule-card');
  try {
    localStorage.setItem(RULE_LANG_KEY, b.dataset.ruleLang);
  } catch {}
  box.querySelectorAll('[data-rule-lang]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  box.querySelectorAll('[data-rule-body]').forEach(x => (x.hidden = x.dataset.ruleBody !== b.dataset.ruleLang));
});

/* Abschnitt am Anfang einer Aufgabe („Prima dell’ascolto: …“) wird als Etikett gezeigt. */
const QUESTION_PHASE =
  /^(Prima dell['’]ascolto|Prima del film|Primo ascolto|Secondo ascolto|Terzo ascolto|Durante l['’]ascolto|Dopo l['’]ascolto|Dopo il film|Lessico e lingua|Lessico|Before listening|First listening|Second listening|Third listening|While listening|After listening|Before watching|While watching|After watching|Vocabulary|Language|Vor dem Hören|Erstes Hören|Zweites Hören|Drittes Hören|Beim Hören|Nach dem Hören|Wortschatz vorab|Wortschatz|Avant l['’]écoute|Première écoute|Deuxième écoute|Troisième écoute|Pendant l['’]écoute|Après l['’]écoute|Lexique|Antes de escuchar|Primera escucha|Segunda escucha|Tercera escucha|Mientras escuchas|Después de escuchar|Léxico)\s*:\s*/;
/* Abschnitte einer Hörübung je Zielsprache. Zwei Aufbauten: nach Hördurchgängen (1. Hören global →
   2. Hören Details → 3. Hören genau) oder vor / während / nach dem Hören; Sprache und Nachbereitung in beiden. */
const PHASES = {
  it: { pre: 'Prima dell’ascolto', p1: 'Primo ascolto', p2: 'Secondo ascolto', p3: 'Terzo ascolto', during: 'Durante l’ascolto', lang: 'Lessico e lingua', post: 'Dopo l’ascolto' },
  en: { pre: 'Before listening', p1: 'First listening', p2: 'Second listening', p3: 'Third listening', during: 'While listening', lang: 'Language', post: 'After listening' },
  fr: { pre: 'Avant l’écoute', p1: 'Première écoute', p2: 'Deuxième écoute', p3: 'Troisième écoute', during: 'Pendant l’écoute', lang: 'Lexique', post: 'Après l’écoute' },
  es: { pre: 'Antes de escuchar', p1: 'Primera escucha', p2: 'Segunda escucha', p3: 'Tercera escucha', during: 'Mientras escuchas', lang: 'Léxico', post: 'Después de escuchar' }
};
const PHASE_LABELS = [
  ['pre', 'Vor dem Hören'],
  ['p1', '1. Hören · global'],
  ['p2', '2. Hören · Details'],
  ['p3', '3. Hören · genau'],
  ['during', 'Während des Hörens'],
  ['lang', 'Sprache und Wortschatz'],
  ['post', 'Nach dem Hören']
];
/* Abschnitt einer Aufgabe: [Schlüssel oder '', Präfix samt Doppelpunkt, Rest der Aufgabenstellung]. */
function promptPhase(prompt) {
  const m = String(prompt || '').match(QUESTION_PHASE);
  if (!m) return ['', '', String(prompt || '')];
  const norm = t => t.replace(/['’]/g, '’').toLowerCase();
  let key = '';
  for (const L of Object.values(PHASES)) for (const [k, v] of Object.entries(L)) if (norm(v) === norm(m[1])) key = k;
  return [key, m[0], prompt.slice(m[0].length)];
}

/* Fokus-Modus: eine Aufgabe pro Bildschirm (Standard am Handy und iPad hochkant). */
let focusIndex = 0,
  focusLesson = null;
function focusMode() {
  try {
    const v = localStorage.getItem('daje-fokus-v1');
    if (v) return v === '1';
  } catch {}
  return matchMedia('(max-width: 899px)').matches;
}
let bannerKlein = false; // Ergebnis auf eine Zeile verkleinert (Build 42, L41-07); nach jeder Korrektur wieder groß
function setFocusMode(on) {
  try {
    localStorage.setItem('daje-fokus-v1', on ? '1' : '0');
  } catch {}
}
/* Build 42 (L41-08): Beim Verbessern („Fehler wiederholen“) führen Weiter/Zurück nur zu den Aufgaben, die noch nicht stimmen.
   Sonst alle Aufgaben der Reihe nach. */
function focusZiel(x, von, richtung) {
  const k = retryKept(x, lessonProgress());
  for (let i = von + richtung; i >= 0 && i < x.questions.length; i += richtung) if (!k || (GRADED(x.questions[i]) && !k.whole.includes(x.questions[i].id))) return i;
  return -1;
}
function focusNavHTML(x) {
  const n = x.questions.length;
  const answers = lessonProgress().answers;
  const open = x.questions.findIndex(q => !String(answers[q.id] ?? '').trim());
  const openCount = x.questions.filter(q => !String(answers[q.id] ?? '').trim()).length;
  const hint =
    focusIndex === n - 1 && open >= 0 && open !== focusIndex && !retryKept(x, lessonProgress())
      ? `<button type="button" class="quiet focus-open" data-focus-go="${open}">${plural(openCount, 'Aufgabe', 'Aufgaben')} noch offen · zur ersten</button>`
      : '';
  // Build 13 (UI13-02/06): Die Aufgaben-Navigation ist im Fokus-Modus selbst die mitlaufende untere Leiste
  // [Text][Merkkasten] ‹ Aufgabe 2 von 6 [Weiter] (Werkzeuge setzt layout.js davor). Position heißt immer
  // „Aufgabe n von m“ (ohne Balken), der Stand „3/10“ steht nur mit Balken in der Korrigieren-Leiste.
  return `${hint}<div class="focus-nav" role="group" aria-label="Aufgaben"><button type="button" class="button secondary fn-prev" data-focus="prev" ${focusZiel(x, focusIndex, -1) < 0 ? 'disabled' : ''}><span class="fn-pfeil" aria-hidden="true">‹</span><span class="fn-t">Zurück</span></button><span class="focus-count"><span class="fn-lang">Aufgabe ${focusIndex + 1} von ${n}</span><span class="fn-kurz" aria-hidden="true"><b>${focusIndex + 1}</b> von ${n}</span></span><button type="button" class="button primary" data-focus="next" ${focusZiel(x, focusIndex, 1) < 0 ? 'hidden' : ''}>Weiter</button></div>`;
}
function refreshFocusNav(x) {
  const nav = document.querySelector('.focus-nav');
  if (!nav) return;
  document.querySelector('.focus-open')?.remove();
  // Werkzeuge (Text · Merkkasten) und Fokus bleiben erhalten, wenn die Leiste neu gezeichnet wird.
  const wz = nav.querySelector('#ex-werkzeuge');
  const had = document.activeElement?.closest?.('.focus-nav') ? document.activeElement.dataset.focus : null;
  const t = document.createElement('template');
  t.innerHTML = focusNavHTML(x);
  const neu = t.content.querySelector('.focus-nav');
  if (wz) neu.prepend(wz);
  nav.replaceWith(t.content);
  if (had) (neu.querySelector(`[data-focus="${had}"]:not([disabled]):not([hidden])`) || neu.querySelector('[data-focus]:not([disabled]):not([hidden])'))?.focus({ preventScroll: true });
}
function showFocus(i) {
  const x = currentLesson();
  if (!x) return;
  focusIndex = Math.max(0, Math.min(x.questions.length - 1, i));
  document.querySelectorAll('#listening-form fieldset.q').forEach(f =>
    f.classList.toggle('is-current', Number(f.dataset.index) === focusIndex)
  );
  refreshFocusNav(x);
  const form = $('listening-form');
  form?.classList.toggle('at-end', focusZiel(x, focusIndex, 1) < 0);
  // Build 42 (L41-07): Beim Durchgehen der Aufgaben schrumpft das Ergebnis auf eine Zeile
  bannerKlein = true;
  document.querySelector('.lesson-page .result-banner')?.classList.add('is-klein');
  document.querySelectorAll('.qstep').forEach((a, k) => a.classList.toggle('is-current', k === focusIndex));
  const head = document.querySelector('.tasks-head');
  if (head && head.getBoundingClientRect().top < 0) head.scrollIntoView({ block: 'start' });
  if (autoFocusOK()) form?.querySelector('fieldset.is-current input:not([type=radio]):not([type=checkbox]), fieldset.is-current select')?.focus({ preventScroll: true });
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-focus]');
  if (b) {
    const a = b.dataset.focus;
    if (a === 'prev' || a === 'next') {
      const i = focusZiel(currentLesson(), focusIndex, a === 'next' ? 1 : -1);
      return i < 0 ? undefined : showFocus(i);
    }
    setFocusMode(a === 'on');
    return renderListening();
  }
  const go = e.target.closest('[data-focus-go]');
  if (go) {
    const i = Number(go.dataset.focusGo);
    if ($('listening-form')?.classList.contains('focus')) showFocus(i);
    if (go.closest('.result-banner')) document.querySelector(`#listening-form fieldset.q[data-index="${i}"]`)?.scrollIntoView({ block: 'start' });
    return;
  }
  const step = e.target.closest('.qstep');
  if (step) {
    // Kein Seitenwechsel über den Anker: im Fokus-Modus zur Aufgabe wechseln, sonst hinscrollen
    e.preventDefault();
    const i = [...document.querySelectorAll('.qstep')].indexOf(step);
    if ($('listening-form')?.classList.contains('focus')) return showFocus(i);
    document.querySelector(`#listening-form fieldset.q[data-index="${i}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
});
/* Eingabetaste in einer Lücke: zur nächsten Lücke springen (auch in die nächste Aufgabe), nie abgeben.
   Nach der letzten Lücke schließt sich die Tastatur; abgegeben wird nur mit dem Knopf. */
// Build 15 (L15-09): Satz-Umformungen sind einzeilige, mitwachsende Textfelder (textarea.sc-input) – Eingabetaste wie bei Lücken.
const TEXT_INPUT = 'input:not([type=radio]):not([type=checkbox]):not([type=hidden]):not([readonly]), textarea.sc-input:not([readonly])';
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.isComposing || !e.target.matches?.(TEXT_INPUT) || !e.target.closest('#listening-form')) return;
  e.preventDefault();
  const form = $('listening-form');
  const all = [...form.querySelectorAll(TEXT_INPUT)];
  const next = all[all.indexOf(e.target) + 1];
  if (!next) {
    e.target.blur();
    form.querySelector('.checkbar')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    return;
  }
  const fs = next.closest('fieldset.q');
  if (form.classList.contains('focus') && fs && !fs.classList.contains('is-current')) showFocus(Number(fs.dataset.index));
  next.focus();
  next.select?.();
});
/* Tastatur-Taste beschriften: „Weiter“ bzw. bei der letzten Lücke „Fertig“. */
document.addEventListener('focusin', e => {
  if (!e.target.matches?.(TEXT_INPUT)) return;
  const form = e.target.closest('#listening-form');
  if (!form) return;
  const all = [...form.querySelectorAll(TEXT_INPUT)];
  e.target.enterKeyHint = all.indexOf(e.target) === all.length - 1 ? 'done' : 'next';
});
/* Automatisch ins Eingabefeld springen: am Computer immer; auf Tablet und Handy nur, wenn gerade getippt wurde
   (sonst öffnet sich die Bildschirmtastatur, z. B. beim Antippen einer Einstellung). */
let lastTyping = 0;
document.addEventListener('input', e => {
  if (e.target.matches?.('input,textarea')) lastTyping = Date.now();
});
document.addEventListener('keydown', e => {
  if (e.target.matches?.('input,textarea')) lastTyping = Date.now();
});
const autoFocusOK = () => matchMedia('(hover: hover) and (pointer: fine)').matches || Date.now() - lastTyping < 5000;
/* Bildschirmtastatur offen: Leisten am unteren Rand ausblenden, damit sie nicht über der Tastatur schweben. */
{
  const coarse = () => matchMedia('(pointer: coarse)').matches;
  // Build 13 (R13-04): Wortkasten-Lücken (inputmode="none") und schreibgeschützte Felder öffnen keine Tastatur –
  // dann bleiben Kopf und untere Leiste stehen (vorher verschwand die Leiste nach dem ersten Wortblatt).
  const tippt = el => !!el?.matches?.('input:not([type=radio]):not([type=checkbox]):not([type=range]):not([type=button]):not([type=submit]),textarea,[contenteditable]:not([contenteditable=false])') && el.inputMode !== 'none' && el.getAttribute('inputmode') !== 'none' && !el.readOnly;
  document.addEventListener('focusin', e => {
    if (!coarse()) return;
    if (tippt(e.target)) document.body.classList.add('kb-open');
    else if (document.body.classList.contains('kb-open') && e.target.matches?.('input,textarea')) document.body.classList.remove('kb-open');
  });
  document.addEventListener('focusout', () =>
    setTimeout(() => {
      if (!tippt(document.activeElement)) document.body.classList.remove('kb-open');
    }, 120)
  );
}

/* Nächste Übung im selben Grammatikthema (Reihenfolge wie auf der Themenseite), damit es nach der Korrektur weitergeht. */
function nextInTopic(x) {
  if (x.kind !== 'grammar' || EMBED || typeof grTopics !== 'function') return null;
  // Ohne Konto oder in einer Klassensitzung/Aufgabe nur das Freigegebene, kein Weiterspringen ins Thema.
  if ((window.dajeSignedIn && !window.dajeSignedIn()) || (typeof klCur !== 'undefined' && klCur) || (typeof hwCurrent !== 'undefined' && hwCurrent)) return null;
  const t = grTopics().find(t => t.id === x.grammar?.topic);
  // Build 14 (D14-16): erst der Kern, dann „Mehr Übung“ nach Stufen – wie auf der Themenseite
  const kern = t && typeof grKern === 'function' ? grKern(t) : [];
  const items = t ? [...kern, ...t.items.filter(y => !kern.includes(y))] : [];
  const i = items.findIndex(y => y.id === x.id);
  return i >= 0 ? items[i + 1] || null : null;
}
/* Build 24 (S23-01): Weiter nach einer Abgabe – nächste Übung im Thema, sonst zurück zum Thema bzw. zur Hörliste.
   Build 42 (L41-06): auch nach bewerteten Übungen; steht „Fehler wiederholen“ davor, ist dieser Knopf der zweite.
   In Klassensitzung/Aufgabe hängt aufgabe.js „Nächste Aufgabe“ an; dort kein eigener Knopf. */
function weiterKnopf(x, nx, klasse = 'primary') {
  const knopf = (attr, text) => `<button type="button" class="button ${klasse}" ${attr}>${text}</button>`;
  if (nx) return knopf(`data-lesson="${esc(nx.id)}"`, 'Nächste Übung');
  if (EMBED || (typeof klCur !== 'undefined' && klCur) || (typeof hwCurrent !== 'undefined' && hwCurrent)) return '';
  if (/^wf-/.test(x.id) || x.catalog?.tags?.includes('cils')) return ''; // „Neu würfeln“ bzw. Prüfungstraining haben eigene Knöpfe
  if (x.kind !== 'grammar') return knopf('data-nav="hoeren"', 'Alle Hörübungen');
  if (typeof GG_ID !== 'undefined' && x.id === GG_ID) return knopf('data-gr-home', 'Zur Grammatik'); // „Gemischt“ hat keine Themenseite
  return x.grammar?.topic ? knopf(`data-gr-topic="${esc(x.grammar.topic)}"`, 'Zurück zum Thema') : '';
}
/* Build 42 (L41-14): Offene Aufgaben zählen nicht zur Punktzahl. Ist eine leer geblieben, sagt das Ergebnis es – mit Sprung dorthin. */
function leerHTML(x, state) {
  const leer = x.questions.map((q, i) => i).filter(i => !GRADED(x.questions[i]) && !String(state.answers[x.questions[i].id] ?? '').trim());
  if (!leer.length || x.questions.length < 2) return '';
  return `<p class="rb-leer"><span>${leer.length === 1 ? `Aufgabe ${leer[0] + 1} ist noch leer.` : `${leer.length} Aufgaben sind noch leer.`}</span> <button type="button" class="quiet" data-focus-go="${leer[0]}">${leer.length === 1 ? 'Zur Aufgabe' : 'Zur ersten'}</button></p>`;
}
/* Build 42 (L41-08): Welche Aufgaben stimmen noch nicht? Indizes der bewerteten Aufgaben mit Fehlern. */
const falscheAufgaben = (x, state) => x.questions.map((q, i) => i).filter(i => GRADED(x.questions[i]) && !TheisContent.assessAnswer(x.questions[i], state.answers[x.questions[i].id]));
/* ---------- Ergebnis, überall gleich aufgebaut (Übung, Wortschatz-Runde, Verben, Zahlen) ----------
   Medaille mit dem Anteil als Ring, ein kurzes Lob passend zum Ergebnis, Fehler, ein klarer nächster Schritt. */
function ergebnisLob(good, total) {
  const r = total ? good / total : 1;
  // Unter der Hälfte: sachlich statt Floskel (EMPIRIE Empfehlung 10)
  return r >= 1 ? 'Alles richtig!' : r >= 0.8 ? 'Sehr gut!' : r >= 0.5 ? 'Gut gemacht!' : 'Das braucht noch Übung.';
}
function ergebnisMedaille(good, total) {
  const p = total ? Math.round((100 * good) / total) : 100;
  return `<div class="erg-medal${good >= total ? ' is-perfect' : ''}" style="--p:${p}" role="img" aria-label="${good} von ${total} richtig"><b aria-hidden="true">${good}</b><span aria-hidden="true">von ${total}</span></div>`;
}
function resultBanner(x, state) {
  if (!state.checked || !(state.openResult || state.lastResult)) return '';
  // Build 12 (S12-02): Weniger als die Hälfte ausgefüllt → „Noch nicht fertig“, gezählt wird nur das Ausgefüllte.
  // Dieses Zwischenergebnis steht nicht im Lernstand (kein „0 von 10“ auf der Startseite oder in „Mein Fortschritt“).
  if (state.openResult?.kurz) {
    const k = state.openResult.kurz;
    return `<section class="result-banner is-unfinished" role="status"><div class="result-score"><b>${k.n}</b><span>Wörter</span></div><div><h2>Noch nicht fertig</h2><p>Dein Text hat ${k.n === 1 ? '1 Wort' : k.n + ' Wörter'} (${zielText(k)}). Vergleiche mit der möglichen Lösung und schreib dann weiter. Gespeichert wird erst ein vollständiger Text.</p><p class="retry-row"><button type="button" class="button primary" data-portal="continue-fill">Weiter schreiben</button></p></div></section>`;
  }
  if (state.openResult) {
    const o = state.openResult,
      offen = o.total - o.answered;
    // Build 15 (R13-21, L15-15): neutraler Ring „3 von 10 ausgefüllt“ (Stand, keine Note), kurze Sätze
    return `<section class="result-banner is-unfinished" role="status"><div class="result-score is-stand" style="--p:${o.total ? Math.round((100 * o.answered) / o.total) : 0}"><b>${o.answered}</b><span>von ${o.total}</span><span class="rs-was">ausgefüllt</span></div><div><h2>Noch nicht fertig</h2><p><span>${offen === 1 ? 'Eine Stelle ist noch leer.' : offen + ' Stellen sind noch leer.'}</span> <span>${o.answered === 1 ? (o.correct ? 'Deine Antwort stimmt.' : 'Deine Antwort stimmt noch nicht.') : o.correct + ' von ' + o.answered + ' Antworten stimmen.'}</span> <span>Gespeichert wird erst ab der Hälfte.</span></p><p class="retry-row"><button type="button" class="button primary" data-portal="continue-fill">Weiter ausfüllen</button></p></div></section>`;
  }
  const r = state.lastResult;
  const nx = nextInTopic(x);
  // Build 24 (S23-01): auch nach rein offenen Aufgaben (Teil B, Kolloquium, Sprachmittlung) ein nächster Schritt
  if (!r.total)
    return `<section class="result-banner" role="status"><div class="result-score is-abgegeben"><b aria-hidden="true">✓</b><span class="sr-only">abgegeben</span></div><div><h2>Gespeichert.</h2><p>Offene Aufgaben bewertet daje nicht automatisch. Vergleiche deine Antworten mit den möglichen Lösungen und den Prüfpunkten.</p>${leerHTML(x, state)}${(b => (b ? `<p class="retry-row">${b}</p>` : ''))(weiterKnopf(x, nx))}</div></section>`;
  const gram = x.kind === 'grammar';
  // Build 12 (S12-03): „Schau dir den Merkkasten an“ nur, wenn es zu dieser Übung einen Merkkasten gibt
  // Build 64: bei Grammatik statt des Satzes ein Knopf, der ihn gleich öffnet
  const merk = gram ? '' : 'Hör noch einmal hin. ';
  const merkKnopf = gram && r.correct < r.total / 2 && x.grammar && grammarRuleOf(x) ? '<button type="button" class="quiet rb-merk" data-rule-jump>Merkkasten ansehen</button>' : '';
  const perfect = r.correct === r.total;
  const open = solutionOpen(state);
  // Erstes Prüfen (Lernende): erst selbst verbessern, die Lösung liegt unter der Aufgabe (LP-5)
  // Build 37 (D36-18): bei voller Punktzahl keine Unterzeile – „Alles richtig!“ steht schon im Titel, die Zahl im Ring
  const text = perfect
    ? ''
    : !open
      ? (r.correct < r.total / 2 ? merk : '') + 'Mit „Fehler wiederholen“ verbesserst du die roten Stellen. Die Lösung kannst du unter jeder Aufgabe aufdecken.'
      : r.correct < r.total / 2 && merk
        ? merk.trim()
        : `Unter ${gram ? 'jeder Aufgabe' : 'jeder Frage'} stehen Lösung und Erklärung.`;
  const weiter = weiterKnopf(x, nx, perfect ? 'primary' : 'secondary');
  const falsch = perfect || x.questions.length < 2 ? [] : falscheAufgaben(x, state);
  const wo = falsch.length && falsch.length <= 6 ? `<p class="rb-falsch"><span>Noch nicht richtig: Aufgabe</span> <b>${falsch.map(i => i + 1).join(', ')}</b></p>` : '';
  // Eine Hauptaktion: bei Fehlern „Fehler wiederholen“, sonst „Nächste Übung“ (UI8-04)
  return `<section class="result-banner${perfect ? ' is-perfect' : ''}" role="status"><div class="result-score" style="--p:${Math.round((100 * r.correct) / r.total)}"><b>${r.correct}</b><span>von ${r.total}</span></div><div><h2>${ergebnisLob(r.correct, r.total)}</h2>${r.assisted || text ? `<p>${r.assisted ? 'Du hast das Transkript als Hilfe geöffnet. ' : ''}${text}</p>` : ''}${wo}${leerHTML(x, state)}${!perfect || weiter ? `<p class="retry-row">${!perfect ? '<button type="button" class="button primary" data-portal="retry-wrong">Fehler wiederholen</button>' : ''}${weiter}${merkKnopf}</p>` : ''}</div></section>`;
}

/* „Fehler wiederholen“: falsche Antworten (bei Lückentexten usw. nur die falschen Lücken) leeren,
   richtige bleiben stehen, grün und gesperrt. Gemerkt wird nur bis zur nächsten Korrektur, nicht im Lernprofil. */
let retryKeep = null; // { id, answers: { qid: Antwort beim Leeren }, whole: [qid], parts: { qid: [teil] } }
function retryWrong() {
  const x = currentLesson(),
    s = lessonProgress();
  if (!x || !s.checked) return;
  const keep = { id: x.id, answers: {}, whole: [], parts: {} };
  let first = null;
  x.questions.filter(GRADED).forEach(q => {
    const raw = s.answers[q.id];
    if (TheisContent.assessAnswer(q, raw)) {
      keep.whole.push(q.id);
      keep.answers[q.id] = raw;
      return;
    }
    const units = TheisContent.scoreAnswer(q, raw).units;
    const parts = answerParts(raw ?? '');
    const good = Object.keys(units).filter(k => units[k] && ownPart(parts, k));
    s.answers[q.id] = good.length ? JSON.stringify(Object.fromEntries(good.map(k => [k, parts[k]]))) : '';
    if (good.length) {
      keep.parts[q.id] = good;
      keep.answers[q.id] = s.answers[q.id];
    }
    if (!first) first = q;
  });
  if (!first) return;
  s.checked = false;
  retryKeep = keep;
  focusIndex = x.questions.indexOf(first);
  if (!persistPortal()) toast('Speichern hat nicht geklappt. Sichere deinen Lernstand als Datei.');
  renderListening();
  const fs = $('q-' + first.id);
  if (fs) {
    fs.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    if (autoFocusOK()) fs.querySelector('.q-options :is(input,select,textarea,button):not(:disabled)')?.focus({ preventScroll: true });
  }
}
/* Gilt die gemerkte Auswahl noch? Nur solange nicht neu korrigiert und die behaltenen Antworten unverändert sind. */
function retryKept(x, state) {
  const k = retryKeep;
  if (!k || k.id !== x.id || state.checked) return null;
  return Object.keys(k.answers).every(id => state.answers[id] === k.answers[id]) ? k : null;
}
/* Behaltene Antworten markieren und sperren (nach dem Aufbau und nach jeder Eingabe). */
function applyRetryKeep(x, state) {
  const k = retryKept(x, state);
  if (!k) return;
  const lock = el => {
    el.dataset.kept = '';
    el.querySelectorAll('input,select,textarea,button').forEach(i => (i.disabled = true));
    if (el.matches('input,select,textarea,button')) el.disabled = true;
  };
  k.whole.forEach(id => {
    const fs = $('q-' + id);
    if (!fs) return;
    fs.querySelectorAll('.listen-feedback').forEach(f => f.remove());
    fs.classList.add('is-kept');
    const opts = fs.querySelector('.q-options');
    if (opts) lock(opts);
  });
  Object.entries(k.parts).forEach(([id, units]) => {
    const fs = $('q-' + id);
    if (!fs) return;
    units.forEach(u =>
      fs.querySelectorAll(`[data-part="${CSS.escape(u)}"],[data-ix-slot="${CSS.escape(u)}"]`).forEach(el => {
        const host = el.closest('.cat-row,.sc-row,.mt-row') || el;
        host.classList.add('is-correct');
        lock(host);
      })
    );
  });
  const hint = $('check-hint');
  if (hint) hint.textContent = 'Deine richtigen Antworten bleiben stehen. Korrigiere die übrigen.';
}

/* Fortschritt einer Übung in Teilantworten (Lücken, Paare, Sätze), nicht in Aufgaben:
   „5 / 10 beantwortet“ statt „1 / 1“, sobald die erste von zehn Lücken gefüllt ist. */
function answerUnits(x, state) {
  let done = 0,
    total = 0;
  x.questions.forEach(q => {
    const raw = state.answers[q.id] ?? '';
    const keys = q.type === 'open_answer' ? [] : Object.keys(TheisContent.scoreAnswer(q, '').units || {});
    if (keys.length) {
      const parts = answerParts(raw);
      total += keys.length;
      done += keys.filter(k => ownPart(parts, k) && String(parts[k] ?? '').trim()).length;
    } else {
      total++;
      if (String(raw).trim()) done++;
    }
  });
  return { done, total };
}
/* Build 12 (S12-02): Ausfüllstand nur der automatisch bewerteten Aufgaben (offene Antworten zählen nicht mit). */
function gradedFill(x, state) {
  return answerUnits({ questions: x.questions.filter(GRADED) }, state);
}
const answerCountText = (x, state) => {
  const u = answerUnits(x, state);
  // Build 24 (S23-18): Vor der ersten Antwort die Zahl der Aufgaben („7 Aufgaben“) statt „0 / 9 beantwortet“ (Teilantworten),
  // das neben „1 von 7“ widersprüchlich wirkte. Eine Aufgabe mit Lücken behält „0 / 10 beantwortet“.
  if (!u.done && x.questions.length > 1 && u.total !== x.questions.length) return plural(x.questions.length, 'Aufgabe', 'Aufgaben');
  return u.done + ' / ' + u.total + ' beantwortet';
};
function stepsHTML(x, state) {
  // Eine Aufgabe: kein einzelnes „Schritt“-Segment (sah aus wie 100 %), sondern der echte Anteil gefüllter Lücken.
  if (x.questions.length < 2) {
    const u = answerUnits(x, state);
    return `<span class="qprog-fill" style="width:${u.total ? Math.round((100 * u.done) / u.total) : 0}%"></span>`;
  }
  // Build 15 (L15-17): Segmente nur als Anzeige (Leiste aria-hidden, Segmente nicht per Tab erreichbar) – keine 5-px-Links
  // für VoiceOver; ein Mausklick springt weiter, die Navigation läuft über ‹ ›.
  const falsch = state.checked ? falscheAufgaben(x, state) : []; // Build 42 (L41-08): rot, was noch nicht stimmt
  return x.questions
    .map(
      (q, i) =>
        `<a class="qstep ${String(state.answers[q.id] ?? '').trim() ? 'is-done' : ''}${falsch.includes(i) ? ' is-falsch' : ''}${i === focusIndex ? ' is-current' : ''}" href="#q-${esc(q.id)}" tabindex="-1" aria-label="Aufgabe ${i + 1}"></a>`
    )
    .join('');
}

function toolsHTML(x, state, preview) {
  const teacher = isTeacher();
  const hasWords = x.vocabulary?.length || x.vocabularyIds?.length || x.media?.type === 'speech';
  const label = transcriptLabel(x);
  const sources = x.sources
    .map(
      s =>
        `<p>${esc(teacher ? s.citation : visibleText(s.citation))}${s.url ? ` <a href="${esc(s.url)}" target="_blank" rel="noopener">Originalquelle</a>` : ''}${teacher && s.meta && !s.meta.manual && typeof DajeKI !== 'undefined' && DajeKI.apaCite(s.meta).missing.length ? `<br><small class="muted">Angaben fehlen: ${esc(DajeKI.apaCite(s.meta).missing.join(', '))}</small>` : ''}</p>`
    )
    .join('');
  // Leere Karten zeigen wir nicht: keine Wortliste, kein Transkript (für Lernende) → keine Karte.
  const words = hasWords && !hoerVorher(x)
    ? `<section class="tool-card"><div class="eyebrow">Passend dazu</div><h3>Wörter zu dieser Übung</h3><p>Bereite dich mit Wortschatz vor oder wiederhole nach dem Hören.</p><button class="button secondary" data-portal="related-words">Wörter ansehen${x.vocabulary?.length ? ' · ' + x.vocabulary.length : ''}</button></section>`
    : '';
  // Mitschrift nur bei freien Rechten (TheisContent.transcriptVisible) – für Lernende, Druck und Lehrkräfte gleich.
  const shown = x.kind !== 'grammar' ? transcriptShown(x) : '';
  const transcript = shown
    ? `<details class="tool-card listen-transcript" ${state.transcriptOpened || teacher ? 'open' : ''}><summary>Transkript</summary>
    ${label ? `<div class="origin-line"><span class="flag">${esc(label)}</span>${teacher && isUncheckedLesson(x) ? '<span class="flag">Nicht am Audio geprüft</span>' : ''}</div>` : ''}
    <p class="transcript-text" lang="${x.language}">${esc(shown).replace(/\[(\d{1,2}:\d{2}(?::\d{2})?)\]/g, '<span class="ts">$1</span>')}</p></details>`
    : '';
  const noTranscript =
    x.kind !== 'grammar' && !shown && ['youtube', 'film', 'link'].includes(x.media?.type)
      ? x.media.type === 'link' // Build 21: verlinkte Seiten (z. B. governo.it) zeigen den Wortlaut oft selbst
        ? '<p class="muted no-transcript">Keine Mitschrift in daje. Alle Aufgaben lassen sich mit dem Audio oder Video auf der verlinkten Seite lösen.</p>'
        : '<p class="muted no-transcript">Keine Mitschrift: Die Rechte am gesprochenen Text liegen beim Kanal. Alle Aufgaben lassen sich mit dem Video lösen.</p>'
      : '';
  // Build 24 (S23-17): der Satz zum Prüfstand steht hier; oben bleibt nur der einzeilige Hinweis
  const pruef = !teacher && isUncheckedLesson(x) ? `<p class="muted">${x.kind === 'grammar' ? 'Noch nicht fachlich geprüft.' : 'Noch nicht am Audio geprüft.'} Kommt dir eine Lösung falsch vor? Frag deine Lehrkraft.</p>` : '';
  return `${words}${transcript}
  <details class="tool-card listen-sources"><summary>Quelle und Hinweise</summary>${pruef}${sources}${noTranscript}${teacher ? x.reviewNotes.map(t => `<p class="muted">${esc(t)}</p>`).join('') : ''}</details>`;
}

function seriesSwitcher(x) {
  if (!x.series || EMBED) return '';
  const sib = qrEntries(x);
  if (sib.length < 2) return '';
  return `<nav class="series-switch" aria-label="Stufe wählen"><span>${esc(x.seriesTitle || 'Stufen')}</span><div>${sib
    .map(y => `<button data-lesson="${esc(y.id)}" aria-pressed="${y.id === x.id}"><b>${esc(y.levelLabel || y.level)}</b><small>${esc(y.level)}</small></button>`)
    .join('')}</div></nav>`;
}
function noteList(h, a) {
  // Build 26: **fett** in Unterrichtsnotizen (z. B. „**a** – **di** – **ohne**“) wie im übrigen Text auszeichnen (rich escapt zuerst)
  return a && a.length ? `${h ? `<h4>${h}</h4>` : ''}<ul>${a.map(i => `<li>${rich(i)}</li>`).join('')}</ul>` : '';
}
function teacherNotesHTML(x) {
  const t = x.teacherNotes;
  if (!t || !(t.steps || t.tips)) return '';
  return `<details class="teacher-notes" open><summary><b>Unterrichtsidee</b><span>Ablauf und Tipps</span></summary>${noteList('Ablauf', t.steps)}${noteList('Tipps', t.tips)}</details>`;
}
/* Unterrichtshinweise („Fragen Sie die Lernenden …“, „alla lavagna“, Partnerarbeit) sehen nur Lehrkräfte;
   Lernende allein zu Hause können damit nichts anfangen. Hinweise an Lernende selbst bleiben sichtbar. */
const CLASSROOM_NOTE = /\b(Sie die|Sie den|Lernenden|Partnerarbeit|Gruppenarbeit|students|learners|the class|lavagna|in coppia|a coppie|élèves|Lehrkraft)\b/i;
// Build 24 (S23-05): auch Anweisungen wie „Italienkarte zeigen: …“, „Bildimpuls: …“ (ohne Bild), „Etiketten mitbringen: …“
// und Klassen-/Partneraktivitäten sind für die Lehrkraft gedacht
const CLASSROOM_NOTE_2 = /^[^:.!?]{0,80}\b(zeigen|mitbringen):|^Bildimpuls:|\b(Partnerinterview|Klassenumfrage|Klasseninterview|in Paaren)\b/i;
const learnerNotes = list => (isTeacher() ? list : [].concat(list || []).filter(n => !CLASSROOM_NOTE.test(n) && !CLASSROOM_NOTE_2.test(n)));
function warmupHTML(x) {
  const t = x.teacherNotes;
  const notes = t && learnerNotes(t.warmup);
  return notes && notes.length ? `<section class="learn-note"><b>${x.kind === 'grammar' ? 'Zum Einstieg' : 'Vor dem Hören'}</b>${noteList('', notes)}</section>` : '';
}
function followHTML(x) {
  const t = x.teacherNotes;
  const notes = t && learnerNotes(t.followUp);
  return notes && notes.length ? `<section class="learn-note"><b>Zum Weiterdenken</b>${noteList('', notes)}<small>Mündlich oder schriftlich – ohne automatische Auswertung.</small></section>` : '';
}
/* Build 9 (UI9-04, S9-19): „Merken“ im Übungskopf als Lesezeichen-Symbolknopf (44 × 44), gefüllt wenn gemerkt.
   Gleiche Daten und gleicher Klick wie favoriteButton (portal.js); der Name bleibt „Merken“, der Zustand steckt in aria-pressed. */
function lessonSaveButton(id) {
  if (id === 'gr-gemischt') return ''; // Build 14: die gemischte Runde wechselt täglich, Merken hätte nichts Festes
  const on = isFavorite('listening', id);
  return `<button type="button" class="save-content save-icon${on ? ' saved' : ''}" data-favorite-kind="listening" data-favorite-id="${esc(id)}" aria-pressed="${on}" aria-label="Merken" title="${on ? 'Gemerkt' : 'Merken'}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6.5 3.5h11a1 1 0 0 1 1 1V21l-6.5-4.2L5.5 21V4.5a1 1 0 0 1 1-1Z"/></svg></button>`;
}
/* Merkkasten einer Grammatikübung: Absätze, Listen („- “), Tabellen („| a | b |“), **fett**, _kursiv_. */
/* Build 68: Formenreihen im Merkkasten („essere → **sarò**, avere → **avrò**, …“) stehen am Bildschirm als Raster statt als
   Fließtext. Der Text bleibt Zeichen für Zeichen gleich (Druck, Vorlesen, Suche); nur Zeilen ab fünf kurzen Paaren. */
function rulePaare(zeile, lang) {
  const PAAR = /^\s*(\S(?:.{0,22}\S)?) → (\S(?:.{0,26}\S)?)\s*$/;
  const teile = [];
  let rest = String(zeile), kopf = '', m;
  // Anfang bis zum letzten Doppelpunkt vor dem ersten Pfeil ist die Überschrift der Reihe
  const pfeil = rest.indexOf('→'), dp = rest.lastIndexOf(':', pfeil);
  if (pfeil < 0) return '';
  if (dp >= 0) {
    const ende = /^:\*\*/.test(rest.slice(dp)) ? dp + 3 : dp + 1;
    kopf = rest.slice(0, ende);
    rest = rest.slice(ende);
  }
  let schluss = '';
  // Nach dem letzten Paar darf ein ganzer Satz folgen (Beispiele)
  const satz = rest.search(/\.(?:\s+|$)/);
  if (satz >= 0) (schluss = rest.slice(satz)), (rest = rest.slice(0, satz));
  const RE = /([,;·])\s+/;
  while (rest) {
    m = rest.match(RE);
    teile.push(m ? [rest.slice(0, m.index), m[1]] : [rest, '']);
    rest = m ? rest.slice(m.index + m[0].length) : '';
  }
  if (teile.length < 5 || !teile.every(([t]) => PAAR.test(t) && (t.match(/\*\*/g) || []).length % 2 === 0 && (t.match(/_/g) || []).length % 2 === 0)) return '';
  const paare = teile
    .map(([t, z]) => {
      const [, a, b] = t.match(PAAR);
      return `<span class="rp"><span class="rp-a">${rich(a)}</span> <span class="rp-z">→</span> <span class="rp-b">${rich(b)}</span><span class="rp-k">${z === '·' ? ' ·' : z}</span></span>`;
    })
    .join(' ');
  return `${rich(kopf)} <span class="rule-paare" lang="${lang}">${paare}</span><span class="rp-k">${schluss ? '. ' : ''}</span>${rich(schluss.replace(/^\.\s*/, ''))}`;
}
function ruleHTML(text, lang) {
  const inline = rich; // gleiche Auszeichnungen wie in den Übungen
  // Zeilen nach Art gruppieren (Text, Liste, Tabelle), auch ohne Leerzeile dazwischen.
  const kind = l => (/^\s*\|/.test(l) ? 't' : /^\s*- /.test(l) ? 'l' : 'p');
  const blocks = [];
  String(text || '')
    .split('\n')
    .forEach(l => {
      if (!l.trim()) return blocks.push(null);
      const k = kind(l), last = blocks[blocks.length - 1];
      if (last && last.k === k) last.lines.push(l);
      else blocks.push({ k, lines: [l] });
    });
  return blocks
    .filter(Boolean)
    .map(({ lines }) => {
      if (lines.every(l => /^\s*\|/.test(l))) {
        // Kopfzeile nur, wenn die Quelle eine Trennzeile „|---|“ hat (Markdown); sonst sind alle Zeilen Daten.
        // Vorher wurde immer die erste Zeile zum Kopf und in der Seitenspalte ausgeblendet (Daten fehlten).
        const SEP = /^\s*\|[\s:|-]*-[\s:|-]*$/;
        const head = lines.length > 1 && SEP.test(lines[1]);
        const rows = lines.filter(l => !SEP.test(l)).map(l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()));
        const body = head ? rows.slice(1) : rows;
        // Build 9 (S9-02, N1): Art der Tabelle für das Layout. rt-long = Zellen mit Fließtext (stapeln sich in
        // schmalen Rahmen zu Karten), rt-key = kurze erste Spalte (darf ohne Umbruch stehen), rt-pair = zwei
        // gleichwertige Spalten (Kontrast, auf breiten Flächen 50/50). Eine erste Zeile nur aus **fett** gilt als
        // Spaltenname: Beim Stapeln steht er als kleines Etikett über jeder Zelle (data-label).
        const plain = c => plainRich(c).trim();
        const cols = Math.max(...rows.map(r => r.length));
        // Build 63: drei knappe Spalten (Schreibung | Aussprache | Beispiele) bleiben eine Tabelle
        const long = rows.some(r => r.some(c => plain(c).length > (cols === 3 && rows.length > 5 && rows.every(z => z.map(plain).join('').length <= 48) ? 28 : 24)));
        const key = rows.every(r => plain(r[0]).length <= 18);
        const boldHead = !head && cols <= 4 && body.length > 2 && rows[0].every(c => /^\*\*[^*]+\*\*$/.test(c.trim()));
        // Build 10 (R10-10): Auch eine erste Zeile ohne Fettdruck ist Spaltenname, wenn sie nur aus kurzen Wörtern besteht
        // und mindestens eins ein typischer Spaltenname ist („articolo | quando? | esempio“, „Artikel | wann? | Beispiel“).
        // Sonst stand sie beim Stapeln als verwaiste erste „Karte“ über den Daten.
        const HEADWORD = /^(articolo|artikel|quando\??|wann\??|esempio|esempi|beispiel|beispiele|persona|person|tipo|typ|forma|form|uso|gebrauch|regola|regel|significato|bedeutung|infinito|infinitiv|participio|partizip|singolare|plurale|singular|plural)$/i;
        const wordHead =
          !head && !boldHead && cols <= 4 && body.length > 2 && rows[0].length === cols &&
          rows[0].every(c => !/[*_]/.test(c) && plain(c).length <= 20) && rows[0].some(c => HEADWORD.test(plain(c)));
        const labels = head || boldHead || wordHead ? rows[0].map(plain) : null;
        const breit = rows[0].map((_, i) => Math.max(...rows.map(r => plain(r[i] || '').length))).reduce((x, y) => x + y, 0) > 34; // Handy: enger setzen
        const cls = ['rule-table', breit ? 'rt-eng' : '', 'rt-c' + Math.min(cols, 5), long ? 'rt-long' : '', key ? 'rt-key' : '', cols === 2 && !key ? 'rt-pair' : '', labels ? 'rt-labelled' : ''].filter(Boolean).join(' ');
        // Build 27 (F26-08): Kopfzellen für Bildschirmleser, ohne das Aussehen zu ändern (die Merkkasten-Gestaltung hängt
        // an <td>: Stapeln, Etiketten, Spalten). Ist die erste Zeile Spaltenname (fett, typische Namen oder leere Ecke
        // „| | io | tu |“), steht sie zusätzlich als unsichtbarer <thead> mit <th scope="col"> da; die sichtbare Zeile ist für
        // Bildschirmleser ausgeblendet (kein Doppeltes). Bei leerer Ecke ist die erste Spalte Zeilenname (dare/dire).
        const corner = !head && !boldHead && !wordHead && rows.length > 1 && cols > 2 && plain(rows[0][0]) === '' && rows[0].slice(1).every(c => plain(c)) && rows.slice(1).every(r => plain(r[0]));
        const srHead = boldHead || wordHead || corner;
        const td = (c, i) => `<td lang="${lang}"${labels && labels[i] ? ` data-label="${esc(labels[i])}"` : ''}>${inline(c)}</td>`;
        const rowTd = (c, i) => (i === 0 ? td(c, i).replace('<td ', '<td role="rowheader" ') : td(c, i));
        const thead = head
          ? `<thead><tr>${rows[0].map(c => `<th scope="col">${inline(c)}</th>`).join('')}</tr></thead>`
          : srHead
            ? `<thead class="sr-only rt-srhead"><tr>${rows[0].map(c => (plain(c) ? `<th scope="col" lang="${lang}">${inline(c)}</th>` : '<td></td>')).join('')}</tr></thead>`
            : '';
        return `<div class="rule-scroll" tabindex="0"><table class="${cls}">${thead}<tbody>${body.map((r, ri) => `<tr${(boldHead || wordHead) && ri === 0 ? ' class="rt-headrow"' : ''}${srHead && ri === 0 ? ' aria-hidden="true"' : ''}>${r.map(corner && ri > 0 ? rowTd : td).join('')}</tr>`).join('')}</tbody></table></div>`;
      }
      if (lines.every(l => /^\s*- /.test(l))) return `<ul>${lines.map(l => `<li>${inline(l.replace(/^\s*- /, ''))}</li>`).join('')}</ul>`;
      return `<p>${lines.map(l => rulePaare(l, lang) || inline(l)).join('</p><p class="rl">')}</p>`;
    })
    .join('');
}
const GRAMMAR_LEVELS = { leicht: 'einfach', mittel: 'mittel', schwer: 'schwer' };
/* Build 9 (N14): Kasten „Für den Unterricht“ auf schmalen Ansichten (iPad Split View, unter 700 px) einklappbar, damit
   die Aufgabe im ersten Bild beginnt. Standard dort: eingeklappt; Zustand gemerkt (daje-unterricht-kasten-v1).
   Breiter als 700 px ist der Kasten immer offen (CSS), der Knopf dann unsichtbar. */
const TB_KEY = 'daje-unterricht-kasten-v1';
const tbCollapsed = () => {
  try {
    return localStorage.getItem(TB_KEY) !== 'offen';
  } catch {
    return true;
  }
};
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-tb-toggle]');
  if (!b) return;
  const bar = b.closest('.teacher-bar');
  const open = bar.classList.contains('is-collapsed');
  try {
    localStorage.setItem(TB_KEY, open ? 'offen' : 'zu');
  } catch {}
  bar.classList.toggle('is-collapsed', !open);
  b.setAttribute('aria-expanded', String(open));
  b.textContent = open ? 'Werkzeuge ausblenden' : 'Werkzeuge zeigen';
});
/* Auszeichnungen in Übungstexten (Lesetext, Aufgabenstellung, Antworten, Lücken, Erklärungen, Druck):
   **fett**, *kursiv* oder _kursiv_, __unterstrichen__, ~~durchgestrichen~~, ==markiert==. Alles andere bleibt reiner Text.
   Ohne Lookbehind, damit auch ältere iPads (Safari vor 16.4) die Datei laden. */
const RICH = [
  [/\*\*([^\s*](?:[^*\n]*[^\s*])?)\*\*/g, '<b>$1</b>'],
  [/__([^\s_](?:[^_\n]*[^\s_])?)__/g, '<u>$1</u>'],
  [/~~([^\s~](?:[^~\n]*[^\s~])?)~~/g, '<s>$1</s>'],
  [/==([^\s=](?:[^=\n]*[^\s=])?)==/g, '<mark>$1</mark>'],
  [/(^|[\s(«"„'’\[—–\/-])\*([^\s*](?:[^*\n]*[^\s*])?)\*(?=[\s.,;:!?)»"“'’\]—–\/-]|$)/g, '$1<i>$2</i>'],
  [/(^|[\s(«"„'’\[—–\/-])_([^\s_](?:[^_\n]*[^\s_])?)_(?=[\s.,;:!?)»"“'’\]—–\/-]|$)/g, '$1<i>$2</i>']
];
function rich(t) {
  // Build 24 (S23-22): Endungen wie „-ino“ nicht nach dem Bindestrich umbrechen (Text bleibt gleich, nur ein Rahmen)
  return RICH.reduce((h, [re, to]) => h.replace(re, to), esc(String(t ?? '')))
    .replace(/(^|[\s(«„>])([^\s<>()«»„“/]{0,20}(?:\/-\p{L}{1,8})+)(?![\p{L}/-])/gu, '$1<span class="nw">$2</span>') // Build 47 (f): „partito/-a/-i/-e“ nie nach „/-“ umbrechen
    .replace(/(^|[\s(«„>])-(\p{L}{1,12})(?=[\s.,;:!?)»“/<]|$)/gu, '$1<span class="nw">-$2</span>')
    .replace(/\n/g, '<br>');
}
// Für Vorlesen, Bildschirmleser und Vergleiche: Auszeichnungszeichen entfernen
/* Build 47 (D47-01): Die deutsche Anweisung enthält auch, was man zum Lösen braucht (Ausgangssatz, Situation, Felder …), denn
   auf dem Blatt steht sie allein. In der App steht die italienische Anweisung daneben – dort entfallen die Zeilen, die
   wörtlich auch in ihr stehen, sonst läse man sie zweimal. */
function hilfeDaneben(q) {
  const n = t => plainRich(t).toLocaleLowerCase().replace(/[^\p{L}\d]+/gu, ' ').trim();
  const p = n(q.prompt);
  return String(q.promptHelp || '').split('\n').filter((z, i) => !i || !n(z) || !p.includes(n(z))).join('\n').trim();
}
const plainRich = t => String(t ?? '').replace(/\*\*|__|~~|==/g, '').replace(/(^|[\s(])[*_]([^\s*_](?:[^*_\n]*[^\s*_])?)[*_]/g, '$1$2');
const readingInline = rich;
// Build 13 (echte Texte): ehrlicher, ruhiger Hinweis bei selbst geschriebenen Übungstexten (reading.origin „own“).
function textHerkunftHTML() {
  return '<small class="text-herkunft">Übungstext (eigener Text)</small>';
}
function readingHTML(x) {
  const r = x.reading;
  if (!r) return '';
  // Build 24 (L23-02/L23-06): Absätze aus lesetextTeile (gleich in App, Beamer und Druck); Oberstufen-Lesetexte mit
  // Absatznummern [1], [2] …; Worterklärungen („Annotazioni“, „Worthilfen“) als Liste.
  const T = lesetextTeile(x);
  // Build 24 (S23-10, Schüler): Worterklärungen – auch „**Parole utili:** a = b · c = d“ in einer Zeile – stehen in der App
  // zugeklappt direkt unter dem Titel statt 2–3 Bildschirme unter der Stelle, an der das Wort steht (Druck/Beamer unverändert).
  // Lehrkräfte (Beamer) behalten die Worterklärungen als Kasten am Textende (L23-06); Lernende bekommen sie oben zugeklappt.
  const teile = T.teile.map(t => {
    if (t.annot) return isTeacher() ? t : { ...t, glossar: true };
    const m = t.p && /^\s*\*\*(Parole utili|Annotazioni|Worthilfen):?\*\*:?\s*([\s\S]+)$/.exec(t.p);
    if (!m || !m[2].includes(' · ')) return t;
    return { annot: m[1], glossar: true, items: m[2].split(' · ').map(e => e.trim()).filter(Boolean).map(e => { const q = /^(.+?)\s(?:=|:)\s([\s\S]+)$/.exec(e) || /^(.+?):\s([\s\S]+)$/.exec(e); return q ? [q[1], q[2]] : ['', e]; }) };
  });
  const gl = teile.filter(t => t.glossar);
  const glossar = gl.map(t => `<details class="glossar-card"><summary><span class="eyebrow">${rich(String(t.annot).replace(/:$/, ''))}</span> <span class="glossar-n">${t.items.length}</span></summary><dl class="annot glossar-liste">${t.items.map(([k, v]) => `<div>${k ? `<dt>${rich(k)}</dt>` : ''}<dd>${rich(v)}</dd></div>`).join('')}</dl></details>`).join('');
  const T2 = { ...T, teile: teile.filter(t => !t.glossar) };
  return `<section class="reading-card${T.nummern ? ' has-zn' : ''}" lang="${esc(r.language || x.language)}"><span class="eyebrow" lang="${document.documentElement.lang || 'de'}">Text</span>${r.origin === 'own' ? textHerkunftHTML() : ''}${r.title ? `<h3>${rich(r.title)}</h3>` : ''}${glossar}<div class="reading-body"${T.nummern ? ' data-zn="1"' : ''}>${lesetextHTML(T2)}</div></section>`;
}
/* Build 24 (L23-02, L23-06): Lesetext in Absätze und Worterklärungen zerlegen.
   Build 11 (AL-14): Absätze mit Abstand. Viele Lesetexte trennen Absätze nur mit einem Zeilenumbruch; sind die Zeilen
   lang (Prosa, im Mittel über 100 Zeichen), gilt jede Zeile als Absatz. Kurze Zeilen (Dialog, Gedicht) bleiben Zeilen. */
function lesetextTeile(x) {
  const r = x.reading;
  let blocks = String(r.text).split(/\n\s*\n/);
  // Absätze nur mit einfachem Zeilenumbruch (Prosa, im Mittel über 100 Zeichen je Zeile) → eigene Absätze.
  // Build 38 (P3-5): je Block, nicht nur bei einem einzigen Block (sonst klebten die Absätze vor „Parole utili“ zusammen).
  blocks = blocks.flatMap(b => {
    const lines = b.split('\n').filter(l => l.trim());
    return lines.length > 1 && !/^\*\*[^*\n]{2,40}\*\*\s*$/.test(lines[0].trim()) && lines.join('').length / lines.length > 100 ? lines : [b];
  });
  const teile = blocks.map(b => b.trim()).filter(Boolean).map(b => {
    const m = /^\*\*([^*\n]{2,40})\*\*\s*\n([\s\S]+)$/.exec(b);
    if (m) {
      const items = m[2].split(/\s+·\s+|\n+/).map(e => e.trim()).filter(Boolean);
      const mitDef = items.filter(e => /^[^:]{1,80}:\s/.test(e));
      if (items.length >= 2 && mitDef.length >= items.length * 0.7)
        return { annot: m[1], items: items.map(e => { const k = e.indexOf(': '); return k > 0 && k <= 80 ? [e.slice(0, k), e.slice(k + 2)] : ['', e]; }) };
    }
    return { p: b };
  });
  const worte = teile.filter(t => t.p).map(t => t.p).join(' ').split(/\s+/).filter(w => /\p{L}/u.test(w)).length;
  return { teile, worte, nummern: lesetextNummeriert(x, worte) };
}
/* Absatznummern für Oberstufen-Lesetexte (Teil B, Leseverstehen, Sprachmittlung): Kl. 12/13, in Kl. 11 bei Leseverstehen,
   Sprachmittlung und Schreiben; ab 200 Wörtern. Kolloquium-Impulse nicht. */
function lesetextNummeriert(x, worte) {
  const c = x.catalog || {}, g = +c.grade || 0, tags = c.tags || [];
  if (worte < 200 || tags.includes('kolloquium')) return false;
  return g >= 12 || (g === 11 && tags.some(t => ['leseverstehen', 'sprachmittlung', 'scrittura'].includes(t)));
}
/* Build 34 · Druck (P4-18): Zwischenüberschrift eines Lesetexts – nur Fettdruck, oder kurz (bis 120 Zeichen), fett beginnend
   und ohne zweiten Satz („**Fonte A** – dalla voce …“). Sie bekommt keine Absatznummer. */
function lesetextKopf(p) {
  p = String(p || '');
  if (/^\*\*[^*\n]+\*\*$/.test(p)) return true;
  if (!/^\*\*[^*\n]+\*\*/.test(p) || /\n/.test(p)) return false;
  const t = plainRich(p);
  return t.length <= 120 && !/[.!?…]\s+\S/.test(t) && !/[.!?]$/.test(t.trim());
}
function lesetextHTML(T, druck) {
  let n = 0;
  return T.teile
    .map(t => {
      if (t.annot) return `<div class="annot-box"><p class="annot-h"><b>${rich(t.annot)}</b></p><dl class="annot">${t.items.map(([k, v]) => `<div>${k ? `<dt>${rich(k)}</dt>` : ''}<dd>${rich(v)}</dd></div>`).join('')}</dl></div>`;
      // Zwischenüberschrift (nur Fettdruck) zählt nicht als Absatz
      const head = lesetextKopf(t.p);
      if (!T.nummern || head) return `<p>${readingInline(t.p)}</p>`;
      n++;
      return `<p data-abs="${n}"><span class="abs-nr" aria-hidden="true">[${n}]</span> ${readingInline(t.p)}</p>`;
    })
    .join('');
}
/* Musterlösungen: wörtliche Zitate «…» aus einem nummerierten Lesetext bekommen ihre Fundstelle [Absatz]. */
function belegAbsatz(x, text) {
  text = String(text ?? '');
  if (!x || !x.reading || !/«/.test(text)) return text;
  const T = lesetextTeile(x);
  if (!T.nummern) return text;
  const norm = s => plainRich(s).replace(/[’']/g, "'").replace(/\s+/g, ' ').toLowerCase();
  const abs = T.teile.filter(t => t.p && !lesetextKopf(t.p)).map(t => norm(t.p));
  return text.replace(/«([^«»]{6,})»(?!\s*\[\d)/g, (m, zit) => {
    const z = norm(zit).replace(/\s*(?:\[…\]|…|\.\.\.)\s*/g, '\u0000').split('\u0000').filter(Boolean)[0] || '';
    const i = z.length >= 6 ? abs.findIndex(a => a.includes(z)) : -1;
    return i >= 0 ? `${m} [${i + 1}]` : m;
  });
}
/* Zeilennummern (L23-02): gerenderte Zeilen eines nummerierten Lesetexts messen und jede 5. Zeile am linken Rand
   zählen. Die Zählung gilt für dieses Medium (Beamer, Druckblatt); Absatznummern bleiben überall gleich.
   boxes: Behälter in Lesereihenfolge (im Druck: alle Teile des über Seiten geteilten Texts). */
function zeilenNummern(boxes, every = 5) {
  let n = 0;
  boxes.forEach(box => {
    box.querySelectorAll(':scope > .zn').forEach(e => e.remove());
    const br = box.getBoundingClientRect();
    const scale = box.offsetHeight ? br.height / box.offsetHeight || 1 : 1;
    const tops = [];
    box.querySelectorAll('p[data-abs], p.hb-p-cont').forEach(p => {
      const lh = parseFloat(getComputedStyle(p).lineHeight) || parseFloat(getComputedStyle(p).fontSize) * 1.5 || 18;
      const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT, { acceptNode: t => (t.parentElement.closest('.abs-nr') || !t.textContent.trim() ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
      const rects = [];
      const rg = document.createRange();
      for (let t = w.nextNode(); t; t = w.nextNode()) {
        rg.selectNodeContents(t);
        [...rg.getClientRects()].forEach(r => r.width > 0.5 && rects.push(r.top));
      }
      rects.sort((a, b) => a - b);
      let last = -1e9;
      rects.forEach(top => {
        if (top - last > (lh * scale) / 2) tops.push(top), (last = top);
      });
    });
    tops.forEach(top => {
      n++;
      if (n % every) return;
      const s = document.createElement('span');
      s.className = 'zn';
      s.setAttribute('aria-hidden', 'true');
      s.textContent = n;
      s.style.top = (top - br.top) / scale + 'px';
      box.append(s);
    });
  });
  return n;
}
/* App und Beamer: Zeilennummern ab etwa 520 px Textbreite (Tablet quer, Computer, Beamer); neu bei Größe/Schrift. */
const znRO = typeof ResizeObserver === 'function' ? new ResizeObserver(es => es.forEach(e => znApp(e.target))) : null;
function znApp(body) {
  if (!body.isConnected) return znRO && znRO.unobserve(body);
  const on = body.clientWidth >= 520 || document.documentElement.classList.contains('is-beamer');
  body.classList.toggle('zn-on', on);
  if (on) zeilenNummern([body]);
  else body.querySelectorAll(':scope > .zn').forEach(e => e.remove());
}
if (typeof MutationObserver === 'function')
  new MutationObserver(() => {
    document.querySelectorAll('.reading-body[data-zn]:not([data-zn-an])').forEach(b => {
      b.dataset.znAn = '1';
      if (znRO) znRO.observe(b);
      requestAnimationFrame(() => znApp(b));
    });
  }).observe(document.documentElement, { childList: true, subtree: true });
window.addEventListener('beforeprint', () => document.querySelectorAll('.reading-body[data-zn]').forEach(znApp));
/* Merkkasten einer Übung; hat die Übung keinen eigenen, gilt der Merkkasten ihres Themas (wie auf der Themenseite). */
function grammarRuleOf(x) {
  const g = x.grammar;
  if (g.rule) return { rule: g.rule, help: g.ruleHelp };
  if (typeof grTopics !== 'function') return null;
  const t = grTopics().find(t => t.id === g.topic);
  return t && t.rule ? { rule: t.rule, help: t.ruleHelp } : null;
}
/* Build 12 (L6): Verrät der Merkkasten die Lösungen? Bei Zuordnungen stehen dann ≥ 50 % der Paare (links und rechts) wörtlich
   im Merkkasten, bei Tabellen ≥ 50 % der (mind. 4) Antworten mit ≥ 4 Buchstaben. Dann ist der Merkkasten zunächst zu
   (erst selbst versuchen, dann nachschlagen) und wird beim Einzeldruck nicht von selbst mitgedruckt. Daten bleiben unverändert. */
function ruleReveals(x) {
  if (!x || x.kind !== 'grammar' || !Array.isArray(x.questions)) return false;
  const r = grammarRuleOf(x);
  if (!r || !r.rule) return false;
  const norm = t => ' ' + String(t || '').replace(/\*\*|__|[*_`]/g, '').toLowerCase().replace(/[^\p{L}\p{N}']+/gu, ' ').trim() + ' ';
  const txt = norm(r.rule);
  const has = t => { const n = norm(t); return n.trim().length > 0 && txt.includes(n); };
  return x.questions.some(q => {
    if (q.type === 'matching' && q.pairs && q.pairs.length >= 3) return q.pairs.filter(p => has(p.left) && has(p.right)).length / q.pairs.length >= 0.5;
    if (q.type === 'table_fill' && q.rows) {
      const a = q.rows.flat().filter(c => c && typeof c === 'object').map(c => (c.acceptedAnswers || [])[0] || '').filter(t => t.length >= 4);
      return a.length >= 4 && a.filter(has).length / a.length >= 0.5;
    }
    return false;
  });
}
function grammarSideHTML(x) {
  const g = x.grammar;
  const r = grammarRuleOf(x);
  const verraet = r && ruleReveals(x);
  return readingHTML(x) + (r ? `<details class="rule-card rule-fold${verraet ? ' rule-verraet' : ''}"${window.innerWidth > 860 && !verraet ? ' open' : ''}><summary><span class="eyebrow">Merkkasten</span><b>${esc(g.topicTitle)}</b>${verraet ? '<small class="rule-erst">Enthält die Lösungen: erst selbst versuchen, dann aufklappen.</small>' : ''}</summary>${ruleBodyHTML(r.rule, r.help, x.language)}</details>` : '');
}
function renderListening(preview = false) {
  const x = currentLesson();
  if (!x) return nav('hoeren');
  preview = preview || !findTask(x.id);
  const state = lessonProgress();
  const teacher = isTeacher();
  const gram = x.kind === 'grammar';
  const cils = !!x.catalog?.tags?.includes('cils');
  $('breadcrumb').textContent = (cils ? 'Prüfungstraining · ' : gram ? 'Grammatik · ' : 'Hörverstehen · ') + x.title.replace(/\s*\(ambito tematico:[^)]*\)\s*$/, '');
  const working = teacher && isWorkingLesson(x);
  const focus = !teacher && focusMode() && x.questions.length > 1;
  if (focusLesson !== x.id) {
    focusLesson = x.id;
    focusIndex = 0;
    bannerKlein = false;
  }
  focusIndex = Math.min(focusIndex, x.questions.length - 1);
  const kept = retryKept(x, state);
  $('main').innerHTML = `<div class="page lesson-page">
    ${EMBED ? '' : cils ? `<button class="quiet back-link" data-pt-back="${esc(x.level)}">Prüfungstraining · ${esc(x.level)}</button>` : gram ? `<button class="quiet back-link" data-gr-topic="${esc(x.grammar.topic)}">${esc(x.grammar.topicTitle)}</button>` : '<button class="quiet back-link" data-nav="hoeren">Alle Hörübungen</button>'}
    ${working ? `<div class="draftbar"><b>Arbeitsfassung</b><span>${cils ? 'Der Text beruht auf einem Artikel aus dem Netz. Für den eigenen Unterricht in Ordnung; vor „Für alle freigeben“ bitte die Nutzungsrechte prüfen.' : workingStatusHTML(x, gram)}</span>${teacher && editorState.items.some(i => edId(i) === x.id) ? `<button class="quiet" data-ed-edit="${esc(x.id)}">In der Redaktion bearbeiten</button>` : ''}</div>` : ''}
    ${preview ? '<div class="draftbar"><b>Entwurf</b><span>Lokaler Redaktionsentwurf, nicht freigegeben.</span></div>' : ''}
    <header class="lesson-head">
      <div>
        <div class="lesson-chips">${x.language === 'it' ? '' : `<span class="chip-solid">${esc(portalLang(x.language))}</span>`}${levelPill(x.level)}${gram ? `<span class="chip-plain gr-level gr-${x.grammar.difficulty}">${GRAMMAR_LEVELS[x.grammar.difficulty]}</span>${cils ? `<span class="chip-plain">${esc(x.catalog.textbook.unit || 'CILS')}</span>` : x.catalog?.textbook?.series ? ((t) => `<span class="chip-plain chip-ort" title="${esc(t)}">${esc(t)}</span>`)((isCourseSeries(x.catalog.textbook.series) && ANNO_NAMES[x.catalog.textbook.volume] ? ANNO_NAMES[x.catalog.textbook.volume] : x.catalog.textbook.series + ' ' + (x.catalog.textbook.volume || '')) + ' · ' + (x.catalog.textbook.unit || '').replace(/^(Lehrplan|Extra) · /, '')) : ''}` : `<span class="chip-plain">${MEDIA_LABELS[mediaKind(x)]}</span>`}</div>
        <h1 lang="${esc(x.language)}">${titelAmbito(plainRich(x.title))}</h1>
        ${gram && /·\s*livello (facile|medio|difficile)\.?$/.test(x.description || '') ? '' : `<p>${esc(plainRich(visibleText(x.description)))}</p>`}
      </div>
      ${lessonSaveButton(x.id)}
    </header>
    ${!teacher && isUncheckedLesson(x) ? `<p class="unchecked-note" role="note"><b>${x.kind === 'grammar' ? 'Noch nicht fachlich geprüft.' : 'Noch nicht am Audio geprüft.'}</b> <span>Kommt dir eine Lösung falsch vor? Frag deine Lehrkraft.</span></p>` /* Build 12: Lesetexte (Sprachmittlung) haben kein Audio */ : ''}
    ${seriesSwitcher(x)}
    <div class="listening-layout${gram && !x.reading && !grammarRuleOf(x) && !warmupHTML(x) ? ' is-solo' : ''}${x.reading || !gram ? ' lay-text' : grammarRuleOf(x) ? ' lay-regel' : ''}">
      <div class="l-side">
        ${gram ? auftragHTML(x) + warmupHTML(x) /* Build 24 (S23-21): Einstieg vor dem Text */ + grammarSideHTML(x) : `<section class="media-box">${playerHTML(x)}</section>${readingHTML(x)}`}
        ${gram ? '' : warmupHTML(x)}
        ${gram ? '' : hoerVorherHTML(x)}
        <div class="l-tools">${toolsHTML(x, state, preview)}</div>
      </div>
      <section class="l-tasks">
        ${
          teacher && !preview
            ? `<section class="teacher-bar${tbCollapsed() ? ' is-collapsed' : ''}"><div><b>Für den Unterricht</b><button type="button" class="quiet tb-toggle" data-tb-toggle aria-expanded="${!tbCollapsed()}">${tbCollapsed() ? 'Werkzeuge zeigen' : 'Werkzeuge ausblenden'}</button></div><div class="teacher-actions"><button class="button secondary" data-teaching="${esc(x.id)}">Material und Druck</button>${typeof hwButton === 'function' ? hwButton((gram ? 'g:' : 'l:') + x.id) : ''}${typeof wsButton === 'function' ? wsButton(x.id) : ''}<button class="button secondary" data-portal="toggle-key" aria-pressed="${teacherKeyVisible}">${teacherKeyVisible ? 'Lösungen ausblenden' : 'Lösungen einblenden'}</button><details class="tb-mehr"><summary class="button secondary" aria-label="Weitere Aktionen">…</summary><div class="tb-mehr-menu">${editorState.items.some(i => edId(i) === x.id) ? `<button class="button secondary" data-ed-edit="${esc(x.id)}">In der Redaktion bearbeiten</button>` : `<button class="button secondary" data-ed-copy="${esc(x.id)}">Als eigene Übung bearbeiten</button>`}${typeof liveEditButton === 'function' ? liveEditButton(x.id) : ''}</div></details></div></section>`
            : ''
        }
        ${teacher && !preview ? teacherNotesHTML(x) : ''}
        <div class="tasks-head"><h2>${teacher || gram ? 'Aufgaben' : 'Was hast du verstanden?'}</h2><span id="listen-answer-count">${answerCountText(x, state)}</span></div>
        ${!teacher && x.questions.length > 1 ? `<div class="view-switch" role="group" aria-label="Darstellung der Aufgaben"><button type="button" data-focus="on" aria-pressed="${focus}">Eine nach der anderen</button><button type="button" data-focus="off" aria-pressed="${!focus}">Alle auf einmal</button></div>` : ''}
        <div class="qsteps${x.questions.length < 2 ? ' is-single' : ''}" id="qsteps" aria-hidden="true">${stepsHTML(x, state)}</div>
        ${resultBanner(x, state)}
        <form id="listening-form" class="${focus ? 'focus' : ''}${focus && focusZiel(x, focusIndex, 1) < 0 ? ' at-end' : ''}" novalidate>
          ${(() => {
            // Zwischenüberschrift, sobald ein neuer Abschnitt beginnt (z. B. „Primo ascolto“), nicht im Fokus-Modus.
            let last = '';
            return x.questions
              .map((q, i) => {
                const m = q.prompt.match(QUESTION_PHASE);
                const head = !focus && m && m[1] !== last ? `<h3 class="q-section" lang="${x.language}">${esc(m[1])}</h3>` : '';
                if (m) last = m[1];
                return head + questionHTML(x, q, i, kept?.whole.includes(q.id) ? { ...state, checked: true } : state);
              })
              .join('');
          })()}
          ${focus ? focusNavHTML(x) : ''}
          <div class="checkbar"><span id="check-hint">${state.checked ? 'Du kannst Antworten ändern und erneut prüfen.' : checkHint(state)}</span><button class="button primary large" type="submit" aria-keyshortcuts="Meta+Enter Control+Enter">${submitLabelHTML(state.checked || state.tries > 0, x)}</button>${typeof exKuerzelHTML === 'function' ? exKuerzelHTML(x) : ''}</div>
        </form>
        ${followHTML(x)}
        <section class="note-card"><label class="field"><span>${teacher ? 'Notiz zur Unterrichtsplanung' : 'Deine Notiz zu dieser Übung'}</span><textarea id="listening-note" maxlength="2000" placeholder="Was möchtest du dir merken?">${esc(portalProfile().notes[x.id] || '')}</textarea></label><small id="note-status" role="status">Wird beim Tippen gespeichert.</small></section>
        <div class="session-actions"><button class="button secondary" data-portal="reset-listening">Neue Runde beginnen</button></div>
      </section>
    </div>
    ${EMBED ? `<footer class="embed-foot"><a class="brandmark" href="${esc(dajeLinkBase().href)}" target="_blank" rel="noopener">daje · © 2026 <span class="embed-logo">theisapps</span></a></footer>` : ''}
  </div>`;
  if (focus && bannerKlein) document.querySelector('.lesson-page .result-banner')?.classList.add('is-klein');
  applyRetryKeep(x, state);
  afterCheckBar(state);
  const audio = $('listening-audio');
  if (audio) {
    audio.addEventListener('ended', () => {
      const b = document.querySelector('[data-portal="play-audio"]');
      if (b) b.textContent = 'Noch einmal abspielen';
    });
    audio.addEventListener('error', () => {
      $('audio-status').textContent =
        'Diese Aufnahme konnte nicht geladen werden. Bitte Quelle und Erreichbarkeit prüfen.';
    });
  }
  document.querySelector('.listen-transcript')?.addEventListener('toggle', e => {
    state.transcriptOpened = e.target.open;
    if (e.target.open && !teacher) state.usedTranscript = true;
    persistPortal();
  });
}

/* Build 13 (UI13-12): Bei großer Schrift auf dem iPhone zeigt der Knopf nur „Korrigieren“, damit die Leiste einzeilig
   bleibt; der Name für VoiceOver bleibt „Antworten korrigieren“ (die Kurzform ist aria-hidden). */
function submitLabelHTML(again, x) {
  // Build 24 (S23-08): Ohne bewertbare Frage (Teil B, Sprachmittlung, Kolloquium) verspricht der Knopf keine Korrektur.
  if (x && !x.questions.some(GRADED)) return again ? 'Erneut abgeben' : '<span class="cb-lang">Abgeben und vergleichen</span><span class="cb-kurz" aria-hidden="true">Abgeben</span>';
  return again ? 'Erneut prüfen' : '<span class="cb-lang">Antworten korrigieren</span><span class="cb-kurz" aria-hidden="true">Korrigieren</span>';
}
/* Nach dem Korrigieren (UI8-04): Die Leiste verschwindet, die Hauptaktion steht im Ergebnis („Fehler wiederholen“
   bzw. „Nächste Übung“). Wer danach eine Antwort ändert, bekommt sie wieder (updateListeningProgress). */
function afterCheckBar(state) {
  const bar = document.querySelector('#listening-form .checkbar');
  if (bar) bar.hidden = !!state.checked;
}
/* Antwort geändert: Zähler und Markierungen aktualisieren, ohne die Seite neu aufzubauen. */
function updateListeningProgress() {
  const x = currentLesson();
  if (!x) return;
  const state = lessonProgress();
  $('listen-answer-count').textContent = answerCountText(x, state);
  const steps = $('qsteps');
  if (steps) steps.innerHTML = stepsHTML(x, state);
  refreshFocusNav(x);
  document.querySelectorAll('.listen-feedback,.result-banner').forEach(el => el.remove());
  document
    .querySelectorAll('.is-correct,.is-wrong')
    .forEach(el => el.closest('[data-kept]') || el.classList.remove('is-correct', 'is-wrong'));
  if ($('check-hint')) $('check-hint').textContent = checkHint(state);
  const submit = document.querySelector('#listening-form [type=submit]');
  if (submit) {
    submit.innerHTML = submitLabelHTML(state.tries > 0, x);
    submit.closest('.checkbar')?.removeAttribute('hidden');
  }
  if (retryKept(x, state)) applyRetryKeep(x, state);
}

/* ---------- Wortschatzbibliothek ---------- */

function vocabularyLibrary() {
  const extras = contentList('vocabulary');
  const teacher = isTeacher();
  const due = dueWordCount();
  const day = activeProfile().history[nowDate()];
  const goal = activeProfile().goal || 10;
  const done = day?.ids.length || 0;
  const lead = teacher
    ? `<section class="feature-card"><div><div class="eyebrow">Für den Unterricht</div><h2>Wortlisten zum Üben und Teilen</h2><p>Wähle eine Liste und teile den Link über „Teilen“ oben. Lernende üben ohne Anmeldung.</p></div></section>`
    : `<section class="feature-card"><div><div class="eyebrow">Heute</div><h2>${due ? plural(due, 'Wort wartet', 'Wörter warten') + ' auf ein Wiedersehen.' : 'Eine kleine Runde passt immer.'}</h2><p>${done} von ${goal} Wörtern heute geübt.</p><div class="lcard-progress" aria-hidden="true"><i style="width:${Math.min(100, Math.round((100 * done) / goal))}%"></i></div></div><button class="button primary large" data-extra="recommend">${due ? 'Jetzt wiederholen' : 'Runde starten'}</button></section>`;
  $('main').innerHTML = `<div class="page">
    <header class="page-head place-head"><h1>Wortschatz</h1><p>Wähle eine Liste. Danach entscheidest du, wie du übst: Karten, Schreiben, Zuordnen, Erklärungen oder alles gemischt.</p></header>
    ${lead}
    ${sectionHead('', 'Wortlisten')}
    <div class="cards-grid sets">${baseVocabCard()}${extras.map(x => setCard(x, 'activity')).join('')}</div>
    <section class="lookup-grid">
      <article class="lookup-card"><div><h3>Wörter nachschlagen</h3><p class="muted">In allen Listen suchen, auf Italienisch, Englisch oder Deutsch.</p></div><button class="button secondary" data-nav="wortschatz">Öffnen</button></article>
      <article class="lookup-card"><div><h3>Verben im Presente</h3><p class="muted">Formen üben und überprüfen.</p></div><button class="button secondary" data-nav="verben">Öffnen</button></article>
    </section>
  </div>`;
}
