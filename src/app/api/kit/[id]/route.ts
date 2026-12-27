import { eq, sql } from "drizzle-orm";
import { db, kitItems } from "@/db";
import { isUuid } from "@/lib/auth";
import { safeUrl } from "@/lib/url";

/** Opens a marketing kit item and counts it. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [item] = isUuid(id) ? await db.update(kitItems).set({ opens: sql`${kitItems.opens} + 1` }).where(eq(kitItems.id, id)).returning() : [];
  const url = safeUrl(item?.url);
  if (!url) return new Response("This item is no longer available.", { status: 404 });
  return Response.redirect(new URL(url, request.url), 302);
}
