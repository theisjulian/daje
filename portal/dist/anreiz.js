'use strict';
/* Anreize (Build 49), belegt in uebergabe/EMPIRIE.md und quellen.js:
 *   Etappen je Lektion: nahes, erreichbares Ziel, gezählt an sicheren Wörtern (Stufe ab 3), nicht an Klicks
 *   Wochenziel mit freien Tagen (3, 4 oder 5) statt einer Serie, die reißen kann; montags neu, ohne Rückblick
 *   Wenn-dann-Plan: ein Satz, nur auf diesem Gerät, „Nein danke“ fragt nicht wieder
 * Bewusst nicht: Punkte, Abzeichen, Ranglisten, Tage in Folge, Zufallsbelohnungen, Verlustmeldungen. */
const ETAPPE = 10;
function etappenStand(les = typeof recommendedLesson === 'function' ? recommendedLesson() : null) {
  if (!les || les.wendungen || !les.words?.length) return null;
  const pflicht = les.words.filter(w => !les.opt?.has(w.id)),
    all = pflicht.length ? pflicht : les.words,
    n = all.length,
    sicher = all.filter(w => (records[w.id]?.step || 0) >= 3).length,
    heute = all.filter(w => records[w.id]?.lastDay === nowDate() && !records[w.id].difficult && (records[w.id].step || 0) >= 1).length,
    gesamt = Math.max(1, Math.ceil(n / ETAPPE)),
    fertig = sicher >= n ? gesamt : Math.floor(sicher / ETAPPE);
  return { les, all, n, sicher, heute, gesamt, fertig, fehlen: Math.min(n, (fertig + 1) * ETAPPE) - sicher, unit: String(les.unit), geuebt: all.filter(w => records[w.id]).length };
}
/* Startseite: ein Weg mit Etappen, darunter – falls gewählt – der eigene Plan */
function etappenHTML() {
  const e = etappenStand();
  if (!e || !e.geuebt) return '';
  const m = /^(\d+) · (.+)$/.exec(e.unit),
    name = m ? m[2] : e.unit,
    anteil = i => (i < e.fertig ? 100 : i === e.fertig ? Math.round((100 * (e.sicher - e.fertig * ETAPPE)) / Math.max(1, Math.min(ETAPPE, e.n - e.fertig * ETAPPE))) : 0);
  const text = e.sicher >= e.n ? 'Alle Wörter dieser Lektion sitzen.' : `Noch ${plural(e.fehlen, 'Wort', 'Wörter')} bis zur nächsten Etappe`;
  return `<section class="etappe glass" data-vol="${e.les.vol || 1}"><button class="etappe-kopf" data-nav="fortschritt">${m ? `<span class="lj-nr">${m[1]}</span>` : ''}<span class="etappe-text"><b lang="it">${esc(name)}</b><small>${text}</small></span><span class="etappe-zahl"><b>${e.sicher}</b><small>von ${e.n} sicher</small></span></button><div class="etappe-weg" aria-hidden="true">${Array.from({ length: e.gesamt }, (_, i) => `<i style="--a:${anteil(i)}%"${i < e.fertig ? ' class="da"' : ''}></i>`).join('')}</div>${e.heute ? `<p class="etappe-heute">Heute gefestigt: <b>${e.heute}</b></p>` : ''}${planZeileHTML()}</section>`;
}
/* Ergebnis: Etappe in dieser Runde erreicht? Zwei Sätze aus der Liste, die man jetzt versteht. */
function etappenStart() {
  const e = etappenStand();
  return e ? { unit: e.unit, vol: e.les.vol, fertig: e.fertig, ids: e.all.map(w => w.id) } : null;
}
function etappenErgebnisHTML(s) {
  const v = s?.etappe;
  if (!v) return '';
  const sicher = v.ids.filter(id => (records[id]?.step || 0) >= 3);
  const jetzt = sicher.length >= v.ids.length ? Math.ceil(v.ids.length / ETAPPE) : Math.floor(sicher.length / ETAPPE);
  if (jetzt <= v.fertig) return '';
  const byId = new Map(allTrainingWords().map(w => [w.id, w]));
  const frisch = s.words.filter(w => sicher.includes(w.id) && w.example);
  const saetze = [...new Set([...frisch, ...sicher.map(id => byId.get(id)).filter(w => w?.example)].map(w => w.example))].slice(0, 2);
  return `<div class="etappe-da"><p><b>Etappe geschafft</b> <span>${sicher.length} Wörter aus <span lang="it">${esc(v.unit.replace(/^\d+ · /, ''))}</span> sitzen.</span></p>${saetze.length ? `<p class="small muted">Das verstehst du jetzt:</p><ul lang="it">${saetze.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>`;
}
/* ---- Woche ---- */
const wochenZiel = () => ([3, 4, 5].includes(activeProfile().weekGoal) ? activeProfile().weekGoal : 4);
function wochenStand() {
  const act = activeDays(),
    d = new Date(),
    wt = (d.getDay() + 6) % 7;
  const tage = Array.from({ length: 7 }, (_, i) => {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() - wt + i);
    return { on: act.has(dateKey(x)), heute: i === wt };
  });
  return { tage, n: tage.filter(t => t.on).length, ziel: wochenZiel() };
}
function wochenZielHTML() {
  return `<label class="goal-picker">Mein Wochenziel<select id="week-goal">${[3, 4, 5].map(n => `<option value="${n}" ${wochenZiel() === n ? 'selected' : ''}>an ${n} Tagen</option>`).join('')}</select></label>`;
}
/* ---- Wenn-dann-Plan ---- */
const PLAN_KEY = 'daje-plan-v1';
const PLAN_WANN = ['Nach dem Mittagessen', 'Nach den Hausaufgaben', 'Im Bus oder in der Bahn', 'Abends vor dem Schlafen', 'Abends, und morgens noch einmal'];
const PLAN_SONST = [
  ['weniger', 'Dann nur 5 Wörter'],
  ['morgen', 'Dann am nächsten Tag']
];
function planLesen() {
  try {
    return JSON.parse(localStorage.getItem(PLAN_KEY) || '{}')[activeProfile().id] || null;
  } catch {
    return null;
  }
}
function planSetzen(p) {
  try {
    const all = JSON.parse(localStorage.getItem(PLAN_KEY) || '{}');
    if (p) all[activeProfile().id] = p;
    else delete all[activeProfile().id];
    localStorage.setItem(PLAN_KEY, JSON.stringify(all));
  } catch {}
}
let planOffen = null; // { wann } während der Auswahl
function planZeileHTML() {
  const p = planLesen();
  if (planOffen || !p || p.nein || !PLAN_WANN[p.wann]) return '';
  return `<div class="plan-zeile"><p><b>${PLAN_WANN[p.wann]}</b> <span>übe ich.</span> <span>${p.sonst === 'morgen' ? 'Klappt es nicht, dann am nächsten Tag.' : 'Klappt es nicht, dann nur 5 Wörter.'}</span></p><button class="quiet" data-plan="neu">Ändern</button></div>`;
}
/* Angebot ab dem zweiten Übungstag, einmal; Auswahl in zwei Schritten */
function planHTML() {
  const p = planLesen();
  if (!planOffen && (p || activeDays().size < 2)) return '';
  const zwei = planOffen && planOffen.wann != null;
  return `<section class="plan glass" aria-labelledby="plan-h"><div><h2 id="plan-h">${zwei ? 'Und wenn etwas dazwischenkommt?' : 'Wann passt es dir am besten?'}</h2><p class="small muted">${zwei ? 'Mit einem Plan B bleibt man leichter dran.' : 'Eine feste Gelegenheit hilft beim Dranbleiben. Bleibt nur auf diesem Gerät.'}</p></div><div class="plan-wahl">${zwei ? PLAN_SONST.map(([k, t]) => `<button class="chip" data-plan="sonst" data-w="${k}">${t}</button>`).join('') : PLAN_WANN.map((t, i) => `<button class="chip" data-plan="wann" data-w="${i}">${t}</button>`).join('')}</div>${zwei ? '' : '<button class="quiet" data-plan="nein">Nein danke</button>'}</section>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-plan]');
  if (!b) return;
  const a = b.dataset.plan;
  if (a === 'neu') planOffen = {};
  if (a === 'wann') planOffen = { wann: Number(b.dataset.w) };
  if (a === 'sonst') {
    planSetzen({ wann: planOffen?.wann ?? 0, sonst: b.dataset.w });
    planOffen = null;
  }
  if (a === 'nein') {
    if (!planLesen()) planSetzen({ nein: 1 });
    planOffen = null;
  }
  const y = scrollY;
  nav('start');
  scrollTo({ top: y, behavior: 'instant' });
  document.querySelector('.plan [data-plan], .plan-zeile [data-plan]')?.focus({ preventScroll: true });
});
document.addEventListener('change', e => {
  if (e.target.id !== 'week-goal') return;
  activeProfile().weekGoal = Number(e.target.value);
  persistProfiles();
  toast('Wochenziel gespeichert.');
});
/* ---- Bedienart (Build 51): Fokusrahmen nur, wenn jemand mit der Tastatur unterwegs ist ---- */
addEventListener('pointerdown', e => document.documentElement.classList.toggle('per-touch', e.pointerType === 'touch'), true);
addEventListener('keydown', e => /^(Tab|Arrow|Escape|F6)/.test(e.key) && document.documentElement.classList.remove('per-touch'), true);
