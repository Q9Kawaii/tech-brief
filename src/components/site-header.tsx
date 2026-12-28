"use client";

import { usePathname } from "next/navigation";
import { BASE, SITE_URL } from "@/lib/config";
import { Lettering, Scene } from "./scene";

const PAGES = [
  { path: "/", label: "Home" },
  { path: "/latest", label: "Latest" },
  { path: "/digest", label: "Briefs" },
  { path: "/about", label: "Sources" },
  { path: "/alerts", label: "Alerts" },
];

export function SiteHeader() {
  const path = usePathname();
  const home = path === "/";
  return (
    <header className={home ? "site home" : "site"}>
      <Scene />
      <div className="bar">
        <div className="brand">
          <a href={BASE} className="name"><Lettering text="Tech Brief" /></a>
          <a href={SITE_URL} className="by">by Yash Dingar</a>
        </div>
        <nav aria-label="Main">
          {PAGES.map((p) => (
            <a key={p.path} href={p.path === "/" ? BASE : BASE + p.path} aria-current={path === p.path ? "page" : undefined}>{p.label}</a>
          ))}
        </nav>
      </div>
      {home && (
        <div className="welcome">
          <div className="sheet">
            <h1>The tech news that matters, once a day</h1>
            <p>New AI models, tools, gadgets and big industry stories. We read 24 sources, group the repeats and rank what is left.</p>
            <p className="actions">
              <a href="#brief" className="button">Read today's brief</a>
              <a href={`${BASE}/alerts`}>Get it as a notification</a>
            </p>
          </div>
        </div>
      )}
    </header>
  );
}
