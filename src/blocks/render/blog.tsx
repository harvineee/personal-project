"use client";

import { useState } from "react";
import type { Props } from "@/lib/types";
import { A, Img, useSite, type PublicPost } from "../context";
import { postDate } from "../post-date";

function Post({ post, big }: { post: PublicPost; big?: boolean }) {
  return (
    <A href={`/${post.slug}`} className={`group flex flex-col gap-5 ${big ? "@3xl:col-span-full @3xl:grid @3xl:grid-cols-[1.4fr_1fr] @3xl:items-end @3xl:gap-10" : ""}`}>
      <span className="overflow-hidden rounded-(--radius)"><Img src={post.cover || "/art/6.svg"} className={`w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transform-none ${big ? "aspect-[16/10]" : "aspect-[4/3]"}`} /></span>
      <span className="flex flex-col gap-2">
        <span className="text-sm text-site-soft">{[post.category, postDate(post.publishedAt)].filter(Boolean).join(", ")}</span>
        <span className={`s-head text-balance ${big ? "text-[clamp(2rem,4.5cqi,3.5rem)] leading-[1.05]" : "text-2xl leading-tight"}`}>{post.title}</span>
        <span className="line-clamp-3 text-site-soft">{post.excerpt}</span>
      </span>
    </A>
  );
}

export function BlogList({ p }: { p: Props }) {
  const { posts } = useSite();
  const [category, setCategory] = useState("");
  const categories = [...new Set(posts.map((post) => post.category).filter(Boolean))];
  const shown = posts.filter((post) => !category || post.category === category).slice(0, p.limit || 24);
  return (
    <div className="flex flex-col gap-10">
      {p.filter && categories.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {["", ...categories].map((c) => <button key={c} type="button" aria-pressed={c === category} onClick={() => setCategory(c)} className={`rounded-full border px-4 py-1.5 text-sm ${c === category ? "border-site-fg bg-site-fg text-site-bg" : "border-site-line hover:border-site-fg"}`}>{c || "All"}</button>)}
        </div>
      )}
      {shown.length === 0 ? <p className="rounded-(--radius) bg-site-surface p-10 text-center text-site-soft">New articles will appear here as soon as they are published.</p>
        : p.layout === "list" ? (
          <ul className="border-t border-site-line">
            {shown.map((post) => (
              <li key={post.slug} className="border-b border-site-line"><A href={`/${post.slug}`} className="group flex flex-col gap-1 py-6 @2xl:flex-row @2xl:items-baseline @2xl:justify-between @2xl:gap-8"><span className="s-head text-2xl transition-transform duration-300 group-hover:translate-x-2">{post.title}</span><span className="shrink-0 text-sm text-site-soft">{postDate(post.publishedAt)}</span></A></li>
            ))}
          </ul>
        ) : (
          <div className="grid gap-x-6 gap-y-14 @xl:grid-cols-2 @4xl:grid-cols-3">
            {shown.map((post, i) => <Post key={post.slug} post={post} big={i === 0 && p.layout === "featured"} />)}
          </div>
        )}
    </div>
  );
}
