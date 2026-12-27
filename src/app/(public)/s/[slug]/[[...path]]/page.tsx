import { notFound } from "next/navigation";
import { SiteView, siteMetadata } from "@/components/site-view";
import { siteBySlug } from "@/lib/public-site";

type Props = { params: Promise<{ slug: string; path?: string[] }> };

export async function generateMetadata({ params }: Props) {
  const { slug, path } = await params;
  return siteMetadata(await siteBySlug(slug), path);
}

export default async function SitePage({ params }: Props) {
  const { slug, path } = await params;
  const site = await siteBySlug(slug);
  if (!site) notFound();
  return <SiteView site={site} path={path} />;
}
