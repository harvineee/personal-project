"use client";

import { useId, useState } from "react";
import type { Props } from "@/lib/types";
import { A, Img, T, useSite, type PublicField } from "../context";

/** The page address inside the site, which becomes the contact's source. */
function sourcePath(base: string) {
  const path = location.pathname;
  return (base && path.startsWith(base) ? path.slice(base.length) : path) || "/";
}

export function useCapture(source: "form" | "newsletter" | "kit" | "coming-soon", extra: object = {}) {
  const { siteId, base, mode } = useSite();
  const [state, setState] = useState<{ status: "idle" | "busy" | "done"; error?: string; url?: string }>({ status: "idle" });
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (mode !== "live") return setState({ status: "idle", error: "Forms start working on the public page." });
    const data = Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v)]));
    setState({ status: "busy" });
    try {
      const res = await fetch("/api/capture", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ siteId, source, path: sourcePath(base), data, ...extra }),
      });
      const body = await res.json();
      setState(res.ok ? { status: "done", url: body.url } : { status: "idle", error: body.error });
    } catch {
      setState({ status: "idle", error: "Could not send. Check your connection and try again." });
    }
  }
  return { ...state, submit };
}

/** Hidden from people. Bots that fill it in are ignored by the server. */
const Trap = () => <input name="website_hp" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px]" />;

const inputTypes: Partial<Record<PublicField["type"], string>> = { email: "email", phone: "tel", number: "number", date: "date", url: "url" };
const autofill: Record<string, string> = { name: "name", email: "email", phone: "tel", company: "organization" };

function FieldInput({ field }: { field: PublicField }) {
  const id = useId();
  const shared = { id, name: field.key, className: "s-input", required: field.type === "email" && field.key === "email", autoComplete: autofill[field.key] };
  if (field.type === "checkbox")
    return <label className="flex items-center gap-3"><input type="checkbox" name={field.key} value="Yes" className="size-5 accent-(--c-accent)" />{field.label}</label>;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">{field.label}</label>
      {field.type === "textarea" ? <textarea {...shared} rows={4} />
        : field.type === "select" ? <select {...shared} defaultValue=""><option value="" disabled>Choose one</option>{field.options.map((o) => <option key={o}>{o}</option>)}</select>
        : <input {...shared} type={inputTypes[field.type] ?? "text"} />}
    </div>
  );
}

const Status = ({ error }: { error?: string }) => <p role="alert" className={error ? "text-sm font-medium" : "sr-only"}>{error}</p>;

export function LeadForm({ p }: { p: Props }) {
  const { fields, mode } = useSite();
  const { status, error, submit } = useCapture("form");
  const chosen = ((p.fieldIds ?? []) as string[]).map((id) => fields.find((f) => f.id === id)).filter((f): f is PublicField => Boolean(f));
  // Every contact needs an email address, so that field is always on the form.
  const email = fields.find((f) => f.key === "email") ?? { id: "email", key: "email", label: "Email", type: "email" as const, options: [] };
  const shown = chosen.some((f) => f.key === "email") ? chosen : [...chosen, email];
  return (
    <div className="flex h-full flex-col gap-6 rounded-(--radius) bg-site-surface p-7 @xl:p-10">
      <div className="flex flex-col gap-2"><T p="title" as="h2" className="s-head text-3xl" /><T p="text" as="p" className="text-site-soft" /></div>
      {status === "done" ? <p role="status" className="text-lg font-medium">{p.thanks}</p> : (
        <form onSubmit={submit} className="relative flex flex-col gap-5">
          {shown.map((field) => <FieldInput key={field.id} field={field} />)}
          <Trap />
          <button type={mode === "edit" ? "button" : "submit"} disabled={status === "busy"} className="s-btn s-btn-solid justify-center"><T p="button" /></button>
          <Status error={error} />
          <T p="consent" as="p" className="text-sm text-site-soft" />
        </form>
      )}
    </div>
  );
}

function EmailForm({ capture, button, label = "Email address" }: { capture: ReturnType<typeof useCapture>; button: string; label?: string }) {
  const { mode } = useSite();
  return (
    <form onSubmit={capture.submit} className="relative flex w-full max-w-lg flex-col gap-3">
      <div className="flex flex-col gap-3 @md:flex-row">
        <input type="email" name="email" required autoComplete="email" placeholder="you@company.com" aria-label={label} className="s-input grow" />
        <button type={mode === "edit" ? "button" : "submit"} disabled={capture.status === "busy"} className="s-btn s-btn-solid justify-center whitespace-nowrap">{button.includes(".") ? <T p={button.slice(1)} /> : button}</button>
      </div>
      <Trap />
      <Status error={capture.error} />
    </form>
  );
}
export { EmailForm };

export function Newsletter({ p }: { p: Props }) {
  const capture = useCapture("newsletter");
  const banner = p.layout !== "plain";
  return (
    <div className={`grid h-full items-center gap-8 @3xl:grid-cols-2 ${banner ? "rounded-(--radius) bg-site-surface p-7 @3xl:p-14" : ""}`}>
      <div className="flex flex-col gap-3">
        <T p="title" as="h2" className="s-head text-balance text-[clamp(1.9rem,4.5cqi,3.25rem)] leading-[1.05]" />
        <T p="text" as="p" className="max-w-[45ch] text-site-soft" />
      </div>
      {capture.status === "done" ? <p role="status" className="text-xl font-medium">{p.thanks}</p> : <EmailForm capture={capture} button=".button" />}
    </div>
  );
}

export function KitOffer({ p }: { p: Props }) {
  const { kit, mode } = useSite();
  const item = kit.find((k) => k.id === p.kitId);
  const capture = useCapture("kit", { kitId: p.kitId });
  if (!item && mode === "live") return null;
  const url = p.gated ? capture.url : `/api/kit/${item?.id}`;
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-(--radius) bg-site-surface">
      {p.image && <Img src={p.image} className="aspect-[2/1] w-full object-cover" />}
      <div className="flex flex-col gap-4 p-7">
        <T p="title" as="h2" className="s-head text-3xl" /><T p="text" as="p" className="text-site-soft" />
        {!item ? <p className="rounded-md border border-dashed border-site-line p-3 text-sm">Choose an item from your marketing kit in the settings on the right.</p>
          : url ? <A href={url} className="s-btn s-btn-solid self-start">{p.gated ? `Open ${item.name}` : <T p="button" />}</A>
          : <EmailForm capture={capture} button=".button" />}
      </div>
    </div>
  );
}
