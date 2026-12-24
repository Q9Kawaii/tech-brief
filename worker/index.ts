import { DurableObject } from "cloudflare:workers";
import { BASE, SITE_URL } from "../src/lib/config";
import { parseSubscriber, removeSubscriber, saveSubscriber, sendBatch, validEndpoint, type Subscriber } from "../src/lib/push";
import { refresh } from "../src/lib/refresh";
import type { Store } from "../src/lib/store";
import type { Digest, News, Snapshot } from "../src/lib/types";

interface Env {
  NEWSROOM: DurableObjectNamespace<Newsroom>;
  ASSETS: Fetcher;
  VAPID_PRIVATE_KEY: string;
}

const HOUR = 3_600_000;
const CHANGES_PER_HOUR = 30;
const TOTAL_CHANGES_PER_HOUR = 1000;

/**
 * Holds all stored data and does the heavy work. Durable Objects get 30 seconds of CPU time on the
 * free plan, where an ordinary Worker or cron run gets 10 milliseconds.
 */
export class Newsroom extends DurableObject<Env> {
  private running: Promise<void> | null = null;
  private changes = new Map<string, number>();
  private total = 0;
  private changesReset = 0;

  private get store(): Store {
    return this.ctx.storage as unknown as Store;
  }

  /** Calls made while a refresh is running share it. */
  refresh(): Promise<void> {
    this.running ??= (async () => {
      const result = await refresh(this.store);
      console.log("Refreshed:", JSON.stringify(result));
      if (result.alerts.length || result.digest) await this.ctx.storage.setAlarm(Date.now());
    })().finally(() => { this.running = null; });
    return this.running;
  }

  /** Each alarm is a new invocation with its own request allowance, so it sends one batch. */
  async alarm(): Promise<void> {
    if (await sendBatch(this.store, this.env.VAPID_PRIVATE_KEY)) await this.ctx.storage.setAlarm(Date.now() + 1000);
  }

  async news(): Promise<string> {
    // A new deployment has no stories until its first refresh.
    if (!(await this.store.get("snapshot"))) await this.refresh();
    const [date] = await this.digestDates();
    const news: News = {
      snapshot: (await this.store.get<Snapshot>("snapshot")) ?? null,
      digest: date ? await this.digest(date) : null,
    };
    return JSON.stringify(news);
  }

  async digestDates(): Promise<string[]> {
    return (await this.store.get<string[]>("digest-dates")) ?? [];
  }

  async digest(date: string): Promise<Digest | null> {
    return (await this.store.get<Digest>(`digest:${date}`)) ?? null;
  }

  /**
   * Limits subscription changes. The address can be forged by calling the Worker directly, so there
   * is an overall limit as well.
   */
  private allow(address: string): boolean {
    if (Date.now() > this.changesReset) {
      this.changes.clear();
      this.total = 0;
      this.changesReset = Date.now() + HOUR;
    }
    const count = (this.changes.get(address) ?? 0) + 1;
    this.changes.set(address, count);
    return count <= CHANGES_PER_HOUR && ++this.total <= TOTAL_CHANGES_PER_HOUR;
  }

  async subscribe(address: string, subscriber: Subscriber): Promise<boolean> {
    if (!this.allow(address)) return false;
    await saveSubscriber(this.store, subscriber);
    return true;
  }

  async unsubscribe(address: string, endpoint: string): Promise<boolean> {
    if (!this.allow(address)) return false;
    await removeSubscriber(this.store, endpoint);
    return true;
  }
}

const newsroom = (env: Env) => env.NEWSROOM.get(env.NEWSROOM.idFromName("main"), { locationHint: "apac" });

const json = (body: unknown, status = 200, maxAge = 0) =>
  new Response(typeof body === "string" ? body : JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": maxAge ? `public, max-age=${maxAge}` : "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });

async function readBody(request: Request): Promise<unknown> {
  const text = await request.text();
  if (text.length > 4000) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function handle(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname !== BASE && !url.pathname.startsWith(`${BASE}/`)) {
    const path = url.pathname === "/" ? "" : url.pathname;
    return Response.redirect(SITE_URL + BASE + path + url.search, 302);
  }
  const route = `${request.method} ${url.pathname.slice(BASE.length)}`;
  // The main site forwards requests here, so the visitor's address is in X-Forwarded-For.
  const address = request.headers.get("X-Forwarded-For")?.split(",")[0].trim() || "local";

  if (route === "GET /api/news") return json(await newsroom(env).news(), 200, 60);
  if (route === "GET /api/digests") return json(await newsroom(env).digestDates(), 200, 60);
  if (route === "GET /api/digest") {
    const date = url.searchParams.get("date") ?? "";
    const digest = /^\d{4}-\d{2}-\d{2}$/.test(date) ? await newsroom(env).digest(date) : null;
    return digest ? json(digest, 200, 3600) : json({ error: "Not found" }, 404);
  }
  if (route === "POST /api/subscribe") {
    const subscriber = parseSubscriber(await readBody(request));
    if (!subscriber) return json({ error: "Invalid subscription" }, 400);
    return (await newsroom(env).subscribe(address, subscriber)) ? json({ ok: true }) : json({ error: "Too many requests" }, 429);
  }
  if (route === "DELETE /api/subscribe") {
    const body = (await readBody(request)) as { endpoint?: unknown } | null;
    if (!validEndpoint(body?.endpoint)) return json({ error: "Invalid subscription" }, 400);
    return (await newsroom(env).unsubscribe(address, body.endpoint)) ? json({ ok: true }) : json({ error: "Too many requests" }, 429);
  }
  if (url.pathname.startsWith(`${BASE}/api/`)) return json({ error: "Not found" }, 404);
  const page = await env.ASSETS.fetch(new URL(`${BASE}/404`, url));
  return new Response(page.body, { status: 404, headers: page.headers });
}

export default {
  async fetch(request, env) {
    try {
      return await handle(request, env);
    } catch (error) {
      console.error("Request failed:", error);
      return json({ error: "Something went wrong" }, 500);
    }
  },
  async scheduled(_event, env) {
    await newsroom(env).refresh();
  },
} satisfies ExportedHandler<Env>;
