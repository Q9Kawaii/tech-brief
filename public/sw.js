const BASE = "/news";
const CACHE = "tech-brief-v4";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

// Pages and stories come from the network first; the last good copy is used when offline.
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin ) return;
  const isData = url.pathname.startsWith(`${BASE}/_next/static/`) || url.pathname === `${BASE}/api/news`;
  if (request.mode !== "navigate" && !isData) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(request);
        if (response.ok) event.waitUntil(cache.put(request, response.clone()));
        return response;
      } catch (error) {
        const saved = (await cache.match(request)) || (request.mode === "navigate" && (await cache.match(BASE)));
        if (saved) return saved;
        throw error;
      }
    })(),
  );
});

self.addEventListener("push", (event) => {
  const data = event.data ? event.data.json() : {};
  event.waitUntil(
    self.registration.showNotification(data.title || "Tech Brief", {
      body: data.body, tag: data.tag, icon: `${BASE}/icon-192.png`, badge: `${BASE}/badge.png`, data: { url: data.url || BASE },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow(new URL(event.notification.data.url, location.origin).href));
});
