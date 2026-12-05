export interface ExifData {
  [key: string]: unknown;
  date?: string;
}

export interface Photo {
  name: string;
  url: string;
  exif?: ExifData | null;
}

export interface Gallery {
  slug: string;
  title: string;
  coverUrl: string;
  photos: Photo[];
}

export type WindowType =
  | "folder"
  | "preview"
  | "root"
  | "settings"
  | "mail"
  | "browser";

export interface BackgroundSetting {
  type: "color" | "image";
  val: string;
}

export interface WindowContent {
  photos?: Photo[];
  galleries?: Gallery[];
  allPhotos?: Photo[];
  onOpenPhoto?: (p: Photo) => void;
  onOpenFolder?: (g: Gallery) => void;
  onSetBg?: (bg: BackgroundSetting) => void;
  email?: string;
  url?: string;
  name?: string;
  exif?: ExifData | null;
}

export interface WindowState {
  id: string;
  title: string;
  type: WindowType;
  content: WindowContent;
  zIndex: number;
  initialPos: { x: number; y: number };
}

export const DEFAULT_BACKGROUND: BackgroundSetting = {
  type: "color",
  val: "#3855a2",
};

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function isValidBackgroundSetting(
  value: unknown,
  allowedImageUrls: ReadonlySet<string>,
): value is BackgroundSetting {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  if (candidate.type === "color") {
    return (
      typeof candidate.val === "string" && HEX_COLOR_RE.test(candidate.val)
    );
  }
  if (candidate.type === "image") {
    return (
      typeof candidate.val === "string" && allowedImageUrls.has(candidate.val)
    );
  }
  return false;
}
