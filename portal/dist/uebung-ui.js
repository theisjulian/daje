'use strict';
/*
 * Übungen ohne Auswahllisten: Ziehen oder Antippen, mit Maus, Finger oder Stift.
 * - Ordnen: kurze Teile als Satzbaukasten (Wörter antippen → Satzzeile, Ziehen zum Umstellen),
 *   lange Teile als Liste (am Griff ziehen, Pfeile, oder zwei Einträge nacheinander antippen).
 * - Zuordnen: Karten antippen und in das Feld legen (oder ziehen).
 * - Auswahl-Lücken: Möglichkeiten stehen direkt im Satz; nach der Wahl liest sich der Satz flüssig.
 * - Wortkasten: Wort antippen füllt die aktive bzw. nächste leere Lücke; Tippen bleibt möglich.
 * Gespeichert wird im selben Format wie bisher ({ teil: wert }), Bewertung bleibt unverändert.
 */
const ixNorm = s => String(s ?? '').normalize('NFC').toLocaleLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
/* Satzbaukasten, wenn alle Teile kurz sind (Wörter, Wortgruppen); sonst Liste. */
const ixChips = q => q.items.every(it => it.text.length <= 30) && q.items.reduce((s, it) => s + it.text.length, 0) <= 160;
/* Teil an Position n richtig? Gleich lautende Teile (zweimal „a“) dürfen die Plätze tauschen. */
/* Handy hochkant: lange Ordnen-Teile als Antipp-Folge (Build 11). Entschieden beim Aufbau der Übung. */
const ixSeq = () => innerWidth < 600 && !document.documentElement.classList.contains('is-beamer');
const ixOrderOk = (q, it, n) => n >= 1 && n <= q.items.length && ixNorm(q.items[n - 1].text) === ixNorm(it.text);

function ixStore(qid, obj) {
  const st = lessonProgress();
  st.answers[qid] = Object.keys(obj).length ? JSON.stringify(obj) : '';
  st.checked = false;
  if (!persistPortal()) toast('Antwort konnte nicht dauerhaft gespeichert werden.');
  updateListeningProgress();
}
const ixQ = id => currentLesson()?.questions.find(q => q.id === id);

/* ---------- Ordnen ---------- */
/* Build 12 (S12-03): Nach „Fehler wiederholen“ bleiben die Teile an der richtigen Stelle fest (🔒 grün) stehen,
   nur die übrigen liegen wieder im Stapel. Die Satzzeile hat dann feste Plätze; Antippen füllt den nächsten freien. */
function ixOrderKept(x, q, parts, state) {
  const k = typeof retryKeep !== 'undefined' ? retryKeep : null;
  if (!k || k.id !== x.id || state.checked || !k.parts[q.id]) return null;
  const was = answerParts(k.answers[q.id] || '');
  const ids = k.parts[q.id].filter(id => ownPart(parts, id) && String(parts[id]) === String(was[id]));
  return ids.length ? new Set(ids) : null;
}
/* Build 12 (FD-04): Satzbau-Kacheln verraten die Ränder nicht mehr – die erste Kachel klein (außer Eigennamen),
   das Satzzeichen am Ende steht fest am Zeilenende statt auf der letzten Kachel. Nur Anzeige; gespeichert und
   bewertet wird über die IDs der Teile, Druck und Lösung zeigen den Originaltext. */
function ixSatzbau(x, q) {
  const n = q.items.length;
  const show = Object.fromEntries(q.items.map(it => [it.id, it.text]));
  let end = '';
  const last = q.items[n - 1];
  const m = /^(.*\S)\s*([.!?…]+)$/u.exec(last.text);
  if (m && n >= 3 && q.items.slice(0, -1).every(it => !/[.!?…]$/u.test(it.text.trim()))) {
    show[last.id] = m[1];
    end = m[2];
  }
  const first = q.items[0];
  show[first.id] = ixKlein(show[first.id], x);
  return { show, end };
}
/* Großbuchstabe am Satzanfang → klein, wenn das Wort kein Eigenname ist (Eigenname: kommt im Paket mitten im Satz
   großgeschrieben vor, z. B. „Paolo“, „Europeana“) und keine Abkürzung (UE, DOP). „Io“ wird zu „io“. */
const ixNamen = new WeakMap();
function ixKlein(text, x) {
  const t = String(text ?? '');
  const w = (t.match(/^\p{Lu}[\p{L}’']*/u) || [])[0];
  if (!w || /\p{Lu}/u.test(w.slice(1))) return t;
  let s = x && ixNamen.get(x);
  if (x && s === undefined) {
    // alle Wörter, die irgendwo im Paket nach einem Wort (nicht nach Satzende) großgeschrieben stehen
    s = new Set();
    const all = JSON.stringify(x).replace(/\[\[[a-z0-9-]+\]\]/g, ' ');
    for (const m of all.matchAll(/[\p{L},;]\s+(\p{Lu}[\p{Ll}’']+)/gu)) s.add(m[1]);
    ixNamen.set(x, s);
  }
  if (s && s.has(w)) return t;
  return t.charAt(0).toLocaleLowerCase('it') + t.slice(1);
}
function ixOrderingHTML(x, q, parts, state) {
  const pos = it => (ownPart(parts, it.id) ? Number(parts[it.id]) : 0);
  const mark = it => (state.checked ? (ixOrderOk(q, it, pos(it)) ? ' is-correct' : ' is-wrong') : '');
  const kept = ixOrderKept(x, q, parts, state);
  const lock = it => (kept?.has(it.id) ? ' is-correct is-kept" disabled aria-disabled="true' : '');
  const chips = ixChips(q);
  const sb = chips ? ixSatzbau(x, q) : { show: {}, end: '' };
  const txt = it => esc(sb.show[it.id] ?? it.text);
  const lineCls = state.checked ? (q.items.every(it => ixOrderOk(q, it, pos(it))) ? ' is-correct' : ' is-wrong') : '';
  if (chips || ixSeq()) {
    const seq = !chips;
    const card = it =>
      seq
        ? `<button type="button" class="ix-chip sq-item${mark(it)}${lock(it)}" data-ix-item="${esc(it.id)}"><span class="ord-grip" aria-hidden="true">${kept?.has(it.id) ? '🔒' : '⠿'}</span><span class="sq-text">${txt(it)}</span></button>`
        : `<button type="button" class="ix-chip${mark(it)}${lock(it)}" data-ix-item="${esc(it.id)}">${txt(it)}</button>`;
    const end = sb.end ? ` data-end="${esc(sb.end)}"` : '';
    const hint = seq
      ? '<p class="q-hint">Tippe die Sätze in der richtigen Reihenfolge an. Zum Zurücklegen antippen, zum Umstellen am Griff ⠿ ziehen.</p>'
      : '<p class="q-hint">Tippe die Teile der Reihe nach an. Zum Umstellen ziehen, zum Zurücklegen antippen.</p>';
    if (kept) {
      // feste Plätze: richtige Teile bleiben stehen, die freien Plätze füllen sich der Reihe nach
      const at = [];
      q.items.forEach(it => pos(it) > 0 && (at[pos(it) - 1] = it));
      const slots = q.items.map((_, k) => `<span class="sb-slot${at[k] ? '' : ' is-leer'}" data-ix-pos="${k + 1}"><span class="sb-slot-n" aria-hidden="true">${k + 1}</span>${at[k] ? card(at[k]) : ''}</span>`).join('');
      const pool = seededOrder(q.items, q.id).filter(it => !(pos(it) > 0));
      return `<p class="q-hint">Die grünen Teile stehen schon richtig. Tippe die übrigen der Reihe nach an, sie füllen die freien Plätze.</p>
      <div class="sb${seq ? ' sq' : ''} sb-slots" data-ix-order="${esc(q.id)}" data-mode="chips" data-slots${seq ? ' data-axis="y"' : ''} lang="${x.language}">
        <div class="sb-line${seq ? ' sq-line' : ''}${lineCls}" data-ix-zone="line"${end} aria-label="Deine Reihenfolge">${slots}</div>
        <div class="sb-pool${seq ? ' sq-pool' : ''}" data-ix-zone="pool" aria-label="Noch übrig">${pool.map(card).join('')}</div>
      </div>`;
    }
    const placed = q.items.filter(it => pos(it) > 0).sort((a, b) => pos(a) - pos(b));
    const pool = seededOrder(q.items, q.id).filter(it => !placed.includes(it));
    // Build 11 (AL-12): Lange Sätze auf dem Handy der Reihe nach antippen (nummerierte Reihenfolge oben, Stapel darunter).
    return `${hint}
      <div class="sb${seq ? ' sq' : ''}" data-ix-order="${esc(q.id)}" data-mode="chips"${seq ? ' data-axis="y"' : ''} lang="${x.language}">
        <div class="sb-line${seq ? ' sq-line' : ''}${lineCls}" data-ix-zone="line"${end} aria-label="Deine Reihenfolge">${seq ? '' : '<span class="sb-ph">Hier entsteht deine Lösung.</span>'}${placed.map(card).join('')}${seq ? '<span class="sb-ph sq-ph">Hier entsteht deine Lösung.</span>' : ''}</div>
        <div class="sb-pool${seq ? ' sq-pool' : ''}" data-ix-zone="pool" aria-label="Noch übrig">${pool.map(card).join('')}</div>
      </div>`;
  }
  const all = q.items.every(it => pos(it) > 0);
  let list;
  if (kept) {
    // richtige Teile an ihrem Platz, die übrigen gemischt auf die freien Plätze
    const rest = seededOrder(q.items.filter(it => !kept.has(it.id)), q.id + '-r');
    list = q.items.map((_, k) => q.items.find(it => kept.has(it.id) && pos(it) === k + 1) || rest.shift());
  } else list = all ? [...q.items].sort((a, b) => pos(a) - pos(b)) : seededOrder(q.items, q.id);
  const row = (it, i) =>
    kept?.has(it.id)
      ? `<li class="ord-item is-correct is-kept" data-ix-item="${esc(it.id)}" data-kept><span class="ord-grip" aria-hidden="true">🔒</span><span class="ord-n">${i + 1}</span><span class="ord-text">${esc(it.text)}</span></li>`
      : `<li class="ord-item${all && !kept ? mark(it) : ''}" data-ix-item="${esc(it.id)}"><span class="ord-grip" aria-hidden="true">⠿</span><span class="ord-n">${i + 1}</span><button type="button" class="ord-text" data-ix-pick>${esc(it.text)}</button><span class="ord-btns"><button type="button" class="quiet" data-ix-step="-1" aria-label="Nach oben">↑</button><button type="button" class="quiet" data-ix-step="1" aria-label="Nach unten">↓</button></span></li>`;
  return `<p class="q-hint">${kept ? 'Die grünen Teile stehen schon richtig. Tausche die übrigen: Pfeile nutzen oder zwei Einträge nacheinander antippen.' : 'Ziehe am Griff ⠿, nutze die Pfeile oder tippe zwei Einträge nacheinander an, um sie zu tauschen.'}</p>
    <ol class="ord-list" data-ix-order="${esc(q.id)}" data-mode="list"${kept ? ' data-slots' : ''} lang="${x.language}">${list.map(row).join('')}</ol>`;
}
function ixOrderSave(box) {
  const obj = {};
  if (box.dataset.mode === 'chips' && box.hasAttribute('data-slots')) {
    box.querySelectorAll('[data-ix-pos]').forEach(sl => {
      const it = sl.querySelector('[data-ix-item]');
      sl.classList.toggle('is-leer', !it);
      if (it) obj[it.dataset.ixItem] = sl.dataset.ixPos;
    });
  } else {
    const ids = [...box.querySelectorAll(box.dataset.mode === 'chips' ? '[data-ix-zone="line"] [data-ix-item]' : '[data-ix-item]')].map(el => el.dataset.ixItem);
    ids.forEach((id, i) => (obj[id] = String(i + 1)));
  }
  if (box.dataset.mode === 'list') box.querySelectorAll('.ord-n').forEach((n, i) => (n.textContent = i + 1));
  ixStore(box.dataset.ixOrder, obj);
}

/* ---------- Zuordnen ---------- */
function ixMatchingHTML(x, q, parts, state) {
  const rights = seededOrder([...q.pairs.map(p => ({ id: p.id, text: p.right })), ...(q.distractors || []).map((t, i) => ({ id: 'x' + i, text: t }))], q.id);
  const used = new Set(q.pairs.map(p => (ownPart(parts, p.id) ? parts[p.id] : '')).filter(Boolean));
  // Build 13 (UI12-16): Text in eigener Zeile-Box, damit der Kartenstreifen sauber nach zwei Zeilen mit „…“ kürzt
  // (Knöpfe selbst können in WebKit/Chromium nicht zeilenweise kürzen).
  const chip = r => `<button type="button" class="ix-chip" data-ix-right="${esc(r.id)}"><span class="ix-chip-t">${rich(r.text)}</span></button>`;
  // Build 11 (AL-02): kurze Paare stehen auch auf dem Handy nebeneinander (Felder | Karten), lange über ein Blatt (blatt.js).
  const kurz = [...q.pairs.flatMap(p => [p.left, p.right]), ...(q.distractors || [])].every(t => plainRich(t).length <= 28);
  return `<p class="q-hint ix-hint-breit">Tippe eine Karte an und dann das passende Feld. Du kannst die Karten auch ziehen.</p><p class="q-hint ix-hint-schmal">Tippe auf ein Feld und wähle die passende Karte. Du kannst die Karten auch ziehen.</p>
    <div class="mt${kurz ? ' mt--kurz' : ''}" data-ix-match="${esc(q.id)}" lang="${x.language}">
      <div class="mt-pool" data-ix-zone="pool" aria-label="Karten">${rights.filter(r => !used.has(r.id)).map(chip).join('')}</div>
      <div class="mt-rows">${q.pairs
        .map(p => {
          const v = ownPart(parts, p.id) ? parts[p.id] : '';
          const r = rights.find(y => y.id === v);
          const m = state.checked ? (r && r.text.trim().toLowerCase() === p.right.trim().toLowerCase() ? ' is-correct' : ' is-wrong') : '';
          return `<div class="mt-row${m}"><span class="mt-left">${rich(p.left)}</span><span class="mt-slot" data-ix-slot="${esc(p.id)}" role="button" tabindex="0" aria-label="${esc(p.left)} →">${r ? chip(r) : '<span class="mt-ph">…</span>'}</span></div>`;
        })
        .join('')}</div>
    </div>`;
}
/* Kartenstapel nur dann mitscrollen lassen, wenn er klein genug ist, um die Felder nicht zu verdecken. */
function ixPoolFit(root = document) {
  root.querySelectorAll('.mt-pool').forEach(p => p.classList.toggle('is-sticky', p.offsetHeight > 0 && p.offsetHeight < innerHeight * 0.18));
}
function ixMatchSave(box) {
  const obj = {};
  box.querySelectorAll('[data-ix-slot]').forEach(s => {
    const c = s.querySelector('[data-ix-right]');
    if (c) obj[s.dataset.ixSlot] = c.dataset.ixRight;
  });
  box.querySelectorAll('[data-ix-slot]').forEach(s => {
    if (!s.querySelector('[data-ix-right]') && !s.querySelector('.mt-ph')) s.innerHTML = '<span class="mt-ph">…</span>';
  });
  ixStore(box.dataset.ixMatch, obj);
  ixPoolFit(box);
}
function ixPlace(box, slot, chip) {
  const old = slot.querySelector('[data-ix-right]');
  if (old && old !== chip) box.querySelector('.mt-pool').append(old);
  slot.querySelector('.mt-ph')?.remove();
  slot.append(chip);
}

/* ---------- Auswahl-Lücken ---------- */
/* Build 48: jede Möglichkeit mit ihrem Schrägstrich untrennbar (.gc-w), dazwischen ein Leerzeichen – die Auswahl bricht im
   Fließtext um wie Wörter, statt als starrer Kasten in die nächste Zeile zu springen. */
const ixChoiceOpts = (opts, current) =>
  opts
    .map((o, i) => `<span class="gc-w"><button type="button" class="gc-o" data-ix-opt="${esc(o)}"${current === undefined ? '' : ` aria-pressed="${o === current}"`}>${esc(o)}</button>${i < opts.length - 1 ? '<span class="gc-sep" aria-hidden="true">/</span>' : ''}</span>`)
    .join(' ');
/* Build 68: Zeilen, die mit der Auswahl beginnen („il / la / lo parco“), mit kurzen Möglichkeiten: alle bleiben als Umschalter
   sichtbar, die gewählte ist markiert (.gc-pick) – ändern mit einem Tipp. */
function gcReihe(q) {
  const lines = String(q?.text || '').split('\n').filter(l => l.trim());
  return q?.type === 'gap_choice' && lines.length >= 4 && lines.every(l => /^\s*\[\[[\w-]+\]\]\s*[^[\]*_]+$/.test(l)) &&
    q.gaps.every(g => g.options.length <= 4 && g.options.join('').length <= 12);
}
const ixChoicePick = (q, id, val, name) => {
  const pick = `<button type="button" class="gc-pick" data-ix-open${name ? ` aria-label="${esc(name)}: ${esc(val)} (ändern)"` : ''}>${esc(val)}</button>`;
  if (!gcReihe(q)) return pick;
  const g = q.gaps.find(v => v.id === id);
  return [...g.options].sort((a, b) => a.localeCompare(b)).map(o => `<span class="gc-w">${o === val ? pick : `<button type="button" class="gc-o" data-ix-opt="${esc(o)}">${esc(o)}</button>`}</span>`).join(' ');
};
function ixChoiceGap(q, id, n, val, ok, checked) {
  const g = q.gaps.find(v => v.id === id);
  const opts = [...g.options].sort((a, b) => a.localeCompare(b));
  const m = checked && val ? (ok ? ' is-correct' : ' is-wrong') : checked ? ' is-wrong' : '';
  if (val) return `<span class="gc is-set${m}" data-ix-gc="${esc(q.id)}" data-part="${esc(id)}">${ixChoicePick(q, id, val, 'Lücke ' + n)}</span>`;
  return `<span class="gc${m}" data-ix-gc="${esc(q.id)}" data-part="${esc(id)}" role="group" aria-label="Lücke ${n}">${ixChoiceOpts(opts)}</span>`;
}
function ixChoiceOpen(span, current) {
  const q = ixQ(span.dataset.ixGc);
  const g = q.gaps.find(v => v.id === span.dataset.part);
  const lbl = span.dataset.gapName || (span.querySelector('.gc-pick')?.getAttribute('aria-label') || '').replace(/:.*$/, '');
  span.className = 'gc is-open';
  if (lbl) span.setAttribute('role', 'group'), span.setAttribute('aria-label', lbl), (span.dataset.gapName = lbl);
  span.innerHTML = ixChoiceOpts([...g.options].sort((a, b) => a.localeCompare(b)), current);
  span.querySelector('[aria-pressed="true"]')?.focus();
}

/* ---------- Wortkasten ---------- */
const ixLastGap = {};
function ixBankRefresh(fs) {
  if (!fs) return;
  // Build 12 (FD-11): Darf ein Wort mehrmals vorkommen, sieht es nach dem Einsetzen nicht „verbraucht“ aus.
  const reuse = !!fs.querySelector('.word-bank[data-reuse]');
  const vals = [...fs.querySelectorAll('input.gap')].map(i => ixNorm(i.value)).filter(Boolean);
  // Build 26 (B24-offen): ein benutztes Wort ist gesperrt (aria-disabled, kein Antippen/Ziehen), bis es aus der Lücke
  // entfernt wird. Kommt ein Wort mehrfach im Kasten vor (data-ix-n), ist es erst nach so vielen Einsätzen gesperrt.
  fs.querySelectorAll('[data-ix-word]').forEach(c => {
    const w = ixNorm(c.dataset.ixWord);
    const used = !reuse && vals.filter(v => v === w).length >= (Number(c.dataset.ixN) || 1);
    c.classList.toggle('is-used', used);
    if (used) c.setAttribute('aria-disabled', 'true');
    else c.removeAttribute('aria-disabled');
  });
}
const ixWordLocked = el => el?.getAttribute('aria-disabled') === 'true';
function ixFill(input, word) {
  // Build 12 (FD-01): Im Kasten steht das Wort klein; am Satzanfang wird es beim Einsetzen großgeschrieben.
  input.value = input.hasAttribute('data-satz') ? String(word).charAt(0).toLocaleUpperCase('it') + String(word).slice(1) : word;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  ixBankRefresh(input.closest('fieldset'));
}

/* ---------- Antippen ---------- */
let ixPicked = null; // { box, el }
let ixSlotPicked = null;
let ixSuppress = null;
function ixUnpick() {
  ixPicked?.el.classList.remove('is-picked');
  ixSlotPicked?.classList.remove('is-target');
  ixPicked = ixSlotPicked = null;
}
document.addEventListener('click', e => {
  // Klick direkt nach dem Ziehen gehört zum Ziehen, nicht zum Antippen.
  if (ixSuppress && ixSuppress.contains(e.target)) {
    ixSuppress = null;
    return e.preventDefault();
  }
  // Auswahl-Lücke
  const opt = e.target.closest('[data-ix-opt]');
  if (opt) {
    const span = opt.closest('[data-ix-gc]');
    const st = lessonProgress();
    const cur = Object.assign(Object.create(null), answerParts(st.answers[span.dataset.ixGc] || ''));
    cur[span.dataset.part] = opt.dataset.ixOpt;
    const had = span.contains(document.activeElement);
    const gapName = span.getAttribute('aria-label') || span.dataset.gapName || (span.querySelector('.gc-pick')?.getAttribute('aria-label') || '').replace(/:.*$/, '');
    if (gapName) span.dataset.gapName = gapName;
    span.className = 'gc is-set';
    span.removeAttribute('role');
    span.removeAttribute('aria-label');
    span.innerHTML = ixChoicePick(ixQ(span.dataset.ixGc), span.dataset.part, opt.dataset.ixOpt, gapName);
    ixStore(span.dataset.ixGc, cur);
    // weiter zur nächsten offenen Lücke derselben Aufgabe; sonst bleibt der Fokus auf der gewählten Antwort (Tastatur)
    const nextGap = span.closest('fieldset')?.querySelector('.gc:not(.is-set) .gc-o');
    if (nextGap) nextGap.focus({ preventScroll: true });
    else if (had) span.querySelector('.gc-pick')?.focus({ preventScroll: true });
    return;
  }
  const reopen = e.target.closest('[data-ix-open]');
  if (reopen) return ixChoiceOpen(reopen.closest('[data-ix-gc]'), reopen.textContent);

  // Wortkasten
  const word = e.target.closest('[data-ix-word]');
  if (word) {
    if (ixWordLocked(word)) return; // Build 26: schon eingesetzt
    const fs = word.closest('fieldset');
    const inputs = [...fs.querySelectorAll('input.gap')];
    const last = inputs.find(i => i === ixLastGap[fs.id]);
    const target = last && !last.value.trim() ? last : inputs.find(i => !i.value.trim()) || last;
    if (!target) return;
    ixFill(target, word.dataset.ixWord);
    const next = inputs.slice(inputs.indexOf(target) + 1).find(i => !i.value.trim());
    ixLastGap[fs.id] = next || target;
    return;
  }

  // Ordnen
  const step = e.target.closest('[data-ix-step]');
  if (step) {
    const li = step.closest('[data-ix-item]');
    const box = li.parentElement;
    const up = Number(step.dataset.ixStep) < 0;
    let sib = up ? li.previousElementSibling : li.nextElementSibling;
    // Build 12: feste (richtige) Einträge überspringen; mit ihnen getauscht wird nie
    while (sib && sib.hasAttribute('data-kept')) sib = up ? sib.previousElementSibling : sib.nextElementSibling;
    if (!sib) return;
    const had = document.activeElement === step;
    if (box.hasAttribute('data-slots')) {
      const mk = document.createElement('li');
      box.insertBefore(mk, li);
      box.insertBefore(li, sib);
      box.insertBefore(sib, mk);
      mk.remove();
    } else up ? box.insertBefore(li, sib) : box.insertBefore(sib, li);
    if (had) step.focus({ preventScroll: true }); // Tastatur: Fokus bleibt auf dem Pfeil
    ixUnpick();
    ixOrderSave(box);
    return;
  }
  const item = e.target.closest('[data-ix-item]');
  if (item) {
    const box = item.closest('[data-ix-order]');
    if (item.disabled || item.hasAttribute('data-kept')) return;
    if (box.dataset.mode === 'chips' && box.hasAttribute('data-slots')) {
      // feste Plätze: aus dem Stapel in den ersten freien Platz, aus einem Platz zurück in den Stapel
      const had = document.activeElement === item;
      const near = [item.nextElementSibling, item.previousElementSibling].find(n => n?.matches('[data-ix-item]'));
      if (item.closest('[data-ix-pos]')) box.querySelector('[data-ix-zone="pool"]').append(item);
      else {
        const free = [...box.querySelectorAll('[data-ix-pos]')].find(sl => !sl.querySelector('[data-ix-item]'));
        if (!free) return;
        free.append(item);
      }
      if (had) (near || item).focus({ preventScroll: true });
      ixOrderSave(box);
      return;
    }
    if (box.dataset.mode === 'chips') {
      const inLine = item.parentElement.dataset.ixZone === 'line';
      // Tastatur: Fokus nicht verlieren, sondern zum Nachbarn im selben Bereich (so lässt sich mit Enter weiterbauen)
      const had = document.activeElement === item;
      const near = [item.nextElementSibling, item.previousElementSibling].find(n => n?.matches('[data-ix-item]'));
      const to = box.querySelector(inLine ? '[data-ix-zone="pool"]' : '[data-ix-zone="line"]');
      to.insertBefore(item, to.querySelector(':scope > .sq-ph'));
      if (had) (near || item).focus({ preventScroll: true });
      ixOrderSave(box);
      return;
    }
    // Liste: zwei Einträge nacheinander antippen tauscht sie
    if (ixPicked && ixPicked.box === box && ixPicked.el !== item) {
      const a = ixPicked.el, b = item;
      const had = document.activeElement;
      const mark = document.createElement('li');
      box.insertBefore(mark, a);
      box.insertBefore(a, b);
      box.insertBefore(b, mark);
      mark.remove();
      if (had && had !== document.activeElement && b.contains(had)) had.focus({ preventScroll: true });
      ixUnpick();
      ixOrderSave(box);
      return;
    }
    if (ixPicked?.el === item) return ixUnpick();
    ixUnpick();
    ixPicked = { box, el: item };
    item.classList.add('is-picked');
    return;
  }

  // Zuordnen
  const right = e.target.closest('[data-ix-right]');
  const slot = e.target.closest('[data-ix-slot]');
  // Behaltenes richtiges Paar („Fehler wiederholen“): auch per Tastatur (Enter auf dem Feld) nicht überschreiben
  if (slot && slot.closest('[data-kept]')) return;
  if (right && right.closest('[data-ix-slot]')) {
    // Karte im Feld antippen: zurück zu den Karten
    const box = right.closest('[data-ix-match]');
    const home = right.closest('[data-ix-slot]');
    const had = document.activeElement === right;
    box.querySelector('.mt-pool').append(right);
    if (had) home.focus({ preventScroll: true }); // Tastatur: Fokus bleibt beim Feld
    ixUnpick();
    ixMatchSave(box);
    return;
  }
  if (right) {
    const box = right.closest('[data-ix-match]');
    if (ixSlotPicked && box.contains(ixSlotPicked)) {
      const s = ixSlotPicked;
      ixUnpick();
      ixPlace(box, s, right);
      ixMatchSave(box);
      box.querySelector('[data-ix-slot]:has(.mt-ph)')?.classList.add('is-target');
      ixSlotPicked = box.querySelector('[data-ix-slot].is-target');
      return;
    }
    if (ixPicked?.el === right) return ixUnpick();
    ixUnpick();
    ixPicked = { box, el: right };
    right.classList.add('is-picked');
    return;
  }
  if (slot) {
    const box = slot.closest('[data-ix-match]');
    if (ixPicked && ixPicked.box === box) {
      const c = ixPicked.el;
      ixUnpick();
      ixPlace(box, slot, c);
      ixMatchSave(box);
      return;
    }
    if (window.ixMtBlatt?.(box, slot, e)) return ixUnpick(); // Handy: Karten als Blatt (blatt.js)
    ixUnpick();
    ixSlotPicked = slot;
    slot.classList.add('is-target');
    return;
  }
});
document.addEventListener('keydown', e => {
  const slot = e.target.closest?.('[data-ix-slot]');
  // Nur das Feld selbst; eine darin liegende Karte ist ein Knopf und geht per Enter/Leertaste zurück zu den Karten.
  if (slot && e.target === slot && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    slot.click();
  }
});
document.addEventListener('focusin', e => {
  if (e.target.matches?.('input.gap')) {
    const fs = e.target.closest('fieldset');
    if (fs) ixLastGap[fs.id] = e.target;
  }
});
document.addEventListener('input', e => {
  if (e.target.matches?.('input.gap')) ixBankRefresh(e.target.closest('fieldset'));
});

/* ---------- Ziehen bei CSS-zoom (Textgröße, Beamer-Ansicht) ----------
   Textgröße und Beamer vergrößern den Inhalt mit CSS `zoom`. Chromium (ab 128) liefert getBoundingClientRect
   in Bildschirm-Pixeln wie clientX; ältere WebKit-Fassungen (Safari/iOS) teilen die Werte durch den zoom des
   Elements. dajeZoom misst das einmal und rechnet Rechtecke immer in Bildschirm-Pixel um (wie clientX/Y).
   dajeZoom.of(el): wirksamer zoom (Produkt der Vorfahren), z. B. für den Zieh-Schatten außerhalb von #main. */
const dajeZoom = (() => {
  let legacy = null;
  const of = el => {
    let z = 1;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const v = parseFloat(getComputedStyle(n).zoom);
      if (v > 0 && v !== 1) z *= v;
    }
    return z;
  };
  const isLegacy = () => {
    if (legacy !== null) return legacy;
    const outer = document.createElement('div');
    outer.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;zoom:2';
    const inner = document.createElement('div');
    inner.style.cssText = 'width:50px;height:10px';
    outer.append(inner);
    document.body.append(outer);
    const w = inner.getBoundingClientRect().width;
    outer.remove();
    // 100 = Bildschirm-Pixel (Standard), 50 = Pixel im gezoomten Element (älteres WebKit)
    legacy = w > 0 && w < 75;
    return legacy;
  };
  const rect = el => {
    const r = el.getBoundingClientRect();
    const k = isLegacy() ? of(el) : 1;
    if (k === 1) return r;
    return { left: r.left * k, top: r.top * k, right: r.right * k, bottom: r.bottom * k, width: r.width * k, height: r.height * k, x: r.left * k, y: r.top * k };
  };
  return { of, rect, isLegacy };
})();
window.dajeZoom = dajeZoom;

/* ---------- Ziehen (Pointer Events) ---------- */
{
  let d = null;
  const DRAG = '[data-ix-item],[data-ix-right],[data-ix-word]';
  document.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    const el = e.target.closest(DRAG);
    if (!el || !el.closest('#listening-form')) return;
    if (el.matches('[data-ix-word]') && ixWordLocked(el)) return; // Build 26: benutztes Wort lässt sich nicht ziehen
    // Build 12: feste Plätze nach „Fehler wiederholen“ nur antippen (Ziehen würde die richtigen Teile verschieben)
    if (el.matches('[data-ix-item]') && (el.disabled || el.closest('[data-slots]'))) return;
    // Lange Listeneinträge mit dem Finger nur am Griff ziehen, damit die Seite scrollbar bleibt.
    if (el.matches('.ord-item, .sq-item') && e.pointerType === 'touch' && !e.target.closest('.ord-grip')) return;
    if (e.target.closest('[data-ix-step]')) return;
    d = { el, x: e.clientX, y: e.clientY, on: false, id: e.pointerId };
  });
  document.addEventListener('pointermove', e => {
    if (!d || e.pointerId !== d.id) return;
    // Build 11: Im Kartenstreifen (Handy) schiebt eine waagerechte Bewegung den Streifen, statt die Karte zu ziehen.
    if (d.pan) {
      e.preventDefault();
      d.pan.strip.scrollLeft = d.pan.left - (e.clientX - d.pan.x);
      return;
    }
    if (!d.on) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
      const strip = d.el.closest('.is-streifen');
      if (strip && Math.abs(e.clientX - d.x) > 2 * Math.abs(e.clientY - d.y)) {
        d.pan = { strip, x: d.x, left: strip.scrollLeft };
        return;
      }
      d.on = true;
      ixUnpick();
      const r = dajeZoom.rect(d.el);
      d.dx = e.clientX - r.left;
      d.dy = e.clientY - r.top;
      // Der Schatten hängt am body (ohne zoom): gleicher zoom wie das Original, Lage in dessen Einheiten.
      d.z = dajeZoom.of(d.el);
      d.ghost = d.el.cloneNode(true);
      d.ghost.classList.add('ix-ghost');
      Object.assign(d.ghost.style, { zoom: d.z === 1 ? '' : String(d.z), width: r.width / d.z + 'px', left: r.left / d.z + 'px', top: r.top / d.z + 'px' });
      document.body.append(d.ghost);
      d.el.classList.add('ix-dragging');
      d.box = d.el.closest('[data-ix-order],[data-ix-match],fieldset');
    }
    e.preventDefault();
    d.ghost.style.left = (e.clientX - d.dx) / d.z + 'px';
    d.ghost.style.top = (e.clientY - d.dy) / d.z + 'px';
    d.ghost.hidden = true;
    const under = document.elementFromPoint(e.clientX, e.clientY);
    d.ghost.hidden = false;
    d.under = under;
    document.querySelectorAll('.is-over').forEach(x => x.classList.remove('is-over'));
    // am Bildschirmrand mitscrollen – auch über dem schlanken Übungskopf oder der Leiste (Build 13)
    const kopf = document.getElementById('ex-kopf');
    const oben = (kopf && !kopf.hidden ? kopf.getBoundingClientRect().bottom : 0) + 60;
    if (e.clientY < oben) scrollBy(0, -14);
    else if (e.clientY > innerHeight - 60) scrollBy(0, 14);
    if (!under) return;
    if (d.el.matches('[data-ix-item]')) {
      // Ordnen: live umstellen
      const box = d.box;
      if (box.dataset.mode === 'chips') {
        const zone = under.closest('[data-ix-zone]');
        if (!zone || !box.contains(zone)) return;
        const t = under.closest('[data-ix-item]');
        const ph = zone.querySelector(':scope > .sq-ph'); // Platzhalter der Antipp-Folge bleibt am Ende
        if (t && t !== d.el && zone.contains(t)) {
          const tr = dajeZoom.rect(t);
          const before = box.dataset.axis === 'y' ? e.clientY < tr.top + tr.height / 2 : e.clientX < tr.left + tr.width / 2;
          zone.insertBefore(d.el, before ? t : t.nextSibling);
        } else if (!t) zone.insertBefore(d.el, ph);
      } else {
        const t = under.closest('[data-ix-item]');
        if (t && t !== d.el && box.contains(t)) {
          const tr = dajeZoom.rect(t);
          box.insertBefore(d.el, e.clientY < tr.top + tr.height / 2 ? t : t.nextSibling);
        }
      }
    } else {
      const tgt = d.el.matches('[data-ix-word]') ? under.closest('input.gap') : under.closest('[data-ix-slot],[data-ix-zone="pool"]');
      if (tgt && d.box.contains(tgt)) tgt.classList.add('is-over');
    }
  }, { passive: false });
  const end = e => {
    if (!d) return;
    const was = d;
    d = null;
    if (was.pan) {
      ixSuppress = was.el; // kein Antippen nach dem Wischen
      setTimeout(() => (ixSuppress = null), 0);
      return;
    }
    if (!was.on) return;
    ixSuppress = was.el;
    setTimeout(() => (ixSuppress = null), 0);
    was.ghost.remove();
    was.el.classList.remove('ix-dragging');
    document.querySelectorAll('.is-over').forEach(x => x.classList.remove('is-over'));
    if (e.type === 'pointercancel') return;
    if (was.el.matches('[data-ix-item]')) return ixOrderSave(was.box);
    const under = was.under;
    if (!under) return;
    if (was.el.matches('[data-ix-word]')) {
      const input = under.closest('input.gap');
      if (input && was.box.contains(input) && !ixWordLocked(was.el)) ixFill(input, was.el.dataset.ixWord);
      return;
    }
    const slot = under.closest('[data-ix-slot]');
    const pool = under.closest('[data-ix-zone="pool"]');
    if (slot && was.box.contains(slot)) ixPlace(was.box, slot, was.el);
    else if (pool && was.box.contains(pool)) pool.append(was.el);
    else return;
    ixMatchSave(was.box);
  };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);
}

/* Nach jedem Aufbau einer Übung prüfen, ob der Kartenstapel mitscrollen darf. */
new MutationObserver(() => {
  if (document.querySelector('.mt-pool')) requestAnimationFrame(() => ixPoolFit());
}).observe(document.getElementById('main') || document.body, { childList: true, subtree: true });
addEventListener('resize', () => ixPoolFit());

/* Build 74: „…“, „·“ und Satzzeichen mit Leerzeichen davor bleiben am vorigen Wort (geschütztes Leerzeichen), sonst beginnt eine
   Zeile mit „…“ oder „·“. Nur Anzeige der Inhalte (Merkkasten, Aufgaben, Lesetext); Daten, Eingaben und Karten bleiben unberührt. */
{
  const WO = '.rule-body, .q-prompt, .q-help, .sc-start, .gap-text, .opt-text, .cat-text, .cat-korb-k, .cat-opt, .mt-left, .reading-card, .listen-feedback, .lesson-head h1';
  const LOS = /(\S) (?=…|[?!:;»)]|·(?: |$))/g;
  window.dajeZeilenhalt = wurzel => {
    wurzel.querySelectorAll(WO).forEach(b => {
      const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
      for (let n; (n = w.nextNode()); ) {
        if (!n.data.includes(' ') || n.parentElement.closest('button, input, textarea, select, .ix-chip')) continue;
        let t = n.data.replace(LOS, '$1\u00a0');
        // „**sperare che** …“: das Leerzeichen steht am Anfang des Textstücks hinter der Auszeichnung
        if (/^ (?:…|·(?: |$)|[?!:;»)])/.test(t) && n.previousSibling) t = '\u00a0' + t.slice(1);
        // „quanto/-a **?**“: das Leerzeichen steht am Ende, das Zeichen in der nächsten Auszeichnung
        if (/\S $/.test(t) && n.nextSibling && /^(?:…|[?!:;»)])/.test(n.nextSibling.textContent)) t = t.slice(0, -1) + '\u00a0';
        if (t !== n.data) n.data = t;
      }
    });
    // Zahlen und einzelne kurze Formen in Tabellen („1.000.000“) nicht zerlegen
    wurzel.querySelectorAll('.rule-table td').forEach(z => z.textContent.length < 18 && !/\s/.test(z.textContent.trim()) && (z.style.whiteSpace = 'nowrap'));
  };
  const main = document.getElementById('main');
  let offen = 0;
  if (main)
    new MutationObserver(() => {
      if (offen) return;
      offen = requestAnimationFrame(() => {
        offen = 0;
        window.dajeZeilenhalt(main);
      });
    }).observe(main, { childList: true, subtree: true });
}

/* Video und Ton laufen weiter, wenn die Aufgabenseite neu aufgebaut wird (Prüfen, Fokus-Modus, Sprache):
   der Player wird vor dem Neuaufbau herausgenommen und danach wieder eingesetzt. */
{
  const baseRender = renderListening;
  renderListening = function () {
    const lesson = openedListening;
    const keep = ['youtube-container', 'listening-audio'].map(id => document.getElementById(id)).filter(el => el && (el.tagName === 'AUDIO' || el.querySelector('iframe')));
    const r = baseRender.apply(this, arguments);
    if (lesson === openedListening)
      keep.forEach(el => {
        const fresh = document.getElementById(el.id);
        if (fresh && fresh !== el) fresh.replaceWith(el);
      });
    return r;
  };
}
/* Sichtbare Höhe bei offener Bildschirmtastatur (iPad, iPhone): als CSS-Variable und aktives Feld sichtbar halten. */
if (window.visualViewport) {
  const vv = window.visualViewport;
  const upd = () => {
    document.documentElement.style.setProperty('--vvh', vv.height + 'px');
    const a = document.activeElement;
    // Lücken mit Lücken-Leiste (luecken-leiste.js) setzt die Leiste selbst auf etwa 30 % der sichtbaren Höhe.
    if (document.body.classList.contains('kb-open') && !document.body.classList.contains('ll-on') && a && a.matches?.('input,textarea')) {
      const r = a.getBoundingClientRect();
      if (r.bottom > vv.height - 12 || r.top < 8) a.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  };
  vv.addEventListener('resize', upd);
  upd();
}

/* Übungsseite auf Handy und iPad hochkant (Build 8, UI8-01): wie die Wortschatz-Runden ohne Tab-Leiste und – für
   Lernende – ohne App-Kopf; zurück geht es über „‹ Thema“ oben. So steht die erste Aufgabe im ersten Bild und die
   Korrigieren-Leiste liegt frei über dem Home-Balken. Lehrkräfte behalten den Kopf (Umschalter, Suche). */
{
  const sync = () => {
    const on = !!document.querySelector('#main > .lesson-page') && typeof view !== 'undefined' && view === 'hoeruebung';
    document.body.classList.toggle('in-uebung', on);
    document.body.classList.toggle('in-uebung-lern', on && !(typeof isTeacher === 'function' && isTeacher()));
  };
  const start = () => {
    const main = document.getElementById('main');
    if (main) new MutationObserver(sync).observe(main, { childList: true });
    sync();
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', start);
  else start();
}

/* Build 15 (R13-21, L15-15): „Weiter ausfüllen“ bzw. „Weiter schreiben“ nach „Noch nicht fertig“ führt in die erste
   leere Stelle: Fokus dort (auf dem iPhone öffnet sich die Tastatur), ein sichtbarer Ring für ein paar Sekunden und
   eine Ansage für VoiceOver („Weiter bei Aufgabe 2. Noch 7 Stellen leer.“). Vorher lag der Fokus auf der Seite.
   Außerdem (L15, offen aus Runde 15): „Achte auf …“ unter einem Umformungssatz ist mit seinem Feld verbunden
   (aria-describedby), damit VoiceOver den Hinweis beim Feld vorliest. */
{
  const TEXT = 'input:not([type=radio]):not([type=checkbox]):not([type=hidden]):not([readonly]), textarea, select';
  const leer = el => !String(el.value || '').trim();
  function ersteLeere(form) {
    for (const fs of form.querySelectorAll('fieldset.q')) {
      const t = [...fs.querySelectorAll(TEXT)].find(el => leer(el) && !el.disabled && !el.closest('[hidden], .listen-feedback, .q-key'));
      if (t) return { fs, el: t };
      const gc = fs.querySelector('.gc:not(.is-set)');
      if (gc) return { fs, el: gc.querySelector('.gc-o, .gc-pick') || gc };
      for (const art of ['radio', 'checkbox']) {
        const opts = [...fs.querySelectorAll(`input[type=${art}]`)];
        if (!opts.length) continue;
        // je Gruppe (Name) prüfen: eine Gruppe ohne Wahl ist leer
        const gruppen = [...new Set(opts.map(o => o.name))];
        const g = gruppen.find(n => !opts.some(o => o.name === n && o.checked));
        if (g !== undefined) return { fs, el: opts.find(o => o.name === g) };
      }
    }
    return null;
  }
  function sagen(text) {
    const live = document.getElementById('sr-live');
    if (!live) return;
    live.textContent = '';
    setTimeout(() => (live.textContent = text), 60);
  }
  function ring(el) {
    const ziel = el.closest('.gc, label.opt, .sc-row') || el;
    document.querySelectorAll('.ex-ziel').forEach(z => z.classList.remove('ex-ziel'));
    ziel.classList.add('ex-ziel');
    const weg = () => ziel.classList.remove('ex-ziel');
    setTimeout(weg, 2600);
    el.addEventListener('input', weg, { once: true });
  }
  document.addEventListener('click', e => {
    if (!e.target.closest?.('[data-portal="continue-fill"]')) return;
    // portal.js zeichnet die Übung neu (Antworten bleiben); danach die erste leere Stelle suchen
    setTimeout(() => {
      const form = document.getElementById('listening-form');
      if (!form) return;
      const hit = ersteLeere(form);
      if (!hit) return;
      const { fs, el } = hit;
      if (form.classList.contains('focus') && !fs.classList.contains('is-current') && typeof showFocus === 'function') showFocus(Number(fs.dataset.index));
      el.scrollIntoView({ block: 'center' });
      el.focus({ preventScroll: true });
      ring(el);
      const n = Number(fs.dataset.index) + 1;
      const offen = form.querySelectorAll('fieldset.q').length > 1 ? `Weiter bei Aufgabe ${n}.` : 'Weiter bei der ersten leeren Stelle.';
      sagen(typeof uiTranslateText === 'function' ? uiTranslateText(offen) : offen);
    }, 0);
  });

  // „Achte auf“ (Umformungen) und Hinweise zum Akzent/Buchstaben beim Feld vorlesen
  let nr = 0;
  const verbinden = () => {
    document.querySelectorAll('#listening-form .sc-hint').forEach(h => {
      const row = h.previousElementSibling;
      const feld = row?.matches?.('.sc-row') ? row.querySelector('input, textarea') : null;
      if (!feld) return;
      if (!h.id) h.id = 'sc-hint-' + ++nr;
      const ids = (feld.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
      if (!ids.includes(h.id)) feld.setAttribute('aria-describedby', ids.concat(h.id).join(' '));
    });
  };
  /* L15-17: Die Fortschritts-Segmente über den Aufgaben sind auf Touch-Geräten 5 px hohe Ziele – dort nur Anzeige
     (VoiceOver liest sonst n zusätzliche Links); gewechselt wird über ‹ › bzw. die Aufgaben selbst. Mit Maus und
     Tastatur bleiben sie Sprungziele. */
  const segmente = () => {
    const nurAnzeige = matchMedia('(pointer: coarse)').matches;
    const box = document.getElementById('qsteps');
    if (!box || box.classList.contains('is-single')) return;
    if (nurAnzeige) {
      if (box.getAttribute('aria-hidden') !== 'true') box.setAttribute('aria-hidden', 'true');
      box.querySelectorAll('a.qstep:not([tabindex])').forEach(a => a.setAttribute('tabindex', '-1'));
    }
  };
  const start = () => {
    const main = document.getElementById('main');
    if (main)
      new MutationObserver(() => {
        verbinden();
        segmente();
      }).observe(main, { childList: true, subtree: true });
    verbinden();
    segmente();
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', start);
  else start();
}
