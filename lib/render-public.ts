import { renderPage } from "./content-store";
import { buildRenderBundle } from "./render-bundle";

const cache = new Map<string, { version: string; html: string }>();

export function invalidateRenderCache() {
  cache.clear();
}

export async function renderPublicPage(urlPath: string): Promise<{ html: string; status: number }> {
  const bundle = await buildRenderBundle();
  const hit = cache.get(urlPath);
  if (hit && hit.version === bundle.version) {
    return { html: hit.html, status: statusFor(hit.html) };
  }
  const html = await renderPage(urlPath, bundle.payload);
  cache.set(urlPath, { version: bundle.version, html });
  return { html, status: statusFor(html) };
}

function statusFor(html: string) {
  return html.includes("<title>Page not found") ? 404 : 200;
}
