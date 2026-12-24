"use client";

import { useEffect, useState } from "react";
import { BASE } from "@/lib/config";

export type Loaded<T> = { state: "loading" } | { state: "missing" } | { state: "error" } | { state: "ready"; data: T };

export function useJson<T>(url: string): Loaded<T> {
  const [result, setResult] = useState<Loaded<T>>({ state: "loading" });
  useEffect(() => {
    const controller = new AbortController();
    setResult({ state: "loading" });
    fetch(BASE + url, { signal: controller.signal })
      .then(async (response) => {
        if (response.status === 404) return setResult({ state: "missing" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        setResult({ state: "ready", data: await response.json() });
      })
      .catch(() => { if (!controller.signal.aborted) setResult({ state: "error" }); });
    return () => controller.abort();
  }, [url]);
  return result;
}

export const LOAD_ERROR = "Stories could not be loaded. Check your connection and reload the page.";
