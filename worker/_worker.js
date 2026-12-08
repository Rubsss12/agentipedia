/**
 * Cloudflare Pages worker for agentipedia.
 *
 * Everything is served statically except POST /api/add-case, which lets the
 * team add a use case by hand from /admin on the site. The handler validates
 * the draft against the same rule as the curation engine, then commits it to
 * data/manual-cases.json on GitHub, which triggers the deploy workflow, so the
 * fiche is live a couple of minutes later.
 *
 * Manual cases go to their own file because data/entries.json is over GitHub's
 * 1MB Contents API limit; the site and the artifact merge both at build time.
 *
 * Required environment variables (Cloudflare Pages → Settings → Variables,
 * both encrypted):
 *   ADD_CASE_PASSWORD  shared password the form asks for
 *   GITHUB_TOKEN       fine-grained PAT with Contents: read & write on the repo
 * Optional: GITHUB_REPO (default "Rubsss12/agentipedia").
 */

const FILE = "data/manual-cases.json";
const SECTORS = ["Financial Services","Insurance","Healthcare, Life Sciences & Luxury","Retail & E-commerce","Consumer Goods & Manufacturing","Automotive & Mobility","Technology & Software","Telecommunications","Media & Entertainment","Travel & Transportation","Hospitality & Food","Energy & Utilities","Public Sector & Education","Professional & Business Services"];
const REGIONS = ["North America","Latin America","Europe","Middle East","Africa","South Asia","East Asia","Southeast Asia","Oceania","Antarctica"];
const STAGES = ["pilot","production","announced","unknown"];
const STYPES = ["company_official","earnings_call","news_media","conference_talk","vendor_case_study","press_release","other"];
const CHAINS = ["care","commerce","achats","fonctions","pilotage","ops","fraude","revenue","claims","soin","delivery","science","public","supply","vente"];
const LOCKS = ["data","mandate","supervision","compliance"];
const MARKETING = new Set(["vendor_case_study","press_release"]);

// The rule's first two fields, copied from engine/schema.mjs because a worker
// cannot import from the build. `npm run validate` fails when the two copies
// drift. Without them the form could commit "a large retailer" running "a
// chatbot": the form would report success, and the build would then fail on a
// commit already pushed to main.
const GENERIC_COMPANY_PATTERNS = [
  // "one" only when it opens a generic descriptor ("one major telco"), never
  // as the first word of a real brand such as One New Zealand or One Medical.
  /^one\s+(of|such|large|major|leading|big|global|top|unnamed|undisclosed)\b/i,
  /\b(unnamed|undisclosed|anonymous|confidential|stealth)\b/i,
  /\b(leading|major|large|big|global|top|fortune\s*\d+)\s+(retailer|bank|insurer|airline|telco|telecom|company|brand|manufacturer|firm|enterprise|player|operator)s?\b/i,
  /^(retailer|bank|insurer|airline|telco|company|enterprise|client|customer|organization|organisation)s?$/i,
];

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

const isGenericCompany = (name) => {
  const n = clean(name).replace(/\s+/g, " ");
  if (n.length < 2) return true;
  if (isAnonymizedByArticle(n)) return true;
  return GENERIC_COMPANY_PATTERNS.some((re) => re.test(n));
};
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

const isGenericSolution = (name) => {
  const n = clean(name).toLowerCase();
  if (!n) return false;
  if (GENERIC_SOLUTION_NAMES.has(n)) return true;
  return GENERIC_SOLUTION_PATTERNS.some((re) => re.test(n));
};

// The custom domain sits behind the hubinstitute.com bot challenge, which
// answers API calls with an HTML interstitial instead of letting them through.
// The form therefore posts to the pages.dev origin, so /api/ needs CORS.
const ALLOWED_ORIGINS = [
  "https://agentipedia.hubinstitute.com",
  "https://agentipedia.pages.dev",
];

function corsHeaders(request) {
  const origin = request.headers.get("origin") || "";
  const allowed = ALLOWED_ORIGINS.includes(origin)
    || /^https:\/\/[0-9a-f]+\.agentipedia\.pages\.dev$/.test(origin);
  return allowed
    ? {
        "access-control-allow-origin": origin,
        "access-control-allow-methods": "POST, OPTIONS",
        "access-control-allow-headers": "content-type",
        "access-control-max-age": "86400",
        vary: "origin",
      }
    : {};
}

const json = (obj, status = 200, request = null) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      // The form reads this answer as JSON; nothing should ever sniff it into
      // something a browser would run.
      "x-content-type-options": "nosniff",
      ...(request ? corsHeaders(request) : {}),
    },
  });

const clean = (v) => (typeof v === "string" ? v.trim() : "");

function slug(s) {
  return clean(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

/** Same rule as engine/schema.mjs: named company, named solution, real source. */
function validate(d) {
  const errors = [];
  if (!clean(d.company)) errors.push("L'entreprise est obligatoire.");
  else if (isGenericCompany(d.company))
    errors.push(`« ${clean(d.company)} » n'est pas une entreprise nommée. L'index ne prend pas « un grand distributeur ».`);
  if (!clean(d.solution_name)) errors.push("Le nom de l'agent est obligatoire.");
  else if (isGenericSolution(d.solution_name))
    errors.push(`« ${clean(d.solution_name)} » décrit une technologie, pas un produit nommé. L'index ne prend pas « un chatbot ».`);
  if (!clean(d.company_country)) errors.push("Le pays est obligatoire.");
  if (!clean(d.use_case)) errors.push("La description de ce que fait l'agent est obligatoire.");
  if (!SECTORS.includes(d.sector)) errors.push("Secteur invalide.");
  if (!REGIONS.includes(d.region)) errors.push("Région invalide.");
  if (!STAGES.includes(d.deployment_stage)) errors.push("Stade invalide.");

  // La source est facultative : une fiche transmise par l'équipe peut être
  // publiée sans trace publique. Si une source est fournie, elle doit être
  // complète et valide.
  const sources = Array.isArray(d.sources) ? d.sources : [];
  sources.forEach((s, i) => {
    let ok = false;
    try { const u = new URL(s?.url); ok = u.protocol === "http:" || u.protocol === "https:"; } catch { ok = false; }
    if (!ok) errors.push(`Source ${i + 1} : l'URL est invalide.`);
    if (!clean(s?.title)) errors.push(`Source ${i + 1} : le titre est obligatoire.`);
    if (!clean(s?.publisher)) errors.push(`Source ${i + 1} : l'éditeur est obligatoire.`);
    if (!STYPES.includes(s?.source_type)) errors.push(`Source ${i + 1} : type invalide.`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s?.retrieved_date || "")) errors.push(`Source ${i + 1} : date au format AAAA-MM-JJ.`);
  });

  if (d.coda) {
    const c = d.coda;
    if (!CHAINS.includes(c.chain)) errors.push("Chaîne CODA invalide.");
    if (!Array.isArray(c.links) || c.links.length !== 10 || c.links.some((n) => ![0, 1, 2].includes(n)))
      errors.push("Les maillons doivent être 10 valeurs 0, 1 ou 2.");
    else if (!c.links.some((n) => n > 0)) errors.push("Au moins un maillon doit être instrumenté.");
    if (![1, 2, 3, 4].includes(c.observed)) errors.push("L'autonomie observée doit être 1 à 4.");
    if (!Array.isArray(c.locks) || c.locks.some((k) => !LOCKS.includes(k))) errors.push("Verrous invalides.");
    if (!clean(c.basis_fr)) errors.push("La ligne de preuve CODA est obligatoire.");
  }
  return errors;
}

/** Build the stored entry from a validated draft. */
function toEntry(d) {
  const sources = d.sources.map((s) => ({
    url: clean(s.url), title: clean(s.title), publisher: clean(s.publisher),
    source_type: s.source_type, retrieved_date: s.retrieved_date,
  }));
  const unsourced = sources.length === 0;
  const onlyMarketing = !unsourced && sources.every((s) => MARKETING.has(s.source_type));
  const e = {
    id: `${slug(d.company)}--${slug(d.solution_name)}`,
    company: clean(d.company), company_country: clean(d.company_country),
    region: d.region, sector: d.sector,
    industry: clean(d.industry), department: clean(d.department),
    solution_name: clean(d.solution_name), vendor: clean(d.vendor),
    use_case: clean(d.use_case), deployment_stage: d.deployment_stage,
    reported_outcomes: Array.isArray(d.reported_outcomes)
      ? d.reported_outcomes.filter((o) => clean(o?.metric) && clean(o?.value))
          .map((o) => ({ metric: clean(o.metric), value: clean(o.value), source_type: o.source_type || (sources[0] && sources[0].source_type) || "other" }))
      : [],
    first_seen_date: new Date().toISOString().slice(0, 10),
    sources,
    confidence: unsourced || onlyMarketing ? 0.5 : 0.75,
    confidence_reason: unsourced
      ? "Source client : transmis au HUB Institute par l'entreprise, sans source publique à ce jour."
      : onlyMarketing
        ? "Ajoutée à la main par l'équipe HUB Institute ; sources marketing uniquement, confiance plafonnée."
        : "Ajoutée à la main par l'équipe HUB Institute, sur la base des sources citées.",
    provenance: "manual",
  };
  if (d.coda) {
    e.coda = {
      chain: d.coda.chain, links: d.coda.links, observed: d.coda.observed,
      locks: d.coda.locks, basis_fr: clean(d.coda.basis_fr),
      basis_en: clean(d.coda.basis_en) || clean(d.coda.basis_fr),
    };
  }
  return e;
}

const gh = (env, path, init = {}) =>
  fetch(`https://api.github.com/repos/${env.GITHUB_REPO || "Rubsss12/agentipedia"}/${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${env.GITHUB_TOKEN}`,
      accept: "application/vnd.github+json",
      "user-agent": "agentipedia-admin",
      "content-type": "application/json",
      ...(init.headers || {}),
    },
  });

/**
 * Brute-force brake on the add-case password.
 *
 * One shared password is the only thing between the open internet and a
 * commit to main, and until now a wrong one cost the attacker nothing: the
 * worker answered 401 and waited for the next guess, with no limit on how
 * many came. The counter below lives in the edge cache of the colo handling
 * the request, which is the only durable store this worker has: no KV
 * namespace, no Durable Object, nothing to provision. It is therefore not a
 * global count, and it is not meant to be one. A guessing run comes from an
 * address, an address lands in a colo, and that is what this stops.
 *
 * It fails open. If the Cache API is unavailable the form still works: this
 * is an internal tool for a small team, and locking them out of their own
 * form to be sure about a rate limit would be the worse trade.
 */
const THROTTLE_WINDOW = 900; // seconds a counter survives, refreshed by each miss
const THROTTLE_MAX = 8; // wrong passwords from one address before it is refused
const throttleKey = (ip) => new Request(`https://throttle.agentipedia.invalid/add-case/${encodeURIComponent(ip)}`);

async function wrongPasswordCount(ip) {
  if (!ip) return 0;
  try {
    const hit = await caches.default.match(throttleKey(ip));
    return hit ? Number(await hit.text()) || 0 : 0;
  } catch {
    return 0;
  }
}

async function noteWrongPassword(ip, count) {
  if (!ip) return;
  try {
    await caches.default.put(
      throttleKey(ip),
      new Response(String(count + 1), { headers: { "cache-control": `max-age=${THROTTLE_WINDOW}` } }),
    );
  } catch {
    // Nothing to do: the brake is best-effort by design.
  }
}

async function clearWrongPasswords(ip) {
  if (!ip) return;
  try {
    await caches.default.delete(throttleKey(ip));
  } catch {
    // As above.
  }
}

/**
 * Compares two strings in time that does not depend on how many characters
 * match, so a wrong password cannot be refined one letter at a time by
 * watching how long the answer takes.
 */
function sameSecret(a, b) {
  const x = new TextEncoder().encode(String(a ?? ""));
  const y = new TextEncoder().encode(String(b ?? ""));
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

async function addCase(request, env) {
  if (!env.GITHUB_TOKEN || !env.ADD_CASE_PASSWORD) {
    return json({ ok: false, errors: ["Le formulaire n'est pas encore configuré (variables manquantes côté Cloudflare)."] }, 503, request);
  }
  const ip = request.headers.get("cf-connecting-ip") || "";
  const failures = await wrongPasswordCount(ip);
  if (failures >= THROTTLE_MAX) {
    return new Response(
      JSON.stringify({ ok: false, errors: ["Trop de tentatives depuis cette adresse. Réessayez dans un quart d'heure."] }),
      {
        status: 429,
        headers: {
          "content-type": "application/json; charset=utf-8",
          "x-content-type-options": "nosniff",
          "retry-after": String(THROTTLE_WINDOW),
          ...corsHeaders(request),
        },
      },
    );
  }

  let body;
  try { body = await request.json(); } catch { return json({ ok: false, errors: ["Requête illisible."] }, 400, request); }

  if (!sameSecret(clean(body.password), env.ADD_CASE_PASSWORD)) {
    await noteWrongPassword(ip, failures);
    const left = THROTTLE_MAX - failures - 1;
    return json(
      {
        ok: false,
        errors: [
          left > 0
            ? `Mot de passe incorrect. ${left} tentative${left > 1 ? "s" : ""} restante${left > 1 ? "s" : ""}.`
            : "Mot de passe incorrect. Cette adresse est maintenant bloquée un quart d'heure.",
        ],
      },
      401,
      request,
    );
  }
  await clearWrongPasswords(ip);

  const errors = validate(body);
  if (errors.length) return json({ ok: false, errors }, 422, request);

  const entry = toEntry(body);

  // Read the current manual file (small by design), append, commit.
  const res = await gh(env, `contents/${FILE}`);
  if (!res.ok) return json({ ok: false, errors: [`Lecture du dépôt impossible (${res.status}).`] }, 502, request);
  const meta = await res.json();
  let list;
  try {
    const bin = atob(String(meta.content || "").replace(/\n/g, ""));
    const text = new TextDecoder().decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0)));
    list = JSON.parse(text);
  } catch { list = []; }
  if (!Array.isArray(list)) list = [];

  if (list.some((e) => e.id === entry.id)) {
    return json({ ok: false, errors: ["Cette fiche existe déjà (même entreprise et même solution)."] }, 409, request);
  }
  list.push(entry);
  list.sort((a, b) => a.id.localeCompare(b.id));

  const bytes = new TextEncoder().encode(JSON.stringify(list, null, 2) + "\n");
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  const content = btoa(bin);
  const put = await gh(env, `contents/${FILE}`, {
    method: "PUT",
    body: JSON.stringify({
      message: `Ajout du cas ${entry.company} × ${entry.solution_name}`,
      content, sha: meta.sha, branch: "main",
    }),
  });
  if (!put.ok) {
    const detail = await put.text();
    return json({ ok: false, errors: [`Écriture refusée par GitHub (${put.status}). ${detail.slice(0, 160)}`] }, 502, request);
  }
  return json({ ok: true, id: entry.id, company: entry.company, solution: entry.solution_name }, 200, request);
}

/**
 * How long the edge may hold a response.
 *
 * Everything under /_next/static carries a content hash in its name, so it can
 * be cached forever: a new build produces new names.
 *
 * Everything else is rewritten by every deploy, the pages above all. They used
 * to inherit a week-long shared cache, which meant a fiche the audit had
 * withdrawn kept being served, with a 200, long after it was gone from the
 * store. A minute of shared cache still absorbs bursts; what it no longer does
 * is outlive the correction. Browsers revalidate on every view (max-age=0) and
 * get a 304 when nothing moved, so the short window costs a header exchange,
 * not a download.
 */
const IMMUTABLE = "public, max-age=31536000, immutable";
const FRESH = "public, max-age=0, s-maxage=60, stale-while-revalidate=300";

/**
 * Security headers.
 *
 * Cloudflare Pages ignores a public/_headers file as soon as a _worker.js is
 * present, so this is the only place the site can set them, and until now it
 * set none: the deployed pages carried no CSP, no HSTS, no nosniff and no
 * referrer policy.
 *
 * The policy allows inline script, and that is a real limit worth stating
 * rather than hiding: the site is a static Next export, every page ships its
 * hydration payload in inline <script> tags, and a nonce cannot be minted for
 * HTML that was built hours earlier by `next build`. What the policy does buy
 * is not nothing. No script, style, font or image may come from another
 * origin, nothing may be loaded over http, the only host the page may talk to
 * is HubSpot's form endpoint (the two lead forms post straight to it), <base>
 * cannot be rewritten, plugins are off, and the page may only be framed by
 * hubinstitute.com, which is what keeps the index out of a frame on somebody
 * else's site with their own buttons over it.
 *
 * Every value here is one the site itself needs: the list was read off the
 * build output, not copied from a template.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self' https://api.hsforms.com",
  "form-action 'self' https://api.hsforms.com",
  "frame-ancestors 'self' https://*.hubinstitute.com",
  "object-src 'none'",
  "base-uri 'self'",
  "upgrade-insecure-requests",
].join("; ");

// includeSubDomains covers agentipedia.hubinstitute.com and anything under it,
// never the parent zone: a subdomain cannot speak for hubinstitute.com. No
// preload directive, which would be a commitment the apex has not made.
const SECURITY = {
  "content-security-policy": CSP,
  "strict-transport-security": "max-age=31536000; includeSubDomains",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy":
    "accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()",
  "cross-origin-opener-policy": "same-origin",
};

/** Adds the headers above to a response, leaving everything else untouched. */
function harden(headers) {
  for (const [k, v] of Object.entries(SECURITY)) headers.set(k, v);
  return headers;
}

/** Entry URLs that moved, built by scripts/redirects.mjs. Read once per isolate. */
let redirects = null;
async function movedTo(pathname, env) {
  if (redirects === null) {
    try {
      const res = await env.ASSETS.fetch(new Request("https://assets.local/redirects.json"));
      redirects = res.ok ? await res.json() : {};
    } catch {
      redirects = {};
    }
  }
  return redirects[pathname] || redirects[pathname.endsWith("/") ? pathname.slice(0, -1) : pathname + "/"] || null;
}

export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url);
      if (url.pathname === "/api/add-case") {
        if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(request) });
        if (request.method !== "POST") return json({ ok: false, errors: ["Méthode non autorisée."] }, 405, request);
        return await addCase(request, env);
      }
    } catch (err) {
      return json({ ok: false, errors: [`Erreur interne : ${err && err.message}`] }, 500, request);
    }

    // Everything else is the statically exported site.
    const asset = await env.ASSETS.fetch(request);
    try {
      const url = new URL(request.url);

      // A fiche renamed by a correction still has readers and inbound links:
      // send them to where it lives now rather than to the 404 page. Only on a
      // miss, so the lookup never touches a normal request.
      if (asset.status === 404 && (request.method === "GET" || request.method === "HEAD")) {
        const to = await movedTo(url.pathname, env);
        if (to) {
          return new Response(null, {
            status: 301,
            headers: harden(new Headers({ location: to + url.search, "cache-control": FRESH })),
          });
        }
      }

      const out = new Response(asset.body, asset);
      out.headers.set("cache-control", url.pathname.startsWith("/_next/static/") ? IMMUTABLE : FRESH);
      harden(out.headers);
      return out;
    } catch {
      // Never let the header pass stand between a reader and the page.
      return asset;
    }
  },
};
