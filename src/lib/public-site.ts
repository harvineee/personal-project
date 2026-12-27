import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { cache } from "react";
import { db, fields, kitItems, pages, posts, sites } from "@/db";
import type { SiteData } from "@/blocks/context";
import { pagePath } from "./pages";

export type Site = typeof sites.$inferSelect;

export const siteBySlug = cache(async (slug: string) => (await db.select().from(sites).where(eq(sites.slug, slug)))[0]);
export const primarySite = cache(async () => (await db.select().from(sites).where(eq(sites.isPrimary, true)))[0]);
export const publicBase = (site: Pick<Site, "isPrimary" | "slug">) => (site.isPrimary ? "" : `/s/${site.slug}`);

/** What components need to know about the website around them. */
export async function siteData(site: Site, mode: SiteData["mode"], base: string): Promise<SiteData> {
  const [fieldRows, postRows, kitRows] = await Promise.all([
    db.select().from(fields).where(eq(fields.siteId, site.id)).orderBy(asc(fields.position)),
    db
      .select({ slug: posts.slug, title: posts.title, excerpt: posts.excerpt, category: posts.category, cover: posts.cover, publishedAt: posts.publishedAt })
      .from(posts)
      .where(and(eq(posts.siteId, site.id), eq(posts.status, "published")))
      .orderBy(desc(posts.publishedAt))
      .limit(100),
    db.select({ id: kitItems.id, name: kitItems.name, type: kitItems.type }).from(kitItems).where(eq(kitItems.siteId, site.id)),
  ]);
  return {
    siteId: site.id, siteName: site.name, base, mode,
    fields: fieldRows.map(({ id, key, label, type, options }) => ({ id, key, label, type, options })),
    posts: postRows.map((p) => ({ ...p, publishedAt: p.publishedAt?.toISOString() ?? null })),
    kit: kitRows,
  };
}

/** Finds the page or blog post at an address inside a website. */
export const resolvePath = cache(async (siteId: string, path: string) => {
  const all = await db.select().from(pages).where(eq(pages.siteId, siteId));
  const page = all.find((p) => pagePath(p, all) === path);
  if (page) return { page };
  const slug = path.slice(1);
  const [post] = slug && !slug.includes("/") ? await db.select().from(posts).where(and(eq(posts.siteId, siteId), eq(posts.slug, slug))) : [];
  return post ? { post } : null;
});

/** The homepage's footer, reused under blog posts. */
export async function siteFooter(siteId: string) {
  const [home] = await db.select({ content: pages.publishedContent }).from(pages).where(and(eq(pages.siteId, siteId), eq(pages.isHome, true)));
  return home?.content?.sections.find((s) => s.blocks.some((b) => b.type === "footer")) ?? null;
}
