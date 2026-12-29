import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

sharp.concurrency(1);
sharp.cache(false);

const ROOT = path.join(__dirname, "../../docs");
const MAX_WIDTH = 1800;
const MAX_SIZE = 400 * 1024; // 400KB target for fast web previews
const SUPPORTED_EXT = /\.(jpe?g|png|gif|webp|tiff?|heic)$/i;

function isSourceImage(file) {
  return SUPPORTED_EXT.test(file) && !/_lq\.jpe?g$/i.test(file);
}

async function processImage(filePath) {
  const dir = path.dirname(filePath);
  const ext = path.extname(filePath);
  const base = path.basename(filePath, ext);
  const lqipPath = path.join(dir, `${base}_lq.jpeg`);
  if (fs.existsSync(lqipPath)) return;

  let quality = 65;
  let buffer;
  const image = sharp(filePath);
  const meta = await image.metadata();
  let pipeline = image.rotate();
  if (meta.width && meta.width > MAX_WIDTH) {
    pipeline = pipeline.resize({ width: MAX_WIDTH });
  }
  do {
    buffer = await pipeline
      .clone()
      .jpeg({ quality, mozjpeg: true, progressive: true })
      .toBuffer();
    quality -= 5;
  } while (buffer.length > MAX_SIZE && quality > 20);

  const temporary = `${lqipPath}.${process.pid}.tmp`;
  fs.writeFileSync(temporary, buffer, { flag: "wx" });
  fs.renameSync(temporary, lqipPath);
  console.log(
    `GENERATED: ${lqipPath} (${(buffer.length / 1024).toFixed(0)}KB)`,
  );
}

async function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walk(full);
    } else if (isSourceImage(full)) {
      try {
        await processImage(full);
      } catch (err) {
        process.exitCode = 1;
        console.error(`FAILED LQIP: ${full}`, err);
      }
    }
  }
}

walk(ROOT).catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
