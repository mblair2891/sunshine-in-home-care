import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomBytes } from "crypto";

const ALLOWED = new Map([
  ["application/pdf", ".pdf"],
  ["application/msword", ".doc"],
  ["application/vnd.openxmlformats-officedocument.wordprocessingml.document", ".docx"],
]);

export const UPLOAD_DIR = path.join(process.cwd(), "data", "uploads");

export async function saveResume(file: File) {
  const extFromName = path.extname(file.name).toLowerCase();
  const ext = ALLOWED.get(file.type) || ([".pdf", ".doc", ".docx"].includes(extFromName) ? extFromName : "");
  if (!ext) return { ok: false as const, error: "Attach a PDF or Word resume." };
  if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
    return { ok: false as const, error: "The resume must be 5 MB or smaller." };
  }
  await mkdir(UPLOAD_DIR, { recursive: true });
  const stored = `${Date.now()}-${randomBytes(8).toString("hex")}${ext}`;
  const full = path.join(UPLOAD_DIR, stored);
  const bytes = Buffer.from(await file.arrayBuffer());
  await writeFile(full, bytes);
  const safeName = path.basename(file.name).replace(/[^\w.\- ()]/g, "") || `resume${ext}`;
  return { ok: true as const, stored, original: safeName.slice(0, 180) };
}

export function resumeFile(stored: string) {
  if (!/^[\w.\-]+$/.test(stored)) return null;
  const full = path.resolve(UPLOAD_DIR, stored);
  const prefix = UPLOAD_DIR.endsWith(path.sep) ? UPLOAD_DIR : UPLOAD_DIR + path.sep;
  if (!full.startsWith(prefix)) return null;
  return full;
}
