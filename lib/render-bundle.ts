import { contentSchema } from "./content-policy";
import { getContent } from "./content-store";
import { loadPublicExtras } from "./public-extras";

export async function buildRenderBundle() {
  const stored = await getContent();
  const extras = await loadPublicExtras();
  const payload = { ...stored.content, ...extras.data };
  return {
    version: `${stored.updatedAt}|${extras.version}`,
    payload,
    content: contentSchema.parse(payload),
    extras: extras.data,
  };
}
