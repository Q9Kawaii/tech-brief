"use client";

import { useEffect } from "react";
import { BASE } from "@/lib/config";

/** The home page is /news without a slash, so the scope has none either. _headers allows this. */
export const registerWorker = () => navigator.serviceWorker.register(`${BASE}/sw.js`, { scope: BASE });

export function RegisterWorker() {
  useEffect(() => { if ("serviceWorker" in navigator) registerWorker().catch(() => {}); }, []);
  return null;
}
