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

// The vendor field, in French.
//
// vendor is the one free-text field on a fiche that had no French at all. It
// renders in three places (the fiche subtitle, the Éditeur fact, the Explorer
// card) and in the takeaways, straight out of the store, so a French reader
// opening any of 121 fiches read "Éditeur : In-house", and 47 more got "with",
// "and", "built on" or "models" inside an otherwise French page.
//
// Its French lives in a table here rather than in the store, unlike
// department_fr and the outcomes, because the vocabulary is closed: the field
// is a builder, a platform and a handful of connectors, not prose the engine
// reinvents every run. engine/validate.mjs refuses a vendor whose English
// carries one of those connectors and has no entry below, which is what stops
// the next one from shipping untranslated, and refuses an entry here that no
// fiche uses, which is what stops this table from rotting.
//
// Company names are not translated: a reader looking for Walmart is looking
// for Walmart. What is translated is everything that is not a name.
export const VENDOR_FR: Record<string, string> = {
  "AT&T (in-house)": "AT&T (interne)",
  "AWS (Bedrock AgentCore) with Anthropic Haiku 4.5": "AWS (Bedrock AgentCore) avec Anthropic Haiku 4.5",
  "Allianz (internally hosted generative and agentic AI)": "Allianz (IA générative et agentique hébergée en interne)",
  "Anthropic (Claude) with Palantir": "Anthropic (Claude) avec Palantir",
  "Astellas Pharma (in-house model, on NVIDIA BioNeMo / Boltz-2 NIM)": "Astellas Pharma (modèle interne, sur NVIDIA BioNeMo / Boltz-2 NIM)",
  "Astound Digital with Salesforce (Agentforce, Commerce Cloud) and Cimulate": "Astound Digital avec Salesforce (Agentforce, Commerce Cloud) et Cimulate",
  "AstraZeneca (in-house, on Amazon Bedrock)": "AstraZeneca (interne, sur Amazon Bedrock)",
  "Aurora (built with QBE Ventures)": "Aurora (bâtie avec QBE Ventures)",
  "BCP (in-house)": "BCP (interne)",
  "Bancolombia (in-house)": "Bancolombia (interne)",
  "Banorte (in-house)": "Banorte (interne)",
  "Beesafe (sister company in the VIG group)": "Beesafe (société sœur au sein du groupe VIG)",
  "Booking.com (on OpenAI models)": "Booking.com (sur des modèles OpenAI)",
  "C6 Bank (in-house)": "C6 Bank (interne)",
  "Casa Financeira's own platform, developed with Laika Ventures": "Plateforme propre de Casa Financeira, développée avec Laika Ventures",
  "Cerence AI and Microsoft, jointly developed with Audi": "Cerence AI et Microsoft, développé conjointement avec Audi",
  "Con Edison, in house, over Azure AI Foundry and Google Vertex AI": "Con Edison, en interne, sur Azure AI Foundry et Google Vertex AI",
  "DINUM (sovereign; open-source Llama 3.1 and Mistral models)": "DINUM (souverain ; modèles open source Llama 3.1 et Mistral)",
  "DeepSeek (model)": "DeepSeek (modèle)",
  "Deutsche Bahn (in-house, LLM-powered)": "Deutsche Bahn (interne, fondé sur un LLM)",
  "Deutsche Telekom (in-house; Rasa NLU + LLMs)": "Deutsche Telekom (interne ; Rasa NLU + LLM)",
  "Digital Transformation Agency (onshore OpenAI GPT models)": "Digital Transformation Agency (modèles OpenAI GPT hébergés sur le territoire)",
  "E.ON (built on OpenAI GPT-3.5, operated in the cloud)": "E.ON (bâti sur OpenAI GPT-3.5, exploité dans le cloud)",
  "EY (built with NVIDIA)": "EY (bâti avec NVIDIA)",
  "FIS, on Anthropic Claude models": "FIS, sur des modèles Anthropic Claude",
  "Formation Bio / OpenAI (with Sanofi)": "Formation Bio / OpenAI (avec Sanofi)",
  "Foxconn (in-house, on NVIDIA NemoClaw)": "Foxconn (interne, sur NVIDIA NemoClaw)",
  "GSA Technology Transformation Services (models from Anthropic, OpenAI, Google, Meta)": "GSA Technology Transformation Services (modèles d'Anthropic, OpenAI, Google, Meta)",
  "Gemeente Zwolle (in-house, on Microsoft 365; Wortell as adoption partner)": "Gemeente Zwolle (interne, sur Microsoft 365 ; Wortell comme partenaire d'adoption)",
  "Globant with Tourise": "Globant avec Tourise",
  "GoTo (co-developer); built on open-source LLMs": "GoTo (co-développeur) ; bâti sur des LLM open source",
  "Goldman Sachs (multi-model: OpenAI ChatGPT, Google Gemini)": "Goldman Sachs (multi-modèles : OpenAI ChatGPT, Google Gemini)",
  "Google Cloud (Gemini); customer-service assistant built in-house": "Google Cloud (Gemini) ; assistant de service client bâti en interne",
  "Google Cloud and Google DeepMind": "Google Cloud et Google DeepMind",
  "Google Gemini and Anthropic Claude (proprietary Citi platform)": "Google Gemini et Anthropic Claude (plateforme propriétaire Citi)",
  "Google Public Sector and Quantiphi": "Google Public Sector et Quantiphi",
  "Hilton (in-house)": "Hilton (interne)",
  "IBM watsonx (with OpenAI collaboration announced 2025)": "IBM watsonx (collaboration avec OpenAI annoncée en 2025)",
  "In-house": "Interne",
  "In-house (Airtel data scientists)": "Interne (data scientists d'Airtel)",
  "In-house (Amazon, on Amazon Bedrock)": "Interne (Amazon, sur Amazon Bedrock)",
  "In-house (Bank of America)": "Interne (Bank of America)",
  "In-house (Capital One)": "Interne (Capital One)",
  "In-house (DBS)": "Interne (DBS)",
  "In-house (Emirates NBD)": "Interne (Emirates NBD)",
  "In-house (Google Cloud as main cloud partner, part of the agent models on Magalu Cloud)": "Interne (Google Cloud comme principal partenaire cloud, une partie des modèles de l'agent sur Magalu Cloud)",
  "In-house (KBC, LLM-upgraded 'Kate 2.0')": "Interne (KBC, « Kate 2.0 » passée au LLM)",
  "In-house (LY Corporation)": "Interne (LY Corporation)",
  "In-house (Lemonade)": "Interne (Lemonade)",
  "In-house (Mount Sinai / Icahn School of Medicine)": "Interne (Mount Sinai / Icahn School of Medicine)",
  "In-house (Revolut AI unit)": "Interne (cellule IA de Revolut)",
  "In-house (Saudi Aramco)": "Interne (Saudi Aramco)",
  "In-house (Standard Chartered)": "Interne (Standard Chartered)",
  "In-house (Trip.com Group)": "Interne (Trip.com Group)",
  "In-house (Westpac)": "Interne (Westpac)",
  "In-house (Zomato)": "Interne (Zomato)",
  "In-house (agentic upgrade on Google Gemini)": "Interne (passage à l'agentique sur Google Gemini)",
  "In-house (built by an employee on Tencent WorkBuddy)": "Interne (bâti par un salarié sur Tencent WorkBuddy)",
  "In-house (co-developed with OCBC)": "Interne (co-développé avec OCBC)",
  "In-house (employee-built, on Microsoft Copilot)": "Interne (bâti par des salariés, sur Microsoft Copilot)",
  "In-house (external models from Anthropic, Google and OpenAI)": "Interne (modèles externes d'Anthropic, Google et OpenAI)",
  "In-house (proprietary)": "Interne (propriétaire)",
  "In-house (served on NVIDIA infrastructure)": "Interne (servi sur une infrastructure NVIDIA)",
  "In-house (with OpenAI models and Rakuten AI 7B)": "Interne (avec des modèles OpenAI et Rakuten AI 7B)",
  "In-house portal (OpenAI and Anthropic models)": "Portail interne (modèles OpenAI et Anthropic)",
  "In-house, on Amazon Bedrock": "Interne, sur Amazon Bedrock",
  "In-house, on Gemini Enterprise Agent Platform and OpenAI APIs": "Interne, sur Gemini Enterprise Agent Platform et les API OpenAI",
  "In-house, on Google Cloud": "Interne, sur Google Cloud",
  "In-house, on Microsoft Azure": "Interne, sur Microsoft Azure",
  "In-house, with MSIG Asia": "Interne, avec MSIG Asia",
  "Ingka Group (in-house)": "Ingka Group (interne)",
  "JD.com (in-house)": "JD.com (interne)",
  "LATAM Airlines (in-house, on Google Cloud Vertex AI)": "LATAM Airlines (interne, sur Google Cloud Vertex AI)",
  "Layer 6 (in-house)": "Layer 6 (interne)",
  "Li Auto (in-house, MindGPT; DeepSeek R1 and V3 integrated)": "Li Auto (interne, MindGPT ; DeepSeek R1 et V3 intégrés)",
  "Loblaw (in-house, on OpenAI models)": "Loblaw (interne, sur des modèles OpenAI)",
  "Lojas Renner (in-house)": "Lojas Renner (interne)",
  "Lufthansa Innovation Hub (built on OpenAI GPT-4)": "Lufthansa Innovation Hub (bâti sur OpenAI GPT-4)",
  "Maersk (in-house, Remote Container Management platform)": "Maersk (interne, plateforme Remote Container Management)",
  "Manulife (in-house)": "Manulife (interne)",
  "Marriott International (in-house)": "Marriott International (interne)",
  "Marsh McLennan (private hosted OpenAI models)": "Marsh McLennan (modèles OpenAI hébergés en privé)",
  "Meesho (proprietary multi-agent architecture)": "Meesho (architecture multi-agents propriétaire)",
  "Merck (in-house)": "Merck (interne)",
  "Meta (Llama models); local partner Publica AI; NCAIR": "Meta (modèles Llama) ; partenaire local Publica AI ; NCAIR",
  "Microsoft Azure (data and AI)": "Microsoft Azure (données et IA)",
  "Microsoft; Abi assistant in-house": "Microsoft ; assistant Abi interne",
  "Mihup Communications with Harman International": "Mihup Communications avec Harman International",
  "Ministry of Economy and Planning (Data Saudi platform)": "Ministry of Economy and Planning (plateforme Data Saudi)",
  "NIO (in-house, Banyan system)": "NIO (interne, système Banyan)",
  "Nuance (with IBM watsonx and Google Gemini expansion)": "Nuance (avec IBM watsonx et une extension Google Gemini)",
  "OpenAI (browser pilot with Google)": "OpenAI (pilote navigateur avec Google)",
  "OpenAI and G42": "OpenAI et G42",
  "OpenAI with Burger King's in-house architecture": "OpenAI avec l'architecture interne de Burger King",
  "Orange (in-house LLM integration)": "Orange (intégration LLM interne)",
  "Oscar Health (built on OpenAI)": "Oscar Health (bâti sur OpenAI)",
  "Paradox with Workday Recruiting": "Paradox avec Workday Recruiting",
  "Penda Health (built on OpenAI GPT-4o)": "Penda Health (bâti sur OpenAI GPT-4o)",
  "Ping An (in-house)": "Ping An (interne)",
  "Prudential (in-house)": "Prudential (interne)",
  "Publicis Groupe (in-house, incl. Publicis Sapient Bodhi; partners OpenAI, Adobe, Microsoft, others)": "Publicis Groupe (interne, dont Publicis Sapient Bodhi ; partenaires OpenAI, Adobe, Microsoft, et d'autres)",
  "PwC (with Google Cloud, AWS, Anthropic)": "PwC (avec Google Cloud, AWS, Anthropic)",
  "Rocket Companies (proprietary AI platform)": "Rocket Companies (plateforme IA propriétaire)",
  "SCDF with HTX (on Microsoft Copilot Studio)": "SCDF avec HTX (sur Microsoft Copilot Studio)",
  "SK Telecom (in-house)": "SK Telecom (interne)",
  "STF with University of Brasilia (UnB)": "STF avec l'université de Brasilia (UnB)",
  "Salesforce (Agentforce); PwC (build partner)": "Salesforce (Agentforce) ; PwC (partenaire d'intégration)",
  "Samsung (in-house)": "Samsung (interne)",
  "Santen Pharmaceutical (in-house, on Microsoft Copilot)": "Santen Pharmaceutical (interne, sur Microsoft Copilot)",
  "Sephora (in-house)": "Sephora (interne)",
  "Shared Services Canada (in-house, hosted in Canada)": "Shared Services Canada (interne, hébergé au Canada)",
  "Sheba Medical Center (in-house)": "Sheba Medical Center (interne)",
  "Siemens (with Microsoft Azure OpenAI)": "Siemens (avec Microsoft Azure OpenAI)",
  "Swiggy (proprietary)": "Swiggy (propriétaire)",
  "Synapxe (in-house, on Amazon Web Services)": "Synapxe (interne, sur Amazon Web Services)",
  "Synechron (on Salesforce Agentforce, Field Service and Experience Cloud)": "Synechron (sur Salesforce Agentforce, Field Service et Experience Cloud)",
  "Tata Steel (Zen AI, in-house low-code platform, on Google Cloud)": "Tata Steel (Zen AI, plateforme interne à faible code, sur Google Cloud)",
  "Telefónica with Microsoft Azure": "Telefónica avec Microsoft Azure",
  "Trainline (in-house; orchestrator with RAG and live rail APIs)": "Trainline (interne ; orchestrateur avec RAG et API ferroviaires en temps réel)",
  "UC Irvine Office of Information Technology (in-house)": "UC Irvine Office of Information Technology (interne)",
  "University of Leicester (in-house, on Microsoft 365 Copilot)": "Université de Leicester (interne, sur Microsoft 365 Copilot)",
  "Visa and Billtrust": "Visa et Billtrust",
  "Vodafone Group (built on Microsoft Azure)": "Vodafone Group (bâti sur Microsoft Azure)",
  "WPP (in-house)": "WPP (interne)",
  "WTW (own Neuron platform, integrated from Newfront's Navigator)": "WTW (sa propre plateforme Neuron, reprise du Navigator de Newfront)",
  "Walmart (in-house)": "Walmart (interne)",
  "Wendy's with Google Cloud": "Wendy's avec Google Cloud",
  "Wipro (with NVIDIA AI Enterprise)": "Wipro (avec NVIDIA AI Enterprise)",
  "Yum! Brands with NVIDIA": "Yum! Brands avec NVIDIA",
  "iFood (in-house)": "iFood (interne)",
};

// A vendor whose English looks like prose but is not: "Foundry Models" is the
// name of a Microsoft product, so translating "Models" would rename it. This
// is the vendor field's SAME_IN_BOTH, and it is what lets the check below
// insist on a French for everything else.
export const VENDOR_SAME_IN_BOTH: string[] = ["Microsoft Azure OpenAI (Foundry Models)"];

/** The vendor as a French reader should read it; the English when it needs no French. */
export const vendorFr = (v: string) => VENDOR_FR[v] ?? v;
