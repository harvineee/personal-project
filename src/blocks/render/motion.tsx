"use client";

import { useEffect, useState } from "react";
import type { Props } from "@/lib/types";
import { Img, T, useScrollProgress, useSite } from "../context";

export function RunningText({ p }: { p: Props }) {
  const one = <span className="shrink-0 pr-[.35em]">{p.text}<span className="text-site-accent"> / </span></span>;
  return (
    <div className="s-marquee s-head text-[clamp(3.5rem,13cqi,11rem)] leading-[1.1]" style={{ "--speed": `${p.speed || 24}s`, ...(p.outline ? { WebkitTextStroke: "2px currentColor", WebkitTextFillColor: "transparent" } : {}) } as React.CSSProperties}>
      <span className="flex shrink-0">{one}</span>
      {[1, 2, 3].map((i) => <span key={i} aria-hidden className="flex shrink-0">{one}</span>)}
    </div>
  );
}

export function ScrollText({ p }: { p: Props }) {
  const { mode } = useSite();
  const words = String(p.text).split(/\s+/);
  const ref = useScrollProgress<HTMLParagraphElement>((v, el) => {
    const lit = ((v - 0.2) / 0.45) * words.length;
    [...el.children].forEach((word, i) => ((word as HTMLElement).style.opacity = i < lit ? "1" : "0.18"));
  });
  const className = "s-head text-[clamp(1.75rem,5cqi,3.75rem)] leading-[1.15]";
  if (mode === "edit") return <T p="text" as="p" className={className} />;
  return (
    <p ref={ref} className={className}>
      {words.map((word, i) => <span key={i} className="transition-opacity duration-300 motion-reduce:opacity-100!">{word} </span>)}
    </p>
  );
}

export function StackedCards({ p }: { p: Props }) {
  return (
    <div className="flex flex-col gap-8">
      {p.items.map((item: Props, i: number) => (
        <article key={i} className="sticky grid min-h-[24rem] overflow-hidden rounded-(--radius) border border-site-line bg-site-surface @3xl:grid-cols-2" style={{ top: `calc(6rem + ${i * 1.25}rem)` }}>
          <div className="flex flex-col justify-end gap-3 p-8 @3xl:p-12">
            <T p={`items.${i}.title`} as="h3" className="s-head text-balance text-[clamp(2rem,5cqi,3.5rem)] leading-[1.02]" />
            <T p={`items.${i}.text`} as="p" className="max-w-[40ch] text-lg text-site-soft" />
          </div>
          <Img src={item.image} className="size-full max-h-[30rem] object-cover" />
        </article>
      ))}
    </div>
  );
}

export function ZoomImage({ p }: { p: Props }) {
  const ref = useScrollProgress<HTMLDivElement>((v, el) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const k = Math.min(1, v / 0.5);
    el.style.setProperty("--inset", `${(1 - k) * 22}%`);
  });
  return (
    <div ref={ref} className="relative isolate grid h-full min-h-[70vh] place-items-center overflow-hidden text-white" style={{ clipPath: "inset(calc(var(--inset,0%)*.6) var(--inset,0%) round var(--radius))" }}>
      <Img src={p.image} className="absolute inset-0 -z-20 size-full object-cover" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-black/35" />
      <T p="title" as="h2" className="s-head px-6 text-center text-[clamp(2.5rem,9cqi,7.5rem)] leading-none" />
    </div>
  );
}

export function Countdown({ p }: { p: Props }) {
  const target = p.date ? new Date(`${p.date}T00:00:00`).getTime() : 0;
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const left = now && target ? Math.max(0, target - now) : 0;
  const parts: [number, string][] = [[Math.floor(left / 864e5), "days"], [Math.floor(left / 36e5) % 24, "hours"], [Math.floor(left / 6e4) % 60, "minutes"], [Math.floor(left / 1000) % 60, "seconds"]];
  if (now && target && left === 0) return <T p="done" as="p" className="s-head text-[clamp(2rem,7cqi,4rem)]" />;
  return (
    <div className="flex flex-col gap-5">
      <T p="title" as="p" className="text-xl text-site-soft" />
      <div role="timer" className="flex flex-wrap gap-x-10 gap-y-4">
        {parts.map(([value, unit]) => <div key={unit} className="flex flex-col"><span className="s-head text-[clamp(2.75rem,10cqi,5.5rem)] leading-none tabular-nums">{String(value).padStart(2, "0")}</span><span className="text-site-soft">{unit}</span></div>)}
      </div>
    </div>
  );
}
