"use client";

import type { Props } from "@/lib/types";
import { videoEmbed } from "@/lib/url";
import { A, Btn, Img, T, useSite } from "../context";
import { Icon } from "../icon";

const textAlign: Record<string, string> = { left: "text-left", center: "text-center", right: "text-right" };
const justify: Record<string, string> = { left: "justify-start", center: "justify-center", right: "justify-end" };

export function Heading({ p }: { p: Props }) {
  const size: Record<string, string> = {
    xl: "text-[clamp(2.5rem,9cqi,5.5rem)] leading-[1]",
    lg: "text-[clamp(2rem,7cqi,3.5rem)] leading-[1.05]",
    md: "text-[clamp(1.6rem,5cqi,2.25rem)] leading-[1.12]",
    sm: "text-xl leading-snug",
  };
  return <T p="text" as="h2" className={`s-head text-balance ${size[p.size] ?? size.lg} ${textAlign[p.align]}`} />;
}

export function Text({ p }: { p: Props }) {
  const size: Record<string, string> = { lg: "text-xl", md: "text-base", sm: "text-sm" };
  return <T p="text" as="p" className={`max-w-[68ch] whitespace-pre-line text-pretty leading-relaxed text-site-soft ${size[p.size] ?? "text-base"} ${textAlign[p.align]} ${p.align === "center" ? "mx-auto" : p.align === "right" ? "ml-auto" : ""}`} />;
}

export const Button = ({ p }: { p: Props }) => (
  <div className={`flex ${justify[p.align]}`}><Btn text="label" url="url" kind={p.style} /></div>
);

export function Image({ p }: { p: Props }) {
  return (
    <figure className="flex h-full flex-col gap-3">
      <Img src={p.image} alt={p.alt} className="w-full rounded-(--radius) object-cover" style={p.ratio === "auto" ? undefined : { aspectRatio: p.ratio }} />
      <T p="caption" as="figcaption" className="text-sm text-site-soft" />
    </figure>
  );
}

export function Video({ p }: { p: Props }) {
  const { mode } = useSite();
  const src = videoEmbed(p.url);
  if (!src)
    return mode === "live" ? null : (
      <div className="grid aspect-video place-items-center rounded-(--radius) border border-dashed border-site-line bg-site-surface p-6 text-center text-site-soft">
        Paste a YouTube or Vimeo link in the settings on the right.
      </div>
    );
  return <iframe src={src} title={p.title || "Video"} loading="lazy" allowFullScreen allow="encrypted-media; picture-in-picture; fullscreen" className={`aspect-video w-full rounded-(--radius) ${mode === "edit" ? "pointer-events-none" : ""}`} />;
}

export function Icons({ p }: { p: Props }) {
  return (
    <ul className="flex flex-col gap-4">
      {p.items.map((item: Props, i: number) => (
        <li key={i} className="flex items-start gap-3 text-lg">
          <Icon name={item.icon} className="mt-1 size-5 shrink-0 text-site-accent" />
          <T p={`items.${i}.text`} />
        </li>
      ))}
    </ul>
  );
}

export function Social({ p }: { p: Props }) {
  return (
    <ul className={`flex flex-wrap gap-x-6 gap-y-2 ${justify[p.align]}`}>
      {p.items.map((item: Props, i: number) => (
        <li key={i}><A href={item.url} className="s-underline font-medium"><T p={`items.${i}.label`} /></A></li>
      ))}
    </ul>
  );
}

export const Divider = () => <div className="flex h-full items-center"><hr className="w-full border-site-line" /></div>;
export const Spacer = () => <div className="h-full min-h-6" />;
