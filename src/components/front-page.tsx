"use client";

import type { News, TrendingEntry } from "@/lib/types";
import { Brief } from "./brief";
import { Feed } from "./feed";
import { Time } from "./time";
import { LOAD_ERROR, useJson } from "./use-json";

function TrendingList({ title, unit, entries }: { title: string; unit: string; entries: TrendingEntry[] }) {
  if (!entries.length) return null;
  return (
    <section>
      <h2>{title}</h2>
      <ul className="trending">
        {entries.map((e) => (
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
  if (news.state === "loading") return <p className="empty tall" role="status">Loading stories</p>;
  if (news.state !== "ready" || !news.data.snapshot) return <p className="empty tall" role="alert">{LOAD_ERROR}</p>;
  const { snapshot, digest } = news.data;
  return (
    <>
      {digest && <Brief digest={digest} note={<>Updated <Time at={snapshot.updatedAt} /></>} />}
      <div className="columns">
        <Feed stories={snapshot.stories} />
        <aside aria-label="Trending">
          <TrendingList title="Trending models" unit="likes on Hugging Face" entries={snapshot.trending.models} />
          <TrendingList title="New repositories" unit="stars on GitHub" entries={snapshot.trending.repos} />
        </aside>
      </div>
    </>
  );
}
