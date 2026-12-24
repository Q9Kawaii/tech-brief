"use client";

import { useEffect, useState } from "react";
import type { Preferences } from "@/lib/types";

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const NONE: Preferences = { digest: false, alerts: false };

type Status = "loading" | "ready" | "saving" | "unsupported" | "ios" | "denied" | "unconfigured";

const REASON: Partial<Record<Status, string>> = {
  unsupported: "This browser does not support push notifications. Try a current version of Chrome, Edge, Firefox or Safari.",
  ios: "On iPhone and iPad, add Tech Brief to your Home Screen first: open the Share menu in Safari and choose Add to Home Screen. Then open it from there and return to this page.",
  denied: "Notifications are blocked for this site. Allow them in your browser's site settings, then reload this page.",
  unconfigured: "Notifications are not set up on this server yet.",
};

async function send(method: "POST" | "DELETE", body: unknown) {
  const response = await fetch("/api/subscribe", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
}

export function AlertSettings({ hour }: { hour: string }) {
  const [status, setStatus] = useState<Status>("loading");
  const [preferences, setPreferences] = useState(NONE);
  const [message, setMessage] = useState("");

  useEffect(() => {
    (async () => {
      if (!VAPID) return setStatus("unconfigured");
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        return setStatus(/iPhone|iPad/.test(navigator.userAgent) ? "ios" : "unsupported");
      }
      if (Notification.permission === "denied") return setStatus("denied");
      const registration = await navigator.serviceWorker.register("/sw.js");
      if (await registration.pushManager.getSubscription()) {
        setPreferences({ ...NONE, ...JSON.parse(localStorage.getItem("alert-preferences") ?? "{}") });
      }
      setStatus("ready");
    })().catch(() => setStatus("unsupported"));
  }, []);

  async function change(next: Preferences) {
    const before = preferences;
    setPreferences(next);
    setStatus("saving");
    setMessage("");
    try {
      if ((await Notification.requestPermission()) !== "granted") {
        setPreferences(before);
        setStatus(Notification.permission === "denied" ? "denied" : "ready");
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      if (next.digest || next.alerts) {
        subscription ??= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: VAPID });
        await send("POST", { subscription: subscription.toJSON(), preferences: next });
      } else if (subscription) {
        await send("DELETE", { endpoint: subscription.endpoint });
        await subscription.unsubscribe();
      }
      localStorage.setItem("alert-preferences", JSON.stringify(next));
      setMessage("Saved.");
    } catch {
      setPreferences(before);
      setMessage("Your change was not saved. Check your connection and try again.");
    }
    setStatus("ready");
  }

  const options = [
    { key: "digest", label: "Daily brief", detail: `One notification a day, after ${hour}, with the top stories.` },
    { key: "alerts", label: "Major news", detail: "Sent when a lab releases a new model or at least four outlets report the same story. Three a day at most." },
  ] as const;

  return (
    <div className="settings">
      {options.map((o) => (
        <label key={o.key}>
          <input type="checkbox" checked={preferences[o.key]} disabled={status !== "ready"}
            onChange={(e) => change({ ...preferences, [o.key]: e.target.checked })} />
          <span><strong>{o.label}</strong>{o.detail}</span>
        </label>
      ))}
      <p role="status">{REASON[status] ?? (status === "saving" ? "Saving" : message)}</p>
    </div>
  );
}
