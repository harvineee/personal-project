"use client";

import { ArrowLeft, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { addCampaign, countAudience, deleteCampaign, scheduleCampaign, unscheduleCampaign } from "@/actions/crm";
import type { Audience } from "@/db/schema";
import { TEMPLATES } from "@/lib/email-render";
import { Stat, StatRow } from "../stat";
import { Confirm, Modal, Submit } from "../ui";
import { EmailEditor, EmailPreview, useDoc, type Doc, type EditorData } from "./email-editor";

export function NewCampaign({ siteId }: { siteId: string }) {
  return (
    <Modal button={<><Plus className="size-4" />New campaign</>} title="New campaign" className="btn btn-main">
      <form action={addCampaign.bind(null, siteId)} className="flex flex-col gap-4">
        <label className="label">Name (only you see this)<input name="name" className="input" required maxLength={80} autoFocus placeholder="January newsletter" /></label>
        <fieldset className="flex flex-col gap-2"><legend className="pb-1.5 font-medium">Start from</legend>
          <div className="grid grid-cols-2 gap-2">{[...TEMPLATES.map((t) => [t.id, t.name]), ["html", "My own HTML"]].map(([id, name], i) => <label key={id} className="flex cursor-pointer items-center gap-2 rounded-lg border border-line px-3 py-2 has-checked:border-fg"><input type="radio" name="template" value={id} defaultChecked={i === 0} />{name}</label>)}</div>
        </fieldset>
        <div className="flex justify-end"><Submit>Create campaign</Submit></div>
      </form>
    </Modal>
  );
}

const rate = (n: number, all: number) => (all ? `${Math.round((n / all) * 1000) / 10}%` : "0%");
const localTime = (iso: string) => new Date(iso).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

type Campaign = { id: string; name: string; status: "draft" | "scheduled" | "sending" | "sent"; audience: Audience; scheduledAt: string | null };

export function CampaignScreen({ siteId, campaign, doc: initial, ready, paths, stages, stats, problems, ...data }: { siteId: string; campaign: Campaign; doc: Doc; ready: boolean; paths: string[]; stages: { id: string; name: string }[]; stats: { sent: number; opened: number; clicked: number }; problems: string[] } & EditorData) {
  const { doc, set, note, flush } = useDoc(initial);
  const [audience, setAudience] = useState<Audience>(campaign.audience);
  const [people, setPeople] = useState<number | null>(null);
  const [when, setWhen] = useState("");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const editable = campaign.status === "draft";
  useEffect(() => {
    let current = true;
    setPeople(null);
    void countAudience(siteId, audience).then((n) => current && setPeople(n));
    return () => { current = false; };
  }, [siteId, audience]);
  const send = (time: string | null) => start(async () => {
    setError("");
    if (!(await flush())) return setError("The email could not be saved. Try again.");
    setError((await scheduleCampaign(siteId, campaign.id, audience, time)).error ?? "");
  });
  const key = audience.kind === "source" || audience.kind === "stage" ? `${audience.kind}:${audience.value}` : audience.kind;
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Link href={`/app/crm/${siteId}/newsletter`} className="btn-icon" aria-label="Back to newsletter"><ArrowLeft className="size-4" /></Link>
        <h1 className="text-xl font-semibold tracking-tight">{campaign.name}</h1>
        <span className={`tag ${editable ? "tag-draft" : ""}`}>{{ draft: "Draft", scheduled: "Scheduled", sending: "Sending", sent: "Sent" }[campaign.status]}</span>
        <span role="status" className="text-soft">{editable ? note : ""}</span>
        {campaign.status !== "sending" && <span className="ml-auto"><Confirm title="Delete campaign" text="The email and its results will be removed." action={() => deleteCampaign(siteId, campaign.id)} /></span>}
      </div>
      {(campaign.status === "sent" || campaign.status === "sending") && <StatRow><Stat label="Sent" value={stats.sent} /><Stat label="Open rate" value={rate(stats.opened, stats.sent)} note={`${stats.opened} opened`} /><Stat label="CTA click rate" value={rate(stats.clicked, stats.sent)} note={`${stats.clicked} clicked`} /></StatRow>}
      {problems.map((p) => <p key={p} className="text-bad">{p}</p>)}
      {campaign.status === "scheduled" && <div className="card flex flex-wrap items-center gap-4 p-4"><p suppressHydrationWarning>Goes out on <strong suppressHydrationWarning>{localTime(campaign.scheduledAt!)}</strong> to {people ?? "…"} {people === 1 ? "person" : "people"}.</p><button type="button" className="btn ml-auto" disabled={busy} onClick={() => start(async () => setError((await unscheduleCampaign(siteId, campaign.id)).error ?? ""))}>Stop and edit</button></div>}
      {editable && (
        <div className="card flex flex-wrap items-end gap-4 p-4">
          <label className="label">Send to
            <select className="input min-w-56 font-normal" value={key} onChange={(e) => { const [kind, ...rest] = e.target.value.split(":"); setAudience({ kind: kind as Audience["kind"], ...(rest.length ? { value: rest.join(":") } : {}) }); }}>
              <option value="newsletter">Newsletter subscribers</option><option value="all">Everyone in your contacts</option>
              {paths.length > 0 && <optgroup label="People who came from a page">{paths.map((p) => <option key={p} value={`source:${p}`}>{p}</option>)}</optgroup>}
              <optgroup label="People in a pipeline stage">{stages.map((s) => <option key={s.id} value={`stage:${s.id}`}>{s.name}</option>)}</optgroup>
            </select>
          </label>
          <p className="pb-2 text-soft">{people === null ? "Counting…" : `${people.toLocaleString("en-US")} ${people === 1 ? "person" : "people"}`}</p>
          <label className="label ml-auto">Plan for later<input type="datetime-local" className="input font-normal" value={when} onChange={(e) => setWhen(e.target.value)} /></label>
          <button type="button" className="btn" disabled={busy || !when || !ready} onClick={() => send(new Date(when).toISOString())}>Schedule</button>
          <Modal button="Send now" title="Send this email now?" className="btn btn-main">
            {(close) => <><p className="text-soft">{people ?? 0} {people === 1 ? "person" : "people"} will get “{doc.subject || "no subject"}”. This can&apos;t be undone.</p><div className="flex justify-end gap-2"><button type="button" className="btn" onClick={close}>Cancel</button><button type="button" className="btn btn-main" disabled={!ready} onClick={() => { close(); send(null); }}>Send now</button></div></>}
          </Modal>
          {!ready && <p className="basis-full text-warn">Sending is off until an email service is connected. <Link href="/app/settings" className="underline">See the steps in Settings</Link>.</p>}
        </div>
      )}
      {error && <p role="alert" className="text-bad">{error}</p>}
      {editable ? <EmailEditor doc={doc} set={set} data={data} /> : <div className="flex flex-col gap-3"><p><span className="text-soft">Subject</span> <strong>{doc.subject}</strong></p><EmailPreview doc={doc} origin={data.origin} /></div>}
    </>
  );
}
