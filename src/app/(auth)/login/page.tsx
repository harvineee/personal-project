import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { login } from "@/actions/auth";
import { Credentials } from "@/components/credentials";
import { ActionForm } from "@/components/ui";
import { db, platform } from "@/db";
import { currentOwner } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await currentOwner()) redirect("/app");
  const [settings] = await db.select().from(platform);
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Sign in</h1>
      <ActionForm action={login} submit="Sign in"><Credentials /></ActionForm>
      {settings?.signupsOpen && <p className="text-soft">New here? <Link href="/signup" className="font-medium text-fg underline">Create an account</Link></p>}
    </>
  );
}
