import "server-only";
import { eq, sql } from "drizzle-orm";
import { createBlock } from "@/blocks/meta";
import { db, fields, owners, pages, posts, sites, type Tx } from "@/db";
import { blogPage, solo } from "./defaults";
import { newSection, uid } from "./grid";
import { createSite } from "./sites";
import type { NavConfig, PageContent, Props, Section } from "./types";

const at = (type: string, x: number, y: number, w: number, props: Props = {}, h?: number) => ({ ...createBlock(type, uid(), { x, y }, props), w, ...(h ? { h } : {}) });

const footer = () =>
  solo("footer", {
    brand: "Octobees CMS", text: "Build your website, collect leads and follow up, all in one place.",
    columns: [{ label: "Features", url: "/features" }, { label: "Website builder", url: "/features/website-builder" }, { label: "CRM and email", url: "/features/crm-and-email" }, { label: "Insights", url: "/insights" }, { label: "Contact us", url: "/contact-us" }],
  }, { tone: "ink", padding: "medium" });

const closing = () => solo("cta", { title: "Put your next website in your own hands", text: "Tell us what you want to build and we will show you how it works.", cta: "Contact us", ctaUrl: "/contact-us", anim: "zoom" });

const home = (): Section[] => [
  solo("hero-spotlight", { title: "Drag it. Drop it.\nIt's live.", text: "Build your website from ready-made components, collect leads, and follow up by email without leaving the page.", cta: "Contact us", ctaUrl: "/contact-us", cta2: "See the features", cta2Url: "/features", anim: "none" }, { container: "full", padding: "none", tone: "ink" }),
  solo("scroll-text", { text: "Most websites stop at looking good. This one keeps working after the visit: it remembers who came by, what they asked for, and when to write back.", anim: "none" }, { padding: "large" }),
  solo("bento", {
    items: [
      { title: "A website you can rearrange by hand", text: "Every section sits on a 12-column grid. Pull a card wider, move it left, push it down.", image: "/art/6.svg" },
      { title: "Ready-made components", text: "Heroes, cards, carousels, forms and motion.", image: "" },
      { title: "Your own blog", text: "Publish a post and the page updates itself.", image: "/art/3.svg" },
      { title: "Leads with a source", text: "See the exact page each contact came from.", image: "" },
      { title: "Emails that follow up", text: "Plan a newsletter, or let a pipeline stage send the next message for you.", image: "/art/8.svg" },
    ],
  }, { padding: "small" }),
  solo("tabs", {
    items: [
      { label: "Build", title: "Start from a finished design", text: "Choose a component, drop it on the page and type your own words straight into it.", image: "/art/4.svg" },
      { label: "Launch", title: "Coming Soon until you are ready", text: "Work in private behind a Coming Soon page, then switch to Live with one click.", image: "/art/1.svg" },
      { label: "Follow up", title: "Turn visitors into conversations", text: "Forms, newsletter sign-ups and free downloads all land in one contact list.", image: "/art/5.svg" },
    ],
  }, { padding: "large" }),
  solo("stacked-cards", {
    items: [
      { title: "Collect", text: "Choose the questions you want to ask. Each new field becomes part of your master data.", image: "/art/2.svg" },
      { title: "Organise", text: "Move contacts through a pipeline with stages you name yourself.", image: "/art/4.svg" },
      { title: "Reply", text: "Send the right email at the right moment, and see who opened it and who clicked.", image: "/art/6.svg" },
    ],
  }, { padding: "medium", tone: "muted" }),
  newSection([
    at("heading", 1, 1, 5, { text: "Fresh from Insights", size: "lg" }, 1),
    at("button", 9, 1, 4, { label: "All articles", url: "/insights", style: "link", align: "right" }, 1),
    at("blog-list", 1, 2, 12, { layout: "grid", limit: 3, filter: false }, 6),
  ]),
  solo("newsletter", { title: "Better websites, one email at a time", text: "Short ideas on design, leads and follow-up. Unsubscribe whenever you like." }, { padding: "small" }),
  closing(),
  footer(),
];

const features = (): Section[] => [
  newSection([
    at("heading", 1, 1, 9, { text: "One place for your site, your leads and your emails", size: "xl" }, 2),
    at("text", 1, 3, 6, { text: "Everything below is included from the first page you make.", size: "lg" }, 1),
  ], { padding: "large" }),
  solo("feature-grid", {
    title: "What you can do with it",
    items: [
      { icon: "layers", title: "Design by dragging", text: "Move and resize components on a grid that keeps everything aligned." },
      { icon: "palette", title: "Change the whole look", text: "Switch colours, fonts and corners for every page at once." },
      { icon: "globe", title: "Go live when you want", text: "Show a Coming Soon page while you are still working." },
      { icon: "chart", title: "Watch your numbers", text: "Visitors, popular pages and where people came from." },
      { icon: "target", title: "Know every lead", text: "Each contact keeps the page they signed up on." },
      { icon: "mail", title: "Send and follow up", text: "Newsletters, scheduled campaigns and automatic follow-ups." },
    ],
  }, { padding: "small" }),
  solo("accordion", {
    items: [
      { image: "/art/6.svg", title: "Builder", text: "Pages, menus and blog." },
      { image: "/art/5.svg", title: "Contacts", text: "Forms, fields and sources." },
      { image: "/art/8.svg", title: "Email", text: "Campaigns with open and click rates." },
      { image: "/art/2.svg", title: "Pipeline", text: "Stages that send the next email." },
    ],
  }, { padding: "large" }),
  closing(),
  footer(),
];

const builder = (): Section[] => [
  solo("hero-split", { title: "Your page, arranged by hand", text: "Pick a component on the right, drop it where it belongs, then pull its edges until it feels right.", cta: "Contact us", ctaUrl: "/contact-us", image: "/art/4.svg" }),
  solo("steps", { items: [{ title: "Add a page", text: "It appears in your sitemap, where you can order and nest it." }, { title: "Drop components", text: "Each one arrives finished, with example content to replace." }, { title: "Save as done", text: "Until then it stays a draft that only you can see." }] }, { tone: "muted" }),
  solo("faq", { items: [{ q: "Do I need to write code?", a: "No. You drag components and type your text on the page." }, { q: "Does it work on phones?", a: "Yes. On small screens the components stack into one column in reading order." }, { q: "Can I change a page that is already online?", a: "Yes. Visitors keep seeing the finished version until you save your changes as done." }] }, { padding: "large" }),
  closing(), footer(),
];

const crm = (): Section[] => [
  solo("hero-words", { title: "Follow up with every", words: [{ text: "enquiry" }, { text: "subscriber" }, { text: "download" }], text: "Contacts arrive with their answers and the page they came from. The next step is up to you, or to your pipeline.", cta: "Contact us", ctaUrl: "/contact-us" }),
  newSection([
    at("card-spotlight", 1, 1, 4, { icon: "users", title: "Your own fields", text: "Ask what matters to you: company size, budget, preferred date." }),
    at("card-spotlight", 5, 1, 4, { icon: "mail", title: "Emails you design", text: "Drag blocks together or bring your own HTML." }),
    at("card-spotlight", 9, 1, 4, { icon: "gift", title: "Something in return", text: "Offer a PDF, picture or link for an email address." }),
  ]),
  solo("timeline", { items: [{ when: "Day 0", title: "Someone fills in your form", text: "They land in the first stage of your pipeline." }, { when: "Same day", title: "Your welcome goes out", text: "The first follow-up of that stage sends itself." }, { when: "Later", title: "You move them forward", text: "A new stage starts its own follow-ups and stops the old ones." }] }, { padding: "large" }),
  closing(), footer(),
];

const contact = (fieldIds: string[]): Section[] => [
  newSection([
    at("heading", 1, 1, 6, { text: "Tell us what you want to build", size: "xl" }, 3),
    at("text", 1, 4, 5, { text: "A few lines are enough. We read every message and answer by email.", size: "lg" }, 2),
    at("lead-form", 7, 1, 6, { title: "Send us a message", text: "", fieldIds }, 10),
  ], { padding: "large" }),
  footer(),
];

const nav = (): NavConfig => ({
  design: "classic", logoText: "Octobees CMS", logoUrl: "", sticky: true, ctaLabel: "Contact us", ctaUrl: "/contact-us",
  items: [
    { id: uid(), label: "Features", url: "/features", children: [{ id: uid(), label: "Website builder", url: "/features/website-builder" }, { id: uid(), label: "CRM and email", url: "/features/crm-and-email" }] },
    { id: uid(), label: "Insights", url: "/insights", children: [] },
  ],
});

const article = `<p>Think about the last person who filled in a form on your website. How long did they wait for an answer? For many small teams the honest reply is "until somebody noticed".</p><h2>Start with the first reply</h2><p>You don't need a big system to begin. One email that goes out right after someone gets in touch already changes how your business feels. It says that the message arrived, what happens next, and when to expect it.</p><h2>Then plan the second one</h2><p>Most people are busy, not uninterested. A short, friendly reminder two days later is often all it takes. Write it once and let it send itself.</p><ul><li>Keep it under five sentences.</li><li>Ask one question.</li><li>Stop as soon as they answer.</li></ul><h2>Keep the human part human</h2><p>Automate the waiting, not the conversation. When someone replies, a person should take over.</p>`;

async function fillMarketingSite(tx: Tx, siteId: string) {
  const rows = await tx.select().from(fields).where(eq(fields.siteId, siteId));
  const fieldIds = ["name", "email", "message"].map((key) => rows.find((f) => f.key === key)!.id);
  const publish = (sections: Section[]): { content: PageContent; publishedContent: PageContent; status: "done" } => ({ content: { sections }, publishedContent: { sections }, status: "done" });
  await tx.update(pages).set({ ...publish(home()), description: "Build your website from ready-made components, collect leads and follow up by email." }).where(eq(pages.siteId, siteId));
  const [parent] = await tx.insert(pages).values({ siteId, title: "Features", slug: "features", position: 1, ...publish(features()) }).returning({ id: pages.id });
  await tx.insert(pages).values([
    { siteId, parentId: parent.id, title: "Website builder", slug: "website-builder", position: 1, ...publish(builder()) },
    { siteId, parentId: parent.id, title: "CRM and email", slug: "crm-and-email", position: 2, ...publish(crm()) },
    { siteId, title: "Insights", slug: "insights", position: 2, isBlog: true, ...publish([...blogPage("Insights").sections, footer()]) },
    { siteId, title: "Contact us", slug: "contact-us", position: 3, ...publish(contact(fieldIds)) },
  ]);
  await tx.insert(posts).values({
    siteId, title: "Have you automated your business?", slug: "have-you-automated-your-business", category: "Automation", cover: "/art/2.svg",
    excerpt: "Start with one email that sends itself. It is the smallest step with the biggest effect.", html: article, status: "published", publishedAt: new Date(),
  });
}

/**
 * First start on an empty database: an owner without a password (claimed at /setup) and
 * the marketing website, made from the same components every owner uses.
 */
export async function seedPlatform(): Promise<boolean> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(724001)`);
    const [existing] = await tx.select({ id: owners.id }).from(owners).limit(1);
    if (existing) return false;
    const [owner] = await tx.insert(owners).values({ username: "owner", isAdmin: true }).returning();
    const site = await createSite(tx, owner.id, "Octobees CMS");
    await tx.update(sites).set({ isPrimary: true, mode: "live", nav: nav(), theme: { palette: "signal", font: "modern", radius: "soft" } }).where(eq(sites.id, site.id));
    await fillMarketingSite(tx, site.id);
    return true;
  });
}
