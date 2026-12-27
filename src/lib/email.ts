import { createHmac, timingSafeEqual } from "node:crypto";
import { escapeHtml, mergeTags } from "./email-render";

const sign = (secret: string, id: string, url: string) => createHmac("sha256", secret).update(`${id}\n${url}`).digest("base64url").slice(0, 27);

/** Signed, so our click address can't be used to send people to other websites. */
export function clickUrl(origin: string, secret: string, id: string, url: string) {
  return `${origin}/t/c/${id}?u=${encodeURIComponent(url)}&s=${sign(secret, id, url)}`;
}
export function checkClick(secret: string, id: string, url: string, signature: string) {
  const expected = Buffer.from(sign(secret, id, url));
  const actual = Buffer.from(signature);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

const decode = (s: string) => s.replace(/&#38;|&amp;/g, "&").replace(/&#39;/g, "'").replace(/&#34;|&quot;/g, '"');

/** Final email for one person: merge tags, tracked links, unsubscribe footer and open pixel. */
export function personalise(html: string, o: { id: string; origin: string; secret: string; data: Record<string, string>; preheader: string; siteName: string }): string {
  const unsubscribe = `${o.origin}/unsubscribe/${o.id}`;
  let out = html.replace(/\{\{\s*unsubscribe_url\s*\}\}/g, unsubscribe);
  const hasUnsubscribe = out !== html;
  out = mergeTags(out, o.data, true);
  out = out.replace(/(<a\b[^>]*?\shref\s*=\s*)(["'])(.*?)\2/gi, (all, start: string, quote: string, raw: string) => {
    const url = decode(raw.trim());
    if (!/^https?:\/\//i.test(url) || url === unsubscribe) return all;
    return `${start}${quote}${escapeHtml(clickUrl(o.origin, o.secret, o.id, url))}${quote}`;
  });
  const pre = o.preheader ? `<div style="display:none;max-height:0;overflow:hidden">${escapeHtml(mergeTags(o.preheader, o.data, false))}</div>` : "";
  const footer = `${hasUnsubscribe ? "" : `<div style="padding:20px;text-align:center;font-family:Arial,sans-serif;font-size:12px;line-height:18px;color:#5d6470">You receive this because you signed up at ${escapeHtml(o.siteName)}. <a href="${unsubscribe}" style="color:#5d6470">Unsubscribe</a></div>`}<img src="${o.origin}/t/o/${o.id}" width="1" height="1" alt="" style="display:block;border:0">`;
  out = /<body[^>]*>/i.test(out) ? out.replace(/<body[^>]*>/i, (tag) => tag + pre) : pre + out;
  return /<\/body>/i.test(out) ? out.replace(/<\/body>/i, () => `${footer}</body>`) : out + footer;
}
