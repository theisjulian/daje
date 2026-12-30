#!/usr/bin/env python3
"""Fachliche Zweitprüfung in einem eigenen Chat: Pakete schreiben, Ergebnis wieder einlesen.

  python3 werkzeuge/pruefpakete.py schreiben ZIELORDNER
      legt 00-ANLEITUNG.md und Paket-01.md … an (alle Übungen mit reviewStatus „unchecked“)
  python3 werkzeuge/pruefpakete.py einlesen ERGEBNIS.json …            nur prüfen und anzeigen (ändert nichts)
  python3 werkzeuge/pruefpakete.py einlesen ERGEBNIS.json … --uebernehmen
      schreibt Korrekturen und setzt geprüfte Übungen auf „checked“

Sicherheit: Eine Korrektur gilt nur, wenn „alt“ genau so in der Übung steht. Passt eine Stelle nicht, bleibt die ganze
Übung unverändert und ungeprüft. Danach wie immer: bundle_stock.cjs, qualitaet.py, npm test, pruefen.py.
Die Pakete gehören nicht ins Repository (jederzeit neu erzeugbar).
"""
import collections, glob, json, os, re, sys

W = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GROESSE = 95_000  # Zeichen je Paket: gut in einem Zug zu lesen
WEG = {'format', 'schemaVersion', 'kind', 'id', 'language', 'estimatedMinutes', 'reviewStatus', 'reviewedBy', 'lang'}
WEG_TIEF = {'order', 'origin', 'foreignLanguageNo', 'textbook', 'tags', 'rights', 'cefr', 'lines', 'image', 'images'}


def uebungen():
    out = []
    for f in sorted(glob.glob(os.path.join(W, 'grundstock', 'grammar', '*.json'))):
        d = json.load(open(f, encoding='utf-8'))
        if d.get('reviewStatus') == 'unchecked':
            out.append((f, d))
    return out


def zeilen(x, pfad=''):
    """Jeder Text eine Zeile: PFAD: Wert. Die Pfade kehren in den Korrekturen wieder."""
    if isinstance(x, dict):
        for k, v in x.items():
            if (not pfad and k in WEG) or k in WEG_TIEF:
                continue
            yield from zeilen(v, f'{pfad}.{k}' if pfad else k)
    elif isinstance(x, list):
        for i, v in enumerate(x):
            yield from zeilen(v, f'{pfad}[{i}]')
    elif x not in (None, ''):
        yield f'{pfad}: ' + (json.dumps(x, ensure_ascii=False) if not isinstance(x, str) or '\n' in x or x != x.strip() else x)


ANLEITUNG = '''# Fachliche Prüfung der Italienisch-Übungen von daje

Du prüfst {n} Übungen einer Lern-App für Italienisch als 3. Fremdsprache am bayerischen Gymnasium (Klasse 8 bis 13).
Sie liegen in {p} Dateien, `Paket-01.md` bis `Paket-{p:02d}.md`. Es gibt keinen weiteren Zusammenhang, den du kennen musst.

## Deine Rolle
Du liest wie zwei Personen zugleich: eine Lektorin mit Muttersprache Italienisch, die jeden unnatürlichen Satz hört, und
eine erfahrene Lehrkraft für Italienisch, die weiß, was in welcher Klasse dran ist.

## So gehst du vor
1. Nimm **ein Paket nach dem anderen**, höchstens drei bis vier je Chat. Danach einen neuen Chat mit dieser Anleitung und den nächsten Paketen beginnen, sonst lässt die Sorgfalt nach.
   In jedem Paket: Löse jede Aufgabe zuerst **selbst**, ohne auf die Lösung zu schauen, und vergleiche dann.
2. Prüfe jede Übung auf diese Punkte:
   - **Richtig:** Stimmt die angegebene Lösung? Ist bei Auswahlaufgaben wirklich nur **eine** Antwort richtig?
   - **Vollständig:** Fehlt eine ebenso richtige Antwort in `acceptedAnswers`, `answer` oder bei den Lücken?
   - **Sprache:** Ist jeder italienische Satz fehlerfrei und würde man ihn so sagen? Rechtschreibung, Akzente (è/é, perché), Apostrophe, Artikel, Präpositionen, Zeiten, Kongruenz.
   - **Niveau:** Passt der Satz zu Klasse und Niveau, das oben an der Übung steht?
   - **Erklärung:** Ist die Regel richtig und nicht zu stark verallgemeinert? Stimmen `explanation` (Italienisch) und `explanationHelp` (Deutsch) überein?
   - **Deutsch:** Ist der deutsche Hinweis fehlerfrei, kurz und für Jugendliche verständlich?
   - **Fakten:** Stimmen Jahreszahlen, Orte, Personen, Institutionen? Schlage nach, wenn du kannst.
   - **Sinn:** Übt die Aufgabe wirklich das Thema? Lässt sie sich ohne fehlende Angaben lösen?
3. Ändere **nur, was wirklich falsch, missverständlich oder unnatürlich ist**. Keine Geschmacksfragen, kein Umschreiben. Rund um richtige Sätze lässt du alles stehen.
4. Bist du nicht sicher, schreibe `"urteil": "unsicher"` und sage kurz, warum. Rate nicht.

## Das änderst du nicht
- **Zitate und Originaltexte** (alles unter `reading…`): nicht ändern. Findest du dort einen Fehler, gib der Übung das Urteil `unsicher` und schreibe ihn in `grund`.
- Absichtliche Fehler in Aufgaben vom Typ `error_correction` und falsche Antworten, die zur Auswahl stehen. Sie müssen aber eindeutig falsch sein.
- Zeichen mit Bedeutung: `[[g1]]` ist eine Lücke, `_____` auch, `**fett**` und `_kursiv_` sind Auszeichnung, `|` trennt Tabellenspalten.
- Kennungen wie `q1`, `a`, `gap-1` und Feldnamen.

## So ist ein Paket aufgebaut
Jede Übung beginnt mit `## Kennung`. Danach steht jeder Text in einer Zeile: `Pfad: Text`. Steht der Text in Anführungszeichen, ist er als JSON
geschrieben (`\\n` = neue Zeile). Merkkästen (`grammar.rule`, `grammar.ruleHelp`) stehen je Paket nur bei der ersten Übung des Themas; bei den anderen steht „Merkkasten wie bei …“.

## Das gibst du zurück
Für **jedes Paket eine Datei** `Ergebnis-01.json`, `Ergebnis-02.json` … mit genau diesem Aufbau. **Jede** Übung des Pakets kommt darin vor, auch jede fehlerfreie.

```json
{{
  "paket": 1,
  "uebungen": [
    {{"id": "g-beispiel-1", "urteil": "ok"}},
    {{"id": "g-beispiel-2", "urteil": "korrigiert", "aenderungen": [
      {{"pfad": "questions[2].options[1].text", "alt": "Vado in Roma.", "neu": "Vado a Roma.", "grund": "Städte mit a"}}
    ]}},
    {{"id": "g-beispiel-3", "urteil": "unsicher", "grund": "Zwei Antworten scheinen möglich: q4, a und c"}}
  ]
}}
```

- `pfad` genau so, wie er in der Zeile steht.
- `alt` ist der **ganze** bisherige Text dieser Zeile, zeichengenau. Bei langen Texten darfst du stattdessen den kleinsten Ausschnitt nehmen, der im Text **genau einmal** vorkommt.
- Eine zusätzliche richtige Antwort: `{{"pfad": "questions[0].acceptedAnswers", "ergaenzen": "la mia casa", "grund": "…"}}`
- Urteile: `ok`, `korrigiert`, `unsicher`, `streichen` (nur wenn die Übung nicht zu retten ist, mit Grund).
- Gültiges JSON, sonst nichts in der Datei. Keine Übung auslassen, keine erfinden.

## Zum Schluss
Zähle nach: Kommt jede Kennung aus der Liste am Anfang des Pakets genau einmal vor? (Alle Pakete zusammen: {n} Übungen.) Schreibe danach einen kurzen Überblick: wie viele fehlerfrei, wie viele korrigiert,
wie viele unsicher, und die fünf wichtigsten Funde.

## Nicht dabei
Hörübungen: Ihre Lösungen lassen sich nur mit dem echten Ton prüfen. Das macht die Lehrkraft in der App.

## Pakete
{liste}
'''


def schreiben(ziel):
    os.makedirs(ziel, exist_ok=True)
    for f in glob.glob(os.path.join(ziel, 'Paket-*.md')):
        os.remove(f)
    alle = uebungen()
    alle.sort(key=lambda e: ((e[1].get('catalog') or {}).get('grade') or 99, e[1]['grammar'].get('topicTitle', ''), e[1]['grammar'].get('order') or 0, e[1]['id']))
    pakete, akt, lang, regel = [], [], 0, {}
    for f, d in alle:
        kopf = f"## {d['id']}\nKlasse {(d.get('catalog') or {}).get('grade', '–')} · Niveau {d.get('level', '–')} · Thema: {d['grammar'].get('topicTitle', '–')} · Stufe: {d['grammar'].get('difficulty', '–')}\n"
        def text(regel):
            x = json.loads(json.dumps(d))
            r = (x['grammar'].get('rule', ''), x['grammar'].get('ruleHelp', ''))
            wie = ''
            if any(r):
                if r in regel:
                    x['grammar'].pop('rule', None), x['grammar'].pop('ruleHelp', None)
                    wie = f"(Merkkasten wie bei {regel[r]})\n"
                else:
                    regel[r] = d['id']
            for k in ('topic', 'topicTitle', 'difficulty'):
                x['grammar'].pop(k, None)
            (x.get('catalog') or {}).pop('grade', None)
            x.pop('level', None), x.pop('topics', None), x.pop('description', None)
            x['sources'] = [{'citation': q['citation']} for q in x.get('sources') or [] if q.get('kind') != 'own' and q.get('citation')]
            return kopf + wie + '\n'.join(zeilen(x)) + '\n'
        t = text(regel)
        if akt and lang + len(t) > GROESSE:
            pakete.append(akt)
            akt, lang, regel = [], 0, {}
            t = text(regel)
        akt.append((d, t))
        lang += len(t)
    if akt:
        pakete.append(akt)
    liste = []
    for i, p in enumerate(pakete, 1):
        kl = sorted({(d.get('catalog') or {}).get('grade') or 0 for d, _ in p})
        name = f'Paket-{i:02d}.md'
        wo = 'Klasse ' + (str(kl[0]) if len(kl) == 1 else f'{kl[0]}–{kl[-1]}')
        liste.append(f'- `{name}`: {len(p)} Übungen, {wo}')
        with open(os.path.join(ziel, name), 'w', encoding='utf-8') as h:
            h.write(f'# Paket {i} von {len(pakete)} · {len(p)} Übungen · {wo}\n\nAuftrag und Rückgabeformat: `00-ANLEITUNG.md`. Ergebnis als `Ergebnis-{i:02d}.json`.\nKennungen in diesem Paket: ' + ', '.join(d['id'] for d, _ in p) + '\n\n' + '\n'.join(t for _, t in p))
    with open(os.path.join(ziel, '00-ANLEITUNG.md'), 'w', encoding='utf-8') as h:
        h.write(ANLEITUNG.format(n=len(alle), p=len(pakete), liste='\n'.join(liste)))
    print(f'{len(alle)} Übungen in {len(pakete)} Paketen → {ziel}')


def finde(d, pfad):
    """Pfad „questions[2].options[1].text“ → (Behälter, Schlüssel)"""
    teile = re.findall(r'([^.\[\]]+)|\[(\d+)\]', pfad)
    schritte = [int(b) if b else a for a, b in teile]
    x = d
    for s in schritte[:-1]:
        x = x[s]
    return x, schritte[-1]


def aendern(d, a):
    pfad = a.get('pfad', '')
    if not pfad or pfad.split('.')[0].split('[')[0] in WEG | {'reading', 'sources', 'catalog'}:
        raise ValueError(f'„{pfad}“ darf nicht geändert werden')
    x, k = finde(d, pfad)
    if 'ergaenzen' in a:
        if not isinstance(x[k], list) or not all(isinstance(v, str) for v in x[k]):
            raise ValueError(f'„{pfad}“ ist keine Antwortliste')
        if a['ergaenzen'] not in x[k]:
            x[k].append(a['ergaenzen'])
        return
    alt, neu, ist = a.get('alt'), a.get('neu'), x[k]
    if type(ist) is not str or not isinstance(alt, str) or not alt or not isinstance(neu, str) or not neu.strip():
        raise ValueError(f'„{pfad}“: alt oder neu fehlt oder ist kein Text')
    if ist == alt:
        x[k] = neu
    elif ist.count(alt) == 1:
        x[k] = ist.replace(alt, neu)
    else:
        raise ValueError(f'„{pfad}“: „{alt[:60]}“ steht dort {ist.count(alt)}-mal')


def einlesen(dateien, tun):
    offen = {d['id']: (f, d) for f, d in uebungen()}
    gesehen, zahl, meldung = set(), collections.Counter(), []
    for datei in dateien:
        for u in json.load(open(datei, encoding='utf-8'))['uebungen']:
            i, urteil = u.get('id'), u.get('urteil')
            if i in gesehen or i not in offen:
                meldung.append(f'{i}: ' + ('doppelt' if i in gesehen else 'unbekannt oder schon geprüft'))
                continue
            gesehen.add(i)
            f, d = offen[i]
            if urteil not in ('ok', 'korrigiert') or (urteil == 'korrigiert') != bool(u.get('aenderungen')):
                zahl[urteil if urteil in ('unsicher', 'streichen') else 'ungültig'] += 1
                meldung.append(f"{i}: {urteil} – {u.get('grund', 'ohne Grund')}")
                continue
            neu = json.loads(json.dumps(d))
            try:
                for a in u.get('aenderungen') or []:
                    aendern(neu, a)
            except (ValueError, KeyError, IndexError, TypeError) as e:
                zahl['passt nicht'] += 1
                meldung.append(f'{i}: nicht übernommen – {e}')
                continue
            zahl[urteil] += 1
            for a in u.get('aenderungen') or []:
                meldung.append(f"{i} {a['pfad']}: {a.get('alt', '+')!r} → {a.get('neu', a.get('ergaenzen'))!r} ({a.get('grund', '')})")
            if tun:
                neu['reviewStatus'] = 'checked'
                roh = open(f, encoding='utf-8').read()
                einzug = 1 if '\n "' in roh else 2
                with open(f, 'w', encoding='utf-8') as h:
                    h.write(json.dumps(neu, ensure_ascii=False, indent=einzug) + ('\n' if roh.endswith('\n') else ''))
    print('\n'.join(meldung))
    fehlt = sorted(set(offen) - gesehen)
    print('\n' + ' · '.join(f'{k}: {v}' for k, v in zahl.items()) + f' · ohne Ergebnis: {len(fehlt)}')
    if not tun:
        print('Nichts geändert. Mit --uebernehmen schreiben.')


if __name__ == '__main__':
    a = sys.argv[1:]
    if len(a) == 2 and a[0] == 'schreiben':
        schreiben(a[1])
    elif len(a) >= 2 and a[0] == 'einlesen':
        einlesen([x for x in a[1:] if not x.startswith('--')], '--uebernehmen' in a)
    else:
        sys.exit(__doc__)
