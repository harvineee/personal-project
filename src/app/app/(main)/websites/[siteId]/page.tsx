import { count, eq, and } from "drizzle-orm";
import { BarList, VisitorChart } from "@/components/charts";
import { FilterSelect, RANGE_OPTIONS } from "@/components/filters";
import { Panel, Stat, StatRow } from "@/components/stat";
import { db, pages, posts } from "@/db";
import { requireSite } from "@/lib/auth";
import { SOURCE_NAMES, contactSources, parseRange, visitorStats } from "@/lib/stats";

export default async function SiteAnalyticsPage({ params, searchParams }: { params: Promise<{ siteId: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const site = await requireSite((await params).siteId);
  const days = parseRange((await searchParams).days);
  const [stats, sources, [pageCount], [postCount]] = await Promise.all([
    visitorStats([site.id], days),
    contactSources([site.id]),
    db.select({ n: count() }).from(pages).where(eq(pages.siteId, site.id)),
    db.select({ n: count() }).from(posts).where(and(eq(posts.siteId, site.id), eq(posts.status, "published"))),
  ]);
  return (
    <>
      <div><FilterSelect name="days" label="Period" options={RANGE_OPTIONS} /></div>
      <StatRow>
        <Stat label="Visitors" value={stats.visitors} note={`Last ${days} days`} />
        <Stat label="Page views" value={stats.views} note={`Last ${days} days`} />
        <Stat label="Contacts" value={sources.reduce((sum, s) => sum + s.value, 0)} note="All time" />
        <Stat label="Pages" value={pageCount.n} note={`${postCount.n} published ${postCount.n === 1 ? "post" : "posts"}`} />
      </StatRow>
      <Panel title="Visitors per day"><VisitorChart series={stats.series} /></Panel>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Most visited pages"><BarList rows={stats.pages} empty="No visits in this period." /></Panel>
        <Panel title="Where visitors come from"><BarList rows={stats.referrers} empty="No links from other websites in this period." /></Panel>
        <Panel title="Devices"><BarList rows={stats.devices.map((d) => ({ ...d, name: d.name[0].toUpperCase() + d.name.slice(1) }))} empty="No visits in this period." /></Panel>
        <Panel title="Contacts by source"><BarList rows={sources.map((s) => ({ name: SOURCE_NAMES[s.source], value: s.value }))} empty="No contacts yet." /></Panel>
      </div>
    </>
  );
}
