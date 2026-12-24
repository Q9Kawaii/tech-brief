import { createHash } from "node:crypto";
import { parseSubscriber, removeSubscriber, saveSubscriber, validEndpoint } from "@/lib/push";
import { getStore } from "@/lib/store";

async function readBody(request: Request): Promise<unknown> {
  const text = await request.text();
  if (text.length > 4000) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function limited(request: Request): Promise<boolean> {
  const address = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const id = createHash("sha256").update(address).digest("hex").slice(0, 16);
  return (await getStore().increment(`rate:${id}`, 3600)) > 30;
}

export async function POST(request: Request) {
  if (await limited(request)) return Response.json({ error: "Too many requests" }, { status: 429 });
  const subscriber = parseSubscriber(await readBody(request));
  if (!subscriber) return Response.json({ error: "Invalid subscription" }, { status: 400 });
  await saveSubscriber(getStore(), subscriber);
  return Response.json({ ok: true });
}

export async function DELETE(request: Request) {
  if (await limited(request)) return Response.json({ error: "Too many requests" }, { status: 429 });
  const body = (await readBody(request)) as { endpoint?: unknown } | null;
  if (!validEndpoint(body?.endpoint)) return Response.json({ error: "Invalid subscription" }, { status: 400 });
  await removeSubscriber(getStore(), body.endpoint);
  return Response.json({ ok: true });
}
