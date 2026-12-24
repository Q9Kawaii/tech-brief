"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { longDate } from "@/lib/format";
import type { Digest } from "@/lib/types";
import { Brief } from "./brief";
import { LOAD_ERROR, useJson } from "./use-json";

function OneBrief({ date }: { date: string }) {
  const digest = useJson<Digest>(`/api/digest?date=${encodeURIComponent(date)}`);
  if (digest.state === "ready") return <Brief digest={digest.data} />;
  if (digest.state === "loading") return <p className="empty tall" role="status">Loading brief</p>;
  return (
    <p className="empty tall" role="alert">
      {digest.state === "missing" ? <>There is no brief for this date. <Link href="/digest">See past briefs</Link></> : LOAD_ERROR}
    </p>
  );
}

function List() {
  const dates = useJson<string[]>("/api/digests");
  return (
    <div className="page">
      <h1>Past briefs</h1>
      <p>Each day's top stories, kept for 30 days.</p>
      {dates.state === "loading" && <p className="empty" role="status">Loading briefs</p>}
      {(dates.state === "error" || dates.state === "missing") && <p className="empty" role="alert">{LOAD_ERROR}</p>}
      {dates.state === "ready" && (dates.data.length ? (
        <ul className="dates">{dates.data.map((d) => <li key={d}><Link href={`/digest?date=${d}`}>{longDate(d)}</Link></li>)}</ul>
      ) : <p className="empty">No briefs yet. The first one appears after 08:00.</p>)}
    </div>
  );
}

export function PastBriefs() {
  const date = useSearchParams().get("date");
  return date ? <OneBrief date={date} /> : <List />;
}
