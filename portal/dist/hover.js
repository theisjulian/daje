'use strict';
/*
 * daje · Hover-Bereinigung auf Touch-Geräten. Wird als einziges Skript synchron am Anfang von <body> geladen
 * (index.html), also nach den Stylesheets und vor dem ersten Bildaufbau: So berechnet der Browser die Stile nur einmal,
 * statt sie nach der Änderung (früher in shell.js) für die ganze Seite neu aufzubauen (Build 13, UI13-08).
 */
/* Build 10 (R10-07): Kein „hängender Hover“ auf Touch-Geräten.
 * WebKit auf iPhone/iPad setzt :hover beim Antippen und hält ihn, bis woanders getippt wird: angehobene Karten,
 * getönte Antwortoptionen und blaue Ränder blieben nach dem Tippen stehen (wirkt wie „gewählt“). Von 86 Hover-Regeln
 * in app.css standen nur 7 in @media (hover: hover). Statt jede Regel mit festen Ruhewerten zu überschreiben (die
 * je Farbwelt anders sind), nimmt diese Funktion auf Geräten ohne Hover-Zeiger die :hover-Teile aus den Regeln:
 * Regeln nur für :hover fallen weg, gemischte Listen („a:hover, a:focus-visible“) behalten den Rest. Regeln in
 * @media (hover: hover) und :not(:hover) bleiben unberührt. Rückmeldung beim Drücken kommt weiter über :active.
 * Mit Maus oder Trackpad als Haupteingabe (Computer) bleibt alles wie bisher. */
/* Build 13 (UI13-08): Der Gang über alle Regeln von app.css kostete bei jedem Start ≈ 100 ms (4-fach gedrosselt), weil
 * der Browser dafür jede der ≈ 5.000 Regeln als Objekt anlegt. Das Ergebnis hängt nur von den Stylesheets ab: Es wird
 * deshalb einmal je Fassung der Stylesheets berechnet und als Liste der Änderungen (Ort der Regel, alter Selektor, neuer
 * Selektor oder „entfernen“) in localStorage gemerkt. Beim nächsten Start werden nur diese ≈ 90 Regeln angefasst.
 * Sicherheit: Kennung aus Adresse, Regelzahl und Dateigröße je Stylesheet; zusätzlich muss jede gemerkte Regel noch genau
 * den gemerkten Selektor tragen. Passt etwas nicht (neue App-Fassung), läuft der volle Gang wie bisher und ersetzt die Liste. */
const HOVER_KEY = 'daje-hover-v1';
function stripTouchHover(doc) {
  if (!window.matchMedia || !matchMedia('(hover: none)').matches) return 0;
  const own = !doc || doc === document;
  const sheets = [];
  for (const sheet of (doc || document).styleSheets) {
    try {
      if (sheet.cssRules) sheets.push(sheet);
    } catch (e) {} // fremde Stylesheets ohne Lesezugriff
  }
  const size = h => {
    try {
      return (h && performance.getEntriesByName(h)[0]?.decodedBodySize) || 0;
    } catch (e) {
      return 0;
    }
  };
  const sig = sheets.map(s => (s.href || 'inline') + ':' + s.cssRules.length + ':' + size(s.href)).join('|');
  // Regel an einem gemerkten Ort: [Index im Stylesheet, Index in der Gruppe, …]
  const ruleAt = (sheet, path) => {
    let list = sheet.cssRules,
      r = null;
    for (let k = 0; k < path.length; k++) {
      r = list && list[path[k]];
      if (!r) return null;
      list = r.cssRules;
    }
    return r;
  };
  const apply = (r, i, list, neu) => {
    try {
      if (neu === null) list === r.parentRule?.cssRules ? r.parentRule.deleteRule(i) : r.parentStyleSheet.deleteRule(i);
      else r.selectorText = neu;
      return true;
    } catch (e) {
      return false;
    }
  };
  if (own) {
    let memo = null;
    try {
      memo = JSON.parse(localStorage.getItem(HOVER_KEY) || 'null');
    } catch (e) {}
    if (memo && memo.sig === sig && Array.isArray(memo.ops)) {
      const found = memo.ops.map(([si, path, alt]) => {
        const r = sheets[si] && ruleAt(sheets[si], path);
        return r && r.selectorText === alt ? r : null;
      });
      if (found.every(Boolean)) {
        // In der gemerkten Reihenfolge (je Liste von hinten nach vorn): Entfernen verschiebt keine noch offenen Orte.
        memo.ops.forEach(([, path, , neu], k) => {
          const r = found[k];
          apply(r, path[path.length - 1], r.parentRule ? r.parentRule.cssRules : r.parentStyleSheet.cssRules, neu);
        });
        stripTouchHover.memo = 'gemerkt';
        return memo.ops.length;
      }
    }
  }
  let n = 0;
  const ops = [];
  // „:hover“ als eigene Bedingung, nicht innerhalb von :not(…)
  const hasHover = sel => /:hover/.test(sel.replace(/:not\((?:[^()]|\([^()]*\))*\)/g, ''));
  const walk = (list, si, path) => {
    for (let i = list.length - 1; i >= 0; i--) {
      const r = list[i];
      if (r.cssRules && r.media) {
        if (/hover\s*:\s*hover/.test(r.media.mediaText)) continue; // schon nur für Maus
        walk(r.cssRules, si, [...path, i]);
        continue;
      }
      if (r.cssRules && !r.selectorText) {
        walk(r.cssRules, si, [...path, i]); // @supports, @layer, @container
        continue;
      }
      if (!r.selectorText || !hasHover(r.selectorText)) continue;
      // :is(:hover, :focus-within) → :is(:focus-within)
      const alt = r.selectorText;
      const sel = alt.replace(/\(\s*:hover\s*,\s*/g, '(').replace(/\s*,\s*:hover\s*\)/g, ')');
      const parts = sel.split(/,(?![^()]*\))/).map(x => x.trim()).filter(x => x && !hasHover(x));
      const neu = parts.length ? parts.join(', ') : null;
      if (apply(r, i, list, neu)) {
        n++;
        ops.push([si, [...path, i], alt, neu]);
      }
    }
  };
  sheets.forEach((sheet, si) => walk(sheet.cssRules, si, []));
  if (own) {
    stripTouchHover.memo = 'neu';
    try {
      localStorage.setItem(HOVER_KEY, JSON.stringify({ sig, ops }));
    } catch (e) {}
  }
  return n;
}
stripTouchHover();
