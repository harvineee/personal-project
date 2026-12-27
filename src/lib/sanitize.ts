import "server-only";
import sanitize from "sanitize-html";

/** Blog articles: formatting, links and pictures only. */
export const cleanHtml = (html: string) =>
  sanitize(html, {
    allowedTags: ["p", "br", "h2", "h3", "strong", "b", "em", "i", "u", "s", "a", "ul", "ol", "li", "blockquote", "img", "hr", "code", "pre"],
    allowedAttributes: { a: ["href", "rel"], img: ["src", "alt"] },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    transformTags: { a: sanitize.simpleTransform("a", { rel: "noopener" }) },
  });
