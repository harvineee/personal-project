"use client";

import { ArrowDown, ArrowUp, ChevronDown, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { addField } from "@/actions/crm";
import type { SiteData } from "@/blocks/context";
import { ICONS } from "@/blocks/icon";
import { ANIMATIONS, BLOCKS, type FieldDef } from "@/blocks/meta";
import { FIELD_TYPES } from "@/lib/field-types";
import type { Block, Props, Section } from "@/lib/types";
import { UploadButton } from "../ui";

type Ctx = { data: SiteData; sitePages: { title: string; path: string }[] };

export function LinkInput({ value, onChange, sitePages, placeholder = "/contact-us or https://" }: { value: string; onChange: (v: string) => void; sitePages: Ctx["sitePages"]; placeholder?: string }) {
  return (
    <span className="flex gap-1.5">
      <input className="input min-w-0" value={value} placeholder={placeholder} aria-label="Link address" onChange={(e) => onChange(e.target.value)} />
      <span className="btn-icon relative h-auto w-9 shrink-0 border border-line focus-within:outline-2 focus-within:outline-pick"><ChevronDown className="size-4" aria-hidden /><select className="absolute inset-0 cursor-pointer opacity-0" aria-label="Pick a page" title="Pick a page" value="" onChange={(e) => onChange(e.target.value)}>
        <option value="" disabled>Pick a page</option>
        {sitePages.map((p) => <option key={p.path} value={p.path}>{p.title}</option>)}
      </select></span>
    </span>
  );
}

function FormFields({ value, onChange, data }: { value: string[]; onChange: (v: string[]) => void; data: SiteData }) {
  const [draft, setDraft] = useState({ label: "", type: "text", options: "" });
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const chosen = value.map((id) => data.fields.find((f) => f.id === id)).filter((f) => f !== undefined);
  const others = data.fields.filter((f) => !value.includes(f.id));
  const swap = (i: number, j: number) => { const next = [...value]; [next[i], next[j]] = [next[j], next[i]]; onChange(next); };
  const typeName = (type: string) => FIELD_TYPES.find(([key]) => key === type)?.[1];
  return (
    <div className="flex flex-col gap-2 font-normal">
      <ul className="flex flex-col gap-1">
        {chosen.map((f, i) => (
          <li key={f.id} className="flex items-center rounded-md bg-raised pl-2.5"><span className="grow truncate">{f.label} <span className="text-soft">{typeName(f.type)}</span></span>
            <button type="button" className="btn-icon size-7" aria-label={`Move ${f.label} up`} disabled={i === 0} onClick={() => swap(i, i - 1)}><ArrowUp className="size-3.5" /></button>
            <button type="button" className="btn-icon size-7" aria-label={`Take ${f.label} off the form`} onClick={() => onChange(value.filter((id) => id !== f.id))}><Trash2 className="size-3.5" /></button></li>
        ))}
        {!chosen.some((f) => f.key === "email") && <li className="px-2.5 text-soft">Email is always included.</li>}
      </ul>
      {others.length > 0 && <div className="flex flex-wrap gap-1">{others.map((f) => <button key={f.id} type="button" className="tag hover:text-fg" onClick={() => onChange([...value, f.id])}><Plus className="size-3" />{f.label}</button>)}</div>}
      {open ? (
        <div className="flex flex-col gap-2 rounded-lg border border-line p-3">
          <input className="input" placeholder="Label, such as Company size" aria-label="Field label" value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} />
          <select className="input" aria-label="Field type" value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value })}>{FIELD_TYPES.map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select>
          {draft.type === "select" && <textarea className="input" rows={3} placeholder="One choice per line" aria-label="Choices" value={draft.options} onChange={(e) => setDraft({ ...draft, options: e.target.value })} />}
          {error && <p role="alert" className="text-bad">{error}</p>}
          <button type="button" className="btn btn-main" onClick={async () => {
            const options = draft.options.split("\n").map((o) => o.trim()).filter(Boolean);
            if (!draft.label.trim()) return setError("Give the field a label.");
            if (draft.type === "select" && !options.length) return setError("Add at least one choice.");
            const field = await addField(data.siteId, { label: draft.label, type: draft.type as "text", options });
            onChange([...value, field.id]);
            setDraft({ label: "", type: "text", options: "" });
            setError("");
            setOpen(false);
          }}>Add to form and master data</button>
        </div>
      ) : <button type="button" className="btn" onClick={() => setOpen(true)}><Plus className="size-4" />New field</button>}
    </div>
  );
}

function ListEditor({ def, value, onChange, ctx }: { def: FieldDef; value: Props[]; onChange: (v: Props[]) => void; ctx: Ctx }) {
  const [open, setOpen] = useState<number | null>(null);
  const move = (i: number, j: number) => { const next = [...value]; [next[i], next[j]] = [next[j], next[i]]; onChange(next); setOpen(j); };
  const title = (item: Props, i: number) => String(item.title || item.label || item.name || item.q || item.text || item.quote || `Item ${i + 1}`);
  return (
    <div className="flex flex-col gap-1.5 font-normal">
      {value.map((item, i) => (
        <div key={i} className="rounded-lg border border-line">
          <button type="button" className="flex w-full items-center gap-2 px-3 py-2 text-left" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}><span className="grow truncate">{title(item, i)}</span><ChevronDown className={`size-4 shrink-0 text-soft transition-transform ${open === i ? "rotate-180" : ""}`} aria-hidden /></button>
          {open === i && (
            <div className="flex flex-col gap-3 border-t border-line p-3">
              {def.item!.map((field) => <FieldEditor key={field.key} def={field} value={item[field.key]} onChange={(v) => onChange(value.map((x, n) => (n === i ? { ...x, [field.key]: v } : x)))} ctx={ctx} />)}
              <div className="flex justify-end"><button type="button" className="btn-icon" aria-label="Move up" disabled={i === 0} onClick={() => move(i, i - 1)}><ArrowUp className="size-4" /></button><button type="button" className="btn-icon" aria-label="Move down" disabled={i === value.length - 1} onClick={() => move(i, i + 1)}><ArrowDown className="size-4" /></button><button type="button" className="btn-icon" aria-label="Remove" disabled={value.length === 1} onClick={() => { onChange(value.filter((_, n) => n !== i)); setOpen(null); }}><Trash2 className="size-4" /></button></div>
            </div>
          )}
        </div>
      ))}
      <button type="button" className="btn" onClick={() => { onChange([...value, structuredClone(def.blank!)]); setOpen(value.length); }}><Plus className="size-4" />Add</button>
    </div>
  );
}

export function FieldEditor({ def, value, onChange, ctx }: { def: FieldDef; value: any; onChange: (v: any) => void; ctx: Ctx }) {
  if (def.kind === "toggle") return <label className="flex items-center gap-2 font-medium"><input type="checkbox" className="size-4" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />{def.label}</label>;
  const group = def.kind === "list" || def.kind === "form-fields" || def.kind === "icon" || def.kind === "image" || def.kind === "url";
  const Tag = group ? "div" : "label";
  return (
    <Tag className="label" role={group ? "group" : undefined} aria-label={group ? def.label : undefined}>
      {def.label}
      {def.kind === "text" && <input className="input font-normal" value={value ?? ""} onChange={(e) => onChange(e.target.value)} />}
      {def.kind === "textarea" && <textarea className="input font-normal" rows={3} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />}
      {def.kind === "number" && <input type="number" className="input font-normal" min={def.min} max={def.max} value={value ?? 0} onChange={(e) => onChange(Math.max(def.min ?? 0, Math.min(def.max ?? 1e9, Number(e.target.value))))} />}
      {def.kind === "date" && <input type="date" className="input font-normal" value={value ?? ""} onChange={(e) => onChange(e.target.value)} />}
      {def.kind === "select" && <select className="input font-normal" value={value} onChange={(e) => onChange(e.target.value)}>{def.options!.map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select>}
      {def.kind === "url" && <LinkInput value={value ?? ""} onChange={onChange} sitePages={ctx.sitePages} />}
      {def.kind === "icon" && <div className="grid grid-cols-8 gap-0.5">{Object.entries(ICONS).map(([key, Glyph]) => <button key={key} type="button" aria-label={key} aria-pressed={value === key} className={`btn-icon size-7 ${value === key ? "bg-fg text-panel hover:bg-fg hover:text-panel" : ""}`} onClick={() => onChange(key)}><Glyph className="size-4" /></button>)}</div>}
      {def.kind === "image" && (
        <span className="flex items-start gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {value ? <img src={value} alt="" className="size-14 shrink-0 rounded-md border border-line object-cover" /> : <i className="size-14 shrink-0 rounded-md border border-dashed border-line" />}
          <span className="flex flex-wrap gap-1.5"><UploadButton label={value ? "Replace" : "Upload"} onDone={(f) => onChange(f.url)} />{value && <button type="button" className="btn btn-ghost" onClick={() => onChange("")}>Remove</button>}</span>
        </span>
      )}
      {def.kind === "kit" && <><select className="input font-normal" value={value ?? ""} onChange={(e) => onChange(e.target.value)}><option value="">Choose an item</option>{ctx.data.kit.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}</select>{!ctx.data.kit.length && <span className="font-normal text-soft">Add items first under CRM, Marketing kit.</span>}</>}
      {def.kind === "list" && <ListEditor def={def} value={value ?? []} onChange={onChange} ctx={ctx} />}
      {def.kind === "form-fields" && <FormFields value={value ?? []} onChange={onChange} data={ctx.data} />}
    </Tag>
  );
}

function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-col gap-1.5" role="group" aria-label={label}><span className="font-medium">{label}</span>
      <div className="grid auto-cols-fr grid-flow-col gap-0.5 rounded-lg bg-raised p-0.5">{options.map(([key, name]) => <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)} className={`rounded-md px-1 py-1.5 text-[13px] ${value === key ? "bg-panel font-medium shadow-sm" : "text-soft hover:text-fg"}`}>{name}</button>)}</div>
    </div>
  );
}

const sizes: [Section["gap"], string][] = [["none", "None"], ["small", "Small"], ["medium", "Medium"], ["large", "Large"]];

export function Inspector({ section, block, onSection, onProps, onPlace, data, sitePages }: { section?: Section; block?: Block; onSection: (patch: Partial<Section>) => void; onProps: (props: Props) => void; onPlace: (patch: Partial<Block>) => void } & Ctx) {
  if (!section) return <p className="p-5 text-soft">Click something on the page to change it. You can also type directly into most texts.</p>;
  if (!block)
    return (
      <div className="flex min-h-0 grow flex-col gap-5 overflow-y-auto p-4">
        <h2 className="text-base font-semibold">Section</h2>
        <Choice label="Container" value={section.container} options={[["boxed", "Boxed"], ["fluid", "Fluid"], ["full", "Full screen"]]} onChange={(container) => onSection({ container })} />
        <p className="-mt-3 text-[13px] text-soft">{{ boxed: "Centred, with a comfortable maximum width.", fluid: "Grows with the window and keeps side margins.", full: "Touches both edges of the window." }[section.container]}</p>
        <Choice label="Space above and below" value={section.padding} options={sizes} onChange={(padding) => onSection({ padding })} />
        <Choice label="Space between components" value={section.gap} options={sizes} onChange={(gap) => onSection({ gap })} />
        <Choice label="Background" value={section.tone} options={[["base", "Page"], ["muted", "Soft"], ["accent", "Accent"], ["ink", "Contrast"]]} onChange={(tone) => onSection({ tone })} />
        <label className="flex items-center gap-2 font-medium"><input type="checkbox" className="size-4" checked={section.tall} onChange={(e) => onSection({ tall: e.target.checked })} />Fill the height of the screen</label>
      </div>
    );
  const meta = BLOCKS[block.type];
  const number = (key: "x" | "w" | "h", label: string, max: number) => <label className="label">{label}<input type="number" className="input font-normal" min={1} max={max} value={block[key]} onChange={(e) => onPlace({ [key]: Number(e.target.value) || 1 })} /></label>;
  return (
    <div key={block.id} className="flex min-h-0 grow flex-col gap-4 overflow-y-auto p-4">
      <h2 className="text-base font-semibold">{meta.name}</h2>
      {meta.fields.map((def) => <FieldEditor key={def.key} def={def} value={block.props[def.key]} onChange={(v) => onProps({ ...block.props, [def.key]: v })} ctx={{ data, sitePages }} />)}
      <label className="label">Entrance<select className="input font-normal" value={block.props.anim ?? "none"} onChange={(e) => onProps({ ...block.props, anim: e.target.value })}>{ANIMATIONS.map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>
      <div className="grid grid-cols-3 gap-2 border-t border-line pt-4">{number("x", "Column", 12)}{number("w", "Width", 12)}{number("h", "Height", 60)}</div>
      <p className="text-[13px] text-soft">Or drag the blue handles. Arrow keys move it, Shift with arrow keys resizes it.</p>
    </div>
  );
}
