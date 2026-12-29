#!/usr/bin/env python3
"""Grammatikübungen aus Textdateien (werkzeuge/grammatik/<buch>/*.txt) in Pakete (kind „grammar“) unter
grundstock/grammar/ umwandeln. Aufruf:  python3 werkzeuge/grammatik.py [datei.txt ...]   Danach: node werkzeuge/bundle_stock.cjs

Legt nur neue Übungen an. Vorhandene immer direkt in grundstock/grammar/<id>.json ändern (einzige Quelle seit Build 59);
Änderungen an den Textdateien wirken auf vorhandene Übungen nicht mehr.

Format (eine Datei je Unità, mehrere Themen):
  #!buch series=Corso_daje volume=1 grade=8 cefr=A1 prefix=ecco1   (prefix nur für IDs; IDs nie ändern, sonst gehen Lernstände verloren)
  @thema <id> | <Unità 1> | <Abschnitt, z. B. 1A> | <Titel> | <Reihenfolge>
  @mehr <id>        weitere Übungen zu einem Thema weiter oben anhängen (IDs der vorhandenen bleiben gleich)
  #regel            danach Merkkasten in der Zielsprache (einfach!) (Absätze, „- “-Listen, „| a | b |“-Tabellen, **fett**) bis zur nächsten #/%-Zeile
  #regel-de         derselbe Merkkasten auf Deutsch (per Knopf „Deutsch“)
  #lehrplan <Text>  Lehrplanbezug (z. B. „Jgst. 8 · Präsens regelmäßiger Verben“), für Lehrkräfte sichtbar
  #einstieg         danach „- “-Zeilen (Impulse zum Einstieg, für Lehrkräfte und Lernende)
  %übung <leicht|mittel|schwer> | <Titel>
  ?<typ> [wortkasten] | <Aufgabenstellung in der Zielsprache> || <dieselbe Anweisung auf Deutsch>
                    „\\n“ in der Zeile = neue Zeile. Build 47 (D47-01): Die deutsche Anweisung steht auf dem Blatt allein.
                    Was man zum Lösen braucht (Ausgangssatz, Situation, Wörter, Felder), gehört deshalb auch in sie –
                    unverändert in der Zielsprache, am besten als eigene Zeile: „Was bedeutet der Satz?\\n«…»“
  … Zeilen je Typ …
  ! Erklärung in der Zielsprache || dieselbe Erklärung auf Deutsch (erscheint nach der Korrektur)

Nur innerhalb einer %übung (Build 12, Sprachmittlung / Leseverstehen mit echtem Text):
  #text <Titel>     danach der Lesetext (Absätze durch Leerzeilen) bis zur nächsten ?-, #- oder %-Zeile → reading
  #text-de <Titel>  dasselbe für einen deutschen Ausgangstext (Sprachmittlung DE→IT) → reading.language „de“
  #quelle <URL> | <Urheber> | <Titel> | <Website> | <Datum> | <Zitierzeile mit Lizenz und „gekürzt“>
                    → sources[] kind „external“, rights „cleared“ (nur für eindeutig offene Lizenzen verwenden!)
  #pruefstand unchecked   → reviewStatus „unchecked“ (Lernende sehen den Hinweis „noch nicht geprüft“)
  #niveau gA|eA|beide     → catalog.niveau (Build 16, F16-19); „eA“ hängt „ · eA“ an den Lehrplanbezug (Chip „nur eA“)
  #verschieben <thema-id> | <band> | <klasse> | <cefr> | <lehrplan>
                    → Übung gehört fachlich in ein anderes Thema/Lernjahr (Build 16, F16-02: Sprachmittlung IT → DE aus
                      dem Abitur-Training nach Kl. 11). Die ID bleibt (Lernstände!), nur Thema, Band, Klasse und Niveau wechseln.
  #kern aus         → grammar.kern = false: Übung steht nie im Kern des Themas, nur unter „Mehr Übung“ (Build 16)
  #lehrplan-übung <Text>  → eigener Lehrplanbezug nur für diese Übung (Build 22, N22-15), statt des #lehrplan des Themas

Typen:
  auswahl    Satz mit {richtig*|falsch|falsch}; mehrere Lücken je Zeile möglich             → gap_choice
  luecke     Satz mit [Lösung/Variante]; „+ wort, wort“ = Zusatzwörter im Wortkasten       → gap_fill
  mc         erste Zeile Frage (optional), dann „* richtig“ und „- falsch“                  → single_choice
  zuordnen   links = rechts; „+ ablenker“                                                   → matching
  sortieren  „Kategorien: a=Label; b=Label“, dann „Text > a“                                → categorize
  ordnen     Elemente in richtiger Reihenfolge, eine Zeile je Element                       → ordering
  fehler     Satz mit [falsch=>richtig/Variante]                                            → error_correction
  ergaenzen  Satzanfang | Lösung/Variante (optional: | Musterlösung)                        → sentence_completion
             Build 14 (D14-01), optional dahinter: „| nicht: domani, ieri“ (Wörter dürfen nicht mehr stehen),
             „| muss: il giorno dopo/l’indomani, da“ (Teile müssen stehen, „/“ = Varianten), „| tipp: domani → il giorno dopo“
             Build 46: Ein „tipp:“ gilt für die „nicht:“ davor; mehrere Paare „| nicht: … | tipp: … | nicht: … | tipp: …“ sind möglich,
             „| elision: lo“ (oder la) = l’ in der Lösung darf auch ausgeschrieben sein (l’ho visto = lo ho visto)
  tabelle    „Spalten: a | b | c“, dann Zeilen „x | [y] | [z/z2]“                           → table_fill
  frei       Musterlösung (mehrere Zeilen), optional „Zeilen: 4“                            → open_answer
             „?frei de | …“: Antwort und Musterlösung auf Deutsch (Sprachmittlung IT→DE) → answerLanguage „de“
  vf         Aussage in der Anweisung; eine Zeile „vero“ oder „falso“                       → true_false
  In jeder Aufgabe: „>> wörtliches Zitat“ = Belegstelle aus dem Lesetext (→ evidence; wird gegen den Text geprüft)
"""
import json, re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'grundstock' / 'grammar'
ANNO = {'1': 'Primo anno', '2': 'Secondo anno', '3': 'Terzo anno', '4': 'Quarto anno', '5': 'Quinto anno', '6': 'Sesto anno'}
LIVELLO = {'leicht': 'facile', 'mittel': 'medio', 'schwer': 'difficile'}
LEVEL_MIN = {'leicht': 1.0, 'mittel': 1.3, 'schwer': 1.6}


def slug(s):
    s = s.lower()
    for a, b in (('à', 'a'), ('è', 'e'), ('é', 'e'), ('ì', 'i'), ('ò', 'o'), ('ù', 'u'), ('’', ''), ("'", '')):
        s = s.replace(a, b)
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def alts(s):
    # Build 25: „\/“ = Schrägstrich in einer Lösung (z. B. „214,4 euro\/abitante“), sonst trennt „/“ die Varianten
    return [a.strip().replace('\\/', '/') for a in re.split(r'(?<!\\)/', s) if a.strip()]


class Q:
    def __init__(self, typ, flags, prompt):
        prompt, _, help_ = prompt.partition('||')
        prompt, help_ = (t.strip().replace('\\n', '\n') for t in (prompt, help_))  # Build 47: „\n“ = neue Zeile
        self.typ, self.flags, self.prompt, self.help, self.lines, self.expl = typ, flags, prompt, help_, [], ''
        self.evidence = ''


def build_question(q, qid):
    t, L = q.typ, [l for l in q.lines if l.strip()]
    z = {'id': qid, 'prompt': q.prompt}
    if q.evidence:
        z['evidence'] = q.evidence
    if q.help:
        z['promptHelp'] = q.help
    if q.expl:
        it, _, de = q.expl.partition('||')
        z['explanation'] = it.strip()
        if de.strip():
            z['explanationHelp'] = de.strip()
    if t == 'auswahl':
        gaps, n = [], 0
        def rep(m):
            nonlocal n
            n += 1
            opts = [o.strip() for o in m.group(1).split('|')]
            ans = [o[:-1].strip() for o in opts if o.endswith('*')]
            if len(ans) != 1:
                raise ValueError(f'{qid}: genau eine Option mit * markieren: {m.group(0)}')
            gaps.append({'id': f'g{n}', 'options': [o.rstrip('*').strip() for o in opts], 'answer': ans[0]})
            return f'[[g{n}]]'
        text = '\n'.join(re.sub(r'\{([^{}]+)\}', rep, l) for l in L)
        z.update(type='gap_choice', text=text, gaps=gaps)
    elif t in ('luecke', 'fehler'):
        gaps, n, extra = [], 0, []
        body = []
        for l in L:
            if l.startswith('+ '):
                extra += [w.strip() for w in l[2:].split(',') if w.strip()]
                continue
            body.append(l)
        def rep(m):
            nonlocal n
            n += 1
            if t == 'fehler':
                wrong, right = m.group(1).split('=>')
                gaps.append({'id': f'g{n}', 'wrong': wrong.strip(), 'acceptedAnswers': alts(right)})
            else:
                gaps.append({'id': f'g{n}', 'acceptedAnswers': alts(m.group(1))})
            return f'[[g{n}]]'
        text = '\n'.join(re.sub(r'\[([^\[\]]+)\]', rep, l) for l in body)
        if t == 'fehler':
            z.update(type='error_correction', text=text, errors=gaps)
        else:
            z.update(type='gap_fill', text=text, gaps=gaps)
            if 'wortkasten' in q.flags:
                z['wordBank'] = True
                if extra:
                    z['extraWords'] = extra
    elif t == 'mc':
        opts, k = [], 0
        for l in L:
            if l[:2] in ('* ', '- '):
                k += 1
                opts.append(({'id': f'o{k}', 'text': l[2:].strip()}, l[0] == '*'))
            else:
                z['prompt'] = (z['prompt'] + '\n' + l).strip() if z['prompt'] else l
        right = [o['id'] for o, c in opts if c]
        if len(right) != 1:
            raise ValueError(f'{qid}: genau eine richtige Antwort (*)')
        z.update(type='single_choice', options=[o for o, _ in opts], correctOptionId=right[0])
    elif t == 'zuordnen':
        pairs, dis = [], []
        for i, l in enumerate(L):
            if l.startswith('+ '):
                dis.append(l[2:].strip())
                continue
            a, b = l.split(' = ', 1)
            pairs.append({'id': f'p{len(pairs) + 1}', 'left': a.strip(), 'right': b.strip()})
        z.update(type='matching', pairs=pairs)
        if dis:
            z['distractors'] = dis
    elif t == 'sortieren':
        head = L[0]
        assert head.lower().startswith('kategorien:'), qid + ': erste Zeile „Kategorien: …“'
        cats = []
        for c in head.split(':', 1)[1].split(';'):
            cid, lab = c.split('=', 1)
            cats.append({'id': cid.strip(), 'label': lab.strip()})
        items = []
        for i, l in enumerate(L[1:]):
            txt, cat = l.rsplit('>', 1)
            items.append({'id': f'i{i + 1}', 'text': txt.strip(), 'category': cat.strip()})
        z.update(type='categorize', categories=cats, items=items)
    elif t == 'ordnen':
        z.update(type='ordering', items=[{'id': f'i{i + 1}', 'text': l.strip()} for i, l in enumerate(L)])
    elif t == 'ergaenzen':
        items = []
        for i, l in enumerate(L):
            parts = [p.strip() for p in l.split(' | ')]
            it = {'id': f's{i + 1}', 'start': parts[0], 'acceptedAnswers': alts(parts[1])}
            gruppe, tipps = [], {}  # Build 46 (N45-02): ein „tipp:“ gehört zu den „nicht:“ direkt davor
            for extra in parts[2:]:
                # Build 14 (D14-01): „nicht: domani, ieri“ → reject · „muss: il giorno dopo/l’indomani“ → require · „tipp: …“ → hint
                if extra.startswith('nicht:'):
                    if tipps and gruppe and gruppe[0] in tipps:
                        gruppe = []
                    neu = [w.strip() for w in extra[6:].split(',') if w.strip()]
                    gruppe = gruppe + neu
                    it['reject'] = it.get('reject', []) + neu
                elif extra.startswith('muss:'):
                    it['require'] = ['|'.join(alts(w)) for w in extra[5:].split(',') if w.strip()]
                elif extra.startswith('tipp:'):
                    it['hint'] = extra[5:].strip()
                    tipps.update({w: it['hint'] for w in gruppe})
                elif extra.startswith('elision:'):
                    # Build 46 (N45-01): l’ in der Lösung steht für „lo“ oder „la“ (l’ho visto = lo ho visto)
                    it['elision'] = extra[8:].strip()
                    assert it['elision'] in ('lo', 'la'), f'{qid}: elision: lo oder la'
                elif 'modelAnswer' not in it:
                    it['modelAnswer'] = extra
                else:
                    raise ValueError(f'{qid}: unbekannter Zusatz in ergaenzen: {extra}')
            eigene = {w: t for w, t in tipps.items() if t != it['hint']}
            if eigene:
                it['rejectHints'] = eigene
            items.append(it)
        z.update(type='sentence_completion', items=items)
    elif t == 'tabelle':
        head = L[0]
        assert head.lower().startswith('spalten:'), qid + ': erste Zeile „Spalten: …“'
        cols = [c.strip() for c in head.split(':', 1)[1].split('|')]
        rows, n = [], 0
        for l in L[1:]:
            cells = []
            for c in [c.strip() for c in l.strip().strip('|').split('|')]:
                m = re.fullmatch(r'\[(.+)\]', c)
                if m:
                    n += 1
                    cells.append({'id': f'c{n}', 'acceptedAnswers': alts(m.group(1))})
                else:
                    cells.append(c)
            assert len(cells) == len(cols), f'{qid}: Zeile hat {len(cells)} statt {len(cols)} Zellen: {l}'
            rows.append(cells)
        z.update(type='table_fill', columns=cols, rows=rows)
    elif t == 'frei':
        lines = 4
        model = []
        for l in L:
            m = re.match(r'Zeilen:\s*(\d+)', l)
            if m:
                lines = int(m.group(1))
            else:
                model.append(l)
        z.update(type='open_answer', modelAnswer='\n'.join(model), lines=lines)
        if 'de' in q.flags:
            z['answerLanguage'] = 'de'
    elif t == 'vf':
        val = [l.strip().lower() for l in L]
        if val not in (['vero'], ['falso']):
            raise ValueError(f'{qid}: vf braucht genau eine Zeile „vero“ oder „falso“')
        z.update(type='true_false', answer=val[0] == 'vero')
    else:
        raise ValueError(f'{qid}: unbekannter Typ {t}')
    return z


def parse(path):
    book = {'series': 'Corso daje', 'volume': '1', 'grade': 8, 'cefr': 'A1', 'prefix': 'ecco1'}
    topics, cur, ex, q, mode = [], None, None, None, None
    for raw in path.read_text(encoding='utf-8').splitlines():
        line = raw.rstrip()
        if line.startswith('#!buch'):
            for kv in line.split()[1:]:
                k, v = kv.split('=', 1)
                book[k] = int(v) if k == 'grade' else v.replace('_', ' ')
            continue
        if line.startswith('##'):
            continue
        if line.startswith('@thema'):
            tid, unit, sect, title, order = [x.strip() for x in line[6:].split('|')]
            cur = {'id': tid, 'unit': unit, 'section': sect, 'title': title, 'order': int(order), 'rule': [], 'ruleDe': [], 'warmup': [], 'ex': [], 'lehrplan': ''}
            topics.append(cur)
            mode, ex, q = None, None, None
            continue
        if line.startswith('@mehr'):
            tid = line[5:].strip()
            cur = next((t for t in topics if t['id'] == tid), None)
            if cur is None:
                raise ValueError(f'{path.name}: @mehr {tid}: Thema nicht gefunden')
            mode, ex, q = None, None, None
            continue
        if ex is not None and mode in ('ex', 'text') and line.startswith('#lehrplan-übung'):
            ex['lehrplan'] = line[15:].strip()
            mode = 'ex'
            continue
        if line.startswith('#lehrplan'):
            cur['lehrplan'] = line[9:].strip()
            mode = None
            continue
        if line.startswith('#regel-de'):
            mode = 'ruleDe'
            continue
        if line.startswith('#regel'):
            mode = 'rule'
            continue
        if line.startswith('#einstieg'):
            mode = 'warm'
            continue
        if ex is not None and mode in ('ex', 'text') and line.startswith('#text'):
            de = line.startswith('#text-de')
            ex['reading'] = {'title': line[8 if de else 5:].strip(), 'lines': [], **({'language': 'de'} if de else {})}
            mode = 'text'
            continue
        if ex is not None and mode in ('ex', 'text') and line.startswith('#quelle'):
            url, autor, titel, site, datum, zitat = [x.strip() for x in line[7:].split('|')]
            if not url.startswith('https://'):
                raise ValueError(f'{path.name}: #quelle braucht eine https-URL')
            ex['sources'].append({'kind': 'external', 'citation': zitat, 'url': url, 'rights': 'cleared',
                                  'meta': {'url': url, 'author': autor, 'title': titel, 'site': site, 'date': datum}})
            mode = 'ex'
            continue
        if ex is not None and mode in ('ex', 'text') and line.startswith('#niveau'):
            ex['niveau'] = line[7:].strip()
            if ex['niveau'] not in ('gA', 'eA', 'beide'):
                raise ValueError(f'{path.name}: #niveau gA|eA|beide')
            mode = 'ex'
            continue
        if ex is not None and mode in ('ex', 'text') and line.startswith('#verschieben'):
            topic, band, grade, cefr, lp = [x.strip() for x in line[12:].split('|')]
            ex['move'] = {'topic': topic, 'volume': band, 'grade': int(grade), 'cefr': cefr, 'lehrplan': lp}
        if ex is not None and mode in ('ex', 'text') and line.strip() == '#kern aus':
            ex['kern'] = False
            mode = 'ex'
            continue
        if ex is not None and mode in ('ex', 'text') and line.startswith('#pruefstand'):
            ex['review'] = line[11:].strip()
            mode = 'ex'
            continue
        if mode == 'text' and not line.startswith(('?', '%', '@')):
            ex['reading']['lines'].append(line)
            continue
        if line.startswith('%übung'):
            lvl, title = [x.strip() for x in line[6:].split('|', 1)]
            ex = {'level': lvl, 'title': title, 'q': [], 'sources': []}
            cur['ex'].append(ex)
            mode, q = 'ex', None
            continue
        if line.startswith('?'):
            head, prompt = line[1:].split('|', 1)
            parts = head.split()
            q = Q(parts[0], parts[1:], prompt.strip())
            ex['q'].append(q)
            mode = 'ex'
            continue
        if mode == 'rule':
            cur['rule'].append(line)
        elif mode == 'ruleDe':
            cur['ruleDe'].append(line)
        elif mode == 'warm':
            if line.startswith('- '):
                cur['warmup'].append(line[2:].strip())
        elif mode == 'ex' and q is not None:
            if line.startswith('! '):
                q.expl = (q.expl + ' ' + line[2:].strip()).strip()
            elif line.startswith('>> '):
                q.evidence = line[3:].strip()
            elif line.strip():
                q.lines.append(line.strip())
    return book, topics


def packages(book, topics):
    vol = book['volume']
    for t in topics:
        rule = '\n'.join(t['rule']).strip()
        rule_de = '\n'.join(t['ruleDe']).strip()
        counter = {}
        for e in t['ex']:
            counter[e['level']] = counter.get(e['level'], 0) + 1
            n = counter[e['level']]
            pid = f"g-{book['prefix']}-{t['id']}-{e['level'][0]}{n}"
            qs = [build_question(q, f'q{i + 1}') for i, q in enumerate(e['q'])]
            size = sum(len(q.get('gaps', q.get('errors', q.get('pairs', q.get('items', q.get('options', [1])))))) for q in qs)
            minutes = max(3, min(25, round(size * LEVEL_MIN[e['level']] * 0.6 + 2)))
            unit_label = t['unit'] + (' · ' + t['section'] if t['section'] else '')
            p = {
                'format': 'theis-learning-package', 'schemaVersion': '1.2', 'kind': 'grammar', 'id': pid,
                'title': e['title'], 'language': 'it', 'level': book['cefr'],
                'description': f"{t['title']} · {e['title']} · livello {LIVELLO[e['level']]}.",
                'topics': [t['title'], 'Grammatik'],
                'sources': [{'kind': 'own', 'citation': f"Eigene Übung (daje), {ANNO[vol]}, {unit_label}.", 'rights': 'own'}],
                'estimatedMinutes': minutes,
                'catalog': {'origin': 'textbook', 'textbook': {'series': book['series'], 'volume': vol, 'unit': t['unit'], **({'section': t['section']} if t['section'] else {})},
                            'grade': book['grade'], 'foreignLanguageNo': 3, 'cefr': book['cefr'], 'tags': ['grammatik'],
                            **({'curriculum': 'LehrplanPLUS Gymnasium Bayern, Italienisch (3. Fremdsprache), ' + t['lehrplan']} if t['lehrplan'] else {})},
                'grammar': {'topic': f"{book['prefix']}-{t['id']}", 'topicTitle': t['title'], 'difficulty': e['level'], 'origin': 'own', 'order': t['order'] * 10 + n, **({'rule': rule} if rule else {}), **({'ruleHelp': rule_de} if rule_de else {})},
                'questions': qs,
            }
            if e['sources']:
                # Echter Fremdtext: Aufgabe/Musterlösung sind eigene, der Text stammt aus der genannten Quelle.
                eigen = {'sprachmittlung': 'Aufgabe, Situation und Musterlösung', 'scrittura': 'Aufgaben, Musterlösungen und Checklisten', 'kolloquium': 'Aufgaben, Gliederungshilfe und Checkliste'}.get(t['id'], 'Fragen, Lösungen und Erklärungen')
                p['sources'] = [{'kind': 'own', 'citation': f"{eigen}: eigene (daje), {ANNO[vol]}. Text: siehe nächste Quelle.", 'rights': 'own'}] + e['sources']
                p['catalog']['tags'] = ['grammatik', slug(t['id'])]
            if e.get('reading'):
                text = re.sub(r'\n{3,}', '\n\n', '\n'.join(e['reading']['lines']).strip())
                p['reading'] = {**({'title': e['reading']['title']} if e['reading']['title'] else {}), 'text': text,
                                **({'language': e['reading']['language']} if e['reading'].get('language') else {}),
                                # Build 13: Lesetext ohne #quelle = selbst geschrieben → sichtbar „Übungstext (eigener Text)“
                                **({} if e['sources'] else {'origin': 'own'})}
                # Belegstellen (>>) müssen wörtlich im Lesetext stehen
                flat = ' '.join(text.split())
                for q in p['questions']:
                    if q.get('evidence') and ' '.join(q['evidence'].split()) not in flat:
                        raise ValueError(f"{pid}/{q['id']}: Belegstelle steht nicht wörtlich im Text: {q['evidence'][:60]}")
            if e.get('lehrplan'):
                p['catalog']['curriculum'] = 'LehrplanPLUS Gymnasium Bayern, Italienisch (3. Fremdsprache), ' + e['lehrplan']
            if e.get('review'):
                p['reviewStatus'] = e['review']
            if e.get('niveau'):
                p['catalog']['niveau'] = e['niveau']
                if e['niveau'] == 'eA' and p['catalog'].get('curriculum') and not re.search(r'\beA\b', p['catalog']['curriculum']):
                    p['catalog']['curriculum'] += ' · nur eA'
            if e.get('move'):
                mv = e['move']
                p['grammar']['topic'] = mv['topic']
                # Merkkasten des Zielthemas gilt (der eigene beschreibt die andere Richtung); hinter die dortigen Übungen
                p['grammar'].pop('rule', None); p['grammar'].pop('ruleHelp', None)
                p['grammar']['order'] += 8
                p['level'] = p['catalog']['cefr'] = mv['cefr']
                p['catalog']['grade'] = mv['grade']
                p['catalog']['textbook']['volume'] = mv['volume']
                p['catalog']['curriculum'] = 'LehrplanPLUS Gymnasium Bayern, Italienisch (3. Fremdsprache), ' + mv['lehrplan']
                p['sources'][0]['citation'] = p['sources'][0]['citation'].replace(ANNO[vol], ANNO[mv['volume']])
            if e.get('kern') is False:
                p['grammar']['kern'] = False
            if t['warmup']:
                p['teacherNotes'] = {'warmup': t['warmup']}
            yield pid, p


if __name__ == '__main__':
    # Seit Build 59 sind die Pakete unter grundstock/grammar/ die einzige Quelle: Die Durchsicht aller Übungen steht nur dort.
    # Dieses Werkzeug legt deshalb nur Übungen an, die es noch nicht gibt; vorhandene ändert oder löscht es nie.
    files = [pathlib.Path(a) for a in sys.argv[1:]] or sorted((ROOT / 'werkzeuge' / 'grammatik').glob('*/*.txt'))
    OUT.mkdir(parents=True, exist_ok=True)
    neu, da, topics_n = 0, 0, 0
    for f in files:
        book, topics = parse(f)
        topics_n += len(topics)
        for pid, p in packages(book, topics):
            ziel = OUT / f'{pid}.json'
            if ziel.exists():
                da += 1
                continue
            ziel.write_text(json.dumps(p, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
            neu += 1
            print('neu', ziel.name)
    print(f'{neu} neue Grammatikübungen zu {topics_n} Themen angelegt, {da} vorhandene unverändert')
