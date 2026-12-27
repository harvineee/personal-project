import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { postDate } from "@/blocks/post-date";
import { ComingSoon } from "@/blocks/coming-soon";
import { SiteProvider } from "@/blocks/context";
import { Navbar } from "@/blocks/navbar";
import { PageView } from "@/blocks/page-view";
import { Tracker } from "@/components/tracker";
import { currentOwner } from "@/lib/auth";
import { appUrl } from "@/lib/env";
import { publicBase, resolvePath, siteData, siteFooter, type Site } from "@/lib/public-site";
import { themeVars } from "@/lib/theme";

const join = (path?: string[]) => `/${(path ?? []).map(decodeURIComponent).join("/")}`;

/** Draws one address of a website for visitors, or for its owner when previewing. */
export async function SiteView({ site, path: segments, preview = false }: { site: Site; path?: string[]; preview?: boolean }) {
  const path = join(segments);
  const base = preview ? `/preview/${site.id}` : publicBase(site);
  const closed = !preview && site.mode !== "live";
  const data = await siteData(site, preview ? "preview" : "live", base);
  const shell = (children: React.ReactNode) => <div className="site min-h-dvh" style={themeVars(site.theme)}><SiteProvider value={data}>{children}</SiteProvider></div>;
  if (closed) return shell(<ComingSoon config={site.comingSoon} name={site.name} />);

  const found = await resolvePath(site.id, path);
  if (found?.post && (preview || found.post.status === "published")) {
    const { post } = found;
    const footer = await siteFooter(site.id);
    return shell(
      <>
        <Navbar nav={site.nav} />
        <main>
          <article className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-14 md:py-20">
            <header className="flex flex-col gap-4">
              <p className="text-site-soft">{[post.category, postDate(post.publishedAt?.toISOString() ?? null)].filter(Boolean).join(", ")}</p>
              <h1 className="s-head text-4xl leading-[1.05] text-balance md:text-6xl">{post.title}</h1>
              {post.excerpt && <p className="text-xl text-site-soft">{post.excerpt}</p>}
            </header>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {post.cover && <img src={post.cover} alt="" className="aspect-[16/9] w-full rounded-(--radius) object-cover" />}
            {/* Cleaned by cleanHtml when it was saved. */}
            <div className="prose-post" dangerouslySetInnerHTML={{ __html: post.html }} />
          </article>
        </main>
        {footer && <PageView content={{ sections: [footer] }} />}
        {!preview && <Tracker siteId={site.id} path={path} />}
      </>,
    );
  }
  const content = preview ? found?.page?.content : found?.page?.publishedContent;
  if (!content) {
    // A new website that has no finished homepage yet still shows something friendly.
    if (path === "/" && !preview) return shell(<ComingSoon config={site.comingSoon} name={site.name} />);
    if (!found?.page) notFound();
  }
  return shell(
    <>
      <Navbar nav={site.nav} />
      <main>{content?.sections.length ? <PageView content={content} /> : <p className="p-16 text-center text-site-soft">This page is still empty.</p>}</main>
      {!preview && <Tracker siteId={site.id} path={path} />}
    </>,
  );
}

export async function siteMetadata(site: Site | undefined, segments?: string[], preview = false): Promise<Metadata> {
  if (!site) return {};
  if (preview) return { title: `Preview | ${site.name}`, robots: { index: false } };
  if (site.mode !== "live") return { title: site.name, description: site.comingSoon.message, robots: { index: false } };
  const path = join(segments);
  const found = await resolvePath(site.id, path);
  const canonical = appUrl() + publicBase(site) + (path === "/" ? "" : path);
  if (found?.post?.status === "published") {
    const { title, excerpt, cover } = found.post;
    const images = cover ? [cover.startsWith("/") ? appUrl() + cover : cover] : undefined;
    return { title: `${title} | ${site.name}`, description: excerpt, alternates: { canonical }, openGraph: { title, description: excerpt, images, type: "article" } };
  }
  const page = found?.page;
  const title = !page || page.isHome ? site.name : `${page.title} | ${site.name}`;
  return { title, description: page?.description || undefined, alternates: { canonical } };
}

export async function requirePreview(site: Site | undefined) {
  if (!site || (await currentOwner())?.id !== site.ownerId) notFound();
  return site;
}
