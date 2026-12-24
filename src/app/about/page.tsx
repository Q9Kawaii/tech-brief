import type { Metadata } from "next";
import { SOURCES } from "@/lib/sources";

export const metadata: Metadata = { title: "Sources" };

export default function About() {
  return (
    <div className="page">
      <h1>Sources and ranking</h1>
      <div className="sheet note">
      <p>Reports of the same event are grouped into one story. Stories rank higher when more outlets cover them, when a lab announces a new model itself, and when they concern events such as acquisitions, bans or security breaches. No topic can fill more than half of a daily brief.</p>
      <p>Grouping and ranking are automatic and will sometimes be wrong. Shopping deals and gift guides are left out.</p>
      <p>Headlines and excerpts belong to their publishers. Every story links to the original.</p>
      </div>
      <h2>{SOURCES.length} sources</h2>
      <ul className="sources sheet">{SOURCES.map((s) => <li key={s.id}>{s.name}{s.official && <span> Official announcements</span>}</li>)}</ul>
    </div>
  );
}
