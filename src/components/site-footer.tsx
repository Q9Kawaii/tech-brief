"use client";

import { useEffect, useState } from "react";
import { BASE, SITE_URL } from "@/lib/config";
// import { VisitCounts } from "./visit-counts"; // visit counts hidden for now

/** Same content as the footer on yashdingar.in. */
export function SiteFooter() {
  // The page is built ahead of time, so the year is corrected in the browser.
  const [year, setYear] = useState(() => new Date().getFullYear());
  useEffect(() => setYear(new Date().getFullYear()), []);
  return (
    <footer className="site">
      <div className="wrap">
        <div className="sign-off">
          <p suppressHydrationWarning>© {year} Yash Dingar <span aria-hidden="true">/</span> End of file</p>
          <ul>
            <li><a href={`${SITE_URL}/lab`}>Security lab</a></li>
            <li><a href={`${SITE_URL}/services`}>Services</a></li>
            <li><a href={`${SITE_URL}/demos`}>Demos</a></li>
            <li><a href="#top">Back to top ↑</a></li>
          </ul>
        </div>
        <nav aria-label="Products">
          <p>Products</p>
          <ul>
            <li><a href={`${SITE_URL}/notes`}>Notes</a></li>
            <li><a href={BASE}>Update yourself</a></li>
            <li><a href={`${SITE_URL}/design`}>Design</a></li>
            <li><a href="https://games.yashdingar.in">Play games</a></li>
            <li><a href="https://steam.yashdingar.in">Games to buy</a></li>
            <li><a href={`${SITE_URL}/testperipherals`}>Test peripherals</a></li>
            <li><a href="https://unidrive.yashdingar.in/">UniDrive</a></li>
            <li><a href="https://speedcombine.yashdingar.in/">Speed Combine</a></li>
          </ul>
        </nav>
        {/* Visit counts hidden for now: <VisitCounts /> */}
      </div>
    </footer>
  );
}
