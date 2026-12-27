import "server-only";
import { randomInt } from "node:crypto";
import { eq } from "drizzle-orm";
import { fields, pages, sites, stages, type Tx } from "@/db";
import { defaultComingSoon, defaultFields, defaultNav, defaultStages, defaultTheme, emptyPage } from "./defaults";
import { slugify } from "./url";

/** Creates a website with a homepage, starter fields and a starter pipeline. */
export async function createSite(tx: Tx, ownerId: string, name: string) {
  const base = slugify(name) || "site";
  const [taken] = await tx.select({ id: sites.id }).from(sites).where(eq(sites.slug, base));
  const slug = taken ? `${base}-${randomInt(1000, 9999)}` : base;
  const [site] = await tx
    .insert(sites)
    .values({ ownerId, name, slug, theme: defaultTheme, nav: defaultNav(name), comingSoon: defaultComingSoon(name) })
    .returning();
  await tx.insert(pages).values({ siteId: site.id, title: "Homepage", slug: "", isHome: true, content: emptyPage });
  await tx.insert(fields).values(defaultFields.map((f, position) => ({ ...f, siteId: site.id, position })));
  await tx.insert(stages).values(defaultStages.map((stage, position) => ({ name: stage, siteId: site.id, position })));
  return site;
}
