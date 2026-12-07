#!/usr/bin/env node
// Validates the whole store against the schema and the rule.
// Runs in CI before every build and blocks anything invalid from shipping.
// Exit code 0 = store is clean, 1 = at least one entry violates the rule.

import fs from "node:fs";
import path from "node:path";
import {
  validateEntry,
  applyConfidencePolicy,
  MARKETING_SOURCE_TYPES,
  SECTORS,
  REGIONS,
  DEPLOYMENT_STAGES,
  SOURCE_TYPES,
  CODA_CHAINS,
  CODA_LOCKS,
} from "./schema.mjs";
import { entryKey } from "./dedupe.mjs";

const ROOT = path.join(import.meta.dirname, "..");
const store = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "entries.json"), "utf8"));

// Hand-added cases (the admin form, or `npm run add-case`) live in their own
// file because entries.json is past GitHub's 1MB Contents API limit. lib/data
// merges them into the store at build time, so they ship on the site, and
// nothing used to check them against the rule: a fiche added by hand could
// reach the index with no source at all. They are validated here with the rest.
const manualPath = path.join(ROOT, "data", "manual-cases.json");
const manual = fs.existsSync(manualPath)
  ? JSON.parse(fs.readFileSync(manualPath, "utf8"))
  : [];

let failures = 0;
const seen = new Map();

for (const e of [...store.entries, ...manual]) {
  // A hand-added case may carry no source: that is the one exception the site
  // publishes, a case handed to the HUB Institute by the company itself and
  // labelled "client source" on the fiche. Everything else about it is held to
  // the same rule as a curated fiche, which nothing checked before.
  const { ok, errors } = validateEntry(e, { allowNoSources: manual.includes(e) });
  if (!ok) {
    failures++;
    console.error(`✗ ${e.id ?? "(no id)"}:`);
    for (const err of errors) console.error(`    - ${err}`);
  }
  const k = entryKey(e);
  if (seen.has(k)) {
    failures++;
    console.error(`✗ duplicate pair: "${e.id}" duplicates "${seen.get(k)}"`);
  } else {
    seen.set(k, e.id);
  }
}

if (store.entries.length > 0 && !store.updated_at) {
  failures++;
  console.error("✗ store has entries but no updated_at timestamp");
}

// The globe plots a deployment only when lib/geo has a centroid for its place,
// and drops it in silence otherwise. That is how 67 deployments across 26
// countries came to be missing from a map captioned "58 countries". A place in
// the store with no centroid is a build failure, not a quiet omission.
const geo = fs.readFileSync(path.join(ROOT, "src", "lib", "geo.ts"), "utf8");
const coords = new Set(
  [...geo.matchAll(/^ {2}"?([^":\n]+?)"?: \[-?[\d.]+, -?[\d.]+\],$/gm)].map((m) => m[1]),
);
const places = new Set(
  [...store.entries, ...manual].map((e) => (e.region === "Antarctica" ? "Antarctica" : e.company_country)),
);
for (const place of [...places].sort()) {
  if (place && !coords.has(place)) {
    failures++;
    console.error(`✗ no globe centroid for "${place}": add it to src/lib/geo.ts`);
  }
}

// Same failure mode in lib/regulation: a country absent from every regime list
// made regimeOf return null, and the Regulation filter then reported "no
// applicable framework" for the deployment. Silence again, on a page read by
// people deciding what they are allowed to deploy.
const reg = fs.readFileSync(path.join(ROOT, "src", "lib", "regulation.ts"), "utf8");
const regimed = new Set(
  [...reg.matchAll(/countries: \[([\s\S]*?)\]/g)].flatMap((m) =>
    [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]),
  ),
);
for (const place of [...places].sort()) {
  if (place && place !== "Antarctica" && !regimed.has(place)) {
    failures++;
    console.error(`✗ no regulation regime for "${place}": add it to src/lib/regulation.ts`);
  }
}

// And the French labels. The site renders both languages at once, so a sector
// or region with no French entry shows its English name to a French reader
// instead of failing visibly. REGION_FR had translations for three regions the
// store does not contain and none for the three Asian regions that carry 127
// fiches between them.
const labels = fs.readFileSync(path.join(ROOT, "src", "lib", "labels.ts"), "utf8");
const labelKeys = (name) => {
  const block = labels.match(new RegExp(`${name}[\\s\\S]*?\\n\\};`))[0];
  return new Set([...block.matchAll(/^ {2}"?([^":\n]+?)"?: "/gm)].map((m) => m[1]));
};
for (const [name, values, field] of [
  ["SECTOR_FR", SECTORS, "sector"],
  ["REGION_FR", REGIONS, "region"],
]) {
  const keys = labelKeys(name);
  for (const v of values) {
    if (!keys.has(v)) {
      failures++;
      console.error(`✗ no French label for ${field} "${v}": add it to ${name} in src/lib/labels.ts`);
    }
  }
  for (const k of keys) {
    if (!values.includes(k)) {
      failures++;
      console.error(`✗ ${name} translates "${k}", which is not a valid ${field}: remove it`);
    }
  }
}

// The Cloudflare worker behind the /admin form validates a hand-added case
// before committing it, and cannot import from here: a worker is a single
// file served at the edge. It therefore carries a copy of the rule's
// vocabularies and of the generic-name test. A copy that drifts means the
// form accepts what the build then rejects, on a commit already pushed to
// main, so the two are compared literally.
const worker = fs.readFileSync(path.join(ROOT, "worker", "_worker.js"), "utf8");
const listIn = (src, name) => {
  const m = src.match(new RegExp(`const ${name} = (\\[[\\s\\S]*?\\]);`));
  if (!m) return null;
  try {
    return JSON.parse(m[1]);
  } catch {
    return null;
  }
};
for (const [inWorker, here, values] of [
  ["SECTORS", "SECTORS", SECTORS],
  ["REGIONS", "REGIONS", REGIONS],
  ["STAGES", "DEPLOYMENT_STAGES", DEPLOYMENT_STAGES],
  ["STYPES", "SOURCE_TYPES", SOURCE_TYPES],
  ["CHAINS", "CODA_CHAINS", CODA_CHAINS],
  ["LOCKS", "CODA_LOCKS", CODA_LOCKS],
]) {
  const theirs = listIn(worker, inWorker);
  if (!theirs) {
    failures++;
    console.error(`✗ worker/_worker.js: cannot read ${inWorker}`);
  } else if (theirs.length !== values.length || theirs.some((v, i) => v !== values[i])) {
    failures++;
    console.error(
      `✗ worker/_worker.js ${inWorker} has drifted from ${here} in engine/schema.mjs\n` +
        `    only in the worker: ${theirs.filter((v) => !values.includes(v)).join(", ") || "(none)"}\n` +
        `    only in the schema: ${values.filter((v) => !theirs.includes(v)).join(", ") || "(none)"}`,
    );
  }
}
// The generic-name test, the rule's first two fields. Compared declaration by
// declaration, with comments and whitespace stripped, so the two files may
// explain themselves differently but never decide differently.
const schemaSrc = fs.readFileSync(path.join(ROOT, "engine", "schema.mjs"), "utf8");
const decl = (src, name) => {
  const i = src.search(new RegExp(`^const ${name}\\b`, "m"));
  if (i < 0) return null;
  const j = src.indexOf("\n", src.indexOf(";", i));
  return src
    .slice(i, j)
    .replace(/\/\/[^\n]*/g, "")
    .replace(/\s+/g, " ")
    .trim();
};
const fnBody = (src, name) => {
  const i = src.search(new RegExp(`function ${name}\\(`));
  if (i < 0) return null;
  const j = src.indexOf("\n}", i);
  return src
    .slice(i, j)
    .replace(/\/\/[^\n]*/g, "")
    .replace(/\s+/g, " ")
    .trim();
};
for (const name of [
  "GENERIC_COMPANY_PATTERNS",
  "ARTICLES",
  "GENERIC_NOUNS",
  "VAGUE_QUALIFIERS",
  "GENERIC_SOLUTION_NAMES",
  "GENERIC_SOLUTION_PATTERNS",
]) {
  const mine = decl(schemaSrc, name);
  const theirs = decl(worker, name);
  if (!mine || !theirs || mine !== theirs) {
    failures++;
    console.error(
      `✗ worker/_worker.js: ${name} has drifted from engine/schema.mjs` +
        (theirs ? "" : " (not found in the worker)"),
    );
  }
}
if (fnBody(schemaSrc, "isAnonymizedByArticle") !== fnBody(worker, "isAnonymizedByArticle")) {
  failures++;
  console.error("✗ worker/_worker.js: isAnonymizedByArticle has drifted from engine/schema.mjs");
}

// The confidence paragraph on a fiche is part curator prose and part
// sentences written by code, and the generators do not agree on a language:
// the add-case script and the /admin worker open a hand-added fiche in
// French, applyConfidencePolicy appends the marketing cap in English. The
// page used to render the field raw, so 130 fiches showed French to an
// English reader and 22 switched language mid-paragraph.
// src/lib/confidence-reason.ts pairs those sentences so each is shown in the
// reader's language. A generator that gains a sentence the table does not
// know would silently put it back in front of the wrong reader, so every
// sentence the generators can write is checked against the table.
const reasonTable = fs.readFileSync(
  path.join(ROOT, "src", "lib", "confidence-reason.ts"),
  "utf8",
);
const generated = [];
for (const [file, from, to] of [
  ["scripts/add-case.mjs", "e.confidence_reason =", ";"],
  ["worker/_worker.js", "confidence_reason: unsourced", "provenance:"],
]) {
  const src = fs.readFileSync(path.join(ROOT, file), "utf8");
  const i = src.indexOf(from);
  if (i < 0) {
    failures++;
    console.error(`\u2717 ${file}: cannot find where confidence_reason is written`);
    continue;
  }
  const block = src.slice(i, src.indexOf(to, i + from.length));
  for (const m of block.matchAll(/"((?:[^"\\]|\\.)*)"/g)) {
    if (m[1].length > 20) generated.push([file, m[1]]);
  }
}
// The cap sentence is a template around VENDOR_CONFIDENCE_CAP, so it is read
// off the real function rather than off its source text.
const probe = applyConfidencePolicy({
  confidence: 1,
  confidence_reason: "@@SENTINEL@@",
  sources: [{ source_type: MARKETING_SOURCE_TYPES[0] }],
});
generated.push([
  "engine/schema.mjs",
  probe.confidence_reason.replace("@@SENTINEL@@", "").trim(),
]);
for (const [file, sentence] of generated) {
  if (!reasonTable.includes(sentence)) {
    failures++;
    console.error(
      `\u2717 ${file} writes a confidence_reason sentence that src/lib/confidence-reason.ts cannot pair:\n    ${sentence}`,
    );
  }
}

// French prose of a paragraph's length always carries an accent. 292 fiches
// written in August and November 2026 carried none: "l'infirmiere dispense le
// soin", "modelisation geologique". No code strips them, so it was a content
// debt rather than a live defect, and repairing it meant rewriting 292
// paragraphs by hand, not running a script: "a" is both a and à, "des" is
// both des and dès. They were rewritten on 2026-12-07, so the test is now
// absolute: a proof line with no accented character is not French.
const ACCENT = /[éèêëàâäîïôöùûüçœÉÈÊÀÇŒ]/;
for (const e of [...store.entries, ...manual]) {
  if (e.coda?.basis_fr && !ACCENT.test(e.coda.basis_fr)) {
    failures++;
    console.error(`✗ ${e.id}: coda.basis_fr has no accented character, so it is not written in French`);
  }
}

const n = store.entries.length + manual.length;
if (failures) {
  console.error(`validate: ${failures} problem(s) in ${n} entries`);
  process.exit(1);
}
console.log(
  `validate: OK, ${n} entries${manual.length ? ` (${manual.length} added by hand)` : ""}, all pass the rule`,
);
