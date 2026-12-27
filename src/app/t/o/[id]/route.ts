import { and, eq, isNull } from "drizzle-orm";
import { db, emails } from "@/db";
import { isUuid } from "@/lib/auth";

const pixel = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (isUuid(id)) await db.update(emails).set({ openedAt: new Date() }).where(and(eq(emails.id, id), isNull(emails.openedAt)));
  return new Response(new Uint8Array(pixel), { headers: { "content-type": "image/gif", "cache-control": "no-store" } });
}
