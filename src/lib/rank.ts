import { createHash } from "node:crypto";
import { SOURCE_BY_ID } from "./sources";
import type { Item, Story, Topic } from "./types";

const HOUR = 3_600_000;

const EXCLUDE = new RegExp(
  [
    "\\bdeals?\\b", "\\d+ ?(%|percent) off", "\\$\\d+ off", "\\bdiscount", "\\bcoupons?\\b", "\\bpromo codes?\\b",
    "\\bgift guide\\b", "\\bgifts\\b", "^(show|ask|tell) hn\\b", "\\bsave (up to )?[$\u00a3\u20ac]", "\\bon sale\\b", "\\blowest price\\b", "\\bhow to watch\\b",
    "^(the )?(\\d+ )?best\\b", "\\bwordle\\b", "\\bhoroscope\\b", "\\bcrossword\\b", "\\bstrands\\b.*\\bhints?\\b", "\\bpodcast\\b",
  ].join("|"),
  "i",
);

const TECH = /\b(ai|a\.i\.|artificial intelligence|llms?|gpt|chatgpt|openai|anthropic|claude|gemini|copilot|grok|models?|agents?|chips?|gpus?|cpus?|nvidia|amd|intel|tsmc|apple|google|microsoft|meta|amazon|aws|tesla|spacex|samsung|software|open[- ]source|github|linux|windows|android|ios|iphone|browser|chrome|firefox|cloud|data ?cent(er|re)s?|cyber\w*|hack\w*|breach|malware|ransomware|vulnerabilit\w+|zero-day|encryption|privacy|robots?|robotaxis?|quantum|startups?|tech|internet|app|apps|semiconductors?|programming|compiler|database|python|rust|javascript|postgres\w*|kernel|api)\b/i;

export const MODEL_NAME = /\b(gpt|chatgpt|claude|gemini|gemma|llama|mistral|ministral|codestral|devstral|magistral|grok|deepseek|qwen|kimi|glm|phi|nemotron|sora|veo|imagen|dall-e|stable diffusion|flux|opus|sonnet|haiku|fable)\b/i;
const AI = /\b(ai|a\.i\.|artificial intelligence|llms?|openai|anthropic|deepmind|hugging face|x\.?ai|chatbots?|language models?|frontier models?|superintelligence|agi)\b/i;
const TOOLS = /\b(open[- ]source|github|copilot|codex|claude code|cursor|sdk|api|cli|plugins?|developer tools?|vs code|mcp|coding agents?|repository|framework|library)\b/i;
const SECURITY = /\b(cyber\w*|hackers?|breach\w*|malware|ransomware|zero-day|vulnerabilit\w+|phishing)\b/i;
const HARDWARE = /\b(gpus?|cpus?|chips?|chipsets?|semiconductors?|processors?|laptops?|smartphones?|phones?|iphone|ipad|macbook|galaxy|pixel \d+|headset|smartwatch|watch|earbuds|ssd|ram|dram|memory|motherboard|monitor|ryzen|radeon|geforce|rtx|snapdragon|tsmc|console)\b/i;
const RELEASE = /\b(introduc\w+|announc\w+|launch\w*|releas\w+|unveil\w*|debuts?|rolls? out|now available|open-sources?)\b/i;
const IMPACT = /\b(acquir\w+|acquisition|merger|bans?|banned|lawsuit|antitrust|breach\w*|outage|zero-day|ransomware|recall|layoffs?|ipo|bankruptcy|fined?|billion|trillion|resigns?|steps down)\b/i;

const STOP = new Set(
  "a an the and or but of to in on for with at by from as is are was were be been it its this that these those will can could would should may might has have had do does did not no new now more most than then into over after before about up down out off you your we our they their he she his her who what why how when where which all just get gets says said say via amid report reports first one two year years today week make makes made here still also use using against between".split(" "),
);

const SAME: Record<string, string> = { dutch: "netherland", sell: "sale", court: "judge", halt: "stop" };

function stem(word: string): string {
  let w = word;
  if (w.length > 3 && /[^su]s$/.test(w)) w = w.slice(0, -1);
  if (w.length > 5) w = w.replace(/(ing|ed)$/, "");
  w = w.replace(/([bgmnpt])\1$/, "$1").replace(/(ss)e$/, "$1");
  return SAME[w] ?? w;
}

export function tokens(title: string): string[] {
  const words = title.toLowerCase().replace(/[\u2019']s\b/g, "").match(/[\p{L}\p{N}]+(?:\.\d+)*/gu) ?? [];
  const kept = words
    .filter((w) => !STOP.has(w) && (w.length > 1 || /\d/.test(w)))
    .map(stem);
  return [...new Set(kept)];
}

export function relevant(item: Item): boolean {
  if (EXCLUDE.test(item.title)) return false;
  const source = SOURCE_BY_ID.get(item.sourceId);
  if (!source) return false;
  return !source.strict || TECH.test(item.title);
}

function classify(group: Item[]): Topic {
  const title = group.map((i) => i.title).join(" ");
  if (TOOLS.test(title)) return "tools";
  if (MODEL_NAME.test(title)) return "models";
  if (SECURITY.test(title)) return "tech";
  if (HARDWARE.test(title)) return "hardware";
  if (AI.test(title)) return "models";
  // A specialist outlet's own subject stands unless every source is a general one.
  const special = group.map((i) => SOURCE_BY_ID.get(i.sourceId)!).find((s) => s.topic !== "tech");
  return special?.topic ?? "tech";
}

/** Cosine similarity over title words, weighted so that rare words count for more. */
function clusters(items: Item[]): Item[][] {
  const words = items.map((i) => tokens(i.title));
  const frequency = new Map<string, number>();
  for (const list of words) for (const w of list) frequency.set(w, (frequency.get(w) ?? 0) + 1);
  const idf = (w: string) => Math.log(1 + Math.max(items.length, 200) / frequency.get(w)!);
  const norms = words.map((list) => Math.sqrt(list.reduce((n, w) => n + idf(w) ** 2, 0)) || 1);
  const sets = words.map((list) => new Set(list));

  const groups: number[][] = [];
  items.forEach((item, i) => {
    let best: number[] | null = null;
    let bestScore = 0;
    for (const group of groups) {
      let total = 0;
      let top = 0;
      for (const j of group) {
        if (Math.abs(items[j].publishedAt - item.publishedAt) > 48 * HOUR) continue;
        let dot = 0;
        let shared = 0;
        for (const w of words[i]) if (sets[j].has(w)) { dot += idf(w) ** 2; shared++; }
        const similarity = shared >= 2 ? dot / (norms[i] * norms[j]) : 0;
        total += similarity;
        top = Math.max(top, similarity);
      }
      // The average keeps one loosely related headline from chaining two stories together.
      if (top >= 0.42 && total / group.length >= 0.25 && top > bestScore) {
        best = group;
        bestScore = top;
      }
    }
    if (best) best.push(i);
    else groups.push([i]);
  });
  return groups.map((group) => group.map((i) => items[i]));
}

function toStory(group: Item[]): Story {
  // One link per outlet, keeping its earliest report.
  const bySource = new Map<string, Item>();
  for (const item of group) if (!bySource.has(item.sourceId)) bySource.set(item.sourceId, item);
  const unique = [...bySource.values()];
  const source = (i: Item) => SOURCE_BY_ID.get(i.sourceId)!;

  const lead = [...unique].sort((a, b) =>
    Number(source(b).official ?? false) - Number(source(a).official ?? false) ||
    source(b).weight * (b.summary ? 1 : 0.5) - source(a).weight * (a.summary ? 1 : 0.5) ||
    a.publishedAt - b.publishedAt)[0];

  const official = unique.some((i) => source(i).official);
  const release = RELEASE.test(lead.title);
  const model = MODEL_NAME.test(lead.title) && /\d/.test(lead.title);
  const points = Math.max(0, ...unique.map((i) => i.points ?? 0));

  let score = unique.reduce((n, i) => n + source(i).weight, 0);
  if (official && model) score += release ? 6 : 3;
  else if (release && model) score += 3;
  if (IMPACT.test(lead.title)) score += 1.5;
  if (points) score += Math.min(2, Math.log2(points / 100 + 1) / 2);

  const press = unique.filter((i) => !source(i).official && i.sourceId !== "hn").length;
  return {
    id: createHash("sha256").update(group[0].url).digest("hex").slice(0, 12),
    title: lead.title,
    url: lead.url,
    summary: lead.summary || unique.find((i) => i.summary)?.summary || "",
    source: source(lead).name,
    topic: classify(unique),
    publishedAt: Math.min(...group.map((i) => i.publishedAt)),
    coverage: unique.filter((i) => i !== lead).map((i) => ({ source: source(i).name, title: i.title, url: i.url })),
    score: Math.round(score * 10) / 10,
    major: (official && release && model) || press >= 4,
  };
}

export function buildStories(items: Item[]): Story[] {
  const sorted = [...items].filter(relevant).sort((a, b) => a.publishedAt - b.publishedAt || a.url.localeCompare(b.url));
  return clusters(sorted).map(toStory).sort((a, b) => b.publishedAt - a.publishedAt);
}

/** The highest-scoring stories, with no topic taking more than half of the list. */
export function pickDigest(stories: Story[], now: number, size = 10, windowHours = 24): Story[] {
  const recent = stories
    .filter((s) => now - s.publishedAt <= windowHours * HOUR && s.publishedAt <= now)
    .sort((a, b) => b.score - a.score || b.publishedAt - a.publishedAt);
  const count = new Map<Topic, number>();
  const picked: Story[] = [];
  for (const story of recent) {
    if (picked.length === size) break;
    const used = count.get(story.topic) ?? 0;
    if (used >= size / 2) continue;
    count.set(story.topic, used + 1);
    picked.push(story);
  }
  return picked;
}
