import "server-only";
import { eq } from "drizzle-orm";
import { cache } from "react";
import { db, pages } from "@/db";
import type { SidebarPage } from "@/components/builder/sidebar";
import { requireSite } from "@/lib/auth";
import { pagePath, pageTree } from "@/lib/pages";
import { siteData } from "@/lib/public-site";

/** Everything the builder screens share. */
export const loadBuilder = cache(async (siteId: string) => {
  const site = await requireSite(siteId);
  const [rows, data] = await Promise.all([db.select().from(pages).where(eq(pages.siteId, site.id)), siteData(site, "edit", "")]);
  const tree = pageTree(rows);
  const sidebar: SidebarPage[] = tree.map(({ page: p, depth }) => {
    const siblings = tree.filter((t) => t.page.parentId === p.parentId && !t.page.isHome);
    return {
      id: p.id, title: p.title, slug: p.slug, path: pagePath(p, rows), description: p.description, depth, parentId: p.parentId,
      isHome: p.isHome, isBlog: p.isBlog, status: p.status, first: siblings[0]?.page.id === p.id, last: siblings.at(-1)?.page.id === p.id,
    };
  });
  return { site, rows, data, sidebar, sitePages: sidebar.map(({ title, path }) => ({ title, path })) };
});
