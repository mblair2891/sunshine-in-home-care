import { getCloudflareContext } from "@opennextjs/cloudflare";
import { readFile, stat } from "fs/promises";
import path from "path";
import { onWorker } from "@/lib/runtime";
import { renderPublicPage } from "@/lib/render-public";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ROOT = process.cwd();
const ROOT_FILES = new Set(["favicon.svg", "robots.txt", "sitemap.xml", "site.webmanifest"]);
const TYPES: Record<string, string> = {
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".ico": "image/x-icon",
};

function safeFile(relative: string) {
  const full = path.resolve(ROOT, relative);
  const prefix = ROOT.endsWith(path.sep) ? ROOT : ROOT + path.sep;
  if (full !== ROOT && !full.startsWith(prefix)) return null;
  return full;
}

async function serveFile(relative: string) {
  const full = safeFile(relative);
  if (!full) return new Response("Not found", { status: 404 });
  try {
    const info = await stat(full);
    if (!info.isFile()) return new Response("Not found", { status: 404 });
    const body = await readFile(full);
    return new Response(new Uint8Array(body), {
      headers: {
        "Content-Type": TYPES[path.extname(full).toLowerCase()] || "application/octet-stream",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}

// Workers cannot run scripts/build_site.py. The files copied into
// .open-next/assets are the public pages for that deploy.
async function builtAsset(request: Request, pathname?: string) {
  try {
    const { env } = getCloudflareContext();
    if (!env.ASSETS) return null;
    const response = await env.ASSETS.fetch(pathname ? new Request(new URL(pathname, request.url)) : request);
    return response.status === 404 ? null : response;
  } catch {
    return null;
  }
}

export async function GET(request: Request, context: { params: Promise<{ path?: string[] }> }) {
  const { path: parts = [] } = await context.params;
  const joined = parts.join("/");
  if (parts.some((part) => !part || part === "." || part === "..") || joined.includes("..")) {
    return new Response("Not found", { status: 404 });
  }

  if (joined === "favicon.ico") {
    const file = await serveFile("favicon.svg");
    if (file.status !== 404) return file;
    return (await builtAsset(request, "/favicon.svg")) ?? file;
  }
  if (ROOT_FILES.has(joined) || /^(?:css|js|images)\/[A-Za-z0-9._/-]+$/.test(joined)) {
    const file = await serveFile(joined);
    if (file.status !== 404) return file;
    return (await builtAsset(request)) ?? file;
  }

  const pagePath = parts.length === 0 ? "/" : `/${parts.join("/")}/`;
  if (!/^\/(?:[a-z0-9-]+\/)*$/.test(pagePath)) {
    return new Response("Not found", { status: 404 });
  }

  // The Worker has no Python. It serves the page built for this deploy, or the 404 page.
  if (onWorker()) {
    const asset = await builtAsset(request);
    if (asset) return asset;
    const missing = await builtAsset(request, "/404");
    return new Response(missing ? missing.body : "Not found", {
      status: 404,
      headers: { "Content-Type": missing ? "text/html; charset=utf-8" : "text/plain; charset=utf-8" },
    });
  }

  try {
    const { html, status } = await renderPublicPage(pagePath);
    return new Response(html, {
      status,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error(error);
    return new Response("The page could not be built. This server needs Python 3.", {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
