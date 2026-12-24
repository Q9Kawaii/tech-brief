# Tech Brief

A web app that follows more than 20 technology sources, groups reports of the same event into one story, and ranks them. It publishes a brief each morning and can send push notifications for major news.

Topics: AI models and labs, AI tools and open source, the technology industry, and hardware.

## How it works

1. A scheduled job calls `/api/refresh` every 30 minutes.
2. Feeds are read, and headlines describing the same event are grouped by shared words, with rare words counting for more.
3. Each story is scored by who covers it, whether a lab announced a new model itself, and whether it concerns an event such as an acquisition, ban or breach.
4. At 08:00 the ten highest-scoring stories of the past day become the brief.
5. A story is marked major when a lab releases a named model or at least four outlets report it. Major stories trigger an alert, at most three a day.

Ranking uses fixed rules in `src/lib/rank.ts`. No paid API is needed. Sources are listed in `src/lib/sources.ts`.

## Run locally

```
npm install
npm run dev
```

Open `http://localhost:3000/api/refresh` once to load stories, then open the home page. Data is stored in `.data/`. To use notifications, copy `.env.example` to `.env.local` and add web push keys.

`npm test` runs the tests.

## Deploy

1. Import the repository into Vercel and connect an Upstash Redis database from the Vercel Marketplace.
2. Set the remaining variables in `.env.example`.
3. In the GitHub repository, add the secret `CRON_SECRET` and the variable `SITE_URL` (for example `https://example.vercel.app`, without a trailing slash). The refresh workflow then runs every 30 minutes. Vercel also refreshes once a day as a fallback.

GitHub can delay scheduled runs, and pauses them after 60 days without repository activity.
