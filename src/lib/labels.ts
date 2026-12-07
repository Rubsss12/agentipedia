// French labels for the taxonomies that live in the data as English strings.
// The prose of a fiche now carries its own French in the store (use_case_fr,
// confidence_reason_fr, department_fr…), and everything the site *derives*
// from the data (the takeaway block, the figures page) reads in the language
// the visitor picked. Only the sources stay in their own language. That
// matters for discovery: the audience for this index searches in French.
//
// A sector or region absent from these maps falls back to its English string
// rather than throwing, so adding a taxonomy value never breaks a page.

export const SECTOR_FR: Record<string, string> = {
  "Financial Services": "Services financiers",
  "Public Sector & Education": "Secteur public & éducation",
  "Healthcare, Life Sciences & Luxury": "Santé, sciences du vivant & luxe",
  "Retail & E-commerce": "Commerce & e-commerce",
  "Travel & Transportation": "Voyage & transport",
  "Media & Entertainment": "Médias & divertissement",
  Telecommunications: "Télécommunications",
  "Technology & Software": "Technologie & logiciel",
  "Professional & Business Services": "Services aux entreprises",
  "Consumer Goods & Manufacturing": "Biens de consommation & industrie",
  Insurance: "Assurance",
  "Hospitality & Food": "Hôtellerie & restauration",
  "Energy & Utilities": "Énergie & services publics",
  "Automotive & Mobility": "Automobile & mobilité",
};

// The ten regions the store actually uses, which is what engine/schema.mjs
// accepts. This map used to translate "Asia-Pacific", "Middle East & Africa"
// and "Global", none of which the store contains, and to miss South Asia,
// East Asia and Southeast Asia, which together carry 127 fiches: those three
// fell through to their English name on the French figures page and on every
// fiche in Asia.
export const REGION_FR: Record<string, string> = {
  "North America": "Amérique du Nord",
  "Latin America": "Amérique latine",
  Europe: "Europe",
  "Middle East": "Moyen-Orient",
  Africa: "Afrique",
  "South Asia": "Asie du Sud",
  "East Asia": "Asie de l'Est",
  "Southeast Asia": "Asie du Sud-Est",
  Oceania: "Océanie",
  Antarctica: "Antarctique",
};

// Only the countries that actually carry weight in the index are translated;
// the rest keep their English name, which is usually identical or close enough
// to read in French (Portugal, Qatar…).
export const COUNTRY_FR: Record<string, string> = {
  "United States": "États-Unis",
  "United Kingdom": "Royaume-Uni",
  Germany: "Allemagne",
  Spain: "Espagne",
  Italy: "Italie",
  Netherlands: "Pays-Bas",
  Belgium: "Belgique",
  Switzerland: "Suisse",
  Sweden: "Suède",
  Norway: "Norvège",
  Denmark: "Danemark",
  Finland: "Finlande",
  Ireland: "Irlande",
  Poland: "Pologne",
  Greece: "Grèce",
  Turkey: "Turquie",
  Japan: "Japon",
  China: "Chine",
  India: "Inde",
  "South Korea": "Corée du Sud",
  Singapore: "Singapour",
  Taiwan: "Taïwan",
  Bahrain: "Bahreïn",
  Ethiopia: "Éthiopie",
  Estonia: "Estonie",
  Australia: "Australie",
  "New Zealand": "Nouvelle-Zélande",
  Brazil: "Brésil",
  Mexico: "Mexique",
  Colombia: "Colombie",
  Chile: "Chili",
  Argentina: "Argentine",
  Peru: "Pérou",
  Canada: "Canada",
  "Saudi Arabia": "Arabie saoudite",
  "United Arab Emirates": "Émirats arabes unis",
  Egypt: "Égypte",
  Nigeria: "Nigeria",
  "South Africa": "Afrique du Sud",
  Kenya: "Kenya",
  Morocco: "Maroc",
  Israel: "Israël",
  Thailand: "Thaïlande",
  Indonesia: "Indonésie",
  Philippines: "Philippines",
  Vietnam: "Viêt Nam",
  Malaysia: "Malaisie",
  "Sri Lanka": "Sri Lanka",
  Qatar: "Qatar",
  Kuwait: "Koweït",
  Iraq: "Irak",
  Luxembourg: "Luxembourg",
  Austria: "Autriche",
  Portugal: "Portugal",
  Czechia: "Tchéquie",
  Romania: "Roumanie",
  Hungary: "Hongrie",
};

export const sectorFr = (s: string) => SECTOR_FR[s] ?? s;
export const regionFr = (s: string) => REGION_FR[s] ?? s;
export const countryFr = (s: string) => COUNTRY_FR[s] ?? s;

// Department, industry and the reported outcomes are free text, written in
// English by the curation engine, and all of them are shown on a fiche.
// Their French lives in the store (department_fr, industry_fr,
// reported_outcomes[].metric_fr and value_fr) rather than in a map here,
// because the engine invents new values on nearly every run and no table
// could keep up.
//
// These are the terms whose French is the English, letter for letter: words
// French borrowed whole, words the two languages share ("adoption"), and the
// proper name of a business unit. engine/validate.mjs refuses a French label
// or metric identical to its English one unless it is in this list, which is
// what stops a value from quietly shipping untranslated.
export const SAME_IN_BOTH: string[] = [
  "adoption",
  "Architecture",
  "Aviation",
  "Bancassurance",
  "Coaching",
  "Construction",
  "consultation",
  "Design",
  "Distribution",
  "E-commerce",
  "Finance",
  "Fintech",
  "Hitachi Digital Services",
  "Maintenance",
  "Marketing",
  "Streaming",
];
