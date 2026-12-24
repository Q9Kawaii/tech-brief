import type { Topic } from "@/lib/types";

/** Small cut-paper pictures for the topic tiles. */
const ART: Record<Topic, React.ReactNode> = {
  models: (
    <>
      <g className="sheet-piece"><path d="M47 24h6V10h-6zM16 26l68-3 2 56-72 2zM6 44l9-1v18l-9-1zM86 42l9 1-1 17-8 1z" fill="var(--robot)" /></g>
      <g className="sheet-piece"><path d="M27 42l15-1 1 15-15 1zM58 41l15 1-1 15-14-1zM34 66l33-1v7l-33 1z" fill="#fffdf8" /></g>
    </>
  ),
  tools: (
    <>
      <g className="sheet-piece"><path d="M12 20l75-3 3 60-79 3z" fill="var(--ink-paper)" /></g>
      <g className="sheet-piece"><path d="M23 34l7-5 17 18-17 18-7-6 11-12zM50 61l24-1v8l-24 1z" fill="var(--marigold)" /></g>
    </>
  ),
  tech: (
    <>
      <g className="sheet-piece"><path d="M12 42l30-2 1 46-32 1zM60 52l28-1 1 35-29 1z" fill="var(--marigold)" /></g>
      <g className="sheet-piece"><path d="M36 14l28-3 3 75-32 1z" fill="#fffdf8" /></g>
      <g className="sheet-piece"><path d="M43 22h6v8h-6zM54 21h6v8h-6zM43 38h6v8h-6zM54 37h6v8h-6zM43 54h6v8h-6zM54 53h6v8h-6zM18 52h6v7h-6zM18 67h6v7h-6zM74 61h7v7h-7z" fill="var(--ink-paper)" /></g>
    </>
  ),
  hardware: (
    <>
      <g className="sheet-piece"><path d="M30 8h6v84h-6zM47 8h6v84h-6zM64 8h6v84h-6zM8 30h84v6H8zM8 47h84v6H8zM8 64h84v6H8z" fill="#fffdf8" /></g>
      <g className="sheet-piece"><path d="M20 21l59-2 2 60-60 2z" fill="var(--ink-paper)" /></g>
      <g className="sheet-piece"><path d="M36 37l28-1 1 28-30 1z" fill="var(--red)" /></g>
    </>
  ),
};

export function TopicArt({ topic }: { topic: Topic }) {
  return <svg viewBox="0 0 100 100" aria-hidden="true">{ART[topic]}</svg>;
}
