import { expect, test } from "vitest";
import { buildStories, pickDigest } from "@/lib/rank";
import type { Item } from "@/lib/types";

const NOW = Date.UTC(2026, 11, 24, 12);
let n = 0;
const item = (sourceId: string, title: string, hoursAgo = 1): Item => ({
  sourceId, title, url: `https://example.com/${n++}`, summary: "", publishedAt: NOW - hoursAgo * 3_600_000,
});

test("groups differently worded reports and marks wide coverage as major", () => {
  const stories = buildStories([
    item("bbc", "Sale of Meta smart glasses banned in Netherlands", 5),
    item("macrumors", "Dutch Court Halts Sales of Meta Ray-Ban and Oakley Glasses", 4),
    item("verge", "Meta ordered to stop selling smart glasses in the Netherlands", 3),
    item("engadget", "The Netherlands bans sales of Meta's smart glasses over privacy concerns", 2),
  ]);
  expect(stories).toHaveLength(1);
  expect(stories[0].coverage).toHaveLength(3);
  expect(stories[0].major).toBe(true);
});

test("keeps separate events about the same company apart", () => {
  const stories = buildStories([
    item("techcrunch", "Roblox to pay $75M to settle Texas child safety lawsuit"),
    item("bbc", "FTC sues Roblox and its CEO for 'empty promises' over child safety claims"),
    item("openai", "Introducing GPT-6.2 Cyber"),
    item("anthropic", "Introducing Claude Opus 5.6"),
  ]);
  expect(stories).toHaveLength(4);
});

test("a lab's own model release leads its group and is major", () => {
  const [story] = buildStories([
    item("techcrunch", "Anthropic launches Claude Opus 5.6", 2),
    item("anthropic", "Introducing Claude Opus 5.6", 1),
  ]);
  expect(story).toMatchObject({ source: "Anthropic", major: true, topic: "models" });
});

test("press speculation about a model is not major", () => {
  expect(buildStories([item("techcrunch", "GPT-7 launch rumoured for spring")])[0].major).toBe(false);
});

test("leaves out deals and off-topic stories from mixed outlets", () => {
  expect(buildStories([
    item("verge", "This thermostat is 25 percent off today"),
    item("verge", "Here are 25 thoughtful digital gifts"),
    item("ars", "A new dinosaur found in Argentina"),
  ])).toEqual([]);
});

test("a digest is recent, ordered and mixed", () => {
  const words = ["alpha", "bravo", "cedar", "delta", "ember", "fjord", "grove", "haven"];
  const stories = buildStories([
    ...words.map((w) => item("toms", `${w} motherboard ${w}tron ${w}ville`)),
    item("bbc", "Government fined over broadband", 2),
    item("bbc", "Old merger approved", 30),
  ]);
  const picked = pickDigest(stories, NOW);
  expect(picked[0].title).toBe("Government fined over broadband");
  expect(picked.filter((s) => s.topic === "hardware")).toHaveLength(5);
  expect(picked).toHaveLength(6);
});
