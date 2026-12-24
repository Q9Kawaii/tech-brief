import type { Metadata } from "next";
import Link from "next/link";
import { longDate } from "@/lib/format";
import { getStore } from "@/lib/store";

export const metadata: Metadata = { title: "Past briefs" };
export const revalidate = 300;

export default async function Digests() {
  const dates = (await getStore().get<string[]>("digest-dates")) ?? [];
  return (
    <div className="page">
      <h1>Past briefs</h1>
      <p>Each day's top stories, kept for 30 days.</p>
      {dates.length ? (
        <ul className="dates">{dates.map((d) => <li key={d}><Link href={`/digest/${d}`}>{longDate(d)}</Link></li>)}</ul>
      ) : <p className="empty">No briefs yet.</p>}
    </div>
  );
}
