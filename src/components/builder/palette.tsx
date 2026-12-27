"use client";

import { MapPin, Minus, MoveVertical, Search } from "lucide-react";
import { memo, useMemo, useState } from "react";
import { BlockCtx, useSeen } from "@/blocks/context";
import { BLOCKS, CATEGORIES, type Category } from "@/blocks/meta";
import { RENDER } from "@/blocks/render";

const WIDTH = 252;
const PLAIN: Record<string, typeof Minus> = { divider: Minus, spacer: MoveVertical, map: MapPin };

/** The real component with its example content, drawn small. */
const Thumb = memo(function Thumb({ type }: { type: string }) {
  const [ref, seen] = useSeen<HTMLDivElement>("200px");
  const meta = BLOCKS[type];
  const Component = RENDER[type];
  const Plain = PLAIN[type];
  const natural = meta.w >= 10 ? 1100 : meta.w >= 6 ? 640 : 420;
  const scale = WIDTH / natural;
  const flush = meta.section?.container === "full";
  return (
    <div ref={ref} aria-hidden inert className={`site relative h-36 overflow-hidden rounded-t-lg ${meta.section?.tone ? `tone-${meta.section.tone}` : ""}`}>
      {Plain ? <Plain className="absolute inset-0 m-auto size-7 opacity-60" /> : seen && (
        <div className="@container absolute top-0 left-0 origin-top-left" style={{ width: natural, transform: `scale(${scale})`, padding: flush ? 0 : natural / 22 }}>
          <div className="@container"><BlockCtx.Provider value={{ props: meta.defaults }}><Component p={meta.defaults} /></BlockCtx.Provider></div>
        </div>
      )}
    </div>
  );
});

export function Palette({ onGrab, onAdd }: { onGrab: (e: React.PointerEvent, type: string) => void; onAdd: (type: string) => void }) {
  const [category, setCategory] = useState<Category>("Heroes");
  const [search, setSearch] = useState("");
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return Object.entries(BLOCKS).filter(([, m]) => (q ? `${m.name} ${m.hint} ${m.category}`.toLowerCase().includes(q) : m.category === category));
  }, [category, search]);
  return (
    <div className="flex min-h-0 grow flex-col">
      <div className="flex flex-col gap-3 border-b border-line p-4">
        <label className="relative"><Search className="absolute top-2.5 left-3 size-4 text-soft" aria-hidden /><input className="input pl-9" aria-label="Search components" placeholder={`Search ${Object.keys(BLOCKS).length} components`} value={search} onChange={(e) => setSearch(e.target.value)} /></label>
        {!search && <div className="flex flex-wrap gap-1">{CATEGORIES.map((c) => <button key={c} type="button" aria-pressed={c === category} onClick={() => setCategory(c)} className={`rounded-md px-2 py-1 text-[13px] font-medium ${c === category ? "bg-fg text-panel" : "text-soft hover:bg-raised hover:text-fg"}`}>{c}</button>)}</div>}
      </div>
      <ul className="flex min-h-0 grow flex-col gap-3 overflow-y-auto p-4">
        {shown.map(([type, meta]) => (
          <li key={type}>
            <button type="button" data-component={type} onPointerDown={(e) => onGrab(e, type)} onClick={(e) => e.detail === 0 && onAdd(type)} onDoubleClick={() => onAdd(type)}
              className="block w-full cursor-grab touch-none rounded-lg border border-line text-left transition-shadow select-none hover:border-pick hover:shadow-md active:cursor-grabbing">
              <Thumb type={type} />
              <span className="block border-t border-line px-3 py-2"><span className="block font-medium">{meta.name}</span><span className="block text-[13px] leading-snug text-soft">{meta.hint}</span></span>
            </button>
          </li>
        ))}
        {!shown.length && <li className="text-soft">Nothing matches “{search}”.</li>}
      </ul>
      <p className="border-t border-line px-4 py-3 text-[13px] text-soft">Drag a component onto the page, or double-click to add it.</p>
    </div>
  );
}
