import { XMLParser } from "fast-xml-parser";
import type { Source } from "./sources";
import type { Item } from "./types";

const xml = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@",
  parseTagValue: false,
  processEntities: false,
  isArray: (name) => ["item", "entry", "link"].includes(name),
});

const NAMED: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "\u2026",
  mdash: "\u2014", ndash: "\u2013", lsquo: "\u2018", rsquo: "\u2019", ldquo: "\u201c", rdquo: "\u201d",
};

function decode(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] !== "#") return NAMED[code.toLowerCase()] ?? match;
    const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : "";
  });
}

function text(node: unknown): string {
  if (node == null) return "";
  if (Array.isArray(node)) return text(node[0]);
  if (typeof node === "object") return text((node as Record<string, unknown>)["#text"]);
  return String(node);
}

/** Feeds escape HTML inside XML, so decode, strip tags, then decode the inner entities. */
export function plain(node: unknown): string {
  return decode(decode(text(node)).replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").replace(/\s*\[(\u2026|\.\.\.)\]\s*$/, "").trim();
}

export function clip(s: string, max = 220): string {
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  return cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 30)).replace(/[\s,;:.]+$/, "") + "\u2026";
}

/** Only http(s) links are kept, and tracking parameters are removed. */
export function cleanUrl(raw: string, base?: string): string | null {
  try {
    const url = new URL(decode(raw.trim()), base);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_|at_|ref$|fbclid|gclid|cmpid)/i.test(key)) url.searchParams.delete(key);
    }
    url.hash = "";
    return url.toString();
  } catch {
    return null;
  }
}

type Node = Record<string, unknown>;

function linkOf(entry: Node): string {
  const links = (entry.link as unknown[] | undefined) ?? [];
  for (const link of links) {
    if (typeof link === "string") return link;
    const l = link as Node;
    if (l["@href"] && (!l["@rel"] || l["@rel"] === "alternate")) return String(l["@href"]);
    if (l["#text"]) return String(l["#text"]);
  }
  return "";
}

export function parseFeed(body: string, source: Source): Item[] {
  const doc = xml.parse(body);
  const entries: Node[] = doc.rss?.channel?.item ?? doc.feed?.entry ?? doc["rdf:RDF"]?.item ?? [];
  const items: Item[] = [];
  for (const entry of entries) {
    const title = plain(entry.title);
    const url = cleanUrl(linkOf(entry));
    const publishedAt = Date.parse(text(entry.pubDate ?? entry.published ?? entry.updated ?? entry["dc:date"]));
    if (!title || !url || Number.isNaN(publishedAt)) continue;
    const summary = plain(entry.description ?? entry.summary ?? entry.content);
    items.push({ title, url, summary: clip(summary), sourceId: source.id, publishedAt });
  }
  return items;
}

/** Anthropic has no feed. Each article tile on the news page is a <time>, a link and a heading. */
export function parseAnthropic(html: string, source: Source): Item[] {
  const items = new Map<string, Item>();
  for (const chunk of html.split(/<time[^>]*>/).slice(1)) {
    const publishedAt = Date.parse(chunk.slice(0, chunk.indexOf("<")) + " UTC");
    const heading = chunk.match(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/);
    const href = chunk.match(/href="(\/[^"]+)"/);
    if (!heading || !href || Number.isNaN(publishedAt)) continue;
    const url = cleanUrl(href[1], "https://www.anthropic.com");
    const title = plain(heading[1]);
    if (!url || !title || items.has(url)) continue;
    const after = chunk.slice(heading.index! + heading[0].length);
    const summary = after.match(/^\s*<p[^>]*>([\s\S]*?)<\/p>/);
    items.set(url, { title, url, summary: clip(plain(summary?.[1])), sourceId: source.id, publishedAt });
  }
  return [...items.values()];
}

export function parseHackerNews(body: string, source: Source): Item[] {
  const hits: Node[] = JSON.parse(body).hits ?? [];
  return hits.flatMap((hit) => {
    const url = cleanUrl(String(hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`));
    const points = Number(hit.points) || 0;
    if (!url || !hit.title || points < 100) return [];
    return [{
      title: plain(hit.title), url, summary: "", sourceId: source.id,
      publishedAt: Number(hit.created_at_i) * 1000, points,
    }];
  });
}

export function parseSource(body: string, source: Source): Item[] {
  if (source.format === "hn") return parseHackerNews(body, source);
  if (source.format === "anthropic") return parseAnthropic(body, source);
  return parseFeed(body, source);
}
