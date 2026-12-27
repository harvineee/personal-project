import { createBlock } from "@/blocks/meta";
import { newSection, uid } from "./grid";
import type { ComingSoon, EmailDesign, NavConfig, PageContent, Props, SiteTheme } from "./types";

export const defaultTheme: SiteTheme = { palette: "cobalt", font: "modern", radius: "soft" };

export const defaultNav = (name: string): NavConfig => ({
  design: "classic", logoText: name, logoUrl: "", sticky: true, ctaLabel: "", ctaUrl: "",
  items: [{ id: uid(), label: "Home", url: "/", children: [] }],
});

export const defaultComingSoon = (name: string): ComingSoon => ({
  design: "aurora", title: "Something good is on its way", message: `${name} is getting ready. Leave your email and be the first to see it.`, launchDate: "", collectEmails: true,
});

export const emptyPage: PageContent = { sections: [] };

/** One component alone in a section, using the section settings it looks best with. */
export const solo = (type: string, props: Props = {}, section: Parameters<typeof newSection>[1] = {}) =>
  newSection([createBlock(type, uid(), {}, props)], section);

export const blogPage = (title: string): PageContent => ({
  sections: [
    newSection([createBlock("heading", uid(), { x: 1, y: 1 }, { text: title, size: "xl" })], { padding: "medium" }),
    newSection([createBlock("blog-list", uid())], { padding: "small" }),
  ],
});

/** Master data every new website starts with. */
export const defaultFields = [
  { key: "name", label: "Name", type: "text" as const },
  { key: "email", label: "Email", type: "email" as const },
  { key: "phone", label: "Phone", type: "phone" as const },
  { key: "message", label: "Message", type: "textarea" as const },
];

export const defaultStages = ["New lead", "Contacted", "Proposal sent", "Customer"];

export const emptyEmail: EmailDesign = { accent: "#1f4bff", background: "#f2f4f8", blocks: [] };
