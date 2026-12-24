import type { ReactNode } from "react";
import { longDate } from "@/lib/format";
import type { Digest } from "@/lib/types";
import { StoryEntry } from "./story";

export function Brief({ digest, note }: { digest: Digest; note?: ReactNode }) {
  return (
    <section className="brief">
      <header>
        <h1>The brief for {longDate(digest.date)}</h1>
        {note && <p>{note}</p>}
      </header>
      <ol>{digest.stories.map((s) => <li key={s.id}><StoryEntry story={s} level={2} /></li>)}</ol>
    </section>
  );
}
