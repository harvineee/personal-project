"use server";

import { count, eq, isNull } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, owners, platform } from "@/db";
import { checkPassword, endOtherSessions, endSession, hashPassword, requireOwner, safeEqual, startSession } from "@/lib/auth";
import { allow, clientKey } from "@/lib/rate-limit";

export type FormState = { error?: string; ok?: string } | undefined;

const username = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._-]{3,32}$/, "Use 3 to 32 letters, numbers, dots, dashes or underscores for the username.");
const password = z.string().min(10, "Use at least 10 characters for the password.").max(200);
const firstError = (error: z.ZodError) => error.issues[0].message;
const isDuplicate = (e: unknown): boolean =>
  typeof e === "object" && e !== null && (("code" in e && e.code === "23505") || ("cause" in e && isDuplicate(e.cause)));

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const name = String(form.get("username") ?? "").trim().toLowerCase().slice(0, 64);
  if (!(await allow(`login:${await clientKey()}`, 20, 900)) || !(await allow(`login:${name}`, 10, 900)))
    return { error: "Too many attempts. Wait 15 minutes and try again." };
  const [owner] = await db.select().from(owners).where(eq(owners.username, name));
  const valid = await checkPassword(String(form.get("password") ?? ""), owner?.passwordHash);
  if (!valid || !owner) return { error: "That username and password don't match." };
  await startSession(owner.id);
  redirect("/app");
}

export async function logout() {
  await endSession();
  redirect("/login");
}

/** The first owner account. Needs the one-time code from the SETUP_CODE setting. */
export async function setup(_: FormState, form: FormData): Promise<FormState> {
  if (!(await allow(`setup:${await clientKey()}`, 10, 900))) return { error: "Too many attempts. Wait 15 minutes and try again." };
  const code = process.env.SETUP_CODE;
  if (!code || !safeEqual(code, String(form.get("code") ?? ""))) return { error: "This setup link is not valid." };
  const parsed = z.object({ username, password }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const passwordHash = await hashPassword(parsed.data.password);
  // Only an account that has never had a password can be claimed, so the link works once.
  const [owner] = await db
    .update(owners)
    .set({ username: parsed.data.username, passwordHash })
    .where(isNull(owners.passwordHash))
    .returning({ id: owners.id });
  if (!owner) return { error: "The first account already exists. Sign in instead." };
  await startSession(owner.id);
  redirect("/app");
}

export async function signup(_: FormState, form: FormData): Promise<FormState> {
  const [settings] = await db.select().from(platform);
  if (!settings?.signupsOpen) return { error: "Sign-up is closed right now." };
  if (!(await allow(`signup:${await clientKey()}`, 5, 3600))) return { error: "Too many attempts. Try again in an hour." };
  const parsed = z.object({ username, password }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: firstError(parsed.error) };
  let id: string;
  try {
    [{ id }] = await db
      .insert(owners)
      .values({ username: parsed.data.username, passwordHash: await hashPassword(parsed.data.password) })
      .returning({ id: owners.id });
  } catch (e) {
    if (isDuplicate(e)) return { error: "That username is taken." };
    throw e;
  }
  await startSession(id);
  redirect("/app");
}

export async function saveUsername(_: FormState, form: FormData): Promise<FormState> {
  const owner = await requireOwner();
  const parsed = username.safeParse(form.get("username"));
  if (!parsed.success) return { error: firstError(parsed.error) };
  try {
    await db.update(owners).set({ username: parsed.data }).where(eq(owners.id, owner.id));
  } catch (e) {
    if (isDuplicate(e)) return { error: "That username is taken." };
    throw e;
  }
  return { ok: `Saved. Sign in as "${parsed.data}" next time.` };
}

export async function savePassword(_: FormState, form: FormData): Promise<FormState> {
  const owner = await requireOwner();
  if (!(await allow(`password:${owner.id}`, 10, 900))) return { error: "Too many attempts. Wait 15 minutes and try again." };
  const [row] = await db.select({ hash: owners.passwordHash }).from(owners).where(eq(owners.id, owner.id));
  if (!(await checkPassword(String(form.get("current") ?? ""), row.hash))) return { error: "Your current password is not correct." };
  const parsed = password.safeParse(form.get("password"));
  if (!parsed.success) return { error: firstError(parsed.error) };
  await db.update(owners).set({ passwordHash: await hashPassword(parsed.data) }).where(eq(owners.id, owner.id));
  await endOtherSessions(owner.id);
  return { ok: "Password changed. Other devices were signed out." };
}

export async function saveAppearance(value: "system" | "light" | "dark") {
  const owner = await requireOwner();
  await db.update(owners).set({ appearance: z.enum(["system", "light", "dark"]).parse(value) }).where(eq(owners.id, owner.id));
}

export async function saveSignups(open: boolean) {
  const owner = await requireOwner();
  if (!owner.isAdmin) return;
  const signupsOpen = z.boolean().parse(open);
  await db.insert(platform).values({ id: 1, signupsOpen }).onConflictDoUpdate({ target: platform.id, set: { signupsOpen } });
}

export async function ownerCount() {
  const owner = await requireOwner();
  if (!owner.isAdmin) return 0;
  const [row] = await db.select({ n: count() }).from(owners);
  return row.n;
}
