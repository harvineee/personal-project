import { LaunchPanel } from "@/components/launch";
import { requireSite } from "@/lib/auth";
import { currentOrigin } from "@/lib/env";
import { publicBase, siteData } from "@/lib/public-site";

export default async function LaunchPage({ params }: { params: Promise<{ siteId: string }> }) {
  const site = await requireSite((await params).siteId);
  return <LaunchPanel siteId={site.id} name={site.name} slug={site.slug} isPrimary={site.isPrimary} mode={site.mode} config={site.comingSoon} theme={site.theme} data={await siteData(site, "preview", publicBase(site))} origin={await currentOrigin()} />;
}
