#!/usr/bin/env node
"use strict";
/*
 * Verzeichnis der ausgelieferten Fassung: schreibt portal/dist/versionen.json mit einer Prüfsumme
 * (SHA-256, die ersten 20 Hex-Zeichen) für jede Datei in portal/dist.
 * Der Service Worker (portal/dist/sw.js) liefert damit unveränderte Dateien sofort aus dem Speicher und legt
 * jede Fassung der App vollständig für den Offline-Betrieb ab.
 *
 * Läuft nur bei der Veröffentlichung (GitHub Action, Schritt „build“) als LETZTER Schritt, der portal/dist
 * verändert (nach bundle_stock.cjs und yt_titelbilder.cjs). Die Datei wird nicht committet (.gitignore);
 * ohne sie arbeitet der Service Worker wie bisher (Netz zuerst).
 *   node werkzeuge/versionen.cjs            schreibt portal/dist/versionen.json
 *   node werkzeuge/versionen.cjs --out f    schreibt nach f (für Tests)
 *   node werkzeuge/versionen.cjs --dist d   anderer Ordner als portal/dist
 */
const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
/* Verzeichnis eines Ordners; `ersatz` (Pfad → Inhalt) nur für Tests, die eine neue Veröffentlichung nachbilden. */
function verzeichnis(dist, ersatz = {}) {
  const files = {};
  (function walk(dir) {
    for (const e of fs
      .readdirSync(dir, { withFileTypes: true })
      .sort((a, b) => (a.name < b.name ? -1 : 1))) {
      if (e.name.startsWith(".") || e.name === "node_modules") continue;
      const f = path.join(dir, e.name);
      if (e.isDirectory()) walk(f);
      else if (e.isFile()) {
        const rel = path.relative(dist, f).split(path.sep).join("/");
        if (SKIP.has(rel)) continue;
        files[rel] = crypto
          .createHash("sha256")
          .update(ersatz[rel] ?? fs.readFileSync(f))
          .digest("hex")
          .slice(0, 20);
      }
    }
  })(dist);
  if (!files["index.html"]) throw new Error("index.html fehlt in " + dist);
  // Fassung: Prüfsumme über alle Einträge. Ändert sich irgendeine Datei, entsteht eine neue Fassung.
  const fassung = crypto
    .createHash("sha256")
    .update(JSON.stringify(files))
    .digest("hex")
    .slice(0, 20);
  return { format: "daje-versionen", fassung, files };
}
const SKIP = new Set(["versionen.json", "sw.js"]); // sw.js prüft der Browser selbst; das Verzeichnis nicht sich selbst
module.exports = { verzeichnis };

if (require.main === module) {
  const arg = (name) => {
    const i = process.argv.indexOf(name);
    return i > 0 ? process.argv[i + 1] : null;
  };
  const dist = path.resolve(
    arg("--dist") || path.join(__dirname, "..", "portal", "dist"),
  );
  const out = path.resolve(arg("--out") || path.join(dist, "versionen.json"));
  const v = verzeichnis(dist);
  fs.writeFileSync(out, JSON.stringify(v) + "\n");
  console.log(
    Object.keys(v.files).length +
      " Dateien verzeichnet, Fassung " +
      v.fassung +
      " → " +
      path.relative(process.cwd(), out),
  );
}
