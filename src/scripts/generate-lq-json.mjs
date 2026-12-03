import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const docsDir = path.resolve(__dirname, "../../docs");
const staticDir = path.resolve(__dirname, "../../public");
const result = [];

function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath);
    } else if (/_lq\.(jpe?g|png|webp)$/i.test(entry.name)) {
      const relPath = path.relative(docsDir, fullPath).replace(/\\/g, "/");
      result.push(`/docs/${relPath}`);
    }
  }
}

walk(docsDir);
result.sort((a, b) => a.localeCompare(b));

if (fs.existsSync(path.resolve(__dirname, "../../dist"))) {
  const output = path.join(__dirname, "../../dist", "lqImages.json");
  fs.writeFileSync(output, JSON.stringify(result, null, 2));
}

const staticOutput = path.join(staticDir, "lqImages.json");
fs.writeFileSync(staticOutput, JSON.stringify(result, null, 2));

console.log("lqImages.json generated.");
