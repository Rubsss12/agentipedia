// Agentipedia data model + the one rule that governs every entry.
//
// An entry is valid only when BOTH are named and verifiable:
//   1. the company that deploys the agent (a real, identifiable organization), and
//   2. the specific named solution powering it.
// Everything in this module is deterministic code, the model that proposes
// candidates never gets to decide what enters the store.
//
// Second collection, the documented exception: entries with
// solution_named === false record deployments whose existence is certain
// (named company + at least one NON-marketing source) but whose agent has no
// public product name. The solution_name then holds an "Unnamed …" descriptor,
// never a guessed brand. Everything else about the rule still applies.

export const REGIONS = [
  "North America",
  "Latin America",
  "Europe",
  "Middle East",
  "Africa",
  "South Asia",
  "East Asia",
  "Southeast Asia",
  "Oceania",
  "Antarctica",
];

export const SOURCE_TYPES = [
  "company_official",
  "earnings_call",
  "news_media",
  "conference_talk",
  "vendor_case_study",
  "press_release",
  "other",
];

export const DEPLOYMENT_STAGES = ["pilot", "production", "announced", "unknown"];

// CODA (HUB Institute strategic matrix), two measured axes per entry:
//   observed: autonomy ladder 1..4 (N1 proposes, N2 prepares - answering is
//     not executing, N3 executes and commits, N4 transacts end to end),
//     capped at 2 when only vendor marketing attests the autonomy;
//   chain + links: the entry's 10-maillon value-chain frieze and one status
//     per maillon (0 none, 1 partial, 2 full) - scope, declared level and
//     quadrant are derived by the site (declared = min(observed, locks)).
// Analytical placement, not a claim from the source.
export const CODA_CHAINS = [
  "care", "commerce", "achats", "fonctions", "pilotage", "ops", "fraude",
  "revenue", "claims", "soin", "delivery", "science", "public", "supply", "vente",
];
export const CODA_LOCKS = ["data", "mandate", "supervision", "compliance"];

// Canonical sector taxonomy, the library's shelves. Every entry belongs to
// exactly one sector; `industry` stays as the finer free-text descriptor.
export const SECTORS = [
  "Financial Services",
  "Insurance",
  "Healthcare, Life Sciences & Luxury",
  "Retail & E-commerce",
  "Consumer Goods & Manufacturing",
  "Automotive & Mobility",
  "Technology & Software",
  "Telecommunications",
  "Media & Entertainment",
  "Travel & Transportation",
  "Hospitality & Food",
  "Energy & Utilities",
  "Public Sector & Education",
  "Professional & Business Services",
];

// Source types that count as marketing. When an entry's evidence is ONLY
// marketing, confidence is capped at 0.5 and metrics stay "claimed".
export const MARKETING_SOURCE_TYPES = ["vendor_case_study", "press_release"];
export const VENDOR_CONFIDENCE_CAP = 0.5;

// Phrases that mark a company name as generic / anonymized. Matched against
// the normalized full name, not substrings of real brands.
const GENERIC_COMPANY_PATTERNS = [
  // "one" only when it opens a generic descriptor ("one major telco"), never
  // as the first word of a real brand such as One New Zealand or One Medical.
  /^one\s+(of|such|large|major|leading|big|global|top|unnamed|undisclosed)\b/i,
  /\b(unnamed|undisclosed|anonymous|confidential|stealth)\b/i,
  /\b(leading|major|large|big|global|top|fortune\s*\d+)\s+(retailer|bank|insurer|airline|telco|telecom|company|brand|manufacturer|firm|enterprise|player|operator)s?\b/i,
  /^(retailer|bank|insurer|airline|telco|company|enterprise|client|customer|organization|organisation)s?$/i,
];

// Solution names that are generic technology descriptions, not named products.
// Compared as the WHOLE normalized name (a real product containing one of
// these words, e.g. "Bank of America Erica", is fine).
const GENERIC_SOLUTION_NAMES = new Set([
  "chatbot", "a chatbot", "ai chatbot", "bot", "voicebot", "voice bot",
  "ai", "an ai", "gen ai", "genai", "generative ai", "artificial intelligence",
  "llm", "an llm", "large language model", "foundation model",
  "ai agent", "an ai agent", "ai agents", "agent", "agents", "agentic ai",
  "autonomous agent", "autonomous agents", "multi-agent system",
  "ai assistant", "virtual assistant", "digital assistant", "assistant",
  "conversational ai", "copilot", "a copilot", "ai copilot",
  "machine learning", "ml model", "custom model", "custom llm",
  "in-house ai", "in-house tool", "internal tool", "internal ai",
  "proprietary ai", "proprietary model", "automation", "rpa",
  "customer service ai", "support bot", "ai platform", "ai solution",
  "ai system", "ai tool",
]);

const GENERIC_SOLUTION_PATTERNS = [
  /^(an?|the|its|their|own|new)\s+(ai|genai|generative|internal|in-house|proprietary|custom|conversational|virtual|autonomous)\b/i,
  /^(unnamed|undisclosed|unspecified|internal|in-house|homegrown|custom-built)\b/i,
];

export function normalizeName(s) {
  return String(s ?? "").trim().replace(/\s+/g, " ");
}

// The article case, which no regexp states cleanly. "A retailer", "a large
// retailer" and "a European bank" are anonymizations; "The Home Depot", "The
// Coca-Cola Company" and "The Walt Disney Company" are organizations. The
// difference is not the article, it is whether a brand word sits between the
// article and the noun. The rule used to be a bare /^(a|an|the)\s/, and
// data/rejections.json records the six real organizations it threw out: The
// Home Depot, The New York Times, The Guardian, The Adecco Group, The All
// England Lawn Tennis Club (Wimbledon) and The University of Texas at Austin.
const ARTICLES = new Set(["a", "an", "the", "some", "several", "many"]);
const GENERIC_NOUNS = new Set([
  "retailer", "bank", "insurer", "airline", "telco", "telecom", "company",
  "brand", "manufacturer", "firm", "enterprise", "player", "operator",
  "client", "customer", "organization", "organisation", "institution",
  "provider", "business", "startup", "vendor", "chain", "carrier",
]);
// Words that can stand between the article and the noun without naming
// anybody. Anything else there is taken for a brand.
const VAGUE_QUALIFIERS = new Set([
  "big", "large", "major", "leading", "global", "top", "multinational",
  "international", "national", "regional", "european", "american", "asian",
  "african", "nordic", "latin", "us", "uk", "eu", "unnamed", "undisclosed",
  "anonymous", "confidential", "well-known", "little-known", "lesser-known",
  "mid-sized", "medium-sized", "multi-national", "high-profile", "fortune",
  "500", "100", "known", "certain", "prominent", "household", "french",
  "german", "british", "japanese", "chinese", "indian", "australian",
]);

function isAnonymizedByArticle(name) {
  const words = name.split(" ");
  if (words.length < 2 || !ARTICLES.has(words[0].toLowerCase())) return false;
  const rest = words.slice(1);
  const noun = rest[rest.length - 1].toLowerCase().replace(/s$/, "");
  if (!GENERIC_NOUNS.has(noun)) return false;
  return rest.slice(0, -1).every((w) => VAGUE_QUALIFIERS.has(w.toLowerCase()));
}

export function isGenericCompany(name) {
  const n = normalizeName(name);
  if (n.length < 2) return true;
  if (isAnonymizedByArticle(n)) return true;
  return GENERIC_COMPANY_PATTERNS.some((re) => re.test(n));
}

export function isGenericSolution(name) {
  const n = normalizeName(name).toLowerCase();
  if (n.length < 2) return true;
  if (GENERIC_SOLUTION_NAMES.has(n)) return true;
  return GENERIC_SOLUTION_PATTERNS.some((re) => re.test(n));
}

export function isValidHttpUrl(u) {
  try {
    const url = new URL(String(u));
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

// Normalize a URL for comparing "cited" against "actually retrieved".
export function normalizeUrl(u) {
  try {
    const url = new URL(String(u));
    url.hash = "";
    for (const p of [...url.searchParams.keys()]) {
      if (/^(utm_|fbclid|gclid|mc_cid|mc_eid|ref$)/.test(p)) url.searchParams.delete(p);
    }
    let s = url.toString();
    if (s.endsWith("/")) s = s.slice(0, -1);
    return s.toLowerCase();
  } catch {
    return String(u).trim().toLowerCase();
  }
}

export function slugify(s) {
  return normalizeName(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function makeEntryId(company, solution) {
  return `${slugify(company)}--${slugify(solution)}`;
}

function isIsoDate(s) {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
}

/**
 * Validate a candidate entry against the rule and the schema.
 * @param {object} e - candidate entry
 * @param {object} [opts]
 * @param {Set<string>|null} [opts.retrievedUrls] - normalized URLs actually
 *   retrieved by live search during this run. When provided, every cited
 *   source URL must be in this set, a citation the run never saw is treated
 *   as fabricated and rejects the entry.
 * @param {boolean} [opts.allowNoSources] - lets an entry through with no
 *   source at all. Only for the one published exception: a case handed to the
 *   HUB Institute by the company itself, labelled "client source" on the
 *   fiche so a reader knows there is no public trace. The curation engine
 *   never sets this: a fiche it discovers with no source is a rejected fiche.
 * @returns {{ok: boolean, errors: string[]}}
 */
export function validateEntry(e, opts = {}) {
  const errors = [];
  const retrievedUrls = opts.retrievedUrls ?? null;
  const allowNoSources = opts.allowNoSources === true;

  if (!e || typeof e !== "object") return { ok: false, errors: ["not an object"] };

  const unnamed = e.solution_named === false;

  // --- The rule, field 1: a real, named company (both collections) ---
  const company = normalizeName(e.company);
  if (!company) errors.push("company missing");
  else if (isGenericCompany(company)) errors.push(`company "${company}" is generic/anonymized, not a named organization`);

  // --- The rule, field 2 ---
  const solution = normalizeName(e.solution_name);
  if (unnamed) {
    // Unnamed collection: the descriptor must declare itself unnamed and must
    // not smuggle in a guessed brand. Evidence bar is stricter below.
    if (!solution) errors.push("solution_name (descriptor) missing");
    else if (!/^Unnamed\s+\S/.test(solution)) {
      errors.push(`unnamed entries must use an "Unnamed …" descriptor as solution_name, got "${solution}"`);
    }
    if (typeof e.solution_named !== "boolean") errors.push("solution_named must be boolean");
  } else {
    if (!solution) errors.push("solution_name missing");
    else if (isGenericSolution(solution)) errors.push(`solution_name "${solution}" is a generic technology description, not a named product`);
  }

  // --- Geography ---
  if (!REGIONS.includes(e.region)) errors.push(`region "${e.region}" not one of: ${REGIONS.join(", ")}`);
  if (!normalizeName(e.company_country)) errors.push("company_country missing");

  // --- Library shelf ---
  if (!SECTORS.includes(e.sector)) errors.push(`sector "${e.sector}" not one of: ${SECTORS.join(", ")}`);

  // --- Descriptive fields (use_case required; others may stay empty rather than guessed) ---
  if (!normalizeName(e.use_case)) errors.push("use_case missing");
  if (typeof e.vendor !== "string") errors.push("vendor must be a string (may be empty when unknown)");
  if (typeof e.department !== "string") errors.push("department must be a string (may be empty)");
  if (typeof e.industry !== "string") errors.push("industry must be a string (may be empty)");
  if (!DEPLOYMENT_STAGES.includes(e.deployment_stage)) errors.push(`deployment_stage "${e.deployment_stage}" not one of: ${DEPLOYMENT_STAGES.join(", ")}`);
  if (e.coda !== undefined) {
    const c = e.coda;
    if (typeof c !== "object" || c === null) errors.push("coda must be an object (chain, links, observed, locks, basis_en, basis_fr)");
    else {
      if (!CODA_CHAINS.includes(c.chain)) errors.push(`coda.chain "${c.chain}" not one of: ${CODA_CHAINS.join(", ")}`);
      if (!Array.isArray(c.links) || c.links.length !== 10 || c.links.some((v) => ![0, 1, 2].includes(v)))
        errors.push("coda.links must be 10 statuses of 0|1|2");
      else if (!c.links.some((v) => v > 0)) errors.push("coda.links must instrument at least one maillon");
      if (![1, 2, 3, 4].includes(c.observed)) errors.push("coda.observed must be 1..4");
      if (!Array.isArray(c.locks) || c.locks.some((k) => !CODA_LOCKS.includes(k)))
        errors.push(`coda.locks must be a subset of: ${CODA_LOCKS.join(", ")}`);
      if (!normalizeName(c.basis_en) || !normalizeName(c.basis_fr)) errors.push("coda.basis_en / basis_fr missing (the proof line)");
    }
  }

  // --- Evidence: no source, no entry ---
  if (!Array.isArray(e.sources) || e.sources.length === 0) {
    if (!allowNoSources) errors.push("no sources, no source, no entry");
  } else {
    e.sources.forEach((s, i) => {
      if (!isValidHttpUrl(s?.url)) errors.push(`sources[${i}].url invalid`);
      else if (retrievedUrls && !retrievedUrls.has(normalizeUrl(s.url))) {
        errors.push(`sources[${i}].url was not retrieved by live search this run (possible fabrication): ${s.url}`);
      }
      if (!normalizeName(s?.title)) errors.push(`sources[${i}].title missing`);
      if (!normalizeName(s?.publisher)) errors.push(`sources[${i}].publisher missing`);
      if (!SOURCE_TYPES.includes(s?.source_type)) errors.push(`sources[${i}].source_type "${s?.source_type}" invalid`);
      if (!isIsoDate(s?.retrieved_date)) errors.push(`sources[${i}].retrieved_date must be YYYY-MM-DD`);
    });
  }

  // --- Outcomes: optional, but each one must carry its provenance ---
  if (!Array.isArray(e.reported_outcomes)) {
    errors.push("reported_outcomes must be an array (empty when none reported)");
  } else {
    e.reported_outcomes.forEach((o, i) => {
      if (!normalizeName(o?.metric)) errors.push(`reported_outcomes[${i}].metric missing`);
      if (!normalizeName(String(o?.value ?? ""))) errors.push(`reported_outcomes[${i}].value missing`);
      if (!SOURCE_TYPES.includes(o?.source_type)) errors.push(`reported_outcomes[${i}].source_type invalid`);
      // Optional, but when present it must be a real boolean: a target
      // recorded as if it were a measurement is the one error this field
      // exists to prevent.
      if (o?.forecast !== undefined && typeof o.forecast !== "boolean") {
        errors.push(`reported_outcomes[${i}].forecast must be a boolean when present`);
      }
      // Same reasoning for the second exclusion: a figure measured on another
      // model, an earlier proof of concept or a wider programme counts as this
      // deployment's result unless something says otherwise.
      if (o?.off_deployment !== undefined && typeof o.off_deployment !== "boolean") {
        errors.push(`reported_outcomes[${i}].off_deployment must be a boolean when present`);
      }
      // A figure cannot be both an intention about the future and a
      // measurement that belongs to something else.
      if (o?.forecast === true && o?.off_deployment === true) {
        errors.push(`reported_outcomes[${i}] cannot be both forecast and off_deployment`);
      }
    });
  }

  // --- Dates, confidence ---
  if (!isIsoDate(e.first_seen_date)) errors.push("first_seen_date must be YYYY-MM-DD");
  if (typeof e.confidence !== "number" || e.confidence < 0 || e.confidence > 1) {
    errors.push("confidence must be a number in [0,1]");
  } else if (onlyMarketingSources(e) && e.confidence > VENDOR_CONFIDENCE_CAP) {
    errors.push(`confidence ${e.confidence} exceeds ${VENDOR_CONFIDENCE_CAP} but every source is vendor marketing`);
  }
  if (!normalizeName(e.confidence_reason)) errors.push("confidence_reason missing");

  // --- Unnamed collection: stricter evidence bar ---
  // A deployment without a public name only enters the catalog when its
  // existence does not rest on marketing alone: require at least one
  // company_official / earnings_call / news_media / conference_talk source.
  if (unnamed && Array.isArray(e.sources) && e.sources.length > 0 && onlyMarketingSources(e)) {
    errors.push("unnamed entries require at least one non-marketing source (company_official, earnings_call, news_media or conference_talk)");
  }

  // --- id ---
  const expectedId = makeEntryId(company || "x", solution || "x");
  if (e.id !== expectedId) errors.push(`id must be "${expectedId}" (company+solution slug), got "${e.id}"`);

  return { ok: errors.length === 0, errors };
}

// The format of a source and who published it are two questions, and the cap
// is about the second. Six fiches were sourced to Alphabet's own Q2 2026
// earnings letter naming them as Gemini Enterprise customers, typed
// earnings_call, and one to a Salesforce press release plus a Salesforce+
// episode, typed conference_talk; by format none was vendor marketing, so all
// seven escaped this test while their own confidence_reason said "vendor-
// stated", "the vendor naming the client", "Salesforce-authored". So a source
// published by the vendor counts as vendor marketing whatever its format.
// src/lib/types.ts carries the same rule for the site; they have to agree.
function publishedByVendor(e, publisher) {
  const words = String(publisher ?? "").toLowerCase().match(/[a-z0-9]{4,}/g) ?? [];
  if (!words.length) return false;
  const vendor = String(e.vendor ?? "").toLowerCase();
  const company = String(e.company ?? "").toLowerCase();
  const solution = String(e.solution_name ?? "").toLowerCase();
  return words.some((w) => vendor.includes(w) && !company.includes(w) && !solution.includes(w));
}

export function onlyMarketingSources(e) {
  return Array.isArray(e.sources) && e.sources.length > 0 &&
    e.sources.every((s) => MARKETING_SOURCE_TYPES.includes(s?.source_type) || publishedByVendor(e, s?.publisher));
}

// Enforce the marketing cap instead of rejecting: called before validation on
// engine-extracted candidates so an otherwise-good vendor-sourced entry is
// kept at capped confidence rather than thrown away.
export function applyConfidencePolicy(e) {
  if (typeof e.confidence === "number" && onlyMarketingSources(e) && e.confidence > VENDOR_CONFIDENCE_CAP) {
    const capped = {
      ...e,
      confidence: VENDOR_CONFIDENCE_CAP,
      confidence_reason: normalizeName(
        `${e.confidence_reason ?? ""} Capped at ${VENDOR_CONFIDENCE_CAP}: only vendor marketing sources.`,
      ),
    };
    // A fiche that carries its own French paragraph gets the note in French
    // too. The page reads confidence_reason_fr instead of confidence_reason
    // for a French reader, so a note appended only to the English one would
    // be invisible to exactly the reader the cap is meant to warn.
    if (normalizeName(e.confidence_reason_fr ?? "")) {
      capped.confidence_reason_fr = normalizeName(
        `${e.confidence_reason_fr} Plafonné à ${String(VENDOR_CONFIDENCE_CAP).replace(".", ",")} : uniquement des sources marketing éditeur.`,
      );
    }
    return capped;
  }
  return e;
}
