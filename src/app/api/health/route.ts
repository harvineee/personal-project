import { sql } from "drizzle-orm";
import { db } from "@/db";

export const dynamic = "force-dynamic";
export const maxDuration = 15;

/** Runs more queries at once than there are connections, as the dashboard does. */
export async function GET() {
  const started = Date.now();
  const rows = await Promise.all(Array.from({ length: 12 }, () => db.execute(sql`select 1 as ok`)));
  return Response.json({ ok: rows.every((r) => r[0].ok === 1), ms: Date.now() - started });
}
