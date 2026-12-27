import type { Metadata } from "next";
import { setup } from "@/actions/auth";
import { Credentials } from "@/components/credentials";
import { ActionForm } from "@/components/ui";

export const metadata: Metadata = { title: "Set up", robots: { index: false }, referrer: "no-referrer" };

export default async function SetupPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code = "" } = await searchParams;
  return (
    <>
      <div className="flex flex-col gap-2"><h1 className="text-3xl font-semibold tracking-tight">Choose your login</h1><p className="text-soft">You will use this username and password to open the CMS.</p></div>
      <ActionForm action={setup} submit="Open my CMS"><input type="hidden" name="code" value={String(code)} /><Credentials fresh /></ActionForm>
    </>
  );
}
