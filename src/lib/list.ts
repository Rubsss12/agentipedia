// The shape the Explorer needs, and nothing else.
//
// The Explorer is a client component: whatever it receives is serialised into
// the page for every visitor, on top of the HTML they can already read. It
// renders twenty cards and keeps the rest in memory to filter, sort and
// search, so it does need every fiche. It does not need all of each fiche.
//
// Passing the store straight through shipped the two CODA basis paragraphs
// (310 KB), the full source objects with titles, publishers and retrieval
// dates (271 KB) and every outcome label (73 KB) into a page that displays
// none of them. The projection below keeps only what the component reads.
//
// A second pass measured what was left, field by field, by serialising the
// projection with and without each one. Four fields were still shipping raw
// text so the browser could reduce it on arrival, which is work the build can
// do once, so now it does:
//
//   sources   was an array of types plus the first url, 30 KB gzipped. The
//             cards show a count and the host of the first source, and the
//             filters ask one question: is every source vendor marketing? So
//             the count, that host and that answer ship, and nothing else.
//             That question needs the publisher as well as the type -- a
//             vendor's earnings letter about its customer is the vendor's
//             evidence whatever its format -- so the projection asks
//             isVendorSourced instead of testing the types here, and keeps
//             the empty-array case explicit: a client-sourced fiche with no
//             public source is excluded from "independently sourced" too.
//   outcomes  was every outcome value with its forecast flag, 8 KB gzipped,
//             to answer "does a measured outcome carry a digit?". The answer
//             ships instead. A target is an intention, not a result, so a
//             forecast still does not count; nor does a figure measured on
//             something other than this deployment (off_deployment).
//   department was the free-text string, 5 KB gzipped, read only to compute
//             one of eight function keys. The key ships.
//   industry   keeps its string, because the search box matches it.
//
// Everything a reader clicks through to (the basis lines, the source list,
// the full outcomes, the department as written) lives on the fiche page,
// which serves it on demand.
import type { Entry } from "./types";
import { isVendorSourced } from "./types";
import type { CodaScore } from "./coda";
import { functionOf, hasQuantifiedResult } from "./taxonomy";
import { hostOf } from "./format";

export interface ListEntry {
  id: string;
  company: string;
  company_country: string;
  region: string;
  sector: string;
  solution_name: string;
  solution_named?: boolean;
  vendor: string;
  use_case: string;
  use_case_fr?: string;
  /** The function group, from the department: one of the eight in FUNCTIONS. */
  fn: string;
  industry: string;
  deployment_stage: Entry["deployment_stage"];
  coda?: CodaScore;
  /** A measured outcome carries a number. Absent means no, or forecast only. */
  figure?: true;
  evidence_date?: string;
  source_count: number;
  /** Host of the first source, which is the only part of it a card shows. */
  source_host?: string;
  /** Every source is vendor marketing. True of a fiche with no source at all. */
  marketing_only?: true;
  confidence: number;
  confidence_reason: string;
}

export function toListEntry(e: Entry): ListEntry {
  return {
    id: e.id,
    company: e.company,
    company_country: e.company_country,
    region: e.region,
    sector: e.sector,
    solution_name: e.solution_name,
    ...(e.solution_named === false ? { solution_named: false as const } : {}),
    vendor: e.vendor,
    use_case: e.use_case,
    ...(e.use_case_fr ? { use_case_fr: e.use_case_fr } : {}),
    fn: functionOf(e),
    industry: e.industry,
    deployment_stage: e.deployment_stage,
    ...(e.coda ? { coda: { chain: e.coda.chain, links: e.coda.links, observed: e.coda.observed, locks: e.coda.locks } } : {}),
    ...(hasQuantifiedResult(e) ? { figure: true as const } : {}),
    ...(e.evidence_date ? { evidence_date: e.evidence_date } : {}),
    source_count: e.sources.length,
    ...(e.sources[0]?.url ? { source_host: hostOf(e.sources[0].url) } : {}),
    ...(isVendorSourced(e) || e.sources.length === 0 ? { marketing_only: true as const } : {}),
    confidence: e.confidence,
    confidence_reason: e.confidence_reason,
  };
}

export const toListEntries = (entries: Entry[]): ListEntry[] => entries.map(toListEntry);
