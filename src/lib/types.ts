// Client-safe types and pure helpers; no Node imports here.
import type { CodaAssessment } from "./coda";

export type SourceType =
  | "company_official"
  | "earnings_call"
  | "news_media"
  | "conference_talk"
  | "vendor_case_study"
  | "press_release"
  | "other";

export type DeploymentStage = "pilot" | "production" | "announced" | "unknown";

export interface Outcome {
  metric: string;
  value: string;
  /**
   * The same metric and the same value, in French. Both are free text written
   * by the curation engine in English, and both are read out on a fiche and
   * inside the French takeaway line, so the French lives in the store rather
   * than in a translation table the next engine run would miss.
   * `value_fr` is absent on a value that carries no word ("42%", "3.7x"):
   * there is nothing in it to translate.
   */
  metric_fr?: string;
  value_fr?: string;
  source_type: SourceType;
  /**
   * True when the figure is a target, projection or expectation rather than
   * something measured after deployment. The figures page counts only
   * measured outcomes as evidence, so a forecast never inflates that count.
   */
  forecast?: boolean;
  /**
   * True when the figure is not a measured result of *this* deployment: it was
   * measured on something else (another model, an earlier proof of concept, a
   * wider programme, the vendor's user base at large), or it is an estimate
   * rather than a measurement.
   *
   * Different from `forecast`, which is an intention about the future. This is
   * a number that already exists and is correctly reported, but that belongs
   * to something other than what the entry describes. Astellas is the clearest
   * case: the entry is astABpLM and both its figures were measured with
   * Boltz-2, a different model on the same framework.
   *
   * The metric label says so in both languages, and it stays on the fiche: a
   * reader who sees the sentence is better served than a reader who sees
   * nothing. What the flag changes is the counting. "With a quantified result"
   * has to mean this deployment published one, or the count measures the state
   * of the evidence about some other thing.
   */
  off_deployment?: boolean;
}

export interface Source {
  url: string;
  title: string;
  publisher: string;
  source_type: SourceType;
  retrieved_date: string;
}

export interface Entry {
  id: string;
  company: string;
  company_country: string;
  region: string;
  sector: string;
  solution_name: string;
  /** false = confirmed deployment whose agent has no public name (the "unnamed" collection). Absent means named. */
  solution_named?: boolean;
  /**
   * Who built the agent, and what it runs on.
   *
   * The field was never defined, and it drifted: 104 fiches named a
   * hyperscaler as the vendor of a solution carrying the customer's own name,
   * while 121 others wrote the opposite convention for the same arrangement —
   * "Santen Pharmaceutical (in-house, on Microsoft Copilot)", "University of
   * Leicester (in-house, on Microsoft 365 Copilot)". Both cannot be right
   * about the same thing, and the second is the one the corpus practises.
   *
   * So: whom the sources name, builder first. "In-house" when a source says
   * the company built it itself, with the platform in parentheses when one is
   * named. A third party that built it is named as the builder, the platform
   * behind it in parentheses.
   *
   * A platform alone — "Google Cloud" on an agent the customer named — means
   * the sources name a platform and no builder. It is not a claim that Google
   * built the thing, because "built on Vertex AI" does not say who built it,
   * and inventing a builder from a platform is the error this comment exists
   * to prevent. 97 fiches are in that position and are correct as they stand.
   *
   * Empty when no source names either — the methodology's rule, and the
   * convention of the 100 fiches that already use it.
   */
  vendor: string;
  use_case: string;
  /**
   * The same description, in French. The use_case is the longest prose on a
   * fiche, read out again on the Explorer cards and in the weekly digest, so
   * leaving it in English put an English paragraph at the top of every fiche
   * a French reader opened. Like department_fr and the outcomes, its French
   * lives in the store rather than in a map, because the curation engine
   * writes new prose on nearly every run. A fiche without it falls back to
   * the English; engine/validate.mjs requires it on every engine entry.
   */
  use_case_fr?: string;
  department: string;
  /**
   * The department and the industry in French. Both fields are free text
   * written in English by the curation engine, and both are displayed: on the
   * fiche, and inside the French takeaway line ("sur le périmètre …"). A
   * fiche without them falls back to the English, which is what hand-added
   * cases do; engine/validate.mjs requires them on every engine entry.
   */
  department_fr?: string;
  industry: string;
  industry_fr?: string;
  deployment_stage: DeploymentStage;
  /**
   * CODA score (HUB Institute matrix): observed autonomy N1-N4, documented
   * locks, and the instrumented maillons of the entry's value-chain frieze.
   * Declared level, scope and quadrant are derived (see lib/coda.ts).
   */
  coda?: CodaAssessment;
  reported_outcomes: Outcome[];
  first_seen_date: string;
  /**
   * Publication date of the oldest source found for the fiche, i.e. when the
   * deployment became public. Merged at build from data/evidence-dates.json
   * (npm run evidence-dates); absent when no source carries a readable date.
   */
  evidence_date?: string;
  sources: Source[];
  confidence: number;
  confidence_reason: string;
  /**
   * The confidence paragraph in French, for the 546 fiches whose reason is
   * curator prose rather than a sentence written by code. Absent on a fiche
   * whose paragraph is wholly generated: src/lib/confidence-reason.ts pairs
   * those sentences into both languages on its own.
   */
  confidence_reason_fr?: string;
  /**
   * How the entry entered the index. Absent (or "engine") means the curation
   * engine found it on the live web; "manual" means the HUB Institute team
   * added it by hand via `npm run add-case`, shown with a badge on the fiche.
   */
  provenance?: "engine" | "manual";
}

export interface Store {
  updated_at: string | null;
  entries: Entry[];
}

const MARKETING_TYPES: SourceType[] = ["vendor_case_study", "press_release"];

/**
 * True when a source was published by the vendor rather than by the company
 * deploying the agent, or by the press.
 *
 * The format of a source is not the same question as who published it, and
 * the cap below is about the second. Seven fiches said so themselves and were
 * counted the other way: Alphabet's Q2 2026 earnings letter names Bell Canada,
 * HSBC, Intel, Macy's, PepsiCo and SIGNAL IDUNA as Gemini Enterprise
 * customers, and each of those six fiches is sourced to that letter alone,
 * with a confidence_reason that already read "vendor-stated" or "it is the
 * vendor naming the client"; Blue Star Families is sourced to a Salesforce
 * press release and a Salesforce+ episode, and its reason already read
 * "evidence is Salesforce-authored". An earnings letter is not a case study
 * and a conference talk is not a press release, so by format none of the seven
 * was vendor marketing, and all seven counted as independently sourced.
 *
 * The publisher is the test, and it comes from the data rather than a list of
 * domains: a long word of the publisher that appears in the vendor field and
 * in neither the company nor the solution name. "Google" publishing about
 * Macy's is the vendor; Macy's publishing about Macy's is not; a newspaper is
 * neither. Across the 676 fiches this flags those seven and nothing else.
 */
function publishedByVendor(e: VendorSourcedEntry, publisher: string | undefined): boolean {
  const words = (publisher ?? "").toLowerCase().match(/[a-z0-9]{4,}/g) ?? [];
  if (!words.length) return false;
  const vendor = (e.vendor ?? "").toLowerCase();
  const company = (e.company ?? "").toLowerCase();
  const solution = (e.solution_name ?? "").toLowerCase();
  return words.some((w) => vendor.includes(w) && !company.includes(w) && !solution.includes(w));
}

interface VendorSourcedEntry {
  sources: { source_type: SourceType; publisher?: string }[];
  vendor?: string;
  company?: string;
  solution_name?: string;
}

/** Every source is the vendor's own: marketing by format, or by who published it. */
export function isVendorSourced(entry: VendorSourcedEntry): boolean {
  return (
    entry.sources.length > 0 &&
    entry.sources.every((s) => MARKETING_TYPES.includes(s.source_type) || publishedByVendor(entry, s.publisher))
  );
}

export function isMarketingType(t: SourceType): boolean {
  return MARKETING_TYPES.includes(t);
}

export function isUnnamed(entry: Entry): boolean {
  return entry.solution_named === false;
}

export const SOURCE_TYPE_LABELS: Record<SourceType, string> = {
  company_official: "Company official",
  earnings_call: "Earnings call",
  news_media: "News media",
  conference_talk: "Conference talk",
  vendor_case_study: "Vendor case study",
  press_release: "Press release",
  other: "Other",
};

export const STAGE_LABELS: Record<DeploymentStage, string> = {
  production: "In production",
  pilot: "Pilot",
  announced: "Announced",
  unknown: "Stage unknown",
};

// French labels for the bilingual chrome (data stays in English).
export const SOURCE_TYPE_LABELS_FR: Record<SourceType, string> = {
  company_official: "Officiel entreprise",
  earnings_call: "Résultats financiers",
  news_media: "Presse",
  conference_talk: "Conférence",
  vendor_case_study: "Cas client éditeur",
  press_release: "Communiqué de presse",
  other: "Autre",
};

export const STAGE_LABELS_FR: Record<DeploymentStage, string> = {
  production: "En production",
  pilot: "Pilote",
  announced: "Annoncé",
  unknown: "Statut inconnu",
};
