import "server-only";
import { randomUUID } from "node:crypto";
import { and, eq, inArray, isNotNull, lt, lte, notExists, sql } from "drizzle-orm";
import { campaigns, contacts, db, emailDocs, emails, sites, steps } from "@/db";
import { audienceWhere } from "./crm";
import { personalise } from "./email";
import { mergeTags, renderDesign } from "./email-render";
import { appSecret, appUrl, emailReady } from "./env";

const BATCH = 100; // The most Resend accepts in one request.
const RUN_FOR = 45_000;

type Claimed = { id: string; docId: string };

/** Turns campaigns whose time has come into one queued email per person. */
async function startCampaigns() {
  const due = await db
    .update(campaigns)
    .set({ status: "sending", sentAt: new Date() })
    .where(and(eq(campaigns.status, "scheduled"), lte(campaigns.scheduledAt, new Date())))
    .returning();
  for (const c of due) await queueCampaign(c);
  // Also covers a run that stopped between the update above and queueing.
  const stuck = await db
    .select()
    .from(campaigns)
    .where(and(eq(campaigns.status, "sending"), notExists(db.select({ x: sql`1` }).from(emails).where(eq(emails.campaignId, campaigns.id)))));
  for (const c of stuck) await queueCampaign(c);
}

async function queueCampaign(c: typeof campaigns.$inferSelect) {
  await db.execute(sql`
    insert into ${emails} (site_id, contact_id, campaign_id)
    select ${contacts.siteId}, ${contacts.id}, ${c.id}::uuid from ${contacts} where ${audienceWhere(c.siteId, c.audience)}
    on conflict (campaign_id, contact_id) do nothing`);
}

/**
 * Takes up to 100 emails that share one design. Each batch gets an id that is also the
 * idempotency key at Resend, so repeating an interrupted batch never sends twice.
 */
async function claim(): Promise<{ batchId: string; rows: Claimed[] } | null> {
  return db.transaction(async (tx) => {
    const [stale] = await tx
      .select({ batchId: emails.batchId })
      .from(emails)
      .where(and(eq(emails.status, "sending"), lt(emails.claimedAt, sql`now() - interval '10 minutes'`), isNotNull(emails.batchId)))
      .limit(1)
      .for("update", { skipLocked: true });
    const batchId = stale?.batchId ?? randomUUID();
    if (stale) {
      await tx.update(emails).set({ claimedAt: new Date() }).where(and(eq(emails.batchId, batchId), eq(emails.status, "sending")));
    } else {
      const [next] = await tx.select({ campaignId: emails.campaignId, stepId: emails.stepId }).from(emails)
        .where(and(eq(emails.status, "queued"), lte(emails.dueAt, new Date()))).orderBy(emails.dueAt).limit(1);
      if (!next) return null;
      const ids = await tx
        .select({ id: emails.id })
        .from(emails)
        .where(and(
          eq(emails.status, "queued"),
          lte(emails.dueAt, new Date()),
          next.campaignId ? eq(emails.campaignId, next.campaignId) : eq(emails.stepId, next.stepId!),
        ))
        .limit(BATCH)
        .for("update", { skipLocked: true });
      if (!ids.length) return null;
      await tx.update(emails).set({ status: "sending", batchId, claimedAt: new Date() }).where(inArray(emails.id, ids.map((r) => r.id)));
    }
    const rows = await tx
      .select({ id: emails.id, docId: sql<string>`coalesce(${campaigns.docId}, ${steps.docId})` })
      .from(emails)
      .leftJoin(campaigns, eq(campaigns.id, emails.campaignId))
      .leftJoin(steps, eq(steps.id, emails.stepId))
      .where(and(eq(emails.batchId, batchId), eq(emails.status, "sending")))
      .orderBy(emails.id);
    return { batchId, rows };
  });
}

async function sendBatch(batchId: string, rows: Claimed[]): Promise<"ok" | "stop"> {
  const origin = appUrl();
  const [doc] = await db.select({ doc: emailDocs, siteName: sites.name }).from(emailDocs).innerJoin(sites, eq(sites.id, emailDocs.siteId)).where(eq(emailDocs.id, rows[0].docId));
  const people = await db
    .select({ id: emails.id, email: contacts.email, data: contacts.data })
    .from(emails)
    .innerJoin(contacts, eq(contacts.id, emails.contactId))
    .where(inArray(emails.id, rows.map((r) => r.id)))
    .orderBy(emails.id);
  const html = doc.doc.mode === "html" ? doc.doc.html : renderDesign(doc.doc.design, origin);
  const fromName = doc.siteName.replace(/[<>"\\,;:@\r\n]/g, " ").trim();
  const payload = people.map((person) => {
    const data = { ...person.data, email: person.email };
    return {
      from: `${fromName} <${process.env.EMAIL_FROM}>`,
      to: [person.email],
      subject: mergeTags(doc.doc.subject, data, false) || doc.siteName,
      html: personalise(html, { id: person.id, origin, secret: appSecret(), data, preheader: doc.doc.preheader, siteName: doc.siteName }),
      headers: { "List-Unsubscribe": `<${origin}/api/unsubscribe/${person.id}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    };
  });

  let res: Response;
  try {
    res = await fetch(`${process.env.RESEND_API_URL ?? "https://api.resend.com"}/emails/batch`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "content-type": "application/json",
        "idempotency-key": batchId,
        "x-batch-validation": "permissive",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    return "stop"; // Unknown result: stays "sending" and is retried with the same key.
  }
  const ids = people.map((p) => p.id);
  if (res.ok) {
    const body = (await res.json().catch(() => ({}))) as { errors?: { index: number; message: string }[] };
    const bad = new Map((body.errors ?? []).map((e) => [ids[e.index], e.message]));
    const good = ids.filter((id) => !bad.has(id));
    if (good.length) await db.update(emails).set({ status: "sent", sentAt: new Date() }).where(inArray(emails.id, good));
    for (const [id, error] of bad) await db.update(emails).set({ status: "failed", error }).where(eq(emails.id, id));
    return "ok";
  }
  if (res.status >= 500) return "stop";
  const failure = (await res.json().catch(() => ({}))) as { name?: string; message?: string };
  const error = failure.message ?? `Error ${res.status}`;
  if (res.status === 409) {
    // Resend already accepted this batch in an earlier run, so sending again would duplicate it.
    if (failure.name !== "invalid_idempotent_request") return "stop";
    await db.update(emails).set({ status: "sent", sentAt: new Date() }).where(inArray(emails.id, ids));
    return "ok";
  }
  if ([401, 403, 429].includes(res.status)) {
    // Limits and account problems are temporary: put the emails back and try again later.
    await db.update(emails).set({ status: "queued", batchId: null, dueAt: new Date(Date.now() + 15 * 6e4), error }).where(inArray(emails.id, ids));
    return "stop";
  }
  await db.update(emails).set({ status: "failed", error }).where(inArray(emails.id, ids));
  return "ok";
}

/** One scheduler run. Called every minute. */
export async function tick() {
  if (!emailReady()) return { sending: "off" };
  const started = Date.now();
  await startCampaigns();
  // Follow-ups that waited for days (for example while sending was off) are no longer timely.
  await db.update(emails).set({ status: "cancelled" }).where(and(eq(emails.status, "queued"), isNotNull(emails.stepId), lt(emails.dueAt, sql`now() - interval '3 days'`)));
  let batches = 0;
  while (Date.now() - started < RUN_FOR) {
    const work = await claim();
    if (!work) break;
    if (work.rows.length) {
      if ((await sendBatch(work.batchId, work.rows)) === "stop") break;
      batches++;
    }
  }
  await db
    .update(campaigns)
    .set({ status: "sent" })
    .where(and(
      eq(campaigns.status, "sending"),
      notExists(db.select({ x: sql`1` }).from(emails).where(and(eq(emails.campaignId, campaigns.id), inArray(emails.status, ["queued", "sending"])))),
    ));
  return { batches };
}
