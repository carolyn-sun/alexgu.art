import fs from "node:fs/promises";
import path from "node:path";

export interface GalleryMeta {
  slug: string;
  title: string;
  description?: string;
  coverUrl: string | null;
}

interface MdxDoc {
  frontmatter: {
    title?: string;
    description?: string;
  };
}

interface AssetModule {
  default: string | { src: string };
}

const lqAssetModules = import.meta.glob<AssetModule>(
  "../../docs/**/*_lq.jpeg",
  { eager: true },
);

const lqUrlByRelPath = new Map<string, string>();
for (const [key, mod] of Object.entries(lqAssetModules)) {
  const normalized = key.replace(/^(\.\.\/)+docs\//, "");
  const src = typeof mod.default === "string" ? mod.default : mod.default.src;
  if (src) {
    lqUrlByRelPath.set(normalized, src);
  }
}

export function resolveLqAssetUrl(
  slug: string,
  fileName: string,
): string | null {
  return lqUrlByRelPath.get(`${slug}/${fileName}`) ?? null;
}

export function slugToTitle(slug: string): string {
  return slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

// Find first photo for cover using Vite-hashed asset URLs (no public/docs duplication).
// Supports both new Markdown syntax ![..](./name) and legacy JSX <Photo json={var} />
export async function getGalleryCover(
  slug: string,
  mdxFileName: string,
): Promise<string | null> {
  let coverUrl: string | null = null;
  try {
    const absMdxPath = path.join(process.cwd(), "docs", slug, mdxFileName);
    const content = await fs.readFile(absMdxPath, "utf-8");

    // Primary: Markdown image syntax ![alt](./basename)
    const mdImageMatch = content.match(/!\[[^\]]*\]\(\.\/([^)\s]+)/);
    if (mdImageMatch) {
      const baseName = mdImageMatch[1].replace(
        /\.(jpe?g|png|webp|gif|tiff?|heic)$/i,
        "",
      );
      coverUrl = resolveLqAssetUrl(slug, `${baseName}_lq.jpeg`);
    }

    // Fallback: legacy JSX <Photo json={var} />
    if (!coverUrl) {
      const photoMatch = content.match(/<Photo.*?json={(\w+)}/);
      if (photoMatch) {
        const varName = photoMatch[1];
        const importRegex = new RegExp(
          `import\\s+${varName}\\s+from\\s+["'](.*?\\.json)["']`,
        );
        const importMatch = content.match(importRegex);
        if (importMatch) {
          const jsonFileName = importMatch[1];
          const baseName = path.basename(jsonFileName, ".json");
          coverUrl = resolveLqAssetUrl(slug, `${baseName}_lq.jpeg`);
        }
      }
    }

    // Final fallback: first _lq.jpeg asset in folder
    if (!coverUrl) {
      const prefix = `${slug}/`;
      const firstKey = Array.from(lqUrlByRelPath.keys())
        .filter((k) => k.startsWith(prefix))
        .sort((a, b) => a.localeCompare(b))[0];
      if (firstKey) {
        coverUrl = lqUrlByRelPath.get(firstKey) ?? null;
      }
    }
  } catch (_e) {}
  return coverUrl;
}

let cachedGalleriesPromise: Promise<GalleryMeta[]> | null = null;

// Deterministic slug order, memoized so build pages don't re-read every MDX repeatedly.
export function getGalleries(): Promise<GalleryMeta[]> {
  if (!cachedGalleriesPromise) {
    const allDocs = import.meta.glob<MdxDoc>("../../docs/**/index.{md,mdx}", {
      eager: true,
    });

    cachedGalleriesPromise = Promise.all(
      Object.entries(allDocs)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(async ([mdxKey, doc]) => {
          const slug = mdxKey.split("/").slice(-2, -1)[0];
          const title = doc.frontmatter.title || slugToTitle(slug);
          const description = doc.frontmatter.description;
          const coverUrl = await getGalleryCover(
            slug,
            mdxKey.endsWith(".md") ? "index.md" : "index.mdx",
          );
          return { slug, title, description, coverUrl };
        }),
    );
  }
  return cachedGalleriesPromise;
}

// Deterministic pick for the site-wide default og:image: first cover in slug
// order, independent of glob order.
export function pickDefaultOgImage(galleries: GalleryMeta[]): string | null {
  const sorted = [...galleries].sort((a, b) => a.slug.localeCompare(b.slug));
  return sorted.map((g) => g.coverUrl).find(Boolean) ?? null;
}
