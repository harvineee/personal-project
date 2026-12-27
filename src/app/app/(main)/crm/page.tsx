import { count, eq, isNull, sql } from "drizzle-orm";
import { Folder } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Empty } from "@/components/ui";
import { contacts, db, sites } from "@/db";
import { requireOwner } from "@/lib/auth";

export const metadata: Metadata = { title: "CRM" };

export default async function CrmPage() {
  const owner = await requireOwner();
  const rows = await db
    .select({ id: sites.id, name: sites.name, contacts: count(contacts.id), subscribers: sql<number>`count(*) filter (where ${contacts.newsletter} and ${isNull(contacts.unsubscribedAt)})::int` })
    .from(sites).leftJoin(contacts, eq(contacts.siteId, sites.id)).where(eq(sites.ownerId, owner.id)).groupBy(sites.id).orderBy(sites.name);
  return (
    <>
      <div><h1 className="text-2xl font-semibold tracking-tight">CRM</h1><p className="text-soft">Each website has its own contacts, emails and pipeline. Choose one to open.</p></div>
      {rows.length ? (
        <ul className="card">{rows.map((s) => (
          <li key={s.id} className="border-t border-line first:border-0"><Link href={`/app/crm/${s.id}`} className="flex items-center gap-3 px-5 py-4 hover:bg-raised"><Folder className="size-5 fill-pick-wash text-pick" aria-hidden /><span className="grow text-base font-semibold">{s.name}</span><span className="text-soft tabular-nums">{s.contacts} contacts</span><span className="w-32 text-right text-soft tabular-nums max-sm:hidden">{s.subscribers} subscribers</span></Link></li>
        ))}</ul>
      ) : <Empty title="No websites yet"><p>Create a website first. Its forms will fill this CRM.</p><Link href="/app/websites" className="btn">Go to Websites</Link></Empty>}
    </>
  );
}
