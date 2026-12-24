import { notify } from "./push";
import { parseSource, plain, clip } from "./parse";
import { buildStories, pickDigest } from "./rank";
import { SOURCES, type Source } from "./sources";
import type { Store } from "./store";
import type { Digest, Item, Snapshot, Trending } from "./types";

const HOUR = 3_600_000;
const KEEP_HOURS = 96;
const MAX_ITEMS = 1200;
const ALERT_WINDOW = 12 * HOUR;
const ALERTS_PER_DAY = 3;
const DIGESTS_KEPT = 30;

export const TIME_ZONE = process.env.DIGEST_TIME_ZONE || "Asia/Kolkata";
export const DIGEST_HOUR = Number(process.env.DIGEST_HOUR || 8);

export function localTime(now: number): { date: string; hour: number } {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23",
  }).formatToParts(now).map((p) => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

async function download(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; TechBrief/1.0; feed reader)", Accept: "application/rss+xml, application/atom+xml, application/json, text/html, */*" },
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}

async function readSource(source: Source): Promise<Item[]> {
  const items = parseSource(await download(source.url), source);
  // An empty result means the page changed, which should be reported rather than hidden.
  if (!items.length) throw new Error("no items found");
  return items;
}

async function readTrending(now: number, previous?: Trending): Promise<Trending> {
  const since = new Date(now - 14 * 24 * HOUR).toISOString().slice(0, 10);
  const [models, repos] = await Promise.allSettled([
    download("https://huggingface.co/api/models?sort=trendingScore&limit=8").then((body) =>
      (JSON.parse(body) as { id: string; likes: number; pipeline_tag?: string }[]).map((m) => ({
        name: m.id, url: `https://huggingface.co/${m.id}`, detail: (m.pipeline_tag ?? "model").replaceAll("-", " "), count: m.likes,
      }))),
    download(`https://api.github.com/search/repositories?q=created:>${since}&sort=stars&per_page=8`).then((body) =>
      (JSON.parse(body).items as { full_name: string; html_url: string; description: string | null; stargazers_count: number }[]).map((r) => ({
        name: r.full_name, url: r.html_url, detail: clip(plain(r.description), 100), count: r.stargazers_count,
      }))),
  ]);
  return {
    models: models.status === "fulfilled" ? models.value : previous?.models ?? [],
    repos: repos.status === "fulfilled" ? repos.value : previous?.repos ?? [],
  };
}

/**
 * Some labs publish a date without a time, which reads as midnight. An evening launch would then
 * look too old for an alert, so those items take the time they were first seen on that day.
 */
export function firstSeen(item: Item, now: number, firstRun: boolean): number {
  const dateOnly = item.publishedAt % (24 * HOUR) === 0;
  if (firstRun || !dateOnly || now < item.publishedAt) return item.publishedAt;
  return Math.min(now, item.publishedAt + 24 * HOUR - 1);
}

export interface RefreshResult {
  stories: number;
  failedSources: string[];
  alerts: string[];
  digest: string | null;
}

export async function refresh(store: Store, now = Date.now()): Promise<RefreshResult> {
  const [stored, previous, results] = await Promise.all([
    store.get<Item[]>("items"),
    store.get<Snapshot>("snapshot"),
    Promise.allSettled(SOURCES.map(readSource)),
  ]);

  const failedSources: string[] = [];
  const items = new Map((stored ?? []).map((i) => [i.url, i]));
  results.forEach((result, i) => {
    if (result.status === "rejected") {
      failedSources.push(SOURCES[i].name);
      console.warn(`Source ${SOURCES[i].name} failed:`, String(result.reason));
      return;
    }
    for (const item of result.value) {
      const known = items.get(item.url);
      // Hacker News often links straight to an article we already have from its publisher.
      if (known && known.sourceId !== item.sourceId) known.points = item.points ?? known.points;
      else items.set(item.url, { ...item, publishedAt: known?.publishedAt ?? firstSeen(item, now, !stored) });
    }
  });
  if (failedSources.length === SOURCES.length) throw new Error("Every source failed; keeping the previous stories.");

  const kept = [...items.values()]
    .filter((i) => now - i.publishedAt < KEEP_HOURS * HOUR && i.publishedAt <= now + HOUR)
    .sort((a, b) => b.publishedAt - a.publishedAt)
    .slice(0, MAX_ITEMS);
  const stories = buildStories(kept);
  const trending = await readTrending(now, previous?.trending);

  await store.set("items", kept);
  await store.set("snapshot", { updatedAt: now, stories, trending, failedSources } satisfies Snapshot);

  const { date, hour } = localTime(now);
  const alerts: string[] = [];
  // Alerted links are remembered, so a story that gains coverage does not alert twice.
  const alerted = new Set((await store.get<string[]>("alerted")) ?? []);
  const candidates = stories
    .filter((s) => s.major && now - s.publishedAt <= ALERT_WINDOW)
    .sort((a, b) => b.score - a.score);
  const count = (await store.get<{ date: string; sent: number }>("alert-count")) ?? { date, sent: 0 };
  if (count.date !== date) Object.assign(count, { date, sent: 0 });
  const isNew: typeof candidates = [];
  for (const story of candidates) {
    const urls = [story.url, ...story.coverage.map((c) => c.url)];
    const seen = urls.some((u) => alerted.has(u));
    urls.forEach((u) => alerted.add(u));
    // The first run only records what is already out, so nobody is alerted to old news.
    if (seen || !stored || count.sent >= ALERTS_PER_DAY) continue;
    count.sent++;
    isNew.push(story);
  }
  // Recorded before sending: a crash then costs one alert instead of repeating it.
  await store.set("alerted", [...alerted].slice(-500));
  await store.set("alert-count", count);
  for (const story of isNew) {
    await notify(store, "alerts", { title: story.title, body: story.summary || story.source, url: story.url, tag: story.id });
    alerts.push(story.title);
  }

  let digest: string | null = null;
  const dates = (await store.get<string[]>("digest-dates")) ?? [];
  if (hour >= DIGEST_HOUR && !dates.includes(date)) {
    const picked = pickDigest(stories, now);
    if (picked.length) {
      await store.set(`digest:${date}`, { date, createdAt: now, stories: picked } satisfies Digest);
      const all = [date, ...dates];
      await store.set("digest-dates", all.slice(0, DIGESTS_KEPT));
      for (const old of all.slice(DIGESTS_KEPT)) await store.release(`digest:${old}`);
      digest = date;
      await notify(store, "digest", {
        title: "Your daily tech brief", body: picked.slice(0, 3).map((s) => s.title).join("\n"),
        url: `/digest/${date}`, tag: `digest-${date}`,
      });
    }
  }
  return { stories: stories.length, failedSources, alerts, digest };
}
