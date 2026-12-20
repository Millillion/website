import { papers, pdfBytes } from "../../lib/papers.js";

// Each paper's PDF, served from millillion.org (Google Scholar indexes PDFs on
// the same site as the paper's page), copied at build time from the math repo.
export async function getStaticPaths() {
  return (await papers()).map((paper) => ({ params: { slug: paper.slug }, props: { paper } }));
}

export async function GET({ props }) {
  return new Response(await pdfBytes(props.paper), { headers: { "content-type": "application/pdf" } });
}
