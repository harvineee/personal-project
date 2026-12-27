type PageLike = { id: string; parentId: string | null; slug: string; isHome: boolean; position: number };

/** Address of a page inside its site, including its parents: "/product/details". */
export function pagePath(page: PageLike, all: PageLike[]): string {
  if (page.isHome) return "/";
  const parts = [page.slug];
  let parent = all.find((p) => p.id === page.parentId);
  for (let i = 0; parent && i < 10; i++) {
    if (!parent.isHome) parts.unshift(parent.slug);
    parent = all.find((p) => p.id === parent!.parentId);
  }
  return "/" + parts.join("/");
}

/** Sitemap order with depth, for the builder sidebar. */
export function pageTree<T extends PageLike>(pages: T[]): { page: T; depth: number }[] {
  const out: { page: T; depth: number }[] = [];
  const seen = new Set<string>();
  const walk = (parentId: string | null, depth: number) => {
    for (const page of pages
      .filter((p) => (p.parentId ?? null) === parentId)
      .sort((a, b) => Number(b.isHome) - Number(a.isHome) || a.position - b.position)) {
      if (seen.has(page.id)) continue;
      seen.add(page.id);
      out.push({ page, depth });
      walk(page.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}
