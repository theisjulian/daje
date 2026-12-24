#!/usr/bin/env python3
"""Build 21 (F16-17): deutsche („…“) und gerade ("…") Anführungszeichen in italienischen Feldern finden.

Prüft die Grammatik-Pakete der Klassen 11–13 in grundstock/grammar (Build 22: auch Kl. 11). Italienisch sind alle
Textfelder außer den deutschen Hilfen (…Help), Quellenangaben (citation, meta, url), Lehrplantext (curriculum),
Lehrerhinweisen (teacherNotes), deutschen Lesetexten (reading.language = "de", Sprachmittlung) und Aufgaben mit
deutscher Antwort (answerLanguage = "de", Sprachmittlung IT → DE: Aufgabe, Checkliste und Muster sind deutsch).
Im Italienischen gelten «…» – auch um einen deutschen Satz, der in einer italienischen Aufgabe zitiert wird.

Aufruf:  python3 werkzeuge/anfuehrungszeichen.py          → Kl. 11–13, Liste der Fundstellen, Exit-Code 1 bei Treffern
         python3 werkzeuge/anfuehrungszeichen.py 12 13     → nur bestimmte Klassenstufen prüfen
Die Korrektur erfolgt in der Quelle (werkzeuge/grammatik/anno4|anno5|anno6/*.txt bzw. im Paket-JSON bei b1b2-Paketen).
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
DEUTSCH = re.compile(r'(Help|^citation|^curriculum|^teacherNotes|^meta|^url|^description|^sources)$')
# “…” allein ist im Italienischen die zweite Ebene (innerhalb von «…») und bleibt erlaubt
ZEICHEN = re.compile(r'[„"]')


def fundstellen(paket):
    def walk(o, pfad, deutsch):
        if isinstance(o, dict):
            de = deutsch or o.get('language') == 'de' or o.get('answerLanguage') == 'de'
            for k, v in o.items():
                yield from walk(v, pfad + [k], de or bool(DEUTSCH.search(k)))
        elif isinstance(o, list):
            for i, v in enumerate(o):
                yield from walk(v, pfad + [str(i)], deutsch)
        elif isinstance(o, str) and not deutsch:
            m = ZEICHEN.search(o)
            if m:
                yield '.'.join(pfad), o[max(0, m.start() - 30):m.start() + 30]
    yield from walk(paket, [], False)


def main(klassen):
    treffer = 0
    for f in sorted((ROOT / 'grundstock' / 'grammar').glob('*.json')):
        p = json.loads(f.read_text(encoding='utf-8'))
        if p.get('catalog', {}).get('grade') not in klassen:
            continue
        for pfad, stelle in fundstellen(p):
            treffer += 1
            print(f'{p["id"]}: {pfad}: …{stelle}…')
    print(f'{treffer} Fundstelle(n) in Kl. {", ".join(map(str, sorted(klassen)))}')
    return 1 if treffer else 0


if __name__ == '__main__':
    sys.exit(main({int(a) for a in sys.argv[1:]} or {11, 12, 13}))
