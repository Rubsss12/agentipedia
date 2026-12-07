// AI-regulation regimes, derived deterministically from the deploying
// company's home country (the applicable jurisdiction). This is a
// jurisdictional CONTEXT for decision-makers, never a compliance assessment
// of the deployment itself.
//
// Every country in the store has to appear in one of the lists below, and
// `npm run validate` fails when one does not. These lists were written when
// the index held a dozen countries and never grew with it: 67 deployments
// across 26 countries had no regime at all, which the Regulation filter
// reported as "no applicable framework" for places like Ireland and Portugal,
// where the AI Act plainly applies. The EU list is the whole of the EU 27 so
// that a new member state is never the one that falls through.
import type { Entry } from "@/lib/types";

export type RegimeKey =
  | "eu_ai_act"
  | "europe_non_eu"
  | "north_america"
  | "china"
  | "apac"
  | "mea"
  | "latam";

export interface Regime {
  key: RegimeKey;
  en: string;
  fr: string;
  /** One-line honest description of the regime. */
  noteEn: string;
  noteFr: string;
  countries: string[];
}

export const REGIMES: Regime[] = [
  {
    key: "eu_ai_act",
    en: "EU AI Act",
    fr: "AI Act européen",
    noteEn: "Binding risk-based regulation, in force since August 2024 with phased obligations.",
    noteFr: "Règlement contraignant par niveaux de risque, en vigueur depuis août 2024 avec obligations progressives.",
    countries: [
      "Austria", "Belgium", "Bulgaria", "Croatia", "Cyprus", "Czechia", "Denmark",
      "Estonia", "Finland", "France", "Germany", "Greece", "Hungary", "Ireland",
      "Italy", "Latvia", "Lithuania", "Luxembourg", "Malta", "Netherlands",
      "Poland", "Portugal", "Romania", "Slovakia", "Slovenia", "Spain", "Sweden",
    ],
  },
  {
    key: "europe_non_eu",
    en: "Europe non-EU",
    fr: "Europe hors UE",
    noteEn: "National, principles-based approaches outside the EU AI Act. The EEA EFTA states are a case apart: the Act is marked as EEA relevant but has not yet been incorporated into the EEA Agreement.",
    noteFr: "Approches nationales fondées sur des principes, hors AI Act. Les États de l'EEE hors UE sont un cas à part : le règlement est marqué pertinent pour l'EEE mais n'a pas encore été intégré à l'accord EEE.",
    countries: [
      "United Kingdom", "Switzerland", "Norway", "Iceland", "Liechtenstein",
      "Turkey", "Ukraine", "Serbia", "Albania", "Moldova",
    ],
  },
  {
    key: "north_america",
    en: "North America (sectoral & state laws)",
    fr: "Amérique du Nord (lois sectorielles)",
    noteEn: "No federal AI act in the US; sectoral rules, executive orders and state laws. Canada's framework is in progress.",
    noteFr: "Pas de loi IA fédérale aux États-Unis ; règles sectorielles, décrets et lois d'États. Cadre canadien en cours.",
    countries: ["United States", "Canada"],
  },
  {
    key: "china",
    en: "China (binding AI measures)",
    fr: "Chine (règles contraignantes)",
    noteEn: "Binding generative AI measures and algorithm regulations administered by the CAC.",
    noteFr: "Mesures contraignantes sur l'IA générative et les algorithmes, administrées par la CAC.",
    countries: ["China"],
  },
  {
    key: "apac",
    en: "Asia-Pacific (AI acts & frameworks)",
    fr: "Asie-Pacifique (lois et cadres IA)",
    noteEn: "Mixed landscape: South Korea's AI Basic Act, Japan's AI law, Singapore's model framework, voluntary standards elsewhere.",
    noteFr: "Paysage mixte : AI Basic Act coréen, loi IA japonaise, cadre modèle singapourien, standards volontaires ailleurs.",
    countries: [
      "Japan", "South Korea", "Singapore", "India", "Indonesia", "Malaysia",
      "Taiwan", "Australia", "New Zealand", "Hong Kong", "Philippines",
      "Thailand", "Vietnam", "Bangladesh", "Pakistan", "Sri Lanka", "Nepal",
      "Cambodia", "Mongolia",
    ],
  },
  {
    key: "mea",
    en: "Middle East & Africa (strategies)",
    fr: "Moyen-Orient & Afrique (stratégies)",
    noteEn: "National AI strategies and guidelines; binding horizontal AI laws are still rare.",
    noteFr: "Stratégies et lignes directrices nationales ; les lois IA horizontales contraignantes restent rares.",
    countries: [
      "United Arab Emirates", "Saudi Arabia", "Qatar", "Kenya", "Nigeria",
      "South Africa", "Ethiopia", "Egypt", "Israel", "Bahrain", "Kuwait",
      "Oman", "Jordan", "Iraq", "Lebanon", "Morocco", "Tunisia", "Algeria",
      "Ghana", "Senegal", "Togo", "Ivory Coast", "Rwanda", "Tanzania", "Uganda",
      "Zambia", "Zimbabwe", "Botswana", "Namibia", "Mauritius",
    ],
  },
  {
    key: "latam",
    en: "Latin America (draft bills)",
    fr: "Amérique latine (projets de loi)",
    noteEn: "AI bills advancing (e.g. Brazil's PL 2338); no binding horizontal act in force yet.",
    noteFr: "Projets de loi IA en cours (ex. PL 2338 au Brésil) ; pas encore de loi horizontale en vigueur.",
    countries: [
      "Brazil", "Argentina", "Chile", "Mexico", "Colombia", "Peru", "Ecuador",
      "Uruguay", "Paraguay", "Bolivia", "Costa Rica", "Panama",
      "Dominican Republic", "Guatemala",
    ],
  },
];

const BY_COUNTRY = new Map<string, Regime>();
for (const r of REGIMES) for (const c of r.countries) BY_COUNTRY.set(c, r);

/** Regime for an entry, from the deploying organization's home country. */
export function regimeOf(entry: Pick<Entry, "company_country">): Regime | null {
  return BY_COUNTRY.get(entry.company_country) ?? null;
}
