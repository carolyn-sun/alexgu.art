import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { access, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { basename, extname, join } from "node:path";
import exifr from "exifr";

const DOC_DIR = "docs";
const SUPPORTED_EXT = /\.(jpe?g|png|webp|gif|tiff?|heic)$/i;
const CDN_PREFIX = "https://r2.alexgu.art";

const FIELDS = [
  "FocalLength",
  "FNumber",
  "ExposureTime",
  "ISO",
  "MeteringMode",
  "ExposureProgram",
  "ExposureCompensation",
  "Make",
  "Model",
  "LensModel",
  "Orientation",
  "ExposureMode",
  "WhiteBalance",
  "Flash",
  "CustomRendered",
  "Artist",
  "Copyright",
];

function normalizeDate(exif) {
  const raw = exif?.DateTimeOriginal ?? exif?.CreateDate ?? exif?.DateTime;
  if (!raw) return null;
  const parts = String(raw).match(/^(\d{4})[:-](\d{2})[:-](\d{2})/);
  if (!parts) return null;
  const date = parts.slice(1).join("-");
  const parsed = new Date(date);
  return Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().startsWith(date)
    ? date
    : null;
}

async function fileExists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function gitAdd(file) {
  return new Promise((resolve, reject) => {
    execFile("git", ["add", file], (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

async function processDir(dir) {
  const files = await readdir(dir);
  for (const file of files) {
    if (file.startsWith(".")) continue;
    const filePath = join(dir, file);
    const fileStat = await stat(filePath);
    if (fileStat.isDirectory()) {
      await processDir(filePath);
      continue;
    }
    if (!SUPPORTED_EXT.test(file)) continue;
    if (/_lq\.jpe?g$/i.test(file)) continue;

    const jsonPath = join(dir, `${basename(file, extname(file))}.json`);

    try {
      const buffer = await readFile(filePath);
      const _sourceHash = createHash("sha256").update(buffer).digest("hex");
      if (await fileExists(jsonPath)) {
        const existing = JSON.parse(await readFile(jsonPath, "utf8"));
        if (
          existing._sourceHash !== _sourceHash ||
          existing._pre_url !== `${CDN_PREFIX}/${filePath}`
        )
          throw Error(
            "Existing metadata belongs to another version. Use a new filename.",
          );
        await gitAdd(jsonPath);
        continue;
      }
      if (await fileExists(`${jsonPath.slice(0, -5)}_lq.jpeg`))
        throw Error("Unmatched preview already exists");
      const exif = /\.(gif|webp)$/i.test(file)
        ? null
        : await exifr.parse(buffer, { reviveValues: false });
      const filtered = { _sourceHash };

      for (const key of FIELDS) {
        if (exif && exif[key] !== undefined) {
          filtered[key] = exif[key];
        }
      }

      const date = normalizeDate(exif);
      if (date) filtered.date = date;

      if (!filtered.Copyright) {
        filtered.Copyright = "Alexander Gu";
      }
      const relPath = join(dir, file).replace(/\\/g, "/");

      filtered._pre_url = `${CDN_PREFIX}/${relPath}`;

      await writeFile(jsonPath, JSON.stringify(filtered, null, 2), "utf-8");
      await gitAdd(jsonPath);
      console.log(`GENERATED, git add: ${jsonPath}`);
    } catch (err) {
      process.exitCode = 1;
      console.error(`ERROR WHEN GENERATING ${file}:`, err);
    }
  }
}

async function main() {
  await processDir(DOC_DIR);
}

main();
