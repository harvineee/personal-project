import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { PostEditor } from "@/components/post-editor";
import { db, posts } from "@/db";
import { isUuid, requireSite } from "@/lib/auth";
import { publicBase } from "@/lib/public-site";

export default async function PostPage({ params }: { params: Promise<{ siteId: string; postId: string }> }) {
  const { siteId, postId } = await params;
  const site = await requireSite(siteId);
  const [post] = isUuid(postId) ? await db.select().from(posts).where(and(eq(posts.id, postId), eq(posts.siteId, site.id))) : [];
  if (!post) redirect(`/app/websites/${site.id}/blog`);
  return <PostEditor key={post.id} post={post} base={publicBase(site)} live={site.mode === "live"} />;
}
