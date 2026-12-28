import { ChevronRight, ExternalLink } from "lucide-react";
import Link from "next/link";
import { TabLinks } from "@/components/nav-links";
import { CopyLink } from "@/components/ui";
import { requireSite } from "@/lib/auth";
import { currentOrigin } from "@/lib/env";
import { publicBase } from "@/lib/public-site";

export default async function SiteLayout({ children, params }: { children: React.ReactNode; params: Promise<{ siteId: string }> }) {
  const site = await requireSite((await params).siteId);
  const root = `/app/websites/${site.id}`;
  const url = (await currentOrigin()) + (publicBase(site) || "/");
  return (
    <>
      <header className="flex flex-col gap-4">
        <nav className="flex items-center gap-1.5 text-soft" aria-label="Breadcrumb"><Link href="/app/websites" className="hover:text-fg">Websites</Link><ChevronRight className="size-4" aria-hidden /><span aria-current="page">{site.name}</span></nav>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">{site.name}</h1>
          <span className={`tag ${site.mode === "live" ? "" : "tag-draft"}`}>{site.mode === "live" ? "Live" : "Development"}</span>
          <div className="ml-auto flex gap-2"><CopyLink url={url} /><a href={url} target="_blank" className="btn"><ExternalLink className="size-4" />Open website</a></div>
        </div>
        <div className="border-b border-line"><TabLinks tabs={[{ href: root, label: "Analytics", exact: true }, { href: `${root}/blog`, label: "Blog" }, { href: `${root}/launch`, label: "Live or Coming Soon" }, { href: `${root}/builder`, label: "Website Builder" }]} /></div>
      </header>
      {children}
    </>
  );
}
