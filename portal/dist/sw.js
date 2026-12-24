/*
 * daje · Offline-Betrieb und schneller Wiederaufruf (Service Worker).
 *
 * Online gilt immer das Netz für die Startseite (index.html): Sie wird bei jedem Aufruf vom Server geholt.
 * Die Veröffentlichung (GitHub Action, Schritt „build“) legt daneben versionen.json mit einer Prüfsumme je Datei
 * (werkzeuge/versionen.cjs). Passt die geladene index.html zu diesem Verzeichnis, gilt:
 *   - Eine Datei, deren gespeicherte Fassung dieselbe Prüfsumme hat, kommt sofort aus dem Speicher
 *     (kein Warten auf das Netz, wichtig bei schwachem Mobilfunk). Geänderte Dateien kommen frisch vom Server
 *     und werden erst nach Prüfung der Prüfsumme gespeichert.
 *   - Jede Fassung der App wird vollständig und geprüft abgelegt (Ablage daje-app-<Fassung aus versionen.json>),
 *     bevor sie die vorige für den Offline-Betrieb ersetzt. Ohne Netz startet daje deshalb immer mit einer
 *     zusammenpassenden index.html und denselben Skripten und Daten, nie alte App mit neuen Daten gemischt.
 * Fehlt versionen.json (lokal, in den Tests) oder passt sie nicht (z. B. während einer Veröffentlichung),
 * arbeitet der Service Worker wie bisher: Netz zuerst, gespeicherte Fassung nur ohne Netz.
 * Audio der App (assets/…mp3, assets/…m4a): Safari/iOS lädt Ton nur in Teilen (Anfrage mit „Range“-Kopf). Solche
 * Anfragen beantwortet der Service Worker aus der vollständig gespeicherten Datei (206 Partial Content); fehlt sie,
 * lädt er sie einmal ganz und speichert sie. Nach jeder vollständig abgelegten Fassung werden die Audiodateien des
 * Verzeichnisses zusätzlich vorab gespeichert (nebenbei, ohne die Fassung davon abhängig zu machen).
 * Fremde Adressen (Supabase, YouTube, Schriften) werden nicht angefasst. Lernstände liegen im Browser
 * (localStorage) und werden hier nie berührt.
 */
const CACHE = 'daje-offline-v2'; // Laufzeit-Ablage (Netz zuerst), wie bisher; v2: Audio mit Range (Build 21)
const SNAP = 'daje-app-'; // vollständige, geprüfte Fassungen der App
const MANIFEST = 'versionen.json';
const HASH = 'x-daje-hash';
const AUDIO = /^assets\/(?:[^/]+\/)*[^/]+\.(?:mp3|m4a)$/i; // eigene Audiodateien (auch assets/hoeren/…)

const at = p => new URL(p, self.registration.scope).href;
const START = () => at('./');
const LIVE_KEY = () => at('__daje-live'); // in CACHE: Verzeichnis der zuletzt geladenen Fassung
const DONE_KEY = () => at('__daje-fassung'); // in daje-app-…: Verzeichnis, zuletzt geschrieben = vollständig

/* Pfad relativ zum Geltungsbereich, wie in versionen.json („app.js“, „assets/inter.woff2“). */
function relPath(url) {
  const base = new URL(self.registration.scope).pathname;
  const p = new URL(url).pathname;
  if (!p.startsWith(base)) return null;
  try {
    return decodeURIComponent(p.slice(base.length)) || 'index.html';
  } catch (e) {
    return null;
  }
}
async function hashOf(buf) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', buf));
  let s = '';
  for (let i = 0; i < 10; i++) s += d[i].toString(16).padStart(2, '0');
  return s;
}
/* Alle Dateien, die index.html selbst lädt (Skripte, Stile, Symbole). */
const referenced = html => [
  ...new Set(
    [...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map(m => m[1]).filter(u => !u.startsWith('//'))
  )
];

function stamp(buf, res, h) {
  const headers = new Headers(res.headers);
  headers.delete('content-encoding');
  headers.delete('content-length');
  headers.set(HASH, h);
  return new Response(buf, { status: res.status, statusText: res.statusText, headers });
}
const json = v =>
  new Response(JSON.stringify(v), { headers: { 'content-type': 'application/json' } });

/* Verzeichnis der Fassung, die gerade geladen ist: { id, files } oder null (dann Verhalten wie bisher).
   id ist die Prüfsumme über alle Dateien: Jede Änderung an irgendeiner Datei ergibt eine neue Fassung. */
let live;
async function getLive() {
  if (live !== undefined) return live;
  try {
    const r = await (await caches.open(CACHE)).match(LIVE_KEY());
    live = r ? await r.json() : null;
  } catch (e) {
    live = null;
  }
  return live;
}
async function setLive(v) {
  live = v;
  const c = await caches.open(CACHE);
  if (v) await c.put(LIVE_KEY(), json(v));
  else await c.delete(LIVE_KEY());
}
async function fetchManifest(init) {
  try {
    const r = await fetch(at(MANIFEST), { credentials: 'same-origin', ...init });
    const m = r.ok ? await r.json() : null;
    return m &&
      /^[0-9a-f]{20}$/.test(m.fassung || '') &&
      m.files &&
      typeof m.files['index.html'] === 'string'
      ? m
      : null;
  } catch (e) {
    return null;
  }
}
const snapNames = async () => (await caches.keys()).filter(k => k.startsWith(SNAP));
/* Gespeicherte Fassung mit passender Prüfsumme, zuerst in der Ablage `prefer`; Fund in einer anderen Ablage
   wird nach `prefer` übernommen. */
async function findStamped(key, want, prefer) {
  const names = [prefer, ...(await snapNames()).filter(n => n !== prefer), CACHE];
  for (const name of names) {
    const c = await caches.open(name);
    const r = await c.match(key);
    if (r && r.headers.get(HASH) === want) {
      if (name !== prefer) await (await caches.open(prefer)).put(key, r.clone());
      return r;
    }
  }
  return null;
}
/* Netzantwort prüfen und mit Prüfsumme ablegen. Gleiche Datei wird nie doppelt geladen. */
const inflight = new Map();
function remember(key, want, snap, resPromise) {
  const k = key + ' ' + want;
  const p = (async () => {
    const res = await resPromise;
    if (!res || !res.ok || res.type !== 'basic') return false;
    const buf = await res.arrayBuffer();
    if ((await hashOf(buf)) !== want) return false;
    await (await caches.open(snap)).put(key, stamp(buf, res, want));
    return true;
  })()
    .catch(() => false)
    .finally(() => {
      if (inflight.get(k) === p) inflight.delete(k);
    });
  inflight.set(k, p);
  return p;
}
const fetchFresh = key => fetch(key, { cache: 'no-cache', credentials: 'same-origin' });

/* Audio der Fassung vorab speichern (Build 21): ohne Netz spielt es dann auch, wenn es vorher nie abgespielt wurde.
   Nebenbei und ohne Einfluss darauf, ob die Fassung als vollständig gilt. */
async function precacheAudio(v, name) {
  await Promise.all(
    Object.keys(v.files)
      .filter(p => AUDIO.test(p))
      .map(async p => {
        const key = at(p),
          want = v.files[p];
        if (!(await findStamped(key, want, name)))
          await remember(key, want, name, fetch(key, { credentials: 'same-origin' }));
      })
  ).catch(() => {});
}
/* Fassung vollständig ablegen; erst danach ersetzt sie die vorige für den Offline-Betrieb. */
async function buildSnapshot(v, indexRes, delay) {
  const name = SNAP + v.id;
  const c = await caches.open(name);
  if (await c.match(DONE_KEY())) {
    await precacheAudio(v, name); // auch für Fassungen, die schon vor Build 21 vollständig waren
    return true;
  }
  // Die Seite fordert ihre Dateien gleich selbst an; diese Anfragen zuerst laufen lassen und dann mitnutzen.
  if (delay) await new Promise(r => setTimeout(r, delay));
  const buf = await indexRes.arrayBuffer();
  const need = referenced(new TextDecoder().decode(buf))
    .map(u => relPath(at(u)))
    .filter(p => p && v.files[p]);
  const one = async p => {
    const key = at(p),
      want = v.files[p];
    if (await findStamped(key, want, name)) return true;
    // Ältere Ablage ohne Prüfsumme (bisheriger Service Worker): gleicher Inhalt muss nicht neu geladen werden.
    const old = await caches.match(key);
    if (old && !old.headers.get(HASH)) {
      const b = await old.clone().arrayBuffer();
      if ((await hashOf(b)) === want) {
        await c.put(key, stamp(b, old, want));
        return true;
      }
    }
    // Meist liegt die Datei noch im Browser-Zwischenspeicher (gerade geladen): Prüfsumme entscheidet, kein Netz nötig.
    const pending = inflight.get(key + ' ' + want);
    if (pending && (await pending)) return true;
    if (
      await remember(
        key,
        want,
        name,
        fetch(key, { cache: 'force-cache', credentials: 'same-origin' })
      )
    )
      return true;
    return (
      (await remember(key, want, name, fetchFresh(key))) || !!(await findStamped(key, want, name))
    );
  };
  if (!(await Promise.all(need.map(p => one(p).catch(() => false)))).every(Boolean)) return false;
  // Weitere schon gespeicherte, unveränderte Dateien (Bilder, Schriften) aus der vorigen Fassung übernehmen.
  for (const other of await snapNames()) {
    if (other === name) continue;
    const oc = await caches.open(other);
    for (const req of await oc.keys()) {
      const p = relPath(req.url);
      if (!p || !v.files[p] || (await c.match(req))) continue;
      const r = await oc.match(req);
      if (r && r.headers.get(HASH) === v.files[p]) await c.put(req, r);
    }
  }
  await c.put(START(), stamp(buf, indexRes, v.files['index.html']));
  await c.put(DONE_KEY(), json(v));
  // Vorige Fassungen und doppelte Einträge der Laufzeit-Ablage freigeben.
  const cur = await getLive();
  for (const other of await snapNames())
    if (other !== name && (!cur || other !== SNAP + cur.id)) await caches.delete(other);
  const rt = await caches.open(CACHE);
  await Promise.all(need.map(p => rt.delete(at(p))));
  await rt.delete(START());
  await precacheAudio(v, name);
  return true;
}
/* Neueste vollständige Fassung (für den Start ohne Netz). */
async function completeSnapshot() {
  const cur = await getLive();
  const names = (await snapNames()).reverse();
  if (cur) names.sort((a, b) => (b === SNAP + cur.id) - (a === SNAP + cur.id));
  for (const name of names) {
    const r = await (await caches.open(name)).match(DONE_KEY());
    if (r) return { name, v: await r.json() };
  }
  return null;
}

async function precache() {
  const [res, man] = await Promise.all([
    fetch('./', { cache: 'no-cache' }),
    fetchManifest({ cache: 'no-cache' })
  ]);
  if (!res.ok) return;
  const buf = await res.clone().arrayBuffer();
  if (man && (await hashOf(buf)) === man.files['index.html']) {
    const v = { id: man.fassung, files: man.files };
    await setLive(v);
    if (await buildSnapshot(v, res.clone(), 0)) return;
  }
  // Ohne gültiges Verzeichnis: wie bisher alles aus index.html in die Laufzeit-Ablage.
  const c = await caches.open(CACHE);
  const html = new TextDecoder().decode(buf);
  await c.put('./', res);
  await Promise.all(referenced(html).map(u => c.add(u).catch(() => {})));
}

self.addEventListener('install', e => {
  e.waitUntil(precache().catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches
      .keys()
      .then(keys =>
        Promise.all(
          keys.filter(k => k.startsWith('daje-offline-') && k !== CACHE).map(k => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

async function navigate(e) {
  const req = e.request;
  let res, man;
  try {
    [res, man] = await Promise.all([fetch(req), fetchManifest()]);
  } catch (err) {
    // Kein Netz: vollständige Fassung, sonst die bisherige Ablage.
    const snap = await completeSnapshot();
    if (snap) {
      const r = await (await caches.open(snap.name)).match(START());
      if (r) {
        await setLive(snap.v);
        return r;
      }
    }
    await setLive(null);
    return (await caches.match(START(), { ignoreSearch: true })) || Response.error();
  }
  if (!res.ok || res.type !== 'basic') return res;
  const buf = await res.clone().arrayBuffer();
  if (man && (await hashOf(buf)) === man.files['index.html']) {
    const v = { id: man.fassung, files: man.files };
    await setLive(v);
    const copy = res.clone();
    e.waitUntil(buildSnapshot(v, copy, 2000).catch(() => false));
  } else {
    await setLive(null);
    const copy = res.clone();
    e.waitUntil(
      caches
        .open(CACHE)
        .then(c => c.put(START(), copy))
        .catch(() => {})
    );
  }
  return res;
}

/* Datei mit bekannter Prüfsumme: gespeicherte Fassung sofort, sonst frisch vom Server (danach gespeichert). */
async function versioned(e, key, want, v) {
  const name = SNAP + v.id;
  const hit = await findStamped(key, want, name);
  if (hit) return hit;
  const pending = inflight.get(key + ' ' + want);
  if (pending && (await pending)) {
    const r = await findStamped(key, want, name);
    if (r) return r;
  }
  try {
    const res = await fetchFresh(key);
    if (res.ok && res.type === 'basic')
      e.waitUntil(remember(key, want, name, Promise.resolve(res.clone())));
    return res;
  } catch (err) {
    return (await caches.match(key)) || Response.error();
  }
}

/* Bisheriges Verhalten: Netz zuerst, Antwort zusätzlich speichern, ohne Netz die gespeicherte Fassung. */
function networkFirst(req) {
  return fetch(req)
    .then(res => {
      if (res.ok && res.type === 'basic') {
        const copy = res.clone();
        caches
          .open(CACHE)
          .then(c => c.put(req, copy))
          .catch(() => {});
      }
      return res;
    })
    .catch(async () => (await caches.match(req, { ignoreSearch: true })) || Response.error());
}

/* Teil-Anfrage („Range: bytes=a-b“) aus der vollständigen Datei beantworten: 206 mit Content-Range,
   unerfüllbarer Bereich 416. Nur ein Bereich je Anfrage (so fragen Safari und Chromium bei Audio). */
async function sliceRange(full, header) {
  const buf = await full.arrayBuffer();
  const size = buf.byteLength;
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(header).trim());
  let start, end;
  if (m && m[1] !== '') {
    start = +m[1];
    end = m[2] === '' ? size - 1 : Math.min(+m[2], size - 1);
  } else if (m && m[2] !== '') {
    start = Math.max(0, size - +m[2]); // „bytes=-500“: die letzten 500 Bytes
    end = size - 1;
  }
  const type = full.headers.get('content-type') || 'application/octet-stream';
  if (start === undefined || start >= size || end < start)
    return new Response('', {
      status: 416,
      statusText: 'Range Not Satisfiable',
      headers: { 'content-range': 'bytes */' + size, 'accept-ranges': 'bytes' }
    });
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'content-type': type,
      'content-length': String(end - start + 1),
      'content-range': `bytes ${start}-${end}/${size}`,
      'accept-ranges': 'bytes'
    }
  });
}
/* Audio der App mit Range-Kopf: gespeicherte Datei (geprüfte Fassung, sonst Laufzeit-Ablage); fehlt sie, einmal
   vollständig laden, speichern und daraus den Teil liefern. Ohne Netz und ohne Ablage: Fehler wie bisher. */
async function audioRange(e, p) {
  const req = e.request;
  const key = at(p);
  const v = await getLive();
  const want = v && v.files[p];
  let full = want ? await findStamped(key, want, SNAP + v.id) : null;
  if (!full && !want) full = await caches.match(key, { ignoreSearch: true });
  if (!full) {
    try {
      const res = await fetch(key, { credentials: 'same-origin' });
      if (res.status === 200 && res.type === 'basic') {
        const buf = await res.arrayBuffer();
        if (want) {
          if ((await hashOf(buf)) === want)
            await (await caches.open(SNAP + v.id)).put(key, stamp(buf, res, want));
        } else await (await caches.open(CACHE)).put(key, stamp(buf, res, ''));
        full = new Response(buf, { status: 200, headers: res.headers });
      } else return res;
    } catch (err) {
      full = await caches.match(key, { ignoreSearch: true }); // ältere Fassung der Datei, falls vorhanden
    }
  }
  return full ? sliceRange(full, req.headers.get('range')) : Response.error();
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.headers.has('range')) {
    // Teil-Anfragen nur für eigenes Audio selbst beantworten; alles andere wie bisher direkt ans Netz.
    const p = relPath(req.url);
    if (p && AUDIO.test(p)) return e.respondWith(audioRange(e, p));
    return;
  }
  if (url.pathname.endsWith('/yt.html')) return; // Videohülle der iOS-App, nie speichern
  // Alle Seitenaufrufe der App (auch ?klasse=…, ?hoeren=…) teilen sich dieselbe index.html. Andere Seiten
  // (z. B. eine Vorlage aus examples/ im eigenen Tab) laufen wie jede andere Datei über „Netz zuerst“.
  if (req.mode === 'navigate' && relPath(req.url) === 'index.html')
    return e.respondWith(navigate(e));
  if (req.mode === 'navigate') return e.respondWith(networkFirst(req));
  e.respondWith(
    (async () => {
      const v = await getLive();
      const p = !url.search && relPath(req.url);
      const want = v && p && p !== 'index.html' && v.files[p];
      return want ? versioned(e, url.href, want, v) : networkFirst(req);
    })()
  );
});
