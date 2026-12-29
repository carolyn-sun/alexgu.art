import { existsSync, linkSync, readdirSync, unlinkSync } from "node:fs";
import { basename, extname, join } from "node:path";

const changes = [];
const targets = new Set();
for (const dir of readdirSync("docs", { withFileTypes: true })) {
  if (!dir.isDirectory() || dir.name.startsWith(".")) continue;
  const folder = join("docs", dir.name);
  for (const file of readdirSync(folder, { withFileTypes: true })) {
    const name = file.name;
    if (
      !file.isFile() ||
      !/\.(jpe?g|png|webp|gif|tiff?|heic)$/i.test(name) ||
      name.endsWith("_lq.jpeg")
    )
      continue;
    const ext = extname(name);
    const prefix = name.startsWith("_") ? "_" : "";
    const stem = basename(name, ext)
      .replace(/[ _-]/g, "")
      .replace(/^\d/, "IMGG$&");
    if (!/^[\p{L}\p{N}]+$/u.test(stem) || !/^[-\p{L}\p{N}_]+$/u.test(dir.name))
      throw Error(`Unsafe MDX path: ${folder}/${name}`);
    const from = join(folder, name);
    const base = join(folder, prefix + stem);
    const to = base + ext.toLowerCase();
    if (targets.has(base.toLowerCase()))
      throw Error(`Photo name conflict: ${to}`);
    targets.add(base.toLowerCase());
    if (from === to) continue;
    // A case-only extension change may already resolve on macOS.
    if (existsSync(to)) {
      if (from.toLowerCase() === to.toLowerCase()) continue;
      throw Error(`Target exists: ${to}`);
    }
    changes.push({ from, to });
  }
}
// Exclusive creation prevents a late collision from overwriting a photo.
for (const { from, to } of changes) {
  linkSync(from, to);
  unlinkSync(from);
}
