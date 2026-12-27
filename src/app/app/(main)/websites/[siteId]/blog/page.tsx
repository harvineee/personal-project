import { desc, eq } from "drizzle-orm";
import { PenLine } from "lucide-react";
import Link from "next/link";
import { addPost, deletePost } from "@/actions/sites";
import { Confirm, Empty, Submit } from "@/components/ui";
import { db, pages, posts } from "@/db";
import { requireSite } from "@/lib/auth";

export default async function BlogPage({ params }: { params: Promise<{ siteId: string }> }) {
  const site = await requireSite((await params).siteId);
  const [rows, sitePages] = await Promise.all([
    db.select({ id: posts.id, title: posts.title, slug: posts.slug, status: posts.status, category: posts.category, updatedAt: posts.updatedAt }).from(posts).where(eq(posts.siteId, site.id)).orderBy(desc(posts.updatedAt)),
    db.select({ isBlog: pages.isBlog }).from(pages).where(eq(pages.siteId, site.id)),
  ]);
  const write = <form action={addPost.bind(null, site.id)}><Submit><PenLine className="size-4" />Write a post</Submit></form>;
  return (
    <>
      <div className="flex items-center justify-between"><h2 className="text-base font-semibold">Blog posts</h2>{write}</div>
      {!sitePages.some((p) => p.isBlog) && <p className="rounded-lg bg-warn-wash px-4 py-3 text-warn">No page shows your posts yet. In the <Link href={`/app/websites/${site.id}/builder`} className="font-medium underline">Website Builder</Link>, open the page you want (for example Insights) and turn on “Blog page” in its page settings.</p>}
      {rows.length ? (
        <div className="card overflow-x-auto"><table className="w-full text-left">
          <thead><tr className="text-soft"><th className="px-4 py-3 font-medium">Title</th><th className="px-4 font-medium">Category</th><th className="px-4 font-medium">Status</th><th className="px-4 font-medium">Last change</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>{rows.map((p) => (
            <tr key={p.id} className="table-row"><td className="px-4 py-3"><Link href={`/app/websites/${site.id}/blog/${p.id}`} className="font-medium hover:underline">{p.title || "Untitled post"}</Link><br /><span className="text-soft">/{p.slug}</span></td><td className="px-4">{p.category}</td><td className="px-4"><span className={`tag ${p.status === "draft" ? "tag-draft" : ""}`}>{p.status === "draft" ? "Draft" : "Published"}</span></td><td className="px-4 whitespace-nowrap text-soft">{p.updatedAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</td><td className="px-2"><Confirm title="Delete post" text={`“${p.title || "Untitled post"}” will be removed from your website.`} action={deletePost.bind(null, p.id)} /></td></tr>
          ))}</tbody>
        </table></div>
      ) : <Empty title="No posts yet"><p>Posts you publish show up on your blog page straight away.</p></Empty>}
    </>
  );
}
