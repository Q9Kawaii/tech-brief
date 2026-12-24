export type Topic = "models" | "tools" | "tech" | "hardware";

export const TOPICS: { id: Topic; label: string }[] = [
  { id: "models", label: "AI models and labs" },
  { id: "tools", label: "AI tools and open source" },
  { id: "tech", label: "Tech industry" },
  { id: "hardware", label: "Hardware" },
];

export interface Item {
  title: string;
  url: string;
  summary: string;
  sourceId: string;
  publishedAt: number;
  /** Hacker News points, when the item came from there. */
  points?: number;
}

export interface StoryLink {
  source: string;
  title: string;
  url: string;
}

export interface Story {
  id: string;
  title: string;
  url: string;
  summary: string;
  source: string;
  topic: Topic;
  publishedAt: number;
  /** Other outlets reporting the same story. */
  coverage: StoryLink[];
  score: number;
  major: boolean;
}

export interface TrendingEntry {
  name: string;
  url: string;
  detail: string;
  count: number;
}

export interface Trending {
  models: TrendingEntry[];
  repos: TrendingEntry[];
}

export interface Digest {
  date: string;
  createdAt: number;
  stories: Story[];
}

export interface Snapshot {
  updatedAt: number;
  stories: Story[];
  trending: Trending;
  failedSources: string[];
}

export interface Preferences {
  digest: boolean;
  alerts: boolean;
}

/** Response of /api/news. */
export interface News {
  snapshot: Snapshot | null;
  digest: Digest | null;
}
