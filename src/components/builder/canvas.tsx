"use client";

import { ArrowDown, ArrowUp, Copy, GripVertical, Plus, Trash2 } from "lucide-react";
import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BlockCtx } from "@/blocks/context";
import { BLOCKS } from "@/blocks/meta";
import { cellStyle, gridClass, sectionClass } from "@/blocks/page-view";
import { RENDER } from "@/blocks/render";
import { readingOrder } from "@/lib/grid";
import type { Block, PageContent, Section } from "@/lib/types";

export type Selection = { section: string; block?: string } | null;
export type Drop = { kind: "between"; index: number } | { kind: "cell"; section: string; x: number; y: number; w: number; h: number } | null;
export type Edge = "e" | "w" | "s";
export type CanvasEvents = {
  select: (s: Selection) => void;
  grabBlock: (e: React.PointerEvent, section: string, block: Block) => void;
  resize: (e: React.PointerEvent, section: string, block: Block, edge: Edge) => void;
  setProp: (section: string, block: string, path: string, value: unknown) => void;
  duplicateBlock: (section: string, block: string) => void;
  removeBlock: (section: string, block: string) => void;
  moveSection: (section: string, step: -1 | 1) => void;
  duplicateSection: (section: string) => void;
  removeSection: (section: string) => void;
  addSection: (index: number) => void;
};

const tool = "grid size-7 place-items-center rounded text-white hover:bg-white/20";

const EditableBlock = memo(function EditableBlock({ sectionId, block, selected, dragging, canArrange, on }: { sectionId: string; block: Block; selected: boolean; dragging: boolean; canArrange: boolean; on: CanvasEvents }) {
  const Component = RENDER[block.type];
  const value = useMemo(() => ({ props: block.props, setProp: (path: string, next: unknown) => on.setProp(sectionId, block.id, path, next) }), [block.props, block.id, sectionId, on]);
  if (!Component) return null;
  return (
    <div className={`cms-cell group/block relative ${dragging ? "opacity-35" : ""}`} style={{ ...cellStyle(block), containerType: "normal" }} data-block={block.id}
      onPointerDown={(e) => { e.stopPropagation(); on.select({ section: sectionId, block: block.id }); if (canArrange) on.grabBlock(e, sectionId, block); }}>
      <div className="@container h-full"><BlockCtx.Provider value={value}><Component p={block.props} /></BlockCtx.Provider></div>
      <div className={`pointer-events-none absolute -inset-1 z-30 rounded border-[length:calc(2px*var(--inv))] ${selected ? "border-[#1d6fe0]" : "border-transparent group-hover/block:border-[#1d6fe0]/45"}`} />
      {selected && (
        <>
          <div className="absolute -top-1 left-0 z-40 flex h-7 origin-bottom-left -translate-y-full items-center rounded-md bg-[#1d6fe0] pr-0.5 font-sans text-xs font-medium text-white shadow-lg" style={{ transform: "translateY(-100%) scale(var(--inv))" }} data-chrome>
            <span className={`flex items-center gap-1 pr-2 pl-1 whitespace-nowrap ${canArrange ? "cursor-grab" : ""}`} data-handle><GripVertical className="size-4" aria-hidden />{BLOCKS[block.type].name}</span>
            <button type="button" className={tool} aria-label="Duplicate component" title="Duplicate" onPointerDown={(e) => e.stopPropagation()} onClick={() => on.duplicateBlock(sectionId, block.id)}><Copy className="size-3.5" /></button>
            <button type="button" className={tool} aria-label="Remove component" title="Remove" onPointerDown={(e) => e.stopPropagation()} onClick={() => on.removeBlock(sectionId, block.id)}><Trash2 className="size-3.5" /></button>
          </div>
          {canArrange && (["w", "e", "s"] as const).map((edge) => (
            <span key={edge} data-edge={edge} title={edge === "s" ? "Drag to change height" : "Drag to change width"} onPointerDown={(e) => { e.stopPropagation(); on.resize(e, sectionId, block, edge); }}
              className={`absolute z-40 grid touch-none place-items-center ${edge === "s" ? "-bottom-3 left-1/2 h-5 w-12 -translate-x-1/2 cursor-ns-resize" : `top-1/2 h-12 w-5 -translate-y-1/2 cursor-ew-resize ${edge === "e" ? "-right-3.5" : "-left-3.5"}`}`} style={{ scale: "var(--inv)" }}>
              <i className={`rounded-full border-2 border-white bg-[#1d6fe0] shadow ${edge === "s" ? "h-2.5 w-9" : "h-9 w-2.5"}`} />
            </span>
          ))}
        </>
      )}
    </div>
  );
});

function EditableSection({ section, index, count, selection, drop, dragId, arranging, canArrange, on }: { section: Section; index: number; count: number; selection: Selection; drop: Drop; dragId: string | null; arranging: boolean; canArrange: boolean; on: CanvasEvents }) {
  const mine = selection?.section === section.id;
  const alone = mine && !selection?.block;
  const ghost = drop?.kind === "cell" && drop.section === section.id ? drop : null;
  return (
    <section data-section={section.id} className={`${sectionClass(section)} group/section relative`} style={{ overflowX: "visible" }} onPointerDown={() => on.select({ section: section.id })}>
      <div className={`pointer-events-none absolute inset-0 z-20 border-[length:calc(2px*var(--inv))] ${alone ? "border-[#1d6fe0]" : ghost ? "border-dashed border-[#1d6fe0]" : "border-transparent group-hover/section:border-[#1d6fe0]/25"}`} />
      {(alone || !arranging) && (
        <div className={`absolute top-0 right-0 z-40 flex origin-top-right items-center rounded-bl-md bg-[#1d6fe0] font-sans text-xs font-medium text-white ${alone ? "" : "opacity-0 group-hover/section:opacity-100 focus-within:opacity-100"}`} style={{ transform: "scale(var(--inv))" }} data-chrome onPointerDown={(e) => e.stopPropagation()}>
          <button type="button" className="px-2 py-1.5" onClick={() => on.select({ section: section.id })}>Section {index + 1}</button>
          <button type="button" className={tool} disabled={index === 0} aria-label="Move section up" title="Move up" onClick={() => on.moveSection(section.id, -1)}><ArrowUp className="size-3.5" /></button>
          <button type="button" className={tool} disabled={index === count - 1} aria-label="Move section down" title="Move down" onClick={() => on.moveSection(section.id, 1)}><ArrowDown className="size-3.5" /></button>
          <button type="button" className={tool} aria-label="Duplicate section" title="Duplicate" onClick={() => on.duplicateSection(section.id)}><Copy className="size-3.5" /></button>
          <button type="button" className={tool} aria-label="Add section below" title="Add empty section below" onClick={() => on.addSection(index + 1)}><Plus className="size-4" /></button>
          <button type="button" className={tool} aria-label="Remove section" title="Remove" onClick={() => on.removeSection(section.id)}><Trash2 className="size-3.5" /></button>
        </div>
      )}
      <div className={`${gridClass(section)} relative`} data-grid>
        {canArrange && (arranging ? ghost || (dragId && section.blocks.some((b) => b.id === dragId)) : false) && (
          <div aria-hidden className="pointer-events-none absolute inset-0 z-10 grid grid-cols-12 px-[inherit]" style={{ columnGap: "var(--gap)", paddingInline: "inherit" }}>{Array.from({ length: 12 }, (_, i) => <i key={i} className="bg-[#1d6fe0]/10" />)}</div>
        )}
        {readingOrder(section.blocks).map((block) => <EditableBlock key={block.id} sectionId={section.id} block={block} selected={selection?.block === block.id} dragging={dragId === block.id} canArrange={canArrange} on={on} />)}
        {!section.blocks.length && !ghost && <div className="grid min-h-40 place-items-center rounded-lg border-2 border-dashed border-site-line text-site-soft @container" style={{ gridColumn: "1 / -1" }}>Empty section. Drop components here.</div>}
        {ghost && <div aria-hidden data-ghost className="pointer-events-none z-40 min-h-10 rounded border-[length:calc(2px*var(--inv))] border-[#1d6fe0] bg-[#1d6fe0]/20" style={{ gridColumn: `${ghost.x} / span ${ghost.w}`, gridRow: `${ghost.y} / span ${ghost.h}` }} />}
      </div>
    </section>
  );
}

const DropLine = () => <div aria-hidden className="relative z-50 h-0"><div className="absolute inset-x-0 -top-[calc(2px*var(--inv))] h-[calc(4px*var(--inv))] bg-[#1d6fe0]" /></div>;

/** What an empty page looks like: a wireframe waiting for components. */
function Skeleton({ active }: { active: boolean }) {
  const box = `grid place-items-center rounded-xl border-2 border-dashed transition-colors ${active ? "border-[#1d6fe0] bg-[#1d6fe0]/10" : "border-site-line"}`;
  return (
    <div className="mx-auto flex max-w-[78rem] flex-col gap-6 p-10">
      <div className={`${box} min-h-96 text-center`}><div><p className="text-3xl font-semibold">Drop your first component here</p><p className="pt-2 text-lg text-site-soft">Start with a hero, then add cards, a carousel or a form below it.</p></div></div>
      <div className="grid grid-cols-3 gap-6">{[1, 2, 3].map((i) => <div key={i} className={`${box} h-56`}><div className="flex w-2/3 flex-col gap-3" aria-hidden><i className="h-3 rounded bg-site-line" /><i className="h-3 w-3/4 rounded bg-site-line" /><i className="h-3 w-1/2 rounded bg-site-line" /></div></div>)}</div>
      <div className={`${box} h-44`} />
    </div>
  );
}

/**
 * Draws the page at its real width and scales it to fit, so the desktop layout can be
 * arranged on a small laptop too.
 */
export function Canvas({ content, width, style, header, selection, drop, dragId, arranging, on, scrollRef }: { content: PageContent; width: number; style: React.CSSProperties; header: ReactNode; selection: Selection; drop: Drop; dragId: string | null; arranging: boolean; on: CanvasEvents; scrollRef: React.RefObject<HTMLDivElement | null> }) {
  const inner = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, height: 0 });
  useEffect(() => {
    const outer = scrollRef.current!;
    const page = inner.current!;
    const measure = () => {
      const scale = Math.min(1, (outer.clientWidth - 48) / width);
      setFit({ scale, height: page.offsetHeight * scale });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(outer);
    ro.observe(page);
    measure();
    return () => ro.disconnect();
  }, [width, scrollRef]);
  const canArrange = width > 704;
  return (
    <div ref={scrollRef} className="canvas min-h-0 min-w-0 grow overflow-auto bg-bg p-6 pb-40" onPointerDown={() => on.select(null)}>
      <div className="mx-auto shadow-xl" style={{ width: width * fit.scale, height: fit.height }}>
        <div ref={inner} data-page data-scale={fit.scale} className="site min-h-[40rem] origin-top-left" style={{ ...style, width, transform: `scale(${fit.scale})`, "--inv": 1 / fit.scale } as React.CSSProperties}>
          <div inert>{header}</div>
          {!content.sections.length && <Skeleton active={Boolean(drop)} />}
          {content.sections.map((section, i) => (
            <div key={section.id}>
              {drop?.kind === "between" && drop.index === i && <DropLine />}
              <EditableSection section={section} index={i} count={content.sections.length} selection={selection} drop={drop} dragId={dragId} arranging={arranging} canArrange={canArrange} on={on} />
            </div>
          ))}
          {content.sections.length > 0 && drop?.kind === "between" && drop.index === content.sections.length && <DropLine />}
          {content.sections.length > 0 && <div className="grid h-40 place-items-center text-site-soft" data-chrome><button type="button" className="rounded-lg border-2 border-dashed border-site-line px-6 py-3 hover:text-site-fg" onPointerDown={(e) => e.stopPropagation()} onClick={() => on.addSection(content.sections.length)}>Add an empty section</button></div>}
        </div>
      </div>
    </div>
  );
}

