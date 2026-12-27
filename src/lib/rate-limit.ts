import "server-only";
import { createHmac } from "node:crypto";
import { sql } from "drizzle-orm";
import { headers } from "next/headers";
import { db, rateLimits } from "@/db";
import { appSecret } from "./env";

/** Counts one attempt and says whether it is still within `max` per `seconds`. */
export async function allow(key: string, max: number, seconds: number): Promise<boolean> {
  const resetAt = sql`now() + make_interval(secs => ${seconds})`;
  const [row] = await db
    .insert(rateLimits)
    .values({ key, count: 1, resetAt })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${rateLimits.resetAt} < now() then 1 else ${rateLimits.count} + 1 end`,
        resetAt: sql`case when ${rateLimits.resetAt} < now() then ${resetAt} else ${rateLimits.resetAt} end`,
      },
    })
    .returning({ count: rateLimits.count });
  return row.count <= max;
}

/** The visitor's address as a keyed hash, so raw IPs are never stored. */
export async function clientKey() {
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  return createHmac("sha256", appSecret()).update(ip).digest("hex").slice(0, 24);
}
