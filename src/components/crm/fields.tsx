"use client";

import { Pencil, Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { addField, deleteField, saveField } from "@/actions/crm";
import { FIELD_TYPES } from "@/lib/field-types";
import type { FieldType } from "@/db/schema";
import { Confirm, Modal } from "../ui";

type Field = { id: string; key: string; label: string; type: FieldType; options: string[] };

function FieldForm({ field, onSave }: { field?: Field; onSave: (v: { label: string; type: FieldType; options: string[] }) => Promise<unknown> }) {
  const [type, setType] = useState<FieldType>(field?.type ?? "text");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => {
      e.preventDefault();
      const form = new FormData(e.currentTarget);
      const options = String(form.get("options") ?? "").split("\n").map((o) => o.trim()).filter(Boolean);
      if (type === "select" && !options.length) return setError("Add at least one choice.");
      start(async () => { await onSave({ label: String(form.get("label")), type, options }); });
    }}>
      <label className="label">Label<input name="label" className="input" required maxLength={80} autoFocus defaultValue={field?.label} placeholder="Company size" /></label>
      <label className="label">Type<select className="input font-normal" value={type} disabled={field?.key === "email"} onChange={(e) => setType(e.target.value as FieldType)}>{FIELD_TYPES.map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>
      {type === "select" && <label className="label">Choices, one per line<textarea name="options" className="input font-normal" rows={4} defaultValue={field?.options.join("\n")} /></label>}
      {error && <p role="alert" className="text-bad">{error}</p>}
      <div className="flex justify-end"><button className="btn btn-main" disabled={busy}>Save field</button></div>
    </form>
  );
}

export function FieldManager({ siteId, fields }: { siteId: string; fields: Field[] }) {
  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <p className="max-w-prose text-soft">Everything you can ask on your forms. Fields you create inside the Website Builder also show up here.</p>
        <Modal button={<><Plus className="size-4" />New field</>} title="New field" className="btn btn-main">{(close) => <FieldForm onSave={async (v) => { await addField(siteId, v); close(); }} />}</Modal>
      </div>
      <div className="card overflow-x-auto"><table className="w-full text-left">
        <thead><tr className="text-soft"><th className="px-4 py-3 font-medium">Label</th><th className="px-4 font-medium">Type</th><th className="px-4 font-medium">Use in emails</th><th><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{fields.map((f) => (
          <tr key={f.id} className="table-row"><td className="px-4 py-3 font-medium">{f.label}</td><td className="px-4">{FIELD_TYPES.find(([k]) => k === f.type)?.[1]}{f.options.length > 0 && <span className="text-soft">: {f.options.join(", ")}</span>}</td><td className="px-4"><code>{`{{${f.key}}}`}</code></td>
            <td className="px-2 text-right whitespace-nowrap"><Modal button={<Pencil className="size-4" />} label={`Edit ${f.label}`} title="Edit field" className="btn-icon">{(close) => <FieldForm field={f} onSave={async (v) => { await saveField(siteId, f.id, v); close(); }} />}</Modal>
              {f.key !== "email" && <Confirm title={`Delete ${f.label}`} text="It disappears from your forms. Answers you already collected stay saved but are no longer shown." action={() => deleteField(siteId, f.id)} />}</td></tr>
        ))}</tbody>
      </table></div>
    </>
  );
}
