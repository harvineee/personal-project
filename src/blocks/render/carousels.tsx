"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { Props } from "@/lib/types";
import { A, Img, T, useReducedMotion, useSite } from "../context";

const Arrows = ({ go, className = "" }: { go: (step: number) => void; className?: string }) => (
  <div className={`flex gap-2 ${className}`}>
    <button type="button" className="s-round" aria-label="Previous" onClick={() => go(-1)}><ArrowLeft className="size-5" /></button>
    <button type="button" className="s-round" aria-label="Next" onClick={() => go(1)}><ArrowRight className="size-5" /></button>
  </div>
);

/** A native scroll-snap track, so swiping, trackpads and keyboards all work. */
function useTrack(count: number, auto: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotion();
  const { mode } = useSite();

  const go = useCallback((step: number) => {
    const track = ref.current;
    if (!track) return;
    const slides = [...track.children] as HTMLElement[];
    const width = slides[1] ? slides[1].offsetLeft - slides[0].offsetLeft : track.clientWidth;
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    const left = step > 0 && atEnd ? 0 : step < 0 && track.scrollLeft < 4 ? track.scrollWidth : track.scrollLeft + step * width;
    track.scrollTo({ left, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, []);

  useEffect(() => {
    if (!auto || paused || reduced || mode === "edit" || count < 2) return;
    const timer = setInterval(() => go(1), 5000);
    return () => clearInterval(timer);
  }, [auto, paused, reduced, mode, count, go]);

  const events = {
    onScroll: () => {
      const track = ref.current;
      if (track) setIndex(Math.round((track.scrollLeft / Math.max(1, track.scrollWidth)) * count));
    },
    onPointerEnter: () => setPaused(true),
    onPointerLeave: () => setPaused(false),
    onFocus: () => setPaused(true),
    onBlur: () => setPaused(false),
  };
  return { ref, index: Math.min(index, count - 1), go, events };
}

function Track({ innerRef, events, children, label, className = "" }: { innerRef: React.Ref<HTMLDivElement>; events: object; children: ReactNode; label: string; className?: string }) {
  return <div ref={innerRef} role="group" aria-label={label} tabIndex={0} className={`s-track relative flex snap-x snap-mandatory overflow-x-auto ${className}`} {...events}>{children}</div>;
}

export function Images({ p }: { p: Props }) {
  const { ref, index, go, events } = useTrack(p.items.length, p.auto);
  return (
    <div className="relative">
      <Track innerRef={ref} events={events} label="Image carousel" className="rounded-(--radius)">
        {p.items.map((item: Props, i: number) => (
          <figure key={i} className="relative w-full shrink-0 snap-start">
            <Img src={item.image} alt={item.title} className="aspect-[4/3] w-full object-cover @3xl:aspect-[21/10]" />
            {item.title && <figcaption className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 to-transparent p-6 pt-20 pr-32 text-xl font-medium text-white @3xl:text-2xl"><T p={`items.${i}.title`} /></figcaption>}
          </figure>
        ))}
      </Track>
      <div className="absolute right-5 bottom-5 text-white"><Arrows go={go} /></div>
      <p className="sr-only" aria-live="polite">Slide {index + 1} of {p.items.length}</p>
    </div>
  );
}

export function Cards({ p }: { p: Props }) {
  const { ref, go, events } = useTrack(p.items.length, false);
  return (
    <div className="flex flex-col gap-6">
      <Track innerRef={ref} events={events} label="Card carousel" className="gap-5">
        {p.items.map((item: Props, i: number) => (
          <A key={i} href={item.url} className="group flex w-[80cqi] shrink-0 snap-start flex-col gap-4 @xl:w-[42cqi] @4xl:w-[29cqi]">
            <span className="overflow-hidden rounded-(--radius)"><Img src={item.image} className="aspect-[4/5] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transform-none" /></span>
            <span className="flex flex-col gap-1"><T p={`items.${i}.title`} className="s-head text-2xl" /><T p={`items.${i}.text`} className="text-site-soft" /></span>
          </A>
        ))}
      </Track>
      <Arrows go={go} className="justify-end" />
    </div>
  );
}

export function Quotes({ p }: { p: Props }) {
  const { ref, index, go, events } = useTrack(p.items.length, p.auto);
  return (
    <div className="flex flex-col gap-8">
      <Track innerRef={ref} events={events} label="Testimonials">
        {p.items.map((_: Props, i: number) => (
          <figure key={i} className="flex w-full shrink-0 snap-start flex-col gap-8 pr-4">
            <T p={`items.${i}.quote`} as="blockquote" className="s-head max-w-[24ch] text-balance text-[clamp(1.75rem,5cqi,3.75rem)] leading-[1.1]" />
            <figcaption className="flex flex-col"><T p={`items.${i}.name`} className="font-semibold" /><T p={`items.${i}.role`} className="text-site-soft" /></figcaption>
          </figure>
        ))}
      </Track>
      <div className="flex items-center gap-5"><Arrows go={go} /><span className="text-site-soft tabular-nums">{index + 1} / {p.items.length}</span></div>
    </div>
  );
}

export function Coverflow({ p }: { p: Props }) {
  const count = p.items.length;
  const [active, setActive] = useState(Math.floor(count / 2));
  const current = Math.min(active, count - 1);
  const go = (step: number) => setActive((current + step + count) % count);
  return (
    <div className="flex flex-col items-center gap-6 overflow-hidden" role="group" aria-label="Coverflow carousel">
      <div className="relative h-[clamp(16rem,42cqi,30rem)] w-full" style={{ perspective: 1200 }}>
        {p.items.map((item: Props, i: number) => {
          const offset = i - current;
          const far = Math.abs(offset);
          return (
            <button
              key={i} type="button" onClick={() => setActive(i)} aria-label={item.title || `Slide ${i + 1}`} aria-current={offset === 0} tabIndex={far > 2 ? -1 : 0}
              className="absolute top-0 left-1/2 h-full w-[clamp(12rem,36cqi,25rem)] overflow-hidden rounded-(--radius) transition-[transform,opacity] duration-500 ease-out motion-reduce:transition-none"
              style={{ transform: `translateX(calc(-50% + ${offset * 58}%)) translateZ(${-far * 160}px) rotateY(${Math.sign(offset) * -38}deg)`, opacity: far > 2 ? 0 : 1, zIndex: 20 - far }}
            >
              <Img src={item.image} className="size-full object-cover" />
            </button>
          );
        })}
      </div>
      <T key={current} p={`items.${current}.title`} as="p" className="s-head text-2xl" />
      <Arrows go={go} />
    </div>
  );
}

export function Logos({ p }: { p: Props }) {
  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center gap-16 pr-16" aria-hidden={hidden || undefined}>
      {p.items.map((item: Props, i: number) => (
        <li key={i} className="shrink-0">
          {item.image ? <Img src={item.image} alt={item.name} className="h-9 w-auto object-contain" /> : <span className="s-head text-2xl whitespace-nowrap text-site-soft">{item.name}</span>}
        </li>
      ))}
    </ul>
  );
  return <div className="s-marquee s-fade-x" style={{ "--speed": `${p.speed || 30}s` } as React.CSSProperties}>{row(false)}{row(true)}{row(true)}</div>;
}
