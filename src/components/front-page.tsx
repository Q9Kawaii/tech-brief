"use client";

import { BASE } from "@/lib/config";
import { TOPICS, type News, type Story, type TrendingEntry } from "@/lib/types";
import { Brief } from "./brief";
import { Time } from "./time";
import { TopicArt } from "./topic-art";
import { LOAD_ERROR, useJson } from "./use-json";

const TOP = 5;

function Topics({ stories }: { stories: Story[] }) {
  return (
    <section className="topics" aria-labelledby="topics">
      <h2 id="topics" className="label">Pick a topic</h2>
      <ul>
        {TOPICS.map((t) => {
          const matching = stories.filter((s) => s.topic === t.id);
          return (
            <li key={t.id}>
              <a href={`${BASE}/latest?topic=${t.id}`} className={`tile sheet ${t.id}`}>
                <TopicArt topic={t.id} />
                <strong>{t.label}</strong>
                <span>{matching.length} stories</span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function TrendingList({ title, unit, entries }: { title: string; unit: string; entries: TrendingEntry[] }) {
  if (!entries.length) return null;
  return (
    <section className="sheet">
      <h2>{title}</h2>
      <ul className="trending">
        {entries.slice(0, TOP).map((e) => (
          <li key={e.url}>
            <a href={e.url} target="_blank" rel="noopener noreferrer">{e.name}</a>
            <p>{e.detail}</p>
            <p>{e.count.toLocaleString("en")} {unit}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function FrontPage() {
  const news = useJson<News>("/api/news");
  if (news.state === "loading") return <p id="brief" className="empty tall" role="status">Loading stories</p>;
  if (news.state !== "ready" || !news.data.snapshot) return <p id="brief" className="empty tall" role="alert">{LOAD_ERROR}</p>;
  const { snapshot, digest } = news.data;
  return (
    <>
      {digest && (
        <div id="brief">
          <Brief digest={digest} limit={TOP} level={2} note={<>Updated <Time at={snapshot.updatedAt} /></>} />
          {digest.stories.length > TOP && <a className="button more" href={`${BASE}/digest?date=${digest.date}`}>Read all {digest.stories.length} stories</a>}
        </div>
      )}
      <Topics stories={snapshot.stories} />
      <div className="trends">
        <TrendingList title="Trending AI models" unit="likes on Hugging Face" entries={snapshot.trending.models} />
        <TrendingList title="New on GitHub" unit="stars" entries={snapshot.trending.repos} />
      </div>
    </>
  );
}
