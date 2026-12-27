import type { Metadata } from "next";
import { TimeZoneCookie } from "@/components/ui";
import { requireOwner } from "@/lib/auth";

export const metadata: Metadata = { title: { default: "Octobees CMS", template: "%s | Octobees CMS" }, robots: { index: false } };

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const owner = await requireOwner();
  return <div className="admin min-h-dvh" data-theme={owner.appearance}><TimeZoneCookie />{children}</div>;
}
