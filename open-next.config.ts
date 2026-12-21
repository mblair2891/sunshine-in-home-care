import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Packages the Next.js app as a Cloudflare Worker. The D1 binding is
// declared in wrangler.toml and read in lib/db.ts as env.DB.
export default defineCloudflareConfig();
