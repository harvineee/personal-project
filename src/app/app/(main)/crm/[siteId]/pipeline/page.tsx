import { and, asc, desc, eq, isNotNull } from "drizzle-orm";
import { Pipeline } from "@/components/crm/pipeline";
import { contacts, db, emailDocs, emails, stages, steps } from "@/db";
import { requireSite } from "@/lib/auth";
import { emailReady } from "@/lib/env";
import { emailTotals } from "@/lib/stats";

export default async function PipelinePage({ params }: { params: Promise<{ siteId: string }> }) {
  const site = await requireSite((await params).siteId);
  const [stageRows, people, stepRows, sent] = await Promise.all([
    db.select({ id: stages.id, name: stages.name }).from(stages).where(eq(stages.siteId, site.id)).orderBy(asc(stages.position)),
    db.select({ id: contacts.id, email: contacts.email, data: contacts.data, stageId: contacts.stageId, sourcePath: contacts.sourcePath, unsubscribedAt: contacts.unsubscribedAt }).from(contacts).where(eq(contacts.siteId, site.id)).orderBy(desc(contacts.createdAt)).limit(500),
    db.select({ id: steps.id, stageId: steps.stageId, delayHours: steps.delayHours, active: steps.active, subject: emailDocs.subject }).from(steps).innerJoin(emailDocs, eq(emailDocs.id, steps.docId)).innerJoin(stages, eq(stages.id, steps.stageId)).where(eq(stages.siteId, site.id)).orderBy(asc(steps.delayHours)),
    db.select({ id: emails.stepId, ...emailTotals }).from(emails).where(and(eq(emails.siteId, site.id), isNotNull(emails.stepId))).groupBy(emails.stepId),
  ]);
  return (
    <Pipeline siteId={site.id} ready={emailReady()} stages={stageRows}
      people={people.map((p) => ({ id: p.id, email: p.email, name: p.data.name ?? "", stageId: p.stageId, path: p.sourcePath, stopped: Boolean(p.unsubscribedAt) }))}
      steps={stepRows.map((s) => ({ ...s, stats: sent.find((x) => x.id === s.id) ?? { sent: 0, opened: 0, clicked: 0 } }))} />
  );
}
