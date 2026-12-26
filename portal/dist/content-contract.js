/* Shared import contract. Pure validation: safe to reuse on a server. */
(function (root) {
  'use strict';
  const LANGUAGES = { it: 'Italienisch', en: 'Englisch', fr: 'Französisch', es: 'Spanisch' };
  // Sprachen einzelner Texte (Lesetext, Antwort) – zusätzlich Deutsch für die Sprachmittlung
  const TEXT_LANGUAGES = [...Object.keys(LANGUAGES), 'de'];
  const QUESTION_TYPES = ['single_choice', 'multiple_choice', 'true_false', 'true_false_ng', 'word_select', 'short_answer', 'gap_fill', 'gap_choice', 'note_fill', 'table_fill', 'error_correction', 'matching', 'speaker_match', 'categorize', 'ordering', 'open_answer', 'sentence_completion'];
  const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
  function validatePackage(input) {
    const errors = [];
    const fail = (path, text) => errors.push(path + ': ' + text);
    function obj(x, path) {
      if (!isObj(x)) {
        fail(path, 'Objekt erwartet');
        return {};
      }
      return x;
    }
    function str(x, path, max = 500, optional = false) {
      if (optional && (x === undefined || x === '')) return '';
      if (typeof x !== 'string' || !x.trim() || x.length > max) {
        fail(path, 'Text mit 1 bis ' + max + ' Zeichen erwartet');
        return '';
      }
      return x.trim();
    }
    function id(x, path) {
      const s = str(x, path, 40);
      if (
        s &&
        (!/^[a-z0-9][a-z0-9-]*$/.test(s) || ['constructor', 'prototype', '__proto__'].includes(s))
      )
        fail(path, 'nur Kleinbuchstaben, Ziffern und Bindestriche');
      return s;
    }
    function arr(x, path, min = 0, max = 100) {
      if (!Array.isArray(x) || x.length < min || x.length > max) {
        fail(path, min + ' bis ' + max + ' Einträge erwartet');
        return [];
      }
      return x;
    }
    function url(x, path) {
      const s = str(x, path, 2000);
      try {
        const u = new URL(s);
        if (u.protocol !== 'https:' || u.username || u.password) throw Error();
        return u.href;
      } catch {
        fail(path, 'gültige HTTPS-Adresse ohne Zugangsdaten erwartet');
        return '';
      }
    }
    function strings(x, path, maxItems = 20) {
      return arr(x, path, 1, maxItems).map((s, i) => str(s, path + '[' + i + ']', 500));
    }
    const a = obj(input, 'Paket');
    if (a.format !== 'theis-learning-package') fail('format', 'theis-learning-package erwartet');
    if (!['1.0', '1.1', '1.2'].includes(a.schemaVersion))
      fail('schemaVersion', 'Version 1.0, 1.1 oder 1.2 erwartet');
    if (!['listening', 'vocabulary', 'grammar'].includes(a.kind))
      fail('kind', 'listening, vocabulary oder grammar erwartet');
    const out = {
      format: 'theis-learning-package',
      schemaVersion: a.schemaVersion,
      kind: a.kind,
      id: id(a.id, 'id'),
      title: str(a.title, 'title', 120),
      language: a.language,
      level: a.level,
      description: str(a.description, 'description', 600),
      topics: strings(a.topics, 'topics', 8),
      sources: []
    };
    if (!Object.hasOwn(LANGUAGES, a.language)) fail('language', 'it, en, fr oder es erwartet');
    if (!['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].includes(a.level))
      fail('level', 'GER-Stufe A1 bis C2 erwartet');
    out.sources = arr(a.sources, 'sources', 1, 12).map((s, i) => {
      s = obj(s, 'sources[' + i + ']');
      if (!['own', 'provided', 'external'].includes(s.kind))
        fail('sources[' + i + '].kind', 'own, provided oder external erwartet');
      if (!['own', 'cleared', 'needs_review'].includes(s.rights))
        fail('sources[' + i + '].rights', 'own, cleared oder needs_review erwartet');
      return {
        kind: s.kind,
        citation: str(s.citation, 'sources[' + i + '].citation', 1000),
        url: s.url ? url(s.url, 'sources[' + i + '].url') : '',
        rights: s.rights,
        // Optional: strukturierte Quellenangaben (z. B. für APA 7), nur kurze Texte
        ...(s.meta && typeof s.meta === 'object' && !Array.isArray(s.meta)
          ? {
              meta: Object.fromEntries(
                ['url', 'author', 'title', 'site', 'date', 'manual', 'style'].filter(k => typeof s.meta[k] === 'string' && s.meta[k].trim()).map(k => [k, s.meta[k].trim().slice(0, 300)])
              )
            }
          : {})
      };
    });
    out.reviewNotes =
      a.reviewNotes === undefined
        ? []
        : arr(a.reviewNotes, 'reviewNotes', 0, 20).map((s, i) =>
            str(s, 'reviewNotes[' + i + ']', 1000)
          );
    // Prüfstand (Runde 10, IN-5) getrennt von den Rechten: „unchecked“ = Aufgaben/Lösungen noch nicht an der Quelle
    // (Audio, Text) geprüft → Lernende sehen einen Hinweis. Die Rechte stehen weiter in sources[].rights.
    if (a.reviewStatus !== undefined) {
      if (!['unchecked', 'checked'].includes(a.reviewStatus)) fail('reviewStatus', 'unchecked oder checked erwartet');
      else out.reviewStatus = a.reviewStatus;
    }
    out.cover = ['torino', 'gelato', 'gatto'].includes(a.cover) ? a.cover : 'wave';
    if (a.catalog !== undefined) {
      const c = obj(a.catalog, 'catalog'),
        k = {};
      if (c.origin !== undefined) {
        if (!['textbook', 'topic', 'media', 'own'].includes(c.origin))
          fail('catalog.origin', 'textbook, topic, media oder own erwartet');
        else k.origin = c.origin;
      }
      if (c.textbook !== undefined) {
        const t = obj(c.textbook, 'catalog.textbook');
        k.textbook = {};
        for (const [f, n] of [['publisher', 80], ['series', 80], ['volume', 20], ['edition', 80], ['unit', 40], ['section', 60], ['pages', 30]])
          if (t[f] !== undefined && t[f] !== '') k.textbook[f] = str(t[f], 'catalog.textbook.' + f, n);
      }
      if (c.grade !== undefined) {
        if (!Number.isInteger(c.grade) || c.grade < 5 || c.grade > 13) fail('catalog.grade', 'Jahrgangsstufe 5 bis 13 erwartet');
        else k.grade = c.grade;
      }
      if (c.foreignLanguageNo !== undefined) {
        if (![1, 2, 3].includes(c.foreignLanguageNo)) fail('catalog.foreignLanguageNo', '1, 2 oder 3 erwartet');
        else k.foreignLanguageNo = c.foreignLanguageNo;
      }
      if (c.cefr !== undefined) {
        if (!['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].includes(c.cefr)) fail('catalog.cefr', 'A1 bis C2 erwartet');
        else k.cefr = c.cefr;
      }
      if (c.themes !== undefined) k.themes = strings(c.themes, 'catalog.themes', 8);
      if (c.tags !== undefined) k.tags = strings(c.tags, 'catalog.tags', 12);
      if (c.curriculum !== undefined) k.curriculum = str(c.curriculum, 'catalog.curriculum', 200);
      // Build 16 (F16-19): Anforderungsniveau Kl. 12/13 – grundlegend (gA), erhöht (eA) oder beide
      if (c.niveau !== undefined) {
        if (!['gA', 'eA', 'beide'].includes(c.niveau)) fail('catalog.niveau', 'gA, eA oder beide erwartet');
        else k.niveau = c.niveau;
      }
      out.catalog = k;
    }
    // Titelbild (Hörübungen und Wortlisten): Pfad im Projekt oder eingebettetes, verkleinertes Foto.
    const coverFields = () => {
      if (a.coverImage !== undefined) {
        if (
          typeof a.coverImage !== 'string' ||
          !(
            /^assets\/covers\/[a-z0-9][a-z0-9-]*\.(jpg|jpeg|png|webp)$/.test(a.coverImage) ||
            (a.coverImage.length < 400000 &&
              /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(a.coverImage))
          )
        )
          fail('coverImage', 'Pfad assets/covers/<id>.jpg oder eingebettetes Bild erwartet');
        else out.coverImage = a.coverImage;
      }
      if (a.coverQuery !== undefined) out.coverQuery = str(a.coverQuery, 'coverQuery', 120);
      if (a.coverCredit !== undefined) out.coverCredit = str(a.coverCredit, 'coverCredit', 1000);
    };
    // Hörübungen und Grammatikübungen teilen sich Aufgaben, Dauer und Unterrichtshinweise; Medium nur beim Hören.
    if (a.kind === 'listening' || a.kind === 'grammar') {
      out.estimatedMinutes = a.estimatedMinutes;
      if (
        !Number.isInteger(a.estimatedMinutes) ||
        a.estimatedMinutes < 1 ||
        a.estimatedMinutes > 90
      )
        fail('estimatedMinutes', 'ganze Zahl von 1 bis 90 erwartet');
      // Gemeinsamer Lesetext (z. B. CILS-Lettura, Textblöcke): steht neben bzw. über den Aufgaben, wird mitgedruckt.
      if (a.reading !== undefined) {
        const r = obj(a.reading, 'reading');
        out.reading = { text: str(r.text, 'reading.text', 8000) };
        if (r.title !== undefined && r.title !== '') out.reading.title = str(r.title, 'reading.title', 160);
        // Build 12 (Sprachmittlung DE→IT): Lesetext in einer anderen Sprache als das Paket (z. B. deutscher Ausgangstext).
        if (r.language !== undefined && r.language !== a.language) {
          if (!TEXT_LANGUAGES.includes(r.language)) fail('reading.language', TEXT_LANGUAGES.join(', ') + ' erwartet');
          else out.reading.language = r.language;
        }
        // Build 13 (echte Texte): „own“ = für die Übung selbst geschriebener Text (kein Originalartikel). Lernende und
        // Lehrkräfte sehen dazu „Übungstext (eigener Text)“. Echte, offen lizenzierte Texte tragen ihre Quelle in sources[].
        if (r.origin !== undefined) {
          if (r.origin !== 'own') fail('reading.origin', 'own erwartet');
          else out.reading.origin = 'own';
        }
      }
      if (a.kind === 'grammar') {
        // Grammatik: Thema (für den Katalog), Stufe, Merkkasten. origin „original“ = genau aus einem Buch übernommen:
        // nur privat (eigener Browser, Link an die Klasse), nie im öffentlichen Katalog.
        const g = obj(a.grammar, 'grammar');
        out.grammar = { topic: id(g.topic, 'grammar.topic'), topicTitle: str(g.topicTitle, 'grammar.topicTitle', 120) };
        if (!['leicht', 'mittel', 'schwer'].includes(g.difficulty)) fail('grammar.difficulty', 'leicht, mittel oder schwer erwartet');
        else out.grammar.difficulty = g.difficulty;
        if (!['own', 'adapted', 'original'].includes(g.origin || 'own')) fail('grammar.origin', 'own, adapted oder original erwartet');
        else out.grammar.origin = g.origin || 'own';
        if (g.rule !== undefined && g.rule !== '') out.grammar.rule = str(g.rule, 'grammar.rule', 4000);
        if (g.ruleHelp !== undefined && g.ruleHelp !== '') out.grammar.ruleHelp = str(g.ruleHelp, 'grammar.ruleHelp', 4000);
        // Build 16 (inhalt89): kern === false → nie im Kern des Themas, nur unter „Mehr Übung“
        if (g.kern !== undefined) {
          if (g.kern !== false) fail('grammar.kern', 'nur false erlaubt');
          else out.grammar.kern = false;
        }
        if (g.order !== undefined) {
          if (!Number.isInteger(g.order) || g.order < 0 || g.order > 9999) fail('grammar.order', 'ganze Zahl erwartet');
          else out.grammar.order = g.order;
        }
        if (a.teacherNotes !== undefined) {
          const t = obj(a.teacherNotes, 'teacherNotes');
          out.teacherNotes = {};
          for (const f of ['warmup', 'steps', 'tips', 'followUp'])
            if (t[f] !== undefined) out.teacherNotes[f] = strings(t[f], 'teacherNotes.' + f, 10);
        }
        out.vocabularyIds = [];
      } else {
      const m = obj(a.media, 'media');
      out.media = { type: m.type };
      if (!['speech', 'audio', 'youtube', 'film', 'link'].includes(m.type))
        fail('media.type', 'speech, audio, youtube, film oder link erwartet');
      if (m.type === 'link') {
        out.media.url = url(m.url, 'media.url');
        if (m.provider !== undefined) out.media.provider = str(m.provider, 'media.provider', 40);
      }
      if (m.type === 'film') {
        out.media.title = str(m.title, 'media.title', 120);
        if (m.year !== undefined) {
          if (!Number.isInteger(m.year) || m.year < 1890 || m.year > 2100) fail('media.year', 'Jahr erwartet');
          else out.media.year = m.year;
        }
        if (m.scene !== undefined) out.media.scene = str(m.scene, 'media.scene', 300);
        if (m.trailerVideoId !== undefined) {
          if (typeof m.trailerVideoId !== 'string' || !/^[A-Za-z0-9_-]{11}$/.test(m.trailerVideoId))
            fail('media.trailerVideoId', 'elfstellige YouTube-Video-ID erwartet');
          else out.media.trailerVideoId = m.trailerVideoId;
        }
      }
      if (m.type === 'speech') out.media.text = str(m.text, 'media.text', 12000);
      else if (m.type === 'audio') out.media.url = url(m.url, 'media.url');
      else if (m.type === 'youtube') {
        if (typeof m.videoId !== 'string' || !/^[A-Za-z0-9_-]{11}$/.test(m.videoId))
          fail('media.videoId', 'elfstellige YouTube-Video-ID erwartet');
        out.media.videoId = typeof m.videoId === 'string' ? m.videoId : '';
        for (const f of ['start', 'end'])
          if (m[f] !== undefined) {
            if (!Number.isInteger(m[f]) || m[f] < 0 || m[f] > 86400) fail('media.' + f, 'ganze Sekunden erwartet');
            else out.media[f] = m[f];
          }
        if (out.media.end !== undefined && out.media.start !== undefined && out.media.end <= out.media.start)
          fail('media.end', 'muss nach media.start liegen');
      }
      out.transcript = str(a.transcript, 'transcript', 16000, true);
      // transcriptPublic: Darf die Mitschrift Lernenden, im Druck und in der Lehrkräfte-Ansicht erscheinen?
      // true nur bei eigenem Material, gemeinfreien Quellen oder offener Lizenz; false = nie zeigen.
      // Ohne Angabe gilt transcriptVisible(): fremde Videos (youtube, film, link) aus, eigene Texte und Audio an.
      if (a.transcriptPublic !== undefined) {
        if (typeof a.transcriptPublic !== 'boolean') fail('transcriptPublic', 'true oder false erwartet');
        else out.transcriptPublic = a.transcriptPublic;
      }
      if (a.series !== undefined) out.series = id(a.series, 'series');
      if (a.seriesTitle !== undefined) out.seriesTitle = str(a.seriesTitle, 'seriesTitle', 80);
      if (a.levelLabel !== undefined) out.levelLabel = str(a.levelLabel, 'levelLabel', 40);
      if (a.teacherNotes !== undefined) {
        const t = obj(a.teacherNotes, 'teacherNotes');
        out.teacherNotes = {};
        if (t.warmup !== undefined) out.teacherNotes.warmup = strings(t.warmup, 'teacherNotes.warmup', 6);
        for (const f of ['steps', 'tips', 'followUp'])
          if (t[f] !== undefined) out.teacherNotes[f] = strings(t[f], 'teacherNotes.' + f, 10);
      }
      coverFields();
      if (a.transcriptOrigin !== undefined) {
        if (!['provider', 'auto', 'own', 'reviewed'].includes(a.transcriptOrigin))
          fail('transcriptOrigin', 'provider, auto, own oder reviewed erwartet');
        else out.transcriptOrigin = a.transcriptOrigin;
      }
      out.vocabularyIds =
        a.vocabularyIds === undefined
          ? []
          : arr(a.vocabularyIds, 'vocabularyIds', 0, 100).map((s, i) =>
              id(s, 'vocabularyIds[' + i + ']')
            );
      }
      const seen = new Set();
      out.questions = arr(a.questions, 'questions', 1, 40).map((q, i) => {
        const path = 'questions[' + i + ']';
        q = obj(q, path);
        const z = {
          id: id(q.id, path + '.id'),
          type: q.type,
          prompt: str(q.prompt, path + '.prompt', 1000),
          explanation: str(q.explanation, path + '.explanation', 1500, true)
        };
        // Hilfe zur Arbeitsanweisung in der Muttersprache (z. B. Deutsch), per Knopf einblendbar.
        if (q.promptHelp !== undefined && q.promptHelp !== '') z.promptHelp = str(q.promptHelp, path + '.promptHelp', 1500);
        if (q.explanationHelp !== undefined && q.explanationHelp !== '') z.explanationHelp = str(q.explanationHelp, path + '.explanationHelp', 1500);
        if (q.evidenceAt !== undefined) {
          if (!Number.isInteger(q.evidenceAt) || q.evidenceAt < 0 || q.evidenceAt > 86400)
            fail(path + '.evidenceAt', 'ganze Sekunden erwartet');
          else z.evidenceAt = q.evidenceAt;
        }
        // Belegzitat: wörtliche Stelle aus dem Transkript, an der die Lösung steht (für die Redaktion).
        if (q.evidence !== undefined && q.evidence !== '') z.evidence = str(q.evidence, path + '.evidence', 500);
        if (seen.has(z.id)) fail(path + '.id', 'doppelte Frage-ID');
        seen.add(z.id);
        const options = (min, max) => {
          const ids = new Set();
          const list = arr(q.options, path + '.options', min, max).map((v, j) => {
            v = obj(v, path + '.options[' + j + ']');
            const o = {
              id: id(v.id, path + '.options[' + j + '].id'),
              text: str(v.text, path + '.options[' + j + '].text', 500)
            };
            if (ids.has(o.id)) fail(path + '.options', 'doppelte Antwort-ID');
            ids.add(o.id);
            return o;
          });
          return [list, ids];
        };
        if (q.type === 'single_choice') {
          let ids;
          [z.options, ids] = options(2, 6);
          z.correctOptionId = id(q.correctOptionId, path + '.correctOptionId');
          if (!ids.has(z.correctOptionId))
            fail(path + '.correctOptionId', 'verweist auf keine Antwort');
        } else if (q.type === 'multiple_choice') {
          let ids;
          [z.options, ids] = options(3, 15);
          z.correctOptionIds = arr(q.correctOptionIds, path + '.correctOptionIds', 1, 14).map(
            (v, j) => id(v, path + '.correctOptionIds[' + j + ']')
          );
          if (new Set(z.correctOptionIds).size !== z.correctOptionIds.length)
            fail(path + '.correctOptionIds', 'doppelte Einträge');
          if (z.correctOptionIds.some(v => !ids.has(v)))
            fail(path + '.correctOptionIds', 'verweist auf keine Antwort');
          if (z.correctOptionIds.length >= z.options.length)
            fail(path + '.correctOptionIds', 'mindestens eine Antwort muss falsch sein');
        } else if (q.type === 'matching') {
          const ids = new Set();
          z.pairs = arr(q.pairs, path + '.pairs', 2, 10).map((v, j) => {
            v = obj(v, path + '.pairs[' + j + ']');
            const p = {
              id: id(v.id, path + '.pairs[' + j + '].id'),
              left: str(v.left, path + '.pairs[' + j + '].left', 300),
              right: str(v.right, path + '.pairs[' + j + '].right', 300)
            };
            if (ids.has(p.id)) fail(path + '.pairs', 'doppelte Paar-ID');
            ids.add(p.id);
            return p;
          });
          z.distractors =
            q.distractors === undefined
              ? []
              : arr(q.distractors, path + '.distractors', 0, 4).map((v, j) =>
                  str(v, path + '.distractors[' + j + ']', 300)
                );
        } else if (q.type === 'ordering') {
          const ids = new Set();
          z.items = arr(q.items, path + '.items', 3, 8).map((v, j) => {
            v = obj(v, path + '.items[' + j + ']');
            const o = {
              id: id(v.id, path + '.items[' + j + '].id'),
              text: str(v.text, path + '.items[' + j + '].text', 300)
            };
            if (ids.has(o.id)) fail(path + '.items', 'doppelte Element-ID');
            ids.add(o.id);
            return o;
          });
        } else if (q.type === 'true_false') {
          z.answer = q.answer;
          if (typeof q.answer !== 'boolean') fail(path + '.answer', 'true oder false erwartet');
        } else if (q.type === 'short_answer') {
          z.acceptedAnswers = strings(q.acceptedAnswers, path + '.acceptedAnswers');
          z.modelAnswer = str(q.modelAnswer, path + '.modelAnswer', 1000);
        } else if (q.type === 'true_false_ng') {
          if (!['true', 'false', 'not_given'].includes(q.answer))
            fail(path + '.answer', 'true, false oder not_given erwartet');
          z.answer = q.answer;
        } else if (q.type === 'word_select') {
          let ids;
          [z.options, ids] = options(4, 24);
          z.correctOptionIds = arr(q.correctOptionIds, path + '.correctOptionIds', 1, 23).map((v, j) =>
            id(v, path + '.correctOptionIds[' + j + ']')
          );
          if (z.correctOptionIds.some(v => !ids.has(v))) fail(path + '.correctOptionIds', 'verweist auf kein Wort');
          if (new Set(z.correctOptionIds).size >= z.options.length)
            fail(path + '.correctOptionIds', 'mindestens ein Wort darf nicht vorkommen');
        } else if (q.type === 'gap_fill' || q.type === 'note_fill' || q.type === 'error_correction' || q.type === 'gap_choice') {
          z.text = str(q.text, path + '.text', 6000);
          const ids = new Set();
          const key = q.type === 'error_correction' ? 'errors' : 'gaps';
          z[key] = arr(q[key], path + '.' + key, 1, 30).map((v, j) => {
            const gp = path + '.' + key + '[' + j + ']';
            v = obj(v, gp);
            const g = { id: id(v.id, gp + '.id') };
            if (q.type === 'gap_choice') {
              g.options = arr(v.options, gp + '.options', 2, 5).map((o, k) => str(o, gp + '.options[' + k + ']', 120));
              g.answer = str(v.answer, gp + '.answer', 120);
              if (!g.options.includes(g.answer)) fail(gp + '.answer', 'muss eine der Auswahlmöglichkeiten sein');
            } else {
              if (q.type === 'error_correction') g.wrong = str(v.wrong, gp + '.wrong', 120);
              g.acceptedAnswers = strings(v.acceptedAnswers, gp + '.acceptedAnswers');
            }
            if (ids.has(g.id)) fail(path + '.' + key, 'doppelte ID');
            ids.add(g.id);
            return g;
          });
          const marks = [...z.text.matchAll(/\[\[([a-z0-9-]+)\]\]/g)].map(m => m[1]);
          if (marks.length !== ids.size || marks.some(m => !ids.has(m)) || new Set(marks).size !== marks.length)
            fail(path + '.text', 'jede Lücke genau einmal als [[id]] im Text markieren');
          if (q.type === 'gap_fill' && q.wordBank !== undefined) {
            if (typeof q.wordBank !== 'boolean') fail(path + '.wordBank', 'true oder false erwartet');
            else if (q.wordBank) z.wordBank = true;
          }
          if (q.type === 'gap_fill' && q.singleUse !== undefined) {
            if (typeof q.singleUse !== 'boolean') fail(path + '.singleUse', 'true oder false erwartet');
            else z.singleUse = q.singleUse;
          }
          if (q.type === 'gap_fill' && q.extraWords !== undefined)
            z.extraWords = arr(q.extraWords, path + '.extraWords', 0, 8).map((w, k) => str(w, path + '.extraWords[' + k + ']', 80));
        } else if (q.type === 'table_fill') {
          z.columns = arr(q.columns, path + '.columns', 2, 5).map((c, j) => str(c, path + '.columns[' + j + ']', 80));
          const ids = new Set();
          z.rows = arr(q.rows, path + '.rows', 1, 12).map((r, j) => {
            const rp = path + '.rows[' + j + ']';
            const cells = arr(r, rp, z.columns.length, z.columns.length);
            return cells.map((c, k) => {
              if (typeof c === 'string') return str(c, rp + '[' + k + ']', 200, true);
              c = obj(c, rp + '[' + k + ']');
              const g = { id: id(c.id, rp + '[' + k + '].id'), acceptedAnswers: strings(c.acceptedAnswers, rp + '[' + k + '].acceptedAnswers') };
              if (ids.has(g.id)) fail(rp, 'doppelte Feld-ID');
              ids.add(g.id);
              return g;
            });
          });
          if (!ids.size) fail(path + '.rows', 'mindestens ein Feld zum Ergänzen');
        } else if (q.type === 'categorize' || q.type === 'speaker_match') {
          const cats = new Set();
          z.categories = arr(q.categories, path + '.categories', 2, 5).map((c, j) => {
            c = obj(c, path + '.categories[' + j + ']');
            const o = { id: id(c.id, path + '.categories[' + j + '].id'), label: str(c.label, path + '.categories[' + j + '].label', 80) };
            if (cats.has(o.id)) fail(path + '.categories', 'doppelte Kategorie-ID');
            cats.add(o.id);
            return o;
          });
          const ids = new Set();
          z.items = arr(q.items, path + '.items', 2, 12).map((v, j) => {
            v = obj(v, path + '.items[' + j + ']');
            const o = { id: id(v.id, path + '.items[' + j + '].id'), text: str(v.text, path + '.items[' + j + '].text', 300), category: id(v.category, path + '.items[' + j + '].category') };
            if (!cats.has(o.category)) fail(path + '.items[' + j + '].category', 'verweist auf keine Kategorie');
            if (ids.has(o.id)) fail(path + '.items', 'doppelte Element-ID');
            ids.add(o.id);
            return o;
          });
        } else if (q.type === 'sentence_completion') {
          const ids = new Set();
          z.items = arr(q.items, path + '.items', 1, 12).map((v, j) => {
            const ip = path + '.items[' + j + ']';
            v = obj(v, ip);
            const o = { id: id(v.id, ip + '.id'), start: str(v.start, ip + '.start', 300), acceptedAnswers: strings(v.acceptedAnswers, ip + '.acceptedAnswers') };
            if (v.modelAnswer !== undefined && v.modelAnswer !== '') o.modelAnswer = str(v.modelAnswer, ip + '.modelAnswer', 300);
            // Build 14 (D14-01): Umformungen prüfen auch das Geübte, das der Schlüssel nicht abdeckt.
            // reject = Wörter, die in der Antwort NICHT mehr stehen dürfen (domani, ieri, questo; das ersetzte Nomen),
            // require = Teile, die stehen MÜSSEN (je Eintrag Varianten mit „|“: „il giorno dopo|l’indomani“), hint = kurzer
            // Hinweis zur Selbstkorrektur („domani → il giorno dopo“), erscheint nur, wenn reject/require greift.
            if (v.reject !== undefined) o.reject = strings(v.reject, ip + '.reject');
            if (v.require !== undefined) o.require = strings(v.require, ip + '.require');
            if (v.hint !== undefined && v.hint !== '') o.hint = str(v.hint, ip + '.hint', 160);
            // Build 46 (N45-02): eigener Tipp je Sperre, wenn er von hint abweicht ({ „maglietta“: „…“ }); N45-01: elision „lo“/„la“
            if (v.rejectHints !== undefined) {
              const rh = obj(v.rejectHints, ip + '.rejectHints');
              o.rejectHints = {};
              for (const k of Object.keys(rh)) {
                if (!(o.reject || []).includes(k)) fail(ip + '.rejectHints', 'gehört zu keiner Sperre: ' + k);
                else o.rejectHints[k] = str(rh[k], ip + '.rejectHints', 160);
              }
            }
            if (v.elision !== undefined) {
              if (!['lo', 'la'].includes(v.elision)) fail(ip + '.elision', '„lo“ oder „la“ erwartet');
              else o.elision = v.elision;
            }
            if (ids.has(o.id)) fail(path + '.items', 'doppelte Satz-ID');
            ids.add(o.id);
            return o;
          });
        } else if (q.type === 'open_answer') {
          z.modelAnswer = str(q.modelAnswer, path + '.modelAnswer', 2000, true);
          // Build 12 (Sprachmittlung IT→DE): Antwort und Musterlösung in einer anderen Sprache als das Paket.
          if (q.answerLanguage !== undefined && q.answerLanguage !== a.language) {
            if (!TEXT_LANGUAGES.includes(q.answerLanguage)) fail(path + '.answerLanguage', TEXT_LANGUAGES.join(', ') + ' erwartet');
            else z.answerLanguage = q.answerLanguage;
          }
          if (q.lines !== undefined) {
            if (!Number.isInteger(q.lines) || q.lines < 1 || q.lines > 15) fail(path + '.lines', '1 bis 15 Zeilen erwartet');
            else z.lines = q.lines;
          }
          if (q.points !== undefined) {
            if (!Number.isInteger(q.points) || q.points < 1 || q.points > 20) fail(path + '.points', '1 bis 20 Punkte erwartet');
            else z.points = q.points;
          }
        } else
          fail(
            path + '.type',
            'Unbekannter Aufgabentyp. Möglich: ' + QUESTION_TYPES.join(', ')
          );
        return z;
      });
    } else if (a.kind === 'vocabulary') {
      out.translationLanguage = a.translationLanguage;
      if (a.translationLanguage !== 'de')
        fail('translationLanguage', 'Version 1 unterstützt Deutsch als Übersetzungssprache');
      out.collection = str(a.collection, 'collection', 160);
      out.section = str(a.section, 'section', 120);
      coverFields();
      const seen = new Set();
      out.entries = arr(a.entries, 'entries', 1, 1000).map((w, i) => {
        const path = 'entries[' + i + ']';
        w = obj(w, path);
        const z = {
          id: id(w.id, path + '.id'),
          target: str(w.target, path + '.target', 300),
          translations: strings(w.translations, path + '.translations'),
          acceptedAnswers:
            w.acceptedAnswers === undefined
              ? []
              : arr(w.acceptedAnswers, path + '.acceptedAnswers', 0, 20).map((s, j) =>
                  str(s, path + '.acceptedAnswers[' + j + ']', 500)
                ),
          example: str(w.example, path + '.example', 1000, true),
          definition: str(w.definition, path + '.definition', 1000, true)
        };
        // Build 42: weitere richtige deutsche Bedeutungen, nur für die Wertung (nicht angezeigt)
        if (w.acceptedTranslations !== undefined) z.acceptedTranslations = arr(w.acceptedTranslations, path + '.acceptedTranslations', 0, 20).map((s, j) => str(s, path + '.acceptedTranslations[' + j + ']', 500));
        if (w.usage !== undefined && w.usage !== '') z.usage = str(w.usage, path + '.usage', 500);
        if (w.contrast !== undefined && w.contrast !== '') z.contrast = str(w.contrast, path + '.contrast', 500);
        if (w.tags !== undefined) z.tags = strings(w.tags, path + '.tags', 8);
        if (w.page !== undefined && w.page !== '') z.page = str(w.page, path + '.page', 30);
        if (w.related !== undefined && w.related !== '') z.related = str(w.related, path + '.related', 300);
        // Wie die dritte Spalte im Schulbuch: Synonyme (≈), Gegenteil (↔), Wortfamilie (→).
        for (const f of ['synonyms', 'antonyms', 'family'])
          if (w[f] !== undefined && w[f] !== '') z[f] = str(w[f], path + '.' + f, 300);
        // Sprechform für die Sprachausgabe, wenn die Schreibweise so nicht vorlesbar ist (z. B. „bello/-a“ → „bello, bella“).
        if (w.say !== undefined && w.say !== '') z.say = str(w.say, path + '.say', 300);
        if (w.ipa !== undefined && w.ipa !== '') z.ipa = str(w.ipa, path + '.ipa', 120);
        if (w.audio !== undefined && w.audio !== '') {
          if (typeof w.audio !== 'string' || !/^assets\/audio\/[a-z0-9][a-z0-9/_-]*\.(mp3|m4a|ogg|wav)$/.test(w.audio))
            fail(path + '.audio', 'Pfad der Form assets/audio/<name>.mp3 erwartet');
          else z.audio = w.audio;
        }
        if (w.image !== undefined && w.image !== '') {
          if (
            typeof w.image !== 'string' ||
            !(
              /^assets\/words\/[a-z0-9][a-z0-9/_-]*\.(jpg|jpeg|png|webp)$/.test(w.image) ||
              (w.image.length < 200000 && /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(w.image))
            )
          )
            fail(path + '.image', 'Pfad assets/words/<name>.jpg oder eingebettetes Bild erwartet');
          else z.image = w.image;
          if (w.imageCredit !== undefined) z.imageCredit = str(w.imageCredit, path + '.imageCredit', 300, true);
        }
        if (w.grammar !== undefined) {
          const g = obj(w.grammar, path + '.grammar');
          if (!['noun', 'verb', 'adjective', 'phrase', 'other'].includes(g.partOfSpeech))
            fail(
              path + '.grammar.partOfSpeech',
              'noun, verb, adjective, phrase oder other erwartet'
            );
          z.grammar = { partOfSpeech: g.partOfSpeech };
          if (g.gender !== undefined) {
            if (!['masculine', 'feminine', 'neuter', 'common', 'unknown'].includes(g.gender))
              fail(path + '.grammar.gender', 'ungültiges Genus');
            z.grammar.gender = g.gender;
          }
          if (g.article !== undefined)
            z.grammar.article = str(g.article, path + '.grammar.article', 20, true);
        }
        if (w.answerPolicy !== undefined) {
          const ap = obj(w.answerPolicy, path + '.answerPolicy');
          if (!['required', 'optional'].includes(ap.article))
            fail(path + '.answerPolicy.article', 'required oder optional erwartet');
          if (!['hint', 'strict'].includes(ap.typo))
            fail(path + '.answerPolicy.typo', 'hint oder strict erwartet');
          z.answerPolicy = { article: ap.article, typo: ap.typo };
        }
        if (seen.has(z.id)) fail(path + '.id', 'doppelte Wort-ID');
        seen.add(z.id);
        return z;
      });
    }
    if (a.kind === 'listening' && a.vocabulary !== undefined) {
      if (!['1.1', '1.2'].includes(a.schemaVersion))
        fail('vocabulary', 'integrierter Wortschatz benötigt schemaVersion 1.1 oder 1.2');
      const entries = arr(a.vocabulary, 'vocabulary', 1, 60);
      const v = validatePackage({
        ...out,
        kind: 'vocabulary',
        translationLanguage: 'de',
        collection: 'Hörverstehen',
        section: out.title,
        entries
      });
      if (!v.ok) errors.push(...v.errors.map(e => e.replace(/^entries/, 'vocabulary')));
      else out.vocabulary = v.value.entries;
    }
    return { ok: errors.length === 0, errors, value: errors.length ? null : out };
  }
  /* Antwortvergleich überall gleich (Sofortmarkierung und Auswertung): Groß/klein egal, gerade und
     typografische Apostrophe gleichwertig (un'amica = un’amica), Satzzeichen am Ende egal. */
  const normAnswer = x =>
    String(x ?? '')
      .normalize('NFC')
      .toLocaleLowerCase()
      .replace(/[’‘ʼ´`]/g, "'")
      .trim()
      .replace(/[.!?]+$/g, '')
      .trim()
      .replace(/\s+/g, ' ');
  /* Akzent am Wortende als Apostroph getippt (e' für è, perche' für perché, E' für È): übliche Ersatzschreibung
     ohne Akzenttaste, zählt als richtig. Umgekehrt nicht: „pò“ bleibt falsch für „po'“. */
  const APOS = { à: 'a', è: 'e', é: 'e', ì: 'i', í: 'i', ò: 'o', ó: 'o', ù: 'u', ú: 'u' };
  const accentApos = x => x.replace(/[àèéìíòóùú](?!\p{L})/gu, c => APOS[c] + "'");
  // Lösung a und Eingabe v gleich (nach normAnswer, Apostroph-Ersatz für Akzente erlaubt)
  const sameText = (a, v) => {
    const A = normAnswer(a), V = normAnswer(v);
    return A === V || (V.includes("'") && accentApos(A) === V);
  };
  /* Satzergänzung: Der Schlüssel muss als ganze Wörter in der Antwort stehen („si va“ steckt nicht in „si vanno“,
     „parli“ nicht in „parliamo“). Satzzeichen zählen nicht. */
  // Außerdem: nicht verneint („non mi piace“ ≠ „mi piace“) und keine andere Uhrzeit („alle nove e mezza“ ≠ „alle nove“).
  const PHRASE_CONT = /^ (e (mezz[ao]|un quarto|quindici|dieci|venti|venticinque|trenta|quaranta|quarantacinque|cinquanta|cinque)|meno )/;
  const looseText = x => normAnswer(x).replace(/[.,!?;:…«»"]+/g, ' ').replace(/\s+/g, ' ').trim();
  // start: der vorgegebene Satzanfang; endet er mit „non …“, ist die Verneinung schon gegeben.
  function containsKey(given, key, start) {
    if (/[àèéìíòóùú]/.test(normAnswer(key)) && /'/.test(String(given)) && keyAt(given, accentApos(normAnswer(key)), start)) return true;
    return keyAt(given, key, start);
  }
  /* Build 14 (D14-01): Satzergänzung vollständig prüfen. Ergebnis { ok, key, reject, missing }:
     key = Schlüssel gefunden; reject = erstes verbotenes Wort, das noch dasteht; missing = ein Pflichtteil fehlt.
     Wortgrenzen wie beim Schlüssel, Akzente und Apostroph-Schreibung egal. */
  const bare = x => looseText(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
  function wordIn(given, w) {
    const g = bare(given), k = bare(w);
    if (!k) return false;
    for (let i = g.indexOf(k); i !== -1; i = g.indexOf(k, i + 1)) {
      if (/[\p{L}\p{N}]$/u.test(g.slice(0, i)) || /^[\p{L}\p{N}]/u.test(g.slice(i + k.length))) continue;
      return true;
    }
    return false;
  }
  /* Build 15 (L15-01): Bei Umformungen (Sätze mit require) zählt, was geübt wird, nicht die Schreibweise:
     - Zeitverschiebung in der indirekten Rede gleichwertig: l’indomani / il giorno seguente / il giorno successivo = il giorno dopo,
       il giorno precedente = il giorno prima;
     - Agens im Passiv: „da un giovane ingegnere“ ist auch mit nachgestelltem Adjektiv erfüllt („da un ingegnere giovane“) –
       gleiche Präposition (da/dal/dalla …), das Nomen (letztes Wort) folgt höchstens drei Wörter danach.
     Build 46 (N45-01): Eine Sperre (reject) oder ein Tipp allein macht keine Umformung. „lo“/„la“ vor Vokal zählt nur dort neben l’,
     wo der Satz es selbst sagt: elision „lo“ (l’ho visto = lo ho visto) oder „la“ (l’ho scritta = la ho scritta), nie beides.
     Vorher galten beide überall: „lo ho cercata“ (la chiave), „la una“, „lo albergo“ zählten als richtig. */
  const nachApos = x => String(x ?? '').replace(/(^|[^\p{L}])(l|un|dall|all|dell|nell|sull|quell)(['’‘ʼ´`]) +(?=\p{L})/giu, '$1$2$3'); // „l’ ora“
  const L_VOKAL = /(^|[\s«"(])l['’](?=[aeiouhàèéìíòóù])/gi;
  const mitElision = it => (it.elision ? [...new Set(it.acceptedAnswers.flatMap(a => [a, a.replace(L_VOKAL, '$1' + it.elision + ' ')]))] : it.acceptedAnswers);
  const TIME_EQ = [[/\bl'indomani\b|\bil giorno (seguente|successivo)\b/g, 'il giorno dopo'], [/\bil giorno precedente\b/g, 'il giorno prima']];
  function umfCanon(x) {
    let s = normAnswer(x);
    for (const [re, to] of TIME_EQ) s = s.replace(re, to);
    return s;
  }
  const DA_FORMS = ['da', 'dal', 'dallo', 'dalla', 'dall', 'dai', 'dagli', 'dalle'];
  const toks = x => bare(x).split(/[\s']+/).filter(Boolean);
  function agentIn(given, alt) {
    const a = toks(alt);
    if (a.length < 2 || !DA_FORMS.includes(a[0])) return false;
    const head = a[a.length - 1], g = toks(given);
    for (let i = 0; i < g.length; i++) {
      if (g[i] !== a[0]) continue;
      if (g.slice(i + 1, i + 5).includes(head)) return true;
    }
    return false;
  }
  /* Build 27 (F26-02): „Mehrere Lösungen hinschreiben“ zählt nicht. Wer „in Torino / a Torino“ oder „a o in“ schreibt,
     hat nicht entschieden. Geprüft wird in Wörtern (Akzente, Groß/klein egal): Die gefundene Lösung wird ausgeblendet,
     der Rest an Trennern zerlegt (/ | ; oder bzw. immer; „,“ „o“ „oppure“ „or“ nur zusammen mit einem Gegenkandidaten).
     Ein Teil gilt als Gegenkandidat, wenn er
       – bei / | oder bzw.: irgendein weiteres Wort enthält (dort schreibt niemand einen italienischen Satz weiter);
       – sonst genau die Lösung mit einem anderen Wort ist („in Torino“ ↔ „a Torino“), genau die Lösung eines anderen Satzes
         der Aufgabe oder (Ein-Wort-Lösungen) ein Wort aus den Lösungen der anderen Sätze („a o in“).
     Ein Kontrast mit „non …“ („non abita a Lecce, abita a Torino“) bleibt richtig. Dazu ein Längendeckel: deutlich länger
     als Lösung und Mustersatz UND ein Trenner → nicht automatisch richtig („zu lang – bitte nur eine Lösung“; Build 28). */
  /* Build 28 (R28-03): englisch „or“ wie „o“ – nur mit Gegenkandidat („more or less“, „or so“ bleiben richtig) */
  const SC_STRONG = new Set(['/', '|', ';', 'oder', 'bzw']);
  const SC_WEAK = new Set([',', 'o', 'oppure', 'or']);
  const scToks = x =>
    normAnswer(x)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .normalize('NFC')
      .replace(/\bbzw\./g, ' bzw ')
      .replace(/[/|;,]/g, m => ' ' + m + ' ')
      .replace(/[.!?:…«»"“”„()]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
  const scWords = x => scToks(x).filter(t => !SC_STRONG.has(t) && !SC_WEAK.has(t));
  // Fundstelle der Lösung; wie keyAt nicht direkt nach „non“ („c’è“ steckt nicht in „non c’è“)
  function scFind(T, K) {
    if (!K.length) return -1;
    outer: for (let i = 0; i + K.length <= T.length; i++) {
      for (let j = 0; j < K.length; j++) if (T[i + j] !== K[j]) continue outer;
      if (i > 0 && T[i - 1] === 'non' && K[0] !== 'non') continue;
      return i;
    }
    return -1;
  }
  function scStuffed(it, given, q) {
    const T = scToks(given);
    // genau der Mustersatz (auch mit seinen Varianten „A. / B.“) ist nie „mehrere Lösungen“
    if (it.modelAnswer && scWords(given).join(' ') === scWords(it.modelAnswer).join(' ')) return false;
    const keys = (it.acceptedAnswers || []).map(scToks).filter(k => k.length);
    let at = -1, K = null;
    for (const k of keys.slice().sort((a, b) => b.length - a.length)) if ((at = scFind(T, k)) !== -1) { K = k; break; }
    if (!K) return false;
    const isSep = t => SC_STRONG.has(t) || SC_WEAK.has(t);
    // eigene Lösungen, dazu die Varianten des Mustersatzes („È mio. / È il mio.“ – beide richtig)
    const modelAlts = String(it.modelAnswer || '').split(/\s\/\s|\s\|\s/).map(scToks);
    const own = new Set([...keys, ...modelAlts].map(k => k.filter(t => !isSep(t)).join(' ')).filter(Boolean));
    const others = ((q && q.items) || [])
      .filter(o => o !== it && o.id !== it.id)
      .flatMap(o => o.acceptedAnswers || [])
      .map(scToks)
      .filter(k => k.length && !own.has(k.filter(t => !isSep(t)).join(' ')));
    const keySeps = new Set(keys.flat().filter(t => SC_STRONG.has(t)));
    const pre = T.slice(0, at), post = T.slice(at + K.length);
    const rest = [...pre, ...post];
    if (!rest.some(isSep)) return false; // ohne Trenner keine Aufzählung
    // 1. Die vollständige Lösung eines anderen Satzes steht zusätzlich da (mindestens zwei Wörter).
    const ownText = keys.map(k => k.join(' '));
    for (const o of others) if (o.filter(t => !isSep(t)).length >= 2 && (scFind(pre, o) !== -1 || scFind(post, o) !== -1) && !ownText.some(k => (' ' + k + ' ').includes(' ' + o.join(' ') + ' '))) return true;
    // 2. Teile an den Trennern: Gegenkandidat direkt neben der Lösung?
    const segs = [];
    const cut = (arr, side) => {
      let cur = [], before = side === 'post' ? 'KEY' : null;
      for (const t of arr) {
        if ((SC_STRONG.has(t) && !keySeps.has(t)) || SC_WEAK.has(t)) {
          if (cur.length) segs.push({ w: cur, seps: [before, t], side });
          cur = [];
          before = t;
        } else cur.push(t);
      }
      if (cur.length) segs.push({ w: cur, seps: [before, side === 'pre' ? 'KEY' : null], side });
    };
    cut(pre, 'pre');
    cut(post, 'post');
    const KW = K.filter(t => !isSep(t));
    const otherWords = new Set(others.filter(o => o.length === 1).map(o => o[0]));
    for (const s of segs) {
      const seps = s.seps.filter(x => x && x !== 'KEY');
      if (!seps.length) continue;
      const text = s.w.join(' ');
      if (own.has(text)) continue;
      if (seps.some(x => SC_STRONG.has(x))) return true;
      // Kontrast „non abita a Lecce, abita a Torino“ (Verneinung vor der Lösung, mit Komma) bleibt richtig
      if (s.side === 'pre' && s.w[0] === 'non' && seps.every(x => x === ',')) continue;
      if (s.w.length === KW.length && KW.length >= 2 && s.w.filter((t, n) => t !== KW[n]).length === 1) return true;
      if (others.some(o => o.join(' ') === text)) return true;
      if (KW.length === 1 && s.w.length === 1 && s.w[0] !== KW[0] && otherWords.has(s.w[0])) return true;
    }
    return false;
  }
  /* Build 28 (R28-02): Länge allein lehnt nie ab – ein langer, richtiger Satz („Luca abita a Torino con la sua famiglia
     e il suo cane.“) bleibt richtig. „Zu lang“ nur, wenn zusätzlich ein Trenner (/ | ; oder bzw.) im Rest steht, der nicht
     schon zur Lösung gehört. */
  function scTooLong(it, given) {
    const keyLen = Math.max(0, ...(it.acceptedAnswers || []).map(a => normAnswer(a).length));
    // Satzanfang mit abgeschrieben („She is not afraid of dying because …“) ist erlaubt: nur der Teil nach → – = ?
    const stem = normAnswer(String(it.start || '').split(/[→–=?]/).pop().replace(/\([^)]*\)/g, ' ').replace(/…|\.\.\./g, ' ')).length;
    const cap = Math.max(2 * keyLen + 25, normAnswer(it.modelAnswer || '').length + 25, stem + keyLen + 25);
    if (normAnswer(given).length <= cap) return false;
    const own = new Set([...(it.acceptedAnswers || []), it.modelAnswer || ''].flatMap(scToks).filter(t => SC_STRONG.has(t)));
    return scToks(given).some(t => SC_STRONG.has(t) && !own.has(t));
  }
  function completionCheck(it, given, q) {
    if (it.elision) it = { ...it, acceptedAnswers: mitElision(it) };
    if (it.require || it.elision) given = nachApos(given); // „l’ ho visto“: nur dort, wo l’ nicht selbst geübt wird
    const umf = !!it.require;
    const G = umf ? umfCanon(given) : given;
    const C = umf ? umfCanon : x => x;
    const key = it.acceptedAnswers.some(a => containsKey(G, C(a), it.start));
    const reject = (it.reject || []).find(w => wordIn(G, C(w))) || null;
    // missingPart: der erste fehlende Pflichtteil (für den passenden Tipp, nicht für die Bewertung)
    const missingPart = (it.require || []).find(r => !String(r).split('|').some(alt => wordIn(G, C(alt.trim())) || agentIn(G, alt.trim()))) || null;
    const missing = !!missingPart;
    const tooLong = key && scTooLong(it, given);
    const stuffed = key && !tooLong && scStuffed(it, given, q);
    return { ok: key && !reject && !missing && !tooLong && !stuffed, key, reject, missing, missingPart, tooLong, stuffed };
  }
  function keyAt(given, key, start) {
    const negGiven = /(^|\s)non(\s|$)/.test(looseText(start || ''));
    const g = looseText(given), k = looseText(key);
    if (!k) return false;
    for (let i = g.indexOf(k); i !== -1; i = g.indexOf(k, i + 1)) {
      const before = g.slice(0, i), after = g.slice(i + k.length);
      if (/[\p{L}\p{N}]$/u.test(before) || /^[\p{L}\p{N}]/u.test(after)) continue;
      if (!negGiven && !/^non\b/.test(k) && /(^|\s)non\s$/.test(before)) continue;
      if (PHRASE_CONT.test(after) && !PHRASE_CONT.test(' ' + k)) continue;
      return true;
    }
    return false;
  }
  /* Fehlerkorrektur: Ist der Fehler nur die Groß-/Kleinschreibung („Dicembre“ → „dicembre“), zählt die Schreibung mit;
     sonst wäre der unveränderte Fehler schon richtig. */
  const exactAnswer = x => String(x ?? '').normalize('NFC').replace(/[’‘ʼ´`]/g, "'").trim().replace(/[.!?]+$/g, '').trim().replace(/\s+/g, ' ');
  const fixedError = (g, val) =>
    !!normAnswer(val) &&
    g.acceptedAnswers.some(a =>
      normAnswer(a) === normAnswer(g.wrong) ? exactAnswer(a) === exactAnswer(val) : normAnswer(val) !== normAnswer(g.wrong) && sameText(a, val)
    );
  /* Fast richtig (nur für den Hinweis, zählt weiter als falsch): Akzent fehlt bzw. falsch, oder genau ein Buchstabe
     anders (fehlt, zu viel, vertauscht). Kurze Wörter (unter 4 Zeichen) nur beim Akzent, sonst rät man zu viel.
     Ergebnis: 'accent' | 'typo' | ''. Die Lösung selbst wird dabei nicht verraten. */
  const plainAnswer = x => normAnswer(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
  function oneEditOff(a, b) {
    if (a === b || Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 4) return false;
    let i = 0, j = 0, edits = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++edits > 1) return false;
      if (a.length > b.length) i++;
      else if (a.length < b.length) j++;
      else if (a[i] === b[j + 1] && a[i + 1] === b[j]) { i += 2; j += 2; }
      else { i++; j++; }
    }
    return edits + (a.length - i) + (b.length - j) <= 1;
  }
  function nearMiss(accepted, val) {
    const V = normAnswer(val);
    if (!V) return '';
    const list = [].concat(accepted || []).filter(a => normAnswer(a));
    if (list.some(a => sameText(a, val))) return '';
    if (list.some(a => plainAnswer(a) === plainAnswer(val))) return 'accent';
    if (list.some(a => oneEditOff(normAnswer(a), V) || oneEditOff(plainAnswer(a), plainAnswer(val)))) return 'typo';
    return '';
  }
  /* Build 26 (B24-offen): Lücken, deren Lösungen eine Permutation sind (Ordnen mit Buchstaben A–J: jede Lösung ein einzelner
     Großbuchstabe, die ersten Lösungen alle verschieden) oder die als singleUse markiert sind: jede Antwort darf nur so oft
     zählen, wie sie unter den ersten Lösungen vorkommt (bei Buchstaben: einmal). Weitere Einsätze derselben Antwort zählen als
     falsch – zuerst zählt die erste richtige Stelle. Normale Wortkästen mit mehrfach nutzbaren Wörtern bleiben unverändert. */
  function singleUseGaps(q) {
    if (!q || q.type !== 'gap_fill' || !Array.isArray(q.gaps) || q.gaps.length < 2 || q.singleUse === false || q.reuse === true) return false;
    if (q.singleUse === true) return true;
    const first = q.gaps.map(g => (g.acceptedAnswers || [])[0]);
    return q.gaps.every(g => (g.acceptedAnswers || []).length > 0 && g.acceptedAnswers.every(a => /^\p{Lu}$/u.test(String(a).trim()))) && new Set(first).size === first.length;
  }
  function gapUnits(q, v) {
    const has = k => Object.prototype.hasOwnProperty.call(v, k);
    const single = singleUseGaps(q);
    const quota = new Map();
    if (single) for (const g of q.gaps) { const k = normAnswer(g.acceptedAnswers[0]); quota.set(k, (quota.get(k) || 0) + 1); }
    return q.gaps.map(g => {
      let ok = has(g.id) && g.acceptedAnswers.some(a => sameText(a, v[g.id]));
      if (ok && single) {
        const k = normAnswer(v[g.id]);
        const left = quota.has(k) ? quota.get(k) : 1;
        if (left <= 0) ok = false;
        else quota.set(k, left - 1);
      }
      return [g.id, ok];
    });
  }
  function assessAnswer(q, raw) {
    const norm = normAnswer;
    if (q.type === 'single_choice') return raw === q.correctOptionId;
    if (q.type === 'true_false') return raw === (q.answer ? 'true' : 'false');
    const parts = () => {
      try {
        const v = JSON.parse(raw);
        return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
      } catch {
        return {};
      }
    };
    const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
    if (q.type === 'multiple_choice') {
      const given = String(raw ?? '')
        .split(',')
        .filter(Boolean)
        .sort();
      const want = [...q.correctOptionIds].sort();
      return given.length === want.length && given.every((v, i) => v === want[i]);
    }
    if (q.type === 'matching') {
      const v = parts();
      // Nach Text vergleichen: gleich lautende Karten (zweimal „facciamo“) dürfen die Plätze tauschen
      const textOf = id => {
        const pr = q.pairs.find(z => z.id === id);
        if (pr) return pr.right;
        const m = /^x(\d+)$/.exec(String(id));
        return m && q.distractors ? q.distractors[Number(m[1])] : undefined;
      };
      return q.pairs.every(p => has(v, p.id) && textOf(v[p.id]) !== undefined && norm(textOf(v[p.id])) === norm(p.right));
    }
    if (q.type === 'ordering') {
      const v = parts();
      // Gleich lautende Teile (zweimal „a“) dürfen die Plätze tauschen.
      return q.items.every(it => {
        const n = has(v, it.id) ? Number(v[it.id]) : 0;
        return Number.isInteger(n) && n >= 1 && n <= q.items.length && norm(q.items[n - 1].text) === norm(it.text);
      });
    }
    if (q.type === 'gap_fill' || q.type === 'note_fill') {
      const v = parts();
      return gapUnits(q, v).every(x => x[1]);
    }
    if (q.type === 'true_false_ng') return raw === q.answer;
    if (q.type === 'word_select') {
      const given = String(raw ?? '').split(',').filter(Boolean).sort();
      const want = [...q.correctOptionIds].sort();
      return given.length === want.length && given.every((v, i) => v === want[i]);
    }
    if (q.type === 'gap_choice') {
      const v = parts();
      return q.gaps.every(g => has(v, g.id) && v[g.id] === g.answer);
    }
    if (q.type === 'error_correction') {
      const v = parts();
      return q.errors.every(g => has(v, g.id) && fixedError(g, v[g.id]));
    }
    if (q.type === 'table_fill') {
      const v = parts();
      return q.rows.flat().filter(c => typeof c === 'object').every(g => has(v, g.id) && g.acceptedAnswers.some(a => sameText(a, v[g.id])));
    }
    if (q.type === 'categorize' || q.type === 'speaker_match') {
      const v = parts();
      return q.items.every(it => has(v, it.id) && v[it.id] === it.category);
    }
    // Satzergänzung: richtig, wenn die Ergänzung eine der hinterlegten Lösungen bzw. Schlüsselwörter enthält.
    if (q.type === 'sentence_completion') {
      const v = parts();
      {
        // Satzzeichen zählen beim Ergänzen nicht: „No non sono di Roma“ = „No, non sono di Roma.“
        return q.items.every(it => has(v, it.id) && completionCheck(it, v[it.id], q).ok);
      }
    }
    // Offene Antwort: keine automatische Bewertung; zählt als erledigt, sobald etwas geschrieben ist.
    if (q.type === 'open_answer') return String(raw ?? '').trim().length > 0;
    return q.acceptedAnswers.some(a => sameText(a, raw));
  }
  /* Teilpunkte: je Lücke, Paar, Satz, Zuordnung oder Teil an der richtigen Stelle (Ordnen, seit Build 12) ein Punkt; Auswahl- und Kurzantwortaufgaben zählen als ein Punkt.
     Ergebnis { got, max, units: { id: true|false } }; offene Antworten haben max 0 (keine automatische Bewertung). */
  function scoreAnswer(q, raw) {
    const norm = normAnswer;
    let v = {};
    try {
      const j = JSON.parse(raw);
      if (j && typeof j === 'object' && !Array.isArray(j)) v = j;
    } catch {}
    const has = k => Object.prototype.hasOwnProperty.call(v, k);
    const some = (g, k) => has(k) && g.acceptedAnswers.some(a => sameText(a, v[k]));
    let list = null;
    if (q.type === 'gap_fill' || q.type === 'note_fill') list = gapUnits(q, v);
    else if (q.type === 'gap_choice') list = q.gaps.map(g => [g.id, has(g.id) && v[g.id] === g.answer]);
    else if (q.type === 'error_correction') list = q.errors.map(g => [g.id, has(g.id) && fixedError(g, v[g.id])]);
    else if (q.type === 'table_fill') list = q.rows.flat().filter(c => typeof c === 'object').map(g => [g.id, some(g, g.id)]);
    else if (q.type === 'categorize' || q.type === 'speaker_match') list = q.items.map(it => [it.id, has(it.id) && v[it.id] === it.category]);
    else if (q.type === 'matching') {
      const textOf = id => {
        const pr = q.pairs.find(z => z.id === id);
        if (pr) return pr.right;
        const m = /^x(\d+)$/.exec(String(id));
        return m && q.distractors ? q.distractors[Number(m[1])] : undefined;
      };
      list = q.pairs.map(p => [p.id, has(p.id) && textOf(v[p.id]) !== undefined && norm(textOf(v[p.id])) === norm(p.right)]);
    } else if (q.type === 'sentence_completion') {
      list = q.items.map(it => [it.id, has(it.id) && completionCheck(it, v[it.id], q).ok]);
    } else if (q.type === 'ordering') {
      // Build 12 (S12-03): ein Punkt je Teil an der richtigen Stelle, wie die grüne/rote Markierung nach dem Prüfen.
      // Vorher zählte die ganze Reihenfolge als ein Punkt („0 von 1“ bei nur einem Tausch). Gleich lautende Teile
      // (zweimal „a“) dürfen die Plätze tauschen. Ganz richtig bleibt die Aufgabe nur mit allen Teilen an ihrer Stelle.
      list = q.items.map(it => {
        const n = has(it.id) ? Number(v[it.id]) : 0;
        return [it.id, Number.isInteger(n) && n >= 1 && n <= q.items.length && norm(q.items[n - 1].text) === norm(it.text)];
      });
    }
    if (q.type === 'open_answer') return { got: 0, max: 0, units: {} };
    if (!list) {
      const ok = !!assessAnswer(q, raw);
      return { got: ok ? 1 : 0, max: 1, units: {} };
    }
    return { got: list.filter(x => x[1]).length, max: list.length, units: Object.fromEntries(list) };
  }
  /* Mitschrift nur zeigen, wenn die Rechte am Text eindeutig frei sind (Urheberrecht des Kanals bzw. Verlags):
     transcriptPublic true → zeigen, false → nie; ohne Angabe sind fremde Videos (youtube, film, link) aus. */
  function transcriptVisible(x) {
    if (!x || typeof x.transcript !== 'string' || !x.transcript.trim()) return false;
    if (x.transcriptPublic === true) return true;
    if (x.transcriptPublic === false) return false;
    const t = x.media && x.media.type;
    return !(t === 'youtube' || t === 'film' || t === 'link');
  }
  const api = { validatePackage, transcriptVisible, assessAnswer, scoreAnswer, singleUseGaps, nearMiss, containsKey, completionCheck, phraseHas: containsKey, sameFix: fixedError, normAnswer, sameText, LANGUAGES, QUESTION_TYPES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TheisContent = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
