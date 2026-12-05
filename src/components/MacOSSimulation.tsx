import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";

interface ExifData {
  [key: string]: unknown;
  date?: string;
}

interface Photo {
  name: string;
  url: string;
  exif?: ExifData | null;
}

interface Gallery {
  slug: string;
  title: string;
  coverUrl: string;
  photos: Photo[];
}

type WindowType =
  | "folder"
  | "preview"
  | "root"
  | "settings"
  | "mail"
  | "browser";

interface BackgroundSetting {
  type: "color" | "image";
  val: string;
}

interface WindowContent {
  photos?: Photo[];
  galleries?: Gallery[];
  allPhotos?: Photo[];
  onOpenPhoto?: (p: Photo) => void;
  onOpenFolder?: (g: Gallery) => void;
  onSetBg?: (bg: BackgroundSetting) => void;
  email?: string;
  url?: string;
  // Photo preview fields
  name?: string;
  exif?: ExifData | null;
}

const DEFAULT_BACKGROUND: BackgroundSetting = {
  type: "color",
  val: "#3855a2",
};

function isValidBackgroundSetting(value: unknown): value is BackgroundSetting {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    (candidate.type === "color" || candidate.type === "image") &&
    typeof candidate.val === "string" &&
    candidate.val.length > 0
  );
}

function normalizeBrowserUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

const MenuBarClock: React.FC = () => {
  const [time, setTime] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <span className="drop-shadow-[0_1px_0_rgba(255,255,255,0.8)]">
      {time.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })}
    </span>
  );
};

const BrowserView: React.FC<{ initialUrl: string }> = ({ initialUrl }) => {
  const [history, setHistory] = useState<string[]>([initialUrl]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [inputUrl, setInputUrl] = useState(initialUrl);
  const [isLoading, setIsLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  const currentUrl = history[historyIndex] ?? initialUrl;
  const canGoBack = historyIndex > 0;
  const canGoForward = historyIndex < history.length - 1;

  const navigateTo = (rawUrl: string) => {
    const normalized = normalizeBrowserUrl(rawUrl);
    if (!normalized) return;
    setHistory((prev) => [...prev.slice(0, historyIndex + 1), normalized]);
    setHistoryIndex((prev) => prev + 1);
    setInputUrl(normalized);
    setIsLoading(true);
    setReloadKey((k) => k + 1);
  };

  const goBack = () => {
    if (!canGoBack) return;
    const nextIndex = historyIndex - 1;
    setHistoryIndex(nextIndex);
    setInputUrl(history[nextIndex]);
    setIsLoading(true);
  };

  const goForward = () => {
    if (!canGoForward) return;
    const nextIndex = historyIndex + 1;
    setHistoryIndex(nextIndex);
    setInputUrl(history[nextIndex]);
    setIsLoading(true);
  };

  const reload = () => {
    setIsLoading(true);
    setReloadKey((k) => k + 1);
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Browser Toolbar */}
      <div className="h-10 bg-gradient-to-b from-[#fdfdfd] to-[#dcdcdc] border-b border-[#aaa] flex items-center px-4 gap-4 shadow-sm">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={goBack}
            disabled={!canGoBack}
            aria-label="Back"
            className="w-7 h-7 rounded border border-[#767676] bg-white flex items-center justify-center text-[#333] hover:bg-gray-50 active:bg-gray-100 disabled:opacity-40 disabled:cursor-default shadow-sm transition-colors"
          >
            <span aria-hidden="true" className="text-xs">
              ◀
            </span>
          </button>
          <button
            type="button"
            onClick={goForward}
            disabled={!canGoForward}
            aria-label="Forward"
            className="w-7 h-7 rounded border border-[#767676] bg-white flex items-center justify-center text-[#333] hover:bg-gray-50 active:bg-gray-100 disabled:opacity-40 disabled:cursor-default shadow-sm transition-colors"
          >
            <span aria-hidden="true" className="text-xs">
              ▶
            </span>
          </button>
        </div>
        <div className="flex-1 max-w-[500px] relative">
          <input
            type="text"
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                navigateTo(inputUrl);
              }
            }}
            aria-label="Address bar"
            className="w-full h-7 border border-[#767676] rounded text-xs px-3 shadow-inner bg-white text-[#222]"
          />
        </div>
        <button
          type="button"
          onClick={reload}
          aria-label="Reload"
          className="w-7 h-7 rounded border border-[#767676] bg-white flex items-center justify-center text-[#333] hover:bg-gray-50 active:bg-gray-100 shadow-sm transition-colors"
        >
          <span aria-hidden="true" className="text-xs">
            ↻
          </span>
        </button>
      </div>
      {/* Browser Content */}
      <div className="flex-1 bg-white relative">
        {isLoading && (
          <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-10 flex flex-col items-center justify-center p-8 text-center">
            <div className="mb-4 text-[#3855a2]">
              <svg
                className="animate-spin h-8 w-8"
                viewBox="0 0 24 24"
                role="img"
                aria-label="Loading indicator"
              >
                <title>Loading...</title>
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                  fill="none"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
            </div>
            <h3 className="text-lg font-bold text-[#333] mb-2">
              Connecting...
            </h3>
            <p className="text-xs text-[#525252] max-w-[300px]">
              Note: Some websites (like Google or GitHub) block being displayed
              inside other sites. If this screen persists, please click below:
            </p>
            <a
              href={currentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 px-4 py-2 bg-[#3855a2] text-white rounded-lg text-[13px] font-bold hover:bg-[#2a448a] transition-colors shadow-lg"
            >
              Open in New Tab
              <span className="sr-only"> (opens externally)</span>
            </a>
          </div>
        )}
        <iframe
          key={`${currentUrl}-${reloadKey}`}
          src={currentUrl}
          className="w-full h-full border-none"
          sandbox="allow-scripts allow-forms allow-popups"
          title="Browser View"
          onLoad={() => setIsLoading(false)}
        />
      </div>
    </div>
  );
};

interface WindowState {
  id: string;
  title: string;
  type: WindowType;
  content: WindowContent;
  zIndex: number;
  initialPos: { x: number; y: number };
}

interface WindowProps extends WindowState {
  onClose: (id: string) => void;
  onFocus: (id: string) => void;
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
}) => {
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

  const startResize = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    resizeCleanupRef.current?.();
    setIsResizing(true);

    const startX = e.clientX;
    const startY = e.clientY;
    const startWidth = size.width;
    const startHeight = size.height;

    const onMouseMove = (moveE: MouseEvent) => {
      const newWidth = Math.max(300, startWidth + (moveE.clientX - startX));
      const newHeight = Math.max(200, startHeight + (moveE.clientY - startY));
      setSize({ width: newWidth, height: newHeight });
    };

    const cleanup = () => {
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
      resizeCleanupRef.current = null;
    };

    const onMouseUp = () => {
      setIsResizing(false);
      cleanup();
    };

    resizeCleanupRef.current = cleanup;
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
  };

  return (
    <motion.div
      role="dialog"
      aria-label={title}
      initial={{ scale: 0.94, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.94, opacity: 0 }}
      drag={!isResizing}
      dragMomentum={false}
      onMouseDown={() => onFocus(id)}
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
      {/* 2000s Aqua Title Bar - Brushed Metal style */}
      <div className="h-8 flex items-center px-3 gap-2 bg-gradient-to-b from-[#f6f6f6] via-[#d1d1d1] to-[#a5a5a5] rounded-t-xl border-b border-[#666] cursor-default select-none relative shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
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
                  href="https://alexgu.art"
                  className="text-lg font-black text-[#3855a2] underline underline-offset-4 hover:text-[#2a448a] transition-colors"
                >
                  alexgu.art
                </a>
                <p className="mt-12 text-xs text-[#525252] italic">
                  Sent from my PowerBook G4
                </p>
              </div>
            </div>
          </div>
        ) : type === "browser" ? (
          <BrowserView initialUrl={content.url ?? "https://alexgu.art"} />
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
                      if (key.startsWith("_") || value === "?" || !value)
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

      {/* Classic Resize Handle (Bottom Right) */}
      {type !== "preview" && (
        <button
          type="button"
          onKeyDown={(e) => {
            // Resize via keyboard is not meaningful (no pointer position);
            // just prevent default scroll on space.
            if (e.key === " ") e.preventDefault();
          }}
          onMouseDown={startResize}
          className="absolute bottom-0 right-0 w-4 h-4 cursor-nwse-resize z-[100] flex items-end justify-end p-0.5 group"
          aria-label="Resize window"
        >
          <div className="w-3 h-3 border-r-2 border-b-2 border-black/20 group-hover:border-black/40 transition-colors" />
        </button>
      )}
    </motion.div>
  );
};

const MacOSSimulation: React.FC<{ galleries: Gallery[] }> = ({ galleries }) => {
  const [windows, setWindows] = useState<WindowState[]>([]);
  // zIndex counter — useRef instead of useState because we never render it
  // directly; it's only used to compute monotonically increasing z values.
  const maxZRef = useRef(100);
  const [background, setBackground] = useState<BackgroundSetting>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("macos-simulation-bg");
        if (saved) {
          const parsed: unknown = JSON.parse(saved);
          if (isValidBackgroundSetting(parsed)) {
            return parsed;
          }
        }
      } catch (_e) {
        console.error("Failed to read saved background");
      }
    }
    return DEFAULT_BACKGROUND;
  });

  const updateBackground = useCallback((newBg: BackgroundSetting) => {
    setBackground(newBg);
    try {
      localStorage.setItem("macos-simulation-bg", JSON.stringify(newBg));
    } catch (_e) {
      // Ignore storage quota or private-mode access errors.
    }
  }, []);

  const onFocus = useCallback((id: string) => {
    const newZ = ++maxZRef.current;
    setWindows((wins) =>
      wins.map((w) => (w.id === id ? { ...w, zIndex: newZ } : w)),
    );
  }, []);

  // Helper: open-or-focus. All dedup is done inside setWindows' functional
  // update so rapid double-clicks in the same render tick can't create
  // duplicate windows.
  const openWindow = useCallback(
    (build: (wins: WindowState[]) => WindowState) => {
      setWindows((wins) => {
        const draft = build(wins);
        const existing = wins.find((w) => w.id === draft.id);
        if (existing) {
          // Focus existing window instead of opening a duplicate.
          const newZ = ++maxZRef.current;
          return wins.map((w) =>
            w.id === draft.id ? { ...w, zIndex: newZ } : w,
          );
        }
        const newZ = ++maxZRef.current;
        return [...wins, { ...draft, zIndex: newZ }];
      });
    },
    [],
  );

  const openPhoto = useCallback(
    (photo: Photo) => {
      openWindow((wins) => ({
        id: `photo-${photo.url}`,
        title: photo.name,
        type: "preview",
        content: {
          name: photo.name,
          url: photo.url,
          exif: photo.exif,
        },
        initialPos: {
          x: 140 + (wins.length % 8) * 30,
          y: 100 + (wins.length % 8) * 30,
        },
        zIndex: 0,
      }));
    },
    [openWindow],
  );

  const openFolder = useCallback(
    (gallery: Gallery) => {
      openWindow((_wins) => ({
        id: `folder-${gallery.slug}`,
        title: gallery.title,
        type: "folder",
        content: {
          photos: gallery.photos,
          onOpenPhoto: (p: Photo) => openPhoto(p),
        },
        initialPos: {
          x: 80 + (_wins.length % 8) * 30,
          y: 80 + (_wins.length % 8) * 30,
        },
        zIndex: 0,
      }));
    },
    [openWindow, openPhoto],
  );

  const openFinder = useCallback(() => {
    openWindow(() => ({
      id: "finder-root",
      title: "Desktop",
      type: "root",
      content: {
        galleries,
        onOpenFolder: (g: Gallery) => openFolder(g),
      },
      initialPos: { x: 40, y: 40 },
      zIndex: 0,
    }));
  }, [galleries, openFolder, openWindow]);

  const openSettings = useCallback(() => {
    const allPhotos = galleries.flatMap((g) => g.photos);
    openWindow(() => ({
      id: "settings",
      title: "System Preferences",
      type: "settings",
      content: {
        allPhotos,
        onSetBg: (bg: BackgroundSetting) => updateBackground(bg),
      },
      initialPos: { x: 100, y: 100 },
      zIndex: 0,
    }));
  }, [galleries, openWindow, updateBackground]);

  const openMail = useCallback(() => {
    openWindow(() => ({
      id: "mail",
      title: "Mail",
      type: "mail",
      content: { email: "gjc78263@gmail.com" },
      initialPos: { x: 120, y: 120 },
      zIndex: 0,
    }));
  }, [openWindow]);

  const openBrowser = useCallback(
    (url: string = "https://alexgu.art") => {
      openWindow(() => ({
        id: "browser",
        title: "Safari",
        type: "browser",
        content: { url },
        initialPos: { x: 60, y: 60 },
        zIndex: 0,
      }));
    },
    [openWindow],
  );

  const onClose = useCallback((id: string) => {
    setWindows((prev) => prev.filter((w) => w.id !== id));
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="flex-1 relative overflow-hidden flex flex-col transition-all duration-700"
        style={{
          backgroundColor:
            background.type === "color" ? background.val : "black",
          backgroundImage:
            background.type === "image"
              ? `url(${JSON.stringify(background.val)})`
              : "none",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        {/* 1. Menu Bar - Classic Aqua Gloss */}
        <header className="h-8 bg-gradient-to-b from-[#fdfdfd] via-[#dcdcdc] to-[#bbbbbb] border-b border-[#777] flex items-center justify-between px-3 fixed top-0 left-0 right-0 z-[10000] shadow-sm pointer-events-auto select-none">
          <div className="flex items-center gap-2 sm:gap-3 text-xs font-bold text-[#111] pl-1">
            <a
              href="/"
              className="px-2 py-0.5 hover:bg-[#3855a2] hover:text-white rounded transition-colors no-underline text-[#111]"
            >
              <span aria-hidden="true">&larr;</span> Portfolio
            </a>
            <span className="px-2 py-0.5 cursor-default">Finder</span>
            <button
              type="button"
              className="px-2 py-0.5 hover:bg-[#3855a2] hover:text-white rounded transition-colors cursor-pointer font-semibold text-[#222]"
              onClick={openSettings}
            >
              Preferences
            </button>
          </div>
          <div className="flex items-center gap-4 text-xs font-bold text-[#111]">
            <MenuBarClock />
          </div>
        </header>

        {/* 2. Desktop Workspace */}
        <main className="flex-1 relative mt-8 pointer-events-none overflow-auto">
          <h1 className="sr-only">
            OS X Aqua Classic — Alexander Gu Photography Portfolio
          </h1>
          {/* Desktop Icons - Right-to-Left Wrapping Grid */}
          <div className="absolute inset-0 right-4 sm:right-6 top-4 sm:top-6 bottom-20 flex flex-col flex-wrap-reverse content-start gap-x-4 gap-y-6 items-end pointer-events-auto">
            {galleries.map((gallery) => (
              <button
                key={gallery.slug}
                type="button"
                aria-label={`Open ${gallery.title} gallery`}
                className="w-28 group cursor-pointer flex flex-col items-center gap-1 select-none rounded p-1"
                onClick={() => openFolder(gallery)}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <div className="w-10 h-10 relative flex items-center justify-center">
                  <svg
                    style={{ width: "40px", height: "40px" }}
                    className="drop-shadow-md group-active:brightness-90 transition-all"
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
                <span className="text-xs text-white font-bold px-2 py-0.5 rounded shadow-md group-active:bg-[#3855a2] bg-black/65 backdrop-blur-sm text-center leading-tight">
                  {gallery.title}
                </span>
              </button>
            ))}
          </div>

          {/* Windows Overlay */}
          <div className="absolute inset-0 z-10 pointer-events-none">
            <AnimatePresence>
              {windows.map((win) => (
                <MacOSWindow
                  key={win.id}
                  {...win}
                  onClose={onClose}
                  onFocus={onFocus}
                />
              ))}
            </AnimatePresence>
          </div>
        </main>

        {/* 3. Dock - High Fidelity 2000s Aqua Glass Strip */}
        <nav
          aria-label="Application dock"
          className="fixed bottom-0 inset-x-0 h-16 flex items-end justify-center pb-2 pointer-events-auto z-[50] select-none"
        >
          <div
            className="h-12 px-3 flex items-center shadow-[0_15px_35px_rgba(0,0,0,0.4)] relative border-t border-l border-r border-white/60 rounded-xl gap-3"
            style={{
              background:
                "linear-gradient(to bottom, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0.3) 50%, rgba(255,255,255,0.6) 100%)",
              backdropFilter: "blur(20px)",
            }}
          >
            {/* Finder App */}
            <button
              type="button"
              onClick={openFinder}
              style={{ width: "38px", height: "38px" }}
              className="group relative flex items-center justify-center cursor-pointer hover:scale-125 transition-all duration-300 origin-bottom rounded-lg"
              aria-label="Open Finder"
            >
              <div className="w-full h-full bg-gradient-to-tr from-[#3a5ba8] via-[#5a9ad8] to-[#9ad6ff] rounded-lg border border-white/50 shadow-md flex items-center justify-center overflow-hidden">
                <div className="w-full h-full relative flex items-center justify-center">
                  <span
                    aria-hidden="true"
                    className="text-2xl drop-shadow-md select-none transform transition-transform group-hover:scale-110"
                  >
                    📂
                  </span>
                  <div className="absolute inset-0 bg-gradient-to-b from-white/40 to-transparent h-1/2 rounded-t-lg" />
                </div>
              </div>
              <div
                aria-hidden="true"
                className={`absolute -bottom-2 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[5px] border-r-[5px] border-b-[6px] border-l-transparent border-r-transparent border-b-black/90 transition-opacity duration-300 ${windows.find((w) => w.id === "finder-root") ? "opacity-100" : "opacity-0"}`}
              />
            </button>

            {/* Browser App */}
            <button
              type="button"
              onClick={() => openBrowser()}
              style={{ width: "38px", height: "38px" }}
              className="group relative flex items-center justify-center cursor-pointer hover:scale-125 transition-all duration-300 origin-bottom rounded-full"
              aria-label="Open Safari"
            >
              <div
                aria-hidden="true"
                className="w-full h-full rounded-full border border-white/40 shadow-lg flex items-center justify-center overflow-hidden relative"
                style={{
                  background:
                    "radial-gradient(circle at 30% 30%, #4facfe 0%, #0061ff 100%)",
                }}
              >
                {/* Compass Face */}
                <div className="absolute inset-[3px] rounded-full border border-white/20 flex items-center justify-center">
                  {/* Internal Scale */}
                  <div className="absolute inset-0 opacity-40">
                    {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                      <div
                        key={deg}
                        className="absolute inset-0 flex items-center justify-center"
                        style={{ transform: `rotate(${deg}deg)` }}
                      >
                        <div className="h-full w-[1px] bg-white pt-1 pb-1 flex flex-col justify-between items-center">
                          <div className="h-1 w-[1px] bg-white"></div>
                          <div className="h-1 w-[1px] bg-white"></div>
                        </div>
                      </div>
                    ))}
                  </div>
                  {/* Needle */}
                  <div className="relative w-full h-full flex items-center justify-center rotate-45 transform transition-transform duration-700 group-hover:rotate-[405deg]">
                    <div className="w-[3px] h-full flex flex-col items-center">
                      {/* Top half (Red) */}
                      <div className="w-0 h-0 border-l-[3px] border-r-[3px] border-b-[18px] border-l-transparent border-r-transparent border-b-[#ff3b30] drop-shadow-sm"></div>
                      {/* Bottom half (White) */}
                      <div className="w-0 h-0 border-l-[3px] border-r-[3px] border-t-[18px] border-l-transparent border-r-transparent border-t-[#f2f2f2] drop-shadow-sm"></div>
                    </div>
                    {/* Center point */}
                    <div className="absolute w-1 h-1 bg-white rounded-full shadow-sm z-10"></div>
                  </div>
                </div>
                {/* Top Gloss */}
                <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/40 to-transparent rounded-t-full pointer-events-none" />
                {/* Rim highlight */}
                <div className="absolute inset-0 rounded-full border-t border-white/50 pointer-events-none" />
              </div>
              <div
                aria-hidden="true"
                className={`absolute -bottom-2 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[5px] border-r-[5px] border-b-[6px] border-l-transparent border-r-transparent border-b-black/90 transition-opacity duration-300 ${windows.find((w) => w.id === "browser") ? "opacity-100" : "opacity-0"}`}
              />
            </button>

            {/* Mail App */}
            <button
              type="button"
              onClick={openMail}
              style={{ width: "38px", height: "38px" }}
              className="group relative flex items-center justify-center cursor-pointer hover:scale-125 transition-all duration-300 origin-bottom rounded-lg"
              aria-label="Open Mail"
            >
              <div className="w-full h-full bg-gradient-to-tr from-[#f6f6f6] via-[#fff] to-[#eee] rounded-lg border border-white/50 shadow-md flex items-center justify-center overflow-hidden">
                <div className="w-full h-full relative flex items-center justify-center">
                  <span
                    aria-hidden="true"
                    className="text-2xl drop-shadow-md select-none transform transition-transform group-hover:-rotate-12"
                  >
                    ✉️
                  </span>
                  <div className="absolute inset-0 bg-gradient-to-b from-white/40 to-transparent h-1/2 rounded-t-lg" />
                </div>
              </div>
              <div
                aria-hidden="true"
                className={`absolute -bottom-2 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[5px] border-r-[5px] border-b-[6px] border-l-transparent border-r-transparent border-b-black/90 transition-opacity duration-300 ${windows.find((w) => w.id === "mail") ? "opacity-100" : "opacity-0"}`}
              />
            </button>

            {/* Settings App */}
            <button
              type="button"
              onClick={openSettings}
              style={{ width: "38px", height: "38px" }}
              className="group relative flex items-center justify-center cursor-pointer hover:scale-125 transition-all duration-300 origin-bottom rounded-lg"
              aria-label="Open Settings"
            >
              <div className="w-full h-full bg-gradient-to-tr from-[#999] via-[#ccc] to-[#eee] rounded-lg border border-white/50 shadow-md flex items-center justify-center overflow-hidden">
                <div className="w-full h-full relative flex items-center justify-center">
                  <span
                    aria-hidden="true"
                    className="text-2xl drop-shadow-md select-none transform transition-transform group-hover:rotate-45"
                  >
                    ⚙️
                  </span>
                  <div className="absolute inset-0 bg-gradient-to-b from-white/40 to-transparent h-1/2 rounded-t-lg" />
                </div>
              </div>
              <div
                aria-hidden="true"
                className={`absolute -bottom-2 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[5px] border-r-[5px] border-b-[6px] border-l-transparent border-r-transparent border-b-black/90 transition-opacity duration-300 ${windows.find((w) => w.id === "settings") ? "opacity-100" : "opacity-0"}`}
              />
            </button>
          </div>
        </nav>
      </div>
    </MotionConfig>
  );
};

export default MacOSSimulation;
