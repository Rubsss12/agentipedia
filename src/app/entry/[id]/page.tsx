import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getEntries, getEntry, isVendorSourced } from "@/lib/data";
import { SOURCE_TYPE_LABELS, SOURCE_TYPE_LABELS_FR, isMarketingType } from "@/lib/types";
import { ConfidenceBadge, StageBadge, SourceTypeChip, UnnamedBadge, ManualBadge } from "@/components/badges";
import { sectorSlug } from "@/lib/sectors";
import { confidencePercent, confidencePercentFr, formatDate, hostOf, metaDescription } from "@/lib/format";
import { regimeOf } from "@/lib/regulation";
import { CodaBadge } from "@/components/badges";
import CodaCard from "@/components/CodaCard";
import BadgeEmbed from "@/components/BadgeEmbed";
import Bi from "@/components/Bi";
import JsonLd from "@/components/JsonLd";
import { SITE_URL, PUBLISHER, OG_IMAGE } from "@/lib/site";
import { takeaways, takeawaySentence } from "@/lib/takeaway";
import { vendorOf, vendorLabel, VENDOR_NONE } from "@/lib/taxonomy";
import { vendorFr } from "@/lib/labels";
import { sectorFr, regionFr, countryFr } from "@/lib/labels";
import { confidenceReason } from "@/lib/confidence-reason";

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return getEntries().map((e) => ({ id: e.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const e = getEntry(id);
  if (!e) return {};
  const title = `${e.company} × ${e.solution_name}`;
  const path = `/entry/${e.id}`;
  const summary = metaDescription(e.use_case);
  // The layout template appends " · Agentipedia by HUB Institute", 31 characters
  // a search result has no room for once the company and the solution are long
  // names in their own right. Past 60 characters the entry keeps the title to
  // itself: nothing is lost, and what a reader sees is the deployment.
  return {
    title: title.length > 60 ? { absolute: title } : title,
    description: summary,
    keywords: [e.company, e.solution_name, e.vendor, e.sector, e.industry, "AI agent", "agentic AI"].filter(Boolean) as string[],
    alternates: { canonical: path },
    openGraph: {
      title: `${title} · Agentipedia`,
      description: summary,
      url: path,
      type: "article",
      siteName: "Agentipedia by HUB Institute",
      images: [OG_IMAGE],
    },
  };
}

function Fact({ label, value }: { label: React.ReactNode; value: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-lavender-line bg-paper px-4 py-3">
      <p className="kicker text-muted">{label}</p>
      <p className="mt-1 text-sm font-bold">{value || "-"}</p>
    </div>
  );
}

export default async function EntryPage({ params }: Props) {
  const { id } = await params;
  const entry = getEntry(id);
  if (!entry) notFound();
  const regime = regimeOf(entry);

  // Neighbours. A fiche used to link to nothing but the home page, which left
  // every one of them a dead end: no way to walk from one deployment to a
  // comparable one, and no path for a crawler either. Same sector first, then
  // the same platform, closest company names first so the list is stable.
  const others = getEntries().filter((e) => e.id !== entry.id);
  const sameSector = others
    .filter((e) => e.sector === entry.sector)
    .sort((a, b) => a.company.localeCompare(b.company, "en"))
    .slice(0, 8);
  const vendorKey = vendorOf(entry);
  const sameVendor =
    vendorKey === VENDOR_NONE
      ? []
      : others
          .filter((e) => vendorOf(e) === vendorKey && !sameSector.some((s) => s.id === e.id))
          .sort((a, b) => a.company.localeCompare(b.company, "en"))
          .slice(0, 8);
  const url = `${SITE_URL}/entry/${entry.id}/`;
  const title = `${entry.company} × ${entry.solution_name}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: title,
        description: entry.use_case,
        abstract: takeawaySentence(entry),
        url,
        datePublished: entry.first_seen_date,
        inLanguage: "en",
        isAccessibleForFree: true,
        about: {
          "@type": "Organization",
          name: entry.company,
          ...(entry.company_country
            ? { address: { "@type": "PostalAddress", addressCountry: entry.company_country } }
            : {}),
        },
        mentions: {
          "@type": "SoftwareApplication",
          name: entry.solution_name,
          applicationCategory: "AI agent",
          ...(entry.vendor ? { author: { "@type": "Organization", name: entry.vendor } } : {}),
        },
        keywords: [entry.sector, entry.industry, entry.vendor, "AI agent", "agentic AI"].filter(Boolean).join(", "),
        isPartOf: { "@type": "WebSite", name: "Agentipedia", url: `${SITE_URL}/` },
        publisher: PUBLISHER,
        ...(entry.sources?.length ? { citation: entry.sources.map((s) => s.url) } : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Agentipedia", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: entry.sector, item: `${SITE_URL}/sector/${sectorSlug(entry.sector)}/` },
          { "@type": "ListItem", position: 3, name: title, item: url },
        ],
      },
    ],
  };

  return (
    <main className="mx-auto max-w-4xl px-6 pb-8 pt-10">
      <JsonLd data={jsonLd} />
      <nav className="text-sm text-muted">
        <Link href="/" className="font-bold text-mauve transition-colors hover:text-mauve-deep">
          <Bi en="← Back to the index" fr="← Retour à l'index" />
        </Link>
      </nav>

      <header className="mt-6">
        <p className="kicker text-mauve">
          <Link href={`/sector/${sectorSlug(entry.sector)}`} className="hover:underline">
            <Bi en={entry.sector} fr={sectorFr(entry.sector)} />
          </Link>{" "}
          · <Bi en={entry.region} fr={regionFr(entry.region)} /> ·{" "}
          <Bi en={entry.company_country} fr={countryFr(entry.company_country)} />
        </p>
        <h1 className="mt-2 text-3xl font-black uppercase leading-tight tracking-tight md:text-4xl">
          {entry.company}
        </h1>
        <p className="mt-2 text-xl font-bold text-mauve-deep">
          {entry.solution_name}
          {entry.vendor && entry.vendor !== entry.solution_name && (
            <span className="text-muted">
              {" "}
              · <Bi en="Vendor:" fr="Éditeur :" />{" "}
              <Bi en={entry.vendor} fr={vendorFr(entry.vendor)} />
            </span>
          )}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {entry.coda && <CodaBadge coda={entry.coda} />}
          {entry.solution_named === false && <UnnamedBadge />}
          {entry.provenance === "manual" && entry.sources.length > 0 && <ManualBadge />}
          <StageBadge stage={entry.deployment_stage} />
          <ConfidenceBadge
            confidence={entry.confidence}
            reason={entry.confidence_reason}
            reasonFr={entry.confidence_reason_fr}
            sourceCount={entry.sources.length}
            marketingOnly={entry.sources.every((s) => isMarketingType(s.source_type))}
          />
        </div>
        {entry.solution_named === false && (
          <p className="mt-3 max-w-2xl rounded-lg bg-coral-bg px-3 py-2 text-sm font-semibold text-coral-deep">
            <Bi
              en="The deployment is verified by non-marketing sources, but the agent has no public product name. The descriptor above is ours; nothing is guessed."
              fr="Le déploiement est vérifié par des sources non marketing, mais l'agent n'a pas de nom public. Le descriptif ci-dessus est le nôtre ; rien n'est deviné."
            />
          </p>
        )}
      </header>

      {/* What the agent does comes first, in the fuchsia of the lead CTA. */}
      <section className="mt-8 rounded-2xl border-l-4 border-[#e11e8c] bg-[#fdeef6] px-5 py-4">
        <h2 className="kicker text-[#c4157a]">
          <Bi en="What the agent does" fr="Ce que fait l'agent" />
        </h2>
        <p className="mt-2 text-lg leading-relaxed text-ink">
          <Bi en={entry.use_case} fr={entry.use_case_fr || entry.use_case} />
        </p>
      </section>

      {/* Key facts next: the block a reader, or a model, can lift whole,
          assembled from the fiche's own fields so it reads in both languages. */}
      <section className="mt-8 rounded-2xl border border-lavender-line bg-paper px-5 py-5">
        <h2 className="kicker text-mauve">
          <Bi en="Key facts" fr="Ce qu'il faut retenir" />
        </h2>
        <ul className="mt-3 grid gap-2.5">
          {takeaways(entry).map((t, i) => (
            <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-ink-soft">
              <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-mauve" />
              <span>
                <Bi en={t.en} fr={t.fr} />
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
        <Fact label={<Bi en="Sector" fr="Secteur" />} value={<Bi en={entry.sector} fr={sectorFr(entry.sector)} />} />
        <Fact label={<Bi en="Industry" fr="Industrie" />} value={entry.industry ? <Bi en={entry.industry} fr={entry.industry_fr || entry.industry} /> : ""} />
        <Fact label={<Bi en="Department" fr="Département" />} value={entry.department ? <Bi en={entry.department} fr={entry.department_fr || entry.department} /> : ""} />
        <Fact
          label={<Bi en="Vendor" fr="Éditeur" />}
          value={entry.vendor ? <Bi en={entry.vendor} fr={vendorFr(entry.vendor)} /> : ""}
        />
        <Fact label={<Bi en="Country" fr="Pays" />} value={entry.company_country ? <Bi en={entry.company_country} fr={countryFr(entry.company_country)} /> : ""} />
        <Fact label={<Bi en="Region" fr="Région" />} value={entry.region ? <Bi en={entry.region} fr={regionFr(entry.region)} /> : ""} />
        <Fact label={<Bi en="First catalogued" fr="Ajouté le" />} value={formatDate(entry.first_seen_date)} />
      </section>

      {entry.coda && <CodaCard a={entry.coda} name={`${entry.company} × ${entry.solution_name}`} />}

      {regime && (
        <section className="mt-4 rounded-xl border border-lavender-line bg-lilac-soft px-4 py-3">
          <p className="kicker text-muted">
            <Bi en="AI regulation context" fr="Cadre réglementaire IA" />
          </p>
          <p className="mt-1 text-sm font-bold">
            <Bi en={regime.en} fr={regime.fr} />
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            <Bi en={regime.noteEn} fr={regime.noteFr} />{" "}
            <Bi
              en="Derived from the deploying organization's home country; this is jurisdictional context, not a compliance assessment."
              fr="Déduit du pays de l'organisation ; c'est un contexte juridictionnel, pas une évaluation de conformité."
            />
          </p>
        </section>
      )}

      <section className="mt-10">
        <h2 className="text-xl font-black uppercase tracking-tight">
          <Bi en="Reported outcomes" fr="Résultats rapportés" />
        </h2>
        {entry.reported_outcomes.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            <Bi
              en="No measurable outcomes were reported in the sources. Fields stay empty rather than guessed."
              fr="Aucun résultat mesurable n'est rapporté dans les sources. Les champs restent vides plutôt que devinés."
            />
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {entry.reported_outcomes.map((o, i) => (
              <li
                key={i}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-lavender-line px-4 py-3"
              >
                <div>
                  <p className="text-sm font-bold">
                    <Bi en={o.metric} fr={o.metric_fr || o.metric} />
                  </p>
                  <p className="text-lg font-black text-mauve">
                    <Bi en={o.value} fr={o.value_fr || o.value} />
                  </p>
                </div>
                <div className="text-right">
                  <SourceTypeChip type={o.source_type} />
                  {/* The metric label already says what the figure measured;
                      this is the same statement where the reader is looking at
                      the number, and it is the note the count acts on. A
                      forecast had no branch here, so a target read exactly
                      like a measurement: the count excluded it and the fiche
                      never said so. It is the first branch because it is the
                      strongest thing to know about a number. */}
                  <p className="mt-1 text-[0.7rem] text-muted">
                    {o.forecast ? (
                      <Bi
                        en="a target or projection, not a measured result"
                        fr="un objectif ou une projection, pas un résultat mesuré"
                      />
                    ) : o.off_deployment ? (
                      <Bi
                        en="measured on something other than this deployment"
                        fr="mesuré sur autre chose que ce déploiement"
                      />
                    ) : o.source_type === "vendor_case_study" || o.source_type === "press_release" ? (
                      <Bi en="claimed, not independently confirmed" fr="déclaré, non confirmé indépendamment" />
                    ) : (
                      <Bi en="as reported by this source type" fr="tel que rapporté par ce type de source" />
                    )}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10 rounded-2xl border border-lavender-line bg-lilac-soft p-5">
        <h2 className="text-xl font-black uppercase tracking-tight">
          <Bi en="Confidence:" fr="Confiance :" />{" "}
          <Bi
            en={confidencePercent(entry.confidence)}
            fr={confidencePercentFr(entry.confidence)}
          />
        </h2>
        {/* Curator prose comes from confidence_reason_fr for a French
            reader; the sentences the generators write are paired into both
            languages at render time. See lib/confidence-reason. */}
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          <Bi {...confidenceReason(entry.confidence_reason, entry.confidence_reason_fr)} />
        </p>
        {isVendorSourced(entry) && (
          <p className="mt-3 rounded-lg bg-warn-bg px-3 py-2 text-sm font-semibold text-warn">
            <Bi
              en="Every source for this entry was published by the vendor — a case study, a press release, or its own newsroom, earnings letter or channel. Confidence is capped at 50% until an independent source confirms it."
              fr="Toutes les sources de cette fiche sont publiées par l'éditeur — cas client, communiqué, ou sa propre salle de presse, lettre aux actionnaires ou chaîne. La confiance est plafonnée à 50 % tant qu'une source indépendante ne la confirme pas."
            />
          </p>
        )}
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-black uppercase tracking-tight">Sources</h2>
        {entry.sources.length === 0 && (
          <p className="mt-4 rounded-xl border border-lavender-line bg-lilac-soft px-4 py-3 text-sm text-ink-soft">
            <Bi
              en="Client-sourced: shared with HUB Institute by the company itself, with no public source to date."
              fr="Source client : cas transmis au HUB Institute par l'entreprise elle-même, sans source publique à ce jour."
            />
          </p>
        )}
        <ul className="mt-4 space-y-3">
          {entry.sources.map((s, i) => (
            <li key={i} className="rounded-xl border border-lavender-line px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <SourceTypeChip type={s.source_type} />
                <span className="text-xs font-bold text-muted">{s.publisher}</span>
                <span className="ml-auto text-xs text-muted">
                  <Bi en="retrieved" fr="consulté le" /> {formatDate(s.retrieved_date)}
                </span>
              </div>
              <a
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1.5 block font-bold text-mauve-deep underline-offset-4 transition-colors hover:text-mauve hover:underline"
              >
                {s.title}
              </a>
              <p className="text-xs text-muted">{hostOf(s.url)}</p>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-muted">
          <span className="lang-en">
            Source types explained on the{" "}
            <Link href="/methodology" className="font-bold text-mauve hover:underline">
              methodology page
            </Link>
            . Types: {Object.values(SOURCE_TYPE_LABELS).join(", ").toLowerCase()}.
          </span>
          <span className="lang-fr">
            Les types de sources sont expliqués sur la{" "}
            <Link href="/methodology" className="font-bold text-mauve hover:underline">
              page méthodologie
            </Link>
            . Types : {Object.values(SOURCE_TYPE_LABELS_FR).join(", ").toLowerCase()}.
          </span>
        </p>
      </section>

      {/* Dig deeper into this use case: lead CTA, signed with the HUB mark */}
      <section className="mt-12 rounded-2xl bg-mauve-night p-6 text-white md:p-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/hub-institute-logo-white.svg" alt="HUB Institute" className="h-14 w-auto md:h-16" />
        <h2 className="mt-5 text-xl font-extrabold tracking-tight md:text-2xl">
          <Bi
            en="Want to dig into this use case with HUB Institute?"
            fr="Envie de creuser ce cas d'usage avec le HUB Institute ?"
          />
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/75 md:text-base">
          <Bi
            en={`Understand in detail how ${entry.company} runs ${entry.solution_name}, or launch a similar project in your company. HUB Institute's experts support you, from audit to execution.`}
            fr={`Comprendre en détail comment ${entry.company} déploie ${entry.solution_name}, ou lancer un projet similaire dans votre entreprise : les experts du HUB Institute vous accompagnent, de l'audit à l'exécution.`}
          />
        </p>
        <Link
          href="/#offres"
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#e11e8c] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#c4157a]"
        >
          <Bi en="Talk to an expert" fr="Parler à un expert" /> →
        </Link>
      </section>

      {/* Neighbouring fiches: the only links out of a fiche, and the path a
          crawler needs to reach the whole index from any page. */}
      {(sameSector.length > 0 || sameVendor.length > 0) && (
        <section className="mt-12 rounded-2xl border border-lavender-line bg-paper p-6">
          <h2 className="text-lg font-extrabold tracking-tight">
            <Bi en="Keep reading" fr="Poursuivre la lecture" />
          </h2>
          <div className="mt-5 grid gap-8 md:grid-cols-2">
            {sameSector.length > 0 && (
              <div>
                <h3 className="kicker text-muted">
                  <Bi en={`Also in ${entry.sector}`} fr={`Aussi dans ${sectorFr(entry.sector)}`} />
                </h3>
                <ul className="mt-3 space-y-1.5">
                  {sameSector.map((e) => (
                    <li key={e.id} className="text-sm leading-snug">
                      <Link href={`/entry/${e.id}/`} className="font-bold hover:text-mauve">
                        {e.company}
                      </Link>{" "}
                      <span className="text-muted">{e.solution_name}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href={`/sector/${sectorSlug(entry.sector)}/`}
                  className="mt-3 inline-block text-xs font-bold text-mauve hover:text-mauve-deep"
                >
                  <Bi en="See the whole sector →" fr="Voir tout le secteur →" />
                </Link>
              </div>
            )}
            {sameVendor.length > 0 && (
              <div>
                <h3 className="kicker text-muted">
                  <Bi
                    en={`Other deployments on ${vendorLabel(vendorKey, false)}`}
                    fr={`Autres déploiements sur ${vendorLabel(vendorKey, true)}`}
                  />
                </h3>
                <ul className="mt-3 space-y-1.5">
                  {sameVendor.map((e) => (
                    <li key={e.id} className="text-sm leading-snug">
                      <Link href={`/entry/${e.id}/`} className="font-bold hover:text-mauve">
                        {e.company}
                      </Link>{" "}
                      <span className="text-muted">{e.solution_name}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <Link href="/directory/" className="mt-6 inline-block text-xs font-bold text-mauve hover:text-mauve-deep">
            <Bi en="All deployments, A to Z →" fr="Tous les déploiements, de A à Z →" />
          </Link>
        </section>
      )}

      <BadgeEmbed id={entry.id} company={entry.company} />
    </main>
  );
}
