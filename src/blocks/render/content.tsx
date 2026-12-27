"use client";

import { Plus, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { Props } from "@/lib/types";
import { A, Btn, Img, T, useReducedMotion, useScrollProgress, useSeen, useSite } from "../context";
import { Icon } from "../icon";

export function FeatureGrid({ p }: { p: Props }) {
  return (
    <div className="flex flex-col gap-12">
      <T p="title" as="h2" className="s-head max-w-[20ch] text-balance text-[clamp(2rem,5cqi,3.75rem)] leading-[1.05]" />
      <div className="grid gap-x-10 gap-y-12 @xl:grid-cols-2 @4xl:grid-cols-3">
        {p.items.map((item: Props, i: number) => (
          <div key={i} className="flex flex-col gap-3 border-t border-site-line pt-6">
            <Icon name={item.icon} className="size-7 text-site-accent" />
            <T p={`items.${i}.title`} as="h3" className="s-head mt-2 text-2xl" />
            <T p={`items.${i}.text`} as="p" className="text-pretty text-site-soft" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function Bento({ p }: { p: Props }) {
  const spans = ["@3xl:col-span-4 @3xl:row-span-2", "@3xl:col-span-2", "@3xl:col-span-2", "@3xl:col-span-2", "@3xl:col-span-4"];
  const tones = ["bg-site-surface", "bg-site-accent text-site-on-accent", "bg-site-surface", "bg-site-ink text-site-on-ink", "bg-site-surface"];
  return (
    <div className="grid auto-rows-[minmax(15rem,auto)] gap-4 @3xl:grid-cols-6">
      {p.items.slice(0, 5).map((item: Props, i: number) => (
        <div key={i} className={`group relative isolate flex flex-col justify-end gap-2 overflow-hidden rounded-(--radius) p-7 ${spans[i]} ${item.image ? "text-white" : tones[i]}`}>
          {item.image && (
            <>
              <Img src={item.image} className="absolute inset-0 -z-20 size-full object-cover transition-transform duration-1000 ease-out group-hover:scale-105 motion-reduce:transform-none" />
              <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-black/80 via-black/30 to-transparent" />
            </>
          )}
          <T p={`items.${i}.title`} as="h3" className={`s-head text-balance ${i === 0 ? "text-4xl" : "text-2xl"}`} />
          <T p={`items.${i}.text`} as="p" className="max-w-[42ch] opacity-85" />
        </div>
      ))}
    </div>
  );
}

export function Tabs({ p }: { p: Props }) {
  const [active, setActive] = useState(0);
  const current = Math.min(active, p.items.length - 1);
  const id = useId();
  const item = p.items[current];
  if (!item) return null;
  return (
    <div className="flex flex-col gap-8">
      <div role="tablist" className="flex gap-7 overflow-x-auto border-b border-site-line" onKeyDown={(e) => {
        const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!step) return;
        const next = (current + step + p.items.length) % p.items.length;
        setActive(next);
        (e.currentTarget.children[next] as HTMLElement).focus();
      }}>
        {p.items.map((tab: Props, i: number) => (
          <button key={i} id={`${id}-${i}`} role="tab" type="button" aria-selected={i === current} aria-controls={`${id}-panel`} tabIndex={i === current ? 0 : -1} onClick={() => setActive(i)}
            className={`-mb-px border-b-2 pb-3 text-lg whitespace-nowrap ${i === current ? "border-site-accent" : "border-transparent text-site-soft hover:text-site-fg"}`}>{tab.label}</button>
        ))}
      </div>
      <div key={current} id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${current}`} className="s-swap grid items-center gap-8 @3xl:grid-cols-2 @3xl:gap-14">
        <div className="flex flex-col gap-4">
          <T p={`items.${current}.title`} as="h3" className="s-head text-balance text-[clamp(1.75rem,4cqi,3rem)] leading-tight" />
          <T p={`items.${current}.text`} as="p" className="text-lg text-site-soft" />
        </div>
        <Img src={item.image} className="aspect-[4/3] w-full rounded-(--radius) object-cover" />
      </div>
    </div>
  );
}

export function Accordion({ p }: { p: Props }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="flex h-[36rem] flex-col gap-3 @3xl:h-[30rem] @3xl:flex-row">
      {p.items.map((item: Props, i: number) => (
        <div key={i} onPointerEnter={() => setOpen(i)} onClick={() => setOpen(i)} className="relative isolate flex min-h-0 min-w-0 items-end overflow-hidden rounded-(--radius) text-white transition-[flex-grow] duration-700 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none" style={{ flexGrow: i === open ? 4 : 1, flexBasis: 0 }}>
          <Img src={item.image} className="absolute inset-0 -z-20 size-full object-cover" />
          <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-black/80 to-black/10" />
          <button type="button" aria-expanded={i === open} onFocus={() => setOpen(i)} className="flex w-full flex-col gap-1 p-5 text-left">
            <T p={`items.${i}.title`} className="s-head text-2xl whitespace-nowrap" />
            <span className={`line-clamp-2 transition-opacity duration-500 ${i === open ? "opacity-90" : "hidden"}`}><T p={`items.${i}.text`} /></span>
          </button>
        </div>
      ))}
    </div>
  );
}

export function Faq({ p }: { p: Props }) {
  const { mode } = useSite();
  return (
    <div className="border-t border-site-line">
      {p.items.map((_: Props, i: number) => (
        <details key={i} className="group border-b border-site-line" open={mode === "edit" || undefined}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-xl font-medium">
            <T p={`items.${i}.q`} />
            <Plus className="size-5 shrink-0 transition-transform duration-300 group-open:rotate-45" aria-hidden />
          </summary>
          <T p={`items.${i}.a`} as="p" className="max-w-[60ch] pb-6 whitespace-pre-line text-site-soft" />
        </details>
      ))}
    </div>
  );
}

export function Steps({ p }: { p: Props }) {
  return (
    <ol className="grid gap-10 @3xl:auto-cols-fr @3xl:grid-flow-col">
      {p.items.map((_: Props, i: number) => (
        <li key={i} className="flex flex-col gap-3">
          <span className="flex items-center gap-4" aria-hidden><span className="grid size-10 shrink-0 place-items-center rounded-full bg-site-accent font-semibold text-site-on-accent">{i + 1}</span><span className="h-px grow bg-site-line" /></span>
          <T p={`items.${i}.title`} as="h3" className="s-head mt-3 text-2xl" />
          <T p={`items.${i}.text`} as="p" className="text-site-soft" />
        </li>
      ))}
    </ol>
  );
}

export function Timeline({ p }: { p: Props }) {
  const ref = useScrollProgress<HTMLOListElement>((v, el) => el.style.setProperty("--fill", String(Math.min(1, v * 1.5))));
  return (
    <ol ref={ref} className="relative flex flex-col gap-14 pl-10">
      <span aria-hidden className="absolute inset-y-1 left-[7px] w-0.5 bg-site-line"><span className="block h-full origin-top bg-site-accent" style={{ scale: "1 var(--fill,1)" }} /></span>
      {p.items.map((_: Props, i: number) => (
        <li key={i} className="relative flex flex-col gap-1">
          <span aria-hidden className="absolute top-1.5 -left-10 size-4 rounded-full border-4 border-site-bg bg-site-accent" />
          <T p={`items.${i}.when`} className="font-semibold text-site-accent" />
          <T p={`items.${i}.title`} as="h3" className="s-head text-2xl" />
          <T p={`items.${i}.text`} as="p" className="max-w-[55ch] text-site-soft" />
        </li>
      ))}
    </ol>
  );
}

function Count({ to }: { to: number }) {
  const [ref, seen] = useSeen<HTMLSpanElement>();
  const reduced = useReducedMotion();
  const [value, setValue] = useState(to);
  useEffect(() => {
    if (!seen || reduced) return setValue(to);
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 1400);
      setValue(to * (1 - (1 - t) ** 4));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [seen, reduced, to]);
  const digits = Number.isInteger(to) ? 0 : 1;
  return <span ref={ref}>{value.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}</span>;
}

export function Stats({ p }: { p: Props }) {
  return (
    <dl className="grid gap-10 @2xl:auto-cols-fr @2xl:grid-flow-col">
      {p.items.map((item: Props, i: number) => (
        <div key={i} className="flex flex-col-reverse justify-end gap-2">
          <dt><T p={`items.${i}.label`} className="text-site-soft" /></dt>
          <dd className="s-head text-[clamp(3rem,8cqi,6rem)] leading-none tabular-nums">{item.before}<Count to={Number(item.value) || 0} />{item.after}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Compare({ p }: { p: Props }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[30rem] border-collapse text-left">
        <thead><tr className="align-bottom"><td /><th className="rounded-t-(--radius) bg-site-accent p-5 text-lg text-site-on-accent"><T p="us" /></th><th className="p-5 text-lg font-medium text-site-soft"><T p="them" /></th></tr></thead>
        <tbody>
          {p.items.map((_: Props, i: number) => (
            <tr key={i} className="border-b border-site-line"><th className="py-5 pr-5 font-medium"><T p={`items.${i}.label`} /></th><td className="bg-site-surface p-5 font-semibold"><T p={`items.${i}.a`} /></td><td className="p-5 text-site-soft"><T p={`items.${i}.b`} /></td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Gallery({ p }: { p: Props }) {
  const { mode } = useSite();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(0);
  const cols: Record<number, string> = { 2: "@xl:columns-2", 3: "@xl:columns-2 @4xl:columns-3", 4: "columns-2 @4xl:columns-4" };
  const ratios = ["4/5", "4/3", "1/1", "3/4", "5/4"];
  return (
    <div className={`gap-4 ${cols[p.columns] ?? cols[3]}`}>
      {p.items.map((item: Props, i: number) => (
        <button key={i} type="button" aria-label={`Open picture ${item.alt || i + 1}`} className="mb-4 block w-full overflow-hidden rounded-(--radius)" onClick={() => { if (mode !== "edit") { setOpen(i); dialog.current?.showModal(); } }}>
          <Img src={item.image} alt={item.alt} className="w-full object-cover transition-transform duration-700 ease-out hover:scale-105 motion-reduce:transform-none" style={{ aspectRatio: ratios[i % 5] }} />
        </button>
      ))}
      <dialog ref={dialog} onClick={() => dialog.current?.close()} className="m-auto max-h-none max-w-none bg-transparent backdrop:bg-black/85">
        <Img src={p.items[open]?.image} alt={p.items[open]?.alt} className="max-h-[90vh] max-w-[92vw] object-contain" />
        <button type="button" aria-label="Close" className="fixed top-5 right-5 text-white"><X /></button>
      </dialog>
    </div>
  );
}

export function Team({ p }: { p: Props }) {
  return (
    <ul className="grid grid-cols-2 gap-x-5 gap-y-10 @3xl:grid-cols-4">
      {p.items.map((item: Props, i: number) => (
        <li key={i} className="group">
          <div className="overflow-hidden rounded-(--radius)"><Img src={item.image} className="aspect-[3/4] w-full object-cover grayscale transition-[filter,scale] duration-700 group-hover:scale-105 group-hover:grayscale-0" /></div>
          <div className="flex flex-col pt-4"><T p={`items.${i}.name`} as="h3" className="text-lg font-semibold" /><T p={`items.${i}.role`} className="text-site-soft" /></div>
        </li>
      ))}
    </ul>
  );
}

export function Cta({ p }: { p: Props }) {
  return (
    <div className="flex h-full flex-col gap-10 rounded-(--radius) bg-site-accent p-8 text-site-on-accent @3xl:flex-row @3xl:items-end @3xl:justify-between @3xl:p-14" style={{ "--c-accent": "var(--c-on-accent)", "--c-on-accent": "var(--c-accent-raw)", backgroundColor: "var(--c-accent-raw)", color: "var(--c-on-accent-raw)" } as React.CSSProperties}>
      <div className="flex flex-col gap-4">
        <T p="title" as="h2" className="s-head max-w-[14ch] text-balance text-[clamp(2.25rem,7cqi,5rem)] leading-[1]" />
        <T p="text" as="p" className="max-w-[45ch] text-lg opacity-90" />
      </div>
      <div className="s-cta-buttons flex shrink-0 flex-wrap gap-3"><Btn text="cta" url="ctaUrl" /><Btn text="cta2" url="cta2Url" kind="outline" /></div>
    </div>
  );
}

export function MapBlock({ p }: { p: Props }) {
  const { mode } = useSite();
  return <iframe title={`Map of ${p.address}`} loading="lazy" src={`https://www.google.com/maps?q=${encodeURIComponent(p.address)}&output=embed`} className={`h-full min-h-80 w-full rounded-(--radius) border-0 ${mode === "edit" ? "pointer-events-none" : ""}`} />;
}

export function Footer({ p }: { p: Props }) {
  return (
    <footer className="flex flex-col gap-14">
      <div className="flex flex-col gap-10 @3xl:flex-row @3xl:justify-between">
        <div className="flex max-w-sm flex-col gap-3"><T p="brand" as="p" className="s-head text-3xl" /><T p="text" as="p" className="text-site-soft" /></div>
        <ul className="grid grid-cols-2 gap-x-14 gap-y-3 self-start">
          {p.columns.map((link: Props, i: number) => <li key={i}><A href={link.url} className="s-underline"><T p={`columns.${i}.label`} /></A></li>)}
        </ul>
      </div>
      <p className="border-t border-site-line pt-6 text-sm text-site-soft" suppressHydrationWarning>© {new Date().getFullYear()} {p.brand}. <T p="copyright" /></p>
    </footer>
  );
}
