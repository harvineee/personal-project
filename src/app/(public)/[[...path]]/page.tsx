import { redirect } from "next/navigation";
import { connection } from "next/server";
import { SiteView, siteMetadata } from "@/components/site-view";
import { primarySite } from "@/lib/public-site";
import { seedPlatform } from "@/lib/seed";

type Props = { params: Promise<{ path?: string[] }> };

export async function generateMetadata({ params }: Props) {
  await connection();
  return siteMetadata(await primarySite(), (await params).path);
}

/** The marketing website at the root of the domain. It is an ordinary website made in the CMS. */
export default async function HomePage({ params }: Props) {
  const { path } = await params;
  const site = await primarySite();
  if (!site && (await seedPlatform())) redirect("/");
  if (!site) redirect("/login");
  return <SiteView site={site} path={path} />;
}
