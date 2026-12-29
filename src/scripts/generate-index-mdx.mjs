import { execFile } from "node:child_process";
import { access, readdir, readFile, writeFile } from "node:fs/promises";
import { basename, extname, join } from "node:path";

const DOCS_DIR = "docs";
const INDEX_FILES = ["index.mdx", "index.md", "index.html", "index.ts"];

async function fileExists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function getFirstPhotoDate(folder, baseNames) {
  for (const base of Array.from(baseNames).sort()) {
    const jsonPath = join(folder, `${base}.json`);
    if (await fileExists(jsonPath)) {
      try {
        const json = JSON.parse(await readFile(jsonPath, "utf-8"));
        if (json.date) return json.date;
      } catch {
        // ignore parse errors, try next
      }
    }
  }
  return new Date().toISOString().split("T")[0];
}

async function shouldSkip(dir) {
  for (const name of INDEX_FILES) {
    if (await fileExists(join(dir, name))) return true;
  }
  return false;
}

async function gitAdd(file) {
  return new Promise((resolve, reject) => {
    execFile("git", ["add", file], (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

async function processFolders(root) {
  const entries = await readdir(root, { withFileTypes: true });
  const imageExts = new Set([
    ".jpg",
    ".jpeg",
    ".png",
    ".webp",
    ".gif",
    ".heic",
    ".tif",
    ".tiff",
  ]);

  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith(".")) continue;
    const folder = join(root, entry.name);
    if (await shouldSkip(folder)) {
      console.log(`INDEX FILE EXISTED, SKIP ${folder}`);
      continue;
    }

    const allFiles = await readdir(folder);
    if (allFiles.length === 0) continue;

    const baseNames = new Set();
    for (const f of allFiles) {
      if (f.startsWith(".")) continue;
      const ext = extname(f).toLowerCase();
      if (imageExts.has(ext)) {
        const name = basename(f, extname(f));
        if (!f.endsWith("_lq.jpeg")) {
          baseNames.add(name);
        }
      }
    }

    if (baseNames.size === 0) continue;

    const date = await getFirstPhotoDate(folder, baseNames);
    const title = entry.name
      .replace(/-/g, " ")
      .replace(/\b\w/g, (l) => l.toUpperCase());

    const mdxLines = [
      `---`,
      `title: "${title}"`,
      `date: ${date}`,
      `description: ""`,
      `---`,
      ``,
      `# ${title}`,
      ``,
    ];

    for (const base of Array.from(baseNames).sort()) {
      mdxLines.push(`![](./${base})`);
    }

    mdxLines.push(`\n`);

    const mdxContent = mdxLines.join("\n");
    const mdxPath = join(folder, "index.mdx");
    await writeFile(mdxPath, mdxContent, "utf-8");
    await gitAdd(mdxPath);
    console.log(`GENERATED: ${mdxPath}`);
  }
}

processFolders(DOCS_DIR);
