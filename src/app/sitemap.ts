import type { MetadataRoute } from "next";
import { getEntries, getStats } from "@/lib/data";
import { getSectors } from "@/lib/sectors";
import { INSIGHTS } from "@/lib/insight";
import { SITE_URL as BASE } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  // lastModified is honest: the pages built from the index move whenever the
  // index does, and a fiche's own page dates from the day it entered the index.
  const indexed = getStats().updatedAt;
  return [
    { url: `${BASE}/`, lastModified: indexed, changeFrequency: "daily", priority: 1 },
    { url: `${BASE}/directory/`, lastModified: indexed, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE}/methodology/`, lastModified: indexed, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/figures/`, lastModified: indexed, changeFrequency: "daily", priority: 0.8 },
    { url: `${BASE}/faq/`, lastModified: indexed, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/insights/`, lastModified: indexed, changeFrequency: "weekly", priority: 0.7 },
    // Enumerated, so publishing an insight needs no edit here. lastModified is
    // the index's date rather than the publication date, because the figures on
    // these pages are recomputed on every build.
    ...INSIGHTS.map((i) => ({
      url: `${BASE}/insights/${i.slug}/`,
      lastModified: indexed,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...getSectors().map((s) => ({
      url: `${BASE}/sector/${s.slug}/`,
      lastModified: indexed,
      changeFrequency: "daily" as const,
      priority: 0.9,
    })),
    ...getEntries().map((e) => ({
      url: `${BASE}/entry/${e.id}/`,
      lastModified: e.first_seen_date,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
