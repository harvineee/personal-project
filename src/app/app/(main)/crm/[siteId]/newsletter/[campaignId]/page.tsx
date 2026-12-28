import { and, asc, count, desc, eq, isNotNull } from "drizzle-orm";
import { redirect } from "next/navigation";
import { CampaignScreen } from "@/components/crm/campaign";
import { campaigns, contacts, db, emailDocs, emails, fields, kitItems, stages } from "@/db";
import { isUuid, requireSite } from "@/lib/auth";
import { currentOrigin, emailReady } from "@/lib/env";
import { campaignStats } from "@/lib/stats";

export default async function CampaignPage({ params }: { params: Promise<{ siteId: string; campaignId: string }> }) {
  const { siteId, campaignId } = await params;
  const site = await requireSite(siteId);
  const [row] = isUuid(campaignId) ? await db.select().from(campaigns).innerJoin(emailDocs, eq(emailDocs.id, campaigns.docId)).where(and(eq(campaigns.id, campaignId), eq(campaigns.siteId, site.id))) : [];
  if (!row) redirect(`/app/crm/${site.id}/newsletter`);
  const [paths, stageRows, kit, fieldRows, stats, problems] = await Promise.all([
    db.select({ path: contacts.sourcePath, n: count() }).from(contacts).where(eq(contacts.siteId, site.id)).groupBy(contacts.sourcePath).orderBy(desc(count())).limit(100),
    db.select({ id: stages.id, name: stages.name }).from(stages).where(eq(stages.siteId, site.id)).orderBy(asc(stages.position)),
    db.select({ id: kitItems.id, name: kitItems.name }).from(kitItems).where(eq(kitItems.siteId, site.id)),
    db.select({ key: fields.key, label: fields.label }).from(fields).where(eq(fields.siteId, site.id)).orderBy(asc(fields.position)),
    campaignStats(site.id),
    db.select({ error: emails.error, n: count() }).from(emails).where(and(eq(emails.campaignId, campaignId), isNotNull(emails.error), eq(emails.status, "failed"))).groupBy(emails.error).limit(3),
  ]);
  const { campaigns: c, email_docs: doc } = row;
  return (
    <CampaignScreen key={`${c.id}:${c.status}`} siteId={site.id} origin={await currentOrigin()} ready={emailReady()} kit={kit} tags={fieldRows} paths={paths.map((p) => p.path)} stages={stageRows} stats={stats.get(c.id) ?? { sent: 0, opened: 0, clicked: 0 }} problems={problems.map((p) => `${p.n} not delivered: ${p.error}`)}
      campaign={{ id: c.id, name: c.name, status: c.status, audience: c.audience, scheduledAt: c.scheduledAt?.toISOString() ?? null }} doc={{ id: doc.id, subject: doc.subject, preheader: doc.preheader, mode: doc.mode, design: doc.design, html: doc.html }} />
  );
}
