"use client";

import { useEffect, useState } from "react";

interface Stats { live: number; week: number; month: number; year: number; unique: number }

// Same visitor id and endpoints as LinkStats on yashdingar.in; the counts here are this page's own.
const ID_KEY = "yd-visitor";
const VIEWED_KEY = "yd-links-viewed-news";
// This app keeps its own counts on the portfolio API, separate from the other pages.
const SCOPE = "news";
const PING_MS = 45_000;

/** A random id that lives only in this browser. It holds no personal data. */
function visitorId(): string {
  try {
    const id = localStorage.getItem(ID_KEY) ?? crypto.randomUUID();
    localStorage.setItem(ID_KEY, id);
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

/** True once per browser session. */
function isNewView(): boolean {
  try {
    if (sessionStorage.getItem(VIEWED_KEY)) return false;
    sessionStorage.setItem(VIEWED_KEY, "1");
  } catch {
    // Storage is blocked: count the view.
  }
  return true;
}

export function VisitCounts() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    const id = visitorId();
    let first = true;
    let active = true;
    const ping = async () => {
      if (document.visibilityState !== "visible") return;
      const view = first && isNewView();
      first = false;
      try {
        const response = await fetch("/api/links/visit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, view, scope: SCOPE }),
          keepalive: true,
          cache: "no-store",
        });
        if (!response.ok) return;
        const data = (await response.json()) as { stats?: Stats | null };
        if (active && data.stats) setStats(data.stats);
      } catch {
        // Offline: keep the last numbers.
      }
    };
    void ping();
    const timer = setInterval(ping, PING_MS);
    document.addEventListener("visibilitychange", ping);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", ping);
    };
  }, []);

  const count = (key: keyof Stats) => <b>{stats ? stats[key].toLocaleString("en-IN") : "–"}</b>;
  return (
    <p className="counts" aria-label="Visit counts">
      <span className="live">{count("live")} live</span>
      <span>{count("week")} 7 days</span>
      <span>{count("month")} month</span>
      <span>{count("year")} year</span>
      <span>{count("unique")} unique</span>
    </p>
  );
}
