#!/usr/bin/env python3
"""Redundanz- und Verräterprüfung für Grammatikpakete.

Aufruf: python3 werkzeuge/pruef_redundanz.py [pakete.json …]   (ohne Angabe: grundstock/grammar/*.json)

1. Verräter: Die Lösung einer Aufgabe steht sichtbar in einer ANDEREN Aufgabe desselben Pakets
   (Anweisung, Text, Satzanfang, Optionen, Wortbank). Lückentexte mit Wortbank zählen nicht (Bank zeigt Lösungen ohnehin).
2. Doppelungen: derselbe Übungssatz (ab 18 Zeichen) in mehreren Paketen desselben Themas (z. B. einfach/mittel/schwer).
Beides sind Hinweise, keine Fehler: gleicher Text für eine andere Fertigkeit kann gewollt sein. Jeden Fund ansehen.
"""
import json, glob, re, sys, collections


def norm(s):
    return re.sub(r"\s+", " ", re.sub(r"\[\[\w+\]\]", "__", s.lower().replace("’", "'"))).strip(" .!?,;:")


def visible(q):
    out = [q.get('prompt', ''), re.sub(r"\[\[\w+\]\]", " ", q.get('text', ''))]
    for it in q.get('items', []) or []:
        out += [it.get('start', ''), it.get('text', ''), it.get('label', '')] if isinstance(it, dict) else [str(it)]
    for o in q.get('options', []) or []:
        out.append(o.get('text', '') if isinstance(o, dict) else str(o))
    for p in q.get('pairs', []) or []:
        out += [p.get('left', ''), p.get('right', '')]
    for g in q.get('gaps', []) or []:
        out += g.get('options', []) or []
    if isinstance(q.get('wordBank'), list):
        out += q['wordBank']
    if q.get('wordBank') is True:
        out += [g.get('answer', '') for g in q.get('gaps', [])]
    return norm(" | ".join(x for x in out if isinstance(x, str)))


def answers(q):
    a = []
    for g in q.get('gaps', []) or []:
        if q['type'] == 'gap_fill' and q.get('wordBank'):
            continue
        if 'answer' in g:
            a.append(g['answer'])
        a += (g.get('acceptedAnswers') or [])[:1]
    for it in q.get('items', []) or []:
        if isinstance(it, dict) and it.get('acceptedAnswers'):
            a.append(it['acceptedAnswers'][0])
    for r in q.get('rows', []) or []:
        for c in r:
            if isinstance(c, dict) and c.get('acceptedAnswers'):
                a.append(c['acceptedAnswers'][0])
    for e in q.get('errors', []) or []:
        if e.get('correct') or e.get('answer'):
            a.append(e.get('correct') or e.get('answer'))
    return [x for x in a if isinstance(x, str)]


def sentences(q):
    out = (q.get('text') or '').split('\n')
    for it in q.get('items', []) or []:
        if isinstance(it, dict):
            out.append(it.get('start', '') or it.get('text', ''))
    if q['type'] == 'single_choice':
        out.append(q.get('prompt', ''))
    return [norm(x) for x in out if len(norm(x)) >= 18]


def main():
    files = sys.argv[1:] or sorted(glob.glob('grundstock/grammar/*.json'))
    tell, dup = [], []
    bytopic = collections.defaultdict(lambda: collections.defaultdict(set))
    for f in files:
        d = json.load(open(f, encoding='utf-8'))
        qs = d['questions']
        vis = {q['id']: visible(q) for q in qs}
        for q in qs:
            for a in answers(q):
                n = norm(a)
                if len(n) < 4 or (' ' not in n and len(n) < 6):
                    continue
                for q2 in qs:
                    if q2 is not q and re.search(r"(?<![\w'])" + re.escape(n) + r"(?![\w'])", vis[q2['id']]):
                        tell.append(f"{d['id']}: {q['id']} Lösung „{a}“ sichtbar in {q2['id']} ({q2['type']})")
                        break
        t = (d.get('grammar') or {}).get('topic') or d['id']
        for q in qs:
            for s in sentences(q):
                bytopic[t][s].add(d['id'])
    for t, m in bytopic.items():
        for s, ids in m.items():
            if len(ids) > 1:
                dup.append(f"{t}: „{s[:80]}“ in {', '.join(sorted(ids))}")
    print(f"Verräter-Hinweise ({len(tell)}):")
    print("\n".join("  " + x for x in tell) or "  keine")
    print(f"\nGleiche Sätze in mehreren Paketen eines Themas ({len(dup)}):")
    print("\n".join("  " + x for x in dup) or "  keine")
    print(f"\n{len(files)} Pakete geprüft, {len(tell) + len(dup)} Hinweise (keine harten Fehler).")


if __name__ == '__main__':
    main()
