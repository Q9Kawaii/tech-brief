import { createHash } from "node:crypto";
import { sendNotification, type PushSubscription } from "web-push";
import type { Store } from "./store";
import type { Preferences } from "./types";

const KEY = "subscribers";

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

export const saveSubscriber = (store: Store, s: Subscriber) => store.hashSet(KEY, idOf(s.subscription.endpoint), s);
export const removeSubscriber = (store: Store, endpoint: string) => store.hashDelete(KEY, idOf(endpoint));

export async function notify(store: Store, kind: keyof Preferences, notice: Notice): Promise<{ sent: number; failed: number }> {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) return { sent: 0, failed: 0 };

  const targets = Object.entries(await store.hashAll<Subscriber>(KEY)).filter(([, s]) => s.preferences[kind]);
  let sent = 0;
  let failed = 0;
  for (let i = 0; i < targets.length; i += 50) {
    await Promise.all(targets.slice(i, i + 50).map(async ([id, s]) => {
      try {
        await sendNotification(s.subscription, JSON.stringify(notice), {
          vapidDetails: { subject, publicKey, privateKey }, TTL: 12 * 3600, timeout: 10_000,
          urgency: kind === "alerts" ? "high" : "normal",
        });
        sent++;
      } catch (error) {
        failed++;
        const status = (error as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) await store.hashDelete(KEY, id);
      }
    }));
  }
  return { sent, failed };
}
