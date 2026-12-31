import fs from "node:fs/promises";
import path from "node:path";
import type { APIRoute } from "astro";

interface PackageSpec {
  name: string;
  role: string;
  optional?: boolean;
}

// All third-party packages whose assets, fonts, CSS, or JS are distributed
// to visitors in the built static site.
const DISTRIBUTED_PACKAGES: readonly PackageSpec[] = [
  {
    name: "@fontsource-variable/montserrat",
    role: "Self-hosted variable webfont (Montserrat)",
  },
  {
    name: "@fontsource-variable/saira",
    role: "Self-hosted variable webfont (Saira)",
  },
  { name: "react", role: "UI runtime (interactive /os view)" },
  { name: "react-dom", role: "DOM renderer (interactive /os view)" },
  { name: "scheduler", role: "React cooperative scheduler" },
  {
    name: "motion",
    role: "Animation library (interactive /os view)",
    optional: true,
  },
  {
    name: "framer-motion",
    role: "Animation library (interactive /os view)",
  },
  { name: "motion-dom", role: "Motion DOM animation engine" },
  { name: "motion-utils", role: "Motion utility functions" },
  { name: "tailwindcss", role: "CSS utility framework" },
  { name: "@astrojs/react", role: "Astro React client renderer" },
  { name: "astro", role: "Static site generator & client hydration runtime" },
];

const LICENSE_FILE_RE = /^licen[cs]e(\.(md|txt))?$/i;

async function readPackageLicense(spec: PackageSpec): Promise<string | null> {
  const pkgDir = path.join(process.cwd(), "node_modules", spec.name);
  let entries: string[];
  try {
    entries = await fs.readdir(pkgDir);
  } catch (err) {
    const code =
      err && typeof err === "object" && "code" in err
        ? (err as { code?: string }).code
        : undefined;
    if (code === "ENOENT" && spec.optional) {
      return null;
    }
    throw new Error(
      `Missing distributed package "${spec.name}" in node_modules`,
      { cause: err },
    );
  }

  const pkgJson = JSON.parse(
    await fs.readFile(path.join(pkgDir, "package.json"), "utf8"),
  ) as {
    name?: string;
    version?: string;
    license?: string;
    homepage?: string;
    repository?: string | { url?: string };
  };

  const licenseFile = entries.find((f) => LICENSE_FILE_RE.test(f));
  if (!licenseFile) {
    throw new Error(
      `No LICENSE file found for distributed package "${spec.name}"`,
    );
  }

  const licenseText = (
    await fs.readFile(path.join(pkgDir, licenseFile), "utf8")
  ).trim();

  const repoUrl =
    typeof pkgJson.repository === "string"
      ? pkgJson.repository
      : pkgJson.repository?.url;
  const sourceUrl = pkgJson.homepage || repoUrl || "";

  const headerLines = [
    "================================================================================",
    `Package: ${pkgJson.name ?? spec.name}@${pkgJson.version ?? "unknown"}`,
    `License: ${pkgJson.license ?? "See below"}`,
    `Purpose: ${spec.role}`,
    ...(sourceUrl ? [`Source:  ${sourceUrl}`] : []),
    "================================================================================",
  ];

  return `${headerLines.join("\n")}\n\n${licenseText}`;
}

export const GET: APIRoute = async () => {
  const sections = (
    await Promise.all(DISTRIBUTED_PACKAGES.map(readPackageLicense))
  ).filter((section): section is string => section !== null);

  const preamble = [
    "THIRD-PARTY SOFTWARE AND FONT LICENSES",
    "",
    "This file lists the copyright notices and full license texts for third-party",
    "open-source software and fonts bundled and distributed with alexgu.art.",
    "",
    "Site Licensing Summary:",
    "- Website source code: MIT License (https://github.com/carolyn-sun/alexgu.art)",
    "- Photographs and written essays: Creative Commons BY-NC-SA 4.0",
    "  (https://creativecommons.org/licenses/by-nc-sa/4.0/)",
    "  Third-party artworks, exhibitions, and trademarks depicted in photographs",
    "  remain the property of their respective owners.",
    "- Interactive /os page: Unofficial nostalgic tribute; not affiliated with",
    "  or endorsed by Apple Inc.",
  ].join("\n");

  const body = `${preamble}\n\n${sections.join("\n\n")}\n`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
};
