import type { Metadata, Viewport } from "next";
import { Londrina_Solid, Schibsted_Grotesk } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { SITE_URL } from "@/lib/config";
import "./globals.css";

const font = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font" });
const cut = Londrina_Solid({ subsets: ["latin"], weight: ["400", "900"], variable: "--font-cut" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Tech Brief", template: "%s | Tech Brief" },
  description: "New AI models, tools, hardware and major technology news from more than 20 sources, ranked daily.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6d36b" },
    { media: "(prefers-color-scheme: dark)", color: "#1c2747" },
  ],
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${font.variable} ${cut.variable}`}>
      <body>
        <a className="skip" href="#content">Skip to content</a>
        <SiteHeader />
        <main id="content">{children}</main>
        <footer className="site">Headlines and excerpts belong to their publishers. Every story links to the original. <br />Made by <a href={SITE_URL}>Yash Dingar</a></footer>
      </body>
    </html>
  );
}
