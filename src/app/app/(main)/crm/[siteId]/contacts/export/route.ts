import { asc, desc, eq } from "drizzle-orm";
import { contacts, db, fields } from "@/db";
import { requireSite } from "@/lib/auth";
import { SOURCE_NAMES } from "@/lib/stats";

/** Quotes a value, and stops spreadsheets from running it as a formula. */
const cell = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replace(/"/g, '""')}"`;

export async function GET(_: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const site = await requireSite((await params).siteId);
  const [rows, columns] = await Promise.all([
    db.select().from(contacts).where(eq(contacts.siteId, site.id)).orderBy(desc(contacts.createdAt)),
    db.select().from(fields).where(eq(fields.siteId, site.id)).orderBy(asc(fields.position)),
  ]);
  const extra = columns.filter((f) => f.key !== "email");
  const lines = [
    ["Email", ...extra.map((f) => f.label), "Source", "First page", "Newsletter", "Added"],
    ...rows.map((c) => [c.email, ...extra.map((f) => c.data[f.key] ?? ""), SOURCE_NAMES[c.source], c.sourcePath, c.unsubscribedAt ? "Unsubscribed" : c.newsletter ? "Yes" : "No", c.createdAt.toISOString()]),
  ];
  return new Response("\uFEFF" + lines.map((l) => l.map(cell).join(",")).join("\r\n"), {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${site.slug}-contacts.csv"` },
  });
}
