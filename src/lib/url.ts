/** Only lets through link targets that are safe to put in href or src. */
export function safeUrl(input: unknown): string {
  const url = String(input ?? "").trim();
  if (!url) return "";
  if (/^(https?:\/\/|mailto:|tel:|#)/i.test(url)) return url;
  if (/^\/(?![/\\])/.test(url)) return url;
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(url)) return `https://${url}`;
  return "";
}

/** Turns a site link such as "/about" into the address it has under `base`. */
export function siteHref(input: unknown, base: string): string {
  const url = safeUrl(input);
  if (!url) return "#";
  if (url.startsWith("/files/")) return url;
  if (url.startsWith("/")) return base + (url === "/" && base ? "" : url) || "/";
  return url;
}

export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const youtube = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,20})/;
const vimeo = /vimeo\.com\/(?:video\/)?(\d+)/;

/** Embed address for a YouTube or Vimeo link, or null when it is neither. */
export function videoEmbed(input: unknown): string | null {
  const url = String(input ?? "");
  const yt = url.match(youtube);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const vm = url.match(vimeo);
  return vm ? `https://player.vimeo.com/video/${vm[1]}` : null;
}
