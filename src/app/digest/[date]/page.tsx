import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StoryEntry } from "@/components/story";
import { longDate } from "@/lib/format";
import { getStore } from "@/lib/store";
import type { Digest } from "@/lib/types";

export const revalidate = 300;

type Props = { params: Promise<{ date: string }> };

async function load({ params }: Props): Promise<Digest> {
  const { date } = await params;
  const digest = /^\d{4}-\d{2}-\d{2}$/.test(date) ? await getStore().get<Digest>(`digest:${date}`) : null;
  return digest ?? notFound();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const digest = await load(props);
  return { title: `Brief for ${longDate(digest.date)}`, description: digest.stories.slice(0, 3).map((s) => s.title).join(". ") };
}

export default async function DigestPage(props: Props) {
  const digest = await load(props);
  return (
    <section className="brief">
      <header><h1>The brief for {longDate(digest.date)}</h1></header>
      <ol>{digest.stories.map((s) => <li key={s.id}><StoryEntry story={s} level={2} /></li>)}</ol>
    </section>
  );
}
