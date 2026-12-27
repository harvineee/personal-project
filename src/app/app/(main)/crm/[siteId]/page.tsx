import { count, desc, eq } from "drizzle-orm";
import { BarList, VisitorChart } from "@/components/charts";
import { FilterSelect, RANGE_OPTIONS } from "@/components/filters";
import { Panel, Stat, StatRow } from "@/components/stat";
import { contacts, db } from "@/db";
import { requireSite } from "@/lib/auth";
import { SOURCE_NAMES, contactSources, emailStats, parseRange, percent, visitorStats } from "@/lib/stats";

export default async function CrmOverviewPage({ params, searchParams }: { params: Promise<{ siteId: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const site = await requireSite((await params).siteId);
  const query = await searchParams;
  const days = parseRange(query.days);
  const [mail, sources, paths, visitors] = await Promise.all([
    emailStats(site.id),
    contactSources([site.id]),
    db.select({ name: contacts.sourcePath, value: count() }).from(contacts).where(eq(contacts.siteId, site.id)).groupBy(contacts.sourcePath).orderBy(desc(count())).limit(8),
    visitorStats([site.id], days),
  ]);
  const total = sources.filter((s) => !query.source || s.source === query.source).reduce((sum, s) => sum + s.value, 0);
  return (
    <>
      <div className="flex flex-wrap gap-x-5 gap-y-2"><FilterSelect name="days" label="Period" options={RANGE_OPTIONS} /><FilterSelect name="source" label="Contacts from" options={[["", "All sources"], ...Object.entries(SOURCE_NAMES)]} /></div>
      <StatRow>
        <Stat label="Contacts" value={total} note={query.source ? SOURCE_NAMES[query.source] : "All sources"} />
        <Stat label="Emails sent" value={mail.sent} note="All time" />
        <Stat label="Open rate" value={percent(mail.opened, mail.sent)} note={`${mail.opened.toLocaleString("en-US")} opened`} />
        <Stat label="CTA click rate" value={percent(mail.clicked, mail.sent)} note={`${mail.clicked.toLocaleString("en-US")} clicked`} />
      </StatRow>
      <Panel title="Visitors per day"><VisitorChart series={visitors.series} /></Panel>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Pages that bring in contacts"><BarList rows={paths} empty="No contacts yet." /></Panel>
        <Panel title="Contacts by source"><BarList rows={sources.map((s) => ({ name: SOURCE_NAMES[s.source], value: s.value }))} empty="No contacts yet." /></Panel>
      </div>
      <p className="text-soft">Open rates are an estimate. Some mail apps, such as Apple Mail, open pictures automatically, and others block them. Clicks are the more reliable number.</p>
    </>
  );
}
