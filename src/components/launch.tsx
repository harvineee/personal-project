"use client";

import { useState, useTransition } from "react";
import { saveComingSoon, saveMode, saveSlug } from "@/actions/sites";
import { COMING_SOON_DESIGNS, ComingSoon } from "@/blocks/coming-soon";
import { SiteProvider, type SiteData } from "@/blocks/context";
import { themeVars } from "@/lib/theme";
import type { ComingSoon as Config, SiteTheme } from "@/lib/types";

export function LaunchPanel({ siteId, name, slug, isPrimary, mode, config, theme, data, origin }: { siteId: string; name: string; slug: string; isPrimary: boolean; mode: "live" | "development"; config: Config; theme: SiteTheme; data: SiteData; origin: string }) {
  const [live, setLive] = useState(mode === "live");
  const [draft, setDraft] = useState(config);
  const [busy, start] = useTransition();
  const [note, setNote] = useState("");
  const [address, setAddress] = useState({ value: slug, message: "" });
  const set = (patch: Partial<Config>) => { setDraft({ ...draft, ...patch }); setNote(""); };
  const change = (next: boolean) => { setLive(next); start(() => saveMode(siteId, next ? "live" : "development")); };
  return (
    <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
      <div className="flex flex-col gap-6">
        <fieldset className="card flex flex-col gap-3 p-5" disabled={busy}>
          <legend className="sr-only">Website mode</legend>
          {([[true, "Live", "Everyone sees your finished pages."], [false, "Development", "Everyone sees the Coming Soon page. You can still preview your work."]] as const).map(([value, title, text]) => (
            <label key={title} className={`flex cursor-pointer gap-3 rounded-lg border p-3 ${live === value ? "border-fg" : "border-line"}`}><input type="radio" name="mode" className="mt-1" checked={live === value} onChange={() => change(value)} /><span><span className="font-semibold">{title}</span><br /><span className="text-soft">{text}</span></span></label>
          ))}
        </fieldset>
        {!isPrimary && (
          <form className="card flex flex-col gap-3 p-5" action={async () => { const r = await saveSlug(siteId, address.value); setAddress({ value: r.slug ?? address.value, message: r.error ?? "Saved. Your public link has changed." }); }}>
            <label className="label">Public address<span className="font-normal break-all text-soft">{origin.replace(/^https?:\/\//, "")}/s/</span><input className="input" value={address.value} onChange={(e) => setAddress({ value: e.target.value, message: "" })} /></label>
            {address.message && <p role="status" className="text-soft">{address.message}</p>}
            <div><button className="btn">Save address</button></div>
          </form>
        )}
        <div className="card flex flex-col gap-4 p-5">
          <h2 className="text-base font-semibold">Coming Soon page</h2>
          <div className="grid grid-cols-2 gap-2">{COMING_SOON_DESIGNS.map(([key, label]) => <button key={key} type="button" aria-pressed={draft.design === key} className={`btn ${draft.design === key ? "btn-main" : ""}`} onClick={() => set({ design: key })}>{label}</button>)}</div>
          <label className="label">Title<input className="input" maxLength={160} value={draft.title} onChange={(e) => set({ title: e.target.value })} /></label>
          <label className="label">Message<textarea className="input" rows={3} maxLength={500} value={draft.message} onChange={(e) => set({ message: e.target.value })} /></label>
          <label className="label">Launch date (optional)<input type="date" className="input" value={draft.launchDate} onChange={(e) => set({ launchDate: e.target.value })} /></label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={draft.collectEmails} onChange={(e) => set({ collectEmails: e.target.checked })} />Let visitors leave their email</label>
          <div className="flex items-center gap-3"><button type="button" className="btn btn-main" disabled={busy} onClick={() => start(async () => { await saveComingSoon(siteId, draft); setNote("Saved."); })}>Save page</button><span role="status" className="text-soft">{note}</span></div>
        </div>
      </div>
      <div className="card h-fit overflow-hidden">
        <p className="border-b border-line px-4 py-2.5 text-soft">Preview</p>
        <div className="site" style={{ ...themeVars(theme), "--cs-h": "38rem" } as React.CSSProperties} inert><SiteProvider value={data}><ComingSoon config={draft} name={name} /></SiteProvider></div>
      </div>
    </div>
  );
}
