import { cp, readdir, stat } from "fs/promises";
import path from "path";

// OpenNext publishes `.open-next/assets`. The Worker has no Python, so the
// public HTML built by scripts/build_site.py is copied here and served as-is.
const root = process.cwd();
const dest = path.join(root, ".open-next", "assets");
const skip = new Set([
  "app",
  "components",
  "content",
  "data",
  "generated",
  "lib",
  "migrations",
  "node_modules",
  "prisma",
  "scripts",
  "types",
]);

const rootFiles = ["index.html", "404.html", "favicon.svg", "robots.txt", "sitemap.xml", "site.webmanifest"];

async function exists(file) {
  try {
    await stat(file);
    return true;
  } catch {
    return false;
  }
}

await stat(dest);

for (const name of rootFiles) {
  if (await exists(path.join(root, name))) {
    await cp(path.join(root, name), path.join(dest, name));
  }
}

for (const entry of await readdir(root, { withFileTypes: true })) {
  if (!entry.isDirectory() || entry.name.startsWith(".") || skip.has(entry.name)) continue;
  if (!(await exists(path.join(root, entry.name, "index.html"))) && !["css", "js", "images"].includes(entry.name)) {
    continue;
  }
  await cp(path.join(root, entry.name), path.join(dest, entry.name), { recursive: true });
}

console.log("Copied the public site into .open-next/assets");
