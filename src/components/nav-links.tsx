"use client";

import { Contact, Folder, LayoutDashboard, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const MENU = [
  { href: "/app", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/app/websites", label: "Websites", Icon: Folder },
  { href: "/app/crm", label: "CRM", Icon: Contact },
  { href: "/app/settings", label: "Settings", Icon: Settings },
];

export function SideMenu() {
  const path = usePathname();
  return (
    <nav className="flex gap-1 md:flex-col" aria-label="Main">
      {MENU.map(({ href, label, Icon }) => {
        const on = href === "/app" ? path === href : path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`flex items-center gap-3 rounded-lg px-3 py-2 font-medium transition-colors ${on ? "bg-fg text-panel" : "text-soft hover:bg-raised hover:text-fg"}`}>
            <Icon className="size-[18px]" /><span className="max-sm:sr-only">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function TabLinks({ tabs }: { tabs: { href: string; label: string; exact?: boolean }[] }) {
  const path = usePathname();
  return (
    <nav className="-mb-px flex gap-6 overflow-x-auto" aria-label="Sections">
      {tabs.map(({ href, label, exact }) => {
        const on = exact ? path === href : path.startsWith(href);
        return <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`border-b-2 pb-2.5 font-medium whitespace-nowrap ${on ? "border-fg" : "border-transparent text-soft hover:text-fg"}`}>{label}</Link>;
      })}
    </nav>
  );
}
