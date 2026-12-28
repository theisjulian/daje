#!/bin/bash
# simulator.sh <Gerätetyp> <Name>: App im Simulator starten, Rundgang abwarten, je Schritt ein Bild
set -uo pipefail
APP="$1"; TYP="$2"; NAME="$3"; OUT="$4"; ID=de.theisapps.daje
mkdir -p "$OUT/$NAME"
RT=$(xcrun simctl list runtimes -j | python3 -c "import json,sys;r=[x for x in json.load(sys.stdin)['runtimes'] if x['isAvailable'] and x['platform']=='iOS'];r.sort(key=lambda x:[int(p) for p in x['version'].split('.')]);print(r[-1]['identifier'])")
DT=$(xcrun simctl list devicetypes -j | python3 -c "import json,sys,re;d=[x['identifier'] for x in json.load(sys.stdin)['devicetypes'] if re.search(sys.argv[1],x['name'])];d.sort(key=lambda i:[int(n) for n in re.findall(r'\d+',i)]);print(d[-1])" "$TYP")
echo "$NAME: $DT · $RT"
U=$(xcrun simctl create "daje-$NAME" "$DT" "$RT") || exit 1
xcrun simctl boot "$U"; xcrun simctl bootstatus "$U" -b >/dev/null
xcrun simctl status_bar "$U" override --time 9:41 --batteryState charged --batteryLevel 100 --wifiBars 3 || true
xcrun simctl install "$U" "$APP" || exit 1
xcrun simctl launch "$U" "$ID" || exit 1
sleep 1; xcrun simctl io "$U" screenshot "$OUT/$NAME/00-startbild.png" >/dev/null 2>&1
DATA=$(xcrun simctl get_app_container "$U" "$ID" data)/Documents
for i in $(seq 1 500); do
  for f in "$DATA"/schritt-*.txt; do
    [ -f "$f" ] || continue
    b=$(basename "$f" .txt); b=${b#schritt-}
    [ -f "$OUT/$NAME/$b.png" ] || xcrun simctl io "$U" screenshot "$OUT/$NAME/$b.png" >/dev/null 2>&1
  done
  [ -f "$DATA/ergebnis.json" ] && break
  sleep 0.5
done
cp "$DATA/ergebnis.json" "$OUT/$NAME/" 2>/dev/null || { echo "$NAME: kein Ergebnis"; xcrun simctl io "$U" screenshot "$OUT/$NAME/99-haengt.png"; }
xcrun simctl spawn "$U" launchctl list | grep -q "$ID" && echo "$NAME: App läuft noch" || echo "$NAME: App läuft NICHT mehr (Absturz?)"
xcrun simctl shutdown "$U"
# verkleinerte Bilder ins Protokoll (lesbar ohne Artefakt-Speicher)
for p in "$OUT/$NAME"/*.png; do
  sips -Z 900 -s format jpeg -s formatOptions 45 "$p" --out /tmp/klein.jpg >/dev/null 2>&1
  echo "BILD $NAME/$(basename "$p" .png) $(sips -g pixelWidth -g pixelHeight "$p" | awk '/pixel/{printf "%s ",$2}')$(base64 -i /tmp/klein.jpg | tr -d '\n')"
done
[ -f "$OUT/$NAME/ergebnis.json" ]
