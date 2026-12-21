import bcrypt from "bcryptjs";
import { readFileSync } from "fs";
import path from "path";
import { contentSchema, type Role } from "./content-policy";
import { prisma } from "./db";
import { defaultSettings } from "./settings-policy";
import { sampleArticle, sampleStory, seedKnowledge } from "./site-defaults";

function requiredEnv(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Set ${name} in .env before starting the editor.`);
  return value;
}

async function ensureUser(email: string, name: string, role: Role, password: string, reset: boolean) {
  const passwordHash = await bcrypt.hash(password, 12);
  const existing = await prisma.user.findUnique({ where: { email } });
  if (!existing) {
    await prisma.user.create({ data: { email, name, role, passwordHash } });
    return;
  }
  if (reset) {
    await prisma.user.update({ where: { email }, data: { passwordHash, role, name } });
  }
}

export async function seedDatabase() {
  const file = path.join(process.cwd(), "content", "site.json");
  const content = contentSchema.parse(JSON.parse(readFileSync(file, "utf8")));
  const existing = await prisma.siteContent.findUnique({ where: { id: "site" } });
  if (!existing) {
    await prisma.siteContent.create({
      data: { id: "site", data: JSON.stringify(content), updatedBy: "seed" },
    });
  }

  const adminEmail = requiredEnv("ADMIN_EMAIL").toLowerCase();
  const adminPassword = requiredEnv("ADMIN_PASSWORD");
  if (adminPassword.length < 10) {
    throw new Error("ADMIN_PASSWORD must be at least 10 characters.");
  }
  await ensureUser(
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
    await ensureUser("manager@sunshineinhomecarellc.com", "Office manager", "MANAGER", demoPassword, false);
    await ensureUser("staff@sunshineinhomecarellc.com", "Front desk", "STAFF", demoPassword, false);
    await ensureUser("viewer@sunshineinhomecarellc.com", "Read only", "VIEWER", demoPassword, false);
  }

  const settings = await prisma.siteSettings.findUnique({ where: { id: "site" } });
  if (!settings) {
    await prisma.siteSettings.create({
      data: { id: "site", data: JSON.stringify(defaultSettings()), updatedBy: "seed" },
    });
    await prisma.knowledgeEntry.createMany({
      data: seedKnowledge.map((item) => ({ ...item, status: "approved", source: "seed" })),
    });
    await prisma.blogPost.create({ data: sampleArticle });
    await prisma.caregiverStory.create({ data: sampleStory });
  }
}
