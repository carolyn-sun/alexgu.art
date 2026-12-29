import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const component = readFileSync("src/components/Flow.astro", "utf8");
const source = stripTypeScriptTypes(
  component.split("<script>")[1].split("</script>")[0],
);

async function render({ poolAvailable = true } = {}) {
  const requests = [];
  let visibleUrl;
  const img = {
    set src(url) {
      visibleUrl = url;
      requests.push(url);
    },
    get src() {
      return visibleUrl;
    },
  };
  const tile = {
    dataset: {
      ready: "false",
      fallbackUrl: "fallback",
      fallbackSlug: "original",
    },
    offsetParent: {},
    href: "/original",
    querySelector: (selector) => (selector === "[data-flow-img]" ? img : null),
    setAttribute() {},
  };
  const grid = {
    dataset: {
      fallbackPool: JSON.stringify([{ u: "fallback", s: "original" }]),
    },
    querySelectorAll: () => [tile],
  };
  let complete = Promise.withResolvers();
  const button = {
    setAttribute() {},
    dataset: {},
    querySelector: () => null,
    addEventListener(_event, callback) {
      this.click = callback;
    },
    removeAttribute() {
      complete.resolve();
    },
  };
  runInNewContext(source, {
    document: {
      querySelector: (selector) =>
        selector === "[data-flow-grid]" ? grid : button,
    },
    window: { matchMedia: () => ({ matches: true }), setTimeout, clearTimeout },
    AbortSignal,
    fetch: async () => ({
      ok: true,
      json: async () => (poolAvailable ? [{ u: "random", s: "other" }] : []),
    }),
    Image: class {
      set src(url) {
        requests.push(`preload:${url}`);
        this.onerror();
      }
    },
  });
  await complete.promise;
  return {
    tile,
    img,
    requests,
    shuffle() {
      complete = Promise.withResolvers();
      button.click();
      return complete.promise;
    },
  };
}

test("the first visible image is the random pick, without a static request", async () => {
  const imageTag = component.match(/<img\b[^>]*data-flow-img[^>]*>/)?.[0];
  assert.ok(imageTag);
  assert.doesNotMatch(imageTag, /\bsrc=/);
  assert.match(component, /<noscript>\s*<img[^>]*src=\{tile.url\}/);
  const { requests, img, tile } = await render();
  assert.deepEqual(requests, ["random"]);
  assert.equal(tile.dataset.ready, "false");
  img.onload();
  assert.equal(tile.dataset.ready, "true");
  assert.equal(tile.href, "/other");
});

test("a failed initial image restores its fallback and link", async () => {
  const { requests, img, tile } = await render();
  img.onerror();
  img.onload();
  assert.deepEqual(requests, ["random", "fallback"]);
  assert.equal(tile.href, "/original");
  assert.equal(tile.dataset.ready, "true");
});

test("an empty pool still renders the local fallback", async () => {
  const { requests, tile } = await render({ poolAvailable: false });
  assert.deepEqual(requests, ["fallback"]);
  assert.equal(tile.href, "/original");
});

test("a failed manual shuffle keeps the visible image and destination", async () => {
  const { requests, img, tile, shuffle } = await render();
  img.onload();
  await shuffle();
  assert.deepEqual(requests, ["random", "preload:random"]);
  assert.equal(img.src, "random");
  assert.equal(tile.href, "/other");
});
