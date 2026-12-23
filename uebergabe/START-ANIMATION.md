# Startanimation „Was heißt daje?“ (Stand 22.12.2026)

Dateien: `portal/dist/intro.js` und `portal/dist/intro.css`. Eingebunden in `portal/dist/index.html`: das Stylesheet nach `app.css`, das Skript **synchron als erstes Element in `<body>`** (nicht `defer`), damit der erste Frame vor der App-Oberfläche steht und nichts aufblitzt. Das Skript ist klein und legt nur eine Ebene über die Seite; alle App-Skripte laden dahinter unverändert weiter. Der Service Worker precacht beide Dateien automatisch (er liest die Verweise aus `index.html`).

## Inhalt (nur das, keine weiteren Behauptungen)

- Wortmarke **daje**, Lautschrift **[ˈdaːje]**
- „Römisch für *dai!*“ – **Los! · Auf geht’s! · Komm schon!** (Anfeuerungsruf in Rom; romanesco für italienisch *dai!*)
- Hintergrund für Nachfragen, nicht in der Animation: *dai* ist eigentlich die Befehlsform von *dare* („geben“).
- Screenreader hören einmal: „daje, gesprochen [ˈdaːje]: römisch für „dai!“ – Los! Auf geht’s! Komm schon!“ (Live-Region); alles Sichtbare ist `aria-hidden`.

## Zeitleiste im Web (ms ab Start, Gesamtdauer ≈ 2,7 s)

| Zeit | Ereignis |
| --- | --- |
| 0–560 | Icon-Kachel blendet ein und wächst auf (cubic-bezier(.2,.8,.2,1)), weicher Schatten darunter, farbiges Leuchten dahinter |
| 80–380 | Stamm des „d“ zeichnet sich von oben nach unten (zuerst, damit es nie wie ein „c“ aussieht) |
| 200–660 | Bogen des „d“ zeichnet sich gegen den Uhrzeigersinn |
| 540–1180 | Goldener Punkt fällt mit Schwerkraft, staucht beim Aufprall (≈ 780, kurzer Lichtblitz) und federt gedämpft aus |
| 880–1500 | Der ganze Stapel hebt sich aus der Bildmitte nach oben |
| 940–1805 | „d a j e“ steigt Buchstabe für Buchstabe auf |
| 1160–1720 | Haarlinien ziehen sich auseinander, Lautschrift erscheint |
| 1300–2160 | „Römisch für dai!“, dann „Los!“, „Auf geht’s!“ (betont, Verlauf), „Komm schon!“ nacheinander |
| 2150–2710 | Abgang: Das Icon fliegt an den Platz des echten Icons in der App (Willkommensseite: Bühnen-Icon; sonst das kleine daje-Zeichen in der Kopfzeile) und wird dort zu ihm. Grund und Schrift blenden gleichzeitig über. Ohne sichtbares Ziel wächst das Icon sanft und verblasst. |

Hintergrund: drei große, langsam treibende Lichtflächen in den Icon-Farben (#2a1d6a, #7b2b8e, #ea5a6c, #ffb46a); das warme Licht unten rechts wird während der Animation kräftiger. Hell- und Dunkelfassung folgen der Wahl in „Darstellung“ (`ecco-look-v1`, nur gelesen), sonst dem Gerät.

Überspringen: jederzeit per Tippen/Klick oder Taste (300 ms Ausblenden). Tab überspringt und lässt den Fokus normal weiterwandern; danach steht der Fokus am Seitenanfang („Zum Inhalt“). Am Ende wird das Ereignis `daje:intro-ende` auf `document` ausgelöst.

Weniger Bewegung (`prefers-reduced-motion`): nur ruhiges Einblenden des fertigen Bildes (240 ms), Standbild, Ausblenden; kein Zeichnen, Springen, Treiben oder Fliegen.

## Wann sie kommt

- Beim ersten Start und nach einer neuen Fassung (`VERSION` in `intro.js` erhöhen). Nicht nach Pausen (bis Build 8: nach mehr als 7 Tagen ohne Besuch), nicht bei jedem Laden oder Seitenwechsel.
- Schlüssel `daje-intro-v1` = `{ v: Fassung, t: letzte Vorführung, l: letzter Besuch }` (Millisekunden). Andere Schlüssel werden nie geschrieben.
- Nie bei `?k=`, `?aufgabe=`, `?klasse=`, `?embed=`, `?druck`/`?print`, einem Aufgaben-Hash (`#aufgaben=…`), beim Drucken, in Tests (`window.DAJE_E2E` oder automatisierter Browser, `navigator.webdriver`) und nie ohne nutzbaren localStorage.
- Vorschau: `?intro=1` erzwingt die Web-Fassung, `?intro=native` die App-Fassung, `?intro=0` unterdrückt sie.

## Native App (Capacitor, iPhone und iPad)

Ziel: Der native Splash geht ohne sichtbaren Schnitt in die Web-Animation über.

1. **Nativer Splash** (`@capacitor/splash-screen`): Vollfläche im Icon-Verlauf (160°, #2a1d6a → #7b2b8e 52 % → #ea5a6c, dazu warmes Leuchten #ffb46a unten rechts) mit dem Icon genau in der Bildmitte. Auf iOS als Storyboard bzw. Splash-Bild in allen Größen (iPhone hoch, iPad hoch und quer). Icon-Kantenlänge wie in der Web-Fassung: `clamp(104px, 27vmin, 208px)` in Punkt, also z. B. 105 pt auf iPhone 13, 207 pt auf iPad.
2. **Konfiguration** in `capacitor.config`: `SplashScreen: { launchAutoHide: false, backgroundColor: '#2a1d6a' }`. Den Splash nicht selbst ausblenden: `intro.js` ruft `Capacitor.Plugins.SplashScreen.hide({ fadeOutDuration: 0 })` genau in dem Frame auf, in dem die Web-Animation beginnt.
3. **Erkennung**: `intro.js` erkennt die App an `window.Capacitor.isNativePlatform()` und spielt die App-Fassung: Die Web-Ebene beginnt mit demselben Bild (Verlaufsfläche `.intro-splash`, Icon mit fertigem „d“ in der Mitte). Die Verlaufsfläche zieht sich in 560 ms zurück, sodass nur das Icon auf dem hellen bzw. dunklen Grund bleibt; der Punkt macht einen kleinen Federhüpfer, dann hebt sich der Stapel und Schrift, Lautschrift und Bedeutung erscheinen wie im Web. Abgang ab 1980 ms, Gesamtdauer ≈ 2,5 s.
4. **Fallback**: Lädt die App sehr langsam, startet die Animation spätestens nach 1,8 s; bis dahin bleibt der native Splash stehen. Bei `prefers-reduced-motion` (iOS: „Bewegung reduzieren“) blendet nur die Verlaufsfläche ruhig aus.
5. **Haltung bei neuen App-Versionen**: In der App-Store-Fassung bei jedem Update mit spürbaren Neuerungen `VERSION` erhöhen; sonst sehen Nutzer die Animation nur beim ersten Start.

Prüfen: `cd portal/dist && python3 -m http.server 8931`, dann `http://localhost:8931/?intro=1` bzw. `?intro=native` öffnen (Safari-Entwicklermodus mit iPhone-/iPad-Simulator oder Chrome-Geräteemulation).
