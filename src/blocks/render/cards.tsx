"use client";

import { useState, type ReactNode } from "react";
import type { Props } from "@/lib/types";
import { A, Btn, Img, T, trackCursor, useReducedMotion, useSite } from "../context";
import { Icon } from "../icon";

const card = "h-full overflow-hidden rounded-(--radius) bg-site-surface";
const IconMark = ({ name }: { name: string }) => <Icon name={name} className="size-7 text-site-accent" />;
const Title = ({ p = "title", className = "" }: { p?: string; className?: string }) => <T p={p} as="h3" className={`s-head text-balance text-2xl leading-tight ${className}`} />;
const Body = ({ p = "text", className = "text-site-soft" }: { p?: string; className?: string }) => <T p={p} as="p" className={`text-pretty leading-relaxed ${className}`} />;

/** Makes a card clickable only when it has a link. */
function Wrap({ url, className, children }: { url?: string; className: string; children: ReactNode }) {
  return url ? <A href={url} className={`block ${className}`}>{children}</A> : <div className={className}>{children}</div>;
}

export function Feature({ p }: { p: Props }) {
  return (
    <div className={`${card} flex flex-col gap-4 p-7`}>
      <IconMark name={p.icon} />
      <Title />
      <Body />
      {p.link && <A href={p.url} className="s-underline mt-auto self-start pt-2 font-medium"><T p="link" /></A>}
    </div>
  );
}

export function ImageCard({ p }: { p: Props }) {
  return (
    <div className={`${card} group flex flex-col`}>
      <div className="overflow-hidden"><Img src={p.image} className="aspect-[4/3] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transform-none" /></div>
      <div className="flex grow flex-col gap-3 p-6">
        <Title /><Body />
        {p.link && <A href={p.url} className="s-underline mt-auto self-start pt-2 font-medium"><T p="link" /></A>}
      </div>
    </div>
  );
}

export function Spotlight({ p }: { p: Props }) {
  return (
    <div onPointerMove={trackCursor} className={`s-glow ${card} relative flex flex-col gap-4 border border-site-line p-7`}>
      <IconMark name={p.icon} /><Title /><Body />
    </div>
  );
}

export function Tilt({ p }: { p: Props }) {
  const reduced = useReducedMotion();
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType === "touch") return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5;
    const y = (e.clientY - box.top) / box.height - 0.5;
    (e.currentTarget.firstElementChild as HTMLElement).style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 14}deg)`;
  };
  const reset = (e: React.PointerEvent<HTMLDivElement>) => ((e.currentTarget.firstElementChild as HTMLElement).style.transform = "");
  return (
    <div className="h-full" style={{ perspective: 900 }} onPointerMove={move} onPointerLeave={reset}>
      <Wrap url={p.url} className={`${card} transition-transform duration-200 ease-out`}>
        <Img src={p.image} className="aspect-square w-full object-cover" />
        <div className="flex flex-col gap-2 p-6"><Title /><Body /></div>
      </Wrap>
    </div>
  );
}

export function Flip({ p }: { p: Props }) {
  const [open, setOpen] = useState(false);
  const { mode } = useSite();
  return (
    <div className="s-flip h-full min-h-72" data-open={open}>
      <div className="s-flip-inner">
        <div className="s-flip-face flex flex-col gap-4 rounded-(--radius) bg-site-surface p-7">
          <IconMark name={p.icon} />
          <Title className="mt-auto" /><Body />
        </div>
        <div className="s-flip-face s-flip-back flex flex-col gap-4 rounded-(--radius) bg-site-accent p-7 text-site-on-accent">
          <Title p="backTitle" /><Body p="backText" className="opacity-90" />
          {p.cta && <A href={p.ctaUrl} className="mt-auto self-start border-b border-current pb-0.5 font-semibold"><T p="cta" /></A>}
        </div>
      </div>
      <button type="button" className="absolute top-4 right-4 rounded-full border border-current px-3 py-1 text-sm" aria-pressed={open} onClick={() => setOpen(!open)}>
        {open ? "Turn back" : mode === "edit" ? "Edit back" : "Turn over"}
      </button>
    </div>
  );
}

export function Glass({ p }: { p: Props }) {
  return (
    <div className="relative isolate flex h-full min-h-80 items-end overflow-hidden rounded-(--radius) p-4">
      <Img src={p.image} className="absolute inset-0 -z-10 size-full object-cover" />
      <div className="flex w-full flex-col gap-3 rounded-[calc(var(--radius)*.7)] border border-white/25 bg-black/45 p-6 text-white backdrop-blur-xl">
        <Title /><Body className="text-white/85" />
        {p.cta && <A href={p.ctaUrl} className="s-underline self-start font-medium"><T p="cta" /></A>}
      </div>
    </div>
  );
}

export function PlanCard({ prefix = "", plan }: { prefix?: string; plan: Props }) {
  const on = plan.highlight;
  return (
    <div className={`flex h-full flex-col gap-6 rounded-(--radius) p-7 ${on ? "bg-site-accent text-site-on-accent" : "border border-site-line"}`}>
      <div className="flex flex-col gap-2">
        <T p={`${prefix}name`} as="h3" className="text-lg font-semibold" />
        <T p={`${prefix}text`} as="p" className={on ? "opacity-90" : "text-site-soft"} />
      </div>
      <p className="flex flex-wrap items-baseline gap-2">
        <T p={`${prefix}price`} className="s-head text-4xl" />
        <T p={`${prefix}period`} className={on ? "opacity-90" : "text-site-soft"} />
      </p>
      <ul className="flex flex-col gap-3">
        {(plan.items ?? []).map((_: Props, i: number) => (
          <li key={i} className="flex gap-3"><Icon name="check" className="mt-1 size-4 shrink-0" /><T p={`${prefix}items.${i}.text`} /></li>
        ))}
      </ul>
      {plan.cta && (
        <A href={plan.ctaUrl} className="s-btn s-btn-outline mt-auto justify-center" style={on ? { borderColor: "currentColor" } : undefined}><T p={`${prefix}cta`} /></A>
      )}
    </div>
  );
}
export const Pricing = ({ p }: { p: Props }) => <PlanCard plan={p} />;

export function Testimonial({ p }: { p: Props }) {
  return (
    <figure className={`${card} flex flex-col justify-between gap-8 p-7`}>
      <T p="quote" as="blockquote" className="text-pretty text-xl leading-snug" />
      <figcaption className="flex items-center gap-3">
        {p.image && <Img src={p.image} className="size-11 rounded-full object-cover" />}
        <span className="flex flex-col"><T p="name" className="font-semibold" /><T p="role" className="text-sm text-site-soft" /></span>
      </figcaption>
    </figure>
  );
}

export function Profile({ p }: { p: Props }) {
  return (
    <Wrap url={p.url} className="group h-full">
      <div className="overflow-hidden rounded-(--radius)"><Img src={p.image} className="aspect-[3/4] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transform-none" /></div>
      <div className="flex flex-col pt-4"><T p="name" as="h3" className="text-lg font-semibold" /><T p="role" className="text-site-soft" /></div>
    </Wrap>
  );
}
