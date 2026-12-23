(function (root) {
  'use strict';
  const norm = x =>
    String(x ?? '')
      .normalize('NFC')
      .toLocaleLowerCase()
      .replace(/[’‘`´]/g, "'")
      .replace(/[.,;:!?¡¿"„“”«»()…~]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  const plain = x => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  // Akzent am Wortende als Apostroph getippt (caffe', perche', E'): übliche Ersatzschreibung ohne Akzenttaste.
  const APOS = { à: 'a', è: 'e', é: 'e', ì: 'i', í: 'i', ò: 'o', ó: 'o', ù: 'u', ú: 'u' };
  const accentApos = x => x.replace(/[àèéìíòóùú](?!\p{L})/gu, c => APOS[c] + "'");
  function stripArticle(x, lang) {
    const patterns = {
      it: /^(?:il |lo |la |i |gli |le |un |uno |una |un'|l')/,
      fr: /^(?:le |la |les |un |une |des |l')/,
      es: /^(?:el |la |los |las |un |una |unos |unas )/,
      en: /^(?:the |an |a )/
    };
    return x.replace(patterns[lang] || /^$/, '');
  }
  // Italienische Artikel: Bestimmtheit, Geschlecht (m/f), Zahl (s/p)
  const IT_ART = { il: ['d', 'm', 's'], lo: ['d', 'm', 's'], i: ['d', 'm', 'p'], gli: ['d', 'm', 'p'], la: ['d', 'f', 's'], le: ['d', 'f', 'p'], "l'": ['d', null, 's'], un: ['i', 'm', 's'], uno: ['i', 'm', 's'], una: ['i', 'f', 's'], "un'": ['i', 'f', 's'] };
  function splitIt(x) {
    const m = x.match(/^(il|lo|la|i|gli|le|un|uno|una)\s+(.+)$/) || x.match(/^(l'|un')\s*(.+)$/);
    return m ? { art: m[1], def: IT_ART[m[1]][0], g: IT_ART[m[1]][1], n: IT_ART[m[1]][2], body: m[2] } : { art: '', body: x };
  }
  // Form des Artikels nach dem Anlaut: lo/uno/gli vor s + Konsonant, z, gn, ps, pn, x, y; l’ (Mehrzahl gli) vor Vokal; un’ vor Vokal (weiblich).
  const LO_START = /^(?:s[^aeiouàèéìòù\s]|z|gn|ps|pn|x|y[aeiou]|i[aeiou])/;
  const VOWEL_START = /^(?:[aeiouàèéìòù]|h[aeiou])/;
  function articleFor(def, g, n, body) {
    const lo = LO_START.test(body),
      v = VOWEL_START.test(body) && !/^i[aeiou]/.test(body);
    if (g === 'm') {
      if (def === 'd') return n === 'p' ? (lo || v ? 'gli' : 'i') : lo ? 'lo' : v ? "l'" : 'il';
      return n === 'p' ? null : lo ? 'uno' : 'un';
    }
    if (g === 'f') {
      if (def === 'd') return n === 'p' ? 'le' : v ? "l'" : 'la';
      return n === 'p' ? null : v ? "un'" : 'una';
    }
    return null;
  }
  function oneEdit(a, b) {
    if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 5) return false;
    if (a === b) return false;
    let i = 0,
      j = 0,
      edits = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) {
        i++;
        j++;
        continue;
      }
      if (++edits > 1) return false;
      if (a.length > b.length) i++;
      else if (a.length < b.length) j++;
      else {
        if (a[i] === b[j + 1] && a[i + 1] === b[j]) {
          i += 2;
          j += 2;
        } else {
          i++;
          j++;
        }
      }
    }
    return edits + (a.length - i) + (b.length - j) <= 1;
  }
  // Aus einer gedruckten Angabe alle zulässigen Schreibweisen ableiten:
  // "la signora / il signore" -> beide Teile, "die (Bade-)Wanne" -> mit und ohne Klammer,
  // "biondo/-a" -> biondo, bionda; "il/la ragazzo/-a" -> il ragazzo, la ragazza (Artikel und Endung gepaart, nicht „la ragazzo“);
  // "tra/fra", "lui/lei" -> jede Form; "der/die Lehrer/in" -> der Lehrer, die Lehrerin; Platzhalter (qn/qs, jdn/etw.) dürfen fehlen.
  const ART_PAIRS = /^(il|lo|la|l['’]|i|gli|le|un|uno|una|un['’]|der|die|das|ein|eine)$/i;
  function suffixed(base, suf, lang) {
    const m = base.match(/^(.*?)([^\p{L}]*)$/u),
      core = m[1],
      tail = m[2];
    if (!core) return null;
    if (lang === 'de' && /^(in|innen)$/.test(suf)) return core.replace(/e$/, '') + suf + tail;
    if (lang === 'de' && /^(r|s|n|e|en|er|es)$/.test(suf)) return core + suf + tail;
    if (suf.length > 4) return null; // „weggehen/-fahren“ u. Ä.: nicht raten
    return (/[aeiouàèéìòù]$/i.test(core) ? core.slice(0, -1) : core) + suf + tail;
  }
  function slashAlts(tok, lang) {
    const parts = tok.split('/');
    if (parts.length < 2 || parts.some(p => !p)) return [tok];
    const base = parts.find(p => !/-$/.test(p)) || parts[0],
      out = [];
    const full = p => {
      // „boy-/girl-scout“: Vorsilbe mit Bindestrich wird mit dem Rest des letzten Teils ergänzt
      const last = parts[parts.length - 1];
      if (/-$/.test(p)) return last.includes('-') && !last.startsWith('-') ? p + last.slice(last.indexOf('-') + 1) : null;
      return p;
    };
    const b0 = full(parts[0]);
    if (b0) out.push(b0);
    for (const p of parts.slice(1)) {
      if (!/\p{L}/u.test(p)) continue; // „posto!/?“: nur Satzzeichen
      const suf = p.match(/^-(\p{L}+)([^\p{L}]*)$/u);
      if (suf) {
        const v = suffixed(base, suf[1], lang);
        if (v) out.push(v + suf[2]);
        continue;
      }
      if (lang === 'de' && /^(in|innen)$/.test(p) && base.length >= 4) {
        out.push(suffixed(base, p, lang));
        continue;
      }
      if (lang === 'de' && /^(r|s)$/.test(p) && /e$/.test(base)) {
        out.push(base + p);
        continue;
      }
      const f = full(p);
      if (f) out.push(f);
    }
    return out.length ? [...new Set(out)] : [tok];
  }
  function expandSlashes(text, lang) {
    const toks = text.split(/\s+/);
    const idx = toks.map((t, i) => (/\p{L}[^\s]*\/|\/[^\s]*\p{L}/u.test(t) ? i : -1)).filter(i => i >= 0);
    if (!idx.length) return [text];
    const alts = toks.map((t, i) => (idx.includes(i) ? slashAlts(t, lang) : [t]));
    // Artikelpaar (il/la, der/die …) und ein Nomen mit ebenso vielen Formen: paarweise, nicht über Kreuz
    const art = idx.find(i => alts[i].length > 1 && alts[i].every(a => ART_PAIRS.test(a)));
    const zip = art === undefined ? [] : idx.filter(i => i !== art && alts[i].length === alts[art].length);
    if (zip.length) zip.unshift(art);
    let out = [[]];
    const zipN = zip.length ? alts[zip[0]].length : 0;
    if (zip.length) out = Array.from({ length: zipN }, () => []);
    toks.forEach((t, i) => {
      if (zip.includes(i)) out.forEach((o, k) => o.push(alts[i][k]));
      else out = out.flatMap(o => alts[i].map(a => [...o, a]));
      if (out.length > 64) out = out.slice(0, 64);
    });
    return out.map(o => o.join(' '));
  }
  // Platzhalter: „avere bisogno di qn/qs“ -> „avere bisogno di“, „jdn/etw. schätzen“ -> „schätzen“
  const PLACEHOLDER = /^(?:qn|qs|qc|qd|q\.?c\.|jd|jdn|jdm|jds|jmd|jmdn|jmdm|jdm\.|jdn\.|etw\.?)$/i;
  function stripPlaceholders(t) {
    const toks = t.split(/\s+/),
      ph = x => PLACEHOLDER.test((x || '').replace(/[,;]$/, ''));
    // nur am Anfang oder am Ende („jdn/etw. schätzen“, „pieno di qs“), nicht mitten im Satz („auf jdn verzichten“)
    while (toks.length && ph(toks[0])) toks.shift();
    for (;;) {
      if (toks.length && ph(toks[toks.length - 1])) toks.pop();
      else if (toks.length > 1 && toks[toks.length - 2] === '+' && /^(?:inf|sg|pl|agg|sost)\.?$/i.test(toks[toks.length - 1])) toks.length -= 2;
      else break;
    }
    return toks.join(' ');
  }
  // Angehängte Klammer: „nie(mals)“ -> nie, niemals; „das Kilo(-gramm)“ -> Kilo, Kilogramm; „dein(e/r/s)“ -> dein, deine, deiner, deines
  const GLUED = /(\p{L})\((-?\p{L}+(?:\s*[\/,]\s*\p{L}+)*)\)/u;
  function gluedAlts(t) {
    const m = t.match(GLUED);
    if (!m) return [];
    const head = t.slice(0, m.index + 1),
      tail = t.slice(m.index + m[0].length);
    return ['', ...m[2].replace(/^-/, '').split(/\s*[\/,]\s*/)].map(s => head + s + tail);
  }
  function variantsOf(text, lang = 'it') {
    const out = new Set([String(text)]);
    if (lang === 'de') {
      // „hier: ein Tor schießen“ -> „ein Tor schießen“; „bei + Pers.“ -> „bei“; „jdn/etw. + Adj. machen“ -> „jdn/etw. machen“
      for (const t of [...out]) {
        const h = t.replace(/^hier:\s*/i, '');
        if (h !== t && h.trim()) out.add(h.trim());
      }
      for (const t of [...out]) {
        const p = t.replace(/\s*\(?\+\s*[^\s)]+\)?/g, ' ').replace(/\s+/g, ' ').trim();
        if (p !== t && /\p{L}/u.test(p)) out.add(p);
      }
    }
    for (let k = 0; k < 3; k++) for (const t of [...out]) gluedAlts(t).forEach(v => out.add(v));
    const dropParen = () => {
      for (const t of [...out]) {
        const noParen = t.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ');
        if (noParen.trim() && !/^\s*\/|\/\s*$/.test(noParen.trim())) out.add(noParen.trim());
      }
    };
    dropParen();
    for (const t of [...out]) if (/ \/ |;/.test(t)) t.split(/ \/ |;/).forEach(p => p.trim() && out.add(p.trim()));
    dropParen();
    // „Schul-“, „Auto(mobil)-“: Bindestrich am Ende (Wortteil) darf fehlen
    if (lang === 'de') for (const t of [...out]) if (/\p{L}-$/u.test(t)) out.add(t.slice(0, -1));
    // „antico/-a, antichi/-e“, „il/la musicista, i musicisti“: die Grundform vor dem ersten Komma zählt
    const heads = new Set();
    for (const t of [...out]) if (t.includes('/') && t.includes(', ')) heads.add(t), out.add(t.slice(0, t.indexOf(', ')).trim());
    for (const t of [...out]) if (t.includes('/') && !heads.has(t) && !t.includes('(')) expandSlashes(t, lang).forEach(v => v.trim() && out.add(v.trim()));
    for (const t of [...out]) {
      const s = stripPlaceholders(t);
      if (s && s !== t && /\p{L}{2}/u.test(s)) out.add(s);
    }
    return [...out].filter(v => !/^\+/.test(v));
  }
  function compare(word, raw, reverse = false, siblings = []) {
    const value = norm(raw),
      lang = reverse ? 'de' : word.language || 'it',
      base = reverse ? word.translations : [word.target, ...(word.acceptedAnswers || [])],
      answers = [...new Set(base.flatMap(t => variantsOf(t, lang)).map(norm))].filter(Boolean);
    if (answers.includes(value)) return { status: 'correct', kind: 'exact' };
    if (value.includes("'") && answers.some(a => accentApos(a) === value)) return { status: 'correct', kind: 'apostrophe' };
    if (reverse) {
      const g = x => x.replace(/^(?:der |die |das |ein |eine )/, '');
      if (answers.some(a => g(a) === g(value))) return { status: 'correct', kind: 'exact' };
    }
    if (!reverse) {
      if (lang === 'it') {
        const V = splitIt(value);
        if (V.art) {
          const wg = word.grammar?.gender === 'feminine' ? 'f' : word.grammar?.gender === 'masculine' ? 'm' : null;
          for (const a of answers) {
            const A = splitIt(a);
            if (!A.art || A.body !== V.body) continue;
            const gA = A.g || wg,
              gV = V.g || gA;
            if ((gA && gV && gA !== gV) || A.n !== V.n) return { status: 'hint', kind: 'article_wrong' };
            // il zaino, la amica, i studenti: Geschlecht und Zahl stimmen, die Form des Artikels nicht (lo/l’/gli/uno/un’)
            if (V.def === A.def) {
              if (V.art !== A.art) return { status: 'hint', kind: 'article_form' };
              return { status: 'correct', kind: 'exact' };
            }
            const want = articleFor(V.def, gA, V.n, V.body),
              wantA = articleFor(A.def, gA, A.n, A.body);
            // Regel nur anwenden, wenn sie zur gedruckten Form passt (Ausnahmen wie „il whisky“ bleiben unberührt)
            if (want && wantA === A.art && V.art !== want) return { status: 'hint', kind: 'article_form' };
            return { status: 'correct', kind: 'article_indef' };
          }
        }
      }
      const matching = answers.find(
        a => stripArticle(a, lang) !== a && stripArticle(a, lang) === value
      );
      if (matching)
        return word.answerPolicy?.article === 'optional'
          ? { status: 'correct', kind: 'article_optional' }
          : { status: 'hint', kind: 'article' };
      if (
        answers.some(
          a =>
            stripArticle(a, lang) === stripArticle(value, lang) &&
            stripArticle(value, lang) !== value
        )
      )
        return { status: 'hint', kind: 'gender' };
      const body = stripArticle(value, lang),
        target = stripArticle(answers[0], lang);
      if (
        word.grammar?.partOfSpeech === 'noun' &&
        word.grammar?.gender &&
        body !== target &&
        body.slice(0, -1) === target.slice(0, -1) &&
        /[oa]$/.test(body) &&
        /[oa]$/.test(target)
      )
        return { status: 'hint', kind: 'gender' };
    }
    if (!reverse) {
      for (const t of siblings) {
        const r = compare({ ...word, target: t, acceptedAnswers: [], answerPolicy: { ...(word.answerPolicy || {}), typo: 'strict' } }, raw, false);
        if (r.status === 'correct') return { status: 'correct', kind: 'synonym', alt: t };
      }
    }
    if (answers.some(a => plain(a) === plain(value))) return { status: 'hint', kind: 'accent' };
    if (
      word.answerPolicy?.typo !== 'strict' &&
      answers.some(a => oneEdit(stripArticle(a, lang), stripArticle(value, lang)))
    )
      return { status: 'hint', kind: 'typo' };
    return { status: 'wrong', kind: 'unknown' };
  }
  function hint(word, kind, reverse = false, level = 1) {
    if (kind === 'article') return 'Das Wort stimmt. Welcher Artikel gehört dazu?';
    if (kind === 'article_wrong')
      return 'Das Wort stimmt, aber der Artikel passt nicht. Prüfe Geschlecht (männlich/weiblich) und Zahl (Einzahl/Mehrzahl).';
    if (kind === 'article_form') {
      const g = splitIt(norm(String(word.target || '')));
      const f = g.g === 'f' || (!g.g && word.grammar?.gender === 'feminine');
      return f
        ? 'Fast: Das Wort stimmt, aber die Form des Artikels nicht. Vor Vokal steht l’ (unbestimmt un’).'
        : 'Fast: Das Wort stimmt, aber die Form des Artikels nicht. Vor s + Konsonant, z, gn, ps, x und y steht lo (unbestimmt uno, Mehrzahl gli), vor Vokal l’ (Mehrzahl gli).';
    }
    if (kind === 'gender')
      return 'Fast: Prüfe die Endung. Ist das Wort männlich oder weiblich?';
    if (kind === 'accent') return 'Fast: Prüfe die Akzente. Sie können die Bedeutung verändern.';
    if (kind === 'typo')
      return 'Möglicher Tippfehler: Prüfe die Buchstaben noch einmal. Noch nicht als richtig gewertet.';
    // Hilfe auf Knopfdruck: immer aus der gesuchten Lösung, steigend von grob zu fein.
    const sol = String((reverse ? word.translations?.[0] : word.target) || '').replace(/\s*\([^)]*\)/g, '');
    const words = sol.split(/\s+/).filter(Boolean);
    const letters = sol.replace(/[^\p{L}]/gu, '').length;
    const parts = [];
    if (!reverse && word.grammar?.partOfSpeech === 'noun' && word.grammar.gender)
      parts.push(word.grammar.gender === 'feminine' ? 'weiblich' : 'männlich');
    parts.push(words.length > 1 ? words.length + ' Wörter' : '1 Wort');
    parts.push(letters + ' Buchstaben');
    const n = Math.min(sol.length, Math.max(1, level + 1));
    return 'Hinweis: ' + parts.join(', ') + '. Beginnt mit „' + sol.slice(0, n) + '…“.';
  }
  const api = { compare, hint, norm, oneEdit, variantsOf, accentApos };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TheisGrading = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
