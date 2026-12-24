import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { BASE, SITE_URL } from "@/lib/config";
import "./globals.css";

const font = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Tech Brief", template: "%s | Tech Brief" },
  description: "New AI models, tools, hardware and major technology news from more than 20 sources, ranked daily.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#111316" },
  ],
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={font.variable}>
      <body>
        <a className="skip" href="#content">Skip to content</a>
        <header className="site">
          <a href={BASE} className="name">Tech Brief</a>
          <nav aria-label="Main">
            <a href={`${BASE}/digest`}>Past briefs</a>
            <a href={`${BASE}/about`}>Sources</a>
            <a href={`${BASE}/alerts`} className="button">Get alerts</a>
          </nav>
        </header>
        <main id="content">{children}</main>
        <footer className="site">Headlines and excerpts belong to their publishers. Every story links to the original.</footer>
      </body>
    </html>
  );
}
