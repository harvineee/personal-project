import { LogOut } from "lucide-react";
import Link from "next/link";
import { logout } from "@/actions/auth";
import { SideMenu } from "@/components/nav-links";
import { requireOwner } from "@/lib/auth";

export default async function MainLayout({ children }: { children: React.ReactNode }) {
  const owner = await requireOwner();
  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <aside className="flex shrink-0 items-center gap-4 border-b border-line bg-panel p-3 md:sticky md:top-0 md:h-dvh md:w-56 md:flex-col md:items-stretch md:gap-6 md:border-r md:border-b-0 md:p-4">
        <Link href="/app" className="px-1 text-base font-semibold tracking-tight md:px-3 md:pt-2">Octobees CMS</Link>
        <SideMenu />
        <form action={logout} className="ml-auto flex items-center justify-between gap-2 md:mt-auto md:ml-0 md:border-t md:border-line md:pt-3 md:pl-3">
          <span className="truncate text-soft max-md:hidden">{owner.username}</span>
          <button className="btn-icon" aria-label="Sign out" title="Sign out"><LogOut className="size-4" /></button>
        </form>
      </aside>
      <main className="min-w-0 grow p-5 md:p-8"><div className="mx-auto flex max-w-6xl flex-col gap-6">{children}</div></main>
    </div>
  );
}
