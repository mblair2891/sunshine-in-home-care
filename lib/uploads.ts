import path from "path";
import { prisma } from "./db";

const ALLOWED = new Map([
  ["application/pdf", ".pdf"],
  ["application/msword", ".doc"],
  ["application/vnd.openxmlformats-officedocument.wordprocessingml.document", ".docx"],
]);

const MAX_BYTES = 5 * 1024 * 1024;

// A Worker has no disk, so the resume is kept in D1 as base64 text. D1 limits
// a row to 2 MB. Each part is a multiple of 3 bytes, so the parts decode alone.
const PART_BYTES = 750_000;

export type Resume = { name: string; bytes: Buffer };

export async function readResume(file: File) {
  const extFromName = path.extname(file.name).toLowerCase();
  const ext = ALLOWED.get(file.type) || ([".pdf", ".doc", ".docx"].includes(extFromName) ? extFromName : "");
  if (!ext) return { ok: false as const, error: "Attach a PDF or Word resume." };
  if (file.size <= 0 || file.size > MAX_BYTES) {
    return { ok: false as const, error: "The resume must be 5 MB or smaller." };
  }
  const base = path.basename(file.name).replace(/[^\w.\- ()]/g, "").slice(-180);
  const name = path.extname(base).toLowerCase() === ext ? base : `resume${ext}`;
  return { ok: true as const, resume: { name, bytes: Buffer.from(await file.arrayBuffer()) } };
}

export async function saveResume(applicationId: string, resume: Resume) {
  for (let part = 0; part * PART_BYTES < resume.bytes.length; part += 1) {
    const slice = resume.bytes.subarray(part * PART_BYTES, (part + 1) * PART_BYTES);
    await prisma.resumePart.create({ data: { applicationId, part, data: slice.toString("base64") } });
  }
}

export async function loadResume(applicationId: string) {
  const parts = await prisma.resumePart.findMany({ where: { applicationId }, orderBy: { part: "asc" } });
  if (!parts.length) return null;
  return Buffer.concat(parts.map((item) => Buffer.from(item.data, "base64")));
}
