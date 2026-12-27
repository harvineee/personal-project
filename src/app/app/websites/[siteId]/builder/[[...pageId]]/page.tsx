import { redirect } from "next/navigation";
import { Builder } from "@/components/builder";
import { Sidebar } from "@/components/builder/sidebar";
import { loadBuilder } from "../load";

export const metadata = { title: "Website Builder" };

export default async function BuilderPage({ params }: { params: Promise<{ siteId: string; pageId?: string[] }> }) {
  const { siteId, pageId } = await params;
  const { site, rows, data, sidebar, sitePages } = await loadBuilder(siteId);
  const page = pageId ? rows.find((p) => p.id === pageId[0]) : rows.find((p) => p.isHome);
  if (!page) redirect(`/app/websites/${site.id}/builder`);
  const path = sidebar.find((p) => p.id === page.id)!.path;
  return (
    <>
      <Sidebar siteId={site.id} siteName={site.name} pages={sidebar} activeId={page.id} />
      <Builder key={`${page.id}:${page.isBlog}`} page={{ id: page.id, title: page.title, status: page.status, content: page.content, everDone: Boolean(page.publishedContent) }}
        theme={site.theme} nav={site.nav} data={data} sitePages={sitePages} previewUrl={`/preview/${site.id}${path === "/" ? "" : path}`} />
    </>
  );
}
