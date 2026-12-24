import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { sendNotification } from "web-push";
import { parseSubscriber, saveSubscriber, validEndpoint, type Subscriber } from "@/lib/push";
import { firstSeen, refresh } from "@/lib/refresh";
import { FileStore } from "@/lib/store";
import type { Item } from "@/lib/types";

vi.mock("web-push", () => ({ sendNotification: vi.fn() }));
const push = vi.mocked(sendNotification);

const HOUR = 3_600_000;
const NIGHT = Date.UTC(2026, 11, 23, 20); // 01:30 on the 24th in India
const subscriber = (id: string, digest: boolean, alerts: boolean): Subscriber => ({
  subscription: { endpoint: `https://fcm.googleapis.com/fcm/send/${id}`, keys: { p256dh: "a".repeat(87), auth: "b".repeat(22) } },
  preferences: { digest, alerts },
});

let dir: string;
let store: FileStore;
let openai: { title: string; date: string }[];

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "tech-brief-"));
  store = new FileStore(path.join(dir, "store.json"));
  push.mockReset();
  push.mockResolvedValue({} as never);
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubEnv("NEXT_PUBLIC_VAPID_PUBLIC_KEY", "x");
  vi.stubEnv("VAPID_PRIVATE_KEY", "x");
  vi.stubEnv("VAPID_SUBJECT", "https://example.com");
  openai = [{ title: "Company update", date: "Wed, 23 Dec 2026 15:00:00 GMT" }];
  vi.stubGlobal("fetch", async (url: string) => {
    if (!url.includes("openai.com")) return new Response("", { status: 503 });
    return new Response(`<rss><channel>${openai.map((i) => `<item><title>${i.title}</title><link>https://openai.com/${encodeURIComponent(i.title)}</link><pubDate>${i.date}</pubDate></item>`).join("")}</channel></rss>`);
  });
});
afterEach(async () => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  await rm(dir, { recursive: true });
});

const release = (name: string) => ({ title: `Introducing ${name}`, date: "Wed, 23 Dec 2026 00:00:00 GMT" });

test("alerts once for a release dated only by day, and not on the first run", async () => {
  await saveSubscriber(store, subscriber("both", true, true));
  await saveSubscriber(store, subscriber("digest-only", true, false));
  openai.push(release("GPT-6"));
  expect((await refresh(store, NIGHT)).alerts).toEqual([]);
  openai.push(release("Sora 4"));
  expect((await refresh(store, NIGHT + HOUR)).alerts).toEqual(["Introducing Sora 4"]);
  expect(push).toHaveBeenCalledTimes(1);
  expect((await refresh(store, NIGHT + 2 * HOUR)).alerts).toEqual([]);
});

test("sends at most three alerts a day", async () => {
  await refresh(store, NIGHT);
  openai.push(...["GPT-7", "Sora 4", "Gemini 9", "Claude 8", "Llama 6"].map(release));
  expect((await refresh(store, NIGHT + HOUR)).alerts).toHaveLength(3);
  expect((await refresh(store, NIGHT + 2 * HOUR)).alerts).toHaveLength(0);
});

test("creates one digest a day, after 08:00 local time", async () => {
  expect((await refresh(store, NIGHT)).digest).toBeNull();
  expect((await refresh(store, NIGHT + 7 * HOUR)).digest).toBe("2026-12-24");
  expect((await refresh(store, NIGHT + 8 * HOUR)).digest).toBeNull();
});

test("removes subscribers whose subscription has expired", async () => {
  await saveSubscriber(store, subscriber("gone", true, true));
  push.mockRejectedValue(Object.assign(new Error("gone"), { statusCode: 410 }));
  await refresh(store, NIGHT + 7 * HOUR);
  expect(await store.hashAll("subscribers")).toEqual({});
});

test("keeps the previous stories when every source fails", async () => {
  await refresh(store, NIGHT);
  const before = await store.get("snapshot");
  vi.stubGlobal("fetch", async () => new Response("", { status: 500 }));
  await expect(refresh(store, NIGHT + HOUR)).rejects.toThrow("Every source failed");
  expect(await store.get("snapshot")).toEqual(before);
});

test("first-seen time only replaces dates without a time", () => {
  const at = (publishedAt: number) => ({ publishedAt }) as Item;
  const midnight = Date.UTC(2026, 11, 23);
  expect(firstSeen(at(midnight), midnight + 18 * HOUR, false)).toBe(midnight + 18 * HOUR);
  expect(firstSeen(at(midnight), midnight + 72 * HOUR, false)).toBe(midnight + 24 * HOUR - 1);
  expect(firstSeen(at(midnight + 1000), midnight + 18 * HOUR, false)).toBe(midnight + 1000);
});

test("accepts only real browser push services", () => {
  expect(validEndpoint("https://web.push.apple.com/abc")).toBe(true);
  for (const bad of ["http://fcm.googleapis.com/x", "https://localhost/x", "https://fcm.googleapis.com.evil.com/x", "https://fcm.googleapis.com:8080/x", 5]) {
    expect(validEndpoint(bad)).toBe(false);
  }
  expect(parseSubscriber(null)).toBeNull();
  expect(parseSubscriber({ subscription: { endpoint: "https://web.push.apple.com/a", keys: { p256dh: 1, auth: 2 } } })).toBeNull();
});
