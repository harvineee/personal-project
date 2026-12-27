import { and, asc, count, desc, eq, ilike, inArray, isNotNull, isNull, or, sql, type SQL } from "drizzle-orm";
import { Download } from "lucide-react";
import Link from "next/link";
import { deleteContact } from "@/actions/crm";
import { FilterSelect } from "@/components/filters";
import { Confirm, Empty, Modal } from "@/components/ui";
import { contacts, db, fields, submissions, stages, type ContactSource } from "@/db";
import { requireSite } from "@/lib/auth";
import { SOURCE_NAMES } from "@/lib/stats";

const SIZE = 50;

export default async function ContactsPage({ params, searchParams }: { params: Promise<{ siteId: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const site = await requireSite((await params).siteId);
  const query = await searchParams;
  const page = Math.max(1, Number.parseInt(query.page ?? "1", 10) || 1);
  const rules: (SQL | undefined)[] = [eq(contacts.siteId, site.id)];
  if (query.source && query.source in SOURCE_NAMES) rules.push(eq(contacts.source, query.source as ContactSource));
  if (query.list === "newsletter") rules.push(eq(contacts.newsletter, true), isNull(contacts.unsubscribedAt));
  if (query.list === "unsubscribed") rules.push(isNotNull(contacts.unsubscribedAt));
  if (query.q) {
    const like = `%${query.q.slice(0, 100).replace(/[\\%_]/g, "\\$&")}%`;
    rules.push(or(ilike(contacts.email, like), sql`${contacts.data}->>'name' ilike ${like}`, ilike(contacts.sourcePath, like)));
  }
  const where = and(...rules);
  const [rows, [total], fieldRows, stageRows] = await Promise.all([
    db.select().from(contacts).where(where).orderBy(desc(contacts.createdAt)).limit(SIZE).offset((page - 1) * SIZE),
    db.select({ n: count() }).from(contacts).where(where),
    db.select().from(fields).where(eq(fields.siteId, site.id)).orderBy(asc(fields.position)),
    db.select().from(stages).where(eq(stages.siteId, site.id)),
  ]);
  const history = rows.length ? await db.select().from(submissions).where(inArray(submissions.contactId, rows.map((r) => r.id))).orderBy(desc(submissions.createdAt)) : [];
  const root = `/app/crm/${site.id}/contacts`;
  const pageLink = (n: number) => `${root}?${new URLSearchParams({ ...(Object.fromEntries(Object.entries(query).filter(([, v]) => v)) as Record<string, string>), page: String(n) })}`;
  const date = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const filtered = query.q || query.source || query.list;
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <form action={root}><input name="q" className="input w-64" placeholder="Search email, name or page" aria-label="Search contacts" defaultValue={query.q} /></form>
        <FilterSelect name="list" label="List" options={[["", "Everyone"], ["newsletter", "Newsletter subscribers"], ["unsubscribed", "Unsubscribed"]]} />
        <FilterSelect name="source" label="Source" options={[["", "All sources"], ...Object.entries(SOURCE_NAMES)]} />
        {total.n > 0 && <a href={`/app/crm/${site.id}/contacts/export`} className="btn ml-auto"><Download className="size-4" />Export CSV</a>}
      </div>
      {rows.length ? (
        <>
          <div className="card overflow-x-auto"><table className="w-full text-left">
            <thead><tr className="text-soft">{["Contact", "Source", "First page", "Stage", "Added"].map((h) => <th key={h} className="px-4 py-3 font-medium whitespace-nowrap">{h}</th>)}<th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>{rows.map((c) => (
              <tr key={c.id} className="table-row">
                <td className="px-4 py-2.5">
                  <Modal button={<span className="text-left"><span className="block font-medium">{c.email}</span>{c.data.name && <span className="block text-soft">{c.data.name}</span>}</span>} title={c.data.name || c.email} className="hover:underline">
                    <dl className="grid grid-cols-[8rem_1fr] gap-y-2"><dt className="text-soft">Email</dt><dd className="break-all">{c.email}</dd>{fieldRows.filter((f) => c.data[f.key]).map((f) => <div key={f.id} className="contents"><dt className="text-soft">{f.label}</dt><dd className="break-words whitespace-pre-line">{c.data[f.key]}</dd></div>)}</dl>
                    <div><h3 className="pb-1 font-semibold">Activity</h3><ul className="flex max-h-48 flex-col gap-1 overflow-y-auto">{history.filter((s) => s.contactId === c.id).map((s) => <li key={s.id}>{SOURCE_NAMES[s.source]} on <span className="font-medium">{s.path}</span> <span className="text-soft">{date(s.createdAt)}</span></li>)}</ul></div>
                  </Modal>
                </td>
                <td className="px-4 whitespace-nowrap">{SOURCE_NAMES[c.source]} {c.unsubscribedAt ? <span className="tag">Unsubscribed</span> : null}</td>
                <td className="max-w-64 truncate px-4" title={c.sourcePath}>{c.sourcePath}</td>
                <td className="px-4 whitespace-nowrap">{stageRows.find((s) => s.id === c.stageId)?.name}</td>
                <td className="px-4 whitespace-nowrap text-soft">{date(c.createdAt)}</td>
                <td className="px-2"><Confirm title="Delete contact" text={`${c.email} and its history will be removed.`} action={deleteContact.bind(null, site.id, c.id)} /></td>
              </tr>
            ))}</tbody>
          </table></div>
          <div className="flex items-center justify-between text-soft"><span>{total.n.toLocaleString("en-US")} {total.n === 1 ? "contact" : "contacts"}</span><span className="flex gap-2">{page > 1 && <Link className="btn" href={pageLink(page - 1)}>Previous</Link>}{page * SIZE < total.n && <Link className="btn" href={pageLink(page + 1)}>Next</Link>}</span></div>
        </>
      ) : filtered ? <p className="text-soft">No contacts match these filters.</p> : <Empty title="No contacts yet"><p>People appear here when they fill in a form, sign up for the newsletter or open an offer on your website. Contacts can&apos;t be added by hand, so everyone on your list has asked to be there.</p></Empty>}
    </>
  );
}
