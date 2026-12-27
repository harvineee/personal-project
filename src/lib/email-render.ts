import { safeUrl } from "./url";
import type { EmailBlock, EmailDesign, Props } from "./types";

export type EmailBlockMeta = { name: string; defaults: Props; fields: { key: string; label: string; kind: "text" | "textarea" | "url" | "image" | "select" | "kit"; options?: [string, string][] }[] };

const alignField = { key: "align", label: "Alignment", kind: "select" as const, options: [["left", "Left"], ["center", "Center"]] as [string, string][] };

export const EMAIL_BLOCKS: Record<string, EmailBlockMeta> = {
  brand: { name: "Logo", defaults: { name: "Your brand", image: "", align: "left" }, fields: [{ key: "name", label: "Name", kind: "text" }, { key: "image", label: "Logo", kind: "image" }, alignField] },
  hero: { name: "Bold header", defaults: { title: "A headline worth opening for", text: "One line that sets up the email." }, fields: [{ key: "title", label: "Title", kind: "text" }, { key: "text", label: "Text", kind: "textarea" }] },
  heading: { name: "Heading", defaults: { text: "Write a heading", align: "left" }, fields: [{ key: "text", label: "Text", kind: "text" }, alignField] },
  text: { name: "Text", defaults: { text: "Hi {{name|there}},\n\nWrite your message here.", align: "left" }, fields: [{ key: "text", label: "Text", kind: "textarea" }, alignField] },
  button: { name: "Button", defaults: { label: "See more", url: "", align: "left" }, fields: [{ key: "label", label: "Text", kind: "text" }, { key: "url", label: "Link", kind: "url" }, alignField] },
  image: { name: "Image", defaults: { image: "", alt: "", url: "" }, fields: [{ key: "image", label: "Image (JPG or PNG)", kind: "image" }, { key: "alt", label: "Description", kind: "text" }, { key: "url", label: "Link", kind: "url" }] },
  article: { name: "Picture with text", defaults: { image: "", title: "Article title", text: "A short summary of the article.", label: "Read it", url: "" }, fields: [{ key: "image", label: "Image (JPG or PNG)", kind: "image" }, { key: "title", label: "Title", kind: "text" }, { key: "text", label: "Text", kind: "textarea" }, { key: "label", label: "Link text", kind: "text" }, { key: "url", label: "Link", kind: "url" }] },
  offer: { name: "Marketing kit offer", defaults: { kitId: "", title: "A free guide for you", text: "Open it any time.", label: "Open the guide" }, fields: [{ key: "kitId", label: "Item from your kit", kind: "kit" }, { key: "title", label: "Title", kind: "text" }, { key: "text", label: "Text", kind: "textarea" }, { key: "label", label: "Button text", kind: "text" }] },
  quote: { name: "Quote", defaults: { text: "Something a customer said.", name: "Customer name" }, fields: [{ key: "text", label: "Quote", kind: "textarea" }, { key: "name", label: "Name", kind: "text" }] },
  divider: { name: "Divider", defaults: {}, fields: [] },
  spacer: { name: "Spacer", defaults: {}, fields: [] },
};

export function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
const lines = (value: unknown) => escapeHtml(value).replace(/\n/g, "<br>");
const font = "font-family:Arial,Helvetica,sans-serif;";
const cell = (inner: string, style = "") => `<tr><td style="padding:12px 32px;${font}${style}">${inner}</td></tr>`;

const buttonHtml = (label: unknown, url: string, accent: string, on: string) =>
  `<a href="${escapeHtml(url || "#")}" style="display:inline-block;background:${accent};color:${on};${font}font-size:16px;font-weight:bold;line-height:20px;padding:14px 24px;border-radius:8px;text-decoration:none">${escapeHtml(label)}</a>`;

/** One email block as table rows. Everything typed by the owner is escaped here. */
export function renderEmailBlock(block: EmailBlock, design: EmailDesign, origin: string): string {
  const p = block.props;
  const accent = /^#[0-9a-f]{6}$/i.test(design.accent) ? design.accent : "#1f4bff";
  const n = parseInt(accent.slice(1), 16);
  const on = ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 150 ? "#111111" : "#ffffff";
  const link = (u: unknown) => {
    const url = safeUrl(u);
    return url.startsWith("/") ? origin + url : url;
  };
  const align = p.align === "center" ? "text-align:center;" : "";
  const picture = (src: unknown, alt: unknown, width: number) =>
    link(src) ? `<img src="${escapeHtml(link(src))}" alt="${escapeHtml(alt)}" width="${width}" style="display:block;width:100%;max-width:${width}px;height:auto;border:0;border-radius:8px">` : "";
  switch (block.type) {
    case "brand":
      return cell(link(p.image) ? `<img src="${escapeHtml(link(p.image))}" alt="${escapeHtml(p.name)}" height="40" style="height:40px;width:auto;border:0">` : `<strong style="font-size:20px;color:#14171c">${escapeHtml(p.name)}</strong>`, `padding-top:28px;${align}`);
    case "hero":
      return `<tr><td style="background:${accent};color:${on};padding:48px 32px;${font}"><h1 style="margin:0;font-size:34px;line-height:38px;color:${on}">${lines(p.title)}</h1><p style="margin:14px 0 0;font-size:17px;line-height:26px;color:${on}">${lines(p.text)}</p></td></tr>`;
    case "heading":
      return cell(`<h2 style="margin:0;font-size:24px;line-height:30px;color:#14171c">${lines(p.text)}</h2>`, align);
    case "text":
      return cell(`<p style="margin:0;font-size:16px;line-height:26px;color:#3b414b">${lines(p.text)}</p>`, align);
    case "button":
      return cell(buttonHtml(p.label, link(p.url), accent, on), align);
    case "image": {
      const image = picture(p.image, p.alt, 536) || `<div style="background:#e8ebf0;border-radius:8px;padding:56px 16px;text-align:center;color:#5d6470;font-size:14px">Choose an image</div>`;
      return cell(link(p.url) ? `<a href="${escapeHtml(link(p.url))}">${image}</a>` : image);
    }
    case "article":
      return cell(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${link(p.image) ? `<td width="170" valign="top" style="padding-right:20px">${picture(p.image, "", 170)}</td>` : ""}<td valign="top" style="${font}"><h3 style="margin:0;font-size:19px;line-height:24px;color:#14171c">${lines(p.title)}</h3><p style="margin:8px 0;font-size:15px;line-height:23px;color:#3b414b">${lines(p.text)}</p><a href="${escapeHtml(link(p.url) || "#")}" style="font-size:15px;font-weight:bold;color:#14171c">${escapeHtml(p.label)}</a></td></tr></table>`);
    case "offer":
      return cell(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:#f2f4f8;border-radius:12px;padding:28px;${font}"><h3 style="margin:0;font-size:21px;line-height:27px;color:#14171c">${lines(p.title)}</h3><p style="margin:8px 0 20px;font-size:15px;line-height:23px;color:#3b414b">${lines(p.text)}</p>${buttonHtml(p.label, p.kitId ? `${origin}/api/kit/${encodeURIComponent(p.kitId)}` : "#", accent, on)}</td></tr></table>`);
    case "quote":
      return cell(`<p style="margin:0;font-size:20px;line-height:29px;color:#14171c">&ldquo;${lines(p.text)}&rdquo;</p><p style="margin:10px 0 0;font-size:14px;color:#5d6470">${escapeHtml(p.name)}</p>`);
    case "divider":
      return cell(`<div style="border-top:1px solid #dfe2e7;font-size:0;line-height:0">&nbsp;</div>`);
    case "spacer":
      return `<tr><td style="height:28px;font-size:0;line-height:0">&nbsp;</td></tr>`;
    default:
      return "";
  }
}

export function renderDesign(design: EmailDesign, origin: string): string {
  const background = /^#[0-9a-f]{6}$/i.test(design.background) ? design.background : "#f2f4f8";
  const rows = design.blocks.map((b) => renderEmailBlock(b, design, origin)).join("\n");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:${background}"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${background}"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden">${rows}<tr><td style="height:20px"></td></tr></table></td></tr></table></body></html>`;
}

/** Fills in {{field}} and {{field|fallback}}. */
export function mergeTags(text: string, data: Record<string, string>, escape: boolean): string {
  return text.replace(/\{\{\s*([\w-]+)\s*(?:\|([^}]*))?\}\}/g, (_, key: string, fallback = "") => {
    const value = data[key] || fallback.trim();
    return escape ? escapeHtml(value) : value.replace(/[\r\n]+/g, " ");
  });
}

export const TEMPLATES: { id: string; name: string; subject: string; design: EmailDesign }[] = [
  { id: "news", name: "Newsletter", subject: "What's new this month", design: { accent: "#1f4bff", background: "#eef1f8", blocks: [["brand", {}], ["hero", { title: "This month's best ideas", text: "Three short reads, five minutes in total." }], ["text", {}], ["article", {}], ["divider", {}], ["article", { title: "Second article" }], ["button", { label: "Read everything" }]] as any } },
  { id: "offer", name: "Special offer", subject: "Something for you", design: { accent: "#d92b1f", background: "#f6f1ef", blocks: [["brand", { align: "center" }], ["image", {}], ["heading", { text: "A thank-you for being with us", align: "center" }], ["text", { text: "Hi {{name|there}},\n\nThis offer is only for people on our list.", align: "center" }], ["button", { label: "Use the offer", align: "center" }]] as any } },
  { id: "welcome", name: "Welcome", subject: "Welcome, {{name|friend}}", design: { accent: "#1a7347", background: "#eff5ef", blocks: [["brand", {}], ["heading", { text: "Good to have you here" }], ["text", { text: "Hi {{name|there}},\n\nThank you for signing up. Here is something useful to start with." }], ["offer", {}], ["quote", {}]] as any } },
  { id: "note", name: "Personal note", subject: "A quick question", design: { accent: "#14171c", background: "#ffffff", blocks: [["text", { text: "Hi {{name|there}},\n\nI saw that you got in touch with us. Is there anything I can help you with?\n\nJust reply to this email.\n\nThank you" }]] as any } },
  { id: "blank", name: "Blank", subject: "", design: { accent: "#1f4bff", background: "#f2f4f8", blocks: [] } },
].map((t) => ({
  ...t,
  design: { ...t.design, blocks: (t.design.blocks as unknown as [string, Props][]).map(([type, props], i) => ({ id: `${t.id}${i}`, type, props: { ...EMAIL_BLOCKS[type].defaults, ...props } })) },
}));
