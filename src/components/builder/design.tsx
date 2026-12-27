"use client";

import { useRef, useState } from "react";
import { saveTheme } from "@/actions/sites";
import { FONTS, PALETTES } from "@/lib/theme";
import type { SiteTheme } from "@/lib/types";

/** Colours, fonts and corners for the whole website. Saves by itself. */
export function DesignPanel({ siteId, theme, onChange }: { siteId: string; theme: SiteTheme; onChange: (t: SiteTheme) => void }) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [note, setNote] = useState("Applies to every page straight away, also for visitors.");
  const set = (patch: Partial<SiteTheme>) => {
    const next = { ...theme, ...patch };
    if (!next.accent) delete next.accent;
    onChange(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => saveTheme(siteId, next).then(() => setNote("Saved for every page."), () => setNote("Not saved. Try again.")), 500);
  };
  return (
    <div className="flex min-h-0 grow flex-col gap-6 overflow-y-auto p-4">
      <p role="status" className="text-soft">{note}</p>
      <div className="flex flex-col gap-2"><h2 className="font-semibold">Colours</h2>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(PALETTES).map(([key, p]) => (
            <button key={key} type="button" aria-pressed={theme.palette === key} onClick={() => set({ palette: key, accent: undefined })} className={`flex flex-col gap-1.5 rounded-lg border p-2 text-left ${theme.palette === key ? "border-fg" : "border-line hover:border-soft"}`}>
              <span className="flex h-8 overflow-hidden rounded border border-line">{[p.bg, p.surface, p.accent, p.ink].map((c, i) => <i key={i} className="grow" style={{ background: c }} />)}</span>{p.name}
            </button>
          ))}
        </div>
        <label className="flex items-center justify-between pt-1">Own accent colour<input type="color" className="h-8 w-12" value={theme.accent ?? PALETTES[theme.palette]?.accent ?? "#000000"} onChange={(e) => set({ accent: e.target.value })} /></label>
      </div>
      <div className="flex flex-col gap-2"><h2 className="font-semibold">Fonts</h2>
        {Object.entries(FONTS).map(([key, f]) => (
          <button key={key} type="button" aria-pressed={theme.font === key} onClick={() => set({ font: key })} className={`rounded-lg border p-3 text-left ${theme.font === key ? "border-fg" : "border-line hover:border-soft"}`}>
            <span className="block text-2xl leading-tight" style={{ fontFamily: `var(${f.head})`, fontWeight: f.weight, letterSpacing: f.tracking }}>{f.name}</span><span className="text-soft" style={{ fontFamily: `var(${f.body})` }}>Easy to read at any size</span>
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-2"><h2 className="font-semibold">Corners</h2>
        <div className="grid grid-cols-3 gap-2">{([["sharp", "Sharp"], ["soft", "Soft"], ["round", "Round"]] as const).map(([key, label]) => <button key={key} type="button" aria-pressed={theme.radius === key} onClick={() => set({ radius: key })} className={`btn ${theme.radius === key ? "btn-main" : ""}`}>{label}</button>)}</div>
      </div>
    </div>
  );
}
