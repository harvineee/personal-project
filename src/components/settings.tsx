"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { saveAppearance, saveSignups } from "@/actions/auth";

export function Appearance({ value }: { value: "system" | "light" | "dark" }) {
  const [shown, show] = useOptimistic(value);
  const [, start] = useTransition();
  const options = [["light", "Light", Sun], ["dark", "Dark", Moon], ["system", "Same as device", Monitor]] as const;
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(([key, label, Icon]) => (
        <button key={key} type="button" aria-pressed={shown === key} className={`btn ${shown === key ? "btn-main" : ""}`} onClick={() => start(async () => { show(key); await saveAppearance(key); location.reload(); })}><Icon className="size-4" />{label}</button>
      ))}
    </div>
  );
}

export function Signups({ open }: { open: boolean }) {
  const [shown, show] = useOptimistic(open);
  const [, start] = useTransition();
  return (
    <label className="flex items-start gap-3">
      <input type="checkbox" className="mt-0.5 size-4" checked={shown} onChange={(e) => { const next = e.target.checked; start(async () => { show(next); await saveSignups(next); }); }} />
      <span><span className="font-medium">Let other people create an account</span><br /><span className="text-soft">Each account only sees its own websites and contacts. They share your email sending limit.</span></span>
    </label>
  );
}
