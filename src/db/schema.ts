import { sql } from "drizzle-orm";
import {
  boolean,
  customType,
  index,
  integer,
  jsonb,
  pgSchema,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import type { ComingSoon, EmailDesign, NavConfig, PageContent, SiteTheme } from "@/lib/types";

/**
 * Everything lives in its own "cms" schema. Supabase only exposes "public" through its
 * browser-facing API, so none of these tables can be reached except through this app.
 */
export const cms = pgSchema("cms");

const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

export const owners = cms.table("owners", {
  id: id(),
  username: text("username").notNull().unique(),
  /** Null until the owner has finished /setup. */
  passwordHash: text("password_hash"),
  isAdmin: boolean("is_admin").notNull().default(false),
  appearance: text("appearance").$type<"system" | "light" | "dark">().notNull().default("system"),
  createdAt: createdAt(),
});

export const sessions = cms.table(
  "sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    ownerId: uuid("owner_id").notNull().references(() => owners.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index().on(t.ownerId)],
);

export const platform = cms.table("platform", {
  id: integer("id").primaryKey().default(1),
  signupsOpen: boolean("signups_open").notNull().default(false),
});

/** Fixed-window counters for login and public form abuse limits. */
export const rateLimits = cms.table("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});

export const sites = cms.table(
  "sites",
  {
    id: id(),
    ownerId: uuid("owner_id").notNull().references(() => owners.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    /** The one site served at the root of the domain. */
    isPrimary: boolean("is_primary").notNull().default(false),
    mode: text("mode").$type<"live" | "development">().notNull().default("development"),
    theme: jsonb("theme").$type<SiteTheme>().notNull(),
    nav: jsonb("nav").$type<NavConfig>().notNull(),
    comingSoon: jsonb("coming_soon").$type<ComingSoon>().notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index().on(t.ownerId),
    uniqueIndex("sites_one_primary").on(t.isPrimary).where(sql`${t.isPrimary}`),
  ],
);

export const pages = cms.table(
  "pages",
  {
    id: id(),
    siteId: uuid("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
    parentId: uuid("parent_id").references((): AnyPgColumn => pages.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    /** One path segment. Empty for the homepage. */
    slug: text("slug").notNull(),
    position: integer("position").notNull().default(0),
    isHome: boolean("is_home").notNull().default(false),
    /** Dynamic page: always shows the published blog posts. */
    isBlog: boolean("is_blog").notNull().default(false),
    status: text("status").$type<"draft" | "done">().notNull().default("draft"),
    description: text("description").notNull().default(""),
    content: jsonb("content").$type<PageContent>().notNull(),
    /** What visitors see. Null until the page is first saved as done. */
    publishedContent: jsonb("published_content").$type<PageContent>(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.siteId, t.position)],
);

export const posts = cms.table(
  "posts",
  {
    id: id(),
    siteId: uuid("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    excerpt: text("excerpt").notNull().default(""),
    category: text("category").notNull().default(""),
    cover: text("cover").notNull().default(""),
    html: text("html").notNull().default(""),
    status: text("status").$type<"draft" | "published">().notNull().default("draft"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex().on(t.siteId, t.slug)],
);

export const files = cms.table(
  "files",
  {
    id: id(),
    ownerId: uuid("owner_id").notNull().references(() => owners.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    mime: text("mime").notNull(),
    size: integer("size").notNull(),
    data: bytea("data").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.ownerId)],
);

export const pageViews = cms.table(
  "page_views",
  {
    id: id(),
    siteId: uuid("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
    visitorId: text("visitor_id").notNull(),
    path: text("path").notNull(),
    referrer: text("referrer").notNull().default(""),
    device: text("device").notNull().default("desktop"),
    country: text("country").notNull().default(""),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.siteId, t.createdAt)],
);

export type FieldType =
  | "text" | "textarea" | "email" | "phone" | "number" | "date" | "url" | "select" | "checkbox";

/** Master data: the fields an owner can collect on their forms. */
export const fields = cms.table(
  "fields",
  {
    id: id(),
    siteId: uuid("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    label: text("label").notNull(),
    type: text("type").$type<FieldType>().notNull(),
    options: jsonb("options").$type<string[]>().notNull().default([]),
    position: integer("position").notNull().default(0),
  },
  (t) => [uniqueIndex().on(t.siteId, t.key)],
);

export const stages = cms.table(
  "stages",
  {
    id: id(),
    siteId: uuid("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    position: integer("position").notNull().default(0),
  },
  (t) => [index().on(t.siteId)],
);

export type ContactSource = "newsletter" | "form" | "kit" | "coming-soon";

export const contacts = cms.table(
  "contacts",
  {
    id: id(),
    siteId: uuid("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    data: jsonb("data").$type<Record<string, string>>().notNull().default({}),
    /** Where they first signed up. */
    source: text("source").$type<ContactSource>().notNull(),
    sourcePath: text("source_path").notNull().default("/"),
    newsletter: boolean("newsletter").notNull().default(false),
    unsubscribedAt: timestamp("unsubscribed_at", { withTimezone: true }),
    stageId: uuid("stage_id").references(() => stages.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex().on(t.siteId, t.email), index().on(t.stageId)],
);

/** Every time a contact submits something, including repeat visits. */
export const submissions = cms.table(
  "submissions",
  {
    id: id(),
    contactId: uuid("contact_id").notNull().references(() => contacts.id, { onDelete: "cascade" }),
    source: text("source").$type<ContactSource>().notNull(),
    path: text("path").notNull(),
    data: jsonb("data").$type<Record<string, string>>().notNull().default({}),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.contactId)],
);

export const kitItems = cms.table(
  "kit_items",
  {
    id: id(),
    siteId: uuid("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    type: text("type").$type<"link" | "pdf" | "image">().notNull(),
    url: text("url").notNull(),
    opens: integer("opens").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.siteId)],
);

/** An email design. Used by campaigns and by follow-up steps. */
export const emailDocs = cms.table(
  "email_docs",
  {
    id: id(),
    siteId: uuid("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
    subject: text("subject").notNull().default(""),
    preheader: text("preheader").notNull().default(""),
    mode: text("mode").$type<"builder" | "html">().notNull().default("builder"),
    design: jsonb("design").$type<EmailDesign>().notNull(),
    html: text("html").notNull().default(""),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.siteId)],
);

export type Audience = { kind: "newsletter" | "all" | "source" | "stage"; value?: string };

export const campaigns = cms.table(
  "campaigns",
  {
    id: id(),
    siteId: uuid("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
    docId: uuid("doc_id").notNull().references(() => emailDocs.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    audience: jsonb("audience").$type<Audience>().notNull(),
    status: text("status").$type<"draft" | "scheduled" | "sending" | "sent">().notNull().default("draft"),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.siteId), index().on(t.status, t.scheduledAt)],
);

/** Follow-up emails that start when a contact enters a pipeline stage. */
export const steps = cms.table(
  "steps",
  {
    id: id(),
    stageId: uuid("stage_id").notNull().references(() => stages.id, { onDelete: "cascade" }),
    docId: uuid("doc_id").notNull().references(() => emailDocs.id, { onDelete: "cascade" }),
    delayHours: integer("delay_hours").notNull().default(0),
    active: boolean("active").notNull().default(false),
  },
  (t) => [index().on(t.stageId)],
);

/** One row per email per contact, for both campaigns and follow-ups. */
export const emails = cms.table(
  "emails",
  {
    /** Also the public token in tracking and unsubscribe links. */
    id: id(),
    siteId: uuid("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
    contactId: uuid("contact_id").notNull().references(() => contacts.id, { onDelete: "cascade" }),
    campaignId: uuid("campaign_id").references(() => campaigns.id, { onDelete: "cascade" }),
    stepId: uuid("step_id").references(() => steps.id, { onDelete: "cascade" }),
    status: text("status")
      .$type<"queued" | "sending" | "sent" | "failed" | "cancelled">()
      .notNull()
      .default("queued"),
    dueAt: timestamp("due_at", { withTimezone: true }).notNull().defaultNow(),
    batchId: uuid("batch_id"),
    claimedAt: timestamp("claimed_at", { withTimezone: true }),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    openedAt: timestamp("opened_at", { withTimezone: true }),
    clickedAt: timestamp("clicked_at", { withTimezone: true }),
    error: text("error"),
  },
  (t) => [
    index().on(t.status, t.dueAt),
    index().on(t.siteId, t.sentAt),
    uniqueIndex("emails_campaign_contact").on(t.campaignId, t.contactId),
    index().on(t.contactId),
    index().on(t.stepId),
  ],
);
