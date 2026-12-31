import { motion, useDragControls } from "framer-motion";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { SITE_URL } from "../../utils/site-config";
import BrowserView from "./BrowserView";
import type { Gallery, Photo, WindowState } from "./types";

interface WindowProps extends WindowState {
  onClose: (id: string) => void;
  onFocus: (id: string) => void;
  constraintsRef: React.RefObject<HTMLElement | null>;
}

const MacOSWindow: React.FC<WindowProps> = ({
  id,
  title,
  type,
  content,
  zIndex,
  onClose,
  onFocus,
  initialPos,
  constraintsRef,
}) => {
  const dragControls = useDragControls();
  const [size, setSize] = useState({
    width:
      type === "preview"
        ? 600
        : type === "settings"
          ? 600
          : type === "browser"
            ? 800
            : 520,
    height:
      type === "preview"
        ? 450
        : type === "settings"
          ? 450
          : type === "browser"
            ? 600
            : 420,
  });
  const [isResizing, setIsResizing] = useState(false);
  const resizeCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      resizeCleanupRef.current?.();
    };
  }, []);

  const startResize = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    resizeCleanupRef.current?.();
    setIsResizing(true);

    const startX = e.clientX;
    const startY = e.clientY;
    const startWidth = size.width;
    const startHeight = size.height;

    const onPointerMove = (moveE: PointerEvent) => {
      const newWidth = Math.max(280, startWidth + (moveE.clientX - startX));
      const newHeight = Math.max(200, startHeight + (moveE.clientY - startY));
      setSize({ width: newWidth, height: newHeight });
    };

    const cleanup = () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      resizeCleanupRef.current = null;
    };

    const onPointerUp = () => {
      setIsResizing(false);
      cleanup();
    };

    resizeCleanupRef.current = cleanup;
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
  };

  return (
    <motion.div
      role="dialog"
      aria-label={title}
      initial={{ scale: 0.94, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.94, opacity: 0 }}
      drag={!isResizing}
      dragControls={dragControls}
      dragListener={false}
      dragConstraints={constraintsRef}
      dragElastic={0}
      dragMomentum={false}
      onPointerDown={() => onFocus(id)}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose(id);
        }
      }}
      style={{
        zIndex,
        left: `min(${initialPos.x}px, max(8px, calc(100vw - 320px)))`,
        top: `min(${initialPos.y}px, max(8px, calc(100dvh - 300px)))`,
        position: "absolute",
        width: type === "preview" ? "auto" : size.width,
        height: type === "preview" ? "auto" : size.height,
        minWidth: 280,
        minHeight: 200,
        maxWidth: "calc(100vw - 16px)",
        maxHeight: "calc(100dvh - 104px)",
      }}
      className="bg-[#dfdfdf] shadow-[0_30px_70px_rgba(0,0,0,0.5)] border border-[#777] rounded-t-xl flex flex-col pointer-events-auto overflow-hidden"
    >
      {/* 2000s Aqua Title Bar - Brushed Metal style (drag handle only) */}
      <div
        onPointerDown={(e) => {
          if ((e.target as Element).closest("button")) return;
          dragControls.start(e);
        }}
        className="h-8 flex items-center px-3 gap-2 bg-gradient-to-b from-[#f6f6f6] via-[#d1d1d1] to-[#a5a5a5] rounded-t-xl border-b border-[#666] cursor-grab active:cursor-grabbing select-none touch-none relative shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]"
      >
        <div className="flex gap-1.5 z-10 px-1">
          <button
            type="button"
            aria-label={`Close ${title} window`}
            onClick={(e) => {
              e.stopPropagation();
              onClose(id);
            }}
            className="w-4 h-4 rounded-full bg-[#ff5f57] border border-[#912d28] shadow-[inset_0_1px_1px_rgba(0,0,0,0.2)] hover:brightness-110 active:brightness-90 flex items-center justify-center group cursor-pointer"
          >
            <span
              aria-hidden="true"
              className="opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 text-[#600] text-[11px] font-black leading-none pb-0.5"
            >
              ×
            </span>
          </button>
          <span
            aria-hidden="true"
            className="w-4 h-4 rounded-full bg-[#febc2e] border border-[#a37c15] shadow-[inset_0_1px_1px_rgba(0,0,0,0.2)]"
          />
          <span
            aria-hidden="true"
            className="w-4 h-4 rounded-full bg-[#28c840] border border-[#1d8a2d] shadow-[inset_0_1px_1px_rgba(0,0,0,0.2)]"
          />
        </div>
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none px-16">
          <h2 className="text-[13px] font-bold text-[#222] truncate drop-shadow-[0_1px_0_rgba(255,255,255,0.6)]">
            {title}
          </h2>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-auto bg-white relative p-4 sm:p-6 pointer-events-auto">
        {type === "folder" ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 sm:gap-6">
            {(content.photos ?? []).map((photo: Photo) => (
              <button
                key={photo.url}
                type="button"
                aria-label={`Preview photo ${photo.name}`}
                className="flex flex-col items-center gap-2 group cursor-pointer p-1 rounded"
                onClick={(e) => {
                  e.stopPropagation();
                  content.onOpenPhoto?.(photo);
                }}
              >
                <div className="w-24 h-24 bg-white border border-[#ccc] shadow-sm flex items-center justify-center p-1 group-hover:border-[#3855a2] group-hover:shadow-md transition-all">
                  <img
                    src={photo.url}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="max-w-full max-h-full object-contain"
                  />
                </div>
                <span className="text-xs text-[#222] text-center font-bold px-1 rounded group-hover:bg-[#3855a2] group-hover:text-white line-clamp-2 leading-tight">
                  {photo.name}
                </span>
              </button>
            ))}
          </div>
        ) : type === "root" ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6 sm:gap-8">
            {(content.galleries ?? []).map((g: Gallery) => (
              <button
                key={g.slug}
                type="button"
                aria-label={`Open ${g.title} folder`}
                className="flex flex-col items-center gap-2 group cursor-pointer p-1 rounded"
                onClick={() => content.onOpenFolder?.(g)}
              >
                <div className="w-16 h-16 relative flex items-center justify-center">
                  <svg
                    style={{ width: "56px", height: "56px" }}
                    className="drop-shadow-md group-hover:brightness-110"
                    viewBox="0 0 48 48"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 10C4 8.89543 4.89543 8 6 8H18L22 12H42C43.1046 12 44 12.8954 44 14V38C44 39.1046 43.1046 40 42 40H6C4.89543 40 4 39.1046 4 38V10Z"
                      fill="#78B9EB"
                    />
                    <path
                      d="M4 14H44V38C44 39.1046 43.1046 40 42 40H6C4.89543 40 4 39.1046 4 38V14Z"
                      fill="#5899CB"
                    />
                    <path
                      d="M6 14C4.89543 14 4 14.8954 4 16V38C4 39.1046 4.89543 40 6 40H42C43.1046 40 44 39.1046 44 38V16C44 14.8954 43.1046 14 42 14H6Z"
                      fill="#CDE7F7"
                      fillOpacity="0.8"
                    />
                  </svg>
                </div>
                <span className="text-xs text-[#222] font-bold text-center px-1 group-hover:bg-[#3855a2] group-hover:text-white rounded uppercase tracking-tight">
                  {g.title}
                </span>
              </button>
            ))}
          </div>
        ) : type === "settings" ? (
          <div className="flex flex-col gap-8 h-full">
            <div>
              <h3 className="text-sm font-black text-[#333] border-b border-[#ccc] pb-1.5 mb-4 uppercase tracking-wider">
                Appearance
              </h3>
              <div className="flex flex-wrap gap-4">
                {[
                  { name: "Classic Blue", color: "#3855a2" },
                  { name: "Graphite", color: "#444444" },
                  { name: "Silver", color: "#b4b4b4" },
                  { name: "Bondi Tea", color: "#008080" },
                  { name: "Deep Purple", color: "#4a2c52" },
                ].map((c) => (
                  <button
                    key={c.color}
                    type="button"
                    onClick={() =>
                      content.onSetBg?.({ type: "color", val: c.color })
                    }
                    className="flex flex-col items-center gap-1.5 group cursor-pointer p-1 rounded"
                  >
                    <div
                      aria-hidden="true"
                      className="w-12 h-12 rounded border border-[#767676] shadow-inner"
                      style={{ backgroundColor: c.color }}
                    />
                    <span className="text-xs font-bold text-[#444] group-hover:text-[#3855a2]">
                      {c.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 min-h-0 flex flex-col">
              <h3 className="text-sm font-black text-[#333] border-b border-[#ccc] pb-1.5 mb-4 uppercase tracking-wider">
                Photography Wallpapers
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 overflow-auto pr-2 pb-4 h-full">
                {(content.allPhotos ?? []).map((p: Photo) => (
                  <button
                    key={p.url}
                    type="button"
                    aria-label={`Set wallpaper to ${p.name}`}
                    onClick={() =>
                      content.onSetBg?.({ type: "image", val: p.url })
                    }
                    className="flex flex-col items-center gap-1 group border border-transparent hover:border-blue-500 p-1 cursor-pointer rounded"
                  >
                    <img
                      src={p.url}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="w-full h-16 object-cover border border-[#ccc]"
                    />
                    <span className="text-xs font-bold text-[#525252] line-clamp-1">
                      {p.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : type === "mail" ? (
          <div className="flex flex-col sm:flex-row h-full bg-white">
            {/* Mail Sidebar */}
            <div className="w-full sm:w-40 border-b sm:border-b-0 sm:border-r border-[#ccc] bg-[#f0f4f9] p-3 flex flex-col gap-4 shrink-0">
              <div>
                <h3 className="text-xs font-black text-[#525252] uppercase tracking-wider mb-2">
                  Mailboxes
                </h3>
                <ul className="flex sm:flex-col gap-1 list-none p-0 m-0">
                  <li className="bg-[#3855a2] text-white px-2 py-1 rounded text-xs font-bold cursor-default">
                    Inbox
                  </li>
                  <li className="px-2 py-1 text-xs font-medium text-[#333] hover:bg-[#d0d8e4] rounded cursor-default">
                    Sent
                  </li>
                  <li className="px-2 py-1 text-xs font-medium text-[#333] hover:bg-[#d0d8e4] rounded cursor-default">
                    Drafts
                  </li>
                  <li className="px-2 py-1 text-xs font-medium text-[#333] hover:bg-[#d0d8e4] rounded cursor-default">
                    Trash
                  </li>
                </ul>
              </div>
            </div>
            {/* Mail Content */}
            <div className="flex-1 flex flex-col min-w-0">
              <div className="p-6 border-b border-[#eee]">
                <h3 className="text-xl font-bold text-[#222] mb-1">
                  Contact for Archive
                </h3>
                <div className="text-xs text-[#525252] flex flex-col gap-1">
                  <div>
                    From:{" "}
                    <span className="text-black font-bold">Alexander Gu</span>
                  </div>
                  <div>
                    To: <span className="text-black font-bold">Visitor</span>
                  </div>
                </div>
              </div>
              <div className="flex-1 p-6 sm:p-8 text-sm leading-relaxed text-[#333] font-medium overflow-auto">
                <p className="mb-6">Hello,</p>
                <p className="mb-6">
                  You can reach me at my primary email address for any inquiries
                  regarding the photographic works or the archive itself:
                </p>
                <div className="mb-8">
                  <a
                    href={`mailto:${content.email}`}
                    className="text-lg font-black text-[#3855a2] underline underline-offset-4 hover:text-[#2a448a] transition-colors"
                  >
                    {content.email}
                  </a>
                </div>
                <p className="mb-2">Visit my personal website:</p>
                <a
                  href={SITE_URL}
                  className="text-lg font-black text-[#3855a2] underline underline-offset-4 hover:text-[#2a448a] transition-colors"
                >
                  {SITE_URL.replace(/^https?:\/\//, "")}
                </a>
                <p className="mt-12 text-xs text-[#525252] italic">
                  Sent from my PowerBook G4
                </p>
                <p className="mt-3 text-[11px] text-[#767676]">
                  Unofficial nostalgic desktop tribute — not affiliated with or
                  endorsed by Apple Inc.{" "}
                  <a
                    href="/THIRD-PARTY-LICENSES.txt"
                    className="underline hover:text-[#3855a2]"
                  >
                    Third-Party Licenses
                  </a>
                </p>
              </div>
            </div>
          </div>
        ) : type === "browser" ? (
          <BrowserView initialUrl={content.url ?? SITE_URL} />
        ) : (
          <div className="flex flex-col sm:flex-row bg-[#f0f0f0]">
            {/* Left side: Image */}
            <div className="flex-1 p-4 flex items-center justify-center border-b sm:border-b-0 sm:border-r border-[#ccc] bg-[#e0e0e0]">
              <div className="bg-white p-2 shadow-xl border border-[#767676]">
                <img
                  src={content.url}
                  alt={content.name ?? "Photograph preview"}
                  className="max-w-full max-h-[60vh] object-contain"
                />
              </div>
            </div>

            {/* Right side: EXIF Info Panel (Classic OS X Inspector style) */}
            <div className="w-full sm:w-[210px] p-4 flex flex-col gap-4 overflow-auto text-xs text-[#222]">
              <div>
                <h3 className="font-black text-[#333] uppercase tracking-wider mb-2 border-b border-[#ccc] pb-1">
                  Info
                </h3>
                <dl className="flex flex-col gap-1.5 m-0">
                  <div className="flex justify-between flex-wrap gap-1">
                    <dt className="text-[#525252]">Name:</dt>
                    <dd className="m-0 font-bold text-right truncate max-w-full">
                      {content.name}
                    </dd>
                  </div>
                  {content.exif?.date && (
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#525252]">Date:</dt>
                      <dd className="m-0 font-bold">{content.exif.date}</dd>
                    </div>
                  )}
                </dl>
              </div>

              {content.exif ? (
                <div>
                  <h3 className="font-black text-[#333] uppercase tracking-wider mb-2 border-b border-[#ccc] pb-1">
                    Properties
                  </h3>
                  <dl className="flex flex-col gap-2 m-0">
                    {Object.entries(content.exif).map(([key, value]) => {
                      if (
                        key.startsWith("_") ||
                        value === "?" ||
                        value == null ||
                        value === ""
                      )
                        return null;
                      return (
                        <div key={key} className="flex flex-col">
                          <dt className="text-[#525252] text-xs uppercase font-bold">
                            {key.replace(/([A-Z])/g, " $1").trim()}
                          </dt>
                          <dd
                            className={`m-0 font-bold break-words ${key === "Film" ? "text-[#1d4ed8]" : "text-[#222]"}`}
                          >
                            {typeof value === "number" &&
                            key === "ExposureTime" &&
                            value > 0
                              ? value < 1
                                ? `1/${Math.round(1 / value)}`
                                : value
                              : String(value)}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                </div>
              ) : (
                <div className="text-[#525252] italic mt-4">
                  No metadata available
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Classic Resize Handle (Bottom Right — Pointer Events for mouse & touch) */}
      {type !== "preview" && (
        <button
          type="button"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") {
              e.preventDefault();
              setSize((s) => ({ ...s, width: s.width + 24 }));
            } else if (e.key === "ArrowLeft") {
              e.preventDefault();
              setSize((s) => ({ ...s, width: Math.max(280, s.width - 24) }));
            } else if (e.key === "ArrowDown") {
              e.preventDefault();
              setSize((s) => ({ ...s, height: s.height + 24 }));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setSize((s) => ({ ...s, height: Math.max(200, s.height - 24) }));
            } else if (e.key === " ") {
              e.preventDefault();
            }
          }}
          onPointerDown={startResize}
          className="absolute bottom-0 right-0 w-4 h-4 cursor-nwse-resize z-[100] flex items-end justify-end p-0.5 group touch-none"
          aria-label="Resize window (drag or use arrow keys)"
        >
          <div className="w-3 h-3 border-r-2 border-b-2 border-black/25 group-hover:border-black/50 transition-colors" />
        </button>
      )}
    </motion.div>
  );
};

export default MacOSWindow;
