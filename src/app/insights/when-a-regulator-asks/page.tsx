import type { Metadata } from "next";
import Link from "next/link";
import { getNewYorkDocket, insightBySlug, DOCKET } from "@/lib/insight";
import Bi from "@/components/Bi";
import JsonLd from "@/components/JsonLd";
import ShareLinkedIn from "@/components/ShareLinkedIn";
import { SITE_URL, PUBLISHER, OG_IMAGE } from "@/lib/site";

const SLUG = "when-a-regulator-asks";
const PATH = `/insights/${SLUG}`;

export function generateMetadata(): Metadata {
  const { en } = insightBySlug(SLUG).headline();
  const d = getNewYorkDocket();
  const description = `New York Public Service Commission case ${DOCKET.caseNo} ordered ${d.ordered} utilities to inventory every AI system in their operations and declare the human oversight on each. ${d.disclosed} answered in public. Not one declared a use case that acts without a person.`;
  return {
    title: en,
    description,
    alternates: { canonical: PATH },
    openGraph: { title: en, description, url: PATH, type: "article", siteName: "Agentipedia by HUB Institute", images: [OG_IMAGE] },
  };
}

export default function RegulatorInsight() {
  const insight = insightBySlug(SLUG);
  const d = getNewYorkDocket();
  const h = insight.headline();
  const disclosing = DOCKET.filers.filter((f) => f.disclosed);
  const withholding = DOCKET.filers.filter((f) => !f.disclosed);

  const date = new Date(`${insight.date}T00:00:00Z`);
  const dateFr = date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const dateEn = date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const orderFr = new Date(`${DOCKET.orderDate}T00:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const orderEn = new Date(`${DOCKET.orderDate}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const filedFr = new Date(`${DOCKET.filingDate}T00:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const filedEn = new Date(`${DOCKET.filingDate}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: h.en,
    datePublished: insight.date,
    url: `${SITE_URL}${PATH}`,
    author: PUBLISHER,
    publisher: PUBLISHER,
    inLanguage: ["en", "fr"],
    isBasedOn: DOCKET.caseUrl,
  };

  return (
    <main className="mx-auto max-w-4xl px-6 pb-16 pt-12">
      <JsonLd data={jsonLd} />
      <p className="kicker text-mauve">
        <Bi
          en={`The current insight · published ${dateEn}, figures recomputed with the index`}
          fr={`L'insight du moment · publié le ${dateFr}, chiffres recalculés avec l'index`}
        />
      </p>
      <h1 className="mt-3 text-3xl font-black tracking-tight md:text-5xl">
        <Bi
          en="When a regulator asks, nobody has an autonomous agent"
          fr="Quand c'est un régulateur qui demande, personne n'a d'agent autonome"
        />
      </h1>
      <p className="mt-5 max-w-3xl text-lg leading-relaxed text-ink-soft">
        <Bi
          en={`On ${orderEn} the New York Public Service Commission ordered ${d.entities} regulated utility entities, ${d.ordered} companies, to inventory every AI system running in their operations and to state, system by system, the level of human oversight on it. The filings landed on ${filedEn}. ${d.disclosed} of the ${d.ordered} answered in public, and between them they declare dozens of AI systems in operation. The number they declare as acting without a person in the decision is ${d.autonomousDeclared}.`}
          fr={`Le ${orderFr}, la commission des services publics de l'État de New York a sommé ${d.entities} entités régulées, ${d.ordered} entreprises, d'inventorier chaque système d'IA en service dans leurs opérations et d'en déclarer, système par système, le niveau de supervision humaine. Les dépôts sont arrivés le ${filedFr}. ${d.disclosed} des ${d.ordered} ont répondu en public, et à elles seules elles déclarent des dizaines de systèmes d'IA en service. Le nombre de ceux qu'elles déclarent comme agissant sans humain dans la décision est de ${d.autonomousDeclared}.`}
        />
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          { v: d.ordered, en: "utilities ordered to declare, system by system", fr: "distributeurs sommés de déclarer, système par système" },
          { v: d.autonomousDeclared, en: "use cases declared as acting without a person", fr: "cas d'usage déclarés comme agissant sans humain" },
          { v: d.withheld, en: "filed a public inventory that discloses nothing", fr: "ont déposé un inventaire public qui ne divulgue rien" },
        ].map((k) => (
          <div key={k.en} className="rounded-2xl border border-lavender-line bg-paper p-5">
            <p className="text-4xl font-black text-mauve">{k.v}</p>
            <p className="mt-1 text-sm font-semibold text-muted">
              <Bi en={k.en} fr={k.fr} />
            </p>
          </div>
        ))}
      </div>

      <section className="mt-12">
        <h2 className="text-2xl font-extrabold tracking-tight">
          <Bi en="What New York actually asked for" fr="Ce que New York a réellement demandé" />
        </h2>
        <p className="mt-3 leading-relaxed text-ink-soft">
          <Bi
            en="This is not a survey, and the utilities were not volunteering. The Commission opened the proceeding on its own motion, and its stated reason for doing so is the interesting part: it wrote that human inputs are in some cases being supplanted by AI systems, and that utilities may therefore become operationally dependent on their AI providers. Having set out that worry, it gave each utility sixty days to file a written inventory of all AI use cases in its operations, detailed and descriptive as to the system used, its functional objective and the level of human oversight, together with the policies that govern them: governance, verification methodology, pre-deployment testing, human oversight protocols, override capabilities and data privacy."
            fr="Ce n'est pas une enquête déclarative, et les distributeurs n'étaient pas volontaires. La Commission a ouvert la procédure de sa propre initiative, et le motif qu'elle en donne est la partie intéressante : elle écrit que les apports humains sont dans certains cas supplantés par des systèmes d'IA, et que les distributeurs risquent donc de devenir opérationnellement dépendants de leurs fournisseurs d'IA. Cette inquiétude posée, elle a laissé soixante jours à chacun pour déposer un inventaire écrit de tous ses cas d'usage de l'IA en opération, détaillé et descriptif quant au système employé, à son objectif fonctionnel et au niveau de supervision humaine, accompagné des politiques qui les régissent : gouvernance, méthodes de vérification, tests avant déploiement, protocoles de supervision humaine, capacités de neutralisation et protection des données."
          />
        </p>
        <p className="mt-3 leading-relaxed text-ink-soft">
          <Bi
            en="So the question put to these companies was the question this index asks of every deployment it scores, except that here it was put by the body that licenses them, in writing, with their counsel's signature at the bottom of the answer. That is the rarest kind of evidence about agent autonomy, because it is the one kind that has no marketing incentive pointing up."
            fr="La question posée à ces entreprises est donc celle que cet index pose à chaque déploiement qu'il score, à cette différence près qu'elle venait ici de l'organe qui les régule, par écrit, avec la signature de leur conseil juridique au bas de la réponse. C'est la forme la plus rare de preuve sur l'autonomie des agents, parce que c'est la seule où aucune incitation commerciale ne pousse vers le haut."
          />
        </p>
        <p className="mt-4 text-sm text-muted">
          <Bi
            en={<>Case {DOCKET.caseNo}, <a className="underline hover:text-mauve" href={DOCKET.orderUrl} target="_blank" rel="noopener">Order Initiating Proceeding</a> and the <a className="underline hover:text-mauve" href={DOCKET.caseUrl} target="_blank" rel="noopener">full docket</a>, New York State Department of Public Service.</>}
            fr={<>Affaire {DOCKET.caseNo}, <a className="underline hover:text-mauve" href={DOCKET.orderUrl} target="_blank" rel="noopener">ordonnance d&apos;ouverture</a> et <a className="underline hover:text-mauve" href={DOCKET.caseUrl} target="_blank" rel="noopener">dossier complet</a>, New York State Department of Public Service.</>}
          />
        </p>
      </section>

      <section className="mt-12">
        <h2 className="text-2xl font-extrabold tracking-tight">
          <Bi en={`What the ${d.disclosed} that answered in public declared`} fr={`Ce qu'ont déclaré les ${d.disclosed} qui ont répondu en public`} />
        </h2>
        <p className="mt-2 text-sm text-muted">
          <Bi
            en="Each line is read from the filing it links to, in the company's own vocabulary. Every one of these companies defines its own autonomy scale, and every one of them stops short of the top of it."
            fr="Chaque ligne est lue dans le dépôt qu'elle référence, dans le vocabulaire de l'entreprise. Chacune de ces entreprises définit sa propre échelle d'autonomie, et chacune s'arrête avant le haut."
          />
        </p>
        <div className="mt-5 space-y-4">
          {disclosing.map((f) => (
            <div key={f.company} className="rounded-2xl border border-lavender-line bg-paper p-5">
              <p className="font-extrabold">
                {f.company}{" "}
                <span className="text-sm font-semibold text-muted">
                  <Bi en={f.scope.en} fr={f.scope.fr} />
                </span>
              </p>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                <Bi en={f.en} fr={f.fr} />
              </p>
              <p className="mt-2 text-xs">
                <a className="font-semibold text-mauve underline" href={f.url} target="_blank" rel="noopener">
                  <Bi en="Read the filing" fr="Lire le dépôt" />
                </a>
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-2xl font-extrabold tracking-tight">
          <Bi
            en="The word is in the product names, not in the declarations"
            fr="Le mot est dans les noms de produits, pas dans les déclarations"
          />
        </h2>
        <p className="mt-3 leading-relaxed text-ink-soft">
          <Bi
            en="One line in the docket is worth the whole reading. Liberty Utilities lists, among the AI it runs, the Cognizant Autonomous IT Ops Toolkit. Asked by its regulator what that toolkit does, the company answers that its current usage is to create and update records and drafts for human use, without executing changes directly on its target systems. The vendor's name claims the top of the ladder. The operator's own description, filed under obligation, sits two rungs below it."
            fr="Une ligne du dossier vaut toute la lecture. Liberty Utilities inscrit, parmi les IA qu'elle exploite, le Cognizant Autonomous IT Ops Toolkit. Interrogée par son régulateur sur ce que fait cet outil, l'entreprise répond que son usage actuel consiste à créer et mettre à jour des enregistrements et des brouillons pour usage humain, sans exécuter de changements directement sur ses systèmes cibles. Le nom du fournisseur revendique le haut de l'escalier. La description de l'exploitant, déposée sous obligation, se tient deux barreaux plus bas."
          />
        </p>
        <p className="mt-3 leading-relaxed text-ink-soft">
          <Bi
            en="That gap is the whole subject, and it is worth being precise about where it sits. It is not that these companies are hiding autonomy. It is that autonomy is being sold to them, named for them and priced for them, and then deployed as something considerably more modest. Read the marketing and the agents act. Read the filing and the people act, with the agents handing them the work."
            fr="Cet écart est tout le sujet, et il vaut la peine d'être précis sur l'endroit où il se loge. Ce n'est pas que ces entreprises cachent de l'autonomie. C'est que l'autonomie leur est vendue, nommée et facturée, puis déployée sous une forme nettement plus modeste. Lisez le marketing : les agents agissent. Lisez le dépôt : les humains agissent, et les agents leur préparent le travail."
          />
        </p>
      </section>

      <section className="mt-12">
        <h2 className="text-2xl font-extrabold tracking-tight">
          <Bi
            en={`And ${d.withheld} inventories that disclose nothing`}
            fr={`Et ${d.withheld} inventaires qui ne divulguent rien`}
          />
        </h2>
        <p className="mt-3 leading-relaxed text-ink-soft">
          <Bi
            en="The finding above rests on the companies that answered in public, and honesty requires saying how many did not. Three filed a document labelled as the public version of their inventory which contains no inventory. This is not a breach: the Commission's own order pointed utilities to the state's records access law if disclosure would be inappropriate, and each of these three filed a request for confidential treatment alongside. It is still worth recording, because a public register of AI in critical infrastructure that three of seven operators can answer with a blank page tells you something about how much of this estate is visible at all."
            fr="Le constat qui précède repose sur les entreprises qui ont répondu en public, et l'honnêteté exige de dire combien ne l'ont pas fait. Trois ont déposé un document présenté comme la version publique de leur inventaire et qui ne contient aucun inventaire. Ce n'est pas un manquement : l'ordonnance de la Commission renvoyait elle-même les distributeurs à la loi de l'État sur l'accès aux documents si la divulgation s'avérait inappropriée, et chacune des trois a déposé en parallèle une demande de traitement confidentiel. Cela mérite tout de même d'être consigné : un registre public de l'IA dans les infrastructures critiques auquel trois exploitants sur sept peuvent répondre par une page blanche dit quelque chose du degré de visibilité réel de ce parc."
          />
        </p>
        <div className="mt-5 space-y-4">
          {withholding.map((f) => (
            <div key={f.company} className="rounded-2xl border border-lavender-line bg-paper p-5">
              <p className="font-extrabold">
                {f.company}{" "}
                <span className="text-sm font-semibold text-muted">
                  <Bi en={f.scope.en} fr={f.scope.fr} />
                </span>
              </p>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                <Bi en={f.en} fr={f.fr} />
              </p>
              <p className="mt-2 text-xs">
                <a className="font-semibold text-mauve underline" href={f.url} target="_blank" rel="noopener">
                  <Bi en="Read the filing" fr="Lire le dépôt" />
                </a>
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-2xl font-extrabold tracking-tight">
          <Bi en="Why it matters" fr="Pourquoi c'est important" />
        </h2>
        <p className="mt-3 leading-relaxed text-ink-soft">
          <Bi
            en={`Put the two records side by side. In the marketed record, this index finds ${d.washedInIndex} agents among ${d.totalInIndex} deployments that are observed acting above the governance their own sources document, which is why their declared level is capped. In the compelled record, nobody even claims it: the ceiling is set by the operator, in its own words, before anyone asks a sceptical question. Agent washing, read this way, is less a property of deployments than a property of the register you consult.`}
            fr={`Mettez les deux registres côte à côte. Dans le registre marchand, cet index relève ${d.washedInIndex} agents sur ${d.totalInIndex} déploiements qui sont observés agissant au-dessus de la gouvernance que leurs propres sources documentent, ce qui plafonne leur niveau déclaré. Dans le registre contraint, personne ne le revendique même : le plafond est posé par l'exploitant, dans ses propres termes, avant qu'une question sceptique ne soit posée. L'agent washing, lu de cette façon, est moins une propriété des déploiements qu'une propriété du registre que l'on consulte.`}
          />
        </p>
        <p className="mt-3 leading-relaxed text-ink-soft">
          <Bi
            en="Two cautions belong here. The first is that this is one sector in one American state, and utilities are among the most conservative operators there are: nobody should read it as the state of AI autonomy everywhere. The second cuts the other way. Declaring low autonomy is not the same as governing well. Liberty Utilities keeps a person in every decision and says, in the same filing, that it maintains no finalized AI governance policy at all. Low autonomy without governance is not safety, it is only a smaller blast radius, and it lasts exactly as long as nobody turns the autonomy up."
            fr="Deux précautions s'imposent. La première : il s'agit d'un secteur dans un État américain, et les distributeurs d'énergie sont parmi les exploitants les plus conservateurs qui existent. Nul ne doit y lire l'état de l'autonomie des IA ailleurs. La seconde va en sens inverse. Déclarer une autonomie faible n'est pas gouverner correctement. Liberty Utilities garde un humain dans chaque décision et indique, dans le même dépôt, ne maintenir aucune politique de gouvernance IA finalisée. Une autonomie faible sans gouvernance n'est pas de la sécurité : c'est seulement un rayon d'impact plus petit, et cela dure exactement le temps que personne ne monte le curseur."
          />
        </p>
        <p className="mt-3 leading-relaxed text-ink-soft">
          <Bi
            en="For a leadership team the practical lesson is cheap to apply. Write down, for each agent you run, the sentence you would file if your regulator asked what it decides on its own. Companies that could not write that sentence are the ones carrying the risk, whatever their slide says."
            fr="Pour une direction, la leçon pratique coûte peu à appliquer. Écrivez, pour chaque agent que vous exploitez, la phrase que vous déposeriez si votre régulateur demandait ce qu'il décide seul. Les entreprises incapables d'écrire cette phrase sont celles qui portent le risque, quoi qu'en dise leur slide."
          />
        </p>
      </section>

      <section className="mt-12">
        <h2 className="text-2xl font-extrabold tracking-tight">
          <Bi
            en={`The ${d.fiches.length} deployments this docket added to the index`}
            fr={`Les ${d.fiches.length} déploiements que ce dossier a ajoutés à l'index`}
          />
        </h2>
        <p className="mt-2 text-sm text-muted">
          <Bi
            en={`Named company, named solution, scored like every other entry. None is observed above N${d.maxObserved}, and in each case the ceiling is the company's own account rather than a cap imposed here. Each line opens the full fiche and its sources.`}
            fr={`Entreprise nommée, solution nommée, scorées comme toutes les autres fiches. Aucune n'est observée au-dessus de N${d.maxObserved}, et dans chaque cas le plafond vient du propos de l'entreprise plutôt que d'un plafond imposé ici. Chaque ligne ouvre la fiche complète et ses sources.`}
          />
        </p>
        <div className="mt-5 overflow-x-auto rounded-2xl border border-lavender-line bg-paper">
          <table className="w-full min-w-[34rem] border-collapse text-sm">
            <thead>
              <tr className="border-b border-lavender-line text-left">
                <th className="kicker px-4 py-3 text-muted"><Bi en="Company" fr="Entreprise" /></th>
                <th className="kicker px-4 py-3 text-muted"><Bi en="Solution" fr="Solution" /></th>
                <th className="kicker px-4 py-3 text-muted"><Bi en="Level" fr="Niveau" /></th>
                <th className="kicker px-4 py-3 text-muted"><Bi en="Scope" fr="Portée" /></th>
              </tr>
            </thead>
            <tbody>
              {d.fiches.map((f) => (
                <tr key={f.id} className="border-b border-lavender-line/60 last:border-0">
                  <td className="px-4 py-2.5">
                    <Link href={`/entry/${f.id}`} className="font-bold hover:text-mauve">
                      {f.company}
                    </Link>
                  </td>
                  <td className="px-4 py-2.5 text-ink-soft">{f.solution}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-bold">N{f.declared}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-ink-soft">{f.scope}/10</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-muted">
          <Bi
            en="Reading the docket meant reading the filings. Four of the nine inventory documents are scans with no text layer, and three more use subsetted fonts with private encodings, so they were read by decoding the embedded character maps and, where that was impossible, by optical character recognition over the rendered pages. Where a document could not be read with confidence, no claim is made from it."
            fr="Lire ce dossier a voulu dire lire les dépôts. Quatre des neuf documents d'inventaire sont des scans sans couche de texte, et trois autres emploient des polices sous-ensemble à encodage privé : ils ont été lus en décodant les tables de caractères embarquées et, quand c'était impossible, par reconnaissance optique sur les pages rendues. Quand un document n'a pas pu être lu avec certitude, rien n'en est tiré."
          />
        </p>
      </section>

      <div className="mt-12 flex flex-wrap items-center gap-3 rounded-2xl bg-mauve-night p-6 text-white">
        <p className="mr-auto max-w-md text-base font-bold">
          <Bi
            en="What would you file if your regulator asked? Place your company on the CODA™ matrix."
            fr="Que déposeriez-vous si votre régulateur demandait ? Situez votre entreprise sur la matrice CODA™."
          />
        </p>
        <Link
          href="/#coda"
          className="rounded-full bg-white px-5 py-2.5 text-sm font-bold text-mauve-ink transition-colors hover:bg-lilac"
        >
          <Bi en="Place my company on CODA™" fr="Situer mon entreprise sur CODA™" />
        </Link>
        <ShareLinkedIn path={PATH} />
      </div>

      <p className="mt-8 text-sm text-muted">
        <Link href="/insights/" className="font-semibold text-mauve underline">
          <Bi en="All insights" fr="Tous les insights" />
        </Link>
      </p>
    </main>
  );
}
