import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

test("a failed shuffle keeps the visible image and destination", async () => {
  const source = readFileSync("src/components/Flow.astro", "utf8")
    .split("<script>")[1]
    .split("</script>")[0];
  const img = { src: "original" };
  const tile = {
    dataset: { currentUrl: "original" },
    offsetParent: {},
    href: "/original",
    querySelector: () => img,
    setAttribute() {},
  };
  const grid = { dataset: {}, querySelectorAll: () => [tile] };
  let done;
  const completed = new Promise((resolve) => {
    done = resolve;
  });
  const button = {
    dataset: {},
    querySelector: () => null,
    addEventListener() {},
    removeAttribute: done,
  };
  let attempted = false;
  runInNewContext(stripTypeScriptTypes(source), {
    document: {
      querySelector: (selector) =>
        selector === "[data-flow-grid]" ? grid : button,
    },
    window: { matchMedia: () => ({ matches: true }), setTimeout, clearTimeout },
    AbortSignal,
    fetch: async () => ({
      ok: true,
      json: async () => [{ u: "missing", s: "other" }],
    }),
    Image: class {
      set src(_url) {
        attempted = true;
        this.onerror();
      }
    },
  });
  await completed;
  assert.ok(attempted);
  assert.equal(tile.href, "/original");
  assert.equal(img.src, "original");
});
