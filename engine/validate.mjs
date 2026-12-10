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

// The vendor field is the one free-text field that had no French at all, so a
// French reader read "Éditeur : In-house" on 121 fiches. Its French is a table
// in labels.ts rather than a store field, because the vocabulary is closed, and
// a table only stays true if something checks it: this refuses a vendor whose
// English carries a connector and has no French, and refuses a French for a
// vendor no fiche uses, so the table can neither lag the store nor outlive it.
const vendorBlock = labels.slice(labels.indexOf("export const VENDOR_FR"));
const vendorFrKeys = new Set(
  [...vendorBlock.slice(0, vendorBlock.indexOf("\n};")).matchAll(/^ {2}"((?:[^"\\]|\\.)*)":/gm)].map((m) =>
    JSON.parse(`"${m[1]}"`),
  ),
);
const vendorSameFrom = labels.indexOf("export const VENDOR_SAME_IN_BOTH");
const vendorSame = new Set(
  [
    ...labels
      .slice(vendorSameFrom, labels.indexOf("];", vendorSameFrom))
      .matchAll(/"((?:[^"\\]|\\.)*)"/g),
  ].map((m) => JSON.parse(`"${m[1]}"`)),
);
if (!vendorFrKeys.size) {
  failures++;
  console.error("✗ src/lib/labels.ts: VENDOR_FR could not be read, so the vendor check below is blind");
}
// Everything that is not a proper noun: "In-house" and the connectors that
// join a builder to its platform.
const VENDOR_PROSE =
  /in-?house|internal|proprietar|\bown\b|employee-built|sovereign|\b(with|and|built on|built with|models?|hosted|co-developed|sister company|build partner|partners?|developed|served|operated|jointly|open-source|external|onshore|browser pilot)\b/i;
const vendorsUsed = new Set([...store.entries, ...manual].map((e) => e.vendor).filter(Boolean));
for (const v of vendorsUsed) {
  if (VENDOR_PROSE.test(v) && !vendorFrKeys.has(v) && !vendorSame.has(v)) {
    failures++;
    console.error(`✗ no French for vendor "${v}": add it to VENDOR_FR in src/lib/labels.ts`);
  }
}
for (const k of vendorFrKeys) {
  if (!vendorsUsed.has(k)) {
    failures++;
    console.error(`✗ VENDOR_FR translates vendor "${k}", which no fiche uses: remove it`);
  }
}

// Whether every source is the vendor's own is now a question about the
// publisher, not only the source_type, and the rule lives in three places
// that have to agree: engine/schema.mjs for the cap, src/lib/types.ts for the
// site, artifact/template.html for the offline copy -- the reader's filter
// and the /admin form both. The vendor field's French drifted exactly this
// way, the artifact keeping the English after the site had been fixed, so
// this is a tripwire rather than a hope: each file has to carry the test.
const RULE_HOLDERS = [
  ["engine/schema.mjs", 1],
  ["src/lib/types.ts", 1],
  ["artifact/template.html", 2],
];
for (const [file, want] of RULE_HOLDERS) {
  const text = fs.readFileSync(path.join(ROOT, file), "utf8");
  const found = (text.match(/publishedByVendor|indexOf\(x\)/g) || []).length;
  if (found < want) {
    failures++;
    console.error(
      `✗ ${file} no longer carries the published-by-the-vendor test (${found} of ${want}): ` +
        "the three copies of the rule have to agree",
    );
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
// Capping a fiche that carries a French paragraph appends the note there too,
// in French, so that sentence has to be in the table as well.
const probeFr = applyConfidencePolicy({
  confidence: 1,
  confidence_reason: "@@SENTINEL@@",
  confidence_reason_fr: "@@SENTINEL@@",
  sources: [{ source_type: MARKETING_SOURCE_TYPES[0] }],
});
generated.push([
  "engine/schema.mjs",
  probeFr.confidence_reason_fr.replace("@@SENTINEL@@", "").trim(),
]);
for (const [file, sentence] of generated) {
  if (!reasonTable.includes(sentence)) {
    failures++;
    console.error(
      `\u2717 ${file} writes a confidence_reason sentence that src/lib/confidence-reason.ts cannot pair:\n    ${sentence}`,
    );
  }
}

// The French half of the confidence paragraph. 546 fiches carry curator prose
// there, which no fragment table can translate, so the French is written by
// hand into confidence_reason_fr and the page reads that field for a French
// reader. Three things are checked, because a paragraph that silently falls
// back to English is exactly the defect this field was added to fix.
//
//   1. a fiche whose paragraph is more than the sentences the generators
//      write must carry a French one;
//   2. the French must say the same numbers as the English, in either
//      notation, which catches a figure dropped or drifted in translation;
//   3. the French must read as French and not as a copy of the English.
const fragments = [...reasonTable.matchAll(/^\s+(?:en|fr): "([^"]+)",$/gm)].map((m) => m[1]);
if (fragments.length < 10) {
  failures++;
  console.error(
    `\u2717 src/lib/confidence-reason.ts: only ${fragments.length} fragment strings found, so the French check below cannot tell generated prose from curator prose`,
  );
}
// A comma or point joins digits only between them ("20,000", "4.6"), a space
// only before exactly three ("20 000"), so "Apr 17, 2025" is two numbers in
// both languages and 0.5 matches 0,5.
const reasonNums = (t) =>
  (t.match(/\d+(?:[.,]\d+|[\u00a0 ]\d{3})*/g) || [])
    .map((n) => n.replace(/[.,\u00a0 ]/g, ""))
    .sort()
    .join("|");
const FRENCH_WORD =
  /\b(le|la|les|un|une|des|du|de|est|sont|par|pour|dans|avec|sur|aux|et|ou|qui|que|ne|pas|plus|son|ses|cette|leur|sans|donc|chiffres?|presse|entreprise|source|sources)\b/i;
for (const e of [...store.entries, ...manual]) {
  const en = e.confidence_reason || "";
  const fr = (e.confidence_reason_fr || "").trim();
  let prose = en;
  for (const f of fragments) prose = prose.split(f).join(" ");
  if (prose.replace(/[\s.,;:()]/g, "") && !fr) {
    failures++;
    console.error(
      `\u2717 ${e.id}: confidence_reason is curator prose with no confidence_reason_fr, so a French reader is shown English`,
    );
    continue;
  }
  if (!fr) continue;
  if (reasonNums(en) !== reasonNums(fr)) {
    failures++;
    console.error(
      `\u2717 ${e.id}: confidence_reason_fr says different numbers than the English (EN [${reasonNums(en)}] FR [${reasonNums(fr)}])`,
    );
  }
  if (fr === en.trim() || !FRENCH_WORD.test(fr)) {
    failures++;
    console.error(`\u2717 ${e.id}: confidence_reason_fr does not read as French`);
  }
}

// The department and the industry are free text in English, and both are
// shown on a fiche: in the facts row, and inside the French takeaway line
// ("sur le périmètre Customer service", which 482 fiches read like). Their
// French lives in the store because the engine invents new values on nearly
// every run, so every engine entry has to carry it. Cases added by hand
// through /admin are not checked here: they are typed into a French form and
// fall back to that text in both languages.
const labelsSrc = fs.readFileSync(path.join(ROOT, "src", "lib", "labels.ts"), "utf8");
const sameFrom = labelsSrc.indexOf("export const SAME_IN_BOTH");
const sameInBoth = new Set(
  [...labelsSrc.slice(sameFrom, labelsSrc.indexOf("];", sameFrom)).matchAll(/"([^"]+)"/g)].map((m) => m[1]),
);
if (sameFrom < 0 || sameInBoth.size < 5) {
  failures++;
  console.error("\u2717 src/lib/labels.ts: SAME_IN_BOTH could not be read, so the label check below is blind");
}
for (const e of store.entries) {
  for (const field of ["department", "industry"]) {
    const en = (e[field] || "").trim();
    if (!en) continue;
    const fr = (e[`${field}_fr`] || "").trim();
    if (!fr) {
      failures++;
      console.error(`\u2717 ${e.id}: ${field} "${en}" has no ${field}_fr, so a French reader is shown English`);
      continue;
    }
    if (fr === en && !sameInBoth.has(en)) {
      failures++;
      console.error(
        `\u2717 ${e.id}: ${field}_fr repeats the English "${en}"; add it to SAME_IN_BOTH in src/lib/labels.ts if that really is the French`,
      );
    }
  }
}

// The reported outcomes are read out twice on a fiche, in the "Reported
// outcomes" list and in the third takeaway line ("Résultat rapporté : 40 %
// de moins (Temps de contrôle qualité)"), and both halves were stored in
// English only. The metric is prose and always has a French form; the value
// often is not ("42%", "3.7x", "more than 1,000"), so its French is required
// only when it carries a word. Numbers are the invariant a translation must
// not touch, in either notation, so they are compared both ways: 0,5 is 0.5
// and 20 000 is 20,000, but "Apr 17, 2025" stays two numbers.
const outcomeNums = (s) =>
  (s.match(/\d+(?:[.,]\d+|[\u00a0 ]\d{3})*/g) || [])
    .map((n) => n.replace(/[.,\u00a0 ]/g, ""))
    .sort()
    .join("|");
// A value needs a French when a French reader would otherwise read English.
// This used to ask for three letters, which is narrower than the question: "up
// to 50%", "up 40%", "2,000 to 4,000" and "76% vs 72%" have no three-letter
// word and shipped untranslated, and so did 180 values carrying no word at all
// but written in English notation -- French puts a space before the percent
// sign (99 of the 99 stored French values do), a space in the thousands (105
// do), a comma on the decimal, and the currency after the amount. So two
// letters is a word, and English notation needs a French form too.
const VALUE_NEEDS_FR = /[A-Za-z]{2,}|\d%|\d,\d{3}|\d\.\d|[$€]/;
for (const e of store.entries) {
  for (const [i, o] of (e.reported_outcomes || []).entries()) {
    const pairs = [
      ["metric", o.metric, o.metric_fr, true],
      ["value", o.value, o.value_fr, VALUE_NEEDS_FR.test(o.value || "")],
    ];
    for (const [field, en, fr, required] of pairs) {
      if (!(en || "").trim()) continue;
      if (!(fr || "").trim()) {
        if (!required) continue;
        failures++;
        console.error(
          `\u2717 ${e.id}: reported_outcomes[${i}].${field} "${en}" has no ${field}_fr, so a French reader is shown English`,
        );
        continue;
      }
      if (outcomeNums(en) !== outcomeNums(fr)) {
        failures++;
        console.error(
          `\u2717 ${e.id}: reported_outcomes[${i}].${field}_fr does not carry the same numbers as the English\n    EN ${en}\n    FR ${fr}`,
        );
      }
    }
    // A metric is prose: the same string in both languages means it was left
    // untranslated, unless the word is one the two languages share, which is
    // the same list the labels above are checked against. A value may
    // legitimately repeat ("43 minutes"), so it is not checked here.
    const metric = (o.metric || "").trim();
    if (metric && (o.metric_fr || "").trim() === metric && !sameInBoth.has(metric)) {
      failures++;
      console.error(
        `\u2717 ${e.id}: reported_outcomes[${i}].metric_fr repeats the English "${metric}"; add it to SAME_IN_BOTH in src/lib/labels.ts if that really is the French`,
      );
    }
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

// French notation, in every French field that carries a figure.
//
// The store held both conventions at once. coda.basis_fr wrote the percent
// glued to the digit 66 times and spaced 41 times, and wrote magnitudes both
// "70M" and "100 M de clients"; Naranja X printed the same figure as
// "plus de 80 %" in its use_case_fr and "plus de 80%" in its basis_fr, on one
// page. French puts a space before the percent sign and before a magnitude
// unit, a comma on the decimal and a space in the thousands, and says
// "contre", not "vs". The English notation is what a value_fr falls back to
// when it is missing, so this is the same defect as a missing translation.
//
// A number written the English way in a French field is therefore a failure,
// not a style. "140K" is not caught: JPMorgan writes it that way in both
// languages, and changing one side alone would break the number parity the
// check above enforces.
const FR_NOTATION = [
  [/\d%/, 'a percent sign glued to the digit (French puts a space before it)'],
  [/\d(?:Md|M)\b/, 'a magnitude unit glued to the digit (French puts a space before it)'],
  [/\d,\d{3}(?!\d)/, 'an English thousands comma (French uses a space, and a comma is its decimal)'],
  [/\s\bvs\.?\s/i, '"vs" (French says "contre")'],
  [/\bup to\b/i, '"up to" (French says "jusqu\'à")'],
];
for (const e of [...store.entries, ...manual]) {
  const fields = [
    ["use_case_fr", e.use_case_fr],
    ["confidence_reason_fr", e.confidence_reason_fr],
    ["coda.basis_fr", e.coda?.basis_fr],
    ...(e.reported_outcomes || []).flatMap((o, i) => [
      [`reported_outcomes[${i}].metric_fr`, o.metric_fr],
      [`reported_outcomes[${i}].value_fr`, o.value_fr],
    ]),
  ];
  for (const [name, v] of fields) {
    if (!v) continue;
    for (const [re, what] of FR_NOTATION) {
      const m = v.match(re);
      if (m) {
        failures++;
        console.error(`\u2717 ${e.id}: ${name} contains ${what}: "${m[0]}" in \u2026${v.slice(Math.max(0, m.index - 30), m.index + 30)}\u2026`);
      }
    }
  }
}

// The use_case is the longest prose on a fiche, shown again on the Explorer
// cards and in the weekly digest, and it was stored in English only: a French
// reader opened 676 fiches whose first paragraph was English. The French is
// now a store field, so it is checked like the rest: same numbers in either
// notation, reads as French, is not the English copied across, and carries an
// accent once it is long enough that accent-free French does not happen.
// Hand-added cases are exempt, as above: their form is French already.
for (const e of store.entries) {
  const en = (e.use_case || "").trim();
  if (!en) continue;
  const fr = (e.use_case_fr || "").trim();
  if (!fr) {
    failures++;
    console.error(`\u2717 ${e.id}: use_case has no use_case_fr, so a French reader is shown the English paragraph`);
    continue;
  }
  if (outcomeNums(en) !== outcomeNums(fr)) {
    failures++;
    console.error(
      `\u2717 ${e.id}: use_case_fr does not carry the same numbers as the English (EN [${outcomeNums(en)}] FR [${outcomeNums(fr)}])`,
    );
  }
  if (fr === en || !FRENCH_WORD.test(fr)) {
    failures++;
    console.error(`\u2717 ${e.id}: use_case_fr does not read as French`);
  }
  if (fr.length >= 120 && !ACCENT.test(fr)) {
    failures++;
    console.error(`\u2717 ${e.id}: use_case_fr is a paragraph of French with no accented character in it`);
  }
}

// The Industry and Function filters do not read the stored strings: 384
// industries and 354 departments for 676 fiches are too many to put in a
// select, so src/lib/taxonomy.ts folds them into about twenty groups with a
// table of substring rules. A table like that is a guess, and the engine
// invents a new value on nearly every run, so the guess is measured here:
// every value that no rule recognises is named, and the build fails once the
// catch-all group holds more than a twentieth of the index, which is the
// point at which "Other industries" stops being an edge case and the filter
// stops describing the catalogue. The rules are read out of the TypeScript
// because a worker-free Node script cannot import it.
const taxonomySrc = fs.readFileSync(path.join(ROOT, "src", "lib", "taxonomy.ts"), "utf8");
const ruleTable = (name) => {
  const body = taxonomySrc.match(new RegExp(`const ${name}: Rule\\[\\] = \\[([\\s\\S]*?)\\n\\];`));
  if (!body) return null;
  const rules = [];
  for (const line of body[1].split("\n")) {
    const m = line.match(/^\s*\[\/(.*)\/([a-z]*), "(\w+)"\],?\s*$/);
    if (m) rules.push([new RegExp(m[1], m[2]), m[3]]);
  }
  return rules.length ? rules : null;
};
const TAXONOMIES = [
  ["industry", "INDUSTRY_RULES", (e) => e.industry],
  ["department", "FUNCTION_RULES", (e) => e.department],
];
for (const [field, table, read] of TAXONOMIES) {
  const rules = ruleTable(table);
  if (!rules) {
    failures++;
    console.error(`\u2717 src/lib/taxonomy.ts: ${table} could not be read, so the ${field} filter is unchecked`);
    continue;
  }
  const unclassified = new Map();
  let classified = 0;
  for (const e of [...store.entries, ...manual]) {
    const v = (read(e) || "").trim();
    if (!v) continue;
    classified++;
    if (!rules.some(([re]) => re.test(v))) unclassified.set(v, (unclassified.get(v) ?? 0) + 1);
  }
  const n = [...unclassified.values()].reduce((a, b) => a + b, 0);
  if (!n) continue;
  const shown = [...unclassified.keys()].sort().slice(0, 20).map((v) => `"${v}"`).join(", ");
  const line = `${n} of ${classified} ${field} values match no rule in ${table}: ${shown}${unclassified.size > 20 ? ", …" : ""}`;
  if (n > classified / 20) {
    failures++;
    console.error(`\u2717 ${line} — add rules in src/lib/taxonomy.ts`);
  } else {
    console.warn(`! ${line}`);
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
