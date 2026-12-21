import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Packages the Next.js app as a Cloudflare Worker. The D1 binding is
// declared in wrangler.toml and read in lib/db.ts as env.DB.
//
// `npm run build` is the OpenNext step. The inner Next.js build must be
// `build:next`, or OpenNext would call `npm run build` and loop.
const cloudflare = defineCloudflareConfig();

export default {
  ...cloudflare,
  buildCommand: "npm run build:next",
};
