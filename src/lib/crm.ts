import "server-only";
import { and, asc, eq, inArray, isNull, sql, type SQL } from "drizzle-orm";
import { contacts, db, emails, stages, steps, submissions, type Audience, type ContactSource, type Tx } from "@/db";

/** Starts the follow-up emails of a stage for one contact and stops those of the stage they left. */
export async function enterStage(tx: Tx, contactId: string, stageId: string) {
  const [contact] = await tx
    .update(contacts)
    .set({ stageId })
    .where(eq(contacts.id, contactId))
    .returning({ siteId: contacts.siteId, unsubscribedAt: contacts.unsubscribedAt });
  await tx
    .update(emails)
    .set({ status: "cancelled" })
    .where(and(eq(emails.contactId, contactId), eq(emails.status, "queued"), isNull(emails.campaignId)));
  if (!contact || contact.unsubscribedAt) return;
  const plan = await tx.select().from(steps).where(and(eq(steps.stageId, stageId), eq(steps.active, true)));
  if (plan.length)
    await tx.insert(emails).values(
      plan.map((step) => ({ siteId: contact.siteId, contactId, stepId: step.id, dueAt: new Date(Date.now() + step.delayHours * 36e5) })),
    );
}

/** Saves a form, newsletter or marketing kit submission as a contact. */
export async function capture(input: { siteId: string; email: string; data: Record<string, string>; source: ContactSource; path: string }) {
  const newsletter = input.source !== "form";
  await db.transaction(async (tx) => {
    const [contact] = await tx
      .insert(contacts)
      .values({ ...input, sourcePath: input.path, newsletter })
      .onConflictDoUpdate({
        target: [contacts.siteId, contacts.email],
        set: {
          data: sql`${contacts.data} || excluded.data`,
          newsletter: sql`${contacts.newsletter} or excluded.newsletter`,
          // Asking for the newsletter again undoes an earlier unsubscribe. A contact form does not.
          unsubscribedAt: newsletter ? null : sql`${contacts.unsubscribedAt}`,
        },
      })
      .returning({ id: contacts.id, stageId: contacts.stageId });
    await tx.insert(submissions).values({ contactId: contact.id, source: input.source, path: input.path, data: input.data });
    if (!contact.stageId) {
      const [first] = await tx.select().from(stages).where(eq(stages.siteId, input.siteId)).orderBy(asc(stages.position)).limit(1);
      if (first) await enterStage(tx, contact.id, first.id);
    }
  });
}

/** Who a campaign goes to. People who unsubscribed are never included. */
export function audienceWhere(siteId: string, audience: Audience): SQL {
  const rules: (SQL | undefined)[] = [eq(contacts.siteId, siteId), isNull(contacts.unsubscribedAt)];
  if (audience.kind === "newsletter") rules.push(eq(contacts.newsletter, true));
  if (audience.kind === "source") rules.push(eq(contacts.sourcePath, audience.value ?? ""));
  if (audience.kind === "stage") rules.push(audience.value ? eq(contacts.stageId, audience.value) : sql`false`);
  return and(...rules)!;
}

export async function unsubscribe(emailId: string) {
  const [row] = await db.select({ contactId: emails.contactId }).from(emails).where(eq(emails.id, emailId));
  if (!row) return false;
  await db.transaction(async (tx) => {
    await tx.update(contacts).set({ unsubscribedAt: new Date(), newsletter: false }).where(and(eq(contacts.id, row.contactId), isNull(contacts.unsubscribedAt)));
    await tx.update(emails).set({ status: "cancelled" }).where(and(eq(emails.contactId, row.contactId), inArray(emails.status, ["queued"])));
  });
  return true;
}
