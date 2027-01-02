import { getImage } from "astro:assets";

// Match the max-w-7xl container and responsive padding in Layout.
const mobileSizes = "(min-width: 40rem) calc(100vw - 4rem), calc(100vw - 3rem)";
export const photoSizes =
  "(min-width: 80rem) 75rem, (min-width: 64rem) calc(100vw - 5rem), " +
  mobileSizes;
export const cardSizes =
  "(min-width: 80rem) 36rem, (min-width: 64rem) calc(50vw - 4rem), (min-width: 48rem) calc(50vw - 3.25rem), " +
  mobileSizes;

export async function previewSrcset(src: ImageMetadata) {
  const widths =
    src.width > 960 ? [960, Math.min(src.width, 1800)] : [src.width];
  const variants = await Promise.all(
    widths.map(async (width) => {
      const image = await getImage({ src, width, format: "webp", quality: 80 });
      return `${image.src} ${width}w`;
    }),
  );
  return variants.join(", ");
}
