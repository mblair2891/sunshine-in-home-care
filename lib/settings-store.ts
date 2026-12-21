import { prisma } from "./db";
import { defaultSettings, readSettings, type SiteSettings } from "./settings-policy";

export type StoredSettings = {
  settings: SiteSettings;
  updatedAt: string;
  updatedBy: string;
};

export async function getSettings(): Promise<StoredSettings> {
  let row = await prisma.siteSettings.findUnique({ where: { id: "site" } });
  if (!row) {
    const { seedDatabase } = await import("./seed");
    await seedDatabase(prisma);
    row = await prisma.siteSettings.findUnique({ where: { id: "site" } });
  }
  if (!row) {
    const settings = defaultSettings();
    row = await prisma.siteSettings.create({
      data: { id: "site", data: JSON.stringify(settings), updatedBy: "seed" },
    });
  }
  return {
    settings: readSettings(row.data),
    updatedAt: row.updatedAt.toISOString(),
    updatedBy: row.updatedBy,
  };
}

export async function saveSettings(settings: SiteSettings, updatedBy: string): Promise<StoredSettings> {
  const row = await prisma.siteSettings.upsert({
    where: { id: "site" },
    create: { id: "site", data: JSON.stringify(settings), updatedBy },
    update: { data: JSON.stringify(settings), updatedBy },
  });
  return {
    settings: readSettings(row.data),
    updatedAt: row.updatedAt.toISOString(),
    updatedBy: row.updatedBy,
  };
}
