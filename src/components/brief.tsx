import type { ReactNode } from "react";
import { longDate } from "@/lib/format";
import type { Digest } from "@/lib/types";
import { StoryEntry } from "./story";

interface Props {
  digest: Digest;
  note?: ReactNode;
  limit?: number;
  /** Heading level of the title. The home page already has an h1. */
  level?: 1 | 2;
}

export function Brief({ digest, note, limit, level = 1 }: Props) {
  const Heading = `h${level}` as "h1" | "h2";
  return (
    <section className="brief">
      <header>
        <Heading>{longDate(digest.date)}</Heading>
        {note && <p>{note}</p>}
      </header>
      <ol>{digest.stories.slice(0, limit).map((s) => <li key={s.id}><StoryEntry story={s} level={level === 1 ? 2 : 3} /></li>)}</ol>
    </section>
  );
}
