import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signup } from "@/actions/auth";
import { Credentials } from "@/components/credentials";
import { ActionForm } from "@/components/ui";
import { db, platform } from "@/db";

export const metadata: Metadata = { title: "Create an account" };
export const dynamic = "force-dynamic";

export default async function SignupPage() {
  const [settings] = await db.select().from(platform);
  if (!settings?.signupsOpen) redirect("/login");
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Create an account</h1>
      <ActionForm action={signup} submit="Create account"><Credentials fresh /></ActionForm>
    </>
  );
}
