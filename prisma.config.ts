import { defineConfig } from "prisma/config";

// Used by the Prisma CLI only (`prisma generate`, `prisma migrate diff`).
// The Worker never reads this file. Do not add a DATABASE_URL here:
// D1 is reached through the Cloudflare `DB` binding, not a connection string.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "migrations",
  },
  // CLI shadow file for `prisma migrate diff` only. The Worker does not
  // open this file. Production uses the D1 binding named DB.
  datasource: {
    url: "file:./data/prisma-cli.db",
  },
});
