"use client";

import { ArrowDown, ArrowUp, CornerDownRight, ExternalLink, Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { saveNav } from "@/actions/sites";
import { SiteProvider, type SiteData } from "@/blocks/context";
import { NAV_DESIGNS, Navbar } from "@/blocks/navbar";
import { uid } from "@/lib/grid";
import { themeVars } from "@/lib/theme";
import type { NavConfig, NavItem, SiteTheme } from "@/lib/types";
import { UploadButton } from "../ui";
import { LinkInput } from "./inspector";

type Row = { id: string; label: string; url: string };

export function MenuEditor({ siteId, initial, theme, data, sitePages, previewUrl }: { siteId: string; initial: NavConfig; theme: SiteTheme; data: SiteData; sitePages: { title: string; path: string }[]; previewUrl: string }) {
  const [nav, setNav] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const set = (patch: Partial<NavConfig>) => { setNav((n) => ({ ...n, ...patch })); setError(""); };
  const setItem = (i: number, patch: Partial<NavItem>) => set({ items: nav.items.map((x, n) => (n === i ? { ...x, ...patch } : x)) });
  const move = (i: number, j: number) => { const items = [...nav.items]; [items[i], items[j]] = [items[j], items[i]]; set({ items }); };
  const blank = (): Row => ({ id: uid(), label: "", url: "" });

  const save = () => {
    const rows: Row[] = nav.items.flatMap((i) => [i, ...i.children]);
    const missing = rows.find((r) => !r.label.trim() || !r.url.trim());
    if (missing) return setError(missing.label ? `Add a link for “${missing.label}”.` : "Every menu item needs a name and a link.");
    if (nav.ctaLabel && !nav.ctaUrl) return setError("Add a link for the button.");
    start(async () => { await saveNav(siteId, nav); setSaved(nav); });
  };
  const row = (r: Row, onChange: (patch: Partial<Row>) => void) => (
    <div className="flex min-w-0 grow flex-col gap-1.5"><input className="input" placeholder="Menu name" aria-label="Menu name" value={r.label} onChange={(e) => onChange({ label: e.target.value })} /><LinkInput value={r.url} onChange={(url) => onChange({ url })} sitePages={sitePages} /></div>
  );
  return (
    <div className="flex min-h-0 min-w-0 grow">
      <div className="flex w-[23rem] shrink-0 flex-col border-r border-line bg-panel">
        <div className="flex h-14 items-center justify-between border-b border-line px-4"><h1 className="text-base font-semibold">Navigation menu</h1><button type="button" className="btn btn-main" disabled={busy || nav === saved} onClick={save}>{nav === saved ? "Saved" : "Save menu"}</button></div>
        <div className="flex min-h-0 grow flex-col gap-6 overflow-y-auto p-4">
          {error && <p role="alert" className="text-bad">{error}</p>}
          <section className="flex flex-col gap-2"><h2 className="font-semibold">Design</h2>
            {NAV_DESIGNS.map(([key, name, hint]) => <button key={key} type="button" aria-pressed={nav.design === key} onClick={() => set({ design: key })} className={`rounded-lg border px-3 py-2 text-left ${nav.design === key ? "border-fg" : "border-line hover:border-soft"}`}><span className="font-medium">{name}</span> <span className="text-soft">{hint}</span></button>)}
            <label className="flex items-center gap-2 pt-1"><input type="checkbox" className="size-4" checked={nav.sticky} onChange={(e) => set({ sticky: e.target.checked })} />Stay visible while scrolling</label>
          </section>
          <section className="flex flex-col gap-2"><h2 className="font-semibold">Logo</h2>
            <input className="input" aria-label="Logo text" value={nav.logoText} maxLength={60} onChange={(e) => set({ logoText: e.target.value })} />
            <div className="flex gap-2"><UploadButton label={nav.logoUrl ? "Replace picture" : "Use a picture"} onDone={(f) => set({ logoUrl: f.url })} />{nav.logoUrl && <button type="button" className="btn btn-ghost" onClick={() => set({ logoUrl: "" })}>Remove</button>}</div>
          </section>
          <section className="flex flex-col gap-3"><h2 className="font-semibold">Menu items</h2>
            {nav.items.map((item, i) => (
              <div key={item.id} className="flex flex-col gap-2 rounded-lg border border-line p-3">
                {row(item, (patch) => setItem(i, patch))}
                {item.children.map((child, c) => (
                  <div key={child.id} className="flex items-start gap-2"><CornerDownRight className="mt-2.5 size-4 shrink-0 text-soft" aria-hidden />{row(child, (patch) => setItem(i, { children: item.children.map((x, n) => (n === c ? { ...x, ...patch } : x)) }))}<button type="button" className="btn-icon" aria-label="Remove sub-menu" onClick={() => setItem(i, { children: item.children.filter((_, n) => n !== c) })}><Trash2 className="size-4" /></button></div>
                ))}
                <div className="flex items-center">
                  <button type="button" className="btn btn-ghost mr-auto px-2" onClick={() => setItem(i, { children: [...item.children, blank()] })}><Plus className="size-4" />Sub-menu</button>
                  <button type="button" className="btn-icon" aria-label="Move up" disabled={i === 0} onClick={() => move(i, i - 1)}><ArrowUp className="size-4" /></button>
                  <button type="button" className="btn-icon" aria-label="Move down" disabled={i === nav.items.length - 1} onClick={() => move(i, i + 1)}><ArrowDown className="size-4" /></button>
                  <button type="button" className="btn-icon" aria-label="Remove menu item" onClick={() => set({ items: nav.items.filter((_, n) => n !== i) })}><Trash2 className="size-4" /></button>
                </div>
              </div>
            ))}
            <button type="button" className="btn" onClick={() => set({ items: [...nav.items, { ...blank(), children: [] }] })}><Plus className="size-4" />Add menu item</button>
          </section>
          <section className="flex flex-col gap-2"><h2 className="font-semibold">Button (optional)</h2>
            <input className="input" placeholder="Button text, such as Contact us" aria-label="Button text" value={nav.ctaLabel} onChange={(e) => set({ ctaLabel: e.target.value })} />
            <LinkInput value={nav.ctaUrl} onChange={(ctaUrl) => set({ ctaUrl })} sitePages={sitePages} />
          </section>
        </div>
      </div>
      <div className="flex min-w-0 grow flex-col gap-4 overflow-auto bg-bg p-6">
        <div className="flex items-center justify-between"><p className="text-soft">Preview. Hover over an item to see its sub-menu.</p><button type="button" className="btn" disabled={nav !== saved} title={nav !== saved ? "Save the menu first" : undefined} onClick={() => open(previewUrl)}><ExternalLink className="size-4" />Open in new tab</button></div>
        <div className="site @container min-h-[48rem] overflow-hidden rounded-xl border border-line" style={{ ...themeVars(theme), zoom: 0.7 }}>
          <SiteProvider value={data}><Navbar key={nav.design} nav={{ ...nav, sticky: false }} /></SiteProvider>
          <div aria-hidden className="flex flex-col gap-4 p-12"><i className="h-10 w-2/3 rounded bg-site-surface" /><i className="h-4 w-1/2 rounded bg-site-surface" /><i className="h-4 w-2/5 rounded bg-site-surface" /></div>
        </div>
      </div>
    </div>
  );
}
