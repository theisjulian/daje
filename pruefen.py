#!/usr/bin/env python3
"""Prüft den Quellstand von daje: JS-Syntax, alle Node-Tests, Inhaltsinventar, optional Browser-Test.

Aufruf im Repo-Wurzelverzeichnis:
  python3 pruefen.py            Syntax, Node-Tests (wie `npm test`), Inventar
  python3 pruefen.py --browser  zusätzlich Playwright-Ende-zu-Ende-Tests (portal/tests/e2e.test.cjs,
                                aufgabentypen.e2e.cjs: alle Aufgabentypen, Bedienwege und Pakete,
                                offline.e2e.cjs: Service Worker, Wiederaufruf und Offline-Betrieb,
                                werkzeuge.e2e.cjs: Trainer, Klassenlink, Mappe, Sicherung, Einstellungen,
                                rundgang.e2e.cjs: jede Ansicht auf iPhone-App, iPad, Computer, 320 px, hell/dunkel,
                                a11y.e2e.cjs: Namen, h1, Live-Region, lang="it", Fokus, Fenster, Tippflächen,
                                uebung.e2e.cjs: Übungsseite, Rückmeldung, Merkkasten, Hören, Fortschritt,
                                gestaltung.e2e.cjs: Querformat, Drücken, Titelstufen, Farbwelten, Textgröße, offline,
                                beamer36.e2e.cjs: Lehrkraft am Beamer – Vergleichen, Mappe als Folge, Wortschatz,
                                darstellung37.e2e.cjs: Build 37 – Lücken, Korrekturzeichen, Start, Fortschritt, Schrift,
                                nacharbeit39.e2e.cjs: Build 39 – Trainer im Lehrkraft-Modus, Kontrast und Listen am Beamer,
                                Lehrkraft-Start, Mappe-Fußleiste, Word-Export,
                                nachpruefung40.e2e.cjs: Build 40 – Tastatur/Presenter/Vollbild am Beamer, Sätze ergänzen,
                                Ordnen als Satz, Leiste am iPad, Verlauf, Druck Ordnen,
                                vorbereitung43.e2e.cjs: Build 43 – Suche, Wortschatztest, Teilen, Aufgabenlink mit Stufen,
                                Sitzung am Beamer,
                                lernweg42.e2e.cjs: Build 42 – Wertung im Wortschatz, nächster Schritt, Fehler wiederholen,
                                Rückweg an die alte Stelle, Suche „Lektion 3“,
                                nachpruefung46.e2e.cjs: Build 46 – Lernjahre bei großer Schrift, Aufgabenlink mit Stufen,
                                Tipp je Sperre, Suche „c’è“, Teilen ausgeblendeter Hörübungen, Druckfenster dunkel)
Für den Browser-Test einen vorhandenen Chromium über CHROMIUM_PATH angeben, falls die
Playwright-Version nicht zum installierten Browser passt.
"""
from pathlib import Path
import json, os, subprocess, sys

root = Path(__file__).resolve().parent
src = root / 'portal'

for f in sorted((src / 'dist').glob('*.js')):
    subprocess.run(['node', '--check', str(f)], cwd=src, check=True)

# Dieselben Tests wie `npm test` (Liste aus package.json, damit beide nie auseinanderlaufen).
script = json.loads((src / 'package.json').read_text())['scripts']['test']
for part in script.split('&&'):
    subprocess.run(part.split(), cwd=src, check=True)

subprocess.run(['node', str(root / 'uebergabe/validate-inventory.cjs')], cwd=root, check=True)

if '--browser' in sys.argv:
    env = dict(os.environ)
    fallback = Path('/opt/pw-browsers/chromium')  # vorinstallierter Browser in Claude-Cloud-Sitzungen
    if 'CHROMIUM_PATH' not in env and fallback.exists():
        env['CHROMIUM_PATH'] = str(fallback)
    subprocess.run(['node', 'tests/e2e.test.cjs'], cwd=src, check=True, env=env)
    subprocess.run(['node', 'tests/aufgabentypen.e2e.cjs'], cwd=src, check=True, env=env)
    subprocess.run(['node', 'tests/offline.e2e.cjs'], cwd=src, check=True, env=env)
    subprocess.run(['node', 'tests/werkzeuge.e2e.cjs'], cwd=src, check=True, env=env)
    subprocess.run(['node', 'tests/rundgang.e2e.cjs'], cwd=src, check=True, env=env)
    subprocess.run(['node', 'tests/a11y.e2e.cjs'], cwd=src, check=True, env=env)
    subprocess.run(['node', 'tests/uebung.e2e.cjs'], cwd=src, check=True, env=env)
    subprocess.run(['node', 'tests/gestaltung.e2e.cjs'], cwd=src, check=True, env=env)
    subprocess.run(['node', 'tests/beamer36.e2e.cjs'], cwd=src, check=True, env=env)
    subprocess.run(['node', 'tests/darstellung37.e2e.cjs'], cwd=src, check=True, env=env)
    subprocess.run(['node', 'tests/nacharbeit39.e2e.cjs'], cwd=src, check=True, env=env)
    subprocess.run(['node', 'tests/nachpruefung40.e2e.cjs'], cwd=src, check=True, env=env)
    subprocess.run(['node', 'tests/vorbereitung43.e2e.cjs'], cwd=src, check=True, env=env)
    subprocess.run(['node', 'tests/lernweg42.e2e.cjs'], cwd=src, check=True, env=env)
    subprocess.run(['node', 'tests/nachpruefung46.e2e.cjs'], cwd=src, check=True, env=env)
    subprocess.run(['node', 'tests/lehrplan55.e2e.cjs'], cwd=src, check=True, env=env)
else:
    print('Browser-Test übersprungen (mit  python3 pruefen.py --browser  einschalten; braucht Playwright).')
print('Quellstand, JavaScript-Syntax, Tests und Inhaltsinventar erfolgreich geprüft.')
