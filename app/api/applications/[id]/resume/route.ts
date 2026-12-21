import { readFile } from "fs/promises";
import path from "path";
import { canViewApplications } from "@/lib/content-policy";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/http";
import { resumeFile } from "@/lib/uploads";

export const runtime = "nodejs";

const TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireRole(request, canViewApplications, "You cannot view applications.");
  if (!user) return response;
  const { id } = await context.params;
  const application = await prisma.jobApplication.findUnique({ where: { id } });
  if (!application?.resumePath) return new Response("No resume is attached.", { status: 404 });
  const full = resumeFile(application.resumePath);
  if (!full) return new Response("No resume is attached.", { status: 404 });
  const body = await readFile(full);
  const ext = path.extname(full).toLowerCase();
  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": TYPES[ext] || "application/octet-stream",
      "Content-Disposition": `attachment; filename="${application.resumeName.replace(/"/g, "")}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
