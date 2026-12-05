import type React from "react";
import { useState } from "react";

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
        <a
          href={currentUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open current URL in a new tab"
          title="Open in new tab (use if site blocks embedding)"
          className="shrink-0 h-7 px-2.5 rounded border border-[#767676] bg-white flex items-center gap-1 text-xs font-bold text-[#3855a2] hover:bg-gray-50 active:bg-gray-100 shadow-sm transition-colors no-underline"
        >
          <span>Open</span>
          <span aria-hidden="true">↗</span>
        </a>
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

export default BrowserView;
