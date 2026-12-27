"use client";

import { Check, ExternalLink, Monitor, Redo2, Smartphone, Tablet, Undo2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SiteProvider, writePath, type SiteData } from "@/blocks/context";
import { BLOCKS, createBlock } from "@/blocks/meta";
import { Navbar } from "@/blocks/navbar";
import { fit, newSection, nextRow, place, uid } from "@/lib/grid";
import { themeVars } from "@/lib/theme";
import type { Block, NavConfig, PageContent, Props, Section, SiteTheme } from "@/lib/types";
import { Canvas, type CanvasEvents, type Drop, type Edge, type Selection } from "./canvas";
import { DesignPanel } from "./design";
import { Inspector } from "./inspector";
import { Palette } from "./palette";
import { usePage } from "./use-page";

type Drag =
  | { kind: "new"; type: string }
  | { kind: "move"; section: string; block: Block; grabX: number; grabY: number }
  | { kind: "resize"; section: string; block: Block; edge: Edge };

const DEVICES = [["Desktop", 1280, Monitor], ["Tablet", 820, Tablet], ["Phone", 390, Smartphone]] as const;
const typing = (target: EventTarget | null) => target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

/** Column and row under the pointer, measured from the section's real grid. */
function cellAt(grid: HTMLElement, clientX: number, clientY: number, scale: number) {
  const box = grid.getBoundingClientRect();
  const style = getComputedStyle(grid);
  const gapX = (parseFloat(style.columnGap) || 0) * scale;
  const gapY = (parseFloat(style.rowGap) || 0) * scale;
  const left = box.left + parseFloat(style.paddingLeft) * scale;
  const width = box.width - (parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)) * scale;
  const column = (width + gapX) / 12;
  const rows = style.gridTemplateRows.split(" ").map(parseFloat).filter(Number.isFinite).map((r) => r * scale);
  let y = 1;
  let top = box.top;
  for (;; y++) {
    const height = (rows[y - 1] ?? 40 * scale) + gapY;
    if (clientY < top + height || y > 500) break;
    top += height;
  }
  return { x: Math.floor((clientX - left) / column) + 1, xEdge: Math.round((clientX - left) / column) + 1, y };
}

export function Builder({ page, theme, nav, data, sitePages, previewUrl }: {
  page: { id: string; title: string; status: "draft" | "done"; content: PageContent; everDone: boolean };
  theme: SiteTheme; nav: NavConfig; data: SiteData; sitePages: { title: string; path: string }[]; previewUrl: string;
}) {
  const { content, set, status, saving, save, undo, redo, canUndo, canRedo } = usePage(page.id, page.content, page.status);
  const [selection, setSelection] = useState<Selection>(null);
  const [panel, setPanel] = useState<"add" | "edit" | "design">("add");
  const [width, setWidth] = useState(1280);
  const [liveTheme, setTheme] = useState(theme);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [drop, setDrop] = useState<Drop>(null);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef(content);
  contentRef.current = content;

  const update = useCallback((change: (sections: Section[]) => Section[]) => {
    // Kept current here as well, so two changes in one event build on each other.
    contentRef.current = { sections: change(contentRef.current.sections) };
    set(contentRef.current);
  }, [set]);
  const updateSection = useCallback((id: string, change: (s: Section) => Section) => update((all) => all.map((s) => (s.id === id ? change(s) : s))), [update]);
  const updateBlock = useCallback((section: string, id: string, change: (b: Block) => Block) => updateSection(section, (s) => ({ ...s, blocks: s.blocks.map((b) => (b.id === id ? change(b) : b)) })), [updateSection]);
  const select = useCallback((next: Selection) => {
    setSelection((old) => (old?.section === next?.section && old?.block === next?.block ? old : next));
    if (next) setPanel("edit");
  }, []);

  const addBetween = useCallback((index: number, block: Block) => {
    const section = newSection([{ ...block, x: Math.min(block.x, 13 - block.w), y: 1 }], BLOCKS[block.type].section);
    update((all) => all.toSpliced(index, 0, section));
    select({ section: section.id, block: block.id });
  }, [update, select]);

  const addToSection = useCallback((id: string, block: Block) => {
    updateSection(id, (s) => ({ ...s, ...(s.blocks.length ? {} : BLOCKS[block.type].section), blocks: place(s.blocks, block) }));
    select({ section: id, block: block.id });
  }, [updateSection, select]);

  const fresh = useCallback((type: string) => {
    const block = createBlock(type, uid());
    // A new contact form starts with the usual questions already chosen.
    return type === "lead-form" ? { ...block, props: { ...block.props, fieldIds: data.fields.filter((f) => ["name", "email", "message"].includes(f.key)).map((f) => f.id) } } : block;
  }, [data.fields]);

  const quickAdd = (type: string) => {
    const block = fresh(type);
    const all = content.sections;
    const index = all.findIndex((s) => s.id === selection?.section);
    if (index >= 0 && (BLOCKS[type].w < 12 || !all[index].blocks.length)) addToSection(all[index].id, { ...block, y: nextRow(all[index].blocks) });
    else addBetween(index < 0 ? all.length : index + 1, block);
  };

  /* Dragging. A press becomes a drag after 5 pixels, so clicks still work. */
  const begin = useCallback((e: React.PointerEvent, next: Drag) => {
    if (e.button !== 0) return;
    const from = { x: e.clientX, y: e.clientY };
    let active = false;
    let target: Drop = null;
    let last = from;
    let frame = 0;

    const locate = () => {
      const pageEl = scrollRef.current?.querySelector<HTMLElement>("[data-page]");
      const area = scrollRef.current?.getBoundingClientRect();
      if (!pageEl || !area) return;
      const scale = Number(pageEl.dataset.scale);
      const inside = last.x > area.left && last.x < area.right && last.y > area.top && last.y < area.bottom;
      if (next.kind === "resize") {
        const grid = pageEl.querySelector<HTMLElement>(`[data-section="${next.section}"] [data-grid]`);
        if (!grid) return;
        const cell = cellAt(grid, last.x, last.y, scale);
        const b = next.block;
        const size =
          next.edge === "e" ? { ...b, w: Math.max(1, Math.min(13, cell.xEdge) - b.x) }
          : next.edge === "w" ? (() => { const x = Math.max(1, Math.min(b.x + b.w - 1, cell.xEdge)); return { ...b, x, w: b.x + b.w - x }; })()
          : { ...b, h: Math.max(1, cell.y - b.y + 1) };
        target = { kind: "cell", section: next.section, ...pick(fit(size)) };
      } else if (!inside) target = null;
      else {
        const sections = [...pageEl.querySelectorAll<HTMLElement>("[data-section]")];
        const hit = sections.findIndex((el) => { const r = el.getBoundingClientRect(); return last.y >= r.top && last.y <= r.bottom; });
        const box = sections[hit]?.getBoundingClientRect();
        const near = box ? Math.min(18, box.height / 5) : 0;
        const grid = sections[hit]?.querySelector<HTMLElement>("[data-grid]");
        if (!box || !grid) target = { kind: "between", index: sections.filter((el) => el.getBoundingClientRect().bottom < last.y).length };
        else if (last.y < box.top + near) target = { kind: "between", index: hit };
        else if (last.y > box.bottom - near) target = { kind: "between", index: hit + 1 };
        // Edge-to-edge components get their own section, unless this one is empty.
        else if (next.kind === "new" && (BLOCKS[next.type].category === "Heroes" || BLOCKS[next.type].section?.container === "full") && grid.querySelector("[data-block]")) target = { kind: "between", index: last.y < box.top + box.height / 2 ? hit : hit + 1 };
        else if (getComputedStyle(grid).display !== "grid") target = { kind: "between", index: hit + 1 };
        else {
          const cell = cellAt(grid, last.x, last.y, scale);
          const size = next.kind === "new" ? BLOCKS[next.type] : next.block;
          const at = next.kind === "new" ? { x: cell.x - Math.floor(size.w / 2), y: cell.y } : { x: cell.x - next.grabX, y: cell.y - next.grabY };
          target = { kind: "cell", section: sections[hit].dataset.section!, ...pick(fit({ ...at, w: size.w, h: size.h })) };
        }
      }
      setDrop(target);
      setPointer(last);
    };
    const loop = () => {
      // Scroll when the pointer rests near the top or bottom edge.
      const el = scrollRef.current;
      if (el) {
        const r = el.getBoundingClientRect();
        const speed = last.y < r.top + 60 ? last.y - r.top - 60 : last.y > r.bottom - 60 ? last.y - r.bottom + 60 : 0;
        if (speed && last.x > r.left && last.x < r.right) { el.scrollTop += speed / 4; locate(); }
      }
      frame = requestAnimationFrame(loop);
    };
    const move = (ev: PointerEvent) => {
      last = { x: ev.clientX, y: ev.clientY };
      if (!active) {
        if (Math.hypot(last.x - from.x, last.y - from.y) < 5) return;
        active = true;
        (document.activeElement as HTMLElement | null)?.blur();
        getSelection()?.removeAllRanges();
        document.body.style.userSelect = "none";
        setDrag(next);
        frame = requestAnimationFrame(loop);
      }
      locate();
    };
    const stop = (commit: boolean) => {
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", cancel);
      removeEventListener("keydown", escape, true);
      cancelAnimationFrame(frame);
      document.body.style.userSelect = "";
      setDrag(null);
      setDrop(null);
      if (active && commit && target) finish(next, target);
    };
    const up = () => stop(true);
    const cancel = () => stop(false);
    const escape = (ev: KeyboardEvent) => ev.key === "Escape" && stop(false);
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", cancel);
    addEventListener("keydown", escape, true);

    function finish(d: Drag, to: NonNullable<Drop>) {
      if (d.kind === "new") {
        const block = fresh(d.type);
        if (to.kind === "between") addBetween(to.index, block);
        else addToSection(to.section, { ...block, ...pick(to) });
        return;
      }
      if (to.kind === "cell" && to.section === d.section) {
        updateSection(d.section, (s) => {
          const current = s.blocks.find((b) => b.id === d.block.id);
          return current ? { ...s, blocks: place(s.blocks, { ...current, ...pick(to) }) } : s;
        });
        return;
      }
      // Moving to another section, or out into a new one.
      update((all) => {
        const block = all.find((s) => s.id === d.section)?.blocks.find((b) => b.id === d.block.id);
        if (!block) return all;
        const without = all.map((s) => (s.id === d.section ? { ...s, blocks: s.blocks.filter((b) => b.id !== block.id) } : s));
        if (to.kind === "cell") return without.map((s) => (s.id === to.section ? { ...s, blocks: place(s.blocks, { ...block, ...pick(to) }) } : s));
        const source = all.find((s) => s.id === d.section)!;
        const { id: _id, blocks: _blocks, ...look } = source;
        const section = newSection([{ ...block, y: 1 }], look);
        return without.toSpliced(to.index, 0, section).filter((s) => s.id !== d.section || s.blocks.length);
      });
      setSelection(null);
    }
  }, [addBetween, addToSection, fresh, update, updateSection]);

  const on: CanvasEvents = useMemo(() => ({
    select,
    grabBlock: (e, section, block) => {
      if ((e.target as HTMLElement).closest(".cms-editable:focus")) return;
      const el = e.currentTarget as HTMLElement;
      const grid = el.closest<HTMLElement>("[data-grid]")!;
      const scale = Number(el.closest<HTMLElement>("[data-page]")!.dataset.scale);
      const cell = cellAt(grid, e.clientX, e.clientY, scale);
      begin(e, { kind: "move", section, block, grabX: cell.x - block.x, grabY: Math.max(0, cell.y - block.y) });
    },
    resize: (e, section, block, edge) => begin(e, { kind: "resize", section, block, edge }),
    setProp: (section, block, path, value) => updateBlock(section, block, (b) => ({ ...b, props: writePath(b.props, path, value) })),
    duplicateBlock: (section, id) => {
      const copyId = uid();
      updateSection(section, (s) => {
        const b = s.blocks.find((x) => x.id === id)!;
        const x = b.x + b.w * 2 <= 13 ? b.x + b.w : b.x;
        return { ...s, blocks: place(s.blocks, { ...structuredClone(b), id: copyId, x, y: x === b.x ? b.y + b.h : b.y }) };
      });
      select({ section, block: copyId });
    },
    removeBlock: (section, id) => { updateSection(section, (s) => ({ ...s, blocks: s.blocks.filter((b) => b.id !== id) })); setSelection({ section }); },
    moveSection: (id, step) => update((all) => {
      const i = all.findIndex((s) => s.id === id);
      return all.toSpliced(i, 1).toSpliced(i + step, 0, all[i]);
    }),
    duplicateSection: (id) => update((all) => {
      const i = all.findIndex((s) => s.id === id);
      const copy = structuredClone(all[i]);
      return all.toSpliced(i + 1, 0, { ...copy, id: uid(), blocks: copy.blocks.map((b) => ({ ...b, id: uid() })) });
    }),
    removeSection: (id) => { update((all) => all.filter((s) => s.id !== id)); setSelection(null); },
    addSection: (index) => { const s = newSection(); update((all) => all.toSpliced(index, 0, s)); select({ section: s.id }); },
  }), [begin, select, update, updateBlock, updateSection]);

  const section = content.sections.find((s) => s.id === selection?.section);
  const block = section?.blocks.find((b) => b.id === selection?.block);

  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (typing(e.target) || document.querySelector("dialog[open]")) return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
      if (mod && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); return; }
      if (!section || mod) return;
      if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); if (block) on.removeBlock(section.id, block.id); return; }
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      // Arrow keys inside tabs and carousels on the page belong to those components.
      if (!step || !block || (e.target as HTMLElement).closest?.("[role=tablist],[role=toolbar]")) return;
      e.preventDefault();
      const [dx, dy] = step;
      const next = e.shiftKey ? { ...block, w: block.w + dx, h: block.h + dy } : { ...block, x: block.x + dx, y: block.y + dy };
      updateSection(section.id, (s) => ({ ...s, blocks: place(s.blocks, next) }));
    };
    addEventListener("keydown", keys);
    return () => removeEventListener("keydown", keys);
  }, [section, block, on, redo, undo, updateSection]);

  const siteStyle = useMemo(() => themeVars(liveTheme), [liveTheme]);
  const saveText = { saved: "Draft saved", waiting: "Saving soon…", saving: "Saving…", error: "Not saved. Check your connection." }[saving];
  const change = (next: Block) => section && updateSection(section.id, (s) => ({ ...s, blocks: place(s.blocks, next) }));

  return (
    <SiteProvider value={data}>
      <div className="flex min-h-0 min-w-0 grow flex-col">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line bg-panel px-4">
          <h1 className="truncate text-base font-semibold">{page.title}</h1>
          {status === "draft" ? <span className="tag tag-draft" title={page.everDone ? "Visitors still see the last finished version" : "Visitors can't see this page yet"}>Draft</span> : <span className="tag"><Check className="size-3" />Done</span>}
          <span role="status" className={`text-[13px] max-xl:hidden ${saving === "error" ? "text-bad" : "text-soft"}`}>{status === "done" && saving === "saved" ? "" : saveText}</span>
          <div className="mx-auto flex">{DEVICES.map(([label, w, Glyph]) => <button key={label} type="button" className={`btn-icon ${w === width ? "bg-raised text-fg" : ""}`} aria-label={label} title={label} aria-pressed={w === width} onClick={() => setWidth(w)}><Glyph className="size-4" /></button>)}</div>
          <button type="button" className="btn-icon" aria-label="Undo" title="Undo" disabled={!canUndo} onClick={undo}><Undo2 className="size-4" /></button>
          <button type="button" className="btn-icon" aria-label="Redo" title="Redo" disabled={!canRedo} onClick={redo}><Redo2 className="size-4" /></button>
          <button type="button" className="btn" onClick={async () => { const tab = open("about:blank"); await save(false); if (tab) tab.location.href = previewUrl; }}><ExternalLink className="size-4" />Preview</button>
          <button type="button" className="btn" onClick={() => save(false)}>Save draft</button>
          <button type="button" className="btn btn-main" onClick={() => save(true)}>Save as done</button>
        </header>
        <div className="flex min-h-0 grow">
          <Canvas content={content} width={width} style={siteStyle} header={<Navbar nav={nav} />} selection={selection} drop={drop} dragId={drag && drag.kind !== "new" ? drag.block.id : null} arranging={Boolean(drag)} on={on} scrollRef={scrollRef} />
          <aside className="flex w-[18.5rem] shrink-0 flex-col border-l border-line bg-panel" aria-label="Tools">
            <div role="tablist" className="flex border-b border-line px-2">
              {([["add", "Components"], ["edit", "Edit"], ["design", "Design"]] as const).map(([key, label]) => <button key={key} type="button" role="tab" aria-selected={panel === key} onClick={() => setPanel(key)} className={`-mb-px border-b-2 px-3 py-3 font-medium ${panel === key ? "border-fg" : "border-transparent text-soft hover:text-fg"}`}>{label}</button>)}
            </div>
            <div className={panel === "add" ? "flex min-h-0 grow flex-col" : "hidden"} style={siteStyle}><Palette onGrab={(e, type) => begin(e, { kind: "new", type })} onAdd={quickAdd} /></div>
            {panel === "edit" && <Inspector section={section} block={block} data={data} sitePages={sitePages}
              onSection={(patch) => section && updateSection(section.id, (s) => ({ ...s, ...patch }))}
              onProps={(props: Props) => section && block && updateBlock(section.id, block.id, (b) => ({ ...b, props }))}
              onPlace={(patch) => block && change({ ...block, ...patch })} />}
            {panel === "design" && <DesignPanel siteId={data.siteId} theme={liveTheme} onChange={setTheme} />}
          </aside>
        </div>
      </div>
      {drag?.kind === "new" && <div aria-hidden className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rounded-md bg-[#1d6fe0] px-3 py-1.5 font-medium text-white shadow-xl" style={{ left: pointer.x, top: pointer.y }}>{BLOCKS[drag.type].name}</div>}
    </SiteProvider>
  );
}

const pick = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) => ({ x, y, w, h });
