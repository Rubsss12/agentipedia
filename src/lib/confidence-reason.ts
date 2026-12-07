// The confidence paragraph on a fiche is not all curator prose. Four of its
// sentences are written by code, and they were written in whichever language
// the generator happened to use: `scripts/add-case.mjs` and the /admin worker
// open a hand-added fiche in French, `applyConfidencePolicy` in
// engine/schema.mjs appends the marketing cap in English. The page then
// rendered the whole field raw, in both language modes, so 130 fiches showed
// French to an English reader, 22 of them switched language mid-paragraph
// ("Fiche ajoutée à la main ... Capped at 0.5: only vendor marketing
// sources."), and nothing on the page said so.
//
// Rather than translate the store, the generated fragments are paired here
// and swapped at render time. A fragment is matched against the stored text,
// never against a partly translated result, so a paragraph that already mixes
// the two languages comes out whole in each.
//
// Curator prose is not translated here: it is translated in the store. The
// 546 fiches whose paragraph is HUB Institute analysis rather than a
// generated sentence carry a confidence_reason_fr, written by hand, and the
// French side reads that field instead. A fiche without one falls back to the
// English text in both languages, which is what the 130 wholly generated
// fiches need and all this file ever has to do for them.
//
// engine/validate.mjs checks that every sentence the generators can write is
// in this table, so adding one there without pairing it here fails the build.

export interface BilingualText {
  en: string;
  fr: string;
}

export const GENERATED_FRAGMENTS: BilingualText[] = [
  {
    // scripts/add-case.mjs
    en: "Added by hand by the HUB Institute team, on the basis of the sources cited.",
    fr: "Fiche ajoutée à la main par l'équipe HUB Institute, sur la base des sources citées.",
  },
  {
    // worker/_worker.js, a case entered through /admin
    en: "Added by hand by the HUB Institute team, on the basis of the sources cited.",
    fr: "Ajoutée à la main par l'équipe HUB Institute, sur la base des sources citées.",
  },
  {
    // worker/_worker.js, vendor marketing only
    en: "Added by hand by the HUB Institute team; vendor marketing sources only, confidence capped.",
    fr: "Ajoutée à la main par l'équipe HUB Institute ; sources marketing uniquement, confiance plafonnée.",
  },
  {
    // worker/_worker.js, the published "client source" exception
    en: "Client-sourced: shared with HUB Institute by the company, with no public source to date.",
    fr: "Source client : transmis au HUB Institute par l'entreprise, sans source publique à ce jour.",
  },
  {
    // engine/schema.mjs, applyConfidencePolicy, appended to whatever precedes it
    en: "Capped at 0.5: only vendor marketing sources.",
    fr: "Plafonné à 0,5 : uniquement des sources marketing éditeur.",
  },
  {
    // One curator sentence, appended by hand after a generated French line on
    // a single fiche. Paired here so that fiche reads in one language too.
    en: "The article is signed as branded content, so it is recorded as company-supplied material rather than independent reporting.",
    fr: "L'article est signé comme contenu de marque, il est donc enregistré comme matériel fourni par l'entreprise plutôt que comme un travail de presse indépendant.",
  },
];

/**
 * The stored confidence paragraph in both languages: `raw` is
 * `confidence_reason`, `rawFr` the fiche's `confidence_reason_fr` when it has
 * one. Every generated sentence comes out in the reader's language; curator
 * prose comes from whichever field that language has.
 */
export function confidenceReason(raw: string, rawFr?: string): BilingualText {
  let en = raw;
  // Without a French paragraph the English text stands in for it, so a fiche
  // whose reason is wholly generated still reads whole in French once the
  // fragments below are swapped.
  let fr = rawFr?.trim() ? rawFr : raw;
  // French to English reads the stored text, never the partly rewritten
  // result, so a sentence cannot be translated twice or translated back.
  for (const f of GENERATED_FRAGMENTS) {
    if (raw.includes(f.fr)) en = en.replace(f.fr, f.en);
  }
  // English to French reads what is left, because the add-case script and the
  // worker write the same English sentence two different ways in French: the
  // first pair listed wins, and once it has been swapped the second no longer
  // matches. French fragments never contain an English sentence, so no
  // replacement here can trigger another. This pass also covers a generated
  // sentence appended to confidence_reason_fr in English, which is how the
  // marketing cap reaches a French paragraph.
  for (const f of GENERATED_FRAGMENTS) {
    if (fr.includes(f.en)) fr = fr.replace(f.en, f.fr);
  }
  return { en: en.trim(), fr: fr.trim() };
}
