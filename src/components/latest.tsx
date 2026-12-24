"use client";

import { useSearchParams } from "next/navigation";
import type { News } from "@/lib/types";
import { Feed } from "./feed";
import { LOAD_ERROR, useJson } from "./use-json";

export function Latest() {
  const topic = useSearchParams().get("topic");
  const news = useJson<News>("/api/news");
  if (news.state === "loading") return <p className="empty tall" role="status">Loading stories</p>;
  if (news.state !== "ready" || !news.data.snapshot) return <p className="empty tall" role="alert">{LOAD_ERROR}</p>;
  return <Feed stories={news.data.snapshot.stories} initial={topic} />;
}
