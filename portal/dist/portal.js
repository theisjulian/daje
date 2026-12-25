'use strict';
/* Lernsprache (Sprache der Inhalte), getrennt von der Sprache der Oberfläche. Standard: Italienisch. */
const LERN_KEY = 'daje-lernsprache-v1';
// daje ist vorerst nur für Italienisch. Weitere Sprachen (zuerst Englisch) hier wieder eintragen;
// Inhalte und Code für andere Sprachen bleiben erhalten, sie werden nur ausgeblendet.
const LERN_ALL = { it: 'Italiano', en: 'English', fr: 'Français', es: 'Español' };
const LERN_ACTIVE = ['it'];
const LERN_NAMES = Object.fromEntries(LERN_ACTIVE.map(l => [l, LERN_ALL[l]]));
function lernSprache() {
  try {
    const v = localStorage.getItem(LERN_KEY);
    return LERN_NAMES[v] ? v : 'it';
  } catch (e) {
    return 'it';
  }
}
function setLernSprache(l) {
  if (!LERN_NAMES[l]) return;
  try {
    localStorage.setItem(LERN_KEY, l);
  } catch (e) {}
}
let portalFilters = { language: lernSprache(), level: 'all', media: 'all', hideWorking: false, query: '' },
  openedListening = null,
  studioSelection = null,
  studioTab = 'all',
  editorMessage = '',
  lastValidation = null;
let editorState = { items: [] },
  speechActive = false,
  portalAudience = 'learn',
  teacherLessonId = null;
const portalLang = l => TheisContent.LANGUAGES[l] || l;
function portalProfile() {
  const p = activeProfile();
  if (!p.portal)
    p.portal = { favorites: [], history: [], listening: {}, notes: {}, recordHistory: true };
  return p.portal;
}
function persistPortal() {
  return persistProfiles();
}
const SEED_STAMP = '2026-10-25T00:00:00.000Z';
function withExtra(x) {
  const e = typeof LISTENING_EXTRA !== 'undefined' && LISTENING_EXTRA[x.id];
  if (!e) return x;
  const have = new Set((x.questions || []).map(q => q.id));
  const add = [...e.pre, ...e.post].filter(q => !have.has(q.id));
  // Kernaufgaben ohne Abschnitt gehören zwischen „vor“ und „nach dem Hören“: als „beim Hören“ kennzeichnen.
  const during = { it: 'Durante l’ascolto: ', en: 'While listening: ', fr: 'Pendant l’écoute : ', es: 'Mientras escuchas: ' }[x.language] || '';
  const core = (x.questions || []).map(q => (during && !QUESTION_PHASE.test(q.prompt) ? { ...q, prompt: during + q.prompt } : q));
  return {
    ...x,
    questions: [...e.pre.filter(q => !have.has(q.id)), ...core, ...e.post.filter(q => !have.has(q.id))],
    description: e.description || x.description,
    teacherNotes: x.teacherNotes || e.teacherNotes,
    levelLabel: x.levelLabel || e.levelLabel,
    estimatedMinutes: Math.max(x.estimatedMinutes || 0, Math.round((x.questions.length + add.length) * 1.2))
  };
}
/* Eigene Gliederung der Wortlisten und Grammatik nach Lernjahren (früher nach Lehrwerk benannt). */
const COURSE_SERIES = 'Corso daje';
const ANNO_NAMES = { 1: 'Primo anno', 2: 'Secondo anno', 3: 'Terzo anno', 4: 'Quarto anno', 5: 'Quinto anno', 6: 'Sesto anno' };
const isCourseSeries = s => s === COURSE_SERIES || /ecco/i.test(String(s || ''));
function contentList(kind) {
  const reviewIds = new Set(LISTENING_REVIEW_SEEDS.map(x => x.id));
  // Betreiber-Korrekturen (grundstock/korrekturen): entfernte IDs fehlen, korrigierte ersetzen eingebaute Hörübungen.
  const removed = new Set(typeof STOCK_REMOVED !== 'undefined' ? STOCK_REMOVED : []);
  const stockIds = new Set(STOCK_PACKAGES.map(x => x.id));
  const builtIn =
    kind === 'listening'
      ? [
          ...[...LISTENING_SEEDS, ...LISTENING_REVIEW_SEEDS].filter(x => !stockIds.has(x.id)).map(withExtra),
          ...STOCK_PACKAGES.filter(x => x.kind === 'listening')
        ]
      : kind === 'grammar'
        ? STOCK_PACKAGES.filter(x => x.kind === 'grammar' && x.grammar?.origin !== 'original')
      : kind === 'vocabulary'
        ? [
            ...contentList('listening')
              .filter(x => x.vocabulary?.length)
              .map(activityVocabularyPackage),
            ...STOCK_PACKAGES.filter(x => x.kind === 'vocabulary')
          ]
        : [];
  const seeds = builtIn.filter(x => !removed.has(x.id));
  const local = editorState.items
    .filter(
      x =>
        x.payload?.kind === kind &&
        (x.status === 'published' || (kind === 'listening' && reviewIds.has(x.payload.id)))
    )
    // Unveränderte Redaktionsfassungen bekommen Zusatzaufgaben und Unterrichtsplan wie die Vorlage.
    .map(x => (x.updatedAt === SEED_STAMP ? withExtra(x.payload) : x.payload));
  // Von der Lehrkraft per Link geteilte Übungen (studio.js) erscheinen bei Lernenden mit im Katalog.
  const shared = typeof sharedPackages === 'function' ? sharedPackages().filter(x => x.kind === kind) : [];
  const overridden = new Set([...local, ...shared].map(x => x.id));
  // Eigene Übungen bleiben in jeder Sprache sichtbar; mitgelieferte nur in den aktiven Lernsprachen
  const ownIds = new Set(editorState.items.filter(x => x.updatedAt !== SEED_STAMP).map(x => x.payload?.id).filter(Boolean));
  const all = [...seeds.filter(x => !overridden.has(x.id)), ...shared.filter(x => !local.some(l => l.id === x.id)), ...local].filter(x => !x.language || LERN_ACTIVE.includes(x.language) || ownIds.has(x.id));
  // Build 24 (L23-03, Inhaberregel 7k-b21-hoeren): Lernende sehen nur Hörpakete, die wir verwenden dürfen –
  // keine mit offenen Rechten, keine Redaktionsentwürfe, keine mit unbekanntem Kanal oder KI-gestützten Aufgaben.
  // Lehrkräfte sehen sie weiter mit Hinweis. Daten bleiben unverändert.
  return kind === 'listening' && !(typeof isTeacher === 'function' && isTeacher()) ? all.filter(x => ownIds.has(x.id) || !listeningHiddenForLearners(x)) : all;
}
function listeningHiddenForLearners(x) {
  // Nur für Browsertests der Lernenden-Ansicht von YouTube-Übungen (Player, Fokus-Modus): wie ein freigegebenes Paket
  if (typeof window !== 'undefined' && window.DAJE_E2E && window.DAJE_E2E_ALLE_HOEREN) return false;
  return (
    !!x &&
    (lessonRightsOpen(x) ||
      LISTENING_REVIEW_SEEDS.some(item => item.id === x.id) ||
      /Keine Freigabe|KI-Unterstützung|noch nicht ermittelt|Originaltitel unbekannt/.test(JSON.stringify([x.sources || [], x.reviewNotes || [], x.media?.channel || ''])))
  );
}
function activityVocabularyPackage(x) {
  return {
    format: 'theis-learning-package',
    schemaVersion: '1.1',
    kind: 'vocabulary',
    id: x.id,
    title: 'Wortschatz · ' + x.title,
    language: x.language,
    translationLanguage: 'de',
    level: x.level,
    description: 'Wörter und Wendungen aus dieser Hörübung.',
    topics: x.topics,
    cover: x.cover || 'wave',
    collection: 'Hörverstehen',
    section: x.title,
    sources: x.sources,
    reviewNotes: x.reviewNotes || [],
    entries: x.vocabulary || []
  };
}
/* Runde 10 (IN-5): zwei getrennte Angaben.
   - Prüfstand (reviewStatus „unchecked“): Aufgaben und Lösungen noch nicht an der Quelle geprüft → Lernende sehen einen Hinweis.
   - Rechte (sources[].rights „needs_review“): nur für Lehrkräfte sichtbar, sperrt „Für alle freigeben“.
   isWorkingLesson („Arbeitsfassung“) umfasst beides und bleibt für Filter und Sperren. */
function isUncheckedLesson(x) {
  return !!x && x.reviewStatus === 'unchecked';
}
function lessonRightsOpen(x) {
  return !!x && (x.sources || []).some(source => source.rights === 'needs_review');
}
function isWorkingLesson(x) {
  return (
    LISTENING_REVIEW_SEEDS.some(item => item.id === x.id) ||
    isUncheckedLesson(x) ||
    lessonRightsOpen(x)
  );
}
function workingLessonNotice(x) {
  // Build 24 (L23-04): derselbe genaue Satz wie im Übungskopf (workingStatusHTML) – „Nutzungsrechte“ nur bei offenen
  // Rechten, „Transkript“ nur bei Hörübungen; Lese- und Schreibaufgaben: „noch nicht fachlich geprüft“.
  return isWorkingLesson(x)
    ? '<div class="editor-banner"><b>Arbeitsfassung · Prüfung offen.</b> ' +
        workingStatusHTML(x, x.kind === 'grammar') +
        (editorState.items.some(i => edId(i) === x.id)
          ? ` <button class="quiet" data-ed-edit="${esc(x.id)}">In der Redaktion bearbeiten</button>`
          : '') +
        '</div>'
    : '';
}
/* Übung mit Aufgaben (Hörübung oder Grammatikübung) nach ID. */
function findTask(id) {
  return contentList('listening').find(x => x.id === id) || contentList('grammar').find(x => x.id === id);
}
function currentLesson() {
  return (
    findTask(openedListening) ||
    editorState.items.find(x => x.payload?.id === openedListening)?.payload
  );
}
function favoriteKey(kind, id) {
  return kind + ':' + id;
}
function isFavorite(kind, id) {
  return portalProfile().favorites.includes(favoriteKey(kind, id));
}
function favoriteButton(kind, id) {
  return `<button class="save-content ${isFavorite(kind, id) ? 'saved' : ''}" data-favorite-kind="${kind}" data-favorite-id="${esc(id)}" aria-pressed="${isFavorite(kind, id)}">${isFavorite(kind, id) ? 'Gemerkt' : 'Merken'}</button>`;
}
function waveHTML() {
  return (
    '<div class="sound-art" aria-hidden="true">' +
    Array.from(
      { length: 27 },
      (_, i) => `<i style="--wave:${18 + Math.round(Math.abs(Math.sin(i * 0.61)) * 65)}%"></i>`
    ).join('') +
    '</div>'
  );
}
function transcriptForDisplay(text) {
  return String(text || '')
    .replace(
      /^\[(?:Übermittelte|Übermittelter|Von Gemini|Automatische YouTube|Automatische Untertitel)[^\]]*\]\s*/s,
      ''
    )
    .replace(/^(?:Ausschnitt[^\n]*|\[Sprecherwechsel ungesichert\])\n?/, '')
    .replace(/\[(\d{2}:\d{2}); laut Gemini\]/g, '[$1]')
    .replace(/\[(?:Wortlaut zu prüfen|Wortlaut unsicher|unverständlich)\]/g, '[…]')
    .trim();
}
/* Mitschrift, wie sie angezeigt oder gedruckt werden darf; '' wenn keine da ist oder die Rechte sie nicht erlauben
   (fremde Videos: transcriptPublic fehlt oder false, siehe content-contract.js transcriptVisible). */
function transcriptShown(x) {
  return TheisContent.transcriptVisible(x) ? transcriptForDisplay(x.transcript) : '';
}
/* Titelbild einer Hörübung. Eigene Fotos zuerst; bei YouTube-Videos das Titelbild des Videos (beim
   Veröffentlichen in guter Auflösung mitgeliefert, sonst lokal oder direkt von YouTube); sonst ein gestaltetes
   Cover in der Farbe der Sprache. Lädt ein Bild nicht, springt das gestaltete Cover ein. */
const COVER_HUE = { it: 10, en: 228, fr: 196, es: 38, de: 150 };
const COVER_SONG = /^(musik|musica|music|musique|lied|song|canzone)$/i;
function coverKind(x) {
  if (x.media?.type === 'film') return 'Film';
  if ((x.topics || []).some(t => COVER_SONG.test(t))) return 'Lied';
  return { youtube: 'Video', audio: 'Audio', link: 'Weblink' }[x.media?.type] || 'Dialog';
}
function coverSeed(id) {
  let h = 0;
  for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}
function generatedCoverHTML(x) {
  const seed = coverSeed(x.series || x.id);
  const hue = (COVER_HUE[x.language] ?? 280) + ((seed % 5) - 2) * 9;
  const [main, ...rest] = String(x.title).split(' · ');
  return `<span class="hcover" style="--hc:${hue};--hc-l:${38 + (seed % 3) * 4}%;--hc-x:${55 + (seed % 4) * 12}%" aria-hidden="true"><span class="hc-kind">${esc(coverKind(x))}</span><span class="hc-title">${esc(main)}</span>${rest.length ? `<span class="hc-sub">${esc(rest.join(' · '))}</span>` : ''}</span>`;
}
/* Bildquelle des Video-Titelbilds; Ersatz-Adresse für den Fall, dass die große Fassung fehlt.
   Abgeschaltet (Urheberrecht/Datenschutz): Titelbilder fremder Videos werden weder als Kopie mitgeliefert
   noch vorab von i.ytimg.com geladen; Videos zeigen das gestaltete Cover, YouTube erst beim Abspielen.
   Zum Wiedereinschalten VIDEO_THUMBS auf true setzen (nur mit geklärten Bildrechten). */
const VIDEO_THUMBS = false;
function youtubeThumb(x) {
  if (!VIDEO_THUMBS) return null;
  const id = x.media?.type === 'youtube' && /^[A-Za-z0-9_-]{11}$/.test(x.media.videoId || '') ? x.media.videoId : '';
  if (!id) return null;
  const built = (typeof YT_THUMBS === 'object' && YT_THUMBS[id]) || null;
  if (built) return { src: built.src, box: built.box, next: LOCAL_VIDEO_THUMBNAILS[id] || '' };
  if (LOCAL_VIDEO_THUMBNAILS[id]) return { src: LOCAL_VIDEO_THUMBNAILS[id], next: '' };
  // hqdefault gibt es zu jedem Video (480×360 mit Balken, die yt-box abschneidet); maxres nicht immer.
  return { src: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, box: true, next: '' };
}
/* Hat die Übung ein echtes Bild (Foto oder Video-Titelbild)? Dann steht der Titel neben dem Bild. */
const hasPhotoCover = x => !!(x.coverImage || PHOTOS[x.cover] || youtubeThumb(x));
function lessonCoverHTML(x) {
  const own = x.coverImage || PHOTOS[x.cover]?.file;
  if (own) {
    const alt = x.coverImage ? 'Titelbild: ' + x.title : PHOTOS[x.cover].alt;
    return `<img src="${esc(own)}" alt="${esc(alt)}" loading="lazy" decoding="async">`;
  }
  const yt = youtubeThumb(x);
  if (yt)
    return `<img class="yt-thumb${yt.box ? ' yt-box' : ''}" src="${esc(yt.src)}" data-next="${esc(yt.next)}" alt="${esc('Videovorschau: ' + x.title)}" loading="lazy" decoding="async" referrerpolicy="no-referrer"><template>${generatedCoverHTML(x)}</template>`;
  return generatedCoverHTML(x);
}
/* Fehlt ein Video-Titelbild: erst die Ersatz-Adresse, dann das gestaltete Cover. */
document.addEventListener(
  'error',
  e => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !img.classList.contains('yt-thumb')) return;
    const next = img.dataset.next;
    if (next) {
      img.dataset.next = '';
      img.classList.remove('yt-box');
      img.src = next;
      return;
    }
    const tpl = img.nextElementSibling;
    if (tpl && tpl.tagName === 'TEMPLATE') {
      img.replaceWith(tpl.content.cloneNode(true));
      tpl.remove();
    } else img.remove();
  },
  true
);
/* Vom maxres-Bild liefert YouTube bei fehlender Fassung ein graues 120×90-Bild ohne Fehler: wie Fehler behandeln. */
document.addEventListener(
  'load',
  e => {
    const img = e.target;
    if (img instanceof HTMLImageElement && img.classList.contains('yt-thumb') && img.naturalWidth && img.naturalWidth <= 120)
      img.dispatchEvent(new Event('error'));
  },
  true
);
const LISTENING_FORMAT_LABELS = {
  single_choice: 'Einfachauswahl',
  multiple_choice: 'Mehrfachauswahl',
  true_false: 'Richtig / Falsch',
  true_false_ng: 'Richtig / Falsch / Nicht im Text',
  word_select: 'Gehörte Wörter',
  short_answer: 'Kurzantwort',
  gap_fill: 'Lückentext',
  gap_choice: 'Lückentext mit Auswahl',
  note_fill: 'Notizen ergänzen',
  table_fill: 'Tabelle ergänzen',
  error_correction: 'Fehler korrigieren',
  sentence_completion: 'Sätze vervollständigen',
  matching: 'Zuordnung',
  speaker_match: 'Wer sagt was?',
  categorize: 'Kategorien zuordnen',
  ordering: 'Reihenfolge',
  open_answer: 'Offene Antwort'
};
/* Aufgabentypen in Gruppen (Redaktion, Formatübersicht). Kurzbeschreibung für Lehrkräfte. */
const FORMAT_GROUPS = [
  ['Ankreuzen', [
    ['single_choice', 'Eine richtige Antwort wählen.'],
    ['multiple_choice', 'Mehrere richtige Antworten wählen.'],
    ['true_false', 'Aussage mit dem Gehörten vergleichen.'],
    ['true_false_ng', 'Wie Richtig/Falsch, dazu „steht nicht im Text“ (Prüfungsformat).'],
    ['word_select', 'Aus einer Wortliste alle Wörter ankreuzen, die vorkommen.']
  ]],
  ['Ergänzen', [
    ['short_answer', 'Zahl, Ort, Name oder kurze Formulierung notieren.'],
    ['gap_fill', 'Wörter oder Zahlen in einen Text eintragen, auf Wunsch mit Wortkasten.'],
    ['sentence_completion', 'Begonnene Sätze mit Informationen aus dem Hörtext zu Ende führen.'],
    ['gap_choice', 'In jeder Lücke das richtige Wort auswählen.'],
    ['note_fill', 'Stichpunkte wie beim Mitschreiben ergänzen.'],
    ['table_fill', 'Raster mit Personen, Orten, Zeiten ausfüllen.'],
    ['error_correction', 'Falsche Angaben in einer Zusammenfassung verbessern.']
  ]],
  ['Zuordnen und ordnen', [
    ['matching', 'Paare bilden, z. B. Person und Aussage.'],
    ['speaker_match', 'Aussagen den Sprecherinnen und Sprechern zuordnen.'],
    ['categorize', 'Begriffe in Gruppen sortieren, z. B. dafür / dagegen.'],
    ['ordering', 'Ereignisse in die richtige Reihenfolge bringen.']
  ]],
  ['Frei schreiben', [['open_answer', 'Eigene Antwort mit Musterlösung, ohne automatische Bewertung.']]]
];
const GRADED = q => q.type !== 'open_answer';
function lessonFormats(x) {
  return [...new Set(x.questions.map(q => LISTENING_FORMAT_LABELS[q.type]))].join(' · ');
}
function listeningFormatGuide() {
  return `<details class="format-guide glass"><summary>Welche Aufgabenformen gibt es?</summary><div class="format-grid">${FORMAT_GROUPS.map(
    ([g, list]) => `<section><h3>${esc(g)}</h3><ul>${list.map(([t, d]) => `<li><b>${esc(LISTENING_FORMAT_LABELS[t])}</b> · ${esc(d)}</li>`).join('')}</ul></section>`
  ).join('')}</div><p class="small muted">Die Aufgaben führen vom Globalverstehen zu Details und Zusammenhängen. Offene Antworten werden nicht automatisch bewertet: Lernende vergleichen selbst mit der möglichen Lösung.</p></details>`;
}
function openListening(id, preview = false) {
  stopListening();
  const x =
    findTask(id) ||
    (preview ? editorState.items.find(x => x.payload?.id === id)?.payload : null);
  if (!x) {
    nav('hoeren');
    return toast('Diese Übung ist hier nicht verfügbar.');
  }
  openedListening = id;
  view = 'hoeruebung';
  session = null;
  if (!preview) {
    const p = portalProfile();
    if (p.recordHistory)
      p.history = [
        { id, at: new Date().toISOString() },
        ...p.history.filter(h => h.id !== id)
      ].slice(0, 60);
    persistPortal();
  }
  markPortalNav(x.kind === 'grammar' ? 'grammatik' : 'hoeren');
  renderListening(preview);
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (typeof pageIn === 'function') pageIn();
}
function markPortalNav(route) {
  markNav(route);
}
function lessonProgress() {
  const p = portalProfile();
  if (!p.listening[openedListening])
    p.listening[openedListening] = { answers: {}, checked: false, transcriptOpened: false };
  return p.listening[openedListening];
}
function stopListening() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  speechActive = false;
  document.querySelectorAll('audio,video').forEach(a => a.pause());
}
function playSpeech() {
  if (!('speechSynthesis' in window)) {
    return toast(
      'Dieser Browser unterstützt die Sprachausgabe nicht. Das Transkript ist verfügbar.'
    );
  }
  const x = currentLesson();
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(x.media.text);
  u.lang = { it: 'it-IT', en: 'en-GB', fr: 'fr-FR', es: 'es-ES' }[x.language];
  u.rate = Number($('listen-speed').value);
  u.voice = pickVoice(u.lang);
  u.onstart = () => {
    speechActive = true;
    if ($('audio-status')) $('audio-status').textContent = 'Wird vorgelesen …';
  };
  u.onend = () => {
    speechActive = false;
    if ($('audio-status'))
      $('audio-status').textContent = 'Zu Ende. Du kannst den Hörtext erneut abspielen.';
  };
  u.onerror = () => {
    speechActive = false;
    if ($('audio-status'))
      $('audio-status').textContent =
        'Sprachausgabe nicht verfügbar. Du kannst das Transkript öffnen.';
  };
  $('audio-status').textContent = 'Sprachausgabe wird gestartet …';
  window.speechSynthesis.speak(u);
}
/* YouTube einbetten; from: Startsekunde (Belegstelle noch einmal hören, LP-9), dann mit Autoplay nach dem Tippen. */
function loadYouTube(x, from) {
  if (!x || !$('youtube-container')) return;
  const start = from !== undefined ? from : x.media.start;
  const end = x.media.end && (!start || x.media.end > start) ? x.media.end : 0;
  const range = `${start ? '&start=' + start : ''}${end ? '&end=' + end : ''}${from !== undefined ? '&autoplay=1' : ''}`;
  // In der iPhone-/iPad-App (capacitor://) schickt WKWebView YouTube keinen Referer, YouTube meldet dann Fehler 153.
  // Dort bettet yt.html auf der https-Adresse der Webfassung das Video ein (window.DAJE_WEB_URL aus ios-app/web/native.js).
  const src = window.DAJE_WEB_URL
    ? `${window.DAJE_WEB_URL}yt.html?v=${x.media.videoId}${range}`
    : `https://www.youtube-nocookie.com/embed/${x.media.videoId}?rel=0&playsinline=1${range}`;
  $('youtube-container').innerHTML =
    `<iframe title="${esc(x.title)}" src="${src}" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
}
/* „▶ Stelle noch einmal hören“: Video bzw. Aufnahme ab der Belegstelle (3 s davor) abspielen und in den Blick holen. */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-evidence-at]');
  if (!b) return;
  const x = currentLesson();
  const from = Number(b.dataset.evidenceAt) || 0;
  if (!x) return;
  const audio = $('listening-audio');
  if (x.media?.type === 'audio' && audio) {
    try {
      audio.currentTime = from;
      audio.play()?.catch?.(() => {});
    } catch {}
  } else if (x.media?.type === 'youtube') loadYouTube(x, from);
  document.querySelector('.media-box')?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
});
/* Build 27 (F26-06): Nach dem Korrigieren ist der alte Knopf ersetzt – der Fokus fiel auf <body>, das nächste Tab sprang
   an den Seitenanfang. Jetzt bekommt das Ergebnis den Fokus (ohne zu scrollen; VoiceOver liest es vor), Tab geht von dort
   zu „Fehler wiederholen“/„Nächste Übung“. */
function resultFocus(banner) {
  if (!banner) return;
  banner.tabIndex = -1;
  try {
    banner.focus({ preventScroll: true });
  } catch (e) {}
}
function checkListening() {
  const x = currentLesson(),
    s = lessonProgress();
  // Offene Antworten zählen nicht in die Punktzahl (keine automatische Bewertung).
  const graded = x.questions.filter(GRADED);
  // Build 12 (S12-02): Eine leere Abgabe ist kein Ergebnis (kein „0 von 10“, kein „geübt“). Weniger als die Hälfte
  // ausgefüllt → „Noch nicht fertig“: Rückmeldung zu den ausgefüllten Stellen, aber kein gespeichertes Ergebnis.
  // In einer Klassensitzung bzw. Aufgabe der Lehrkraft zählt weiter jede Korrektur (die Lehrkraft sieht den Stand).
  // Klassen-/Hausaufgaben-Sitzung und Lehrkraft-Ansicht (Lösung sofort, LP-5) bleiben wie bisher.
  const lehrkraft = (typeof klCur !== 'undefined' && klCur) || (typeof hwCurrent !== 'undefined' && hwCurrent) || (typeof isTeacher === 'function' && isTeacher());
  const fill = graded.length && !lehrkraft && typeof gradedFill === 'function' ? gradedFill(x, s) : null;
  if (fill && fill.total && !fill.done) {
    toast('Noch nichts ausgefüllt. Fülle zuerst etwas aus, dann zeigt daje dir, was schon stimmt.');
    return;
  }
  // Build 13 (R13-08): Ein Text mit 2 Wörtern ist bei einer Sprachmittlung mit Umfang (≈ 100 Wörter) nicht abgegeben.
  // Unter 30 % des Umfangs: Hinweis am Feld, nichts gespeichert; „Trotzdem vergleichen“ zeigt die Lösung als „Noch nicht fertig“.
  const kurz = !lehrkraft && typeof oaZuKurz === 'function' ? oaZuKurz(x, s) : null;
  if (kurz && typeof oaKurzHinweis === 'function') return oaKurzHinweis(kurz);
  const unfertig = !!fill && fill.total > 3 && fill.done < fill.total / 2;
  s.checked = true;
  retryKeep = null;
  // Teilpunkte: jede Lücke, jedes Paar, jeder Satz zählt einzeln (eine falsche Lücke macht nicht die ganze Aufgabe falsch).
  const scores = graded.map(q => TheisContent.scoreAnswer(q, s.answers[q.id]));
  const correct = scores.reduce((n, r) => n + r.got, 0),
    total = scores.reduce((n, r) => n + r.max, 0);
  if (unfertig) {
    s.openResult = { correct, total, answered: fill.done, at: new Date().toISOString() };
    s.tries = (s.tries || 0) + 1;
    solShown.clear();
    focusIndex = 0;
    const ok = persistPortal();
    renderListening();
    const banner = document.querySelector('.result-banner');
    if (banner) window.scrollTo({ top: Math.max(0, banner.getBoundingClientRect().top + scrollY - ergebnisAbstand()), behavior: 'instant' }); // Build 15 (L15-18): unter der stehenden Kopfzeile am Laptop
    resultFocus(banner);
    if (!ok) toast('Speichern hat nicht geklappt. Sichere deinen Lernstand als Datei.');
    return;
  }
  delete s.openResult;
  s.lastResult = {
    correct,
    total,
    at: new Date().toISOString(),
    assisted: !!s.usedTranscript
  };
  s.attempts = (s.attempts || 0) + 1;
  // Prüfdurchgänge dieser Runde: ab dem zweiten steht die Lösung gleich da (views.js solutionOpen)
  s.tries = (s.tries || 0) + 1;
  solShown.clear();
  uebLogCheck(x);
  if (graded.length) window.dajeHaptik?.(correct === total ? 'richtig' : correct ? 'teilweise' : 'falsch'); // nur iOS-App
  focusIndex = 0; // im Fokus-Modus die Rückmeldung von vorn durchgehen
  const ok = persistPortal();
  renderListening();
  // Ergebnis mit „Fehler wiederholen“ und „Nächste Übung“ in den Blick holen (sonst bleibt es oberhalb verborgen);
  // Abstand oben, damit die Meldung („… richtig“) die Überschrift nicht verdeckt.
  const banner = document.querySelector('.result-banner');
  banner?.classList.add('is-new'); // Ergebnis-Moment nur direkt nach dem Korrigieren animieren
  if (banner) window.scrollTo({ top: Math.max(0, banner.getBoundingClientRect().top + scrollY - ergebnisAbstand()), behavior: 'instant' }); // Build 15 (L15-18): unter der stehenden Kopfzeile am Laptop
  resultFocus(banner);
  // Das Ergebnis steht im Kasten oben (Medaille, Lob, nächster Schritt); eine Meldung nur, wenn Speichern scheitert.
  if (!ok) toast('Speichern hat nicht geklappt. Sichere deinen Lernstand als Datei.');
}
/* Build 27 (D26-01): Abstand oben für das Ergebnis – unter der stehenden Kopfzeile am Laptop (--ex-top, L15-18) und
   auf dem iPhone unter dem schlanken Kopf (.ex-kopf, erscheint erst nach dem Scrollen: Höhe über .ex-kopf-mass in app.css). */
function ergebnisAbstand() {
  const exTop = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ex-top')) || 0;
  let kopf = 0;
  if (document.body.classList.contains('in-uebung') && matchMedia('(max-width: 699px)').matches && !document.documentElement.classList.contains('is-beamer')) {
    const m = document.createElement('div');
    m.className = 'ex-kopf-mass';
    document.body.append(m);
    kopf = m.offsetHeight ? m.offsetHeight + 16 : 0;
    m.remove();
  }
  return Math.max(84, exTop, kopf);
}
/* Build 29 (D28-04): Merkliste und Verlauf zeigen Übungen in derselben Zeilenform (wie „Als Nächstes“): Überzeile,
   Titel, eine Zeile darunter (Übung bzw. Datum). Grammatik und Hörübungen gleich, keine große Cover-Karte mehr. */
function savedRow(x, zeit) {
  const gram = x.kind === 'grammar';
  const stufe = gram ? GRAMMAR_LEVELS[x.grammar.difficulty] || '' : x.level || '';
  // Build 31 (R30-14): der Übungstitel ist die Überschrift (zwei Übungen desselben Themas unterscheidbar), das Thema darunter
  const sub = [gram ? `<span lang="${x.language}">${esc(x.grammar.topicTitle)}</span>` : '', zeit ? `<span>${esc(zeit)}</span>` : ''].filter(Boolean).join(' · ');
  return `<button class="next-card saved-row" data-lesson="${esc(x.id)}"><span class="eyebrow">${gram ? 'Grammatik' : 'Hörverstehen'}${stufe ? ' · ' + esc(stufe) : ''}</span><b lang="${x.language}">${esc(x.title)}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
}
/* Build 31 (R30-14): „heute, 06:36“, „gestern, 18:10“, sonst Datum und Uhrzeit */
function zeitRelativ(at, now = new Date()) {
  const d = new Date(at);
  const uhr = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  const tag = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((tag(now) - tag(d)) / 864e5);
  if (diff === 0) return 'heute, ' + uhr;
  if (diff === 1) return 'gestern, ' + uhr;
  return d.toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
}
function favoritePage() {
  const p = portalProfile(),
    items = contentList('listening').filter(x => isFavorite('listening', x.id)),
    // Grammatikübungen werden mit demselben Merken-Knopf gemerkt und erscheinen hier ebenfalls.
    gram = contentList('grammar').filter(x => isFavorite('listening', x.id)),
    vocab = contentList('vocabulary').filter(x => isFavorite('vocabulary', x.id));
  $('main').innerHTML =
    `<div class="page-title place-head"><h1>Merkliste</h1><p>Alles, was du mit „Merken“ markiert hast.</p></div>${!p.favorites.length ? emptyPortal('Deine Merkliste ist noch leer.', 'Tippe bei einer Übung oder Wortliste auf „Merken“. Du findest sie dann hier wieder.', 'start', 'Etwas zum Üben finden', 'sammlung') : `${gram.length || items.length ? `<div class="next-grid saved-list">${[...gram, ...items].map(x => savedRow(x)).join('')}</div>` : ''}${isFavorite('vocabulary', 'ecco-piu-1') || vocab.length ? `<div class="lesson-grid">${isFavorite('vocabulary', 'ecco-piu-1') ? baseVocabCard() : ''}${vocab.map(vocabCard).join('')}</div>` : ''}${!items.length && !gram.length && !vocab.length && !isFavorite('vocabulary', 'ecco-piu-1') ? '<p class="muted">Gemerkte Inhalte sind in diesem Browser nicht mehr verfügbar. Importierte Inhalte müssen hier ebenfalls vorhanden sein.</p>' : ''}`}`;
}
function historyPage() {
  const p = portalProfile(),
    list = [...contentList('listening'), ...contentList('grammar')];
  $('main').innerHTML =
    `<div class="page-title place-head"><h1>Verlauf</h1><p>Geöffnete Übungen, die zuletzt geöffnete zuerst.</p></div><label class="history-toggle glass"><input id="record-history" type="checkbox" ${p.recordHistory ? 'checked' : ''}> Besuche in diesem Lernprofil merken</label><div class="history-list next-grid saved-list">${
      p.history
        .map(h => {
          const x = list.find(x => x.id === h.id);
          if (!x) return '';
          return savedRow(x, zeitRelativ(h.at));
        })
        .join('') ||
      emptyPortal(
        'Noch nichts geöffnet.',
        'Dein Verlauf füllt sich, sobald du eine Übung öffnest.',
        'start',
        'Etwas zum Üben finden',
        'verlauf'
      )
    }</div>${p.history.length ? '<button class="quiet small" data-portal="clear-history">Verlauf leeren</button>' : ''}`;
}
function startVocabularySet(id, mode = 'write') {
  const x = contentList('vocabulary').find(x => x.id === id);
  if (!x) return;
  config.language = x.language;
  config.direction = /^it-redemittel-/.test(id) ? 'it-de' : $('set-direction')?.value || 'de-it';
  config.mode = mode;
  const words = x.entries.map(w => ({
    id: x.id + '-' + w.id,
    target: w.target,
    translations: w.translations,
    acceptedAnswers: w.acceptedAnswers,
    grammar: w.grammar,
    answerPolicy: w.answerPolicy,
    language: x.language,
    label: x.section === x.title ? x.title : x.title + ' · ' + x.section,
    def: w.definition,
    example: w.example,
    related: w.related,
    synonyms: w.synonyms,
    antonyms: w.antonyms,
    family: w.family,
    usage: w.usage,
    contrast: w.contrast,
    say: w.say,
    ipa: w.ipa,
    audio: w.audio,
    image: w.image
  }));
  if ($('vocabulary-set-dialog')?.open) $('vocabulary-set-dialog').close();
  // „Weitermachen“: Abschnitt (Lektion · Teil) und Buch statt des langen Listentitels
  const tb = x.catalog?.textbook || {};
  const unit = /^\d/.test(tb.unit || '') ? 'Lektion ' + tb.unit : tb.unit || '';
  const meta = tb.section ? { label: [unit, tb.section].filter(Boolean).join(' · '), sub: [(isCourseSeries(tb.series) && ANNO_NAMES[Number(tb.volume)]) || [tb.series, tb.volume].filter(Boolean).join(' '), x.catalog?.grade ? 'Klasse ' + x.catalog.grade : ''].filter(Boolean).join(' · ') } : { label: x.title, sub: x.collection || '' };
  start(mode === 'definition' ? words.filter(w => w.def) : words, mode, meta);
  view = 'lernen';
  markPortalNav('vokabeln');
}
function showTheisAccount() {
  let dialog = $('theis-account-dialog');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'theis-account-dialog';
    dialog.setAttribute('aria-labelledby', 'theis-account-title');
    document.body.append(dialog);
  }
  dialog.innerHTML =
    '<div class="dialog-head"><h2 id="theis-account-title">Dein theis-Konto</h2><button class="button secondary" data-close="theis-account-dialog">Schließen</button></div><div class="account-symbol">theis</div><h3>Ein Konto. Deine Lernwege.</h3><p>Geplant sind Lernstände, Merkliste und Notizen auf mehreren Geräten – später auch Online-Sicherungen für weitere theis-Apps.</p><div class="editor-banner">Noch nicht verbunden</div><p>Diese Vorschau hat keine Registrierung und überträgt keine Lernstände. Nutze aktuell dein lokales Lernprofil und sichere es als Datei.</p><button class="button primary" data-extra="export">Lokales Lernprofil sichern</button>';
  dialog.showModal();
}
/* Geprüfte Übungen getrennt nach Art: Grammatik (auch Neu würfeln), Prüfungstraining, Hörverstehen.
   Vorher stand alles unter „HÖRVERSTEHEN · n Hörübungen geprüft“ (auch Grammatik). */
function portalProgressSummary() {
  const p = portalProfile();
  const groups = { grammar: [], cils: [], listening: [] };
  Object.entries(p.listening).forEach(([id, s]) => {
    if (!s.lastResult) return;
    const x = findTask(id);
    if (!x) return;
    const k = x.catalog?.tags?.includes('cils') ? 'cils' : x.kind === 'grammar' ? 'grammar' : 'listening';
    groups[k].push([x, s]);
  });
  const row = ([x, s]) =>
    `<div><button class="quiet" data-lesson="${esc(x.id)}" lang="${esc(x.language)}">${esc(plainRich(x.title))}</button><span>${s.lastResult.total ? `${s.lastResult.correct} / ${s.lastResult.total}` : 'abgegeben' /* Build 24 (S23-14): offene Aufgaben ohne Bewertung, statt „0 / 0“ */}${s.lastResult.assisted ? ' · mit Transkript' : ''}</span></div>`;
  const sec = (eyebrow, one, many, note, list) =>
    `<section class="panel glass portal-spacing"><div class="eyebrow">${eyebrow}</div><h2>${plural(list.length, one, many)} geprüft.</h2>${note ? `<p class="small muted">${note}</p>` : ''}<div class="listening-results">${list
      .sort((a, b) => String(b[1].lastResult.at).localeCompare(String(a[1].lastResult.at)))
      .map(row)
      .join('')}</div></section>`;
  const out = [];
  if (groups.grammar.length) out.push(sec('GRAMMATIK', 'Grammatikübung', 'Grammatikübungen', '', groups.grammar));
  if (groups.cils.length) out.push(sec('PRÜFUNGSTRAINING', 'Prüfungsübung', 'Prüfungsübungen', '', groups.cils));
  out.push(
    groups.listening.length
      ? sec('HÖRVERSTEHEN', 'Hörübung', 'Hörübungen', 'Ergebnisse zeigen erkannte Antworten dieser Aufgaben. Sie messen keine GER-Stufe. Ein geöffnetes Transkript wird als Hilfestellung vermerkt.', groups.listening)
      : '<section class="panel glass portal-spacing"><div class="eyebrow">HÖRVERSTEHEN</div><p class="small muted">Deine erste Rückmeldung wartet nach einer Hörübung auf dich.</p></section>'
  );
  return out.join('');
}

/* ---------- Geübt ist geübt: Übungen zählen als Lernaktivität (Build 8) ----------
   Je Profil und Tag die geprüften Übungen (Grammatik, Hören, Prüfung, Verben, Zahlen; IDs ohne Doppelte) und je
   Übung das erste Prüfdatum. Eigener Schlüssel, damit Lernprofil, Sicherung und Konto-Format unverändert bleiben.
   Wochenbalken und Serie zählen damit auch Grammatik; das Tagesziel bleibt bei Wörtern. */
const UEB_KEY = 'daje-uebtage-v1';
function uebLogAll() {
  try {
    const v = JSON.parse(localStorage.getItem(UEB_KEY));
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}
function uebLog() {
  const l = uebLogAll()[activeProfile()?.id || '_'] || {};
  return { days: l.days && typeof l.days === 'object' ? l.days : {}, first: l.first && typeof l.first === 'object' ? l.first : {} };
}
function uebLogMark(id) {
  if (!id) return;
  const all = uebLogAll();
  const pid = activeProfile()?.id || '_';
  const l = uebLog();
  const d = nowDate();
  const list = Array.isArray(l.days[d]) ? l.days[d] : [];
  if (!list.includes(id)) list.push(id);
  l.days[d] = list.slice(-200);
  if (!l.first[id]) l.first[id] = new Date().toISOString();
  // nur die letzten 120 Tage behalten
  const keep = Object.keys(l.days).sort().slice(-120);
  l.days = Object.fromEntries(keep.map(k => [k, l.days[k]]));
  all[pid] = l;
  try {
    localStorage.setItem(UEB_KEY, JSON.stringify(all));
  } catch {}
}
function uebLogCheck(x) {
  if (x && x.questions.some(GRADED)) uebLogMark(x.id);
}
window.dajeUebung = uebLogMark; // Verben (verben), Zahlen (zahlen)
/* Übungen an einem Tag: aus dem Protokoll, für ältere Stände ergänzt um das letzte Prüfdatum je Übung. */
function uebDay(date) {
  const ids = new Set(uebLog().days[date] || []);
  Object.entries(portalProfile().listening || {}).forEach(([id, s]) => {
    if (s.lastResult?.at && dateKey(new Date(s.lastResult.at)) === date) ids.add(id);
  });
  return ids.size;
}
/* Erstes Prüfdatum einer Übung (für „Sitzt schon“ erst nach mindestens 7 Tagen, LP-8). */
function uebFirst(id) {
  const f = uebLog().first[id];
  const last = portalProfile().listening?.[id]?.lastResult?.at;
  return f && (!last || f < last) ? f : last || '';
}
{
  // Serie (features.js): auch Tage mit Verben oder Zahlen
  const baseDays = activeDays;
  activeDays = function () {
    const d = baseDays.apply(this, arguments);
    Object.entries(uebLog().days).forEach(([k, v]) => Array.isArray(v) && v.length && d.add(k));
    return d;
  };
  // Wochenbalken (Mein Fortschritt): Karten, Eingaben und Übungen
  const baseProgress = progressV2;
  progressV2 = function () {
    const r = baseProgress.apply(this, arguments);
    const bars = [...document.querySelectorAll('.week-bars .day-bar')];
    if (bars.length === 7) {
      const hist = activeProfile().history || {};
      const counts = bars.map((bar, i) => {
        const d = new Date();
        d.setDate(d.getDate() - 6 + i);
        const key = dateKey(d);
        return { bar, words: hist[key]?.attempts || 0, ex: uebDay(key) };
      });
      const max = Math.max(1, ...counts.map(c => c.words + c.ex));
      counts.forEach(({ bar, words, ex }) => {
        bar.querySelector('b').textContent = words + ex;
        const sp = bar.querySelector('.bar-space span');
        if (sp) sp.style.height = ((words + ex) / max) * 100 + '%';
        if (ex) bar.title = plural(ex, 'Übung', 'Übungen');
      });
      const legend = document.querySelector('.week-panel > p');
      if (legend) legend.textContent = 'Karten, Eingaben und geprüfte Übungen, auch Wiederholungen.';
    }
    return r;
  };
}
function setPortalAudience(value) {
  portalAudience = value === 'teach' ? 'teach' : 'learn';
  portalProfile().audience = portalAudience;
  persistPortal();
  applyAudienceLabels();
}
function applyAudienceLabels() {
  const teacher = portalAudience === 'teach';
  const titles = {
    start: teacher ? 'Mein Unterricht' : 'Mein Lernbereich',
    hoeren: teacher ? 'Hörmaterial' : 'Hörverstehen',
    // Build 31 (R30-10): ein Name je Funktion in beiden Rollen (Seite, Reiter, Mehr-Blatt, Suche)
    sammlung: 'Merkliste',
    verlauf: 'Verlauf',
    fortschritt: 'Mein Fortschritt'
  };
  // Seitenleiste und „Mehr“-Blatt (Handy) mit denselben Namen
  document.querySelectorAll('.nav-list [data-nav], #more-sheet [data-nav]').forEach(b => {
    const label = b.querySelector('.nav-label');
    if (label && titles[b.dataset.nav]) label.textContent = titles[b.dataset.nav];
  });
  const tabTitles = {
    start: teacher ? 'Unterricht' : 'Start',
    hoeren: 'Hören',
    vokabeln: 'Wortschatz',
    sammlung: 'Merkliste'
  };
  document.querySelectorAll('.tabbar [data-nav]').forEach(b => {
    const label = b.querySelector('.nav-label');
    if (label && tabTitles[b.dataset.nav]) label.textContent = tabTitles[b.dataset.nav];
  });
  document.querySelectorAll('button[data-audience]').forEach(b => {
    b.setAttribute('aria-pressed', String(b.dataset.audience === portalAudience));
  });
  document.documentElement.dataset.audience = portalAudience;
}
function setupPortal() {
  document.addEventListener(
    'error',
    e => {
      const img = e.target;
      if (
        !(img instanceof HTMLImageElement) ||
        img.classList.contains('yt-thumb') ||
        !img.closest('.lcard-media, .player-poster, .step-media, .lesson-cover')
      )
        return;
      if (!img.dataset.coverFallback) {
        img.dataset.coverFallback = '1';
        img.removeAttribute('data-video-cover');
        img.src = 'assets/listening-cover.svg';
        img.alt = 'Illustration mit Kopfhörern und einem offenen Buch';
      }
    },
    true
  );

  const raw = read('ripassa-editor-v1', null);
  if (raw && Array.isArray(raw.items)) {
    // Unfertige Entwürfe (draft) bleiben erhalten, auch wenn noch kein gültiges Paket existiert.
    editorState.items = raw.items.slice(0, 100).flatMap(x => {
      const v = x.payload ? TheisContent.validatePackage(x.payload) : { ok: false };
      const draft = x.draft && typeof x.draft === 'object' && typeof x.draft.id === 'string' ? x.draft : null;
      if (!v.ok && !draft) return [];
      return [
        {
          payload: v.ok ? v.value : null,
          ...(draft ? { draft } : {}),
          status: v.ok && x.status === 'published' ? 'published' : 'draft',
          updatedAt: typeof x.updatedAt === 'string' ? x.updatedAt : new Date().toISOString()
        }
      ];
    });
  }
  const latestSeeds = new Map(LISTENING_REVIEW_SEEDS.map(x => [x.id, x]));
  // Unveränderte Vorlagen: aktuelle Fassung übernehmen, entfernte Vorlagen löschen. Bearbeitetes bleibt.
  editorState.items = editorState.items.filter(
    item => !(item.payload && item.updatedAt === SEED_STAMP && !latestSeeds.has(item.payload.id))
  );
  for (const item of editorState.items) {
    if (item.payload && item.updatedAt === SEED_STAMP && latestSeeds.has(item.payload.id))
      item.payload = JSON.parse(JSON.stringify(latestSeeds.get(item.payload.id)));
  }
  const present = new Set(editorState.items.map(x => (x.payload || x.draft).id));
  for (const payload of LISTENING_REVIEW_SEEDS) {
    if (!present.has(payload.id) && editorState.items.length < 100) {
      const v = TheisContent.validatePackage(payload);
      if (v.ok)
        editorState.items.push({
          payload: v.value,
          status: 'draft',
          updatedAt: SEED_STAMP
        });
    }
  }
  for (const item of editorState.items) {
    if (item.payload?.kind === 'listening')
      item.payload.transcript = transcriptForDisplay(item.payload.transcript);
  }
  document.querySelector('.appname small').textContent = 'Sprachen lernen';
  document.querySelector('.wordmark').dataset.nav = 'start';
  document.querySelector('.wordmark').href = '#start';
  portalAudience = portalProfile().audience === 'teach' ? 'teach' : 'learn';
  applyAudienceLabels();
  document.addEventListener('click', portalClick);
  const saveAnswer = q => {
    const ok = persistPortal();
    updateListeningProgress();
    if (!ok) toast('Antwort konnte nicht dauerhaft gespeichert werden.');
  };
  const storePart = el => {
    const st = lessonProgress();
    const cur = Object.assign(
      Object.create(null),
      answerParts(st.answers[el.dataset.listenPart] || '')
    );
    if (el.value === '') delete cur[el.dataset.part];
    else cur[el.dataset.part] = el.value;
    st.answers[el.dataset.listenPart] = Object.keys(cur).length ? JSON.stringify(cur) : '';
    st.checked = false;
    saveAnswer();
  };
  document.addEventListener('input', e => {
    if (e.target.dataset.listenPart && (e.target.tagName === 'INPUT' || e.target.classList.contains('sc-input'))) storePart(e.target);
    if (e.target.id === 'listen-search') {
      portalFilters.query = e.target.value.trim();
      refreshCatalog();
    }
    if (e.target.dataset.listenAnswer) {
      lessonProgress().answers[e.target.dataset.listenAnswer] = e.target.value;
      lessonProgress().checked = false;
      const ok = persistPortal();
      updateListeningProgress();
      if (!ok) toast('Antwort konnte nicht dauerhaft gespeichert werden.');
    }
    if (e.target.id === 'listening-note') {
      portalProfile().notes[openedListening] = e.target.value;
      $('note-status').textContent = persistPortal()
        ? 'Notiz gespeichert.'
        : 'Notiz konnte nicht gespeichert werden.';
    }
  });
  document.addEventListener('change', e => {
    if (e.target.dataset.listenPart && e.target.tagName === 'SELECT') storePart(e.target);
    if (e.target.dataset.listenMulti) {
      const st = lessonProgress();
      st.answers[e.target.dataset.listenMulti] = [
        ...document.querySelectorAll(
          'input[data-listen-multi="' + e.target.dataset.listenMulti + '"]:checked'
        )
      ]
        .map(i => i.value)
        .sort()
        .join(',');
      st.checked = false;
      saveAnswer();
    }
    if (e.target.id === 'hide-working') {
      portalFilters.hideWorking = e.target.checked;
      refreshCatalog();
    }
    if (e.target.id === 'record-history') {
      portalProfile().recordHistory = e.target.checked;
      persistPortal();
    }
    if (e.target.id === 'listen-speed' && $('listening-audio'))
      $('listening-audio').playbackRate = Number(e.target.value);
    if (e.target.id === 'studio-file') importContentFile(e.target.files[0]);
  });
  document.addEventListener('submit', e => {
    if (e.target.dataset.homeSearch !== undefined) {
      e.preventDefault();
      portalFilters = { ...portalFilters, query: $('home-search').value.trim() };
      return nav('hoeren');
    }
    if (e.target.id === 'listening-form') {
      e.preventDefault();
      // Build 27 (F26-10): Knöpfe des alten Formulars sperren, solange korrigiert wird – ein zweiter schneller Klick auf
      // den schon ersetzten Knopf löste sonst „Form submission canceled because the form is not connected“ aus.
      // Bleibt das Formular stehen (z. B. „Noch nichts ausgefüllt“), sind die Knöpfe gleich wieder frei.
      const form = e.target;
      const knoepfe = [...form.querySelectorAll('button[type=submit], input[type=submit]')].filter(b => !b.disabled);
      knoepfe.forEach(b => (b.disabled = true));
      try {
        checkListening();
      } finally {
        if (form.isConnected) knoepfe.forEach(b => b.isConnected && (b.disabled = false));
      }
    }
    if (e.target.id === 'studio-edit-form') {
      e.preventDefault();
      saveEditorForm();
    }
  });
}
function portalClick(e) {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.audience) {
    // Die Lehrkräfte-Ansicht zeigt Lösungen. Einmal pro Gerät nachfragen, damit Lernende nicht versehentlich wechseln.
    if (b.dataset.audience === 'teach' && portalAudience !== 'teach' && !read('daje-lehrkraft-ok', false)) {
      return dajeFrage({ titel: 'Bist du Lehrkraft?', text: 'Die Ansicht für Lehrkräfte zeigt Lösungen und Unterrichtsmaterial.', ok: 'Ja, ich bin Lehrkraft', abbrechen: 'Nein' }).then(ja => {
        if (!ja) return;
        save('daje-lehrkraft-ok', true);
        setPortalAudience('teach');
        refreshAudience();
      });
    }
    setPortalAudience(b.dataset.audience);
    return refreshAudience();
  }
  if (b.dataset.teaching) return showTeaching(b.dataset.teaching);
  if (b.dataset.lesson) return openListening(b.dataset.lesson);
  if (b.dataset.vocabSet) return showVocabularySet(b.dataset.vocabSet);
  if (b.dataset.vocabTrain) return startVocabularySet(b.dataset.vocabTrain, b.dataset.trainingMode);
  if (b.dataset.favoriteId) {
    const p = portalProfile(),
      k = favoriteKey(b.dataset.favoriteKind, b.dataset.favoriteId);
    p.favorites = p.favorites.includes(k)
      ? p.favorites.filter(x => x !== k)
      : [k, ...p.favorites].slice(0, 300);
    persistPortal();
    if (view === 'hoeruebung') renderListening();
    else render();
    return;
  }
  const a = b.dataset.portal;
  if (a === 'audience') {
    setPortalAudience(portalAudience === 'teach' ? 'learn' : 'teach');
    return refreshAudience();
  }
  if (a === 'filter-set') {
    portalFilters[b.dataset.key] = b.dataset.value;
    if (b.dataset.key === 'language') {
      setLernSprache(b.dataset.value);
      document.querySelectorAll('[data-key="language"]').forEach(c => c.setAttribute('aria-pressed', String(c.dataset.value === b.dataset.value)));
    }
    return refreshCatalog();
  }
  if (a === 'lern-set') {
    setLernSprache(b.dataset.value);
    portalFilters.language = b.dataset.value;
    return render();
  }
  if (a === 'home-level') {
    portalFilters = { ...portalFilters, level: b.dataset.value, query: '' };
    return nav('hoeren');
  }
  if (a === 'toggle-key') {
    teacherKeyVisible = !teacherKeyVisible;
    return renderListening();
  }
  if (a === 'close-print') {
    document.body.classList.remove('previewing-teaching');
    return;
  }
  if (a === 'do-print') {
    // iOS/Safari druckt asynchron: Der Druck-Zustand muss bis zum Ende des Dialogs bleiben,
    // sonst wird nur die erste Seite (Bildschirmhöhe) erfasst.
    const body = document.body;
    body.classList.add('printing-teaching');
    if (typeof dlgPageRule === 'function') dlgPageRule(); // Build 32 · Druck: Blätter ohne @page-Rand
    // Der Seitentitel wird im Druckdialog als Dateiname vorgeschlagen („Als PDF sichern“)
    const oldTitle = document.title;
    if (typeof dlgFileName === 'function' && $('teaching-print')?.dataset.title) document.title = dlgFileName();
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      document.title = oldTitle;
      body.classList.remove('printing-teaching');
      window.removeEventListener('afterprint', finish);
      document.removeEventListener('pointerdown', onTouch, true);
      clearTimeout(timer);
    };
    const onTouch = () => setTimeout(finish, 400);
    const timer = setTimeout(finish, 120000);
    window.addEventListener('afterprint', finish);
    setTimeout(() => document.addEventListener('pointerdown', onTouch, true), 1500);
    setTimeout(() => window.print(), 120);
    return;
  }
  if (a === 'print-questions') printTeaching(false);
  if (a === 'print-solutions') printTeaching(true);
  if (a === 'print-key') printTeaching(2);
  if (a === 'back-lesson') {
    const dialog = $('teaching-dialog');
    if (dialog) dialog.close();
    openListening(teacherLessonId);
  }
  if (a === 'play-audio') {
    const audio = $('listening-audio');
    if (audio.paused) {
      audio
        .play()
        .then(() => {
          b.textContent = 'Wiedergabe pausieren';
        })
        .catch(() => {
          $('audio-status').textContent = 'Wiedergabe nicht möglich. Prüfe die Quelle.';
        });
    } else {
      audio.pause();
      b.textContent = 'Aufnahme fortsetzen';
    }
  }
  if (a === 'series-clear') { portalFilters.series = ''; refreshCatalog(); }
  if (a === 'copy-embed') {
    // Build 15: Knopf steht in „Material und Druck“ (data-id), auch ohne geöffnete Übung
    const x = (b.dataset.id && findTask(b.dataset.id)) || currentLesson();
    if (!x) return;
    const url =
      dajeLinkBase().href + '?hoeren=' + encodeURIComponent(x.id) + '&embed=1';
    const code = `<iframe src="${url}" title="${esc(x.title)}" width="100%" height="1000" style="border:0" allow="fullscreen" loading="lazy"></iframe>`;
    (navigator.clipboard?.writeText(code) || Promise.reject())
      .then(() => toast('Einbett-Code kopiert. Direktlink: ' + url))
      .catch(() => dajeFrage({ titel: 'Einbett-Code', text: 'Zum Kopieren markieren:', eingabe: { wert: code, nurLesen: true, mehrzeilig: true, label: 'Einbett-Code' }, ok: 'Fertig', abbrechen: null }));
  }
  if (a === 'account') showTheisAccount();
  if (a === 'play-speech') playSpeech();
  if (a === 'stop-speech') {
    stopListening();
    if ($('audio-status')) $('audio-status').textContent = 'Gestoppt. Du kannst von vorn beginnen.';
  }
  if (a === 'load-youtube') loadYouTube(currentLesson());
  if (a === 'retry-wrong') retryWrong();
  if (a === 'continue-fill') {
    // Build 12 (S12-02): nach „Noch nicht fertig“ weiter ausfüllen, alle Antworten bleiben stehen
    const s = lessonProgress(),
      x = currentLesson();
    s.checked = false;
    delete s.openResult;
    persistPortal();
    renderListening();
    const first = x && [...document.querySelectorAll('#listening-form fieldset.q')].find(f => [...f.querySelectorAll('input:not([type=radio]):not([type=checkbox]):not([type=hidden]),select,textarea')].some(i => !String(i.value || '').trim()));
    first?.scrollIntoView({ block: 'start' });
  }
  if (a === 'reset-listening') {
    dajeFrage({ titel: 'Neue Runde beginnen?', text: 'Das letzte Ergebnis bleibt gespeichert; die aktuellen Antworten werden geleert.', ok: 'Neue Runde' }).then(ja => {
      if (!ja) return;
      const s = lessonProgress();
      s.answers = {};
      s.checked = false;
      delete s.openResult;
      s.transcriptOpened = false;
      s.usedTranscript = false;
      s.tries = 0;
      retryKeep = null;
      persistPortal();
      renderListening();
    });
  }
  if (a === 'related-words') {
    const x = currentLesson();
    if (x.vocabulary?.length) {
      stopListening();
      return showVocabularySet(x.id);
    }
    const words =
      x.language === 'it'
        ? WORDS.filter(
            w =>
              x.vocabularyIds.includes(w.id) ||
              (x.media?.type === 'speech' &&
                x.media.text
                  .toLocaleLowerCase()
                  .includes(w.target.replace(/^(il |la |lo |l’)/, '').toLocaleLowerCase()) &&
                w.target.length > 5)
          )
        : [];
    if (words.length) {
      config.language = x.language;
      config.direction = 'de-it';
      stopListening();
      start(words, 'cards');
      view = 'lernen';
    } else {
      nav('vokabeln');
      toast('Noch keine passende Liste verknüpft. Hier findest du den verfügbaren Wortschatz.');
    }
  }
  if (a === 'clear-history')
    dajeFrage({ titel: 'Verlauf leeren?', text: 'Der Verlauf in diesem lokalen Lernprofil wird gelöscht.', ok: 'Leeren', destruktiv: true }).then(ja => {
      if (!ja) return;
      portalProfile().history = [];
      persistPortal();
      historyPage();
    });
  if (a === 'studio-load') {
    $('studio-file').value = '';
    $('studio-file').click();
  }
  if (a === 'studio-validate') validateEditorText();
  if (a === 'studio-import') acceptEditorImport();
  if (b.dataset.studioId) {
    studioSelection = b.dataset.studioId;
    editorMessage = '';
    renderStudio();
  }
  if (b.dataset.studioTab) {
    studioTab = b.dataset.studioTab;
    renderStudio();
  }
  if (a === 'studio-preview') {
    const x = editorState.items.find(x => x.payload?.id === studioSelection);
    if (x?.payload.kind === 'listening') openListening(studioSelection, true);
    else if (x) {
      $('studio-preview').innerHTML = `<h3>${esc(x.payload.title)}</h3>${x.payload.entries
        .slice(0, 12)
        .map(w => `<p><b>${esc(w.target)}</b> · ${esc(w.translations.join(' / '))}</p>`)
        .join('')}`;
    }
  }
  if (a === 'studio-publish') publishEditorItem();
  if (a === 'studio-withdraw') {
    const x = editorState.items.find(x => x.payload?.id === studioSelection);
    if (x) {
      x.status = 'draft';
      saveEditorState();
      renderStudio();
    }
  }
  if (a === 'studio-export') {
    const x = editorState.items.find(x => x.payload?.id === studioSelection);
    if (x) downloadJSON(x.payload, x.payload.id + '.json');
  }
}
function teacherWelcomeHTML() {
  return '<section class="teacher-welcome glass"><div><div class="eyebrow">FÜR LEHRKRÄFTE</div><h2>Passendes Material. Schnell im Blick.</h2><p>Nach Sprache und Niveau auswählen, Aufgaben prüfen und ein Arbeitsblatt oder den Lösungsschlüssel ausgeben.</p></div><div class="teacher-tags"><span>Unterricht vorbereiten</span><span>Prüfungsmaterial sichten</span><span>Link zum Selbstüben teilen</span></div></section>';
}
function showTeaching(id) {
  stopListening();
  const x = findTask(id);
  if (!x) return;
  teacherLessonId = id;
  const pp = portalProfile();
  if (pp.recordHistory) {
    pp.history = [
      { id, at: new Date().toISOString() },
      ...pp.history.filter(h => h.id !== id)
    ].slice(0, 60);
    persistPortal();
  }
  let dialog = $('teaching-dialog');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'teaching-dialog';
    dialog.setAttribute('aria-labelledby', 'teaching-title');
    document.body.append(dialog);
  }
  const formats = [...new Set(x.questions.map(q => LISTENING_FORMAT_LABELS[q.type]))];
  dialog.innerHTML = `<div class="dialog-head"><h2 id="teaching-title">Für deinen Unterricht</h2><button class="button secondary" data-close="teaching-dialog">Schließen</button></div><div class="eyebrow">${portalLang(x.language)} · ${x.level}</div><h3>${esc(x.title)}</h3><div class="teaching-facts"><div><b>${plural(x.questions.length, 'Aufgabe', 'Aufgaben')}${(() => {
    // Lücken bzw. Teile zählen (eine Grammatikübung ist oft eine Aufgabe mit acht Lücken)
    const parts = x.questions.reduce((n, q) => n + TheisContent.scoreAnswer(q, '').max, 0);
    const gaps = x.questions.every(q => ['gap_fill', 'gap_choice', 'note_fill', 'table_fill'].includes(q.type) || TheisContent.scoreAnswer(q, '').max <= 1);
    return parts > x.questions.length ? ' · ' + (gaps ? plural(parts, 'Lücke', 'Lücken') : plural(parts, 'Teil', 'Teile')) : '';
  })()}</b><span>${formats.join(' · ')}</span></div></div>${/* Build 27 (D26-16): Beschreibung, die nur den Titel wiederholt, weglassen */ x.description && !String(x.description).includes(x.title) ? `<p>${esc(x.description)}</p>` : ''}${workingLessonNotice(x)}${x.media?.type === 'speech' ? '<div class="editor-banner">Demomaterial mit synthetischer Browserstimme. Keine redaktionell freigegebene authentische Prüfungsaufnahme.</div>' : ''}<h3>Drucken oder als PDF speichern</h3><p>In der Vorschau wählst du Design, Schrift und die Sprache der Arbeitsanweisungen.</p><div class="studio-actions teaching-print-actions"><button class="button primary" data-portal="print-questions">Aufgabenblatt</button><button class="button secondary" data-portal="print-solutions">Lösungen</button><button class="button secondary" data-portal="print-key">Kurzer Schlüssel</button></div><h3>Vor dem Einsatz</h3><p>${
    x.kind === 'grammar'
      ? 'Passen Niveau und Länge zu deiner Lerngruppe? Lösungen sind über die Lehrkräfte-Ansicht grundsätzlich zugänglich; für Prüfungen das Aufgabenblatt ausdrucken.'
      : 'Passen Niveau, Länge und Medium zu deiner Lerngruppe? Lösungen sind über die Lehrkräfte-Ansicht grundsätzlich zugänglich; für Prüfungen das Aufgabenblatt ausdrucken und das Medium im Unterricht abspielen.'
  }</p><div class="studio-actions"><button class="button primary" data-kl-one="${esc(x.id)}">Mit Klasse teilen</button><button class="button secondary" data-portal="back-lesson">${x.kind === 'grammar' ? 'Übung ansehen' : 'Hörübung ansehen'}</button><button class="button secondary" data-portal="copy-embed" data-id="${esc(x.id)}">Einbett-Code kopieren</button></div>`;
  dialog.showModal();
}
function printTeaching(solutions) {
  const x = findTask(teacherLessonId);
  if (!x) return;
  let sheet = $('teaching-print');
  if (!sheet) {
    sheet = document.createElement('section');
    sheet.id = 'teaching-print';
    document.body.append(sheet);
  }
  sheet.innerHTML = `<div class="print-controls"><button class="button secondary" data-portal="close-print">Zurück zur Hörübung</button><button class="button primary" data-portal="do-print">Drucken / als PDF speichern</button></div><header><b>theisapps · daje</b><span>${solutions ? 'Lösungsschlüssel' : 'Aufgabenblatt'}</span></header><h1>${esc(x.title)}</h1><p>${portalLang(x.language)} · ${x.level}</p>${!solutions ? '<p>Name: ______________________________ &nbsp; Datum: ______________</p>' : ''}${x.media.type === 'speech' ? '<p class="print-demo">Demo mit synthetischer Browserstimme; keine authentische Aufnahme.</p>' : ''}<ol>${x.questions
    .map(q => {
      const answer = solutionText(q);
      // Build 26: **fett**/*kursiv* auch im Druckblatt auszeichnen (rich escapt zuerst)
      return `<li><h3>${rich(q.prompt)}</h3>${solutions ? `<p><b>${esc(answer)}</b></p><p>${rich(q.explanation || '')}</p>${q.type === 'short_answer' ? `<p>Weitere hinterlegte Varianten: ${esc(q.acceptedAnswers.join(' / '))}</p>` : ''}` : printBody(q)}</li>`;
    })
    .join(
      ''
    )}</ol><footer><h3>Medium und Quelle</h3>${x.sources.map(s => `<p>${esc(s.citation)}${s.url ? '<br>' + esc(s.url) : ''}</p>`).join('')}<p>${x.media.type === 'audio' ? esc(x.media.url) : x.media.type === 'youtube' ? 'https://www.youtube.com/watch?v=' + x.media.videoId : x.media.type === 'link' ? x.media.url : x.media.type === 'film' ? 'Film: ' + x.media.title + (x.media.year ? ' (' + x.media.year + ')' : '') + ' – Szene wird im Unterricht gezeigt.' : 'Browser-Sprachausgabe des eigenen Übungstextes im Portal.'}</p></footer>`;
  if ($('teaching-dialog')?.open) $('teaching-dialog').close();
  document.body.classList.add('previewing-teaching');
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function showVocabularySet(id) {
  const x = contentList('vocabulary').find(x => x.id === id);
  if (!x) return;
  let dialog = $('vocabulary-set-dialog');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'vocabulary-set-dialog';
    dialog.setAttribute('aria-labelledby', 'vocabulary-set-title');
    document.body.append(dialog);
  }
  // Build 15 (L15-06): Redemittel als Wendungen wiedererkennen (Italienisch → Bedeutung), nicht Deutsch → Italienisch schreiben
  const wendung = /^it-redemittel-/.test(x.id);
  dialog.innerHTML = `<div class="dialog-head"><h2 id="vocabulary-set-title">${esc(x.title)}</h2><button class="button secondary" data-close="vocabulary-set-dialog">Schließen</button></div><p>${portalLang(x.language)} · ${x.level} · ${x.entries.length} ${wendung ? 'Wendungen' : 'Wörter'}</p><details class="activity-word-preview"><summary>${wendung ? 'Wendungen ansehen' : 'Wörter ansehen'}</summary>${x.entries.map(w => `<p><b>${esc(w.target)}</b><span>${esc(w.translations.join(' / '))}</span></p>`).join('')}</details>${wendung ? '<p class="small muted wendung-note">Wendungen lernst du im Zusammenhang: Du siehst die italienische Wendung mit Beispielsatz und erkennst ihre Bedeutung.</p>' : `<label class="field">Abfragerichtung<select id="set-direction"><option value="de-it">Deutsch → ${portalLang(x.language)}</option><option value="it-de">${portalLang(x.language)} → Deutsch</option></select></label>`}<div class="mode-list">${(wendung
    ? [
        ['mix', 'Gemischt', 'Ansehen, erkennen, erinnern im Wechsel'],
        ['cards', 'Karten', 'Bedeutung erinnern und selbst einschätzen'],
        ['match', 'Zuordnen', 'Wendungen und Bedeutungen verbinden']
      ]
    : [
    ['cards', 'Karten', 'Erinnern und selbst einschätzen'],
    ['write', 'Schreiben', 'Antworten selbst eingeben'],
    ['match', 'Zuordnen', 'Wörter wiedererkennen'],
    ['definition', 'Erklärungen', 'Begriffe aus Beschreibungen finden'],
    ['mix', 'Gemischt', 'Erkennen, erinnern, schreiben im Wechsel']
  ])
    .map(
      ([mode, title, desc]) =>
        `<button class="mode" data-vocab-train="${id}" data-training-mode="${mode}" ${mode === 'definition' && !x.entries.some(w => w.definition) ? 'disabled' : ''}><b>${title}</b><small>${desc}</small></button>`
    )
    .join(
      ''
    )}</div><p class="small muted">Eine Runde hat bis zu ${config.count} ${wendung ? 'Wendungen' : 'Wörter'}.</p>`;
  dialog.showModal();
}

function allTrainingWords() {
  return [
    ...WORDS,
    ...contentList('vocabulary').flatMap(x =>
      x.entries.map(w => ({
        id: x.id + '-' + w.id,
        target: w.target,
        translations: w.translations,
        acceptedAnswers: w.acceptedAnswers,
        grammar: w.grammar,
        answerPolicy: w.answerPolicy,
        language: x.language,
        label: x.section === x.title ? x.title : x.title + ' · ' + x.section,
        def: w.definition,
        example: w.example,
        related: w.related,
        synonyms: w.synonyms,
        antonyms: w.antonyms,
        family: w.family,
        usage: w.usage,
        contrast: w.contrast,
        say: w.say,
        ipa: w.ipa,
        audio: w.audio,
        image: w.image
      }))
    )
  ];
}
