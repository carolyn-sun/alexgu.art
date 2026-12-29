import path from "node:path";
import { visit } from "unist-util-visit";

function extractNodeText(node) {
  if (!node) return "";
  if (typeof node.value === "string") return node.value;
  if (Array.isArray(node.children)) {
    return node.children.map(extractNodeText).join("");
  }
  return "";
}

function slugToTitle(slug) {
  return slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function isFilenamePlaceholder(alt, baseName, srcName) {
  if (!alt) return true;
  const lower = alt.toLowerCase();
  return lower === baseName.toLowerCase() || lower === srcName.toLowerCase();
}

export function remarkAutoPhoto() {
  return (tree, file) => {
    let photoIndex = 0;
    let sectionPhotoIndex = 0;
    const activeHeadings = new Map();
    const importNodes = [];
    const importedByBase = new Map();
    let hasPhotoImport = false;

    const dirName = file?.path ? path.basename(path.dirname(file.path)) : "";
    const seriesTitle = dirName ? slugToTitle(dirName) : "";

    // Check if Photo is already imported
    visit(tree, "mdxjsEsm", (node) => {
      if (
        node.value?.includes("Photo.astro") ||
        node.value?.includes("Photo.tsx")
      ) {
        hasPhotoImport = true;
      }
    });

    // Pre-pass: split paragraphs that contain multiple images (separated only
    // by whitespace text nodes) into one paragraph per image. Markdown parsers
    // merge consecutive `![]()` lines (no blank line between them) into a
    // single paragraph; if we leave it intact, the replaced <Photo> JSX nodes
    // get nested inside a single <p>, producing invalid HTML that breaks
    // React hydration on the first island in the paragraph.
    for (let i = tree.children.length - 1; i >= 0; i--) {
      const node = tree.children[i];
      if (node.type !== "paragraph") continue;
      const images = node.children.filter((c) => c.type === "image");
      if (images.length <= 1) continue;
      // Only split if every non-image child is pure whitespace text.
      const onlyImagesAndWs = node.children.every(
        (c) => c.type === "image" || (c.type === "text" && !c.value.trim()),
      );
      if (!onlyImagesAndWs) continue;

      // Replace this paragraph with one paragraph per image.
      const replacements = images.map((img) => ({
        type: "paragraph",
        children: [img],
      }));
      tree.children.splice(i, 1, ...replacements);
    }

    visit(tree, (node, index, parent) => {
      if (node.type === "heading") {
        const text = extractNodeText(node).trim();
        if (node.depth >= 2 && text) {
          activeHeadings.set(node.depth, text);
          for (const depth of Array.from(activeHeadings.keys())) {
            if (depth > node.depth) {
              activeHeadings.delete(depth);
            }
          }
          sectionPhotoIndex = 0;
        }
        return;
      }

      if (node.type !== "image") return;

      const src = node.url;
      // We only target local files that don't have http or / absolute paths
      if (src && (src.startsWith("./") || src.startsWith("../"))) {
        const base = src.replace(
          /\.(json|jpe?g|png|webp|gif|tiff?|heic)$/i,
          "",
        );
        const baseName = path.basename(base);
        const srcName = path.basename(src);

        photoIndex++;
        sectionPhotoIndex++;

        // Alt pipeline: author-provided descriptive alt wins; when missing or
        // merely the raw image filename, synthesize a contextual description
        // from the active section heading(s) and gallery series title.
        let alt = (node.alt || "").trim();
        if (isFilenamePlaceholder(alt, baseName, srcName)) {
          const headingTrail = Array.from(activeHeadings.entries())
            .sort(([a], [b]) => a - b)
            .map(([, text]) => text)
            .filter((text) => text.toLowerCase() !== "photos");

          if (headingTrail.length > 0 && seriesTitle) {
            alt = `Photograph ${sectionPhotoIndex} in ${headingTrail.join(" — ")}, from the ${seriesTitle} series`;
          } else if (seriesTitle) {
            alt = `Photograph ${photoIndex} from the ${seriesTitle} series`;
          } else {
            alt = `Photograph ${photoIndex} by Alexander Gu`;
          }
        }
        let cached = importedByBase.get(base);
        if (!cached) {
          const jsonVar = `PhotoJson_${photoIndex}`;
          const lqipVar = `PhotoLqip_${photoIndex}`;
          cached = { jsonVar, lqipVar };
          importedByBase.set(base, cached);

          const importStmt = `import ${jsonVar} from "${base}.json";\nimport ${lqipVar} from "${base}_lq.jpeg";`;

          const estree = {
            type: "Program",
            sourceType: "module",
            body: [
              {
                type: "ImportDeclaration",
                specifiers: [
                  {
                    type: "ImportDefaultSpecifier",
                    local: { type: "Identifier", name: jsonVar },
                  },
                ],
                source: {
                  type: "Literal",
                  value: `${base}.json`,
                  raw: `"${base}.json"`,
                },
              },
              {
                type: "ImportDeclaration",
                specifiers: [
                  {
                    type: "ImportDefaultSpecifier",
                    local: { type: "Identifier", name: lqipVar },
                  },
                ],
                source: {
                  type: "Literal",
                  value: `${base}_lq.jpeg`,
                  raw: `"${base}_lq.jpeg"`,
                },
              },
            ],
          };

          importNodes.push({
            type: "mdxjsEsm",
            value: importStmt,
            data: { estree },
          });
        }

        const { jsonVar, lqipVar } = cached;

        const altAttribute = alt
          ? [
              {
                type: "mdxJsxAttribute",
                name: "alt",
                value: {
                  type: "mdxJsxAttributeValueExpression",
                  value: JSON.stringify(alt),
                  data: {
                    estree: {
                      type: "Program",
                      body: [
                        {
                          type: "ExpressionStatement",
                          expression: {
                            type: "Literal",
                            value: alt,
                            raw: JSON.stringify(alt),
                          },
                        },
                      ],
                      sourceType: "module",
                    },
                  },
                },
              },
            ]
          : [];

        const photoNode = {
          type: "mdxJsxFlowElement",
          name: "Photo",
          attributes: [
            ...altAttribute,
            {
              type: "mdxJsxAttribute",
              name: "json",
              value: {
                type: "mdxJsxAttributeValueExpression",
                value: jsonVar,
                data: {
                  estree: {
                    type: "Program",
                    body: [
                      {
                        type: "ExpressionStatement",
                        expression: { type: "Identifier", name: jsonVar },
                      },
                    ],
                    sourceType: "module",
                  },
                },
              },
            },
            {
              type: "mdxJsxAttribute",
              name: "lqip",
              value: {
                type: "mdxJsxAttributeValueExpression",
                value: lqipVar,
                data: {
                  estree: {
                    type: "Program",
                    body: [
                      {
                        type: "ExpressionStatement",
                        expression: { type: "Identifier", name: lqipVar },
                      },
                    ],
                    sourceType: "module",
                  },
                },
              },
            },
          ],
          children: [],
        };

        // If parent is a paragraph and contains only this image, replace the paragraph
        if (parent && parent.type === "paragraph") {
          const onlyImage =
            parent.children.length === 1 && parent.children[0] === node;
          if (onlyImage) {
            Object.assign(parent, photoNode);
            return;
          }
        }

        // Replace node in-situ
        parent.children[index] = photoNode;
      }
    });

    if (photoIndex > 0) {
      if (!hasPhotoImport) {
        // Compute relative path to native Astro Photo component
        let photoComponentPath = "../../src/components/Photo.astro";

        if (file?.path && file.cwd) {
          const absolutePhotoPath = path.join(
            file.cwd,
            "src/components/Photo.astro",
          );
          let relPath = path.relative(
            path.dirname(file.path),
            absolutePhotoPath,
          );
          if (!relPath.startsWith(".")) relPath = `./${relPath}`;

          // Replace backslashes with forward slashes for Windows (just in case)
          photoComponentPath = relPath.split(path.sep).join("/");
        }

        const importPhotoStmt = `import Photo from "${photoComponentPath}";`;
        const estree = {
          type: "Program",
          sourceType: "module",
          body: [
            {
              type: "ImportDeclaration",
              specifiers: [
                {
                  type: "ImportDefaultSpecifier",
                  local: { type: "Identifier", name: "Photo" },
                },
              ],
              source: {
                type: "Literal",
                value: photoComponentPath,
                raw: `"${photoComponentPath}"`,
              },
            },
          ],
        };
        tree.children.unshift({
          type: "mdxjsEsm",
          value: importPhotoStmt,
          data: { estree },
        });
      }
      // Export only previews referenced by actual Markdown image nodes.
      const previews = [...importedByBase].map(([base, { lqipVar }]) => [
        `${path.basename(base)}_lq.jpeg`,
        lqipVar,
      ]);
      const declaration = {
        type: "ExportNamedDeclaration",
        specifiers: [],
        source: null,
        declaration: {
          type: "VariableDeclaration",
          kind: "const",
          declarations: [
            {
              type: "VariableDeclarator",
              id: { type: "Identifier", name: "galleryPreviews" },
              init: {
                type: "ArrayExpression",
                elements: previews.map(([name, variable]) => ({
                  type: "ArrayExpression",
                  elements: [
                    { type: "Literal", value: name },
                    { type: "Identifier", name: variable },
                  ],
                })),
              },
            },
          ],
        },
      };
      importNodes.push({
        type: "mdxjsEsm",
        value: `export const galleryPreviews = [${previews.map(([name, variable]) => `[${JSON.stringify(name)},${variable}]`).join(",")}];`,
        data: {
          estree: {
            type: "Program",
            sourceType: "module",
            body: [declaration],
          },
        },
      });
      tree.children.unshift(...importNodes);
    }
  };
}
