"use client";

import { ArrowDown, ArrowUp, Copy, FileCode2, GripVertical, LayoutTemplate, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { saveDoc } from "@/actions/crm";
import { EMAIL_BLOCKS, TEMPLATES, mergeTags, renderDesign, renderEmailBlock } from "@/lib/email-render";
import { uid } from "@/lib/grid";
import type { EmailBlock, EmailDesign } from "@/lib/types";
import { Modal, UploadButton } from "../ui";

export type Doc = { id: string; subject: string; preheader: string; mode: "builder" | "html"; design: EmailDesign; html: string };
export type EditorData = { origin: string; kit: { id: string; name: string }[]; tags: { key: string; label: string }[] };

/** Keeps an email in sync with the server. `flush` saves right away. */
export function useDoc(initial: Doc) {
  const [doc, setDoc] = useState(initial);
  const [note, setNote] = useState("");
  const saved = useRef(initial);
  const latest = useRef(doc);
  latest.current = doc;
  const queue = useRef<Promise<boolean>>(Promise.resolve(true));
  const flush = useRef(() => {
    const value = latest.current;
    if (value === saved.current) return queue.current;
    queue.current = queue.current.then(async () => {
      setNote("Saving…");
      try {
        const { id, ...rest } = value;
        const result = await saveDoc(id, rest);
        if (result.error) { setNote(result.error); return false; }
        saved.current = value;
        setNote("Saved");
        return true;
      } catch {
        setNote("Not saved. Check your connection.");
        return false;
      }
    });
    return queue.current;
  }).current;
  useEffect(() => {
    if (doc === saved.current) return;
    const timer = setTimeout(flush, 1000);
    return () => clearTimeout(timer);
  }, [doc, flush]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (latest.current !== saved.current) e.preventDefault(); };
    addEventListener("beforeunload", warn);
    return () => { removeEventListener("beforeunload", warn); void flush(); };
  }, [flush]);
  return { doc, set: (patch: Partial<Doc>) => setDoc((d) => ({ ...d, ...patch })), note, flush };
}

/** Email HTML in a locked-down frame: scripts never run and it can't touch the CMS. */
export function EmailPreview({ doc, origin, className = "h-[36rem]" }: { doc: Doc; origin: string; className?: string }) {
  const html = useMemo(() => mergeTags((doc.mode === "html" ? doc.html : renderDesign(doc.design, origin)).replace(/\{\{\s*unsubscribe_url\s*\}\}/g, "#"), { name: "Dewi", email: "dewi@example.com" }, true), [doc, origin]);
  return <iframe title="Email preview" sandbox="" srcDoc={html} className={`w-full rounded-lg border border-line bg-white ${className}`} />;
}

function BlockSettings({ block, onChange, data }: { block: EmailBlock; onChange: (props: EmailBlock["props"]) => void; data: EditorData }) {
  const meta = EMAIL_BLOCKS[block.type];
  const area = useRef<HTMLTextAreaElement>(null);
  const set = (key: string, value: string) => onChange({ ...block.props, [key]: value });
  return (
    <div className="flex flex-col gap-4">
      <h3 className="font-semibold">{meta.name}</h3>
      {!meta.fields.length && <p className="text-soft">Nothing to change here.</p>}
      {meta.fields.map((f) => {
        const value = String(block.props[f.key] ?? "");
        const Tag = f.kind === "image" ? "div" : "label";
        return (
          <Tag key={f.key} className="label">{f.label}
            {(f.kind === "text" || f.kind === "url") && <input className="input font-normal" value={value} placeholder={f.kind === "url" ? "https:// or /insights" : undefined} onChange={(e) => set(f.key, e.target.value)} />}
            {f.kind === "textarea" && <textarea ref={f.key === "text" ? area : undefined} className="input font-normal" rows={6} value={value} onChange={(e) => set(f.key, e.target.value)} />}
            {f.kind === "select" && <select className="input font-normal" value={value} onChange={(e) => set(f.key, e.target.value)}>{f.options!.map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select>}
            {f.kind === "image" && <span className="flex gap-2"><UploadButton label={value ? "Replace" : "Upload"} onDone={(file) => set(f.key, file.url)} />{value && <button type="button" className="btn btn-ghost" onClick={() => set(f.key, "")}>Remove</button>}</span>}
            {f.kind === "kit" && <><select className="input font-normal" value={value} onChange={(e) => set(f.key, e.target.value)}><option value="">Choose an item</option>{data.kit.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}</select>{!data.kit.length && <span className="font-normal text-soft">Your marketing kit is still empty.</span>}</>}
          </Tag>
        );
      })}
      {block.type === "text" && (
        <div className="flex flex-col gap-1.5"><span className="font-medium">Insert contact detail</span><div className="flex flex-wrap gap-1">{data.tags.map((t) => <button key={t.key} type="button" className="tag hover:text-fg" onClick={() => { const el = area.current; const text = String(block.props.text ?? ""); const at = el?.selectionStart ?? text.length; set("text", `${text.slice(0, at)}{{${t.key}}}${text.slice(at)}`); }}>{t.label}</button>)}</div></div>
      )}
    </div>
  );
}

export function EmailEditor({ doc, set, data }: { doc: Doc; set: (patch: Partial<Doc>) => void; data: EditorData }) {
  const { design } = doc;
  const [selected, setSelected] = useState<string | null>(null);
  const [drop, setDrop] = useState<number | null>(null);
  const [ghost, setGhost] = useState<{ label: string; x: number; y: number } | null>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const latest = useRef(design);
  latest.current = design;
  const setBlocks = (blocks: EmailBlock[]) => set({ design: { ...latest.current, blocks } });
  const block = design.blocks.find((b) => b.id === selected);
  const add = (type: string, index: number) => {
    const fresh = { id: uid(), type, props: { ...EMAIL_BLOCKS[type].defaults } };
    setBlocks(latest.current.blocks.toSpliced(index, 0, fresh));
    setSelected(fresh.id);
  };
  const move = (from: number, to: number) => { const blocks = [...design.blocks]; const [b] = blocks.splice(from, 1); blocks.splice(to, 0, b); setBlocks(blocks); };

  /** One pointer gesture for new blocks (`type`) and existing ones (`id`). */
  const grab = (e: React.PointerEvent, item: { type?: string; id?: string; label: string }) => {
    if (e.button !== 0) return;
    const from = { x: e.clientX, y: e.clientY };
    let active = false;
    let index: number | null = null;
    const onMove = (ev: PointerEvent) => {
      if (!active && Math.hypot(ev.clientX - from.x, ev.clientY - from.y) < 5) return;
      if (!active) { active = true; document.body.style.userSelect = "none"; }
      setGhost({ label: item.label, x: ev.clientX, y: ev.clientY });
      const box = canvas.current!.getBoundingClientRect();
      const inside = ev.clientX > box.left && ev.clientX < box.right && ev.clientY > box.top - 20 && ev.clientY < box.bottom + 40;
      const rows = [...canvas.current!.querySelectorAll<HTMLElement>("[data-email-block]")];
      index = inside ? rows.filter((r) => { const b = r.getBoundingClientRect(); return ev.clientY > b.top + b.height / 2; }).length : null;
      setDrop(index);
    };
    const end = (commit: boolean) => {
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", cancel);
      document.body.style.userSelect = "";
      setGhost(null);
      setDrop(null);
      if (!commit || !active || index === null) return;
      if (item.type) return add(item.type, index);
      const at = latest.current.blocks.findIndex((b) => b.id === item.id);
      if (at >= 0) { const blocks = [...latest.current.blocks]; const [b] = blocks.splice(at, 1); blocks.splice(index > at ? index - 1 : index, 0, b); setBlocks(blocks); }
    };
    const up = () => end(true);
    const cancel = () => end(false);
    addEventListener("pointermove", onMove);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", cancel);
  };

  const line = <div aria-hidden className="relative z-20 h-0"><div className="absolute inset-x-0 -top-0.5 h-1 bg-pick" /></div>;
  return (
    <div className="flex flex-col gap-4">
      <div className="card grid gap-4 p-4 md:grid-cols-2">
        <label className="label">Subject<input className="input font-normal" value={doc.subject} maxLength={200} placeholder="What people see in their inbox" onChange={(e) => set({ subject: e.target.value })} /></label>
        <label className="label">Preview text<input className="input font-normal" value={doc.preheader} maxLength={200} placeholder="The grey line after the subject" onChange={(e) => set({ preheader: e.target.value })} /></label>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={`btn ${doc.mode === "builder" ? "btn-main" : ""}`} aria-pressed={doc.mode === "builder"} onClick={() => set({ mode: "builder" })}><LayoutTemplate className="size-4" />Drag and drop</button>
        <button type="button" className={`btn ${doc.mode === "html" ? "btn-main" : ""}`} aria-pressed={doc.mode === "html"} onClick={() => set({ mode: "html" })}><FileCode2 className="size-4" />Import HTML</button>
        {doc.mode === "builder" && (
          <Modal button="Start from a design" title="Start from a design" className="btn ml-auto">
            {(close) => <><p className="text-soft">This replaces the blocks you have now.</p><div className="grid grid-cols-2 gap-2">{TEMPLATES.map((t) => <button key={t.id} type="button" className="btn" onClick={() => { set({ design: { ...t.design, blocks: t.design.blocks.map((b) => ({ ...b, id: uid(), props: { ...b.props } })) } }); setSelected(null); close(); }}>{t.name}</button>)}</div></>}
          </Modal>
        )}
      </div>
      {doc.mode === "html" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="flex flex-col gap-3">
            <label className="btn w-fit cursor-pointer focus-within:outline-2 focus-within:outline-pick">Choose an .html file<input type="file" accept=".html,.htm,text/html" className="sr-only" onChange={async (e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file && file.size < 400_000) set({ html: await file.text() }); }} /></label>
            <textarea aria-label="Email HTML" className="input h-[33rem] font-mono text-[13px]" spellCheck={false} placeholder="Or paste your HTML here" value={doc.html} maxLength={400_000} onChange={(e) => set({ html: e.target.value })} />
            <p className="text-soft">Use {"{{name|there}}"} for contact details. We add an unsubscribe link at the bottom unless your HTML has {"{{unsubscribe_url}}"}. Pictures need full https addresses.</p>
          </div>
          <EmailPreview doc={doc} origin={data.origin} />
        </div>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[1fr_18rem]">
          <div className="rounded-xl border border-line p-6" style={{ background: design.background }} onClick={() => setSelected(null)}>
            <div ref={canvas} className="mx-auto min-h-80 max-w-[600px] rounded-xl bg-white" style={{ colorScheme: "light" }}>
              {!design.blocks.length && <div className={`grid min-h-80 place-items-center rounded-xl border-2 border-dashed p-6 text-center text-[#5d6470] ${drop !== null ? "border-pick" : "border-[#dfe2e7]"}`}>Drag blocks here to build your email.</div>}
              {design.blocks.map((b, i) => (
                <div key={b.id}>
                  {drop === i && line}
                  <div data-email-block className="group relative" onPointerDown={(e) => { if (!(e.target as HTMLElement).closest("button")) grab(e, { id: b.id, label: EMAIL_BLOCKS[b.type].name }); }} onClick={(e) => { e.preventDefault(); e.stopPropagation(); setSelected(b.id); }}>
                    <table className="w-full"><tbody className="cursor-grab select-none" dangerouslySetInnerHTML={{ __html: renderEmailBlock(b, design, "") }} /></table>
                    <button type="button" aria-label={`Edit ${EMAIL_BLOCKS[b.type].name}`} className={`absolute inset-0 cursor-grab border-2 ${selected === b.id ? "border-pick" : "border-transparent group-hover:border-pick/40"}`} onPointerDown={(e) => grab(e, { id: b.id, label: EMAIL_BLOCKS[b.type].name })} />
                    {selected === b.id && (
                      <div className="absolute top-0 right-0 z-10 flex rounded-bl-md bg-pick p-0.5 text-white">
                        <GripVertical className="m-1.5 size-4" aria-hidden />
                        {([["Move up", ArrowUp, i === 0, () => move(i, i - 1)], ["Move down", ArrowDown, i === design.blocks.length - 1, () => move(i, i + 1)], ["Duplicate", Copy, false, () => setBlocks(design.blocks.toSpliced(i + 1, 0, { ...b, id: uid(), props: { ...b.props } }))], ["Remove", Trash2, false, () => { setBlocks(design.blocks.filter((x) => x.id !== b.id)); setSelected(null); }]] as const).map(([label, Glyph, off, act]) => <button key={label} type="button" aria-label={label} title={label} disabled={off} className="grid size-7 place-items-center rounded hover:bg-white/20 disabled:opacity-40" onClick={(e) => { e.stopPropagation(); act(); }}><Glyph className="size-4" /></button>)}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {design.blocks.length > 0 && drop === design.blocks.length && line}
              {design.blocks.length > 0 && <div className="h-5" />}
            </div>
            <p className="pt-4 text-center text-xs text-[#5d6470]">The unsubscribe link is added here automatically.</p>
          </div>
          <div className="card flex flex-col gap-5 p-4 lg:sticky lg:top-6">
            {block && <BlockSettings key={block.id} block={block} data={data} onChange={(props) => setBlocks(design.blocks.map((b) => (b.id === block.id ? { ...b, props } : b)))} />}
            <div className={`flex flex-col gap-2 ${block ? "border-t border-line pt-4" : ""}`}><h3 className="font-semibold">Blocks</h3>
              <div className="grid grid-cols-2 gap-1.5">{Object.entries(EMAIL_BLOCKS).map(([type, meta]) => <button key={type} type="button" data-email-type={type} className="cursor-grab touch-none rounded-lg border border-line px-2.5 py-2 text-left leading-tight select-none hover:border-pick" onPointerDown={(e) => grab(e, { type, label: meta.name })} onClick={(e) => e.detail === 0 && add(type, design.blocks.length)} onDoubleClick={() => add(type, design.blocks.length)}>{meta.name}</button>)}</div>
              <p className="text-[13px] text-soft">Drag onto the email, or double-click to add.</p>
            </div>
            <div className="flex flex-col gap-2 border-t border-line pt-4"><h3 className="font-semibold">Colours</h3>
              <label className="flex items-center justify-between">Accent<input type="color" value={design.accent} onChange={(e) => set({ design: { ...design, accent: e.target.value } })} /></label>
              <label className="flex items-center justify-between">Background<input type="color" value={design.background} onChange={(e) => set({ design: { ...design, background: e.target.value } })} /></label>
            </div>
          </div>
        </div>
      )}
      {ghost && <div aria-hidden className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rounded-md bg-pick px-3 py-1.5 font-medium text-white shadow-xl" style={{ left: ghost.x, top: ghost.y }}>{ghost.label}</div>}
    </div>
  );
}

export function StandaloneEditor({ initial, ...data }: { initial: Doc } & EditorData) {
  const { doc, set, note } = useDoc(initial);
  return <><p role="status" className="min-h-5 text-soft">{note || "Changes save by themselves."}</p><EmailEditor doc={doc} set={set} data={data} /></>;
}
