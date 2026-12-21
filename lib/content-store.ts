import { spawn } from "child_process";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { contentSchema, type SiteContent } from "./content-policy";
import { prisma } from "./db";
import { loadPublicExtras } from "./public-extras";

export type StoredContent = {
  content: SiteContent;
  updatedAt: string;
  updatedBy: string;
};

export async function getContent(): Promise<StoredContent> {
  let row = await prisma.siteContent.findUnique({ where: { id: "site" } });
  if (!row) {
    const { seedDatabase } = await import("./seed");
    await seedDatabase(prisma);
    row = await prisma.siteContent.findUnique({ where: { id: "site" } });
  }
  if (!row) throw new Error("Site content is not in the database");
  return {
    content: contentSchema.parse(JSON.parse(row.data)),
    updatedAt: row.updatedAt.toISOString(),
    updatedBy: row.updatedBy,
  };
}

export async function saveContent(content: SiteContent, updatedBy: string): Promise<StoredContent> {
  const row = await prisma.siteContent.upsert({
    where: { id: "site" },
    create: { id: "site", data: JSON.stringify(content), updatedBy },
    update: { data: JSON.stringify(content), updatedBy },
  });
  return {
    content: contentSchema.parse(JSON.parse(row.data)),
    updatedAt: row.updatedAt.toISOString(),
    updatedBy: row.updatedBy,
  };
}

export async function publishStaticFiles(content: SiteContent) {
  const extras = await loadPublicExtras();
  const dir = path.join(process.cwd(), "content");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "site.json"), JSON.stringify(content, null, 2) + "\n", "utf8");
  await writeFile(path.join(dir, "runtime.json"), JSON.stringify(extras.data, null, 2) + "\n", "utf8");
  await runPython(["scripts/build_site.py"]);
}

function runPython(args: string[], input?: string) {
  return new Promise<string>((resolve, reject) => {
    const child = spawn("python3", args, { cwd: process.cwd() });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve(stdout);
      else reject(new Error(stderr.trim() || `python3 exited ${code}`));
    });
    if (input !== undefined) {
      child.stdin.write(input);
      child.stdin.end();
    }
  });
}

export async function renderPage(urlPath: string, payload: unknown) {
  return runPython(["scripts/build_site.py", "--render", urlPath], JSON.stringify(payload));
}
