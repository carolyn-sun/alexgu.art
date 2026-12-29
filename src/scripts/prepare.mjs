import { execSync, spawnSync } from "node:child_process";

console.log("Starting preparation...");

// 1. Fix filenames (remove spaces, etc.)
console.log("Fixing filenames...");
execSync("./fix-name.sh", { stdio: "inherit" });

// 2. Generate EXIF JSON files
console.log("Generating EXIF JSON...");
execSync("node src/scripts/generate-json.mjs", { stdio: "inherit" });

// 3. Generate LQIP thumbnails
console.log("Generating LQIP thumbnails...");
execSync("node src/scripts/generate-lqip.mjs", { stdio: "inherit" });

// 4. Generate index.mdx for folders missing it
console.log("Generating index.mdx files...");
execSync("node src/scripts/generate-index-mdx.mjs", { stdio: "inherit" });

// 5. Sync to Cloudflare R2 (using rclone as priority)
const backend =
  spawnSync("rclone", ["version"]).error?.code === "ENOENT"
    ? "wrangler"
    : "rclone";
execSync(`src/scripts/${backend}-to-r2.sh`, { stdio: "inherit" });
console.log("Preparation complete!");
