import type { Story } from "@/lib/types";
import { TOPICS } from "@/lib/types";
import { Time } from "./time";

const LABEL = Object.fromEntries(TOPICS.map((t) => [t.id, t.label]));

export function StoryEntry({ story, level = 3, isNew = false }: { story: Story; level?: 2 | 3; isNew?: boolean }) {
  const Heading = `h${level}` as "h2" | "h3";
  return (
    <article className={`story sheet ${story.topic}`}>
      <p className="meta">
        <span className="tab">{LABEL[story.topic]}</span>
        {story.major && <strong className="major">Major</strong>}
        {isNew && <strong className="new">New</strong>}
        <span>{story.source}</span>
        <Time at={story.publishedAt} />
      </p>
      <Heading><a href={story.url} target="_blank" rel="noopener noreferrer">{story.title}</a></Heading>
      {story.summary && <p className="summary">{story.summary}</p>}
      {story.coverage.length > 0 && (
        <details>
          <summary>Also covered by {story.coverage.length} {story.coverage.length === 1 ? "other source" : "other sources"}</summary>
          <ul>
            {story.coverage.map((c) => (
              <li key={c.url}><a href={c.url} target="_blank" rel="noopener noreferrer">{c.title}</a> <span>{c.source}</span></li>
            ))}
          </ul>
        </details>
      )}
    </article>
  );
}
