"use client";

import { Check, Copy, Trash2, Upload } from "lucide-react";
import { useActionState, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/actions/auth";

export function Submit({ children, className = "btn btn-main" }: { children: ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending}>{pending ? "Working…" : children}</button>;
}

/** A form that shows the server's message under its fields. */
export function ActionForm({ action, children, submit, className = "flex flex-col gap-4" }: { action: (s: FormState, f: FormData) => Promise<FormState>; children: ReactNode; submit: string; className?: string }) {
  const [state, run] = useActionState(action, undefined);
  return (
    <form action={run} className={className}>
      {children}
      {state?.error && <p role="alert" className="text-bad">{state.error}</p>}
      {state?.ok && <p role="status" className="text-good">{state.ok}</p>}
      <div><Submit>{submit}</Submit></div>
    </form>
  );
}

export function Modal({ button, title, children, className = "btn", label }: { button: ReactNode; title: string; children: ReactNode | ((close: () => void) => ReactNode); className?: string; label?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const close = () => ref.current?.close();
  return (
    <>
      <button type="button" className={className} aria-label={label} title={label} onClick={() => { setOpen(true); ref.current?.showModal(); }}>{button}</button>
      <dialog ref={ref} onClose={() => setOpen(false)} onClick={(e) => e.target === ref.current && close()} className="m-auto w-[min(30rem,calc(100vw-2rem))] rounded-2xl border border-line bg-panel p-0 text-fg shadow-2xl backdrop:bg-black/45">
        {open && <div className="flex flex-col gap-4 p-6"><h2 className="text-lg font-semibold">{title}</h2>{typeof children === "function" ? children(close) : children}</div>}
      </dialog>
    </>
  );
}

export function Confirm({ title, text, action, yes = "Delete", className = "btn-icon", children }: { title: string; text: string; action: () => Promise<unknown>; yes?: string; className?: string; children?: ReactNode }) {
  const [busy, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <Modal button={children ?? <Trash2 className="size-4" />} label={children ? undefined : title} title={title} className={className}>
      {(close) => (
        <>
          <p className="text-soft">{text}</p>
          {error && <p role="alert" className="text-bad">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn" onClick={close}>Cancel</button>
            <button type="button" className="btn btn-bad" disabled={busy} onClick={() => start(async () => {
              const result = (await action()) as { error?: string } | undefined;
              if (result?.error) setError(result.error);
              else close();
            })}>{busy ? "Working…" : yes}</button>
          </div>
        </>
      )}
    </Modal>
  );
}

export function CopyLink({ url }: { url: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="btn" onClick={async () => { await navigator.clipboard.writeText(url); setDone(true); setTimeout(() => setDone(false), 1800); }}>
      {done ? <Check className="size-4 text-good" /> : <Copy className="size-4" />}{done ? "Copied" : "Copy link"}
    </button>
  );
}

/** Large photos are made smaller in the browser, so phone pictures fit the upload limit. */
async function shrink(file: File): Promise<File> {
  if (!/^image\/(jpeg|png)$/.test(file.type) || file.size < 1_200_000) return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 2200 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, file.type, 0.86));
  return blob && blob.size < file.size ? new File([blob], file.name, { type: file.type }) : file;
}

export function UploadButton({ accept = "image/jpeg,image/png", onDone, label = "Upload" }: { accept?: string; onDone: (file: { url: string; mime: string; name: string }) => void; label?: string }) {
  const [state, setState] = useState<{ busy?: boolean; error?: string }>({});
  async function send(file?: File) {
    if (!file) return;
    setState({ busy: true });
    try {
      const form = new FormData();
      form.set("file", await shrink(file));
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const body = await res.json().catch(() => ({ error: "This file is too large." }));
      if (!res.ok) return setState({ error: body.error });
      setState({});
      onDone(body);
    } catch {
      setState({ error: "Upload failed. Check your connection and try again." });
    }
  }
  return (
    <span className="flex flex-col gap-1">
      <label className="btn cursor-pointer focus-within:outline-2 focus-within:outline-pick">
        <Upload className="size-4" />{state.busy ? "Uploading…" : label}
        <input type="file" accept={accept} className="sr-only" disabled={state.busy} onChange={(e) => { void send(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
      {state.error && <span role="alert" className="text-xs font-normal text-bad">{state.error}</span>}
    </span>
  );
}

/** Tells the server the browser's time zone, so chart days match the owner's calendar. */
export function TimeZoneCookie() {
  useEffect(() => {
    document.cookie = `tz=${encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone)}; path=/; max-age=31536000; samesite=lax`;
  }, []);
  return null;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center"><p className="text-base font-semibold">{title}</p><div className="flex max-w-md flex-col items-center gap-4 text-soft">{children}</div></div>;
}
