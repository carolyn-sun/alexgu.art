import { motion, useReducedMotion, type Variants } from "framer-motion";
import type React from "react";
import { useEffect, useState } from "react";

const LQ_IMAGES_JSON = "/lqImages.json";
const COLUMN_COUNT = 4;
const IMAGE_COUNT = 16;
const ITEMS_PER_COLUMN = IMAGE_COUNT / COLUMN_COUNT;
const SKELETON_COLUMNS = Array.from({ length: COLUMN_COUNT }, (_, colIdx) =>
  Array.from({ length: ITEMS_PER_COLUMN }, (_, itemIdx) => ({
    key: `skeleton-${colIdx}-${itemIdx}`,
    colIdx,
    itemIdx,
  })),
);

function aspectRatioFor(colIdx: number, itemIdx: number): string {
  const mod = (colIdx + itemIdx) % 3;
  return mod === 0 ? "3/4" : mod === 1 ? "1/1" : "4/3";
}

function shuffle<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const Flow: React.FC = () => {
  const [columns, setColumns] = useState<string[][]>([]);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const controller = new AbortController();

    fetch(LQ_IMAGES_JSON, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Failed to fetch ${LQ_IMAGES_JSON}: ${res.status}`);
        }
        return res.json();
      })
      .then((images: unknown) => {
        if (!Array.isArray(images)) return;
        const validImages = images.filter(
          (img): img is string => typeof img === "string",
        );
        const picked = shuffle(validImages).slice(0, IMAGE_COUNT);
        const cols: string[][] = Array.from({ length: COLUMN_COUNT }, () => []);
        picked.forEach((img, i) => {
          cols[i % COLUMN_COUNT].push(img);
        });
        setColumns(cols);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        console.error("Failed to load gallery flow images:", err);
      });

    return () => controller.abort();
  }, []);

  const container: Variants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: prefersReducedMotion
        ? { duration: 0 }
        : {
            staggerChildren: 0.1,
            delayChildren: 0.3,
          },
    },
  };

  const item: Variants = {
    hidden: prefersReducedMotion
      ? { opacity: 1, scale: 1, y: 0 }
      : { opacity: 0, scale: 0.9, y: 20 },
    show: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: prefersReducedMotion
        ? { duration: 0 }
        : {
            duration: 0.8,
            ease: [0.16, 1, 0.3, 1],
          },
    },
  };

  const isLoading = columns.length === 0;

  return (
    <motion.div
      role="img"
      aria-label="Preview collage of selected photographs from Alexander Gu's portfolio"
      variants={container}
      initial={prefersReducedMotion ? false : "hidden"}
      animate="show"
      className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-6 p-3 md:p-8 bg-zinc-100/40 dark:bg-white/[0.02] backdrop-blur-2xl rounded-[2rem] md:rounded-[3rem] border border-black/[0.04] dark:border-white/[0.04] shadow-[0_24px_80px_-24px_rgba(0,0,0,0.1)]"
    >
      {isLoading
        ? SKELETON_COLUMNS.map((col, idx) => (
            <div
              key={`skeleton-col-${idx}`}
              aria-hidden="true"
              className={`flex-1 flex flex-col gap-3 md:gap-8 ${idx % 2 === 1 ? "mt-8 md:mt-12" : ""} ${idx >= 2 ? "hidden md:flex" : ""}`}
            >
              {col.map(({ key, colIdx, itemIdx }) => (
                <div
                  key={key}
                  className="relative w-full overflow-hidden rounded-[1.25rem] md:rounded-[2.25rem] bg-zinc-200/70 dark:bg-zinc-900/80 motion-safe:animate-pulse border border-black/5 dark:border-white/5"
                  style={{ aspectRatio: aspectRatioFor(colIdx, itemIdx) }}
                />
              ))}
            </div>
          ))
        : columns.map((col, idx) => (
            <div
              key={`col-${idx}`}
              aria-hidden="true"
              className={`flex-1 flex flex-col gap-3 md:gap-8 ${idx % 2 === 1 ? "mt-8 md:mt-12" : ""} ${idx >= 2 ? "hidden md:flex" : ""}`}
            >
              {col.map((img, i) => (
                <motion.div
                  key={img}
                  variants={item}
                  className="relative w-full overflow-hidden rounded-[1.25rem] md:rounded-[2.25rem] bg-zinc-200 dark:bg-zinc-900 shadow-sm border border-black/5 dark:border-white/5"
                  style={{ aspectRatio: aspectRatioFor(idx, i) }}
                >
                  <img
                    src={img}
                    alt=""
                    className="absolute inset-0 w-full h-full object-cover transition-all duration-1000 ease-out"
                    loading="lazy"
                  />
                </motion.div>
              ))}
            </div>
          ))}
    </motion.div>
  );
};

export default Flow;
