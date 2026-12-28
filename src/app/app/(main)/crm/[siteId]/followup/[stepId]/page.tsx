import { and, asc, eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { StandaloneEditor } from "@/components/crm/email-editor";
import { db, emailDocs, fields, kitItems, stages, steps } from "@/db";
import { isUuid, requireSite } from "@/lib/auth";
import { currentOrigin } from "@/lib/env";

export default async function FollowUpPage({ params }: { params: Promise<{ siteId: string; stepId: string }> }) {
  const { siteId, stepId } = await params;
  const site = await requireSite(siteId);
  const [row] = isUuid(stepId)
    ? await db.select({ doc: emailDocs, stage: stages.name }).from(steps).innerJoin(emailDocs, eq(emailDocs.id, steps.docId)).innerJoin(stages, eq(stages.id, steps.stageId)).where(and(eq(steps.id, stepId), eq(stages.siteId, site.id)))
    : [];
  if (!row) redirect(`/app/crm/${site.id}/pipeline`);
  const [kit, tags] = await Promise.all([
    db.select({ id: kitItems.id, name: kitItems.name }).from(kitItems).where(eq(kitItems.siteId, site.id)),
    db.select({ key: fields.key, label: fields.label }).from(fields).where(eq(fields.siteId, site.id)).orderBy(asc(fields.position)),
  ]);
  const { doc } = row;
  return (
    <>
      <div className="flex items-center gap-3"><Link href={`/app/crm/${site.id}/pipeline`} className="btn-icon" aria-label="Back to pipeline"><ArrowLeft className="size-4" /></Link><h1 className="text-xl font-semibold tracking-tight">Follow-up email for “{row.stage}”</h1></div>
      <StandaloneEditor initial={{ id: doc.id, subject: doc.subject, preheader: doc.preheader, mode: doc.mode, design: doc.design, html: doc.html }} origin={await currentOrigin()} kit={kit} tags={tags} />
    </>
  );
}
