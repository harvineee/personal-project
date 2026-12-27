"use client";

import { Folder, LayoutGrid, List, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { deleteSite, renameSite } from "@/actions/sites";
import { Confirm, Modal } from "./ui";

type Row = { id: string; name: string; mode: "live" | "development"; isPrimary: boolean; pages: number; drafts: number };

const info = (s: Row) => `${s.pages} ${s.pages === 1 ? "page" : "pages"}${s.drafts ? `, ${s.drafts} draft${s.drafts === 1 ? "" : "s"}` : ""}`;
const Mode = ({ s }: { s: Row }) => <span className={`tag ${s.mode === "live" ? "" : "tag-draft"}`}>{s.mode === "live" ? "Live" : "Development"}</span>;

function Rename({ s }: { s: Row }) {
  return (
    <Modal button="Rename" title="Rename website" className="btn btn-ghost px-2">
      {(close) => (
        <form className="flex flex-col gap-4" action={async (form) => { await renameSite(s.id, String(form.get("name"))); close(); }}>
          <input name="name" className="input" aria-label="Name" defaultValue={s.name} required maxLength={80} autoFocus />
          <div className="flex justify-end"><button className="btn btn-main">Save</button></div>
        </form>
      )}
    </Modal>
  );
}

const Actions = ({ s }: { s: Row }) => (
  <span className="relative z-10 flex items-center">
    <Rename s={s} />
    {!s.isPrimary && <Confirm title={`Delete ${s.name}`} text="This deletes its pages, blog posts, visitor numbers, contacts and emails. It cannot be undone." action={() => deleteSite(s.id)} />}
  </span>
);

export function SiteFolders({ sites }: { sites: Row[] }) {
  const [grid, setGrid] = useState(true);
  const [search, setSearch] = useState("");
  const shown = sites.filter((s) => s.name.toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <label className="relative w-full max-w-xs"><Search className="absolute top-2.5 left-3 size-4 text-soft" aria-hidden /><input className="input pl-9" placeholder="Search websites" aria-label="Search websites" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
        <div className="ml-auto flex">
          <button className={`btn-icon ${grid ? "bg-raised text-fg" : ""}`} aria-label="Show as folders" aria-pressed={grid} onClick={() => setGrid(true)}><LayoutGrid className="size-4" /></button>
          <button className={`btn-icon ${grid ? "" : "bg-raised text-fg"}`} aria-label="Show as list" aria-pressed={!grid} onClick={() => setGrid(false)}><List className="size-4" /></button>
        </div>
      </div>
      {!shown.length && <p className="text-soft">No website matches “{search}”.</p>}
      {grid ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((s) => (
            <li key={s.id} className="group relative pt-3">
              <span aria-hidden className="absolute top-0 left-0 h-8 w-28 rounded-t-xl border border-line bg-raised transition-colors group-hover:border-soft" />
              <div className="card relative flex flex-col gap-5 rounded-tl-none p-5 transition-colors group-hover:border-soft">
                <div className="flex items-start justify-between gap-3"><Folder className="size-9 fill-pick-wash text-pick" strokeWidth={1.5} aria-hidden /><Mode s={s} /></div>
                <div><Link href={`/app/websites/${s.id}`} className="text-base font-semibold after:absolute after:inset-0">{s.name}</Link><p className="text-soft">{info(s)}</p></div>
                <div className="-mx-2 -mb-2 flex justify-end"><Actions s={s} /></div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="card">
          {shown.map((s) => (
            <li key={s.id} className="relative flex items-center gap-3 border-t border-line px-4 py-2 first:border-0 hover:bg-raised">
              <Folder className="size-5 fill-pick-wash text-pick" aria-hidden /><Link href={`/app/websites/${s.id}`} className="grow font-medium after:absolute after:inset-0">{s.name}</Link>
              <span className="text-soft max-sm:hidden">{info(s)}</span><Mode s={s} /><Actions s={s} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
