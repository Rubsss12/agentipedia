// The insights: shareable findings, each shown under the home hero while it is
// current and kept on its own page afterwards. A finding's numbers are
// computed from the store wherever the store holds them, so they move with the
// index; only the angle and the publication date are editorial.
//
// To publish a new insight: add a page under /insights/<slug>, add an entry at
// the TOP of INSIGHTS, and the home hero, the insights index and the sitemap
// follow on their own. Nothing else points at a slug by hand.
import { getEntries } from "./data";
import { LOCKS, codaDeclared, codaScope, type LockKey } from "./coda";
import type { Entry } from "./types";

export interface Insight {
  slug: string;
  /** The day it was published. */
  date: string;
  /** Computed at build time so the hero, the index and the page never drift. */
  headline: () => { en: string; fr: string };
  /** One line of what it found, for the insights index. */
  standfirst: () => { en: string; fr: string };
}

/** Newest first. The head of this list is the current insight. */
export const INSIGHTS: Insight[] = [
  {
    slug: "when-a-regulator-asks",
    date: "2026-12-07",
    // No number in this headline, unlike the agent-washing one: that finding
    // IS a count, this one is categorical. The counts are in the standfirst,
    // where they are still computed rather than written down.
    headline: () => ({
      en: "When a regulator asks, nobody has an autonomous agent",
      fr: "Quand c'est un régulateur qui demande, personne n'a d'agent autonome",
    }),
    standfirst: () => {
      const d = getNewYorkDocket();
      return {
        en: `New York ordered ${d.ordered} utilities to inventory the AI running in their operations and to state the level of human oversight on each. ${d.disclosed} answered in public, and not one declared a use case that acts without a person.`,
        fr: `New York a sommé ${d.ordered} distributeurs d'inventorier l'IA en service dans leurs opérations et d'en déclarer le niveau de supervision humaine. ${d.disclosed} ont répondu en public, et aucun n'a déclaré un cas d'usage qui agit sans humain.`,
      };
    },
  },
  {
    slug: "agent-washing",
    date: "2026-09-18",
    headline: () => {
      const n = getAgentWashing().washed.length;
      return {
        en: `Agent-washing: ${n} agents claim more autonomy than they have`,
        fr: `Agent-washing : ${n} agents se disent plus autonomes qu'ils ne le sont`,
      };
    },
    standfirst: () => {
      const { washed, observedN3Plus } = getAgentWashing();
      // "60 of the 60" reads badly, and the all-of-them case is the stronger
      // statement anyway, so say it as one.
      const all = washed.length === observedN3Plus;
      return {
        en: all
          ? `Not one of the ${observedN3Plus} agents observed at N3 or above documents the governance that level requires, so the CODA™ matrix caps every declared level at N2, and names them.`
          : `${washed.length} of the ${observedN3Plus} agents observed at N3 or above do not document the governance that level requires, so the CODA™ matrix caps their declared level at N2, and names them.`,
        fr: all
          ? `Aucun des ${observedN3Plus} agents observés à N3 ou au-delà ne documente la gouvernance qu'exige ce niveau : la matrice CODA™ plafonne chaque niveau déclaré à N2, et les nomme.`
          : `${washed.length} des ${observedN3Plus} agents observés à N3 ou au-delà ne documentent pas la gouvernance qu'exige ce niveau : la matrice CODA™ plafonne leur niveau déclaré à N2, et les nomme.`,
      };
    },
  },
];

export const CURRENT_INSIGHT = INSIGHTS[0];

export function insightBySlug(slug: string): Insight {
  const i = INSIGHTS.find((x) => x.slug === slug);
  // A page asking for a slug that is not registered is a build-time mistake,
  // not a runtime condition: fail loudly rather than render a dateless page.
  if (!i) throw new Error(`Unknown insight slug: ${slug}`);
  return i;
}

// ---------------------------------------------------------------------------
// Insight 1: agent-washing
// ---------------------------------------------------------------------------

export interface WashedAgent {
  id: string;
  company: string;
  solution: string;
  sector: string;
  observed: number;
  declared: number;
  missing: LockKey[];
}

/** Agents observed above the level their documented locks allow. */
export function getAgentWashing() {
  const entries = getEntries().filter((e) => e.coda);
  const washed: WashedAgent[] = entries
    .filter((e) => e.coda!.observed > codaDeclared(e.coda!))
    .map((e) => ({
      id: e.id,
      company: e.company,
      solution: e.solution_name,
      sector: e.sector,
      observed: e.coda!.observed,
      declared: codaDeclared(e.coda!),
      missing: LOCKS.filter((l) => l.forLevel === 3 && !e.coda!.locks.includes(l.key)).map((l) => l.key),
    }))
    .sort((a, b) => a.company.localeCompare(b.company));
  // N3 AND ABOVE: the index now holds entries observed at N4, so this set is
  // not "the N3 agents". Copy that calls them N3 is wrong; say N3 or above.
  const observedN3Plus = entries.filter((e) => e.coda!.observed >= 3).length;
  const noLocks = washed.filter((w) => w.missing.length === 3).length;
  return { washed, total: entries.length, observedN3Plus, noLocks };
}

// ---------------------------------------------------------------------------
// Insight 2: the New York docket
// ---------------------------------------------------------------------------

/**
 * New York Public Service Commission case 26-M-0552. The Commission ordered
 * the state's regulated utilities to inventory every AI system running in
 * their operations and to declare the level of human oversight on each.
 *
 * The per-filer lines below are NOT derived from the store, because the store
 * holds the deployments the index catalogues, not the contents of a docket.
 * They are read from the filings themselves, each linked here so a reader can
 * check the line against the document. `autonomous` is the count of use cases
 * that filer declares as acting without a human in the decision, read off its
 * own inventory: it is recorded per filer rather than asserted in prose, so a
 * single number has to be changed if a later filing contradicts this.
 */
export const DOCKET = {
  caseNo: "26-M-0552",
  matterNo: "26-01581",
  orderDate: "2026-09-17",
  filingDate: "2026-11-16",
  /** Named legal entities ordered to file; they belong to the groups below. */
  entities: 12,
  caseUrl: "https://documents.dps.ny.gov/public/MatterManagement/CaseMaster.aspx?MatterCaseNo=26-M-0552",
  orderUrl: "https://documents.dps.ny.gov/public/Common/ViewDoc.aspx?DocRefId=%7BA044B0A0-0000-CD33-BEE0-07C138F2F784%7D",
  filers: [
    {
      company: "National Grid",
      scope: { en: "three New York gas and electric entities", fr: "trois entités gaz et électricité de New York" },
      disclosed: true,
      autonomous: 0,
      en: "An inventory of its use cases in operation, each placed on a five-rung agency scale the company sets out in the same document. Every level it declares is zero agency, where the AI only produces outputs when prompted by a human, or assisted agency, where all actions and decisions require human review and approval. The three higher rungs, conditional, high and full agency, appear in the filing only as definitions.",
      fr: "Un inventaire de ses cas d'usage en service, chacun placé sur une échelle d'agentivité à cinq barreaux que l'entreprise définit dans le même document. Tous les niveaux qu'elle déclare sont l'agentivité zéro, où l'IA ne produit de sortie que sollicitée par un humain, ou l'agentivité assistée, où toutes les actions et décisions exigent revue et approbation humaines. Les trois barreaux supérieurs, agentivité conditionnelle, forte et totale, n'apparaissent dans le dépôt qu'à titre de définitions.",
      url: "https://documents.dps.ny.gov/public/Common/ViewDoc.aspx?DocRefId=%7B3054E6A1-0000-CF18-A52D-3CEAF3E2C1EB%7D",
    },
    {
      company: "Con Edison and Orange and Rockland",
      scope: { en: "two entities, one filing", fr: "deux entités, un dépôt" },
      disclosed: true,
      autonomous: 0,
      en: "Twenty-five AI use cases in operation, says the covering letter. Nineteen are set out in the public inventory, each with its level of human oversight declared as user validation or embedded review. The AI policy filed alongside writes no autonomous operational actions into the lowest of its four governance tiers, and human review and approval before consequential outputs take effect into the third.",
      fr: "Vingt-cinq cas d'usage en service, dit la lettre d'accompagnement. Dix-neuf figurent dans l'inventaire public, chacun avec son niveau de supervision humaine déclaré en validation par l'utilisateur ou en revue intégrée. La politique IA déposée en parallèle inscrit l'absence d'action opérationnelle autonome au plus bas de ses quatre paliers de gouvernance, et la revue et l'approbation humaines avant qu'une sortie conséquente prenne effet au troisième.",
      url: "https://documents.dps.ny.gov/public/Common/ViewDoc.aspx?DocRefId=%7B2010EAA1-0000-C835-B923-DF25317F8D8D%7D",
    },
    {
      company: "Liberty Utilities",
      scope: { en: "New York Water and St. Lawrence Gas, one inventory filed twice", fr: "New York Water et St. Lawrence Gas, un inventaire déposé deux fois" },
      disclosed: true,
      autonomous: 0,
      en: "Nine use cases, classified against four classes the filing defines. Two are Human-only, three AI-assisted, four AI-advisory. The fourth class, automated, the only one where the system performs approved activities without case-by-case human authorization, is used for nothing. The company adds two things in the same document: it maintains no finalized, standalone AI governance policy or standard, and its identified use cases do not independently control utility assets or make final operational decisions.",
      fr: "Neuf cas d'usage, classés selon quatre catégories que le dépôt définit. Deux sont « humain seul », trois « assistés par l'IA », quatre « IA consultative ». La quatrième catégorie, « automatisé », la seule où le système exécute des activités approuvées sans autorisation humaine au cas par cas, ne sert pour rien. L'entreprise ajoute deux choses dans le même document : elle ne maintient aucune politique ni norme de gouvernance IA finalisée et autonome, et ses cas d'usage identifiés ne commandent pas de façon indépendante les actifs du réseau et ne prennent pas les décisions opérationnelles finales.",
      url: "https://documents.dps.ny.gov/public/Common/ViewDoc.aspx?DocRefId=%7BF03FE6A1-0000-C528-A459-487778521FA3%7D",
    },
    {
      company: "National Fuel Gas Distribution",
      scope: { en: "one entity", fr: "une entité" },
      disclosed: true,
      autonomous: 0,
      en: "Six use cases, every one declared human controlled, and four of the six annotated as not built into production workflows. The tool and vendor names are withheld, so the rows describe an AI coding assistant or an AI research assistant without saying whose.",
      fr: "Six cas d'usage, tous déclarés « contrôlés par l'humain », et quatre des six annotés comme non intégrés aux flux de production. Les noms d'outils et de fournisseurs sont expurgés : les lignes décrivent un assistant de code ou un assistant de recherche sans dire lequel.",
      url: "https://documents.dps.ny.gov/public/Common/ViewDoc.aspx?DocRefId=%7BC02BE6A1-0000-C54C-8D09-93B8DEAB61CC%7D",
    },
    {
      company: "Central Hudson Gas & Electric",
      scope: { en: "one entity", fr: "une entité" },
      disclosed: false,
      autonomous: 0,
      en: "Filed a use case inventory marked public. It is a single page carrying the word confidential, the inventory itself having gone to the Commission under a request for confidential treatment.",
      fr: "A déposé un inventaire de cas d'usage marqué « public ». C'est une page unique portant le mot « confidential », l'inventaire lui-même étant parti à la Commission sous une demande de traitement confidentiel.",
      url: "https://documents.dps.ny.gov/public/Common/ViewDoc.aspx?DocRefId=%7B402AE6A1-0000-C736-AD74-C909D412FBA3%7D",
    },
    {
      company: "Veolia Water New York",
      scope: { en: "one entity", fr: "une entité" },
      disclosed: false,
      autonomous: 0,
      en: "Filed an AI application inventory marked public and redacted. Its pages carry the column headings, including one asking whether a human can override the AI's output, and not a single row under them.",
      fr: "A déposé un inventaire d'applications IA marqué « public, version expurgée ». Ses pages portent les en-têtes de colonnes, dont une qui demande si un humain peut neutraliser la sortie de l'IA, et pas une seule ligne en dessous.",
      url: "https://documents.dps.ny.gov/public/Common/ViewDoc.aspx?DocRefId=%7B7077E7A1-0000-C81E-B0CC-D61AB615DAEA%7D",
    },
    {
      company: "NYSEG and Rochester Gas and Electric",
      scope: { en: "two Avangrid entities, one filing", fr: "deux entités Avangrid, un dépôt" },
      disclosed: false,
      autonomous: 0,
      en: "Filed a live AI inventory marked redacted. The public document carries no readable entry, and the governance models filed with it are redacted too.",
      fr: "A déposé un inventaire IA « vivant » marqué expurgé. Le document public ne porte aucune entrée lisible, et les modèles de gouvernance déposés avec lui sont expurgés eux aussi.",
      url: "https://documents.dps.ny.gov/public/Common/ViewDoc.aspx?DocRefId=%7B002CE6A1-0000-C251-BBEE-831845F6795B%7D",
    },
  ],
};

export interface DocketFiche {
  id: string;
  company: string;
  solution: string;
  observed: number;
  declared: number;
  scope: number;
}

/**
 * The docket's own counts, plus the part of it that is in the index: a fiche
 * belongs to this docket when one of its sources is a document filed in it,
 * so adding a fiche from a later filing needs no change here.
 */
export function getNewYorkDocket() {
  const entries = getEntries();
  const inDocket = (e: Entry) => e.sources.some((s) => s.url.includes("documents.dps.ny.gov"));
  const fiches: DocketFiche[] = entries
    .filter((e) => inDocket(e) && e.coda)
    .map((e) => ({
      id: e.id,
      company: e.company,
      solution: e.solution_name,
      observed: e.coda!.observed,
      declared: codaDeclared(e.coda!),
      scope: codaScope(e.coda!.links),
    }))
    .sort((a, b) => a.company.localeCompare(b.company) || a.solution.localeCompare(b.solution));

  const disclosing = DOCKET.filers.filter((f) => f.disclosed);
  return {
    ordered: DOCKET.filers.length,
    entities: DOCKET.entities,
    disclosed: disclosing.length,
    withheld: DOCKET.filers.length - disclosing.length,
    autonomousDeclared: disclosing.reduce((n, f) => n + f.autonomous, 0),
    fiches,
    /** The highest autonomy any of those fiches is observed at. */
    maxObserved: fiches.reduce((m, f) => Math.max(m, f.observed), 0),
    /** For the contrast: agents in the index claiming more than they document. */
    washedInIndex: getAgentWashing().washed.length,
    totalInIndex: entries.length,
  };
}
