import { desc, eq } from "drizzle-orm";
import { FileText, ImageIcon, Link2 } from "lucide-react";
import { deleteKitItem } from "@/actions/crm";
import { AddKitItem } from "@/components/crm/kit";
import { Confirm, Empty } from "@/components/ui";
import { db, kitItems } from "@/db";
import { requireSite } from "@/lib/auth";

const ICON = { link: Link2, pdf: FileText, image: ImageIcon };

export default async function KitPage({ params }: { params: Promise<{ siteId: string }> }) {
  const site = await requireSite((await params).siteId);
  const items = await db.select().from(kitItems).where(eq(kitItems.siteId, site.id)).orderBy(desc(kitItems.createdAt));
  return (
    <>
      <div className="flex items-center justify-between gap-4"><p className="max-w-prose text-soft">Guides, pictures and links you offer to visitors. Place them on a page with the “Marketing kit offer” component, or in an email with the block of the same name.</p><AddKitItem siteId={site.id} /></div>
      {items.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map((item) => {
          const Icon = ICON[item.type];
          return (
            <li key={item.id} className="card flex flex-col overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {item.type === "image" ? <img src={item.url} alt="" className="h-36 w-full object-cover" /> : <span className="grid h-36 place-items-center bg-raised text-soft"><Icon className="size-9" strokeWidth={1.5} aria-hidden /></span>}
              <div className="flex grow flex-col gap-1 p-4"><a href={item.url} target="_blank" rel="noreferrer" className="font-semibold hover:underline">{item.name}</a><p className="text-soft">{item.description}</p><div className="mt-auto flex items-center justify-between pt-2"><span className="text-soft">Opened {item.opens} {item.opens === 1 ? "time" : "times"}</span><Confirm title="Delete item" text={`“${item.name}” will stop working on pages and in emails that offer it.`} action={deleteKitItem.bind(null, site.id, item.id)} /></div></div>
            </li>
          );
        })}</ul>
      ) : <Empty title="Your marketing kit is empty"><p>Add a PDF, a JPG or PNG picture, or a website link to give away.</p></Empty>}
    </>
  );
}
