import type { Metadata } from "next";
import Link from "next/link";
import { INSIGHTS } from "@/lib/insight";
import Bi from "@/components/Bi";
import { OG_IMAGE } from "@/lib/site";

const PATH = "/insights";

export const metadata: Metadata = {
  title: "Insights: findings read off the index",
  description:
    "One shareable finding at a time, computed from the Agentipedia index rather than asserted: what the CODA™ matrix shows about how much autonomy real AI deployments actually have.",
  alternates: { canonical: PATH },
  openGraph: {
    title: "Insights: findings read off the index",
    description:
      "One shareable finding at a time, computed from the Agentipedia index rather than asserted.",
    url: PATH,
    type: "website",
    siteName: "Agentipedia by HUB Institute",
    images: [OG_IMAGE],
  },
};

export default function InsightsIndex() {
  return (
    <main className="mx-auto max-w-4xl px-6 pb-16 pt-12">
      <p className="kicker text-mauve">
        <Bi en="Insights" fr="Insights" />
      </p>
      <h1 className="mt-3 text-3xl font-black tracking-tight md:text-5xl">
        <Bi en="Findings read off the index" fr="Des constats lus dans l'index" />
      </h1>
      <p className="mt-5 max-w-3xl text-lg leading-relaxed text-ink-soft">
        <Bi
          en="One finding at a time, each computed from the index rather than asserted, so its numbers move when the index does. The most recent is first; the older ones stay published and keep recomputing."
          fr="Un constat à la fois, chacun calculé depuis l'index plutôt qu'affirmé, de sorte que ses chiffres bougent quand l'index bouge. Le plus récent d'abord ; les précédents restent publiés et continuent de se recalculer."
        />
      </p>

      <ol className="mt-10 space-y-5">
        {INSIGHTS.map((i, idx) => {
          const h = i.headline();
          const s = i.standfirst();
          const date = new Date(`${i.date}T00:00:00Z`);
          const dateFr = date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
          const dateEn = date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
          return (
            <li key={i.slug} className="rounded-2xl border border-lavender-line bg-paper p-6">
              <p className="kicker text-muted">
                {idx === 0 ? (
                  <Bi en={`The current insight · ${dateEn}`} fr={`L'insight du moment · ${dateFr}`} />
                ) : (
                  <Bi en={dateEn} fr={dateFr} />
                )}
              </p>
              <h2 className="mt-2 text-xl font-extrabold leading-snug md:text-2xl">
                <Link href={`/insights/${i.slug}/`} className="hover:text-mauve">
                  <Bi en={h.en} fr={h.fr} />
                </Link>
              </h2>
              <p className="mt-2 leading-relaxed text-ink-soft">
                <Bi en={s.en} fr={s.fr} />
              </p>
              <p className="mt-3">
                <Link
                  href={`/insights/${i.slug}/`}
                  className="text-sm font-bold text-mauve underline"
                >
                  <Bi en="Read the analysis" fr="Lire l'analyse" />
                </Link>
              </p>
            </li>
          );
        })}
      </ol>
    </main>
  );
}
