import type { Metadata } from "next";
import { ownerCount, savePassword, saveUsername } from "@/actions/auth";
import { Appearance, Signups } from "@/components/settings";
import { ActionForm } from "@/components/ui";
import { db, platform } from "@/db";
import { requireOwner } from "@/lib/auth";
import { emailReady } from "@/lib/env";

export const metadata: Metadata = { title: "Settings" };

function Panel({ title, text, children }: { title: string; text?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-5 border-t border-line py-7 md:grid-cols-[1fr_1.4fr]">
      <div><h2 className="text-base font-semibold">{title}</h2>{text && <p className="max-w-xs text-soft">{text}</p>}</div>
      <div className="max-w-md">{children}</div>
    </section>
  );
}

export default async function SettingsPage() {
  const owner = await requireOwner();
  const [settings] = await db.select().from(platform);
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      <div>
        <Panel title="Appearance" text="Only changes how the CMS looks to you."><Appearance value={owner.appearance} /></Panel>
        <Panel title="Username" text="The name you sign in with.">
          <ActionForm action={saveUsername} submit="Save username"><label className="label">Username<input name="username" className="input" defaultValue={owner.username} required autoCapitalize="none" /></label></ActionForm>
        </Panel>
        <Panel title="Password" text="Changing it signs out your other devices.">
          <ActionForm action={savePassword} submit="Change password">
            <label className="label">Current password<input name="current" type="password" className="input" required autoComplete="current-password" /></label>
            <label className="label">New password<input name="password" type="password" className="input" required minLength={10} autoComplete="new-password" /></label>
          </ActionForm>
        </Panel>
        {owner.isAdmin && (
          <>
            <Panel title="Email sending" text="Needed for newsletters and follow-up emails.">
              {emailReady() ? <p>Connected. Emails are sent from <strong>{process.env.EMAIL_FROM}</strong>.</p> : (
                <ol className="flex list-decimal flex-col gap-2 pl-5">
                  <li>Create an account at <a className="underline" href="https://resend.com" target="_blank" rel="noreferrer">resend.com</a> and verify your domain there.</li>
                  <li>Create an API key in Resend.</li>
                  <li>In Vercel, open this project, then Settings, then Environment Variables. Add <code>RESEND_API_KEY</code> with the key, and <code>EMAIL_FROM</code> with your sender address, such as hello@octobees.com.</li>
                  <li>Redeploy the project in Vercel. This page will then say Connected.</li>
                </ol>
              )}
            </Panel>
            <Panel title="New accounts" text={`Accounts so far: ${await ownerCount()}`}><Signups open={settings?.signupsOpen ?? false} /></Panel>
          </>
        )}
      </div>
    </>
  );
}
