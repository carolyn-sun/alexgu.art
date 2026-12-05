import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type React from "react";
import { useEffect, useRef, useState } from "react";

interface ExifData {
  [key: string]: unknown;
  _pre_url: string;
}

type LqipInput =
  | string
  | { src: string }
  | { default: string | { src: string } };

interface PhotoProps {
  lqip?: LqipInput;
  json: ExifData;
  alt?: string;
}

const getLqipSrc = (src: string): string => {
  const extIdx = src.lastIndexOf(".");
  if (extIdx === -1) return `${src}_lq.jpeg`;
  return `${src.slice(0, extIdx)}_lq.jpeg`;
};

const extractLqipSrc = (lqip?: LqipInput): string => {
  if (!lqip) return "";
  if (typeof lqip === "string") return lqip;
  if ("src" in lqip && typeof lqip.src === "string") return lqip.src;
  if ("default" in lqip) {
    const d = lqip.default;
    if (typeof d === "string") return d;
    if (typeof d === "object" && d !== null && typeof d.src === "string") {
      return d.src;
    }
  }
  return "";
};

const EXIF_LABELS: Record<string, string> = {
  FocalLength: "Focal Length",
  FNumber: "Aperture",
  ExposureTime: "Shutter",
  ISO: "ISO",
  MeteringMode: "Metering",
  ExposureProgram: "Program",
  ExposureCompensation: "Exp. Bias",
  LensModel: "Lens",
  ExposureMode: "Exposure Mode",
  WhiteBalance: "White Balance",
  CustomRendered: "Rendered",
  date: "Date",
};

const formatExifLabel = (key: string): string =>
  EXIF_LABELS[key] ?? key.replace(/([a-z])([A-Z])/g, "$1 $2");

const formatExifValue = (key: string, value: unknown): string => {
  if (typeof value === "number") {
    if (key === "ExposureTime" && value > 0) {
      return value < 1 ? `1/${Math.round(1 / value)}s` : `${value}s`;
    }
    if (key === "FocalLength") {
      return `${value}mm`;
    }
    if (key === "FNumber") {
      return `f/${value}`;
    }
    if (key === "ExposureCompensation") {
      return value > 0 ? `+${value} EV` : `${value} EV`;
    }
  }
  return String(value);
};

const Photo: React.FC<PhotoProps> = ({ lqip, json, alt }) => {
  const [src, setSrc] = useState<string>(json?._pre_url ?? "");
  const [showOriginal, setShowOriginal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [imgSrc, setImgSrc] = useState<string>(() => extractLqipSrc(lqip));
  const [hover, setHover] = useState(false);
  const activeLoaderRef = useRef<HTMLImageElement | null>(null);
  const figureRef = useRef<HTMLElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const extracted = extractLqipSrc(lqip);
    if (json?._pre_url) {
      setSrc(json._pre_url);
      if (!showOriginal) {
        setImgSrc(extracted || getLqipSrc(json._pre_url));
      }
    } else if (extracted && !showOriginal) {
      setImgSrc(extracted);
    }
  }, [json, lqip, showOriginal]);

  useEffect(() => {
    return () => {
      const loader = activeLoaderRef.current;
      if (loader) {
        loader.onload = null;
        loader.onerror = null;
        activeLoaderRef.current = null;
      }
    };
  }, []);

  const handleClick = () => {
    if (!showOriginal && src && !loading) {
      const buttonHadFocus = document.activeElement === buttonRef.current;
      setLoading(true);
      setError(false);
      const originalImg = new window.Image();
      activeLoaderRef.current = originalImg;
      originalImg.onload = () => {
        if (activeLoaderRef.current !== originalImg) return;
        activeLoaderRef.current = null;
        setImgSrc(src);
        setLoading(false);
        setShowOriginal(true);
        setError(false);
        if (buttonHadFocus || document.activeElement === buttonRef.current) {
          window.requestAnimationFrame(() => {
            figureRef.current?.focus({ preventScroll: true });
          });
        }
      };
      originalImg.onerror = () => {
        if (activeLoaderRef.current !== originalImg) return;
        activeLoaderRef.current = null;
        setLoading(false);
        setError(true);
      };
      originalImg.src = src;
    }
  };

  const exifEntries = json
    ? Object.entries(json).filter(
        ([key, value]) =>
          !key.startsWith("_") &&
          value !== null &&
          value !== undefined &&
          value !== "",
      )
    : [];

  const statusMessage = loading
    ? "Loading full-resolution photograph..."
    : error
      ? "Failed to load full-resolution photograph. Activate to retry."
      : showOriginal
        ? "Full-resolution photograph loaded."
        : "";

  const resolvedAlt = alt?.trim() || "Photograph by Alexander Gu";

  return (
    <figure
      ref={figureRef}
      tabIndex={-1}
      className="relative w-full my-14 md:my-20 group overflow-visible focus:outline-none"
    >
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {statusMessage}
      </div>

      <div
        className="group/photo relative overflow-clip rounded-2xl shadow-2xl bg-zinc-100 dark:bg-zinc-900 border border-black/5 dark:border-white/5"
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") setHover(true);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") setHover(false);
        }}
      >
        <motion.img
          src={imgSrc}
          alt={resolvedAlt}
          className="w-full h-auto block rounded-none shadow-none"
          style={{
            filter: showOriginal
              ? "none"
              : "blur(1px) brightness(0.85) saturate(0.8)",
            transition: prefersReducedMotion
              ? "none"
              : "filter 0.8s cubic-bezier(0.16, 1, 0.3, 1)",
          }}
          draggable={false}
          animate={{
            scale: !prefersReducedMotion && hover && !showOriginal ? 1.01 : 1,
          }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.4 }}
        />

        {!showOriginal && (
          <button
            ref={buttonRef}
            type="button"
            onClick={handleClick}
            disabled={loading}
            aria-busy={loading}
            aria-label={
              error
                ? `Failed to load high-resolution photo (${resolvedAlt}). Activate to retry.`
                : `Load high-resolution photo: ${resolvedAlt}`
            }
            className="absolute inset-0 z-10 w-full h-full cursor-pointer disabled:cursor-wait bg-transparent border-0 p-0 focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-white rounded-2xl"
          />
        )}

        <AnimatePresence>
          {!showOriginal && !loading && (
            <motion.div
              aria-hidden="true"
              initial={{ opacity: prefersReducedMotion ? 1 : 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
              className="absolute inset-0 z-20 pointer-events-none flex flex-col justify-end items-center p-4 md:p-6"
            >
              <div
                className={`sticky bottom-4 md:bottom-6 inline-flex items-center gap-2 backdrop-blur-md px-4 py-2 md:px-6 md:py-3 rounded-full text-xs font-bold tracking-[0.14em] uppercase shadow-2xl border transition-all duration-300 ${
                  error
                    ? "bg-red-950/90 border-red-400/50 text-red-50 opacity-100 translate-y-0"
                    : `bg-black/75 border-white/20 text-white ${
                        hover
                          ? "opacity-100 translate-y-0"
                          : "opacity-100 translate-y-0 [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:translate-y-2 [@media(hover:hover)_and_(pointer:fine)]:group-focus-within/photo:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-focus-within/photo:translate-y-0"
                      }`
                }`}
              >
                <svg
                  className="w-3.5 h-3.5 shrink-0 opacity-90"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                >
                  {error ? (
                    <path
                      d="M8 5v3.5M8 11h.007M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0Z"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ) : (
                    <path
                      d="M10 2.5h3.5V6M6 13.5H2.5V10M13.5 2.5 9.25 6.75M2.5 13.5l4.25-4.25"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                </svg>
                <span className="hidden [@media(hover:hover)_and_(pointer:fine)]:inline">
                  {error ? "Failed — Click to Retry" : "Reveal High-Res"}
                </span>
                <span className="[@media(hover:hover)_and_(pointer:fine)]:hidden">
                  {error ? "Failed — Tap to Retry" : "Tap for High-Res"}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {loading && (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-black/25 backdrop-blur-sm z-30 pointer-events-none"
          >
            <div className="sticky top-0 h-dvh max-h-full flex items-center justify-center">
              {prefersReducedMotion ? (
                <span className="px-4 py-2 rounded-full bg-black/80 text-white text-xs font-bold tracking-[0.14em] uppercase">
                  Loading...
                </span>
              ) : (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                  className="w-10 h-10 border-[3px] border-white/25 border-t-white rounded-full"
                />
              )}
            </div>
          </div>
        )}
      </div>

      {exifEntries.length > 0 && (
        <figcaption className="mt-4 md:mt-6 p-5 md:p-7 rounded-2xl bg-zinc-100/70 dark:bg-zinc-900/50 backdrop-blur-sm border border-zinc-200/80 dark:border-zinc-800/70">
          <dl className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-6 gap-y-5 md:gap-y-6 m-0">
            {exifEntries.map(([key, value]) => (
              <div key={key} className="flex flex-col gap-1.5">
                <dt className="uppercase tracking-[0.12em] text-zinc-600 dark:text-zinc-300 font-extrabold text-xs">
                  {formatExifLabel(key)}
                </dt>
                <dd
                  className="m-0 font-bold text-zinc-900 dark:text-zinc-100 text-sm tracking-tight break-words tabular-nums"
                  style={{ fontFamily: "'Saira Variable', sans-serif" }}
                >
                  {formatExifValue(key, value)}
                </dd>
              </div>
            ))}
          </dl>
        </figcaption>
      )}
    </figure>
  );
};

export default Photo;
