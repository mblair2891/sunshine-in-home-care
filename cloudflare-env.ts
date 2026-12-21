import type { D1Database } from "@cloudflare/workers-types";

export {};

declare global {
  interface CloudflareEnv {
    // Matches [[d1_databases]] binding = "DB" in wrangler.toml.
    DB: D1Database;
  }
}
