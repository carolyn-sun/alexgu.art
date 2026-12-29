import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { remarkAutoPhoto } from "../src/plugins/remark-photo.mjs";

for (const slug of readdirSync("docs")) {
  const dir = `docs/${slug}`;
  if (!existsSync(`${dir}/index.mdx`)) continue;
  test(`${slug} has complete photo assets`, () => {
    const mdx = readFileSync(`${dir}/index.mdx`, "utf8");
    for (const [, name] of mdx.matchAll(/!\[[^\]]*\]\(\.\/([^\s)]+)/g)) {
      const base = `${dir}/${name.replace(/\.(json|jpe?g|png|webp|gif|tiff?|heic)$/i, "")}`;
      assert.ok(existsSync(`${base}_lq.jpeg`), base);
      const meta = JSON.parse(readFileSync(`${base}.json`, "utf8"));
      assert.equal(new URL(meta._pre_url).origin, "https://r2.alexgu.art");
    }
  });
}

test("consecutive images become separate figures with shared imports", () => {
  const image = { type: "image", url: "./sample", alt: "Portrait" };
  const tree = {
    type: "root",
    children: [
      {
        type: "paragraph",
        children: [image, { type: "text", value: "\n" }, { ...image }],
      },
    ],
  };
  remarkAutoPhoto()(tree);
  assert.equal(
    tree.children[1].value,
    'export const galleryPreviews = [["sample_lq.jpeg",PhotoLqip_1]];',
  );
  assert.deepEqual(
    tree.children.map((node) => node.name ?? node.type),
    ["mdxjsEsm", "mdxjsEsm", "mdxjsEsm", "Photo", "Photo"],
  );
});
