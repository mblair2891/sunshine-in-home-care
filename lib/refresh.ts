import { publishStaticFiles } from "./content-store";
import { getContent } from "./content-store";
import { invalidateRenderCache } from "./render-public";

export async function refreshPublishedSite() {
  invalidateRenderCache();
  try {
    const stored = await getContent();
    await publishStaticFiles(stored.content);
    return "";
  } catch (error) {
    console.error(error);
    return "Saved. The static HTML files were not rewritten.";
  }
}
