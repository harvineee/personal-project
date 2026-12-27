import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { TabLinks } from "@/components/nav-links";
import { requireSite } from "@/lib/auth";

export default async function CrmLayout({ children, params }: { children: React.ReactNode; params: Promise<{ siteId: string }> }) {
  const site = await requireSite((await params).siteId);
  const root = `/app/crm/${site.id}`;
  return (
    <>
      <header className="flex flex-col gap-4">
        <nav className="flex items-center gap-1.5 text-soft" aria-label="Breadcrumb"><Link href="/app/crm" className="hover:text-fg">CRM</Link><ChevronRight className="size-4" aria-hidden /><span aria-current="page">{site.name}</span></nav>
        <div className="border-b border-line"><TabLinks tabs={[{ href: root, label: "Overview", exact: true }, { href: `${root}/contacts`, label: "Contacts" }, { href: `${root}/newsletter`, label: "Newsletter" }, { href: `${root}/pipeline`, label: "Pipeline" }, { href: `${root}/kit`, label: "Marketing kit" }, { href: `${root}/fields`, label: "Master data" }]} /></div>
      </header>
      {children}
    </>
  );
}
