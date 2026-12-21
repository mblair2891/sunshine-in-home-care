import { NextResponse } from "next/server";
import { canReviewApplications } from "@/lib/content-policy";
import { prisma } from "@/lib/db";
import { jsonError, requireRole } from "@/lib/http";

export const runtime = "nodejs";

const STATUSES = new Set(["new", "reviewed", "interviewed", "hired", "rejected"]);

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireRole(request, canReviewApplications, "You can view applications but not change them.");
  if (!user) return response;
  const { id } = await context.params;
  let body: { status?: unknown; notes?: unknown };
  try {
    body = await request.json();
  } catch {
    return jsonError("The update could not be read.", 400);
  }
  const data: { status?: string; notes?: string } = {};
  if (typeof body.status === "string") {
    if (!STATUSES.has(body.status)) return jsonError("Choose a status from the list.", 400);
    data.status = body.status;
  }
  if (typeof body.notes === "string") data.notes = body.notes.slice(0, 2000);
  if (!data.status && data.notes === undefined) return jsonError("Nothing to update.", 400);
  const existing = await prisma.jobApplication.findUnique({ where: { id } });
  if (!existing) return jsonError("That application is no longer here.", 404);
  const saved = await prisma.jobApplication.update({ where: { id }, data });
  return NextResponse.json({ id: saved.id, status: saved.status, notes: saved.notes });
}
