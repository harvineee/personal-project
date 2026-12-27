"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

/** A dropdown that keeps its value in the address, so filtered views can be bookmarked. */
export function FilterSelect({ name, label, options }: { name: string; label: string; options: [string, string][] }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [busy, start] = useTransition();
  return (
    <label className={`flex items-center gap-2 ${busy ? "opacity-60" : ""}`}>
      <span className="text-soft">{label}</span>
      <select className="input w-auto py-1.5" value={params.get(name) ?? options[0][0]} onChange={(e) => {
        const next = new URLSearchParams(params);
        if (e.target.value === options[0][0]) next.delete(name);
        else next.set(name, e.target.value);
        start(() => router.replace(`${path}?${next}`, { scroll: false }));
      }}>
        {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </label>
  );
}

export const RANGE_OPTIONS: [string, string][] = [["7", "Last 7 days"], ["30", "Last 30 days"], ["90", "Last 90 days"]];
