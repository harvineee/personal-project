import { eq } from "drizzle-orm";
import { SiteView, requirePreview, siteMetadata } from "@/components/site-view";
import { db, sites } from "@/db";
import { isUuid } from "@/lib/auth";

type Props = { params: Promise<{ siteId: string; path?: string[] }> };
const load = async (id: string) => (isUuid(id) ? (await db.select().from(sites).where(eq(sites.id, id)))[0] : undefined);

export async function generateMetadata({ params }: Props) {
  const { siteId, path } = await params;
  return siteMetadata(await requirePreview(await load(siteId)), path, true);
}

export default async function PreviewPage({ params }: Props) {
  const { siteId, path } = await params;
  return <SiteView site={await requirePreview(await load(siteId))} path={path} preview />;
}
