// Build 21 · Hören (UEBERGABE-OPUS.md 7k-b21-hoeren): Audio offline per Range (Service Worker) und Hörpakete mit Link auf echte
// Videobotschaften (governo.it). Reine Daten- und Logikprüfung, kein Browser (Browser: offline.e2e.cjs, Schritt „Build 21“).
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const dist = fs.existsSync('dist/content-contract.js') ? 'dist' : 'docs';
const { validatePackage, transcriptVisible } = require('../' + dist + '/content-contract.js');
let n = 0;
const ok = (cond, msg) => (assert.ok(cond, msg), n++);

(async () => {
  /* ---------- 1. Service Worker: Teilanfragen aus der vollständigen Datei ---------- */
  const sw = fs.readFileSync(path.join(dist, 'sw.js'), 'utf8');
  const ctx = {
    self: { addEventListener() {}, registration: { scope: 'http://x/' }, location: { origin: 'http://x' } },
    caches: {},
    crypto: globalThis.crypto,
    Response,
    Headers,
    URL,
    TextDecoder,
    fetch: () => Promise.reject(new Error('kein Netz im Test')),
    setTimeout
  };
  vm.createContext(ctx);
  vm.runInContext(sw + ';this.sliceRange=sliceRange;this.AUDIO=AUDIO;this.CACHE=CACHE;', ctx);
  const buf = new Uint8Array(5000).map((_, i) => i % 251);
  const full = () => new Response(buf, { headers: { 'content-type': 'audio/mpeg' } });
  const r = async h => {
    const res = await ctx.sliceRange(full(), h);
    const b = new Uint8Array(await res.arrayBuffer());
    return { s: res.status, cr: res.headers.get('content-range'), cl: res.headers.get('content-length'), ar: res.headers.get('accept-ranges'), ct: res.headers.get('content-type'), b };
  };
  let x = await r('bytes=0-1023');
  ok(x.s === 206 && x.cr === 'bytes 0-1023/5000' && x.cl === '1024' && x.ar === 'bytes' && x.ct === 'audio/mpeg', 'Range 0-1023: ' + JSON.stringify(x.cr));
  ok(x.b.length === 1024 && x.b[0] === 0 && x.b[1023] === 1023 % 251, 'richtige Bytes');
  x = await r('bytes=4000-');
  ok(x.s === 206 && x.cr === 'bytes 4000-4999/5000' && x.b.length === 1000 && x.b[0] === 4000 % 251, 'offenes Ende');
  x = await r('bytes=-10');
  ok(x.s === 206 && x.cr === 'bytes 4990-4999/5000' && x.b.length === 10, 'letzte Bytes (Suffix)');
  x = await r('bytes=4500-99999');
  ok(x.s === 206 && x.cr === 'bytes 4500-4999/5000', 'Ende über Dateigröße wird gekappt');
  for (const h of ['bytes=5000-', 'bytes=9-3', 'bytes=0-1,5-9', 'items=0-1', 'bytes=-'])
    ok((await r(h)).s === 416 && (await r(h)).cr === 'bytes */5000', 'unerfüllbar → 416: ' + h);
  ok(ctx.AUDIO.test('assets/voa-welcome.mp3') && ctx.AUDIO.test('assets/hoeren/paket.m4a'), 'eigenes Audio erkannt');
  ok(!ctx.AUDIO.test('app.js') && !ctx.AUDIO.test('x/assets/a.mp3') && !ctx.AUDIO.test('assets/inter.woff2'), 'nur Audio unter assets/');
  ok(ctx.CACHE === 'daje-offline-v2', 'Laufzeit-Ablage neu (v2)');
  ok(/req\.headers\.has\('range'\)/.test(sw) && /audioRange\(e, p\)/.test(sw), 'Range-Anfragen für Audio beantwortet, sonst wie bisher durchgereicht');
  ok(/precacheAudio\(v, name\)/.test(sw), 'Audio der Fassung wird vorab gespeichert');

  /* ---------- 2. Hörpakete mit Link auf governo.it ---------- */
  const c = {};
  vm.createContext(c);
  vm.runInContext(fs.readFileSync(path.join(dist, 'listening-data.js'), 'utf8') + ';this.s=LISTENING_SEEDS;', c);
  const wortlaut = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'governo-wortlaut.json'), 'utf8'));
  const IDS = ['it-b1-gov-colletta-alimentare', 'it-b1-gov-corri-libera', 'it-b1-gov-cucina-unesco', 'it-b2-gov-italofonia', 'it-b2-gov-norcia-basilica'];
  const gov = c.s.filter(p => /-gov-/.test(p.id));
  ok(JSON.stringify(gov.map(p => p.id)) === JSON.stringify(IDS), 'genau die fünf Pakete: ' + gov.map(p => p.id));
  ok(gov.filter(p => p.level === 'B1').length === 3 && gov.filter(p => p.level === 'B2').length === 2, 'drei B1 (Kl. 10/11), zwei B2 (Kl. 12/13)');
  const sentences = t => t.split(/(?<=[.!?»])\s+(?=[A-ZÀ-Ý«])/);
  for (const p of gov) {
    const v = validatePackage(JSON.parse(JSON.stringify(p)));
    ok(v.ok, p.id + ': ' + (v.errors || []).join('; '));
    ok(['unchecked', 'checked'].includes(p.reviewStatus), p.id + ': reviewStatus gesetzt');
    ok(p.media.type === 'link' && /^https:\/\/www\.governo\.it\/it\/articolo\/[a-z0-9-]+(\/\d+)?$/.test(p.media.url), p.id + ': Link auf die offizielle Seite (kein Video-Server)');
    ok(!/youtube|youtu\.be|\.mp4|\.mp3/i.test(JSON.stringify([p.media, p.sources.map(s => s.url)])), p.id + ': nichts eingebettet, kein Medien-Server');
    ok(!p.coverImage && !p.localMedia, p.id + ': keine Bilder oder Dateien von Dritten');
    ok(!p.transcript && p.transcriptPublic === false && !transcriptVisible(p), p.id + ': keine Mitschrift in daje');
    ok(/Audio\/Video auf der offiziellen Seite \(externer Link\)/.test(p.description), p.id + ': Hinweis externer Link');
    ok(new RegExp(p.level === 'B1' ? '^Kl\\. 10/11' : '^Kl\\. 12/13 · Abitur Teil A').test(p.description), p.id + ': Klassenstufe');
    const s = p.sources[0];
    ok(s.url === p.media.url && /CC BY 3\.0 IT/.test(s.citation) && /note-legali/.test(s.citation) && s.rights === 'cleared', p.id + ': Quelle mit Lizenz');
    ok(p.reviewNotes.some(t => /Nicht am Video geprüft/.test(t)) && p.reviewNotes.some(t => /Ausschnitt: das ganze Video/.test(t)), p.id + ': ehrliche Prüfhinweise');
    ok(p.vocabulary.length >= 8, p.id + ': Wortschatz vor dem Hören');
    ok(p.teacherNotes.warmup.some(t => /erst, wenn du die Aufgaben gelöst hast/.test(t)), p.id + ': Text auf der Seite erst nach dem Lösen');
    // Belege: jeder Satz des Belegs steht wörtlich im amtlichen Wortlaut; die Lösung zeigt ihn.
    const w = wortlaut[p.id];
    ok(w && w.text.length >= 5, p.id + ': Wortlaut im Test hinterlegt');
    const all = w.text.join(' ').split(/\s+/).join(' ').replace(/'/g, '’'); // typografische Apostrophe wie im Bestand
    const words = all.split(/\s+/).length;
    ok(p.level === 'B1' ? words >= 150 && words <= 320 : words >= 250 && words <= 450, p.id + ': Länge ' + words + ' Wörter');
    ok(p.reviewNotes.some(t => t.includes(words + ' Wörter')), p.id + ': Wortzahl in den Prüfhinweisen');
    ok(p.questions.length >= 7, p.id + ': mindestens sieben Aufgaben');
    for (const q of p.questions) {
      ok(q.evidence && sentences(q.evidence).every(t => all.includes(t)), p.id + '/' + q.id + ': Beleg nicht im Wortlaut');
      ok(q.explanation.includes('«' + q.evidence + '»'), p.id + '/' + q.id + ': Beleg in der Lösung');
      if (q.type === 'short_answer' || q.type === 'note_fill')
        for (const a of q.type === 'note_fill' ? q.gaps.flatMap(g => g.acceptedAnswers.slice(0, 1)) : [q.acceptedAnswers[0]])
          ok(String(a).toLowerCase().split(/\s+/).filter(t => t.length > 3 || /^\d+$/.test(t)).every(t => all.toLowerCase().includes(t)), p.id + '/' + q.id + ': Lösung „' + a + '“ steht im Wortlaut');
    }
    // Arbeitskopie in inhalte/ entspricht dem ausgelieferten Paket
    const file = path.join(__dirname, '..', '..', 'inhalte', p.id + '.json');
    ok(fs.existsSync(file) && JSON.stringify(JSON.parse(fs.readFileSync(file, 'utf8'))) === JSON.stringify(p), p.id + ': inhalte/ gleich');
  }
  ok(new Set(c.s.map(p => p.id)).size === c.s.length, 'IDs eindeutig');

  /* ---------- 3. Ehrliche Hinweise bleiben ---------- */
  const views = fs.readFileSync(path.join(dist, 'views.js'), 'utf8');
  ok(/Hörverstehen im Abiturformat ist noch im Aufbau/.test(views), 'Abitur-Karte: Hörverstehen weiter „im Aufbau“');
  // Build 42 (L41-21): „Lies zuerst die Aufgaben“ nur noch ohne den Kasten „Zuerst die Fragen lesen“
  ok(/Steht dort auch der Text, lies ihn erst nach dem Lösen\./.test(views) && /Lies zuerst die Aufgaben\. /.test(views), 'Hinweis am Link');
  ok(!fs.existsSync(path.join(dist, 'assets', 'hoeren')), 'keine erzeugten oder eingelesenen Audiodateien');
  const rows = fs.readFileSync(path.join(dist, 'i18n-rows-2.js'), 'utf8');
  ok(rows.includes('Keine Mitschrift in daje. Alle Aufgaben lassen sich mit dem Audio oder Video auf der verlinkten Seite lösen.'), 'i18n');

  console.log('hoeren21: ' + n + ' Prüfungen bestanden');
})().catch(e => {
  console.error(e);
  process.exit(1);
});
