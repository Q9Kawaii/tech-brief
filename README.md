# Tech Brief

https://www.yashdingar.in/news

A web app that follows more than 20 technology sources, groups reports of the same event into one story, and ranks them. It publishes a brief each morning and can send push notifications for major news.

Topics: AI models and labs, AI tools and open source, the technology industry, and hardware.

## How it works

1. A Cloudflare cron trigger starts a refresh every 30 minutes.
2. Feeds are read, and headlines describing the same event are grouped by shared words, with rare words counting for more.
3. Each story is scored by who covers it, whether a lab announced a new model itself, and whether it concerns an event such as an acquisition, ban or breach.
4. At 08:00 the ten highest-scoring stories of the past day become the brief.
5. A story is marked major when a lab releases a named model or at least four outlets report it. Major stories trigger an alert, at most three a day.

Ranking uses fixed rules in `src/lib/rank.ts`. No paid API is needed. Sources are listed in `src/lib/sources.ts`.

## Structure

- `src/app`, `src/components`: static pages built with Next.js. They load stories from `/api/news`.
- `worker/index.ts`: the Cloudflare Worker that serves the API, and a Durable Object that stores the data, runs refreshes and sends notifications.
- `src/lib`: feed parsing, grouping, ranking and web push.

The heavy work runs in a Durable Object because it gets 30 seconds of CPU time on the free plan, where an ordinary Worker gets 10 milliseconds. Notifications are sent in batches of 40 to stay within the free plan's limit on outgoing requests.

## Run locally

Requires Node.js 22.12 or later.

```
npm install
npm run dev
```

Open `/news` at the address Wrangler prints. Stories load on the first visit. `npm test` runs the tests.

## Deploy

1. Generate web push keys with `npx web-push generate-vapid-keys`. Put the public key in `src/lib/config.ts` and the private key in `.dev.vars` as `VAPID_PRIVATE_KEY=...`.
2. Run `npx wrangler login`, then `npm run deploy -- --secrets-file .dev.vars`. Later deployments only need `npm run deploy`.

The app is served under `/news`. The main site at www.yashdingar.in forwards that path to the Worker with a rewrite. To change the path or site, edit `BASE` and `SITE_URL` in `src/lib/config.ts`, and the paths in `public/sw.js` and `public/_headers`.

The time and time zone of the daily brief are set in `src/lib/config.ts`.
