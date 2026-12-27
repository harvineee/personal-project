import { count, eq, inArray } from "drizzle-orm";
import Link from "next/link";
import { BarList, VisitorChart } from "@/components/charts";
import { FilterSelect, RANGE_OPTIONS } from "@/components/filters";
import { Panel, Stat, StatRow } from "@/components/stat";
import { db, pages, sites } from "@/db";
import { requireOwner } from "@/lib/auth";
import { SOURCE_NAMES, contactSources, parseRange, visitorStats } from "@/lib/stats";

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const owner = await requireOwner();
  const query = await searchParams;
  const mine = await db.select({ id: sites.id, name: sites.name, mode: sites.mode }).from(sites).where(eq(sites.ownerId, owner.id)).orderBy(sites.name);
  const allIds = mine.map((s) => s.id);
  const chosen = mine.filter((s) => !query.site || s.id === query.site);
  const ids = (chosen.length ? chosen : mine).map((s) => s.id);
  const days = parseRange(query.days);
  const [stats, sources, pageCounts] = await Promise.all([
    visitorStats(ids, days),
    contactSources(ids),
    allIds.length ? db.select({ id: pages.siteId, n: count() }).from(pages).where(inArray(pages.siteId, allIds)).groupBy(pages.siteId) : [],
  ]);
  const pagesOf = new Map(pageCounts.map((p) => [p.id, p.n]));
  const shownSources = sources.filter((s) => !query.source || s.source === query.source);
  const contactTotal = shownSources.reduce((sum, s) => sum + s.value, 0);
  const sourceOptions: [string, string][] = [["", "All sources"], ...Object.entries(SOURCE_NAMES)];
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        <FilterSelect name="days" label="Period" options={RANGE_OPTIONS} />
        <FilterSelect name="site" label="Website" options={[["", "All websites"], ...mine.map((s): [string, string] => [s.id, s.name])]} />
        <FilterSelect name="source" label="Contacts from" options={sourceOptions} />
      </div>
      <StatRow>
        <Stat label="Website projects" value={mine.length} note={`${mine.filter((s) => s.mode === "live").length} live`} />
        <Stat label="Visitors" value={stats.visitors} note={`Last ${days} days`} />
        <Stat label="Page views" value={stats.views} note={`Last ${days} days`} />
        <Stat label="Contacts" value={contactTotal} note={query.source ? SOURCE_NAMES[query.source] : "All time, all sources"} />
      </StatRow>
      <Panel title="Visitors per day"><VisitorChart series={stats.series} /></Panel>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Pages in each website">
          {mine.length ? (
            <ul>{mine.map((s) => <li key={s.id} className="border-t border-line first:border-0"><Link href={`/app/websites/${s.id}`} className="flex items-center justify-between py-2.5 hover:underline"><span className="font-medium">{s.name}</span><span className="text-soft tabular-nums">{pagesOf.get(s.id) ?? 0} {pagesOf.get(s.id) === 1 ? "page" : "pages"}</span></Link></li>)}</ul>
          ) : <p className="text-soft">No websites yet. <Link href="/app/websites" className="font-medium text-fg underline">Create your first one</Link>.</p>}
        </Panel>
        <Panel title="Contacts by source"><BarList rows={shownSources.map((s) => ({ name: SOURCE_NAMES[s.source], value: s.value }))} empty="Contacts appear here once someone fills in a form on your website." /></Panel>
      </div>
    </>
  );
}
