'use strict';
/*
 * daje-Konto (optional) über Supabase: Üben geht immer ohne Konto. Mit Konto
 *  - wird der Lernstand gespeichert und auf allen Geräten abgeglichen (Tabelle daje_progress),
 *  - können Lehrkräfte Klassensitzungen mit kurzem Link anlegen und den Stand sehen (klasse.js),
 *  - können Administratoren jede Übung sofort für alle bearbeiten oder entfernen (Tabelle daje_overrides).
 * Datenbank: Supabase-Projekt „forza“, eigene Tabellen mit Präfix daje_ (Zugriffsregeln siehe UEBERGABE-OPUS.md).
 * Ohne Netz oder ohne Supabase-Bibliothek läuft alles wie bisher lokal weiter.
 */
const SB_URL = 'https://holpayuwppblpupcgulo.supabase.co';
const SB_KEY = 'sb_publishable_XTGeidk-j1CEWZT6cxpR2w_QVwoYAbo'; // öffentlicher Schlüssel (nur mit Zugriffsregeln nutzbar)
const ACC = { user: null, admin: false, syncing: false, lastSync: null, error: '', canDelete: false };
/* Konto löschen (Apple 5.1.1(v), DSGVO Art. 17): braucht die Funktionen aus supabase/migrations/20261228_daje_konto_loeschen.sql.
   true = Knopf immer zeigen. Bei false fragt die App nach der Anmeldung einmal daje_delete_account_ready() ab und zeigt
   den Knopf nur, wenn die Migration eingespielt ist; sonst steht dort der Weg per E-Mail. Siehe uebergabe/KONTO-LOESCHEN.md. */
const ACCOUNT_DELETE_READY = false;
const accDeleteReady = () => ACCOUNT_DELETE_READY || ACC.canDelete === true;
let accView = ''; // '' = Kontoübersicht, 'delete' = Konto löschen (Bestätigung)
let accLoginKept = false; // nach dem Löschen: Anmeldung bleibt, weil eine andere theis-App sie nutzt
let sb = null;
// „Angemeldet bleiben“ abgewählt: Die Sitzung gilt nur, solange der Browser-Tab offen ist.
// Beim nächsten Start ohne Tab-Markierung wird die gespeicherte Sitzung vor dem Verbinden entfernt.
try {
  if (localStorage.getItem('daje-auth-kurz') === '1' && !sessionStorage.getItem('daje-auth-tab')) {
    localStorage.removeItem('daje-auth-v1');
    localStorage.removeItem('daje-auth-kurz');
  }
} catch (e) {}
/* Build 13 (UI13-08, Datensparsamkeit Art. 25 DSGVO): Die Supabase-Bibliothek (218 KB) wird erst geladen, wenn sie gebraucht
   wird: bei gespeicherter Anmeldung oder Rückkehr aus einer Konto-E-Mail sofort beim Start, sonst erst beim Öffnen des
   Kontos oder einer Klassensitzung. Ohne Konto spricht daje beim Start deshalb nicht mit dem Server (Ausnahme: die
   Korrekturen der Redaktion, siehe ovrFetch). dajeSb() liefert die Verbindung (oder null ohne Netz bzw. Bibliothek). */
const SB_LIB = 'vendor/supabase-2.117.2.js';
let sbLaden = null;
let sbFehler = false; // letzter Ladeversuch gescheitert (z. B. offline im Browser ohne gespeicherte Fassung)
function sbErzeugen() {
  if (sb || EMBED || !window.supabase) return sb;
  try {
    sb = window.supabase.createClient(SB_URL, SB_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'daje-auth-v1' }
    });
  } catch (e) {
    sb = null;
  }
  if (sb) sbStart();
  return sb;
}
function dajeSb() {
  if (sb) return Promise.resolve(sb);
  if (EMBED) return Promise.resolve(null);
  if (!sbLaden)
    sbLaden = dajeSkript(SB_LIB)
      .then(sbErzeugen, () => null)
      .then(s => {
        sbFehler = !s;
        sbLaden = null;
        if (!s && $('acc-dialog')?.open && !ACC.user) showTheisAccountSb();
        return s;
      });
  return sbLaden;
}
/* Gespeicherte Anmeldung (auch einer anderen theis-App mit demselben Schlüssel) oder Anmelde-Rückkehr in der Adresse. */
/* Build 27 (F26-01/F26-12): Nur eine gespeicherte Anmeldung mit gültiger Form zählt. Ein kaputter Wert in daje-auth-v1
   (Zahl, Text, Liste – keine Anmeldung, nur Datenmüll) wird entfernt; sonst lud daje die Bibliothek, sprach mit dem
   Server und die Bibliothek warf „Cannot create property 'user' on number“. Schlüssel anderer theis-Apps bleiben. */
const sbSitzungOk = v => {
  try {
    const x = JSON.parse(v);
    return !!x && typeof x === 'object' && !Array.isArray(x) && (typeof x.refresh_token === 'string' || typeof x.access_token === 'string' || !!x.currentSession);
  } catch (e) {
    return false;
  }
};
try {
  const v = localStorage.getItem('daje-auth-v1');
  if (v !== null && !sbSitzungOk(v)) localStorage.removeItem('daje-auth-v1');
} catch (e) {}
const sbGleichNoetig = () => {
  try {
    if (Object.keys(localStorage).some(k => (k === 'daje-auth-v1' || /^sb-[a-z0-9]+-auth-token$/.test(k)) && sbSitzungOk(localStorage.getItem(k)))) return true;
  } catch (e) {}
  return /[#&?](access_token|refresh_token|error_description|token_hash|code)=|type=(recovery|signup|invite|magiclink)/.test(location.hash + location.search);
};
if (!EMBED && sbGleichNoetig()) dajeSb();
const accName = () => ACC.user?.user_metadata?.first_name || (ACC.user?.email || '').replace(/@.*/, '');

/* ---------- Lernstand abgleichen ---------- */
// Diese Einträge im Browser bilden den Lernstand (Profile, Karteikarten, eigene Übungen, Mappe, Trainer).
const SYNC_KEYS = ['sprachtrainer-profiles-v2', 'ecco-progress-v1', 'ripassa-editor-v1', 'daje-arbeitsblatt-v1', 'daje-geteilt-v1', 'daje-verben-fehler-v1', 'daje-zahlen-v1', 'daje-wuerfel-v1', 'daje-klasse-v1', 'daje-cils-v1', 'daje-pruefung-v1', 'daje-esami-v1', 'daje-uebtage-v1', 'daje-mappen-frueher-v1'];
/* Später hinzugekommene Schlüssel: fehlen sie in einem älteren Kontostand, bleibt der Gerätestand erhalten (Build 8). */
const SYNC_KEYS_NEU = ['daje-uebtage-v1', 'daje-mappen-frueher-v1'];
const SYNC_META = 'daje-sync-v1';
const syncMeta = () => {
  try {
    return JSON.parse(localStorage.getItem(SYNC_META) || '{}') || {};
  } catch (e) {
    return {};
  }
};
const syncMetaSave = m => {
  try {
    Storage.prototype.setItem.call(localStorage, SYNC_META, JSON.stringify(m));
  } catch (e) {}
};
function syncSnapshot() {
  const data = {};
  SYNC_KEYS.forEach(k => {
    const v = localStorage.getItem(k);
    if (v !== null) data[k] = v;
  });
  return data;
}
const hasLocalProgress = () => {
  const d = syncSnapshot();
  return Object.keys(d).some(k => k !== 'daje-wuerfel-v1' && d[k] && d[k].length > 30);
};
/* Jede Änderung am Lernstand merken und kurz danach hochladen. */
{
  const set = Storage.prototype.setItem;
  let timer = null;
  Storage.prototype.setItem = function (k, v) {
    set.call(this, k, v);
    if (this === localStorage && SYNC_KEYS.includes(k) && ACC.user) {
      const m = syncMeta();
      if (!m.dirty) syncMetaSave({ ...m, dirty: true });
      clearTimeout(timer);
      timer = setTimeout(syncPush, 4000);
    }
  };
}
async function syncPush() {
  if (!sb || !ACC.user) return;
  const updated_at = new Date().toISOString();
  ACC.syncing = true;
  const { error } = await sb.from('daje_progress').upsert({ user_id: ACC.user.id, data: syncSnapshot(), updated_at });
  ACC.syncing = false;
  if (error) {
    ACC.error = 'Speichern im Konto gerade nicht möglich. Dein Lernstand bleibt auf diesem Gerät.';
    return accRefresh();
  }
  ACC.error = '';
  ACC.lastSync = updated_at;
  syncMetaSave({ user: ACC.user.id, at: updated_at, dirty: false });
  accRefresh();
}
/* Build 27 (F26-01): Form je Schlüssel. Ein Wert aus dem Konto, der nicht passt (kein JSON, Zahl statt Liste …), wird nicht
   übernommen – der Stand auf dem Gerät bleibt dann, wie er ist (nichts überschrieben, nichts gelöscht). */
const SYNC_LISTEN = ['daje-geteilt-v1', 'daje-mappen-frueher-v1'];
const syncFormOk = (k, s) => {
  try {
    const v = JSON.parse(s);
    if (!v || typeof v !== 'object') return false;
    return SYNC_LISTEN.includes(k) ? Array.isArray(v) : !Array.isArray(v);
  } catch (e) {
    return false;
  }
};
function syncApply(data) {
  const set = Storage.prototype.setItem;
  if (!data || typeof data !== 'object') return;
  SYNC_KEYS.forEach(k => {
    if (typeof data[k] === 'string') {
      if (syncFormOk(k, data[k])) set.call(localStorage, k, data[k]);
    } else if (data[k] === undefined || data[k] === null) {
      if (!SYNC_KEYS_NEU.includes(k)) localStorage.removeItem(k);
    }
  });
}
/* Nach dem Anmelden: Konto und Gerät zusammenführen, ohne etwas ungefragt zu überschreiben. */
async function syncPull({ interactive = false } = {}) {
  if (!sb || !ACC.user) return;
  const { data: row, error } = await sb.from('daje_progress').select('data, updated_at').eq('user_id', ACC.user.id).maybeSingle();
  if (error) {
    ACC.error = 'Konto gerade nicht erreichbar. Du übst lokal weiter.';
    return accRefresh();
  }
  const m = syncMeta();
  const sameUser = m.user === ACC.user.id;
  if (!row) return syncPush(); // erstes Mal: dieses Gerät ins Konto
  const cloudNewer = !sameUser || !m.at || row.updated_at > m.at;
  if (!cloudNewer) {
    if (m.dirty) syncPush();
    return accRefresh();
  }
  const localChanged = sameUser ? !!m.dirty : hasLocalProgress();
  if (!localChanged) {
    syncApply(row.data || {});
    syncMetaSave({ user: ACC.user.id, at: row.updated_at, dirty: false });
    location.reload();
    return;
  }
  // Beides hat sich geändert: nachfragen.
  syncChoose(row, interactive);
}
function syncChoose(row) {
  const d = accDialog();
  // Nach der Anmeldung steht der Dialog noch im Anmelde-Aussehen (is-auth: ohne Innenabstand) – hier ein normales Fenster.
  d.classList.remove('is-auth');
  d.innerHTML = `<div class="dialog-head"><h2 id="acc-title">Welchen Lernstand behalten?</h2></div>
    <p>In deinem Konto liegt ein Lernstand von ${new Date(row.updated_at).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' })}. Auf diesem Gerät gibt es auch einen.</p>
    <div class="acc-choice"><button class="button primary" data-acc="take-cloud">Lernstand aus dem Konto laden</button><small>ersetzt den Stand auf diesem Gerät</small></div>
    <div class="acc-choice"><button class="button secondary" data-acc="take-device">Diesen Geräte-Stand ins Konto übernehmen</button><small>ersetzt den Stand im Konto</small></div>`;
  d._row = row;
  if (!d.open) d.showModal();
}

/* ---------- Übungen bearbeiten (Administratoren): Überschreibungen für alle ---------- */
const OVR_CACHE = 'daje-overrides-cache-v1';
let ovrApplied = new Map();
function ovrApply(rows) {
  let changed = false;
  (rows || []).forEach(r => {
    const key = r.id + '|' + r.updated_at;
    if (ovrApplied.get(r.id) === key) return;
    ovrApplied.set(r.id, key);
    changed = true;
    const i = STOCK_PACKAGES.findIndex(x => x.id === r.id);
    const ri = STOCK_REMOVED.indexOf(r.id);
    if (r.removed) {
      if (ri < 0) STOCK_REMOVED.push(r.id);
      return;
    }
    if (ri >= 0) STOCK_REMOVED.splice(ri, 1);
    const v = TheisContent.validatePackage(r.payload);
    if (!v.ok) return;
    if (i >= 0) STOCK_PACKAGES[i] = v.value;
    else STOCK_PACKAGES.push(v.value);
  });
  return changed;
}
function ovrLoadCache() {
  try {
    ovrApply(JSON.parse(localStorage.getItem(OVR_CACHE) || '[]'));
  } catch (e) {}
}
/* Korrekturen der Redaktion holen (Build 13, UI13-08/Art. 25 DSGVO). Sie gelten für alle, auch ohne Konto (z. B. eine
   falsche Lösung verbessert oder eine Übung aus rechtlichen Gründen entfernt), deshalb bleibt die Abfrage auch ohne Konto.
   Aber: nicht mehr während des Starts, sondern in einer Ruhepause danach, höchstens alle 6 Stunden je Gerät (sofort nach
   der Anmeldung als Administrator), ohne Supabase-Bibliothek, ohne Cookies und ohne Referrer. Gesendet wird nur der
   öffentliche Schlüssel; keine Kennung des Geräts oder der Person. Mit Anmeldung wie bisher über die Sitzung. */
const OVR_AT = 'daje-overrides-zeit-v1';
const OVR_ABSTAND = 6 * 3600e3;
async function ovrFetch(force) {
  if (EMBED) return;
  let last = 0;
  try {
    last = Number(localStorage.getItem(OVR_AT)) || 0;
  } catch (e) {}
  if (!force && Date.now() - last < OVR_ABSTAND && Date.now() >= last) return;
  let data = null;
  try {
    if (sb && ACC.user) {
      const r = await sb.from('daje_overrides').select('id, kind, payload, removed, updated_at');
      if (r.error) return;
      data = r.data;
    } else {
      const r = await fetch(SB_URL + '/rest/v1/daje_overrides?select=id,kind,payload,removed,updated_at', {
        headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY },
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        cache: 'no-store'
      });
      if (!r.ok) return;
      data = await r.json();
    }
  } catch (e) {
    return; // ohne Netz: der gespeicherte Stand (ovrLoadCache) gilt weiter
  }
  if (!Array.isArray(data)) return;
  try {
    localStorage.setItem(OVR_CACHE, JSON.stringify(data));
    localStorage.setItem(OVR_AT, String(Date.now()));
  } catch (e) {}
  if (ovrApply(data)) accRerender();
}
/* Aktuelle Ansicht neu zeichnen, ohne Eingaben zu verlieren (Antworten liegen im Lernstand). */
function accRerender() {
  if (session || view === 'redaktion') return;
  if (view === 'hoeruebung' && currentLesson()) return renderListening();
  render();
}
async function ovrSave(pkg, removed = false) {
  const row = { id: pkg.id, kind: pkg.kind, payload: removed ? null : pkg, removed, updated_at: new Date().toISOString(), updated_by: ACC.user.id };
  const { error } = await sb.from('daje_overrides').upsert(row);
  if (error) throw new Error(error.message);
  ovrApply([row]);
  try {
    const list = JSON.parse(localStorage.getItem(OVR_CACHE) || '[]').filter(x => x.id !== row.id);
    list.push(row);
    localStorage.setItem(OVR_CACHE, JSON.stringify(list));
  } catch (e) {}
}
async function ovrReset(id) {
  const { error } = await sb.from('daje_overrides').delete().eq('id', id);
  if (error) throw new Error(error.message);
  try {
    localStorage.setItem(OVR_CACHE, JSON.stringify(JSON.parse(localStorage.getItem(OVR_CACHE) || '[]').filter(x => x.id !== id)));
  } catch (e) {}
  location.reload();
}
const ovrHas = id => ovrApplied.has(id);
/* Im Editor: „Sofort für alle speichern“ (nur Administratoren, angemeldet) */
{
  const baseForm = editorFormHTML;
  editorFormHTML = function (item) {
    const html = baseForm(item);
    if (!ACC.admin) return html;
    const id = edId(item);
    return (
      `<section class="publish-box sb-live ed-box" id="sb-live"><h3>Für alle veröffentlichen</h3>
      <p class="small muted">Du bist als Administrator angemeldet. Änderungen gelten sofort für alle, ohne neuen Seiten-Build.</p>
      <div class="ki-actions"><button class="button primary" type="button" data-sb-live="save">Sofort für alle speichern</button>${liveIsPublic(id) || ovrHas(id) ? '<button class="button secondary danger" type="button" data-sb-live="remove">Für alle entfernen</button>' : ''}${ovrHas(id) ? '<button class="quiet" type="button" data-sb-live="reset">Zur ursprünglichen Fassung zurück</button>' : ''}</div>
      <p class="small" id="sb-live-msg" role="status"></p></section>` + html
    );
  };
}
async function sbLive(action) {
  const msg = $('sb-live-msg');
  const item = edItem();
  if (!item || !ACC.admin) return;
  try {
    if (action === 'reset') {
      if (!(await dajeFrage({ titel: 'Bearbeitung verwerfen?', text: 'Die bearbeitete Fassung wird verworfen; alle sehen wieder die ursprüngliche.', ok: 'Verwerfen', destruktiv: true }))) return;
      return ovrReset(edId(item));
    }
    if (action === 'remove') {
      const x = item.payload || item.draft;
      if (!(await dajeFrage({ titel: 'Aus dem Katalog nehmen?', text: '„' + x.title + '“ verschwindet für alle aus dem Katalog. Deine Fassung in der Redaktion bleibt.', ok: 'Entfernen', destruktiv: true }))) return;
      msg.textContent = 'Wird entfernt …';
      await ovrSave(x, true);
      msg.textContent = 'Entfernt ✓ Die Übung ist für alle aus dem Katalog verschwunden.';
      return;
    }
    const v = edCommit();
    if (!v.ok) return (msg.textContent = 'Die Übung ist noch nicht fertig: Bitte die Punkte oben unter „noch offen“ ergänzen.');
    if (item.payload.grammar?.origin === 'original') return (msg.textContent = 'Unverändert übernommene Buchübungen und fremde Texte bleiben privat.');
    msg.textContent = 'Wird gespeichert …';
    await ovrSave(item.payload);
    if (item.status !== 'published') {
      item.status = 'published';
      saveEditorState();
    }
    msg.textContent = 'Gespeichert ✓ Alle sehen jetzt diese Fassung.';
  } catch (e) {
    msg.textContent = 'Nicht gespeichert: ' + e.message;
  }
}
/* Bearbeiten-Knopf bei jeder Übung (Administratoren), auch in der Ansicht für Lernende. */
{
  const baseListen = renderListening;
  renderListening = function () {
    const r = baseListen.apply(this, arguments);
    const x = currentLesson();
    if (ACC.admin && x && !/^wf-/.test(x.id) && !isTeacher()) {
      document.querySelector('.lesson-head')?.insertAdjacentHTML('beforeend', `<button class="button secondary acc-edit" data-live-edit="${esc(x.id)}">Bearbeiten</button>`);
    }
    return r;
  };
}

/* ---------- Anmelden, Registrieren, Konto ---------- */
function accDialog() {
  let d = $('acc-dialog');
  if (!d) {
    d = document.createElement('dialog');
    d.id = 'acc-dialog';
    d.className = 'acc-dialog';
    d.setAttribute('aria-labelledby', 'acc-title');
    // Beim Schließen zurück zur Übersicht (Bestätigung „Konto löschen“ bzw. „Konto gelöscht“ nicht wieder zeigen)
    d.addEventListener('close', () => {
      accView = '';
      if (accMode === 'deleted') accMode = 'login';
    });
    document.body.append(d);
  }
  return d;
}
let accMode = 'login';
/* Lernprofile auf diesem Gerät (mehrere Lernende an einem geteilten iPad, ohne Konto) */
const accProfilesHTML = () => {
  const p = typeof activeProfile === 'function' ? activeProfile() : null;
  return `<section class="acc-local"><h3>Lernprofil auf diesem Gerät</h3><p class="small muted">${p ? `Aktiv: <b>${esc(p.name)}</b>. ` : ''}Mehrere Profile helfen, wenn sich mehrere Lernende ein Gerät teilen. Mit Konto wird das aktive Profil gespeichert.</p><button class="button secondary" data-extra="profiles" data-close="acc-dialog">Profile verwalten, sichern oder wechseln</button></section>`;
};
const AUTH_PERKS = ['Lernstand auf allen Geräten', 'Stärken und Schwächen im Blick', 'Für Lehrkräfte: Klassensitzungen mit Live-Übersicht'];
let accSentTo = '';
const accMeta = () => ACC.user?.user_metadata || {};
const accFullName = () => [accMeta().first_name, accMeta().last_name].filter(Boolean).join(' ');
function accPwStrength(pw) {
  let n = 0;
  if (pw.length >= 8) n++;
  if (pw.length >= 12) n++;
  if (/[a-zäöüß]/.test(pw) && /[A-ZÄÖÜ]/.test(pw)) n++;
  if (/\d/.test(pw)) n++;
  if (/[^\wäöüßÄÖÜ]/.test(pw)) n++;
  return Math.min(4, n);
}
function showTheisAccountSb() {
  const d = accDialog();
  const close = '<button class="auth-x" data-close="acc-dialog" aria-label="Schließen">×</button>';
  const head = t => `<div class="dialog-head"><h2 id="acc-title">${t}</h2><button class="button secondary" data-close="acc-dialog">Schließen</button></div>`;
  // Bibliothek noch nicht geladen: Anmeldeformular schon zeigen und im Hintergrund laden (accSubmit wartet darauf).
  const bereit = !!sb || (!EMBED && !sbFehler);
  if (!sb && bereit) dajeSb();
  d.classList.toggle('is-auth', bereit && !ACC.user);
  if (!bereit) {
    d.innerHTML = head('Dein daje-Konto') + '<p>Die Anmeldung ist gerade nicht erreichbar. Du kannst wie gewohnt ohne Konto üben; dein Lernstand bleibt auf diesem Gerät.</p><button class="button secondary" data-extra="export">Lernstand als Datei sichern</button>';
  } else if (ACC.user && accView === 'delete') {
    d.innerHTML = accDeleteHTML();
  } else if (ACC.user) {
    const at = ACC.lastSync || syncMeta().at;
    const md = accMeta();
    const ini = ((md.first_name || ACC.user.email).charAt(0) + (md.last_name || '').charAt(0)).toUpperCase();
    const role = ACC.admin ? 'Administrator' : ACC.teacher === 'approved' ? 'Lehrkraft' : ACC.teacher === 'pending' ? 'Lehrkraft · Freischaltung ausstehend' : 'Lernende*r';
    const syncTxt = ACC.error ? esc(ACC.error) : ACC.syncing ? 'wird gespeichert …' : at ? 'gespeichert · ' + new Date(at).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) : 'wird automatisch gespeichert';
    const langName = (AUTH_LANGS.find(([v]) => v === (md.lang || 'de')) || AUTH_LANGS[0])[1];
    const chev = '<span class="acc-chev" aria-hidden="true">›</span>';
    const row = (attrs, label, value = '') => `<button class="acc-row" ${attrs}><span>${label}</span><span class="acc-val">${value}${chev}</span></button>`;
    d.innerHTML =
      head('Dein Konto') +
      `<div class="acc-card"><div class="set-avatar" aria-hidden="true">${esc(ini)}</div><div class="set-who"><b>${esc(accFullName() || accName())}</b><small>${esc(ACC.user.email)}</small></div><span class="acc-role${ACC.admin ? ' is-admin' : ''}">${esc(role)}</span></div>
      <div class="acc-syncline${ACC.error ? ' is-error' : ''}"><span class="acc-dot" aria-hidden="true"></span><span>Lernstand ${syncTxt}</span><button class="quiet" data-acc="sync">Jetzt abgleichen</button></div>
      <h3 class="acc-gh">Lernen</h3>
      <div class="acc-group">
        ${row('data-nav="fortschritt" data-close="acc-dialog"', 'Stärken und Schwächen')}
        ${isTeacher() ? row('data-nav="klassen" data-close="acc-dialog"', 'Meine Klassensitzungen') : ''}
        ${row('data-extra="profiles" data-close="acc-dialog"', 'Lernprofile auf diesem Gerät', esc(typeof activeProfile === 'function' ? activeProfile()?.name || '' : ''))}
      </div>
      <h3 class="acc-gh">Konto</h3>
      <div class="acc-group">
        <details class="acc-det"><summary><span>Name</span><span class="acc-val">${esc(accFullName() || '–')}${chev}</span></summary>
          <form id="acc-name-form" class="auth-grid2" novalidate><label class="field">Vorname<input id="acc-first" autocomplete="given-name" maxlength="40" value="${esc(md.first_name || '')}" required></label><label class="field">Nachname <span class="muted">(freiwillig)</span><input id="acc-last" autocomplete="family-name" maxlength="60" value="${esc(md.last_name || '')}"></label><button class="button secondary" type="submit">Speichern</button></form>
        </details>
        <details class="acc-det"><summary><span>Sprache der E-Mails</span><span class="acc-val">${esc(langName)}${chev}</span></summary>
          <div class="pills" role="radiogroup" aria-label="Sprache der E-Mails">${AUTH_LANGS.map(([v, l]) => `<button type="button" class="pill" data-acc-setlang="${v}" aria-pressed="${(md.lang || 'de') === v}">${l}</button>`).join('')}</div>
          <p class="small muted">Für Bestätigungs- und Passwort-E-Mails.</p>
        </details>
        <details class="acc-det"><summary><span>Passwort ändern</span><span class="acc-val">${chev}</span></summary>
          <form id="acc-pwchange" class="acc-pwchange" novalidate><label class="field">Neues Passwort<input id="acc-newpw" type="password" autocomplete="new-password" minlength="8" required></label><label class="field">Neues Passwort wiederholen<input id="acc-newpw2" type="password" autocomplete="new-password" minlength="8" required></label><button class="button secondary" type="submit">Passwort speichern</button><p class="small" id="acc-pw-msg" role="status"></p></form>
        </details>
      </div>
      <h3 class="acc-gh">Daten</h3>
      <div class="acc-group">
        ${row('data-extra="export" data-close="acc-dialog"', 'Lernstand als Datei sichern')}
        <button class="acc-row" data-acc="delete-progress"><span class="acc-red">Gespeicherten Lernstand im Konto löschen</span></button>
      </div>
      <div class="acc-group acc-out">
        <details class="acc-det"><summary><span>Abmelden</span><span class="acc-val">${chev}</span></summary>
          <label class="dlg-check"><input type="checkbox" id="acc-wipe"><span>Lernstand von diesem Gerät entfernen (z. B. auf einem geteilten iPad)</span></label>
          <button class="button secondary" data-acc="logout">Abmelden</button>
        </details>
      </div>
      ${ACC.admin ? '' : accDeleteReady() ? `<div class="acc-group acc-del-group">${row('data-acc="delete-open"', '<span class="acc-red">Konto löschen</span>')}</div>` : `<p class="acc-del-mail small muted"><span>Konto löschen lassen:</span> <a href="mailto:hallo@theisapps.de?subject=daje%20%C2%B7%20Konto%20l%C3%B6schen">hallo@theisapps.de</a></p>`}
      <p class="acc-foot small muted">Server in der EU · kein Tracking · <button class="quiet" data-legal="recht-datenschutz">Datenschutz</button></p>`;
  } else if (accMode === 'deleted') {
    d.innerHTML = `<div class="auth auth-done acc-gone">${close}<div class="auth-mail" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="24" r="17"/><path d="m16.5 24.5 5 5 10-11"/></svg></div>
      <h2 id="acc-title">Konto gelöscht</h2><p>Dein daje-Konto und alle Daten darin sind gelöscht.</p>
      ${accLoginKept ? '<p class="small muted">Deine Anmeldedaten bleiben bestehen, weil du sie auch für eine andere App von theis nutzt.</p>' : ''}
      <div class="auth-done-act"><button class="button primary" data-close="acc-dialog">Fertig</button></div></div>`;
  } else if (accMode === 'sent') {
    d.innerHTML = `<div class="auth auth-done">${close}<div class="auth-mail" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="11" width="36" height="26" rx="5"/><path d="m8 14 16 12 16-12"/></svg></div>
      <h2 id="acc-title">Fast geschafft!</h2><p>Wir haben dir eine E-Mail an <b>${esc(accSentTo)}</b> geschickt. Tippe auf <b>„E-Mail bestätigen“</b>, dann ist dein Konto bereit.</p>
      <p class="small muted">Nichts angekommen? Schau im Spam-Ordner nach oder lass dir die E-Mail noch einmal schicken.</p>
      <div class="auth-done-act"><button class="button secondary" data-acc="resend">E-Mail erneut senden</button><button class="button primary" data-acc-mode="login">Zur Anmeldung</button></div><p class="small" id="acc-msg" role="status"></p></div>`;
  } else {
    const reg = accMode === 'register';
    const reset = accMode === 'reset';
    const newpw = accMode === 'newpw';
    const title = newpw ? 'Neues Passwort' : reset ? 'Passwort vergessen?' : reg ? 'Konto erstellen' : 'Willkommen zurück';
    const sub = newpw ? 'Lege ein neues Passwort für dein Konto fest.' : reset ? 'Gib deine E-Mail-Adresse ein. Wir schicken dir einen Link zum Zurücksetzen.' : reg ? 'Kostenlos. Mit Konto hast du alle Inhalte von daje.' : 'Melde dich an, um deinen Lernstand zu speichern.';
    d.innerHTML = `<div class="auth">${close}
      <aside class="auth-side"><div class="auth-brand">${DAJE_MARK}<span>daje</span></div><h3>Sprachen lernen.<br>Auf allen Geräten.</h3><ul>${AUTH_PERKS.map(t => `<li>${esc(t)}</li>`).join('')}</ul><p class="auth-side-foot">Server in der EU · kein Tracking · jederzeit löschbar</p></aside>
      <div class="auth-main">
        ${newpw || reset ? '' : `<div class="auth-tabs" role="tablist"><button role="tab" aria-selected="${!reg}" data-acc-mode="login">Anmelden</button><button role="tab" aria-selected="${reg}" data-acc-mode="register">Registrieren</button></div>`}
        <h2 id="acc-title">${title}</h2><p class="auth-sub">${sub}</p>
        <form id="acc-form" class="acc-form" novalidate>
          ${reg ? '<div class="auth-grid2"><label class="field">Vorname<input id="acc-first" autocomplete="given-name" maxlength="40" required></label><label class="field">Nachname <span class="muted">(freiwillig)</span><input id="acc-last" autocomplete="family-name" maxlength="60"></label></div>' : ''}
          ${newpw ? '' : '<label class="field">E-Mail-Adresse<input id="acc-mail" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" required></label>'}
          ${reset ? '' : `<div class="field auth-pwf"><label for="acc-pw">${newpw ? 'Neues Passwort' : 'Passwort'}</label><span class="auth-pw"><input id="acc-pw" type="password" autocomplete="${reg || newpw ? 'new-password' : 'current-password'}" minlength="8" required><button type="button" class="auth-eye" data-acc="eye" aria-label="Passwort zeigen" aria-pressed="false">${AUTH_EYE}</button></span>
            ${reg || newpw ? '<div class="auth-meter" aria-hidden="true"><i></i><i></i><i></i><i></i></div><p class="small muted auth-hint" id="acc-pw-hint">Mindestens 8 Zeichen. Länger ist sicherer.</p>' : ''}</div>`}
          ${reg || newpw ? '<div class="field auth-pwf"><label for="acc-pw2">Passwort wiederholen</label><span class="auth-pw"><input id="acc-pw2" type="password" autocomplete="new-password" minlength="8" required></span><p class="small muted auth-hint" id="acc-pw2-hint" aria-live="polite"></p></div>' : ''}
          ${reg ? `<div class="auth-row"><span>Sprache der E-Mails</span><div class="pills" role="radiogroup" aria-label="Sprache der E-Mails">${AUTH_LANGS.map(([v, l]) => `<button type="button" class="pill" data-acc-lang="${v}" aria-pressed="${accLang === v}">${l}</button>`).join('')}</div></div>` : ''}
          ${!reg && !reset && !newpw ? `<label class="dlg-check auth-stay"><input type="checkbox" id="acc-stay" ${accStay() ? 'checked' : ''}><span>Angemeldet bleiben</span></label>` : ''}
          ${reg ? `<fieldset class="auth-role"><legend>Ich nutze daje als</legend><label><input type="radio" name="acc-role" value="learn" checked><span>Lernende*r</span></label><label><input type="radio" name="acc-role" value="teach"><span>Lehrkraft</span></label><p class="small muted auth-role-note">Lehrkräfte: Material, Mappe und Arbeitsblätter gehen sofort. Klassensitzungen schaltet die Redaktion von Hand frei, ohne feste Frist und ohne E-Mail; bis dahin geht der Klassenlink ohne Anmeldung.</p></fieldset>
            <label class="dlg-check auth-consent"><input type="checkbox" id="acc-consent"><span>Ich bin einverstanden, dass daje Name, E-Mail-Adresse und Lernstand speichert, damit ich auf allen Geräten weiterüben kann. Löschen ist jederzeit möglich.</span></label><p class="small muted auth-age">Unter 16: nur mit Einverständnis deiner Eltern.</p>` : ''}
          <button class="button primary large auth-submit" type="submit">${newpw ? 'Passwort speichern' : reset ? 'Link senden' : reg ? 'Konto erstellen' : 'Anmelden'}</button>
          <p class="small" id="acc-msg" role="status"></p>
        </form>
        ${newpw ? '' : `<div class="acc-links">${reg ? '' : reset ? '<button class="quiet" data-acc-mode="login">Zurück zur Anmeldung</button>' : '<button class="quiet" data-acc-mode="reset">Passwort vergessen?</button>'}</div>`}
        ${newpw || reg ? '' : accProfilesHTML()}
      </div></div>`;
  }
  if (!d.open) d.showModal();
}
/* Konto löschen: klare Bestätigung mit Liste, Wahl für den Lernstand auf dem Gerät und Eingabe der E-Mail-Adresse */
function accDeleteHTML() {
  const teacher = ACC.teacher === 'approved';
  const items = ['Name, E-Mail-Adresse und Passwort', 'Dein Lernstand im Konto'];
  if (teacher) items.push('Deine Klassensitzungen mit allen Ergebnissen der Lernenden');
  if (ACC.teacher) items.push('Dein Antrag als Lehrkraft');
  return `<div class="dialog-head acc-del-head"><button class="quiet acc-back" data-acc="delete-back"><span aria-hidden="true">‹</span> Konto</button><h2 id="acc-title">Konto löschen</h2></div>
    <div class="acc-del">
      <p class="acc-del-lead">Dein daje-Konto wird endgültig gelöscht. Das lässt sich nicht rückgängig machen.</p>
      <h3 class="acc-gh">Das wird gelöscht</h3>
      <ul class="acc-del-list">${items.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      <h3 class="acc-gh" id="acc-del-local-h">Lernstand auf diesem Gerät</h3>
      <div class="acc-group acc-del-opts" role="radiogroup" aria-labelledby="acc-del-local-h">
        <label class="acc-opt"><input type="radio" name="acc-del-local" value="keep" checked><span><b>Behalten</b><small>bleibt im Browser, z. B. für ein neues Konto</small></span></label>
        <label class="acc-opt"><input type="radio" name="acc-del-local" value="wipe"><span><b>Auch hier löschen</b><small>z. B. auf einem geteilten iPad</small></span></label>
      </div>
      <label class="field acc-del-field">Zur Bestätigung deine E-Mail-Adresse eingeben<input id="acc-del-mail" type="email" inputmode="email" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="acc-del-msg"></label>
      <div class="acc-del-act"><button class="button secondary" data-acc="delete-back">Abbrechen</button><button class="button danger" data-acc="delete-account" disabled>Konto endgültig löschen</button></div>
      <p class="small" id="acc-del-msg" role="status" aria-live="polite"></p>
    </div>`;
}
async function accDeleteProbe() {
  if (ACCOUNT_DELETE_READY || ACC.canDelete || !sb) return;
  try {
    const { data, error } = await sb.rpc('daje_delete_account_ready');
    ACC.canDelete = !error && data === true;
  } catch (e) {}
}
const AUTH_EYE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const AUTH_EYE_OFF = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
const AUTH_LANGS = [['de', 'Deutsch'], ['it', 'Italiano'], ['en', 'English'], ['fr', 'Français']];
let accLang = (() => {
  const l = (typeof uiLocale === 'string' ? uiLocale : 'de').split('-')[0];
  return AUTH_LANGS.some(([v]) => v === l) ? l : 'de';
})();
const accStay = () => {
  try {
    return localStorage.getItem('daje-auth-kurz') !== '1';
  } catch (e) {
    return true;
  }
};
function accSetStay(stay) {
  try {
    if (stay) localStorage.removeItem('daje-auth-kurz');
    else {
      localStorage.setItem('daje-auth-kurz', '1');
      sessionStorage.setItem('daje-auth-tab', '1');
    }
  } catch (e) {}
}
function accPw2Check() {
  const a = $('acc-pw'), b = $('acc-pw2'), h = $('acc-pw2-hint');
  if (!a || !b || !h) return;
  const ok = b.value && b.value === a.value;
  h.textContent = !b.value ? '' : ok ? 'Passwörter stimmen überein.' : 'Die Passwörter stimmen noch nicht überein.';
  h.classList.toggle('ok', !!ok);
  b.setAttribute('aria-invalid', b.value && !ok ? 'true' : 'false');
}
/* Fehlendes Feld markieren und dorthin springen (Fehlermeldung steht unter dem Knopf). */
function accFieldError(id, text) {
  const f = $(id);
  if (f) {
    f.setAttribute('aria-invalid', 'true');
    f.setAttribute('aria-describedby', 'acc-msg');
    f.focus();
  }
  return new Error(text);
}
async function accSubmit() {
  const msg = $('acc-msg');
  const mail = $('acc-mail')?.value.trim();
  const pw = $('acc-pw')?.value || '';
  const redirectTo = dajeLinkBase().href; // in der App: Webfassung (capacitor:// kann kein E-Mail-Link öffnen)
  document.querySelectorAll('#acc-form [aria-invalid="true"]').forEach(f => f.setAttribute('aria-invalid', 'false'));
  msg.classList.remove('is-error');
  try {
    if (accMode === 'register') {
      const first = $('acc-first').value.trim(), last = $('acc-last').value.trim();
      // Build 10 (R10-08): Nachname freiwillig (Datensparsamkeit, Lernende ab 12); der Vorname reicht als Anzeigename.
      if (!first) throw accFieldError('acc-first', 'Bitte deinen Vornamen eintragen.');
    }
    if (accMode !== 'newpw' && !/^\S+@\S+\.\S+$/.test(mail || '')) throw accFieldError('acc-mail', 'Bitte eine gültige E-Mail-Adresse eingeben.');
    if (accMode !== 'reset' && pw.length < 8) throw accFieldError('acc-pw', 'Das Passwort braucht mindestens 8 Zeichen.');
    if ((accMode === 'register' || accMode === 'newpw') && pw !== ($('acc-pw2')?.value || '')) throw accFieldError('acc-pw2', 'Die beiden Passwörter stimmen nicht überein.');
    if (accMode === 'register' && !$('acc-consent').checked) throw accFieldError('acc-consent', 'Bitte bestätige, dass deine Angaben gespeichert werden dürfen.');
    msg.textContent = 'Einen Moment …';
    if (!(await dajeSb())) throw new Error('Failed to fetch');
    if (accMode === 'register') {
      const first = $('acc-first').value.trim(), last = $('acc-last').value.trim();
      const role = document.querySelector('input[name="acc-role"]:checked')?.value || 'learn';
      const lang = accLang;
      const { data, error } = await sb.auth.signUp({
        email: mail,
        password: pw,
        options: { emailRedirectTo: redirectTo, data: { first_name: first, last_name: last, full_name: [first, last].filter(Boolean).join(' '), role, lang } }
      });
      if (error) throw error;
      // Supabase meldet bei schon registrierter Adresse keinen Fehler, aber ohne Identitäten
      if (data.user && Array.isArray(data.user.identities) && !data.user.identities.length) throw new Error('already registered');
      if (data.session) {
        $('acc-dialog')?.close();
        toast('Willkommen bei daje, ' + first + '!');
      } else {
        accSentTo = mail;
        accMode = 'sent';
        showTheisAccountSb();
      }
    } else if (accMode === 'reset') {
      const { error } = await sb.auth.resetPasswordForEmail(mail, { redirectTo });
      if (error) throw error;
      msg.textContent = 'Wenn es ein Konto mit dieser Adresse gibt, kommt gleich eine E-Mail mit einem Link.';
    } else if (accMode === 'newpw') {
      const { error } = await sb.auth.updateUser({ password: pw });
      if (error) throw error;
      accMode = 'login';
      toast('Neues Passwort gespeichert.');
      showTheisAccountSb();
    } else {
      accSetStay($('acc-stay') ? $('acc-stay').checked : true);
      const { error } = await sb.auth.signInWithPassword({ email: mail, password: pw });
      if (error) throw error;
      $('acc-dialog')?.close();
      toast('Angemeldet. Dein Lernstand wird gespeichert.');
    }
  } catch (e) {
    const m = String(e.message || e);
    msg.classList.add('is-error');
    msg.textContent = /Invalid login/i.test(m)
      ? 'E-Mail oder Passwort stimmen nicht.'
      : /Email not confirmed/i.test(m)
        ? 'Bitte zuerst die E-Mail-Adresse über den Link in der Bestätigungs-E-Mail bestätigen.'
        : /already registered/i.test(m)
          ? 'Für diese Adresse gibt es schon ein Konto. Bitte anmelden.'
          : /rate limit|too many/i.test(m)
            ? 'Gerade zu viele Versuche. Bitte in ein paar Minuten noch einmal versuchen.'
            : /signups? not allowed|signup.*disabled/i.test(m)
              ? 'Neue Konten können gerade nicht angelegt werden. Bitte später noch einmal versuchen oder an hallo@theisapps.de schreiben.'
            : /Failed to fetch|NetworkError/i.test(m)
              ? 'Keine Verbindung. Bitte später noch einmal versuchen.'
              : m;
  }
}
/* Lehrkraft: Antrag bei Registrierung als Lehrkraft, Freigabe durch Admin (Tabelle daje_teachers) */
async function accTeacherStatus(user) {
  ACC.teacher = ACC.admin ? 'approved' : null;
  if (ACC.admin) return;
  try {
    const { data } = await sb.from('daje_teachers').select('status').eq('user_id', user.id).maybeSingle();
    if (data) ACC.teacher = data.status;
    else if (user.user_metadata?.role === 'teach') ACC.teacher = await accTeacherRequest(user);
  } catch (e) {}
}
async function accTeacherRequest(user, school) {
  const md = user.user_metadata || {};
  const { error } = await sb.from('daje_teachers').insert({ user_id: user.id, name: md.full_name || [md.first_name, md.last_name].filter(Boolean).join(' ') || null, email: user.email, school: school || null });
  return error && !/duplicate/i.test(error.message) ? null : 'pending';
}
const accIsTeacher = () => !!ACC.user && (ACC.admin || ACC.teacher === 'approved');
async function accAfterLogin(user) {
  ACC.user = user;
  if (user.user_metadata?.role === 'teach' && !read('daje-lehrkraft-ok', false)) {
    save('daje-lehrkraft-ok', true);
    if (typeof setPortalAudience === 'function') setPortalAudience('teach');
  }
  ACC.admin = false;
  try {
    const { data } = await sb.rpc('daje_is_admin');
    ACC.admin = data === true;
  } catch (e) {}
  await Promise.all([accTeacherStatus(user), accDeleteProbe()]);
  if (ACC.admin) ovrFetch(true);
  accRefresh();
  syncPull();
  accRerender();
}
/* Kleiner Hinweis am Konto-Knopf: angemeldet bzw. Administrator */
function accRefresh() {
  document.documentElement.dataset.account = ACC.user ? (ACC.admin ? 'admin' : 'user') : '';
  // Konto-Knopf in der Kopfzeile (neben Lernprofil, Teilen, Darstellung)
  let btn = $('acc-open');
  const actions = document.querySelector('.top-actions');
  if (!btn && actions && !EMBED) {
    btn = document.createElement('button');
    btn.id = 'acc-open';
    btn.className = 'button secondary top-btn acc-btn';
    btn.dataset.accOpen = '';
    actions.prepend(btn);
  }
  if (btn) {
    btn.innerHTML = icon('account') + `<span class="acc-label">${ACC.user ? esc(accName().slice(0, 14)) : 'Anmelden'}</span>`;
    btn.setAttribute('aria-label', ACC.user ? 'Dein Konto: ' + ACC.user.email : 'Anmelden (optional)');
    btn.classList.toggle('is-signed', !!ACC.user);
  }
  document.querySelectorAll('[data-portal="account"]').forEach(b => {
    b.classList.toggle('is-signed', !!ACC.user);
    b.title = ACC.user ? 'Angemeldet: ' + ACC.user.email : 'Anmelden (optional)';
  });
  if ($('acc-dialog')?.open && !$('acc-form') && !(accView === 'delete' && ACC.user)) showTheisAccountSb();
}
showTheisAccount = () => ((sbFehler = false), showTheisAccountSb());
document.addEventListener('input', e => {
  if (e.target.id === 'acc-del-mail') {
    const ok = !!ACC.user && e.target.value.trim().toLowerCase() === String(ACC.user.email).toLowerCase();
    const go = document.querySelector('[data-acc="delete-account"]');
    if (go) go.disabled = !ok;
    e.target.setAttribute('aria-invalid', 'false');
    return;
  }
  if (e.target.closest?.('#acc-form') && e.target.getAttribute('aria-invalid') === 'true' && e.target.id !== 'acc-pw2') e.target.setAttribute('aria-invalid', 'false');
  if (e.target.id === 'acc-pw' || e.target.id === 'acc-pw2') accPw2Check();
  if (e.target.id !== 'acc-pw' || !document.querySelector('.auth-meter')) return;
  const n = accPwStrength(e.target.value);
  document.querySelector('.auth-meter').dataset.n = e.target.value ? n : 0;
  $('acc-pw-hint').textContent = !e.target.value ? 'Mindestens 8 Zeichen. Länger ist sicherer.' : e.target.value.length < 8 ? 'Noch ' + (8 - e.target.value.length) + ' Zeichen.' : ['Schwach', 'Schwach', 'In Ordnung', 'Gut', 'Sehr gut'][n] + '.';
});
document.addEventListener('submit', async e => {
  if (e.target.id !== 'acc-name-form') return;
  e.preventDefault();
  const first = $('acc-first').value.trim(), last = $('acc-last').value.trim();
  if (!first) return toast('Bitte deinen Vornamen eintragen.');
  const { data, error } = await sb.auth.updateUser({ data: { first_name: first, last_name: last, full_name: [first, last].filter(Boolean).join(' ') } });
  if (error) return toast('Nicht gespeichert: ' + error.message);
  ACC.user = data.user;
  accRefresh();
  showTheisAccountSb();
  toast('Name gespeichert.');
});
document.addEventListener('submit', async e => {
  if (e.target.id !== 'acc-pwchange') return;
  e.preventDefault();
  const msg = $('acc-pw-msg');
  const pw = $('acc-newpw').value;
  if (pw.length < 8) return (msg.textContent = 'Das Passwort braucht mindestens 8 Zeichen.');
  if (pw !== $('acc-newpw2').value) return (msg.textContent = 'Die beiden Passwörter stimmen nicht überein.');
  msg.textContent = 'Einen Moment …';
  const { error } = await sb.auth.updateUser({ password: pw });
  if (error) return (msg.textContent = /same|different/i.test(error.message) ? 'Das neue Passwort muss sich vom alten unterscheiden.' : 'Nicht gespeichert: ' + error.message);
  e.target.reset();
  msg.textContent = 'Neues Passwort gespeichert.';
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'acc-form') return;
  e.preventDefault();
  accSubmit();
});
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-acc],[data-acc-mode],[data-sb-live],[data-acc-open],[data-acc-lang],[data-acc-setlang]');
  if (!b) return;
  if (b.dataset.accSetlang) {
    const { data, error } = await sb.auth.updateUser({ data: { lang: b.dataset.accSetlang } });
    if (error) return toast('Nicht gespeichert: ' + error.message);
    ACC.user = data.user;
    showTheisAccountSb();
    return toast('Sprache der E-Mails gespeichert.');
  }
  if (b.dataset.accLang) {
    accLang = b.dataset.accLang;
    document.querySelectorAll('[data-acc-lang]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    return;
  }
  if (b.dataset.accOpen !== undefined) return (sbFehler = false), showTheisAccountSb();
  if (b.dataset.accMode) {
    accMode = b.dataset.accMode;
    return showTheisAccountSb();
  }
  if (b.dataset.sbLive) return sbLive(b.dataset.sbLive);
  const a = b.dataset.acc;
  if (a === 'eye') {
    const show = $('acc-pw').type === 'password';
    ['acc-pw', 'acc-pw2'].forEach(id => $(id) && ($(id).type = show ? 'text' : 'password'));
    b.innerHTML = show ? AUTH_EYE_OFF : AUTH_EYE;
    b.setAttribute('aria-label', show ? 'Passwort verbergen' : 'Passwort zeigen');
    b.setAttribute('aria-pressed', String(show));
    return;
  }
  if (a === 'resend') {
    const msg = $('acc-msg');
    b.disabled = true;
    const { error } = await sb.auth.resend({ type: 'signup', email: accSentTo, options: { emailRedirectTo: dajeLinkBase().href } });
    msg.textContent = error ? (/rate|seconds/i.test(error.message) ? 'Bitte kurz warten und dann noch einmal versuchen.' : error.message) : 'Neue E-Mail ist unterwegs.';
    setTimeout(() => (b.disabled = false), 30000);
    return;
  }
  if (a === 'sync') return syncPush();
  if (a === 'logout') {
    const wipe = $('acc-wipe')?.checked;
    await syncPush();
    // Nur daje auf diesem Gerät abmelden: dieselbe Anmeldung nutzt auch forza, die bleibt aktiv
    await sb.auth.signOut({ scope: 'local' });
    if (wipe) {
      SYNC_KEYS.forEach(k => localStorage.removeItem(k));
      localStorage.removeItem(SYNC_META);
      location.reload();
    }
    return;
  }
  if (a === 'delete-open' || a === 'delete-back') {
    accView = a === 'delete-open' ? 'delete' : '';
    showTheisAccountSb();
    (a === 'delete-open' ? $('acc-del-mail') : document.querySelector('[data-acc="delete-open"]'))?.focus();
    return;
  }
  if (a === 'delete-account') {
    const msg = $('acc-del-mail') && $('acc-del-msg');
    if (!msg || !accDeleteReady()) return;
    if ($('acc-del-mail').value.trim().toLowerCase() !== String(ACC.user.email).toLowerCase()) {
      $('acc-del-mail').setAttribute('aria-invalid', 'true');
      return (msg.textContent = 'Bitte genau deine E-Mail-Adresse eintragen.');
    }
    const wipe = document.querySelector('input[name="acc-del-local"]:checked')?.value === 'wipe';
    b.disabled = true;
    msg.classList.remove('is-error');
    msg.textContent = 'Wird gelöscht …';
    const { data, error } = await sb.rpc('daje_delete_account');
    if (error) {
      b.disabled = false;
      msg.classList.add('is-error');
      msg.textContent = /admin_account/.test(error.message) ? 'Ein Administratorkonto lässt sich hier nicht löschen.' : /Failed to fetch|NetworkError/i.test(error.message) ? 'Keine Verbindung. Bitte später noch einmal versuchen.' : 'Löschen hat nicht geklappt. Bitte später noch einmal versuchen.';
      return;
    }
    accLoginKept = !!data && data.login_deleted === false;
    // Lokale Kontoverknüpfung entfernen (Schlüssel bleiben dieselben, nur die Einträge gehen)
    try {
      localStorage.removeItem(SYNC_META);
      localStorage.removeItem('daje-auth-kurz');
    } catch (e) {}
    accView = '';
    accMode = 'deleted';
    await sb.auth.signOut({ scope: 'local' }).catch(() => {});
    try {
      localStorage.removeItem('daje-auth-v1');
    } catch (e) {}
    if (wipe) {
      SYNC_KEYS.forEach(k => localStorage.removeItem(k));
      try {
        sessionStorage.setItem('daje-konto-geloescht', accLoginKept ? '2' : '1');
      } catch (e) {}
      location.reload();
      return;
    }
    ACC.user = null;
    ACC.admin = false;
    ACC.canDelete = false;
    accRefresh();
    showTheisAccountSb();
    accRerender();
    return;
  }
  if (a === 'delete-progress') {
    if (!(await dajeFrage({ titel: 'Lernstand im Konto löschen?', text: 'Der im Konto gespeicherte Lernstand wird gelöscht. Der Stand auf diesem Gerät bleibt.', ok: 'Löschen', destruktiv: true }))) return;
    await sb.from('daje_progress').delete().eq('user_id', ACC.user.id);
    syncMetaSave({});
    toast('Gespeicherter Lernstand im Konto gelöscht.');
    return;
  }
  if (a === 'take-cloud') {
    const row = $('acc-dialog')._row;
    syncApply(row.data || {});
    syncMetaSave({ user: ACC.user.id, at: row.updated_at, dirty: false });
    location.reload();
  }
  if (a === 'take-device') {
    $('acc-dialog').close();
    syncPush();
  }
});

/* ---------- Start ---------- */
ovrLoadCache(); // vor dem ersten Aufbau: bearbeitete Übungen aus dem letzten Besuch
// Der Rest braucht die App-Helfer (app.js, später geladen): erst nach dem Laden aller Skripte.
/* Verbindung steht (sofort beim Start oder später bei Bedarf): Anmeldestand beobachten. Die Helfer aus app.js gibt es erst
   nach dem Laden aller Skripte, deshalb frühestens nach DOMContentLoaded. */
function sbStart() {
  const go = () => {
    sb.auth.onAuthStateChange((event, s) => {
      if (event === 'PASSWORD_RECOVERY') {
        accMode = 'newpw';
        setTimeout(showTheisAccountSb, 0);
      }
      const u = s?.user || null;
      if (u && ACC.user?.id !== u.id) setTimeout(() => accAfterLogin(u), 0);
      if (!u && ACC.user) {
        ACC.user = null;
        ACC.admin = false;
        accRefresh();
        accRerender();
      }
      document.dispatchEvent(new CustomEvent('daje-konto')); // gate.js baut die Seite passend neu auf
    });
    // Beim Zurückkehren in den Tab: Änderungen anderer Geräte holen
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && ACC.user && !syncMeta().dirty) syncPull();
    });
    accRefresh();
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', go);
  else go();
}
addEventListener('DOMContentLoaded', () => {
// Korrekturen der Redaktion: nach dem Start in einer Ruhepause (nicht beim Aufbau der ersten Seite)
addEventListener('load', () => (window.requestIdleCallback || setTimeout)(() => ovrFetch(), { timeout: 5000 }));
accRefresh();
try {
  const gone = sessionStorage.getItem('daje-konto-geloescht');
  if (gone) {
    sessionStorage.removeItem('daje-konto-geloescht');
    accLoginKept = gone === '2';
    accMode = 'deleted';
    setTimeout(showTheisAccountSb, 0);
  }
} catch (e) {}
});

/* ---------- Stärken und Schwächen (Mein Fortschritt) ---------- */
/* Aus den eigenen Ergebnissen: je Grammatikthema der Anteil richtiger Antworten der zuletzt geprüften Übungen,
   Hörverstehen gesamt, Verben mit Fehlern. Beschreibt Ergebnisse, keine Note. */
function skillsData() {
  const L = portalProfile().listening || {};
  const topics = typeof grTopics === 'function' ? grTopics() : [];
  const gram = topics
    .map(t => {
      const rs = t.items.map(x => L[x.id]?.lastResult).filter(r => r && r.total);
      if (!rs.length) return null;
      const pc = Math.round((100 * rs.reduce((s, r) => s + r.correct / r.total, 0)) / rs.length);
      const open = t.items.filter(x => !L[x.id]?.lastResult);
      // „Sitzt schon“ erst, wenn das Ergebnis mindestens 7 Tage nach dem ersten Üben des Themas noch stimmt (LP-8):
      // Leistung direkt nach dem Üben ist noch kein Behalten (Soderstrom & Bjork 2015).
      const lastAt = rs.map(r => r.at).sort().pop() || '';
      const firstAt = t.items.map(x => (typeof uebFirst === 'function' ? uebFirst(x.id) : L[x.id]?.lastResult?.at) || '').filter(Boolean).sort()[0] || lastAt;
      const settled = !!lastAt && Date.parse(lastAt) - Date.parse(firstAt) >= 7 * 864e5;
      return { t, pc, n: rs.length, total: t.items.length, next: open[0] || t.items[0], settled };
    })
    .filter(Boolean);
  const listen = contentList('listening')
    .map(x => L[x.id]?.lastResult)
    .filter(r => r && r.total);
  const lpc = listen.length ? Math.round((100 * listen.reduce((s, r) => s + r.correct / r.total, 0)) / listen.length) : null;
  const verbs = typeof vbErr !== 'undefined' ? Object.entries(vbErr).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([v]) => v) : [];
  return {
    strong: gram.filter(g => g.pc >= 80 && g.settled).sort((a, b) => b.pc - a.pc),
    weak: gram.filter(g => g.pc < 60).sort((a, b) => a.pc - b.pc),
    middle: gram.filter(g => (g.pc >= 60 && g.pc < 80) || (g.pc >= 80 && !g.settled)),
    gram,
    lpc,
    lcount: listen.length,
    verbs
  };
}
/* Build 15 (L15-11): Geschriebene Texte (Sprachmittlung, Leseverstehen, freie Schreibaufgaben mit Umfang oder Textsorte)
   zählen im Fortschritt – als „geschrieben“ und „selbst geprüft“ (Haken aus daje-selbstcheck-v1), ohne Punkte und ohne Note.
   Nur abgegebene Texte (lastResult vorhanden, Antwort nicht leer, nicht „Noch nicht fertig“). */
function schreibenData() {
  const L = portalProfile().listening || {};
  const sc = typeof scLaden === 'function' ? scLaden() : {};
  const out = [];
  for (const x of contentList('grammar')) {
    const st = L[x.id];
    if (!st || !st.lastResult || st.openResult) continue;
    const qs = x.questions.filter(q => q.type === 'open_answer' && String(st.answers?.[q.id] || '').trim() && ((typeof schreibFeld === 'function' && schreibFeld(x, q)) || (typeof textsorte === 'function' && textsorte(x, q))));
    if (!qs.length) continue;
    let haken = 0, punkte = 0;
    for (const q of qs) {
      const p = (typeof selbstcheckParse === 'function' && (selbstcheckParse(q.explanation) || selbstcheckParse(q.explanationHelp))) || (typeof TS_LISTEN !== 'undefined' && typeof textsorte === 'function' && textsorte(x, q) ? selbstcheckParse(TS_LISTEN[textsorte(x, q)]) : null);
      if (!p) continue;
      const h = Array.isArray(sc[x.id]?.[q.id]) ? sc[x.id][q.id] : [];
      punkte += p.items.length;
      haken += p.items.filter((_, i) => h[i]).length;
    }
    out.push({ x, at: st.lastResult.at || '', haken, punkte, art: typeof schreibArt === 'function' ? schreibArt(x) : '' });
  }
  return out.sort((a, b) => (a.at < b.at ? 1 : -1));
}
function schreibenHTML(list) {
  if (!list.length) return '';
  const row = w => `<li><span><b lang="${esc(w.x.language)}">${esc(plainRich(w.art ? w.x.title : w.x.grammar?.topicTitle || w.x.title))}</b><small>${(typeof ABI_TEILE !== 'undefined' && ABI_TEILE[w.art]) || 'Freies Schreiben'} · ${w.punkte ? `selbst geprüft: ${w.haken} von ${w.punkte} Punkten abgehakt` : 'geschrieben'}</small></span><button class="button secondary" data-lesson="${esc(w.x.id)}">Ansehen</button></li>`;
  return `<h3>Geschrieben</h3><p>${list.length === 1 ? '1 Text' : list.length + ' Texte'} geschrieben und mit der möglichen Lösung verglichen.</p><ul class="skill-list schreiben">${list.slice(0, 6).map(row).join('')}</ul>`;
}
function skillsHTML() {
  const d = skillsData();
  const geschrieben = schreibenData();
  const row = g => `<li><span><b lang="it">${esc(g.t.title)}</b><small>${g.t.band >= 5 ? 'Klasse ' + (g.t.band + 7) + ' · ' : ''}${g.n} von ${g.total} Übungen · ${g.pc}&nbsp;% richtig${g.pc >= 80 && !g.settled ? ' · in ein paar Tagen wiederholen' : ''}</small></span><div class="skill-bar" aria-hidden="true"><i style="width:${g.pc}%"></i></div><button class="button secondary" data-lesson="${esc(g.next.id)}">Üben</button></li>`;
  const empty = !d.gram.length && !d.lcount && !d.verbs.length && !geschrieben.length;
  // Build 27 (D26-13, „Stopp“): Leerzustand wie Merkliste/Verlauf – Titel, ein Satz, ein Knopf. Konto-Hinweis und
  // „keine Note“ erst, wenn es Ergebnisse gibt (Konto steht außerdem in den Einstellungen).
  if (empty)
    return `<section class="panel glass skills is-leer"><div class="eyebrow">STÄRKEN UND SCHWÄCHEN</div><h2>Dein Überblick wächst mit jeder Übung.</h2><p class="muted">Löse und prüfe eine Übung, dann siehst du hier, was sitzt.</p><button class="button primary" data-nav="grammatik">Erste Übung</button></section>`;
  // Build 60: Überblick als ein Balken, darunter höchstens drei Themen, bei denen sich Üben lohnt; der Rest steht unter „Alle Themen“
  const lohnt = [...d.weak, ...d.middle].slice(0, 3);
  const teil = (n, k, t) => (n ? `<span class="sk-${k}" style="flex-grow:${n}"><b>${n}</b> ${t}</span>` : '');
  const gruppe = (t, k, l) => (l.length ? `<h3>${t}</h3><ul class="skill-list ${k}">${l.map(row).join('')}</ul>` : '');
  return `<section class="panel glass skills"><h2>Hier lohnt sich Üben</h2>
    ${d.gram.length ? `<div class="sk-teile">${teil(d.strong.length, 'strong', 'sitzt schon')}${teil(d.middle.length, 'mid', 'auf gutem Weg')}${teil(d.weak.length, 'weak', 'noch üben')}</div>` : ''}
    ${lohnt.length ? `<ul class="skill-list lohnt">${lohnt.map(row).join('')}</ul>` : d.gram.length ? '<p class="muted">Alle Themen, die du geübt hast, sitzen.</p>' : ''}
    ${d.gram.length > lohnt.length ? `<details class="fs-mehr"><summary>${d.gram.length === 1 ? 'Dein Thema' : `Alle ${d.gram.length} Themen`}</summary>${gruppe('Noch üben', 'weak', d.weak)}${gruppe('Auf gutem Weg', 'mid', d.middle)}${gruppe('Sitzt schon', 'strong', d.strong)}</details>` : ''}
    ${schreibenHTML(geschrieben)}
    ${d.lcount ? `<h3>Hörverstehen</h3><p>${plural(d.lcount, 'Hörübung', 'Hörübungen')} geprüft · im Schnitt ${d.lpc}&nbsp;% richtig erkannt.</p>` : ''}
    ${d.verbs.length ? `<h3>Verben, die noch haken</h3><p lang="it">${d.verbs.map(esc).join(', ')}</p><button class="button secondary" data-nav="verben">Verben üben</button>` : ''}
    <p class="small muted sk-fuss">Grundlage sind deine letzten Ergebnisse, keine Note. ${typeof ACC !== 'undefined' && ACC.user ? 'Gespeichert in deinem Konto, auf allen Geräten gleich.' : 'Gespeichert auf diesem Gerät. Mit einem Konto (optional) auf allen Geräten: <button class="quiet" data-acc-open>Anmelden</button>'}</p>
  </section>`;
}
{
  const baseProgress = progressV2;
  progressV2 = function () {
    const r = baseProgress.apply(this, arguments);
    const main = $('main');
    const anchor = main.querySelector('.progress-layout');
    if (anchor) {
      const h = skillsHTML(); // ohne Ergebnis zuerst der Leerzustand, sonst Heute und Woche vor den Themen
      anchor.insertAdjacentHTML(/is-leer/.test(h.slice(0, 60)) ? 'beforebegin' : 'afterend', h);
    }
    else main.querySelector('.page, div')?.insertAdjacentHTML('beforeend', skillsHTML());
    // Build 37 (D36-11): Ganz ohne Ergebnis (keine Übung, kein Wort, kein Tag) keine Nullen-Übersicht – nur Leerzustand und
    // Tagesziel, auf jedem Gerät gleich. Wochenbalken, Kacheln und „Was ist als Nächstes dran?“ kommen mit dem ersten Ergebnis.
    const hist = (typeof activeProfile === 'function' && activeProfile().history) || {};
    const leer =
      !!main.querySelector('.skills.is-leer') &&
      (typeof records === 'undefined' || !Object.keys(records || {}).length) &&
      !Object.values(hist).some(h => h && (h.attempts || (h.ids && h.ids.length))) &&
      [...main.querySelectorAll('.week-bars .day-bar b')].every(b => !parseInt(b.textContent, 10));
    if (leer && anchor) {
      anchor.classList.add('is-leer');
      anchor.querySelector('.week-panel')?.remove();
      main.querySelector('.stat-grid')?.remove();
      main.querySelector('.chapter-progress')?.remove();
      main.querySelector('.fs-letzte')?.remove();
    }
    return r;
  };
}
