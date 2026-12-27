import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, fields, kitItems, sites } from "@/db";
import { capture } from "@/lib/crm";
import { allow, clientKey } from "@/lib/rate-limit";

const body = z.object({
  siteId: z.uuid(),
  source: z.enum(["form", "newsletter", "kit", "coming-soon"]),
  path: z.string().startsWith("/").max(300),
  kitId: z.uuid().optional(),
  data: z.record(z.string().max(60), z.string().max(5000)),
});
const fail = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("Something is missing. Reload the page and try again.");
  const { siteId, source, path, data, kitId } = parsed.data;
  if (data.website_hp) return Response.json({ ok: true });
  if (!(await allow(`capture:${await clientKey()}`, 10, 600))) return fail("Too many tries. Wait ten minutes and try again.", 429);

  const email = z.email().max(200).safeParse(data.email?.trim().toLowerCase());
  if (!email.success) return fail("Enter a valid email address.");
  const [site] = await db.select({ mode: sites.mode }).from(sites).where(eq(sites.id, siteId));
  if (!site || (site.mode !== "live" && source !== "coming-soon")) return fail("This form is not open right now.", 404);

  let url: string | undefined;
  if (source === "kit") {
    const [item] = kitId ? await db.select({ id: kitItems.id }).from(kitItems).where(and(eq(kitItems.id, kitId), eq(kitItems.siteId, siteId))) : [];
    if (!item) return fail("This offer is no longer available.", 404);
    url = `/api/kit/${item.id}`;
  }
  // Only keep answers to fields the owner defined.
  const known = await db.select({ key: fields.key }).from(fields).where(eq(fields.siteId, siteId));
  const clean = Object.fromEntries(known.filter((f) => f.key !== "email" && data[f.key]?.trim()).map((f) => [f.key, data[f.key].trim()]));
  await capture({ siteId, email: email.data, data: clean, source, path });
  return Response.json({ ok: true, url });
}
