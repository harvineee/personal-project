"use client";

import { useEffect, useState } from "react";
import type { Props } from "@/lib/types";
import { Btn, Img, T, trackCursor, useReducedMotion } from "../context";

const Buttons = ({ p, center }: { p: Props; center?: boolean }) =>
  p.cta || p.cta2 ? (
    <div className={`flex flex-wrap gap-3 ${center ? "justify-center" : ""}`}>
      <Btn text="cta" url="ctaUrl" />
      <Btn text="cta2" url="cta2Url" kind="outline" />
    </div>
  ) : null;

export function HeroAurora({ p }: { p: Props }) {
  return (
    <div className="relative isolate flex h-full min-h-[34rem] items-center justify-center overflow-hidden px-6 py-24 text-center">
      <div aria-hidden className="s-aurora absolute inset-0 -z-10"><i /><i /><i /></div>
      <div className="flex max-w-5xl flex-col items-center gap-7">
        <T p="title" as="h1" className="s-head text-balance text-[clamp(2.6rem,7cqi,5.75rem)] leading-[1]" />
        <T p="text" as="p" className="max-w-[52ch] text-pretty text-lg text-site-soft @3xl:text-xl" />
        <Buttons p={p} center />
      </div>
    </div>
  );
}

export function HeroSplit({ p }: { p: Props }) {
  return (
    <div className="grid h-full items-center gap-10 @3xl:grid-cols-[1.15fr_1fr] @3xl:gap-16">
      <div className={`flex flex-col gap-7 ${p.flip ? "@3xl:order-2" : ""}`}>
        <T p="title" as="h1" className="s-head text-balance text-[clamp(2.5rem,6cqi,5rem)] leading-[1.02]" />
        <T p="text" as="p" className="max-w-[48ch] text-pretty text-lg text-site-soft" />
        <Buttons p={p} />
      </div>
      <Img src={p.image} className="aspect-[4/5] max-h-[40rem] w-full rounded-(--radius) object-cover" />
    </div>
  );
}

export function HeroSpotlight({ p }: { p: Props }) {
  return (
    <div onPointerMove={trackCursor} className="s-spotlight relative isolate flex h-full min-h-[36rem] items-end overflow-hidden px-6 py-16 @3xl:px-16 @3xl:py-20">
      <div className="flex w-full flex-col gap-8 @4xl:flex-row @4xl:items-end @4xl:justify-between">
        <T p="title" as="h1" className="s-head max-w-[18ch] text-balance text-[clamp(2.75rem,8cqi,6.5rem)] leading-[.96]" />
        <div className="flex max-w-sm flex-col gap-6">
          <T p="text" as="p" className="text-pretty text-lg text-site-soft" />
          <Buttons p={p} />
        </div>
      </div>
    </div>
  );
}

export function HeroWords({ p }: { p: Props }) {
  const words: { text: string }[] = p.words?.length ? p.words : [{ text: "" }];
  const [index, setIndex] = useState(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced || words.length < 2) return;
    const timer = setInterval(() => setIndex((i) => i + 1), 2400);
    return () => clearInterval(timer);
  }, [reduced, words.length]);
  const active = index % words.length;
  return (
    <div className="flex h-full flex-col justify-center gap-8">
      <h1 className="s-head text-[clamp(2.75rem,8.5cqi,7rem)] leading-[1.02]">
        <T p="title" as="span" className="block" />
        <span className="grid text-site-accent">
          {words.map((word, i) => (
            <span
              key={i}
              aria-hidden={i !== active}
              className="col-start-1 row-start-1 transition-[opacity,translate,filter] duration-500 ease-out motion-reduce:transition-none"
              style={{ opacity: i === active ? 1 : 0, translate: i === active ? "0 0" : "0 .35em", filter: i === active ? "none" : "blur(8px)" }}
            >
              {word.text}
            </span>
          ))}
        </span>
      </h1>
      <T p="text" as="p" className="max-w-[48ch] text-lg text-site-soft" />
      <Buttons p={p} />
    </div>
  );
}

export function HeroImage({ p }: { p: Props }) {
  return (
    <div className="relative isolate flex h-full min-h-[38rem] items-end overflow-hidden text-white">
      <Img src={p.image} className="s-slow-zoom absolute inset-0 -z-20 size-full object-cover" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-black/80 via-black/35 to-black/5" />
      <div className="flex w-full max-w-5xl flex-col gap-6 px-6 py-14 @3xl:px-16 @3xl:py-20">
        <T p="title" as="h1" className="s-head text-balance text-[clamp(2.6rem,7cqi,6rem)] leading-[1]" />
        <T p="text" as="p" className="max-w-[48ch] text-lg text-white/85" />
        <div><Btn text="cta" url="ctaUrl" /></div>
      </div>
    </div>
  );
}
