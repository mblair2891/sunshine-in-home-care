import { PrismaD1 } from "@prisma/adapter-d1";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { D1Database } from "@cloudflare/workers-types";
import { PrismaClient } from "../generated/prisma/client";

const clients = new WeakMap<D1Database, PrismaClient>();

/**
 * One Prisma client per D1 binding. Pass the binding from a Worker
 * (`env.DB`) or from `getPlatformProxy()` in the seed script.
 */
export function createPrisma(db: D1Database) {
  const cached = clients.get(db);
  if (cached) return cached;
  const client = new PrismaClient({ adapter: new PrismaD1(db) });
  clients.set(db, client);
  return client;
}

function clientForRequest() {
  const { env } = getCloudflareContext();
  if (!env.DB) {
    throw new Error(
      'Cloudflare D1 binding "DB" is missing. Add it under [[d1_databases]] in wrangler.toml.',
    );
  }
  return createPrisma(env.DB);
}

// Routes keep calling `prisma.user.findUnique(...)`. The binding is read
// on each call so a module-level client is not created before a request.
export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = clientForRequest();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
