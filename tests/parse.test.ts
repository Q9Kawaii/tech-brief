import { expect, test } from "vitest";
import { cleanUrl, clip, parseAnthropic, parseFeed, parseHackerNews, plain } from "@/lib/parse";
import { SOURCE_BY_ID } from "@/lib/sources";

const source = (id: string) => SOURCE_BY_ID.get(id)!;

test("reads RSS with escaped HTML and tracking parameters", () => {
  const [item] = parseFeed(`<rss><channel><item><title><![CDATA[ A &amp; B ]]></title><link>https://x.com/a?utm_source=rss&amp;id=2</link>
    <pubDate>Thu, 24 Dec 2026 10:00:00 +0000</pubDate><description>&lt;p&gt;One &amp;amp; two&lt;/p&gt; [&#8230;]</description></item></channel></rss>`, source("techcrunch"));
  expect(item).toMatchObject({ title: "A & B", url: "https://x.com/a?id=2", summary: "One & two", publishedAt: Date.UTC(2026, 11, 24, 10) });
});

test("reads Atom and prefers the alternate link", () => {
  const [item] = parseFeed(`<feed><entry><title type="html">T</title><link rel="self" href="https://x.com/self"/><link rel="alternate" href="https://x.com/a"/>
    <published>2026-12-24T10:00:00Z</published><summary>S</summary></entry></feed>`, source("verge"));
  expect(item).toMatchObject({ url: "https://x.com/a", summary: "S" });
});

test("skips entries without a usable link or date", () => {
  const feed = (link: string, date: string) => `<rss><channel><item><title>T</title><link>${link}</link><pubDate>${date}</pubDate></item></channel></rss>`;
  expect(parseFeed(feed("javascript:alert(1)", "Thu, 24 Dec 2026 10:00:00 GMT"), source("verge"))).toEqual([]);
  expect(parseFeed(feed("https://x.com", "soon"), source("verge"))).toEqual([]);
});

test("reads the Anthropic news page", () => {
  const html = `<time>Dec 21, 2026</time></header><a href="/model"><img alt="x"></a><a href="/model"><h3 class="t">New model</h3><p class="s">It&#x27;s here</p></a>`;
  expect(parseAnthropic(html, source("anthropic"))).toEqual([
    { title: "New model", url: "https://www.anthropic.com/model", summary: "It's here", sourceId: "anthropic", publishedAt: Date.UTC(2026, 11, 21) },
  ]);
});

test("ignores Hacker News posts with few points", () => {
  const hits = [{ title: "Low", points: 20, url: "https://x.com/1", created_at_i: 1 }, { title: "High", points: 300, objectID: "9", created_at_i: 2 }];
  expect(parseHackerNews(JSON.stringify({ hits }), source("hn")).map((i) => i.url)).toEqual(["https://news.ycombinator.com/item?id=9"]);
});

test("text helpers", () => {
  expect(plain("&lt;script&gt;x&lt;/script&gt;")).toBe("x");
  expect(cleanUrl("data:text/html,x")).toBeNull();
  expect(clip("word ".repeat(100)).length).toBeLessThanOrEqual(221);
});
