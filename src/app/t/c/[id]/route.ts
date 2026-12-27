import { eq, sql } from "drizzle-orm";
import { db, emails } from "@/db";
import { isUuid } from "@/lib/auth";
import { checkClick } from "@/lib/email";
import { appSecret } from "@/lib/env";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const query = new URL(request.url).searchParams;
  const url = query.get("u") ?? "";
  if (!isUuid(id) || !checkClick(appSecret(), id, url, query.get("s") ?? "")) return new Response("This link is not valid.", { status: 400 });
  // A click proves the email was opened, even when the mail app blocks the open pixel.
  await db
    .update(emails)
    .set({ clickedAt: sql`coalesce(${emails.clickedAt}, now())`, openedAt: sql`coalesce(${emails.openedAt}, now())` })
    .where(eq(emails.id, id));
  return Response.redirect(url, 302);
}
