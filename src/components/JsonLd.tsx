// Injects a JSON-LD structured-data block. Server component; the payload is
// built server-side and serialized into a <script type="application/ld+json">.
//
// The "<" escape is not cosmetic. Everything in this payload (a company name,
// a use-case paragraph, a source URL) is written by the curation engine from
// pages on the open web, so the string "</script>" can reach it without
// anyone typing it. Inside a script element that sequence ends the element,
// whatever the JSON around it says, and the rest of the payload would be
// parsed as markup. \u003c is valid JSON and parses back to "<".
const escapeJson = (data: object) =>
  JSON.stringify(data).replace(/</g, "\\u003c").replace(/>/g, "\\u003e");

export default function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: escapeJson(data) }}
    />
  );
}
