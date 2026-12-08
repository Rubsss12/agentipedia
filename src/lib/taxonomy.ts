// Normalised taxonomies for the index filters and the home page entry points.
//
// The curation engine writes department, industry and vendor as free text:
// 354 departments, 384 industries and 315 vendor strings for 676 fiches, 296
// of the departments and 289 of the industries appearing exactly once, which
// made the filters unusable. Each is folded here into a short, stable list
// (8 functions, about 20 industries, about 20 vendors). First matching rule
// wins, so the order of the rules matters, and most of the comments below
// record an order that had to be fixed. Client-safe: no Node imports.
//
// A rule table of substrings is a guess that can be wrong in both directions,
// so it is checked rather than trusted: `npm run validate` reports every
// value that falls through to the catch-all group, which is how the engine's
// next invention gets noticed instead of quietly landing in "Other".
import type { Entry } from "./types";

export interface Group {
  key: string;
  en: string;
  fr: string;
}

type Rule = [RegExp, string];

function classify(value: string, rules: Rule[], fallback: string): string {
  for (const [re, key] of rules) if (re.test(value)) return key;
  return fallback;
}

// ---------- Functions (from the department field)

export const FUNCTIONS: Group[] = [
  { key: "exec", en: "General management", fr: "Direction générale" },
  { key: "marketing", en: "Marketing & sales", fr: "Marketing & ventes" },
  { key: "customer", en: "Customer service", fr: "Relation client" },
  { key: "finance", en: "Finance", fr: "Finance" },
  { key: "hr", en: "HR", fr: "RH" },
  { key: "ops", en: "Operations", fr: "Opérations" },
  { key: "it", en: "IT & data", fr: "IT & data" },
  { key: "other", en: "Other functions", fr: "Autres fonctions" },
];

const FUNCTION_RULES: Rule[] = [
  [/human resources|\bhr\b|talent|recruit|workforce|coaching/i, "hr"],
  // \bfinanc matches finance, financial and financing: \bfinance\b alone left
  // a department called "Financial planning" in the catch-all bucket.
  [/\bfinanc|accounting|\btax\b|billing|revenue cycle|treasury|audit|fraud|financial crime|collections|investor relations|payments? operations/i, "finance"],
  // "Support functions", "Enterprise functions", "Global functions": the
  // back-office umbrella, not a customer desk. Listed before the customer
  // rule, whose `support` token used to claim all five "Support functions".
  [/company-wide|firmwide|groupwide|enterprise-wide|cross-functional|employee (productivity|enablement|services)|(support|enterprise|global|corporate) functions|whole-of-government|cabinet|strategy|economic planning|enterprise \/|multiple business lines|ai office|ai practice|center of excellence|office of administration/i, "exec"],
  [/clinical|oncology|decision support|research|r&d|drug/i, "ops"],
  [/customer|client service|\bcare\b|support|contact cent|call cent|switchboard|member|guest|passenger|patient (access|engagement|scheduling|experience)|post-discharge|front desk|roadside|citizen|public services|government (digital )?services|digital government|e-government|advice|adviser|fare payment|help|user service/i, "customer"],
  [/marketing|sales|commerce|merchandis|advertising|\bfan\b|fan |loyalty|personali[sz]ation|distribution|relationship|consultant enablement|fundraising|donation|new business|tourism|digital banking|digital channels|retail bank|super app|consumer|personal finance|wealth|small-business|sme banking/i, "marketing"],
  [/production|manufactur|plant|powertrain|maintenance|quality|industrial/i, "ops"],
  [/\bit\b|\bict\b|engineering|software|technology|\bdata\b|analytics|information|service desk|platform|\bai\b|digital|search|product|knowledge|gaming|game|design|infotainment/i, "it"],
  [/operation|supply|logistic|warehouse|store|restaurant|procurement|claims|underwriting|clinical|nursing|oncology|drug|research|r&d|science|facilit|property|leasing|legal|judiciary|customs|newsroom|news|broadcast|content|network|mortgage|lending|\bloan|transaction|revenue management|capacity|catering|cabin|agronomy|rural|education|teaching|student|school|emergency|outpatient|chronic|nutrition|contract|broking|agency|innovation|programs|delivery|mine|rail|exploration|upstream|order management|transfer cent|mission/i, "ops"],
];

export function functionOf(e: Pick<Entry, "department">): string {
  return classify(e.department || "", FUNCTION_RULES, "other");
}

// ---------- Industries (from the industry field, finer than the sector)

export const INDUSTRIES: Group[] = [
  { key: "banking", en: "Banking", fr: "Banque" },
  { key: "fintech", en: "Fintech & payments", fr: "Fintech & paiements" },
  { key: "insurance", en: "Insurance", fr: "Assurance" },
  { key: "telecom", en: "Telecommunications", fr: "Télécoms" },
  { key: "air", en: "Airlines & aviation", fr: "Aérien" },
  { key: "transport", en: "Transport & logistics", fr: "Transport & logistique" },
  { key: "retail", en: "Retail & e-commerce", fr: "Distribution & e-commerce" },
  { key: "food", en: "Restaurants & food", fr: "Restauration & alimentaire" },
  { key: "hospitality", en: "Hotels & travel", fr: "Hôtellerie & voyage" },
  { key: "public", en: "Government", fr: "Administration" },
  { key: "education", en: "Education", fr: "Éducation" },
  { key: "health", en: "Healthcare", fr: "Santé" },
  { key: "pharma", en: "Pharma & life sciences", fr: "Pharma & sciences du vivant" },
  { key: "energy", en: "Energy & utilities", fr: "Énergie & services publics" },
  { key: "auto", en: "Automotive", fr: "Automobile" },
  { key: "industry", en: "Industry & manufacturing", fr: "Industrie" },
  { key: "media", en: "Media, sports & entertainment", fr: "Médias, sport & divertissement" },
  { key: "services", en: "Consulting & professional services", fr: "Conseil & services professionnels" },
  { key: "tech", en: "Technology & software", fr: "Technologie & logiciel" },
  { key: "other", en: "Other industries", fr: "Autres industries" },
];

const INDUSTRY_RULES: Rule[] = [
  // Software is what the company sells, whatever market it sells into:
  // "Financial Software" is Intuit, not a bank, and "B2B payments software"
  // is not a payments company. First rule for that reason.
  [/\bsoftware\b|\bsaas\b|e-commerce platform|commerce platform/i, "tech"],
  // "Financial media" is Bloomberg. Without this, the banking rule below,
  // which has to match "Financial services", claimed it.
  [/financial (media|news|publishing)/i, "media"],
  // A value that opens on "Government" names the state, whatever follows it:
  // "Government / Tourism" was being filed under Hotels & travel.
  [/^government\b/i, "public"],
  [/insur|assurance/i, "insurance"],
  [/fintech|payment|wallet|lending|mortgage|credit card|consumer finance|mobile money/i, "fintech"],
  // \bfinanc, not financial: "Trade finance" is a bank's business too. The
  // brokerage tokens are qualified because `brokerage` on its own filed a
  // freight forwarder ("customs brokerage") under Banking.
  [/bank|\bfinanc|wealth|asset management|investment|capital markets|pension|securities|credit (union|cooperative)|stock exchange|^brokerage|(securities|stock|insurance) brokerage/i, "banking"],
  // `operator` on its own used to file an airport operator and a hospital
  // operator under Telecommunications. Every real telecom here says telecom,
  // mobile or broadband; "mobility" does not contain "mobile".
  [/telecom|mobile|broadband/i, "telecom"],
  [/airline|aviation|airport/i, "air"],
  // Above the food rule rather than moving the education rule up there: a
  // rural training service is a school, whatever it teaches about, and `agri`
  // below would claim it. The education rule itself has to stay under the
  // health rule, or six academic hospitals become schools.
  [/rural training|vocational training/i, "education"],
  // Before transport: "Food delivery" is a restaurant platform, and the
  // transport rule's `delivery` token had filed three of them as logistics.
  [/restaurant|food|beverage|dairy|grocery|agri|coffee/i, "food"],
  [/rail|transit|transport|logistic|shipping|freight|parcel|courier|delivery|postal|mobility services|ride|(car|vehicle) rental/i, "transport"],
  // Before retail, because "Energy retail" is a power supplier, not a shop.
  // `electric` and a bare `power` are gone: every utility here says utility
  // or electricity, while `electric` had claimed four carmakers ("Electric
  // vehicles") and `power` an outdoor-equipment maker. Who owns a utility is
  // not its industry either: without this rule above the public one,
  // "Municipal electric and water utility" matched `municipal`.
  [/oil|\bgas\b|energy|utilit|electricity|power (generation|grid|plant|utility)|mining|hydrogen/i, "energy"],
  [/retail|e-commerce|ecommerce|marketplace|apparel|fashion|footwear|sportswear|merchandise|beauty|cosmetic|luxury|home improvement|home goods|department store|furniture|pharmacy|drugstore|supermarket/i, "retail"],
  [/hotel|hospitality|travel|tourism|booking|vacation rental|resort|cruise/i, "hospitality"],
  [/pharma|biotech|life science|drug/i, "pharma"],
  [/health|hospital|medical|clinic|\bcare\b|payer|diabetes/i, "health"],
  [/education|university|school|academic|college/i, "education"],
  // "state" and "city" are word-bounded on purpose: as bare substrings they
  // matched "real e(state)" and "electri(city)", which sent five real-estate
  // fiches and an electricity utility into the Government filter, past the
  // rules that name them. Short tokens in this table must carry \b.
  [/government|\bpublic\b|ministry|municipal|federal|\bstate\b|\bcity\b|judiciary|\bcourts?\b|defen[cs]e|\bcivil\b|tax authority|customs|statistic|social security|emergency services|support agency|space agency|polar research|international organisation|nonprofit|non-profit|charity/i, "public"],
  [/automotive|vehicle|\bcar\b|car /i, "auto"],
  // Before the industry rule: a consultancy that does engineering is a
  // professional-services firm, and `engineering` below had made it a factory.
  [/consult|legal|\blaw\b|accounting|audit|professional services|it services|engineering services|outsourcing|staffing|real estate|property|architecture|market research|security services|business services|home services|motor club/i, "services"],
  [/manufactur|industrial|semiconductor|electronics|equipment|rolling stock|wearable|construction|engineering|chemical|appliance|consumer goods|cpg|packaged|steel|metals/i, "industry"],
  [/media|news|publishing|broadcast|entertainment|music|streaming|gaming|game|sport|league|football|basketball|racing|live events|advertising|marketing/i, "media"],
  [/technology|tech|internet|platform|artificial intelligence|\bai\b|cloud|cyber|smart home|sales intelligence|online services/i, "tech"],
];

export function industryOf(e: Pick<Entry, "industry">): string {
  return classify(e.industry || "", INDUSTRY_RULES, "other");
}

// ---------- Vendors (the platform the fiche declares)

const VENDOR_RULES: Rule[] = [
  [/salesforce|agentforce/i, "Salesforce"],
  [/microsoft|azure|github|copilot/i, "Microsoft"],
  [/google|gemini|vertex|deepmind/i, "Google"],
  [/\baws\b|amazon web services|bedrock|amazon/i, "AWS"],
  [/anthropic|claude/i, "Anthropic"],
  [/openai|chatgpt/i, "OpenAI"],
  [/sierra/i, "Sierra"],
  [/decagon/i, "Decagon"],
  [/servicenow/i, "ServiceNow"],
  [/glean/i, "Glean"],
  [/abridge/i, "Abridge"],
  [/harvey/i, "Harvey"],
  [/cognition|windsurf|devin/i, "Cognition"],
  [/siemens/i, "Siemens"],
  [/nvidia/i, "NVIDIA"],
  [/deepseek/i, "DeepSeek"],
  [/\bmeta\b|llama/i, "Meta"],
];

export const VENDOR_NONE = "none";
export const VENDOR_OTHER = "other";

export function vendorOf(e: Pick<Entry, "vendor">): string {
  const v = (e.vendor || "").trim();
  if (!v || /in-house|internal|proprietary/i.test(v) && !VENDOR_RULES.some(([re]) => re.test(v))) return VENDOR_NONE;
  return classify(v, VENDOR_RULES, VENDOR_OTHER);
}

export function vendorLabel(key: string, fr: boolean): string {
  if (key === VENDOR_NONE) return fr ? "Interne ou non déclaré" : "In-house or undeclared";
  if (key === VENDOR_OTHER) return fr ? "Autres éditeurs" : "Other vendors";
  return key;
}

/** Vendor groups present in the data, most used first, with the catch-alls last. */
export function vendorGroups(entries: Pick<Entry, "vendor">[]): string[] {
  const n = new Map<string, number>();
  for (const e of entries) n.set(vendorOf(e), (n.get(vendorOf(e)) ?? 0) + 1);
  return [...n.keys()]
    .filter((k) => k !== VENDOR_NONE && k !== VENDOR_OTHER)
    .sort((a, b) => (n.get(b) ?? 0) - (n.get(a) ?? 0) || a.localeCompare(b))
    .concat([VENDOR_OTHER, VENDOR_NONE].filter((k) => n.has(k)));
}

/**
 * The groups a set of fiches actually fills, in the taxonomy's own order.
 * A select that offers "Other industries" when every fiche is classified
 * sends the reader to an empty result; one that dropped a group the data does
 * fill would hide fiches. So the option list is read from the data, the way
 * vendorGroups already reads the vendors, rather than written out by hand.
 */
export function presentGroups<T>(
  list: Group[],
  entries: T[],
  keyOf: (e: T) => string,
): Group[] {
  const present = new Set(entries.map(keyOf));
  return list.filter((g) => present.has(g.key));
}

export const groupLabel = (list: Group[], key: string, fr: boolean) => {
  const g = list.find((x) => x.key === key);
  return g ? (fr ? g.fr : g.en) : key;
};

/**
 * A fiche has a quantified result when one of its MEASURED outcomes carries a
 * number. The forecast test is the point: "we expect 30% savings" is a target,
 * and 13 fiches whose only figure was one of those were being returned by a
 * filter labelled "with quantified results". /figures already excluded
 * forecasts from its own count, so the directory was the one place on the site
 * where an intention passed for a result.
 *
 * off_deployment is the second exclusion, and it answers a different question:
 * the figure is measured, correctly reported and about something other than
 * what the fiche describes. Six fiches counted here on nothing but figures
 * whose own label said so, Astellas on two numbers measured with another model
 * and Santen on three belonging to a company-wide Copilot programme. A fiche
 * has published a result of its own, or it has not.
 */
export const hasQuantifiedResult = (e: {
  reported_outcomes: { value: string; forecast?: boolean; off_deployment?: boolean }[];
}) => e.reported_outcomes.some((o) => !o.forecast && !o.off_deployment && /\d/.test(o.value));
