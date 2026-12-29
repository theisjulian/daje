'use strict';
/*
 * Klassenlink: Lehrkräfte geben die Unterrichtsmappe der Klasse frei.
 *  - Mit daje-Konto (konto.js): Die Sitzung liegt auf dem Server (Tabelle daje_lessons) und hat eine kurze,
 *    nicht erratbare Kennung (?k=…). Der QR-Code bleibt klein, auch mit vielen und eigenen Übungen.
 *    Lernende geben beim Öffnen ihren Namen ein; ihr Stand geht an die Lehrkraft (Übersicht „Klassensitzungen“).
 *  - Ohne Konto: Link ohne Namen und ohne Übersicht (Titel und Übungskennungen im Link, ?aufgabe=…).
 * Frühere Links (?aufgabe=…) funktionieren weiter. Die Hausaufgaben-Funktion gibt es nicht mehr.
 */
const HW_INBOX = 'daje-aufgaben-v1';
const KL_KEY = 'daje-klasse-v1';
let hwCurrent = null; // Link ohne Konto: { code, t, i }
let klCur = null; // Klassensitzung der Lernenden: { code, title, items, language, participant, secret, name }
let klTeach = null; // geöffnete Sitzung in der Übersicht der Lehrkraft (Kennung)
let klActive = null; // Aufgabe aus der Liste geöffnet: „Nächste Aufgabe“ nach der Korrektur

/* ---------- Link ohne Konto ---------- */
function hwEncode(a) {
  const bytes = new TextEncoder().encode(JSON.stringify(a));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function hwDecode(code) {
  try {
    const bin = atob(String(code).replace(/-/g, '+').replace(/_/g, '/'));
    const j = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
    if (!j || !Array.isArray(j.i)) return null;
    const items = j.i.filter(k => typeof k === 'string' && /^[lvg]:[\w.-]{1,120}$/.test(k)).slice(0, 40);
    return items.length ? { code, t: String(j.t || '').slice(0, 120), i: items } : null;
  } catch {
    return null;
  }
}
function hwURL(a) {
  const u = dajeLinkBase();
  u.searchParams.set('aufgabe', hwEncode({ t: a.title || a.t, i: a.items || a.i }));
  return u.href;
}
function hwResolve(key) {
  const kind = key[0] === 'l' ? 'listening' : key[0] === 'g' ? 'grammar' : 'vocabulary';
  const x = kind === 'vocabulary' ? contentList('vocabulary').find(y => y.id === key.slice(2)) : findTask(key.slice(2));
  return x ? { key, kind, x } : null;
}
const HW_KIND = { listening: 'Hörübung', grammar: 'Grammatik', vocabulary: 'Wortliste' };
/* Wortliste: erledigt, wenn 80 % der Wörter geprüft geübt sind (Schreiben, Auswählen, Zuordnen, Gemischt).
   Karten mit „Gewusst“ sind Selbsteinschätzung und zählen hier nicht (EMPIRIE: Selbsteinschätzung überschätzt). */
function hwWords(x) {
  const seen = x.entries.filter(w => {
    const r = records[x.id + '-' + w.id];
    return r && r.method !== 'self';
  }).length;
  return { seen, need: Math.ceil(x.entries.length * 0.8), total: x.entries.length };
}
function hwDone(r) {
  if (r.kind === 'listening' || r.kind === 'grammar') return lessonStatus(r.x).done;
  const w = hwWords(r.x);
  return w.seen >= w.need;
}
/* Eigene Übungen, die mit einem Link oder einer Sitzung kommen, wie „Mit Klasse teilen“ speichern. */
function klStorePackages(list) {
  const got = (Array.isArray(list) ? list : []).map(x => TheisContent.validatePackage(x)).filter(v => v.ok).map(v => v.value);
  if (!got.length) return;
  const ids = new Set(got.map(p => p.id));
  const keep = read('daje-geteilt-v1', []).filter(x => x && typeof x === 'object' && !ids.has(x.payload?.id));
  save('daje-geteilt-v1', [...got.map(p => ({ payload: p, at: new Date().toISOString() })), ...keep].slice(0, 60));
}
function hwInbox() {
  // Build 27 (F26-01): nur vollständige Einträge (Code + Liste) – ein kaputter Eintrag soll den Start nicht leeren.
  return read(HW_INBOX, []).filter(x => x && typeof x === 'object' && typeof x.code === 'string' && Array.isArray(x.i));
}
function hwReceive(a) {
  const alt = hwInbox().find(x => x.code === a.code);
  const list = hwInbox().filter(x => x.code !== a.code);
  list.unshift({ code: a.code, t: a.t, i: a.i, at: new Date().toISOString(), ...(alt?.stufe ? { stufe: alt.stufe } : {}) });
  save(HW_INBOX, list.slice(0, 12));
}
const hwStatus = a => {
  const rows = a.i.map(hwResolve).filter(Boolean);
  return { rows, done: rows.filter(hwDone).length };
};
function hwShow(code) {
  const a = hwDecode(code);
  if (!a) return toast('Dieser Link ist unvollständig.');
  hwCurrent = a;
  klCur = null;
  klRememberCtx();
  nav('aufgabe');
}
/* „Link für die Klasse“ im Kasten „Für den Unterricht“ einer Übung (Hausaufgabe oder Stunde): öffnet das
   Klassenlink-Fenster nur für diese Übung; die Unterrichtsmappe bleibt unberührt. */
/* Build 46 (N45-12): eine Hörübung, die Lernende nicht öffnen können, wird nicht einzeln geteilt (Beamer bleibt) */
const hwTeilbar = key => key[0] !== 'l' || !listeningHiddenForLearners(findTask(key.slice(2)));
const hwButton = key => (typeof isTeacher === 'function' && isTeacher() && !(typeof EMBED !== 'undefined' && EMBED) && /^[lg]:/.test(key || '') ? `${hwTeilbar(key) ? `<button class="button primary kl-one" data-kl-one="${esc(key.slice(2))}">Mit Klasse teilen</button>` : ''}<button class="button secondary bm-enter" data-bm-enter="${esc(key.slice(2))}">Beamer-Ansicht</button>` : '');
/* „Beamer-Ansicht“ einer Übung (Kasten „Für den Unterricht“, auch auf iPad hochkant ohne Kopfzeilen-Knopf, und Karten der
   Themenseite, Build 9 N5): erst die Übung öffnen, dann den Beamer – nie die Themenliste an den Beamer. */
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-bm-enter]');
  if (!b) return;
  const id = b.dataset.bmEnter;
  const go = () => document.documentElement.classList.contains('is-beamer') || document.getElementById('beamer-open')?.click();
  if (id && !(view === 'hoeruebung' && typeof openedListening !== 'undefined' && openedListening === id) && typeof openListening === 'function' && findTask(id)) {
    openListening(id);
    return requestAnimationFrame(go);
  }
  go();
});
/* Build 9 N6: Beim direkten Aufruf (?hoeren=…, Neuladen) zeichnet app.js die Übung, bevor aufgabe.js und worksheet.js
   geladen sind; dann fehlten „Link für die Klasse“, „Beamer-Ansicht“ und „In die Mappe“. Nach dem Laden aller Skripte
   einmal neu zeichnen, wenn die Lehrkräfte-Leiste ohne diese Knöpfe dasteht (noch keine Eingaben möglich). */
addEventListener('DOMContentLoaded', () => {
  if (typeof isTeacher !== 'function' || !isTeacher()) return;
  const bar = document.querySelector('#main .teacher-bar');
  const cards = document.querySelector('#main .gr-ex-actions');
  if ((bar && !bar.querySelector('[data-kl-one]')) || (cards && !cards.querySelector('[data-kl-one]'))) render();
});

/* ---------- Aufgabenliste (Lernende) ---------- */
function taskListHTML(rows, { title, name, extra = '', pick = null, kern = new Set(), opt = new Set(), link = false }) {
  // Build 9 (N7): Stehen Übungen verschiedener Stufen in der Liste, sehen Lernende die Stufe (neutral 1–3, ohne „einfach“)
  // Build 15: Kern-Übungen gelten für alle (ohne Stufe); „Mehr Übung“ und Zusatz der Lehrkraft sind freiwillig (opt).
  const STUFE = { leicht: 1, mittel: 2, schwer: 3 };
  const stOf = r => (r.kind === 'grammar' && !kern.has(r.x.id) && STUFE[r.x.grammar?.difficulty]) || 0;
  const present = [...new Set(rows.map(stOf).filter(Boolean))].sort();
  const multiSt = present.length > 1;
  // Build 14 (U14-11): eine Sitzung für alle Stufen – Lernende wählen ihre Stufe (die Lehrkraft sagt sie an); die Liste
  // zeigt dann nur diese Stufe und Übungen ohne Stufe. Gemerkt auf dem Gerät (daje-klasse-v1, Feld stufe).
  const cur = pick && multiSt && present.includes(pick.cur) ? pick.cur : 0;
  if (cur) rows = rows.filter(r => !stOf(r) || stOf(r) === cur);
  const chooser = pick && multiSt ? `<div class="hw-stufen" role="group" aria-label="Deine Stufe"><span>Deine Stufe:</span>${present.map(n => `<button type="button" class="pill" data-kl-stufe="${n}" aria-pressed="${cur === n}">Stufe ${n}</button>`).join('')}<button type="button" class="pill" data-kl-stufe="0" aria-pressed="${!cur}">alle</button>${cur ? '' : link ? '<small class="muted hw-stufen-hint">Such dir eine Stufe aus. Du kannst jederzeit wechseln.</small>' : '<small class="muted hw-stufen-hint">Deine Lehrkraft sagt dir, welche Stufe du nimmst.</small>'}</div>` : '';
  const must = rows.filter(r => !opt.has(r.x.id));
  const frei = rows.filter(r => opt.has(r.x.id));
  // Build 43 (L41-10): Aufgabenlink mit Kern und Stufen – „Für alle“, darunter „Mehr Übung“ mit der Stufenwahl
  const teile = link && must.length > 0 && frei.length > 0;
  const done = must.filter(hwDone).length;
  const li = r => {
    const ok = hwDone(r);
    const action =
      r.kind !== 'vocabulary'
        ? `<button class="button ${ok ? 'secondary' : 'primary'}" data-lesson="${esc(r.x.id)}">${ok ? 'Noch einmal' : r.kind === 'grammar' ? 'Üben' : 'Anhören'}</button>`
        : `<button class="button ${ok ? 'secondary' : 'primary'}" data-vocab-set="${esc(r.x.id)}">${ok ? 'Wiederholen' : 'Üben'}</button>`;
    const sub = r.kind === 'grammar' && r.x.grammar ? `<small class="hw-topic" lang="${esc(r.x.language)}">${esc(r.x.grammar.topicTitle)}</small>` : '';
    const words = r.kind === 'vocabulary' ? hwWords(r.x) : null;
    const wbar = words ? `<span class="hw-words"><span class="hw-wbar" aria-hidden="true"><i style="width:${Math.min(100, Math.round((100 * words.seen) / (words.need || 1)))}%"></i></span><small>${words.seen} von ${words.total} Wörtern geübt · erledigt ab ${words.need}</small></span>` : '';
    return `<li class="${ok ? 'is-done' : ''}"><span class="hw-check" aria-hidden="true">${ok ? '✓' : ''}</span><span class="hw-text"><b>${esc(r.x.title)}</b>${sub}<small><span>${HW_KIND[r.kind]}</span>${multiSt && stOf(r) ? `&nbsp;· <span class="hw-stufe">Stufe ${stOf(r)}</span>` : ''}&nbsp;· ${esc(portalLang(r.x.language))}&nbsp;· ${esc(r.x.level)}${ok ? '&nbsp;· <span>erledigt</span>' : ''}</small>${wbar}</span>${action}</li>`;
  };
  return `<div class="page">
    <header class="page-head"><div class="eyebrow">${name ? 'Klassensitzung · ' + esc(name) : 'Aufgaben für die Stunde'}</div><h1>${esc(title || 'Deine Aufgaben')}</h1>${must.length || !link ? `<p>${done} von ${must.length} erledigt.</p>
    <div class="lcard-progress" aria-hidden="true"><i style="width:${must.length ? Math.round((100 * done) / must.length) : 0}%"></i></div>` : ''}</header>
    ${teile ? '' : chooser}${extra}
    ${teile ? '<h2 class="hw-frei-h">Für alle</h2>' : ''}<ol class="hw-tasks">${must.map(li).join('')}</ol>
    ${frei.length ? `<h2 class="hw-frei-h">Mehr Übung <small>freiwillig, für alle, die fertig sind</small></h2>${teile ? chooser : ''}<ol class="hw-tasks hw-frei">${frei.map(li).join('')}</ol>` : ''}
  </div>`;
}
function hwPage() {
  const a = hwCurrent;
  if (!a) return nav('start');
  $('breadcrumb').textContent = 'Aufgaben';
  const { rows } = hwStatus(a);
  // Build 43 (L41-10): Mappe mit Stufen („… · alle Stufen“, auch in schon verteilten Links): Kern und Stufen wie in der
  // Klassensitzung, aber rein auf dem Gerät. Die gewählte Stufe steht beim Eintrag der Aufgabe (daje-aufgaben-v1).
  const stufen = klAlleStufen(a.t);
  const { kern, mehr } = klKernTeile(a.i, a.t);
  // L41-12: ausgeblendete Hörübungen sind nicht „weg“ – die Lehrkraft zeigt sie im Unterricht
  const fehlt = a.i.filter(k => !hwResolve(k));
  const zu = fehlt.filter(k => k[0] === 'l' && hoerenVerborgen(k.slice(2))).length;
  const extra =
    (zu ? `<p class="muted">${zu === 1 ? 'Eine Übung zeigt dir deine Lehrkraft im Unterricht.' : zu + ' Übungen zeigt dir deine Lehrkraft im Unterricht.'}</p>` : '') +
    (fehlt.length > zu ? '<p class="muted">Einige Inhalte gibt es in dieser Version nicht mehr.</p>' : '');
  $('main').innerHTML = taskListHTML(rows, { title: stufen ? a.t.replace(/\s*·\s*alle Stufen\s*$/i, '') : a.t, extra, kern, opt: mehr, link: true, pick: stufen ? { cur: hwStufe(a.code) } : null });
}
const hwStufe = code => Number(hwInbox().find(x => x.code === code)?.stufe) || 0;
function hwStufeSetzen(code, n) {
  save(HW_INBOX, hwInbox().map(x => (x.code === code ? { ...x, stufe: n } : x)));
}
/* Startkarte: Pflicht ist der Kern; ohne Kern die gewählte Stufe */
function hwPflicht(a) {
  if (!klAlleStufen(a.t)) return a.i;
  const { kern, mehr } = klKernTeile(a.i, a.t);
  return klMyItems({ items: a.i, title: a.t, stufe: a.stufe }).filter(k => !kern.size || !mehr.has(k.slice(2)));
}

/* ---------- Klassensitzung (Lernende) ---------- */
const klStore = () => {
  // Build 27 (F26-01): sessions muss ein Objekt aus Objekten sein (sonst wirft Object.entries beim Start).
  const s = read(KL_KEY, { sessions: {} });
  if (!s.sessions || typeof s.sessions !== 'object' || Array.isArray(s.sessions)) s.sessions = {};
  for (const k of Object.keys(s.sessions)) if (!s.sessions[k] || typeof s.sessions[k] !== 'object') delete s.sessions[k];
  return s;
};
const klSaveStore = s => save(KL_KEY, s);
async function klOpen(code) {
  code = String(code || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20);
  $('breadcrumb').textContent = 'Klassensitzung';
  const mine = klStore().sessions[code];
  $('main').innerHTML = '<div class="page"><p class="muted">Sitzung wird geladen …</p></div>';
  let lesson = null;
  try {
    // Build 13: Konto-Bibliothek erst jetzt laden (konto.js, dajeSb); Klassenlink geht weiter ohne Konto.
    if (!(await dajeSb())) throw new Error('offline');
    const { data, error } = await sb.rpc('daje_lesson_get', { p_code: code });
    if (error) throw error;
    lesson = data;
  } catch (e) {
    if (mine) lesson = { title: mine.title, items: mine.items, language: mine.language, offline: true };
  }
  if (!lesson) {
    $('main').innerHTML = `<div class="page"><header class="page-head"><div class="eyebrow">Klassensitzung</div><h1>Sitzung nicht gefunden.</h1><p>Prüfe den Code auf Tippfehler und deine Internetverbindung. Ist die Sitzung schon beendet, frag deine Lehrkraft nach einem neuen Code.</p></header><button class="button secondary" data-nav="start">Zur Startseite</button></div>`;
    return;
  }
  klStorePackages(lesson.packages);
  klCur = { code, title: lesson.title, items: lesson.items || [], language: lesson.language, ...(mine || {}) };
  hwCurrent = null;
  klRememberCtx();
  view = 'klasse';
  klPage();
}
function klPage() {
  if (!klCur) return nav('start');
  $('breadcrumb').textContent = 'Klassensitzung';
  if (!klCur.participant) {
    $('main').innerHTML = `<div class="page kl-join"><header class="page-head"><div class="eyebrow">Klassensitzung</div><h1>${esc(klCur.title || 'Aufgaben für die Stunde')}</h1><p><span>${plural(klCur.items.length, 'Aufgabe', 'Aufgaben')}${klCur.language ? ' · ' + esc(portalLang(klCur.language)) : ''}</span><br><span>Trag deinen Namen ein, damit deine Lehrkraft sieht, wie weit du bist.</span></p></header>
      <form id="kl-join" class="kl-form glass" novalidate>
        <label class="field">Dein Name<input id="kl-first" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" maxlength="40" required placeholder="z. B. Mia G." aria-describedby="kl-name-hint"></label>
        <p class="small muted" id="kl-name-hint">Vorname oder Spitzname genügt, z. B. mit dem ersten Buchstaben des Nachnamens.</p>
        <button class="button primary large" type="submit">Los geht’s</button>
        <p class="small muted">Gespeichert werden dein Name, deine Eingaben in Lücken und Sätzen und deine Ergebnisse in dieser Sitzung. Längere Texte (offene Aufgaben) bleiben auf deinem Gerät. In der App sieht sie nur deine Lehrkraft. Die Sitzung läuft 30 Tage, danach ist die Löschung mit allen Antworten vorgesehen; deine Lehrkraft kann sie auch früher löschen.</p>
        <p class="small" id="kl-msg" role="status"></p>
      </form></div>`;
    return;
  }
  const rows = klCur.items.map(hwResolve).filter(Boolean);
  const { kern, mehr } = klKernTeile(klCur.items, klCur.title);
  const opt = new Set([...mehr, ...(klCur.zusatz || [])]);
  $('main').innerHTML = taskListHTML(rows, { title: klCur.title, name: klCur.name, kern, opt, pick: klAlleStufen(klCur.title) ? { cur: klCur.stufe || 0 } : null, extra: klCur.offline ? '<p class="muted small">Gerade keine Verbindung: Ergebnisse werden gesendet, sobald du wieder online bist.</p>' : '' });
}
async function klJoin() {
  const first = $('kl-first').value.trim().replace(/\s+/g, ' ');
  const msg = $('kl-msg');
  if (!first) return (msg.textContent = 'Bitte deinen Namen eintragen.');
  msg.textContent = 'Einen Moment …';
  try {
    if (!(await dajeSb())) throw new Error('offline');
    const { data, error } = await sb.rpc('daje_lesson_join', { p_code: klCur.code, p_name: first });
    if (error) throw error;
    Object.assign(klCur, { participant: data.participant, secret: data.secret, name: data.name, reported: {} });
    const s = klStore();
    s.sessions[klCur.code] = { participant: data.participant, secret: data.secret, name: data.name, title: klCur.title, items: klCur.items, language: klCur.language, reported: {}, at: new Date().toISOString() };
    klSaveStore(s);
    klPage();
    setTimeout(klCheckOpen, 300);
  } catch (e) {
    msg.textContent = /lesson_not_found/.test(e.message || '') ? 'Diese Sitzung ist beendet.' : /lesson_full/.test(e.message || '') ? 'Diese Sitzung ist voll.' : 'Keine Verbindung. Bitte noch einmal versuchen.';
  }
}
/* Ergebnis an die Lehrkraft melden (nach jeder Korrektur, und „begonnen“ beim ersten Öffnen). */
const klQueue = () => read('daje-klasse-queue-v1', []).filter(b => b && typeof b === 'object');
/* Build 24 (L23-14, L23-03): ehrliche Hinweise beim Teilen – freie Texte kommen nicht an; Hörübungen ohne Freigabe
   sind für Lernende ausgeblendet und öffnen sich bei ihnen nicht. */
function klTeilenHinweise(keys) {
  const xs = keys.map(k => findTask(k.slice(2))).filter(Boolean);
  const out = [];
  if (xs.some(x => x.questions.some(q => q.type === 'open_answer')))
    out.push('Freie Texte bleiben auf den Geräten der Lernenden; du siehst nur „abgegeben“. Zum Einsammeln: Arbeitsblatt drucken oder als Word-Datei.');
  const zu = xs.filter(x => typeof listeningHiddenForLearners === 'function' && listeningHiddenForLearners(x));
  if (zu.length) out.push(`Für Lernende ausgeblendet (Rechte offen oder ohne Freigabe), dort nicht zu öffnen: ${zu.map(x => '„' + plainRich(x.title) + '“').join(', ')}.`);
  return out.map(t => `<p class="small kl-hinweis">${esc(t)}</p>`).join('');
}
async function klReport(taskId, done) {
  if (!klCur?.participant || !klCur.items.some(k => k.slice(2) === taskId)) return;
  const x = findTask(taskId);
  if (!x) return;
  const st = portalProfile().listening[taskId] || {};
  const graded = x.questions.filter(GRADED);
  const per = {};
  // Je Frage: richtig/falsch, Rohantwort (gekürzt) und bei Lückentexten u. Ä. je Teil `u` ({Lücke: 1 | falsche Eingabe | 0}),
  // damit die Übersicht der Lehrkraft Fehler je Lücke zeigt (bleibt im bisherigen JSON-Feld answers, keine neue Spalte).
  graded.forEach(q => {
    const raw = st.answers?.[q.id];
    const o = { ok: !!TheisContent.assessAnswer(q, raw), a: String(raw ?? '').slice(0, 300) };
    const units = TheisContent.scoreAnswer(q, raw).units;
    if (Object.keys(units).length) {
      let v = {};
      try {
        const j = JSON.parse(raw);
        if (j && typeof j === 'object' && !Array.isArray(j)) v = j;
      } catch {}
      o.u = Object.fromEntries(Object.keys(units).slice(0, 40).map(id => [id, units[id] ? 1 : String(v[id] ?? '').trim().slice(0, 40) || 0]));
    }
    per[q.id] = o;
  });
  const body = {
    p_participant: klCur.participant,
    p_secret: klCur.secret,
    p_task: taskId,
    p_correct: done ? st.lastResult?.correct || 0 : 0,
    p_total: done && st.lastResult?.total ? st.lastResult.total : graded.reduce((n, q) => n + TheisContent.scoreAnswer(q, '').max, 0),
    p_answers: done ? per : {},
    p_done: !!done
  };
  const send = async b => {
    if (!(await dajeSb())) throw new Error('offline');
    const { error } = await sb.rpc('daje_lesson_report', b);
    if (error) throw error;
  };
  try {
    await send(body);
    // Nachholen, was offline nicht ging
    const q = klQueue();
    if (q.length) {
      save('daje-klasse-queue-v1', []);
      for (const b of q) await send(b).catch(() => {});
    }
  } catch (e) {
    save('daje-klasse-queue-v1', [...klQueue().filter(b => !(b.p_task === body.p_task && b.p_participant === body.p_participant)), body].slice(-60));
  }
}

/* Build 10 (L3): Löschdatum sichtbar. Der Server setzt expires_at beim Anlegen auf 30 Tage später und löscht abgelaufene
   Sitzungen samt Namen und Ergebnissen einmal täglich (pg_cron). Angezeigt wird das Datum aus expires_at. */
const klDay = at => new Date(at).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
const klExpiry = (l, off) => (!l || !l.expires_at ? '' : off ? `Ergebnisse bis ${klDay(l.expires_at)} sichtbar · danach Löschung vorgesehen` : `läuft bis ${klDay(l.expires_at)} · danach Löschung vorgesehen`);
/* Build 10 (L11): Klasse vorn im Sitzungstitel („8b · …“), die zuletzt benutzten Klassen als Auswahl (nur auf diesem Gerät).
   Keine neue Spalte: der Name steht im bestehenden Feld title. */
const KL_NAMES_KEY = 'daje-klassennamen-v1';
const klNames = () => (read(KL_NAMES_KEY, []) || []).filter(x => typeof x === 'string' && x).slice(0, 3);
const klWithClass = (cls, title) => (!cls || title.toLocaleLowerCase().startsWith(cls.toLocaleLowerCase() + ' ·') ? title : cls + ' · ' + title);

/* ---------- Lehrkraft: Klassenlink aus der Unterrichtsmappe ---------- */
let klOverride = null; // { ids, title }: Klassenlink für eine feste Auswahl (z. B. CILS-Prüfung), Mappe bleibt unberührt
function klKeysFromSheet() {
  return (klOverride ? klOverride.ids : wsAll())
    .map(id => findTask(id))
    .filter(Boolean)
    .map(x => (x.kind === 'grammar' ? 'g:' : 'l:') + x.id)
    .slice(0, 40);
}
function klOwnPackages(keys) {
  return keys.map(k => editorState.items.find(i => edId(i) === k.slice(2))?.payload).filter(Boolean).concat(
    keys.map(k => sharedPackages().find(p => p.id === k.slice(2))).filter(Boolean)
  );
}
function klDialog() {
  let d = $('kl-dialog');
  if (!d) {
    d = document.createElement('dialog');
    d.id = 'kl-dialog';
    d.className = 'kl-dialog';
    d.setAttribute('aria-labelledby', 'kl-title');
    document.body.append(d);
  }
  return d;
}
function klLinkDialog(ids, title0) {
  klOverride = Array.isArray(ids) ? { ids, title: title0 } : null;
  const keys = klKeysFromSheet();
  if (!keys.length && !(typeof ACC !== 'undefined' && ACC.user && !accIsTeacher())) {
    // Keine Sackgasse: leere Mappe gleich öffnen, dort „Übungen schnell zusammenstellen“
    toast('Die Mappe ist noch leer.');
    if (typeof wsComposer !== 'function') return;
    // Build 9 (N11): nach „In die Mappe übernehmen“ direkt weiter zum Klassenlink
    if (typeof wsQuickFlow !== 'undefined') wsQuickFlow = true;
    return wsComposer();
  }
  const d = klDialog();
  const langs = [...new Set(keys.map(k => findTask(k.slice(2))?.language).filter(Boolean))];
  const title = klOverride?.title || wsDraft.title || 'Aufgaben für die Stunde';
  const head = `<div class="dialog-head"><h2 id="kl-title">Mit Klasse teilen</h2><button class="button secondary" data-close="kl-dialog">Schließen</button></div>
    <p><b>${esc(title)}</b> · ${plural(keys.length, 'Übung', 'Übungen')} · ${langs.map(l => esc(portalLang(l))).join(', ')}${langs.length > 1 ? ' <span class="kl-warn">(mehrere Sprachen)</span>' : ''}</p>${klTeilenHinweise(keys)}`;
  // Link ohne Anmeldung (ohne Namen und Übersicht): auch als Ausweg, solange die Freischaltung fehlt
  const noAccount = () => {
    const url = hwURL({ title, items: keys });
    const own = klOwnPackages(keys).length;
    return `<h3>Ohne Anmeldung</h3><p class="muted small">Link ohne Namen und ohne Übersicht: Lernende sehen ihre Korrektur nur auf dem eigenen Gerät, die Ergebnisse kommen nicht zu dir zurück.${own ? ' Eigene Übungen sind darin nicht enthalten.' : ''}</p>
      ${url.length <= 1800 ? `<div class="qr-card hw-qr">${qrSVG(url, 'QR-Code zu den Aufgaben')}</div>` : '<p class="hw-long">Der Link ist für einen QR-Code zu lang. Melde dich an (kurzer QR-Code) oder teile den Link per AirDrop, E-Mail oder Lernplattform.</p>'}
      <div class="hw-actions">${url.length <= 1800 ? `<button class="button primary" data-hw-beamer="${esc(url)}" data-title="${esc(title)}">Groß zeigen (Beamer)</button>` : ''}<button class="button secondary" data-qr-copy="${esc(url)}">Link kopieren</button></div>`;
  };
  if (typeof ACC !== 'undefined' && ACC.user && sb && !accIsTeacher()) {
    d.innerHTML =
      head +
      `<div class="kl-login"><b>Klassensitzungen sind für freigeschaltete Lehrkräfte.</b> ${ACC.teacher === 'pending' ? 'Dein Antrag liegt vor. Die Redaktion prüft jeden Antrag von Hand; eine feste Frist und eine E-Mail dazu gibt es nicht. Sobald du freigeschaltet bist, steht hier „Sitzung starten“. Bis dahin geht der Link ohne Anmeldung (unten).' : 'Damit Schülerinnen und Schüler keine Sitzungen anlegen, schaltet die Redaktion Lehrkräfte einmalig frei.'}</div>
      ${ACC.teacher === 'pending' ? '' : '<label class="field">Schule (hilft bei der Freischaltung)<input id="kl-school" maxlength="120" autocomplete="organization"></label><div class="kl-actions"><button class="button primary" data-kl="request">Als Lehrkraft freischalten lassen</button></div>'}<p class="small" id="kl-msg" role="status"></p>` +
      noAccount() +
      '<p class="small muted kl-schule-hint">Vorher klären, ob deine Schule daje für Klassensitzungen freigibt: <button type="button" class="quiet kl-schule-link" data-kl-schule>Für Schulleitung und Datenschutz</button></p>';
  } else if (typeof ACC !== 'undefined' && ACC.user && sb) {
    d.innerHTML =
      head +
      `<p class="muted small">Lernende öffnen den Link oder scannen den QR-Code am iPad, tragen ihren Namen ein und arbeiten die Aufgaben ab. Du siehst in der Übersicht, wer wie weit ist. Die Sitzung läuft 30 Tage; danach ist die Löschung mit allen Antworten vorgesehen (Löschlauf eingerichtet, Prüfung offen).</p>
      <div class="kl-class"><label class="field">Klasse <small class="muted">(freiwillig, steht vorn im Titel)</small><input id="kl-class" maxlength="12" autocomplete="off" placeholder="z. B. 8b" value=""></label>${klNames().length ? `<div class="chip-row" role="group" aria-label="Zuletzt benutzte Klassen">${klNames().map(c => `<button type="button" class="chip" data-kl-class="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}</div>
      <div class="kl-actions"><button class="button primary large" data-kl="create">Sitzung starten</button></div><p class="small" id="kl-msg" role="status"></p>
      <p class="small muted kl-schule-hint">Kläre vorher, ob deine Schule daje für Klassensitzungen freigegeben hat. <button type="button" class="quiet kl-schule-link" data-kl-schule>Für Schulleitung und Datenschutz</button></p>`;
  } else {
    d.innerHTML =
      head +
      `<div class="kl-login"><b>Mit Anmeldung:</b> kurzer QR-Code (auch mit vielen und eigenen Übungen), Namenseingabe und Übersicht, wer wie weit ist. <button class="button primary" data-acc-open>Anmelden</button><details class="kl-mehr"><summary>Mehr dazu</summary><span class="kl-login-wait">Nicht sofort: Klassensitzungen schaltet die Redaktion nach der Registrierung von Hand frei, ohne feste Frist. Für heute nimm den Link ohne Anmeldung unten.</span></details></div>` +
      noAccount() +
      '<p class="small muted kl-schule-hint">Vorher klären, ob deine Schule daje für Klassensitzungen freigibt: <button type="button" class="quiet kl-schule-link" data-kl-schule>Für Schulleitung und Datenschutz</button></p>';
  }
  if (!d.open) d.showModal();
}
document.addEventListener('click', e => {
  const c = e.target.closest?.('[data-kl-class]');
  if (!c || !$('kl-class')) return;
  $('kl-class').value = c.dataset.klClass;
  document.querySelectorAll('[data-kl-class]').forEach(x => x.setAttribute('aria-pressed', String(x === c)));
});
async function klCreate() {
  const keys = klKeysFromSheet();
  const msg = $('kl-msg');
  const cls = ($('kl-class')?.value || '').trim().replace(/\s*·\s*$/, '').slice(0, 12);
  const title = klWithClass(cls, klOverride?.title || wsDraft.title || 'Aufgaben für die Stunde');
  msg.textContent = 'Sitzung wird angelegt …';
  const langs = [...new Set(keys.map(k => findTask(k.slice(2))?.language).filter(Boolean))];
  const { data, error } = await sb
    .from('daje_lessons')
    .insert({ title, language: langs.length === 1 ? langs[0] : null, items: keys, packages: klOwnPackages(keys) })
    .select('code')
    .single();
  if (error) return (msg.textContent = 'Nicht angelegt: ' + (/Failed to fetch/i.test(error.message) ? 'keine Verbindung.' : error.message));
  if (cls) save(KL_NAMES_KEY, [cls, ...klNames().filter(c => c !== cls)].slice(0, 3));
  // Build 10 (L1): Wurde die Mappe (ganz oder teilweise) verwendet, wird sie gesichert und als „verwendet“ markiert.
  // Build 14 (U14-20): Nur wenn die ganze Mappe in der Sitzung steckt, heißt sie „verwendet“ (ein einzelnes Blatt nicht).
  // Ausbau 3: Code der Sitzung merken, damit das Arbeitsblatt dieser Mappe den QR-Code der Sitzung tragen kann.
  if (typeof wsArchive === 'function' && keys.length && keys.every(k => wsAll().includes(k.slice(2)))) {
    const whole = wsAll().filter(id => findTask(id)).every(id => keys.some(k => k.slice(2) === id));
    if (whole) wsDraft.used = { title, at: new Date().toISOString(), code: data.code };
    else wsDraft.usedSheets = [...(wsDraft.usedSheets || []).filter(u => u.code !== data.code), { title, code: data.code, ids: keys.map(k => k.slice(2)), at: new Date().toISOString() }].slice(-6);
    wsArchive('sitzung');
    wsSave();
  }
  // Direkt in die Übersicht; dort stehen QR-Code und Link für die Klasse
  $('kl-dialog')?.close();
  $('ws-dialog')?.close();
  klTeach = data.code;
  nav('sitzung');
}
const klLink = code => dajeLinkBase().href + '?k=' + code;
function klShowCode(code, title, n) {
  const d = klDialog();
  const url = klLink(code);
  d.innerHTML = `<div class="dialog-head"><h2 id="kl-title">Mit Klasse teilen</h2><button class="button secondary" data-close="kl-dialog">Schließen</button></div>
    <p><b>${esc(title)}</b> · ${plural(n, 'Aufgabe', 'Aufgaben')} · Code <b class="kl-code">${esc(code)}</b></p>
    <div class="qr-card hw-qr">${qrSVG(url, 'QR-Code zur Klassensitzung')}</div>
    <div class="hw-actions"><button class="button primary" data-kl-beamer="${esc(code)}" data-title="${esc(title)}">Groß zeigen (Beamer)</button><button class="button secondary" data-qr-copy="${esc(url)}">Link kopieren</button><button class="button secondary" data-kl-dash="${esc(code)}">Übersicht öffnen</button></div>`;
  if (!d.open) d.showModal();
}
function klBeamer(code, linkUrl, title) {
  const url = linkUrl || klLink(code);
  let d = $('hw-beamer');
  if (!d) {
    d = document.createElement('dialog');
    d.id = 'hw-beamer';
    d.className = 'hw-beamer';
    document.body.append(d);
  }
  const addr = linkUrl ? '' : ` · oder <b>${esc(dajeLinkBase().host + dajeLinkBase().pathname)}?k=${esc(code)}</b>`;
  d.innerHTML = `<div class="hw-beamer-in"><h2>${esc(title || (klDashData?.l?.code === code && klDashData.l.title) || 'Aufgaben')}</h2><p>QR-Code mit dem iPad scannen${addr}</p><div class="hw-beamer-qr">${qrSVG(url, linkUrl ? 'QR-Code zu den Aufgaben' : 'QR-Code zur Klassensitzung')}</div><button class="button secondary" data-close="hw-beamer">Schließen</button></div>`;
  document.querySelectorAll('dialog[open]').forEach(x => x !== d && x.close());
  d.showModal();
}

/* ---------- Lehrkraft: Übersicht ---------- */
let klTimer = null;
async function klSessionsPage() {
  $('breadcrumb').textContent = 'Klassensitzungen';
  if (!sb || !ACC.user) {
    $('main').innerHTML = `<div class="page"><header class="page-head"><div class="eyebrow">Klassensitzungen</div><h1>Wer arbeitet woran?</h1><p>Mit einem daje-Konto startest du aus der Unterrichtsmappe Klassensitzungen und siehst hier den Stand deiner Klasse.</p></header>
      <section class="kl-so glass"><ol>
        <li><b>Mappe füllen</b><span>Übungen in die Unterrichtsmappe legen</span></li>
        <li><b>QR-Code zeigen</b><span>Lernende scannen und tragen ihren Namen ein</span></li>
        <li><b>Stand sehen</b><span>Wer wie weit ist und was schwerfällt</span></li>
      </ol><div class="kl-so-los"><button class="button primary" data-acc-open>Anmelden</button><p class="small muted">Neue Konten schaltet die Redaktion von Hand frei. Der Klassenlink aus der Mappe geht auch ohne Konto.</p></div></section></div>`;
    return;
  }
  $('main').innerHTML = '<div class="page"><p class="muted">Wird geladen …</p></div>';
  const { data, error } = await sb.from('daje_lessons').select('id, code, title, language, items, created_at, expires_at, closed, daje_participants(count)').order('created_at', { ascending: false }).limit(50);
  if (view !== 'klassen') return;
  if (error) {
    $('main').innerHTML = '<div class="page"><p>Gerade keine Verbindung zum Konto.</p></div>';
    return;
  }
  const now = Date.now();
  $('main').innerHTML = `<div class="page kl-page"><header class="page-head"><div class="eyebrow">Klassensitzungen</div><h1>Deine Sitzungen.</h1><p>Neue Sitzung: Übungen in die Unterrichtsmappe legen, dann „Mit Klasse teilen“.</p><p><button type="button" class="quiet kl-schule-link" data-kl-schule>Für Schulleitung und Datenschutz</button></p></header>
    <div class="kl-list">${
      data
        .map(l => {
          const n = l.daje_participants?.[0]?.count || 0;
          const off = l.closed || new Date(l.expires_at).getTime() < now;
          return `<article class="kl-row glass${off ? ' is-off' : ''}"><div><b>${esc(l.title || 'Sitzung')}</b><small>${new Date(l.created_at).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' })} · ${plural(l.items.length, 'Aufgabe', 'Aufgaben')} · ${plural(n, 'Person', 'Personen')}${off ? ' · <span>beendet</span>' : ''}</small><small class="kl-expiry">${klExpiry(l, off)}</small></div><div class="kl-row-act"><button class="button primary" data-kl-dash="${esc(l.code)}">Übersicht</button>${off ? '' : `<button class="button secondary" data-kl-show="${esc(l.code)}" data-n="${l.items.length}" data-title="${esc(l.title)}">QR-Code</button>`}</div></article>`;
        })
        .join('') || '<p class="muted">Noch keine Sitzungen.</p>'
    }</div></div>`;
}
const KL_VIEW_KEY = 'daje-klasse-ansicht-v1';
const klView = () => ({ mode: 'kacheln', sort: 'name', beamerNames: false, ...read(KL_VIEW_KEY, {}) });
let klDashData = null;
// Symbol vor dem Text einer Schaltfläche (Linien-Symbole aus shell.js)
const klIco = name => icon(name).replace('class="ico"', 'class="ico ico-inl"');
const klBeam = () => document.documentElement.classList.contains('is-beamer');
const KL_STUFE = { leicht: 1, mittel: 2, schwer: 3 };
/* U14-11: Eine Sitzung für alle Stufen erkennt man am Titel „… · alle Stufen“ (aus der Mappe „Eine Sitzung, alle Stufen“).
   Keine neue Spalte nötig; gemischte Übungen ohne diesen Zusatz bleiben eine gewöhnliche Sitzung für alle. */
const klAlleStufen = title => /·\s*alle Stufen\s*$/i.test(String(title || ''));
/* Build 15 (Kern und Stufen): Liegt in einer „alle Stufen“-Sitzung der ganze Kern eines Themas (grKern in grammatik.js),
   ist er Pflicht für alle – unabhängig von der Schwierigkeit der einzelnen Übung. Weitere Übungen desselben Themas sind
   „Mehr Übung“ je Stufe und freiwillig. Ohne vollständigen Kern bleibt die Aufteilung nach Stufe wie bisher.
   Lehrkraft und Lernende rechnen das gleich aus den Inhalten aus (keine neue Spalte). */
function klKernTeile(items, title) {
  const kern = new Set(), mehr = new Set();
  if (!klAlleStufen(title) || typeof grKern !== 'function' || typeof grTopics !== 'function') return { kern, mehr };
  const ids = (items || []).map(k => String(k).slice(2));
  const tids = new Set(ids.map(id => findTask(id)).filter(x => x?.kind === 'grammar').map(x => x.grammar.topic));
  if (!tids.size) return { kern, mehr };
  const all = grTopics();
  for (const tid of tids) {
    const t = all.find(z => z.id === tid);
    if (!t) continue;
    const k = grKern(t).map(x => x.id);
    if (k.length < 2 || !k.every(id => ids.includes(id))) continue;
    k.forEach(id => kern.add(id));
    ids.forEach(id => !k.includes(id) && findTask(id)?.grammar?.topic === tid && mehr.add(id));
  }
  return { kern, mehr };
}
/* Build 14 (U14-12): Zusatzübungen einer Sitzung. Ohne Änderung der Datenbank nur auf dem Gerät der Lehrkraft gemerkt
   (daje-klasse-zusatz-v1: { code: [ids] }); Lernende erfahren es über die Nachricht an alle. */
const KL_ZUSATZ = 'daje-klasse-zusatz-v1';
const klZusatz = code => {
  const v = (read(KL_ZUSATZ, {}) || {})[code];
  return Array.isArray(v) ? v : [];
};
/* Build 14 (U14-14): Timer am Beamer – „noch 4 Min.“, in der letzten Minute Sekunden, danach 15 s „Zeit ist um“. */
const klTimerText = left => (left <= 0 ? 'Zeit ist um' : left <= 60 ? `noch ${left} s` : `noch ${Math.ceil(left / 60)} Min.`);
setInterval(() => {
  document.querySelectorAll('.kl-live [data-kl-end]').forEach(el => {
    const left = Math.round((new Date(el.dataset.klEnd).getTime() - Date.now()) / 1000);
    const sp = el.querySelector('span');
    if (sp && sp.textContent !== klTimerText(left)) sp.textContent = klTimerText(left);
    el.classList.toggle('is-low', left <= 60 && left > 0);
    el.classList.toggle('is-over', left <= 0);
    el.hidden = left < -15;
  });
}, 1000);

/* Fehleranalyse je Lücke (bzw. Paar, Satz, Feld): Lernende senden je Frage `u` ({Lücke: 1 | falsche Eingabe});
   ältere Ergebnisse haben nur die Rohantwort `a` (JSON), daraus wird dieselbe Auswertung berechnet. Nie Roh-JSON zeigen. */
const KL_GAP = /\[\[([a-z0-9-]+)\]\]/g;
function klUnitsOf(q, v) {
  if (!q || !v || typeof v !== 'object') return null;
  let units = null, given = {};
  if (v.u && typeof v.u === 'object' && !Array.isArray(v.u)) {
    units = {};
    Object.entries(v.u).forEach(([id, x]) => {
      units[id] = x === 1 || x === true;
      given[id] = typeof x === 'string' ? x : '';
    });
  } else if (typeof v.a === 'string' && /^\s*\{/.test(v.a)) {
    try {
      const j = JSON.parse(v.a);
      if (j && typeof j === 'object' && !Array.isArray(j)) (given = j), (units = TheisContent.scoreAnswer(q, v.a).units);
    } catch {}
  }
  if (!units || !Object.keys(units).length) return null;
  return Object.keys(units).map(id => ({ id, ok: !!units[id], ans: String(given[id] ?? '').trim() }));
}
function klUnitInfo(q, id) {
  const cut = (s, n = 90) => (s.length > n ? s.slice(0, n - 1).trim() + ' …' : s);
  if (['gap_fill', 'note_fill', 'gap_choice'].includes(q.type)) {
    const i = q.gaps.findIndex(g => g.id === id);
    if (i < 0) return null;
    const g = q.gaps[i];
    const mark = '[[' + id + ']]';
    const line = String(q.text).split('\n').find(s => s.includes(mark)) || '';
    // lange Zeile: nur den Satz mit der Lücke
    const sent = (line.match(/[^.!?]+[.!?]*/g) || [line]).find(s => s.includes(mark)) || line;
    return { no: i + 1, kind: 'Lücke', ctx: cut(sent.replace(mark, '___').replace(KL_GAP, '…').trim()), sol: q.type === 'gap_choice' ? g.answer : g.acceptedAnswers[0], show: a => a };
  }
  if (q.type === 'error_correction') {
    const i = q.errors.findIndex(g => g.id === id);
    return i < 0 ? null : { no: i + 1, kind: 'Fehler', ctx: q.errors[i].wrong, sol: q.errors[i].acceptedAnswers[0], show: a => a };
  }
  if (q.type === 'table_fill') {
    const cells = q.rows.flat().filter(c => typeof c === 'object');
    const i = cells.findIndex(c => c.id === id);
    const row = q.rows.find(r => r.some(c => typeof c === 'object' && c.id === id)) || [];
    return i < 0 ? null : { no: i + 1, kind: 'Feld', ctx: cut(row.map(c => (typeof c === 'string' ? c : c.id === id ? '___' : '…')).join(' · ')), sol: cells[i].acceptedAnswers[0], show: a => a };
  }
  if (q.type === 'matching') {
    const i = q.pairs.findIndex(p => p.id === id);
    const textOf = v => q.pairs.find(z => z.id === v)?.right ?? (/^x(\d+)$/.test(v) && q.distractors ? q.distractors[Number(v.slice(1))] : '') ?? '';
    return i < 0 ? null : { no: i + 1, kind: 'Paar', ctx: cut(q.pairs[i].left), sol: q.pairs[i].right, show: textOf };
  }
  if (q.type === 'categorize' || q.type === 'speaker_match') {
    const i = q.items.findIndex(it => it.id === id);
    const lab = c => q.categories.find(z => z.id === c)?.label || '';
    return i < 0 ? null : { no: i + 1, kind: 'Zuordnung', ctx: cut(q.items[i].text), sol: lab(q.items[i].category), show: lab };
  }
  if (q.type === 'sentence_completion') {
    const i = q.items.findIndex(it => it.id === id);
    return i < 0 ? null : { no: i + 1, kind: 'Satz', ctx: cut(q.items[i].start.replace(/\*\*/g, '') + ' …'), sol: q.items[i].acceptedAnswers[0], show: a => a };
  }
  // Build 12 (S12-03): Ordnen zählt je Teil an der richtigen Stelle; Antwort = gewählter Platz
  if (q.type === 'ordering') {
    const i = q.items.findIndex(it => it.id === id);
    return i < 0 ? null : { no: i + 1, kind: 'Teil', ctx: cut(q.items[i].text), sol: 'Platz ' + (i + 1), show: a => (/^\d+$/.test(String(a)) ? 'Platz ' + a : '') };
  }
  return null;
}
// Antwort einer Frage ohne Teile lesbar machen (Auswahl → Text der Möglichkeit); JSON und Leeres nie zeigen.
function klAnswerText(q, a) {
  a = String(a ?? '').trim();
  if (!a || /^[{[]/.test(a)) return '';
  const opt = id => q.options?.find(o => o.id === id)?.text || '';
  if (q.type === 'single_choice') return opt(a);
  if (q.type === 'multiple_choice' || q.type === 'word_select') return a.split(',').map(opt).filter(Boolean).join(', ');
  if (q.type === 'true_false') return a === 'true' ? 'Richtig' : a === 'false' ? 'Falsch' : '';
  if (q.type === 'true_false_ng') return { true: 'Richtig', false: 'Falsch', not_given: 'Nicht im Text' }[a] || '';
  if (q.type === 'ordering') return '';
  return a.length > 60 ? a.slice(0, 59) + '…' : a;
}
/* Fehlerstellen einer Sitzung: je Teil (Lücke …) bzw. je Frage ohne Teile; schwierig ab 2 Antworten und < 60 % richtig. */
function klHardSpots(tasks, results) {
  const spots = {};
  tasks.forEach(t => {
    if (!t.x) return;
    (results[t.id] || []).forEach(r =>
      Object.entries(r.answers || {}).forEach(([qid, v]) => {
        const q = t.x.questions.find(z => z.id === qid);
        if (!q || !v || typeof v !== 'object') return;
        const units = klUnitsOf(q, v);
        const add = (key, info, ok, ans) => {
          const o = (spots[key] ||= { key, t, q, info, n: 0, ok: 0, wrong: {} });
          o.n++;
          if (ok) o.ok++;
          else if (ans) o.wrong[ans] = (o.wrong[ans] || 0) + 1;
        };
        if (units) {
          units.forEach(u => {
            const info = klUnitInfo(q, u.id);
            if (info) add(t.id + '|' + qid + '|' + u.id, info, u.ok, u.ok ? '' : info.show(u.ans));
          });
        } else if (TheisContent.scoreAnswer(q, '').max === 1 && !Object.keys(TheisContent.scoreAnswer(q, '').units).length) {
          add(t.id + '|' + qid, null, !!v.ok, v.ok ? '' : klAnswerText(q, v.a));
        }
        // Fragen mit Teilen, aber ohne lesbare Teildaten (abgeschnittene Altdaten): weglassen statt „0 %“
      })
    );
  });
  return Object.values(spots)
    .filter(o => o.n >= 2 && o.ok / o.n < 0.6)
    .sort((a, b) => a.ok / a.n - b.ok / b.n || b.n - b.ok - (a.n - a.ok));
}
/* Build 14 (U14-06): Am Beamer ist die Lösung zunächst verdeckt (erst überlegen und zu zweit besprechen, dann aufdecken).
   Aufgedeckte Stellen bleiben beim Auffrischen aufgedeckt (nur dieses Gerät, nur diese Seite). */
const klRevealed = new Set();
function klHardHTML(o) {
  const lang = esc(o.t.x.language);
  const cover = klBeam() && !klRevealed.has(o.key);
  const qi = o.t.x.questions.indexOf(o.q);
  const multi = o.t.x.questions.length > 1;
  const where = o.info ? `<span>${o.info.kind} ${o.info.no}</span>${multi ? ` <span class="muted">(Aufgabe ${qi + 1})</span>` : ''}` : `<span>Aufgabe ${qi + 1}</span>`;
  const ctx = o.info ? o.info.ctx : String(plainRich(o.q.prompt)).slice(0, 90);
  const sol = o.info ? o.info.sol : typeof solutionText === 'function' ? solutionText(o.q) : '';
  const wrong = Object.entries(o.wrong)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([a, n]) => `<q lang="${lang}">${esc(a)}</q>${n > 1 ? ' ×' + n : ''}`)
    .join(', ');
  const empty = o.n - o.ok - Object.values(o.wrong).reduce((s, n) => s + n, 0);
  return `<li><p class="kl-hard-where">${where}</p>
    <p class="kl-hard-ctx"><span lang="${lang}">${esc(ctx)}</span>${sol ? (cover ? ` <button type="button" class="kl-sol-cover" data-kl-reveal="${esc(o.key)}">Lösung zeigen</button>` : ` <span class="kl-hard-sol">→ <b lang="${lang}">${esc(sol)}</b></span>`) : ''}</p>
    <p class="kl-hard-n"><span class="kl-hard-bad">${o.n - o.ok} von ${o.n} falsch</span>${wrong ? ` · <span>häufig:</span> ${wrong}` : ''}${empty > 0 ? ` · <span>${empty} ohne Antwort</span>` : ''}</p></li>`;
}
// Gruppiert je Übung (schwierigste zuerst), je Übung höchstens drei Stellen
function klHardGroups(hard) {
  const by = new Map();
  hard.forEach(o => (by.get(o.t) || by.set(o.t, []).get(o.t)).push(o));
  return [...by.entries()]
    .slice(0, 5)
    .map(([t, list]) => `<li class="kl-hard-task"><h3>${esc(t.x?.title || t.id)}${t.x?.grammar ? ` <small>${esc(t.x.grammar.topicTitle)}</small>` : ''}</h3>${t.x ? `<button type="button" class="quiet kl-to-ex" data-kl-ex="${esc(t.id)}" data-kl-key="1">${klIco('beamer')}Lösungen am Beamer</button>` : ''}<ol>${list.slice(0, 3).map(klHardHTML).join('')}</ol>${list.length > 3 ? `<p class="muted small">und ${list.length - 3} weitere Stellen</p>` : ''}</li>`)
    .join('');
}
/* Übersicht neu zeichnen, ohne den Faden zu verlieren: Nur geänderte Bereiche (data-kl-part) ersetzen;
   aufgeklappte Kästen, Scrollposition und Tastaturfokus bleiben. */
function klSel(el) {
  if (!el || el === document.body) return null;
  const attrs = [...el.attributes].filter(a => a.name.startsWith('data-') || a.name === 'id');
  return attrs.length ? el.tagName.toLowerCase() + attrs.map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join('') : null;
}
function klApply(html) {
  const main = $('main');
  const cur = main.querySelector(':scope > .kl-live');
  const tpl = document.createElement('template');
  tpl.innerHTML = html.trim();
  const next = tpl.content.firstElementChild;
  const parts = el => [...el.children].map(c => c.dataset.klPart || '').join(',');
  const y = scrollY;
  if (!cur || cur.dataset.code !== next.dataset.code || parts(cur) !== parts(next)) {
    const same = cur && cur.dataset.code === next.dataset.code;
    const open = same ? [...cur.querySelectorAll('details[data-kl-keep]')].filter(d => d.open).map(d => d.dataset.klKeep) : [];
    main.replaceChildren(next);
    open.forEach(k => next.querySelector(`details[data-kl-keep="${k}"]`)?.setAttribute('open', ''));
    if (same) scrollTo(0, y);
    return;
  }
  const act = document.activeElement;
  const actSel = act && cur.contains(act) ? klSel(act) : null;
  const sig = el => el.outerHTML.replace(/ open=""/g, '');
  cur.className = next.className;
  const olds = [...cur.children], news = [...next.children];
  news.forEach((n, i) => {
    const o = olds[i];
    if (sig(o) === sig(n)) return;
    // Aufgeklappt bleibt aufgeklappt (eigener Zustand der Lehrkraft)
    o.querySelectorAll('details[data-kl-keep]').forEach(d => n.querySelector(`details[data-kl-keep="${d.dataset.klKeep}"]`)?.toggleAttribute('open', d.open));
    if (o.matches('details[data-kl-keep]') && n.matches('details')) n.toggleAttribute('open', o.open);
    o.replaceWith(n);
  });
  if (actSel && !cur.contains(document.activeElement)) cur.querySelector(actSel)?.focus({ preventScroll: true });
  if (Math.abs(scrollY - y) > 1) scrollTo(0, y);
}
/* ---------- Einzelansicht einer Person (Build 9, N8: Elternsprechtag) ----------
   Zeigt nur diese Person: je Übung Stand, richtig von gesamt und ihre falschen Stellen mit Lösung. Keine anderen Namen,
   keine Klassenwerte, keine Rangfolge; „Drucken“ druckt genau diese Ansicht. Kein Export der Klassenliste. */
let klSolo = null; // { code, id }
function klSoloHTML(l, p, tasks, res) {
  const done = tasks.filter(t => res(p, t)?.done).length;
  const items = tasks
    .map((t, i) => {
      const r = res(p, t);
      const lang = esc(t.x?.language || 'it');
      const state = !r ? '<span>noch nicht bearbeitet</span>' : !r.done ? '<span>begonnen</span>' : !r.total ? '<span>abgegeben</span> · <span>Selbstkontrolle</span>' : `<span>erledigt</span> · <span>${r.correct} von ${r.total} richtig</span>`;
      const wrong = [];
      if (r && r.done && t.x)
        Object.entries(r.answers || {}).forEach(([qid, v]) => {
          const q = t.x.questions.find(z => z.id === qid);
          if (!q || !v || typeof v !== 'object') return;
          const qi = t.x.questions.indexOf(q);
          const units = klUnitsOf(q, v);
          if (units)
            units.forEach(u => {
              const info = !u.ok && klUnitInfo(q, u.id);
              if (!info) return;
              const a = info.show(u.ans);
              wrong.push(`<li><p class="kl-hard-where"><span>${info.kind} ${info.no}</span>${t.x.questions.length > 1 ? ` <span class="muted">(Aufgabe ${qi + 1})</span>` : ''}</p><p class="kl-hard-ctx"><span lang="${lang}">${esc(info.ctx)}</span> <span class="kl-hard-sol">→ <b lang="${lang}">${esc(info.sol)}</b></span></p>${a ? `<p class="kl-solo-ans"><span>Antwort:</span> <q lang="${lang}">${esc(a)}</q></p>` : '<p class="kl-solo-ans"><span>ohne Antwort</span></p>'}</li>`);
            });
          else if (!v.ok && TheisContent.scoreAnswer(q, '').max === 1) {
            const a = klAnswerText(q, v.a);
            const sol = typeof solutionText === 'function' ? solutionText(q) : '';
            wrong.push(`<li><p class="kl-hard-where"><span>Aufgabe ${qi + 1}</span></p><p class="kl-hard-ctx"><span lang="${lang}">${esc(String(plainRich(q.prompt)).slice(0, 90))}</span>${sol ? ` <span class="kl-hard-sol">→ <b lang="${lang}">${esc(sol)}</b></span>` : ''}</p>${a ? `<p class="kl-solo-ans"><span>Antwort:</span> <q lang="${lang}">${esc(a)}</q></p>` : ''}</li>`);
          }
        });
      return `<li class="kl-solo-task"><h3><span class="kl-solo-no">${i + 1}</span>${esc(t.x?.title || t.id)}${t.x?.grammar ? ` <small>${esc(t.x.grammar.topicTitle)}</small>` : ''}</h3><p class="kl-solo-state">${state}</p>${wrong.length ? `<ul class="kl-solo-wrong">${wrong.slice(0, 12).join('')}</ul>${wrong.length > 12 ? `<p class="muted small">und ${wrong.length - 12} weitere Stellen</p>` : ''}` : r && r.done ? '<p class="muted small">Keine falschen Stellen.</p>' : ''}</li>`;
    })
    .join('');
  const date = new Date(l.created_at || Date.now()).toLocaleDateString('de-DE', { dateStyle: 'medium' });
  return `<div class="page kl-page kl-live kl-solo" data-code="${esc(l.code)}">
    <button class="quiet back-link" data-kl-solo-off>Zurück zur ganzen Klasse</button>
    <header class="kl-head"><div><div class="eyebrow"><span>Einzelansicht</span> · ${esc(l.title || 'Sitzung')} · ${esc(date)}</div><h1>${esc(p.name)}</h1><p class="kl-summary"><span>${done} von ${tasks.length} Übungen erledigt</span></p></div></header>
    <p class="muted small kl-solo-note">Nur diese Person: keine anderen Namen, keine Werte der Klasse, kein Vergleich. Gut für Elterngespräche.</p>
    ${l.expires_at ? `<p class="kl-solo-expiry"><b>Löschung am ${klDay(l.expires_at)} vorgesehen.</b> <span>Vorher drucken, wenn du es für ein Gespräch brauchst.</span></p>` : ''}
    <div class="kl-row-act kl-solo-act"><button class="button primary" data-kl-solo-print>Drucken</button><button class="button secondary" data-kl-solo-off>Zurück zur ganzen Klasse</button></div>
    <ol class="kl-solo-tasks">${items}</ol>
    <p class="muted small">Beobachtete Antworten dieser Sitzung, keine Note und keine Leistungsdiagnose.</p>
  </div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-kl-solo-off],[data-kl-solo-print]');
  if (!b) return;
  if (b.hasAttribute('data-kl-solo-print')) return klSoloDruck();
  klSolo = null;
  klDashPage();
});
async function klDashPage() {
  clearTimeout(klTimer);
  const code = klTeach;
  $('breadcrumb').textContent = 'Klassensitzung · Unterricht';
  if (!sb || !ACC.user) return klSessionsPage();
  const { data: l, error } = await sb.from('daje_lessons').select('id, code, title, items, packages, created_at, expires_at, closed, locked, message, timer_end, hide_names').eq('code', code).maybeSingle();
  if (view !== 'sitzung' || klTeach !== code) return;
  if (error || !l) {
    $('main').innerHTML = '<div class="page"><p>Sitzung nicht gefunden.</p><button class="button secondary" data-nav="klassen">Alle Sitzungen</button></div>';
    return;
  }
  klStorePackages(l.packages);
  const { data: ps } = await sb.from('daje_participants').select('id, name, joined_at, last_seen, blocked, block_reason, hand_at, daje_results(task_id, correct, total, done, answers, attempts, updated_at)').eq('lesson_id', l.id).order('name');
  if (view !== 'sitzung' || klTeach !== code) return;
  klDashData = { l, ps: ps || [] };
  const opt = klView();
  const beam = klBeam();
  const narrow = !beam && innerWidth < 600;
  const tasks = l.items.map(k => ({ key: k, id: k.slice(2), x: findTask(k.slice(2)) }));
  // Build 43 (L41-18): nach dem Ende keine Meldungen (✋) und kein „gerade aktiv“ mehr – es passiert nichts mehr
  const beendet = l.closed || new Date(l.expires_at).getTime() < Date.now();
  const people = (ps || []).map(p => (beendet ? { ...p, hand_at: null } : p));
  // Feste Nummer je Person nach Beitritt (für „Person 3“, unabhängig von der Sortierung)
  const joinNo = new Map(people.slice().sort((a, b) => new Date(a.joined_at) - new Date(b.joined_at) || String(a.id).localeCompare(String(b.id))).map((p, i) => [p.id, i + 1]));
  const res = (p, t) => (p.daje_results || []).find(z => z.task_id === t.id);
  // Build 14: Zusatzübungen (U14-12, nur auf diesem Gerät gemerkt) zählen nicht zu „fertig“; Stufen in einer Sitzung (U14-11):
  // Die Stufe einer Person ergibt sich aus den Übungen, die sie bearbeitet (Lernende wählen sie in ihrer Liste).
  const zus = new Set(klZusatz(l.code));
  // Build 15: Kern für alle, „Mehr Übung“ je Stufe freiwillig (klKernTeile)
  const kt = klKernTeile(l.items, l.title);
  tasks.forEach(t => {
    t.zusatz = zus.has(t.id);
    t.mehr = !t.zusatz && kt.mehr.has(t.id);
    t.st = kt.kern.has(t.id) ? 0 : KL_STUFE[t.x?.grammar?.difficulty] || 0;
    t.auto = !t.x || t.x.questions.some(GRADED);
  });
  const multiSt = klAlleStufen(l.title) && new Set(tasks.filter(t => !t.zusatz && t.st).map(t => t.st)).size > 1;
  const stufeOf = p => {
    if (!multiSt) return 0;
    const c = {};
    (p.daje_results || []).forEach(r => {
      const t = tasks.find(z => z.id === r.task_id);
      if (t && t.st && !t.zusatz) c[t.st] = (c[t.st] || 0) + 1;
    });
    const best = Object.entries(c).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
    return best ? Number(best[0]) : 0;
  };
  const reqOf = p => {
    const st = stufeOf(p);
    return tasks.filter(t => !t.zusatz && !t.mehr && (!st || !t.st || t.st === st));
  };
  const doneOf = p => reqOf(p).filter(t => res(p, t)?.done).length;
  const pcOf = p => {
    const rs = tasks.map(t => res(p, t)).filter(r => r && r.done && r.total);
    return rs.length ? Math.round((100 * rs.reduce((s, r) => s + r.correct / r.total, 0)) / rs.length) : null;
  };
  const online = p => !beendet && Date.now() - new Date(p.last_seen).getTime() < 40000;
  // Am Beamer keine Rangfolge: Reihenfolge des Beitritts
  const sort = beam ? 'beitritt' : opt.sort;
  if (sort === 'fortschritt') people.sort((a, b) => doneOf(b) - doneOf(a) || (pcOf(b) ?? -1) - (pcOf(a) ?? -1));
  else if (sort === 'aktiv') people.sort((a, b) => new Date(b.last_seen) - new Date(a.last_seen));
  else if (sort === 'beitritt') people.sort((a, b) => joinNo.get(a.id) - joinNo.get(b.id));
  else people.sort((a, b) => a.name.localeCompare(b.name, 'de'));
  // Build 14 (U14-09): eine Regel – am Beamer nie Namen; Namen nur in der eigenen Ansicht der Lehrkraft
  // (hide_names älterer Sitzungen gilt weiter, bis „Namen wieder zeigen“).
  const hide = !!l.hide_names || beam;
  const nm = p => (hide ? 'Person ' + joinNo.get(p.id) : esc(p.name));
  const cell = (p, t) => {
    const r = res(p, t);
    if (!r) return '<td class="kl-c none">–</td>';
    if (!r.done) return '<td class="kl-c started" title="begonnen">…</td>';
    if (!r.total) return '<td class="kl-c self" title="abgegeben · Selbstkontrolle">✓</td>';
    const pc = Math.round((100 * r.correct) / r.total);
    return `<td class="kl-c ${pc >= 80 ? 'good' : pc >= 50 ? 'mid' : 'low'}" title="${r.attempts} Versuch(e)">${r.correct}/${r.total}</td>`;
  };
  const ago = t => {
    const m = Math.round((Date.now() - new Date(t).getTime()) / 60000);
    return m < 1 ? 'gerade eben' : m < 60 ? `vor ${m} Min.` : new Date(t).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' });
  };
  // Build 43 (L41-18): „seit 1 Min.“ statt „seit vor 1 Min.“
  const seit = t => {
    const s = ago(t);
    return /^gerade/.test(s) ? s : 'seit ' + s.replace(/^vor /, '');
  };
  // Je Aufgabe: erledigt und Durchschnitt (aus correct/total). Build 14 (U14-02): nur Ergebnisse mit total > 0;
  // offene Antworten und Sprachmittlung prüft daje nicht automatisch → „abgegeben · Selbstkontrolle“ statt „0 % richtig“.
  const results = {};
  const sum = tasks.map(t => {
    const rs = people.map(p => res(p, t)).filter(r => r && r.done);
    results[t.id] = rs;
    const rt = rs.filter(r => r.total > 0);
    const avg = rt.length ? Math.round((100 * rt.reduce((s, r) => s + r.correct / r.total, 0)) / rt.length) : null;
    return { t, done: rs.length, avg };
  });
  const sumText = (x, n) =>
    `<span>${x.done}${n ? ' von ' + n : ''} ${x.t.auto ? 'erledigt' : 'abgegeben'}</span>${x.t.auto ? (x.avg !== null ? ` · <span>${x.avg} % richtig</span>` : '') : ' · <span>Selbstkontrolle</span>'}`;
  const hard = klHardSpots(tasks, results);
  const off = l.closed || new Date(l.expires_at).getTime() < Date.now();
  const active = people.filter(p => !p.blocked);
  const hands = active.filter(p => p.hand_at).sort((a, b) => new Date(a.hand_at) - new Date(b.hand_at));
  const totalDone = active.reduce((s, p) => s + doneOf(p), 0);
  const totalReq = active.reduce((s, p) => s + reqOf(p).length, 0);
  const pcAll = totalReq ? Math.round((100 * totalDone) / totalReq) : 0;
  const finished = active.filter(p => reqOf(p).length && doneOf(p) >= reqOf(p).length).length;
  const timerLeft = l.timer_end ? Math.round((new Date(l.timer_end).getTime() - Date.now()) / 1000) : 0;
  const menu = p => (beam ? '' : `<details class="kl-pmenu"><summary aria-label="Aktionen für ${esc(p.name)}">⋯</summary><div class="kl-pmenu-in"><button data-kl-p="solo" data-id="${p.id}">Nur diese Person zeigen</button>${p.blocked ? `<button data-kl-p="unblock" data-id="${p.id}">Wieder zulassen</button>` : `<button data-kl-p="block" data-id="${p.id}">Sperren …</button>`}<button data-kl-p="rename" data-id="${p.id}" data-name="${esc(p.name)}">Umbenennen …</button>${p.hand_at ? `<button data-kl-p="hand" data-id="${p.id}">Meldung erledigt</button>` : ''}<button class="danger" data-kl-p="remove" data-id="${p.id}">Entfernen</button></div></details>`);
  const stepClass = r => (!r ? '' : !r.done ? 'started' : !r.total ? 'self' : r.correct / r.total >= 0.8 ? 'good' : r.correct / r.total >= 0.5 ? 'mid' : 'low');
  const stTag = p => (multiSt ? ` <small class="kl-stufe">${stufeOf(p) ? 'Stufe ' + stufeOf(p) : 'Stufe ?'}</small>` : '');
  const tile = p => {
    const d = doneOf(p), pc = pcOf(p), req = reqOf(p);
    const st = stufeOf(p);
    const shown = tasks.map((t, i) => [t, i]).filter(([t]) => t.zusatz || req.includes(t) || (t.mehr && (!st || t.st === st)));
    return `<article class="kl-tile${p.blocked ? ' is-blocked' : ''}${p.hand_at ? ' has-hand' : ''}"><header><span class="kl-dot${online(p) ? ' on' : ''}" title="${online(p) ? 'gerade aktiv' : 'zuletzt ' + ago(p.last_seen)}"></span><b>${nm(p)}</b>${stTag(p)}${p.hand_at ? '<span class="kl-handicon" title="meldet sich">✋</span>' : ''}${menu(p)}</header>
      ${p.blocked ? `<p class="kl-blocked">${beam ? 'Gesperrt' : `Gesperrt${p.block_reason ? ': ' + esc(p.block_reason) : ''}`}</p>` : `<ol class="kl-steps">${shown.map(([t, i]) => `<li class="${stepClass(res(p, t))}${t.zusatz || t.mehr ? ' is-zusatz' : ''}" title="${esc(t.x?.title || t.id)}${t.zusatz ? ' (Zusatz)' : t.mehr ? ' (Mehr Übung, freiwillig)' : ''}"><span>${t.zusatz || t.mehr ? '+' : ''}${i + 1}</span></li>`).join('')}</ol><small>${d} von ${req.length} erledigt${pc !== null && !beam ? ' · ' + pc + ' % richtig' : ''}</small>`}</article>`;
  };
  // Build 9 (N8): Einzelansicht für Elterngespräche (nie am Beamer): nur diese Person, keine Klassenwerte
  const solo = !beam && klSolo && klSolo.code === l.code ? people.find(p => p.id === klSolo.id) : null;
  if (solo) return klApply(klSoloHTML(l, solo, tasks, res));
  if (klSolo && !beam) klSolo = null;
  const part = (k, inner, tag = 'div', cls = '', extra = '') => `<${tag} class="${cls}" data-kl-part="${k}"${extra}${inner ? '' : ' hidden'}>${inner}</${tag}>`;
  const legendKey = `<p class="kl-key" data-kl-part="key"><span><i class="good"></i>ab 80 % richtig</span><span><i class="mid"></i>50–79 %</span><span><i class="low"></i>unter 50 %</span><span><i class="started"></i>begonnen</span>${tasks.some(t => !t.auto) ? '<span><i class="self"></i>abgegeben (Selbstkontrolle)</span>' : ''}<span><i></i>noch nicht</span></p>`;
  // Build 12 (L2, L9): Übersicht je Übung (nur Klassenwerte) – am Beamer und auf dem Handy zuerst
  const nAll = people.filter(p => !p.blocked).length;
  const overview = part(
    'tasks',
    tasks.length && people.length
      ? `<h2>Je Übung</h2><ol class="kl-ov">${tasks
          .map((t, i) => {
            const s = sum[i];
            const n = t.zusatz || t.mehr ? null : multiSt && t.st ? people.filter(p => !p.blocked && stufeOf(p) === t.st).length : nAll;
            const w = n ?? nAll ? Math.min(100, Math.round((100 * s.done) / (n ?? nAll))) : 0;
            const tag = t.zusatz ? '<span class="kl-ov-tag">Zusatz</span>' : t.mehr ? `<span class="kl-ov-tag">Mehr Übung${t.st ? ' · Stufe ' + t.st : ''}</span>` : multiSt && t.st ? `<span class="kl-ov-tag">Stufe ${t.st}</span>` : kt.kern.has(t.id) && multiSt ? '<span class="kl-ov-tag">Kern</span>' : '';
            return `<li${t.zusatz || t.mehr ? ' class="is-zusatz"' : ''}><span class="kl-ov-n">${i + 1}</span><div class="kl-ov-t"><b>${esc(t.x?.title || t.id)}</b>${tag}${t.x ? `<button type="button" class="quiet kl-to-ex" data-kl-ex="${esc(t.id)}" aria-label="${esc((t.x?.title || '') + ': ')}${beam ? 'am Beamer zeigen' : 'Übung öffnen'}">${beam ? 'Zeigen' : 'Öffnen'}</button>` : ''}<div class="kl-ov-bar" role="img" aria-label="${s.done}${n !== null ? ' von ' + n : ''} ${t.auto ? 'erledigt' : 'abgegeben'}"><i style="width:${w}%"></i></div><small>${sumText(s, n)}</small></div></li>`;
          })
          .join('')}</ol>`
      : '',
    'section',
    'kl-ov-box'
  );
  // Build 14 (U14-08): am Laptop/iPad die drei auffälligsten Stellen sofort, der Rest aufklappbar
  klDashData.hard = hard;
  const short = !beam && hard.length > 3;
  const hardHTML = `<section class="kl-hard" data-kl-part="hard"><div class="kl-hard-top"><h2>Hier gab es die meisten Fehler</h2>${hard.length ? '<button type="button" class="button secondary kl-runde-btn" data-kl-runde>Fehler-Runde</button>' : ''}</div>${
    hard.length
      ? `<ul class="kl-hard-list">${klHardGroups(short ? hard.slice(0, 3) : hard)}</ul>${short ? `<details class="kl-hard-more" data-kl-keep="hardmore"><summary>Weitere Fehlerstellen (${hard.length - 3})</summary><ul class="kl-hard-list">${klHardGroups(hard.slice(3))}</ul></details>` : ''}`
      : '<p class="muted small">Noch keine auffälligen Fehler (gezeigt ab zwei Antworten, wenn weniger als 60 % richtig sind).</p>'
  }<p class="muted small">Beobachtete Antworten dieser Sitzung, keine Note und keine Leistungsdiagnose.</p></section>`;
  const controlsHTML = off
    ? `<p class="muted" data-kl-part="controls">Die Sitzung ist beendet. Die Ergebnisse bleiben bis ${klDay(l.expires_at)} sichtbar, danach ist die Löschung vorgesehen.</p>`
    : `<section class="kl-controls glass" data-kl-part="controls">
      <button class="pill${l.locked ? ' is-strong' : ''}" data-kl-ctl="lock" aria-pressed="${l.locked}">${l.locked ? klIco('play') + 'Weiterarbeiten lassen' : klIco('pause') + 'Alle anhalten'}</button>
      <button class="pill" data-kl-ctl="message">${klIco('nachricht')}${l.message && !klZusTitle(l.message) ? 'Nachricht ändern' : 'Nachricht an alle'}</button>${l.message ? `<button class="pill" data-kl-ctl="message-clear">${klZusTitle(l.message) ? 'Zusatz-Hinweis weg' : 'Nachricht weg'}</button>` : ''}
      <span class="kl-ctl-group">${klIco('timer')}${[3, 5, 10, 15].map(m => `<button class="pill" data-kl-ctl="timer" data-min="${m}">${m}′</button>`).join('')}${timerLeft > 0 ? `<button class="pill is-strong" data-kl-ctl="timer-stop">${Math.floor(timerLeft / 60)}:${String(timerLeft % 60).padStart(2, '0')} · stopp</button>` : ''}</span>
      <button class="pill" data-kl-ctl="add">${klIco('plus')}Übung nachschieben</button>${!beam && l.hide_names ? '<button class="pill is-strong" data-kl-ctl="names" aria-pressed="true">Namen wieder zeigen</button>' : ''}
      ${beam ? '<p class="small kl-names-rule">In der Beamer-Ansicht stehen keine Namen. Nach „Beamer beenden“ bleiben die Namen zugeklappt, bis du „Namen zeigen“ wählst. Namen siehst du auch auf dem Handy unter „Klassensitzungen“.</p>' : ''}
    </section>`;
  const zusMsg = klZusTitle(l.message);
  const noteHTML = part('note', l.message && !off ? (zusMsg ? `${klIco('plus')}Zusatz angekündigt: „${esc(zusMsg)}“ · Lernende sehen einen Hinweis, den sie ausblenden können.` : `${klIco('nachricht')}Gerade angezeigt: „${esc(l.message)}“`) : '', 'p', 'kl-note');
  const headHTML = `<header class="kl-head" data-kl-part="head"><div><div class="eyebrow">Klassensitzung · Code ${esc(l.code)}${off ? ' · beendet' : l.locked ? ' · angehalten' : ' · läuft'}</div><h1>${esc(l.title || 'Sitzung')}</h1>${beam ? '' : `<button class="quiet" data-kl-ctl="rename">${klIco('stift')}Umbenennen</button><p class="small muted kl-expiry">${klExpiry(l, off)}</p>`}
      ${!beam && !narrow ? `<p class="kl-beamview-row"><button type="button" class="button secondary kl-beamview" data-kl-beamview>${klIco('beamer')}Beamer-Ansicht</button><span class="small muted">Sieht die Klasse mit? Dann ohne Namen und ohne Werte je Person.</span></p>` : ''}
      ${beam && !people.length ? '' : `<p class="kl-summary"><b>${active.length}</b> ${active.length === 1 ? 'Person' : 'Personen'} · <b>${finished}</b> fertig · ${beam || off ? '' : `<b>${people.filter(online).length}</b> gerade aktiv · `}<b>${pcAll} %</b> erledigt${hands.length && !beam ? ` · <b class="kl-hands-n">✋ ${hands.length}</b>` : ''}</p>`}${narrow && people.length ? `<p class="kl-jump"><button type="button" class="pill" data-kl-jump="hard">Fehler ↓</button><button type="button" class="pill" data-kl-jump="people">Personen ↓</button></p>` : ''}</div>
      ${beam && !people.length ? '' : `<div class="kl-bar-wrap"><div class="tlive-bar" role="img" aria-label="${pcAll} Prozent erledigt"><i style="width:${pcAll}%"></i></div></div>`}</header>`;
  // Am Beamer: ruhiges Layout nur mit Klassenwerten (keine Kacheln je Person, keine Meldungen, keine Bedienung im ersten Bild)
  if (beam) {
    const joinCard = off ? '' : `<aside class="kl-beam-join glass"><div class="kl-joinqr">${qrSVG(klLink(l.code), 'QR-Code zur Klassensitzung')}</div><p>QR-Code scannen oder eingeben:</p><p class="kl-url"><b>${esc(klLink(l.code).replace(/^https?:\/\//, ''))}</b></p></aside>`;
    // Build 14 (U14-14): letzte Minute in Sekunden, bei 0 „Zeit ist um“ (15 s, ohne Ton); tickt jede Sekunde (klTimerTick)
    const timer = !off && l.timer_end && timerLeft > -15 ? `<p class="kl-beam-timer" data-kl-end="${esc(l.timer_end)}">${klIco('timer')}<span>${klTimerText(timerLeft)}</span></p>` : '';
    const beamHTML = `<div class="page kl-page kl-live is-beam${hide ? ' is-anon' : ''}${people.length ? '' : ' is-leer'}" data-code="${esc(l.code)}">
    ${headHTML}
    ${noteHTML}
    ${part('timer', timer, 'div')}
    <div class="kl-beam-grid" data-kl-part="beamgrid">${people.length ? overview : `<p class="kl-beam-leer">Noch niemand beigetreten.</p>`}${joinCard}</div>
    ${people.length ? hardHTML : '<span data-kl-part="hard" hidden></span>'}
  </div>`;
    // Build 15 (L15-02/L15-10): Steuerung und Fehler-Runde stehen in der Beamer-Leiste (klBeamBar), ohne Scrollen
    klDashData.ctlHTML = controlsHTML;
    klApply(beamHTML);
  } else {
  // Build 15 (L15-02): Nach „Beamer beenden“ in dieser Sitzung bleiben Namen und Werte je Person zugeklappt (gespiegelter
  // Bildschirm!), bis die Lehrkraft „Namen zeigen“ wählt. Gemerkt je Sitzung (daje-klasse-namenzu-v1).
  const zu = !hide && klNamenZu(l.code);
  const peopleHTML = zu && people.length
    ? `<section class="kl-namenzu glass" data-kl-part="namenzu"><div><h2>Personen</h2><p class="small muted">Zugeklappt, weil eben die Beamer-Ansicht lief: Wird dein Bildschirm gespiegelt, sieht die Klasse sonst alle Namen und Werte.</p></div><button type="button" class="button secondary" data-kl-namen-auf>Namen zeigen (${plural(people.length, 'Person', 'Personen')})</button></section>`
    : people.length
    ? `<div class="kl-viewbar" data-kl-part="viewbar"><div class="pills">${[['kacheln', 'Kacheln'], ['tabelle', 'Tabelle']].map(([k, t]) => `<button class="pill" data-kl-view="${k}" aria-pressed="${opt.mode === k}">${t}</button>`).join('')}</div><div class="pills"><span class="kl-sortlabel">Sortieren:</span>${[['name', 'Name'], ['beitritt', 'Beitritt'], ['fortschritt', 'Fortschritt'], ['aktiv', 'Zuletzt aktiv']].map(([k, t]) => `<button class="pill" data-kl-sort="${k}" aria-pressed="${opt.sort === k}">${t}</button>`).join('')}</div></div>
      ${legendKey}
      ${
        opt.mode === 'tabelle'
          ? `<div class="kl-table-wrap" data-kl-part="people"><table class="kl-table"><thead><tr><th>Name</th>${tasks.map((t, i) => `<th title="${esc(t.x?.title || t.id)}${t.zusatz ? ' (Zusatz)' : t.mehr ? ' (Mehr Übung)' : ''}">${t.zusatz || t.mehr ? '+' : ''}${i + 1}</th>`).join('')}<th>Zuletzt aktiv</th><th></th></tr></thead><tbody>${people
              .map(p => `<tr class="${p.blocked ? 'is-blocked' : ''}"><th><span class="kl-dot${online(p) ? ' on' : ''}"></span>${nm(p)}${stTag(p)}${p.hand_at ? ' ✋' : ''}<small>${p.blocked ? 'gesperrt' : doneOf(p) + ' von ' + reqOf(p).length + ' erledigt'}</small></th>${tasks.map(t => cell(p, t)).join('')}<td class="kl-seen">${ago(p.last_seen)}</td><td>${menu(p)}</td></tr>`)
              .join('')}</tbody><tfoot><tr><th>Klasse</th>${sum.map(x => `<td class="kl-c">${x.done}${x.avg !== null ? `<small>${x.avg} %</small>` : !x.t.auto ? '<small>selbst</small>' : ''}</td>`).join('')}<td></td><td></td></tr></tfoot></table></div>`
          : `<div class="kl-tiles" data-kl-part="people">${people.map(tile).join('')}</div>`
      }`
    : '';
  // Build 14 (U14-08): Die Liste der Übungen steht jetzt oben als „Je Übung“ (mit Nummern wie in den Kacheln).
  const twinHTML = people.length ? `<div class="kl-twin" data-kl-part="twin">${overview}${hardHTML}</div>` : '<span data-kl-part="twin" hidden></span>';
  const emptyHTML = people.length ? '' : `<p class="muted" data-kl-part="empty">Noch niemand beigetreten. Zeig den QR-Code oder teile den Link: <b>${esc(klLink(l.code))}</b></p>`;
  const handsHTML = part('hands', hands.length ? (hide || zu ? `<h2>✋ Meldungen</h2><p>${plural(hands.length, 'Person meldet sich', 'Personen melden sich')}.</p>` : `<h2>✋ Meldungen</h2><ul>${hands.map(p => `<li><b>${esc(p.name)}</b><small>${seit(p.hand_at)}</small><button class="pill" data-kl-p="hand" data-id="${p.id}">erledigt</button></li>`).join('')}</ul>`) : '', 'section', 'kl-hands');
  const joinHTML = off ? '<span data-kl-part="join" hidden></span>' : `<details class="kl-joinbox glass" data-kl-part="join" data-kl-keep="join" ${people.length ? '' : 'open'}><summary>So treten Lernende bei</summary><div class="kl-joinbox-in"><div class="kl-joinqr">${qrSVG(klLink(l.code), 'QR-Code zur Klassensitzung')}</div><div><p>QR-Code mit dem iPad scannen oder Adresse eingeben:</p><p class="kl-url"><b>${esc(klLink(l.code).replace(/^https?:\/\//, ''))}</b></p><div class="kl-row-act"><button class="button primary" data-kl-beamer="${esc(l.code)}">Groß zeigen (Beamer)</button><button class="button secondary" data-qr-copy="${esc(klLink(l.code))}">Link kopieren</button></div></div></div></details>`;
  // Build 15 (Vereinfachen 5): kein „Aktualisieren“ – die Seite frischt sich alle 8 s selbst auf
  const endHTML = `<div class="kl-row-act kl-end" data-kl-part="end">${off ? '' : '<button class="button secondary" data-kl-close>Sitzung beenden</button>'}<button class="quiet danger" data-kl-delete>Sitzung und Ergebnisse löschen</button></div>`;
  // Handy (L9): erst die Klassenübersicht und die Fehler, dann Bedienung und Personen (Kacheln zu zweit)
  const order = narrow
    ? [headHTML, noteHTML, handsHTML, overview, people.length ? hardHTML : '', controlsHTML, joinHTML, peopleHTML, emptyHTML, endHTML]
    : [headHTML, controlsHTML, noteHTML, handsHTML, twinHTML, joinHTML, peopleHTML, emptyHTML, endHTML];
  const html = `<div class="page kl-page kl-live${hide ? ' is-anon' : ''}${narrow ? ' is-narrow' : ''}" data-code="${esc(l.code)}">
    <button class="quiet back-link" data-nav="klassen" data-kl-part="back">Alle Sitzungen</button>
    ${order.join('\n    ')}
  </div>`;
  klApply(html);
  }
  klBeamBar();
  // Im Unterricht häufiger auffrischen (nicht, während ein Menü offen ist)
  klTimer = setTimeout(function again() {
    if (view !== 'sitzung' || klTeach !== code) return;
    if (document.visibilityState !== 'visible' || document.querySelector('.kl-pmenu[open]') || document.querySelector('dialog[open]')) return (klTimer = setTimeout(again, 4000));
    klDashPage();
  }, 8000);
}
// Build 12 (L9): Sprung zu den Fehlern bzw. Personen (Handy); Wechsel über 600 px zeichnet die Reihenfolge neu
document.addEventListener('click', e => {
  const j = e.target.closest?.('[data-kl-jump]');
  if (!j) return;
  const t = document.querySelector(j.dataset.klJump === 'hard' ? '.kl-live [data-kl-part="hard"]' : '.kl-live [data-kl-part="viewbar"]');
  t && t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
});
matchMedia('(max-width: 599px)').addEventListener?.('change', () => view === 'sitzung' && klTeach && klDashPage());
// Beamer an/aus: Übersicht und Startseite sofort passend zeichnen (Namen, Reihenfolge)
new MutationObserver(() => {
  const b = klBeam();
  if (b === klBeamWas) return;
  klBeamWas = b;
  // Build 15 (L15-02): Beamer endet in einer Sitzung (oder in einer Übung, die aus der Sitzung geöffnet wurde):
  // Namen zuklappen und an den Seitenanfang
  if (!b && ((view === 'sitzung' && klTeach) || klFrom)) {
    klNamenZu(view === 'sitzung' ? klTeach : klFrom, true);
    if (view === 'sitzung') scrollTo({ top: 0, behavior: 'instant' });
  }
  klBeamBar();
  if (view === 'sitzung' && klTeach) klDashPage().then(() => !b && scrollTo({ top: 0, behavior: 'instant' }));
  else if (view === 'start' && typeof isTeacher === 'function' && isTeacher() && $('tdash-live')) tdashLoad();
}).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
var klBeamWas = false;
const KL_NAMENZU = 'daje-klasse-namenzu-v1';
function klNamenZu(code, set) {
  const all = read(KL_NAMENZU, {}) || {};
  if (set === undefined) return !!all[code];
  if (set) all[code] = 1;
  else delete all[code];
  save(KL_NAMENZU, all);
}
document.addEventListener('click', e => {
  if (!e.target.closest?.('[data-kl-namen-auf]') || !klTeach) return;
  klNamenZu(klTeach, false);
  klDashPage().then(() => document.querySelector('.kl-live [data-kl-part="viewbar"] button')?.focus({ preventScroll: true }));
});
/* Build 15 (L15-02, L15-10): In der Beamer-Ansicht einer Sitzung stehen „Steuerung“ und „Fehler-Runde“ in der Beamer-Leiste
   (oben, ohne Scrollen). „Steuerung“ öffnet ein Fenster ohne Namen: anhalten, Nachricht, Timer, Übung nachschieben. */
function klBeamBar() {
  const bar = document.querySelector('.beamer-bar');
  if (!bar) return;
  const want = klBeam() && view === 'sitzung' && !!klDashData && klDashData.l?.code === klTeach;
  const off = want && (klDashData.l.closed || new Date(klDashData.l.expires_at).getTime() < Date.now());
  const n = want ? (klDashData.hard || []).length : 0;
  let c = bar.querySelector('[data-kl-beam-ctl]'), r = bar.querySelector('.kl-bb-runde');
  if (!want || off) {
    c?.remove();
  } else if (!c) {
    bar.querySelector('[data-beamer="minus"]')?.insertAdjacentHTML('beforebegin', '<button type="button" data-kl-beam-ctl aria-haspopup="dialog">Steuerung</button>');
  }
  if (!want || !n) r?.remove();
  else {
    const t = `Fehler-Runde (${n})`;
    if (!r) bar.querySelector('[data-beamer="minus"]')?.insertAdjacentHTML('beforebegin', `<button type="button" class="kl-bb-runde" data-kl-runde>${t}</button>`);
    else if (r.textContent !== t) r.textContent = t;
  }
  const d = $('kl-ctl');
  if (d?.open && (!want || off)) d.close();
  else if (d?.open && klDashData.ctlHTML) klCtlFill(d);
}
function klCtlFill(d) {
  const html = `<div class="dialog-head"><h2 id="kl-ctl-h">Steuerung</h2><button class="button secondary" data-close="kl-ctl">Schließen</button></div>${klDashData.ctlHTML}`;
  if (d.dataset.sig !== html) {
    d.dataset.sig = html;
    d.innerHTML = html;
  }
}
document.addEventListener('click', e => {
  if (!e.target.closest?.('[data-kl-beam-ctl]') || !klDashData?.ctlHTML) return;
  let d = $('kl-ctl');
  if (!d) {
    d = document.createElement('dialog');
    d.id = 'kl-ctl';
    d.className = 'kl-ctl-dialog';
    d.setAttribute('aria-labelledby', 'kl-ctl-h');
    document.body.append(d);
    // Eine Aktion wählen schließt das Fenster; die Aktion selbst läuft im gemeinsamen Klick-Handler weiter
    d.addEventListener('click', ev => ev.target.closest('[data-kl-ctl]') && d.close(), true);
  }
  klCtlFill(d);
  if (!d.open) d.showModal();
});
async function klUpdateLesson(patch) {
  const { error } = await sb.from('daje_lessons').update({ ...patch, updated_at: new Date().toISOString() }).eq('code', klTeach);
  if (error) toast('Nicht möglich: ' + error.message);
  return klDashPage();
}
async function klUpdatePerson(id, patch) {
  const { error } = await sb.from('daje_participants').update(patch).eq('id', id);
  if (error) toast('Nicht möglich: ' + error.message);
  return klDashPage();
}
// Übung nachschieben: aus der Mappe oder per Suche im Katalog
function klAddDialog() {
  const l = klDashData?.l;
  if (!l) return;
  const d = klDialog();
  const inSession = new Set(l.items.map(k => k.slice(2)));
  const fromMappe = (typeof wsAll === 'function' ? wsAll() : []).map(id => findTask(id)).filter(x => x && !inSession.has(x.id));
  const row = x => `<li><button class="kl-add-row" data-kl-add="${esc(x.id)}"><b>${esc(x.title)}</b><small>${esc(portalLang(x.language))} · ${esc(x.level)}${x.kind === 'grammar' ? ' · ' + esc(x.grammar.topicTitle) : ' · Hören'}</small></button></li>`;
  // Build 15 (L15-09): zuerst „Mehr Übung“ der Themen dieser Sitzung (ohne Kern, nach Stufe), ohne Tippen am Pult
  const topics = typeof grTopics === 'function' ? (() => {
    const tids = [...new Set(l.items.map(k => findTask(k.slice(2))).filter(x => x?.kind === 'grammar').map(x => x.grammar.topic))];
    const all = grTopics();
    return tids.map(id => all.find(t => t.id === id)).filter(Boolean);
  })() : [];
  const mehr = topics
    .map(t => {
      const kern = typeof grKern === 'function' ? grKern(t) : [];
      const list = t.items.filter(x => !kern.includes(x) && !inSession.has(x.id)).slice(0, 8);
      return list.length ? `<h3>Mehr Übung · <span lang="${esc(t.lang || 'it')}">${esc(t.title)}</span></h3><ul class="kl-add-list">${list.map(x => `<li><button class="kl-add-row" data-kl-add="${esc(x.id)}"><b>${esc(x.title)}</b><small>${esc({ leicht: 'Stufe 1 · einfach', mittel: 'Stufe 2 · mittel', schwer: 'Stufe 3 · schwer' }[x.grammar.difficulty] || '')} · ${esc(x.level)}</small></button></li>`).join('')}</ul>` : '';
    })
    .join('');
  d.innerHTML = `<div class="dialog-head"><h2 id="kl-title">Übung nachschieben</h2><button class="button secondary" data-close="kl-dialog">Schließen</button></div>
    <fieldset class="kl-add-how"><legend>Für wen?</legend>
      <label class="kl-add-opt"><input type="radio" name="kl-add-how" value="alle" checked><span><b>Für alle</b><small>zählt zu „fertig“</small></span></label>
      <label class="kl-add-opt"><input type="radio" name="kl-add-how" value="zusatz"><span><b>Zusatz für Schnelle</b><small>freiwillig, zählt nicht zu „fertig“; Lernende sehen einen Hinweis „Zusatzübung, freiwillig“, den sie ausblenden können</small></span></label>
    </fieldset>
    <p class="muted small">Die Übung erscheint sofort bei allen Lernenden dieser Sitzung.</p>
    ${mehr}
    ${fromMappe.length ? `<h3>Aus deiner Mappe</h3><ul class="kl-add-list">${fromMappe.map(row).join('')}</ul>` : ''}
    <h3>Suchen</h3><input id="kl-add-q" type="search" placeholder="Thema oder Titel, z. B. passato prossimo" autocomplete="off"><ul class="kl-add-list" id="kl-add-res"></ul>`;
  if (!d.open) d.showModal();
  // Mit Vorschlägen keine Tastatur aufklappen (iPad am Pult); sonst gleich ins Suchfeld
  if (!mehr && !fromMappe.length) $('kl-add-q').focus();
  else d.querySelector('[data-kl-add]')?.focus({ preventScroll: true });
}
document.addEventListener('input', e => {
  if (e.target.id !== 'kl-add-q') return;
  const q = e.target.value.trim().toLocaleLowerCase();
  const inSession = new Set((klDashData?.l.items || []).map(k => k.slice(2)));
  const hits = q.length < 2 ? [] : [...contentList('grammar'), ...contentList('listening')].filter(x => !inSession.has(x.id) && (x.title + ' ' + (x.grammar?.topicTitle || '') + ' ' + (x.topics || []).join(' ')).toLocaleLowerCase().includes(q)).slice(0, 12);
  $('kl-add-res').innerHTML = hits.map(x => `<li><button class="kl-add-row" data-kl-add="${esc(x.id)}"><b>${esc(x.title)}</b><small>${esc(x.level)}${x.kind === 'grammar' ? ' · ' + esc(x.grammar.topicTitle) : ' · Hören'}</small></button></li>`).join('') || (q.length >= 2 ? '<li class="muted small">Nichts gefunden.</li>' : '');
});
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-kl-ctl],[data-kl-p],[data-kl-view],[data-kl-sort],[data-kl-add]');
  if (!b || !klDashData) return;
  const l = klDashData.l;
  if (b.dataset.klView || b.dataset.klSort) {
    save(KL_VIEW_KEY, { ...klView(), ...(b.dataset.klView ? { mode: b.dataset.klView } : { sort: b.dataset.klSort }) });
    return klDashPage();
  }
  if (b.dataset.klAdd) {
    const x = findTask(b.dataset.klAdd);
    if (!x) return;
    const key = (x.kind === 'grammar' ? 'g:' : 'l:') + x.id;
    const items = [...l.items, key];
    const own = klOwnPackages([key]);
    const packages = [...(Array.isArray(l.packages) ? l.packages : []), ...own];
    const zusatz = document.querySelector('input[name="kl-add-how"]:checked')?.value === 'zusatz';
    $('kl-dialog')?.close();
    if (zusatz) {
      const all = read(KL_ZUSATZ, {}) || {};
      save(KL_ZUSATZ, { ...all, [l.code]: [...klZusatz(l.code), x.id] });
      toast('„' + x.title + '“ ist als Zusatz angekommen.');
      return klUpdateLesson({ items, packages, message: ('Zusatzübung „' + x.title + '“: freiwillig, für alle, die fertig sind.').slice(0, 200) });
    }
    toast('„' + x.title + '“ ist bei allen angekommen.');
    return klUpdateLesson({ items, packages });
  }
  const c = b.dataset.klCtl;
  if (c === 'lock') return klUpdateLesson({ locked: !l.locked });
  if (c === 'rename') {
    const t = await dajeFrage({ titel: 'Sitzung umbenennen', eingabe: { wert: l.title || '', label: 'Neuer Name der Sitzung' }, ok: 'Umbenennen' });
    if (t === null || !t.trim()) return;
    return klUpdateLesson({ title: t.trim().slice(0, 120) });
  }
  if (c === 'message') {
    const m = await dajeFrage({ titel: 'Nachricht an alle', text: 'Erscheint auf allen Geräten.', eingabe: { wert: klZusTitle(l.message) ? '' : l.message || '', label: 'Nachricht an alle' }, ok: 'Senden' });
    if (m === null) return;
    return klUpdateLesson({ message: m.trim().slice(0, 200) || null });
  }
  if (c === 'message-clear') return klUpdateLesson({ message: null });
  if (c === 'timer') return klUpdateLesson({ timer_end: new Date(Date.now() + Number(b.dataset.min) * 60000).toISOString() });
  if (c === 'timer-stop') return klUpdateLesson({ timer_end: null });
  if (c === 'names') return klUpdateLesson({ hide_names: !l.hide_names });
  if (c === 'add') return klAddDialog();
  const p = b.dataset.klP, id = b.dataset.id;
  b.closest('details')?.removeAttribute('open');
  if (p === 'solo') {
    klSolo = { code: l.code, id };
    scrollTo(0, 0);
    return klDashPage();
  }
  if (p === 'block') {
    const why = await dajeFrage({ titel: 'Person sperren', text: 'Grund für die Person (wird ihr angezeigt, optional):', eingabe: { wert: 'Bitte einen richtigen Namen verwenden.', label: 'Grund', markieren: true }, ok: 'Sperren', destruktiv: true });
    if (why === null) return;
    return klUpdatePerson(id, { blocked: true, block_reason: why.trim().slice(0, 200) || null, hand_at: null });
  }
  if (p === 'unblock') return klUpdatePerson(id, { blocked: false, block_reason: null });
  if (p === 'hand') return klUpdatePerson(id, { hand_at: null });
  if (p === 'rename') {
    const n = await dajeFrage({ titel: 'Person umbenennen', eingabe: { wert: b.dataset.name || '', label: 'Neuer Name' }, ok: 'Umbenennen' });
    if (!n || !n.trim()) return;
    return klUpdatePerson(id, { name: n.trim().slice(0, 50) });
  }
  if (p === 'remove') {
    if (!(await dajeFrage({ titel: 'Person entfernen?', text: 'Die Person wird mit ihren Ergebnissen aus der Sitzung entfernt. Sie kann mit einem neuen Namen wieder beitreten.', ok: 'Entfernen', destruktiv: true }))) return;
    const { error } = await sb.from('daje_participants').delete().eq('id', id);
    if (error) toast('Nicht möglich: ' + error.message);
    return klDashPage();
  }
});

/* ---------- Admin: Lehrkräfte freischalten (Karte im Dashboard) ---------- */
async function tdashAdmin() {
  const box = $('tdash-admin');
  if (!box || !ACC.admin) return;
  const { data, error } = await sb.from('daje_teachers').select('user_id, status, name, email, school, requested_at').order('requested_at', { ascending: false }).limit(50);
  if (error) return (box.innerHTML = '<p class="muted small">Gerade nicht erreichbar.</p>');
  const pend = data.filter(t => t.status === 'pending');
  const done = data.filter(t => t.status !== 'pending');
  box.innerHTML = `${pend.length ? `<ul class="tlist">${pend.map(t => `<li class="tadmin-row"><div><b>${esc(t.name || t.email)}</b><small>${esc(t.email || '')}${t.school ? ' · ' + esc(t.school) : ''}</small></div><div class="pills"><button class="pill is-strong" data-kl-approve="${t.user_id}">Freischalten</button><button class="pill" data-kl-reject="${t.user_id}">Ablehnen</button></div></li>`).join('')}</ul>` : '<p class="muted small">Keine offenen Anträge.</p>'}
    ${done.length ? `<details class="acc-more"><summary>Entschieden (${done.length})</summary><ul class="tlist">${done.map(t => `<li class="tadmin-row"><div><b>${esc(t.name || t.email || 'Admin')}</b><small>${t.status === 'approved' ? 'freigeschaltet' : 'abgelehnt'}</small></div><div class="pills">${t.status === 'approved' ? `<button class="pill" data-kl-reject="${t.user_id}">Sperren</button>` : `<button class="pill" data-kl-approve="${t.user_id}">Freischalten</button>`}</div></li>`).join('')}</ul></details>` : ''}`;
  const n = $('tdash-admin-n');
  if (n) n.textContent = pend.length ? pend.length + ' offen' : 'alles erledigt';
}

/* ---------- Lehrkräfte-Dashboard: Kennzahlen und laufende Sitzungen (Startseite) ---------- */
let tdashBusy = false;
async function tdashLoad() {
  if (tdashBusy || !sb || !ACC.user || !$('tdash-live')) return;
  if (ACC.admin) tdashAdmin();
  tdashBusy = true;
  try {
    const now = new Date();
    const { data, error } = await sb
      .from('daje_lessons')
      .select('id, code, title, items, created_at, expires_at, closed, daje_participants(id, name, last_seen, daje_results(task_id, done, correct, total, updated_at))')
      .eq('closed', false)
      .gt('expires_at', now.toISOString())
      .order('created_at', { ascending: false })
      .limit(6);
    const live = $('tdash-live');
    if (!live) return;
    if (error) {
      live.innerHTML = '<p class="muted small">Gerade keine Verbindung zum Konto.</p>';
      return;
    }
    // Build 15 (Vereinfachen 2): keine Kennzahlen über alle Klassen mehr – die Karten zeigen den Stand je Sitzung
    const seen = t => {
      const m = Math.round((Date.now() - new Date(t).getTime()) / 60000);
      return m < 2;
    };
    live.innerHTML = data.length
      ? data
          .map(l => {
            const ps = l.daje_participants || [];
            const n = l.items.length;
            const doneOf = p => (p.daje_results || []).filter(r => r.done && l.items.some(k => k.slice(2) === r.task_id)).length;
            const total = ps.length * n;
            const done = ps.reduce((s, p) => s + doneOf(p), 0);
            const pc = total ? Math.round((100 * done) / total) : 0;
            // Startseite: keine Namen (Beamer/gespiegelter Bildschirm, keine Rangfolge), nur Anzahl – Namen in der „Übersicht“ (U14-01)
            const fertig = ps.filter(p => doneOf(p) >= n).length;
            const online = ps.filter(p => seen(p.last_seen)).length;
            return `<div class="tlive"><div class="tlive-head"><div><b>${esc(l.title || 'Sitzung')}</b><small>${plural(ps.length, 'Person', 'Personen')} · ${plural(n, 'Aufgabe', 'Aufgaben')} · Code ${esc(l.code)}</small></div><div class="tlive-act"><button class="button secondary" data-kl-beamer="${esc(l.code)}" title="QR-Code groß zeigen">QR-Code</button><button class="button primary" data-kl-dash="${esc(l.code)}">Übersicht</button></div></div>
              <div class="tlive-bar" role="img" aria-label="${pc} Prozent erledigt"><i style="width:${pc}%"></i></div><small class="tlive-pc">${ps.length ? pc + ' % der Aufgaben erledigt' : 'Noch niemand beigetreten'}</small>
              ${ps.length ? `<p class="tlive-count small">${fertig} von ${ps.length} fertig${online ? ' · ' + online + ' gerade aktiv' : ''}</p>` : ''}</div>`;
          })
          .join('')
      : '<div class="tlive-empty"><p>Keine laufende Sitzung.</p><p class="muted small">Übungen in die Mappe legen, dann „Klasse starten“: Die Lernenden scannen den QR-Code und tragen ihren Namen ein.</p><button class="button primary" data-ws-open="1">Stunde planen</button></div>';
    // Während das Dashboard offen ist, regelmäßig auffrischen
    clearTimeout(tdashLoad.t);
    tdashLoad.t = setTimeout(() => view === 'start' && isTeacher() && document.visibilityState === 'visible' && tdashLoad(), 30000);
  } finally {
    tdashBusy = false;
  }
}

/* ---------- Einbindung ---------- */
{
  const baseRender = render;
  render = function () {
    if (!session && view === 'aufgabe') return hwPage();
    if (!session && view === 'klasse') return klPage();
    if (!session && view === 'klassen') return klSessionsPage();
    if (!session && view === 'sitzung') return klDashPage();
    return baseRender.apply(this, arguments);
  };
  // Lernende: Klassensitzung bzw. Link als Karte auf der Startseite
  const baseHome = learnerHome;
  learnerHome = function () {
    return klHomeCard() + baseHome.apply(this, arguments);
  };
  const baseCheck = checkListening;
  checkListening = function () {
    const r = baseCheck.apply(this, arguments);
    if (klCur?.participant) klReport(openedListening, true);
    return r;
  };
  const baseOpen = openListening;
  openListening = function (id) {
    const r = baseOpen.apply(this, arguments);
    if (klCur?.participant && klCur.items.some(k => k.slice(2) === id)) {
      const s = klStore();
      const me = s.sessions[klCur.code];
      if (me && !me.reported?.[id] && !lessonStatus(findTask(id) || { questions: [{}] }).done) {
        me.reported = { ...(me.reported || {}), [id]: 1 };
        klSaveStore(s);
        klReport(id, false);
      }
    }
    return r;
  };
  /* Build 46 (N45-04): Liste, aus der gerade geübt wird – Klassensitzung und Aufgabenlink zählen gleich wie ihre Aufgabenliste:
     gewählte Stufe, Kern als Pflicht, „Mehr Übung“ freiwillig (opt). wahl: Es gibt Stufen, aber noch keine ist gewählt. */
  const hwListe = () => {
    const kl = klActive === 'klasse' && klCur, hw = klActive === 'aufgabe' && hwCurrent;
    if (!kl && !hw) return null;
    const me = kl ? klCur : { items: hwCurrent.i, title: hwCurrent.t, stufe: hwStufe(hwCurrent.code) };
    const items = klMyItems(me);
    const opt = new Set([...klKernTeile(me.items, me.title).mehr, ...((kl && klCur.zusatz) || [])]);
    const rows = items.map(hwResolve).filter(Boolean);
    const stufen = new Set(rows.filter(r => opt.has(r.x.id)).map(r => r.x.grammar?.difficulty).filter(Boolean));
    return { rows, opt, must: rows.filter(r => !opt.has(r.x.id)), wahl: !!hw && klAlleStufen(me.title) && !me.stufe && stufen.size > 1 };
  };
  // „Nächste Aufgabe“ nach der Korrektur, wenn die Übung aus der Liste geöffnet wurde
  const baseBanner = resultBanner;
  resultBanner = function (x) {
    const html = baseBanner.apply(this, arguments);
    const list = html && hwListe();
    if (!list) return html;
    const { rows, opt, must, wahl } = list;
    const i = rows.findIndex(r => r.x.id === x.id);
    if (i < 0) return html;
    // Build 15: freiwillige Übungen (Mehr Übung, Zusatz) zählen nicht mit und kommen erst nach den Pflichtübungen
    // Build 46 (N45-04): ohne gewählte Stufe führt nach dem Kern nur „Zur Aufgabenliste“ weiter (dort steht die Wahl)
    const order = rows.slice(i + 1).concat(rows.slice(0, i));
    const next = order.find(r => !hwDone(r) && !opt.has(r.x.id)) || (wahl ? null : order.find(r => !hwDone(r)));
    const btn = next ? (next.kind === 'vocabulary' ? `<button class="button primary" data-vocab-set="${esc(next.x.id)}">Nächste Aufgabe</button>` : `<button class="button primary" data-lesson="${esc(next.x.id)}">Nächste Aufgabe</button>`) : '';
    return html.replace('</section>', `<div class="hw-next"><span>${must.filter(hwDone).length} von ${must.length} erledigt</span>${btn}<button class="button secondary" data-kl-list>Zur Aufgabenliste</button></div></section>`);
  };
  // Wortschatzrunde aus der Aufgabenliste: Stand der Wortliste und „Zur Aufgabenliste“ statt Wortschatz-Übersicht
  const fromList = () => {
    const f = session?.from?.v;
    return (f === 'klasse' && klCur) || (f === 'aufgabe' && hwCurrent) ? f : null;
  };
  const baseFinish = finish;
  finish = function () {
    const f = fromList();
    const setId = f && String(session.words[0]?.id || '').replace(/-[^-]+$/, '');
    const r = baseFinish.apply(this, arguments);
    if (!f) return r;
    const { rows, must } = hwListe() || { rows: (f === 'klasse' ? klCur.items : hwCurrent.i).map(hwResolve).filter(Boolean) };
    const zahl = must || rows;
    const me = rows.find(z => z.kind === 'vocabulary' && (z.x.id === setId || z.x.entries.some(w => session?.words?.[0]?.id === z.x.id + '-' + w.id)));
    const box = document.querySelector('.round-result .session-actions');
    if (!box) return r;
    const leave = box.querySelector('[data-action="leave"]');
    if (leave) leave.textContent = 'Zur Aufgabenliste';
    if (me) {
      const w = hwWords(me.x);
      box.insertAdjacentHTML('beforebegin', `<div class="hw-next hw-next-words"><span>${esc(me.x.title)}: ${w.seen} von ${w.total} Wörtern geübt${w.seen >= w.need ? ' · erledigt' : ' · erledigt ab ' + w.need}</span><span>${zahl.filter(hwDone).length} von ${zahl.length} Aufgaben erledigt</span></div>`);
    }
    return r;
  };
  const baseLeave = leaveRound;
  leaveRound = function () {
    const f = fromList();
    if (!f) return baseLeave.apply(this, arguments);
    forgetRound();
    session = null;
    return nav(f);
  };
  // Rückweg aus einer Übung der Klassensitzung: zur Aufgabenliste statt zum Katalog
  const baseListen = renderListening;
  renderListening = function () {
    const r = baseListen.apply(this, arguments);
    if (klActive && (klCur || hwCurrent)) {
      const back = document.querySelector('.lesson-page > .back-link');
      if (back) {
        back.outerHTML = '<button class="quiet back-link" data-kl-list>Zur Aufgabenliste</button>';
      }
    }
    return r;
  };
}
function klHomeCard() {
  if (isTeacher()) return '';
  const s = klStore().sessions;
  const last = Object.entries(s).sort((a, b) => String(b[1].at).localeCompare(String(a[1].at)))[0];
  if (last) {
    const [code, me] = last;
    const rows = klMyItems(me).map(hwResolve).filter(Boolean);
    const done = rows.filter(hwDone).length;
    if (rows.length && done < rows.length) return `<button class="hw-home" data-kl-go="${esc(code)}"><span class="eyebrow">Klassensitzung</span><b>${esc(me.title || 'Aufgaben für die Stunde')}</b><small>${done} von ${rows.length} erledigt</small></button>`;
  }
  const open = hwInbox()
    .map(a => ({ a, s: hwStatus({ ...a, i: hwPflicht(a) }) }))
    .filter(({ s }) => s.rows.length && s.done < s.rows.length);
  if (!open.length) return '';
  const { a, s: st } = open[0];
  return `<button class="hw-home" data-hw-show="${esc(a.code)}"><span class="eyebrow">Aufgaben</span><b>${esc((a.t || 'Deine Aufgaben').replace(/\s*·\s*alle Stufen\s*$/i, ''))}</b><small>${st.done} von ${st.rows.length} erledigt</small></button>`;
}
document.addEventListener(
  'click',
  e => {
    const b = e.target.closest('[data-lesson],[data-vocab-set]');
    if (!b) return;
    // aus der Aufgabenliste bzw. „Nächste Aufgabe“: Liste merken; sonst normaler Katalog
    if (b.closest('.hw-tasks')) klActive = view === 'klasse' ? 'klasse' : view === 'aufgabe' ? 'aufgabe' : null;
    else if (!b.closest('.hw-next')) klActive = null;
  },
  true
);
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-kl-approve],[data-kl-reject],[data-hw-show],[data-kl],[data-kl-dash],[data-kl-show],[data-kl-beamer],[data-hw-beamer],[data-kl-one],[data-kl-refresh],[data-kl-close],[data-kl-delete],[data-kl-list],[data-kl-go],[data-ws-link]');
  if (!b) return;
  if (b.dataset.hwShow) return hwShow(b.dataset.hwShow);
  if (b.dataset.hwBeamer) return klBeamer('', b.dataset.hwBeamer, b.dataset.title);
  if (b.dataset.klOne) {
    $('teaching-dialog')?.close();
    const x = findTask(b.dataset.klOne);
    return x && klLinkDialog([x.id], x.title);
  }
  if (b.hasAttribute('data-ws-link')) return klLinkDialog();
  if (b.dataset.kl === 'create') return klCreate();
  if (b.dataset.kl === 'request') {
    ACC.teacher = await accTeacherRequest(ACC.user, $('kl-school')?.value.trim());
    $('kl-msg').textContent = ACC.teacher === 'pending' ? 'Danke! Dein Antrag ist eingegangen.' : 'Gerade nicht möglich. Bitte später noch einmal versuchen.';
    return;
  }
  if (b.dataset.klApprove || b.dataset.klReject) {
    const ok = !!b.dataset.klApprove;
    const { error } = await sb.from('daje_teachers').update({ status: ok ? 'approved' : 'rejected', decided_at: new Date().toISOString(), decided_by: ACC.user.id }).eq('user_id', b.dataset.klApprove || b.dataset.klReject);
    if (error) return toast('Nicht möglich: ' + error.message);
    toast(ok ? 'Lehrkraft freigeschaltet.' : 'Antrag abgelehnt.');
    return tdashAdmin();
  }
  if (b.dataset.klDash) {
    $('kl-dialog')?.close();
    klTeach = b.dataset.klDash;
    return nav('sitzung');
  }
  if (b.dataset.klShow) return klShowCode(b.dataset.klShow, b.dataset.title || '', Number(b.dataset.n) || 0);
  if (b.dataset.klBeamer) return klBeamer(b.dataset.klBeamer, '', b.dataset.title);
  if (b.hasAttribute('data-kl-refresh')) return klDashPage();
  if (b.dataset.klGo) return klOpen(b.dataset.klGo);
  if (b.hasAttribute('data-kl-list')) {
    if (klActive === 'klasse' && klCur) {
      view = 'klasse';
      return nav('klasse');
    }
    if (hwCurrent) return nav('aufgabe');
    return nav('start');
  }
  if (b.hasAttribute('data-kl-close') || b.hasAttribute('data-kl-delete')) {
    const del = b.hasAttribute('data-kl-delete');
    const bis = klDashData?.l?.expires_at ? 'bis ' + klDay(klDashData.l.expires_at) + ' ' : '';
    const ja = await dajeFrage(
      del
        ? { titel: 'Sitzung löschen?', text: 'Die Sitzung wird mit allen Namen und Ergebnissen endgültig gelöscht.', ok: 'Löschen', destruktiv: true }
        : { titel: 'Sitzung beenden?', text: 'Lernende können danach nichts mehr eintragen. Die Ergebnisse bleiben ' + bis + 'sichtbar, danach ist die Löschung vorgesehen.', ok: 'Beenden' }
    );
    if (!ja) return;
    const q = sb.from('daje_lessons');
    const { error } = del ? await q.delete().eq('code', klTeach) : await q.update({ closed: true }).eq('code', klTeach);
    if (error) return toast('Nicht möglich: ' + error.message);
    toast(del ? 'Sitzung gelöscht.' : 'Sitzung beendet.');
    return del ? nav('klassen') : klDashPage();
  }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'kl-join') return;
  e.preventDefault();
  klJoin();
});
/* Zusammenhang dieses Tabs (Klassensitzung oder Link ohne Konto) für ein Neuladen mitten in einer Übung merken:
   Die Adresse zeigt dann nur ?hoeren=…, und Lernende ohne Konto landeten sonst auf der Willkommensseite (gate.js). */
const KL_CTX = 'daje-kontext-v1';
function klRememberCtx() {
  try {
    sessionStorage.setItem(KL_CTX, JSON.stringify(klCur ? { k: klCur.code } : hwCurrent ? { a: hwCurrent.code } : null));
  } catch {}
}
function klRestoreCtx() {
  let c = null;
  try {
    c = JSON.parse(sessionStorage.getItem(KL_CTX) || 'null');
  } catch {}
  if (c && c.a) hwCurrent = hwDecode(c.a);
  else if (c && c.k) {
    const mine = klStore().sessions[c.k];
    if (mine) klCur = { code: c.k, title: mine.title, items: mine.items || [], language: mine.language, ...mine };
  }
}
/* Beim Laden: ?k=… (Klassensitzung), ?sitzung=… (Übersicht der Lehrkraft), ?aufgabe=… (Link ohne Konto) */
if (params.get('k')) klOpen(params.get('k'));
else if (params.get('sitzung')) {
  klTeach = params.get('sitzung');
  dajeSb().then(() => setTimeout(() => nav('sitzung'), 300));
} else if (params.get('aufgabe')) {
  const a = hwDecode(params.get('aufgabe'));
  if (a) {
    hwReceive(a);
    hwCurrent = a;
    klRememberCtx();
    nav('aufgabe');
  } else toast('Dieser Link ist unvollständig.');
} else if (params.get('hoeren')) klRestoreCtx();
if (params.get('eigene')) receiveShared(params.get('eigene'));
if (params.get('einreichung')) receiveSubmission(params.get('einreichung'));
// Offline gebliebene Ergebnisse nachsenden, sobald wieder Netz da ist
addEventListener('online', async () => {
  if (!klQueue().length || !(await dajeSb())) return;
  const q = klQueue();
  save('daje-klasse-queue-v1', []);
  q.forEach(b => sb.rpc('daje_lesson_report', b).then(({ error }) => error && save('daje-klasse-queue-v1', [...klQueue(), b])));
});

/* Lernende: Beendet die Lehrkraft die Sitzung, erscheint das nach wenigen Sekunden (Abfrage alle 10 s). */
let klEnded = false;
/* Live-Stand für Lernende (alle 5 s): beendet, gesperrt, angehalten, Nachricht, Countdown, neue Aufgaben, Meldung */
let klLive = { locked: false, message: '', timer: null, hand: false, blocked: false, seenMsg: '' };
function klEndedDialog() {
  klEnded = true;
  klCur.closed = true;
  const s = klStore();
  delete s.sessions[klCur.code];
  klSaveStore(s);
  klOverlay(null);
  let d = $('kl-ended');
  if (!d) {
    d = document.createElement('dialog');
    d.id = 'kl-ended';
    document.body.append(d);
  }
  d.innerHTML = `<div class="dialog-head"><h2>Sitzung beendet</h2></div><p><b>${esc(klCur.title || '')}</b></p><p>Deine Lehrkraft hat die Klassensitzung beendet. Deine Ergebnisse sind gespeichert. Du kannst die Übungen allein weiter üben.</p><button class="button primary" data-close="kl-ended" data-nav="start">Zur Startseite</button>`;
  document.querySelectorAll('dialog[open]').forEach(x => x !== d && x.close());
  d.showModal();
  klActive = null;
  klLiveBar();
}
// Vollbild-Hinweis: angehalten („Bitte nach vorne schauen“) oder gesperrt
function klOverlay(kind, text) {
  let o = $('kl-overlay');
  if (!kind) return o && o.remove();
  if (!o) {
    o = document.createElement('div');
    o.id = 'kl-overlay';
    o.setAttribute('role', 'alertdialog');
    o.setAttribute('aria-modal', 'true');
    document.body.append(o);
  }
  o.className = 'kl-overlay ' + kind;
  o.innerHTML =
    kind === 'locked'
      ? `<div class="kl-ov-in"><div class="kl-ov-ico" aria-hidden="true">👀</div><h2>Bitte nach vorne schauen</h2><p>${esc(text || 'Deine Lehrkraft möchte kurz etwas mit der ganzen Klasse besprechen. Gleich geht es weiter.')}</p></div>`
      : `<div class="kl-ov-in"><div class="kl-ov-ico" aria-hidden="true">⛔</div><h2>Du bist nicht mehr in dieser Sitzung</h2><p>${text ? 'Grund: ' + esc(text) : 'Deine Lehrkraft hat dich aus der Klassensitzung genommen.'}</p><p class="small">Sprich bitte mit deiner Lehrkraft. Du kannst die Übungen weiterhin allein üben.</p><button class="button secondary" data-kl-leave>Verstanden</button></div>`;
}
// Schmale Leiste unten: Countdown, Nachricht der Lehrkraft, Melden.
// Build 15 (L15-01): Die Leiste steht immer ÜBER den unteren Leisten der Seite (Korrigieren-Leiste, Tab-Leiste, Lücken-Leiste),
// nie darauf: klLivePlace misst sie und setzt den Abstand. Die Nachricht klappt nach 10 s zu einem Symbol zusammen
// (antippen = Text), Lernende können sie auch selbst einklappen. Ein Zusatz der Lehrkraft ist ein eigener Hinweis
// „Zusatzübung, freiwillig“ mit Ausblenden, keine dauerhafte Nachricht.
const klZusTitle = m => (/^Zusatzübung „(.+)“: freiwillig/.exec(String(m || '')) || [])[1] || '';
// Zusatz der Lehrkraft auf diesem Gerät merken (Feld zusatz in daje-klasse-v1): zählt nicht zu „erledigt“, steht als „freiwillig“
function klMerkZusatz(title) {
  const id = klCur.items.map(k => k.slice(2)).reverse().find(i => findTask(i)?.title === title);
  if (!id) return;
  const s = klStore();
  const me = s.sessions[klCur.code];
  klCur.zusatz = [...new Set([...(klCur.zusatz || []), id])];
  if (me) (me.zusatz = klCur.zusatz), klSaveStore(s);
  if (view === 'klasse') klPage();
}
function klLiveBar() {
  let bar = $('kl-livebar');
  const on = klCur?.participant && !klEnded && !klLive.blocked && (view === 'klasse' || (view === 'hoeruebung' && klActive === 'klasse'));
  if (!on) {
    document.body.style.removeProperty('--kl-live-pad');
    return bar && bar.remove();
  }
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'kl-livebar';
    bar.className = 'kl-livebar';
    document.body.append(bar);
  }
  const left = klLive.timer ? Math.max(0, Math.round((new Date(klLive.timer).getTime() - Date.now()) / 1000)) : null;
  const zus = klZusTitle(klLive.message);
  const msg = zus ? '' : klLive.message;
  const me = klStore().sessions[klCur.code] || {};
  const zusShown = zus && me.zusHid !== klLive.message;
  const open = msg && klLive.msgOpen === msg;
  const fokus = document.activeElement?.closest?.('#kl-livebar [data-kl-livefocus]')?.dataset.klLivefocus || '';
  bar.innerHTML =
    (open ? `<p class="kl-msg" role="status">${klIco('nachricht')}<span>${esc(msg)}</span><button type="button" class="kl-x" data-kl-msg="zu" data-kl-livefocus="zu" aria-label="Nachricht einklappen">×</button></p>` : '') +
    (zusShown ? `<p class="kl-zus" role="status"><span><b>Zusatzübung, freiwillig:</b> „${esc(zus)}“ – für alle, die fertig sind.</span><button type="button" class="kl-x" data-kl-zus-x aria-label="Hinweis ausblenden">×</button></p>` : '') +
    `<div class="kl-live-chips">${msg && !open ? `<button type="button" class="kl-msg-chip" data-kl-msg="auf" data-kl-livefocus="auf" aria-label="Nachricht der Lehrkraft zeigen">${klIco('nachricht')}<span>Nachricht</span></button>` : ''}${left !== null && Date.now() - new Date(klLive.timer).getTime() < 15000 ? `<span class="kl-timer${left <= 60 ? ' is-low' : ''}${left <= 0 ? ' is-over' : ''}" role="${left <= 0 ? 'status' : 'timer'}">${klIco('timer')}${left <= 0 ? 'Zeit ist um' : Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0')}</span>` : ''}<button class="kl-hand${klLive.hand ? ' is-up' : ''}" data-kl-hand data-kl-livefocus="hand" aria-pressed="${klLive.hand}">✋ ${klLive.hand ? 'Gemeldet' : 'Melden'}</button></div>`;
  if (fokus) bar.querySelector(`[data-kl-livefocus="${fokus}"]`)?.focus({ preventScroll: true }) || bar.querySelector('[data-kl-livefocus]')?.focus({ preventScroll: true });
  klLivePlace();
}
// Abstand nach unten: über der höchsten festen/haftenden Leiste in der unteren Bildhälfte (wie toastPlace in app.js)
function klLivePlace() {
  const bar = $('kl-livebar');
  if (!bar) return;
  const H = innerHeight;
  let bottom = 0;
  document.querySelectorAll('.tabbar, .checkbar, .listen-checkbar, .ws-bar, .wc-bar, .session-actions, #listening-form > .focus-nav, .ll-bar:not([hidden]), #ex-blatt:not([hidden]), .ex-mini:not([hidden])').forEach(b => {
    const cs = getComputedStyle(b);
    if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0 || !/fixed|sticky/.test(cs.position)) return;
    const r = b.getBoundingClientRect();
    if (!r.width || !r.height || r.top < H * 0.5 || r.top >= H) return;
    // nur, wenn sich die Leisten waagrecht überschneiden würden
    const lb = bar.getBoundingClientRect();
    if (r.right < lb.left || r.left > lb.right) return;
    bottom = Math.max(bottom, H - r.top);
  });
  bar.style.bottom = bottom ? Math.round(bottom + 8) + 'px' : '';
  document.body.style.setProperty('--kl-live-pad', Math.round((bottom ? bottom + 8 : 14) + bar.offsetHeight + 12) + 'px');
}
{
  let raf = 0;
  const later = () => raf || (raf = requestAnimationFrame(() => ((raf = 0), klLivePlace())));
  addEventListener('scroll', later, { passive: true });
  addEventListener('resize', later);
  window.visualViewport?.addEventListener('resize', later);
}
document.addEventListener('click', e => {
  const m = e.target.closest?.('[data-kl-msg],[data-kl-zus-x]');
  if (!m || !klCur) return;
  if (m.hasAttribute('data-kl-zus-x')) {
    const s = klStore();
    if (s.sessions[klCur.code]) (s.sessions[klCur.code].zusHid = klLive.message), klSaveStore(s);
    const r = klLiveBar();
    $('kl-livebar')?.querySelector('[data-kl-hand]')?.focus({ preventScroll: true });
    return r;
  }
  clearTimeout(klLive.msgT);
  klLive.msgOpen = m.dataset.klMsg === 'auf' ? klLive.message : null;
  klLiveBar();
});
setInterval(() => klLive.timer && klLiveBar(), 1000);
async function klCheckOpen() {
  // Build 13: nach einem Neuladen mitten in der Sitzung ist die Konto-Bibliothek noch nicht geladen: nachladen, dann prüfen.
  if (klCur?.participant && !klEnded && !sb && !klCheckOpen.laedt) {
    klCheckOpen.laedt = true;
    dajeSb().then(s => {
      klCheckOpen.laedt = false;
      if (s) klCheckOpen();
    });
  }
  if (!klCur?.participant || klEnded || !sb || document.visibilityState !== 'visible') return klLiveBar();
  if (view !== 'klasse' && !(view === 'hoeruebung' && klActive === 'klasse')) return klLiveBar();
  let st;
  try {
    const { data, error } = await sb.rpc('daje_lesson_state', { p_participant: klCur.participant, p_secret: klCur.secret });
    if (error) return; // offline oder Server nicht erreichbar: nichts ändern
    st = data;
  } catch (e) {
    return;
  }
  if (!st || typeof st !== 'object') return; // keine verwertbare Antwort: nichts ändern
  if (st.gone || st.open === false) return klEndedDialog();
  if (st.blocked) {
    klLive.blocked = true;
    klOverlay('blocked', st.block_reason);
    return klLiveBar();
  }
  klLive.blocked = false;
  // L15-23: Das Anhalte-Fenster zeigt keinen Zusatz-Hinweis (zwei Botschaften auf einmal)
  klOverlay(st.locked ? 'locked' : null, klZusTitle(st.message) ? '' : st.message);
  klLive.locked = !!st.locked;
  klLive.message = st.locked ? '' : st.message || '';
  // Build 14 (U14-14): nach Ablauf noch 15 s „Zeit ist um“ zeigen statt still zu verschwinden
  klLive.timer = st.timer_end && new Date(st.timer_end).getTime() > Date.now() - 15000 ? st.timer_end : null;
  klLive.hand = !!st.hand;
  // Von der Lehrkraft nachgeschobene Aufgaben übernehmen
  const items = Array.isArray(st.items) ? st.items : [];
  const added = items.filter(k => !klCur.items.includes(k));
  if (added.length || items.length !== klCur.items.length) {
    klStorePackages(st.packages);
    klCur.items = items;
    const s = klStore();
    if (s.sessions[klCur.code]) (s.sessions[klCur.code].items = items), klSaveStore(s);
    if (added.length) toast(klZusTitle(st.message) && added.length === 1 ? 'Neue Zusatzübung, freiwillig.' : added.length === 1 ? 'Neue Aufgabe von deiner Lehrkraft.' : added.length + ' neue Aufgaben von deiner Lehrkraft.');
    if (view === 'klasse') klPage();
  }
  if (klLive.message && klLive.message !== klLive.seenMsg) {
    klLive.seenMsg = klLive.message;
    const zus = klZusTitle(klLive.message);
    if (zus) klMerkZusatz(zus);
    else {
      // Build 15 (L15-01): neue Nachricht aufgeklappt, nach 10 s nur noch als Symbol (antippen = Text)
      klLive.msgOpen = klLive.message;
      clearTimeout(klLive.msgT);
      klLive.msgT = setTimeout(() => {
        if (klLive.msgOpen === klLive.message && !document.activeElement?.closest?.('#kl-livebar')) (klLive.msgOpen = null), klLiveBar();
      }, 10000);
    }
  }
  klLiveBar();
}
setInterval(klCheckOpen, 5000);
document.addEventListener('visibilitychange', klCheckOpen);
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-kl-hand],[data-kl-leave]');
  if (!b) return;
  if (b.hasAttribute('data-kl-leave')) {
    klOverlay(null);
    const s = klStore();
    delete s.sessions[klCur.code];
    klSaveStore(s);
    klCur = null;
    klActive = null;
    klLiveBar();
    return nav('start');
  }
  klLive.hand = !klLive.hand;
  klLiveBar();
  try {
    await sb.rpc('daje_lesson_hand', { p_participant: klCur.participant, p_secret: klCur.secret, p_up: klLive.hand });
  } catch (err) {}
});

/* Live-Leiste der Klassensitzung nach jedem Seitenwechsel aktualisieren; nach dem Beitreten sofort Stand holen */
{
  const baseRender2 = render;
  render = function () {
    const r = baseRender2.apply(this, arguments);
    setTimeout(klLiveBar, 0);
    return r;
  };
}

/* ===== Beamer · hell im Klassenzimmer, Esc sichtbar (Build 9, Lehrkraft: UI9-20, N20) =====
   Dunkle Flächen verlieren am Projektor im hellen Raum am meisten Kontrast (Schwarzwert steigt mit dem Umgebungslicht).
   Deshalb zeigt der Beamer standardmäßig hell, auch wenn das Gerät dunkel eingestellt ist; „Dunkel“ in der Leiste
   schaltet für den Beamer um (eigener Schlüssel daje-beamer-dunkel-v1). Nach dem Beenden gilt wieder die Einstellung
   des Geräts. Beenden mit Esc steht im Tooltip. */
(() => {
  const root = document.documentElement;
  const KEY = 'daje-beamer-dunkel-v1';
  const wantDark = () => {
    try {
      return localStorage.getItem(KEY) === '1';
    } catch {
      return false;
    }
  };
  let forced = false; // Darstellung nur für den Beamer gesetzt
  const on = () => root.classList.contains('is-beamer');
  function syncTheme() {
    const want = wantDark() ? 'dark' : 'light';
    if (on()) {
      if (root.dataset.theme !== want) {
        forced = true;
        root.dataset.theme = want;
      }
    } else if (forced) {
      forced = false;
      if (typeof applyLook === 'function') applyLook();
    }
  }
  function syncBar() {
    const bar = document.querySelector('.beamer-bar');
    if (!bar) return;
    const end = bar.querySelector('[data-beamer="end"]');
    if (end && !end.hasAttribute('aria-keyshortcuts')) {
      end.setAttribute('aria-keyshortcuts', 'Escape');
      end.title = 'Beamer beenden (Esc)';
    }
    let t = bar.querySelector('[data-bm-dark]');
    if (!t) {
      end?.insertAdjacentHTML('beforebegin', '<button type="button" data-bm-dark aria-pressed="false" title="Dunkle Darstellung am Beamer">Dunkel</button>');
      t = bar.querySelector('[data-bm-dark]');
    }
    if (t) t.setAttribute('aria-pressed', String(wantDark()));
  }
  new MutationObserver(() => {
    syncTheme();
    if (on()) syncBar();
  }).observe(root, { attributes: true, attributeFilter: ['class', 'data-theme'] });
  document.addEventListener('click', e => {
    if (!e.target.closest?.('[data-bm-dark]')) return;
    try {
      localStorage.setItem(KEY, wantDark() ? '0' : '1');
    } catch {}
    syncTheme();
    syncBar();
  });
})();

/* ===== Build 14 · Unterricht (7k-b14-unterricht) ===== */
// Aufgaben einer Klassensitzung für diese Person: mit gewählter Stufe nur diese Stufe und Übungen ohne Stufe (U14-11)
function klMyItems(me) {
  const items = Array.isArray(me?.items) ? me.items.filter(k => typeof k === 'string') : [];
  const st = me && me.stufe;
  if (!st || !klAlleStufen(me.title)) return items;
  const { kern } = klKernTeile(items, me.title);
  const of = k => (kern.has(k.slice(2)) ? 0 : KL_STUFE[findTask(k.slice(2))?.grammar?.difficulty] || 0);
  const mine = items.filter(k => !of(k) || of(k) === st);
  return new Set(items.map(of).filter(Boolean)).size > 1 && mine.length ? mine : items;
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-kl-stufe]');
  if (!b) return;
  if (view === 'aufgabe' && hwCurrent) {
    hwStufeSetzen(hwCurrent.code, Number(b.dataset.klStufe) || 0);
    hwPage();
    document.querySelector(`[data-kl-stufe="${Number(b.dataset.klStufe) || 0}"]`)?.focus({ preventScroll: true });
    return;
  }
  if (!klCur) return;
  klCur.stufe = Number(b.dataset.klStufe) || 0;
  const s = klStore();
  if (s.sessions[klCur.code]) (s.sessions[klCur.code].stufe = klCur.stufe), klSaveStore(s);
  klPage();
  document.querySelector(`[data-kl-stufe="${klCur.stufe}"]`)?.focus({ preventScroll: true });
});

/* U14-07: Aus der Übersicht direkt zur Übung („Öffnen“/„Zeigen“) bzw. mit „Lösungen am Beamer“ gleich mit Lösungen im
   Beamer; „Zur Sitzung“ (Beamer-Leiste) und der Zurück-Link führen in die Sitzung zurück. */
let klFrom = null; // Code der Sitzung, aus der eine Übung geöffnet wurde
function klBackBtn() {
  if (klFrom && view !== 'hoeruebung' && view !== 'sitzung') klFrom = null;
  const bar = document.querySelector('.beamer-bar');
  if (bar) {
    const want = !!klFrom && view === 'hoeruebung';
    const b = bar.querySelector('[data-kl-back]');
    if (want && !b) bar.insertAdjacentHTML('afterbegin', '<button type="button" data-kl-back>Zur Sitzung</button>');
    else if (!want && b) b.remove();
  }
  if (klFrom && view === 'hoeruebung') {
    const back = document.querySelector('#main .lesson-page > .back-link:not([data-kl-back])');
    if (back) back.outerHTML = '<button class="quiet back-link" data-kl-back>Zurück zur Sitzung</button>';
  }
}
{
  const baseRender3 = render;
  render = function () {
    const r = baseRender3.apply(this, arguments);
    klBackBtn();
    klBeamBar();
    return r;
  };
}
new MutationObserver(klBackBtn).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-kl-ex],[data-kl-back],[data-kl-beamview],[data-kl-reveal],[data-kl-runde],[data-kl-schule]');
  if (!b) return;
  if (b.hasAttribute('data-kl-schule')) return klSchuleDialog();
  if (b.hasAttribute('data-kl-beamview')) return document.getElementById('beamer-open')?.click();
  if (b.dataset.klReveal) {
    klRevealed.add(b.dataset.klReveal);
    return klDashPage();
  }
  if (b.hasAttribute('data-kl-runde')) return klRundeOpen();
  if (b.hasAttribute('data-kl-back')) {
    if (!klFrom) return;
    klTeach = klFrom;
    klFrom = null;
    if (typeof teacherKeyVisible !== 'undefined') teacherKeyVisible = false;
    return nav('sitzung');
  }
  const x = findTask(b.dataset.klEx);
  if (!x) return;
  const mitLoesung = !!b.dataset.klKey;
  klFrom = klTeach;
  if (typeof teacherKeyVisible !== 'undefined') teacherKeyVisible = mitLoesung;
  openListening(x.id);
  if (mitLoesung && !klBeam()) document.getElementById('beamer-open')?.click();
  requestAnimationFrame(() => {
    klBackBtn();
    // „Lösungen am Beamer“: zur ersten Stelle mit vielen Fehlern
    if (mitLoesung && typeof window.bmZurAufgabe === 'function') window.bmZurAufgabe();
  });
});

/* U14-06 · Fehler-Runde (Peer Instruction): je Fehlerstelle ein Bild ohne Lösung – Satz, häufige falsche Antwort,
   „Was stimmt hier nicht? Besprecht es zu zweit.“ –, dann deckt Leertaste/Antippen die Lösung auf, → nächste Stelle.
   Liegt als Fenster über der Sitzung: QR-Code für Nachzügler und Lösungen sind nie gleichzeitig zu sehen. */
let klRunde = null; // { i, shown }
function klRundeOpen() {
  if (!(klDashData?.hard || []).length) return;
  klRunde = { i: 0, shown: false };
  let d = $('kl-runde');
  if (!d) {
    d = document.createElement('dialog');
    d.id = 'kl-runde';
    d.className = 'kl-runde';
    d.setAttribute('aria-labelledby', 'kl-runde-h');
    document.body.append(d);
    d.addEventListener('keydown', e => {
      if (!klRunde) return;
      if ([' ', 'Enter', 'ArrowRight', 'PageDown'].includes(e.key)) {
        e.preventDefault();
        klRundeStep(1);
      } else if (['ArrowLeft', 'PageUp'].includes(e.key)) {
        e.preventDefault();
        klRundeStep(-1);
      }
    });
    d.addEventListener('click', e => {
      const b = e.target.closest('[data-runde]');
      if (!b) return;
      if (b.dataset.runde === 'zu') return d.close();
      klRundeStep(b.dataset.runde === 'zurueck' ? -1 : 1);
    });
    d.addEventListener('close', () => (klRunde = null));
  }
  klRundeShow();
  if (!d.open) d.showModal();
  d.querySelector('[data-runde="weiter"]')?.focus();
}
function klRundeStep(dir) {
  const hard = klDashData?.hard || [];
  if (!klRunde) return;
  if (dir > 0 && !klRunde.shown) {
    klRunde.shown = true;
    klRevealed.add(hard[klRunde.i]?.key);
  } else {
    const i = klRunde.i + dir;
    if (i < 0) return;
    if (i >= hard.length) return $('kl-runde').close();
    klRunde = { i, shown: klRevealed.has(hard[i].key) && dir < 0 };
  }
  klRundeShow();
  $('kl-runde').querySelector('[data-runde="weiter"]')?.focus();
}
function klRundeShow() {
  const hard = klDashData?.hard || [];
  const o = hard[klRunde.i];
  const d = $('kl-runde');
  if (!o || !d) return;
  const lang = esc(o.t.x.language);
  const qi = o.t.x.questions.indexOf(o.q);
  const where = o.info ? `${o.info.kind} ${o.info.no}` : `Aufgabe ${qi + 1}`;
  const ctx = o.info ? o.info.ctx : String(plainRich(o.q.prompt)).slice(0, 140);
  const sol = o.info ? o.info.sol : typeof solutionText === 'function' ? solutionText(o.q) : '';
  const top = Object.entries(o.wrong).sort((a, b) => b[1] - a[1])[0];
  const last = klRunde.i === hard.length - 1;
  d.innerHTML = `<div class="kl-runde-in">
    <p class="kl-runde-eyebrow"><span>Fehler-Runde</span> · <span>Stelle ${klRunde.i + 1} von ${hard.length}</span> · ${esc(o.t.x.title)}</p>
    <h2 id="kl-runde-h" class="kl-runde-where">${esc(where)}</h2>
    <p class="kl-runde-ctx" lang="${lang}">${esc(ctx)}</p>
    ${top ? `<p class="kl-runde-wrong"><span>Häufige Antwort:</span> <q lang="${lang}">${esc(top[0])}</q></p>` : ''}
    ${klRunde.shown ? `<p class="kl-runde-sol"><span>Richtig:</span> <b lang="${lang}">${esc(sol)}</b></p><p class="kl-runde-n">${o.n - o.ok} von ${o.n} falsch</p>` : `<p class="kl-runde-ask">${top ? 'Was stimmt hier nicht? Besprecht es zu zweit.' : 'Wie heißt es richtig? Besprecht es zu zweit.'}</p>`}
    <div class="kl-runde-act"><button type="button" class="button secondary" data-runde="zurueck"${klRunde.i === 0 ? ' disabled' : ''}>Zurück</button><button type="button" class="button primary" data-runde="weiter">${klRunde.shown ? (last ? 'Fertig' : 'Nächste Stelle') : 'Lösung zeigen'}</button><button type="button" class="button secondary" data-runde="zu">Beenden</button></div>
    <p class="kl-runde-keys small">Leertaste: ${klRunde.shown ? 'weiter' : 'Lösung zeigen'} · ← zurück · Esc beenden</p>
  </div>`;
}

/* U14-13 · Für Schulleitung und Datenschutz: Tatsachen aus dem Code, Offenes als „zu klären“ (keine Rechtsauskunft).
   Build 15 (L15-12 … L15-15): Aussagen genauer (Beamer-Ansicht statt „nie“, technischer Zugriff von Betreiber und Hoster,
   Löschung „vorgesehen“), ergänzt um Auslieferung über GitHub Pages, Supabase als Hoster, freiwillige Konten Lernender und
   Rechte der Betroffenen. Ohne Konto erreichbar (Startseite Lehrkräfte, „Mit Klasse teilen“, Rechtliches) und druckbar. */
const KL_SCHULE = [
  ['Ohne Klassensitzung', 'Üben, Arbeitsblätter, Beamer und der Link ohne Anmeldung übertragen keine Lerndaten. Lernstand und Antworten bleiben auf dem Gerät.'],
  ['Auslieferung der App', 'Die Web-App kommt über GitHub Pages (GitHub). Wer daje oder den QR-Code öffnet, überträgt dabei technisch die IP-Adresse an diesen Hoster; sie kann in dessen Server-Protokollen stehen. Ohne Konto lädt daje höchstens alle 6 Stunden redaktionelle Korrekturen von Supabase, ohne Personenbezug im Inhalt (auch dabei wird die IP-Adresse übertragen). In der iOS-App liegen die Dateien auf dem Gerät.'],
  ['Lernende in Sitzungen', 'Kein Konto. Beim Beitritt nur ein Name (höchstens 40 Zeichen; Vorname oder Spitzname genügt, Pseudonyme sind möglich).'],
  ['Was übertragen wird', 'Je Übung: erledigt/begonnen, richtig von gesamt, Zahl der Versuche, Eingaben in Lücken und Sätzen (gekürzt auf 300 Zeichen), dazu „zuletzt aktiv“ und Meldungen (✋). Längere Texte aus offenen Aufgaben werden nicht übertragen.'],
  ['Wer es sieht', 'In der App nur die Lehrkraft, die die Sitzung angelegt hat (freigeschaltetes Konto). Technisch haben außerdem der Betreiber (Administration der Datenbank) und der Hoster Supabase Zugriff. In der Beamer-Ansicht zeigt daje keine Namen. Die eigene Ansicht der Lehrkraft zeigt Namen: Wird das Gerät gespiegelt, sieht die Klasse sie. Nach „Beamer beenden“ bleiben sie zugeklappt, bis die Lehrkraft „Namen zeigen“ wählt.'],
  ['Hoster', 'Supabase (Datenbank und Anmeldung), Projekt in der Region eu-central-1 (Frankfurt). Rolle als Auftragsverarbeiter, Firmensitz von Supabase und Grundlage für mögliche Übermittlungen in Drittländer: zu klären.'],
  ['Wie lange', 'Löschung nach 30 Tagen vorgesehen: Ein täglicher Löschlauf ist eingerichtet, ob er in der Datenbank läuft, ist noch nicht geprüft. Die Lehrkraft kann eine Sitzung jederzeit früher löschen oder einzelne Personen entfernen.'],
  ['Lehrkraft', 'Konto mit E-Mail-Adresse, Name und Schule (für die Freischaltung). Die Freischaltung für Klassensitzungen macht die Redaktion von Hand.'],
  ['Konten für Lernende', 'Freiwillig und für Klassensitzungen nicht nötig: E-Mail-Adresse, Passwort, Name und eine Kopie des Lernstands, damit er auf allen Geräten gleich ist. Bei der Anmeldung steht „Unter 16: nur mit Einverständnis deiner Eltern“. Konto und Lernstand lassen sich in der App löschen.'],
  ['Rechte der Betroffenen', 'Auskunft, Berichtigung und Löschung: Lernende wenden sich an ihre Lehrkraft. Sie kann Namen ändern, Personen mit ihren Ergebnissen entfernen oder die Sitzung löschen. Lernende selbst können Sitzungsdaten in der App weder einsehen noch löschen. Anfragen an den Anbieter: <a href="mailto:hallo@theisapps.de">hallo@theisapps.de</a>. Ein fester Ablauf (Fristen, wer antwortet) ist zu klären.'],
  ['Zu klären', 'Wer verantwortlich ist (Schule oder Anbieter), ob ein Vertrag zur Auftragsverarbeitung (Art. 28 DSGVO) nötig ist und angeboten wird, Eintrag ins Verzeichnis der Verarbeitungstätigkeiten der Schule, Unterlagen von GitHub und Supabase (Protokolle, Speicherdauer, Übermittlung). Fragen an den Anbieter: <a href="mailto:hallo@theisapps.de">hallo@theisapps.de</a>.']
];
function klSchuleHTML() {
  return `<p class="muted small">Was daje bei Klassensitzungen verarbeitet – so, wie es die App heute tut (Stand: Build 15). Keine Rechtsauskunft; bitte mit der Schulleitung bzw. der oder dem Datenschutzbeauftragten klären, ob die Schule daje freigibt.</p>
    <dl class="kl-schule-list">${KL_SCHULE.map(([t, b]) => `<div class="kl-schule-row"><dt>${t}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
}
function klSchuleDialog() {
  let d = $('kl-schule');
  if (!d) {
    d = document.createElement('dialog');
    d.id = 'kl-schule';
    d.className = 'kl-schule';
    d.setAttribute('aria-labelledby', 'kl-schule-h');
    document.body.append(d);
  }
  d.innerHTML = `<div class="dialog-head"><h2 id="kl-schule-h">Für Schulleitung und Datenschutz</h2><button class="button secondary" data-close="kl-schule">Schließen</button></div>
    ${klSchuleHTML()}
    <div class="kl-row-act kl-schule-act"><button type="button" class="button secondary" data-kl-schule-druck>Drucken</button></div>`;
  if (!d.open) d.showModal();
}
/* Build 33 · Druck (WP12): Schulleitungsblatt und Einzelansicht (Elterngespräch) im theis-Druck – dieselbe Vorschau wie die
   Arbeitsblätter (A4-Seiten, theis-Logo und © 2026 unten, „Seite n von N“, schwarz-weiß, ohne Emoji), mit Drucken/PDF/Word. */
const klDruckZeile = ([t, b]) => `<li class="kl-dz"><b>${esc(t)}</b><div>${String(b).replace(/\s*\(✋\)/g, ' (Handzeichen)').replace(/✋/g, 'Handzeichen')}</div></li>`;
function klSchuleDruck() {
  document.querySelectorAll('dialog[open]').forEach(d => d.close());
  docCurrent = { kind: 'schule' };
  const paper = `<div class="hb kl-druck" lang="de" data-l="de" data-name=""><header class="hb-top"><b>daje · Klassensitzungen</b><span>Information</span></header>
    <h1>Informationen für Schulleitung und Datenschutz</h1>
    <ol class="hb-list"><li class="hb-note kl-dz-intro">Was daje bei Klassensitzungen verarbeitet – so, wie es die App heute tut. Keine Rechtsauskunft; bitte mit der Schulleitung bzw. der oder dem Datenschutzbeauftragten klären, ob die Schule daje freigibt.</li>${KL_SCHULE.map(klDruckZeile).join('')}</ol>
    <footer class="hb-src"><p>Stand: ${esc(new Date().toLocaleDateString('de-DE'))} · ausführlich: Datenschutzerklärung, ${esc(String(typeof LEGAL !== 'undefined' && LEGAL.datenschutz ? LEGAL.datenschutz : 'https://theisapps.de/datenschutz.html').replace(/^https:\/\//, ''))} · Kontakt: hallo@theisapps.de</p></footer>
    ${docFooter()}</div>`;
  dlgShow({ title: 'Schulleitung und Datenschutz', side: dlgBlock('Gestaltung', dlgDesigns()), paper });
}
document.addEventListener('click', e => {
  if (!e.target.closest?.('[data-kl-schule-druck]')) return;
  klSchuleDruck();
});
/* Einzelansicht einer Person drucken: Inhalt der Ansicht (nur diese Person) als Blatt */
function klSoloDruck() {
  const v = document.querySelector('#main .kl-solo');
  if (!v) return window.print();
  docCurrent = { kind: 'solo' };
  const name = v.querySelector('.kl-head h1')?.textContent || '';
  const meta = v.querySelector('.kl-head .eyebrow')?.textContent.replace(/^Einzelansicht · /, '') || '';
  const sum = v.querySelector('.kl-summary')?.textContent || '';
  const tasks = [...v.querySelectorAll('.kl-solo-task')]
    .map(li => {
      const c = li.cloneNode(true);
      c.className = 'kl-dt';
      return c.outerHTML;
    })
    .join('');
  const paper = `<div class="hb kl-druck" lang="de" data-l="de" data-name=""><header class="hb-top"><b>${esc(meta)}</b><span>Einzelansicht</span></header>
    <h1>${esc(name)}</h1>
    <ol class="hb-list"><li class="hb-note kl-dz-intro">${esc(sum)} · Gezeigt werden nur falsche und offene Antworten. · Nur diese Person: keine anderen Namen, keine Werte der Klasse, kein Vergleich.</li>${tasks}</ol>
    <footer class="hb-src"><p>Beobachtete Antworten dieser Sitzung, keine Note und keine Leistungsdiagnose.</p></footer>
    ${docFooter()}</div>`;
  dlgShow({ title: name ? 'Einzelansicht · ' + name : 'Einzelansicht', side: dlgBlock('Gestaltung', dlgDesigns()), paper });
}
{
  const relayout = dlgRelayout;
  dlgRelayout = function () {
    if (docCurrent && docCurrent.kind === 'schule') return klSchuleDruck();
    if (docCurrent && docCurrent.kind === 'solo') return klSoloDruck();
    return relayout.apply(this, arguments);
  };
}
