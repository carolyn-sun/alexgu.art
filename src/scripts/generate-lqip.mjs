import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

sharp.concurrency(1);
sharp.cache(false);

const ROOT = path.join(__dirname, "../../docs");
const MAX_SIZE = 3 * 1024 * 1024; // 3MB

function isJpeg(file) {
  return /\.(jpe?g)$/i.test(file) && !/_lq\.jpe?g$/i.test(file);
}

async function processImage(filePath) {
  const dir = path.dirname(filePath);
  const ext = path.extname(filePath);
  const base = path.basename(filePath, ext);
  const lqipPath = path.join(dir, `${base}_lq.jpeg`);
  if (fs.existsSync(lqipPath)) return;

  let quality = 40;
  let buffer;
  const image = sharp(filePath, {
    limitInputPixels: false,
  });
  const meta = await image.metadata();
  let pipeline = image.rotate();
  if (meta.width && meta.width > 3000) {
    pipeline = pipeline.resize({ width: 3000 });
  }
  do {
    buffer = await pipeline.clone().jpeg({ quality, mozjpeg: true }).toBuffer();
    quality -= 5;
  } while (buffer.length > MAX_SIZE && quality > 10);

  fs.writeFileSync(lqipPath, buffer);
  console.log(
    `GENERATED: ${lqipPath} (${(buffer.length / 1024 / 1024).toFixed(2)}MB)`,
  );
}

async function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walk(full);
    } else if (isJpeg(full)) {
      try {
        await processImage(full);
      } catch (err) {
        console.error(`FAILED LQIP: ${full}`, err);
      }
    }
  }
}

walk(ROOT).catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
