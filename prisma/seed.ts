import { PrismaD1 } from "@prisma/adapter-d1";
import { getPlatformProxy } from "wrangler";
import { PrismaClient } from "../generated/prisma-node/client";
import "../lib/load-env";
import { seedDatabase } from "../lib/seed";

// Seeds the local D1 database from wrangler.toml. Apply SQL first:
//   npx wrangler d1 migrations apply sunshine-in-home-care --local
// remoteBindings stays off so this does not call the Cloudflare API.
async function main() {
  const proxy = await getPlatformProxy<CloudflareEnv>({ remoteBindings: false });
  const prisma = new PrismaClient({ adapter: new PrismaD1(proxy.env.DB) });
  try {
    // The Node client and the Cloudflare client are generated from the same
    // schema. seedDatabase is typed against the Cloudflare client.
    await seedDatabase(prisma as unknown as Parameters<typeof seedDatabase>[0]);
  } finally {
    await prisma.$disconnect();
    await proxy.dispose();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
