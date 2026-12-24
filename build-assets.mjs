// Next.js exports files without the base path, so they are moved under it for Cloudflare.
// The home page becomes news.html, which is served at /news without a trailing slash.
import { cpSync, renameSync, rmSync } from "node:fs";

rmSync("dist", { recursive: true, force: true });
cpSync("out", "dist/news", { recursive: true });
renameSync("dist/news/index.html", "dist/news.html");
renameSync("dist/news/_headers", "dist/_headers");
