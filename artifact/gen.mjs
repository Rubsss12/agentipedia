// Regenerate the self-contained Agentipedia artifact HTML from the versioned
// template + the live data store. The land dot-cloud is already baked into the
// template, so this only injects the current entries.
//
//   node artifact/gen.mjs   ->   artifact/Agentipedia.html
//
// To publish: republish artifact/Agentipedia.html with the Artifact tool,
// passing url=https://claude.ai/code/artifact/17c55dc4-1bb0-4971-8c00-3f78bd60aaee
// so it updates the existing page instead of minting a new one.
import fs from "node:fs";
import path from "node:path";

const dir = import.meta.dirname;
const root = path.join(dir, "..");
const tpl = fs.readFileSync(path.join(dir, "template.html"), "utf8");
const store = JSON.parse(fs.readFileSync(path.join(root, "data", "entries.json"), "utf8"));

// Cases added by hand live in their own file (see lib/data.ts), so fold them in
// so the artifact shows the same catalog as the site.
const manualPath = path.join(root, "data", "manual-cases.json");
if (fs.existsSync(manualPath)) {
  const manual = JSON.parse(fs.readFileSync(manualPath, "utf8"));
  const seen = new Set(store.entries.map((e) => e.id));
  for (const e of manual) {
    if (!seen.has(e.id)) { seen.add(e.id); store.entries.push({ ...e, provenance: "manual" }); }
  }
  store.entries.sort((a, b) => a.id.localeCompare(b.id));
}

// The vendor field's French (src/lib/labels.ts). The artifact prints the
// vendor on the card, in the modal and on the exported slide, so without this
// a French reader read "Éditeur : In-house" here too. It is injected rather
// than copied: engine/validate.mjs already refuses a vendor with no French, so
// the one table in labels.ts is the only place the translations live.
const labels = fs.readFileSync(path.join(root, "src", "lib", "labels.ts"), "utf8");
const vfBlock = labels.slice(labels.indexOf("export const VENDOR_FR"));
const vendorFr = Object.fromEntries(
  [...vfBlock.slice(0, vfBlock.indexOf("\n};")).matchAll(/^ {2}"((?:[^"\\]|\\.)*)": "((?:[^"\\]|\\.)*)",$/gm)].map((m) => [
    JSON.parse(`"${m[1]}"`),
    JSON.parse(`"${m[2]}"`),
  ]),
);
if (!Object.keys(vendorFr).length) throw new Error("VENDOR_FR could not be read from src/lib/labels.ts");

// Neutralize "<" so the JSON can't break out of <script type="application/json">.
const json = JSON.stringify(store).split("<").join("\\u003c");
const out = tpl
  .replace("__ENTRIES_JSON__", json)
  .replace("__VENDOR_FR_JSON__", JSON.stringify(vendorFr).split("<").join("\\u003c"));

fs.writeFileSync(path.join(dir, "Agentipedia.html"), out);
const left = (out.match(/__ENTRIES_JSON__|__LAND_B64__|__VENDOR_FR_JSON__/g) || []).length;
console.log(
  `wrote artifact/Agentipedia.html: ${out.length} chars; ${store.entries.length} entries; ` +
    `${Object.keys(vendorFr).length} vendor translations; placeholders left: ${left}`,
);
if (left) process.exit(1);
