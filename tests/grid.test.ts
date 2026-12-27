import assert from "node:assert/strict";
import { test } from "node:test";
import { fit, nextRow, overlaps, place } from "../src/lib/grid";
import { pagePath, pageTree } from "../src/lib/pages";
import { safeUrl, siteHref, slugify, videoEmbed } from "../src/lib/url";
import type { Block } from "../src/lib/types";

const b = (id: string, x: number, y: number, w: number, h: number): Block => ({ id, x, y, w, h, type: "text", props: {} });

test("blocks stay inside the 12 columns", () => {
  assert.deepEqual(fit(b("a", 11, 0, 4, 1)), b("a", 9, 1, 4, 1));
  assert.deepEqual(fit(b("a", -3, 2.4, 20, 0)), b("a", 1, 2, 12, 1));
});

test("a dropped block stays put and pushes others down in a chain", () => {
  const out = place([b("a", 1, 1, 6, 2), b("b", 1, 3, 6, 2), b("c", 7, 1, 6, 2)], b("n", 1, 1, 4, 3));
  const get = (id: string) => out.find((x) => x.id === id)!;
  assert.equal(get("n").y, 1);
  assert.equal(get("a").y, 4);
  assert.equal(get("b").y, 6);
  assert.equal(get("c").y, 1);
  for (const p of out) for (const q of out) assert.ok(p === q || !overlaps(p, q));
  assert.equal(nextRow(out), 8);
});

test("page addresses include parents and the tree is in sitemap order", () => {
  const p = (id: string, parentId: string | null, position: number, isHome = false) => ({ id, parentId, slug: id, position, isHome });
  const all = [p("about", null, 2), p("product", null, 1), p("details", "product", 0), p("home", null, 5, true)];
  assert.equal(pagePath(all[2], all), "/product/details");
  assert.equal(pagePath(all[3], all), "/");
  assert.deepEqual(pageTree(all).map((t) => [t.page.id, t.depth]), [["home", 0], ["product", 0], ["details", 1], ["about", 0]]);
});

test("unsafe links are dropped", () => {
  for (const bad of ["javascript:alert(1)", " JavaScript:alert(1)", "data:text/html,x", "//evil.com", "/\\evil.com"]) assert.equal(safeUrl(bad), "");
  assert.equal(safeUrl("example.com/a"), "https://example.com/a");
  assert.equal(siteHref("/about", "/s/shop"), "/s/shop/about");
  assert.equal(siteHref("/", "/s/shop"), "/s/shop");
  assert.equal(siteHref("/", ""), "/");
  assert.equal(slugify("Have you automated your business?"), "have-you-automated-your-business");
  assert.equal(videoEmbed("https://youtu.be/dQw4w9WgXcQ"), "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
});
