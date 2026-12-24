import { createECDH, randomBytes } from "node:crypto";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { generateVAPIDKeys } from "web-push";
import { parseSubscriber, saveSubscriber, sendBatch, validEndpoint, type Subscriber } from "@/lib/push";
import { firstSeen, refresh } from "@/lib/refresh";
import type { Store } from "@/lib/store";
import type { Item } from "@/lib/types";

class MemoryStore implements Store {
  data = new Map<string, unknown>();
  async get<T>(key: string) { return structuredClone(this.data.get(key)) as T | undefined; }
  async put(key: string, value: unknown) { this.data.set(key, structuredClone(value)); }
  async delete(key: string) { return this.data.delete(key); }
  async list<T>({ prefix, limit = Infinity }: { prefix: string; limit?: number }) {
    return new Map([...this.data].filter(([k]) => k.startsWith(prefix)).sort().slice(0, limit)) as Map<string, T>;
  }
}

const HOUR = 3_600_000;
const NIGHT = Date.UTC(2026, 11, 23, 20); // 01:30 on the 24th in India
// A valid P-256 point and secret, so real encryption runs.
const ecdh = createECDH("prime256v1");
const KEYS = { p256dh: ecdh.generateKeys("base64url"), auth: randomBytes(16).toString("base64url") };
const { privateKey: PRIVATE } = generateVAPIDKeys();

const subscriber = (id: string, digest: boolean, alerts: boolean): Subscriber => ({
  subscription: { endpoint: `https://fcm.googleapis.com/fcm/send/${id}`, keys: KEYS },
  preferences: { digest, alerts },
});

let store: MemoryStore;
let pushStatus: number;
let pushes: { url: string; init: RequestInit }[];
let openai: { title: string; date: string }[];

beforeEach(() => {
  store = new MemoryStore();
  pushStatus = 201;
  pushes = [];
  vi.spyOn(console, "warn").mockImplementation(() => {});
  openai = [{ title: "Company update", date: "Wed, 23 Dec 2026 15:00:00 GMT" }];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    if (url.includes("/fcm/send/")) {
      pushes.push({ url, init });
      return new Response("", { status: pushStatus });
    }
    if (!url.includes("openai.com")) return new Response("", { status: 503 });
    return new Response(`<rss><channel>${openai.map((i) => `<item><title>${i.title}</title><link>https://openai.com/${encodeURIComponent(i.title)}</link><pubDate>${i.date}</pubDate></item>`).join("")}</channel></rss>`);
  });
});
afterEach(() => vi.unstubAllGlobals());

const release = (name: string) => ({ title: `Introducing ${name}`, date: "Wed, 23 Dec 2026 00:00:00 GMT" });

test("alerts once for a release dated only by day, and not on the first run", async () => {
  await saveSubscriber(store, subscriber("both", true, true));
  await saveSubscriber(store, subscriber("digest-only", true, false));
  openai.push(release("GPT-6"));
  expect((await refresh(store, NIGHT)).alerts).toEqual([]);
  openai.push(release("Sora 4"));
  expect((await refresh(store, NIGHT + HOUR)).alerts).toEqual(["Introducing Sora 4"]);
  expect(await sendBatch(store, PRIVATE)).toBe(false);
  expect(pushes.map((p) => p.url)).toEqual(["https://fcm.googleapis.com/fcm/send/both"]);
  const headers = pushes[0].init.headers as Headers;
  expect(headers.get("Authorization")).toMatch(/^vapid t=/);
  expect(headers.get("Content-Encoding")).toBe("aes128gcm");
  expect((pushes[0].init.body as Uint8Array).length).toBeGreaterThan(100);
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
  pushStatus = 410;
  await refresh(store, NIGHT + 7 * HOUR);
  await sendBatch(store, PRIVATE);
  expect((await store.list({ prefix: "subscriber:" })).size).toBe(0);
});

test("sends large audiences in batches without repeats", async () => {
  for (let i = 0; i < 90; i++) await saveSubscriber(store, subscriber(`s${i}`, true, false));
  await refresh(store, NIGHT + 7 * HOUR);
  expect([await sendBatch(store, PRIVATE), await sendBatch(store, PRIVATE), await sendBatch(store, PRIVATE)]).toEqual([true, true, false]);
  expect(new Set(pushes.map((p) => p.url)).size).toBe(90);
  expect(pushes).toHaveLength(90);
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
