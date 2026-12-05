import { unified } from "@astrojs/markdown-remark";
import mdx from "@astrojs/mdx";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import remarkDirective from "remark-directive";
import { visit } from "unist-util-visit";
import { remarkAutoPhoto } from "./src/plugins/remark-photo.mjs";

const ADMONITION_LABELS = {
  note: "Note",
  tip: "Tip",
  warning: "Warning",
  danger: "Danger",
};

function remarkAdmonitions() {
  return (tree) => {
    visit(tree, (node) => {
      if (
        node.type === "containerDirective" ||
        node.type === "leafDirective" ||
        node.type === "textDirective"
      ) {
        if (!node.data) node.data = {};
        const data = node.data;
        const tagName = node.type === "textDirective" ? "span" : "div";
        const label =
          ADMONITION_LABELS[node.name] ??
          node.name.charAt(0).toUpperCase() + node.name.slice(1);

        data.hName = tagName;
        data.hProperties = {
          ...node.attributes,
          class: `admonition admonition-${node.name}`,
          ...(node.type === "containerDirective"
            ? { role: "note", "aria-label": label }
            : {}),
        };

        if (node.type === "containerDirective") {
          node.children = [
            {
              type: "paragraph",
              data: {
                hName: "p",
                hProperties: { class: "admonition-title" },
              },
              children: [{ type: "text", value: label }],
            },
            ...(node.children ?? []),
          ];
        }
      }
    });
  };
}

// https://astro.build/config
export default defineConfig({
  site: "https://alexgu.art",
  integrations: [react(), mdx(), sitemap()],
  markdown: {
    processor: unified({
      remarkPlugins: [remarkDirective, remarkAdmonitions, remarkAutoPhoto],
    }),
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
