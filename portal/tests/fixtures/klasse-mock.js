/* Nachgebauter Supabase-Client für die Live-Übersicht der Lehrkraft (nur Testdaten, erfundene Namen).
   Drei Übungen; Ergebnisse teils mit Teilwertung je Lücke (`u`, neu), teils nur mit Rohantwort `a` (ältere Fassung). */
window.__mockSb = function (nPeople = 24) {
  const items = ['g:g-ecco1-passato-prossimo-essere-l1', 'g:g-ecco1-passato-prossimo-essere-l3', 'g:g-ecco1-passato-prossimo-essere-m1'];
  const names = ['Anna B.', 'Ben K.', 'Carla M.', 'David S.', 'Elena R.', 'Felix W.', 'Greta H.', 'Hannes P.', 'Ida L.', 'Jonas F.', 'Klara N.', 'Leon T.', 'Mia G.', 'Noah V.', 'Olivia D.', 'Paul Z.', 'Quirin A.', 'Rosa E.', 'Simon J.', 'Tina O.', 'Ugo C.', 'Vera Y.', 'Wim X.', 'Zoe Q.'].slice(0, nPeople);
  const now = Date.now();
  const gaps = ['è andato', 'è venuta', 'abbiamo preso', 'è caduto', 'è rimasta', 'sono tornati', 'hanno fatto', 'ho visto'];
  const ps = names.map((name, i) => {
    const res = [];
    if (i % 4 !== 3) res.push({ task_id: items[1].slice(2), correct: 5, total: 8, done: true, attempts: 1, answers: { q1: { ok: false, a: JSON.stringify({ g1: 'sono', g2: 'è', g3: 'siamo', g4: 'sono' }) } }, updated_at: new Date(now - 3e5).toISOString() });
    if (i % 2 === 0) {
      const a = gaps.slice();
      a[1] = 'è venuto';
      const u = {};
      a.forEach((v, k) => (u['g' + (k + 1)] = v === gaps[k] ? 1 : v));
      res.push({ task_id: items[2].slice(2), correct: 7, total: 8, done: true, attempts: 1, answers: { q1: { ok: false, a: '', u } }, updated_at: new Date(now - 1e5).toISOString() });
    }
    return { id: 'p' + i, name, joined_at: new Date(now - 9e5 + i * 1000).toISOString(), last_seen: new Date(now - (i % 3) * 30000).toISOString(), blocked: false, block_reason: null, hand_at: i === 7 ? new Date(now - 60000).toISOString() : null, daje_results: res };
  });
  const lesson = { id: 'L1', code: 'AB12CD34EF', title: 'Passato prossimo mit essere', items, packages: [], expires_at: new Date(now + 864e5).toISOString(), closed: false, locked: false, message: null, timer_end: null, hide_names: false, created_at: new Date(now - 9e5).toISOString(), daje_participants: ps };
  window.__rpcCalls = [];
  window.__inserts = [];
  // Build 14: Änderungen an der Sitzung merken und anwenden (Nachschieben, Nachricht, Timer)
  window.__updates = [];
  window.__mockLesson = lesson;
  const chain = table => {
    const q = {};
    ['select', 'eq', 'gt', 'order', 'limit', 'delete', 'upsert'].forEach(m => (q[m] = () => q));
    q.update = patch => (window.__updates.push([table, patch]), table === 'daje_lessons' && window.__mockApply && Object.assign(lesson, patch), q);
    // Build 10: Anlegen einer Sitzung (klCreate) – Nutzlast merken, Code zurückgeben
    q.insert = row => (window.__inserts.push([table, row]), q);
    q.single = async () => ({ data: { code: lesson.code }, error: null });
    q.maybeSingle = async () => ({ data: lesson, error: null });
    q.then = (res, rej) => Promise.resolve({ data: table === 'daje_lessons' ? [lesson] : table === 'daje_participants' ? ps : null, error: null }).then(res, rej);
    return q;
  };
  sb = { from: chain, rpc: async (name, body) => (window.__rpcCalls.push([name, body]), { data: null, error: null }), auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) } };
  ACC.user = { id: 'u1', email: 'lehrkraft@example.org' };
  return lesson.code;
};
