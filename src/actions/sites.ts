"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { BLOCKS } from "@/blocks/meta";
import { db, pages, posts, sites } from "@/db";
import { requireOwner, requireSite } from "@/lib/auth";
import { blogPage, emptyPage, solo } from "@/lib/defaults";
import { pageTree } from "@/lib/pages";
import { cleanHtml } from "@/lib/sanitize";
import { createSite } from "@/lib/sites";
import { FONTS, PALETTES, isHex } from "@/lib/theme";
import { slugify } from "@/lib/url";
import type { PageContent } from "@/lib/types";

const RESERVED = new Set(["app", "api", "s", "t", "files", "preview", "login", "signup", "setup", "unsubscribe", "art", "_next", "favicon.ico"]);
const name = z.string().trim().min(1, "Enter a name.").max(80);
const refresh = () => revalidatePath("/", "layout");

export async function addSite(form: FormData) {
  const owner = await requireOwner();
  const parsed = name.safeParse(form.get("name"));
  if (!parsed.success) return;
  const site = await db.transaction((tx) => createSite(tx, owner.id, parsed.data));
  refresh();
  redirect(`/app/websites/${site.id}/builder`);
}

export async function renameSite(siteId: string, value: string) {
  const site = await requireSite(siteId);
  await db.update(sites).set({ name: name.parse(value) }).where(eq(sites.id, site.id));
  refresh();
}

export async function saveSlug(siteId: string, value: string): Promise<{ error?: string; slug?: string }> {
  const site = await requireSite(siteId);
  const slug = slugify(value);
  if (!slug) return { error: "Use letters or numbers for the address." };
  const [taken] = await db.select({ id: sites.id }).from(sites).where(and(eq(sites.slug, slug), ne(sites.id, site.id)));
  if (taken) return { error: "That address is taken. Try another." };
  await db.update(sites).set({ slug }).where(eq(sites.id, site.id));
  refresh();
  return { slug };
}

export async function deleteSite(siteId: string) {
  const site = await requireSite(siteId);
  if (!site.isPrimary) await db.delete(sites).where(eq(sites.id, site.id));
  refresh();
  redirect("/app/websites");
}

export async function saveMode(siteId: string, mode: "live" | "development") {
  const site = await requireSite(siteId);
  await db.update(sites).set({ mode: z.enum(["live", "development"]).parse(mode) }).where(eq(sites.id, site.id));
  refresh();
}

const comingSoonSchema = z.object({
  design: z.enum(["aurora", "editorial", "countdown", "split"]),
  title: z.string().max(160), message: z.string().max(500),
  launchDate: z.union([z.literal(""), z.iso.date()]), collectEmails: z.boolean(),
});
export async function saveComingSoon(siteId: string, value: z.infer<typeof comingSoonSchema>) {
  const site = await requireSite(siteId);
  await db.update(sites).set({ comingSoon: comingSoonSchema.parse(value) }).where(eq(sites.id, site.id));
  refresh();
}

const short = z.string().max(300);
const navSchema = z.object({
  design: z.enum(["classic", "centered", "pill", "split", "bold"]),
  logoText: short, logoUrl: short, sticky: z.boolean(), ctaLabel: short, ctaUrl: short,
  items: z.array(z.object({ id: short, label: short, url: short, children: z.array(z.object({ id: short, label: short, url: short })).max(20) })).max(20),
});
export async function saveNav(siteId: string, value: z.infer<typeof navSchema>) {
  const site = await requireSite(siteId);
  await db.update(sites).set({ nav: navSchema.parse(value) }).where(eq(sites.id, site.id));
  refresh();
}

const themeSchema = z.object({
  palette: z.string().refine((v) => v in PALETTES), font: z.string().refine((v) => v in FONTS),
  radius: z.enum(["sharp", "soft", "round"]), accent: z.string().refine(isHex).optional(),
});
export async function saveTheme(siteId: string, value: z.infer<typeof themeSchema>) {
  const site = await requireSite(siteId);
  await db.update(sites).set({ theme: themeSchema.parse(value) }).where(eq(sites.id, site.id));
  refresh();
}

/* Pages */

async function requirePage(pageId: string) {
  const [page] = await db.select().from(pages).where(eq(pages.id, z.uuid().parse(pageId)));
  if (!page) redirect("/app/websites");
  await requireSite(page.siteId);
  return page;
}

/** Makes an address unique among pages and blog posts, which share the same website. */
async function freeSlug(siteId: string, wanted: string, except?: string) {
  const [pageRows, postRows] = await Promise.all([
    db.select({ id: pages.id, slug: pages.slug }).from(pages).where(eq(pages.siteId, siteId)),
    db.select({ id: posts.id, slug: posts.slug }).from(posts).where(eq(posts.siteId, siteId)),
  ]);
  const taken = new Set([...pageRows, ...postRows].filter((r) => r.id !== except).map((r) => r.slug));
  const base = slugify(wanted) || "page";
  let slug = base;
  for (let i = 2; taken.has(slug) || RESERVED.has(slug); i++) slug = `${base}-${i}`;
  return slug;
}

export async function addPage(siteId: string, title: string, parentId: string | null) {
  const site = await requireSite(siteId);
  const clean = name.parse(title);
  const all = await db.select({ id: pages.id }).from(pages).where(eq(pages.siteId, site.id));
  const parent = all.some((p) => p.id === parentId) ? parentId : null;
  const [page] = await db
    .insert(pages)
    .values({ siteId: site.id, parentId: parent, title: clean, slug: await freeSlug(site.id, clean), position: all.length, content: emptyPage })
    .returning({ id: pages.id });
  refresh();
  redirect(`/app/websites/${site.id}/builder/${page.id}`);
}

export async function savePageSettings(pageId: string, value: { title: string; slug: string; description: string }) {
  const page = await requirePage(pageId);
  const data = z.object({ title: name, slug: z.string().max(100), description: z.string().max(300) }).parse(value);
  await db
    .update(pages)
    .set({ title: data.title, description: data.description, slug: page.isHome ? "" : await freeSlug(page.siteId, data.slug || data.title, page.id) })
    .where(eq(pages.id, page.id));
  refresh();
}

/** Moves a page among its neighbours, under the page above it, or back out one level. */
export async function movePage(pageId: string, to: "up" | "down" | "in" | "out") {
  const page = await requirePage(pageId);
  if (page.isHome) return;
  await db.transaction(async (tx) => {
    const all = await tx.select().from(pages).where(eq(pages.siteId, page.siteId)).for("update");
    const group = (parentId: string | null) => pageTree(all).map((t) => t.page).filter((p) => p.parentId === parentId && !p.isHome);
    const siblings = group(page.parentId);
    const index = siblings.findIndex((p) => p.id === page.id);
    const save = (list: { id: string }[], parentId: string | null) =>
      Promise.all(list.map((p, position) => tx.update(pages).set({ position: position + 1, parentId }).where(eq(pages.id, p.id))));
    if (to === "up" || to === "down") {
      const other = index + (to === "up" ? -1 : 1);
      if (!siblings[other]) return;
      [siblings[index], siblings[other]] = [siblings[other], siblings[index]];
      await save(siblings, page.parentId);
    } else if (to === "in") {
      const above = siblings[index - 1];
      if (above) await save([...group(above.id), page], above.id);
    } else if (page.parentId) {
      const parent = all.find((p) => p.id === page.parentId)!;
      const outer = group(parent.parentId);
      outer.splice(outer.findIndex((p) => p.id === parent.id) + 1, 0, page);
      await save(outer, parent.parentId);
    }
  });
  refresh();
}

export async function deletePage(pageId: string) {
  const page = await requirePage(pageId);
  if (page.isHome) return;
  await db.transaction(async (tx) => {
    await tx.update(pages).set({ parentId: page.parentId }).where(eq(pages.parentId, page.id));
    await tx.delete(pages).where(eq(pages.id, page.id));
  });
  refresh();
  redirect(`/app/websites/${page.siteId}/builder`);
}

export async function toggleBlogPage(pageId: string) {
  const page = await requirePage(pageId);
  const isBlog = !page.isBlog;
  const has = (content: PageContent) => content.sections.some((s) => s.blocks.some((b) => b.type === "blog-list"));
  let content = page.content;
  if (isBlog && !content.sections.length) content = blogPage(page.title);
  else if (isBlog && !has(content)) content = { sections: [...content.sections, solo("blog-list")] };
  await db.update(pages).set({ isBlog, content, status: content === page.content ? page.status : "draft" }).where(eq(pages.id, page.id));
  refresh();
}

const int = (min: number, max: number) => z.number().int().min(min).max(max);
const size = z.enum(["none", "small", "medium", "large"]);
const contentSchema = z.object({
  sections: z
    .array(
      z.object({
        id: z.string().max(40), container: z.enum(["boxed", "fluid", "full"]), padding: size, gap: size,
        tone: z.enum(["base", "muted", "accent", "ink"]), tall: z.boolean(),
        blocks: z
          .array(z.object({ id: z.string().max(40), type: z.string().refine((v) => v in BLOCKS), x: int(1, 12), y: int(1, 600), w: int(1, 12), h: int(1, 60), props: z.record(z.string(), z.unknown()) }))
          .max(100),
      }),
    )
    .max(100),
});

/** Draft saves are private. Saving as done is what visitors see. */
export async function savePage(pageId: string, value: PageContent, done: boolean) {
  const page = await requirePage(pageId);
  const content = contentSchema.parse(value) as PageContent;
  await db
    .update(pages)
    .set({ content, status: done ? "done" : "draft", updatedAt: new Date(), ...(done ? { publishedContent: content } : {}) })
    .where(eq(pages.id, page.id));
  if (done) refresh();
}

/* Blog */

async function requirePost(postId: string) {
  const [post] = await db.select().from(posts).where(eq(posts.id, z.uuid().parse(postId)));
  if (!post) redirect("/app/websites");
  await requireSite(post.siteId);
  return post;
}

export async function addPost(siteId: string) {
  const site = await requireSite(siteId);
  const [post] = await db.insert(posts).values({ siteId: site.id, title: "", slug: await freeSlug(site.id, "untitled-post") }).returning({ id: posts.id });
  redirect(`/app/websites/${site.id}/blog/${post.id}`);
}

const postSchema = z.object({
  title: z.string().trim().max(200), slug: z.string().max(100), excerpt: z.string().max(400), category: z.string().trim().max(60),
  cover: z.string().max(500), html: z.string().max(500_000),
});
export async function savePost(postId: string, value: z.infer<typeof postSchema>, status: "draft" | "published"): Promise<{ error?: string; slug?: string }> {
  const post = await requirePost(postId);
  const data = postSchema.parse(value);
  if (status === "published" && !data.title) return { error: "Add a title before publishing." };
  const slug = await freeSlug(post.siteId, data.slug || data.title || "untitled-post", post.id);
  await db
    .update(posts)
    .set({
      ...data, slug, html: cleanHtml(data.html), status: z.enum(["draft", "published"]).parse(status), updatedAt: new Date(),
      publishedAt: status === "published" ? (post.publishedAt ?? new Date()) : post.publishedAt,
    })
    .where(eq(posts.id, post.id));
  refresh();
  return { slug };
}

export async function deletePost(postId: string) {
  const post = await requirePost(postId);
  await db.delete(posts).where(eq(posts.id, post.id));
  refresh();
  redirect(`/app/websites/${post.siteId}/blog`);
}
