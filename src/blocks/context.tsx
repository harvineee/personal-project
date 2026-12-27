"use client";

import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from "react";
import { safeUrl, siteHref } from "@/lib/url";
import type { Props } from "@/lib/types";
import type { FieldType } from "@/db/schema";

export type PublicField = { id: string; key: string; label: string; type: FieldType; options: string[] };
export type PublicPost = { slug: string; title: string; excerpt: string; category: string; cover: string; publishedAt: string | null };
export type PublicKit = { id: string; name: string; type: "link" | "pdf" | "image" };

export type SiteData = {
  siteId: string;
  siteName: string;
  /** Put in front of internal links: "", "/s/my-site" or "/preview/<id>". */
  base: string;
  mode: "edit" | "preview" | "live";
  fields: PublicField[];
  posts: PublicPost[];
  kit: PublicKit[];
};

const SiteCtx = createContext<SiteData | null>(null);
export const SiteProvider = SiteCtx.Provider;
export function useSite() {
  const site = useContext(SiteCtx);
  if (!site) throw new Error("Blocks must be inside a SiteProvider");
  return site;
}

type BlockCtxValue = { props: Props; setProp?: (path: string, value: unknown) => void };
export const BlockCtx = createContext<BlockCtxValue>({ props: {} });

const read = (props: Props, path: string) => path.split(".").reduce<any>((value, key) => value?.[key], props);

/** Returns a copy of `props` with the value at a dotted path replaced. */
export function writePath(props: Props, path: string, value: unknown): Props {
  const copy = structuredClone(props);
  const keys = path.split(".");
  const last = keys.pop()!;
  const target = keys.reduce<any>((obj, key) => obj?.[key], copy);
  if (target) target[last] = value;
  return copy;
}

/** Text from the block's settings. In the builder it can be edited right on the page. */
export function T({ p, as: Tag = "span", className, style }: { p: string; as?: ElementType; className?: string; style?: CSSProperties }) {
  const { props, setProp } = useContext(BlockCtx);
  const value = String(read(props, p) ?? "");
  if (!setProp) return value ? <Tag className={className} style={style}>{value}</Tag> : null;
  return (
    <Tag
      key={value}
      className={`${className ?? ""} cms-editable`}
      style={style}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      data-placeholder="Type here"
      onBlur={(e: React.FocusEvent<HTMLElement>) => {
        const next = e.currentTarget.innerText.replace(/\n$/, "");
        if (next !== value) setProp(p, next);
      }}
      onKeyDown={(e: React.KeyboardEvent<HTMLElement>) => {
        e.stopPropagation();
        if (e.key === "Escape") e.currentTarget.blur();
      }}
    >
      {value}
    </Tag>
  );
}

export function A({ href, className, children, label, style }: { href: unknown; className?: string; children: ReactNode; label?: string; style?: CSSProperties }) {
  const { base, mode } = useSite();
  const url = siteHref(href, base);
  const outside = /^https?:/i.test(url);
  return (
    <a
      href={url}
      style={style}
      className={className}
      aria-label={label}
      {...(outside ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      onClick={mode === "edit" ? (e) => e.preventDefault() : undefined}
    >
      {children}
    </a>
  );
}

export function Btn({ text, url, kind = "solid" }: { text: string; url: string; kind?: "solid" | "outline" | "link" }) {
  const { props, setProp } = useContext(BlockCtx);
  if (!read(props, text) && !setProp) return null;
  if (!read(props, text)) return null;
  return (
    <A href={read(props, url)} className={`s-btn s-btn-${kind}`}>
      <T p={text} />
    </A>
  );
}

export function Img({ src, alt = "", className, style }: { src: unknown; alt?: string; className?: string; style?: CSSProperties }) {
  const url = safeUrl(src);
  if (!url) return <div className={`bg-site-surface ${className ?? ""}`} style={style} aria-hidden />;
  // Owners can use any image address, so this stays a plain img instead of next/image.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={alt} loading="lazy" decoding="async" className={className} style={style} />;
}

export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

/** True once the element has scrolled into view. */
export function useSeen<E extends HTMLElement>(margin = "0px 0px -12% 0px") {
  const ref = useRef<E>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && setSeen(true), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [seen, margin]);
  return [ref, seen] as const;
}

/** 0 when the element enters at the bottom of the window, 1 when it leaves at the top. */
export function useScrollProgress<E extends HTMLElement>(onProgress: (value: number, el: E) => void) {
  const ref = useRef<E>(null);
  const latest = useRef(onProgress);
  latest.current = onProgress;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const value = (innerHeight - box.top) / (innerHeight + box.height);
      latest.current(Math.min(1, Math.max(0, value)), el);
    };
    const queue = () => (frame ||= requestAnimationFrame(measure));
    measure();
    // Capture also catches the builder canvas, which scrolls inside its own panel.
    addEventListener("scroll", queue, { passive: true, capture: true });
    addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", queue, { capture: true });
      removeEventListener("resize", queue);
    };
  }, []);
  return ref;
}

/** Writes the cursor position to --mx and --my for glow effects. */
export const trackCursor = (e: React.PointerEvent<HTMLElement>) => {
  const box = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - box.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - box.top}px`);
};
