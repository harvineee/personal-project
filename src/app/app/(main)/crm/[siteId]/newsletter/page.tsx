import { and, count, desc, eq, isNull } from "drizzle-orm";
import Link from "next/link";
import { NewCampaign } from "@/components/crm/campaign";
import { Empty } from "@/components/ui";
import { campaigns, contacts, db } from "@/db";
import { requireSite } from "@/lib/auth";
import { emailReady } from "@/lib/env";
import { campaignStats, percent, timeZone } from "@/lib/stats";

const STATUS = { draft: "Draft", scheduled: "Scheduled", sending: "Sending", sent: "Sent" };

export default async function NewsletterPage({ params }: { params: Promise<{ siteId: string }> }) {
  const site = await requireSite((await params).siteId);
  const [rows, stats, [subscribers], tz] = await Promise.all([
    db.select().from(campaigns).where(eq(campaigns.siteId, site.id)).orderBy(desc(campaigns.createdAt)),
    campaignStats(site.id),
    db.select({ n: count() }).from(contacts).where(and(eq(contacts.siteId, site.id), eq(contacts.newsletter, true), isNull(contacts.unsubscribedAt))),
    timeZone(),
  ]);
  return (
    <>
      {!emailReady() && <p className="rounded-lg bg-warn-wash px-4 py-3 text-warn">Sending is off until an email service is connected. You can already design emails. <Link href="/app/settings" className="font-medium underline">See the steps in Settings</Link>.</p>}
      <div className="flex items-center justify-between"><p><Link href={`/app/crm/${site.id}/contacts?list=newsletter`} className="font-semibold underline">{subscribers.n.toLocaleString("en-US")} newsletter {subscribers.n === 1 ? "subscriber" : "subscribers"}</Link></p><NewCampaign siteId={site.id} /></div>
      {rows.length ? (
        <div className="card overflow-x-auto"><table className="w-full text-left">
          <thead><tr className="text-soft">{["Campaign", "Status", "Sent", "Open rate", "CTA click rate"].map((h) => <th key={h} className="px-4 py-3 font-medium whitespace-nowrap">{h}</th>)}</tr></thead>
          <tbody>{rows.map((c) => {
            const s = stats.get(c.id) ?? { sent: 0, opened: 0, clicked: 0 };
            const when = c.sentAt ?? c.scheduledAt;
            return <tr key={c.id} className="table-row tabular-nums"><td className="px-4 py-3"><Link href={`/app/crm/${site.id}/newsletter/${c.id}`} className="font-medium hover:underline">{c.name}</Link></td><td className="px-4 whitespace-nowrap"><span className={`tag ${c.status === "draft" ? "tag-draft" : ""}`}>{STATUS[c.status]}</span> {when && <span className="text-soft">{when.toLocaleString("en-GB", { timeZone: tz, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>}</td><td className="px-4">{s.sent.toLocaleString("en-US")}</td><td className="px-4">{s.sent ? percent(s.opened, s.sent) : ""}</td><td className="px-4">{s.sent ? percent(s.clicked, s.sent) : ""}</td></tr>;
          })}</tbody>
        </table></div>
      ) : <Empty title="No campaigns yet"><p>Design an email or import your own HTML, choose who gets it, then send it now or plan it for later.</p></Empty>}
    </>
  );
}
