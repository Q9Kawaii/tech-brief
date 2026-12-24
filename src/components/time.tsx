"use client";

import { useEffect, useState } from "react";

export function ago(ms: number): string {
  const minutes = Math.max(0, Math.round(ms / 60_000));
  if (minutes < 60) return `${Math.max(1, minutes)}m ago`;
  const hours = Math.round(minutes / 60);
  return hours < 24 ? `${hours}h ago` : `${Math.round(hours / 24)}d ago`;
}

/** Relative times depend on the reader's clock, so they are filled in after the page loads. */
export function Time({ at }: { at: number }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const iso = new Date(at).toISOString();
  return <time dateTime={iso}>{now ? ago(now - at) : iso.slice(0, 10)}</time>;
}
