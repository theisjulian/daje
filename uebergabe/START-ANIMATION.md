# Startanimation „Was heißt daje?“ (Stand 22.12.2026)

Dateien: `portal/dist/intro.js` und `portal/dist/intro.css`. Eingebunden in `portal/dist/index.html`: das Stylesheet nach `app.css`, das Skript **synchron als erstes Element in `<body>`** (nicht `defer`), damit der erste Frame vor der App-Oberfläche steht und nichts aufblitzt. Das Skript ist klein und legt nur eine Ebene über die Seite; alle App-Skripte laden dahinter unverändert weiter. Der Service Worker precacht beide Dateien automatisch (er liest die Verweise aus `index.html`).

## Inhalt (nur das, keine weiteren Behauptungen)

- Wortmarke **daje**, Lautschrift **[ˈdaːje]**
- „Römisch für *dai!*“ – **Los! · Auf geht’s! · Komm schon!** (Anfeuerungsruf in Rom; romanesco für italienisch *dai!*)
- Hintergrund für Nachfragen, nicht in der Animation: *dai* ist eigentlich die Befehlsform von *dare* („geben“).
- Screenreader hören einmal: „daje, gesprochen [ˈdaːje]: römisch für „dai!“ – Los! Auf geht’s! Komm schon!“ (Live-Region); alles Sichtbare ist `aria-hidden`.

## Zeitleiste (ms ab Start, Gesamtdauer ≈ 2,5–2,7 s; genaue Werte in `intro.css`)

| Zeit | Ereignis |
| --- | --- |
| 0 | Web: leerer Abendhimmel, das „d“ zeichnet sich. App: gleiches Bild wie der native Startbildschirm, das Icon steht schon |
| ab ≈ 200 | Rom steigt auf (Kolosseum, Pinien, Peterskuppel; selbst gezeichnetes SVG `.intro-rom`), die goldene Sonne sinkt, der Himmel wird Abend (`.intro-abend`) |
| ab ≈ 400–800 | Der goldene Punkt springt, der Stapel hebt sich, „daje“ erscheint weiß (Zeilenhöhe 1,12: das „j“ ist ganz zu sehen) |
| ab ≈ 700–1300 | Lautschrift in Gold, „Römisch für dai!“, dann „Los!“, „Auf geht’s!“, „Komm schon!“; ab ≈ 1,3 s steht alles still zum Lesen |
| 2060 (App) / 2200 (Web) | Abgang in 520 ms: Das Icon fliegt an den Platz des daje-Zeichens in der Kopfzeile, das Übrige blendet aus |

Kurzer Auftakt (`is-kurz`): nur Himmel, Icon und Flug in die Kopfzeile, ohne Text, ≈ 1,1 s. Hell und dunkel zeigen denselben Abendhimmel. Schatten im Icon sind breitere Linien statt SVG-Filter, weil Safari Filter unscharf zeichnet.

Überspringen: jederzeit per Tippen/Klick oder Taste (300 ms Ausblenden). Tab überspringt und lässt den Fokus normal weiterwandern; danach steht der Fokus am Seitenanfang („Zum Inhalt“). Am Ende wird das Ereignis `daje:intro-ende` auf `document` ausgelöst.

Weniger Bewegung (`prefers-reduced-motion`): nur ruhiges Einblenden des fertigen Bildes (240 ms), Standbild, Ausblenden; kein Zeichnen, Springen, Treiben oder Fliegen.

## Wann sie kommt

- Überall: beim ersten Start und nach einer neuen Fassung (`VERSION` in `intro.js` erhöhen).
- App und Home-Bildschirm-App zusätzlich: beim ersten Öffnen jedes Tages ganz, bei weiteren Starten am selben Tag als kurzer Auftakt. Begründung: Bis Build 78 kam sie nur einmal je Fassung und war praktisch nie zu sehen; täglich ≈ 2,5 s, sonst ≈ 1 s hält die Wartezeit klein.
- Nie beim Neuladen in derselben Sitzung (sessionStorage) und nicht beim Zurückholen aus dem Hintergrund; im Browser nicht bei jedem Besuch.
- Schlüssel `daje-intro-v1` = `{ v: Fassung, t: letzte Vorführung, l: letzter Besuch }` (Millisekunden). Andere Schlüssel werden nie geschrieben.
- Nie bei `?k=`, `?aufgabe=`, `?klasse=`, `?embed=`, `?druck`/`?print`, einem Aufgaben-Hash (`#aufgaben=…`), beim Drucken, in Tests (`window.DAJE_E2E` oder automatisierter Browser, `navigator.webdriver`) und nie ohne nutzbaren localStorage.
- Vorschau: `?intro=1` erzwingt die Web-Fassung, `?intro=native` die App-Fassung, `?intro=kurz` den kurzen Auftakt, `?intro=0` unterdrückt sie.

## Native App (Capacitor, iPhone und iPad)

Ziel: Der native Splash geht ohne sichtbaren Schnitt in die Web-Animation über.

1. **Nativer Splash** (`@capacitor/splash-screen`): Vollfläche im Icon-Verlauf (160°, #2a1d6a → #7b2b8e 52 % → #ea5a6c, dazu warmes Leuchten #ffb46a unten rechts) mit dem Icon genau in der Bildmitte. Auf iOS als Storyboard bzw. Splash-Bild in allen Größen (iPhone hoch, iPad hoch und quer). Icon-Kantenlänge wie in der Web-Fassung: `clamp(104px, 27vmin, 208px)` in Punkt, also z. B. 105 pt auf iPhone 13, 207 pt auf iPad.
2. **Konfiguration** in `capacitor.config`: `SplashScreen: { launchAutoHide: false, backgroundColor: '#2a1d6a' }`. Den Splash nicht selbst ausblenden: `intro.js` ruft `Capacitor.Plugins.SplashScreen.hide({ fadeOutDuration: 0 })` genau in dem Frame auf, in dem die Web-Animation beginnt.
3. **Erkennung**: `intro.js` erkennt die App an `window.Capacitor.isNativePlatform()` und spielt die App-Fassung: Die Web-Ebene beginnt mit demselben Bild (Verlaufsfläche `.intro-splash`, Icon mit fertigem „d“ in der Mitte). Der Verlauf geht in den Abendhimmel über, der Punkt macht einen kleinen Federhüpfer, dann läuft alles wie in der Zeitleiste.
4. **Fallback**: Lädt die App sehr langsam, startet die Animation spätestens nach 1,8 s; bis dahin bleibt der native Splash stehen. Bei `prefers-reduced-motion` (iOS: „Bewegung reduzieren“) blendet nur die Verlaufsfläche ruhig aus.
5. **Haltung bei neuen App-Versionen**: In der App-Store-Fassung bei jedem Update mit spürbaren Neuerungen `VERSION` erhöhen; im Browser sehen Nutzer sie sonst nur beim ersten Start.

Prüfen: `cd portal/dist && python3 -m http.server 8931`, dann `http://localhost:8931/?intro=1` bzw. `?intro=native` öffnen (Safari-Entwicklermodus mit iPhone-/iPad-Simulator oder Chrome-Geräteemulation).
