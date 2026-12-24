import type { Topic } from "./types";

export interface Source {
  id: string;
  name: string;
  url: string;
  format: "feed" | "anthropic" | "hn";
  topic: Topic;
  /** Contribution to a story's score. */
  weight: number;
  /** A lab or vendor publishing its own announcements. */
  official?: boolean;
  /** Mixed-interest outlet: keep only stories that match a technology keyword. */
  strict?: boolean;
}

export const SOURCES: Source[] = [
  { id: "openai", name: "OpenAI", url: "https://openai.com/news/rss.xml", format: "feed", topic: "models", weight: 3, official: true },
  { id: "anthropic", name: "Anthropic", url: "https://www.anthropic.com/news", format: "anthropic", topic: "models", weight: 3, official: true },
  { id: "deepmind", name: "Google DeepMind", url: "https://deepmind.google/blog/rss.xml", format: "feed", topic: "models", weight: 3, official: true },
  { id: "googleai", name: "Google", url: "https://blog.google/technology/ai/rss/", format: "feed", topic: "models", weight: 2, official: true },
  { id: "mistral", name: "Mistral AI", url: "https://mistral.ai/rss.xml", format: "feed", topic: "models", weight: 3, official: true },
  { id: "nvidia", name: "NVIDIA", url: "https://blogs.nvidia.com/feed/", format: "feed", topic: "hardware", weight: 1.5, official: true },
  { id: "huggingface", name: "Hugging Face", url: "https://huggingface.co/blog/feed.xml", format: "feed", topic: "tools", weight: 1.5 },
  { id: "metaeng", name: "Engineering at Meta", url: "https://engineering.fb.com/feed/", format: "feed", topic: "tools", weight: 1.5 },
  { id: "github", name: "GitHub", url: "https://github.blog/feed/", format: "feed", topic: "tools", weight: 1.5 },
  { id: "simonw", name: "Simon Willison", url: "https://simonwillison.net/atom/everything/", format: "feed", topic: "tools", weight: 1.5 },
  { id: "decoder", name: "The Decoder", url: "https://the-decoder.com/feed/", format: "feed", topic: "models", weight: 2 },
  { id: "mittr", name: "MIT Technology Review", url: "https://www.technologyreview.com/feed/", format: "feed", topic: "tech", weight: 2 },
  { id: "techcrunch", name: "TechCrunch", url: "https://techcrunch.com/feed/", format: "feed", topic: "tech", weight: 2 },
  { id: "verge", name: "The Verge", url: "https://www.theverge.com/rss/index.xml", format: "feed", topic: "tech", weight: 2 },
  { id: "ars", name: "Ars Technica", url: "https://feeds.arstechnica.com/arstechnica/index", format: "feed", topic: "tech", weight: 2, strict: true },
  { id: "wired", name: "Wired", url: "https://www.wired.com/feed/rss", format: "feed", topic: "tech", weight: 1.5, strict: true },
  { id: "engadget", name: "Engadget", url: "https://www.engadget.com/rss.xml", format: "feed", topic: "tech", weight: 1.5 },
  { id: "register", name: "The Register", url: "https://www.theregister.com/headlines.atom", format: "feed", topic: "tech", weight: 1.5 },
  { id: "bbc", name: "BBC News", url: "https://feeds.bbci.co.uk/news/technology/rss.xml", format: "feed", topic: "tech", weight: 2 },
  { id: "bleeping", name: "BleepingComputer", url: "https://www.bleepingcomputer.com/feed/", format: "feed", topic: "tech", weight: 1.5 },
  { id: "toms", name: "Tom's Hardware", url: "https://www.tomshardware.com/feeds/all", format: "feed", topic: "hardware", weight: 1.5 },
  { id: "gsmarena", name: "GSMArena", url: "https://www.gsmarena.com/rss-news-reviews.php3", format: "feed", topic: "hardware", weight: 1 },
  { id: "9to5google", name: "9to5Google", url: "https://9to5google.com/feed/", format: "feed", topic: "hardware", weight: 1 },
  { id: "macrumors", name: "MacRumors", url: "https://feeds.macrumors.com/MacRumors-All", format: "feed", topic: "hardware", weight: 1 },
  { id: "hn", name: "Hacker News", url: "https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=50", format: "hn", topic: "tech", weight: 1.5, strict: true },
];

export const SOURCE_BY_ID = new Map(SOURCES.map((s) => [s.id, s]));
