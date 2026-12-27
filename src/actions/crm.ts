"use server";

import { and, count, eq, inArray, max } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { campaigns, contacts, db, emailDocs, emails, fields, kitItems, stages, steps, type Audience } from "@/db";
import { requireSite } from "@/lib/auth";
import { audienceWhere, enterStage } from "@/lib/crm";
import { EMAIL_BLOCKS, TEMPLATES } from "@/lib/email-render";
import { emailReady } from "@/lib/env";
import { safeUrl, slugify } from "@/lib/url";
import type { EmailDesign } from "@/lib/types";

const refresh = () => revalidatePath("/app/crm", "layout");
const label = z.string().trim().min(1, "Enter a name.").max(80);
const id = z.uuid();

/* Master data */

const fieldSchema = z.object({
  label, type: z.enum(["text", "textarea", "email", "phone", "number", "date", "url", "select", "checkbox"]),
  options: z.array(z.string().trim().min(1).max(80)).max(50).default([]),
});

export async function addField(siteId: string, value: z.input<typeof fieldSchema>) {
  const site = await requireSite(siteId);
  const data = fieldSchema.parse(value);
  const rows = await db.select({ key: fields.key, position: fields.position }).from(fields).where(eq(fields.siteId, site.id));
  const base = slugify(data.label).replace(/-/g, "_") || "field";
  let key = base;
  for (let i = 2; rows.some((r) => r.key === key); i++) key = `${base}_${i}`;
  const [row] = await db
    .insert(fields)
    .values({ siteId: site.id, key, ...data, options: data.type === "select" ? data.options : [], position: Math.max(0, ...rows.map((r) => r.position + 1)) })
    .returning();
  revalidatePath("/app", "layout");
  return { id: row.id, key: row.key, label: row.label, type: row.type, options: row.options };
}

export async function saveField(siteId: string, fieldId: string, value: z.input<typeof fieldSchema>) {
  const site = await requireSite(siteId);
  const data = fieldSchema.parse(value);
  const [row] = await db.select().from(fields).where(and(eq(fields.id, id.parse(fieldId)), eq(fields.siteId, site.id)));
  if (!row) return;
  await db.update(fields).set({ label: data.label, options: data.options, type: row.key === "email" ? "email" : data.type }).where(eq(fields.id, row.id));
  revalidatePath("/", "layout");
}

export async function deleteField(siteId: string, fieldId: string) {
  const site = await requireSite(siteId);
  const [row] = await db.select().from(fields).where(and(eq(fields.id, id.parse(fieldId)), eq(fields.siteId, site.id)));
  if (row && row.key !== "email") await db.delete(fields).where(eq(fields.id, row.id));
  revalidatePath("/", "layout");
}

/* Contacts */

export async function deleteContact(siteId: string, contactId: string) {
  const site = await requireSite(siteId);
  await db.delete(contacts).where(and(eq(contacts.id, id.parse(contactId)), eq(contacts.siteId, site.id)));
  refresh();
}

/* Marketing kit */

export async function addKitItem(siteId: string, value: { name: string; description: string; type: "link" | "pdf" | "image"; url: string }): Promise<{ error?: string }> {
  const site = await requireSite(siteId);
  const parsed = z.object({ name: label, description: z.string().max(300), type: z.enum(["link", "pdf", "image"]), url: z.string().max(1000) }).safeParse(value);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const url = safeUrl(parsed.data.url);
  if (!url) return { error: parsed.data.type === "link" ? "Enter a full website link." : "Upload a file first." };
  await db.insert(kitItems).values({ siteId: site.id, ...parsed.data, url });
  refresh();
  return {};
}

export async function deleteKitItem(siteId: string, itemId: string) {
  const site = await requireSite(siteId);
  await db.delete(kitItems).where(and(eq(kitItems.id, id.parse(itemId)), eq(kitItems.siteId, site.id)));
  refresh();
}

/* Email designs and campaigns */

const template = (templateId: string) => TEMPLATES.find((t) => t.id === templateId) ?? TEMPLATES[TEMPLATES.length - 1];

export async function addCampaign(siteId: string, form: FormData) {
  const site = await requireSite(siteId);
  const name = label.safeParse(form.get("name"));
  if (!name.success) return;
  const start = template(String(form.get("template")));
  const campaign = await db.transaction(async (tx) => {
    const [doc] = await tx.insert(emailDocs).values({ siteId: site.id, subject: start.subject, design: start.design, mode: form.get("template") === "html" ? "html" : "builder" }).returning();
    const [row] = await tx.insert(campaigns).values({ siteId: site.id, docId: doc.id, name: name.data, audience: { kind: "newsletter" } }).returning();
    return row;
  });
  refresh();
  redirect(`/app/crm/${site.id}/newsletter/${campaign.id}`);
}

async function requireDoc(docId: string) {
  const [doc] = await db.select().from(emailDocs).where(eq(emailDocs.id, id.parse(docId)));
  if (!doc) redirect("/app/crm");
  await requireSite(doc.siteId);
  return doc;
}

const designSchema = z.object({
  accent: z.string().max(9), background: z.string().max(9),
  blocks: z.array(z.object({ id: z.string().max(40), type: z.string().refine((v) => v in EMAIL_BLOCKS), props: z.record(z.string(), z.string().max(5000)) })).max(80),
});
const docSchema = z.object({ subject: z.string().max(200), preheader: z.string().max(200), mode: z.enum(["builder", "html"]), design: designSchema, html: z.string().max(400_000) });

export async function saveDoc(docId: string, value: { subject: string; preheader: string; mode: "builder" | "html"; design: EmailDesign; html: string }): Promise<{ error?: string }> {
  const doc = await requireDoc(docId);
  const [busy] = await db.select({ status: campaigns.status }).from(campaigns).where(and(eq(campaigns.docId, doc.id), inArray(campaigns.status, ["sending", "sent"])));
  if (busy) return { error: "This email has already been sent, so it can't be changed." };
  await db.update(emailDocs).set({ ...docSchema.parse(value), updatedAt: new Date() }).where(eq(emailDocs.id, doc.id));
  return {};
}

async function requireCampaign(siteId: string, campaignId: string) {
  const site = await requireSite(siteId);
  const [campaign] = await db.select().from(campaigns).where(and(eq(campaigns.id, id.parse(campaignId)), eq(campaigns.siteId, site.id)));
  if (!campaign) redirect(`/app/crm/${site.id}/newsletter`);
  return campaign;
}

const audienceSchema = z.object({ kind: z.enum(["newsletter", "all", "source", "stage"]), value: z.string().max(300).optional() })
  .refine((a) => a.kind !== "stage" || id.safeParse(a.value).success, "Choose a stage.");

export async function countAudience(siteId: string, audience: Audience) {
  const site = await requireSite(siteId);
  const parsed = audienceSchema.safeParse(audience);
  if (!parsed.success) return 0;
  const [row] = await db.select({ n: count() }).from(contacts).where(audienceWhere(site.id, parsed.data));
  return row.n;
}

/** `when` is null to send now, or an ISO time. */
export async function scheduleCampaign(siteId: string, campaignId: string, audience: Audience, when: string | null): Promise<{ error?: string }> {
  const campaign = await requireCampaign(siteId, campaignId);
  if (!emailReady()) return { error: "Email sending isn't connected yet. See Settings for the steps." };
  const parsed = audienceSchema.safeParse(audience);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const [doc] = await db.select().from(emailDocs).where(eq(emailDocs.id, campaign.docId));
  if (!doc.subject.trim()) return { error: "Add a subject line first." };
  if (doc.mode === "html" ? !doc.html.trim() : !doc.design.blocks.length) return { error: "The email is still empty." };
  if (!(await countAudience(siteId, parsed.data))) return { error: "Nobody is in this list yet." };
  const scheduledAt = when ? new Date(when) : new Date();
  if (Number.isNaN(scheduledAt.getTime()) || scheduledAt.getTime() < Date.now() - 6e4) return { error: "Pick a time in the future." };
  const [row] = await db
    .update(campaigns)
    .set({ audience: parsed.data, scheduledAt, status: "scheduled" })
    .where(and(eq(campaigns.id, campaign.id), inArray(campaigns.status, ["draft", "scheduled"])))
    .returning({ id: campaigns.id });
  refresh();
  return row ? {} : { error: "This campaign has already been sent." };
}

export async function unscheduleCampaign(siteId: string, campaignId: string): Promise<{ error?: string }> {
  const campaign = await requireCampaign(siteId, campaignId);
  const [row] = await db.update(campaigns).set({ status: "draft", scheduledAt: null }).where(and(eq(campaigns.id, campaign.id), eq(campaigns.status, "scheduled"))).returning({ id: campaigns.id });
  refresh();
  return row ? {} : { error: "Too late: this campaign is already being sent." };
}

export async function deleteCampaign(siteId: string, campaignId: string) {
  const campaign = await requireCampaign(siteId, campaignId);
  if (campaign.status !== "sending") await db.delete(emailDocs).where(eq(emailDocs.id, campaign.docId));
  refresh();
  redirect(`/app/crm/${campaign.siteId}/newsletter`);
}

/* Pipeline */

async function requireStage(siteId: string, stageId: string) {
  const site = await requireSite(siteId);
  const [stage] = await db.select().from(stages).where(and(eq(stages.id, id.parse(stageId)), eq(stages.siteId, site.id)));
  if (!stage) redirect(`/app/crm/${site.id}/pipeline`);
  return stage;
}

export async function addStage(siteId: string, name: string) {
  const site = await requireSite(siteId);
  const [last] = await db.select({ position: max(stages.position) }).from(stages).where(eq(stages.siteId, site.id));
  await db.insert(stages).values({ siteId: site.id, name: label.parse(name), position: (last.position ?? -1) + 1 });
  refresh();
}

export async function renameStage(siteId: string, stageId: string, name: string) {
  const stage = await requireStage(siteId, stageId);
  await db.update(stages).set({ name: label.parse(name) }).where(eq(stages.id, stage.id));
  refresh();
}

export async function moveStage(siteId: string, stageId: string, step: -1 | 1) {
  const stage = await requireStage(siteId, stageId);
  await db.transaction(async (tx) => {
    const all = await tx.select().from(stages).where(eq(stages.siteId, stage.siteId)).orderBy(stages.position).for("update");
    const from = all.findIndex((s) => s.id === stage.id);
    if (!all[from + step]) return;
    [all[from], all[from + step]] = [all[from + step], all[from]];
    await Promise.all(all.map((s, position) => tx.update(stages).set({ position }).where(eq(stages.id, s.id))));
  });
  refresh();
}

export async function deleteStage(siteId: string, stageId: string): Promise<{ error?: string }> {
  const stage = await requireStage(siteId, stageId);
  const [used] = await db.select({ n: count() }).from(contacts).where(eq(contacts.stageId, stage.id));
  if (used.n) return { error: "Move the contacts to another stage first." };
  const docs = await db.select({ id: steps.docId }).from(steps).where(eq(steps.stageId, stage.id));
  await db.delete(stages).where(eq(stages.id, stage.id));
  if (docs.length) await db.delete(emailDocs).where(inArray(emailDocs.id, docs.map((d) => d.id)));
  refresh();
  return {};
}

export async function moveContact(siteId: string, contactId: string, stageId: string) {
  const stage = await requireStage(siteId, stageId);
  await db.transaction(async (tx) => {
    const [contact] = await tx.select().from(contacts).where(and(eq(contacts.id, id.parse(contactId)), eq(contacts.siteId, stage.siteId))).for("update");
    if (contact && contact.stageId !== stage.id) await enterStage(tx, contact.id, stage.id);
  });
  refresh();
}

export async function addStep(siteId: string, stageId: string) {
  const stage = await requireStage(siteId, stageId);
  const [last] = await db.select({ delay: max(steps.delayHours) }).from(steps).where(eq(steps.stageId, stage.id));
  const start = template("note");
  await db.transaction(async (tx) => {
    const [doc] = await tx.insert(emailDocs).values({ siteId: stage.siteId, subject: start.subject, design: start.design }).returning();
    await tx.insert(steps).values({ stageId: stage.id, docId: doc.id, delayHours: last.delay === null ? 0 : last.delay + 48 });
  });
  refresh();
}

async function requireStep(siteId: string, stepId: string) {
  const site = await requireSite(siteId);
  const [row] = await db.select({ step: steps }).from(steps).innerJoin(stages, eq(stages.id, steps.stageId)).where(and(eq(steps.id, id.parse(stepId)), eq(stages.siteId, site.id)));
  if (!row) redirect(`/app/crm/${site.id}/pipeline`);
  return row.step;
}

export async function saveStep(siteId: string, stepId: string, value: { delayHours?: number; active?: boolean }) {
  const step = await requireStep(siteId, stepId);
  const data = z.object({ delayHours: z.number().int().min(0).max(8760).optional(), active: z.boolean().optional() }).parse(value);
  await db.update(steps).set(data).where(eq(steps.id, step.id));
  // Turning a step off also stops the emails that are already waiting.
  if (data.active === false) await db.update(emails).set({ status: "cancelled" }).where(and(eq(emails.stepId, step.id), eq(emails.status, "queued")));
  refresh();
}

export async function deleteStep(siteId: string, stepId: string) {
  const step = await requireStep(siteId, stepId);
  await db.delete(emailDocs).where(eq(emailDocs.id, step.docId));
  refresh();
}
