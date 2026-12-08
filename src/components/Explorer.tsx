"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { ListEntry } from "@/lib/list";
import { ConfidenceBadge, StageBadge, UnnamedBadge } from "@/components/badges";
import { useLang, type Lang } from "@/lib/lang";
import { REGIMES, regimeOf, type RegimeKey } from "@/lib/regulation";
import { CODA, CODA_ORDER, codaQuadrant, codaRank, type CodaKey } from "@/lib/coda";
import { CodaBadge } from "@/components/badges";
import Bi from "@/components/Bi";
import { sectorFr, vendorFr } from "@/lib/labels";
import {
  FUNCTIONS,
  INDUSTRIES,
  groupLabel,
  industryOf,
  presentGroups,
  vendorGroups,
  vendorLabel,
  vendorOf,
} from "@/lib/taxonomy";

type ConfidenceFilter = "any" | "high" | "medium" | "independent";
type TypeFilter = "" | "named" | "unnamed";
type SortKey = "az" | "newest" | "confidence" | "coda";

interface Filters {
  q: string;
  type: TypeFilter;
  coda: "" | CodaKey;
  regulation: "" | RegimeKey;
  sector: string;
  region: string;
  country: string;
  industry: string;
  fn: string;
  vendor: string;
  stage: string;
  confidence: ConfidenceFilter;
  withResult: boolean;
}

const EMPTY: Filters = {
  q: "",
  type: "",
  coda: "",
  regulation: "",
  sector: "",
  region: "",
  country: "",
  industry: "",
  fn: "",
  vendor: "",
  stage: "",
  confidence: "any",
  withResult: false,
};

// The filters shown by default; the others fold behind "More filters".
const PRIMARY: (keyof Filters)[] = ["sector", "fn", "coda", "withResult"];

// The index paginates client-side: only the first FIRST cards ship in the static
// HTML, so the directory opens on a readable handful rather than a wall, and the
// rest reveal in batches of PAGE on demand.
const FIRST = 6;
const PAGE = 20;

const STR = {
  en: {
    placeholder: "Search company, solution, vendor or use case…  (press / to focus)",
    type: "Type", named: "Named agents", unnamed: "Unnamed agents", allTypes: "All entries",
    regulation: "Regulation", allRegimes: "All regimes",
    coda: "CODA™ quadrant", allCoda: "All quadrants", codaSort: "CODA™ maturity (level × scope)",
    sector: "Sector", region: "Region", country: "Country", industry: "Industry",
    department: "Department", vendor: "Vendor", stage: "Stage", confidence: "Confidence",
    sort: "Sort", allSectors: "All sectors", allRegions: "All regions", allCountries: "All countries",
    allIndustries: "All industries", allDepartments: "All departments", allVendors: "All vendors",
    allStages: "All stages", anyConfidence: "Any confidence",
    prod: "In production", pilot: "Pilot", announced: "Announced", unknown: "Unknown",
    high: "High (≥ 70%)", medium: "Medium+ (≥ 50%)", independent: "Independently sourced",
    az: "Company A to Z", newest: "Most recent proof first", conf: "Confidence first", proof: "Made public",
    of: "of", deployments: "deployments", reset: "Reset all filters",
    showMore: "Show more", showAll: "Show all", showing: "Showing",
    dataNote: "Sources are quoted in their own language.",
    fn: "Function", allFns: "All functions", withResult: "With quantified results",
    more: "More filters", less: "Fewer filters",
  },
  fr: {
    placeholder: "Rechercher une entreprise, une solution, un éditeur…  (touche / pour cibler)",
    type: "Type", named: "Agents nommés", unnamed: "Agents sans nom", allTypes: "Toutes les fiches",
    regulation: "Régulation", allRegimes: "Tous les cadres",
    coda: "Quadrant CODA™", allCoda: "Tous les quadrants", codaSort: "Maturité CODA™ (niveau × portée)",
    sector: "Secteur", region: "Région", country: "Pays", industry: "Industrie",
    department: "Département", vendor: "Éditeur", stage: "Statut", confidence: "Confiance",
    sort: "Tri", allSectors: "Tous les secteurs", allRegions: "Toutes les régions", allCountries: "Tous les pays",
    allIndustries: "Toutes les industries", allDepartments: "Tous les départements", allVendors: "Tous les éditeurs",
    allStages: "Tous les statuts", anyConfidence: "Toute confiance",
    prod: "En production", pilot: "Pilote", announced: "Annoncé", unknown: "Inconnu",
    high: "Élevée (≥ 70 %)", medium: "Moyenne+ (≥ 50 %)", independent: "Sources indépendantes",
    az: "Entreprise A à Z", newest: "Preuves les plus récentes", conf: "Confiance d'abord", proof: "Rendu public en",
    of: "sur", deployments: "déploiements", reset: "Réinitialiser les filtres",
    showMore: "Voir plus", showAll: "Tout afficher", showing: "Affichage",
    dataNote: "Les sources citées restent dans leur langue.",
    fn: "Fonction", allFns: "Toutes les fonctions", withResult: "Avec résultat chiffré",
    more: "Plus de filtres", less: "Moins de filtres",
  },
} satisfies Record<Lang, Record<string, string>>;

function uniqueValues(entries: ListEntry[], key: keyof ListEntry): string[] {
  return [...new Set(entries.map((e) => String(e[key])).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b),
  );
}

function matches(e: ListEntry, f: Filters): boolean {
  if (f.type === "named" && e.solution_named === false) return false;
  if (f.type === "unnamed" && e.solution_named !== false) return false;
  if (f.coda && codaQuadrant(e.coda) !== f.coda) return false;
  if (f.regulation && regimeOf(e)?.key !== f.regulation) return false;
  if (f.sector && e.sector !== f.sector) return false;
  if (f.region && e.region !== f.region) return false;
  if (f.country && e.company_country !== f.country) return false;
  if (f.industry && industryOf(e) !== f.industry) return false;
  if (f.fn && e.fn !== f.fn) return false;
  if (f.vendor && vendorOf(e) !== f.vendor) return false;
  if (f.withResult && !e.figure) return false;
  if (f.stage && e.deployment_stage !== f.stage) return false;
  if (f.confidence === "high" && e.confidence < 0.7) return false;
  if (f.confidence === "medium" && e.confidence < 0.5) return false;
  // marketing_only is the build's answer to sources.every(isMarketingType),
  // empty array included, so a fiche with no public source is still left out
  // of "independently sourced" exactly as it was.
  if (f.confidence === "independent" && e.marketing_only) return false;
  if (f.q) {
    const hay = [e.company, e.solution_name, e.vendor, e.use_case, e.use_case_fr, e.company_country, e.industry, e.sector, sectorFr(e.sector)]
      .join(" ")
      .toLowerCase();
    if (!hay.includes(f.q.toLowerCase())) return false;
  }
  return true;
}

function Select({
  label,
  value,
  onChange,
  options,
  anyLabel,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  anyLabel: string;
}) {
  return (
    <label className="flex min-w-36 flex-1 flex-col gap-1 sm:flex-none">
      <span className="kicker text-muted">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-lavender-line bg-paper px-2.5 py-2 text-sm text-ink outline-none transition-colors focus:border-mauve"
      >
        <option value="">{anyLabel}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function Explorer({ entries }: { entries: ListEntry[] }) {
  const [f, setF] = useState<Filters>(EMPTY);
  // Most recent proof first by default: the directory opens on what companies
  // made public lately, not on the alphabet.
  const [sort, setSort] = useState<SortKey>("newest");
  const [more, setMore] = useState(false);
  const [visible, setVisible] = useState(FIRST);
  const [lang] = useLang();
  const t = STR[lang];
  const searchRef = useRef<HTMLInputElement>(null);
  const set = (patch: Partial<Filters>) => setF((prev) => ({ ...prev, ...patch }));

  // Any change to the filters or sort collapses the list back to the first
  // batch. Adjusted during render (React's documented pattern for resetting
  // state when an input changes) rather than in an effect, which would render
  // the long list once before shrinking it back.
  const batchKey = `${JSON.stringify(f)}|${sort}`;
  const [prevBatchKey, setPrevBatchKey] = useState(batchKey);
  if (prevBatchKey !== batchKey) {
    setPrevBatchKey(batchKey);
    setVisible(FIRST);
  }

  // The globe dispatches this when a marker is clicked: either a country
  // name (string) or {key: "country" | "region", value} for special places
  // such as Antarctica.
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent).detail as string | { key: "country" | "region"; value: string };
      if (typeof d === "string") setF((prev) => ({ ...prev, country: d }));
      else if (d?.key === "region") setF((prev) => ({ ...prev, region: d.value, country: "" }));
      else if (d?.key === "country") setF((prev) => ({ ...prev, country: d.value }));
    };
    window.addEventListener("agentipedia:country", on);
    return () => window.removeEventListener("agentipedia:country", on);
  }, []);

  useEffect(() => {
    const on = (e: Event) => setF((prev) => ({ ...prev, coda: (e as CustomEvent).detail as CodaKey }));
    window.addEventListener("agentipedia:coda", on);
    return () => window.removeEventListener("agentipedia:coda", on);
  }, []);

  // The hero search and the home page shortcuts (sector suggestions, function
  // entries) hand the index a query or a single filter, on a clean slate.
  useEffect(() => {
    const onQuery = (e: Event) => setF({ ...EMPTY, q: String((e as CustomEvent).detail ?? "") });
    const onFilter = (e: Event) => {
      const { key, value } = (e as CustomEvent).detail as { key: keyof Filters; value: string };
      setF({ ...EMPTY, [key]: value });
      if (!PRIMARY.includes(key)) setMore(true);
    };
    window.addEventListener("agentipedia:query", onQuery);
    window.addEventListener("agentipedia:filter", onFilter);
    return () => {
      window.removeEventListener("agentipedia:query", onQuery);
      window.removeEventListener("agentipedia:filter", onFilter);
    };
  }, []);

  // "/" focuses the search from anywhere on the page.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      e.preventDefault();
      searchRef.current?.focus();
      searchRef.current?.scrollIntoView({ block: "center" });
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  const results = useMemo(() => {
    const list = entries.filter((e) => matches(e, f));
    if (sort === "newest")
      // By first public proof; fiches with no readable source date go last.
      list.sort(
        (a, b) =>
          (b.evidence_date ?? "").localeCompare(a.evidence_date ?? "") ||
          b.confidence - a.confidence ||
          a.company.localeCompare(b.company),
      );
    else if (sort === "confidence")
      list.sort((a, b) => b.confidence - a.confidence || a.company.localeCompare(b.company));
    else if (sort === "coda")
      // Descending like every other sort: the most mature first, unscored last.
      list.sort((a, b) => codaRank(b.coda) - codaRank(a.coda) || a.company.localeCompare(b.company));
    else list.sort((a, b) => a.company.localeCompare(b.company));
    return list;
  }, [entries, f, sort]);

  // Only the groups the catalogue actually fills. Both taxonomies classify all
  // 676 fiches today, so "Other industries" and "Other functions" would be
  // options that return nothing; they come back by themselves the day the
  // engine writes a department or an industry no rule recognises.
  const fnGroups = useMemo(() => presentGroups(FUNCTIONS, entries, (e) => e.fn), [entries]);
  const industryGroups = useMemo(() => presentGroups(INDUSTRIES, entries, industryOf), [entries]);

  const active = JSON.stringify(f) !== JSON.stringify(EMPTY);
  const opt = (vals: string[]) => vals.map((v) => ({ value: v, label: v }));

  // Active-filter chips (label shown, one-click removal).
  const chips: { key: keyof Filters; label: string }[] = [];
  if (f.q) chips.push({ key: "q", label: `“${f.q}”` });
  if (f.type) chips.push({ key: "type", label: f.type === "named" ? t.named : t.unnamed });
  if (f.coda) chips.push({ key: "coda", label: `${f.coda} · ${lang === "fr" ? CODA[f.coda].fr : CODA[f.coda].en}` });
  if (f.regulation) {
    const r = REGIMES.find((x) => x.key === f.regulation);
    if (r) chips.push({ key: "regulation", label: lang === "fr" ? r.fr : r.en });
  }
  const fr = lang === "fr";
  if (f.sector) chips.push({ key: "sector", label: fr ? sectorFr(f.sector) : f.sector });
  if (f.fn) chips.push({ key: "fn", label: groupLabel(FUNCTIONS, f.fn, fr) });
  (["region", "country"] as const).forEach((k) => {
    if (f[k]) chips.push({ key: k, label: f[k] });
  });
  if (f.industry) chips.push({ key: "industry", label: groupLabel(INDUSTRIES, f.industry, fr) });
  if (f.vendor) chips.push({ key: "vendor", label: vendorLabel(f.vendor, fr) });
  if (f.withResult) chips.push({ key: "withResult", label: t.withResult });
  if (f.stage) chips.push({ key: "stage", label: { production: t.prod, pilot: t.pilot, announced: t.announced, unknown: t.unknown }[f.stage] ?? f.stage });
  if (f.confidence !== "any")
    chips.push({ key: "confidence", label: { high: t.high, medium: t.medium, independent: t.independent, any: "" }[f.confidence] });

  return (
    <div className="mt-8">
      {/* ===== Toolbar ===== */}
      <div className="rounded-2xl border border-lavender-line bg-lilac-soft p-4 md:p-5">
        <input
          ref={searchRef}
          type="search"
          value={f.q}
          onChange={(e) => set({ q: e.target.value })}
          placeholder={t.placeholder}
          aria-label={t.placeholder}
          className="w-full rounded-xl border border-lavender-line bg-paper px-4 py-3 text-[0.95rem] outline-none transition-colors placeholder:text-muted focus:border-mauve"
        />
        <div className="mt-4 flex flex-wrap items-end gap-3">
          {uniqueValues(entries, "sector").length > 1 && (
            <Select
              label={t.sector}
              value={f.sector}
              onChange={(v) => set({ sector: v })}
              options={uniqueValues(entries, "sector").map((v) => ({ value: v, label: fr ? sectorFr(v) : v }))}
              anyLabel={t.allSectors}
            />
          )}
          <Select
            label={t.fn}
            value={f.fn}
            onChange={(v) => set({ fn: v })}
            options={fnGroups.map((g) => ({ value: g.key, label: fr ? g.fr : g.en }))}
            anyLabel={t.allFns}
          />
          <Select
            label={t.coda}
            value={f.coda}
            onChange={(v) => set({ coda: v as Filters["coda"] })}
            options={CODA_ORDER.map((k) => ({ value: k, label: `${k} · ${fr ? CODA[k].fr : CODA[k].en}` }))}
            anyLabel={t.allCoda}
          />
          <Select
            label={t.sort}
            value={sort === "newest" ? "" : sort}
            onChange={(v) => setSort((v || "newest") as SortKey)}
            options={[
              { value: "confidence", label: t.conf },
              { value: "coda", label: t.codaSort },
              { value: "az", label: t.az },
            ]}
            anyLabel={t.newest}
          />
          <label
            className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm font-bold transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#6b2bd9] ${
              f.withResult ? "border-mauve bg-mauve text-white" : "border-lavender-line bg-paper text-ink hover:border-mauve"
            }`}
          >
            <input
              type="checkbox"
              className="sr-only"
              checked={f.withResult}
              onChange={(e) => set({ withResult: e.target.checked })}
            />
            <span aria-hidden>{f.withResult ? "✓" : "+"}</span>
            {t.withResult}
          </label>
          <button
            type="button"
            onClick={() => setMore((m) => !m)}
            aria-expanded={more}
            className="px-1 py-2 text-sm font-bold text-mauve transition-colors hover:text-mauve-deep"
          >
            {more ? t.less : t.more}
          </button>
        </div>
        {more && (
          <div className="mt-3 flex flex-wrap gap-3 border-t border-lavender-line pt-3">
            <Select
              label={t.type}
              value={f.type}
              onChange={(v) => set({ type: v as TypeFilter })}
              options={[
                { value: "named", label: t.named },
                { value: "unnamed", label: t.unnamed },
              ]}
              anyLabel={t.allTypes}
            />
            <Select label={t.region} value={f.region} onChange={(v) => set({ region: v })} options={opt(uniqueValues(entries, "region"))} anyLabel={t.allRegions} />
            <Select label={t.country} value={f.country} onChange={(v) => set({ country: v })} options={opt(uniqueValues(entries, "company_country"))} anyLabel={t.allCountries} />
            <Select
              label={t.industry}
              value={f.industry}
              onChange={(v) => set({ industry: v })}
              options={industryGroups.map((g) => ({ value: g.key, label: fr ? g.fr : g.en }))}
              anyLabel={t.allIndustries}
            />
            <Select
              label={t.vendor}
              value={f.vendor}
              onChange={(v) => set({ vendor: v })}
              options={vendorGroups(entries).map((k) => ({ value: k, label: vendorLabel(k, fr) }))}
              anyLabel={t.allVendors}
            />
            <Select
              label={t.stage}
              value={f.stage}
              onChange={(v) => set({ stage: v })}
              options={[
                { value: "production", label: t.prod },
                { value: "pilot", label: t.pilot },
                { value: "announced", label: t.announced },
                { value: "unknown", label: t.unknown },
              ]}
              anyLabel={t.allStages}
            />
            <Select
              label={t.confidence}
              value={f.confidence}
              onChange={(v) => set({ confidence: v as ConfidenceFilter })}
              options={[
                { value: "high", label: t.high },
                { value: "medium", label: t.medium },
                { value: "independent", label: t.independent },
              ]}
              anyLabel={t.anyConfidence}
            />
            <Select
              label={t.regulation}
              value={f.regulation}
              onChange={(v) => set({ regulation: v as Filters["regulation"] })}
              options={REGIMES.map((r) => ({ value: r.key, label: fr ? r.fr : r.en }))}
              anyLabel={t.allRegimes}
            />
          </div>
        )}

        {chips.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {chips.map((c) => (
              <button
                key={c.key}
                onClick={() => set({ [c.key]: c.key === "confidence" ? "any" : c.key === "withResult" ? false : "" } as Partial<Filters>)}
                className="inline-flex items-center gap-1.5 rounded-full bg-mauve px-3 py-1 text-xs font-bold text-white transition-colors hover:bg-mauve-deep"
              >
                {c.label}
                <span aria-hidden>✕</span>
              </button>
            ))}
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">
            <span className="font-bold text-ink">{results.length}</span> {t.of} {entries.length}{" "}
            {t.deployments}
            <span className="lang-fr"> · {STR.fr.dataNote}</span>
          </p>
          {active && (
            <button
              onClick={() => setF(EMPTY)}
              className="text-sm font-bold text-mauve transition-colors hover:text-mauve-deep"
            >
              {t.reset}
            </button>
          )}
        </div>
      </div>

      {/* ===== Results ===== */}
      {results.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-lavender-line p-12 text-center">
          {entries.length === 0 ? (
            <>
              <p className="text-lg font-bold">
                <Bi en="The catalog is empty right now." fr="Le catalogue est vide pour le moment." />
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                <Bi
                  en="The curation engine has not completed its first discovery run yet. Entries appear here automatically once verified deployments are found."
                  fr="Le moteur de curation n'a pas encore terminé sa première collecte. Les fiches apparaîtront ici dès que des déploiements vérifiés seront trouvés."
                />
              </p>
            </>
          ) : (
            <>
              <p className="text-lg font-bold">
                <Bi en="No deployment matches these filters." fr="Aucun déploiement ne correspond à ces filtres." />
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                <Bi
                  en="Your search and filters excluded every entry. Loosen a filter or clear everything to start over."
                  fr="Votre recherche et vos filtres excluent toutes les fiches. Élargissez un filtre ou réinitialisez tout pour repartir de zéro."
                />
              </p>
              <button
                onClick={() => setF(EMPTY)}
                className="mt-5 rounded-full bg-mauve px-5 py-2.5 text-sm font-bold uppercase tracking-wider text-white transition-colors hover:bg-mauve-deep"
              >
                {t.reset}
              </button>
            </>
          )}
        </div>
      ) : (
        <>
        <ul className="mt-8 grid gap-5 pb-4 md:grid-cols-2">
          {results.slice(0, visible).map((e, i) => (
            <li key={e.id} className="card-in" style={{ "--i": Math.min(i, 12) } as React.CSSProperties}>
              <Link
                href={`/entry/${e.id}`}
                className="group flex h-full flex-col rounded-2xl border border-lavender-line bg-paper p-5 transition-all hover:-translate-y-0.5 hover:border-mauve hover:shadow-[0_10px_30px_-12px_rgb(107_43_217/0.35)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-extrabold leading-snug">{e.company}</p>
                    <p className="mt-0.5 text-sm font-bold text-mauve">
                      {e.solution_name}
                      {e.vendor && e.vendor !== e.solution_name && (
                        <span className="font-semibold text-muted">
                          {" "}
                          · <Bi en={e.vendor} fr={vendorFr(e.vendor)} />
                        </span>
                      )}
                    </p>
                  </div>
                  <span className="kicker shrink-0 rounded bg-lilac px-2 py-1 text-mauve-deep">
                    {e.region}
                  </span>
                </div>
                <p className="mt-3 line-clamp-3 flex-1 text-sm leading-relaxed text-ink-soft">
                  <Bi en={e.use_case} fr={e.use_case_fr || e.use_case} />
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {e.coda && <CodaBadge coda={e.coda} />}
                  {e.solution_named === false && <UnnamedBadge />}
                  <StageBadge stage={e.deployment_stage} />
                  <ConfidenceBadge
                    confidence={e.confidence}
                    reason={e.confidence_reason}
                    sourceCount={e.source_count}
                    marketingOnly={!!e.marketing_only}
                  />
                  <span className="ml-auto text-right text-xs text-muted">
                    {e.evidence_date && (
                      <span className="block font-bold text-ink-soft">
                        {t.proof}{" "}
                        {new Date(`${e.evidence_date.slice(0, 7)}-01T00:00:00Z`).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", {
                          month: "long",
                          year: "numeric",
                          timeZone: "UTC",
                        })}
                      </span>
                    )}
                    {e.source_count} source{e.source_count > 1 ? "s" : ""}
                    {e.source_host ? ` · ${e.source_host}` : ""}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
        {visible < results.length && (
          <div className="mt-8 flex flex-col items-center gap-3">
            <p className="text-sm text-muted">
              {t.showing} {Math.min(visible, results.length)} {t.of} {results.length}
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                onClick={() => setVisible((v) => v + PAGE)}
                className="rounded-full bg-mauve px-6 py-2.5 text-sm font-bold uppercase tracking-wider text-white transition-colors hover:bg-mauve-deep"
              >
                {t.showMore} (+{Math.min(PAGE, results.length - visible)})
              </button>
              <button
                onClick={() => setVisible(results.length)}
                className="rounded-full border border-lavender-line px-6 py-2.5 text-sm font-bold uppercase tracking-wider text-mauve transition-colors hover:border-mauve"
              >
                {t.showAll} ({results.length})
              </button>
            </div>
          </div>
        )}
        </>
      )}
    </div>
  );
}
