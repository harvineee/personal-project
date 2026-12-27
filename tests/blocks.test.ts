import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { BLOCKS, createBlock } from "../src/blocks/meta";
import { ICONS } from "../src/blocks/icon";

test("every component in the library has a renderer and complete example content", () => {
  const source = readFileSync("src/blocks/render/index.tsx", "utf8");
  for (const [type, meta] of Object.entries(BLOCKS)) {
    assert.match(source, new RegExp(`^  "?${type}"?:`, "m"), `${type} has no renderer`);
    for (const field of meta.fields) assert.ok(field.key in meta.defaults, `${type}.${field.key} has no default`);
    assert.equal(createBlock(type, "a").w, meta.w);
  }
});

test("example pictures and icons exist", () => {
  const all = JSON.stringify(BLOCKS);
  for (const [, file] of all.matchAll(/"(\/art\/[^"]+)"/g)) assert.ok(existsSync(`public${file}`), file);
  for (const [, icon] of all.matchAll(/"icon":"([^"]+)"/g)) assert.ok(icon in ICONS, icon);
});
