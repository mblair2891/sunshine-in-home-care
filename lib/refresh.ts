import { getContent, publishStaticFiles } from "./content-store";
import { invalidateRenderCache } from "./render-public";
import { onWorker } from "./runtime";

// A Worker cannot rebuild the pages itself. It asks Cloudflare for a new build,
// and scripts/pull-content.mjs reads the saved text during that build.
async function requestBuild() {
  const hook = process.env.DEPLOY_HOOK_URL?.trim();
  if (!hook) return "Saved. The public pages will show this after the next site update.";
  try {
    const response = await fetch(hook, { method: "POST", signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`The deploy hook answered ${response.status}`);
    return "Saved. The public site will show this in about three minutes.";
  } catch (error) {
    console.error(error instanceof Error ? error.message : "The deploy hook failed");
    return "Saved, but the site update could not start. Save again in a few minutes.";
  }
}

export async function refreshPublishedSite() {
  invalidateRenderCache();
  if (onWorker()) return requestBuild();
  try {
    const stored = await getContent();
    await publishStaticFiles(stored.content);
    return "";
  } catch (error) {
    console.error(error);
    return "Saved. The static HTML files were not rewritten.";
  }
}
