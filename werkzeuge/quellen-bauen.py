#!/usr/bin/env python3
"""Baut portal/dist/quellen.js aus uebergabe/quellen.json (geprüftes Quellenverzeichnis).
Angezeigt wird nur, was die App wirklich nutzt: Einträge ohne „nutzung“ oder mit status „geplant“ bleiben draußen."""
import json, pathlib
W = pathlib.Path(__file__).resolve().parent.parent
d = json.loads((W / 'uebergabe/quellen.json').read_text())
FOLGE = ['Lehrplan und Rahmen', 'Gedächtnis und Üben', 'Wortschatz lernen', 'Rückmeldung und Fehler', 'Grammatik', 'Hören und Aussprache', 'Motivation und Wohlbefinden', 'Gestaltung und Zugänglichkeit']
aus = []
for g in FOLGE:
    qs = [q for q in d['quellen'] if q['gruppe'] == g and q['nutzung'] and q.get('status') != 'geplant']
    qs.sort(key=lambda q: (q['autoren'].lower(), str(q['jahr'])) if g != FOLGE[0] else ('', ''))
    aus.append({'t': g, 'q': [{'id': q['id'], 'a': q['autoren'], 'j': str(q['jahr']), 't': q['titel'], 'w': q['quelle'], 'u': q['url'], 'b': q['befund'], 'n': q['nutzung'], 's': q['belastbarkeit'], 'p': q['pruefstand']} for q in qs]})
assert not [q['id'] for q in d['quellen'] if q['gruppe'] not in FOLGE]
js = "'use strict';\n/* Quellenverzeichnis (Hilfe → Quellen). Nicht von Hand ändern: uebergabe/quellen.json bearbeiten, dann python3 werkzeuge/quellen-bauen.py */\nwindow.dajeQuellen = " + json.dumps({'stand': d['stand'], 'gruppen': aus}, ensure_ascii=False, indent=1) + ';\n'
(W / 'portal/dist/quellen.js').write_text(js)
print(sum(len(g['q']) for g in aus), 'Quellen')
