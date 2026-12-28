import type { Metadata } from "next";
import { setup } from "@/actions/auth";
import { Credentials } from "@/components/credentials";
import { ActionForm } from "@/components/ui";

export const metadata: Metadata = { title: "Set up", robots: { index: false }, referrer: "no-referrer" };

export default async function SetupPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code = "" } = await searchParams;
  return (
    <>
      <div className="flex flex-col gap-2"><h1 className="text-3xl font-semibold tracking-tight">Create your login</h1><p className="text-soft">Make up a username and a new password now. You will use them every time you sign in.</p></div>
      <ActionForm action={setup} submit="Create my login"><input type="hidden" name="code" value={String(code)} /><Credentials fresh /></ActionForm>
    </>
  );
}
