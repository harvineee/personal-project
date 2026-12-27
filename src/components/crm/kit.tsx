"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { addKitItem } from "@/actions/crm";
import { Modal, UploadButton } from "../ui";

type Kind = "link" | "pdf" | "image";

function Form({ siteId, close }: { siteId: string; close: () => void }) {
  const [type, setType] = useState<Kind>("pdf");
  const [file, setFile] = useState<{ url: string; name: string } | null>(null);
  const [error, setError] = useState("");
  return (
    <form className="flex flex-col gap-4" action={async (form) => {
      const result = await addKitItem(siteId, { name: String(form.get("name")), description: String(form.get("description")), type, url: type === "link" ? String(form.get("url")) : (file?.url ?? "") });
      if (result.error) setError(result.error);
      else close();
    }}>
      <div className="grid grid-cols-3 gap-2">{([["pdf", "PDF"], ["image", "Picture"], ["link", "Website link"]] as const).map(([key, label]) => <button key={key} type="button" aria-pressed={type === key} className={`btn ${type === key ? "btn-main" : ""}`} onClick={() => { setType(key); setFile(null); setError(""); }}>{label}</button>)}</div>
      {type === "link" ? <label className="label">Link<input name="url" className="input" placeholder="https://" /></label> : (
        <div className="flex items-center gap-3"><UploadButton key={type} accept={type === "pdf" ? "application/pdf" : "image/jpeg,image/png"} label={type === "pdf" ? "Choose PDF" : "Choose JPG or PNG"} onDone={(f) => { if ((type === "pdf") !== (f.mime === "application/pdf")) return setError(type === "pdf" ? "That file is not a PDF." : "That file is not a picture."); setFile(f); setError(""); }} /><span className="truncate text-soft">{file?.name ?? "Up to 4 MB"}</span></div>
      )}
      <label className="label">Name<input name="name" className="input" required maxLength={80} placeholder="Automation checklist" /></label>
      <label className="label">Description<textarea name="description" className="input" rows={2} maxLength={300} /></label>
      {error && <p role="alert" className="text-bad">{error}</p>}
      <div className="flex justify-end"><button className="btn btn-main">Add to kit</button></div>
    </form>
  );
}

export const AddKitItem = ({ siteId }: { siteId: string }) => <Modal button={<><Plus className="size-4" />Add item</>} title="Add to marketing kit" className="btn btn-main">{(close) => <Form siteId={siteId} close={close} />}</Modal>;
