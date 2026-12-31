# daje als iPhone- und iPad-App (Stand 22.12.2026)

App Store Connect: „daje – Italienisch lernen“, Bundle-ID `de.theisapps.daje`, SKU `daje-ios`, Team `5NSD3PHHGV`,
Hauptsprache Deutsch, iPhone und iPad. Gebaut mit **Capacitor 8** (8.7.1, Swift Package Manager statt CocoaPods),
gebaut und hochgeladen von **GitHub Actions** (`.github/workflows/ios.yml`, macOS-26-Runner, Xcode 26).

Warum Capacitor 8 und nicht 9: Capacitor 9 ist erst seit 30.11.2026 draußen, verlangt Node 24 und hat noch kaum
Praxis. 8 ist seit einem Jahr stabil, läuft mit Node 22 (wie der Rest des Repos) und Xcode 26. Wechsel auf 9 später:
alle `@capacitor/*` in `ios-app/package.json` gemeinsam anheben, `npx cap sync ios`, Build prüfen.

## Aufbau

```
portal/dist/            Web-App (unverändert die Quelle, auch für die App)
ios-app/
  package.json          Capacitor und Plugins, exakt gepinnt, mit package-lock.json
  capacitor.config.json appId, Startbildschirm (launchAutoHide: false), Statusleiste
  scripts/web-kopieren.cjs  portal/dist → ios-app/www (ohne CNAME, robots.txt, sw.js, yt.html, versionen.json),
                            setzt native.css/native.js in index.html der Kopie
  scripts/icons.cjs     App-Icon und Startbildschirm-Bilder (Playwright aus portal/node_modules)
  web/native.js         alles, was nur in der App gilt (siehe „Native Funktionen“)
  web/native.css        Feinschliff nur in der App
  ExportOptions.plist   app-store-connect, destination upload, automatische Signatur
  ios/                  Xcode-Projekt (versioniert); public/, capacitor.config.json, config.xml im Projekt
                        erzeugt `npx cap sync ios` (in .gitignore)
```

Die App lädt die **ganze Web-App aus dem App-Paket** (`capacitor://localhost`), nicht aus dem Netz. Netz braucht sie
nur für Konto/Klassensitzungen (Supabase), YouTube-Videos, Audiodateien fremder Anbieter und externe Links.

Änderungen an `portal/dist` für die App (im Web ohne Wirkung):
- `qr.js`: `dajeLinkBase()` – geteilte Links, QR-Codes, Klassenlinks, Arbeitsblatt-Links und E-Mail-Links
  (Registrierung bestätigen, Passwort zurücksetzen) zeigen in der App auf `https://daje.theisapps.de/` statt auf
  `capacitor://localhost`. Im Browser ist das genau die bisherige Adresse. Genutzt in app.js, aufgabe.js, cils.js,
  hoerblatt.js, konto.js, portal.js, studio.js, views.js, worksheet.js.
- `yt.html` (neu, nur Web-Server): YouTube-Hülle für die App, siehe unten. `sw.js` speichert sie nie als Startseite.
- `portal.js`: YouTube-Einbettung in der App über `yt.html`.
- `window.dajeHaptik?.(…)` in app.js, portal.js, verbs.js, zahlen.js; `window.dajeAppSettingsHTML` in einstellungen.js.
  Beides belegt nur native.js; im Web passiert nichts.

## Native Funktionen (für die App-Review-Notizen, Richtlinie 4.2)

1. **Voll offline**: alle Übungen, Grammatik, Wortschatz, Verben, Zahlen, Schriften und Bilder im App-Paket.
2. **Tägliche Erinnerung** (lokale Mitteilung, `@capacitor/local-notifications`): Einstellungen → Üben → Erinnerung
   „täglich“ mit Uhrzeit (iOS-Zeitrad). Die Erlaubnis fragt iOS erst beim Einschalten. Text: „Daje! 10 Wörter für heute.“
   (Zahl = eigenes Tagesziel). Keine Server-Pushs. Nur in der App sichtbar.
   Ab Build 8: keine täglich wiederholte Mitteilung mehr, sondern einzelne Mitteilungen für die nächsten 14 Tage
   (IDs 7310–7323, `schedule.on` mit Jahr/Monat/Tag/Uhrzeit; die alte ID 7301 wird immer gelöscht). Ist das Tagesziel
   heute schon erreicht, entfällt die heutige (Ereignis `daje:tagesziel` aus `features.js addActivity` → `planRemind`).
   Neu geplant beim Start, beim Zurückkehren in die App (`visibilitychange`) und beim Erreichen des Ziels. Wer die App
   14 Tage nicht öffnet, bekommt danach keine Erinnerung mehr (bewusst: kein Drängeln). **Nur auf dem Gerät prüfbar.**
3. **Haptik** (`@capacitor/haptics`): leichtes Erfolgs- bzw. Hinweis-Feedback nach dem Korrigieren (Vokabeln, Hör- und
   Grammatikübungen, Verben, Zahlen), ein leichter Tipp beim Umdrehen einer Karteikarte, Auswahl-Rückmeldung
   (`selectionChanged`) beim Wechsel von Tab, Segment oder Chip (Build 9, shell.js). Folgt der iOS-Einstellung
   „Systemhaptik“, nicht mehr „Bewegung reduzieren“ (HIG Playing Haptics). **Auf dem Gerät prüfen.**
4. **Teilen-Menü** statt Downloads: PDF-Arbeitsblätter, Word-Arbeitsblätter, Sicherungsdatei des Lernstands,
   Übungsdateien → Teilen-Menü („In Dateien sichern“, AirDrop, Mail, Drucken). Neben jedem „Link kopieren“
   (Klassenlink, QR-Dialog, Übungslink) ein Knopf „Teilen …“.
5. **Drucken** über den iOS-Druckdialog (eigenes kleines Plugin `DajeDruck`, `ios/App/App/DajeDruck.swift`), mit der
   Druckansicht der Web-App; dort auch „Als PDF sichern“.
6. **Sprachausgabe** über die iOS-Stimmen (Web Speech in WKWebView nutzt dieselben Stimmen wie AVSpeechSynthesizer;
   `speech.js` wählt „Premium“/„Erweitert“, wenn installiert). Ein TTS-Plugin brächte keine besseren Stimmen (Siri-Stimmen
   sind für keine App freigegeben). Tipp für Nutzer: Einstellungen → Bedienungshilfen → Gesprochene Inhalte → Stimmen →
   Italienisch → z. B. „Alice (Premium)“ laden. Wiedergabe auch bei stummgeschaltetem Gerät (Audio-Kategorie Playback).
7. **Natives Gefühl**: nativer Startbildschirm, der nahtlos in die Startanimation übergeht; Statusleiste passt sich
   Hell/Dunkel an; kein Zoomen und kein Nachschwingen der ganzen Seite; kein Tipp-Schleier, keine Textauswahl und kein
   Link-Kontextmenü auf Bedienelementen; sichere Bereiche (Notch, Home-Indikator); fremde Links öffnen seit Build 10
   (R10-09) in Safari außerhalb der App (`window.open` → Capacitors `createWebViewWith` → `UIApplication.shared.open`);
   iPad in allen Ausrichtungen mit Split View und Slide Over; iPhone im Hochformat; Wischen vom linken
   Rand = Zurück (`allowsBackForwardNavigationGestures` in `DajeDruck.swift`); Inhalt beginnt unter der Statusleiste,
   beim Scrollen liegt ein Glasstreifen darüber (Block „Geräte“ am Ende von `app.css`, nur `html.native-app`).
   Eigene Dateien, die die Web-App in einem neuen Fenster öffnet (Lizenztexte `vendor/…`, CILS-Aufträge
   `imports/cils/….md`), zeigt die Safari-Ansicht von der Webfassung (WKWebView öffnet `target="_blank"` nicht).
   Textgröße (Einstellungen → Darstellung: normal / groß / sehr groß) ersetzt das in der App gesperrte Zoomen.
9. **Beamer-Ansicht nur auf dem iPad** (Lehrkräfte, ab 861 px Breite): mit AirPlay-Bildschirmsynchronisierung oder
   Adapter am Beamer. Auf dem iPhone blendet `native.css` den Knopf aus (`html.native-phone`, gesetzt in `native.js`
   nach dem User-Agent). Vollbild gibt es in WKWebView nicht; die Ansicht blendet Navigation und Leisten selbst aus.
8. **Konto in der App löschbar** (Richtlinie 5.1.1(v)), sobald die Migration aus `KONTO-LOESCHEN.md` eingespielt ist.

## Startbildschirm und Startanimation

Wie in `START-ANIMATION.md`: `LaunchScreen.storyboard` zeigt den Verlauf (`SplashGrund`, iPhone 430×932 @3x, iPad
1366×1366 @2x) und das Icon (`SplashIcon`, hell und dunkel, mit Schatten) in der Mitte des sicheren Bereichs, Größe
1,32 × clamp(104, 27 % der kürzeren Seite, 208) pt – genau der erste Frame der App-Fassung von `intro.js`. Das
Splash-Plugin hält dieses Bild (`launchAutoHide: false`), bis `intro.js` im ersten Animationsframe
`SplashScreen.hide({ fadeOutDuration: 0 })` ruft. Läuft keine Animation (Neuladen in derselben Sitzung, Aufgabenlink), blendet `native.js` den Splash
nach dem ersten Aufbau in 220 ms aus. Sicherheitsnetz nach 4 s.

Ohne Bundler gibt es kein `@capacitor/core` im Web-Code: `native.js` legt `Capacitor.Plugins.<Name>` als schlanke
Stellvertreter über `Capacitor.nativePromise` an (nur für Plugins, die die App tatsächlich meldet).

Bilder neu erzeugen (nach Änderungen an `intro.css`, `intro.js` oder `werkzeuge/icon/full.svg`):
`cd portal && npm install && cd ../ios-app && CHROMIUM_PATH=… node scripts/icons.cjs`, dann committen.

## YouTube in der App

YouTube verlangt seit 2025 einen Referer; WKWebView schickt unter `capacitor://` keinen → Fehler 153. Lösung: In der App
bettet `portal.js` nicht YouTube direkt ein, sondern `https://daje.theisapps.de/yt.html?v=…&start=…&end=…`. Diese
Seite (https, eigene Domain) bettet das Video im erweiterten Datenschutzmodus mit `origin` und
`referrerpolicy=strict-origin-when-cross-origin` ein. **Voraussetzung: `yt.html` ist auf GitHub Pages veröffentlicht**
(nächster Merge nach `main`), bevor die App getestet wird. Rückfallweg bleibt der Link „auf YouTube öffnen“ unter dem
Video (öffnet die Safari-Ansicht). Auf einem echten Gerät prüfen (siehe Risiken).

## Konto, E-Mail-Links

- Registrieren, Anmelden, Abmelden, Konto löschen laufen in der App wie im Web (Supabase, Sitzung im Speicher der App).
- Bestätigungs- und Passwort-Links in E-Mails öffnen **die Webfassung** (`https://daje.theisapps.de/`), weil
  `capacitor://` nicht aus Mail heraus erreichbar ist. Ablauf: Link antippen → im Browser bestätigen bzw. neues Passwort
  setzen → zurück in die App, dort mit E-Mail und Passwort anmelden. Datenbank unverändert; die Adresse ist schon als
  Redirect erlaubt, weil das Web sie nutzt (in Supabase → Authentication → URL Configuration prüfen).
- Später möglich: Universal Links (`applinks:daje.theisapps.de` + `apple-app-site-association` auf der Website),
  dann öffnen die Links direkt die App.
- Lernstand ohne Konto liegt in der App getrennt vom Browser (anderer Speicher). Mit Konto wird er synchronisiert.

## Neue Version veröffentlichen

1. Änderungen an der Web-App wie gewohnt nach `main` (GitHub Pages). Die App nimmt beim Bauen den Stand des Commits.
2. **Tag pushen**: `git tag ios-v1.0.1 && git push origin ios-v1.0.1` → Version 1.0.1, Build-Nummer = Laufnummer.
   **Oder** GitHub → Actions → „iOS-App“ → „Run workflow“ (Branch wählen, Version eintragen; leer = 1.0.0).
3. Nach ca. 15–25 min Lauf und 5–30 min Verarbeitung bei Apple: App Store Connect → TestFlight. Interne Tester bekommen
   den Build sofort, externe nach kurzer Beta-Prüfung.
4. Für den Store: In App Store Connect eine Version anlegen, den Build wählen, „Zur Prüfung einreichen“.
5. Bei spürbaren Neuerungen `VERSION` in `portal/dist/intro.js` erhöhen (dann sehen alle die Startanimation; in der App kommt sie ohnehin einmal am Tag).

Die Build-Nummer muss je Version steigen; `github.run_number` steigt immer. Ein erneuter Versuch desselben Laufs
(„Re-run“) nach erfolgreichem Upload würde dieselbe Nummer noch einmal schicken und von Apple abgelehnt – dann neu starten.

## Secrets und Signatur

Repository-Secrets (Settings → Secrets and variables → Actions): `ASC_KEY_ID`, `ASC_ISSUER_ID`,
`ASC_PRIVATE_KEY` (kompletter Inhalt der .p8-Datei inkl. `-----BEGIN PRIVATE KEY-----`). Der Schlüssel braucht die
Rolle **Admin** (ein App-Manager-Schlüssel scheiterte am 22.12.2026 mit „Cloud signing permission error“). Der Workflow schreibt die .p8 nur nach `$RUNNER_TEMP/asc`, löscht sie am Ende (`if: always()`),
gibt sie nie aus; Protokolle, die bei Fehlern als Artefakt gesichert werden, sind um Key-ID und Issuer-ID bereinigt.

Signiert wird **automatisch** (`-allowProvisioningUpdates` + `-authenticationKeyPath/-ID/-IssuerID`): Xcode legt
Zertifikate und Profile bei Apple selbst an. Nichts davon liegt im Repo.

- Archiv: `xcodebuild archive` (Release, `generic/platform=iOS`) **unsigniert** – Standard für Tag-Pushes und
  „Run workflow“ (`unsigned_archive` = an). Grund: Im Team ist kein Gerät registriert, ein signiertes Archiv
  bräuchte ein Entwicklungsprofil und scheitert mit „Your team has no devices“ (Lauf #3).
- Export: `xcodebuild -exportArchive` mit `ExportOptions.plist` (method `app-store-connect`, destination `upload`)
  signiert mit dem cloud-verwalteten Distributionszertifikat und lädt hoch.
- Erster erfolgreicher Upload: Lauf #4 am 22.12.2026, daje 1.0.0 (Build 4).
- Signiertes Archiv nur noch per „Run workflow“ mit `unsigned_archive` aus (sinnvoll erst, wenn ein Gerät registriert ist).

## Was nur in CI geprüft werden kann (hier ungetestet)

Laufend geprüft: `portal/tests/rundgang.e2e.cjs` (CI und `pruefen.py --browser`) öffnet jede Ansicht auch als
nachgebildete iPhone-App (native.js/native.css eingebunden, sichere Bereiche 59/34 px) und meldet Seitenfehler,
Querscrollen, abgeschnittene Knöpfe, Überlappung in der Kopfzeile und einen sichtbaren Beamer-Knopf auf dem iPhone.

Lokal geprüft: `npx cap sync ios`, Info.plist/ExportOptions/Storyboard/Schema als XML bzw. plist, project.pbxproj mit
dem `xcode`-Parser (Ziel App, Quellen AppDelegate/SceneDelegate/DajeDruck, Team, Version), Workflow mit actionlint,
`native.js` mit nachgebauter Capacitor-Brücke in Chromium (Splash, Statusleiste, Links, Teilen, Drucken, Haptik,
Erinnerung), `yt.html`, alle Web-Tests.

Nicht geprüft (kein macOS hier):
- Swift kompiliert (DajeDruck.swift, SceneDelegate, AppDelegate) und das Paket-Auflösen per SPM.
- Archivieren mit automatischer Signatur über den API-Schlüssel; Export mit Cloud-Signatur; Upload.
- Startbildschirm-Layout auf Geräten (Auto-Layout-Constraints im Storyboard), Übergang in die Animation.
- YouTube über `yt.html` im WKWebView (Fehler 153 behoben?), Drucken mit Druckansicht, Teilen-Menü, Haptik,
  Mitteilungen, Sprachausgabe bei Stummschalter – alles nur auf echtem Gerät bzw. in TestFlight prüfbar.

## Risiken

1. **Cloud-Signatur mit App-Manager-Schlüssel.** Apple verlangt für cloud-verwaltete Distributionszertifikate die
   Berechtigung „Access to Cloud Managed Distribution Certificate“. App-Manager-Schlüssel scheitern dabei laut
   Entwicklerforen teils („Cloud signing permission error“ / „No signing certificate iOS Distribution found“).
   Abhilfe: in App Store Connect → Benutzer und Zugriff → Integrationen einen **Admin**-Schlüssel anlegen und die drei
   Secrets ersetzen.
2. **Keine registrierten Geräte** → automatische Signatur kann beim Archivieren kein Entwicklungsprofil anlegen.
   Abhilfe: ein iPhone im Developer-Portal registrieren (oder einmal per Xcode verbinden) oder „unsigned_archive“.
3. **Entwicklungszertifikate sammeln sich**: Jeder Lauf auf frischem Runner kann ein neues „Apple Development“-Zertifikat
   anlegen. Gelegentlich im Developer-Portal aufräumen; bei Limitfehlern alte CI-Zertifikate widerrufen.
4. **Richtlinie 4.2** (Web-App in Hülle): gemildert durch Offline-Betrieb und die nativen Funktionen oben; in den
   Review-Notizen aufzählen.
5. YouTube kann die Hüllen-Lösung jederzeit ändern; dann bleibt der Link „auf YouTube öffnen“.

## In App Store Connect von Hand

- **Screenshots**: iPhone 6,9″ (1320×2868 oder 1290×2796) und iPad 13″ (2064×2752), je 3–10. Am einfachsten aus
  TestFlight auf echten Geräten oder im Simulator.
- **App-Informationen**: Kategorie Bildung (zweite: Nachschlagewerke), Inhaltsrechte: keine fremden Inhalte ohne Rechte
  (Hörübungen mit fremden Texten sind entfernt), URL Datenschutz `https://theisapps.de/datenschutz.html`,
  Support-URL `https://theisapps.de` (bzw. Kontaktseite), Marketing-URL `https://daje.theisapps.de`.
- **Altersfreigabe** (neuer Fragebogen): überall „Nein/Keine“; keine nutzergenerierten Inhalte, die andere Nutzer sehen
  (Klassenergebnisse sieht nur die Lehrkraft), kein Chat; „Uneingeschränkter Webzugang“: Nein (fremde Links öffnen
  seit Build 10 in Safari außerhalb der App, in der App gibt es keinen Browser und keine Adresseingabe). Erwartet: 4+.
- **Exportkonformität**: `ITSAppUsesNonExemptEncryption = NO` steht in der Info.plist (nur HTTPS über iOS) → keine
  Rückfrage pro Build.
- **Preis**: kostenlos, alle Länder bzw. DACH. Keine In-App-Käufe.

### App-Datenschutz (Entwurf, nach „Rechtliches“ in app.js)

Tracking: **Nein** (keine Werbung, keine Analyse, keine Cookies, keine Datenweitergabe an Datenhändler).

Erhobene Daten (nur mit Konto bzw. in Klassensitzungen), jeweils „mit Identität verknüpft“, Zweck „App-Funktionalität“,
kein Tracking:
- Kontaktinformationen → **Name** (Vor-/Nachname; in Klassensitzungen nur ein selbst gewählter Name),
  **E-Mail-Adresse**.
- Nutzerinhalte → **Andere Nutzerinhalte** (Lernstand, Antworten und Ergebnisse in Klassensitzungen; bei Lehrkräften
  Antrag auf Freischaltung mit Schule).
- Kennungen → **Benutzer-ID** (Konto-ID bei Supabase).
Nicht erhoben: Standort, Kontakte, Fotos, Gesundheit, Finanzen, Browserverlauf, Suchverlauf, Diagnose, Nutzungsdaten.
Hinweis: Ohne Konto bleibt alles auf dem Gerät. YouTube-Videos laden erst beim Abspielen (youtube-nocookie.com); die
Openverse-Bildsuche beim Import überträgt nur den Suchbegriff. Bei Unsicherheit „Andere Nutzerinhalte“ eher angeben.

### Hinweise für die Prüfung (Review Notes, Entwurf)

> daje is a German-language learning app for Italian (grammar, vocabulary, verbs, listening). All content is bundled and
> works offline. Native features: daily local reminder (Settings → Üben → Erinnerung), haptic feedback on answers,
> iOS share sheet for worksheets (PDF) and backup files, AirPrint for worksheets, native Italian speech output, iPad
> multitasking. An account is optional; it syncs progress and enables class sessions for teachers. Demo teacher account:
> E-Mail: … / Passwort: … (Settings → Anmelden). Account deletion: Settings → account → „Konto löschen“.

**Demo-Konto**: Der Inhaber muss ein Lehrkraft-Konto anlegen (in der App registrieren, Rolle Lehrkraft) und es in
Supabase freischalten (`daje_teachers`), Zugangsdaten nur in App Store Connect eintragen, nie ins Repo.

## Texte für den App Store (Deutsch, Entwurf)

**Untertitel** (29/30): Italienisch lernen mit Freude

**Werbetext** (140/170): Grammatik, Wortschatz, Verben und Hörverstehen – mit Rückmeldung, offline und ohne Werbung.
Für den Unterricht mit Klassenlinks und QR-Code.

**Schlüsselwörter** (95/100):
`vokabeln,grammatik,hörverstehen,verben,konjugation,schule,unterricht,cils,italiano,zahlen,a1,b1`

**Beschreibung**:

> Daje! – römisch für „Los, auf geht’s!“
>
> daje ist dein Begleiter fürs Italienischlernen in der Schule und zu Hause. Kurze Übungen, klare Rückmeldung, in deinem
> Tempo – ohne Werbung, ohne Tracking, auch ohne Netz.
>
> GRAMMATIK MIT MERKKASTEN
> Jedes Thema mit kurzer Erklärung und Übungen von leicht bis knifflig. Du siehst sofort, was stimmt, und bekommst
> Hinweise statt bloßer Fehler.
>
> WORTSCHATZ, DER BLEIBT
> Karteikarten, Eintippen, Zuordnen und Wiederholen im richtigen Abstand. Wörter, die du noch nicht sicher kannst,
> kommen wieder – die anderen seltener. Mit Aussprache über die italienischen Stimmen deines Geräts.
>
> VERBEN UND ZAHLEN
> Konjugationstabellen und Abfragen für Präsens, Passato prossimo und mehr; Zahlen, Uhrzeiten und Daten zum Hören und
> Schreiben.
>
> HÖRVERSTEHEN
> Hörübungen mit Videos und Aufnahmen und Fragen in verschiedenen Formaten.
>
> FÜR LEHRKRÄFTE
> Aufgaben zusammenstellen, als Klassenlink oder QR-Code teilen und Ergebnisse der Klasse sehen. Arbeitsblätter als PDF
> erstellen, drucken oder teilen.
>
> DEIN TAGESZIEL
> Lege fest, wie viel du pro Tag üben willst, und lass dich auf Wunsch täglich erinnern. Leichtes haptisches Feedback
> zeigt dir, ob es gepasst hat.
>
> DATENSCHUTZ
> Ohne Anmeldung bleibt alles auf deinem Gerät. Ein Konto ist freiwillig und speichert deinen Lernstand auf Servern in
> der EU, damit er auf allen Geräten gleich ist.
>
> Von theisapps.

**Hinweis Build 10 (R10-04):** „Transkript zum Nachlesen“ gestrichen – nach 7i haben nur noch einzelne Hörübungen
(2 Einträge in `stock-data.js`) ein Transkript. R10-01 entschieden (Inhaberin, 23.12.2026): Gastmodus überall –
alle Inhalte ohne Konto, Lernstand nur auf dem Gerät; damit stimmt „Ohne Anmeldung bleibt alles auf deinem Gerät“ (2.3.1 erfüllt).

**Neu in dieser Version** (1.0.0): Die erste Ausgabe von daje für iPhone und iPad – mit allen Übungen offline,
täglicher Erinnerung, Teilen und Drucken von Arbeitsblättern und der Startanimation „Was heißt daje?“.

## TestFlight: „Was ist neu“ für Build 5 (Was testen?)

Text für App Store Connect → TestFlight → Build 5 → „Was testen?“ (Deutsch, ca. 2 600 von 4 000 Zeichen):

> Danke fürs Testen! Build 5 ist die letzte Prüfrunde vor dem Store. Bitte achte besonders auf Folgendes und schreib
> uns kurz, auf welchem Gerät (iPhone/iPad, iOS-Version) etwas nicht stimmt – am besten mit Bildschirmfoto.
>
> 1. Zurück wischen: Vom linken Bildschirmrand nach rechts wischen führt eine Ansicht zurück (wie „Zurück“ in Safari),
>    auch aus einer Übung oder der Suche. Landest du an der Stelle, an der du vorher warst?
> 2. Statusleiste: Uhr und Akku oben müssen immer lesbar sein (hell und dunkel, Einstellungen → Darstellung). Beim
>    Scrollen darf kein Text unter der Uhr oder der Dynamic Island durchlaufen. Startbildschirm → Animation ohne Ruckeln?
> 3. Textgröße: Einstellungen → Darstellung → Textgröße „groß“ und „sehr groß“. Dann in Grammatikübungen Wörter in
>    Lücken ziehen, Sätze ordnen und Paare zuordnen: Trifft das Ziehen mit dem Finger die richtige Stelle?
> 4. Beamer (nur iPad, Ansicht „Lehrkräfte“): Bildschirm-Symbol oben rechts. Mit AirPlay auf einen Fernseher/Beamer
>    spiegeln oder mit Adapter anschließen. Sind Schrift (A− / A+), „Lösungen einblenden“ und „Beamer beenden“
>    gut bedienbar? Auf dem iPhone darf es den Knopf nicht geben.
> 5. Haptik: Nach dem Korrigieren spürst du ein kurzes Feedback (richtig/falsch), beim Umdrehen einer Wortkarte einen
>    leichten Tipp. Mit „Bewegung reduzieren“ (iOS-Bedienungshilfen) soll es aus sein.
> 6. Erinnerung: Einstellungen → Üben → Erinnerung „täglich“, Uhrzeit wählen. Kommt die Frage nach Mitteilungen erst
>    jetzt, und kommt die Mitteilung zur eingestellten Zeit? Ausschalten wieder testen.
> 7. Teilen: In der Ansicht „Lehrkräfte“ ein Arbeitsblatt als PDF oder Word erstellen, den Lernstand sichern
>    (Einstellungen) und einen Klassenlink teilen („Teilen …“). Öffnet sich das Teilen-Menü von iOS, klappen
>    „In Dateien sichern“, AirDrop und Mail?
> 8. Drucken: Arbeitsblatt → „Drucken“. Erscheint der iOS-Druckdialog mit der richtigen Vorschau?
> 9. YouTube: Eine Hörübung mit Video öffnen (Hören → z. B. „Roma: monumenti e luoghi famosi“) und abspielen. Läuft
>    das Video in der App? Wenn nicht: Funktioniert „Originalquelle öffnen“ darunter?
> 10. Links: Fremde Seiten (z. B. Impressum, Datenschutz auf theisapps.de) öffnen sich in Safari außerhalb der App;
>     eigene Lizenztexte (Rechtliches) in einer Safari-Ansicht innerhalb der App, „Fertig“ führt zurück.
> 11. Neu: Suche (Lupe oben oder Feld auf der Startseite, z. B. „Perfekt“ oder „Lektion 3“), „Weitermachen“ auf der
>     Startseite, Wahl der Klasse beim ersten Start, Lernjahr 5/6 als ein Reiter (Klasse 12/13).
>
> Bekannt: Ohne Netz laufen alle Übungen; Videos, Konto und Klassensitzungen brauchen Internet.


## TestFlight: „Was testen?“ für den nächsten Build (nach Build 5, 12/2026)

> Neu gegenüber Build 5: Einstellungen als Blatt von unten (bis zum Ende scrollbar, „Rechtliches“ ganz sichtbar),
> Auswahl als Segmente, Farbwelten nur noch daje, Pop, Glas und Heft (Graphit, Wald, Tageslicht → daje).
> Die Frage „Welchen Lernstand behalten?“ nach dem Anmelden hat wieder Innenabstand.
>
> 1. Einstellungen öffnen (Zahnrad bzw. Mehr → Einstellungen) und bis ganz nach unten scrollen: Ist „Quellen und
>    Bildnachweise“ vollständig über dem Home-Balken? Oben darf nichts unter Uhr/Dynamic Island liegen.
> 2. Mit Konto auf zwei Geräten anmelden, auf beiden üben, dann neu anmelden: Fenster „Welchen Lernstand behalten?“ –
>    Text und Knöpfe mit Abstand zum Rand?
> 3. Jede Fläche einmal antippen (Tab-Leiste, Mehr, Pillen in den Einstellungen, Farbwelten): reagiert alles beim
>    ersten Tippen?
> 4. iPad quer und hoch, iPhone quer: Fenster (Anmelden, Teilen, QR-Code) vollständig sichtbar und scrollbar?

## TestFlight: „Was testen?“ für Build 7 (Bedienung, VoiceOver, Tastatur; 12/2026)

> Neu gegenüber Build 6: Tippflächen mindestens 44 pt, Hinweise oben blockieren keine Knöpfe mehr, Verben-Chips
> getönt wie die übrigen Chips, Akzent-Tasten in einer Reihe, Anmelden mit eingeblendeter Tastatur kompakter.
> VoiceOver: nach jedem Seitenwechsel steht der Fokus auf der Überschrift; italienische Titel und Aufgaben sind als
> Italienisch ausgezeichnet.
>
> 1. VoiceOver an (Einstellungen → Bedienungshilfen): Grammatik → Thema → Übung öffnen. Wird die Überschrift
>    vorgelesen, und zwar mit italienischer Stimme? Nach „Antworten korrigieren“ wird das Ergebnis angesagt?
> 2. Verben → Blitzrunde: ins Feld tippen. Bleiben Feld, Akzent-Tasten und „Prüfen“ über der Tastatur sichtbar?
> 3. Anmelden mit Tastatur: E-Mail und Passwort sichtbar, ohne dass man scrollen muss?
> 4. iPad mit Tastatur: Tab und Pfeiltasten in einer Lückenübung (il / la / lo), Esc schließt Fenster.

## Build 10 · App & System (12/2026)

- **Tastatur** (`@capacitor/keyboard` 8.0.7, R10-06): `capacitor.config.json` → `plugins.Keyboard.resize = "native"`
  (die Web-Ansicht wird verkleinert statt verschoben; feste Leisten bleiben über der Tastatur), `native.js` blendet die
  Formular-Zubehörleiste (Pfeile/„Fertig“) aus. `ios/App/CapApp-SPM/Package.swift` ist mit `npx cap sync ios`
  neu erzeugt (Paket `CapacitorKeyboard`); `package-lock.json` passt zu `npm ci` im Workflow `ios.yml`.
- **Rückfragen** (R10-05): alle `confirm/alert/prompt` sind durch `dajeFrage()` (portal/dist/dialogs.js) ersetzt –
  deutscher Titel, klare Verben, destruktive Aktion rot. Capacitors `UIAlertController` mit „Cancel/Ok“ erscheint nicht mehr.
- **Fremde Links** (R10-09) in Safari außerhalb der App, eigene Dateien weiter in der Safari-Ansicht.
- **Auf dem Gerät prüfen** (nicht im Simulator/Browser prüfbar): Tastatur ohne Zubehörleiste, Leisten über der
  Tastatur (Verben-Blitzrunde, Anmelden), Gummiband in Listen (R10-21: senkrecht wieder an, nicht in Fenstern),
  kein „hängender Hover“ nach dem Antippen von Karten, Links zu theisapps.de öffnen Safari.

