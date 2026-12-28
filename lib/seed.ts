import bcrypt from "bcryptjs";
import { contentSchema, type Role } from "./content-policy";
import type { PrismaClient } from "../generated/prisma/client";
import { defaultSettings } from "./settings-policy";
import { sampleArticle, sampleStory, seedKnowledge } from "./site-defaults";
import siteFile from "../content/site.json";

function requiredEnv(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Set ${name} in .env before starting the editor.`);
  return value;
}

async function ensureUser(
  client: PrismaClient,
  email: string,
  name: string,
  role: Role,
  password: string,
  reset: boolean,
) {
  const passwordHash = await bcrypt.hash(password, 12);
  const existing = await client.user.findUnique({ where: { email } });
  if (!existing) {
    await client.user.create({ data: { email, name, role, passwordHash } });
    return;
  }
  if (reset) {
    await client.user.update({ where: { email }, data: { passwordHash, role, name } });
  }
}

// The starting text and settings. The public forms need these, so they do not
// depend on an admin account being set up first.
export async function seedContent(client: PrismaClient) {
  // Imported so the same seed runs in the Worker, which has no project disk.
  const content = contentSchema.parse(siteFile);
  const existing = await client.siteContent.findUnique({ where: { id: "site" } });
  if (!existing) {
    await client.siteContent.create({
      data: { id: "site", data: JSON.stringify(content), updatedBy: "seed" },
    });
  }

  const settings = await client.siteSettings.findUnique({ where: { id: "site" } });
  if (!settings) {
    await client.siteSettings.create({
      data: { id: "site", data: JSON.stringify(defaultSettings()), updatedBy: "seed" },
    });
    await client.knowledgeEntry.createMany({
      data: seedKnowledge.map((item) => ({ ...item, status: "approved", source: "seed" })),
    });
    await client.blogPost.create({ data: sampleArticle });
    await client.caregiverStory.create({ data: sampleStory });
  }
}

export async function seedUsers(client: PrismaClient) {
  const adminEmail = requiredEnv("ADMIN_EMAIL").toLowerCase();
  const adminPassword = requiredEnv("ADMIN_PASSWORD");
  if (adminPassword.length < 10) {
    throw new Error("ADMIN_PASSWORD must be at least 10 characters.");
  }
  await ensureUser(
    client,
    adminEmail,
    "Site admin",
    "ADMIN",
    adminPassword,
    process.env.SEED_RESET_ADMIN === "true",
  );

  if (process.env.SEED_DEMO_USERS === "true") {
    const demoPassword = process.env.DEMO_PASSWORD?.trim() || adminPassword;
    if (demoPassword.length < 10) {
      throw new Error("DEMO_PASSWORD must be at least 10 characters.");
    }
    await ensureUser(client, "manager@sunshineinhomecarellc.com", "Office manager", "MANAGER", demoPassword, false);
    await ensureUser(client, "staff@sunshineinhomecarellc.com", "Front desk", "STAFF", demoPassword, false);
    await ensureUser(client, "viewer@sunshineinhomecarellc.com", "Read only", "VIEWER", demoPassword, false);
  }
}

export async function seedDatabase(client: PrismaClient) {
  await seedContent(client);
  await seedUsers(client);
}
