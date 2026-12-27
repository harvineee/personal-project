"use client";

import { ArrowDown, ArrowLeft, ArrowUp, FileText, IndentDecrease, IndentIncrease, Newspaper, PanelTop, Plus, Settings2 } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useTransition } from "react";
import { addPage, deletePage, movePage, savePageSettings, toggleBlogPage } from "@/actions/sites";
import { Confirm, Modal, Submit } from "../ui";

export type SidebarPage = { id: string; title: string; slug: string; path: string; description: string; depth: number; parentId: string | null; isHome: boolean; isBlog: boolean; status: "draft" | "done"; first: boolean; last: boolean };

function PageSettings({ page }: { page: SidebarPage }) {
  const [busy, start] = useTransition();
  return (
    <Modal button={<Settings2 className="size-4" />} label="Page settings" title="Page settings" className="btn-icon size-7">
      {(close) => (
        <div className="flex flex-col gap-4">
          <form className="flex flex-col gap-4" action={async (form) => { await savePageSettings(page.id, { title: String(form.get("title")), slug: String(form.get("slug") ?? ""), description: String(form.get("description")) }); close(); }}>
            <label className="label">Title<input name="title" className="input" defaultValue={page.title} required maxLength={80} /></label>
            {!page.isHome && <label className="label">Address<input name="slug" className="input" defaultValue={page.slug} /></label>}
            <label className="label">Description for Google<textarea name="description" className="input" rows={2} maxLength={300} defaultValue={page.description} /></label>
            <div className="flex justify-end"><Submit>Save</Submit></div>
          </form>
          <div className="flex items-start justify-between gap-4 border-t border-line pt-4">
            <span><span className="font-medium">Blog page</span><br /><span className="text-soft">{page.isBlog ? "This page lists your posts and updates when you publish." : "Turn this page into a list of your blog posts that updates by itself."}</span></span>
            <button type="button" className="btn" disabled={busy} onClick={() => start(async () => { await toggleBlogPage(page.id); close(); })}>{page.isBlog ? "Turn off" : "Turn on"}</button>
          </div>
          {!page.isHome && <div className="flex items-center justify-between border-t border-line pt-4"><span className="text-soft">Pages below it move up one level.</span><Confirm title={`Delete ${page.title}`} text="The page and its design will be gone for good." action={() => deletePage(page.id)} className="btn btn-bad">Delete page</Confirm></div>}
        </div>
      )}
    </Modal>
  );
}

export function Sidebar({ siteId, siteName, pages, activeId }: { siteId: string; siteName: string; pages: SidebarPage[]; activeId: string }) {
  const root = `/app/websites/${siteId}`;
  const menu = usePathname().endsWith("/builder/menu");
  const [busy, start] = useTransition();
  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-line bg-panel" aria-label="Pages">
      <div className="flex flex-col gap-1 border-b border-line p-3">
        <Link href={root} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-soft hover:bg-raised hover:text-fg"><ArrowLeft className="size-4" />Back to {siteName}</Link>
        <Link href={`${root}/builder/menu`} aria-current={menu ? "page" : undefined} className={`flex items-center gap-2 rounded-md px-2 py-1.5 font-medium ${menu ? "bg-pick-wash text-pick" : "hover:bg-raised"}`}><PanelTop className="size-4" />Navigation menu</Link>
      </div>
      <h2 className="px-5 pt-4 pb-2 text-soft">Pages</h2>
      <ul className={`flex min-h-0 grow flex-col gap-0.5 overflow-y-auto px-3 pb-3 ${busy ? "opacity-60" : ""}`}>
        {pages.map((page) => {
          const on = !menu && page.id === activeId;
          const Glyph = page.isBlog ? Newspaper : FileText;
          const go = (to: "up" | "down" | "in" | "out") => () => start(() => movePage(page.id, to));
          return (
            <li key={page.id} style={{ paddingLeft: page.depth * 16 }}>
              <div className={`rounded-md ${on ? "bg-pick-wash" : "hover:bg-raised"}`}>
                <div className="flex items-center">
                  <Link href={`${root}/builder/${page.id}`} aria-current={on ? "page" : undefined} className="flex min-w-0 grow items-center gap-2 py-1.5 pl-2"><Glyph className={`size-4 shrink-0 ${on ? "text-pick" : "text-soft"}`} aria-hidden /><span className="truncate font-medium">{page.title}</span>{page.status === "draft" && <span className="tag tag-draft px-1.5">Draft</span>}</Link>
                  {on && <PageSettings page={page} />}
                </div>
                {on && !page.isHome && (
                  <div className="flex pb-1 pl-6">
                    <button type="button" className="btn-icon size-7" aria-label="Move page up" title="Move up" disabled={page.first} onClick={go("up")}><ArrowUp className="size-4" /></button>
                    <button type="button" className="btn-icon size-7" aria-label="Move page down" title="Move down" disabled={page.last} onClick={go("down")}><ArrowDown className="size-4" /></button>
                    <button type="button" className="btn-icon size-7" aria-label="Put under the page above" title="Put under the page above" disabled={page.first} onClick={go("in")}><IndentIncrease className="size-4" /></button>
                    <button type="button" className="btn-icon size-7" aria-label="Move out one level" title="Move out one level" disabled={!page.parentId} onClick={go("out")}><IndentDecrease className="size-4" /></button>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <div className="border-t border-line p-3">
        <Modal button={<><Plus className="size-4" />Add page</>} title="Add page" className="btn w-full">
          <form className="flex flex-col gap-4" action={(form) => addPage(siteId, String(form.get("title")), String(form.get("parent")) || null)}>
            <label className="label">Title<input name="title" className="input" required maxLength={80} autoFocus placeholder="About us" /></label>
            <label className="label">Place under<select name="parent" className="input font-normal"><option value="">Top level</option>{pages.filter((p) => !p.isHome).map((p) => <option key={p.id} value={p.id}>{"  ".repeat(p.depth)}{p.title}</option>)}</select></label>
            <div className="flex justify-end"><Submit>Add page</Submit></div>
          </form>
        </Modal>
      </div>
    </aside>
  );
}
