import { spawnSync } from "child_process";
import { readFile, rm, writeFile } from "fs/promises";
import path from "path";

// Runs before a Cloudflare build. It reads the text saved in the admin from the
// live site and rebuilds the public pages with it. If anything fails, the build
// goes on with the pages in the repository, so a deploy is never blocked.
const root = process.cwd();
const site = process.env.PUBLISHED_SITE_URL || "https://sunshine-in-home-care.mblair2891.workers.dev";

async function sitemapPaths() {
  const xml = await readFile(path.join(root, "sitemap.xml"), "utf8");
  return [...xml.matchAll(/<loc>https?:\/\/[^/<]+([^<]*)<\/loc>/g)].map((match) => match[1]);
}

function buildPages() {
  const result = spawnSync("python3", ["scripts/build_site.py"], { cwd: root, encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(result.error?.message || result.stderr || result.stdout || "python3 failed");
  }
}

async function main() {
  const response = await fetch(new URL("/api/public/site-data", site), { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`the live site answered ${response.status}`);
  const data = await response.json();
  if (!data?.content?.offices?.length || !data?.extras?.features) throw new Error("the saved content is incomplete");

  const files = ["site.json", "runtime.json"].map((name) => path.join(root, "content", name));
  const originals = await Promise.all(files.map((file) => readFile(file, "utf8")));
  const before = await sitemapPaths();
  try {
    await writeFile(files[0], JSON.stringify(data.content, null, 2) + "\n");
    await writeFile(files[1], JSON.stringify(data.extras, null, 2) + "\n");
    buildPages();
  } catch (error) {
    await Promise.all(files.map((file, index) => writeFile(file, originals[index])));
    buildPages();
    throw error;
  }

  // An unpublished article or a removed office must not stay online.
  const after = new Set(await sitemapPaths());
  for (const page of before) {
    if (page === "/" || after.has(page) || !/^\/(?:[a-z0-9-]+\/)+$/.test(page)) continue;
    await rm(path.join(root, page, "index.html"), { force: true });
    console.log(`Removed ${page}`);
  }
  console.log("Rebuilt the public pages with the text saved in the admin.");
}

if (!process.env.WORKERS_CI && !process.env.PUBLISHED_SITE_URL) {
  console.log("Not a Cloudflare build. Using the pages in the repository.");
} else {
  await main().catch((error) => {
    console.warn(`Using the pages in the repository: ${error instanceof Error ? error.message : error}`);
  });
}
