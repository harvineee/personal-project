import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, pageViews, sites } from "@/db";
import { currentOwner } from "@/lib/auth";
import { allow, clientKey } from "@/lib/rate-limit";

const body = z.object({ siteId: z.uuid(), visitorId: z.string().regex(/^[\w-]{8,40}$/), path: z.string().startsWith("/").max(300), referrer: z.string().max(500) });

const BOTS = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor/i;

export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  const agent = request.headers.get("user-agent") ?? "";
  const done = new Response(null, { status: 204 });
  if (!parsed.success || (BOTS.test(agent) && process.env.NODE_ENV === "production" && !process.env.COUNT_BOTS)) return done;
  if (!(await allow(`track:${await clientKey()}`, 120, 60))) return done;
  const [site] = await db.select({ ownerId: sites.ownerId, mode: sites.mode }).from(sites).where(eq(sites.id, parsed.data.siteId));
  // Owners looking at their own website are not visitors.
  if (!site || site.mode !== "live" || (await currentOwner())?.id === site.ownerId) return done;
  let referrer = "";
  try {
    const host = new URL(parsed.data.referrer).hostname.replace(/^www\./, "");
    if (host !== new URL(request.url).hostname.replace(/^www\./, "") && host !== request.headers.get("host")?.split(":")[0]) referrer = host;
  } catch {}
  await db.insert(pageViews).values({
    ...parsed.data,
    referrer,
    device: /ipad|tablet/i.test(agent) ? "tablet" : /mobi|android|iphone/i.test(agent) ? "phone" : "desktop",
    country: request.headers.get("x-vercel-ip-country") ?? "",
  });
  return done;
}
