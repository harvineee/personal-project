import { asc, eq } from "drizzle-orm";
import { FieldManager } from "@/components/crm/fields";
import { db, fields } from "@/db";
import { requireSite } from "@/lib/auth";

export default async function FieldsPage({ params }: { params: Promise<{ siteId: string }> }) {
  const site = await requireSite((await params).siteId);
  return <FieldManager siteId={site.id} fields={await db.select().from(fields).where(eq(fields.siteId, site.id)).orderBy(asc(fields.position))} />;
}
