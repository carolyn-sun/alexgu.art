import assert from "node:assert/strict";
import { test } from "node:test";
import { showOriginal } from "../src/utils/show-original.ts";

test("loading the original clears responsive preview selection", () => {
  const image = {
    src: "preview.jpeg",
    srcset: "small.webp 960w, large.webp 1800w",
    sizes: "100vw",
    removeAttribute(name) {
      delete this[name];
    },
  };
  showOriginal(image, "original.jpeg");
  assert.equal(image.src, "original.jpeg");
  assert.equal(image.srcset, undefined);
  assert.equal(image.sizes, undefined);
});
