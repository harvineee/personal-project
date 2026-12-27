import "server-only";
import { and, count, countDistinct, desc, eq, gte, inArray, isNotNull, ne, sql, type SQL } from "drizzle-orm";
import { cookies } from "next/headers";
import { contacts, db, emails, pageViews } from "@/db";

export const RANGES = [7, 30, 90] as const;
export const parseRange = (value: unknown): number => (RANGES as readonly number[]).find((r) => String(r) === value) ?? 7;

/** The owner's time zone, saved by the browser, so days on charts match their calendar. */
export async function timeZone(): Promise<string> {
  const tz = (await cookies()).get("tz")?.value;
  try {
    return tz ? new Intl.DateTimeFormat("en", { timeZone: decodeURIComponent(tz) }).resolvedOptions().timeZone : "Asia/Jakarta";
  } catch {
    return "Asia/Jakarta";
  }
}

export async function visitorStats(siteIds: string[], days: number) {
  const tz = await timeZone();
  const dayOf = new Intl.DateTimeFormat("en-CA", { timeZone: tz });
  const labels = Array.from({ length: days }, (_, i) => dayOf.format(new Date(Date.now() - (days - 1 - i) * 864e5)));
  if (!siteIds.length) return { visitors: 0, views: 0, series: labels.map((day) => ({ day, visitors: 0, views: 0 })), pages: [], referrers: [], devices: [] };

  const day = sql<string>`to_char(${pageViews.createdAt} at time zone ${sql.raw(`'${tz.replace(/'/g, "")}'`)}, 'YYYY-MM-DD')`;
  const where = and(inArray(pageViews.siteId, siteIds), gte(pageViews.createdAt, sql`${`${labels[0]} 00:00`}::timestamp at time zone ${tz}`));
  const top = (column: typeof pageViews.path | typeof pageViews.referrer | typeof pageViews.device, extra?: SQL) =>
    db.select({ name: column, value: countDistinct(pageViews.visitorId) }).from(pageViews).where(and(where, extra)).groupBy(column).orderBy(desc(countDistinct(pageViews.visitorId))).limit(8);
  const [[total], rows, pages, referrers, devices] = await Promise.all([
    db.select({ visitors: countDistinct(pageViews.visitorId), views: count() }).from(pageViews).where(where),
    db.select({ day, visitors: countDistinct(pageViews.visitorId), views: count() }).from(pageViews).where(where).groupBy(day),
    top(pageViews.path),
    top(pageViews.referrer, ne(pageViews.referrer, "")),
    top(pageViews.device),
  ]);
  const byDay = new Map(rows.map((r) => [r.day, r]));
  return { ...total, series: labels.map((d) => byDay.get(d) ?? { day: d, visitors: 0, views: 0 }), pages, referrers, devices };
}

export async function contactSources(siteIds: string[]) {
  if (!siteIds.length) return [];
  return db.select({ source: contacts.source, value: count() }).from(contacts).where(inArray(contacts.siteId, siteIds)).groupBy(contacts.source).orderBy(desc(count()));
}

export const emailTotals = {
  sent: sql<number>`count(*) filter (where ${emails.status} = 'sent')::int`,
  opened: sql<number>`count(${emails.openedAt})::int`,
  clicked: sql<number>`count(${emails.clickedAt})::int`,
};

export async function emailStats(siteId: string) {
  const [row] = await db.select(emailTotals).from(emails).where(eq(emails.siteId, siteId));
  return row;
}

export async function campaignStats(siteId: string) {
  const rows = await db.select({ id: emails.campaignId, ...emailTotals }).from(emails).where(and(eq(emails.siteId, siteId), isNotNull(emails.campaignId))).groupBy(emails.campaignId);
  return new Map(rows.map((r) => [r.id!, r]));
}

export const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 1000) / 10}%` : "0%");

export const SOURCE_NAMES: Record<string, string> = {
  newsletter: "Newsletter sign-up", form: "Contact form", kit: "Marketing kit", "coming-soon": "Coming Soon page",
};
