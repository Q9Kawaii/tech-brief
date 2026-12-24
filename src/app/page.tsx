import { Feed } from "@/components/feed";
import { RegisterWorker } from "@/components/register";
import { StoryEntry } from "@/components/story";
import { Time } from "@/components/time";
import { longDate } from "@/lib/format";
import { getStore } from "@/lib/store";
import type { Digest, Snapshot, TrendingEntry } from "@/lib/types";

export const revalidate = 300;

function TrendingList({ title, unit, entries }: { title: string; unit: string; entries: TrendingEntry[] }) {
  if (!entries.length) return null;
  return (
    <section>
      <h2>{title}</h2>
      <ul className="trending">
        {entries.map((e) => (
          <li key={e.url}>
            <a href={e.url} target="_blank" rel="noopener noreferrer">{e.name}</a>
            <p>{e.detail}</p>
            <p className="count">{e.count.toLocaleString("en")} {unit}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function Home() {
  const store = getStore();
  const [snapshot, dates] = await Promise.all([store.get<Snapshot>("snapshot"), store.get<string[]>("digest-dates")]);
  const digest = dates?.[0] ? await store.get<Digest>(`digest:${dates[0]}`) : null;

  if (!snapshot) {
    return <><h1>Tech Brief</h1><p className="empty">No stories yet. They appear after the first refresh.</p></>;
  }
  return (
    <>
      <RegisterWorker />
      {digest && (
        <section className="brief">
          <header>
            <h1>The brief for {longDate(digest.date)}</h1>
            <p>Updated <Time at={snapshot.updatedAt} /></p>
          </header>
          <ol>{digest.stories.map((s) => <li key={s.id}><StoryEntry story={s} level={2} /></li>)}</ol>
        </section>
      )}
      <div className="columns">
        <Feed stories={snapshot.stories} />
        <aside aria-label="Trending">
          <TrendingList title="Trending models" unit="likes on Hugging Face" entries={snapshot.trending.models} />
          <TrendingList title="New repositories" unit="stars on GitHub" entries={snapshot.trending.repos} />
        </aside>
      </div>
    </>
  );
}
