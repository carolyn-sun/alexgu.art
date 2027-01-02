import { getImage } from "astro:assets";
import fs from "node:fs/promises";
import path from "node:path";

export interface GalleryMeta {
  slug: string;
  title: string;
  description?: string;
  date: string | null;
  formattedDate: string | null;
  photoCount: number;
  coverUrl: string | null;
}

export interface LqPhotoEntry {
  url: string;
  slug: string;
}

interface MdxDoc {
  galleryPreviews?: [string, ImageMetadata][];
  frontmatter: {
    title?: string;
    description?: string;
    date?: string | Date;
  };
}

const allDocs = import.meta.glob<MdxDoc>("../../docs/*/index.{md,mdx}", {
  eager: true,
});
const lqUrlByRelPath = new Map<string, string>();
const previews = new Map<string, ImageMetadata>();
const lqPhotosBySlug = new Map<string, string[]>();
for (const [key, doc] of Object.entries(allDocs)) {
  const slug = key.split("/").at(-2);
  if (!slug) continue;
  const urls: string[] = [];
  for (const [name, asset] of doc.galleryPreviews ?? []) {
    lqUrlByRelPath.set(`${slug}/${name}`, asset.src);
    previews.set(asset.src, asset);
    urls.push(asset.src);
  }
  lqPhotosBySlug.set(slug, urls);
}

export function resolveLqAssetUrl(
  slug: string,
  fileName: string,
): string | null {
  return lqUrlByRelPath.get(`${slug}/${fileName}`) ?? null;
}

export function getAllLqPhotos(): LqPhotoEntry[] {
  const entries: LqPhotoEntry[] = [];
  for (const [slug, urls] of lqPhotosBySlug.entries()) {
    for (const url of urls) {
      entries.push({ url, slug });
    }
  }
  return entries;
}

export function getLqPhotosForSlug(slug: string): string[] {
  return lqPhotosBySlug.get(slug) ?? [];
}

export function slugToTitle(slug: string): string {
  return slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function parseDateMeta(raw?: string | Date): {
  iso: string | null;
  formatted: string | null;
  timestamp: number;
} {
  if (!raw) return { iso: null, formatted: null, timestamp: 0 };
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return { iso: null, formatted: null, timestamp: 0 };
  }
  return {
    iso: parsed.toISOString().split("T")[0],
    formatted: parsed.toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
    }),
    timestamp: parsed.getTime(),
  };
}

// Find first photo for cover and count photos in the MDX file.
// Supports both new Markdown syntax ![..](./name) and legacy JSX <Photo json={var} />
async function readGalleryMdxInfo(
  slug: string,
  mdxFileName: string,
): Promise<{ coverUrl: string | null; photoCount: number }> {
  let coverUrl: string | null = null;
  let photoCount = 0;
  try {
    const absMdxPath = path.join(process.cwd(), "docs", slug, mdxFileName);
    const content = await fs.readFile(absMdxPath, "utf-8");

    const mdImages = Array.from(
      content.matchAll(/!\[[^\]]*\]\(\.\/([^)\s]+)/g),
    );
    photoCount = mdImages.length;

    // Primary: Markdown image syntax ![alt](./basename)
    if (mdImages.length > 0) {
      const baseName = mdImages[0][1].replace(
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
      coverUrl = lqPhotosBySlug.get(slug)?.[0] ?? null;
    }

    if (photoCount === 0) {
      photoCount = lqPhotosBySlug.get(slug)?.length ?? 0;
    }
  } catch (_e) {}
  return { coverUrl, photoCount };
}

export async function getGalleryCover(
  slug: string,
  mdxFileName: string,
): Promise<string | null> {
  const { coverUrl } = await readGalleryMdxInfo(slug, mdxFileName);
  return coverUrl;
}

let cachedGalleriesPromise: Promise<GalleryMeta[]> | null = null;

// Sorted newest-first by frontmatter date (with slug tiebreaker), memoized per build.
export function getGalleries(): Promise<GalleryMeta[]> {
  if (!cachedGalleriesPromise) {
    cachedGalleriesPromise = Promise.all(
      Object.entries(allDocs).map(async ([mdxKey, doc]) => {
        const slug = mdxKey.split("/").slice(-2, -1)[0];
        const title = doc.frontmatter.title || slugToTitle(slug);
        const description = doc.frontmatter.description;
        const dateMeta = parseDateMeta(doc.frontmatter.date);
        const { coverUrl, photoCount } = await readGalleryMdxInfo(
          slug,
          mdxKey.endsWith(".md") ? "index.md" : "index.mdx",
        );
        return {
          slug,
          title,
          description,
          date: dateMeta.iso,
          formattedDate: dateMeta.formatted,
          photoCount,
          coverUrl,
          _ts: dateMeta.timestamp,
        };
      }),
    ).then((items) =>
      items
        .sort((a, b) => b._ts - a._ts || a.slug.localeCompare(b.slug))
        .map(({ _ts: _, ...meta }) => meta),
    );
  }
  return cachedGalleriesPromise;
}

// Deterministic pick for the site-wide default og:image: newest gallery with a cover.
export function pickDefaultOgImage(galleries: GalleryMeta[]): string | null {
  return galleries.map((g) => g.coverUrl).find(Boolean) ?? null;
}

export function getPreviewAsset(url: string) {
  return previews.get(url);
}

export async function flowThumbnail(url: string): Promise<string> {
  const src = previews.get(url);
  if (!src) return url;
  const image = await getImage({
    src,
    width: Math.min(src.width, 480),
    format: "webp",
    quality: 72,
  });
  return image.src;
}
