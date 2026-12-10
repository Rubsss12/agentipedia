import type { DeploymentStage, SourceType } from "@/lib/types";
import {
  isMarketingType,
  SOURCE_TYPE_LABELS,
  SOURCE_TYPE_LABELS_FR,
  STAGE_LABELS,
  STAGE_LABELS_FR,
} from "@/lib/types";
import { confidencePercent, confidencePercentFr } from "@/lib/format";
import { confidenceReason } from "@/lib/confidence-reason";
import Bi from "@/components/Bi";

// Confidence semantics: >= 0.7 solid evidence, 0.5-0.7 reported but thinner,
// <= 0.5 usually vendor-marketing-capped. Vendor-only entries always show the
// caution treatment no matter the number.
export function ConfidenceBadge({
  confidence,
  reason: rawReason,
  reasonFr,
  sourceCount,
  marketingOnly,
}: {
  confidence: number;
  reason: string;
  /** Absent on an Explorer card: the client payload does not carry the French
   *  paragraph, and the fallback below is what happens then. */
  reasonFr?: string;
  sourceCount: number;
  /** Every source is vendor marketing. The caller answers this, because the
   *  fiche has the sources and the Explorer has the build's answer to the
   *  same question, and neither should hand the other an array to re-reduce. */
  marketingOnly: boolean;
}) {
  // The tooltip was the stored confidence_reason in both language modes, so a
  // French reader was answered in English, and on the 130 fiches whose reason
  // is written by code in French an English reader was answered in French.
  // confidenceReason swaps those generated sentences either way; the badge is
  // then emitted once per language, because a title attribute cannot hold two
  // spans. Where no confidence_reason_fr reaches this component the French
  // side falls back to the English text, which is what the fiche itself does.
  const reason = confidenceReason(rawReason, reasonFr);
  // A case the team entered with no public source is labelled for what it is,
  // the client told us, rather than borrowing the confidence scale, which
  // measures public evidence.
  if (sourceCount === 0) {
    const cls = "inline-flex items-center gap-1 rounded-full bg-lilac px-2.5 py-1 text-[0.7rem] font-bold text-mauve-deep";
    return (
      <>
        <span className={`lang-en ${cls}`} title={reason.en}>
          Client-sourced
        </span>
        <span className={`lang-fr ${cls}`} title={reason.fr}>
          Source client
        </span>
      </>
    );
  }
  // Past the branch above there is at least one source, so "every source is
  // marketing" and "vendor-sourced" are the same statement.
  const vendor = marketingOnly;
  const c = confidence;
  const tone = vendor
    ? "bg-warn-bg text-warn"
    : c >= 0.7
      ? "bg-ok-bg text-ok"
      : "bg-lilac text-mauve-deep";
  const label = vendor
    ? { en: "Vendor-sourced", fr: "Source éditeur" }
    : c >= 0.7
      ? { en: "Confirmed", fr: "Confirmé" }
      : { en: "Reported", fr: "Rapporté" };
  const cls = `inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.7rem] font-bold ${tone}`;
  const pct = <span>· {confidencePercent(c)}</span>;
  const pctFr = <span>· {confidencePercentFr(c)}</span>;
  return (
    <>
      <span className={`lang-en ${cls}`} title={reason.en}>
        {label.en}
        {pct}
      </span>
      <span className={`lang-fr ${cls}`} title={reason.fr}>
        {label.fr}
        {pctFr}
      </span>
    </>
  );
}

// Production is a factual status, not a highlight: slate ink, never the brand mauve.
const STAGE_TONES: Record<DeploymentStage, string> = {
  production: "bg-[#3f4657] text-white",
  pilot: "bg-mauve-ink/10 text-mauve-ink",
  announced: "bg-lilac text-mauve-deep",
  unknown: "bg-ink/5 text-muted",
};

export function StageBadge({ stage }: { stage: DeploymentStage }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-[0.7rem] font-bold ${STAGE_TONES[stage]}`}>
      <Bi en={STAGE_LABELS[stage]} fr={STAGE_LABELS_FR[stage]} />
    </span>
  );
}

// The unnamed collection: deployment confirmed, agent has no public name.
export function UnnamedBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-coral-bg px-2.5 py-1 text-[0.7rem] font-bold text-coral-deep">
      <span
        aria-hidden
        className="inline-block h-1.5 w-1.5 rounded-full"
        style={{ background: "#f2764f" }}
      />
      <Bi en="Unnamed agent" fr="Agent sans nom" />
    </span>
  );
}

import { CODA, codaDeclared, codaQuadrant, codaScope, type CodaScore } from "@/lib/coda";

// Quadrant pill computed from the two axes; the amber ring flags an entry
// whose observed autonomy exceeds what its documented locks authorize.
export function CodaBadge({ coda }: { coda: CodaScore }) {
  const key = codaQuadrant(coda);
  if (!key) return null;
  const q = CODA[key];
  const declared = codaDeclared(coda);
  const capped = coda.observed > declared;
  // Emitted once per language, like the two badges above, so the tooltip is
  // not half in the language the reader did not choose. q.deep, not q.color:
  // white on the lighter shade falls to 2.5:1.
  const cls = "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.7rem] font-bold text-white";
  const scope = codaScope(coda.links);
  const side = (lang: "en" | "fr") => (
    <span
      className={`lang-${lang} ${cls}`}
      style={{ background: q.deep }}
      title={`${lang === "fr" ? q.taglineFr : q.taglineEn} · ${scope}/10`}
    >
      <span className="font-black tabular-nums">N{declared}</span>
      {lang === "fr" ? q.fr : q.en}
      {capped && (
        <span
          aria-hidden
          title={lang === "fr" ? "observé > déclaré" : "observed > declared"}
          className="inline-block h-2 w-2 rounded-full border-2 border-[#ffd9a8] bg-transparent"
        />
      )}
    </span>
  );
  return (
    <>
      {side("en")}
      {side("fr")}
    </>
  );
}

export function SourceTypeChip({ type }: { type: SourceType }) {
  const marketing = isMarketingType(type);
  return (
    <span
      className={`inline-flex rounded px-1.5 py-0.5 text-[0.65rem] font-bold uppercase tracking-wide ${
        marketing ? "bg-warn-bg text-warn" : "bg-lilac text-mauve-deep"
      }`}
    >
      <Bi en={SOURCE_TYPE_LABELS[type]} fr={SOURCE_TYPE_LABELS_FR[type]} />
    </span>
  );
}

/**
 * Marks a fiche the HUB Institute team added by hand (client cases, cases
 * spotted off-engine) rather than one the curation engine discovered. The rule
 * is identical either way (named company, named solution, sourced); this only
 * makes the provenance explicit.
 */
export function ManualBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-lilac px-2.5 py-1 text-[0.7rem] font-bold text-mauve-deep">
      <span
        aria-hidden
        className="inline-block h-1.5 w-1.5 rounded-full"
        style={{ background: "#6b2bd9" }}
      />
      <Bi en="Added by HUB Institute" fr="Ajouté par le HUB Institute" />
    </span>
  );
}
