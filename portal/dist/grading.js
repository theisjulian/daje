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
      en: /^(?:the |an |a )/,
      de: /^(?:der |die |das |ein |eine )/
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
  const TRENNBAR = /^(hinaus|hinauf|hinein|hinunter|hinüber|heraus|herauf|herein|herunter|herüber|herum|zurück|zusammen|vorbei|weiter|durch|nach|fort|heim|aus|auf|ein|ab|an|bei|her|hin|los|mit|um|vor|weg|zu)(?=\p{L}{4,})/iu;
  function suffixed(base, suf, lang) {
    const m = base.match(/^(.*?)([^\p{L}]*)$/u),
      core = m[1],
      tail = m[2];
    if (!core) return null;
    if (lang === 'de' && /^(in|innen)$/.test(suf)) return core.replace(/e$/, '') + suf + tail;
    if (lang === 'de' && /^(r|s|n|e|en|er|es)$/.test(suf)) return core + suf + tail;
    // „weggehen/-fahren“ -> wegfahren (Build 42, S4): nur bei erkennbarer Vorsilbe, sonst nicht raten
    if (suf.length > 4) {
      const v = lang === 'de' && core.match(TRENNBAR);
      return v ? v[1] + suf + tail : null;
    }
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
    // „l’imprenditore/imprenditrice“: der Artikel l’ gilt auch für die zweite Form
    const elided = parts[0].match(/^(?:l|un)['’]/i);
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
      if (f) out.push(elided && /^[aeiouàèéìòùh]/i.test(f) ? elided[0] + f : f);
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
  const PLACEHOLDER = /^(?:qn|qs|qc|qd|q\.?c\.|jd|jdn|jdm|jds|jmd|jmdn|jmdm|jdm\.|jdn\.|etw\.?|jemand|jemanden|jemandem|jemandes|etwas)$/i;
  // „jemandem helfen“ = „jdm helfen“, „bisogno di qualcosa“ = „bisogno di qs“ (Build 42, S4): beide Seiten auf eine Schreibung bringen
  const KURZ = { jd: 'jemand', jmd: 'jemand', jdn: 'jemanden', jmdn: 'jemanden', jdm: 'jemandem', jmdm: 'jemandem', jds: 'jemandes', jmds: 'jemandes', etw: 'etwas', qn: 'qualcuno', qd: 'qualcuno', qs: 'qualcosa', qc: 'qualcosa' };
  const ausgeschrieben = x => x.replace(/(^|[\s\/])(jmdn|jmdm|jmds|jmd|jdn|jdm|jds|jd|etw|qn|qd|qs|qc)(?=$|[\s\/])/g, (m, v, k) => v + KURZ[k]);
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
  const istSatz = t => /[!?…]|\.$/.test(t);
  const ART_SG = /^(?:(?:il|lo|la)\s|l['’])/i;
  function variantsOf(text, lang = 'it') {
    const out = new Set([String(text)]);
    if (lang === 'de') {
      // „hier: ein Tor schießen“ -> „ein Tor schießen“; „bei + Pers.“ -> „bei“; „jdn/etw. + Adj. machen“ -> „jdn/etw. machen“
      for (const t of [...out]) {
        const h = t.replace(/^(?:hier|auch|pl\.|sg\.):\s*/i, '');
        if (h !== t && h.trim()) out.add(h.trim());
      }
      for (const t of [...out]) {
        const p = t.replace(/\s*\(?\+\s*[^\s)]+\)?/g, ' ').replace(/\s+/g, ' ').trim();
        if (p !== t && /\p{L}/u.test(p)) out.add(p);
      }
    }
    // Build 72: der Zusatz in der Klammer darf mitgeschrieben werden – „(be)zahlen“, „die (Sonnen-)Brille“, „(er/sie/es) ist“
    if (lang === 'de')
      for (const t of [...out]) {
        if (!t.includes('(')) continue;
        const mit = t
          .replace(/\((\p{L}+)-\)(\p{L})/gu, (_, a, b) => a + b.toLowerCase())
          .replace(/\((\p{L}+)\)(?=\p{L})/gu, '$1')
          .replace(/\(([^()]*)\)/g, (g, inhalt) => (/ \/ |[;,+:=]|^\s*\/|\p{L}\/\p{L}{1,2}(?!\p{L})/u.test(inhalt) ? g : inhalt));
        if (mit !== t) out.add(mit.replace(/\s+/g, ' ').trim());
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
    // Build 42 (S1): auch „il lago, i laghi“, „rompere, rotto“; ganze Sätze bleiben, wie sie sind. Zwei Formen in der Einzahl
    // („il tifoso, la tifosa“) gelten beide.
    for (const t of [...out])
      if (t.includes(', ') && (t.includes('/') || (lang === 'it' && !istSatz(t)))) {
        heads.add(t);
        const [erste, ...weitere] = t.split(', ');
        out.add(erste.trim());
        if (lang === 'it' && ART_SG.test(erste)) weitere.forEach(w => ART_SG.test(w) && out.add(w.trim()));
      }
    dropParen();
    for (const t of [...out]) if (t.includes('/') && !heads.has(t) && !t.includes('(')) expandSlashes(t, lang).forEach(v => v.trim() && out.add(v.trim()));
    for (const t of [...out]) {
      const s = stripPlaceholders(t);
      if (s && s !== t && /\p{L}{2}/u.test(s)) out.add(s);
    }
    return [...out].filter(v => !/^\+/.test(v));
  }
  /* Geschlecht einer Form (Build 42, L41-03): aus den Angaben zum Wort. „common“ heißt: beide Geschlechter.
     Einträge mit zwei Formen („l’amico/-a“, „l’attore / l’attrice“) nennen die männliche zuerst: dort hat jede Form ihr eigenes. */
  function genderOf(word, body) {
    const g = word.grammar?.gender;
    if (g === 'feminine') return 'f';
    if (g === 'masculine') return 'm';
    if (g !== 'common') return null;
    if (!String(word.target).includes('/')) return 'both';
    const forms = variantsOf(word.target, 'it').filter(v => !v.includes('/')).map(v => splitIt(norm(v)).body);
    if (new Set(forms).size < 2) return 'both';
    return forms[0] === body ? 'm' : 'f';
  }
  // Deutsch: ß = ss, ä/ö/ü = ae/oe/ue (Schweizer Schreibung, Tastatur ohne Umlaute)
  const foldDe = x => x.replace(/ß/g, 'ss').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue');
  // Fehlender Apostroph: „l armadio“, „larmadio“, „un po“
  const noApos = x => [x.replace(/'\s*/g, ' ').trim(), x.replace(/'\s*/g, '')];
  /* Eingabe mit einer einzelnen Angabe vergleichen */
  function compareOne(word, raw, reverse = false, siblings = []) {
    const value = norm(raw),
      lang = reverse ? 'de' : word.language || 'it',
      base = reverse ? [...word.translations, ...(word.acceptedTranslations || [])] : [word.target, ...(word.acceptedAnswers || [])],
      answers = [...new Set(base.flatMap(t => variantsOf(t, lang)).map(norm))].filter(Boolean);
    if (!value) return { status: 'wrong', kind: 'unknown' };
    const auch = base => base.some(t => variantsOf(t, lang).map(norm).includes(value));
    // Nicht angezeigte, aber eindeutig richtige Bedeutung (acceptedTranslations: la casa → die Wohnung): mit der Lösung aus dem Buch
    if (answers.includes(value)) return reverse && word.acceptedTranslations?.length && !auch(word.translations) ? { status: 'correct', kind: 'synonym' } : { status: 'correct', kind: 'exact' };
    const lang1 = ausgeschrieben(value);
    if (answers.some(a => ausgeschrieben(a) === lang1)) return { status: 'correct', kind: 'exact' };
    if (value.includes("'") && answers.some(a => accentApos(a) === value)) return { status: 'correct', kind: 'apostrophe' };
    if (reverse) {
      const v = foldDe(stripArticle(value, 'de'));
      if (answers.some(a => foldDe(stripArticle(a, 'de')) === v)) return { status: 'correct', kind: 'exact' };
      const u = plain(stripArticle(value, 'de').replace(/ß/g, 'ss'));
      // Bedeutungen desselben Stichworts in anderen Listen (S3, app.js gleicheStichwoerter): „Auch richtig“
      for (const t of siblings) if (compareOne({ ...word, translations: t.translations, acceptedTranslations: t.acceptedTranslations }, raw, true).status === 'correct') return { status: 'correct', kind: 'synonym' };
      if (answers.some(a => plain(stripArticle(a, 'de').replace(/ß/g, 'ss')) === u)) return { status: 'hint', kind: 'umlaut' };
    }
    if (!reverse) {
      if (lang === 'it') {
        const V = splitIt(value);
        if (V.art) {
          for (const a of answers) {
            const A = splitIt(a);
            if (!A.art || A.body !== V.body) continue;
            const wg = genderOf(word, A.body),
              gA = A.g || (wg === 'both' ? null : wg),
              gV = V.g || gA;
            // un’armadio, un amica: mit eigener Erklärung, denn hier hängt der Apostroph am Geschlecht
            if (gA && gV && gA !== gV && A.n === V.n && V.def === 'i' && VOWEL_START.test(V.body) && (V.art === 'un' || V.art === "un'"))
              return { status: 'hint', kind: gA === 'm' ? 'article_un_m' : 'article_un_f' };
            if ((gA && gV && gA !== gV) || A.n !== V.n) return { status: 'hint', kind: 'article_wrong' };
            // il zaino, la amica, i studenti: Geschlecht und Zahl stimmen, die Form des Artikels nicht (lo/l’/gli/uno/un’)
            if (V.def === A.def) {
              if (V.art !== A.art) return { status: 'hint', kind: 'article_form' };
              return { status: 'correct', kind: 'exact' };
            }
            // „l’“ ohne Angabe des Geschlechts (eigene Listen): un oder un’ lässt sich nicht prüfen – nicht als richtig werten
            if (!gA && wg !== 'both' && A.art === "l'" && V.def === 'i') return { status: 'hint', kind: V.art === 'un' || V.art === "un'" ? 'article_unsure' : 'article_form' };
            const want = articleFor(V.def, gA || V.g, V.n, V.body),
              wantA = articleFor(A.def, gA || V.g, A.n, A.body);
            // Regel nur anwenden, wenn sie zur gedruckten Form passt (Ausnahmen wie „il whisky“ bleiben unberührt)
            if (want && wantA === A.art && V.art !== want) return { status: 'hint', kind: 'article_form' };
            return { status: 'correct', kind: 'article_indef' };
          }
        }
      }
      const matching = answers.find(a => {
        const b = stripArticle(a, lang);
        return b !== a && (b === value || (value.includes("'") && accentApos(b) === value));
      });
      if (matching)
        return word.answerPolicy?.article === 'optional'
          ? { status: 'correct', kind: 'article_optional' }
          : { status: 'hint', kind: 'article' };
      // Artikel und Akzent zugleich (Build 42, L41-16): „citta“, „il citta“ für „la città“
      const vBody = stripArticle(value, lang);
      const both = answers.find(a => {
        const b = stripArticle(a, lang);
        return b !== a && b !== vBody && plain(b) === plain(vBody) && plain(a) !== plain(value);
      });
      if (both) {
        if (vBody === value) return word.answerPolicy?.article === 'optional' ? { status: 'hint', kind: 'accent' } : { status: 'hint', kind: 'article_accent' };
        const r = compareOne(word, value.slice(0, value.length - vBody.length) + stripArticle(both, lang), false, []);
        return { status: 'hint', kind: r.status === 'correct' ? 'accent' : 'article_accent_wrong' };
      }
      if (lang === 'it' && answers.some(a => a.includes("'") && noApos(a).some(k => noApos(value).some(z => plain(z) === plain(k)))))
        return { status: 'hint', kind: 'apostrophe_missing' };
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
        // t: Zielwort oder { target, grammar } (das Geschlecht gehört zum Synonym, nicht zum gesuchten Wort)
        const sib = typeof t === 'string' ? { target: t } : t;
        const r = compareOne({ ...word, target: sib.target, acceptedAnswers: [], grammar: sib.grammar, answerPolicy: { ...(word.answerPolicy || {}), typo: 'strict' } }, raw, false);
        if (r.status === 'correct') return { status: 'correct', kind: 'synonym', alt: sib.target };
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
  /* Mehrere Bedeutungen in einer Eingabe (Build 42, L41-01), getrennt mit Komma, Strichpunkt, Schrägstrich oder „oder“:
       - jede Angabe stimmt → richtig (Reihenfolge und Trennzeichen egal, eine genügt weiterhin);
       - mindestens so viele richtige wie falsche → Hinweis, welche nicht passt (danach „mit Tipp“, keine höhere Stufe);
       - mehr falsche als richtige, oder keine richtig → falsch (kein Durchprobieren);
       - eine fast richtig (Tippfehler, Umlaut, Artikel), sonst nichts falsch → der passende Hinweis.
     Zuerst zählt immer die ganze Eingabe: Lösungen mit eigenem Komma („Ich denke, dass …“) werden nicht zerschnitten; auch beim
     Zerlegen darf ein Trennzeichen zur Lösung gehören („der/die Lehrer/in, der Dozent“). */
  const SEPS = /(\s*[,;\/]\s*|\s+(?:oder|und|oppure|o|e|ed)\s+)/i;
  function compare(word, raw, reverse = false, siblings = []) {
    const whole = compareOne(word, raw, reverse, siblings);
    if (whole.status === 'correct') return whole;
    const bits = String(raw ?? '').normalize('NFC').split(SEPS);
    // Leere Stücke („das Regal,“, „a,, b“) fallen weg
    for (let i = bits.length - 1; i >= 0 && bits.length > 1; i -= 2) if (!norm(bits[i])) bits.splice(i ? i - 1 : 0, 2);
    const n = (bits.length + 1) / 2;
    if (n < 2 || n > 12) return whole;
    const memo = new Map(),
      seg = (i, j) => {
        const text = bits.slice(2 * i, 2 * j - 1).join('');
        if (!memo.has(text)) memo.set(text, { text: text.trim(), r: compareOne(word, text, reverse, siblings) });
        return memo.get(text);
      };
    // Beste Zerlegung: zuerst wenig Falsches, dann wenig Ungenaues, dann wenig Stücke
    const cost = r => (r.status === 'correct' ? 0 : r.status === 'hint' ? 100 : 10000);
    const best = [{ c: 0, parts: [] }];
    for (let j = 1; j <= n; j++)
      for (let i = 0; i < j; i++) {
        if (i === 0 && j === n) continue; // die ganze Eingabe ist schon geprüft
        // Falsches bleibt in einzelnen Stücken, damit sich mehrere falsche Wörter nicht zu einem verstecken
        const s = seg(i, j);
        if (s.r.status === 'wrong' && j - i > 1) continue;
        const c = best[i].c + cost(s.r) + 1;
        if (!best[j] || c < best[j].c) best[j] = { c, parts: [...best[i].parts, s] };
      }
    const parts = best[n].parts,
      good = parts.filter(p => p.r.status === 'correct'),
      near = parts.filter(p => p.r.status === 'hint'),
      bad = parts.filter(p => p.r.status === 'wrong');
    if (!near.length && !bad.length) return good.find(p => p.r.kind !== 'exact')?.r || good[0].r;
    if (!bad.length) return near[0].r;
    if (whole.status === 'hint') return whole;
    if (good.length && good.length >= bad.length) return { status: 'hint', kind: 'mixed', bad: bad.map(p => p.text) };
    return { status: 'wrong', kind: 'unknown' };
  }
  function hint(word, kind, reverse = false, level = 1, detail = null) {
    if (kind === 'mixed') return 'Fast: Ein Teil stimmt. Das passt nicht: „' + (detail?.bad || []).join(', ') + '“.';
    if (kind === 'umlaut') return 'Fast: Prüfe Umlaut oder ß.';
    if (kind === 'article') return 'Das Wort stimmt. Welcher Artikel gehört dazu?';
    if (kind === 'article_accent') return 'Fast: Artikel und Akzent fehlen noch.';
    if (kind === 'article_accent_wrong') return 'Fast: Prüfe den Artikel und den Akzent.';
    if (kind === 'apostrophe_missing') return 'Fast: Hier fehlt ein Apostroph (’), ohne Leerzeichen danach.';
    if (kind === 'article_un_m') return 'Das Wort stimmt, aber der Artikel nicht: Es ist männlich, also un ohne Apostroph.';
    if (kind === 'article_un_f') return 'Das Wort stimmt, aber der Artikel nicht: Es ist weiblich, vor Vokal also un’ mit Apostroph.';
    if (kind === 'article_unsure') return 'Das Wort stimmt. Schreib es mit dem bestimmten Artikel wie im Buch.';
    if (kind === 'article_wrong')
      return 'Das Wort stimmt, aber der Artikel passt nicht. Prüfe Geschlecht (männlich/weiblich) und Zahl (Einzahl/Mehrzahl).';
    if (kind === 'article_form') {
      const g = splitIt(norm(String(word.target || '')));
      const f = g.g === 'f' || (!g.g && word.grammar?.gender === 'feminine');
      // Build 42: bei Wörtern mit l’ nur die Regel, um die es geht
      if (!f && g.art === "l'")
        return word.grammar?.gender === 'masculine'
          ? 'Fast: Das Wort stimmt, aber die Form des Artikels nicht. Vor Vokal steht l’ (unbestimmt un, Mehrzahl gli).'
          : 'Fast: Das Wort stimmt, aber die Form des Artikels nicht. Vor Vokal steht l’.';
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
    // Build 42 (L41-15): nur die erste Form („biondo/-a“ → biondo); der Artikel zählt nicht mit und ist sofort zu sehen,
    // jeder weitere Tipp deckt einen Buchstaben des Worts auf („la s…“, „la si…“).
    let full = String((reverse ? word.translations?.[0] : word.target) || '').replace(/\s*\([^)]*\)/g, '').split(/ \/ |;/)[0].trim();
    if (!reverse && full.includes(', ') && !istSatz(full)) full = full.split(', ')[0]; // „il lago, i laghi“ → il lago
    const sol = full.split(/\s+/).map(t => (/^\p{L}[^\/]*[^\/-]\/|^\p{L}\//u.test(t) ? t.split('/')[0] : t)).join(' ');
    const art = (sol.match(reverse ? /^(?:der|die|das|ein|eine)\s+(?=\S)/i : /^(?:(?:il|lo|la|i|gli|le|un|uno|una)\s+|(?:l|un)['’]\s*)(?=\S)/i) || [''])[0];
    const body = sol.slice(art.length);
    const words = body.split(/\s+/).filter(Boolean);
    const letters = body.replace(/[^\p{L}]/gu, '').length;
    const parts = [];
    const g = word.grammar?.gender;
    if (!reverse && word.grammar?.partOfSpeech === 'noun' && ['feminine', 'masculine'].includes(g))
      parts.push(g === 'feminine' ? 'weiblich' : 'männlich');
    parts.push(words.length > 1 ? words.length + ' Wörter' : '1 Wort');
    parts.push(letters === 1 ? '1 Buchstabe' : letters + ' Buchstaben');
    const n = Math.min(body.length, Math.max(1, art ? level : level + 1));
    return 'Hinweis: ' + parts.join(', ') + '. Beginnt mit „' + art + body.slice(0, n) + '…“.';
  }
  const api = { compare, hint, norm, oneEdit, variantsOf, accentApos };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TheisGrading = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
