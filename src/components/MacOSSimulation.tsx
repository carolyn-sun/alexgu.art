import { AnimatePresence, MotionConfig } from "framer-motion";
import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CONTACT_EMAIL, SITE_URL } from "../utils/site-config";
import MacOSWindow from "./macos/MacOSWindow";
import {
  type BackgroundSetting,
  DEFAULT_BACKGROUND,
  type Gallery,
  isValidBackgroundSetting,
  type Photo,
  type WindowState,
} from "./macos/types";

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

const MacOSSimulation: React.FC<{ galleries: Gallery[] }> = ({ galleries }) => {
  const [windows, setWindows] = useState<WindowState[]>([]);
  const maxZRef = useRef(100);
  const workspaceRef = useRef<HTMLElement | null>(null);

  const allowedImageUrls = useMemo(
    () => new Set(galleries.flatMap((g) => g.photos.map((p) => p.url))),
    [galleries],
  );

  const [background, setBackground] = useState<BackgroundSetting>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("macos-simulation-bg");
        if (saved) {
          const parsed: unknown = JSON.parse(saved);
          if (isValidBackgroundSetting(parsed, allowedImageUrls)) {
            return parsed;
          }
        }
      } catch (_e) {
        console.error("Failed to read saved background");
      }
    }
    return DEFAULT_BACKGROUND;
  });

  const updateBackground = useCallback(
    (newBg: BackgroundSetting) => {
      if (!isValidBackgroundSetting(newBg, allowedImageUrls)) return;
      setBackground(newBg);
      try {
        localStorage.setItem("macos-simulation-bg", JSON.stringify(newBg));
      } catch (_e) {
        // Ignore storage quota or private-mode access errors.
      }
    },
    [allowedImageUrls],
  );

  const onFocus = useCallback((id: string) => {
    const newZ = ++maxZRef.current;
    setWindows((wins) =>
      wins.map((w) => (w.id === id ? { ...w, zIndex: newZ } : w)),
    );
  }, []);

  const openWindow = useCallback(
    (build: (wins: WindowState[]) => WindowState) => {
      setWindows((wins) => {
        const draft = build(wins);
        const existing = wins.find((w) => w.id === draft.id);
        if (existing) {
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
      openWindow((wins) => ({
        id: `folder-${gallery.slug}`,
        title: gallery.title,
        type: "folder",
        content: {
          photos: gallery.photos,
          onOpenPhoto: (p: Photo) => openPhoto(p),
        },
        initialPos: {
          x: 80 + (wins.length % 8) * 30,
          y: 80 + (wins.length % 8) * 30,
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
      content: { email: CONTACT_EMAIL },
      initialPos: { x: 120, y: 120 },
      zIndex: 0,
    }));
  }, [openWindow]);

  const openBrowser = useCallback(
    (url: string = SITE_URL) => {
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
        <main
          ref={workspaceRef}
          className="flex-1 relative mt-8 mb-16 pointer-events-none overflow-auto"
        >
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
                  constraintsRef={workspaceRef}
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
                <div className="absolute inset-[3px] rounded-full border border-white/20 flex items-center justify-center">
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
                  <div className="relative w-full h-full flex items-center justify-center rotate-45 transform transition-transform duration-700 group-hover:rotate-[405deg]">
                    <div className="w-[3px] h-full flex flex-col items-center">
                      <div className="w-0 h-0 border-l-[3px] border-r-[3px] border-b-[18px] border-l-transparent border-r-transparent border-b-[#ff3b30] drop-shadow-sm"></div>
                      <div className="w-0 h-0 border-l-[3px] border-r-[3px] border-t-[18px] border-l-transparent border-r-transparent border-t-[#f2f2f2] drop-shadow-sm"></div>
                    </div>
                    <div className="absolute w-1 h-1 bg-white rounded-full shadow-sm z-10"></div>
                  </div>
                </div>
                <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/40 to-transparent rounded-t-full pointer-events-none" />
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
