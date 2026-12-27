import { count, eq, sql } from "drizzle-orm";
import { FolderPlus } from "lucide-react";
import type { Metadata } from "next";
import { addSite } from "@/actions/sites";
import { SiteFolders } from "@/components/site-folders";
import { Empty, Modal, Submit } from "@/components/ui";
import { db, pages, sites } from "@/db";
import { requireOwner } from "@/lib/auth";

export const metadata: Metadata = { title: "Websites" };

function NewSite({ main }: { main?: boolean }) {
  return (
    <Modal button={<><FolderPlus className="size-4" />New website</>} title="New website" className={`btn ${main ? "btn-main" : ""}`}>
      <form action={addSite} className="flex flex-col gap-4">
        <label className="label">Name<input name="name" className="input" required maxLength={80} autoFocus placeholder="My company" /></label>
        <div className="flex justify-end"><Submit>Create website</Submit></div>
      </form>
    </Modal>
  );
}

export default async function WebsitesPage() {
  const owner = await requireOwner();
  const rows = await db
    .select({ id: sites.id, name: sites.name, mode: sites.mode, isPrimary: sites.isPrimary, pages: count(pages.id), drafts: sql<number>`count(*) filter (where ${pages.status} = 'draft')::int` })
    .from(sites).leftJoin(pages, eq(pages.siteId, sites.id)).where(eq(sites.ownerId, owner.id)).groupBy(sites.id).orderBy(sites.name);
  return (
    <>
      <div className="flex items-center justify-between"><h1 className="text-2xl font-semibold tracking-tight">Websites</h1><NewSite main /></div>
      {rows.length ? <SiteFolders sites={rows} /> : <Empty title="No websites yet"><p>Each website lives in its own folder with its pages, blog and visitor numbers.</p><NewSite /></Empty>}
    </>
  );
}
