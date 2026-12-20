import { readFileSync } from "node:fs";
import pins from "../data/content-sync.json";
import { PAPERS_REPO } from "../site.js";

// Papers live in the math repo: papers/index.json lists them, papers/<slug>.pdf
// is each PDF. The site reads both at the commit sync-content pinned, so a new
// or updated paper reaches the site within the hour. PAPERS_LOCAL=/path/to/math
// reads a local checkout instead (for previews).
const ref = () => pins[PAPERS_REPO]?.papers ?? "main";
const local = process.env.PAPERS_LOCAL;
const raw = (path) => `https://raw.githubusercontent.com/${PAPERS_REPO}/${ref()}/${path}`;

let cached;
export async function papers() {
  if (cached) return cached;
  let index;
  if (local) index = JSON.parse(readFileSync(`${local}/papers/index.json`, "utf8"));
  else {
    const res = await fetch(raw("papers/index.json"));
    if (!res.ok) throw new Error(`papers/index.json: HTTP ${res.status}`);
    index = await res.json();
  }
  cached = index.papers.sort((a, b) => b.date.localeCompare(a.date));
  return cached;
}

export async function pdfBytes(paper) {
  if (local) return readFileSync(`${local}/${paper.pdf}`);
  const res = await fetch(raw(paper.pdf));
  if (!res.ok) throw new Error(`${paper.pdf}: HTTP ${res.status}`);
  return new Uint8Array(await res.arrayBuffer());
}

export const paperUrl = (p) => `/papers/${p.slug}/`;
export const pdfUrl = (p) => `/papers/${p.slug}.pdf`;
export const projectUrl = (p) => `https://github.com/${PAPERS_REPO}/tree/main/${p.project}`;
export const proofsUrl = (p) => `${projectUrl(p)}#where-to-find-the-proofs`;
export const longDate = (p) => new Date(`${p.date}T12:00:00Z`).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" });
export const byline = (p) => p.authors.join(", ");

/** BibTeX for a paper; `site` is the absolute page URL. */
export function bibtex(p, site) {
  const key = `${p.authors[0].toLowerCase().replace(/\W/g, "")}${p.date.slice(0, 4)}${p.slug.split("-")[0]}`;
  const lines = [
    `  author       = {${p.authors.join(" and ")}},`,
    `  title        = {${p.title}},`,
    `  year         = {${p.date.slice(0, 4)}},`,
    `  howpublished = {\\url{${site}}},`,
    p.doi && `  doi          = {${p.doi}},`,
    `  note         = {Commissioned by ${p.commissionedBy}. Lean proofs: \\url{${projectUrl(p)}}}`,
  ].filter(Boolean);
  return `@misc{${key},\n${lines.join("\n")}\n}`;
}

/** Plain-text math (x^(2r), p^r, e_d, e_(d)) to HTML with <sup>/<sub>, everything else escaped. */
export function mathHtml(text) {
  const esc = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return esc
    .replace(/\^\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g, "<sup>$1</sup>")
    .replace(/\^([A-Za-z0-9]+)/g, "<sup>$1</sup>")
    .replace(/_\(([^()]*)\)/g, "<sub>$1</sub>")
    .replace(/(?<=[A-Za-z)∏Σ])_([A-Za-z0-9]+)/g, "<sub>$1</sub>");
}
