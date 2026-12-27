import { MenuEditor } from "@/components/builder/menu-editor";
import { Sidebar } from "@/components/builder/sidebar";
import { loadBuilder } from "../load";

export const metadata = { title: "Navigation menu" };

export default async function MenuPage({ params }: { params: Promise<{ siteId: string }> }) {
  const { site, data, sidebar, sitePages } = await loadBuilder((await params).siteId);
  return (
    <>
      <Sidebar siteId={site.id} siteName={site.name} pages={sidebar} activeId="" />
      <MenuEditor siteId={site.id} initial={site.nav} theme={site.theme} data={data} sitePages={sitePages} previewUrl={`/preview/${site.id}`} />
    </>
  );
}
