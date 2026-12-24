"use client";

import { useEffect, useMemo, useState } from "react";
import { TOPICS, type Story, type Topic } from "@/lib/types";
import { StoryEntry } from "./story";

const PAGE = 25;

export function Feed({ stories, initial }: { stories: Story[]; initial: string | null }) {
  const [topic, setTopic] = useState<Topic | "all" | "major">(() => TOPICS.find((t) => t.id === initial)?.id ?? "all");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [lastVisit, setLastVisit] = useState(Infinity);

  useEffect(() => {
    try {
      // The previous visit is fixed for the session, so reloading does not clear the markers.
      let previous = sessionStorage.getItem("previous-visit");
      if (previous === null) {
        previous = localStorage.getItem("last-visit") ?? "";
        sessionStorage.setItem("previous-visit", previous);
      }
      localStorage.setItem("last-visit", String(Date.now()));
      if (previous) setLastVisit(Number(previous));
    } catch {
      // Storage is blocked: the feed works without the markers.
    }
  }, []);

  const shown = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return stories.filter((s) => {
      if (topic === "major" ? !s.major : topic !== "all" && s.topic !== topic) return false;
      const text = `${s.title} ${s.summary} ${s.source} ${s.coverage.map((c) => c.source).join(" ")}`.toLowerCase();
      return words.every((w) => text.includes(w));
    });
  }, [stories, topic, query]);

  const filters = [{ id: "all", label: "All" }, { id: "major", label: "Major" }, ...TOPICS] as const;

  return (
    <section className="feed" aria-labelledby="latest">
      <h1 id="latest" className="label">Latest stories</h1>
      <div className="controls">
        <div className="filters" role="group" aria-label="Filter by topic">
          {filters.map((f) => (
            <button key={f.id} type="button" aria-pressed={topic === f.id} onClick={() => { setTopic(f.id); setLimit(PAGE); }}>{f.label}</button>
          ))}
        </div>
        <input type="search" aria-label="Search stories" placeholder="Search stories" value={query}
          onChange={(e) => { setQuery(e.target.value); setLimit(PAGE); }} />
      </div>
      <p className="visually-hidden" role="status">{shown.length} stories</p>
      {shown.slice(0, limit).map((s) => <StoryEntry key={s.id} story={s} level={2} isNew={s.publishedAt > lastVisit} />)}
      {shown.length === 0 && <p className="empty">No stories match. Try another topic or a shorter search.</p>}
      {shown.length > limit && <button type="button" className="button more" onClick={() => setLimit(limit + PAGE)}>Show more stories</button>}
    </section>
  );
}
