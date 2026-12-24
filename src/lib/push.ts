import { createHash } from "node:crypto";
import { generateRequestDetails, type PushSubscription } from "web-push";
import { VAPID_PUBLIC_KEY, VAPID_SUBJECT } from "./config";
import type { Store } from "./store";
import type { Preferences } from "./types";

const SUBSCRIBER = "subscriber:";
const OUTBOX = "outbox:";
/** The free Workers plan allows 50 outgoing requests per invocation. */
const BATCH = 40;

export interface Subscriber {
  subscription: PushSubscription;
  preferences: Preferences;
}

export interface Notice {
  title: string;
  body: string;
  url: string;
  tag: string;
}

const PUSH_HOSTS = [
  /^fcm\.googleapis\.com$/, /^([\w-]+\.)*push\.services\.mozilla\.com$/,
  /^([\w-]+\.)*push\.apple\.com$/, /^([\w-]+\.)*notify\.windows\.com$/,
];

/** The server posts to this address, so only known browser push services are accepted. */
export function validEndpoint(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 1000) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.port && !url.username && PUSH_HOSTS.some((h) => h.test(url.hostname));
  } catch {
    return false;
  }
}

export function parseSubscriber(body: unknown): Subscriber | null {
  const b = body as { subscription?: Partial<PushSubscription>; preferences?: Partial<Preferences> } | null;
  const { endpoint, keys } = b?.subscription ?? {};
  const key = /^[\w-]{16,200}=*$/;
  if (!validEndpoint(endpoint) || typeof keys?.p256dh !== "string" || typeof keys?.auth !== "string") return null;
  if (!key.test(keys.p256dh) || !key.test(keys.auth)) return null;
  return {
    subscription: { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } },
    preferences: { digest: b?.preferences?.digest === true, alerts: b?.preferences?.alerts === true },
  };
}

const idOf = (endpoint: string) => createHash("sha256").update(endpoint).digest("hex");

export const saveSubscriber = (store: Store, s: Subscriber) => store.put(SUBSCRIBER + idOf(s.subscription.endpoint), s);
export const removeSubscriber = (store: Store, endpoint: string) => store.delete(SUBSCRIBER + idOf(endpoint));

interface Delivery {
  subscriber: string;
  kind: keyof Preferences;
  notice: Notice;
}

/** Adds one delivery per interested subscriber. They are sent in batches by sendBatch. */
export async function queue(store: Store, kind: keyof Preferences, notice: Notice): Promise<void> {
  for (const [key, s] of await store.list<Subscriber>({ prefix: SUBSCRIBER })) {
    if (!s.preferences[kind]) continue;
    const delivery: Delivery = { subscriber: key, kind, notice };
    await store.put(`${OUTBOX}${notice.tag}:${key}`, delivery);
  }
}

async function deliver(store: Store, { subscriber, kind, notice }: Delivery, privateKey: string): Promise<void> {
  const target = await store.get<Subscriber>(subscriber);
  if (!target?.preferences[kind]) return;
  const request = generateRequestDetails(target.subscription, JSON.stringify(notice), {
    vapidDetails: { subject: VAPID_SUBJECT, publicKey: VAPID_PUBLIC_KEY, privateKey },
    TTL: 12 * 3600,
    urgency: kind === "alerts" ? "high" : "normal",
  });
  const headers = new Headers(request.headers as Record<string, string>);
  headers.delete("Content-Length");
  const response = await fetch(request.endpoint, {
    method: "POST", headers, body: new Uint8Array(request.body), signal: AbortSignal.timeout(10_000),
  });
  if (response.status === 404 || response.status === 410) await store.delete(subscriber);
  else if (!response.ok) console.warn(`Push service returned ${response.status}:`, (await response.text()).slice(0, 200));
}

/** Sends one batch and returns whether more deliveries are waiting. */
export async function sendBatch(store: Store, privateKey: string): Promise<boolean> {
  const batch = await store.list<Delivery>({ prefix: OUTBOX, limit: BATCH });
  // Removed before sending: a failure then costs one notification instead of repeating it.
  for (const key of batch.keys()) await store.delete(key);
  await Promise.all([...batch.values()].map((d) => deliver(store, d, privateKey).catch((e) => console.warn("Push failed:", String(e)))));
  return (await store.list({ prefix: OUTBOX, limit: 1 })).size > 0;
}
