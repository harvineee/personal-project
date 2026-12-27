import assert from "node:assert/strict";
import { test } from "node:test";
import { checkClick, clickUrl, personalise } from "../src/lib/email";
import { TEMPLATES, mergeTags, renderDesign } from "../src/lib/email-render";

const o = { id: "abc", origin: "https://cms.test", secret: "s".repeat(32), data: { name: "<b>Ana</b>" }, preheader: "Hi {{name}}", siteName: "Shop & Co" };

test("links are tracked with a signature that cannot be changed", () => {
  const html = personalise('<body><a class="x" href="https://a.com/?x=1&amp;y=2">Go</a><a href="mailto:a@b.c">m</a></body>', o);
  const url = new URL(html.match(/href="(https:\/\/cms\.test\/t\/c\/[^"]+)"/)![1].replaceAll("&#38;", "&"));
  assert.equal(url.searchParams.get("u"), "https://a.com/?x=1&y=2");
  assert.ok(checkClick(o.secret, "abc", url.searchParams.get("u")!, url.searchParams.get("s")!));
  assert.ok(!checkClick(o.secret, "abc", "https://evil.com", url.searchParams.get("s")!));
  assert.ok(html.includes('href="mailto:a@b.c"'));
  assert.ok(clickUrl(o.origin, o.secret, "abc", "https://a.com").startsWith("https://cms.test/t/c/abc?u="));
});

test("every email has one unsubscribe link and an open pixel", () => {
  for (const t of TEMPLATES) {
    const html = personalise(renderDesign(t.design, o.origin), o);
    assert.equal(html.split("/unsubscribe/abc").length, 2, t.id);
    assert.equal(html.split("/t/o/abc").length, 2, t.id);
    assert.ok(!html.includes("{{"), t.id);
  }
  const own = personalise('<a href="{{unsubscribe_url}}">Stop</a>', o);
  assert.equal(own.split("/unsubscribe/abc").length, 2);
});

test("contact data and owner text cannot inject HTML", () => {
  assert.equal(mergeTags("Hi {{name}}", o.data, true), "Hi &#60;b&#62;Ana&#60;/b&#62;");
  assert.equal(mergeTags("Hi {{ nick | friend }}", o.data, true), "Hi friend");
  const html = renderDesign({ accent: '"><script>', background: "x", blocks: [{ id: "1", type: "button", props: { label: "<script>", url: "javascript:alert(1)" } }] }, "");
  assert.ok(!html.includes("<script>") && !html.includes("javascript:"));
});
