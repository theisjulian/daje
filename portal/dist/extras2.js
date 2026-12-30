'use strict';
/*
 * Ergänzungen (Schritt 3): Lerntipps-Bereich, Merkliste mit Verlauf,
 * automatisches Titelbild beim Import, Bearbeiten des kompletten Pakets.
 */

/* ---------- Lerntipps ---------- */
Object.assign(TIP_SOURCES, {
  dunlosky: {
    label: 'Dunlosky et al., 2013',
    citation:
      'Dunlosky, J., Rawson, K. A., Marsh, E. J., Nathan, M. J., & Willingham, D. T. (2013). Improving students’ learning with effective learning techniques: Promising directions from cognitive and educational psychology. Psychological Science in the Public Interest, 14(1), 4–58.',
    url: 'https://doi.org/10.1177/1529100612453266',
    note: 'Große Übersichtsarbeit zu zehn Lerntechniken. Selbsttests (Abrufen) und über Tage verteiltes Üben wurden als besonders nützlich eingestuft; Markieren und bloßes Wiederlesen schnitten schwächer ab. Die Studien stammen überwiegend aus anderen Fächern und von Studierenden.'
  },
  hoerzyklus: {
    label: 'Vandergrift & Tafaghodtari, 2010',
    citation:
      'Vandergrift, L., & Tafaghodtari, M. H. (2010). Teaching L2 learners how to listen does make a difference: An empirical study. Language Learning, 60(2), 470–497.',
    url: 'https://doi.org/10.1111/j.1467-9922.2009.00559.x',
    note: 'Studie mit Studierenden einer Fremdsprache: Eine Gruppe übte einen festen Hörablauf aus Vorhersagen, Hören, Überprüfen und Nachdenken. Sie verbesserte ihr Hörverstehen stärker als die Vergleichsgruppe, schwächere Hörende profitierten besonders. Andere Sprachen und Altersgruppen wurden nicht getestet.'
  },
  untertitel: {
    label: 'Montero Perez et al., 2013',
    citation:
      'Montero Perez, M., Van Den Noortgate, W., & Desmet, P. (2013). Captioned video for L2 listening and vocabulary learning: A meta-analysis. System, 41(3), 720–739.',
    url: 'https://doi.org/10.1016/j.system.2013.07.013',
    note: 'Meta-Analyse mehrerer Studien: Untertitel in der Zielsprache unterstützten im Schnitt das Verstehen und den Wortschatz. Die Reihenfolge „erst ohne, dann mit Text“ wurde hier nicht geprüft; sie ist eine Praxisregel aus dem Hörablauf.'
  }
});

const TIP_LEVELS = {
  strong: ['●●●', 'Gut belegt'],
  good: ['●●○', 'Belegt'],
  plausible: ['●○○', 'Plausible Übertragung']
};
const LISTEN_TIPS = [
  {
    id: 'vorhersagen',
    num: '01',
    title: 'Erst raten. Dann hören.',
    lead: 'Wer vorher weiß, worum es geht, versteht mehr.',
    steps: [
      'Titel und Bild ansehen',
      'Drei Wörter notieren, die vorkommen könnten',
      'Beim Hören abhaken, was stimmt'
    ],
    teach: 'Lass die Klasse vor dem ersten Hören Erwartungen sammeln und danach abgleichen.',
    visual: '<div class="tv-chips"><span>il mercato</span><span>comprare</span><span>la frutta</span></div>',
    level: 'good',
    sources: ['hoerzyklus'],
    action: 'Hörübung wählen',
    nav: 'hoeren'
  },
  {
    id: 'zweimal',
    num: '02',
    title: 'Erst das Ganze. Dann die Details.',
    lead: 'Jedes Hören bekommt eine eigene Aufgabe.',
    steps: [
      'Erstes Hören: Worum geht es, wer spricht?',
      'Zweites Hören: Zahlen, Namen, Gründe',
      'Drittes Hören: Antworten prüfen'
    ],
    teach: 'Teile die Aufgaben in Global- und Detailverstehen und lass sie getrennt bearbeiten.',
    visual: '<div class="tv-steps"><b>1×</b><i></i><b>2×</b><i></i><b>3×</b></div>',
    level: 'good',
    sources: ['hoerzyklus'],
    action: 'Hörübung wählen',
    nav: 'hoeren'
  },
  {
    id: 'transkript',
    num: '03',
    title: 'Transkript erst nach dem Versuch.',
    lead: 'Mitlesen hilft, wenn du vorher selbst gehört hast.',
    steps: [
      'Zuerst ohne Text hören und antworten',
      'Dann Text öffnen und die Stellen suchen, die du verpasst hast',
      'Noch einmal ohne Text hören'
    ],
    teach: 'Transkript als Kontrollmittel nach der Aufgabe freigeben, nicht davor.',
    visual: '<div class="tv-steps"><b>Hören</b><i></i><b>Lesen</b><i></i><b>Hören</b></div>',
    level: 'plausible',
    sources: ['untertitel', 'hoerzyklus'],
    action: 'Hörübung wählen',
    nav: 'hoeren'
  },
  {
    id: 'kurz-oft',
    num: '04',
    title: 'Lieber oft und kurz.',
    lead: 'Viermal 15 Minuten schlagen eine Stunde am Stück.',
    steps: ['Eine kurze Übung pro Tag', 'Nach ein paar Tagen dieselbe noch einmal', 'Merken, was jetzt leichter ist'],
    teach: 'Kurze Höraufgaben regelmäßig im Unterricht (Klassenlink am iPad) statt einer langen vor der Klassenarbeit.',
    visual: '<div class="tv-days"><i class="on"></i><i></i><i class="on"></i><i></i><i class="on"></i><i></i><i class="on"></i></div>',
    level: 'strong',
    sources: ['dunlosky', 'spacing'],
    action: 'Merkliste öffnen',
    nav: 'sammlung'
  }
];
const WORD_TIPS = [
  {
    id: 'abruf',
    num: '01',
    title: 'Erst denken. Dann aufdecken.',
    lead: 'Selbst erinnern lehrt mehr als Wiedererkennen.',
    steps: ['Karte ansehen, Antwort im Kopf formulieren', 'Erst dann umdrehen', 'Ehrlich wählen: gewusst oder noch einmal'],
    teach: 'Bei Karten erst die Antwort sagen lassen, dann aufdecken.',
    visual: 'recall',
    level: 'strong',
    sources: ['dunlosky', 'retrieval'],
    action: 'Karten üben',
    mode: 'cards'
  },
  {
    id: 'abstand',
    num: '02',
    title: 'Morgen wieder. Nicht alles heute.',
    lead: 'Verteilte Runden halten länger als eine lange.',
    steps: ['Abends lernen, am nächsten Morgen kurz wiederholen', 'Nach ein paar Tagen noch einmal', 'Gekonnte Wörter seltener, schwere früher'],
    teach: 'Vokabeltests auf mehrere kurze Termine statt einen Termin legen.',
    visual: 'spacing',
    level: 'strong',
    sources: ['dunlosky', 'spacing', 'sleep'],
    action: 'Meinen Fortschritt ansehen',
    nav: 'fortschritt'
  },
  {
    id: 'fehler',
    num: '03',
    title: 'Fehler zeigen den nächsten Schritt.',
    lead: 'Vergleiche deine Antwort mit der Lösung.',
    steps: ['Unterschied genau ansehen', 'Wort später ohne Vorlage noch einmal', 'Akzent und Artikel mitprüfen'],
    teach: 'Korrekturen kurz halten: Lösung zeigen, dann erneut abfragen.',
    visual: 'error',
    level: 'good',
    sources: ['feedback'],
    action: 'Schreiben üben',
    mode: 'write'
  },
  {
    id: 'handschrift',
    num: '04',
    title: 'Abdecken. Aufschreiben. Prüfen.',
    lead: 'Aus dem Gedächtnis schreiben, nicht abschreiben.',
    steps: ['Lösung abdecken', 'Wort aus dem Kopf aufschreiben', 'Mit der Lösung vergleichen'],
    teach: 'Als Stillarbeit mit Zettel und Selbstkontrolle.',
    visual: 'paper',
    level: 'plausible',
    sources: ['writing', 'retrieval'],
    action: 'Karten für Papier öffnen',
    mode: 'cards'
  },
  {
    id: 'bilder',
    num: '05',
    title: 'Bild und Wort verbinden.',
    lead: 'Bilder helfen, wenn du das Wort trotzdem selbst abrufst.',
    steps: ['Bild ansehen', 'Wort selbst finden', 'Dann prüfen'],
    teach: 'Bildkarten als Abfrage nutzen, nicht als Vorlage zum Abschreiben.',
    visual: 'picture',
    level: 'plausible',
    sources: ['pictures', 'drawing'],
    action: 'Bildkarten ausprobieren',
    special: 'pictures'
  },
  {
    id: 'laut',
    num: '06',
    title: 'Sag ein paar Wörter laut.',
    lead: 'Erst selbst sagen, dann anhören.',
    steps: ['Wort aus dem Kopf laut sagen', 'Karte umdrehen und anhören', 'Danach auch schreiben'],
    teach: 'Chorisches Sprechen kurz einbauen, danach Abfrage ohne Vorlage.',
    visual: 'aloud',
    level: 'plausible',
    sources: ['aloud'],
    action: 'Karten laut üben',
    mode: 'cards'
  }
];
let tipView = 'hoeren';

function tipCard(t) {
  const lv = TIP_LEVELS[t.level];
  const visual = t.visual.startsWith('<') ? t.visual : tipVisual({ visual: t.visual });
  return `<article class="tcard" data-level="${t.level}">
    <header><span class="tnum">${t.num}</span><span class="tlevel" title="Stärke der Belege"><i aria-hidden="true">${lv[0]}</i>${lv[1]}</span></header>
    <h2>${t.title}</h2><p class="tlead">${t.lead}</p>
    <div class="tvisual">${visual}</div>
    <ol class="tsteps">${t.steps.map(s => `<li>${s}</li>`).join('')}</ol>
    ${portalAudience === 'teach' ? `<p class="tteach"><b>Im Unterricht</b>${t.teach}</p>` : ''}
    <button class="button secondary tip-action" data-tip-action="${t.id}">${t.action}</button>
    <details class="tip-evidence"><summary>Belege ansehen</summary>${t.sources
      .map(id => {
        const s = TIP_SOURCES[id];
        return `<div><b>${s.label}</b><p>${s.note}</p><p class="citation">${s.citation}</p><a href="${s.url}" target="_blank" rel="noopener">Studie öffnen</a></div>`;
      })
      .join('')}</details></article>`;
}
function helpV2() {
  if (tipView === 'quellen') return quellenSeite();
  const list = tipView === 'hoeren' ? LISTEN_TIPS : WORD_TIPS;
  $('main').innerHTML = `<div class="page-title place-head"><h1>Hilfe</h1><p>Lerntipps, kurz und praktisch. Zu jedem Tipp gibt es die Studie und ihre Grenzen.</p></div>
  <div class="tseg" role="group" aria-label="Bereich wählen"><button data-tip-view="hoeren" aria-pressed="${tipView === 'hoeren'}">Hören</button><button data-tip-view="wortschatz" aria-pressed="${tipView === 'wortschatz'}">Wortschatz</button><button data-tip-view="quellen" aria-pressed="false">Quellen</button></div>
  <section class="troutine" aria-label="Kurzroutine"><b>3-Minuten-Routine</b><ol>${(tipView === 'hoeren'
    ? ['Vorhersagen', 'Hören und antworten', 'Prüfen und noch einmal hören']
    : ['Selbst erinnern', 'Aufdecken und prüfen', 'Morgen wiederholen']
  )
    .map((s, i) => `<li><i>${i + 1}</i>${s}</li>`)
    .join('')}</ol></section>
  <div class="tgrid">${list.map(tipCard).join('')}</div>
  <aside class="tmyth"><b>Mythos: der Lerntyp</b><p>Es gibt keine ausreichenden Belege dafür, dass Lernen besser klappt, wenn man es an den „Lerntyp“ anpasst. Wähle die Methode nach dem Ziel, nicht nach dem Typ.</p><details class="tip-evidence"><summary>Beleg ansehen</summary><div><b>${TIP_SOURCES.styles.label}</b><p>${TIP_SOURCES.styles.note}</p><p class="citation">${TIP_SOURCES.styles.citation}</p><a href="${TIP_SOURCES.styles.url}" target="_blank" rel="noopener">Studie öffnen</a></div></details></aside>
  <p class="small muted tfoot">Studien untersuchen bestimmte Gruppen und Aufgaben. Die Tipps sind begründete Anregungen, keine Garantie.</p>`;
}
/* ---------- Quellenverzeichnis (Build 49): Daten in quellen.js, gebaut aus uebergabe/quellen.json ---------- */
const qText = t => esc(t).replace(/ = /g, '\u00a0=\u00a0').replace(/\((\d)\. /g, '($1.\u00a0').replace(/\((It\d+) /g, '($1\u00a0');
const Q_BELEG = { Vorgabe: 'Vorgabe', stark: 'Gut belegt', mittel: 'Mittel belegt', schwach: 'Schwach belegt' };
const Q_PRUEF = { Volltext: 'Am Original geprüft', Zusammenfassung: 'An der Zusammenfassung geprüft', Bibliografie: 'Angaben geprüft, Inhalt aus zweiter Hand' };
function quellenSeite() {
  const Q = window.dajeQuellen,
    n = Q.gruppen.reduce((a, g) => a + g.q.length, 0);
  const karte = q => `<details class="qv-q" id="q-${q.id}"><summary><span class="qv-kopf"><b lang="${/[äöüß]|und |der /i.test(q.t) && !/ the | of /i.test(q.t) ? 'de' : 'en'}">${qText(q.t)}</b><small>${esc(q.a)} (${esc(q.j)})</small></span></summary><div class="qv-mehr"><dl><dt>Kernaussage</dt><dd>${qText(q.b)}</dd><dt>So nutzt daje das</dt><dd>${qText(q.n)}</dd><dt>Fundstelle</dt><dd>${qText(q.w)}</dd></dl><p class="qv-stand"><span class="qv-beleg" data-s="${q.s}">${Q_BELEG[q.s]}</span><span>${Q_PRUEF[q.p]}</span></p><a class="button secondary" href="${esc(q.u)}" target="_blank" rel="noopener noreferrer">Quelle öffnen</a></div></details>`;
  $('main').innerHTML = `<div class="page-title place-head"><h1>Hilfe</h1><p>Worauf sich daje stützt: Lehrplan und Forschung. ${n} Quellen, Stand ${Q.stand}.</p></div>
  <div class="tseg" role="group" aria-label="Bereich wählen"><button data-tip-view="hoeren" aria-pressed="false">Hören</button><button data-tip-view="wortschatz" aria-pressed="false">Wortschatz</button><button data-tip-view="quellen" aria-pressed="true">Quellen</button></div>
  <section class="qv-intro glass"><h2>So liest du das Verzeichnis</h2><p>Bei jeder Quelle steht, was sie sagt, was daje daraus macht, wo es steht und wie genau es geprüft ist.</p><p>Die meisten Studien liefen mit Studierenden, keine mit Italienisch als dritter Fremdsprache. Die Übungen sind deshalb begründet, aber nicht bewiesen. Wo der Beleg nur indirekt ist, steht in der App „Experimentell“.</p></section>
  <section class="qv-plan glass"><div><h2>Nach dem Lehrplan geordnet</h2><p>Jeder Punkt des LehrplanPLUS mit den passenden Übungen, Lernjahr für Lernjahr.</p></div><button class="button secondary" data-lp-sicht="plan">Zur Lehrplanansicht</button></section>
  ${Q.gruppen.map((g, i) => `<section class="qv-gruppe"><h2>${esc(g.t)} <small>${g.q.length}</small></h2><div class="qv-liste glass">${g.q.map(karte).join('')}</div></section>`).join('')}
  <p class="small muted tfoot">Quellen zu Texten, Bildern und Aufnahmen stehen direkt bei der jeweiligen Übung. Lizenzen der Schriften und Bausteine: <button class="quiet" data-nav="quellen">Rechtliches</button></p>`;
}
document.addEventListener('click', e => {
  const v = e.target.closest('[data-tip-view]');
  if (v) {
    tipView = v.dataset.tipView;
    if (view !== 'hilfe') return nav('hilfe');
    helpV2();
    return;
  }
  const a = e.target.closest('[data-tip-action]');
  if (a && !LEARNING_TIPS.some(t => t.id === a.dataset.tipAction)) {
    const t = [...LISTEN_TIPS, ...WORD_TIPS].find(t => t.id === a.dataset.tipAction);
    if (t?.nav) nav(t.nav);
  }
});

/* ---------- Merkliste mit Verlauf ---------- */
function savedSwitch(active) {
  return `<div class="tseg saved-switch" role="group" aria-label="Ansicht"><button data-saved="sammlung" aria-pressed="${active === 'sammlung'}">Merkliste</button><button data-saved="verlauf" aria-pressed="${active === 'verlauf'}">Verlauf</button></div>`;
}
{
  const favBase = favoritePage,
    histBase = historyPage;
  favoritePage = function () {
    favBase();
    $('main').querySelector('.page-title')?.insertAdjacentHTML('afterend', savedSwitch('sammlung'));
  };
  historyPage = function () {
    histBase();
    $('main').querySelector('.page-title')?.insertAdjacentHTML('afterend', savedSwitch('verlauf'));
  };
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-saved]');
  if (b) nav(b.dataset.saved);
});

/* ---------- Titelbild automatisch beim Import ---------- */
const COVER_MAX_W = 960;
async function findCover(query, fetchFn = fetch) {
  const q = encodeURIComponent(query);
  const res = await fetchFn(
    `https://api.openverse.org/v1/images/?q=${q}&license_type=commercial,modification&category=photograph&aspect_ratio=wide&page_size=8&mature=false`
  );
  if (!res.ok) throw new Error('Suche nicht erreichbar');
  const data = await res.json();
  for (const hit of data.results || []) {
    try {
      const img = await fetchFn(hit.thumbnail || hit.url);
      if (!img.ok) continue;
      const dataUrl = await shrinkToDataUrl(await img.blob());
      if (!dataUrl) continue;
      const lic = `${String(hit.license || '').toUpperCase()}${hit.license_version ? ' ' + hit.license_version : ''}`;
      return {
        dataUrl,
        credit: `Titelbild: „${hit.title || 'Foto'}“ von ${hit.creator || 'unbekannt'}, Lizenz CC ${lic} (über Openverse)`.slice(
          0,
          900
        ),
        url: hit.foreign_landing_url || hit.url
      };
    } catch {
      /* nächstes Bild */
    }
  }
  throw new Error('Kein passendes freies Bild gefunden');
}
async function shrinkToDataUrl(blob) {
  const bmp = await createImageBitmap(blob);
  const w = Math.min(COVER_MAX_W, bmp.width),
    h = Math.round((bmp.height * w) / bmp.width);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.getContext('2d').drawImage(bmp, 0, 0, w, h);
  const out = c.toDataURL('image/jpeg', 0.78);
  return out.length < 380000 ? out : null;
}
async function attachCover(payload) {
  const query = payload.coverQuery || payload.title;
  const found = await findCover(query);
  payload.coverImage = found.dataUrl;
  payload.coverCredit = found.credit;
  payload.sources = payload.sources.filter(s => !s.citation.startsWith('Titelbild:'));
  payload.sources.push({ kind: 'external', citation: found.credit, url: found.url, rights: 'cleared' });
  return payload;
}
{
  const importBase = acceptEditorImport;
  acceptEditorImport = async function () {
    const r = lastValidation?.result;
    if (r?.ok && r.value.kind === 'listening' && !r.value.coverImage && r.value.media.type !== 'youtube') {
      try {
        toast('Titelbild wird gesucht …');
        const next = TheisContent.validatePackage(await attachCover(structuredClone(r.value)));
        if (next.ok) lastValidation.result = next;
      } catch {
        toast('Kein freies Titelbild gefunden. Es wird das Standardbild verwendet.');
      }
    }
    importBase();
  };
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-portal="cover-find"]');
  if (!b) return;
  const item = editorState.items.find(x => x.payload?.id === studioSelection);
  if (!item) return;
  b.disabled = true;
  try {
    const q = $('edit-cover-query')?.value.trim();
    if (!edCommit().ok) throw new Error('Bitte zuerst die offenen Punkte ergänzen.');
    const p = structuredClone(item.payload);
    if (q) p.coverQuery = q;
    const v = TheisContent.validatePackage(await attachCover(p));
    if (!v.ok) throw new Error(v.errors.join(' · '));
    item.payload = v.value;
    item.draft = v.value;
    edWork = null;
    item.status = 'draft';
    saveEditorState();
    editorMessage = 'Neues Titelbild gespeichert.';
  } catch (err) {
    editorMessage = 'Titelbild nicht gefunden: ' + err.message;
  }
  renderStudio();
});

/* Eigenes Foto als Titelbild (verkleinert und eingebettet) oder Foto entfernen. */
function edSetCover(change, message) {
  const item = edItem();
  if (!item) return;
  edCommit();
  const base = structuredClone(item.draft || item.payload);
  change(base);
  base.sources = (base.sources || []).filter(s => !String(s.citation || '').startsWith('Titelbild:'));
  item.draft = base;
  const v = TheisContent.validatePackage(base);
  if (v.ok) item.payload = v.value;
  edWork = null;
  saveEditorState();
  editorMessage = message;
  renderStudio();
}
document.addEventListener('change', async e => {
  const input = e.target.closest('[data-portal="cover-upload"]');
  if (!input || !input.files[0]) return;
  try {
    const dataUrl = await shrinkToDataUrl(input.files[0]);
    if (!dataUrl) throw new Error('Das Foto ist zu groß.');
    edSetCover(p => {
      p.coverImage = dataUrl;
      p.coverCredit = 'Eigenes Foto';
      delete p.coverQuery;
    }, 'Foto als Titelbild gespeichert.');
  } catch (err) {
    toast('Foto nicht übernommen: ' + (err.message || 'unbekanntes Format'));
  }
});
document.addEventListener('click', e => {
  if (!e.target.closest('[data-portal="cover-remove"]')) return;
  edSetCover(p => {
    delete p.coverImage;
    delete p.coverCredit;
  }, 'Titelbild entfernt.');
});

/* ---------- Alles bearbeiten (JSON) ---------- */
{
  const formBase = editorFormHTML;
  editorFormHTML = function (item) {
    const x = edWork || item.draft || item.payload;
    const voc = x.kind === 'vocabulary';
    const cover = `<details class="editor-cover ed-box"><summary>Titelbild${x.coverImage ? ' · eigenes Foto' : ' (optional)'}</summary><p class="small muted">${voc ? 'Erscheint auf der Karte der Liste im Wortschatz (bei Lehrwerken auf dem Buch).' : 'YouTube-Videos zeigen ihr eigenes Titelbild.'} Ohne Foto erhält ${voc ? 'die Liste' : 'die Übung'} ein gestaltetes Titelbild in der Farbe der Sprache.</p>${x.coverImage ? `<img src="${esc(x.coverImage)}" alt="" loading="lazy">` : ''}<div class="ki-actions"><label class="button secondary">Eigenes Foto wählen<input type="file" accept="image/*" data-portal="cover-upload" hidden></label>${x.coverImage ? '<button type="button" class="quiet danger" data-portal="cover-remove">Foto entfernen</button>' : ''}</div><label class="field">Oder ein freies Foto suchen (Englisch, konkretes Motiv)<input id="edit-cover-query" maxlength="120" value="${esc(x.coverQuery || '')}" placeholder="${voc ? 'z. B. rome colosseum' : 'z. B. italian fruit market'}"></label><button type="button" class="button secondary" data-portal="cover-find">Freies Foto suchen</button>${x.coverCredit ? `<p class="small muted">${esc(x.coverCredit)}</p>` : ''}</details>`;
    const raw = `<details class="editor-media editor-raw ed-box"><summary>Alles bearbeiten (JSON, für Fortgeschrittene)</summary><p class="small muted">Hier lässt sich jedes Feld ändern, auch Aufgabentypen und Bilder. Gespeichert wird erst nach erfolgreicher Prüfung.</p><textarea id="edit-raw" rows="16" spellcheck="false">${esc(JSON.stringify(x, null, 2))}</textarea><button type="button" class="button secondary" data-portal="raw-save">JSON prüfen und speichern</button></details>`;
    return formBase(item) + cover + raw;
  };
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-portal="raw-save"]');
  if (!b) return;
  const item = editorState.items.find(x => x.payload?.id === studioSelection);
  try {
    const v = TheisContent.validatePackage(JSON.parse($('edit-raw').value));
    if (!v.ok) throw new Error(v.errors.slice(0, 5).join(' · '));
    if (v.value.id !== studioSelection) throw new Error('Die ID lässt sich hier nicht ändern.');
    item.payload = v.value;
    item.draft = v.value;
    edWork = null;
    item.status = 'draft';
    item.updatedAt = new Date().toISOString();
    if (!saveEditorState()) return;
    editorMessage = 'JSON gespeichert. Freigabe erneut prüfen.';
  } catch (err) {
    editorMessage = 'Nicht gespeichert: ' + err.message;
  }
  renderStudio();
});

/* ---------- Belegstellen als Sprunglinks ---------- */
function timeLinks(html) {
  const m = currentLesson?.()?.media;
  if (m?.type !== 'youtube') return html;
  return html.replace(/\[(\d{1,2}):(\d{2})\]/g, (all, mm, ss) => {
    const t = Number(mm) * 60 + Number(ss);
    return `<a class="time-link" href="https://www.youtube.com/watch?v=${m.videoId}&t=${t}s" target="_blank" rel="noopener" title="Stelle im Video öffnen">▶ ${mm}:${ss}</a>`;
  });
}
