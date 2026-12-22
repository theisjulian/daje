/*
 * daje · Offline-Betrieb (Service Worker).
 * Online gilt immer das Netz: Jede Anfrage geht zuerst an den Server, die Antwort wird zusätzlich gespeichert.
 * Nur wenn das Netz fehlt, kommt die gespeicherte Fassung. So sieht niemand alte Stände, und daje läuft
 * auch bei schwachem Schul-WLAN oder ganz ohne Netz weiter (Lernstand liegt ohnehin im Browser).
 * Fremde Adressen (Supabase, YouTube, Schriften) werden nicht angefasst.
 */
const CACHE = 'daje-offline-v1';

async function precache() {
  const c = await caches.open(CACHE);
  const res = await fetch('./', { cache: 'no-cache' });
  if (!res.ok) return;
  const html = await res.clone().text();
  await c.put('./', res);
  const urls = [...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map(m => m[1]).filter(u => !u.startsWith('//'));
  await Promise.all([...new Set(urls)].map(u => c.add(u).catch(() => {})));
}

self.addEventListener('install', e => {
  e.waitUntil(precache().catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches
      .keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('daje-offline-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/yt.html')) return; // Videohülle der iOS-App, nie als Startseite speichern
  // Alle Seitenaufrufe (auch ?klasse=…, ?hoeren=…) teilen sich dieselbe index.html.
  const key = req.mode === 'navigate' ? new URL('./', self.registration.scope).href : req;
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(key, copy)).catch(() => {});
        }
        return res;
      })
      .catch(async () => (await caches.match(key, { ignoreSearch: true })) || Response.error())
  );
});
