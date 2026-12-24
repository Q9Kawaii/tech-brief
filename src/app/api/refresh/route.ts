import { timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { refresh } from "@/lib/refresh";
import { getStore } from "@/lib/store";

export const maxDuration = 120;
export const dynamic = "force-dynamic";

function authorised(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return process.env.NODE_ENV === "development";
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const wanted = Buffer.from(`Bearer ${secret}`);
  return given.length === wanted.length && timingSafeEqual(given, wanted);
}

export async function GET(request: Request) {
  if (!authorised(request)) return Response.json({ error: "Not authorised" }, { status: 401 });
  const store = getStore();
  if (!(await store.claim("refresh-lock", 150))) {
    return Response.json({ skipped: "A refresh is already running" }, { status: 202 });
  }
  try {
    const result = await refresh(store);
    revalidatePath("/", "layout");
    return Response.json(result);
  } catch (error) {
    console.error("Refresh failed:", error);
    return Response.json({ error: "Refresh failed" }, { status: 500 });
  } finally {
    await store.release("refresh-lock");
  }
}
